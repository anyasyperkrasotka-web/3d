'use client'

import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

export function LoadingScreen({ visible }: { visible: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!visible}
      className={cn(
        'fixed inset-0 z-40 flex flex-col items-center justify-center gap-6 bg-background transition-opacity duration-700',
        visible ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      <Star className="size-10 animate-pulse fill-primary text-primary" aria-hidden="true" />
      <p className="font-serif text-2xl text-foreground">Наряжаем ёлку…</p>
      <div className="h-px w-40 overflow-hidden bg-foreground/15" aria-hidden="true">
        <div className="h-full w-2/5 bg-primary" style={{ animation: 'loader-sweep 1.4s ease-in-out infinite' }} />
      </div>
    </div>
  )
}
