import { Metadata } from 'next'
import LoginForm from '@/components/auth/LoginForm'

export const metadata: Metadata = {
  title: 'Sign In — TASConnect',
}

export default function LoginPage() {
  return <LoginForm />
}
