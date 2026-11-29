import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, queryOne } from '@/lib/db'
import { hashPassword } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const token = String(body.token || '')
    const password = String(body.password || '')

    if (!token || !password) {
      return NextResponse.json({ error: 'Token and password are required' }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
    const resetToken = await queryOne<{ user_id: string }>(
      `SELECT user_id FROM password_reset_tokens
       WHERE token_hash = ? AND used = 0 AND expires_at > NOW()
       LIMIT 1`,
      [tokenHash]
    )

    if (!resetToken) {
      return NextResponse.json({ error: 'Invalid or expired reset token' }, { status: 400 })
    }

    const passwordHash = await hashPassword(password)

    await execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, resetToken.user_id])
    await execute('UPDATE password_reset_tokens SET used = 1 WHERE token_hash = ?', [tokenHash])
    await execute('DELETE FROM sessions WHERE user_id = ?', [resetToken.user_id])

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Reset password error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
