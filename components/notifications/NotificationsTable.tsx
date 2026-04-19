'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

type Notification = {
  notification_id: string
  message: string
  created_at: string // SQLite datetime string e.g. "2026-04-19 12:00:00"
  is_read: 0 | 1    // 0 = unread, 1 = read
}

type Props = {
  notifications: Notification[]
}

function formatDateTime(dateStr: string): string {
  // Parse SQLite datetime string "YYYY-MM-DD HH:MM:SS" as local time
  const [datePart, timePart] = dateStr.split(' ')
  const [year, month, day] = datePart.split('-').map(Number)
  const [hour, minute] = (timePart ?? '00:00:00').split(':').map(Number)

  const date = new Date(year, month - 1, day, hour, minute)

  const dayStr = String(date.getDate()).padStart(2, '0')
  const monthStr = date.toLocaleString('en-US', { month: 'short' })
  const yearStr = date.getFullYear()
  const hourStr = String(date.getHours()).padStart(2, '0')
  const minStr = String(date.getMinutes()).padStart(2, '0')

  return `${dayStr} ${monthStr} ${yearStr} ${hourStr}:${minStr}`
}

export default function NotificationsTable({ notifications }: Props) {
  const router = useRouter()
  const [localNotifications, setLocalNotifications] = useState<Notification[]>(notifications)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  useEffect(() => {
    setLocalNotifications(notifications)
  }, [notifications])

  if (localNotifications.length === 0) {
    return (
      <p className="text-sm text-gray-400 py-12 text-center">No notifications.</p>
    )
  }

  const allSelected = selected.size === localNotifications.length

  function handleSelectAll() {
    if (allSelected) {
      setSelected(new Set())
    } else {
      setSelected(new Set(localNotifications.map((n) => n.notification_id)))
    }
  }

  function handleRowSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  async function handleMarkReadStatus(isRead: boolean) {
    if (selected.size === 0) return

    const notificationIds = [...selected]

    let response: Response
    try {
      response = await fetch('/api/notifications/read-status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds, isRead }),
      })
    } catch {
      return
    }

    if (!response.ok) return

    setLocalNotifications((prev) =>
      prev.map((n) =>
        selected.has(n.notification_id)
          ? { ...n, is_read: isRead ? 1 : 0 }
          : n
      )
    )
    setSelected(new Set())
    router.refresh()
  }

  function handleExport() {
    if (selected.size > 0) {
      const params = new URLSearchParams({ ids: [...selected].join(',') })
      window.location.href = `/api/notifications/export?${params}`
    } else {
      window.location.href = '/api/notifications/export'
    }
  }

  const isActionDisabled = selected.size === 0

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Select All / Deselect All */}
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={handleSelectAll}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm text-gray-700">
            {allSelected ? 'Deselect All' : 'Select All'}
          </span>
        </label>

        {/* Mark as Read */}
        <button
          onClick={() => handleMarkReadStatus(true)}
          disabled={isActionDisabled}
          className={`px-3 py-1.5 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors ${
            isActionDisabled ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          Mark as Read
        </button>

        {/* Mark as Unread */}
        <button
          onClick={() => handleMarkReadStatus(false)}
          disabled={isActionDisabled}
          className={`px-3 py-1.5 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors ${
            isActionDisabled ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          Mark as Unread
        </button>

        {/* Export */}
        <button
          onClick={handleExport}
          className="px-3 py-1.5 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Export
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-100">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-8">
                {/* checkbox column — no heading text */}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-12">
                #
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Message
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                Date &amp; Time
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {localNotifications.map((notification, index) => {
              const isUnread = notification.is_read === 0
              const isChecked = selected.has(notification.notification_id)

              return (
                <tr
                  key={notification.notification_id}
                  className={`transition-colors ${isUnread ? 'bg-indigo-50' : 'bg-white'}`}
                >
                  {/* Checkbox */}
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleRowSelect(notification.notification_id)}
                      className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </td>

                  {/* # */}
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {index + 1}
                  </td>

                  {/* Message */}
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {notification.message}
                  </td>

                  {/* Date & Time */}
                  <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                    {formatDateTime(notification.created_at)}
                  </td>

                  {/* Status badge */}
                  <td className="px-4 py-3">
                    {isUnread ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                        Unread
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                        Read
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
