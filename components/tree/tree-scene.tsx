'use client'

import { Environment, Lightformer, Stars } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { type RefObject, Suspense, useRef } from 'react'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import type { Wish } from '@/lib/types'
import { type CameraHome, CameraRig, type SceneApi } from './camera-rig'
import { Baubles, Garland, TreeStar, WarmGlowLights } from './decorations'
import { FirTree } from './fir-tree'
import { Snowfall } from './snowfall'
import { WishTag } from './wish-tag'

const NIGHT = '#06120d'

const HOME_DESKTOP: CameraHome = { position: [0, 6.6, 18], target: [0, 6.1, 0] }
const HOME_MOBILE: CameraHome = { position: [0, 6.8, 22], target: [0, 6.2, 0] }

function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    frames.current += 1
    if (frames.current > 4) {
      done.current = true
      onReady()
    }
  })
  return null
}

function Ground() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial color="#cfdcd5" roughness={1} />
      </mesh>
      {[
        [1.6, 0.9, 1.5],
        [-1.9, -0.6, 1.3],
        [0.3, -2.1, 1.7],
        [-0.8, 2.0, 1.2],
        [2.3, -1.6, 1.0],
      ].map(([x, z, s], i) => (
        <mesh key={i} position={[x, 0, z]} scale={[s, 0.22, s]} receiveShadow>
          <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#dbe6e0" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

export type TreeSceneProps = {
  wishes: Wish[]
  isMobile: boolean
  selectedId: number | null
  highlightId: number | null
  initialIds: Set<number>
  onSelect: (id: number) => void
  onReady: () => void
  apiRef: RefObject<SceneApi | null>
  paused: boolean
}

export default function TreeScene({
  wishes,
  isMobile,
  selectedId,
  highlightId,
  initialIds,
  onSelect,
  onReady,
  apiRef,
  paused,
}: TreeSceneProps) {
  const quality = isMobile ? 'low' : 'high'
  const home = isMobile ? HOME_MOBILE : HOME_DESKTOP

  return (
    <Canvas
      shadows
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      camera={{ position: home.position, fov: isMobile ? 46 : 38, near: 0.1, far: 120 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
        gl.outputColorSpace = SRGBColorSpace
      }}
      aria-label="Интерактивная 3D-ёлка с пожеланиями"
    >
      <color attach="background" args={[NIGHT]} />
      <fog attach="fog" args={[NIGHT, 14, 38]} />

      <ambientLight intensity={0.35} color="#a9c7b8" />
      <hemisphereLight args={['#3b6b59', '#0b0f0d', 0.55]} />
      <directionalLight
        position={[6, 12, 8]}
        intensity={1.7}
        color="#d6e4ff"
        castShadow
        shadow-mapSize={isMobile ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={9}
        shadow-camera-bottom={-2}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <WarmGlowLights />

      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.2} color="#ffd9a0" position={[0, 5, -7]} scale={[10, 4, 1]} />
        <Lightformer intensity={1.2} color="#bfe0d0" rotation-y={Math.PI / 2} position={[-7, 3, 0]} scale={[8, 2, 1]} />
        <Lightformer intensity={1.6} color="#ffe6b8" rotation-y={-Math.PI / 2} position={[7, 2, 2]} scale={[6, 3, 1]} />
        <Lightformer intensity={0.8} color="#ffffff" rotation-x={Math.PI / 2} position={[0, 8, 0]} scale={[6, 6, 1]} />
      </Environment>

      <Stars radius={70} depth={30} count={isMobile ? 1500 : 4000} factor={3.2} saturation={0} fade speed={0.6} />

      <Ground />
      <FirTree quality={quality} />
      <Garland quality={quality} />
      <Baubles quality={quality} />
      <TreeStar />
      <Snowfall count={isMobile ? 700 : 1800} />

      <Suspense fallback={null}>
        {wishes.map((wish, i) => (
          <WishTag
            key={wish.id}
            wish={wish}
            delay={initialIds.has(wish.id) ? 0.5 + Math.min(i, 60) * 0.035 : 0}
            selected={wish.id === selectedId}
            highlighted={wish.id === highlightId}
            onSelect={onSelect}
          />
        ))}
      </Suspense>

      <CameraRig apiRef={apiRef} home={home} paused={paused} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  )
}
