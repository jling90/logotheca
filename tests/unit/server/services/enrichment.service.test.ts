import { describe, it, expect, vi, beforeEach } from 'vitest';

import { EnrichmentService } from '@/server/services/enrichment.service';

// Create mock functions
const mockScrapeMetadata = vi.fn();
const mockDbSelect = vi.fn();
const mockEq = vi.fn();

// Mock the scraper and database
vi.mock('@/lib/enrichment/scraper', () => ({
  scrapeMetadata: mockScrapeMetadata,
}));

vi.mock('@/lib/db/client', () => ({
  db: {
    select: mockDbSelect,
  },
}));

vi.mock('drizzle-orm', () => ({
  eq: mockEq,
}));

describe('EnrichmentService - URL Normalization', () => {
  let service: EnrichmentService;

  beforeEach(() => {
    service = new EnrichmentService();
    vi.clearAllMocks();

    // Mock scraper to return minimal metadata
    mockScrapeMetadata.mockResolvedValue({});

    // Mock database to return no cached results
    mockDbSelect.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
  });

  it('should normalize HTTP to HTTPS', async () => {
    const result = await service.enrichUrl('http://example.com/article');

    expect(result.url).toBe('https://example.com/article');
  });

  it('should remove utm_source tracking parameter', async () => {
    const result = await service.enrichUrl('https://example.com/article?utm_source=twitter');

    expect(result.url).toBe('https://example.com/article');
  });

  it('should remove utm_medium tracking parameter', async () => {
    const result = await service.enrichUrl('https://example.com/article?utm_medium=social');

    expect(result.url).toBe('https://example.com/article');
  });

  it('should remove utm_campaign tracking parameter', async () => {
    const result = await service.enrichUrl('https://example.com/article?utm_campaign=spring_sale');

    expect(result.url).toBe('https://example.com/article');
  });

  it('should remove fbclid tracking parameter', async () => {
    const result = await service.enrichUrl('https://example.com/article?fbclid=123abc');

    expect(result.url).toBe('https://example.com/article');
  });

  it('should remove gclid tracking parameter', async () => {
    const result = await service.enrichUrl('https://example.com/article?gclid=456def');

    expect(result.url).toBe('https://example.com/article');
  });

  it('should remove multiple tracking parameters', async () => {
    const result = await service.enrichUrl(
      'https://example.com/article?utm_source=twitter&utm_medium=social&fbclid=123'
    );

    expect(result.url).toBe('https://example.com/article');
  });

  it('should preserve non-tracking query parameters', async () => {
    const result = await service.enrichUrl('https://example.com/article?id=123&page=2');

    expect(result.url).toBe('https://example.com/article?id=123&page=2');
  });

  it('should remove hash fragments', async () => {
    const result = await service.enrichUrl('https://example.com/article#section-2');

    expect(result.url).toBe('https://example.com/article');
  });

  it('should handle URLs with both tracking params and hash', async () => {
    const result = await service.enrichUrl(
      'https://example.com/article?utm_source=facebook#comments'
    );

    expect(result.url).toBe('https://example.com/article');
  });

  it('should preserve path and query structure', async () => {
    const result = await service.enrichUrl(
      'https://example.com/blog/posts/2024/article?id=42&author=john&utm_source=newsletter'
    );

    expect(result.url).toBe('https://example.com/blog/posts/2024/article?id=42&author=john');
  });
});

describe('EnrichmentService - Reading Time Calculation', () => {
  let service: EnrichmentService;

  beforeEach(() => {
    service = new EnrichmentService();
    vi.clearAllMocks();

    // Mock database to return no cached results
    mockDbSelect.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
  });

  it('should calculate 1 minute for 200 words', async () => {
    mockScrapeMetadata.mockResolvedValue({
      wordCount: 200,
    });

    const result = await service.enrichUrl('https://example.com/article');

    expect(result.readingTimeMinutes).toBe(1);
  });

  it('should calculate 2 minutes for 400 words', async () => {
    mockScrapeMetadata.mockResolvedValue({
      wordCount: 400,
    });

    const result = await service.enrichUrl('https://example.com/article');

    expect(result.readingTimeMinutes).toBe(2);
  });

  it('should calculate 5 minutes for 1000 words', async () => {
    mockScrapeMetadata.mockResolvedValue({
      wordCount: 1000,
    });

    const result = await service.enrichUrl('https://example.com/article');

    expect(result.readingTimeMinutes).toBe(5);
  });

  it('should round up fractional minutes', async () => {
    // 250 words = 1.25 minutes, should round up to 2
    mockScrapeMetadata.mockResolvedValue({
      wordCount: 250,
    });

    const result = await service.enrichUrl('https://example.com/article');

    expect(result.readingTimeMinutes).toBe(2);
  });

  it('should handle very short articles (< 200 words)', async () => {
    mockScrapeMetadata.mockResolvedValue({
      wordCount: 50,
    });

    const result = await service.enrichUrl('https://example.com/article');

    expect(result.readingTimeMinutes).toBe(1);
  });

  it('should handle long articles', async () => {
    mockScrapeMetadata.mockResolvedValue({
      wordCount: 5000,
    });

    const result = await service.enrichUrl('https://example.com/article');

    expect(result.readingTimeMinutes).toBe(25);
  });

  it('should return undefined when wordCount is not provided', async () => {
    mockScrapeMetadata.mockResolvedValue({
      title: 'Test Article',
    });

    const result = await service.enrichUrl('https://example.com/article');

    expect(result.readingTimeMinutes).toBeUndefined();
  });
});

describe('EnrichmentService - Platform Detection', () => {
  let service: EnrichmentService;

  beforeEach(() => {
    service = new EnrichmentService();
    vi.clearAllMocks();

    mockScrapeMetadata.mockResolvedValue({});

    mockDbSelect.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
  });

  it('should detect Substack', async () => {
    const result = await service.enrichUrl('https://newsletter.substack.com/p/article');
    expect(result.platform).toBe('substack');
  });

  it('should detect Medium', async () => {
    const result = await service.enrichUrl('https://medium.com/@author/article');
    expect(result.platform).toBe('medium');
  });

  it('should detect WordPress.com', async () => {
    const result = await service.enrichUrl('https://myblog.wordpress.com/article');
    expect(result.platform).toBe('wordpress');
  });

  it('should detect Ghost', async () => {
    const result = await service.enrichUrl('https://blog.ghost.io/article');
    expect(result.platform).toBe('ghost');
  });

  it('should detect Beehiiv', async () => {
    const result = await service.enrichUrl('https://newsletter.beehiiv.com/p/article');
    expect(result.platform).toBe('beehiiv');
  });

  it('should detect Buttondown', async () => {
    const result = await service.enrichUrl('https://buttondown.email/newsletter/article');
    expect(result.platform).toBe('buttondown');
  });

  it('should detect Twitter', async () => {
    const result = await service.enrichUrl('https://twitter.com/user/status/123');
    expect(result.platform).toBe('twitter');
  });

  it('should detect X (formerly Twitter)', async () => {
    const result = await service.enrichUrl('https://x.com/user/status/123');
    expect(result.platform).toBe('twitter');
  });

  it('should detect Threads', async () => {
    const result = await service.enrichUrl('https://threads.net/@user/post/123');
    expect(result.platform).toBe('threads');
  });

  it('should detect Reddit', async () => {
    const result = await service.enrichUrl('https://reddit.com/r/programming/comments/123');
    expect(result.platform).toBe('reddit');
  });

  it('should detect Hacker News', async () => {
    const result = await service.enrichUrl('https://news.ycombinator.com/item?id=123');
    expect(result.platform).toBe('hackernews');
  });

  it('should return "other" for unknown platforms', async () => {
    const result = await service.enrichUrl('https://example.com/article');
    expect(result.platform).toBe('other');
  });

  it('should handle Substack custom domains', async () => {
    const result = await service.enrichUrl('https://customdomain.substack.com/p/article');
    expect(result.platform).toBe('substack');
  });
});

describe('EnrichmentService - Full Enrichment Flow', () => {
  let service: EnrichmentService;

  beforeEach(() => {
    service = new EnrichmentService();
    vi.clearAllMocks();

    mockDbSelect.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
  });

  it('should enrich URL with all metadata', async () => {
    mockScrapeMetadata.mockResolvedValue({
      title: 'Great Article',
      description: 'An insightful piece',
      author: 'John Doe',
      siteName: 'Tech Blog',
      imageUrl: 'https://example.com/image.jpg',
      publishedAt: '2024-01-15T10:00:00Z',
      wordCount: 800,
      tags: ['technology', 'programming'],
    });

    const result = await service.enrichUrl('https://example.com/article');

    expect(result).toMatchObject({
      url: 'https://example.com/article',
      title: 'Great Article',
      description: 'An insightful piece',
      author: 'John Doe',
      siteName: 'Tech Blog',
      platform: 'other',
      imageUrl: 'https://example.com/image.jpg',
      publishedAt: '2024-01-15T10:00:00Z',
      wordCount: 800,
      readingTimeMinutes: 4,
      tags: ['technology', 'programming'],
    });
    expect(result.createdAt).toBeDefined();
  });

  it('should handle partial metadata gracefully', async () => {
    mockScrapeMetadata.mockResolvedValue({
      title: 'Minimal Article',
    });

    const result = await service.enrichUrl('https://example.com/minimal');

    expect(result.url).toBe('https://example.com/minimal');
    expect(result.title).toBe('Minimal Article');
    expect(result.description).toBeUndefined();
    expect(result.author).toBeUndefined();
    expect(result.wordCount).toBeUndefined();
    expect(result.readingTimeMinutes).toBeUndefined();
  });

  it('should handle scraper errors gracefully', async () => {
    // Scraper returns empty object on error
    mockScrapeMetadata.mockResolvedValue({});

    const result = await service.enrichUrl('https://example.com/error');

    expect(result.url).toBe('https://example.com/error');
    expect(result.title).toBeUndefined();
    expect(result.createdAt).toBeDefined();
  });

  it('should use cached metadata when available', async () => {
    const cachedData = {
      url: 'https://example.com/cached',
      title: 'Cached Article',
      description: 'From cache',
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    };

    mockDbSelect.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([cachedData]),
        }),
      }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);

    const result = await service.enrichUrl('https://example.com/cached');

    // Should return cached data without calling scraper
    expect(mockScrapeMetadata).not.toHaveBeenCalled();
    expect(result.title).toBe('Cached Article');
    expect(result.description).toBe('From cache');
  });
});
