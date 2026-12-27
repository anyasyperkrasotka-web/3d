'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { List } from 'lucide-react'
import { toast } from 'sonner'
import useSWR from 'swr'
import { LoadingScreen } from '@/components/loading-screen'
import { SceneControls } from '@/components/scene-controls'
import { SceneErrorBoundary } from '@/components/scene-error-boundary'
import type { SceneApi } from '@/components/tree/camera-rig'
import { Button } from '@/components/ui/button'
import { WishDetailDialog } from '@/components/wish-detail-dialog'
import { WishFormDialog } from '@/components/wish-form-dialog'
import { WishesSheet } from '@/components/wishes-sheet'
import { useAmbientSound } from '@/hooks/use-ambient-sound'
import { useMediaQuery } from '@/hooks/use-media-query'
import type { Wish, WishesResponse } from '@/lib/types'

const TreeScene = dynamic(() => import('@/components/tree/tree-scene'), { ssr: false })

const MAX_TAGS_DESKTOP = 140
const MAX_TAGS_MOBILE = 45

async function fetchWishes(url: string): Promise<WishesResponse> {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export function WishApp({ initial }: { initial: WishesResponse | null }) {
  const { data, error, mutate } = useSWR<WishesResponse>('/api/wishes', fetchWishes, {
    fallbackData: initial ?? undefined,
    refreshInterval: 4000,
    revalidateOnFocus: true,
    keepPreviousData: true,
    dedupingInterval: 1500,
  })

  const isMobile = useMediaQuery('(max-width: 767px)')
  const [sceneReady, setSceneReady] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [highlightId, setHighlightId] = useState<number | null>(null)
  const sceneApi = useRef<SceneApi | null>(null)
  const sound = useAmbientSound()

  const wishes = useMemo(() => data?.wishes ?? [], [data])
  const total = data?.total ?? 0
  const visibleWishes = useMemo(
    () => wishes.slice(0, isMobile ? MAX_TAGS_MOBILE : MAX_TAGS_DESKTOP),
    [wishes, isMobile],
  )
  const [initialIds] = useState(() => new Set((initial?.wishes ?? []).map((w) => w.id)))
  const selectedWish = useMemo(() => wishes.find((w) => w.id === selectedId) ?? null, [wishes, selectedId])

  const errorShown = useRef(false)
  useEffect(() => {
    if (error && !errorShown.current) {
      errorShown.current = true
      toast.error('Нет связи с ёлкой. Пробуем переподключиться…')
    }
    if (!error) errorShown.current = false
  }, [error])

  useEffect(() => {
    if (highlightId === null) return
    const timer = window.setTimeout(() => setHighlightId(null), 6000)
    return () => window.clearTimeout(timer)
  }, [highlightId])

  const handleSelect = useCallback(
    (id: number) => {
      setSelectedId(id)
      const wish = wishes.find((w) => w.id === id)
      if (wish) sceneApi.current?.focus(wish)
    },
    [wishes],
  )

  const handleCreated = useCallback(
    (wish: Wish) => {
      mutate(
        (prev) => ({
          wishes: [wish, ...(prev?.wishes ?? []).filter((w) => w.id !== wish.id)],
          total: (prev?.total ?? 0) + 1,
        }),
        { revalidate: false },
      )
      setHighlightId(wish.id)
      toast.success('Твоё пожелание теперь украшает ёлку!')
      window.setTimeout(() => sceneApi.current?.focus(wish), 350)
    },
    [mutate],
  )

  const handlePick = useCallback(
    (wish: Wish) => {
      setListOpen(false)
      if (visibleWishes.some((w) => w.id === wish.id)) sceneApi.current?.focus(wish)
      window.setTimeout(() => setSelectedId(wish.id), 250)
    },
    [visibleWishes],
  )

  const loadFailed = !data && !!error
  const isEmpty = !!data && total === 0

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background">
      <div className="absolute inset-0 touch-none">
        <SceneErrorBoundary onError={() => setSceneReady(true)}>
          <TreeScene
            wishes={visibleWishes}
            isMobile={isMobile}
            selectedId={selectedId}
            highlightId={highlightId}
            initialIds={initialIds}
            onSelect={handleSelect}
            onReady={() => setSceneReady(true)}
            apiRef={sceneApi}
            paused={selectedId !== null || formOpen}
          />
        </SceneErrorBoundary>
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-3 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] text-center md:gap-4 md:pt-10">
        <h1 className="max-w-3xl font-serif text-4xl leading-tight font-semibold text-balance text-foreground md:text-6xl">
          Загадай желание этой зимой ✨
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-pretty text-foreground/75 md:text-base">
          Оставь своё пожелание на нашей общей ёлке. Пусть его увидят все!
        </p>
        <Button
          size="lg"
          onClick={() => setFormOpen(true)}
          className="pointer-events-auto mt-1 h-12 rounded-full px-7 text-base font-semibold shadow-[0_0_32px_-6px] shadow-primary/60 md:h-13 md:px-8"
        >
          🎁 Оставить пожелание
        </Button>
        {isEmpty && (
          <p className="max-w-xs text-sm leading-relaxed text-primary md:max-w-sm">
            Ёлка ещё ждёт первое желание — стань тем, кто его повесит.
          </p>
        )}
        {loadFailed && (
          <p role="alert" className="max-w-sm text-sm leading-relaxed text-destructive">
            Не удалось загрузить пожелания. Мы продолжаем пробовать.
          </p>
        )}
      </header>

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:grid md:grid-cols-[1fr_auto_1fr] md:items-end md:px-8 md:pb-7">
        <div className="flex items-end justify-between gap-3 md:contents">
          <div className="pointer-events-auto flex flex-col items-start gap-2 md:row-start-1 md:justify-self-start">
            <p className="text-sm text-foreground/80" aria-live="polite">
              Уже загадано желаний: <span className="font-semibold text-primary tabular-nums">{total}</span>
            </p>
            <Button
              variant="outline"
              onClick={() => setListOpen(true)}
              className="h-11 rounded-full border-foreground/15 bg-background/50 backdrop-blur-md hover:border-primary/60"
            >
              <List aria-hidden="true" />
              Посмотреть все пожелания
            </Button>
          </div>
          <SceneControls
            className="flex-col md:col-start-3 md:row-start-1 md:flex-row md:justify-self-end"
            onZoomIn={() => sceneApi.current?.zoomIn()}
            onZoomOut={() => sceneApi.current?.zoomOut()}
            onReset={() => sceneApi.current?.reset()}
            soundOn={sound.enabled}
            onToggleSound={sound.toggle}
          />
        </div>
        <p className="text-center font-serif text-xl text-foreground/85 italic md:col-start-2 md:row-start-1 md:text-2xl">
          Пусть все мечты сбываются!
        </p>
      </footer>

      <WishFormDialog open={formOpen} onOpenChange={setFormOpen} onCreated={handleCreated} />
      <WishDetailDialog wish={selectedWish} onClose={() => setSelectedId(null)} />
      <WishesSheet open={listOpen} onOpenChange={setListOpen} wishes={wishes} total={total} onPick={handlePick} />
      <LoadingScreen visible={!sceneReady} />
    </main>
  )
}
