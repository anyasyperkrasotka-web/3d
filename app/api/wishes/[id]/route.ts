import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/admin-auth'
import { isCrossSite } from '@/lib/request'
import { deleteWish } from '@/lib/wishes-repo'

export const dynamic = 'force-dynamic'

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (isCrossSite(request.headers) || !(await isAdmin())) {
    return NextResponse.json({ error: 'Нет доступа' }, { status: 401 })
  }

  const { id } = await params
  const wishId = Number(id)
  if (!Number.isInteger(wishId) || wishId <= 0) {
    return NextResponse.json({ error: 'Неверный идентификатор' }, { status: 400 })
  }

  try {
    const removed = await deleteWish(wishId)
    if (!removed) return NextResponse.json({ error: 'Пожелание не найдено' }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[wishes] DELETE failed', error)
    return NextResponse.json({ error: 'Ошибка базы данных' }, { status: 503 })
  }
}
