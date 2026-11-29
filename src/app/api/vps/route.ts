import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { execute, queryOne } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const name = String(body.name || '').trim()
    const hostname = String(body.hostname || '').trim()
    const ipAddress = String(body.ip_address || body.ipAddress || '').trim()
    const operatingSystem = String(body.operating_system || body.operatingSystem || '').trim()

    if (!name || !hostname || !ipAddress || !operatingSystem) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const token = crypto.randomBytes(32).toString('hex')
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
    const id = crypto.randomUUID()

    await execute(
      `INSERT INTO vps (id, user_id, name, hostname, ip_address, operating_system, status, agent_token_hash)
       VALUES (?, ?, ?, ?, ?, ?, 'pending_installation', ?)`,
      [id, user.id, name, hostname, ipAddress, operatingSystem, tokenHash]
    )

    const vps = await queryOne(
      'SELECT id, name, hostname, ip_address, operating_system, status, created_at FROM vps WHERE id = ?',
      [id]
    )

    return NextResponse.json({
      success: true,
      vps,
      token,
    })
  } catch (error) {
    console.error('Create VPS error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
