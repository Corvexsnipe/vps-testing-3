import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, queryOne } from '@/lib/db'
import { getSMTPSettings } from '@/lib/email'

type UserRow = {
  id: string
  email: string
  name: string | null
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const email = String(body.email || '').trim().toLowerCase()

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const user = await queryOne<UserRow>('SELECT id, email, name FROM users WHERE email = ?', [email])

    // Return success even when the user does not exist to avoid account enumeration.
    if (!user) {
      return NextResponse.json({ success: true })
    }

    const token = crypto.randomBytes(32).toString('hex')
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')

    await execute(
      'INSERT INTO password_reset_tokens (token_hash, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))',
      [tokenHash, user.id]
    )

    const smtpSettings = await getSMTPSettings(user.id)
    if (!smtpSettings) {
      return NextResponse.json({ error: 'SMTP settings are not configured' }, { status: 400 })
    }

    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin}/reset-password?token=${token}`
    const nodemailer = (await import('nodemailer')).default
    const transporter = nodemailer.createTransport({
      host: smtpSettings.smtp_host,
      port: smtpSettings.smtp_port,
      secure: smtpSettings.smtp_security === 'ssl',
      auth: {
        user: smtpSettings.smtp_username,
        pass: smtpSettings.smtp_password,
      },
    })

    await transporter.sendMail({
      from: `"${smtpSettings.from_name}" <${smtpSettings.from_email}>`,
      to: user.email,
      subject: 'Reset your Caspian Host password',
      text: `Reset your password by visiting: ${resetUrl}\n\nThis link expires in 1 hour.`,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
