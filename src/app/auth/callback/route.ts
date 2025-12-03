import { NextResponse } from 'next/server';

import { exchangeCodeForTokens } from '@/lib/atproto/auth';
import { storeSessionInCookies } from '@/lib/atproto/session';

/**
 * OAuth callback handler
 * Receives authorization code from AT Protocol provider
 * Exchanges code for tokens and creates user session
 */
export async function GET(request: Request) {
  try {
    // Extract code and state from query params
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');

    // Validate required params
    if (!code || !state) {
      return NextResponse.redirect(
        new URL('/auth/login?error=missing_params', request.url)
      );
    }

    // Exchange code for tokens (validates state internally)
    const tokenResponse = await exchangeCodeForTokens(code, state);

    // Calculate session expiration
    const expiresAt = new Date(Date.now() + tokenResponse.expiresIn * 1000).toISOString();

    // Create session object
    const session = {
      accessJwt: tokenResponse.accessJwt,
      refreshJwt: tokenResponse.refreshJwt,
      did: tokenResponse.did,
      handle: tokenResponse.handle,
      expiresAt,
    };

    // Store encrypted session in cookies
    await storeSessionInCookies(session);

    // Redirect to profile page on success
    return NextResponse.redirect(new URL('/(auth)/profile', request.url));
  } catch (error) {
    console.error('OAuth callback error:', error);

    // Redirect to login with error
    const errorMessage =
      error instanceof Error ? error.message : 'Authentication failed';
    return NextResponse.redirect(
      new URL(`/auth/login?error=${encodeURIComponent(errorMessage)}`, request.url)
    );
  }
}
