'use client'

import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { type ComponentRef, type RefObject, useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { easeInOutCubic } from './three-utils'

type OrbitControlsImpl = ComponentRef<typeof OrbitControls>

export type SceneApi = {
  zoomIn: () => void
  zoomOut: () => void
  reset: () => void
  focus: (point: { x: number; y: number; z: number }) => void
}

export type CameraHome = { position: [number, number, number]; target: [number, number, number] }

const MIN_DISTANCE = 3.6
const MAX_DISTANCE = 22
const IDLE_BEFORE_AUTOROTATE = 7

type Animation = {
  fromPos: Vector3
  toPos: Vector3
  fromTarget: Vector3
  toTarget: Vector3
  t: number
  duration: number
}

export function CameraRig({
  apiRef,
  home,
  paused,
}: {
  apiRef: RefObject<SceneApi | null>
  home: CameraHome
  paused: boolean
}) {
  const controls = useRef<OrbitControlsImpl>(null)
  const camera = useThree((s) => s.camera)
  const clock = useThree((s) => s.clock)
  const animation = useRef<Animation | null>(null)
  const lastInteraction = useRef(-Infinity)

  useEffect(() => {
    function animateTo(position: Vector3, target: Vector3, duration = 1.3) {
      const c = controls.current
      if (!c) return
      lastInteraction.current = clock.elapsedTime
      animation.current = {
        fromPos: camera.position.clone(),
        toPos: position,
        fromTarget: c.target.clone(),
        toTarget: target,
        t: 0,
        duration,
      }
    }

    function zoom(factor: number) {
      const c = controls.current
      if (!c) return
      const offset = camera.position.clone().sub(c.target)
      const length = Math.min(MAX_DISTANCE, Math.max(MIN_DISTANCE, offset.length() * factor))
      animateTo(c.target.clone().add(offset.setLength(length)), c.target.clone(), 0.6)
    }

    apiRef.current = {
      zoomIn: () => zoom(0.75),
      zoomOut: () => zoom(1.33),
      reset: () => animateTo(new Vector3(...home.position), new Vector3(...home.target)),
      focus: (p) => {
        const outward = new Vector3(p.x, 0, p.z)
        if (outward.lengthSq() < 0.0001) outward.set(0, 0, 1)
        outward.normalize()
        const target = new Vector3(p.x * 0.7, p.y - 0.25, p.z * 0.7)
        const position = target.clone().add(outward.multiplyScalar(4.2)).add(new Vector3(0, 0.45, 0))
        animateTo(position, target)
      },
    }
  }, [apiRef, camera, clock, home])

  useFrame((_, delta) => {
    const c = controls.current
    if (!c) return
    const anim = animation.current
    if (anim) {
      anim.t = Math.min(1, anim.t + delta / anim.duration)
      const e = easeInOutCubic(anim.t)
      camera.position.lerpVectors(anim.fromPos, anim.toPos, e)
      c.target.lerpVectors(anim.fromTarget, anim.toTarget, e)
      if (anim.t >= 1) animation.current = null
    }
    c.autoRotate = !anim && !paused && clock.elapsedTime - lastInteraction.current > IDLE_BEFORE_AUTOROTATE
    c.update()
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={home.target}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.6}
      zoomSpeed={0.75}
      minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE}
      minPolarAngle={0.22 * Math.PI}
      maxPolarAngle={0.54 * Math.PI}
      autoRotateSpeed={0.45}
      onStart={() => {
        animation.current = null
        lastInteraction.current = clock.elapsedTime
      }}
      onEnd={() => {
        lastInteraction.current = clock.elapsedTime
      }}
    />
  )
}
