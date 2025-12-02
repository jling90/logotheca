// Test fixtures for collection-related data
import type { Collection } from '@/lib/lexicon/types';

export const mockCollection: Collection = {
  name: 'Philosophy Reads',
  description: 'A curated collection of philosophy articles and essays.',
  visibility: 'public',
  aiGenerated: false,
  createdAt: new Date('2024-01-01').toISOString(),
  updatedAt: new Date('2024-01-15').toISOString(),
};

export const mockAIGeneratedCollection: Collection = {
  name: 'AI & Machine Learning',
  description: 'Articles about artificial intelligence and machine learning.',
  visibility: 'public',
  aiGenerated: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export const mockPrivateCollection: Collection = {
  name: 'Personal Reading List',
  description: 'My private reading collection.',
  visibility: 'private',
  aiGenerated: false,
  createdAt: new Date().toISOString(),
};

export const mockCollections: Collection[] = [
  mockCollection,
  mockAIGeneratedCollection,
  {
    name: 'Tech News',
    description: 'Latest technology news and updates.',
    visibility: 'public',
    aiGenerated: false,
    createdAt: new Date().toISOString(),
  },
];
