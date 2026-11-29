import { NextRequest, NextResponse } from 'next/server'
import { execute, queryOne } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await getSessionUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const vps = await queryOne<{ id: string; status: string }>(
      'SELECT id, status FROM vps WHERE id = ? AND user_id = ? LIMIT 1',
      [id, user.id]
    )

    if (!vps) {
      return NextResponse.json({ error: 'VPS not found' }, { status: 404 })
    }

    if (vps.status !== 'online') {
      return NextResponse.json({ error: 'VPS is not online' }, { status: 400 })
    }

    await execute(`UPDATE vps SET status = 'restarting' WHERE id = ?`, [id])

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
