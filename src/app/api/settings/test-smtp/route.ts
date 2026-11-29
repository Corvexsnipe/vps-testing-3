import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { sendTestEmail } from '@/lib/email'

export async function POST() {
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await sendTestEmail(user.id)
    return NextResponse.json(result)
  } catch {
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
