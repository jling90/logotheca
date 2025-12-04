/**
 * Service account management for Logotheca PDS operations
 * Uses app password authentication for bot/service access
 */

import { BskyAgent } from '@atproto/api';

import { createAgent } from './client';

/**
 * Cached service agent instance
 * Reused across requests to avoid repeated logins
 */
let cachedServiceAgent: BskyAgent | null = null;
let sessionExpiresAt: number | null = null;

/**
 * Service account configuration from environment
 */
interface ServiceAccountConfig {
  did: string;
  handle: string;
  appPassword: string;
  pdsUrl: string;
}

/**
 * Get service account configuration from environment
 */
function getServiceAccountConfig(): ServiceAccountConfig {
  const did = process.env['LOGOTHECA_SERVICE_DID'];
  const handle = process.env['LOGOTHECA_SERVICE_HANDLE'];
  const appPassword = process.env['LOGOTHECA_SERVICE_APP_PASSWORD'];
  const pdsUrl = process.env['ATPROTO_PDS_URL'] || 'https://bsky.social';

  if (!did || !handle || !appPassword) {
    throw new Error(
      'Missing service account configuration. Set LOGOTHECA_SERVICE_DID, LOGOTHECA_SERVICE_HANDLE, and LOGOTHECA_SERVICE_APP_PASSWORD'
    );
  }

  return { did, handle, appPassword, pdsUrl };
}

/**
 * Check if cached service agent session is still valid
 */
function isSessionValid(): boolean {
  if (!cachedServiceAgent || !sessionExpiresAt) {
    return false;
  }

  // Check if session expires in next 5 minutes
  const fiveMinutesFromNow = Date.now() + 5 * 60 * 1000;
  return sessionExpiresAt > fiveMinutesFromNow;
}

/**
 * Create authenticated agent for Logotheca service account
 * Uses app password for authentication
 * Caches session for reuse across requests
 */
export async function getServiceAgent(): Promise<BskyAgent> {
  // Return cached agent if session is still valid
  if (isSessionValid() && cachedServiceAgent) {
    return cachedServiceAgent;
  }

  // Get service account config
  const config = getServiceAccountConfig();

  // Create new agent
  const agent = createAgent(config.pdsUrl);

  try {
    // Login with app password
    const response = await agent.login({
      identifier: config.handle,
      password: config.appPassword,
    });

    // Cache the agent and session expiry
    cachedServiceAgent = agent;

    // AT Protocol sessions typically last 2 hours
    // Set expiry to 1.5 hours to be safe
    sessionExpiresAt = Date.now() + 90 * 60 * 1000;

    console.log(`Service account authenticated: ${response.data.handle}`);

    return agent;
  } catch (error) {
    console.error('Failed to authenticate service account:', error);
    throw new Error('Service account authentication failed');
  }
}

/**
 * Clear cached service agent
 * Useful for testing or forced re-authentication
 */
export function clearServiceAgent(): void {
  cachedServiceAgent = null;
  sessionExpiresAt = null;
}

/**
 * Check if service account is configured
 */
export function isServiceAccountConfigured(): boolean {
  return !!(
    process.env['LOGOTHECA_SERVICE_DID'] &&
    process.env['LOGOTHECA_SERVICE_HANDLE'] &&
    process.env['LOGOTHECA_SERVICE_APP_PASSWORD']
  );
}
