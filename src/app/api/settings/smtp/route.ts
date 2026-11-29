import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, queryOne } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'
import { encryptPassword } from '@/lib/email'

export async function GET() {
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const settings = await queryOne(
      `SELECT smtp_host, smtp_port, smtp_username, smtp_security, from_name, from_email, alert_recipient
       FROM smtp_settings WHERE user_id = ? LIMIT 1`,
      [user.id]
    )

    return NextResponse.json({ settings: settings || null })
  } catch (error) {
    console.error('Get SMTP settings error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const smtpHost = String(body.smtp_host || '').trim()
    const smtpPort = Number(body.smtp_port)
    const smtpUsername = String(body.smtp_username || '').trim()
    const smtpPassword = String(body.smtp_password || '')
    const smtpSecurity = String(body.smtp_security || 'tls')
    const fromName = String(body.from_name || 'Caspian Host').trim()
    const fromEmail = String(body.from_email || 'no-reply@caspian.host').trim()
    const alertRecipient = String(body.alert_recipient || '').trim()

    if (!smtpHost || !smtpUsername || !alertRecipient || Number.isNaN(smtpPort)) {
      return NextResponse.json({ error: 'Missing required SMTP fields' }, { status: 400 })
    }

    const existing = await queryOne('SELECT id FROM smtp_settings WHERE user_id = ? LIMIT 1', [user.id])
    const encryptedPassword = smtpPassword ? encryptPassword(smtpPassword) : null

    if (existing) {
      if (encryptedPassword) {
        await execute(
          `UPDATE smtp_settings
           SET smtp_host = ?, smtp_port = ?, smtp_username = ?, encrypted_smtp_password = ?,
               smtp_security = ?, from_name = ?, from_email = ?, alert_recipient = ?
           WHERE user_id = ?`,
          [smtpHost, smtpPort, smtpUsername, encryptedPassword, smtpSecurity, fromName, fromEmail, alertRecipient, user.id]
        )
      } else {
        await execute(
          `UPDATE smtp_settings
           SET smtp_host = ?, smtp_port = ?, smtp_username = ?, smtp_security = ?,
               from_name = ?, from_email = ?, alert_recipient = ?
           WHERE user_id = ?`,
          [smtpHost, smtpPort, smtpUsername, smtpSecurity, fromName, fromEmail, alertRecipient, user.id]
        )
      }
    } else {
      if (!encryptedPassword) {
        return NextResponse.json({ error: 'SMTP password is required' }, { status: 400 })
      }

      await execute(
        `INSERT INTO smtp_settings
         (id, user_id, smtp_host, smtp_port, smtp_username, encrypted_smtp_password, smtp_security, from_name, from_email, alert_recipient)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), user.id, smtpHost, smtpPort, smtpUsername, encryptedPassword, smtpSecurity, fromName, fromEmail, alertRecipient]
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Save SMTP settings error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
