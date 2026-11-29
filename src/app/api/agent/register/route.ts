import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, queryOne } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, hostname, ip_address, operating_system, cpu_model } = body

    if (!token || !hostname || !ip_address) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
    const vps = await queryOne<{ id: string; operating_system: string | null; cpu_model: string | null; name: string }>(
      'SELECT * FROM vps WHERE agent_token_hash = ? LIMIT 1',
      [tokenHash]
    )

    if (!vps) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    await execute(
      `UPDATE vps
       SET hostname = ?, ip_address = ?, operating_system = ?, cpu_model = ?, status = 'online', agent_last_seen = NOW()
       WHERE id = ?`,
      [
        hostname,
        ip_address,
        operating_system || vps.operating_system,
        cpu_model || vps.cpu_model,
        vps.id,
      ]
    )

    return NextResponse.json({ success: true, vps_id: vps.id, vps_name: vps.name })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
