'use client';

import { useState } from 'react';
import { generateAuthUrl } from '@/lib/atproto/auth';

export function LoginForm() {
  const [handle, setHandle] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      // Validate handle format
      if (!handle || handle.trim().length === 0) {
        throw new Error('Please enter your handle or DID');
      }

      // Generate a random state for CSRF protection
      const state = crypto.randomUUID();

      // Store state in sessionStorage for validation after callback
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('oauth_state', state);
        sessionStorage.setItem('oauth_handle', handle);
      }

      // Generate OAuth URL and redirect
      const authUrl = generateAuthUrl(state);
      window.location.href = authUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label
          htmlFor="handle"
          className="mb-2 block text-sm font-medium text-stone-700 dark:text-stone-300"
        >
          AT Protocol Handle or DID
        </label>
        <input
          id="handle"
          type="text"
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder="alice.bsky.social"
          className="w-full rounded border border-stone-300 bg-white px-4 py-3 text-stone-900 placeholder:text-stone-400 focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100 dark:placeholder:text-stone-500"
          disabled={isLoading}
          autoComplete="username"
          autoFocus
        />
        <p className="mt-2 text-xs text-stone-500 dark:text-stone-500">
          Enter your Bluesky handle or AT Protocol identifier
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-200">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="brand-button-primary w-full py-3 text-base font-medium disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isLoading ? (
          <span className="flex items-center justify-center">
            <svg
              className="mr-2 h-4 w-4 animate-spin"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            Connecting...
          </span>
        ) : (
          'Sign in with AT Protocol'
        )}
      </button>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-stone-200 dark:border-stone-700" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-white px-2 text-stone-500 dark:bg-stone-800 dark:text-stone-500">
            Powered by AT Protocol
          </span>
        </div>
      </div>
    </form>
  );
}
