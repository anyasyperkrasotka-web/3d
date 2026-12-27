import 'server-only'
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

export const ADMIN_COOKIE = 'elka_admin'
const SESSION_TTL_SECONDS = 60 * 60 * 8

function getAdminPassword() {
  const value = process.env.ADMIN_PASSWORD
  return value && value.length >= 8 ? value : null
}

export function isAdminConfigured() {
  return getAdminPassword() !== null
}

// Signing key is derived from the password, so changing ADMIN_PASSWORD
// immediately invalidates every existing admin session.
function signingKey(password: string) {
  return createHash('sha256').update(`elka-admin-session:v1:${password}`).digest()
}

function sign(payload: string, password: string) {
  return createHmac('sha256', signingKey(password)).update(payload).digest('base64url')
}

function safeEqual(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function verifyPassword(candidate: string) {
  const password = getAdminPassword()
  if (!password) return false
  return safeEqual(candidate, password)
}

export function createSessionToken() {
  const password = getAdminPassword()
  if (!password) throw new Error('ADMIN_PASSWORD is not configured')
  const expires = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  const payload = `${expires}.${randomBytes(16).toString('base64url')}`
  return `${payload}.${sign(payload, password)}`
}

export function verifySessionToken(token: string | undefined) {
  const password = getAdminPassword()
  if (!password || !token) return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [expires, nonce, signature] = parts
  if (!safeEqual(signature, sign(`${expires}.${nonce}`, password))) return false
  return Number(expires) > Math.floor(Date.now() / 1000)
}

export async function isAdmin() {
  const store = await cookies()
  return verifySessionToken(store.get(ADMIN_COOKIE)?.value)
}

export function sessionCookieOptions() {
  const isDev = process.env.NODE_ENV === 'development'
  return {
    httpOnly: true,
    // The v0 preview renders inside a cross-site iframe, which needs SameSite=None in development.
    secure: true,
    sameSite: isDev ? ('none' as const) : ('strict' as const),
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  }
}
