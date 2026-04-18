'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { validateEmailFormat, validatePasswordComplexity } from '@/lib/client-auth'

type FieldErrors = {
  first_name?: string
  last_name?: string
  email?: string
  password?: string
  password_confirm?: string
  form?: string
}

export default function SignupForm() {
  const router = useRouter()

  const [fields, setFields] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    password_confirm: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [countdown, setCountdown] = useState(3)

  // Password complexity feedback — computed live as user types
  const complexity = validatePasswordComplexity(fields.password)

  // Auto-redirect after success
  useEffect(() => {
    if (!success) return
    if (countdown <= 0) {
      router.push('/login')
      return
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [success, countdown, router])

  function update(field: keyof typeof fields, value: string) {
    setFields((prev) => ({ ...prev, [field]: value }))
    // Clear field-level error on change
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  function validate(): boolean {
    const next: FieldErrors = {}

    if (!fields.first_name.trim()) next.first_name = 'First name is required.'
    if (!fields.last_name.trim()) next.last_name = 'Last name is required.'

    if (!fields.email.trim()) {
      next.email = 'Email is required.'
    } else if (!validateEmailFormat(fields.email)) {
      next.email = 'Please enter a valid email address.'
    }

    if (!fields.password) {
      next.password = 'Password is required.'
    } else if (!complexity.valid) {
      next.password = 'Password does not meet complexity requirements.'
    }

    if (!fields.password_confirm) {
      next.password_confirm = 'Please confirm your password.'
    } else if (fields.password !== fields.password_confirm) {
      next.password_confirm = 'Passwords do not match.'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    setErrors({})

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: fields.first_name.trim(),
          last_name: fields.last_name.trim(),
          user_email: fields.email.trim().toLowerCase(),
          password: fields.password,
          password_confirm: fields.password_confirm,
        }),
      })

      if (res.status === 201) {
        setSuccess(true)
        return
      }

      if (res.status === 409) {
        setErrors({ email: 'An account with this email already exists. Please log in.' })
        return
      }

      const data = await res.json().catch(() => ({}))
      setErrors({ form: data.message ?? 'An unexpected error occurred. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="auth-card text-center">
        <div className="flex justify-center mb-4">
          <div className="rounded-full bg-green-100 p-4">
            <svg className="h-8 w-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Account Created</h2>
        <p className="text-sm text-gray-600 mb-1">
          Your account has been created. Please check your email to activate it.
        </p>
        <p className="text-sm text-gray-400" role="status" aria-live="polite">
          Redirecting to login in{' '}
          <span className="font-semibold text-indigo-600">{countdown}</span>
          {countdown === 1 ? ' second' : ' seconds'}...
        </p>
        <div className="mt-6">
          <Link href="/login" className="link-text text-sm">
            Go to Login now
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-card">
      {/* Branding */}
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold text-indigo-600 tracking-tight">TASConnect</h1>
        <p className="text-xs text-gray-500 mt-0.5 uppercase tracking-widest font-medium">Working Capital Platform</p>
      </div>

      <h2 className="text-lg font-semibold text-gray-800 mb-6">Create Your Account</h2>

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
        {/* Name row */}
        <div className="mb-4 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="first_name" className="form-label">
              First Name
            </label>
            <input
              id="first_name"
              type="text"
              autoComplete="given-name"
              aria-label="First name"
              aria-describedby={errors.first_name ? 'first-name-error' : undefined}
              aria-invalid={!!errors.first_name}
              required
              value={fields.first_name}
              onChange={(e) => update('first_name', e.target.value)}
              disabled={loading}
              placeholder="First"
              className={`form-input ${errors.first_name ? 'form-input-error' : ''}`}
            />
            {errors.first_name && (
              <p id="first-name-error" className="error-message" role="alert">
                {errors.first_name}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="last_name" className="form-label">
              Last Name
            </label>
            <input
              id="last_name"
              type="text"
              autoComplete="family-name"
              aria-label="Last name"
              aria-describedby={errors.last_name ? 'last-name-error' : undefined}
              aria-invalid={!!errors.last_name}
              required
              value={fields.last_name}
              onChange={(e) => update('last_name', e.target.value)}
              disabled={loading}
              placeholder="Last"
              className={`form-input ${errors.last_name ? 'form-input-error' : ''}`}
            />
            {errors.last_name && (
              <p id="last-name-error" className="error-message" role="alert">
                {errors.last_name}
              </p>
            )}
          </div>
        </div>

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
            value={fields.email}
            onChange={(e) => update('email', e.target.value)}
            disabled={loading}
            placeholder="you@example.com"
            className={`form-input ${errors.email ? 'form-input-error' : ''}`}
          />
          {errors.email && (
            <p id="email-error" className="error-message" role="alert">
              {errors.email}{' '}
              {errors.email.includes('already exists') && (
                <Link href="/login" className="underline text-red-600 hover:text-red-700">
                  Log in here.
                </Link>
              )}
            </p>
          )}
        </div>

        {/* Password */}
        <div className="mb-4">
          <label htmlFor="password" className="form-label">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              aria-label="Password"
              aria-describedby="password-requirements"
              aria-invalid={!!errors.password}
              required
              value={fields.password}
              onChange={(e) => update('password', e.target.value)}
              disabled={loading}
              placeholder="Create a password"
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
            <p className="error-message" role="alert">{errors.password}</p>
          )}

          {/* Live complexity feedback */}
          {fields.password.length > 0 && (
            <ul
              id="password-requirements"
              className="mt-2 space-y-1"
              aria-label="Password requirements"
            >
              {(
                [
                  { key: 'minLength', label: 'At least 8 characters' },
                  { key: 'hasUppercase', label: 'At least one uppercase letter' },
                  { key: 'hasLowercase', label: 'At least one lowercase letter' },
                  { key: 'hasDigit', label: 'At least one number' },
                ] as const
              ).map(({ key, label }) => (
                <li key={key} className={`flex items-center gap-1.5 text-xs ${complexity.checks[key] ? 'text-green-600' : 'text-gray-400'}`}>
                  {complexity.checks[key] ? (
                    <svg className="h-3.5 w-3.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="h-3.5 w-3.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                    </svg>
                  )}
                  {label}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Confirm Password */}
        <div className="mb-6">
          <label htmlFor="password_confirm" className="form-label">
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="password_confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              aria-label="Confirm password"
              aria-describedby={errors.password_confirm ? 'confirm-error' : undefined}
              aria-invalid={!!errors.password_confirm}
              required
              value={fields.password_confirm}
              onChange={(e) => update('password_confirm', e.target.value)}
              disabled={loading}
              placeholder="Repeat your password"
              className={`form-input pr-10 ${errors.password_confirm ? 'form-input-error' : ''}`}
            />
            <button
              type="button"
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 transition"
              tabIndex={-1}
            >
              {showConfirm ? (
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
          {errors.password_confirm && (
            <p id="confirm-error" className="error-message" role="alert">
              {errors.password_confirm}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          aria-label="Create account"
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
            'Create Account'
          )}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-gray-600">
        Already have an account?{' '}
        <Link href="/login" className="link-text">
          Log In
        </Link>
      </div>
    </div>
  )
}
