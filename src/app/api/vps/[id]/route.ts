import { NextRequest, NextResponse } from 'next/server'
import { execute, query, queryOne } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

type Params = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const vps = await queryOne(
      'SELECT * FROM vps WHERE id = ? AND user_id = ? LIMIT 1',
      [id, user.id]
    )

    if (!vps) {
      return NextResponse.json({ error: 'VPS not found' }, { status: 404 })
    }

    const metrics = await query(
      'SELECT * FROM vps_metrics WHERE vps_id = ? ORDER BY recorded_at DESC LIMIT 288',
      [id]
    )

    return NextResponse.json({ vps, metrics })
  } catch (error) {
    console.error('Get VPS error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const result = await execute('DELETE FROM vps WHERE id = ? AND user_id = ?', [id, user.id])

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'VPS not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete VPS error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
