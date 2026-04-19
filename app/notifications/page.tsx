import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSessionByToken } from '@/lib/session'
import db from '@/lib/db'
import LogoutButton from '@/components/dashboard/LogoutButton'
import NotificationsTable from '@/components/notifications/NotificationsTable'

export default async function NotificationsPage() {
  const cookieStore = cookies()
  const token = cookieStore.get('tasconnect_session')?.value
  const session = token ? getSessionByToken(token) : null
  if (!session) redirect('/login')

  const notifications = db
    .prepare(`SELECT notification_id, message, created_at, is_read FROM notifications WHERE user_id = ? AND is_deleted = 0 ORDER BY created_at DESC LIMIT 200`)
    .all(session.userId) as Array<{ notification_id: string; message: string; created_at: string; is_read: 0 | 1 }>

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-brand-600 font-bold text-xl tracking-tight">TASConnect</span>
            <span className="text-gray-300 text-lg">|</span>
            <span className="text-gray-600 text-sm font-medium">Working Capital Platform</span>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center gap-2 text-sm text-gray-500">
          <Link href="/dashboard" className="hover:text-brand-600 transition-colors">
            Dashboard
          </Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">Notifications</span>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
          <div className="px-6 pt-6 pb-4">
            <h1 className="text-xl font-bold text-gray-900">Notifications</h1>
          </div>
          <div className="px-6 pb-6">
            <NotificationsTable notifications={notifications} />
          </div>
        </div>
      </main>
    </div>
  )
}
