# Feedback Loops

This document defines the validation and feedback mechanisms for AI-assisted development on Logotheca.

---

## Philosophy

**"Define the contract, then implement"**

In AI-assisted development, feedback loops are critical. The AI needs clear signals to validate its work and self-correct. We prioritize:

1. **Type safety** — Errors caught at compile time
2. **Schema validation** — Runtime guarantees via Zod
3. **Automated tests** — Executable specifications
4. **CI gates** — Nothing merges without green checks

---

## Feedback Loop Layers

```
┌─────────────────────────────────────────────────────────────────┐
│                    DEVELOPMENT FEEDBACK                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Layer 1: TYPES (Instant)                                      │
│   ├── TypeScript strict mode                                    │
│   ├── tRPC end-to-end types                                     │
│   └── IDE errors as you type                                    │
│                                                                 │
│   Layer 2: LINT (Seconds)                                       │
│   ├── ESLint rules                                              │
│   ├── Prettier formatting                                       │
│   └── Import sorting                                            │
│                                                                 │
│   Layer 3: UNIT TESTS (Seconds)                                 │
│   ├── Vitest watch mode                                         │
│   ├── Schema validation tests                                   │
│   └── Pure function tests                                       │
│                                                                 │
│   Layer 4: INTEGRATION TESTS (Minutes)                          │
│   ├── tRPC router tests                                         │
│   ├── Database queries                                          │
│   └── AT Protocol client mocks                                  │
│                                                                 │
│   Layer 5: E2E TESTS (Minutes)                                  │
│   ├── Playwright browser tests                                  │
│   ├── Critical user flows                                       │
│   └── Visual regression                                         │
│                                                                 │
│   Layer 6: CI PIPELINE (Minutes)                                │
│   ├── All above + build                                         │
│   ├── Preview deployments                                       │
│   └── Merge gate                                                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Layer 1: Type Safety

### TypeScript Configuration

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "exactOptionalPropertyTypes": true
  }
}
```

### tRPC Type Flow

```typescript
// Server: Define procedure
export const linksRouter = router({
  create: protectedProcedure
    .input(z.object({
      url: z.string().url(),
      commentary: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      // TypeScript knows input shape
      return createLink(input.url, input.commentary, ctx.user);
    }),
});

// Client: Automatic types
const mutation = trpc.links.create.useMutation();
// mutation.mutate({ url: "..." }) — fully typed
```

### AI Feedback Signal
- Red squiggles in IDE = immediate error
- `npm run typecheck` in CI = gate

---

## Layer 2: Linting

### ESLint Rules

```javascript
// .eslintrc.js
module.exports = {
  extends: [
    'next/core-web-vitals',
    'plugin:@typescript-eslint/recommended',
    'plugin:@typescript-eslint/recommended-requiring-type-checking',
  ],
  rules: {
    '@typescript-eslint/no-unused-vars': 'error',
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-floating-promises': 'error',
    'import/order': ['error', {
      'groups': ['builtin', 'external', 'internal'],
      'newlines-between': 'always',
    }],
  },
};
```

### Prettier

```json
// .prettierrc
{
  "semi": true,
  "singleQuote": true,
  "trailingComma": "es5",
  "tabWidth": 2,
  "printWidth": 100
}
```

### AI Feedback Signal
- `npm run lint` — list of violations
- Auto-fixable with `npm run lint:fix`

---

## Layer 3: Unit Tests (Vitest)

### Configuration

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup/vitest.setup.ts'],
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      exclude: ['node_modules/', 'tests/'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

### Schema Validation Tests

```typescript
// tests/unit/lib/lexicon/schemas.test.ts
import { describe, it, expect } from 'vitest';
import { recommendationSchema, linkMetadataSchema } from '@/lib/lexicon/schemas';

describe('recommendationSchema', () => {
  it('validates a valid recommendation', () => {
    const valid = {
      link: { uri: 'at://did:plc:abc/pub.logotheca.link.metadata/123', cid: 'bafyabc' },
      url: 'https://example.com/article',
      createdAt: new Date().toISOString(),
    };
    
    expect(() => recommendationSchema.parse(valid)).not.toThrow();
  });

  it('rejects missing required fields', () => {
    const invalid = { url: 'https://example.com' };
    
    expect(() => recommendationSchema.parse(invalid)).toThrow();
  });

  it('rejects invalid URL', () => {
    const invalid = {
      link: { uri: 'at://...', cid: 'bafyabc' },
      url: 'not-a-url',
      createdAt: new Date().toISOString(),
    };
    
    expect(() => recommendationSchema.parse(invalid)).toThrow();
  });
});
```

### Service Tests

```typescript
// tests/unit/lib/enrichment/scraper.test.ts
import { describe, it, expect, vi } from 'vitest';
import { scrapeMetadata } from '@/lib/enrichment/scraper';

describe('scrapeMetadata', () => {
  it('extracts OpenGraph metadata', async () => {
    const mockHtml = `
      <html>
        <head>
          <meta property="og:title" content="Test Article" />
          <meta property="og:description" content="A test description" />
          <meta property="og:image" content="https://example.com/image.jpg" />
        </head>
      </html>
    `;
    
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockHtml),
    } as Response);

    const result = await scrapeMetadata('https://example.com/article');
    
    expect(result.title).toBe('Test Article');
    expect(result.description).toBe('A test description');
    expect(result.imageUrl).toBe('https://example.com/image.jpg');
  });

  it('handles missing metadata gracefully', async () => {
    const mockHtml = '<html><head></head></html>';
    
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(mockHtml),
    } as Response);

    const result = await scrapeMetadata('https://example.com/article');
    
    expect(result.title).toBeUndefined();
    expect(result.description).toBeUndefined();
  });
});
```

### AI Feedback Signal
- `npm run test` — pass/fail with details
- `npm run test:ui` — interactive browser UI
- Watch mode: `npm run test -- --watch`

---

## Layer 4: Integration Tests

### tRPC Router Tests

```typescript
// tests/integration/trpc/links.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createTRPCMsw, httpLink } from 'msw-trpc';
import { createInnerTRPCContext } from '@/server/trpc/context';
import { appRouter } from '@/server/trpc/router';

describe('links router', () => {
  const ctx = createInnerTRPCContext({
    user: { did: 'did:plc:testuser', handle: 'test.bsky.social' },
  });
  
  const caller = appRouter.createCaller(ctx);

  it('creates a link and returns enriched data', async () => {
    const result = await caller.links.create({
      url: 'https://example.com/article',
    });

    expect(result.success).toBe(true);
    expect(result.link.url).toBe('https://example.com/article');
    expect(result.metadata).toBeDefined();
  });

  it('rejects unauthenticated requests', async () => {
    const anonCtx = createInnerTRPCContext({ user: null });
    const anonCaller = appRouter.createCaller(anonCtx);

    await expect(anonCaller.links.create({ url: 'https://example.com' }))
      .rejects.toThrow('UNAUTHORIZED');
  });
});
```

### Database Tests

```typescript
// tests/integration/db/queries.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { db } from '@/lib/db/client';
import { links, users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

describe('database queries', () => {
  beforeAll(async () => {
    // Setup test data
    await db.insert(users).values({
      did: 'did:plc:testuser',
      handle: 'test.bsky.social',
    });
  });

  afterAll(async () => {
    // Cleanup
    await db.delete(users).where(eq(users.did, 'did:plc:testuser'));
  });

  it('caches link metadata', async () => {
    await db.insert(links).values({
      url: 'https://example.com/test',
      title: 'Test Article',
      createdAt: new Date(),
    });

    const result = await db.select().from(links)
      .where(eq(links.url, 'https://example.com/test'));

    expect(result[0].title).toBe('Test Article');
  });
});
```

---

## Layer 5: E2E Tests (Playwright)

### Configuration

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

### User Flow Tests

```typescript
// tests/e2e/links.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Link Management', () => {
  test.beforeEach(async ({ page }) => {
    // Mock authentication
    await page.goto('/');
    // ... auth setup
  });

  test('user can add a link via paste', async ({ page }) => {
    await page.goto('/profile');
    
    // Find input and paste URL
    const input = page.getByPlaceholder('Paste a link...');
    await input.fill('https://example.com/great-article');
    await input.press('Enter');
    
    // Wait for preview to appear
    await expect(page.getByTestId('link-preview')).toBeVisible();
    await expect(page.getByText('Great Article Title')).toBeVisible();
    
    // Confirm add
    await page.getByRole('button', { name: 'Add to Read' }).click();
    
    // Verify in list
    await expect(page.getByTestId('link-list')).toContainText('Great Article Title');
  });

  test('user can create a collection', async ({ page }) => {
    await page.goto('/collections/new');
    
    await page.getByLabel('Collection Name').fill('Philosophy Reads');
    await page.getByLabel('Description').fill('My favorite philosophy articles');
    await page.getByRole('button', { name: 'Create' }).click();
    
    // Should redirect to collection page
    await expect(page).toHaveURL(/\/collections\/[a-z0-9]+/);
    await expect(page.getByRole('heading')).toContainText('Philosophy Reads');
  });
});
```

### Visual Regression

```typescript
// tests/e2e/visual.spec.ts
import { test, expect } from '@playwright/test';

test('profile page visual regression', async ({ page }) => {
  await page.goto('/@testuser.bsky.social');
  
  await expect(page).toHaveScreenshot('profile-page.png', {
    maxDiffPixels: 100,
  });
});

test('link card visual regression', async ({ page }) => {
  await page.goto('/@testuser.bsky.social');
  
  const linkCard = page.getByTestId('link-card').first();
  await expect(linkCard).toHaveScreenshot('link-card.png');
});
```

### AI Feedback Signal
- `npm run test:e2e` — full browser test run
- `npm run test:e2e:ui` — interactive mode with trace viewer
- Screenshots on failure for debugging

---

## Layer 6: CI Pipeline

### GitHub Actions

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint

  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run typecheck

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run test -- --coverage
      - uses: codecov/codecov-action@v4
        if: always()

  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run test:e2e
      - uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: playwright-report
          path: playwright-report/

  build:
    runs-on: ubuntu-latest
    needs: [lint, typecheck, test]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
```

### Branch Protection

Configure in GitHub:
- Require status checks: `lint`, `typecheck`, `test`, `build`
- Require branches to be up to date
- No direct pushes to `main`

---

## Test Writing Guidelines for AI

When implementing a feature, follow this order:

### 1. Define the Schema First

```typescript
// What data shape do we expect?
const createLinkInput = z.object({
  url: z.string().url(),
  commentary: z.string().max(2000).optional(),
});
```

### 2. Write the Test Cases

```typescript
describe('links.create', () => {
  it('creates a link with valid URL', async () => { /* ... */ });
  it('rejects invalid URL', async () => { /* ... */ });
  it('requires authentication', async () => { /* ... */ });
  it('enriches metadata from URL', async () => { /* ... */ });
});
```

### 3. Implement to Pass Tests

```typescript
export const create = protectedProcedure
  .input(createLinkInput)
  .mutation(async ({ input, ctx }) => {
    // Implementation that satisfies all test cases
  });
```

### 4. Verify All Green

```bash
npm run check  # lint + typecheck + test
```

---

## Quick Reference: Validation Commands

| Command | Purpose | Speed |
|---------|---------|-------|
| `npm run typecheck` | TypeScript compilation | ~5s |
| `npm run lint` | ESLint + Prettier | ~3s |
| `npm run test` | Vitest unit tests | ~10s |
| `npm run test:e2e` | Playwright browser tests | ~2min |
| `npm run check` | All of the above | ~30s |
| `npm run build` | Production build | ~1min |

---

## Error Message Interpretation

For AI self-correction, common error patterns:

| Error Pattern | Likely Cause | Fix |
|---------------|--------------|-----|
| `Type 'X' is not assignable to type 'Y'` | Schema mismatch | Check Zod schema vs TypeScript type |
| `Property 'X' does not exist` | Missing field | Add to type definition |
| `UNAUTHORIZED` | Missing auth context | Use `protectedProcedure` |
| `Zod validation failed` | Invalid input data | Check input against schema |
| `Test timeout` | Async not awaited | Add `await` |
| `Element not found` | Selector changed | Update `getByTestId`/`getByRole` |
