import { Metadata } from 'next'
import SignupForm from '@/components/auth/SignupForm'

export const metadata: Metadata = {
  title: 'Create Account — TASConnect',
}

export default function SignupPage() {
  return <SignupForm />
}
