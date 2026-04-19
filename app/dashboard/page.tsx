import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import db from '@/lib/db'
import { getSessionByToken } from '@/lib/session'
import DashboardTile from '@/components/dashboard/DashboardTile'
import LogoutButton from '@/components/dashboard/LogoutButton'

const TILES = [
  {
    href: '/invoices',
    icon: '🧾',
    title: 'Manage Invoices',
    subtitle: 'View, approve and submit invoices for financing',
  },
  {
    href: '/user-management',
    icon: '👥',
    title: 'User Management',
    subtitle: 'Add and manage platform users',
  },
  {
    href: '/manage-banks',
    icon: '🏦',
    title: 'Manage Banks',
    subtitle: 'Configure bank accounts and relationships',
  },
]

function buildDashboardTiles(unreadCount: number) {
  return [
    ...TILES,
    {
      href: '/notifications',
      icon: '🔔',
      title: 'Notifications',
      subtitle: `${unreadCount} unread`,
    },
  ]
}

export default async function DashboardPage() {
  const cookieStore = cookies()
  const token = cookieStore.get('tasconnect_session')?.value
  const session = token ? getSessionByToken(token) : null
  if (!session) redirect('/login')

  const userProfile = db
    .prepare(`SELECT first_name FROM entity_users WHERE user_id = ? AND is_deleted = 0`)
    .get(session.userId) as { first_name: string } | undefined
  const displayName = userProfile?.first_name ?? session.userEmail.split('@')[0]

  const result = db
    .prepare(`SELECT COUNT(*) as unreadCount FROM notifications WHERE user_id = ? AND is_read = 0 AND is_deleted = 0`)
    .get(session.userId) as { unreadCount: number } | undefined
  const unreadCount = result?.unreadCount ?? 0

  const tiles = buildDashboardTiles(unreadCount)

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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {displayName}</h1>
          <p className="mt-1 text-sm text-gray-500">What would you like to do today?</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {tiles.map((tile) => (
            <DashboardTile key={tile.href} {...tile} />
          ))}
        </div>
      </main>
    </div>
  )
}
