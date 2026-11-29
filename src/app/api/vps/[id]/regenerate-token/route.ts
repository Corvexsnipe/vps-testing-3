import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, queryOne } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await getSessionUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const vps = await queryOne<{ id: string }>(
      'SELECT id FROM vps WHERE id = ? AND user_id = ? LIMIT 1',
      [id, user.id]
    )

    if (!vps) {
      return NextResponse.json({ error: 'VPS not found' }, { status: 404 })
    }

    const newToken = crypto.randomBytes(32).toString('hex')
    const newTokenHash = crypto.createHash('sha256').update(newToken).digest('hex')

    await execute(
      `UPDATE vps
       SET agent_token_hash = ?, status = 'pending_installation', agent_last_seen = NULL
       WHERE id = ?`,
      [newTokenHash, id]
    )

    return NextResponse.json({ success: true, token: newToken })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
