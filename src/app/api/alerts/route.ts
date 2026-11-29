import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const type = searchParams.get('type')

    const conditions = ['ae.user_id = ?']
    const params: unknown[] = [user.id]

    if (status && status !== 'all') {
      conditions.push('ae.status = ?')
      params.push(status)
    }

    if (type && type !== 'all') {
      conditions.push('ae.alert_type = ?')
      params.push(type)
    }

    const rows = await query<Record<string, unknown>>(
      `SELECT ae.*, v.name AS vps_name, v.ip_address AS vps_ip_address
       FROM alert_events ae
       LEFT JOIN vps v ON v.id = ae.vps_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY ae.created_at DESC
       LIMIT 100`,
      params
    )

    const alerts = rows.map((row) => ({
      id: row.id,
      alert_type: row.alert_type,
      current_value: Number(row.current_value),
      threshold: Number(row.threshold),
      status: row.status,
      created_at: row.created_at,
      resolved_at: row.resolved_at,
      error_message: row.error_message,
      vps: row.vps_name
        ? { name: row.vps_name, ip_address: row.vps_ip_address }
        : null,
    }))

    return NextResponse.json({ alerts })
  } catch (error) {
    console.error('Alerts API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
