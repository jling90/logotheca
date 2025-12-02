// Test fixtures for user-related data

export const mockUser = {
  did: 'did:plc:testuser123',
  handle: 'testuser.bsky.social',
  displayName: 'Test User',
  avatar: 'https://example.com/avatar.jpg',
};

export const mockUserSession = {
  user: mockUser,
  accessToken: 'test_access_token',
  refreshToken: 'test_refresh_token',
  expiresAt: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
};

export const mockUsers = [
  mockUser,
  {
    did: 'did:plc:alice456',
    handle: 'alice.bsky.social',
    displayName: 'Alice',
  },
  {
    did: 'did:plc:bob789',
    handle: 'bob.bsky.social',
    displayName: 'Bob',
  },
];
