/* eslint-disable @typescript-eslint/no-unused-vars */
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  // TODO: Implement OAuth callback
  // 1. Extract code and state from query params
  // 2. Validate state
  // 3. Exchange code for tokens
  // 4. Create session
  // 5. Redirect to app

  return NextResponse.json({ error: 'OAuth callback not yet implemented' }, { status: 501 });
}
