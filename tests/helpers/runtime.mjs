/**
 * Test-only resolver for DSH runtime peers.
 *
 * The package declares @deepseek-ai/schemastery and @deepseek-ai/dsh-tools as
 * peers: DSH provides them at runtime, the repository has no node_modules.
 * Node's resolve hooks map those two bare specifiers to the locally installed
 * DSH runtime so tests can import the real lib/ modules with plain node --test.
 * Override discovery with DSH_RUNTIME_MODULES=<.../dsh/node_modules>.
 */
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

function findRuntimeModules() {
  const candidates = [
    process.env.DSH_RUNTIME_MODULES,
    process.env.DSH_RUNTIME_DIR ? join(process.env.DSH_RUNTIME_DIR, 'node_modules') : undefined,
    process.env.LOCALAPPDATA
      ? join(process.env.LOCALAPPDATA, 'Programs', 'DeepSeek Harness', 'resources', 'app.asar', 'dsh', 'node_modules')
      : undefined,
    join(homedir(), 'AppData', 'Local', 'Programs', 'DeepSeek Harness', 'resources', 'app.asar', 'dsh', 'node_modules'),
  ].filter(Boolean)
  for (const candidate of candidates) {
    if (existsSync(join(candidate, '@deepseek-ai', 'schemastery', 'package.json'))) return candidate
  }
  throw new Error('DSH runtime node_modules not found; set DSH_RUNTIME_MODULES to <.../dsh/node_modules>')
}

export const runtimeModules = findRuntimeModules()
const hooks = {
  '@deepseek-ai/schemastery': pathToFileURL(join(runtimeModules, '@deepseek-ai', 'schemastery', 'lib', 'index.mjs')).href,
  '@deepseek-ai/dsh-tools': pathToFileURL(join(runtimeModules, '@deepseek-ai', 'dsh-tools', 'lib', 'index.js')).href,
}
registerHooks({
  resolve(specifier, context, nextResolve) {
    const url = hooks[specifier]
    if (url !== undefined) return { url, shortCircuit: true }
    return nextResolve(specifier, context)
  },
})

export const repoRoot = new URL('../../', import.meta.url)
export const libUrl = (relativePath) => new URL('../../lib/' + relativePath, import.meta.url).href
