/** Native Windows file dialog for choosing a local private key file. */

import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { RemoteSshError } from './util.js'

// Keep the dialog below the Host HTTP server's 300 s request timeout, so the
// page request settles before the connection is cut.
const PICK_TIMEOUT_MS = 240000

function powershellPath() {
  return join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
}

/** The Windows PowerShell script that shows one OpenFileDialog over a hidden owner form. */
export function buildPickKeyScript() {
  return [
    '$ErrorActionPreference = "Stop"',
    'Add-Type -AssemblyName System.Windows.Forms | Out-Null',
    '$owner = New-Object System.Windows.Forms.Form',
    '$owner.TopMost = $true',
    '$owner.ShowInTaskbar = $false',
    '$owner.StartPosition = "CenterScreen"',
    '$owner.Width = 1',
    '$owner.Height = 1',
    '$owner.Opacity = 0',
    '$owner.Show()',
    '$dialog = New-Object System.Windows.Forms.OpenFileDialog',
    '$dialog.Title = "Select SSH private key"',
    '$dialog.Filter = "All files (*.*)|*.*"',
    '$dialog.CheckFileExists = $true',
    '$dialog.RestoreDirectory = $true',
    '$dialog.InitialDirectory = $env:DSH_REMOTE_SSH_PICK_DIR',
    '$result = $dialog.ShowDialog($owner)',
    'if ($result -eq [System.Windows.Forms.DialogResult]::OK) { [Console]::Out.Write($dialog.FileName) } else { exit 2 }',
  ].join('\n')
}

/** The starting folder: an explicit one, then the user's .ssh directory, then the home. */
export function pickInitialDirectory(requested) {
  const home = homedir()
  const candidates = [
    typeof requested === 'string' ? requested : '',
    join(home, '.ssh'),
    home,
  ]
  return candidates.find(path => path.length > 0 && existsSync(path)) ?? home
}

/**
 * Show the native OpenFileDialog on the Host desktop and return the chosen path.
 * @param {{ initialDir?: string }} [input] - preferred starting directory.
 * @returns {Promise<{ path?: string, canceled?: boolean }>} the chosen path, or a cancellation.
 */
export async function pickKeyFile(input = {}) {
  if (process.platform !== 'win32') {
    throw new RemoteSshError('dialog-unavailable', 'The native file dialog is only available on Windows.')
  }
  const script = buildPickKeyScript()
  const initialDir = pickInitialDirectory(input.initialDir)
  const executable = powershellPath()
  return await new Promise((resolve, reject) => {
    let child
    try {
      child = spawn(executable, ['-NoProfile', '-STA', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', script], {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, DSH_REMOTE_SSH_PICK_DIR: initialDir },
      })
    } catch (error) {
      reject(new RemoteSshError('dialog-unavailable', `The Windows file dialog could not start: ${error.message}`))
      return
    }
    let stdout = ''
    let stderr = ''
    let settled = false
    let timer
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      fn(value)
    }
    timer = setTimeout(() => {
      try { child.kill() } catch { /* already gone */ }
      finish(resolve, { canceled: true, timedOut: true })
    }, PICK_TIMEOUT_MS)
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk) => { stdout += chunk })
    child.stderr.on('data', (chunk) => { stderr += chunk })
    child.once('error', (error) => {
      finish(reject, new RemoteSshError('dialog-unavailable', `The Windows file dialog could not start: ${error.message}`))
    })
    child.once('close', (code) => {
      const path = stdout.trim()
      if (code === 0 && path.length > 0) {
        finish(resolve, { path })
        return
      }
      if (code === 2) {
        finish(resolve, { canceled: true })
        return
      }
      finish(reject, new RemoteSshError('dialog-unavailable', stderr.trim() || `The Windows file dialog exited with code ${String(code)}.`))
    })
  })
}
