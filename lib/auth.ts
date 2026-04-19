import bcrypt from 'bcryptjs'
import { v4 as uuidv4 } from 'uuid'

const BCRYPT_COST = 12

export async function hashPassword(password: string): Promise<{ hash: string; salt: string }> {
  const salt = uuidv4()
  const hash = await bcrypt.hash(password, BCRYPT_COST)
  return { hash, salt }
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash)
  } catch {
    return false
  }
}

export function generateToken(): string {
  return uuidv4()
}

export function validatePasswordComplexity(password: string): boolean {
  if (password.length < 8) return false
  if (!/[A-Z]/.test(password)) return false
  if (!/[a-z]/.test(password)) return false
  if (!/[0-9]/.test(password)) return false
  return true
}

/** Generates a 12-character random password that meets complexity rules */
export function generateTempPassword(): string {
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const lower = 'abcdefghijklmnopqrstuvwxyz'
  const digits = '0123456789'
  const special = '!@#$%'
  const all = upper + lower + digits + special

  let pw = ''
  pw += upper[Math.floor(Math.random() * upper.length)]
  pw += lower[Math.floor(Math.random() * lower.length)]
  pw += digits[Math.floor(Math.random() * digits.length)]
  pw += special[Math.floor(Math.random() * special.length)]
  for (let i = 4; i < 12; i++) {
    pw += all[Math.floor(Math.random() * all.length)]
  }
  // shuffle
  return pw.split('').sort(() => Math.random() - 0.5).join('')
}
