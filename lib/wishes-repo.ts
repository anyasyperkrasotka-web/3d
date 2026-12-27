import 'server-only'
import { and, count, desc, eq, gt, sql } from 'drizzle-orm'
import { db, ensureSchema } from './db'
import { type WishRow, wishes } from './db/schema'
import { findTagPosition } from './placement'
import type { Wish, WishesResponse } from './types'

const PUBLIC_LIMIT = 400
const CACHE_MS = 2000

const globalCache = globalThis as unknown as {
  wishCache?: { at: number; data: WishesResponse }
}

function toPublic(row: WishRow): Wish {
  return {
    id: row.id,
    nickname: row.nickname,
    message: row.message,
    x: row.positionX,
    y: row.positionY,
    z: row.positionZ,
    rotation: row.rotation,
    createdAt: row.createdAt.toISOString(),
  }
}

export function invalidateWishCache() {
  globalCache.wishCache = undefined
}

/** Short per-instance cache so frequent polling from many visitors stays cheap. */
export async function getPublicWishes(): Promise<WishesResponse> {
  const cached = globalCache.wishCache
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.data

  await ensureSchema()
  const [rows, [{ value: total }]] = await Promise.all([
    db.select().from(wishes).orderBy(desc(wishes.createdAt), desc(wishes.id)).limit(PUBLIC_LIMIT),
    db.select({ value: count() }).from(wishes),
  ])

  const data = { wishes: rows.map(toPublic), total: Number(total) }
  globalCache.wishCache = { at: Date.now(), data }
  return data
}

export async function getAllWishesForAdmin(): Promise<Wish[]> {
  await ensureSchema()
  const rows = await db
    .select()
    .from(wishes)
    .orderBy(desc(wishes.createdAt), desc(wishes.id))
    .limit(5000)
  return rows.map(toPublic)
}

export type RateLimitResult = { ok: true } | { ok: false; reason: string }

export async function checkRateLimits(ipHash: string, message: string): Promise<RateLimitResult> {
  await ensureSchema()
  const [[recent], [hourly], [global], [duplicate]] = await Promise.all([
    db
      .select({ value: count() })
      .from(wishes)
      .where(and(eq(wishes.ipHash, ipHash), gt(wishes.createdAt, sql`now() - interval '45 seconds'`))),
    db
      .select({ value: count() })
      .from(wishes)
      .where(and(eq(wishes.ipHash, ipHash), gt(wishes.createdAt, sql`now() - interval '1 hour'`))),
    db
      .select({ value: count() })
      .from(wishes)
      .where(gt(wishes.createdAt, sql`now() - interval '1 minute'`)),
    db
      .select({ value: count() })
      .from(wishes)
      .where(
        and(
          eq(wishes.ipHash, ipHash),
          sql`lower(${wishes.message}) = lower(${message})`,
          gt(wishes.createdAt, sql`now() - interval '1 hour'`),
        ),
      ),
  ])

  if (Number(recent.value) > 0) return { ok: false, reason: 'Подожди немного перед следующим пожеланием' }
  if (Number(hourly.value) >= 5) return { ok: false, reason: 'Слишком много пожеланий за час. Загляни позже!' }
  if (Number(global.value) >= 120) return { ok: false, reason: 'Ёлка сейчас очень занята. Попробуй через минуту' }
  if (Number(duplicate.value) > 0) return { ok: false, reason: 'Такое пожелание уже висит на ёлке' }
  return { ok: true }
}

export async function createWish(input: { nickname: string; message: string; ipHash: string }) {
  await ensureSchema()
  const existing = await db
    .select({ x: wishes.positionX, y: wishes.positionY, z: wishes.positionZ })
    .from(wishes)
    .orderBy(desc(wishes.createdAt))
    .limit(3000)

  const placement = findTagPosition(existing)

  const [row] = await db
    .insert(wishes)
    .values({ nickname: input.nickname, message: input.message, ipHash: input.ipHash, ...placement })
    .returning()

  invalidateWishCache()
  return toPublic(row)
}

export async function deleteWish(id: number) {
  await ensureSchema()
  const deleted = await db.delete(wishes).where(eq(wishes.id, id)).returning({ id: wishes.id })
  invalidateWishCache()
  return deleted.length > 0
}
