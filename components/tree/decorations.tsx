'use client'

import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ExtrudeGeometry,
  type Group,
  type InstancedMesh,
  Object3D,
  type PointLight,
  type Points,
  Shape,
  Vector3,
} from 'three'
import { TREE_TOP, outerRadiusAt } from '@/lib/tree-shape'
import { getGlowTexture, seededRandom } from './three-utils'

const BULB_COLORS = ['#ffd27a', '#fff1d0', '#ffb347', '#ffe3a3'].map((c) => new Color(c))

function spiralPoints(count: number, turns: number, phase: number) {
  const points: Vector3[] = []
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    const y = 0.8 + t * 5.5
    const angle = t * Math.PI * 2 * turns + phase
    const r = outerRadiusAt(y) * 0.95 + 0.05
    points.push(new Vector3(Math.cos(angle) * r, y - 0.04, Math.sin(angle) * r))
  }
  return points
}

export function Garland({ quality }: { quality: 'high' | 'low' }) {
  const count = quality === 'high' ? 240 : 130
  const pointsRef = useRef<Points>(null)

  const { positions, baseColors, phases, curve } = useMemo(() => {
    const a = spiralPoints(Math.floor(count / 2), 5.5, 0)
    const b = spiralPoints(Math.ceil(count / 2), 5.5, Math.PI)
    const all = [...a, ...b]
    const positions = new Float32Array(all.length * 3)
    const baseColors = new Float32Array(all.length * 3)
    const phases = new Float32Array(all.length)
    const rand = seededRandom(31)
    all.forEach((p, i) => {
      positions.set([p.x, p.y, p.z], i * 3)
      const c = BULB_COLORS[i % BULB_COLORS.length]
      baseColors.set([c.r, c.g, c.b], i * 3)
      phases[i] = rand() * Math.PI * 2
    })
    return { positions, baseColors, phases, curve: new CatmullRomCurve3(a) }
  }, [count])

  const glowGeometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(positions, 3))
    g.setAttribute('color', new BufferAttribute(baseColors.slice(), 3))
    return g
  }, [positions, baseColors])

  const bulbRef = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = bulbRef.current
    if (!mesh) return
    const dummy = new Object3D()
    const c = new Color()
    for (let i = 0; i < positions.length / 3; i++) {
      dummy.position.set(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2])
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      c.setRGB(baseColors[i * 3], baseColors[i * 3 + 1], baseColors[i * 3 + 2])
      mesh.setColorAt(i, c)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [positions, baseColors])

  useFrame(({ clock }) => {
    const attr = glowGeometry.getAttribute('color') as BufferAttribute
    const t = clock.elapsedTime
    for (let i = 0; i < phases.length; i++) {
      const k = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.8 + phases[i]), 2)
      attr.setXYZ(i, baseColors[i * 3] * k, baseColors[i * 3 + 1] * k, baseColors[i * 3 + 2] * k)
    }
    attr.needsUpdate = true
  })

  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 400, 0.007, 4, false]} />
        <meshStandardMaterial color="#6b5320" metalness={0.8} roughness={0.4} />
      </mesh>
      <instancedMesh ref={bulbRef} args={[undefined, undefined, positions.length / 3]}>
        <sphereGeometry args={[0.034, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <points ref={pointsRef} geometry={glowGeometry}>
        <pointsMaterial
          map={getGlowTexture()}
          size={0.38}
          vertexColors
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  )
}

export function Baubles({ quality }: { quality: 'high' | 'low' }) {
  const count = quality === 'high' ? 70 : 44
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const rand = seededRandom(91)
    const dummy = new Object3D()
    const color = new Color()
    const gold = new Color('#d9a84a')
    const champagne = new Color('#f1dfb4')
    const emerald = new Color('#0e6a4b')

    for (let i = 0; i < count; i++) {
      const t = (i + rand() * 0.6) / count
      const y = 0.95 + (1 - Math.sqrt(1 - t)) * 4.9
      const angle = i * 2.39996 + rand() * 0.3
      const r = outerRadiusAt(y) * 0.9
      const size = 0.17 - (y / 6) * 0.07 + rand() * 0.02
      dummy.position.set(Math.cos(angle) * r, y - 0.08, Math.sin(angle) * r)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      const roll = rand()
      color.copy(roll < 0.62 ? gold : roll < 0.84 ? champagne : emerald)
      mesh.setColorAt(i, color)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [count])

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow>
      <sphereGeometry args={[1, 24, 24]} />
      <meshStandardMaterial metalness={0.92} roughness={0.2} envMapIntensity={1.4} />
    </instancedMesh>
  )
}

function starShape(outer: number, inner: number) {
  const shape = new Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  return shape
}

export function TreeStar() {
  const group = useRef<Group>(null)
  const light = useRef<PointLight>(null)
  const geometry = useMemo(() => {
    const g = new ExtrudeGeometry(starShape(0.42, 0.18), {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.035,
      bevelSegments: 3,
    })
    g.center()
    return g
  }, [])

  const haloGeometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0]), 3))
    return g
  }, [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (group.current) group.current.rotation.y = t * 0.35
    if (light.current) light.current.intensity = 7 + Math.sin(t * 2.1) * 1.2
  })

  return (
    <group position={[0, TREE_TOP + 0.28, 0]}>
      <group ref={group}>
        <mesh geometry={geometry} castShadow>
          <meshStandardMaterial
            color="#f2c766"
            emissive="#e3a73a"
            emissiveIntensity={1.6}
            metalness={0.7}
            roughness={0.25}
            toneMapped={false}
          />
        </mesh>
      </group>
      <points geometry={haloGeometry}>
        <pointsMaterial
          map={getGlowTexture()}
          size={2.6}
          color="#ffcf7a"
          transparent
          opacity={0.75}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </points>
      <pointLight ref={light} color="#ffcf7a" intensity={7} distance={6} decay={2} />
    </group>
  )
}

export function WarmGlowLights() {
  const a = useRef<PointLight>(null)
  const b = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (a.current) a.current.intensity = 7 + Math.sin(t * 1.3) * 0.8
    if (b.current) b.current.intensity = 5 + Math.sin(t * 1.7 + 2) * 0.6
  })
  return (
    <>
      <pointLight ref={a} position={[3, 2.4, 3.2]} color="#ffb75e" intensity={7} distance={9} decay={2} />
      <pointLight ref={b} position={[-3.2, 4.1, -2.4]} color="#ffc27a" intensity={5} distance={8} decay={2} />
    </>
  )
}
