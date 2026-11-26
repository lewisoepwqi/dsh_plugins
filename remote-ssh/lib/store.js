/** Durable profile storage in the Harness credential record store. */

import { newId, RemoteSshError, safeSshToken } from './util.js'

const STATE_KEY = 'remote-ssh/state'
const AUTH_METHODS = new Set(['key', 'password', 'agent'])
const HOST_KEY_POLICIES = new Set(['accept-new', 'strict', 'insecure'])

/** Validate and normalize one profile update, preserving stored secrets when omitted. */
function normalizeProfile(raw, existing, profiles) {
  if (typeof raw !== 'object' || raw === null) throw new RemoteSshError('invalid-profile', 'Profile data is required.')
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  if (name.length === 0) throw new RemoteSshError('invalid-profile', 'Profile name is required.')
  if (name.length > 80) throw new RemoteSshError('invalid-profile', 'Profile name must be 80 characters or fewer.')
  const host = safeSshToken(raw.host, 'Host')
  const username = safeSshToken(raw.username, 'Username')
  const port = Number(raw.port ?? 22)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new RemoteSshError('invalid-profile', 'SSH port must be an integer from 1 to 65535.')
  }
  const authMethod = typeof raw.authMethod === 'string' ? raw.authMethod : 'key'
  if (!AUTH_METHODS.has(authMethod)) throw new RemoteSshError('invalid-profile', 'Unknown authentication method.')
  const keyPath = typeof raw.keyPath === 'string' ? raw.keyPath.trim() : ''
  const defaultDir = typeof raw.defaultDir === 'string' ? raw.defaultDir.trim() : ''
  if (defaultDir.length > 0 && !defaultDir.startsWith('/') && !defaultDir.startsWith('~')) {
    throw new RemoteSshError('invalid-profile', 'Default remote directory must be an absolute path or start with ~.')
  }
  const hostKeyPolicy = typeof raw.hostKeyPolicy === 'string' ? raw.hostKeyPolicy : 'accept-new'
  if (!HOST_KEY_POLICIES.has(hostKeyPolicy)) throw new RemoteSshError('invalid-profile', 'Unknown host key policy.')

  let jump = null
  if (raw.jump !== null && raw.jump !== undefined && typeof raw.jump === 'object' && String(raw.jump.host ?? '').trim().length > 0) {
    const jumpHost = safeSshToken(raw.jump.host, 'Jump host')
    const jumpPort = Number(raw.jump.port ?? 22)
    if (!Number.isInteger(jumpPort) || jumpPort < 1 || jumpPort > 65535) {
      throw new RemoteSshError('invalid-profile', 'Jump host port must be an integer from 1 to 65535.')
    }
    const jumpUsername = typeof raw.jump.username === 'string' ? raw.jump.username.trim() : ''
    if (jumpUsername.length > 0) safeSshToken(jumpUsername, 'Jump host username')
    const jumpKeyPath = typeof raw.jump.keyPath === 'string' ? raw.jump.keyPath.trim() : ''
    jump = { host: jumpHost, port: jumpPort, username: jumpUsername }
    if (jumpKeyPath.length > 0) {
      jump.keyPath = jumpKeyPath
      // Like the target key, an omitted passphrase keeps the stored one, but only
      // while the key path is unchanged: a different key must not inherit a
      // passphrase that was saved for the previous one.
      const stored = existing?.jump !== undefined && existing.jump.keyPath === jumpKeyPath ? existing.jump.passphrase : undefined
      const jumpPassphrase = typeof raw.jump.passphrase === 'string' && raw.jump.passphrase.length > 0
        ? raw.jump.passphrase
        : stored
      if (typeof jumpPassphrase === 'string' && jumpPassphrase.length > 0) {
        if (/\r|\n/u.test(jumpPassphrase)) {
          throw new RemoteSshError('invalid-profile', 'Key passphrases cannot contain line breaks.')
        }
        jump.passphrase = jumpPassphrase
      }
    }
  }

  const id = typeof existing?.id === 'string' ? existing.id : (typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : newId('profile'))
  if (profiles.some(profile => profile.id !== id && profile.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new RemoteSshError('duplicate-profile', `A profile named "${name}" already exists.`)
  }

  const password = authMethod === 'password'
    ? (typeof raw.password === 'string' && raw.password.length > 0 ? raw.password : existing?.password)
    : undefined
  if (authMethod === 'password' && typeof password !== 'string') {
    throw new RemoteSshError('invalid-profile', 'A password is required for password authentication.')
  }
  if (typeof password === 'string' && /\r|\n/u.test(password)) {
    throw new RemoteSshError('invalid-profile', 'Passwords cannot contain line breaks.')
  }
  const passphrase = authMethod === 'key'
    ? (typeof raw.passphrase === 'string' && raw.passphrase.length > 0 ? raw.passphrase : existing?.passphrase)
    : undefined
  if (typeof passphrase === 'string' && /\r|\n/u.test(passphrase)) {
    throw new RemoteSshError('invalid-profile', 'Key passphrases cannot contain line breaks.')
  }

  return {
    id,
    name,
    host,
    port,
    username,
    authMethod,
    ...keyPath.length > 0 ? { keyPath } : {},
    ...defaultDir.length > 0 ? { defaultDir } : {},
    hostKeyPolicy,
    ...jump !== null ? { jump } : {},
    ...password !== undefined ? { password } : {},
    ...passphrase !== undefined ? { passphrase } : {},
    updatedAt: Date.now(),
  }
}

/** Read a stored state payload defensively; bad profiles are dropped rather than failing the plugin. */
function parseState(record) {
  if (record === undefined || record === null || record.kind !== 'grant' || typeof record.payload !== 'object' || record.payload === null) {
    return { version: 1, profiles: [] }
  }
  const payload = record.payload
  const profiles = Array.isArray(payload.profiles)
    ? payload.profiles.filter(profile => typeof profile === 'object' && profile !== null && typeof profile.id === 'string' && typeof profile.name === 'string' && typeof profile.host === 'string')
    : []
  return { version: 1, profiles }
}

/** Public, secret-free projection of one profile; safe to apply twice. */
export function redact(profile) {
  const { password, passphrase, jump, hasPassword, hasPassphrase, ...visible } = profile
  let jumpVisible
  if (jump !== undefined && jump !== null) {
    const { passphrase: jumpPassphrase, hasPassphrase: jumpHasPassphrase, ...jumpRest } = jump
    jumpVisible = { ...jumpRest, hasPassphrase: jumpHasPassphrase ?? typeof jumpPassphrase === 'string' }
  }
  return {
    ...visible,
    ...jumpVisible !== undefined ? { jump: jumpVisible } : {},
    hasPassword: hasPassword ?? typeof password === 'string',
    hasPassphrase: hasPassphrase ?? typeof passphrase === 'string',
  }
}

/** The credential-record-backed profile collection. */
export class ProfileStore {
  constructor(credentials, logger) {
    if (credentials === undefined || credentials === null) {
      throw new RemoteSshError('store-unavailable', 'The credential store is unavailable; Remote SSH cannot save connection profiles.')
    }
    this.credentials = credentials
    this.logger = logger
  }

  /** Read all stored profiles. */
  async read() {
    const record = await this.credentials.readRecord(STATE_KEY)
    return parseState(record)
  }

  /** List profiles without secrets. */
  async list() {
    const state = await this.read()
    return state.profiles.map(redact)
  }

  /** Find one stored profile by id first, then by exact case-insensitive name. */
  async find(reference) {
    const state = await this.read()
    const text = typeof reference === 'string' ? reference.trim() : ''
    if (text.length === 0) throw new RemoteSshError('profile-required', 'A profile name or id is required.')
    return state.profiles.find(profile => profile.id === text)
      ?? state.profiles.find(profile => profile.name.toLocaleLowerCase() === text.toLocaleLowerCase())
  }

  /** Find one profile and report a helpful error when it is absent. */
  async require(reference) {
    const profile = await this.find(reference)
    if (profile === undefined) {
      throw new RemoteSshError('profile-not-found', `No saved SSH profile matches "${String(reference)}".`)
    }
    return profile
  }

  /** Create or replace one profile and return its secret-free projection. */
  async save(raw) {
    let saved
    await this.credentials.modifyRecord(STATE_KEY, async (current) => {
      const state = parseState(current)
      const existing = typeof raw.id === 'string' ? state.profiles.find(profile => profile.id === raw.id) : undefined
      if (typeof raw.id === 'string' && raw.id.length > 0 && existing === undefined) {
        throw new RemoteSshError('profile-not-found', 'The profile to update no longer exists.')
      }
      const profile = normalizeProfile(raw, existing, state.profiles)
      const profiles = existing === undefined
        ? [...state.profiles, profile]
        : state.profiles.map(candidate => candidate.id === existing.id ? profile : candidate)
      saved = profile
      return {
        kind: 'grant',
        payload: { version: 1, profiles, updatedAt: Date.now() },
      }
    })
    return redact(saved)
  }

  /** Remove one profile; returns whether it existed. */
  async delete(reference) {
    let removed = false
    await this.credentials.modifyRecord(STATE_KEY, async (current) => {
      const state = parseState(current)
      const text = String(reference ?? '')
      const target = state.profiles.find(profile => profile.id === text)
        ?? state.profiles.find(profile => profile.name.toLocaleLowerCase() === text.toLocaleLowerCase())
      if (target === undefined) return current
      removed = true
      return {
        kind: 'grant',
        payload: {
          version: 1,
          profiles: state.profiles.filter(profile => profile.id !== target.id),
          updatedAt: Date.now(),
        },
      }
    })
    return removed
  }
}

export { STATE_KEY }