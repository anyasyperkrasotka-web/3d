import { NextResponse } from 'next/server'
import { burstLimited, getClientIp, hashIp, isCrossSite } from '@/lib/request'
import { wishInputSchema } from '@/lib/validation'
import { checkRateLimits, createWish, getPublicWishes } from '@/lib/wishes-repo'

export const dynamic = 'force-dynamic'

// Bots submit instantly; humans can fill a short wish in about a second.
const MIN_FORM_TIME_MS = 1000

export async function GET() {
  try {
    const data = await getPublicWishes()
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[wishes] GET failed', error)
    return NextResponse.json({ error: 'Не удалось загрузить пожелания' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  if (isCrossSite(request.headers)) {
    return NextResponse.json({ error: 'Запрос отклонён' }, { status: 403 })
  }

  const contentType = request.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 415 })
  }

  const ipHash = hashIp(getClientIp(request.headers))
  if (burstLimited(`post:${ipHash}`, 3, 60_000)) {
    return NextResponse.json({ error: 'Подожди немного перед следующим пожеланием' }, { status: 429 })
  }

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 4000) throw new Error('too large')
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const parsed = wishInputSchema.safeParse(body)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    const isBotField = first?.path[0] === 'website' || first?.path[0] === 'elapsed'
    return NextResponse.json(
      { error: isBotField ? 'Запрос отклонён' : (first?.message ?? 'Проверь введённые данные') },
      { status: 400 },
    )
  }

  if (parsed.data.elapsed < MIN_FORM_TIME_MS) {
    return NextResponse.json({ error: 'Слишком быстро! Попробуй ещё раз' }, { status: 429 })
  }

  try {
    const limit = await checkRateLimits(ipHash, parsed.data.message)
    if (!limit.ok) return NextResponse.json({ error: limit.reason }, { status: 429 })

    const wish = await createWish({
      nickname: parsed.data.nickname,
      message: parsed.data.message,
      ipHash,
    })
    return NextResponse.json({ wish }, { status: 201 })
  } catch (error) {
    console.error('[wishes] POST failed', error)
    return NextResponse.json({ error: 'Не удалось сохранить пожелание. Попробуй ещё раз' }, { status: 503 })
  }
}
