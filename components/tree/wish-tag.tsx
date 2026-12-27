'use client'

import { RoundedBox, Text } from '@react-three/drei'
import { type ThreeEvent, useFrame } from '@react-three/fiber'
import { memo, useEffect, useRef, useState } from 'react'
import type { Group, MeshStandardMaterial } from 'three'
import type { Wish } from '@/lib/types'
import { easeOutBack } from './three-utils'

const FONT_TITLE = '/fonts/cormorant-bold.ttf'
const FONT_BODY = '/fonts/manrope-medium.ttf'

const VARIANTS = [
  { body: '#8a5a33', roughness: 0.72, metalness: 0, title: '#fbefd6', text: '#efdcbb', trim: '#d9b25f' },
  { body: '#caa14c', roughness: 0.28, metalness: 0.88, title: '#24170a', text: '#3a280f', trim: '#f4dc9a' },
  { body: '#f2e7d0', roughness: 0.95, metalness: 0, title: '#0f3d2e', text: '#2f5546', trim: '#b8892f' },
] as const

function snippet(message: string) {
  const flat = message.replace(/\s+/g, ' ')
  return flat.length > 44 ? `${flat.slice(0, 42).trimEnd()}…` : flat
}

type Props = {
  wish: Wish
  delay: number
  selected: boolean
  highlighted: boolean
  onSelect: (id: number) => void
}

export const WishTag = memo(function WishTag({ wish, delay, selected, highlighted, onSelect }: Props) {
  const swing = useRef<Group>(null)
  const body = useRef<Group>(null)
  const material = useRef<MeshStandardMaterial>(null)
  const start = useRef<number | null>(null)
  const scale = useRef(1)
  const [hovered, setHovered] = useState(false)
  const variant = VARIANTS[wish.id % VARIANTS.length]
  const titleSize = wish.nickname.length > 12 ? 0.062 : 0.084

  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = 'pointer'
    return () => {
      document.body.style.cursor = ''
    }
  }, [hovered])

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    if (start.current === null) start.current = t
    const appear = Math.min(1, Math.max(0, (t - start.current - delay) / 0.9))

    if (swing.current) {
      swing.current.rotation.z = Math.sin(t * 0.9 + wish.id * 1.7) * 0.05 + Math.sin(t * 0.37 + wish.id) * 0.025
      swing.current.rotation.x = Math.sin(t * 0.6 + wish.id * 0.9) * 0.03
    }

    const target = selected ? 1.6 : hovered ? 1.14 : 1
    scale.current += (target - scale.current) * Math.min(1, delta * 8)
    if (body.current) {
      body.current.scale.setScalar(Math.max(0.0001, easeOutBack(appear) * scale.current))
      const zTarget = selected ? 0.28 : 0
      body.current.position.z += (zTarget - body.current.position.z) * Math.min(1, delta * 6)
    }

    if (material.current) {
      const pulse = highlighted ? 0.35 + 0.35 * Math.sin(t * 4) : hovered || selected ? 0.18 : 0
      material.current.emissiveIntensity += (pulse - material.current.emissiveIntensity) * Math.min(1, delta * 6)
    }
  })

  function handleClick(e: ThreeEvent<MouseEvent>) {
    e.stopPropagation()
    if (e.delta > 6) return
    onSelect(wish.id)
  }

  return (
    <group position={[wish.x, wish.y, wish.z]} rotation={[0, wish.rotation, 0]}>
      <group ref={swing}>
        <mesh position={[0, -0.08, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 0.16, 4]} />
          <meshStandardMaterial color="#d9b25f" metalness={0.8} roughness={0.35} />
        </mesh>
        <group ref={body} position={[0, -0.36, 0]} scale={0.0001}>
          <group
            onClick={handleClick}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHovered(true)
            }}
            onPointerOut={() => setHovered(false)}
          >
            <RoundedBox args={[0.68, 0.44, 0.04]} radius={0.035} smoothness={3} castShadow>
              <meshStandardMaterial
                ref={material}
                color={variant.body}
                roughness={variant.roughness}
                metalness={variant.metalness}
                emissive="#d9b25f"
                emissiveIntensity={0}
              />
            </RoundedBox>
            <mesh position={[0, 0.185, 0.022]}>
              <torusGeometry args={[0.022, 0.006, 6, 16]} />
              <meshStandardMaterial color={variant.trim} metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.12, 0.0215]}>
              <planeGeometry args={[0.5, 0.004]} />
              <meshBasicMaterial color={variant.trim} transparent opacity={0.7} />
            </mesh>
            <Text
              font={FONT_TITLE}
              position={[0, 0.085, 0.023]}
              fontSize={titleSize}
              maxWidth={0.6}
              textAlign="center"
              anchorX="center"
              anchorY="middle"
              color={variant.title}
              overflowWrap="break-word"
            >
              {wish.nickname}
            </Text>
            <Text
              font={FONT_BODY}
              position={[0, -0.03, 0.023]}
              fontSize={0.043}
              maxWidth={0.58}
              lineHeight={1.25}
              textAlign="center"
              anchorX="center"
              anchorY="middle"
              color={variant.text}
              overflowWrap="break-word"
            >
              {snippet(wish.message)}
            </Text>
          </group>
        </group>
      </group>
    </group>
  )
})
