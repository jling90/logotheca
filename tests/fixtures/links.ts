// Test fixtures for link-related data
import type { LinkMetadata, Recommendation } from '@/lib/lexicon/types';

export const mockLinkMetadata: LinkMetadata = {
  url: 'https://example.com/article',
  title: 'Test Article Title',
  description: 'This is a test article description for testing purposes.',
  author: 'John Doe',
  siteName: 'Example Blog',
  platform: 'personal',
  publishedAt: new Date('2024-01-01').toISOString(),
  wordCount: 1500,
  readingTimeMinutes: 7,
  tags: ['technology', 'testing'],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export const mockRecommendation: Recommendation = {
  link: {
    uri: 'at://did:plc:test123/pub.logotheca.link.metadata/abc123',
    cid: 'bafytest123',
  },
  url: 'https://example.com/article',
  commentary: 'Great article about testing!',
  rating: 5,
  topics: ['testing', 'development'],
  createdAt: new Date().toISOString(),
};

export const mockLinkMetadataList: LinkMetadata[] = [
  mockLinkMetadata,
  {
    ...mockLinkMetadata,
    url: 'https://example.com/another-article',
    title: 'Another Test Article',
  },
  {
    ...mockLinkMetadata,
    url: 'https://medium.com/@author/post',
    title: 'Medium Post Example',
    platform: 'medium',
  },
];
