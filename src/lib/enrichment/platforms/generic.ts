/**
 * Generic platform extractor
 * Fallback for unknown platforms
 */

import { scrapeMetadata } from '../scraper';

import type { PlatformMetadata } from '../types';

export async function extractGeneric(url: string): Promise<PlatformMetadata> {
  const metadata = await scrapeMetadata(url);

  return {
    ...metadata,
    platform: 'other',
  };
}
