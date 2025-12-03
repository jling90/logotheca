/**
 * Session management for AT Protocol authentication
 * Handles storing and retrieving user sessions with encryption
 */

import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';

import { db } from '@/lib/db/client';
import { sessionKeys } from '@/lib/db/schema';

import { base64UrlEncode, base64UrlDecode } from './crypto';

/**
 * Session data structure
 */
export interface Session {
  accessJwt: string;
  refreshJwt: string;
  did: string;
  handle: string;
  expiresAt: string;
}

const SESSION_COOKIE_NAME = 'logotheca_session';
const ENCRYPTION_KEY_ID = 'default';

/**
 * Get or create the encryption key for sessions
 */
async function getEncryptionKey(): Promise<CryptoKey> {
  // Try to get existing key from database
  const existingKey = await db
    .select()
    .from(sessionKeys)
    .where(eq(sessionKeys.id, ENCRYPTION_KEY_ID))
    .limit(1);

  let keyData: string;

  if (existingKey.length > 0 && existingKey[0]) {
    keyData = existingKey[0].key;
  } else {
    // Generate new key if doesn't exist
    const rawKey = crypto.getRandomValues(new Uint8Array(32)); // 256 bits
    keyData = base64UrlEncode(rawKey.buffer);

    // Store in database
    await db.insert(sessionKeys).values({
      id: ENCRYPTION_KEY_ID,
      key: keyData,
    });
  }

  // Import key for AES-GCM encryption
  const keyBytes = base64UrlDecode(keyData);
  return await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, [
    'encrypt',
    'decrypt',
  ]);
}

/**
 * Encrypt session data
 */
async function encryptSession(session: Session): Promise<string> {
  const key = await getEncryptionKey();

  // Convert session to JSON string
  const sessionJson = JSON.stringify(session);
  const sessionData = new TextEncoder().encode(sessionJson);

  // Generate random IV (initialization vector)
  const iv = crypto.getRandomValues(new Uint8Array(12)); // 96 bits for GCM

  // Encrypt
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    sessionData
  );

  // Combine IV and encrypted data
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);

  // Base64url encode
  return base64UrlEncode(combined.buffer);
}

/**
 * Decrypt session data
 */
async function decryptSession(encryptedData: string): Promise<Session | null> {
  try {
    const key = await getEncryptionKey();

    // Decode from base64url
    const combined = base64UrlDecode(encryptedData);
    const combinedArray = new Uint8Array(combined);

    // Extract IV and encrypted data
    const iv = combinedArray.slice(0, 12);
    const encrypted = combinedArray.slice(12);

    // Decrypt
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      encrypted
    );

    // Convert to JSON
    const sessionJson = new TextDecoder().decode(decrypted);
    return JSON.parse(sessionJson) as Session;
  } catch (error) {
    console.error('Failed to decrypt session:', error);
    return null;
  }
}

/**
 * Get session from cookies (server-side)
 */
export async function getSessionFromCookies(): Promise<Session | null> {
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

  if (!sessionCookie) {
    return null;
  }

  const session = await decryptSession(sessionCookie.value);

  if (!session) {
    return null;
  }

  // Check if expired
  if (isSessionExpired(session)) {
    await clearSessionFromCookies();
    return null;
  }

  return session;
}

/**
 * Store session in cookies (server-side)
 */
export async function storeSessionInCookies(session: Session): Promise<void> {
  const encrypted = await encryptSession(session);
  const cookieStore = cookies();

  // Calculate expiration (session expiresAt or 7 days, whichever is sooner)
  const sessionExpiry = new Date(session.expiresAt);
  const maxAge = Math.floor((sessionExpiry.getTime() - Date.now()) / 1000);

  cookieStore.set(SESSION_COOKIE_NAME, encrypted, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: Math.min(maxAge, 7 * 24 * 60 * 60), // Max 7 days
    path: '/',
  });
}

/**
 * Clear session from cookies (server-side)
 */
export async function clearSessionFromCookies(): Promise<void> {
  const cookieStore = cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Check if session is expired
 */
export function isSessionExpired(session: Session): boolean {
  const expiresAt = new Date(session.expiresAt);
  const now = new Date();
  return now >= expiresAt;
}

/**
 * Refresh session if needed
 * TODO: Implement session refresh logic
 */
export async function refreshSessionIfNeeded(session: Session): Promise<Session | null> {
  if (!isSessionExpired(session)) {
    return session;
  }

  // TODO: Implement token refresh using refreshJwt
  // TODO: Store new session in cookies
  return null;
}

// TODO: Implement:
// - Session encryption/decryption
// - CSRF protection
// - Session rotation
// - Multi-device session management
