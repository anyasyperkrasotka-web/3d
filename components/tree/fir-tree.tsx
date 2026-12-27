'use client'

import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  Color,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  type InstancedMesh,
  Object3D,
  Quaternion,
  Vector3,
} from 'three'
import { TIERS, TREE_TOP, type Tier } from '@/lib/tree-shape'
import { seededRandom } from './three-utils'

const DEEP = new Color('#06301f')
const MID = new Color('#0f5a3b')
const TIP = new Color('#2a8a5c')

function buildTierGeometry(tier: Tier, seed: number) {
  const geometry = new ConeGeometry(tier.radius, tier.height, 72, 10, true)
  const pos = geometry.attributes.position
  const colors: number[] = []
  const v = new Vector3()
  const c = new Color()

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const h = (v.y + tier.height / 2) / tier.height
    const angle = Math.atan2(v.z, v.x)
    const edge = Math.pow(1 - h, 2.6)
    // Integer frequencies keep the seam at ±π continuous.
    const scallop = Math.pow(Math.abs(Math.sin(angle * 9 + seed)), 0.6)
    const noise = Math.sin(angle * 23 + h * 17 + seed) * Math.cos(angle * 7 - h * 11)
    const radial = 1 + 0.13 * edge * scallop + 0.035 * noise * (1 - h)
    v.x *= radial
    v.z *= radial
    v.y -= edge * 0.28 * scallop
    pos.setXYZ(i, v.x, v.y, v.z)

    const lightness = Math.min(1, 0.25 + scallop * edge * 0.9 + h * 0.25 + noise * 0.12)
    if (lightness < 0.5) c.copy(DEEP).lerp(MID, lightness * 2)
    else c.copy(MID).lerp(TIP, (lightness - 0.5) * 2)
    colors.push(c.r, c.g, c.b)
  }

  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  geometry.translate(0, tier.bottom + tier.height / 2, 0)
  return geometry
}

function NeedleSprigs({ count, castShadow }: { count: number; castShadow: boolean }) {
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const rand = seededRandom(7)
    const dummy = new Object3D()
    const up = new Vector3(0, 1, 0)
    const dir = new Vector3()
    const q = new Quaternion()
    const color = new Color()
    const palette = ['#0d5236', '#136a45', '#0a432c', '#1c7b51', '#0f5e3e'].map((p) => new Color(p))
    const weights = TIERS.map((t) => t.radius * t.height)
    const totalWeight = weights.reduce((a, b) => a + b, 0)

    for (let i = 0; i < count; i++) {
      let pick = rand() * totalWeight
      let tierIndex = 0
      while (pick > weights[tierIndex] && tierIndex < TIERS.length - 1) pick -= weights[tierIndex++]
      const tier = TIERS[tierIndex]

      const h = 1 - Math.sqrt(rand())
      const angle = rand() * Math.PI * 2
      const r = tier.radius * (1 - h) * (0.78 + rand() * 0.26)
      const y = tier.bottom + h * tier.height - (1 - h) * 0.12

      dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
      dir.set(Math.cos(angle), -0.25 - rand() * 0.4, Math.sin(angle)).normalize()
      q.setFromUnitVectors(up, dir)
      dummy.quaternion.copy(q)
      const s = 0.7 + rand() * 0.7 * (1 - h * 0.5)
      dummy.scale.set(s, s * (0.8 + rand() * 0.6), s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)

      color.copy(palette[Math.floor(rand() * palette.length)]).offsetHSL(0, 0, (rand() - 0.5) * 0.05)
      mesh.setColorAt(i, color)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [count])

  const geometry = useMemo(() => {
    const g = new ConeGeometry(0.05, 0.46, 5)
    g.translate(0, 0.23, 0)
    return g
  }, [])

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]} castShadow={castShadow} receiveShadow>
      <meshStandardMaterial roughness={0.78} metalness={0.05} />
    </instancedMesh>
  )
}

export function FirTree({ quality }: { quality: 'high' | 'low' }) {
  const tiers = useMemo(() => TIERS.map((tier, i) => buildTierGeometry(tier, i * 1.37)), [])

  return (
    <group>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.3, 0.9, 16]} />
        <meshStandardMaterial color="#3a2415" roughness={1} />
      </mesh>

      <mesh position={[0, 0.55 + (TREE_TOP - 0.55) / 2 - 0.1, 0]}>
        <coneGeometry args={[TIERS[0].radius * 0.82, TREE_TOP - 0.55, 32]} />
        <meshStandardMaterial color="#041c12" roughness={1} />
      </mesh>

      {tiers.map((geometry, i) => (
        <mesh key={i} geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.88} metalness={0.02} side={DoubleSide} />
        </mesh>
      ))}

      <NeedleSprigs count={quality === 'high' ? 2800 : 1100} castShadow={quality === 'high'} />
    </group>
  )
}
