import { connection } from 'next/server'
import { WishApp } from '@/components/wish-app'
import type { WishesResponse } from '@/lib/types'
import { getPublicWishes } from '@/lib/wishes-repo'

export default async function Home() {
  await connection()

  let initial: WishesResponse | null = null
  try {
    initial = await getPublicWishes()
  } catch (error) {
    console.error('[home] failed to load wishes', error)
  }

  return <WishApp initial={initial} />
}
