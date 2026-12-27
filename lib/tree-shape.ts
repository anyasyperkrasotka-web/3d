export type Tier = { bottom: number; height: number; radius: number }

export const TIER_COUNT = 7

export const TIERS: Tier[] = Array.from({ length: TIER_COUNT }, (_, i) => {
  const t = i / (TIER_COUNT - 1)
  return {
    bottom: 0.55 + i * 0.78,
    height: 2.05 - i * 0.13,
    radius: 2.65 * (1 - t * 0.78),
  }
})

export const TREE_TOP = TIERS[TIER_COUNT - 1].bottom + TIERS[TIER_COUNT - 1].height

export const TAG_MIN_Y = 1.15
export const TAG_MAX_Y = 5.55

/** Outer radius of the tree silhouette at height y (max over overlapping tiers). */
export function outerRadiusAt(y: number) {
  let r = 0
  for (const tier of TIERS) {
    if (y >= tier.bottom && y <= tier.bottom + tier.height) {
      const local = tier.radius * (1 - (y - tier.bottom) / tier.height)
      if (local > r) r = local
    }
  }
  return r
}
