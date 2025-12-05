# Testing OAuth Authentication

Guide for testing the AT Protocol OAuth login flow in Logotheca.

## Problem: No Public Test Environment

AT Protocol/Bluesky **does not provide a public sandbox or test environment** for OAuth testing. This means:

❌ No test credentials available
❌ No mock OAuth server
❌ Must use real accounts for E2E tests

## Solution: Multiple Testing Approaches

We use a layered testing strategy:

### 1. **Unit Tests** - Mock OAuth Internals
Test individual functions without real OAuth:
- PKCE generation
- DPoP proof creation
- Token exchange logic
- Session management

✅ Fast, reliable, no real credentials needed

### 2. **Integration Tests** - Mock PDS Responses
Test OAuth flow with mocked HTTP responses:
- OAuth URL generation
- Callback handling
- State validation
- Token parsing

✅ Tests full flow, no external dependencies

### 3. **E2E Tests** - Real Account (Optional)
Test with actual Bluesky account:
- Complete OAuth flow
- Browser automation
- Real token exchange

⚠️ Requires real test account, slower

---

## Approach 1: Integration Test (Recommended)

Test the OAuth flow with mocked HTTP responses.

### Setup Test Account Fixture

```typescript
// tests/fixtures/test-user.ts
export const TEST_USER = {
  did: 'did:plc:test123456789',
  handle: 'test-user.bsky.social',
  email: 'test@example.com',
  // DO NOT commit real passwords
  password: process.env.TEST_USER_PASSWORD || 'test-password',
  appPassword: process.env.TEST_USER_APP_PASSWORD || 'xxxx-xxxx-xxxx-xxxx',
};

export const MOCK_OAUTH_RESPONSE = {
  access_token: 'mock-access-token-12345',
  refresh_token: 'mock-refresh-token-12345',
  token_type: 'Bearer',
  expires_in: 7200,
  scope: 'atproto',
  sub: TEST_USER.did,
};

export const MOCK_TOKEN_RESPONSE = {
  access_token: 'at-mock-access-jwt',
  refresh_token: 'at-mock-refresh-jwt',
  token_type: 'DPoP',
  expires_in: 7200,
  sub: TEST_USER.did,
};
```

### Mock OAuth Server

```typescript
// tests/mocks/oauth-server.ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MOCK_TOKEN_RESPONSE } from '../fixtures/test-user';

export const handlers = [
  // Mock OAuth authorization endpoint
  http.get('https://bsky.social/oauth/authorize', ({ request }) => {
    const url = new URL(request.url);
    const redirectUri = url.searchParams.get('redirect_uri');
    const state = url.searchParams.get('state');

    // Simulate user approval - redirect back with code
    const callbackUrl = new URL(redirectUri!);
    callbackUrl.searchParams.set('code', 'mock-auth-code-12345');
    callbackUrl.searchParams.set('state', state!);

    return HttpResponse.redirect(callbackUrl.toString());
  }),

  // Mock token exchange endpoint
  http.post('https://bsky.social/oauth/token', () => {
    return HttpResponse.json(MOCK_TOKEN_RESPONSE);
  }),

  // Mock PDS endpoints
  http.get('https://bsky.social/xrpc/com.atproto.server.getSession', () => {
    return HttpResponse.json({
      did: 'did:plc:test123456789',
      handle: 'test-user.bsky.social',
    });
  }),
];

export const server = setupServer(...handlers);
```

---

## Approach 2: E2E Test with Real Account

For testing the complete flow in a browser.

### Prerequisites

1. **Create a test account:**
   - Go to https://bsky.app/signup
   - Handle: `logotheca-test.bsky.social`
   - Save credentials securely

2. **Add to `.env.test.local`:**
   ```bash
   TEST_USER_HANDLE=logotheca-test.bsky.social
   TEST_USER_PASSWORD=your-secure-password
   TEST_USER_DID=did:plc:xxxxx
   ```

3. **Add to `.gitignore`:**
   ```
   .env.test.local
   .env*.local
   ```

### E2E Test Implementation

```typescript
// tests/e2e/auth/complete-login.spec.ts
import { test, expect } from '@playwright/test';

// Only run if test credentials are available
test.describe.serial('Complete OAuth Login Flow', () => {
  const TEST_HANDLE = process.env.TEST_USER_HANDLE;
  const TEST_PASSWORD = process.env.TEST_USER_PASSWORD;

  test.skip(
    !TEST_HANDLE || !TEST_PASSWORD,
    'Test credentials not available. Set TEST_USER_HANDLE and TEST_USER_PASSWORD.'
  );

  test('should complete full OAuth login flow', async ({ page, context }) => {
    // Step 1: Navigate to login page
    await page.goto('/');
    await expect(page).toHaveTitle(/Logotheca/);

    // Step 2: Enter handle and initiate OAuth
    const handleInput = page.getByPlaceholder(/alice.bsky.social/i);
    await handleInput.fill(TEST_HANDLE!);

    const signInButton = page.getByRole('button', { name: /sign in/i });
    await signInButton.click();

    // Step 3: Wait for redirect to Bluesky OAuth
    await page.waitForURL(/https:\/\/bsky\.social\/oauth\/authorize.*/);

    // Verify OAuth parameters
    const url = new URL(page.url());
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('scope')).toBe('atproto');

    // Step 4: Fill in Bluesky login form
    // Note: Bluesky's OAuth page structure may change
    await page.waitForSelector('input[name="identifier"]', { timeout: 10000 });
    await page.fill('input[name="identifier"]', TEST_HANDLE!);
    await page.fill('input[name="password"]', TEST_PASSWORD!);

    // Step 5: Submit login
    await page.click('button[type="submit"]');

    // Step 6: Authorize the app (if consent screen appears)
    try {
      const authorizeButton = await page.waitForSelector(
        'button:has-text("Authorize")',
        { timeout: 3000 }
      );
      await authorizeButton.click();
    } catch {
      // Consent screen might not appear if already authorized
    }

    // Step 7: Wait for redirect back to our app
    await page.waitForURL(/http:\/\/localhost:3000\/auth\/callback.*/);

    // Step 8: Verify callback processing
    await expect(page).toHaveURL(/\/auth\/callback\?code=.*/);

    // Step 9: Wait for final redirect to authenticated page
    await page.waitForURL('/profile', { timeout: 10000 });

    // Step 10: Verify user is logged in
    await expect(page.getByText(TEST_HANDLE!)).toBeVisible();

    // Step 11: Verify session cookie exists
    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);
    expect(sessionCookie?.secure).toBe(true);
  });

  test('should maintain session after page reload', async ({ page }) => {
    // Assumes previous test completed successfully and session exists
    await page.goto('/profile');

    // Should stay on profile page (not redirect to login)
    await expect(page).toHaveURL('/profile');
    await expect(page.getByText(TEST_HANDLE!)).toBeVisible();
  });

  test('should allow logout', async ({ page, context }) => {
    await page.goto('/profile');

    // Find and click logout button
    const logoutButton = page.getByRole('button', { name: /log out/i });
    await logoutButton.click();

    // Should redirect to login
    await expect(page).toHaveURL('/');

    // Session cookie should be cleared
    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');
    expect(sessionCookie).toBeUndefined();
  });
});
```

---

## Approach 3: Mock Integration Test

Test OAuth flow without external network calls.

```typescript
// tests/integration/auth/oauth-flow.test.ts
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { server } from '@/tests/mocks/oauth-server';
import { generateAuthUrl, exchangeCodeForTokens } from '@/lib/atproto/auth';
import { db } from '@/lib/db/client';
import { oauthStates } from '@/lib/db/schema';

describe('OAuth Flow Integration', () => {
  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('should generate valid OAuth URL with PKCE and state', async () => {
    const result = await generateAuthUrl('test.bsky.social');

    expect(result.url).toContain('https://bsky.social/oauth/authorize');
    expect(result.url).toContain('response_type=code');
    expect(result.url).toContain('scope=atproto');
    expect(result.url).toContain('code_challenge_method=S256');

    // Verify state was stored in database
    const states = await db.select().from(oauthStates).where(/* ... */);
    expect(states.length).toBeGreaterThan(0);
  });

  it('should exchange code for tokens', async () => {
    // First generate a state
    const { state } = await generateAuthUrl('test.bsky.social');

    // Simulate OAuth callback with mock code
    const result = await exchangeCodeForTokens('mock-auth-code-12345', state);

    expect(result).toBeDefined();
    expect(result?.accessJwt).toBe('at-mock-access-jwt');
    expect(result?.refreshJwt).toBe('at-mock-refresh-jwt');
    expect(result?.did).toBe('did:plc:test123456789');
  });

  it('should reject invalid state', async () => {
    await expect(
      exchangeCodeForTokens('code', 'invalid-state-uuid')
    ).rejects.toThrow('Invalid or expired OAuth state');
  });

  it('should reject expired state', async () => {
    // Create expired state (15+ minutes old)
    const { state } = await generateAuthUrl('test.bsky.social');

    // Fast-forward time or manually expire in DB
    await db.update(oauthStates)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(/* state condition */);

    await expect(
      exchangeCodeForTokens('code', state)
    ).rejects.toThrow('expired');
  });
});
```

---

## Running Tests

### Unit Tests
```bash
bun test tests/unit
```

### Integration Tests (with mocks)
```bash
bun test tests/integration
```

### E2E Tests (without credentials)
```bash
bun run test:e2e tests/e2e/auth/login.spec.ts
```

### E2E Tests (with credentials)
```bash
# Set test credentials
export TEST_USER_HANDLE=logotheca-test.bsky.social
export TEST_USER_PASSWORD=your-password

# Run complete flow test
bun run test:e2e tests/e2e/auth/complete-login.spec.ts
```

---

## Security Best Practices

### DO:
✅ Use separate test account (not your personal account)
✅ Store credentials in environment variables
✅ Add `.env.test.local` to `.gitignore`
✅ Use app passwords (not main password)
✅ Rotate test account credentials regularly

### DON'T:
❌ Commit test credentials to git
❌ Use production credentials in tests
❌ Share test account credentials
❌ Run E2E tests in CI with real credentials (too slow, security risk)

---

## Troubleshooting

### "Test credentials not available"
Set environment variables:
```bash
export TEST_USER_HANDLE=your-test-account.bsky.social
export TEST_USER_PASSWORD=your-password
```

### E2E tests timing out
- Increase timeout in playwright.config.ts
- Check network connectivity
- Verify test account isn't rate-limited

### OAuth state not found
- Database may need migration
- Check `oauthStates` table exists
- Verify database connection

### Mock server not intercepting requests
- Ensure MSW is properly set up
- Check server.listen() is called
- Verify request URLs match handlers

---

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Bun
        uses: oven-sh/setup-bun@v1

      - name: Install dependencies
        run: bun install

      - name: Run unit tests
        run: bun test tests/unit

      - name: Run integration tests
        run: bun test tests/integration

      - name: Run E2E tests (without credentials)
        run: bun run test:e2e tests/e2e/auth/login.spec.ts

      # Optional: E2E with credentials (use GitHub Secrets)
      - name: Run E2E tests (full flow)
        if: github.event_name == 'push' && github.ref == 'refs/heads/main'
        env:
          TEST_USER_HANDLE: ${{ secrets.TEST_USER_HANDLE }}
          TEST_USER_PASSWORD: ${{ secrets.TEST_USER_PASSWORD }}
        run: bun run test:e2e tests/e2e/auth/complete-login.spec.ts
```

---

## References

- [AT Protocol OAuth Documentation](https://docs.bsky.app/docs/advanced-guides/oauth-client)
- [Bluesky OAuth Blog Post](https://docs.bsky.app/blog/oauth-atproto)
- [Playwright Testing Guide](https://playwright.dev/docs/intro)
- [MSW (Mock Service Worker)](https://mswjs.io/)

Note: AT Protocol does not provide a public test/sandbox environment as of 2025.
