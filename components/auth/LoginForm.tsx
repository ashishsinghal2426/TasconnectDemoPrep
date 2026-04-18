'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { validateEmailFormat } from '@/lib/client-auth'

type ErrorState = {
  email?: string
  password?: string
  form?: string
}

export default function LoginForm() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<ErrorState>({})
  const [loading, setLoading] = useState(false)
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [overrideLoading, setOverrideLoading] = useState(false)

  // Keep the last submitted credentials so the modal can re-submit with confirmOverride
  const pendingCredentials = useRef<{ user_email: string; password: string } | null>(null)

  function validate(): boolean {
    const next: ErrorState = {}
    if (!email.trim()) {
      next.email = 'Email is required.'
    } else if (!validateEmailFormat(email)) {
      next.email = 'Please enter a valid email address.'
    }
    if (!password) {
      next.password = 'Password is required.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function submitLogin(confirmOverride = false) {
    const body: Record<string, unknown> = {
      user_email: email.trim().toLowerCase(),
      password,
    }
    if (confirmOverride) {
      body.confirmOverride = true
    }

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (res.ok) {
      router.push('/dashboard')
      return
    }

    const data = await res.json().catch(() => ({}))

    if (res.status === 409 && data.duplicateSession) {
      pendingCredentials.current = { user_email: email.trim().toLowerCase(), password }
      setShowDuplicateModal(true)
      return
    }

    if (res.status === 401) {
      setErrors({ form: 'Invalid email or password.' })
      return
    }

    if (res.status === 403) {
      const reason: string = data.reason ?? ''
      if (reason === 'LOCKED') {
        setErrors({ form: 'Your account has been locked. Please contact your administrator.' })
      } else if (reason === 'SUSPENDED') {
        setErrors({ form: 'Your account has been suspended.' })
      } else if (reason === 'NOT_ACTIVATED') {
        setErrors({ form: 'Your account is pending activation. Please check your email.' })
      } else {
        setErrors({ form: data.message ?? 'Access denied.' })
      }
      return
    }

    setErrors({ form: 'An unexpected error occurred. Please try again.' })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    setErrors({})
    try {
      await submitLogin(false)
    } finally {
      setLoading(false)
    }
  }

  async function handleContinueOverride() {
    setOverrideLoading(true)
    setShowDuplicateModal(false)
    try {
      await submitLogin(true)
    } finally {
      setOverrideLoading(false)
    }
  }

  function handleCancelOverride() {
    setShowDuplicateModal(false)
    pendingCredentials.current = null
  }

  const isSubmitting = loading || overrideLoading

  return (
    <>
      <div className="auth-card">
        {/* Branding */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-indigo-600 tracking-tight">TASConnect</h1>
          <p className="text-xs text-gray-500 mt-0.5 uppercase tracking-widest font-medium">Working Capital Platform</p>
        </div>

        <h2 className="text-lg font-semibold text-gray-800 mb-6">Sign in to your account</h2>

        {/* Form-level error */}
        {errors.form && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-start gap-2"
          >
            <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            {errors.form}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Email */}
          <div className="mb-4">
            <label htmlFor="email" className="form-label">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              aria-label="Email address"
              aria-describedby={errors.email ? 'email-error' : undefined}
              aria-invalid={!!errors.email}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              placeholder="you@example.com"
              className={`form-input ${errors.email ? 'form-input-error' : ''}`}
            />
            {errors.email && (
              <p id="email-error" className="error-message" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          {/* Password */}
          <div className="mb-6">
            <label htmlFor="password" className="form-label">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                aria-label="Password"
                aria-describedby={errors.password ? 'password-error' : undefined}
                aria-invalid={!!errors.password}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting}
                placeholder="Enter your password"
                className={`form-input pr-10 ${errors.password ? 'form-input-error' : ''}`}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 transition"
                tabIndex={-1}
              >
                {showPassword ? (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
            {errors.password && (
              <p id="password-error" className="error-message" role="alert">
                {errors.password}
              </p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            aria-label="Sign in"
            className="btn-primary"
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Processing...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        {/* Links */}
        <div className="mt-6 flex flex-col items-center gap-3 text-sm text-gray-600">
          <Link href="/forgot-password" className="link-text">
            Forgot Password?
          </Link>
          <span>
            New to TASConnect?{' '}
            <Link href="/signup" className="link-text">
              Sign Up
            </Link>
          </span>
        </div>
      </div>

      {/* Duplicate Session Modal */}
      {showDuplicateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          aria-describedby="modal-desc"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="flex-shrink-0 rounded-full bg-amber-100 p-2">
                <svg className="h-5 w-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <h3 id="modal-title" className="text-base font-semibold text-gray-900">
                  Already Signed In
                </h3>
                <p id="modal-desc" className="mt-1 text-sm text-gray-600">
                  You are already logged in on another device or browser. Continuing will end the previous session.
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleCancelOverride}
                aria-label="Cancel and stay on this page"
                className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700
                           hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300
                           transition duration-150 ease-in-out"
              >
                Cancel
              </button>
              <button
                onClick={handleContinueOverride}
                disabled={overrideLoading}
                aria-label="Continue and end previous session"
                className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white
                           hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2
                           disabled:bg-indigo-300 disabled:cursor-not-allowed
                           flex items-center justify-center gap-2
                           transition duration-150 ease-in-out"
              >
                {overrideLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Processing...
                  </>
                ) : (
                  'Continue'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
