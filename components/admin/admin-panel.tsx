'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { logout, removeWish } from '@/app/admin/actions'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Wish } from '@/lib/types'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' })

export function AdminPanel({ wishes }: { wishes: Wish[] | null }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Wish | null>(null)
  const [isPending, startTransition] = useTransition()

  const filtered = useMemo(() => {
    if (!wishes) return []
    const q = query.trim().toLowerCase()
    if (!q) return wishes
    return wishes.filter((w) => w.nickname.toLowerCase().includes(q) || w.message.toLowerCase().includes(q))
  }, [wishes, query])

  function confirmDelete() {
    const target = pendingDelete
    if (!target) return
    startTransition(async () => {
      const result = await removeWish(target.id)
      setPendingDelete(null)
      if (result.ok) {
        toast.success('Пожелание удалено')
        router.refresh()
      } else {
        toast.error(result.error ?? 'Не удалось удалить')
        router.refresh()
      }
    })
  }

  return (
    <main className="min-h-dvh bg-background px-4 py-8 text-foreground md:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-serif text-4xl font-semibold">Пожелания</h1>
            <p className="text-sm text-muted-foreground">
              {wishes ? `Всего: ${wishes.length}` : 'Не удалось загрузить данные'}
            </p>
          </div>
          <form action={logout}>
            <Button type="submit" variant="outline">
              <LogOut aria-hidden="true" />
              Выйти
            </Button>
          </form>
        </header>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по нику или тексту"
            aria-label="Поиск по нику или тексту"
            className="h-11 pl-9"
          />
        </div>

        {wishes === null ? (
          <p className="rounded-xl border border-destructive/40 p-6 text-sm text-destructive">
            Ошибка базы данных. Обновите страницу позже.
          </p>
        ) : filtered.length === 0 ? (
          <p className="rounded-xl border border-border p-10 text-center text-muted-foreground">
            {query ? 'Ничего не найдено' : 'Пожеланий пока нет'}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary/60 text-xs tracking-wide text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">ID</th>
                  <th scope="col" className="px-4 py-3 font-medium">Ник</th>
                  <th scope="col" className="px-4 py-3 font-medium">Пожелание</th>
                  <th scope="col" className="px-4 py-3 font-medium">Дата</th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">Действия</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((wish) => (
                  <tr key={wish.id} className="border-t border-border align-top">
                    <td className="px-4 py-3 text-muted-foreground tabular-nums">{wish.id}</td>
                    <td className="px-4 py-3 font-medium break-words">{wish.nickname}</td>
                    <td className="max-w-md px-4 py-3 leading-relaxed whitespace-pre-line break-words">
                      {wish.message}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                      {dateFormat.format(new Date(wish.createdAt))}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPendingDelete(wish)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 aria-hidden="true" />
                        Удалить
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить пожелание?</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              {pendingDelete && `«${pendingDelete.message.slice(0, 120)}» — ${pendingDelete.nickname}. Это действие нельзя отменить.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Отмена</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete} disabled={isPending}>
              {isPending ? 'Удаляем…' : 'Удалить'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
