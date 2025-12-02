/**
 * Substack platform extractor
 * Enhanced metadata extraction for Substack posts
 */

import { scrapeMetadata } from '../scraper';

import type { PlatformMetadata } from '../types';

const SUBSTACK_PATTERN = /^https?:\/\/([^.]+)\.substack\.com\//;

export function isSubstack(url: string): boolean {
  return SUBSTACK_PATTERN.test(url);
}

export async function extractSubstack(url: string): Promise<PlatformMetadata> {
  const metadata = await scrapeMetadata(url);

  // TODO: Extract Substack-specific metadata
  // - Newsletter name
  // - Publication info
  // - Subscriber count hints

  return {
    ...metadata,
    platform: 'substack',
  };
}
