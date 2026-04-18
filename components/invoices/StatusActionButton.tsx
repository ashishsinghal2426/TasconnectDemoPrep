'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

type Props = {
  instrumentId: string
  actionCode: string
  actionName: string
  nextStatusCode: string
}

export default function StatusActionButton({ instrumentId, actionCode, actionName, nextStatusCode }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/instruments/${instrumentId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newStatusCode: nextStatusCode }),
      })
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? 'Action failed.')
        return
      }
      router.refresh()
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={loading}
        className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5
                   text-xs font-medium text-white hover:bg-indigo-700 focus:outline-none
                   focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1
                   disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        aria-label={`${actionName} invoice`}
      >
        {loading ? (
          <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : null}
        {actionName}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
