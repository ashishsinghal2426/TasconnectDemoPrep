/**
 * Client-side auth utilities — runs in the browser only.
 * No server dependencies or Node.js APIs allowed here.
 */

export interface PasswordComplexityResult {
  valid: boolean
  errors: string[]
  checks: {
    minLength: boolean
    hasUppercase: boolean
    hasLowercase: boolean
    hasDigit: boolean
  }
}

/**
 * Validates password complexity rules:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one digit
 */
export function validatePasswordComplexity(password: string): PasswordComplexityResult {
  const checks = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasDigit: /[0-9]/.test(password),
  }

  const errors: string[] = []
  if (!checks.minLength) errors.push('At least 8 characters')
  if (!checks.hasUppercase) errors.push('At least one uppercase letter')
  if (!checks.hasLowercase) errors.push('At least one lowercase letter')
  if (!checks.hasDigit) errors.push('At least one number')

  return {
    valid: Object.values(checks).every(Boolean),
    errors,
    checks,
  }
}

/**
 * Validates email format (RFC 5322 simplified).
 */
export function validateEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}
