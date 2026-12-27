'use server'

import { revalidatePath } from 'next/cache'
import { cookies, headers } from 'next/headers'
import {
  ADMIN_COOKIE,
  createSessionToken,
  isAdmin,
  isAdminConfigured,
  sessionCookieOptions,
  verifyPassword,
} from '@/lib/admin-auth'
import { burstLimited, getClientIp, hashIp } from '@/lib/request'
import { deleteWish } from '@/lib/wishes-repo'

export type LoginState = { error?: string }

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!isAdminConfigured()) {
    return { error: 'Админ-доступ не настроен: задайте переменную окружения ADMIN_PASSWORD (не короче 8 символов).' }
  }

  const ipKey = hashIp(getClientIp(await headers()))
  if (burstLimited(`admin-login:${ipKey}`, 5, 10 * 60_000)) {
    return { error: 'Слишком много попыток. Попробуйте позже.' }
  }

  const password = formData.get('password')
  if (typeof password !== 'string' || password.length === 0 || password.length > 256) {
    return { error: 'Введите пароль' }
  }

  if (!verifyPassword(password)) {
    await new Promise((r) => setTimeout(r, 600))
    return { error: 'Неверный пароль' }
  }

  const store = await cookies()
  store.set(ADMIN_COOKIE, createSessionToken(), sessionCookieOptions())
  revalidatePath('/admin')
  return {}
}

export async function logout() {
  const store = await cookies()
  store.set(ADMIN_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 })
  revalidatePath('/admin')
}

export async function removeWish(id: number): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdmin())) return { ok: false, error: 'Сессия истекла. Войдите снова.' }
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: 'Неверный идентификатор' }

  try {
    const removed = await deleteWish(id)
    revalidatePath('/admin')
    return removed ? { ok: true } : { ok: false, error: 'Пожелание уже удалено' }
  } catch (error) {
    console.error('[admin] delete failed', error)
    return { ok: false, error: 'Ошибка базы данных' }
  }
}
