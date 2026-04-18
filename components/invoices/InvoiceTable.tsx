'use client'

import { Suspense } from 'react'
import StatusActionButton from './StatusActionButton'

type Invoice = {
  instrument_id: string
  source_document_number: string
  counterparty_name: string
  document_date: string | null
  due_date: string
  document_currency_amount: number
  currency_code: string
  instrument_status_code: string
}

type AllowedAction = {
  action_code: string
  action_name: string
  next_instrument_status_code: string
}

type Props = {
  invoices: Invoice[]
  allowedActions: AllowedAction[]
  activeTab: string
}

function formatAmount(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-SG', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

function isDueDateOverdue(dueDateStr: string): boolean {
  return new Date(dueDateStr) < new Date()
}

export default function InvoiceTable({ invoices, allowedActions, activeTab }: Props) {
  if (invoices.length === 0) {
    return (
      <p className="text-sm text-gray-400 py-12 text-center">
        No invoices in this status.
      </p>
    )
  }

  const hasActions = allowedActions.length > 0

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-100">
        <thead>
          <tr className="bg-gray-50">
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Invoice #
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Counterparty
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Doc Date
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Due Date
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Amount
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              CCY
            </th>
            {hasActions && (
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Action
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50 bg-white">
          {invoices.map((inv) => (
            <tr key={inv.instrument_id} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 text-sm font-medium text-gray-900">
                {inv.source_document_number}
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {inv.counterparty_name}
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {formatDate(inv.document_date)}
              </td>
              <td className={`px-4 py-3 text-sm font-medium ${
                isDueDateOverdue(inv.due_date) ? 'text-red-600' : 'text-gray-600'
              }`}>
                {formatDate(inv.due_date)}
              </td>
              <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">
                {formatAmount(inv.document_currency_amount)}
              </td>
              <td className="px-4 py-3 text-sm text-gray-500">
                {inv.currency_code}
              </td>
              {hasActions && (
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Suspense fallback={null}>
                      {allowedActions.map((action) => (
                        <StatusActionButton
                          key={action.action_code}
                          instrumentId={inv.instrument_id}
                          actionCode={action.action_code}
                          actionName={action.action_name}
                          nextStatusCode={action.next_instrument_status_code}
                        />
                      ))}
                    </Suspense>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
