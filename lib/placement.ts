import { TAG_MAX_Y, TAG_MIN_Y, outerRadiusAt } from './tree-shape'

type Point = { x: number; y: number; z: number }

const IDEAL_SPACING = 0.78
const ACCEPTABLE_SPACING = 0.55
const ATTEMPTS_PER_LAYER = 70
const MAX_EXTRA_LAYERS = 4
const LAYER_STEP = 0.32

function candidate(extra: number): Point & { angle: number } {
  // Bias toward lower tiers, where the tree has more surface area.
  const u = 1 - Math.sqrt(Math.random())
  const y = TAG_MIN_Y + (TAG_MAX_Y - TAG_MIN_Y) * u
  const angle = Math.random() * Math.PI * 2
  const r = outerRadiusAt(y) + 0.14 + extra
  return { x: Math.cos(angle) * r, y, z: Math.sin(angle) * r, angle }
}

function nearest(p: Point, others: Point[]) {
  let min = Infinity
  for (const o of others) {
    const d = Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z)
    if (d < min) min = d
  }
  return min
}

/**
 * Finds a free spot on the tree surface. When the tree gets crowded,
 * it moves outward in additional layers so tags stay readable.
 */
export function findTagPosition(existing: Point[]) {
  let best: (Point & { angle: number }) | null = null
  let bestDistance = -1

  for (let layer = 0; layer <= MAX_EXTRA_LAYERS; layer++) {
    const extra = layer * LAYER_STEP
    for (let i = 0; i < ATTEMPTS_PER_LAYER; i++) {
      const c = candidate(extra)
      const d = nearest(c, existing)
      if (d >= IDEAL_SPACING) return toPlacement(c)
      if (d > bestDistance) {
        best = c
        bestDistance = d
      }
    }
    if (bestDistance >= ACCEPTABLE_SPACING && best) return toPlacement(best)
  }

  return toPlacement(best ?? candidate(0))
}

function toPlacement(c: Point & { angle: number }) {
  return {
    positionX: round(c.x),
    positionY: round(c.y),
    positionZ: round(c.z),
    // Y-rotation that makes the tag's front (+Z) face away from the trunk.
    rotation: round(Math.PI / 2 - c.angle),
  }
}

function round(n: number) {
  return Math.round(n * 1000) / 1000
}
