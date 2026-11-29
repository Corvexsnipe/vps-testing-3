import nodemailer from 'nodemailer'
import crypto from 'crypto'
import { queryOne } from '@/lib/db'

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex')
const ALGORITHM = 'aes-256-gcm'

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY, 'hex'), iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const authTag = cipher.getAuthTag()
  return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted
}

function decrypt(text: string): string {
  const parts = text.split(':')
  const iv = Buffer.from(parts[0], 'hex')
  const authTag = Buffer.from(parts[1], 'hex')
  const encrypted = parts[2]
  const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY, 'hex'), iv)
  decipher.setAuthTag(authTag)
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}

export async function getSMTPSettings(userId: string) {
  const data = await queryOne<{
    smtp_host: string
    smtp_port: number
    smtp_username: string
    encrypted_smtp_password: string
    smtp_security: string
    from_name: string
    from_email: string
    alert_recipient: string
  }>(
    'SELECT smtp_host, smtp_port, smtp_username, encrypted_smtp_password, smtp_security, from_name, from_email, alert_recipient FROM smtp_settings WHERE user_id = ? LIMIT 1',
    [userId]
  )

  if (!data) {
    return null
  }

  return {
    ...data,
    smtp_password: decrypt(data.encrypted_smtp_password),
  }
}

export async function sendAlertEmail(
  userId: string,
  vpsName: string,
  vpsIp: string,
  vpsHostname: string,
  criticalResources: Array<{ type: string; value: number; threshold: number }>,
  currentMetrics: { cpu: number; ram: number; disk: number },
  alertIntervalSeconds = 60
) {
  const smtpSettings = await getSMTPSettings(userId)

  if (!smtpSettings) {
    console.error('No SMTP settings configured for user:', userId)
    return false
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpSettings.smtp_host,
      port: smtpSettings.smtp_port,
      secure: smtpSettings.smtp_security === 'ssl',
      auth: {
        user: smtpSettings.smtp_username,
        pass: smtpSettings.smtp_password,
      },
    })

    const criticalList = criticalResources
      .map(r => `${r.type.toUpperCase()}: ${r.value.toFixed(1)}% CRITICAL (threshold: ${r.threshold}%)`)
      .join('\n')

    const subject = criticalResources.length === 1
      ? `[CRITICAL] ${vpsName} ${criticalResources[0].type.toUpperCase()} Exceeded ${criticalResources[0].threshold}%`
      : `[CRITICAL] ${vpsName} Multiple Resources Exceeded Thresholds`

    const emailContent = `
VPS: ${vpsName}
IP: ${vpsIp}
Hostname: ${vpsHostname}

Current Metrics:
CPU: ${currentMetrics.cpu.toFixed(1)}%
RAM: ${currentMetrics.ram.toFixed(1)}%
Disk: ${currentMetrics.disk.toFixed(1)}%

Critical Resources:
${criticalList}

The alert will repeat every ${alertIntervalSeconds} seconds while the critical condition remains.
    `.trim()

    await transporter.sendMail({
      from: `"${smtpSettings.from_name}" <${smtpSettings.from_email}>`,
      to: smtpSettings.alert_recipient,
      subject,
      text: emailContent,
    })

    return true
  } catch (error) {
    console.error('Failed to send alert email:', error)
    return false
  }
}

export async function sendTestEmail(userId: string) {
  const smtpSettings = await getSMTPSettings(userId)

  if (!smtpSettings) {
    return { success: false, error: 'No SMTP settings configured' }
  }

  try {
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
      to: smtpSettings.alert_recipient,
      subject: '[TEST] Caspian Host SMTP Test',
      text: 'This is a test email from Caspian Host VPS Control Panel. Your SMTP configuration is working correctly.',
    })

    return { success: true }
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to send test email' }
  }
}

export function encryptPassword(password: string): string {
  return encrypt(password)
}
