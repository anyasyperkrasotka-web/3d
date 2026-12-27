'use client'

import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode; onError: () => void }

export class SceneErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('[scene] 3D scene failed', error)
    this.props.onError()
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="flex h-full items-center justify-center px-6 text-center">
          <p className="max-w-sm leading-relaxed text-muted-foreground">
            Не удалось запустить 3D-ёлку на этом устройстве. Пожелания по-прежнему доступны в списке ниже.
          </p>
        </div>
      )
    }
    return this.props.children
  }
}
