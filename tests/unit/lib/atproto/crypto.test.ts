import { describe, it, expect } from 'vitest';
import { z } from 'zod';

import {
  base64UrlEncode,
  base64UrlDecode,
  generateCodeVerifier,
  generateCodeChallenge,
  generateDPoPKeyPair,
  exportPublicKeyJWK,
  exportPrivateKey,
  importPrivateKey,
  createDPoPProof,
} from '@/lib/atproto/crypto';

// Zod schemas for JWT parsing in tests
const jwtHeaderSchema = z.object({
  alg: z.string(),
  typ: z.string(),
  jwk: z.object({
    kty: z.string(),
    crv: z.string(),
    x: z.string(),
    y: z.string(),
  }),
});

const jwtPayloadSchema = z.object({
  htm: z.string(),
  htu: z.string(),
  iat: z.number(),
  jti: z.string(),
  nonce: z.string().optional(),
});

// Zod schema for JWT structure validation
const JwtPartsSchema = z.tuple([
  z.string().min(1), // header
  z.string().min(1), // payload
  z.string().min(1), // signature
]);

// Helper to safely parse JWT parts
function parseJwtParts(jwt: string) {
  const parts = jwt.split('.');
  return JwtPartsSchema.parse(parts);
}

describe('base64url encoding/decoding', () => {
  it('should encode ArrayBuffer to base64url string', () => {
    const data = new TextEncoder().encode('hello world');
    const encoded = base64UrlEncode(data.buffer);

    // Should not contain padding
    expect(encoded).not.toContain('=');
    // Should be URL-safe (no + or /)
    expect(encoded).not.toContain('+');
    expect(encoded).not.toContain('/');
    // Should contain URL-safe characters
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('should decode base64url string to ArrayBuffer', () => {
    const original = 'hello world';
    const data = new TextEncoder().encode(original);
    const encoded = base64UrlEncode(data.buffer);
    const decoded = base64UrlDecode(encoded);
    const result = new TextDecoder().decode(decoded);

    expect(result).toBe(original);
  });

  it('should handle round-trip encoding/decoding', () => {
    const testCases = [
      'test',
      'hello world',
      'AT Protocol OAuth',
      'special chars: !@#$%^&*()',
      '', // empty string
    ];

    for (const testCase of testCases) {
      const data = new TextEncoder().encode(testCase);
      const encoded = base64UrlEncode(data.buffer);
      const decoded = base64UrlDecode(encoded);
      const result = new TextDecoder().decode(decoded);

      expect(result).toBe(testCase);
    }
  });
});

describe('PKCE - generateCodeVerifier', () => {
  it('should generate a 128-character string', () => {
    const verifier = generateCodeVerifier();
    expect(verifier).toHaveLength(128);
  });

  it('should only contain base64url characters', () => {
    const verifier = generateCodeVerifier();
    // base64url character set: A-Z, a-z, 0-9, -, _
    expect(verifier).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('should generate different verifiers each time', () => {
    const verifier1 = generateCodeVerifier();
    const verifier2 = generateCodeVerifier();
    const verifier3 = generateCodeVerifier();

    expect(verifier1).not.toBe(verifier2);
    expect(verifier2).not.toBe(verifier3);
    expect(verifier1).not.toBe(verifier3);
  });

  it('should generate cryptographically random values', () => {
    // Generate multiple verifiers and ensure they're all different
    const verifiers = new Set();
    for (let i = 0; i < 10; i++) {
      verifiers.add(generateCodeVerifier());
    }

    // All 10 should be unique
    expect(verifiers.size).toBe(10);
  });
});

describe('PKCE - generateCodeChallenge', () => {
  it('should generate a 43-character challenge', async () => {
    const verifier = generateCodeVerifier();
    const challenge = await generateCodeChallenge(verifier);

    // SHA-256 hash is 32 bytes = 43 characters in base64url (without padding)
    expect(challenge).toHaveLength(43);
  });

  it('should only contain base64url characters', async () => {
    const verifier = generateCodeVerifier();
    const challenge = await generateCodeChallenge(verifier);

    expect(challenge).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('should be deterministic - same verifier produces same challenge', async () => {
    const verifier = 'test-verifier-1234567890abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_.~test-verifier-extra-padding-xyz';

    const challenge1 = await generateCodeChallenge(verifier);
    const challenge2 = await generateCodeChallenge(verifier);
    const challenge3 = await generateCodeChallenge(verifier);

    expect(challenge1).toBe(challenge2);
    expect(challenge2).toBe(challenge3);
  });

  it('should generate different challenges for different verifiers', async () => {
    const verifier1 = generateCodeVerifier();
    const verifier2 = generateCodeVerifier();

    const challenge1 = await generateCodeChallenge(verifier1);
    const challenge2 = await generateCodeChallenge(verifier2);

    expect(challenge1).not.toBe(challenge2);
  });

  it('should generate valid S256 challenge', async () => {
    // Test against a known verifier/challenge pair
    // This can be verified using an online SHA-256 calculator
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    const expectedChallenge = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

    const challenge = await generateCodeChallenge(verifier);
    expect(challenge).toBe(expectedChallenge);
  });
});

describe('DPoP - generateDPoPKeyPair', () => {
  it('should generate an ES256 key pair', async () => {
    const keyPair = await generateDPoPKeyPair();

    expect(keyPair).toHaveProperty('publicKey');
    expect(keyPair).toHaveProperty('privateKey');
    expect(keyPair.publicKey).toBeInstanceOf(CryptoKey);
    expect(keyPair.privateKey).toBeInstanceOf(CryptoKey);
  });

  it('should generate keys with correct algorithm', async () => {
    const keyPair = await generateDPoPKeyPair();

    // Check public key algorithm
    const publicKeyAlgorithm = keyPair.publicKey.algorithm as EcKeyAlgorithm;
    expect(publicKeyAlgorithm.name).toBe('ECDSA');
    expect(publicKeyAlgorithm.namedCurve).toBe('P-256');

    // Check private key algorithm
    const privateKeyAlgorithm = keyPair.privateKey.algorithm as EcKeyAlgorithm;
    expect(privateKeyAlgorithm.name).toBe('ECDSA');
    expect(privateKeyAlgorithm.namedCurve).toBe('P-256');
  });

  it('should generate different key pairs each time', async () => {
    const keyPair1 = await generateDPoPKeyPair();
    const keyPair2 = await generateDPoPKeyPair();

    // Export to compare
    const jwk1 = await exportPublicKeyJWK(keyPair1.publicKey);
    const jwk2 = await exportPublicKeyJWK(keyPair2.publicKey);

    // Keys should be different (different x and y coordinates)
    expect(jwk1.x).not.toBe(jwk2.x);
    expect(jwk1.y).not.toBe(jwk2.y);
  });
});

describe('DPoP - exportPublicKeyJWK', () => {
  it('should export public key as JWK with correct fields', async () => {
    const keyPair = await generateDPoPKeyPair();
    const jwk = await exportPublicKeyJWK(keyPair.publicKey);

    // Required JWK fields for EC keys
    expect(jwk).toHaveProperty('kty', 'EC');
    expect(jwk).toHaveProperty('crv', 'P-256');
    expect(jwk).toHaveProperty('x');
    expect(jwk).toHaveProperty('y');

    // x and y should be base64url-encoded coordinates
    expect(typeof jwk.x).toBe('string');
    expect(typeof jwk.y).toBe('string');
    expect(jwk.x!.length).toBeGreaterThan(0);
    expect(jwk.y!.length).toBeGreaterThan(0);
  });

  it('should export JWK without private key material', async () => {
    const keyPair = await generateDPoPKeyPair();
    const jwk = await exportPublicKeyJWK(keyPair.publicKey);

    // Should NOT have private key field
    expect(jwk).not.toHaveProperty('d');
  });
});

describe('DPoP - exportPrivateKey and importPrivateKey', () => {
  it('should export private key as ArrayBuffer', async () => {
    const keyPair = await generateDPoPKeyPair();
    const exported = await exportPrivateKey(keyPair.privateKey);

    expect(exported).toBeInstanceOf(ArrayBuffer);
    expect(exported.byteLength).toBeGreaterThan(0);
  });

  it('should support round-trip export/import of private key', async () => {
    const keyPair = await generateDPoPKeyPair();

    // Export
    const exported = await exportPrivateKey(keyPair.privateKey);

    // Import
    const imported = await importPrivateKey(exported);

    // Verify imported key has correct algorithm
    const algorithm = imported.algorithm as EcKeyAlgorithm;
    expect(algorithm.name).toBe('ECDSA');
    expect(algorithm.namedCurve).toBe('P-256');

    // Verify key can be used for signing (test will be in proof generation)
    expect(imported.type).toBe('private');
    expect(imported.usages).toContain('sign');
  });

  it('should maintain key functionality after round-trip', async () => {
    const keyPair = await generateDPoPKeyPair();

    // Export and re-import
    const exported = await exportPrivateKey(keyPair.privateKey);
    const imported = await importPrivateKey(exported);

    // Sign test data with both keys and compare
    const testData = new TextEncoder().encode('test data');

    const signature1 = await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      keyPair.privateKey,
      testData
    );

    const signature2 = await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      imported,
      testData
    );

    // Signatures should be valid (both should verify with the public key)
    const valid1 = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      keyPair.publicKey,
      signature1,
      testData
    );

    const valid2 = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      keyPair.publicKey,
      signature2,
      testData
    );

    expect(valid1).toBe(true);
    expect(valid2).toBe(true);
  });
});

describe('DPoP - createDPoPProof', () => {
  it('should create a valid JWT with 3 parts', async () => {
    const keyPair = await generateDPoPKeyPair();
    const jwk = await exportPublicKeyJWK(keyPair.publicKey);

    const proof = await createDPoPProof({
      privateKey: keyPair.privateKey,
      publicKeyJWK: jwk,
      htm: 'POST',
      htu: 'https://bsky.social/oauth/token',
    });

    // JWT should have 3 parts: header.payload.signature
    const [header, payload, signature] = parseJwtParts(proof);
    expect(header.length).toBeGreaterThan(0);
    expect(payload.length).toBeGreaterThan(0);
    expect(signature.length).toBeGreaterThan(0);
  });

  it('should have correct header with ES256 algorithm', async () => {
    const keyPair = await generateDPoPKeyPair();
    const jwk = await exportPublicKeyJWK(keyPair.publicKey);

    const proof = await createDPoPProof({
      privateKey: keyPair.privateKey,
      publicKeyJWK: jwk,
      htm: 'POST',
      htu: 'https://bsky.social/oauth/token',
    });

    // Decode header (first part)
    const [headerB64] = parseJwtParts(proof);
    const headerJson = new TextDecoder().decode(base64UrlDecode(headerB64));
    const header = jwtHeaderSchema.parse(JSON.parse(headerJson));

    expect(header).toHaveProperty('alg', 'ES256');
    expect(header).toHaveProperty('typ', 'dpop+jwt');
    expect(header).toHaveProperty('jwk');

    // JWK in header should match public key
    expect(header.jwk).toHaveProperty('kty', 'EC');
    expect(header.jwk).toHaveProperty('crv', 'P-256');
    expect(header.jwk).toHaveProperty('x', jwk.x);
    expect(header.jwk).toHaveProperty('y', jwk.y);
  });

  it('should have correct payload with required fields', async () => {
    const keyPair = await generateDPoPKeyPair();
    const jwk = await exportPublicKeyJWK(keyPair.publicKey);

    const htm = 'POST';
    const htu = 'https://bsky.social/oauth/token';

    const proof = await createDPoPProof({
      privateKey: keyPair.privateKey,
      publicKeyJWK: jwk,
      htm,
      htu,
    });

    // Decode payload (second part)
    const [, payloadB64] = parseJwtParts(proof);
    const payloadJson = new TextDecoder().decode(base64UrlDecode(payloadB64));
    const payload = jwtPayloadSchema.parse(JSON.parse(payloadJson));

    expect(payload).toHaveProperty('htm', htm);
    expect(payload).toHaveProperty('htu', htu);
    expect(payload).toHaveProperty('iat');
    expect(payload).toHaveProperty('jti');

    // iat should be a recent timestamp (within last 10 seconds)
    const now = Math.floor(Date.now() / 1000);
    expect(payload.iat).toBeGreaterThanOrEqual(now - 10);
    expect(payload.iat).toBeLessThanOrEqual(now);

    // jti should be a non-empty string
    expect(typeof payload.jti).toBe('string');
    expect(payload.jti.length).toBeGreaterThan(0);
  });

  it('should include nonce in payload if provided', async () => {
    const keyPair = await generateDPoPKeyPair();
    const jwk = await exportPublicKeyJWK(keyPair.publicKey);

    const nonce = 'test-nonce-12345';

    const proof = await createDPoPProof({
      privateKey: keyPair.privateKey,
      publicKeyJWK: jwk,
      htm: 'POST',
      htu: 'https://bsky.social/oauth/token',
      nonce,
    });

    // Decode payload
    const [, payloadB64] = parseJwtParts(proof);
    const payloadJson = new TextDecoder().decode(base64UrlDecode(payloadB64));
    const payload = jwtPayloadSchema.parse(JSON.parse(payloadJson));

    expect(payload).toHaveProperty('nonce', nonce);
  });

  it('should generate unique jti for each proof', async () => {
    const keyPair = await generateDPoPKeyPair();
    const jwk = await exportPublicKeyJWK(keyPair.publicKey);

    const proof1 = await createDPoPProof({
      privateKey: keyPair.privateKey,
      publicKeyJWK: jwk,
      htm: 'POST',
      htu: 'https://bsky.social/oauth/token',
    });

    const proof2 = await createDPoPProof({
      privateKey: keyPair.privateKey,
      publicKeyJWK: jwk,
      htm: 'POST',
      htu: 'https://bsky.social/oauth/token',
    });

    // Decode payloads
    const [, payload1B64] = parseJwtParts(proof1);
    const [, payload2B64] = parseJwtParts(proof2);
    const payload1Json = new TextDecoder().decode(base64UrlDecode(payload1B64));
    const payload2Json = new TextDecoder().decode(base64UrlDecode(payload2B64));

    const payload1 = jwtPayloadSchema.parse(JSON.parse(payload1Json));
    const payload2 = jwtPayloadSchema.parse(JSON.parse(payload2Json));

    // jtis should be different
    expect(payload1.jti).not.toBe(payload2.jti);
  });

  it('should create a valid signature that can be verified', async () => {
    const keyPair = await generateDPoPKeyPair();
    const jwk = await exportPublicKeyJWK(keyPair.publicKey);

    const proof = await createDPoPProof({
      privateKey: keyPair.privateKey,
      publicKeyJWK: jwk,
      htm: 'POST',
      htu: 'https://bsky.social/oauth/token',
    });

    // Parse JWT
    const [headerB64, payloadB64, signatureB64] = parseJwtParts(proof);

    // The signed data is header.payload
    const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);

    // Decode signature
    const signature = base64UrlDecode(signatureB64);

    // Verify signature with public key
    const valid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      keyPair.publicKey,
      signature,
      signedData
    );

    expect(valid).toBe(true);
  });

  it('should fail verification with wrong private key', async () => {
    const keyPair1 = await generateDPoPKeyPair();
    const keyPair2 = await generateDPoPKeyPair();
    const jwk1 = await exportPublicKeyJWK(keyPair1.publicKey);

    // Create proof with keyPair1 but try to verify with keyPair2
    const proof = await createDPoPProof({
      privateKey: keyPair1.privateKey,
      publicKeyJWK: jwk1,
      htm: 'POST',
      htu: 'https://bsky.social/oauth/token',
    });

    // Parse JWT
    const [headerB64, payloadB64, signatureB64] = parseJwtParts(proof);
    const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signature = base64UrlDecode(signatureB64);

    // Try to verify with wrong public key
    const valid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      keyPair2.publicKey, // Wrong key!
      signature,
      signedData
    );

    expect(valid).toBe(false);
  });
});
