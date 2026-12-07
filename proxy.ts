import { NextResponse, type NextRequest } from 'next/server'

import { validOwner } from './lib/owner-auth'

export function proxy(req: NextRequest) {
  if (['/login', '/api/login', '/api/telegram', '/api/cron-daily', '/api/receipts/sync', '/mcp'].includes(req.nextUrl.pathname)) return NextResponse.next()
  if (validOwner(req.cookies.get('cfo_session')?.value)) return NextResponse.next()
  const url = req.nextUrl.clone()
  url.pathname = '/login'
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|icons/|favicon\\.ico|manifest\\.webmanifest).*)'],
}
