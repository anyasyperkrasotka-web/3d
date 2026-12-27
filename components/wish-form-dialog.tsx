'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { MESSAGE_MAX, NICKNAME_MAX, type Wish } from '@/lib/types'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (wish: Wish) => void
}

export function WishFormDialog({ open, onOpenChange, onCreated }: Props) {
  const [nickname, setNickname] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const openedAt = useRef(0)

  // The dialog can be opened programmatically via `open` (from the header
  // button), bypassing `handleOpenChange`, so track opening here.
  useEffect(() => {
    if (!open) return
    openedAt.current = Date.now()
    setError(null)
    setSubmitting(false)
  }, [open])

  function handleOpenChange(next: boolean) {
    onOpenChange(next)
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting) return
    const form = new FormData(e.currentTarget)
    const nick = nickname.trim()
    const text = message.trim()

    if (!nick) return setError('Укажи свой ник')
    if (text.length < 2) return setError('Напиши пожелание')

    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: nick,
          message: text,
          website: String(form.get('website') ?? ''),
          elapsed: Date.now() - (openedAt.current || Date.now()),
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.wish) {
        setError(data?.error ?? 'Не удалось отправить. Попробуй ещё раз')
        return
      }
      setMessage('')
      onCreated(data.wish as Wish)
      onOpenChange(false)
    } catch {
      setError('Нет связи с сервером. Проверь интернет и попробуй снова')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-6 border-primary/30 bg-card p-6 sm:max-w-lg sm:p-8">
        <DialogHeader className="gap-2">
          <DialogTitle className="font-serif text-3xl font-semibold text-balance">Твоё пожелание</DialogTitle>
          <DialogDescription className="leading-relaxed text-muted-foreground">
            Его увидят все гости ёлки. Регистрация не нужна.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="wish-nickname">Твой ник</Label>
              <span className="text-xs text-muted-foreground tabular-nums" aria-hidden="true">
                {nickname.length}/{NICKNAME_MAX}
              </span>
            </div>
            <Input
              id="wish-nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={NICKNAME_MAX}
              autoComplete="nickname"
              placeholder="Например, Снежинка"
              required
              className="h-11 text-base"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="wish-message">Твоё пожелание</Label>
              <span className="text-xs text-muted-foreground tabular-nums" aria-hidden="true">
                {message.length}/{MESSAGE_MAX}
              </span>
            </div>
            <Textarea
              id="wish-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={MESSAGE_MAX}
              rows={4}
              placeholder="Пусть в новом году…"
              required
              className="min-h-28 resize-none text-base leading-relaxed"
            />
          </div>

          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="wish-website">Сайт</label>
            <input id="wish-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>

          {error && (
            <p role="alert" className="text-sm leading-relaxed text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" disabled={submitting} className="h-12 rounded-full text-base">
            {submitting ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Вешаем…
              </>
            ) : (
              'Повесить на ёлку ✨'
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
