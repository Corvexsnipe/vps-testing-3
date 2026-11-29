import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, queryOne } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, command, success } = body

    if (!token || !command) {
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

    if (command === 'restart' && success) {
      await execute(`UPDATE vps SET status = 'restarting' WHERE id = ?`, [vps.id])
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
