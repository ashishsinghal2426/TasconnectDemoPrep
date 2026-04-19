import nodemailer from 'nodemailer'

export async function sendPasswordResetEmail(
  to: string,
  tempPassword: string,
  resetLink: string
): Promise<void> {
  const smtpConfigured =
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS

  const subject = 'TASConnect — Password Reset'
  const body = `
Hello,

A password reset was requested for your TASConnect account.

Temporary Password: ${tempPassword}
Reset Link (expires in 30 minutes): ${resetLink}

If you did not request this, please contact your administrator immediately.

— TASConnect Platform
`.trim()

  if (!smtpConfigured) {
    console.log('\n========== PASSWORD RESET EMAIL (dev mode) ==========')
    console.log(`To: ${to}`)
    console.log(`Subject: ${subject}`)
    console.log(body)
    console.log('=====================================================\n')
    return
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })

  await transporter.sendMail({ from: process.env.SMTP_USER, to, subject, text: body })
}
