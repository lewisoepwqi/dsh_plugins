/** Model-facing `remote_ssh` tool over the shared Host manager. */

import { RemoteSshError, formatSize } from './util.js'

const ACTIONS = [
  'profiles', 'connect', 'disconnect',
  'list_dir', 'run',
  'tunnels', 'start_tunnel', 'stop_tunnel',
]

function requireProfile(args) {
  if (typeof args.profile !== 'string' || args.profile.trim().length === 0) {
    throw new RemoteSshError('profile-required', 'Pass the name or id of a saved SSH profile from the Remote SSH page.')
  }
  return args.profile.trim()
}

function formatProfiles(state) {
  if (state.profiles.length === 0) {
    return 'No saved SSH profiles. Open the Remote SSH page in the sidebar and add a connection first.'
  }
  const lines = ['Saved SSH profiles:']
  for (const profile of state.profiles) {
    const status = profile.connected ? `connected, home ${profile.home ?? 'unknown'}` : 'disconnected'
    const jump = profile.jump?.host ? ` via jump ${profile.jump.host}` : ''
    lines.push(`- ${profile.name} [${status}] ${profile.username}@${profile.host}:${profile.port}${jump}`)
  }
  lines.push('Use the profile name as `profile` for other actions.')
  return lines.join('\n')
}

function typeLabel(type) {
  if (type === 'd') return 'd'
  if (type === 'l') return 'l'
  return '-'
}

function formatListing(listing) {
  const lines = [`${listing.path} (${listing.entries.length}${listing.truncated ? '+' : ''} entries, home ${listing.home})`]
  for (const entry of listing.entries) {
    const name = entry.type === 'd' ? `${entry.name}/` : entry.name
    lines.push(`${typeLabel(entry.type)} ${formatSize(entry.size).padStart(7)} ${name}`)
  }
  if (listing.truncated) lines.push('(listing truncated)')
  return lines.join('\n')
}

function formatTunnels(tunnels) {
  if (tunnels.length === 0) return 'No SSH tunnels are defined.'
  const lines = ['SSH tunnels:']
  for (const tunnel of tunnels) {
    lines.push(`- ${tunnel.id} ${tunnel.url} -> ${tunnel.remoteHost}:${tunnel.remotePort} [${tunnel.status}]${tunnel.error ? ` ${tunnel.error}` : ''}`)
  }
  return lines.join('\n')
}

function boundedOutput(text, maxChars = 160000) {
  if (text.length <= maxChars) return text
  return `...(output truncated, showing the last ${maxChars} characters)...\n${text.slice(-maxChars)}`
}

function formatRun(task, durationMs) {
  const output = boundedOutput(task.output ?? '')
  const lines = [
    `$ ${task.command}`,
    `cwd: ${task.cwd}`,
    output.length > 0 ? output.replace(/\s+$/u, '') : '(no output)',
  ]
  if (task.truncated) lines.push('(remote output was capped; the latest output is shown)')
  const exit = task.exitCode === null ? 'no exit status' : `exit code: ${task.exitCode}`
  lines.push(`[${exit}; ${task.status}; ${(durationMs / 1000).toFixed(1)}s]`)
  if (task.error) lines.push(task.error)
  return lines.join('\n')
}

/** Build the tool definition registered on `ctx.tools`. */
export function createRemoteSshTool(manager) {
  return {
    name: 'remote_ssh',
    description: 'Work on a Linux server over SSH from this Windows Host using a profile saved in the Remote SSH sidebar page. '
      + 'Actions: profiles lists saved connections; connect verifies a profile; disconnect closes it; list_dir lists a remote directory; '
      + 'run executes one non-interactive command in a remote working directory and returns bounded output; '
      + 'tunnels lists local forwards; start_tunnel opens one and returns its localhost URL; stop_tunnel closes one. '
      + 'Commands run as the configured SSH user through bash; never pass secrets in arguments, and prefer the saved profile settings.',
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ACTIONS,
        description: 'Operation to perform.',
      },
      profile: {
        type: 'string',
        description: 'Saved profile name or id. Required by every action except profiles and tunnels.',
      },
      path: {
        type: 'string',
        description: 'Absolute remote directory, or ~. Defaults to the profile directory or remote home. For list_dir only.',
      },
      command: {
        type: 'string',
        description: 'Non-interactive shell command to run in the remote working directory. For run only.',
      },
      workdir: {
        type: 'string',
        description: 'Remote working directory for run; defaults to the profile directory or remote home.',
      },
      timeoutSeconds: {
        type: 'number',
        description: 'Timeout for run, from 1 to 3600 seconds. Defaults to 600.',
      },
      localPort: {
        type: 'number',
        description: 'Local loopback port for start_tunnel. Omit to choose a free port.',
      },
      remoteHost: {
        type: 'string',
        description: 'Host reached from the server for start_tunnel. Defaults to 127.0.0.1.',
      },
      remotePort: {
        type: 'number',
        description: 'Remote port for start_tunnel.',
      },
      tunnelId: {
        type: 'string',
        description: 'Tunnel id returned by start_tunnel or tunnels. For stop_tunnel.',
      },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute(args, exec) {
      switch (args.action) {
        case 'profiles':
          return formatProfiles(await manager.state())
        case 'connect': {
          const result = await manager.connect(requireProfile(args))
          return `Connected to ${result.profile.name} (${result.profile.username}@${result.profile.host}:${result.profile.port}).\nRemote home: ${result.connection.home}`
        }
        case 'disconnect': {
          const result = await manager.disconnect(requireProfile(args))
          return `Disconnected ${result.profileId}.`
        }
        case 'list_dir': {
          const listing = await manager.listDirectory({ profile: requireProfile(args), path: args.path })
          return formatListing(listing)
        }
        case 'run': {
          if (typeof args.command !== 'string' || args.command.trim().length === 0) {
            throw new RemoteSshError('invalid-command', 'Command is required for run.')
          }
          const started = await manager.startTask({
            profile: requireProfile(args),
            command: args.command,
            cwd: args.workdir,
            timeoutSeconds: args.timeoutSeconds,
          })
          const startedAt = Date.now()
          const task = await manager.waitTask(started.id, { signal: exec.signal })
          return formatRun(task.view(true), Date.now() - startedAt)
        }
        case 'tunnels':
          return formatTunnels(await manager.listTunnels(args.profile))
        case 'start_tunnel': {
          const tunnel = await manager.startTunnel({
            profile: requireProfile(args),
            localPort: args.localPort,
            remoteHost: args.remoteHost,
            remotePort: args.remotePort,
          })
          return `Tunnel started: ${tunnel.url} -> ${tunnel.remoteHost}:${tunnel.remotePort} (${tunnel.id})`
        }
        case 'stop_tunnel': {
          if (typeof args.tunnelId !== 'string' || args.tunnelId.trim().length === 0) {
            throw new RemoteSshError('tunnel-required', 'Pass the tunnelId returned by start_tunnel or tunnels.')
          }
          const tunnel = await manager.stopTunnel(args.tunnelId.trim())
          return `Tunnel ${tunnel.id} is ${tunnel.status}.`
        }
        default:
          throw new RemoteSshError('unknown-action', 'Unknown remote_ssh action.')
      }
    },
  }
}
