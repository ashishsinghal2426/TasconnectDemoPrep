'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const TABS = [
  { code: 'AVAILABLE_FOR_FINANCE', label: 'Available for Finance' },
  { code: 'PENDING_APPROVAL',      label: 'Pending Approval' },
  { code: 'APPROVED',              label: 'Approved' },
  { code: 'SUBMITTED',             label: 'Submitted' },
  { code: 'FINANCED',              label: 'Financed' },
  { code: 'SETTLED',               label: 'Settled' },
]

export default function InvoiceTabs() {
  const searchParams = useSearchParams()
  const activeTab = searchParams.get('tab') ?? 'AVAILABLE_FOR_FINANCE'

  return (
    <div className="border-b border-gray-200 overflow-x-auto">
      <nav className="flex -mb-px min-w-max" aria-label="Invoice status tabs">
        {TABS.map((tab) => {
          const isActive = tab.code === activeTab
          return (
            <Link
              key={tab.code}
              href={`/invoices?tab=${tab.code}`}
              className={`whitespace-nowrap px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                isActive
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              {tab.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
