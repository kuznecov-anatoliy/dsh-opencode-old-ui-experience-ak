/**
 * Named agent delegation: one model-facing tool that starts a subagent
 * composed from an Agent Preset chosen by id or display name. The preset
 * catalog is contributed to the system prompt, because a tool schema is
 * fixed at registration while presets register asynchronously.
 */
import { defineTool, ToolContextUnavailableError } from '@deepseek-ai/dsh-tools'
import z from '@deepseek-ai/schemastery'

export const name = 'agent-delegate'
export const inject = ['tools', 'subagents', 'systemPrompt']

export const Config = z.object({
  provider: z.string().default('spawn'),
  toolName: z.string().default('delegate_agent'),
})

/**
 * Render the preset catalog for the system prompt.
 * @param rows - Agent presets as the registry lists them.
 * @returns The catalog text, or an empty string when the registry has none.
 */
function renderCatalog(rows) {
  if (rows.length === 0) return ''
  const lines = rows.map((row) => {
    const title = row.name === undefined ? '' : ` "${row.name}"`
    const description = row.description === undefined ? '' : ` - ${row.description}`
    const broken = row.broken === undefined ? '' : ` [unusable: ${row.broken}]`
    return `- ${row.id}${title}${description}${broken}`
  })
  return 'Available agents for `delegate_agent` (pass the id or the quoted name):\n' + lines.join('\n')
}

/**
 * Resolve a requested agent by exact id first, then by unique display name.
 * @param rows - Agent presets as the registry lists them.
 * @param requested - Model-supplied id or name.
 * @returns The matching preset row, or `{ id: requested }` when no registry is available.
 * @throws Error when the name is unknown or ambiguous.
 */
function resolveAgent(rows, requested) {
  const query = requested.trim()
  if (rows.length === 0) return { id: query }
  const byId = rows.find((row) => row.id.toLowerCase() === query.toLowerCase())
  if (byId !== undefined) return byId
  const byName = rows.filter((row) => (row.name ?? '').toLowerCase() === query.toLowerCase())
  if (byName.length === 1) return byName[0]
  if (byName.length > 1) {
    throw new Error(`agent "${query}" is ambiguous between ${byName.map((row) => row.id).join(', ')}; pass the preset id instead`)
  }
  const available = rows.map((row) => `${row.id}${row.name === undefined ? '' : ` (${row.name})`}`).join(', ')
  throw new Error(`unknown agent "${query}". Available agents: ${available}`)
}

/**
 * Install the named delegation tool and the preset catalog section.
 * @param ctx - Context that owns the registrations.
 * @param config - Tool name and the subagent provider to start children on.
 */
export function apply(ctx, config) {
  const provider = config.provider ?? 'spawn'
  const toolName = config.toolName ?? 'delegate_agent'
  const rows = []
  let loaded = false

  const load = (presets) => {
    presets.list().then((list) => {
      rows.splice(0, rows.length, ...list)
      loaded = true
    }, (error) => {
      ctx.logger.warn(`agent-delegate: cannot read agent presets: ${error.message}`)
    })
  }
  const presets = ctx.get('agentPresets')
  if (presets !== undefined) load(presets)
  else ctx.inject(['agentPresets'], (child) => { load(child.agentPresets) })

  ctx.systemPrompt.context({
    name: 'agent-delegate:catalog',
    order: ctx.systemPrompt.getContextOrder('SUBAGENT_DELEGATION'),
    text: () => (loaded ? renderCatalog(rows) : ''),
  })

  const definition = defineTool({
    name: toolName,
    host: 'independent',
    description: 'Delegate a task to a named agent: starts a subagent composed from the selected Agent Preset and returns its activation name. Whether the call returns immediately or waits for the child to finish is determined by the active wait policy; use `send_message` to continue the child if it is still running.',
    parameters: {
      description: {
        type: 'string',
        required: true,
        description: 'A short (3-5 word) description of the delegated task, for display. Use the language of the current request.',
      },
      agent: {
        type: 'string',
        required: true,
        description: 'Agent preset id or display name. The current catalog is listed in the system prompt section "Available agents for delegate_agent"; an unknown value fails with the available list.',
      },
      prompt: {
        type: 'string',
        required: true,
        description: 'The complete, self-contained task for the subagent. It does not share this conversation, so include everything it needs.',
      },
      name: {
        type: 'string',
        description: 'Optional short name for the child, unique among the subagents you create: lower-case letters, digits and hyphens, at most 32 characters.',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          kind: { type: 'string', const: 'activation', required: true },
          agent: { type: 'string', required: true },
          name: { type: 'string', required: true },
        },
      },
      render: (_args, value) => [{ type: 'text', text: `started agent ${value.name} (preset ${value.agent})` }],
      presentationMeta: (_args, value) => value,
    },
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      const parent = exec.agent
      if (parent === undefined) throw new ToolContextUnavailableError(`${toolName} requires a calling agent`)
      const current = ctx.get('agentPresets')
      const live = current === undefined ? rows : await current.list()
      const preset = resolveAgent(live, args.agent)
      const started = await ctx.subagents.startActivation({
        provider,
        label: args.description,
        ...(args.name === undefined ? {} : { name: args.name }),
        prompt: [{ type: 'text', text: args.prompt }],
        parent,
        agentPreset: preset.id,
        signal: exec.signal,
        delivery: 'parent',
      })
      return { kind: 'activation', agent: preset.id, name: started.name }
    },
  })
  ctx.effect(() => ctx.tools.register(definition))
}
