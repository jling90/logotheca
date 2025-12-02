/**
 * URL utilities
 * Functions for parsing, validating, and hashing URLs
 */

import { createHash } from 'crypto';

/**
 * Normalize a URL
 * Removes tracking parameters and ensures consistent format
 */
export function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);

    // Remove common tracking parameters
    const trackingParams = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'fbclid',
      'gclid',
      'mc_cid',
      'mc_eid',
    ];

    trackingParams.forEach((param) => {
      parsed.searchParams.delete(param);
    });

    // Remove fragment
    parsed.hash = '';

    // Sort search params for consistency
    parsed.searchParams.sort();

    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Hash a URL for use as a unique identifier
 * Uses SHA-256 and returns base62 encoded string
 */
export function hashUrl(url: string): string {
  const normalized = normalizeUrl(url);
  const hash = createHash('sha256').update(normalized).digest('hex');
  // Take first 12 characters for a compact ID
  return hash.substring(0, 12);
}

/**
 * Validate a URL
 */
export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Extract domain from URL
 */
export function extractDomain(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.hostname;
  } catch {
    return null;
  }
}

/**
 * Check if URL is from a specific domain
 */
export function isDomain(url: string, domain: string): boolean {
  const urlDomain = extractDomain(url);
  if (!urlDomain) return false;

  return urlDomain === domain || urlDomain.endsWith(`.${domain}`);
}
