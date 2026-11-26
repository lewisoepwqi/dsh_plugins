/**
 * Server workspaces: a saved remote directory opened as its own `dsh web`
 * instance, reached through a same-port SSH forward and shown in an app window.
 *
 * A DSH workspace is a local directory, so the local agent cannot operate on a
 * remote path. This module gives the desktop a first-class entry for a remote
 * project instead: the remote Host runs its own agent there, and this machine
 * only forwards the port and opens the window.
 */

import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { createConnection } from 'node:net'
import { delay, newId, RemoteSshError, shellQuote } from './util.js'

const STATE_KEY = 'remote-ssh/workspaces'
const PORT_FIRST = 3080
const PORT_LAST = 3199
const READY_ATTEMPTS = 20
const READY_POLL_MS = 1200

/** Probe whether a loopback port on this machine accepts a connection. */
function localPortFree(port, timeoutMs = 400) {
  return new Promise((resolve) => {
    let settled = false
    const socket = createConnection({ host: '127.0.0.1', port })
    const done = (value) => {
      if (settled) return
      settled = true
      socket.destroy()
      resolve(value)
    }
    socket.setTimeout(timeoutMs)
    socket.once('connect', () => done(false))
    socket.once('timeout', () => done(true))
    socket.once('error', () => done(true))
  })
}

/** Quote a remote log path while keeping `$HOME` expandable. */
function remoteLogPath(port) {
  return `"$HOME/.dsh/remote-web-${String(port)}.log"`
}

/** Shell expression for a remote directory, expanding a leading `~` under quotes. */
function remoteDirExpr(dir) {
  if (dir === '~') return '"$HOME"'
  if (dir.startsWith('~/')) return `"$HOME"${shellQuote(dir.slice(1))}`
  return shellQuote(dir)
}

/**
 * Stop pattern for `pkill -f`. It must expand to `--port <n>` while the literal
 * text in the command line that carries it stays escaped, so the shell running
 * pkill never matches itself: `[-][-]port` is `--port` as an ERE and contains
 * no bare `--`.
 */
function stopPattern(port) {
  return shellQuote(`[-][-]port ${String(port)}`)
}

/** Locate an installed Chromium browser that can open a chromeless app window. */
function findAppBrowser() {
  const candidates = [
    [process.env['ProgramFiles(x86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe'],
    [process.env.ProgramFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'],
    [process.env.ProgramFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'],
    [process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'],
  ]
  for (const parts of candidates) {
    if (typeof parts[0] !== 'string' || parts[0].length === 0) continue
    const path = join(...parts)
    if (existsSync(path)) return path
  }
  return null
}

/** Validate and normalize one workspace record. */
function normalize(raw, existing, entries) {
  if (typeof raw !== 'object' || raw === null) throw new RemoteSshError('invalid-workspace', 'Workspace data is required.')
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  if (name.length === 0) throw new RemoteSshError('invalid-workspace', 'A workspace name is required.')
  if (name.length > 80) throw new RemoteSshError('invalid-workspace', 'The workspace name must be 80 characters or fewer.')
  if (entries.some(entry => entry.id !== (existing?.id ?? '') && entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new RemoteSshError('duplicate-workspace', `A workspace named "${name}" already exists.`)
  }
  const profileId = typeof raw.profileId === 'string' ? raw.profileId.trim() : ''
  if (profileId.length === 0) throw new RemoteSshError('invalid-workspace', 'Choose the SSH connection this workspace belongs to.')
  const dir = typeof raw.dir === 'string' ? raw.dir.trim() : ''
  if (dir.length === 0) throw new RemoteSshError('invalid-workspace', 'The remote directory is required.')
  if (/[\r\n\u0000]/u.test(dir)) throw new RemoteSshError('invalid-workspace', 'The remote directory cannot contain line breaks.')
  if (!dir.startsWith('/') && dir !== '~' && !dir.startsWith('~/')) {
    throw new RemoteSshError('invalid-workspace', 'The remote directory must be an absolute path or start with ~.')
  }
  return {
    id: existing?.id ?? (typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : newId('workspace')),
    name,
    profileId,
    dir,
    // The port is allocated on first open and then kept, so a restarting Host
    // reuses the same remote instance instead of piling up processes.
    port: existing?.port ?? null,
    url: existing?.url ?? null,
    updatedAt: Date.now(),
  }
}

/** Last path segment, used as the default workspace name. */
function baseName(dir) {
  const parts = dir.split('/').filter(Boolean)
  return parts.length > 0 ? parts[parts.length - 1] : 'workspace'
}

/** A name no existing workspace uses. */
function uniqueName(base, entries) {
  const taken = new Set(entries.map(entry => entry.name.toLocaleLowerCase()))
  const trimmed = base.slice(0, 80)
  if (!taken.has(trimmed.toLocaleLowerCase())) return trimmed
  for (let index = 2; index < 100; index += 1) {
    const candidate = `${base} ${String(index)}`.slice(0, 80)
    if (!taken.has(candidate.toLocaleLowerCase())) return candidate
  }
  return `${base}-${Date.now().toString(36)}`.slice(0, 80)
}

/** The saved server-workspace collection plus its remote lifecycle. */
export class RemoteWorkspaces {
  constructor({ manager, credentials, logger }) {
    this.manager = manager
    this.credentials = credentials
    this.logger = logger
  }

  get transport() {
    return this.manager.transport
  }

  async read() {
    const record = await this.credentials.readRecord(STATE_KEY)
    const payload = record?.payload
    if (payload === undefined || payload === null || !Array.isArray(payload.workspaces)) return []
    return payload.workspaces.filter(entry => typeof entry === 'object' && entry !== null
      && typeof entry.id === 'string' && typeof entry.name === 'string'
      && typeof entry.profileId === 'string' && typeof entry.dir === 'string')
      .map(entry => ({ ...entry, port: Number.isInteger(entry.port) ? entry.port : null }))
  }

  async write(entries) {
    await this.credentials.modifyRecord(STATE_KEY, async () => ({
      kind: 'grant',
      payload: { version: 1, workspaces: entries, updatedAt: Date.now() },
    }))
  }

  /** Every workspace with its live tunnel state, newest first. */
  async list() {
    const entries = await this.read()
    const tunnels = this.manager.listTunnels()
    const running = new Map()
    for (const tunnel of tunnels) {
      if (tunnel.status === 'running' && tunnel.localPort === tunnel.remotePort) {
        running.set(`${tunnel.profileId}:${String(tunnel.localPort)}`, tunnel)
      }
    }
    return entries
      .map(entry => {
        const tunnel = entry.port === null ? undefined : running.get(`${entry.profileId}:${String(entry.port)}`)
        return {
          ...entry,
          running: tunnel !== undefined,
          tunnelId: tunnel?.id ?? null,
        }
      })
      .sort((left, right) => right.updatedAt - left.updatedAt)
  }

  async require(id) {
    const entries = await this.read()
    const entry = entries.find(candidate => candidate.id === id)
    if (entry === undefined) throw new RemoteSshError('workspace-not-found', 'That server workspace no longer exists.')
    return entry
  }

  /** Create or update one workspace; the directory is verified when the profile is connected. */
  async save(raw) {
    let saved
    await this.credentials.modifyRecord(STATE_KEY, async (current) => {
      const payload = current?.payload
      const entries = Array.isArray(payload?.workspaces) ? payload.workspaces : []
      const existing = typeof raw?.id === 'string' && raw.id.length > 0
        ? entries.find(entry => entry.id === raw.id)
        : undefined
      if (typeof raw?.id === 'string' && raw.id.length > 0 && existing === undefined) {
        throw new RemoteSshError('workspace-not-found', 'The workspace to update no longer exists.')
      }
      const profile = await this.manager.store.find(raw?.profileId)
      if (profile === undefined) throw new RemoteSshError('profile-not-found', 'Choose a saved SSH connection for this workspace.')
      const entry = normalize(raw, existing, entries)
      entry.profileId = profile.id
      saved = entry
      const next = existing === undefined
        ? [...entries, entry]
        : entries.map(candidate => candidate.id === existing.id ? entry : candidate)
      return { kind: 'grant', payload: { version: 1, workspaces: next, updatedAt: Date.now() } }
    })
    return saved
  }

  /** Remove one workspace, stopping its tunnel and its remote instance first. */
  async remove(id) {
    const entry = await this.require(id)
    await this.stop(id).catch(() => {})
    const entries = await this.read()
    await this.write(entries.filter(candidate => candidate.id !== id))
    return { removed: true, id }
  }

  /** Remote check for the directory, so a bad path fails with a clear message. */
  async assertDirectory(profile, dir) {
    const result = await this.transport.run(profile, `test -d ${remoteDirExpr(dir)} && echo yes`, { timeoutMs: 15000, maxChars: 512 })
    if (result.code !== 0 || !result.stdout.includes('yes')) {
      throw new RemoteSshError('workspace-dir-missing', `The remote directory does not exist: ${dir}`)
    }
  }

  /** Whether the remote Host already listens on this port. */
  async isListening(profile, port) {
    const result = await this.transport.run(profile, `ss -ltn | grep -c ':${String(port)} ' || true`, { timeoutMs: 15000, maxChars: 512 })
    return result.stdout.trim() !== '0' && result.stdout.trim() !== ''
  }

  /** Choose a port free on both the remote Host and this machine. */
  async allocatePort(profile, entries) {
    const used = new Set(entries.map(entry => entry.port).filter(port => Number.isInteger(port)))
    for (let port = PORT_FIRST; port <= PORT_LAST; port += 1) {
      if (used.has(port)) continue
      if (!await localPortFree(port)) continue
      if (await this.isListening(profile, port)) continue
      return port
    }
    throw new RemoteSshError('workspace-no-port', `No free port between ${String(PORT_FIRST)} and ${String(PORT_LAST)} for a server workspace.`)
  }

  /** Read this workspace's log: the tokenized URL once ready, or the first fatal line. */
  async probeInstance(profile, port) {
    const log = remoteLogPath(port)
    // `grep -o` keeps the "dsh web: " prefix, and only a fatal start line may
    // abort: a missing optional plugin prints "Cannot find package" and still
    // serves, so it is deliberately not in this pattern.
    const command = `printf 'U:'; grep -o "dsh web: http://[^ ]*" ${log} 2>/dev/null | tail -1; printf '\\nE:'; grep -m1 -E 'startup failed|EADDRINUSE' ${log} 2>/dev/null | head -1`
    const result = await this.transport.run(profile, command, { timeoutMs: 15000, maxChars: 4000 })
    const lines = result.stdout.split(/\r?\n/u)
    const urlText = (lines.find(line => line.startsWith('U:')) ?? '').slice(2).trim().replace(/^dsh web:\s*/u, '')
    const failureText = (lines.find(line => line.startsWith('E:')) ?? '').slice(2).trim()
    return {
      url: urlText.startsWith('http://') ? urlText : null,
      failure: failureText,
    }
  }

  /** Stop whichever instance of ours listens on this port. */
  async stopProcess(profile, port) {
    if (!Number.isInteger(port)) return
    try {
      await this.transport.run(profile, `pkill -f -- ${stopPattern(port)} || true`, { timeoutMs: 15000, maxChars: 512 })
    } catch { /* the process may already be gone */ }
  }

  /** Start the remote instance and return its tokenized URL. */
  async startInstance(profile, entry) {
    const port = entry.port
    // A previous attempt may still hold the port; its log carries no usable
    // token, so a fresh process is the only way to get one.
    await this.stopProcess(profile, port)
    // `( ... & )` detaches the child from the SSH channel, so the command returns
    // immediately instead of holding the session open until the server exits.
    const command = `cd ${remoteDirExpr(entry.dir)} && ( setsid nohup dsh --profile web --no-open --port ${String(port)} </dev/null > ${remoteLogPath(port)} 2>&1 & )`
    const started = await this.transport.run(profile, command, { timeoutMs: 20000, maxChars: 4000 })
    if (started.code !== 0) {
      throw new RemoteSshError('workspace-start-failed', `Could not start the remote dsh web instance: ${started.stderr.trim() || `exit code ${String(started.code)}`}`)
    }
    for (let attempt = 0; attempt < READY_ATTEMPTS; attempt += 1) {
      await delay(READY_POLL_MS)
      const probe = await this.probeInstance(profile, port)
      if (probe.url !== null) return probe.url
      if (probe.failure !== '') {
        throw new RemoteSshError('workspace-start-failed', `The remote dsh web instance failed to start: ${probe.failure}`)
      }
    }
    const tail = await this.transport.run(profile, `tail -12 ${remoteLogPath(port)}`, { timeoutMs: 15000, maxChars: 4000 })
    throw new RemoteSshError('workspace-start-timeout', 'The remote dsh web instance did not become ready in time.', {
      log: tail.stdout.trim(),
    })
  }

  /** Reuse the workspace tunnel or create it, always on the same local port. */
  async ensureTunnel(profile, port) {
    const existing = this.manager.listTunnels(profile.id)
      .find(tunnel => tunnel.status === 'running' && tunnel.localPort === port && tunnel.remotePort === port)
    if (existing !== undefined) return existing
    if (!await localPortFree(port)) {
      throw new RemoteSshError('workspace-port-busy', `Local port ${String(port)} is already in use by another program; stop that program or pick another workspace.`)
    }
    return await this.manager.startTunnel({ profile: profile.id, localPort: port, remoteHost: '127.0.0.1', remotePort: port })
  }

  /** Open the workspace in a chromeless app window on this desktop. */
  openWindow(url) {
    const browser = findAppBrowser()
    try {
      if (browser !== null) {
        const child = spawn(browser, [`--app=${url}`, '--window-size=1360,900'], { detached: true, stdio: 'ignore', windowsHide: false })
        child.unref()
        return true
      }
      const child = spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true })
      child.unref()
      return true
    } catch (error) {
      this.logger?.warn?.(`remote-ssh: could not open the workspace window: ${error instanceof Error ? error.message : String(error)}`)
      return false
    }
  }

  /**
   * Bring one workspace up: connect, start the remote instance if needed, forward
   * the port, and open the window.
   */
  async open(id, { window = true } = {}) {
    const entry = await this.require(id)
    const profile = await this.manager.store.require(entry.profileId)
    await this.manager.ensureConnected(profile.id)
    await this.assertDirectory(profile, entry.dir)

    const entries = await this.read()
    if (!Number.isInteger(entry.port)) {
      entry.port = await this.allocatePort(profile, entries)
      await this.write(entries.map(candidate => candidate.id === entry.id ? entry : candidate))
    }

    let url = entry.url ?? null
    if (await this.isListening(profile, entry.port)) {
      // Something holds the port. Only a token from our own log makes it usable;
      // otherwise a stale instance of ours must go, and a foreign process means
      // this workspace has to move to another port.
      const probe = await this.probeInstance(profile, entry.port)
      if (probe.url !== null) {
        url = probe.url
      } else {
        await this.stopProcess(profile, entry.port)
        await delay(600)
        if (await this.isListening(profile, entry.port)) {
          const current = await this.read()
          entry.port = await this.allocatePort(profile, current)
          await this.write(current.map(candidate => candidate.id === entry.id ? { ...candidate, port: entry.port, url: null } : candidate))
        }
        url = null
      }
    }

    if (url === null) url = await this.startInstance(profile, entry)
    if (url !== entry.url) {
      const current = await this.read()
      await this.write(current.map(candidate => candidate.id === entry.id ? { ...candidate, port: entry.port, url } : candidate))
    }

    const tunnel = await this.ensureTunnel(profile, entry.port)
    const opened = window ? this.openWindow(url) : false
    return { id: entry.id, name: entry.name, dir: entry.dir, port: entry.port, url, tunnelId: tunnel.id, windowOpened: opened }
  }

  /**
   * One click from a directory: reuse the workspace saved for it, or create one
   * named after the directory, then open it.
   */
  async openPath(input) {
    const profile = await this.manager.store.require(input.profileId)
    const dir = typeof input.dir === 'string' ? input.dir.trim() : ''
    if (!dir.startsWith('/') && dir !== '~' && !dir.startsWith('~/')) {
      throw new RemoteSshError('invalid-workspace', 'The remote directory must be an absolute path or start with ~.')
    }
    const normalized = dir === '/' ? '/' : dir.replace(/\/+$/u, '')
    const entries = await this.read()
    let entry = entries.find(candidate => candidate.profileId === profile.id && candidate.dir === normalized)
    let created = false
    if (entry === undefined) {
      entry = await this.save({
        name: uniqueName(baseName(normalized), entries),
        profileId: profile.id,
        dir: normalized,
      })
      created = true
    }
    const opened = await this.open(entry.id, { window: input.window !== false })
    return { ...opened, created, name: entry.name }
  }

  /** Stop one workspace's remote instance and its tunnel. */  async stop(id) {
    const entry = await this.require(id)
    const profile = await this.manager.store.find(entry.profileId)
    if (profile !== undefined) {
      for (const tunnel of this.manager.listTunnels(profile.id)) {
        if (tunnel.status === 'running' && tunnel.localPort === entry.port) {
          try { this.manager.stopTunnel(tunnel.id) } catch { /* already stopped */ }
        }
      }
      if (Number.isInteger(entry.port)) await this.stopProcess(profile, entry.port)
    }
    const entries = await this.read()
    await this.write(entries.map(candidate => candidate.id === entry.id ? { ...candidate, url: null } : candidate))
    return { stopped: true, id }
  }
}

export { STATE_KEY }
