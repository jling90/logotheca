/**
 * tRPC context creation
 * Provides request context including user session
 */

import { getSessionFromCookies } from '@/lib/atproto/session';

import type { FetchCreateContextFnOptions } from '@trpc/server/adapters/fetch';


/**
 * User data from session
 */
export interface User {
  did: string;
  handle: string;
  accessJwt: string;
  refreshJwt: string;
}

/**
 * Context available to all procedures
 */
export interface Context {
  user: User | null;
  req: Request;
}

/**
 * Create context for each request
 * This runs on every API request
 */
export async function createContext(opts: FetchCreateContextFnOptions): Promise<Context> {
  const { req } = opts;

  // Get user session from cookies (server-side only)
  const session = await getSessionFromCookies();

  const user = session
    ? {
        did: session.did,
        handle: session.handle,
        accessJwt: session.accessJwt,
        refreshJwt: session.refreshJwt,
      }
    : null;

  return {
    user,
    req,
  };
}

/**
 * Create inner context (for testing)
 * This allows creating a context without a real request
 */
export function createInnerTRPCContext(opts: { user: User | null }): Context {
  return {
    user: opts.user,
    req: new Request('http://localhost:3000'),
  };
}
