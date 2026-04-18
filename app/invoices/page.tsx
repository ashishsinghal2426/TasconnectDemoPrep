import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSessionByToken } from '@/lib/session'
import {
  resolveDDProductId, validateEntityProduct, validateEntityUser,
  getInvoicesByStatus, getAllowedActions
} from '@/lib/invoices'
import InvoiceTabs from '@/components/invoices/InvoiceTabs'
import InvoiceTable from '@/components/invoices/InvoiceTable'
import LogoutButton from '@/components/dashboard/LogoutButton'

type Props = {
  searchParams: { tab?: string }
}

const DEFAULT_TAB = 'AVAILABLE_FOR_FINANCE'

export default async function InvoicesPage({ searchParams }: Props) {
  const cookieStore = cookies()
  const token = cookieStore.get('tasconnect_session')?.value
  const session = token ? getSessionByToken(token) : null
  if (!session) redirect('/login')

  const activeTab = searchParams.tab ?? DEFAULT_TAB

  if (!validateEntityUser(session.entityId, session.userId)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-red-600">Your account is not active for this entity.</p>
      </div>
    )
  }

  const productId = resolveDDProductId()
  const productEnabled = productId ? validateEntityProduct(session.entityId, productId) : false

  const invoices = productId && productEnabled
    ? getInvoicesByStatus(session.entityId, productId, activeTab).map(r => ({ ...r }))
    : []
  const allowedActions = productId && productEnabled
    ? getAllowedActions(session.entityId, productId, activeTab).map(r => ({ ...r }))
    : []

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
          <span className="text-gray-900 font-medium">Manage Invoices</span>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
          <div className="px-6 pt-6 pb-0">
            <h1 className="text-xl font-bold text-gray-900 mb-4">Manage Invoices</h1>
            <InvoiceTabs />
          </div>

          <div className="p-6">
            {!productEnabled ? (
              <p className="text-sm text-gray-500 py-8 text-center">
                Dynamic Discounting is not enabled for your entity.
              </p>
            ) : (
              <InvoiceTable
                invoices={invoices}
                allowedActions={allowedActions}
                activeTab={activeTab}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
