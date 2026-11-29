import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, queryOne } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

type AlertSettingsRow = {
  cpu_threshold: number | string
  ram_threshold: number | string
  disk_threshold: number | string
  alert_interval_seconds: number | string
  alerts_enabled: number | boolean
}

export async function GET() {
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const settings = await queryOne<AlertSettingsRow>(
      `SELECT cpu_threshold, ram_threshold, disk_threshold, alert_interval_seconds, alerts_enabled
       FROM alert_settings WHERE user_id = ? LIMIT 1`,
      [user.id]
    )

    return NextResponse.json({
      settings: settings
        ? {
            cpu_threshold: Number(settings.cpu_threshold),
            ram_threshold: Number(settings.ram_threshold),
            disk_threshold: Number(settings.disk_threshold),
            alert_interval_seconds: Number(settings.alert_interval_seconds),
            alerts_enabled: Boolean(settings.alerts_enabled),
          }
        : null,
    })
  } catch (error) {
    console.error('Get alert settings error:', error)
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
    const cpuThreshold = Number(body.cpu_threshold)
    const ramThreshold = Number(body.ram_threshold)
    const diskThreshold = Number(body.disk_threshold)
    const alertIntervalSeconds = Number(body.alert_interval_seconds)
    const alertsEnabled = body.alerts_enabled ? 1 : 0

    if ([cpuThreshold, ramThreshold, diskThreshold, alertIntervalSeconds].some((value) => Number.isNaN(value))) {
      return NextResponse.json({ error: 'Invalid settings' }, { status: 400 })
    }

    await execute(
      `INSERT INTO alert_settings (id, user_id, cpu_threshold, ram_threshold, disk_threshold, alert_interval_seconds, alerts_enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         cpu_threshold = VALUES(cpu_threshold),
         ram_threshold = VALUES(ram_threshold),
         disk_threshold = VALUES(disk_threshold),
         alert_interval_seconds = VALUES(alert_interval_seconds),
         alerts_enabled = VALUES(alerts_enabled)`,
      [crypto.randomUUID(), user.id, cpuThreshold, ramThreshold, diskThreshold, alertIntervalSeconds, alertsEnabled]
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Save alert settings error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
