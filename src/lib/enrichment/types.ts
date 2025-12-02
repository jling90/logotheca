/**
 * Type definitions for link enrichment
 */

export interface ScrapedMetadata {
  title?: string;
  description?: string;
  author?: string;
  siteName?: string;
  imageUrl?: string;
  publishedAt?: string;
  wordCount?: number;
  tags?: string[];
}

export interface PlatformMetadata extends ScrapedMetadata {
  platform: string;
  canonicalUrl?: string;
}
