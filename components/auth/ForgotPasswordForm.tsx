'use client'

import { useState } from 'react'
import Link from 'next/link'
import { validateEmailFormat } from '@/lib/client-auth'

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState('')

  function validate(): boolean {
    if (!email.trim()) {
      setEmailError('Email is required.')
      return false
    }
    if (!validateEmailFormat(email)) {
      setEmailError('Please enter a valid email address.')
      return false
    }
    setEmailError('')
    return true
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_email: email.trim().toLowerCase() }),
      })
      // Always show success — no user enumeration on the frontend
      setSubmittedEmail(email.trim().toLowerCase())
      setSubmitted(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-card">
      {/* Branding */}
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold text-indigo-600 tracking-tight">TASConnect</h1>
        <p className="text-xs text-gray-500 mt-0.5 uppercase tracking-widest font-medium">Working Capital Platform</p>
      </div>

      <h2 className="text-lg font-semibold text-gray-800 mb-1">Reset Your Password</h2>
      <p className="text-sm text-gray-500 mb-6">
        Enter the email address associated with your account.
      </p>

      {submitted ? (
        <>
          {/* Success banner — always shown, regardless of whether email exists */}
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg bg-green-50 border border-green-200 px-4 py-4 text-sm text-green-800 flex items-start gap-3 mb-6"
          >
            <svg className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-500" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="font-medium">Check your inbox</p>
              <p className="mt-0.5 text-green-700">
                A reset email has been sent to{' '}
                <span className="font-semibold">{submittedEmail}</span>. Please check your inbox.
              </p>
            </div>
          </div>
        </>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-6">
            <label htmlFor="email" className="form-label">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              aria-label="Email address"
              aria-describedby={emailError ? 'email-error' : undefined}
              aria-invalid={!!emailError}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              placeholder="you@example.com"
              className={`form-input ${emailError ? 'form-input-error' : ''}`}
            />
            {emailError && (
              <p id="email-error" className="error-message" role="alert">
                {emailError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            aria-label="Send reset email"
            className="btn-primary"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Processing...
              </>
            ) : (
              'Send Reset Email'
            )}
          </button>
        </form>
      )}

      <div className="mt-6 text-center text-sm">
        <Link href="/login" className="link-text">
          &larr; Back to Login
        </Link>
      </div>
    </div>
  )
}
