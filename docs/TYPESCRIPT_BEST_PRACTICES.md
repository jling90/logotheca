# TypeScript Best Practices for Logotheca

This document outlines TypeScript best practices used in the Logotheca codebase to maintain type safety and code quality.

---

## Table of Contents

1. [Never Use Non-Null Assertions (`!`)](#never-use-non-null-assertions)
2. [Use Zod for Runtime Validation](#use-zod-for-runtime-validation)
3. [Prefer Type Guards Over Type Assertions](#prefer-type-guards-over-type-assertions)
4. [Array Access Safety](#array-access-safety)
5. [Optional Chaining vs Nullish Coalescing](#optional-chaining-vs-nullish-coalescing)

---

## Never Use Non-Null Assertions (`!`)

### ❌ Bad Practice

```typescript
// DON'T DO THIS - Bypasses TypeScript's type safety
const parts = jwt.split('.');
const header = parts[0]!; // Non-null assertion
const payload = parts[1]!; // What if split returned fewer parts?
const signature = parts[2]!; // This could crash at runtime!
```

```typescript
// DON'T DO THIS - Assumes array index exists
function processByte(bytes: Uint8Array, index: number) {
  const byte = bytes[index]!; // Could be undefined!
  return byte * 2;
}
```

### ✅ Good Practice - Use Zod Validation

```typescript
import { z } from 'zod';

// Define schema for JWT structure
const JwtPartsSchema = z.tuple([
  z.string().min(1), // header
  z.string().min(1), // payload
  z.string().min(1), // signature
]);

// Safe parsing with validation
function parseJwt(jwt: string) {
  const parts = jwt.split('.');
  const [header, payload, signature] = JwtPartsSchema.parse(parts);
  // TypeScript knows these are strings, runtime validated!
  return { header, payload, signature };
}
```

### ✅ Good Practice - Manual Validation

```typescript
// For performance-critical paths, use manual checks
function processByte(bytes: Uint8Array, index: number) {
  const byte = bytes[index];
  if (byte === undefined) {
    throw new Error(`Invalid byte at index ${index}`);
  }
  return byte * 2; // TypeScript knows byte is number
}
```

### Real Example from Codebase

**Before (with `!`):**
```typescript
// tests/unit/lib/atproto/crypto.test.ts
const parts = proof.split('.');
const headerB64 = parts[0]!; // ❌ Unsafe
const payloadB64 = parts[1]!; // ❌ Unsafe
const signatureB64 = parts[2]!; // ❌ Unsafe
```

**After (with Zod):**
```typescript
// tests/unit/lib/atproto/crypto.test.ts
import { z } from 'zod';

const JwtPartsSchema = z.tuple([
  z.string().min(1),
  z.string().min(1),
  z.string().min(1),
]);

function parseJwtParts(jwt: string) {
  const parts = jwt.split('.');
  return JwtPartsSchema.parse(parts); // ✅ Validated!
}

const [headerB64, payloadB64, signatureB64] = parseJwtParts(proof);
// All parts are guaranteed to exist and be non-empty strings
```

---

## Use Zod for Runtime Validation

TypeScript only provides compile-time type checking. For runtime safety (especially when dealing with external data), always use Zod.

### ❌ Bad Practice

```typescript
interface User {
  did: string;
  handle: string;
  email?: string;
}

async function getUser(id: string): Promise<User> {
  const response = await fetch(`/api/users/${id}`);
  const data = await response.json();
  return data as User; // ❌ Type assertion - no runtime validation!
}
```

### ✅ Good Practice

```typescript
import { z } from 'zod';

const UserSchema = z.object({
  did: z.string(),
  handle: z.string(),
  email: z.string().email().optional(),
});

type User = z.infer<typeof UserSchema>;

async function getUser(id: string): Promise<User> {
  const response = await fetch(`/api/users/${id}`);
  const data = await response.json();
  return UserSchema.parse(data); // ✅ Runtime validation!
}
```

### Zod Best Practices

```typescript
// 1. Define schemas for all external data
const TokenResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_in: z.number().positive(),
  token_type: z.literal('Bearer'),
});

// 2. Use .safeParse() for better error handling
const result = TokenResponseSchema.safeParse(data);
if (!result.success) {
  console.error('Validation failed:', result.error);
  throw new Error('Invalid token response');
}
const tokens = result.data;

// 3. Infer types from schemas (single source of truth)
type TokenResponse = z.infer<typeof TokenResponseSchema>;

// 4. Transform data during validation
const DateSchema = z.string().transform((str) => new Date(str));

const SessionSchema = z.object({
  expiresAt: DateSchema, // Automatically converts string to Date
  did: z.string(),
});
```

---

## Prefer Type Guards Over Type Assertions

### ❌ Bad Practice

```typescript
function processValue(value: unknown) {
  // Type assertion - no runtime check!
  const str = value as string;
  return str.toUpperCase(); // Could crash if value isn't a string
}
```

### ✅ Good Practice

```typescript
// Type guard - runtime check + type narrowing
function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function processValue(value: unknown) {
  if (!isString(value)) {
    throw new Error('Expected string');
  }
  return value.toUpperCase(); // TypeScript knows it's a string
}

// Or use Zod for complex types
const StringSchema = z.string();

function processValue(value: unknown) {
  const str = StringSchema.parse(value);
  return str.toUpperCase();
}
```

---

## Array Access Safety

### ❌ Bad Practice

```typescript
const items = ['a', 'b', 'c'];
const first = items[0]!; // ❌ What if array is empty?
const last = items[items.length - 1]!; // ❌ Unsafe
```

### ✅ Good Practice

```typescript
// Option 1: Validate before access
function getFirst<T>(items: T[]): T {
  if (items.length === 0) {
    throw new Error('Array is empty');
  }
  const first = items[0];
  if (first === undefined) {
    throw new Error('Unexpected undefined value');
  }
  return first;
}

// Option 2: Use optional return type
function getFirstSafe<T>(items: T[]): T | undefined {
  return items[0]; // Explicit about possibility of undefined
}

// Option 3: Use Zod for structured data
const NonEmptyArraySchema = z.array(z.string()).min(1);

function processItems(items: unknown) {
  const validated = NonEmptyArraySchema.parse(items);
  const first = validated[0]; // Guaranteed to exist
  return first;
}
```

### Array Destructuring

```typescript
// ❌ Bad - assumes exact length
const [a, b, c] = arr; // What if arr has < 3 elements?

// ✅ Good - validate structure
const ThreeItemSchema = z.tuple([
  z.string(),
  z.string(),
  z.string(),
]);

const [a, b, c] = ThreeItemSchema.parse(arr);

// ✅ Good - handle optional elements
const [a, b, c = 'default'] = arr; // Provide defaults
```

---

## Optional Chaining vs Nullish Coalescing

### Optional Chaining (`?.`)

Use when you want to safely access nested properties that might not exist.

```typescript
// ❌ Bad
const name = user.profile!.name; // Crashes if profile is undefined

// ✅ Good
const name = user.profile?.name; // Returns undefined if profile doesn't exist
```

### Nullish Coalescing (`??`)

Use to provide default values for `null` or `undefined`.

```typescript
// ❌ Bad - also treats 0, false, '' as falsy
const port = config.port || 3000;

// ✅ Good - only treats null/undefined as nullish
const port = config.port ?? 3000;
```

### Combined Usage

```typescript
interface User {
  profile?: {
    settings?: {
      theme?: string;
    };
  };
}

// ❌ Bad
const theme = user.profile!.settings!.theme || 'light';

// ✅ Good
const theme = user.profile?.settings?.theme ?? 'light';
```

---

## Why These Practices Matter

### Type Safety Benefits

1. **Catch Errors at Compile Time**: TypeScript can warn about potential issues
2. **Runtime Safety**: Zod validation catches issues TypeScript can't
3. **Better Refactoring**: Confident code changes with type checking
4. **Self-Documenting Code**: Types serve as inline documentation

### Real-World Impact

```typescript
// Before: Runtime crash in production
function getHeader(jwt: string) {
  return jwt.split('.')[0]!; // Crashed when JWT was malformed
}

// After: Caught early with clear error message
function getHeader(jwt: string) {
  const JwtSchema = z.string().regex(/^[\w-]+\.[\w-]+\.[\w-]+$/);
  const validated = JwtSchema.parse(jwt);
  const [header] = validated.split('.');
  if (!header) {
    throw new Error('Invalid JWT structure');
  }
  return header;
}
```

---

## Checklist for Code Review

When reviewing TypeScript code, check for:

- [ ] No non-null assertions (`!`) used
- [ ] External data validated with Zod
- [ ] Array access is safe (bounds checking or validation)
- [ ] Type assertions (`as`) are justified or replaced with guards
- [ ] Optional chaining (`?.`) used for potentially undefined properties
- [ ] Nullish coalescing (`??`) used instead of `||` where appropriate
- [ ] Error messages are helpful for debugging
- [ ] Types are inferred from Zod schemas when possible

---

## Tools and Configuration

### Enable Strict TypeScript

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true, // Makes array access return T | undefined
    "strictNullChecks": true,
    "strictFunctionTypes": true
  }
}
```

### ESLint Rules

```json
// .eslintrc.json
{
  "rules": {
    "@typescript-eslint/no-non-null-assertion": "error",
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/no-unsafe-assignment": "error"
  }
}
```

---

## Further Reading

- [Zod Documentation](https://zod.dev/)
- [TypeScript Handbook - Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
- [TypeScript Handbook - Type Guards](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates)
- [Why you shouldn't use `!`](https://www.totaltypescript.com/books/total-typescript-essentials/essential-types-and-annotations#the-non-null-assertion-operator)
