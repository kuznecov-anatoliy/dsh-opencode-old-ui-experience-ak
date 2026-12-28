#!/usr/bin/env node
/**
 * Functional contract for dialog-only message rewind.
 *
 * Runs with stock Node (no DSH runtime required): the real host module is
 * imported against isolated fake conversation services, a temp $DSH_HOME and a
 * real temp workspace. The workspace is deliberately populated with files that
 * an agent could have created, modified or deleted; rewind must never touch
 * them, even when a legacy/substituted client sends `rewindFiles: true`.
 */
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { promises as fsp } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(HERE, '..')
const TMP_ROOT = await fsp.mkdtemp(path.join(tmpdir(), 'dsh-rewind-host-'))
const DSH_HOME = path.join(TMP_ROOT, 'dsh-home')
const WORKSPACE = path.join(TMP_ROOT, 'workspace')
await fsp.mkdir(DSH_HOME, { recursive: true })
await fsp.mkdir(WORKSPACE, { recursive: true })

// index.js resolves its session-storage root when the module is evaluated.
process.env.DSH_HOME = DSH_HOME
const moduleUrl = (relative) => pathToFileURL(path.join(REPO_ROOT, 'lib', 'host', 'message-rewind', relative)).href
const host = await import(moduleUrl('index.js'))
const pure = await import(moduleUrl('rewind.js'))

after(async () => {
  await fsp.rm(TMP_ROOT, { recursive: true, force: true })
})

const SOURCE = 'session-source'
const clone = (value) => structuredClone(value)

const turnStart = (seq, turn) => ({ seq, type: 'turn/start', data: { turn } })
const turnEnd = (seq, turn) => ({ seq, type: 'turn/end', data: { turn } })
const userMessage = (seq, text) => ({
  seq,
  type: 'user/message',
  data: { source: { kind: 'user' }, content: [{ type: 'text', text }] },
})
const assistantMessage = (seq, text) => ({
  seq,
  type: 'assistant/message',
  data: { content: [{ type: 'text', text }] },
})
const toolCall = (seq, turn, name) => ({
  seq,
  type: 'tool/call',
  data: { turn, name, id: `call-${turn}`, arguments: { path: `file-${turn}.txt` } },
})
const toolResult = (seq, turn) => ({
  seq,
  type: 'tool/result',
  data: { turn, id: `call-${turn}`, ok: true },
})
// The stock core recorder may append these independently. prepareCut and the
// host must ignore them for dialog rewind; they are here to prove that.
const workspaceChange = (seq, turn) => ({
  seq,
  type: 'workspace/changes',
  data: { turn, files: [{ path: 'file.txt', display: 'file.txt' }], total: 1 },
})

/**
 * seq 7 ends turn 1. The target message is seq 9 in turn 2, so the only valid
 * conversation cut is before turn 2: fork prefix through seq 7.
 */
const baseEvents = () => [
  turnStart(1, 1),
  userMessage(2, 'first prompt'),
  assistantMessage(3, 'first answer'),
  toolCall(4, 1, 'edit'),
  toolResult(5, 1),
  workspaceChange(6, 1),
  turnEnd(7, 1),
  turnStart(8, 2),
  userMessage(9, 'Fix the failing test'),
  assistantMessage(10, 'I changed the file.'),
  toolCall(11, 2, 'write'),
  toolResult(12, 2),
  workspaceChange(13, 2),
  turnEnd(14, 2),
]

const firstMessageEvents = () => [
  turnStart(1, 1),
  userMessage(2, 'first ever prompt'),
  assistantMessage(3, 'first ever answer'),
  turnEnd(4, 1),
]

const commandEvents = () => [
  turnStart(1, 1),
  turnEnd(2, 1),
  { seq: 3, type: 'command/run', data: { commandId: 'cmd-1', source: { kind: 'user' }, text: '/goal ship it' } },
]

const attachmentEvents = () => {
  const events = baseEvents()
  events[8] = {
    seq: 9,
    type: 'user/message',
    data: {
      source: { kind: 'user' },
      content: [
        { type: 'text', text: 'inspect this image' },
        { type: 'image', attachment: { id: 'att-1' } },
      ],
    },
  }
  return events
}

const queuedDuringTurnEvents = () => [
  turnStart(1, 1),
  userMessage(2, 'first prompt'),
  assistantMessage(3, 'working'),
  { seq: 4, type: 'agent/inbox/spliced', data: { target: 'next-turn', start: 0, removedCount: 0, inserted: [{ id: 'queued-1', text: 'already queued' }] } },
  turnEnd(5, 1),
  turnStart(6, 2),
  { seq: 7, type: 'agent/inbox/spliced', data: { target: 'next-turn', start: 0, removedCount: 1, inserted: [] } },
  userMessage(8, 'second prompt'),
  assistantMessage(9, 'second answer'),
  turnEnd(10, 2),
]

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function snapshotTree(root) {
  const result = {}
  async function walk(dir) {
    const entries = await fsp.readdir(dir, { withFileTypes: true })
    entries.sort((left, right) => left.name.localeCompare(right.name))
    for (const entry of entries) {
      const absolute = path.join(dir, entry.name)
      const relative = path.relative(root, absolute).split(path.sep).join('/')
      if (entry.isDirectory()) {
        result[relative + '/'] = 'dir'
        await walk(absolute)
      } else if (entry.isSymbolicLink()) {
        result[relative] = 'symlink:' + await fsp.readlink(absolute)
      } else {
        const bytes = await fsp.readFile(absolute)
        result[relative] = `${bytes.length}:${sha256(bytes)}`
      }
    }
  }
  await walk(root)
  return result
}

function makeHarness({
  events = baseEvents(),
  meta = { cwd: WORKSPACE, agentPreset: 'default' },
  failPrompt = false,
  failUpdateQueue = false,
  workspaceRegistry,
  liveSessions,
  materializeForkLogs = false,
} = {}) {
  const routes = new Map()
  const disposers = []
  const calls = {
    readSession: [],
    fork: [],
    create: [],
    prompt: [],
    updateQueue: [],
    pinSession: [],
    archiveSession: [],
    parallel: [],
    fileServiceAccess: [],
  }
  const sessions = new Map()
  let childSeq = 0
  const nextChildId = () => `session-child-${++childSeq}`
  const recordAccess = (name) => {
    calls.fileServiceAccess.push(name)
    throw new Error(`messages-only rewind must not access ${name}`)
  }

  const sessionQuery = {
    async readSession(sessionId) {
      calls.readSession.push(sessionId)
      if (sessionId !== SOURCE && !sessions.has(sessionId)) {
        throw Object.assign(new Error('session not found'), { code: 'SESSION_QUERY_SESSION_NOT_FOUND' })
      }
      return { events: clone(events), session: { ...meta } }
    },
  }
  const sessionController = {
    async fork(request) {
      calls.fork.push(clone(request))
      const sessionId = nextChildId()
      sessions.set(sessionId, { parent: request.sessionId })
      if (materializeForkLogs) {
        const directory = path.join(DSH_HOME, 'sessions', 'project-a', sessionId)
        await fsp.mkdir(directory, { recursive: true })
        await fsp.writeFile(path.join(directory, 'events.jsonl'), '{"seq":1,"copiedPrefix":true}\n')
      }
      return { sessionId }
    },
    async create(request) {
      calls.create.push(clone(request))
      const sessionId = nextChildId()
      sessions.set(sessionId, { created: true })
      return { sessionId }
    },
    async prompt(request, signal) {
      calls.prompt.push({ request: clone(request), isAbortSignal: signal instanceof AbortSignal })
      if (failPrompt) throw new Error('prompt rejected by runtime')
      return { accepted: true }
    },
    async updateQueue(request) {
      calls.updateQueue.push(clone(request))
      if (failUpdateQueue) throw new Error('queue update rejected by runtime')
      return { ok: true }
    },
  }
  const workspaceController = {
    async pinSession(request) { calls.pinSession.push(clone(request)) },
    async archiveSession(request) { calls.archiveSession.push(clone(request)) },
    async unarchiveSession() {},
    async unpinSession() {},
  }
  const ctx = {
    sessionQuery,
    sessionController,
    workspaceController,
    connection: {
      fetch: {
        register(route) {
          routes.set(route.path, route)
          return () => routes.delete(route.path)
        },
      },
    },
    effect(execute) {
      const dispose = execute()
      if (typeof dispose === 'function') disposers.push(dispose)
    },
    get(name) {
      if (name === 'sessions') return liveSessions
      if (name === 'workspaceRegistry') return workspaceRegistry
      return undefined
    },
    emit() {},
    parallel: async (event, payload) => {
      calls.parallel.push({ event, payload: clone(payload) })
    },
  }
  // An old implementation would touch one of these. The new host must never
  // read even a single property or call a single method.
  Object.defineProperty(ctx, 'workspaceChanges', {
    configurable: true,
    get() { return recordAccess('ctx.workspaceChanges') },
  })
  Object.defineProperty(ctx, 'webServer', {
    configurable: true,
    get() { return recordAccess('ctx.webServer') },
  })

  host.apply(ctx)
  return {
    calls,
    routes,
    ctx,
    childSeq: () => childSeq,
    async request(endpoint, payload, { rawBody } = {}) {
      const route = routes.get(`/api/message-rewind/${endpoint}`)
      assert.ok(route, `route ${endpoint} must be registered`)
      const init = { method: 'POST', headers: { 'content-type': 'application/json' } }
      if (rawBody === undefined) init.body = JSON.stringify(payload)
      else init.body = rawBody
      const response = await route.fetch(new Request(`http://127.0.0.1/api/message-rewind/${endpoint}`, init))
      assert.equal(response.status, 200)
      return response.json()
    },
    dispose() {
      for (const dispose of disposers.splice(0)) dispose()
    },
  }
}

async function prepareWorkspaceFixture() {
  await fsp.writeFile(path.join(WORKSPACE, 'created-by-agent.txt'), 'created by the agent\n')
  await fsp.writeFile(path.join(WORKSPACE, 'modified-by-agent.txt'), 'after the agent edit\n')
  await fsp.writeFile(path.join(WORKSPACE, 'untouched.txt'), 'untouched\n')
  // The agent also deleted another file during the turn. It stays deleted.
  await fsp.rm(path.join(WORKSPACE, 'deleted-by-agent.txt'), { force: true })
}

await prepareWorkspaceFixture()

test('host surface: routes only conversation services; file-restore module is gone', async () => {
  assert.deepEqual(host.inject, ['sessionController', 'sessionQuery', 'workspaceController', 'connection'])
  assert.equal(host.inject.includes('workspaceChanges'), false)
  assert.equal(host.inject.includes('webServer'), false)
  assert.deepEqual(Object.keys(pure).sort(), ['commandSeq', 'pendingInbox', 'prepareCut', 'userError'])
  await assert.rejects(fsp.access(path.join(REPO_ROOT, 'lib', 'host', 'message-rewind', 'files.js')))

  const h = makeHarness()
  assert.deepEqual([...h.routes.keys()].sort(), [
    '/api/message-rewind/execute',
    '/api/message-rewind/inspect',
    '/api/message-rewind/purge',
  ])
  for (const route of h.routes.values()) {
    assert.deepEqual(route.methods, ['POST'])
    assert.equal(route.requestBody, 'buffered')
  }
  h.dispose()
})

test('prepareCut: pure conversation boundary, legacy command and queue math only', () => {
  const events = baseEvents()
  const cut = pure.prepareCut(events, 9)
  assert.deepEqual(cut, {
    content: [{ type: 'text', text: 'Fix the failing test' }],
    boundary: 7,
    hasOpenTurn: false,
    command: false,
  })
  assert.equal(Object.hasOwn(cut, 'records'), false, 'no file-change records are collected')
  assert.equal('records' in cut, false)
  // The returned content is cloned; mutating it cannot alter the durable log.
  cut.content[0].text = 'changed locally'
  assert.equal(events[8].data.content[0].text, 'Fix the failing test')

  const first = pure.prepareCut(firstMessageEvents(), 2)
  assert.deepEqual(first, {
    content: [{ type: 'text', text: 'first ever prompt' }],
    boundary: undefined,
    hasOpenTurn: false,
    command: false,
  })
  const command = pure.prepareCut(commandEvents(), pure.commandSeq(commandEvents(), 'cmd-1'))
  assert.deepEqual(command, { content: [], boundary: 2, hasOpenTurn: false, command: true })
  assert.equal(pure.pendingInbox(queuedDuringTurnEvents()).length, 0)
  assert.equal(pure.pendingInbox(queuedDuringTurnEvents(), 5).length, 1)
  assert.equal(pure.pendingInbox(queuedDuringTurnEvents(), 5)[0].id, 'queued-1')
  assert.throws(() => pure.prepareCut(baseEvents(), -1), (error) => error.rewindCode === 'invalid-message')
  assert.throws(() => pure.prepareCut(baseEvents(), 999), (error) => error.rewindCode === 'stale-message')
  assert.throws(() => pure.prepareCut(baseEvents(), 3), (error) => error.rewindCode === 'not-user-message')
})

test('legacy rewindFiles:true and absent field: inspect/execute keep every workspace file byte-for-byte', async () => {
  const before = await snapshotTree(WORKSPACE)
  assert.ok(Object.hasOwn(before, 'created-by-agent.txt'))
  assert.ok(Object.hasOwn(before, 'modified-by-agent.txt'))
  assert.ok(Object.hasOwn(before, 'untouched.txt'))
  assert.equal(Object.hasOwn(before, 'deleted-by-agent.txt'), false)
  assert.equal(before['modified-by-agent.txt'], `${Buffer.byteLength('after the agent edit\n')}:${sha256(Buffer.from('after the agent edit\n'))}`)

  const variants = [
    { action: 'delete', legacy: { rewindFiles: true }, text: '', edited: false },
    { action: 'delete', legacy: {}, text: '', edited: false },
    { action: 'edit', legacy: { rewindFiles: true }, text: '  Corrected prompt for the agent  ', edited: true },
    { action: 'edit', legacy: {}, text: '  Corrected prompt for the agent  ', edited: true },
  ]
  for (const [index, variant] of variants.entries()) {
    const h = makeHarness()
    const inspected = await h.request('inspect', { sessionId: SOURCE, seq: 9 })
    assert.deepEqual(inspected, { ok: true, value: { unfinished: false, queued: 0 } })
    assert.equal(h.calls.fileServiceAccess.length, 0)

    const payload = {
      sessionId: SOURCE,
      seq: 9,
      action: variant.action,
      text: variant.text,
      clientTimeZone: 'Europe/Moscow',
      ...variant.legacy,
    }
    const result = await h.request('execute', payload)
    const childId = 'session-child-1'
    assert.deepEqual(result, { ok: true, value: { sessionId: childId, sourceSessionId: SOURCE } })
    assert.equal(Object.hasOwn(result.value, 'restored'), false)
    assert.deepEqual(h.calls.fork, [{ sessionId: SOURCE, atSeq: 7 }])
    assert.equal(h.calls.create.length, 0)
    assert.equal(h.calls.updateQueue.length, 0)
    assert.equal(h.calls.fileServiceAccess.length, 0, 'no workspaceChanges/webServer property was read')
    assert.equal(h.calls.archiveSession.length, 0)
    if (variant.edited) {
      assert.equal(h.calls.prompt.length, 1)
      const { request, isAbortSignal } = h.calls.prompt[0]
      assert.equal(isAbortSignal, true)
      assert.equal(request.sessionId, childId)
      assert.equal(request.mode, 'queue')
      assert.deepEqual(request.content, [{ type: 'text', text: 'Corrected prompt for the agent' }])
      assert.equal(request.clientTimeZone, 'Europe/Moscow')
      assert.match(request.requestId, /^[0-9a-f-]{36}$/)
    } else {
      assert.equal(h.calls.prompt.length, 0, 'rollback must not resend anything')
    }
    assert.deepEqual(await snapshotTree(WORKSPACE), before, `variant ${index + 1}: files must stay exactly as the agent left them`)
    h.dispose()
  }
})

test('first-message cut creates a fresh conversation branch, then edits and resends', async () => {
  const h = makeHarness({ events: firstMessageEvents() })
  const result = await h.request('execute', {
    sessionId: SOURCE,
    seq: 2,
    action: 'edit',
    text: 'fixed first message',
    rewindFiles: true,
  })
  assert.deepEqual(result, { ok: true, value: { sessionId: 'session-child-1', sourceSessionId: SOURCE } })
  assert.equal(h.calls.fork.length, 0)
  assert.deepEqual(h.calls.create, [{ cwd: WORKSPACE, agentPreset: 'default' }])
  assert.equal(h.calls.prompt.length, 1)
  assert.deepEqual(h.calls.prompt[0].request.content, [{ type: 'text', text: 'fixed first message' }])
  assert.equal(h.calls.prompt[0].request.sessionId, 'session-child-1')
  assert.equal(h.calls.fileServiceAccess.length, 0)
  h.dispose()
})

test('command bubble resolves commandId: rollback allowed, edit refused before any fork', async () => {
  const allowed = makeHarness({ events: commandEvents() })
  const inspected = await allowed.request('inspect', { sessionId: SOURCE, commandId: 'cmd-1' })
  assert.deepEqual(inspected, { ok: true, value: { unfinished: false, queued: 0 } })
  const deleted = await allowed.request('execute', { sessionId: SOURCE, commandId: 'cmd-1', action: 'delete', text: '', rewindFiles: true })
  assert.deepEqual(deleted, { ok: true, value: { sessionId: 'session-child-1', sourceSessionId: SOURCE } })
  assert.deepEqual(allowed.calls.fork, [{ sessionId: SOURCE, atSeq: 2 }])
  assert.equal(allowed.calls.prompt.length, 0)
  allowed.dispose()

  const refused = makeHarness({ events: commandEvents() })
  const rejected = await refused.request('execute', { sessionId: SOURCE, commandId: 'cmd-1', action: 'edit', text: 'not allowed' })
  assert.equal(rejected.ok, false)
  assert.equal(rejected.error.details.rewindCode, 'command-not-editable')
  assert.equal(refused.calls.fork.length, 0)
  assert.equal(refused.calls.prompt.length, 0)
  refused.dispose()
})

test('queued prompt inherited from source prefix is removed from the child before resend', async () => {
  const h = makeHarness({ events: queuedDuringTurnEvents() })
  const inspected = await h.request('inspect', { sessionId: SOURCE, seq: 8 })
  assert.deepEqual(inspected, { ok: true, value: { unfinished: false, queued: 0 } })
  const result = await h.request('execute', { sessionId: SOURCE, seq: 8, action: 'edit', text: 'new second turn', rewindFiles: true })
  assert.equal(result.ok, true)
  assert.deepEqual(h.calls.fork, [{ sessionId: SOURCE, atSeq: 5 }])
  assert.deepEqual(h.calls.updateQueue, [{
    sessionId: 'session-child-1',
    itemId: 'queued-1',
    action: { kind: 'remove' },
  }])
  assert.equal(h.calls.prompt.length, 1)
  assert.deepEqual(h.calls.prompt[0].request.content, [{ type: 'text', text: 'new second turn' }])
  h.dispose()
})

test('active turn and invalid targets are rejected without fork, prompt or workspace side effects', async () => {
  const before = await snapshotTree(WORKSPACE)
  const activeEvents = baseEvents()
  activeEvents.push(turnStart(15, 3), assistantMessage(16, 'still working'))
  const active = makeHarness({ events: activeEvents })
  assert.deepEqual(await active.request('inspect', { sessionId: SOURCE, seq: 9 }), { ok: true, value: { unfinished: true, queued: 0 } })
  for (const action of ['delete', 'edit']) {
    const rejected = await active.request('execute', { sessionId: SOURCE, seq: 9, action, text: 'changed', rewindFiles: true })
    assert.equal(rejected.ok, false)
    assert.equal(rejected.error.details.rewindCode, 'open-turn')
  }
  assert.equal(active.calls.fork.length, 0)
  assert.equal(active.calls.prompt.length, 0)
  assert.equal(active.calls.fileServiceAccess.length, 0)
  assert.deepEqual(await snapshotTree(WORKSPACE), before)
  active.dispose()

  const h = makeHarness()
  const cases = [
    [{ sessionId: SOURCE, seq: 9, action: 'restore', rewindFiles: true }, 'bad-action'],
    [{ sessionId: SOURCE, seq: -1, action: 'delete' }, 'invalid-message'],
    [{ sessionId: SOURCE, seq: 999, action: 'delete' }, 'stale-message'],
    [{ sessionId: SOURCE, seq: 3, action: 'delete' }, 'not-user-message'],
    [{ sessionId: SOURCE, seq: 9, action: 'edit', text: '   ' }, 'empty-message'],
    [{ sessionId: 'session-does-not-exist', seq: 9, action: 'delete' }, 'missing-session'],
  ]
  for (const [payload, expectedCode] of cases) {
    const result = await h.request('execute', payload)
    assert.equal(result.ok, false, `expected rejection for ${JSON.stringify(payload)}`)
    assert.equal(result.error.details.rewindCode, expectedCode)
  }
  assert.equal(h.calls.fork.length, 0)
  assert.equal(h.calls.prompt.length, 0)
  assert.equal(h.calls.fileServiceAccess.length, 0)
  h.dispose()

  const attachments = makeHarness({ events: attachmentEvents() })
  const attachmentRejected = await attachments.request('execute', {
    sessionId: SOURCE,
    seq: 9,
    action: 'edit',
    text: 'cannot edit an attachment as text',
    rewindFiles: true,
  })
  assert.equal(attachmentRejected.ok, false)
  assert.equal(attachmentRejected.error.details.rewindCode, 'attachments')
  assert.equal(attachments.calls.fork.length, 0)
  const attachmentDeleted = await attachments.request('execute', { sessionId: SOURCE, seq: 9, action: 'delete', text: '', rewindFiles: true })
  assert.equal(attachmentDeleted.ok, true, 'attachment messages remain rollback-able')
  assert.deepEqual(await snapshotTree(WORKSPACE), before)
  attachments.dispose()
})

test('failed prompt or queue cleanup retires only the freshly forked child', async () => {
  const sourceDirectory = path.join(DSH_HOME, 'sessions', 'project-a', SOURCE)
  await fsp.mkdir(sourceDirectory, { recursive: true })
  await fsp.writeFile(path.join(sourceDirectory, 'events.jsonl'), '{"seq":1,"source":true}\n')
  const childLog = (name) => path.join(DSH_HOME, 'sessions', 'project-a', name, 'events.jsonl')
  const assertRetired = async (childId) => {
    await assert.rejects(fsp.access(path.join(DSH_HOME, 'sessions', 'project-a', childId)), undefined, 'failed branch log must be purged')
    assert.equal(await fsp.readFile(path.join(sourceDirectory, 'events.jsonl'), 'utf8'), '{"seq":1,"source":true}\n', 'source conversation log stays intact')
  }

  const failPrompt = makeHarness({ failPrompt: true, materializeForkLogs: true })
  assert.equal(await fsp.readFile(childLog('session-child-1'), 'utf8').catch(() => null), null)
  const promptRejected = await failPrompt.request('execute', { sessionId: SOURCE, seq: 9, action: 'edit', text: 'will fail' })
  assert.equal(promptRejected.ok, false)
  assert.equal(promptRejected.error.details.rewindCode, 'unknown')
  assert.equal(failPrompt.calls.fork.length, 1)
  assert.equal(failPrompt.calls.prompt.length, 1)
  assert.equal(failPrompt.calls.fileServiceAccess.length, 0)
  await assertRetired('session-child-1')
  failPrompt.dispose()

  const badQueueEvents = queuedDuringTurnEvents()
  badQueueEvents[3] = { seq: 4, type: 'agent/inbox/spliced', data: { target: 'next-turn', start: 0, removedCount: 0, inserted: [{ text: 'missing id' }] } }
  const badQueue = makeHarness({ events: badQueueEvents, materializeForkLogs: true })
  const queueRejected = await badQueue.request('execute', { sessionId: SOURCE, seq: 8, action: 'delete', rewindFiles: true })
  assert.equal(queueRejected.ok, false)
  assert.equal(queueRejected.error.details.rewindCode, 'queue-clear-failed')
  assert.equal(badQueue.calls.fork.length, 1)
  assert.equal(badQueue.calls.updateQueue.length, 0)
  assert.equal(badQueue.calls.prompt.length, 0)
  await assertRetired('session-child-1')
  badQueue.dispose()

  const failedQueueClear = makeHarness({ events: queuedDuringTurnEvents(), failUpdateQueue: true, materializeForkLogs: true })
  const clearRejected = await failedQueueClear.request('execute', { sessionId: SOURCE, seq: 8, action: 'edit', text: 'cannot clear inherited queue', rewindFiles: true })
  assert.equal(clearRejected.ok, false)
  assert.equal(clearRejected.error.details.rewindCode, 'queue-clear-failed')
  assert.equal(failedQueueClear.calls.fork.length, 1)
  assert.equal(failedQueueClear.calls.updateQueue.length, 1)
  assert.equal(failedQueueClear.calls.prompt.length, 0)
  await assertRetired('session-child-1')
  failedQueueClear.dispose()
})

test('purge deletes only the retired session log directory, never sibling sessions or workspace files', async () => {
  const sessionsRoot = path.join(DSH_HOME, 'sessions', 'project-a')
  const oldSession = path.join(sessionsRoot, 'session-old')
  const keepSession = path.join(sessionsRoot, 'session-keep')
  await fsp.mkdir(oldSession, { recursive: true })
  await fsp.mkdir(keepSession, { recursive: true })
  await fsp.writeFile(path.join(oldSession, 'events.jsonl'), '{"seq":1}\n')
  await fsp.writeFile(path.join(oldSession, 'meta.json'), '{"title":"old"}\n')
  await fsp.writeFile(path.join(keepSession, 'events.jsonl'), '{"seq":1,"keep":true}\n')
  const workspaceBefore = await snapshotTree(WORKSPACE)

  const h = makeHarness()
  const invalid = await h.request('purge', { sessionId: '../workspace' })
  assert.equal(invalid.ok, false)
  assert.equal(invalid.error.details.rewindCode, 'invalid-session')
  assert.deepEqual(await snapshotTree(WORKSPACE), workspaceBefore)

  const result = await h.request('purge', { sessionId: 'session-old' })
  assert.deepEqual(result, { ok: true, value: { removed: true, archivedOnly: false } })
  await assert.rejects(fsp.access(oldSession))
  assert.equal(await fsp.readFile(path.join(keepSession, 'events.jsonl'), 'utf8'), '{"seq":1,"keep":true}\n')
  assert.deepEqual(await snapshotTree(WORKSPACE), workspaceBefore)
  assert.equal(h.calls.fileServiceAccess.length, 0)
  h.dispose()
})

test('purge passes sessionIds (and the legacy sessionId) to workspace/session-stop for a live session', async () => {
  const sessionId = 'session-live'
  const directory = path.join(DSH_HOME, 'sessions', 'project-a', sessionId)
  await fsp.mkdir(directory, { recursive: true })
  await fsp.writeFile(path.join(directory, 'events.jsonl'), '{"seq":1}\n')
  const live = { id: sessionId }
  const entry = { id: sessionId }
  const liveById = new Map([[sessionId, live]])
  let flushed = 0
  const sessions = {
    get(id) { return liveById.get(id) },
    async flush(session) {
      assert.equal(session, live)
      flushed += 1
    },
    liveEntryFor(session) { return session === live ? entry : undefined },
    detachEntered(detached) {
      assert.equal(detached, entry)
      liveById.delete(sessionId)
    },
  }

  const h = makeHarness({ liveSessions: sessions })
  const result = await h.request('purge', { sessionId })
  assert.deepEqual(result, { ok: true, value: { removed: true, archivedOnly: false } })
  assert.equal(flushed, 1)
  assert.deepEqual(h.calls.parallel, [{
    event: 'workspace/session-stop',
    payload: { sessionId, sessionIds: [sessionId] },
  }])
  await assert.rejects(fsp.access(directory))
  h.dispose()
})
