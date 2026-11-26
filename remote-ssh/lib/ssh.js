/** Native Windows OpenSSH transport: profiles, remote exec, directory listing, and local port forwards. */

import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { createConnection, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import {
  delay, expandLocalPath, newId, normalizeRemotePath, RemoteSshError, shellQuote, OutputBuffer,
} from './util.js'

const DEFAULT_SSH = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'OpenSSH', 'ssh.exe')
// One helper answers every prompt. When the jump host carries its own key, the
// prompt text names that key file, so the helper can route the bastion prompt to
// the jump secret and everything else to the primary one.
const ASKPASS_SCRIPT = [
  '@echo off',
  'setlocal enableextensions',
  'if "%DSH_REMOTE_SSH_ASKPASS_JUMP_MATCH%"=="" goto rssh_primary',
  'echo %* | findstr /I /L /C:"%DSH_REMOTE_SSH_ASKPASS_JUMP_MATCH%" >nul 2>&1',
  'if errorlevel 1 goto rssh_primary',
  'type "%DSH_REMOTE_SSH_ASKPASS_JUMP_FILE%"',
  'exit /b 0',
  ':rssh_primary',
  'type "%DSH_REMOTE_SSH_ASKPASS_FILE%"',
  '',
].join('\r\n')

/** Quote one word of a ProxyCommand line; the client hands that line to a shell. */
function proxyWord(value) {
  const text = String(value)
  return /\s/u.test(text) ? `"${text}"` : text
}

/** Choose the OpenSSH client executable, preferring the Windows system copy. */
function resolveSshPath() {
  const candidates = [process.env.DSH_REMOTE_SSH_EXECUTABLE, DEFAULT_SSH, 'ssh.exe']
  for (const candidate of candidates) {
    if (typeof candidate !== 'string' || candidate.length === 0) continue
    if (candidate === 'ssh.exe' || existsSync(candidate)) return candidate
  }
  return 'ssh.exe'
}

/** Turn SSH stderr into one actionable error. */
export function sshFailure(stderr, code, context = 'SSH command') {
  const lines = String(stderr ?? '')
    .split(/\r?\n/u)
    .filter(line => line.trim().length > 0 && !line.startsWith('debug'))
    .slice(-8)
  const text = lines.join('\n').trim()
  const hint = (() => {
    if (/Host key verification failed/i.test(text)) {
      return 'Host key verification failed. The server key is unknown or changed; compare its fingerprint before updating known_hosts.'
    }
    if (/Permission denied/i.test(text)) {
      return 'SSH authentication failed. Check the username, private key or password, and the server\'s allowed authentication methods.'
    }
    if (/Connection refused/i.test(text)) {
      return 'SSH connection refused. Check that sshd is running and the host and port are correct.'
    }
    if (/Could not resolve hostname|Name or service not known/i.test(text)) {
      return 'SSH could not resolve the server name. Check the host and DNS/VPN settings.'
    }
    if (/Connection timed out|Timeout, server/i.test(text)) {
      return 'SSH connection timed out. Check the network, firewall, and SSH port.'
    }
    if (/Load key|error in libcrypto|bad permissions|UNPROTECTED PRIVATE KEY/i.test(text)) {
      return 'SSH could not read or unlock the private key. Check the key path and passphrase.'
    }
    if (/No such file or directory/i.test(text) && /key/i.test(text)) {
      return 'SSH could not read the private key path. Check that the file exists on this Windows machine.'
    }
    return ''
  })()
  const message = hint || text || `${context} failed with exit code ${String(code)}`
  return new RemoteSshError(
    /Host key|Offending .* key|REMOTE HOST IDENTIFICATION HAS CHANGED/i.test(text) ? 'host-key'
      : /Permission denied/i.test(text) ? 'auth-failed'
        : /refused|timed out|resolve/i.test(text) ? 'unreachable'
          : 'ssh-failed',
    message,
    text.length > 0 ? { stderr: text } : undefined,
  )
}

/** Probe whether a loopback port accepts a TCP connection. */
function probeLocalPort(port, timeoutMs = 700) {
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
    socket.once('connect', () => done(true))
    socket.once('timeout', () => done(false))
    socket.once('error', () => done(false))
  })
}

/** Find one free loopback TCP port for a new forward. */
export async function findFreePort() {
  const server = createServer()
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const address = server.address()
  const port = typeof address === 'object' && address !== null ? address.port : 0
  await new Promise(resolve => server.close(resolve))
  return port
}

/** A live tunnel's transport handle. */
export class SshTransport {
  constructor({ logger } = {}) {
    this.logger = logger
    this.ssh = resolveSshPath()
    this.tempDir = join(tmpdir(), `dsh-remote-ssh-${process.pid}-${randomUUID().slice(0, 8)}`)
    this.askpassPath = join(this.tempDir, 'askpass.cmd')
    this.askpassReady = false
    this.activeTunnels = new Set()
  }

  /** Create the temporary askpass helper on first use. */
  ensureAskpass() {
    if (this.askpassReady) return
    mkdirSync(this.tempDir, { recursive: true, mode: 0o700 })
    writeFileSync(this.askpassPath, ASKPASS_SCRIPT, { encoding: 'ascii', mode: 0o600 })
    this.askpassReady = true
  }

  /** Write one short-lived secret file; an empty secret becomes an empty answer. */
  writeSecret(secret) {
    const file = join(this.tempDir, `secret-${randomUUID().slice(0, 8)}.txt`)
    writeFileSync(file, secret.length > 0 ? `${secret}\n` : '', { encoding: 'utf8', mode: 0o600 })
    return file
  }

  /** Environment for one SSH child, including the askpass secrets when needed. */
  prepare(profile) {
    const env = { ...process.env }
    delete env.SSH_ASKPASS
    delete env.SSH_ASKPASS_REQUIRE
    delete env.DSH_REMOTE_SSH_ASKPASS_FILE
    delete env.DSH_REMOTE_SSH_ASKPASS_JUMP_FILE
    delete env.DSH_REMOTE_SSH_ASKPASS_JUMP_MATCH
    let primary = ''
    if (profile.authMethod === 'password') primary = profile.password ?? ''
    else if (profile.authMethod === 'key') primary = profile.passphrase ?? ''
    // A keyed jump host authenticates in a nested ssh child that inherits this
    // environment, so its passphrase needs its own file and a prompt marker.
    const jumpKeyPath = typeof profile.jump?.keyPath === 'string' ? profile.jump.keyPath : ''
    const jumpSecret = jumpKeyPath.length > 0 ? profile.jump?.passphrase ?? '' : ''
    if (primary.length === 0 && jumpSecret.length === 0) return { env, cleanup: () => {} }
    if (/\r|\n/u.test(primary) || /\r|\n/u.test(jumpSecret)) {
      throw new RemoteSshError('invalid-profile', 'Passwords and key passphrases cannot contain line breaks.')
    }
    this.ensureAskpass()
    const files = []
    try {
      const primaryFile = this.writeSecret(primary)
      files.push(primaryFile)
      const jumpFile = jumpSecret.length > 0 ? this.writeSecret(jumpSecret) : ''
      if (jumpFile.length > 0) files.push(jumpFile)
      Object.assign(env, {
        SSH_ASKPASS: this.askpassPath,
        SSH_ASKPASS_REQUIRE: 'force',
        DISPLAY: ':0',
        DSH_REMOTE_SSH_ASKPASS_FILE: primaryFile,
        DSH_REMOTE_SSH_ASKPASS_JUMP_FILE: jumpFile,
        DSH_REMOTE_SSH_ASKPASS_JUMP_MATCH: jumpSecret.length > 0 ? expandLocalPath(jumpKeyPath) : '',
      })
    } catch (error) {
      for (const file of files) {
        try { unlinkSync(file) } catch { /* already gone */ }
      }
      throw error
    }
    let removed = false
    const cleanup = () => {
      if (removed) return
      removed = true
      for (const file of files) {
        try { unlinkSync(file) } catch { /* already gone */ }
      }
    }
    return { env, cleanup }
  }

  /** Translate one profile into OpenSSH options. */
  buildArgs(profile, { command = null, extraArgs = [], tunnel = false } = {}) {
    const strict = profile.hostKeyPolicy === 'strict' ? 'yes'
      : profile.hostKeyPolicy === 'insecure' ? 'no'
        : 'accept-new'
    const args = [
      '-o', 'ConnectTimeout=10',
      '-o', `StrictHostKeyChecking=${strict}`,
      '-o', 'NumberOfPasswordPrompts=1',
      '-o', 'LogLevel=ERROR',
      '-p', String(profile.port ?? 22),
    ]
    if (profile.authMethod === 'key' && profile.keyPath) args.push('-i', expandLocalPath(profile.keyPath))
    const jumpHasKey = Boolean(profile.jump?.host && profile.jump?.keyPath)
    if (profile.authMethod === 'password') {
      // A jump host that authenticates with its own agent or keys needs public-key
      // authentication on the shared connection; a keyed jump host gets its own
      // nested connection, so password-only authentication stays deterministic.
      const sharedJump = Boolean(profile.jump?.host) && !jumpHasKey
      args.push(
        '-o', sharedJump ? 'PreferredAuthentications=publickey,password,keyboard-interactive' : 'PreferredAuthentications=password,keyboard-interactive',
        '-o', 'BatchMode=no',
      )
      if (!sharedJump) args.push('-o', 'PubkeyAuthentication=no')
    } else {
      const hasSecret = profile.authMethod === 'key' && Boolean(profile.passphrase)
      args.push(
        '-o', 'PreferredAuthentications=publickey',
        '-o', 'PubkeyAuthentication=yes',
        '-o', hasSecret ? 'BatchMode=no' : 'BatchMode=yes',
      )
      if (hasSecret) args.push('-o', 'NumberOfPasswordPrompts=1')
      if (profile.authMethod === 'key' && profile.keyPath) args.push('-o', 'IdentitiesOnly=yes')
    }
    if (profile.jump?.host) {
      const jumpPort = String(profile.jump.port ?? 22)
      if (jumpHasKey) {
        // `-J` would reuse this connection's identity options for the bastion, so
        // a jump host keyed with its own file runs as a nested ssh that only the
        // bastion sees; `-W %h:%p` relays the target through it.
        const nested = [
          proxyWord(this.ssh),
          '-W', '%h:%p',
          '-p', jumpPort,
          '-o', 'ConnectTimeout=10',
          '-o', `StrictHostKeyChecking=${strict}`,
          '-o', 'LogLevel=ERROR',
          '-o', 'PreferredAuthentications=publickey',
          '-o', 'NumberOfPasswordPrompts=1',
          '-i', proxyWord(expandLocalPath(profile.jump.keyPath)),
          '-o', 'IdentitiesOnly=yes',
          '-o', profile.jump.passphrase ? 'BatchMode=no' : 'BatchMode=yes',
        ]
        if (profile.jump.username) nested.push('-l', proxyWord(profile.jump.username))
        nested.push(proxyWord(profile.jump.host))
        args.push('-o', `ProxyCommand=${nested.join(' ')}`)
      } else {
        const jumpUser = profile.jump.username ? `${profile.jump.username}@` : ''
        args.push('-J', `${jumpUser}${profile.jump.host}:${jumpPort}`)
      }
    }
    if (tunnel) {
      args.push(
        '-N',
        '-o', 'ExitOnForwardFailure=yes',
        '-o', 'ServerAliveInterval=30',
        '-o', 'ServerAliveCountMax=3',
      )
    }
    args.push(...extraArgs)
    const target = profile.username ? `${profile.username}@${profile.host}` : profile.host
    args.push(target)
    if (command !== null) args.push(command)
    return args
  }

  /** Spawn one SSH process with the profile's authentication environment. */
  spawnFor(profile, args) {
    const prepared = this.prepare(profile)
    const child = spawn(this.ssh, args, {
      env: prepared.env,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const cleanup = () => prepared.cleanup()
    child.once('close', cleanup)
    return { child, cleanup }
  }

  /** Run one remote command to completion. */
  run(profile, command, { timeoutMs = 20000, maxChars = 2_000_000, extraArgs = [], signal } = {}) {
    const args = this.buildArgs(profile, { command, extraArgs })
    const { child, cleanup } = this.spawnFor(profile, args)
    const stdout = new OutputBuffer(maxChars)
    const stderr = new OutputBuffer(64000)
    const startedAt = Date.now()
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', chunk => stdout.append(chunk))
    child.stderr.on('data', chunk => stderr.append(chunk))
    return new Promise((resolve, reject) => {
      let settled = false
      let timedOut = false
      let aborted = false
      let timer
      let forceTimer
      const onAbort = () => {
        aborted = true
        child.kill()
      }
      const settle = (fn, value) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        clearTimeout(forceTimer)
        signal?.removeEventListener('abort', onAbort)
        cleanup()
        fn(value)
      }
      timer = setTimeout(() => {
        timedOut = true
        child.kill()
        forceTimer = setTimeout(() => {
          settle(resolve, {
            code: null, signal: null, stdout: stdout.toString(), stderr: stderr.toString(),
            stdoutTruncated: stdout.truncated, stderrTruncated: stderr.truncated,
            timedOut: true, aborted: false, durationMs: Date.now() - startedAt,
          })
        }, 5000)
      }, Math.max(1000, timeoutMs))
      if (signal !== undefined) {
        if (signal.aborted) onAbort()
        else signal.addEventListener('abort', onAbort, { once: true })
      }
      child.once('error', (error) => {
        settle(reject, new RemoteSshError(
          'ssh-unavailable',
          `Could not start OpenSSH (${this.ssh}): ${error.message}. Install the Windows OpenSSH client or set DSH_REMOTE_SSH_EXECUTABLE.`,
        ))
      })
      child.once('close', (code, signalName) => {
        settle(resolve, {
          code,
          signal: signalName,
          stdout: stdout.toString(),
          stderr: stderr.toString(),
          stdoutTruncated: stdout.truncated,
          stderrTruncated: stderr.truncated,
          timedOut,
          aborted,
          durationMs: Date.now() - startedAt,
        })
      })
    })
  }

  /** Verify the connection and read the remote home directory. */
  async testConnection(profile) {
    const result = await this.run(profile, 'cd ~ && pwd', { timeoutMs: 20000, maxChars: 4096 })
    if (result.code !== 0) throw sshFailure(result.stderr, result.code, 'SSH connection')
    const home = result.stdout.split(/\r?\n/u).map(line => line.trim()).filter(Boolean).pop()
    if (!home || !home.startsWith('/')) {
      throw new RemoteSshError('home-unavailable', 'SSH connected, but the remote home directory could not be read.')
    }
    return { home: normalizeRemotePath(home) }
  }

  /** Read one remote directory with a NUL-delimited GNU find listing. */
  async listDirectory(profile, target, home) {
    const path = target || home
    const script = [
      `target=${shellQuote(path)}`,
      'if [ ! -d "$target" ]; then printf \'N\\0\'; exit 0; fi',
      'cd -- "$target" 2>/dev/null || { printf \'X\\0\'; exit 0; }',
      'printf \'P\\0%s\\0\' "$PWD"',
      'find . -mindepth 1 -maxdepth 1 -printf \'E\\0%y\\0%s\\0%T@\\0%f\\0\' 2>/dev/null',
      'printf \'D\\0\'',
    ].join('\n')
    const command = `sh -c ${shellQuote(script)}`
    const result = await this.run(profile, command, { timeoutMs: 30000, maxChars: 4_000_000 })
    if (result.code !== 0) throw sshFailure(result.stderr, result.code, 'SSH directory listing')
    const tokens = result.stdout.split('\u0000')
    let index = 0
    let cwd = path
    let entries = []
    let truncated = result.stdoutTruncated
    while (index < tokens.length) {
      const token = tokens[index++]
      if (token === '') continue
      if (token === 'N') throw new RemoteSshError('not-directory', `Not a directory: ${path}`)
      if (token === 'X') throw new RemoteSshError('not-accessible', `Cannot open directory: ${path}`)
      if (token === 'P') {
        cwd = normalizeRemotePath(tokens[index++] ?? path)
        continue
      }
      if (token === 'E') {
        const type = tokens[index++] ?? '?'
        const size = Number(tokens[index++] ?? 0)
        const mtime = Number(tokens[index++] ?? 0)
        const name = tokens[index++] ?? ''
        if (name.length > 0) entries.push({ name, type, size: Number.isFinite(size) ? size : 0, mtime: Number.isFinite(mtime) ? mtime : 0 })
        continue
      }
      if (token === 'D') break
    }
    if (entries.length > 4000) {
      entries = entries.slice(0, 4000)
      truncated = true
    }
    entries.sort((left, right) => {
      const leftDir = left.type === 'd' ? 0 : 1
      const rightDir = right.type === 'd' ? 0 : 1
      return leftDir - rightDir || left.name.localeCompare(right.name)
    })
    return { path: cwd, entries, truncated }
  }

  /** Start one local port forward and wait until it is listening. */
  async startTunnel(profile, { localPort, remoteHost, remotePort }) {
    const remote = remoteHost.includes(':') ? `[${remoteHost}]` : remoteHost
    const args = this.buildArgs(profile, {
      tunnel: true,
      extraArgs: ['-L', `127.0.0.1:${localPort}:${remote}:${remotePort}`],
    })
    const { child, cleanup } = this.spawnFor(profile, args)
    const stderr = new OutputBuffer(32000)
    child.stderr.setEncoding('utf8')
    child.stderr.on('data', chunk => stderr.append(chunk))
    let exited = false
    let exitCode = null
    child.once('exit', (code) => {
      exited = true
      exitCode = code
    })
    const id = newId('tunnel')
    this.activeTunnels.add(id)
    const deadline = Date.now() + 8000
    while (Date.now() < deadline) {
      if (exited) {
        cleanup()
        this.activeTunnels.delete(id)
        throw sshFailure(stderr.toString(), exitCode, 'SSH tunnel')
      }
      if (await probeLocalPort(localPort, 400)) {
        cleanup()
        return { id, child, localPort, stderr, cleanup }
      }
      await delay(250)
    }
    child.kill()
    cleanup()
    this.activeTunnels.delete(id)
    throw new RemoteSshError('tunnel-timeout', 'SSH tunnel did not start listening in time.', stderr.toString() ? { stderr: stderr.toString() } : undefined)
  }

  /** Stop one transport tracker id after the manager closes its process. */
  forgetTunnel(id) {
    this.activeTunnels.delete(id)
  }

  /** Remove the temporary secret directory when the plugin unloads. */
  dispose() {
    try { rmSync(this.tempDir, { recursive: true, force: true }) } catch { /* best effort */ }
  }
}
