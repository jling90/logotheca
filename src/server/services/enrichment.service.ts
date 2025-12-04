/**
 * Link enrichment service
 * Business logic for scraping and enriching link metadata
 */

import { eq } from 'drizzle-orm';

import { db } from '@/lib/db/client';
import { links } from '@/lib/db/schema';
import { scrapeMetadata } from '@/lib/enrichment/scraper';

import type { LinkMetadata } from '@/lib/lexicon/types';
import type { Platform } from '@/lib/lexicon/types';

/**
 * Enrichment Service
 * Scrapes metadata from URLs and enriches link data
 */
export class EnrichmentService {
  /**
   * Enrich a URL with metadata
   */
  async enrichUrl(url: string): Promise<LinkMetadata> {
    // 1. Normalize URL
    const normalizedUrl = this.normalizeUrl(url);

    // 2. Check cache for existing metadata
    const cached = await this.checkCache(normalizedUrl);
    if (cached) {
      return cached;
    }

    // 3. Scrape metadata
    const scraped = await scrapeMetadata(normalizedUrl);

    // 4. Detect platform
    const platform = this.detectPlatform(normalizedUrl);

    // 5. Calculate reading time
    const readingTimeMinutes = scraped.wordCount
      ? this.calculateReadingTime(scraped.wordCount)
      : undefined;

    // 6. Return enriched metadata
    return {
      url: normalizedUrl,
      title: scraped.title,
      description: scraped.description,
      author: scraped.author,
      siteName: scraped.siteName,
      platform,
      imageUrl: scraped.imageUrl,
      publishedAt: scraped.publishedAt,
      wordCount: scraped.wordCount,
      readingTimeMinutes,
      tags: scraped.tags,
      createdAt: new Date().toISOString(),
    };
  }

  /**
   * Normalize URL - remove tracking params, ensure HTTPS, remove fragments
   */
  private normalizeUrl(url: string): string {
    try {
      const parsed = new URL(url);

      // Ensure HTTPS for security
      if (parsed.protocol === 'http:') {
        parsed.protocol = 'https:';
      }

      // Remove common tracking parameters
      const trackingParams = [
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'utm_term',
        'utm_content',
        'fbclid',
        'gclid',
        'ref',
        'source',
        '_hsenc',
        '_hsmi',
        'mc_cid',
        'mc_eid',
      ];

      trackingParams.forEach((param) => {
        parsed.searchParams.delete(param);
      });

      // Remove fragment (hash)
      parsed.hash = '';

      return parsed.toString();
    } catch (error) {
      // If URL parsing fails, return original
      console.error('Failed to normalize URL:', error);
      return url;
    }
  }

  /**
   * Check cache for existing metadata
   */
  private async checkCache(url: string): Promise<LinkMetadata | null> {
    try {
      const cached = await db.select().from(links).where(eq(links.url, url)).limit(1);

      if (cached.length === 0 || !cached[0]) {
        return null;
      }

      const link = cached[0];

      return {
        url: link.url,
        title: link.title ?? undefined,
        description: link.description ?? undefined,
        author: link.author ?? undefined,
        siteName: link.siteName ?? undefined,
        platform: (link.platform as Platform) ?? undefined,
        imageUrl: link.imageUrl ?? undefined,
        publishedAt: link.publishedAt?.toISOString(),
        wordCount: link.wordCount ?? undefined,
        readingTimeMinutes: link.readingTimeMinutes ?? undefined,
        tags: link.tags ?? undefined,
        createdAt: link.createdAt.toISOString(),
        updatedAt: link.updatedAt?.toISOString(),
      };
    } catch (error) {
      console.error('Failed to check cache:', error);
      return null;
    }
  }

  /**
   * Calculate reading time based on word count
   * Uses 200 words per minute as the average reading speed
   */
  private calculateReadingTime(wordCount: number): number {
    const wordsPerMinute = 200;
    return Math.ceil(wordCount / wordsPerMinute);
  }

  /**
   * Detect platform from URL
   */
  private detectPlatform(url: string): Platform | undefined {
    try {
      const parsed = new URL(url);
      const hostname = parsed.hostname.toLowerCase();

      // Substack
      if (hostname.includes('substack.com') || hostname.endsWith('.substack.com')) {
        return 'substack';
      }

      // Medium
      if (hostname.includes('medium.com') || hostname === 'medium.com') {
        return 'medium';
      }

      // WordPress (common hostnames)
      if (hostname.includes('wordpress.com') || hostname.endsWith('.wordpress.com')) {
        return 'wordpress';
      }

      // Ghost
      if (hostname.includes('ghost.io') || hostname.endsWith('.ghost.io')) {
        return 'ghost';
      }

      // Beehiiv
      if (hostname.includes('beehiiv.com') || hostname.endsWith('.beehiiv.com')) {
        return 'beehiiv';
      }

      // Buttondown
      if (hostname.includes('buttondown.email') || hostname.endsWith('.buttondown.email')) {
        return 'buttondown';
      }

      // Twitter/X
      if (hostname === 'twitter.com' || hostname === 'x.com') {
        return 'twitter';
      }

      // Threads
      if (hostname === 'threads.net' || hostname.includes('threads.net')) {
        return 'threads';
      }

      // Reddit
      if (hostname === 'reddit.com' || hostname.endsWith('.reddit.com')) {
        return 'reddit';
      }

      // Hacker News
      if (hostname === 'news.ycombinator.com') {
        return 'hackernews';
      }

      // Default to "other" for unknown platforms
      return 'other';
    } catch (error) {
      console.error('Failed to detect platform:', error);
      return 'other';
    }
  }
}
