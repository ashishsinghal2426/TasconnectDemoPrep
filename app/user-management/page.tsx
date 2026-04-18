import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSessionByToken } from '@/lib/session'
import LogoutButton from '@/components/dashboard/LogoutButton'

export default async function UserManagementPage() {
  const cookieStore = cookies()
  const token = cookieStore.get('tasconnect_session')?.value
  const session = token ? getSessionByToken(token) : null
  if (!session) redirect('/login')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-indigo-600 font-bold text-xl tracking-tight">TASConnect</span>
            <span className="text-gray-300 text-lg">|</span>
            <span className="text-gray-600 text-sm font-medium">Working Capital Platform</span>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center gap-2 text-sm text-gray-500">
          <Link href="/dashboard" className="hover:text-indigo-600 transition-colors">
            Dashboard
          </Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">User Management</span>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
          <span className="text-5xl" aria-hidden="true">👥</span>
          <h1 className="mt-4 text-xl font-bold text-gray-900">User Management</h1>
          <p className="mt-2 text-sm text-gray-500">This feature is coming soon.</p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </main>
    </div>
  )
}
