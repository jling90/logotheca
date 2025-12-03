/**
 * AT Protocol OAuth Client Metadata Endpoint
 *
 * This endpoint serves the OAuth 2.0 client metadata as required by AT Protocol.
 * The client_id in OAuth requests must point to this URL.
 *
 * @see https://atproto.com/specs/oauth
 * @see https://datatracker.ietf.org/doc/html/rfc7591
 */

import { NextResponse } from 'next/server';

export async function GET() {
  const appUrl = process.env['NEXT_PUBLIC_APP_URL'] || 'http://localhost:3000';

  const metadata = {
    client_id: `${appUrl}/oauth/client-metadata.json`,
    client_name: 'Logotheca',
    client_uri: appUrl,
    redirect_uris: [`${appUrl}/auth/callback`],
    scope: 'atproto',
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: 'none', // Public client (no client secret)
    application_type: 'web',
    dpop_bound_access_tokens: true, // Require DPoP for token binding
  };

  return NextResponse.json(metadata, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
    },
  });
}
