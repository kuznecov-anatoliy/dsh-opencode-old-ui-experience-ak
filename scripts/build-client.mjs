#!/usr/bin/env node
/**
 * Детерминированная сборка клиентского бандла dsh-opencode-old-ui-experience-ak.
 *
 * Только Node built-ins (Node >= 22), без esbuild и без внешних зависимостей.
 *
 *   node scripts/build-client.mjs          — пересобрать lib/client.js атомарно
 *   node scripts/build-client.mjs --check  — пересобрать в памяти и сравнить с файлом
 *
 * Скрипт проверяет SHA-256 каждого локального снимка, нормализует переводы
 * строк и заменяет ровно один вызов регистрации
 * window.__ModuleLoader__.load( на внутренний __dshRegister(. Исходники
 * встраиваются как JS-код в тело factory, не как строки. Неизменённые
 * вендорские снимки сохраняют upstream SHA; локальный форк message-rewind
 * явно помечен в manifest.json (locallyModified/localModifications), его SHA
 * фиксирует именно поставляемые локально изменённые байты.
 */
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..')
const VENDOR_DIR = path.join(REPO_ROOT, 'vendor', 'client')
const MANIFEST_PATH = path.join(VENDOR_DIR, 'manifest.json')
const SETTINGS_FORM_PATH = path.join(REPO_ROOT, 'src', 'client', 'settings-form.js')
const ROOT_PATH = path.join(REPO_ROOT, 'src', 'client', 'root.js')
const OUTPUT_PATH = path.join(REPO_ROOT, 'lib', 'client.js')

const PACKAGE_ID = 'dsh-opencode-old-ui-experience-ak'
const REGISTRATION_TOKEN = 'window.__ModuleLoader__.load('
const EXPECTED_VENDOR_KEYS = [
  'classic-sidebar',
  'theme',
  'task-agents',
  'rightbar-pin',
  'compact-button',
  'notify',
  'tray-flash',
  'file-drag',
  'message-rewind',
]
const SETTINGS_FORM_DECLARATION = /(?:^|\n)[ \t]*function[ \t]+createOldUiSettingsFormPlugin[ \t]*\([ \t]*require[ \t]*\)[ \t]*\{/
const ROOT_DECLARATION = /(?:^|\n)[ \t]*function[ \t]+createOldUiRoot[ \t]*\([ \t]*require[ \t]*\)[ \t]*\{/

/**
 * Явно задокументированные поведенческие патчи генератора для вендорных
 * снимков. Raw-снимок и его SHA-256 не меняются; патч применяется к тексту,
 * который встраивается в бандл, и объявляется в manifest.json (generatedPatches).
 */
const VENDOR_GENERATED_PATCHES = Object.freeze({
  'tray-flash': Object.freeze([
    Object.freeze({
      id: 'tray-clear-on-pagehide-only',
      description: 'clearOnUnload() перенесён из cleanup плагина в pagehide: при notifications OFF хост уже снял /__tray-flash/dots, и DELETE давал 405 в консоли; client-only dispose/HMR с включённым master очищает dots через адаптер root.',
      apply(source, label) {
        // Guard до патча: считаем ВСЕ вхождения идентификатора clearOnUnload
        // (определение + вызовы), а не только ожидаемый текстовый блок. Новый
        // вызов/определение должен остановить сборку, а не остаться в cleanup.
        const beforeIdentifiers = source.match(/\bclearOnUnload\b/g) ?? []
        const beforeDeclarations = source.match(/\bfunction\s+clearOnUnload\s*\(/g) ?? []
        const beforeCallLike = source.match(/\bclearOnUnload\s*\(/g) ?? []
        const beforeCallSites = beforeCallLike.length - beforeDeclarations.length
        if (beforeIdentifiers.length !== 2 || beforeDeclarations.length !== 1 || beforeCallSites !== 1) {
          throw new Error(
            label + ': generated patch tray-clear-on-pagehide-only precondition failed: expected exactly 2 "clearOnUnload" identifiers (1 function declaration + 1 call site), got identifiers='
            + beforeIdentifiers.length + ', declarations=' + beforeDeclarations.length + ', callSites=' + beforeCallSites,
          )
        }
        const from = [
          '          clearOnUnload()',
          '        }',
          "      }, 'tray-flash: dot reports')",
        ].join('\n')
        const to = [
          '        }',
          "      }, 'tray-flash: dot reports')",
          '',
          '      // PATCH (opencode-old-ui): не шлём DELETE при снятии плагина, когда Host',
          '      // уже убрал маршрут (/__tray-flash/dots → 405). Чистим точки только при',
          '      // реальном уходе страницы; на notifications OFF хост снимает tray сам.',
          "      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {",
          '        ctx.effect(() => {',
          '          const clearOnPageHide = () => clearOnUnload()',
          "          window.addEventListener('pagehide', clearOnPageHide)",
          "          return () => window.removeEventListener('pagehide', clearOnPageHide)",
          "        }, 'tray-flash: clear dots on pagehide')",
          '      }',
        ].join('\n')
        const hits = source.split(from).length - 1
        if (hits !== 1) {
          throw new Error(label + ': generated patch tray-clear-on-pagehide-only expected exactly 1 match, got ' + hits)
        }
        const patched = source.replace(from, to)
        // Guard после патча: ровно два идентификатора (определение + вызов) и
        // единственный вызов находится в pagehide-обработчике.
        const afterIdentifiers = patched.match(/\bclearOnUnload\b/g) ?? []
        const afterDeclarations = patched.match(/\bfunction\s+clearOnUnload\s*\(/g) ?? []
        const afterCallLike = patched.match(/\bclearOnUnload\s*\(/g) ?? []
        const afterCallSites = afterCallLike.length - afterDeclarations.length
        const pagehideCalls = patched.match(/\bconst\s+clearOnPageHide\s*=\s*\(\)\s*=>\s*clearOnUnload\(\)/g) ?? []
        if (afterIdentifiers.length !== 2 || afterDeclarations.length !== 1 || afterCallSites !== 1 || pagehideCalls.length !== 1) {
          throw new Error(
            label + ': generated patch tray-clear-on-pagehide-only postcondition failed: expected exactly 2 "clearOnUnload" identifiers and one pagehide call, got identifiers='
            + afterIdentifiers.length + ', declarations=' + afterDeclarations.length + ', callSites=' + afterCallSites + ', pagehideCalls=' + pagehideCalls.length,
          )
        }
        return patched
      },
    }),
  ]),
  'task-agents': Object.freeze([
    Object.freeze({
      id: 'delegate-agent-card-and-live-status',
      description: 'Register the delegate_agent wire name for the existing Card, read preset from args.agent/meta.agent, and keep a live child status when the parent call is aborted/stopped.',
      apply(source, label) {
        let patched = source

        const presetFrom = "        const preset = textArg(args, 'agent_preset') ?? textArg(args, 'subagent_type')"
        const presetTo = [
          "        // delegate_agent passes the preset as `agent`; send_message uses `agent` as the target child name.",
          "        // Isolate the args.agent fallback to delegate_agent so other toolviews do not gain new semantics.",
          "        const preset = textArg(args, 'agent_preset') ?? textArg(args, 'subagent_type') ?? (!pinging && toolName === 'delegate_agent' ? textArg(args, 'agent') : undefined)",
        ].join('\n')
        if (patched.split(presetFrom).length - 1 !== 1) {
          throw new Error(label + ': delegate-agent-card-and-live-status precondition failed: preset line not found exactly once')
        }
        patched = patched.replace(presetFrom, presetTo)

        const nameFrom = [
          "        const agentName = preset",
          "          ?? targetAgent",
          "          ?? (toolName === 'subagent_fork' ? 'Fork' : 'General')",
        ].join('\n')
        const nameTo = [
          "        const agentName = preset",
          "          ?? (!pinging ? metaText(block, 'agent') : undefined)",
          "          ?? targetAgent",
          "          ?? (toolName === 'subagent_fork' ? 'Fork' : 'General')",
        ].join('\n')
        if (patched.split(nameFrom).length - 1 !== 1) {
          throw new Error(label + ': delegate-agent-card-and-live-status precondition failed: agentName block not found exactly once')
        }
        patched = patched.replace(nameFrom, nameTo)

        const failedFrom = [
          "        const child = entry && list && list.byId ? list.byId[entry.id] : undefined",
          "        const timing = child && child.projectionValues ? child.projectionValues.subagentTiming : undefined",
          "        // The child's own liveness outlives the tool call, which returns as",
          "        // soon as the subagent starts; the session row (or its live timing)",
          "        // is what says whether it still works.",
          "        const childRunning = entry !== undefined",
          "          && ((child && child.running === true) || Boolean(timing && timing.active))",
          "        const failed = Boolean(block && block.kind === 'tool-result' && block.isError)",
          "        const callRunning = !block || block.kind !== 'tool-result'",
        ].join('\n')
        const failedTo = [
          "        // A stale catalog entry can share name/label with this call (name reuse, old label match).",
          "        // Trust only an association provably tied to THIS call: a catalog entry created at/after",
          "        // this call started, or (when createdAt is unavailable) authoritative activation meta",
          "        // on this block. Never treat a bare same-name/label match as proof of a created child.",
          "        const activationMeta = (typeof resultName === 'string' && resultName.trim().length > 0)",
          "          || (!pinging && typeof metaText(block, 'agent') === 'string' && metaText(block, 'agent').trim().length > 0)",
          "        const callStart = typeof block?.callTime === 'number' ? block.callTime : callTime",
          "        const createdAt = entry && typeof entry.createdAt === 'number' ? entry.createdAt : undefined",
          "        const freshForCall = createdAt !== undefined && typeof callStart === 'number'",
          "          ? createdAt >= callStart - 2000",
          "          : undefined",
          "        const trusted = entry !== undefined && (freshForCall === true || (freshForCall === undefined && activationMeta))",
          "        const child = trusted && list && list.byId ? list.byId[entry.id] : undefined",
          "        const timing = child && child.projectionValues ? child.projectionValues.subagentTiming : undefined",
          "        // The child's own liveness outlives the tool call, which returns as",
          "        // soon as the subagent starts; the session row (or its live timing)",
          "        // is what says whether it still works.",
          "        const childRunning = trusted",
          "          && ((child && child.running === true) || Boolean(timing && timing.active))",
          "        const parentFailed = Boolean(block && block.kind === 'tool-result' && block.isError)",
          "        // A parent wait/stop can abort the tool call while the child keeps running.",
          "        // Prefer the child's observed lifecycle over the parent's abort so a live child",
          "        // is not painted failed; a real launch error (no child observed for THIS call) stays failed.",
          "        const failed = parentFailed && !childRunning && !trusted",
          "        const callRunning = !block || block.kind !== 'tool-result'",
        ].join('\n')
        if (patched.split(failedFrom).length - 1 !== 1) {
          throw new Error(label + ': delegate-agent-card-and-live-status precondition failed: failed/running block not found exactly once')
        }
        patched = patched.replace(failedFrom, failedTo)

        const regFrom = [
          "        // This package's host half registers an OpenCode-style `task` delegation",
          "        // tool; it carries the agent in `subagent_type` instead of a preset.",
          "        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({",
          "          name: 'tool.call.toolview',",
          "          key: 'task',",
          "          priority: -1,",
          "          locale: NS,",
          "        }, Card))",
        ].join('\n')
        const regTo = [
          "        // This package's host half registers an OpenCode-style `task` delegation",
          "        // tool; it carries the agent in `subagent_type` instead of a preset.",
          "        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({",
          "          name: 'tool.call.toolview',",
          "          key: 'task',",
          "          priority: -1,",
          "          locale: NS,",
          "        }, Card))",
          "        // The DSH agent-delegate host tool uses wire name `delegate_agent` and",
          "        // carries the preset in args.agent / meta.agent.",
          "        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({",
          "          name: 'tool.call.toolview',",
          "          key: 'delegate_agent',",
          "          priority: -1,",
          "          locale: NS,",
          "        }, Card))",
        ].join('\n')
        if (patched.split(regFrom).length - 1 !== 1) {
          throw new Error(label + ': delegate-agent-card-and-live-status precondition failed: task registration block not found exactly once')
        }
        patched = patched.replace(regFrom, regTo)

        // Postconditions.
        if (patched.split("key: 'delegate_agent',").length - 1 !== 1) {
          throw new Error(label + ': delegate-agent-card-and-live-status postcondition failed: delegate_agent key not registered exactly once')
        }
        if (patched.split("const failed = parentFailed && !childRunning && !trusted").length - 1 !== 1) {
          throw new Error(label + ': delegate-agent-card-and-live-status postcondition failed: live-child status guard missing')
        }
        if (patched.split("const trusted = entry !== undefined && (freshForCall === true || (freshForCall === undefined && activationMeta))").length - 1 !== 1) {
          throw new Error(label + ': delegate-agent-card-and-live-status postcondition failed: trusted association guard missing')
        }
        if (patched.split("(!pinging && toolName === 'delegate_agent' ? textArg(args, 'agent') : undefined)").length - 1 !== 1) {
          throw new Error(label + ': delegate-agent-card-and-live-status postcondition failed: preset agent arg guard missing')
        }
        if (patched.split("(!pinging ? metaText(block, 'agent') : undefined)").length - 1 !== 1) {
          throw new Error(label + ': delegate-agent-card-and-live-status postcondition failed: meta.agent fallback missing')
        }
        return patched
      },
    }),
  ]),
})

const HELPER_SOURCE = [
  '    const defs = new Map();',
  '    const cache = new Map();',
  '',
  '    // Внутренний реестр: сюда вендоренные скрипты пишут свои определения',
  '    // вместо глобальной регистрации через window.__ModuleLoader__.load.',
  '    const __dshRegister = (registration) => {',
  '      if (registration === null || typeof registration !== \'object\') {',
  '        throw new TypeError(\'[dsh-opencode-old-ui] __dshRegister: registration must be an object\');',
  '      }',
  '      const { id, factory } = registration;',
  '      if (typeof id !== \'string\' || id.trim() === \'\') {',
  '        throw new TypeError(\'[dsh-opencode-old-ui] __dshRegister: registration.id must be a non-empty string\');',
  '      }',
  '      if (typeof factory !== \'function\') {',
  '        throw new TypeError(\'[dsh-opencode-old-ui] __dshRegister: registration.factory for \' + id + \' must be a function\');',
  '      }',
  '      if (defs.has(id)) {',
  '        throw new Error(\'[dsh-opencode-old-ui] __dshRegister: duplicate client module id \' + id);',
  '      }',
  '      defs.set(id, registration);',
  '    };',
  '',
  '    // Ленивая материализация: factory вызывается при первом монтировании,',
  '    // результат кэшируется; повторный toggle OFF→ON получает тот же плагин.',
  '    const materialize = (id) => {',
  '      if (cache.has(id)) return cache.get(id);',
  '      const registration = defs.get(id);',
  '      if (registration === undefined) {',
  '        throw new Error(\'[dsh-opencode-old-ui] client module is not registered: \' + id);',
  '      }',
  '      const plugin = registration.factory(require);',
  '      cache.set(id, plugin);',
  '      return plugin;',
  '    };',
].join('\n')

function sha256(value) {
  return createHash('sha256').update(value).digest('hex')
}

function normalizeNewlines(text) {
  return text.replace(/\r\n?/g, '\n')
}

function assertRelativeSourcePath(value, key) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error('manifest: sourcePath is missing for vendor "' + key + '"')
  }
  if (path.posix.isAbsolute(value) || path.win32.isAbsolute(value) || /^[A-Za-z]:/.test(value)) {
    throw new Error('manifest: sourcePath for vendor "' + key + '" must be relative/descriptive, not absolute')
  }
}

function validateManifest(manifest) {
  if (manifest === null || typeof manifest !== 'object' || !Array.isArray(manifest.files)) {
    throw new Error('manifest: expected an object with a files array')
  }
  if (manifest.files.length !== EXPECTED_VENDOR_KEYS.length) {
    throw new Error(
      'manifest: expected ' + EXPECTED_VENDOR_KEYS.length + ' vendor entries, got ' + manifest.files.length,
    )
  }
  const seenKeys = new Set()
  const seenPackages = new Set()
  for (const entry of manifest.files) {
    if (entry === null || typeof entry !== 'object') {
      throw new Error('manifest: every vendor entry must be an object')
    }
    const { key, pkgName, version, sourcePath, license, sha256: expectedSha, registrationCount, snapshot } = entry
    if (typeof key !== 'string' || !/^[a-z0-9-]+$/.test(key)) {
      throw new Error('manifest: invalid vendor key ' + JSON.stringify(key))
    }
    if (seenKeys.has(key)) throw new Error('manifest: duplicate vendor key "' + key + '"')
    seenKeys.add(key)
    if (typeof pkgName !== 'string' || pkgName.trim() === '') {
      throw new Error('manifest: pkgName is missing for vendor "' + key + '"')
    }
    if (seenPackages.has(pkgName)) throw new Error('manifest: duplicate pkgName "' + pkgName + '"')
    seenPackages.add(pkgName)
    if (typeof version !== 'string' || version.trim() === '') {
      throw new Error('manifest: version is missing for vendor "' + key + '"')
    }
    assertRelativeSourcePath(sourcePath, key)
    if (!Object.hasOwn(entry, 'license') || (typeof license !== 'string' && license !== null)) {
      throw new Error('manifest: license must be a string or null for vendor "' + key + '"')
    }
    if (typeof expectedSha !== 'string' || !/^[0-9a-f]{64}$/.test(expectedSha)) {
      throw new Error('manifest: invalid sha256 for vendor "' + key + '"')
    }
    if (registrationCount !== 1) {
      throw new Error('manifest: registrationCount must be 1 for vendor "' + key + '", got ' + registrationCount)
    }
    if (snapshot !== key + '/client.js') {
      throw new Error('manifest: snapshot path must be "' + key + '/client.js" for vendor "' + key + '"')
    }
    if (entry.locallyModified !== undefined && typeof entry.locallyModified !== 'boolean') {
      throw new Error('manifest: locallyModified must be a boolean for vendor "' + key + '"')
    }
    const localModifications = entry.localModifications ?? []
    if (!Array.isArray(localModifications)) {
      throw new Error('manifest: localModifications must be an array for vendor "' + key + '"')
    }
    if (entry.locallyModified === true && localModifications.length === 0) {
      throw new Error('manifest: locallyModified vendor "' + key + '" must declare localModifications')
    }
    if (entry.locallyModified !== true && localModifications.length > 0) {
      throw new Error('manifest: localModifications for vendor "' + key + '" require locallyModified: true')
    }
    for (const modification of localModifications) {
      if (modification === null || typeof modification !== 'object'
        || typeof modification.id !== 'string' || modification.id.trim() === ''
        || typeof modification.description !== 'string' || modification.description.trim() === '') {
        throw new Error('manifest: invalid localModifications entry for vendor "' + key + '"')
      }
    }
    const localModificationIds = localModifications.map((modification) => modification.id)
    if (new Set(localModificationIds).size !== localModificationIds.length) {
      throw new Error('manifest: duplicate localModifications id for vendor "' + key + '"')
    }
    const supportedPatches = VENDOR_GENERATED_PATCHES[key] ?? []
    const declaredPatches = entry.generatedPatches ?? []
    if (!Array.isArray(declaredPatches)) {
      throw new Error('manifest: generatedPatches must be an array for vendor "' + key + '"')
    }
    const declaredPatchIds = declaredPatches.map((patch) => {
      if (patch === null || typeof patch !== 'object' || typeof patch.id !== 'string' || patch.id.trim() === '') {
        throw new Error('manifest: invalid generatedPatches entry for vendor "' + key + '"')
      }
      return patch.id
    })
    const supportedPatchIds = supportedPatches.map((patch) => patch.id)
    if (declaredPatchIds.join('|') !== supportedPatchIds.join('|')) {
      throw new Error(
        'manifest: generatedPatches mismatch for vendor "' + key + '" (declared: '
        + JSON.stringify(declaredPatchIds) + ', supported: ' + JSON.stringify(supportedPatchIds) + ')',
      )
    }
  }
  for (const key of EXPECTED_VENDOR_KEYS) {
    if (!seenKeys.has(key)) throw new Error('manifest: missing required vendor "' + key + '"')
  }
}

async function readAuthoredModule(filePath, label, declaration) {
  let raw
  try {
    raw = await readFile(filePath)
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      throw new Error(label + ' is missing; expected a top-level function declaration')
    }
    throw error
  }
  const text = normalizeNewlines(raw.toString('utf8'))
  if (!declaration.test(text)) {
    throw new Error(
      label + ' must define the expected top-level function declaration '
      + '(createOldUiSettingsFormPlugin(require) or createOldUiRoot(require))',
    )
  }
  try {
    new vm.Script(text, { filename: label })
  } catch (error) {
    throw new Error('syntax error in ' + label + ': ' + error.message)
  }
  return { text, sha256: sha256(raw) }
}

function renderHeader(vendorEntries, settingsForm, root) {
  const lines = [
    '/*!',
    ' * GENERATED FILE — DO NOT EDIT. Rebuild with: node scripts/build-client.mjs',
    ' * ' + PACKAGE_ID + ' — client bundle',
    ' *',
    ' * Vendored snapshots (raw sha256):',
  ]
  for (const entry of vendorEntries) {
    lines.push(' *   ' + entry.pkgName + '@' + entry.version + ' sha256:' + entry.sha256)
  }
  const locallyModified = vendorEntries.filter((entry) => entry.locallyModified === true)
  if (locallyModified.length > 0) {
    lines.push(' * Local vendor modifications (snapshot bytes differ from upstream):')
    for (const entry of locallyModified) {
      lines.push(' *   ' + entry.pkgName + '@' + entry.version + ' snapshot:' + entry.snapshot
        + ' local-modifications:' + entry.localModifications.map((modification) => modification.id).join(','))
    }
  }
  const patched = vendorEntries.flatMap((entry) => (entry.generatedPatches ?? []).map((patch) => ({ entry, patch })))
  if (patched.length > 0) {
    lines.push(' * Generated behavior patches (raw snapshots unchanged):')
    for (const { entry, patch } of patched) {
      lines.push(' *   ' + entry.pkgName + '@' + entry.version + ' patch:' + patch.id)
    }
  }
  lines.push(' * Authored modules (raw sha256):')
  lines.push(' *   settings-form sha256:' + settingsForm.sha256)
  lines.push(' *   root sha256:' + root.sha256)
  lines.push(' */')
  return lines.join('\n')
}

async function buildInMemory() {
  const manifestRaw = await readFile(MANIFEST_PATH, 'utf8')
  const manifest = JSON.parse(manifestRaw)
  validateManifest(manifest)

  const vendorEntries = []
  const vendorBlocks = []
  for (const entry of manifest.files) {
    const label = 'vendor/client/' + entry.snapshot
    const raw = await readFile(path.join(VENDOR_DIR, entry.snapshot))
    const actualSha = sha256(raw)
    if (actualSha !== entry.sha256) {
      throw new Error(
        'SHA-256 mismatch for ' + label + ': expected ' + entry.sha256 + ', got ' + actualSha,
      )
    }
    let prepared = normalizeNewlines(raw.toString('utf8'))
    for (const patch of VENDOR_GENERATED_PATCHES[entry.key] ?? []) {
      prepared = patch.apply(prepared, label)
    }
    const occurrenceCount = prepared.split(REGISTRATION_TOKEN).length - 1
    if (occurrenceCount !== 1) {
      throw new Error(
        label + ': expected exactly one "' + REGISTRATION_TOKEN + '", found ' + occurrenceCount,
      )
    }
    const rewritten = prepared.replace(REGISTRATION_TOKEN, '__dshRegister(')
    if (rewritten.includes(REGISTRATION_TOKEN)) {
      throw new Error(label + ': loader registration token still present after rewrite')
    }
    vendorEntries.push(entry)
    vendorBlocks.push({
      entry,
      code: [
        '    // ── vendor snapshot' + (entry.locallyModified === true ? ' (locally modified)' : '')
          + ': ' + entry.key + ' — ' + entry.pkgName + '@' + entry.version
          + ' sha256:' + entry.sha256
          + (entry.locallyModified === true
            ? ' local-modifications:' + entry.localModifications.map((modification) => modification.id).join(',')
            : '')
          + ((entry.generatedPatches ?? []).length > 0
            ? ' patches:' + entry.generatedPatches.map((patch) => patch.id).join(',')
            : '')
          + ' ──',
        rewritten.trimEnd() + ';',
      ].join('\n'),
    })
  }

  const settingsForm = await readAuthoredModule(
    SETTINGS_FORM_PATH,
    'src/client/settings-form.js',
    SETTINGS_FORM_DECLARATION,
  )
  const root = await readAuthoredModule(ROOT_PATH, 'src/client/root.js', ROOT_DECLARATION)

  const parts = []
  parts.push(renderHeader(vendorEntries, settingsForm, root))
  parts.push('window.__ModuleLoader__.load({')
  parts.push("  id: '" + PACKAGE_ID + "',")
  parts.push('  factory(require) {')
  parts.push(HELPER_SOURCE)
  for (const block of vendorBlocks) {
    parts.push('')
    parts.push(block.code)
  }
  parts.push('')
  parts.push('    // ── authored settings form: src/client/settings-form.js ──')
  parts.push(settingsForm.text.trimEnd())
  parts.push('')
  parts.push('    // ── authored root composer: src/client/root.js ──')
  parts.push(root.text.trimEnd())
  parts.push('')
  parts.push('    return createOldUiRoot(require);')
  parts.push('  },')
  parts.push('});')
  parts.push('')

  const code = parts.join('\n')
  const topLevelRegistrations = code.split(REGISTRATION_TOKEN).length - 1
  if (topLevelRegistrations !== 1) {
    throw new Error('generated bundle must contain exactly one top-level loader call, got ' + topLevelRegistrations)
  }
  try {
    new vm.Script(code, { filename: 'lib/client.js' })
  } catch (error) {
    throw new Error('generated bundle failed to parse: ' + error.message)
  }
  return { code, vendorEntries, settingsForm, root }
}

async function atomicWrite(filePath, contents) {
  await mkdir(path.dirname(filePath), { recursive: true })
  const tempPath = path.join(
    path.dirname(filePath),
    '.' + path.basename(filePath) + '.tmp-' + process.pid + '-' + randomUUID(),
  )
  await writeFile(tempPath, contents, 'utf8')
  try {
    await rename(tempPath, filePath)
  } catch (error) {
    await unlink(tempPath).catch(() => {})
    throw error
  }
}

async function main() {
  const args = process.argv.slice(2)
  const allowed = new Set(['--check'])
  const unknown = args.find((arg) => !allowed.has(arg))
  if (unknown !== undefined) {
    throw new Error('unknown argument: ' + unknown + ' (supported: --check)')
  }
  const checkOnly = args.includes('--check')
  const result = await buildInMemory()
  const outputSha = sha256(result.code)
  const outputBytes = Buffer.byteLength(result.code, 'utf8')

  if (checkOnly) {
    let current
    try {
      current = await readFile(OUTPUT_PATH)
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        console.error('check failed: lib/client.js is missing; run node scripts/build-client.mjs')
        process.exitCode = 1
        return
      }
      throw error
    }
    if (!current.equals(Buffer.from(result.code, 'utf8'))) {
      console.error(
        'check failed: lib/client.js is out of date (expected ' + outputBytes + ' bytes sha256:' + outputSha
        + ', found ' + current.length + ' bytes sha256:' + sha256(current) + '); rebuild it',
      )
      process.exitCode = 1
      return
    }
    console.log('check: OK — lib/client.js is up to date (' + outputBytes + ' bytes, sha256:' + outputSha + ')')
    return
  }

  await atomicWrite(OUTPUT_PATH, result.code)
  console.log('build: wrote lib/client.js (' + outputBytes + ' bytes, sha256:' + outputSha + ')')
}

export { normalizeNewlines, VENDOR_GENERATED_PATCHES }

// При импорте из unit-тестов (helper guard) CLI не запускаем.
const entryPath = process.argv[1] === undefined ? '' : path.resolve(process.argv[1])
const modulePath = path.resolve(fileURLToPath(import.meta.url))
const enteredDirectly = process.platform === 'win32'
  ? entryPath.toLowerCase() === modulePath.toLowerCase()
  : entryPath === modulePath
if (enteredDirectly) {
  main().catch((error) => {
    console.error('build-client failed: ' + (error && error.message ? error.message : String(error)))
    process.exitCode = 1
  })
}
