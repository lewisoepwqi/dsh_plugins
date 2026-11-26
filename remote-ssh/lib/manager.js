/** Connection, task, and tunnel orchestration for the Remote SSH Host plugin. */

import { expandRemotePath, intInRange, newId, RemoteSshError, safeSshToken, shellQuote } from './util.js'
import { ProfileStore } from './store.js'
import { findFreePort, SshTransport } from './ssh.js'
import { pickKeyFile as pickLocalKeyFile } from './picker.js'

const TASK_OUTPUT_LIMIT = 512000
const DEFAULT_TASK_TIMEOUT_SECONDS = 600

function abortError() {
  const error = new Error('Remote SSH operation aborted')
  error.name = 'AbortError'
  return error
}

/** A tail-preserving output buffer used by running tasks. */
class FIFOOutput {
  constructor(maxChars) {
    this.maxChars = maxChars
    this.text = ''
    this.truncated = false
  }

  append(chunk) {
    if (!chunk) return
    const value = String(chunk)
    if (this.text.length + value.length > this.maxChars) {
      this.text = `${this.text}${value}`.slice(-this.maxChars)
      this.truncated = true
    } else {
      this.text += value
    }
  }
}

/** One remote command with its process and streamed output. */
class Task {
  constructor(manager, profile, spec) {
    this.manager = manager
    this.profile = profile
    this.id = newId('task')
    this.profileId = profile.id
    this.command = spec.command
    this.cwd = spec.cwd
    this.timeoutSeconds = spec.timeoutSeconds
    this.startedAt = Date.now()
    this.endedAt = null
    this.status = 'running'
    this.exitCode = null
    this.signal = null
    this.error = null
    this.cancelled = false
    this.forcedTimeout = false
    this.output = new FIFOOutput(TASK_OUTPUT_LIMIT)
    this.child = null
    this.cleanup = null
    this.timer = null
    this.settled = false
    this.completion = new Promise((resolve) => { this.resolveCompletion = resolve })
  }

  /** Public wire view, optionally including the accumulated output. */
  view(includeOutput = true) {
    return {
      id: this.id,
      profileId: this.profileId,
      profileName: this.profile.name,
      command: this.command,
      cwd: this.cwd,
      timeoutSeconds: this.timeoutSeconds,
      startedAt: this.startedAt,
      endedAt: this.endedAt,
      status: this.status,
      exitCode: this.exitCode,
      signal: this.signal,
      ...this.error !== null ? { error: this.error } : {},
      ...includeOutput ? { output: this.output.text, truncated: this.output.truncated } : {},
    }
  }

  /** Finish exactly once, regardless of which event observes the end. */
  settle(status, code, signal, error) {
    if (this.settled) return
    this.settled = true
    if (this.timer !== null) clearTimeout(this.timer)
    this.timer = null
    this.status = status
    this.exitCode = code ?? null
    this.signal = signal ?? null
    this.error = error ?? null
    this.endedAt = Date.now()
    if (this.cleanup !== null) {
      try { this.cleanup() } catch { /* best effort */ }
      this.cleanup = null
    }
    this.resolveCompletion(this)
  }
}

/** One manager per mounted plugin row. */
export class RemoteSshManager {
  constructor({ credentials, logger } = {}) {
    this.logger = logger
    this.store = new ProfileStore(credentials, logger)
    this.transport = new SshTransport({ logger })
    this.connections = new Map()
    this.tasks = new Map()
    this.tunnels = new Map()
    this.connecting = new Map()
  }

  /** Return a live logical connection, connecting first when needed. */
  async ensureConnected(profileId) {
    const existing = this.connections.get(profileId)
    if (existing !== undefined) return existing
    const pending = this.connecting.get(profileId)
    if (pending !== undefined) return pending
    const promise = this.connect(profileId).then(result => result.connection)
    this.connecting.set(profileId, promise)
    try {
      return await promise
    } finally {
      this.connecting.delete(profileId)
    }
  }

  /** Verify one saved profile and record its logical connection. */
  async connect(reference) {
    const profile = await this.store.require(reference)
    const existing = this.connections.get(profile.id)
    if (existing !== undefined) {
      return { profile: this.profileView(profile), connection: existing }
    }
    const { home } = await this.transport.testConnection(profile)
    const connection = { profileId: profile.id, home, connectedAt: Date.now() }
    this.connections.set(profile.id, connection)
    return { profile: this.profileView(profile), connection }
  }

  /** Remove one logical connection and stop its live work. */
  async disconnect(reference) {
    const profile = await this.store.require(reference)
    this.stopTunnelsForProfile(profile.id)
    for (const task of this.tasks.values()) {
      if (task.profileId === profile.id && (task.status === 'running' || task.status === 'starting')) {
        this.cancelTask(task.id, 'profile disconnected')
      }
    }
    this.connections.delete(profile.id)
    return { profileId: profile.id, disconnected: true }
  }

  /** Secret-free profile projection with current connection facts. */
  profileView(profile) {
    const connection = this.connections.get(profile.id)
    const { password, passphrase, hasPassword, hasPassphrase, ...visible } = profile
    return {
      ...visible,
      hasPassword: hasPassword ?? typeof password === 'string',
      hasPassphrase: hasPassphrase ?? typeof passphrase === 'string',
      connected: connection !== undefined,
      ...connection !== undefined ? { home: connection.home, connectedAt: connection.connectedAt } : {},
    }
  }

  /** The complete client-facing state. */
  async state() {
    const profiles = (await this.store.list()).map(profile => this.profileView(profile))
    const tasks = [...this.tasks.values()]
      .sort((left, right) => right.startedAt - left.startedAt)
      .slice(0, 20)
      .map(task => task.view(false))
    const tunnels = [...this.tunnels.values()]
      .sort((left, right) => right.startedAt - left.startedAt)
      .slice(0, 20)
      .map(tunnel => this.tunnelView(tunnel))
    return { profiles, connections: [...this.connections.values()], tasks, tunnels }
  }

  /** Persist a profile; a connected profile is disconnected first so editing cannot leave stale state. */
  async saveProfile(raw) {
    if (typeof raw?.id === 'string' && this.connections.has(raw.id)) await this.disconnect(raw.id)
    const saved = await this.store.save(raw)
    return this.profileView(saved)
  }

  /** Delete a profile and all of its live work. */
  async deleteProfile(reference) {
    const profile = await this.store.find(reference)
    if (profile !== undefined && this.connections.has(profile.id)) await this.disconnect(profile.id)
    const deleted = await this.store.delete(reference)
    return { deleted, profileId: profile?.id }
  }

  /** Read one remote directory. */
  async listDirectory(input) {
    const profile = await this.store.require(input.profile)
    const connection = await this.ensureConnected(profile.id)
    const path = expandRemotePath(input.path || profile.defaultDir || connection.home, connection.home)
    const listing = await this.transport.listDirectory(profile, path, connection.home)
    return {
      profileId: profile.id,
      path: listing.path,
      home: connection.home,
      entries: listing.entries,
      truncated: listing.truncated,
    }
  }

  /** Open the native Windows file dialog and return the chosen private key path. */
  async pickKeyFile(input = {}) {
    return await pickLocalKeyFile(input)
  }

  /** Start one remote command and return its task metadata immediately. */
  async startTask(input) {
    const profile = await this.store.require(input.profile)
    const connection = await this.ensureConnected(profile.id)
    const command = typeof input.command === 'string' ? input.command.trim() : ''
    if (command.length === 0) throw new RemoteSshError('invalid-command', 'Command is required.')
    const timeoutSeconds = intInRange(input.timeoutSeconds, 1, 3600, DEFAULT_TASK_TIMEOUT_SECONDS)
    const cwd = expandRemotePath(input.cwd || profile.defaultDir || connection.home, connection.home)
    const remoteCommand = `cd -- ${shellQuote(cwd)} && exec timeout --signal=TERM --kill-after=5s ${timeoutSeconds}s bash -lc ${shellQuote(command)}`
    const task = new Task(this, profile, { command, cwd, timeoutSeconds })
    let spawned
    try {
      spawned = this.transport.spawnFor(profile, this.transport.buildArgs(profile, { command: remoteCommand }))
    } catch (error) {
      throw new RemoteSshError('ssh-unavailable', `Could not start OpenSSH: ${error.message}`)
    }
    task.child = spawned.child
    task.cleanup = spawned.cleanup
    this.tasks.set(task.id, task)
    task.child.stdout.setEncoding('utf8')
    task.child.stderr.setEncoding('utf8')
    task.child.stdout.on('data', chunk => task.output.append(chunk))
    // OpenSSH's Windows port prints a harmless socket note on normal exit; it is
    // not part of the command's output, so complete stderr lines pass a filter
    // and an unterminated tail is flushed when the process ends.
    let stderrPending = ''
    const stderrFilter = (line) => /^close - IO is still pending/i.test(line) || /^debug\d?:/.test(line)
    const flushStderr = (final) => {
      const lines = stderrPending.split('\n')
      const tail = lines.pop() ?? ''
      for (const line of lines) {
        if (!stderrFilter(line)) task.output.append(`${line}\n`)
      }
      if (final) {
        if (tail.length > 0 && !stderrFilter(tail)) task.output.append(tail)
        stderrPending = ''
      } else {
        stderrPending = tail
      }
    }
    task.child.stderr.on('data', (chunk) => {
      stderrPending += chunk
      if (stderrPending.includes('\n')) flushStderr(false)
    })
    task.child.once('error', (error) => {
      task.settle('failed', null, null, `Could not start OpenSSH: ${error.message}`)
    })
    task.child.once('close', (code, signal) => {
      flushStderr(true)
      if (task.cancelled) {
        task.settle('cancelled', code, signal, 'Cancelled.')
      } else if (task.forcedTimeout || code === 124) {
        task.settle('timeout', code, signal, `Command timed out after ${timeoutSeconds} seconds.`)
      } else if (code === 0) {
        task.settle('done', code, signal, null)
      } else {
        task.settle('failed', code, signal, code === null ? 'SSH command ended without an exit status.' : `Command exited with code ${code}.`)
      }
    })
    task.timer = setTimeout(() => {
      task.forcedTimeout = true
      try { task.child.kill() } catch { /* already stopped */ }
      setTimeout(() => task.settle('timeout', task.exitCode, task.signal, `Command did not exit after ${timeoutSeconds} seconds.`), 5000)
    }, (timeoutSeconds + 20) * 1000)
    this.pruneTasks()
    return task.view(true)
  }

  /** Wait for one task to settle, honoring the caller's cancellation signal. */
  async waitTask(taskId, { signal } = {}) {
    const task = this.tasks.get(taskId)
    if (task === undefined) throw new RemoteSshError('task-not-found', 'The remote task is no longer available.')
    if (task.settled) return task
    if (signal !== undefined && signal.aborted) {
      this.cancelTask(taskId, 'tool call aborted')
      throw abortError()
    }
    return await new Promise((resolve, reject) => {
      const onAbort = () => {
        signal?.removeEventListener('abort', onAbort)
        this.cancelTask(taskId, 'tool call aborted')
        reject(abortError())
      }
      signal?.addEventListener('abort', onAbort, { once: true })
      task.completion.then((settled) => {
        signal?.removeEventListener('abort', onAbort)
        resolve(settled)
      }, (error) => {
        signal?.removeEventListener('abort', onAbort)
        reject(error)
      })
    })
  }

  /** Cancel one task and keep its record for polling. */
  cancelTask(taskId, reason = 'Cancelled by the user.') {
    const task = this.tasks.get(taskId)
    if (task === undefined) throw new RemoteSshError('task-not-found', 'The remote task is no longer available.')
    if (task.settled) return task.view(true)
    task.cancelled = true
    task.error = reason
    task.status = 'cancelled'
    if (task.child !== null) {
      try { task.child.kill() } catch { /* already stopped */ }
      setTimeout(() => task.settle('cancelled', task.exitCode, task.signal, reason), 3000)
    } else {
      task.settle('cancelled', null, null, reason)
    }
    return task.view(true)
  }

  /** Read the current state and output of one task. */
  pollTask(taskId) {
    const task = this.tasks.get(taskId)
    if (task === undefined) throw new RemoteSshError('task-not-found', 'The remote task is no longer available.')
    return task.view(true)
  }

  /** List recent task metadata, newest first. */
  listTasks(profileId) {
    return [...this.tasks.values()]
      .filter(task => profileId === undefined || task.profileId === profileId)
      .sort((left, right) => right.startedAt - left.startedAt)
      .slice(0, 20)
      .map(task => task.view(false))
  }

  /** Start a local port forward and remember it. */
  async startTunnel(input) {
    const profile = await this.store.require(input.profile)
    await this.ensureConnected(profile.id)
    const remoteHost = typeof input.remoteHost === 'string' && input.remoteHost.trim().length > 0
      ? safeSshToken(input.remoteHost, 'Remote host')
      : '127.0.0.1'
    const remotePort = intInRange(input.remotePort, 1, 65535, 0)
    if (remotePort === 0) throw new RemoteSshError('invalid-tunnel', 'Remote port must be from 1 to 65535.')
    let localPort = input.localPort === undefined || input.localPort === null || input.localPort === ''
      ? 0
      : intInRange(input.localPort, 1, 65535, 0)
    if (localPort === 0) localPort = await findFreePort()
    for (const tunnel of this.tunnels.values()) {
      if (tunnel.status === 'running' && tunnel.localPort === localPort) {
        throw new RemoteSshError('tunnel-port-busy', `Local port ${localPort} is already used by another Remote SSH tunnel.`)
      }
    }
    const started = await this.transport.startTunnel(profile, { localPort, remoteHost, remotePort })
    const tunnel = {
      id: started.id,
      profileId: profile.id,
      profileName: profile.name,
      localPort,
      remoteHost,
      remotePort,
      status: 'running',
      startedAt: Date.now(),
      endedAt: null,
      error: null,
      child: started.child,
      cleanup: started.cleanup,
      stderr: started.stderr,
    }
    this.tunnels.set(tunnel.id, tunnel)
    started.child.once('exit', (code, signal) => {
      if (tunnel.status !== 'running') return
      tunnel.endedAt = Date.now()
      tunnel.status = code === 0 && signal === null ? 'stopped' : 'failed'
      if (tunnel.status === 'failed') tunnel.error = `SSH tunnel exited with code ${String(code)}${signal ? ` (${signal})` : ''}.`
      try { tunnel.cleanup() } catch { /* best effort */ }
      this.transport.forgetTunnel(tunnel.id)
    })
    started.child.once('error', (error) => {
      tunnel.status = 'failed'
      tunnel.error = `Could not start OpenSSH: ${error.message}`
      tunnel.endedAt = Date.now()
      this.transport.forgetTunnel(tunnel.id)
    })
    return this.tunnelView(tunnel)
  }

  /** Stop one local forward. */
  stopTunnel(tunnelId) {
    const tunnel = this.tunnels.get(tunnelId)
    if (tunnel === undefined) throw new RemoteSshError('tunnel-not-found', 'The tunnel no longer exists.')
    if (tunnel.status === 'running') {
      tunnel.status = 'stopped'
      tunnel.endedAt = Date.now()
      try { tunnel.child.kill() } catch { /* already stopped */ }
      try { tunnel.cleanup() } catch { /* best effort */ }
      this.transport.forgetTunnel(tunnel.id)
    }
    return this.tunnelView(tunnel)
  }

  /** Stop every running tunnel for a profile. */
  stopTunnelsForProfile(profileId) {
    for (const tunnel of this.tunnels.values()) {
      if (tunnel.profileId === profileId && tunnel.status === 'running') this.stopTunnel(tunnel.id)
    }
  }

  /** List tunnels, active first, with stale stopped records pruned at read time. */
  listTunnels(profileId) {
    for (const [id, tunnel] of this.tunnels) {
      if (tunnel.status !== 'running' && tunnel.endedAt !== null && Date.now() - tunnel.endedAt > 10 * 60 * 1000) {
        this.tunnels.delete(id)
      }
    }
    return [...this.tunnels.values()]
      .filter(tunnel => profileId === undefined || tunnel.profileId === profileId)
      .sort((left, right) => (right.status === 'running' ? 1 : 0) - (left.status === 'running' ? 1 : 0) || right.startedAt - left.startedAt)
      .map(tunnel => this.tunnelView(tunnel))
  }

  /** Public tunnel shape; process handles never leave the Host. */
  tunnelView(tunnel) {
    return {
      id: tunnel.id,
      profileId: tunnel.profileId,
      profileName: tunnel.profileName,
      localPort: tunnel.localPort,
      remoteHost: tunnel.remoteHost,
      remotePort: tunnel.remotePort,
      status: tunnel.status,
      url: `http://127.0.0.1:${tunnel.localPort}`,
      startedAt: tunnel.startedAt,
      endedAt: tunnel.endedAt,
      ...tunnel.error !== null ? { error: tunnel.error } : {},
    }
  }

  /** Keep the task registry bounded. */
  pruneTasks() {
    const settled = [...this.tasks.values()].filter(task => task.settled)
    if (settled.length <= 30) return
    settled.sort((left, right) => left.endedAt - right.endedAt)
    for (const task of settled.slice(0, settled.length - 30)) this.tasks.delete(task.id)
  }

  /** Stop everything this manager owns. */
  dispose() {
    for (const tunnel of this.tunnels.values()) {
      if (tunnel.status === 'running') {
        try { tunnel.child.kill() } catch { /* best effort */ }
        try { tunnel.cleanup() } catch { /* best effort */ }
      }
    }
    this.tunnels.clear()
    for (const task of this.tasks.values()) {
      if (!task.settled) {
        try { task.child?.kill() } catch { /* best effort */ }
        try { task.cleanup?.() } catch { /* best effort */ }
      }
    }
    this.tasks.clear()
    this.connections.clear()
    this.transport.dispose()
  }
}

export { DEFAULT_TASK_TIMEOUT_SECONDS }

