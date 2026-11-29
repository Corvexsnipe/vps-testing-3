import { NextResponse, type NextRequest } from 'next/server'

const SESSION_COOKIE = 'caspian_session'

export async function proxy(request: NextRequest) {
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE)?.value)

  const isDashboardRoute = request.nextUrl.pathname.startsWith('/dashboard') ||
                          request.nextUrl.pathname.startsWith('/vps') ||
                          request.nextUrl.pathname.startsWith('/settings') ||
                          request.nextUrl.pathname.startsWith('/alerts')

  // Only gate protected pages here. Auth pages are always reachable so a stale
  // session cookie cannot cause a redirect loop; server pages validate the
  // session against MySQL before rendering data.
  if (isDashboardRoute && !hasSessionCookie) {
    const redirectUrl = new URL('/login', request.url)
    return NextResponse.redirect(redirectUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/agent).*)',
  ],
}
