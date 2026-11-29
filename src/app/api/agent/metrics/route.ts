import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, queryOne } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      token,
      cpu_usage,
      ram_usage,
      ram_used,
      ram_total,
      disk_usage,
      disk_used,
      disk_total,
      load_average,
      uptime,
    } = body

    if (!token || cpu_usage === undefined || ram_usage === undefined || disk_usage === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
    const vps = await queryOne<{ id: string }>(
      'SELECT id FROM vps WHERE agent_token_hash = ? LIMIT 1',
      [tokenHash]
    )

    if (!vps) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    await execute(
      `INSERT INTO vps_metrics
       (id, vps_id, cpu_usage, ram_usage, ram_used, ram_total, disk_usage, disk_used, disk_total, load_average, uptime)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        vps.id,
        Number(cpu_usage),
        Number(ram_usage),
        Number(ram_used || 0),
        Number(ram_total || 0),
        Number(disk_usage),
        Number(disk_used || 0),
        Number(disk_total || 0),
        load_average ? Number(load_average) : null,
        uptime ? Number(uptime) : null,
      ]
    )

    await execute(
      `UPDATE vps SET status = 'online', agent_last_seen = NOW() WHERE id = ?`,
      [vps.id]
    )

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
