import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, queryOne } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token } = body

    if (!token) {
      return NextResponse.json({ error: 'Missing token' }, { status: 400 })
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
      `UPDATE vps SET status = 'online', agent_last_seen = NOW() WHERE id = ?`,
      [vps.id]
    )

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
