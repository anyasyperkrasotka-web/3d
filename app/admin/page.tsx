import type { Metadata } from 'next'
import { connection } from 'next/server'
import { AdminLogin } from '@/components/admin/admin-login'
import { AdminPanel } from '@/components/admin/admin-panel'
import { isAdmin, isAdminConfigured } from '@/lib/admin-auth'
import { getAllWishesForAdmin } from '@/lib/wishes-repo'

export const metadata: Metadata = {
  title: 'Управление',
  robots: { index: false, follow: false, nocache: true },
}

export default async function AdminPage() {
  await connection()

  if (!(await isAdmin())) {
    return <AdminLogin configured={isAdminConfigured()} />
  }

  let wishes = null
  try {
    wishes = await getAllWishesForAdmin()
  } catch (error) {
    console.error('[admin] load failed', error)
  }

  return <AdminPanel wishes={wishes} />
}
