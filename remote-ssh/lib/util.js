/** Small dependency-free helpers shared by the Host half of Remote SSH. */

import { homedir } from 'node:os'
import { posix } from 'node:path'

/** One error with a stable code the API and tool can report. */
export class RemoteSshError extends Error {
  constructor(code, message, details) {
    super(message)
    this.name = 'RemoteSshError'
    this.code = code
    if (details !== undefined) this.details = details
  }
}

/** Expand a Windows/local path with `~`, `%VAR%`, and `$HOME`. */
export function expandLocalPath(value) {
  if (typeof value !== 'string') return value
  let path = value.trim()
  if (path === '~' || path.startsWith('~/') || path.startsWith('~\\')) {
    path = homedir() + path.slice(1)
  }
  path = path.replace(/%([^%]+)%/g, (whole, name) => process.env[name] ?? whole)
  path = path.replace(/^\$HOME(?=$|[\\/])/, homedir())
  return path
}

/** Quote one string as a POSIX shell word. */
export function shellQuote(value) {
  return `'${String(value).replace(/'/g, "'\\''")}'`
}

/** Normalize a remote POSIX path; `~` and empty resolve to the home directory. */
export function expandRemotePath(value, home) {
  const source = typeof value === 'string' ? value.trim() : ''
  const base = normalizeRemotePath(home || '/')
  if (source === '' || source === '~') return base
  if (source.startsWith('~/')) return normalizeRemotePath(`${base}/${source.slice(2)}`)
  if (source.startsWith('/')) return normalizeRemotePath(source)
  return normalizeRemotePath(`${base}/${source}`)
}

/** Normalize a remote POSIX path without touching the local filesystem. */
export function normalizeRemotePath(value) {
  if (!value || value === '/') return '/'
  const normalized = posix.normalize(value)
  return normalized.length > 1 && normalized.endsWith('/') ? normalized.slice(0, -1) : normalized
}

/** Basename of a remote POSIX path. */
export function remoteBasename(value) {
  const normalized = normalizeRemotePath(value)
  if (normalized === '/') return '/'
  return posix.basename(normalized)
}

/** A bounded output accumulator that keeps the newest text. */
export class OutputBuffer {
  constructor(maxChars = 512000) {
    this.maxChars = Math.max(1024, maxChars)
    this.text = ''
    this.truncated = false
  }

  append(chunk) {
    if (chunk === undefined || chunk === null) return
    const value = String(chunk)
    if (value.length === 0) return
    if (this.text.length + value.length > this.maxChars) {
      this.truncated = true
      this.text = `${this.text}${value}`.slice(-this.maxChars)
    } else {
      this.text += value
    }
  }

  toString() {
    return this.text
  }
}

/** Clamp an integer, returning `fallback` for a non-finite value. */
export function intInRange(value, minimum, maximum, fallback) {
  const candidate = Number(value)
  if (!Number.isFinite(candidate)) return fallback
  return Math.min(maximum, Math.max(minimum, Math.trunc(candidate)))
}

/** A short random identifier with a readable prefix. */
export function newId(prefix) {
  const random = Math.random().toString(36).slice(2, 10)
  return `${prefix}_${Date.now().toString(36)}${random}`
}

/** Human byte size used by the model-facing tool output. */
export function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`
}

/** Validate a name that will be embedded in an SSH target or forward argument. */
export function safeSshToken(value, label) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (text.length === 0) throw new RemoteSshError('invalid-profile', `${label} is required.`)
  if (/[\s,;"'`]/.test(text) || text.startsWith('-')) {
    throw new RemoteSshError('invalid-profile', `${label} contains characters SSH cannot use safely.`)
  }
  return text
}

/** Promise-based sleep. */
export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
