import { afterEach } from 'vitest';

// Cleanup after each test (placeholder for future cleanup)
afterEach(() => {
  // Cleanup logic will go here
});

// Mock environment variables
process.env['NEXT_PUBLIC_APP_URL'] = 'http://localhost:3000';
process.env['DATABASE_URL'] = 'postgres://test:test@localhost:5432/test';

// Extend expect matchers if needed
// You can add custom matchers here in the future
