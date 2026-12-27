'use client'

import { useActionState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { login, type LoginState } from '@/app/admin/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function AdminLogin({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {})

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4">
      <form
        action={action}
        className="flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-border bg-card p-8 text-card-foreground"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-secondary text-primary">
            <LockKeyhole className="size-5" aria-hidden="true" />
          </span>
          <h1 className="font-serif text-3xl font-semibold">Вход</h1>
          {!configured && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              Переменная окружения ADMIN_PASSWORD не задана — вход отключён.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Пароль</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            disabled={!configured}
            className="h-11"
          />
        </div>

        {state.error && (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}

        <Button type="submit" size="lg" disabled={pending || !configured} className="h-11">
          {pending ? 'Проверяем…' : 'Войти'}
        </Button>
      </form>
    </main>
  )
}
