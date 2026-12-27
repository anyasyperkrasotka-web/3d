'use client'

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { Wish } from '@/lib/types'
import { formatWishDate } from '@/lib/format'

export function WishDetailDialog({ wish, onClose }: { wish: Wish | null; onClose: () => void }) {
  return (
    <Dialog open={wish !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="gap-0 overflow-hidden border-primary/40 bg-card p-0 sm:max-w-md">
        {wish && (
          <article className="flex flex-col gap-5 px-7 pt-9 pb-8 text-center">
            <span className="mx-auto h-px w-12 bg-primary" aria-hidden="true" />
            <DialogDescription className="font-serif text-2xl leading-snug font-medium whitespace-pre-line break-words text-foreground text-pretty">
              {`«${wish.message}»`}
            </DialogDescription>
            <footer className="flex flex-col gap-1">
              <DialogTitle className="text-base font-semibold break-words text-primary">{wish.nickname}</DialogTitle>
              <time dateTime={wish.createdAt} className="text-sm text-muted-foreground">
                {formatWishDate(wish.createdAt)}
              </time>
            </footer>
          </article>
        )}
      </DialogContent>
    </Dialog>
  )
}
