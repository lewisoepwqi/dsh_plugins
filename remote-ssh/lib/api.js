/** Authenticated JSON bridge between the Remote SSH page and the Host manager. */

import { RemoteSshError } from './util.js'

const MAX_BODY_BYTES = 96 * 1024
const ROUTE_PATH = '/remote-ssh/api'

/** Read a bounded JSON request body. */
async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) {
      throw new RemoteSshError('body-too-large', 'Request body is too large.')
    }
    chunks.push(chunk)
  }
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (text.length === 0) return {}
  try {
    const value = JSON.parse(text)
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new Error('not an object')
    }
    return value
  } catch {
    throw new RemoteSshError('invalid-json', 'Request body must be a JSON object.')
  }
}

/** Send one JSON response. */
function sendJson(res, status, value) {
  if (res.headersSent) return
  const body = JSON.stringify(value)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.end(body)
}

/** Dispatch one page action against the shared Host manager. */
async function dispatch(manager, action, input) {
  switch (action) {
    case 'state':
      return manager.state()
    case 'profiles/save':
      return manager.saveProfile(input.profile)
    case 'profiles/delete':
      return manager.deleteProfile(input.profile)
    case 'connect':
      return manager.connect(input.profile)
    case 'disconnect':
      return manager.disconnect(input.profile)
    case 'fs/list':
      return manager.listDirectory(input)
    case 'local/pick-file':
      return manager.pickKeyFile(input)
    case 'exec/start':
      return manager.startTask(input)
    case 'exec/poll':
      return manager.pollTask(input.taskId)
    case 'exec/cancel':
      return manager.cancelTask(input.taskId, input.reason)
    case 'exec/list':
      return manager.listTasks(input.profile)
    case 'tunnel/start':
      return manager.startTunnel(input)
    case 'tunnel/stop':
      return manager.stopTunnel(input.tunnelId)
    case 'tunnel/list':
      return manager.listTunnels(input.profile)
    case 'workspace/list':
      return manager.workspaces.list()
    case 'workspace/save':
      return manager.workspaces.save(input.workspace)
    case 'workspace/delete':
      return manager.workspaces.remove(input.workspace)
    case 'workspace/open':
      return manager.workspaces.open(input.workspace, { window: input.window !== false })
    case 'workspace/open-path':
      return manager.workspaces.openPath(input)
    case 'workspace/stop':
      return manager.workspaces.stop(input.workspace)
    default:
      throw new RemoteSshError('unknown-action', `Unknown Remote SSH action: ${String(action)}`)
  }
}

/** Build the exact web route handler for the Remote SSH page. */
export function createRemoteSshRoute(manager) {
  return {
    kind: 'exact',
    path: ROUTE_PATH,
    auth: 'required',
    async handler(req, res) {
      if (req.method !== 'POST') {
        sendJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use POST for Remote SSH actions.' } })
        return
      }
      try {
        const body = await readJson(req)
        const action = typeof body.action === 'string' ? body.action : ''
        delete body.action
        const value = await dispatch(manager, action, body)
        sendJson(res, 200, { ok: true, value })
      } catch (error) {
        if (error instanceof RemoteSshError) {
          sendJson(res, 200, { ok: false, error: { code: error.code, message: error.message } })
          return
        }
        const message = error instanceof Error ? error.message : String(error)
        sendJson(res, 500, { ok: false, error: { code: 'internal-error', message } })
      }
    },
  }
}

export { ROUTE_PATH }
