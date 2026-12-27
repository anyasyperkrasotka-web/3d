import 'server-only'
import { createHash } from 'node:crypto'

export function getClientIp(headers: Headers) {
  // Trusted headers set by the Vercel edge first, then generic proxy fallbacks.
  const vercel = headers.get('x-vercel-forwarded-for')
  if (vercel) return vercel.split(',')[0].trim()
  const real = headers.get('x-real-ip')?.trim()
  if (real) return real
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return 'unknown'
}

/** IPs are only stored as salted hashes, used for rate limiting. */
export function hashIp(ip: string) {
  return createHash('sha256').update(`elka-wishes:v1:${ip}`).digest('hex')
}

export function isCrossSite(headers: Headers) {
  return headers.get('sec-fetch-site') === 'cross-site'
}

/** In-memory burst limiter per server instance; the database check is the durable one. */
const buckets = (globalThis as unknown as { burstBuckets?: Map<string, number[]> }).burstBuckets ?? new Map<string, number[]>()
;(globalThis as unknown as { burstBuckets?: Map<string, number[]> }).burstBuckets = buckets

export function burstLimited(key: string, max: number, windowMs: number) {
  const now = Date.now()
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs)
  if (hits.length >= max) {
    buckets.set(key, hits)
    return true
  }
  hits.push(now)
  buckets.set(key, hits)
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.every((t) => now - t >= windowMs)) buckets.delete(k)
  }
  return false
}
