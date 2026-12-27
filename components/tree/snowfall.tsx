'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { BufferAttribute, BufferGeometry } from 'three'
import { getGlowTexture, seededRandom } from './three-utils'

const SPREAD = 32
const HEIGHT = 16

export function Snowfall({ count }: { count: number }) {
  const { geometry, speeds, phases } = useMemo(() => {
    const rand = seededRandom(4)
    const positions = new Float32Array(count * 3)
    const speeds = new Float32Array(count)
    const phases = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * SPREAD
      positions[i * 3 + 1] = rand() * HEIGHT
      positions[i * 3 + 2] = (rand() - 0.5) * SPREAD
      speeds[i] = 0.35 + rand() * 0.65
      phases[i] = rand() * Math.PI * 2
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(positions, 3))
    return { geometry, speeds, phases }
  }, [count])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = clock.elapsedTime
    const attr = geometry.getAttribute('position') as BufferAttribute
    const arr = attr.array as Float32Array
    for (let i = 0; i < count; i++) {
      const j = i * 3
      arr[j + 1] -= speeds[i] * dt
      arr[j] += Math.sin(t * 0.6 + phases[i]) * 0.12 * dt
      arr[j + 2] += Math.cos(t * 0.5 + phases[i]) * 0.08 * dt
      if (arr[j + 1] < 0) {
        arr[j + 1] = HEIGHT
        arr[j] = (Math.random() - 0.5) * SPREAD
        arr[j + 2] = (Math.random() - 0.5) * SPREAD
      }
    }
    attr.needsUpdate = true
  })

  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        map={getGlowTexture()}
        size={0.11}
        color="#f6eedb"
        transparent
        opacity={0.9}
        depthWrite={false}
      />
    </points>
  )
}
