import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { createSession, verifyPassword } from '@/lib/auth'

type UserRow = {
  id: string
  email: string
  password_hash: string
  name: string | null
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const user = await queryOne<UserRow>(
      'SELECT id, email, password_hash, name FROM users WHERE email = ?',
      [email]
    )

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    await createSession(user.id)

    return NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name },
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
