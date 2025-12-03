/**
 * Next.js Middleware for route protection
 * Checks authentication for protected routes
 */

import { NextResponse } from 'next/server';

import type { NextRequest } from 'next/server';

/**
 * Middleware runs on routes matching the config below
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if route requires authentication
  // Routes under (auth) group require authentication
  const isProtectedRoute = pathname.startsWith('/(auth)') ||
                          pathname.startsWith('/collections') ||
                          pathname.startsWith('/reading-list') ||
                          pathname.startsWith('/profile');

  if (isProtectedRoute) {
    // Check for session cookie
    const sessionCookie = request.cookies.get('logotheca_session');

    if (!sessionCookie) {
      // No session - redirect to login
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Session exists - allow request to continue
    // Note: Full session validation (decryption, expiry check) happens in getSessionFromCookies()
    // which is called by the tRPC context. We just check for presence here for performance.
  }

  return NextResponse.next();
}

/**
 * Configure which routes the middleware runs on
 */
export const config = {
  matcher: [
    /*
     * Match all routes except:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*|auth/login|auth/callback).*)',
  ],
};
