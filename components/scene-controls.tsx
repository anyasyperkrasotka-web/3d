'use client'

import { RotateCcw, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

function ControlButton({
  label,
  onClick,
  pressed,
  children,
}: {
  label: string
  onClick: () => void
  pressed?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn(
        'flex size-11 items-center justify-center rounded-full border border-foreground/15 bg-background/50 text-foreground backdrop-blur-md transition-colors hover:border-primary/60 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        pressed && 'border-primary/70 text-primary',
      )}
    >
      {children}
    </button>
  )
}

type Props = {
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
  soundOn: boolean
  onToggleSound: () => void
  className?: string
}

export function SceneControls({ onZoomIn, onZoomOut, onReset, soundOn, onToggleSound, className }: Props) {
  return (
    <div className={cn('pointer-events-auto flex items-center gap-2', className)}>
      <ControlButton label="Приблизить" onClick={onZoomIn}>
        <ZoomIn className="size-5" aria-hidden="true" />
      </ControlButton>
      <ControlButton label="Отдалить" onClick={onZoomOut}>
        <ZoomOut className="size-5" aria-hidden="true" />
      </ControlButton>
      <ControlButton label="Вернуть камеру" onClick={onReset}>
        <RotateCcw className="size-5" aria-hidden="true" />
      </ControlButton>
      <ControlButton
        label={soundOn ? 'Выключить звук' : 'Включить праздничный звук'}
        onClick={onToggleSound}
        pressed={soundOn}
      >
        {soundOn ? <Volume2 className="size-5" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />}
      </ControlButton>
    </div>
  )
}
