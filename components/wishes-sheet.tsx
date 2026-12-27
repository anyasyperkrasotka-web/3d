'use client'

import { useMemo, useState } from 'react'
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { formatWishDate } from '@/lib/format'
import type { Wish } from '@/lib/types'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  wishes: Wish[]
  total: number
  onPick: (wish: Wish) => void
}

export function WishesSheet({ open, onOpenChange, wishes, total, onPick }: Props) {
  const [order, setOrder] = useState<'new' | 'old'>('new')

  const sorted = useMemo(() => {
    const list = [...wishes].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    return order === 'new' ? list : list.reverse()
  }, [wishes, order])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 border-primary/20 bg-card p-0 sm:max-w-md">
        <SheetHeader className="gap-3 border-b border-border px-6 pt-7 pb-5">
          <SheetTitle className="font-serif text-3xl font-semibold">Все пожелания</SheetTitle>
          <SheetDescription className="text-muted-foreground">
            {total > wishes.length ? `Показаны последние ${wishes.length} из ${total}` : `Всего: ${total}`}
          </SheetDescription>
          <div className="flex gap-2" role="group" aria-label="Сортировка по дате">
            <Button
              size="sm"
              variant={order === 'new' ? 'default' : 'outline'}
              aria-pressed={order === 'new'}
              onClick={() => setOrder('new')}
              className="rounded-full"
            >
              <ArrowDownWideNarrow aria-hidden="true" />
              Сначала новые
            </Button>
            <Button
              size="sm"
              variant={order === 'old' ? 'default' : 'outline'}
              aria-pressed={order === 'old'}
              onClick={() => setOrder('old')}
              className="rounded-full"
            >
              <ArrowUpNarrowWide aria-hidden="true" />
              Сначала старые
            </Button>
          </div>
        </SheetHeader>

        {sorted.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
            <p className="font-serif text-2xl">Пока здесь тихо</p>
            <p className="text-sm leading-relaxed text-muted-foreground">Первое пожелание может стать твоим.</p>
          </div>
        ) : (
          <ul className="flex flex-1 flex-col overflow-y-auto">
            {sorted.map((wish) => (
              <li key={wish.id} className="border-b border-border last:border-b-0">
                <button
                  type="button"
                  onClick={() => onPick(wish)}
                  className="flex w-full flex-col gap-2 px-6 py-4 text-left transition-colors hover:bg-secondary/50 focus-visible:bg-secondary/50 focus-visible:outline-none"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold break-all text-primary">{wish.nickname}</span>
                    <time dateTime={wish.createdAt} className="shrink-0 text-xs text-muted-foreground">
                      {formatWishDate(wish.createdAt)}
                    </time>
                  </div>
                  <p className="leading-relaxed whitespace-pre-line break-words text-foreground/90">{wish.message}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </SheetContent>
    </Sheet>
  )
}
