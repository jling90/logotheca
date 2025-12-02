/**
 * Link metadata scraper
 * Fetches and extracts metadata from URLs
 */

import { JSDOM } from 'jsdom';

import type { ScrapedMetadata } from './types';

/**
 * Scrape metadata from a URL
 */
export async function scrapeMetadata(url: string): Promise<ScrapedMetadata> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; LogothecaBot/1.0; +https://logotheca.pub)',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    const dom = new JSDOM(html);
    const document = dom.window.document;

    return {
      title: extractTitle(document),
      description: extractDescription(document),
      author: extractAuthor(document),
      siteName: extractSiteName(document),
      imageUrl: extractImage(document, url),
      publishedAt: extractPublishedDate(document),
      wordCount: extractWordCount(document),
      tags: extractTags(document),
    };
  } catch (error) {
    console.error('Failed to scrape metadata:', error);
    return {};
  }
}

/**
 * Extract title from document
 */
function extractTitle(document: Document): string | undefined {
  // Try OpenGraph
  const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
  if (ogTitle) return ogTitle;

  // Try Twitter Card
  const twitterTitle = document.querySelector('meta[name="twitter:title"]')?.getAttribute('content');
  if (twitterTitle) return twitterTitle;

  // Try title tag
  const title = document.querySelector('title')?.textContent;
  if (title) return title.trim();

  return undefined;
}

/**
 * Extract description from document
 */
function extractDescription(document: Document): string | undefined {
  // Try OpenGraph
  const ogDescription = document
    .querySelector('meta[property="og:description"]')
    ?.getAttribute('content');
  if (ogDescription) return ogDescription;

  // Try Twitter Card
  const twitterDescription = document
    .querySelector('meta[name="twitter:description"]')
    ?.getAttribute('content');
  if (twitterDescription) return twitterDescription;

  // Try meta description
  const metaDescription = document
    .querySelector('meta[name="description"]')
    ?.getAttribute('content');
  if (metaDescription) return metaDescription.trim();

  return undefined;
}

/**
 * Extract author from document
 */
function extractAuthor(document: Document): string | undefined {
  // Try meta author
  const metaAuthor = document.querySelector('meta[name="author"]')?.getAttribute('content');
  if (metaAuthor) return metaAuthor;

  // Try OpenGraph
  const ogAuthor = document.querySelector('meta[property="article:author"]')?.getAttribute('content');
  if (ogAuthor) return ogAuthor;

  return undefined;
}

/**
 * Extract site name from document
 */
function extractSiteName(document: Document): string | undefined {
  const ogSiteName = document
    .querySelector('meta[property="og:site_name"]')
    ?.getAttribute('content');
  if (ogSiteName) return ogSiteName;

  return undefined;
}

/**
 * Extract image from document
 */
function extractImage(document: Document, baseUrl: string): string | undefined {
  // Try OpenGraph
  const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content');
  if (ogImage) return resolveUrl(ogImage, baseUrl);

  // Try Twitter Card
  const twitterImage = document
    .querySelector('meta[name="twitter:image"]')
    ?.getAttribute('content');
  if (twitterImage) return resolveUrl(twitterImage, baseUrl);

  return undefined;
}

/**
 * Extract published date from document
 */
function extractPublishedDate(document: Document): string | undefined {
  const articlePublished = document
    .querySelector('meta[property="article:published_time"]')
    ?.getAttribute('content');
  if (articlePublished) return articlePublished;

  const datePublished = document
    .querySelector('meta[itemprop="datePublished"]')
    ?.getAttribute('content');
  if (datePublished) return datePublished;

  return undefined;
}

/**
 * Extract word count from document
 */
function extractWordCount(document: Document): number | undefined {
  const article = document.querySelector('article, main, .post-content, .entry-content');
  if (!article) return undefined;

  const text = article.textContent || '';
  const words = text.trim().split(/\s+/).filter((word) => word.length > 0);
  return words.length;
}

/**
 * Extract tags from document
 */
function extractTags(document: Document): string[] | undefined {
  const keywords = document.querySelector('meta[name="keywords"]')?.getAttribute('content');
  if (keywords) {
    return keywords
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);
  }

  return undefined;
}

/**
 * Resolve relative URL to absolute
 */
function resolveUrl(url: string, baseUrl: string): string {
  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return url;
  }
}
