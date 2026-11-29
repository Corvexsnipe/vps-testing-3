import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, query, queryOne } from '@/lib/db'
import { sendAlertEmail } from '@/lib/email'

type AlertSettings = {
  user_id: string
  cpu_threshold: number
  ram_threshold: number
  disk_threshold: number
  alert_interval_seconds: number
  alerts_enabled: number | boolean
}

type CriticalResource = {
  type: string
  value: number
  threshold: number
}

type VPSRow = {
  id: string
  user_id: string
  name: string
  ip_address: string
  hostname: string
  status: string
  [key: string]: unknown
}

type MetricRow = {
  cpu_usage: number
  ram_usage: number
  disk_usage: number
  [key: string]: unknown
}

type AlertEventRow = {
  id: string
  vps_id: string
  alert_type: string
  status: string
  sent_at: string
  [key: string]: unknown
}

type CriticalVPS = {
  vps: VPSRow
  latestMetric: MetricRow
  criticalResources: CriticalResource[]
}

export async function GET(request: NextRequest) {
  const cronSecret = request.headers.get('x-cron-secret')
  if (cronSecret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const users = await query<AlertSettings>(
      `SELECT user_id, cpu_threshold, ram_threshold, disk_threshold, alert_interval_seconds, alerts_enabled
       FROM alert_settings
       WHERE alerts_enabled = 1`
    )

    if (users.length === 0) {
      return NextResponse.json({ success: true, message: 'No users with alerts enabled' })
    }

    for (const userSettings of users) {
      await processUserAlerts(userSettings)
    }

    await cleanupOldData()

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in alert cron:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function processUserAlerts(userSettings: AlertSettings) {
  const { user_id, cpu_threshold, ram_threshold, disk_threshold, alert_interval_seconds } = userSettings

  const vpsList = await query<VPSRow>('SELECT * FROM vps WHERE user_id = ?', [user_id])
  const criticalVPS: CriticalVPS[] = []

  for (const vps of vpsList) {
    if (vps.status !== 'online') {
      continue
    }

    const latestMetric = await queryOne<MetricRow>(
      'SELECT * FROM vps_metrics WHERE vps_id = ? ORDER BY recorded_at DESC LIMIT 1',
      [vps.id]
    )

    if (!latestMetric) {
      continue
    }

    const criticalResources: CriticalResource[] = []

    if (Number(latestMetric.cpu_usage) >= Number(cpu_threshold)) {
      criticalResources.push({ type: 'cpu', value: Number(latestMetric.cpu_usage), threshold: Number(cpu_threshold) })
    }

    if (Number(latestMetric.ram_usage) >= Number(ram_threshold)) {
      criticalResources.push({ type: 'ram', value: Number(latestMetric.ram_usage), threshold: Number(ram_threshold) })
    }

    if (Number(latestMetric.disk_usage) >= Number(disk_threshold)) {
      criticalResources.push({ type: 'disk', value: Number(latestMetric.disk_usage), threshold: Number(disk_threshold) })
    }

    if (criticalResources.length > 0) {
      criticalVPS.push({ vps, latestMetric, criticalResources })
    }
  }

  if (criticalVPS.length === 0) {
    await resolveActiveAlerts(user_id)
    return
  }

  const now = new Date()
  const alertIntervalMs = Number(alert_interval_seconds) * 1000

  const recentAlert = await queryOne<AlertEventRow>(
    `SELECT * FROM alert_events
     WHERE user_id = ? AND status = 'active'
     ORDER BY sent_at DESC
     LIMIT 1`,
    [user_id]
  )

  const shouldSendAlert = !recentAlert || (now.getTime() - new Date(recentAlert.sent_at).getTime()) >= alertIntervalMs

  if (shouldSendAlert) {
    const allCriticalResources = criticalVPS.flatMap((v) => v.criticalResources)

    const emailSent = await sendAlertEmail(
      user_id,
      criticalVPS[0].vps.name,
      criticalVPS[0].vps.ip_address,
      criticalVPS[0].vps.hostname,
      allCriticalResources,
      {
        cpu: Number(criticalVPS[0].latestMetric.cpu_usage),
        ram: Number(criticalVPS[0].latestMetric.ram_usage),
        disk: Number(criticalVPS[0].latestMetric.disk_usage),
      },
      Number(alert_interval_seconds)
    )

    for (const { vps, criticalResources } of criticalVPS) {
      for (const resource of criticalResources) {
        await execute(
          `INSERT INTO alert_events (id, user_id, vps_id, alert_type, current_value, threshold, status, sent_at, error_message)
           VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), ?)`,
          [
            crypto.randomUUID(),
            user_id,
            vps.id,
            resource.type,
            resource.value,
            resource.threshold,
            emailSent ? 'active' : 'failed',
            emailSent ? null : 'Failed to send email',
          ]
        )
      }
    }
  } else {
    for (const { vps, criticalResources } of criticalVPS) {
      for (const resource of criticalResources) {
        await execute(
          `UPDATE alert_events
           SET current_value = ?, sent_at = NOW()
           WHERE user_id = ? AND vps_id = ? AND alert_type = ? AND status = 'active'`,
          [resource.value, user_id, vps.id, resource.type]
        )
      }
    }
  }

  await resolveRecoveredAlerts(user_id, criticalVPS)
}

async function resolveActiveAlerts(userId: string) {
  const activeAlerts = await query<AlertEventRow>(
    `SELECT id FROM alert_events WHERE user_id = ? AND status = 'active'`,
    [userId]
  )

  for (const alert of activeAlerts) {
    await execute(
      `UPDATE alert_events SET status = 'resolved', resolved_at = NOW() WHERE id = ?`,
      [alert.id]
    )
  }
}

async function resolveRecoveredAlerts(userId: string, criticalVPS: CriticalVPS[]) {
  const criticalVpsIds = criticalVPS.map((v) => v.vps.id)
  const criticalResourceTypes = new Set(criticalVPS.flatMap((v) => v.criticalResources.map((r) => r.type)))

  const activeAlerts = await query<AlertEventRow>(
    `SELECT id, vps_id, alert_type FROM alert_events WHERE user_id = ? AND status = 'active'`,
    [userId]
  )

  for (const alert of activeAlerts) {
    const isStillCritical = criticalVpsIds.includes(alert.vps_id) && criticalResourceTypes.has(alert.alert_type)
    if (!isStillCritical) {
      await execute(
        `UPDATE alert_events SET status = 'resolved', resolved_at = NOW() WHERE id = ?`,
        [alert.id]
      )
    }
  }
}

async function cleanupOldData() {
  try {
    await execute('DELETE FROM vps_metrics WHERE recorded_at < DATE_SUB(NOW(), INTERVAL 30 DAY)')
    await execute(`DELETE FROM alert_events WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY) AND status IN ('resolved', 'failed')`)
  } catch (error) {
    console.error('Error cleaning up old data:', error)
  }
}
