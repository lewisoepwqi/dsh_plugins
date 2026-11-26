/** Host half of the Remote SSH bundle: saved profiles, native OpenSSH, tasks, and tunnels. */

import { createRemoteSshRoute } from './lib/api.js'
import { RemoteSshManager } from './lib/manager.js'
import { createRemoteSshTool } from './lib/tool.js'

export const name = 'remote-ssh'
export const inject = ['tools', 'webServer', 'credentials']

/**
 * Mount the manager, the authenticated page API, and the model-facing tool.
 * @param {import('@deepseek-ai/cordis').Context} ctx - plugin context
 */
export function apply(ctx) {
  const manager = new RemoteSshManager({ credentials: ctx.credentials, logger: ctx.logger })
  ctx.effect(() => () => manager.dispose(), 'remote-ssh: transport cleanup')
  ctx.effect(() => ctx.webServer.register(createRemoteSshRoute(manager)), 'remote-ssh: page API')
  ctx.effect(() => ctx.tools.register(createRemoteSshTool(manager)), 'remote-ssh: model tool')
}
