# Testing Philosophy

## Core Principle

**Tests are tools for writing correct programs, not checkboxes to tick.**

When you encounter a failing test, it's providing valuable signal about your program. A failing test should be exciting - it's an opportunity to align observed program behavior with the ideal.

## Responding to Failing Tests

When a test fails, there are only two valid responses:

1. **The program behavior is incorrect** → Fix the program
2. **The test expectations are incorrect** → Update the test to reflect the correct behavior

### ❌ Never Do This

- Modify tests just to make them pass
- Ignore or suppress error messages without understanding them
- Filter out "noise" that's actually revealing real issues
- Hack fixes to silence test failures
- Treat tests as obstacles to work around

### ✅ Always Do This

- Investigate WHY the test is failing
- Understand what the failure is revealing about program behavior
- Fix the root cause, not the symptom
- Document findings if the failure reveals a deferred issue
- Celebrate when tests catch real problems

## Real Examples

### Example 1: Favicon 404

**Test output:**
```
Failed to load resource: the server responded with a status of 404 (favicon.ico)
```

**❌ Wrong response:**
```typescript
const criticalErrors = consoleErrors.filter(
  (error) => !error.includes('favicon') // Ignore favicon 404s
);
```

**✅ Right response:**
1. Notice: The favicon is missing
2. Verify: Check if favicon.ico exists in the public directory
3. Document: Add to backlog: "Add favicon.ico to public directory"
4. Keep the test as-is - it's working correctly

### Example 2: Text Mismatch

**Test failure:**
```
Error: element not found: /sign in with your at protocol handle/i
```

**❌ Wrong response:**
```typescript
// Just change the test to match current UI
await expect(page.getByText(/sign in with your at protocol account/i)).toBeVisible();
```

**✅ Right response:**
1. Review: Is "Sign in with your AT Protocol account" the best copy?
2. Consider: Should it be more specific like "Sign in with your handle"?
3. Decide: Either update UI copy or update test expectations based on what's correct
4. Document: If changing test, explain why the new copy is better

### Example 3: Server Action Error

**Test failure:**
```
Error: expect(received).toHaveLength(expected)
Expected length: 0
Received: ["Failed to load resource: the server responded with a status of 400 ()"]
```

**❌ Wrong response:**
```typescript
// Ignore network errors
page.on('pageerror', (error) => {
  // Only catch JavaScript errors, not network errors
});
```

**✅ Right response:**
1. Investigate: Why is there a 400 error?
2. Check: Is the server action failing? What's the root cause?
3. Fix: Resolve the underlying issue causing the 400
4. Test: Verify the error is gone

## Writing Good Tests

### Tests Should Be

1. **Meaningful** - Test actual program requirements, not implementation details
2. **Clear** - Make it obvious what behavior is being validated
3. **Focused** - Each test should validate one specific behavior
4. **Realistic** - Test how users actually interact with the program
5. **Maintainable** - Easy to understand and update when requirements change

### Tests Should NOT Be

1. **Tokenistic** - Just checking boxes without validating real behavior
2. **Brittle** - Breaking for irrelevant implementation changes
3. **Vague** - Unclear about what's being tested or why
4. **Redundant** - Multiple tests checking the exact same thing
5. **Suppressive** - Hiding errors instead of revealing them

## The Test-Driven Mindset

When writing or modifying tests:

1. **Start with the ideal** - What should the program do?
2. **Write the test first** - Capture the ideal behavior
3. **Watch it fail** - Confirm the test catches the issue
4. **Fix the program** - Make the behavior match the ideal
5. **Watch it pass** - Confirm the program now works correctly

## When Tests Reveal Issues You Can't Fix Now

Sometimes a test reveals a real issue that you can't address immediately. In this case:

1. **Document the issue** - Add it to your backlog or issue tracker
2. **Mark the test appropriately** - Use `test.skip()` with a comment explaining why
3. **Reference the issue** - Link to the ticket/issue in the test comment
4. **Don't delete or modify the test** - Keep it to ensure the issue isn't forgotten

Example:
```typescript
// TODO: Fix favicon 404 - see issue #123
test.skip('should load favicon', async ({ page }) => {
  await page.goto('/');
  const response = await page.waitForResponse(
    response => response.url().includes('favicon.ico')
  );
  expect(response.status()).toBe(200);
});
```

## Remember

**A failing test is not a problem to suppress - it's information to act on.**

Every test failure is an opportunity to:
- Discover bugs before users do
- Improve program behavior
- Clarify requirements
- Enhance user experience

Treat your tests with respect, and they'll help you write better software.
