/**
 * Cryptographic utilities for AT Protocol OAuth
 * Implements PKCE (Proof Key for Code Exchange) and DPoP (Demonstrating Proof-of-Possession)
 */

/**
 * Base64URL encode an ArrayBuffer
 * Uses URL-safe alphabet and no padding
 */
export function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    const byte = bytes[i];
    if (byte === undefined) {
      throw new Error('Invalid buffer: undefined byte at index ' + i);
    }
    binary += String.fromCharCode(byte);
  }

  // Convert to base64
  const base64 = btoa(binary);

  // Make URL-safe: replace + with -, / with _, and remove padding =
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Base64URL decode a string to ArrayBuffer
 */
export function base64UrlDecode(str: string): ArrayBuffer {
  // Restore standard base64: replace - with +, _ with /
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');

  // Add padding if needed
  const padding = base64.length % 4;
  if (padding) {
    base64 += '='.repeat(4 - padding);
  }

  // Decode base64
  const binary = atob(base64);

  // Convert to ArrayBuffer
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes.buffer;
}

/**
 * Generate a cryptographically random code verifier for PKCE
 * Returns a 128-character base64url-encoded string
 */
export function generateCodeVerifier(): string {
  // Generate 96 random bytes (96 bytes = 128 base64url characters)
  const randomBytes = new Uint8Array(96);
  crypto.getRandomValues(randomBytes);

  return base64UrlEncode(randomBytes.buffer);
}

/**
 * Generate a code challenge from a verifier using S256 method
 * Returns the SHA-256 hash of the verifier, base64url-encoded
 */
export async function generateCodeChallenge(verifier: string): Promise<string> {
  // Convert verifier to bytes
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);

  // Hash with SHA-256
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);

  // Base64url encode the hash
  return base64UrlEncode(hashBuffer);
}

// ============================================================================
// DPoP (Demonstrating Proof-of-Possession) Functions
// ============================================================================

/**
 * Generate an ES256 (P-256) key pair for DPoP
 * Returns a CryptoKeyPair with public and private keys
 */
export async function generateDPoPKeyPair(): Promise<CryptoKeyPair> {
  return await crypto.subtle.generateKey(
    {
      name: 'ECDSA',
      namedCurve: 'P-256',
    },
    true, // extractable
    ['sign', 'verify']
  );
}

/**
 * Export public key as JWK (JSON Web Key)
 * Used in DPoP proof header
 */
export async function exportPublicKeyJWK(publicKey: CryptoKey): Promise<JsonWebKey> {
  return await crypto.subtle.exportKey('jwk', publicKey);
}

/**
 * Export private key as raw bytes for secure storage
 */
export async function exportPrivateKey(privateKey: CryptoKey): Promise<ArrayBuffer> {
  return await crypto.subtle.exportKey('pkcs8', privateKey);
}

/**
 * Import private key from stored bytes
 */
export async function importPrivateKey(keyData: ArrayBuffer): Promise<CryptoKey> {
  return await crypto.subtle.importKey(
    'pkcs8',
    keyData,
    {
      name: 'ECDSA',
      namedCurve: 'P-256',
    },
    true, // extractable
    ['sign']
  );
}

/**
 * Create a DPoP proof JWT
 * Returns a signed JWT string for use in the DPoP header
 */
export async function createDPoPProof(params: {
  privateKey: CryptoKey;
  publicKeyJWK: JsonWebKey;
  htm: string; // HTTP method (GET, POST, etc.)
  htu: string; // HTTP URI (full URL)
  nonce?: string; // Server-provided nonce
}): Promise<string> {
  const { privateKey, publicKeyJWK, htm, htu, nonce } = params;

  // Create JWT header
  const header = {
    alg: 'ES256',
    typ: 'dpop+jwt',
    jwk: publicKeyJWK,
  };

  // Create JWT payload
  const payload: Record<string, string | number> = {
    htm,
    htu,
    iat: Math.floor(Date.now() / 1000), // Current timestamp in seconds
    jti: crypto.randomUUID(), // Unique identifier for this proof
  };

  // Add nonce if provided
  if (nonce) {
    payload['nonce'] = nonce;
  }

  // Encode header and payload as base64url
  const headerJson = JSON.stringify(header);
  const payloadJson = JSON.stringify(payload);

  const headerB64 = base64UrlEncode(new TextEncoder().encode(headerJson).buffer);
  const payloadB64 = base64UrlEncode(new TextEncoder().encode(payloadJson).buffer);

  // Create the data to sign (header.payload)
  const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);

  // Sign with private key using ES256 (ECDSA with SHA-256)
  const signature = await crypto.subtle.sign(
    {
      name: 'ECDSA',
      hash: 'SHA-256',
    },
    privateKey,
    signedData
  );

  // Encode signature as base64url
  const signatureB64 = base64UrlEncode(signature);

  // Return complete JWT: header.payload.signature
  return `${headerB64}.${payloadB64}.${signatureB64}`;
}
