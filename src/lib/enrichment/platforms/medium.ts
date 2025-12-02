/**
 * Medium platform extractor
 * Enhanced metadata extraction for Medium articles
 */

import { scrapeMetadata } from '../scraper';

import type { PlatformMetadata } from '../types';

const MEDIUM_PATTERN = /^https?:\/\/(medium\.com|[^.]+\.medium\.com)\//;

export function isMedium(url: string): boolean {
  return MEDIUM_PATTERN.test(url);
}

export async function extractMedium(url: string): Promise<PlatformMetadata> {
  const metadata = await scrapeMetadata(url);

  // TODO: Extract Medium-specific metadata
  // - Publication info
  // - Reading time (Medium provides this)
  // - Clap count hints

  return {
    ...metadata,
    platform: 'medium',
  };
}
