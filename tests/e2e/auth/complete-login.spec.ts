/**
 * Complete OAuth Login Flow E2E Test
 *
 * Tests the full authentication flow from login form to authenticated session.
 *
 * REQUIREMENTS:
 * - Real Bluesky test account
 * - Environment variables: TEST_USER_HANDLE, TEST_USER_PASSWORD
 * - Database running (for OAuth state storage)
 *
 * SETUP:
 * 1. Create test account at https://bsky.app/signup
 * 2. Add to .env.test.local:
 *    TEST_USER_HANDLE=your-test-account.bsky.social
 *    TEST_USER_PASSWORD=your-secure-password
 * 3. Run: bun run test:e2e tests/e2e/auth/complete-login.spec.ts
 */

import { test, expect } from '@playwright/test';

// Test configuration
const TEST_HANDLE = process.env['TEST_USER_HANDLE'];
const TEST_PASSWORD = process.env['TEST_USER_PASSWORD'];

// Skip these tests if credentials aren't available
const skipWithoutCredentials = !TEST_HANDLE || !TEST_PASSWORD;

if (skipWithoutCredentials) {
  console.warn(`
    ⚠️  Skipping complete OAuth flow tests - credentials not provided

    To run these tests:
    1. Create a test account at https://bsky.app/signup
    2. Set environment variables:
       export TEST_USER_HANDLE=your-test-account.bsky.social
       export TEST_USER_PASSWORD=your-secure-password
    3. Run: bun run test:e2e tests/e2e/auth/complete-login.spec.ts

    See docs/TESTING_AUTH.md for detailed setup instructions.
  `);
}

test.describe.serial('Complete OAuth Login Flow', () => {
  test.skip(
    skipWithoutCredentials,
    'Test credentials not available. See console warning above.'
  );

  test('should complete full OAuth login and create session', async ({ page, context }) => {
    // Step 1: Navigate to login page
    console.log('📍 Step 1: Navigating to login page...');
    await page.goto('/');
    await expect(page).toHaveTitle(/Logotheca/);
    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();

    // Step 2: Fill in handle and initiate OAuth flow
    console.log('📍 Step 2: Initiating OAuth flow...');
    const handleInput = page.getByPlaceholder(/alice.bsky.social/i);
    await handleInput.fill(TEST_HANDLE!);

    const signInButton = page.getByRole('button', { name: /sign in/i });
    await signInButton.click();

    // Step 3: Wait for redirect to Bluesky OAuth authorization page
    console.log('📍 Step 3: Waiting for OAuth redirect...');
    await page.waitForURL(/https:\/\/bsky\.social\/oauth\/authorize.*/, {
      timeout: 10000,
    });

    // Verify OAuth parameters are present
    const oauthUrl = new URL(page.url());
    console.log('✅ OAuth URL:', oauthUrl.origin + oauthUrl.pathname);

    expect(oauthUrl.origin).toBe('https://bsky.social');
    expect(oauthUrl.pathname).toBe('/oauth/authorize');
    expect(oauthUrl.searchParams.get('response_type')).toBe('code');
    expect(oauthUrl.searchParams.get('scope')).toBe('atproto');
    expect(oauthUrl.searchParams.get('code_challenge')).toBeTruthy();
    expect(oauthUrl.searchParams.get('code_challenge_method')).toBe('S256');
    expect(oauthUrl.searchParams.get('state')).toMatch(/^[0-9a-f-]{36}$/); // UUID

    // Step 4: Wait for Bluesky login form to load
    console.log('📍 Step 4: Filling Bluesky login form...');

    // Wait for login form elements (Bluesky's OAuth page structure)
    // Note: These selectors may need updating if Bluesky changes their OAuth UI
    try {
      await page.waitForSelector('input[type="text"], input[name="identifier"]', {
        timeout: 10000,
      });
    } catch (error) {
      console.error('❌ Failed to find login form. Page content:');
      console.error(await page.content());
      throw error;
    }

    // Find and fill identifier field (handle or email)
    const identifierInput = page.locator('input[type="text"], input[name="identifier"]').first();
    await identifierInput.fill(TEST_HANDLE!);

    // Find and fill password field
    const passwordInput = page.locator('input[type="password"]').first();
    await passwordInput.fill(TEST_PASSWORD!);

    // Step 5: Submit login form
    console.log('📍 Step 5: Submitting login...');
    const submitButton = page.locator('button[type="submit"]').first();
    await submitButton.click();

    // Step 6: Handle authorization consent (if appears)
    console.log('📍 Step 6: Checking for consent screen...');
    try {
      // Look for "Authorize" or "Allow" button
      const authorizeButton = await page.waitForSelector(
        'button:has-text("Authorize"), button:has-text("Allow"), button:has-text("Continue")',
        { timeout: 5000 }
      );
      console.log('✅ Consent screen found, authorizing...');
      await authorizeButton.click();
    } catch {
      console.log('ℹ️  No consent screen (already authorized or not required)');
    }

    // Step 7: Wait for redirect back to our callback
    console.log('📍 Step 7: Waiting for callback redirect...');
    await page.waitForURL(/\/auth\/callback\?code=.*/, {
      timeout: 15000,
    });

    const callbackUrl = new URL(page.url());
    console.log('✅ Callback URL received:', callbackUrl.pathname + callbackUrl.search);

    // Verify callback parameters
    expect(callbackUrl.pathname).toBe('/auth/callback');
    expect(callbackUrl.searchParams.get('code')).toBeTruthy();
    expect(callbackUrl.searchParams.get('state')).toBeTruthy();

    // Step 8: Wait for token exchange and final redirect
    console.log('📍 Step 8: Waiting for token exchange...');

    // After successful OAuth, should redirect to profile or dashboard
    await page.waitForURL(/\/(profile|dashboard)/, {
      timeout: 15000,
    });

    console.log('✅ Successfully redirected to:', page.url());

    // Step 9: Verify user is logged in
    console.log('📍 Step 9: Verifying authenticated session...');

    // Should see user handle somewhere on the page
    const handlePart = TEST_HANDLE?.split('.')[0] || '';
    await expect(page.getByText(new RegExp(handlePart, 'i'))).toBeVisible({
      timeout: 5000,
    });

    // Step 10: Verify session cookie was set
    console.log('📍 Step 10: Verifying session cookie...');
    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');

    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);
    expect(sessionCookie?.secure).toBe(true);
    expect(sessionCookie?.sameSite).toBe('Lax');

    console.log('✅ Session cookie verified:', {
      name: sessionCookie?.name,
      httpOnly: sessionCookie?.httpOnly,
      secure: sessionCookie?.secure,
      sameSite: sessionCookie?.sameSite,
    });

    console.log('🎉 Complete OAuth flow test passed!');
  });

  test('should maintain session after page reload', async ({ page }) => {
    console.log('📍 Testing session persistence...');

    // Navigate to profile page
    await page.goto('/profile');

    // Should not redirect to login (session persists)
    await expect(page).toHaveURL(/\/(profile|dashboard)/);

    // Should see user content
    const handlePartReload = TEST_HANDLE?.split('.')[0] || '';
    await expect(page.getByText(new RegExp(handlePartReload, 'i'))).toBeVisible();

    console.log('✅ Session persisted after reload');
  });

  test('should allow user to log out', async ({ page, context }) => {
    console.log('📍 Testing logout...');

    await page.goto('/profile');

    // Find logout button (adjust selector based on your UI)
    const logoutButton = page.getByRole('button', { name: /log out|sign out/i });
    await logoutButton.click();

    // Should redirect to login page
    await expect(page).toHaveURL('/');

    // Session cookie should be cleared
    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');
    expect(sessionCookie).toBeUndefined();

    console.log('✅ Successfully logged out');
  });
});

test.describe('OAuth Error Handling', () => {
  test.skip(skipWithoutCredentials, 'Test credentials not available');

  test('should handle invalid credentials gracefully', async ({ page }) => {
    console.log('📍 Testing invalid credentials...');

    await page.goto('/');

    const handleInput = page.getByPlaceholder(/alice.bsky.social/i);
    await handleInput.fill(TEST_HANDLE!);

    const signInButton = page.getByRole('button', { name: /sign in/i });
    await signInButton.click();

    // Wait for OAuth page
    await page.waitForURL(/https:\/\/bsky\.social\/oauth\/authorize.*/);

    // Enter WRONG password
    const identifierInput = page.locator('input[type="text"]').first();
    await identifierInput.fill(TEST_HANDLE!);

    const passwordInput = page.locator('input[type="password"]').first();
    await passwordInput.fill('wrong-password-12345');

    const submitButton = page.locator('button[type="submit"]').first();
    await submitButton.click();

    // Should show error message on Bluesky's OAuth page
    await expect(page.getByText(/invalid|incorrect|wrong/i)).toBeVisible({ timeout: 5000 });

    console.log('✅ Invalid credentials handled correctly');
  });

  test('should handle user cancellation', async ({ page }) => {
    console.log('📍 Testing user cancellation...');

    await page.goto('/');

    const handleInput = page.getByPlaceholder(/alice.bsky.social/i);
    await handleInput.fill(TEST_HANDLE!);

    const signInButton = page.getByRole('button', { name: /sign in/i });
    await signInButton.click();

    // Wait for OAuth page
    await page.waitForURL(/https:\/\/bsky\.social\/oauth\/authorize.*/);

    // User clicks back or closes window
    await page.goBack();

    // Should be back on login page
    await expect(page).toHaveURL('/');

    console.log('✅ User cancellation handled correctly');
  });
});
