/**
 * AT Protocol client wrapper
 * Provides a simplified interface for AT Protocol operations
 */

import { BskyAgent } from '@atproto/api';

/**
 * Create an AT Protocol agent
 */
export function createAgent(serviceUrl?: string): BskyAgent {
  const service = serviceUrl || process.env['ATPROTO_PDS_URL'] || 'https://bsky.social';
  return new BskyAgent({ service });
}

/**
 * Create an authenticated agent with session
 */
export function createAuthenticatedAgent(
  session: { accessJwt: string; refreshJwt: string; did: string; handle: string },
  serviceUrl?: string
): BskyAgent {
  const agent = createAgent(serviceUrl);
  agent.session = {
    ...session,
    active: true,
    did: session.did,
    handle: session.handle,
  };
  return agent;
}

// TODO: Implement additional client helpers:
// - Session refresh logic
// - Error handling and retries
// - Rate limiting
// - Agent pool for concurrent requests
