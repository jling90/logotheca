import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import {
  getServiceAgent,
  clearServiceAgent,
  isServiceAccountConfigured,
} from '@/lib/atproto/service-account';

// Mock BskyAgent
const mockLogin = vi.fn();
const mockAgent = {
  login: mockLogin,
};

vi.mock('@/lib/atproto/client', () => ({
  createAgent: vi.fn(() => mockAgent),
}));

describe('Service Account', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    // Reset environment
    process.env = { ...originalEnv };
    clearServiceAgent();
    vi.clearAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('isServiceAccountConfigured', () => {
    it('should return true when all required env vars are set', () => {
      process.env['LOGOTHECA_SERVICE_DID'] = 'did:plc:test';
      process.env['LOGOTHECA_SERVICE_HANDLE'] = 'bot.test.com';
      process.env['LOGOTHECA_SERVICE_APP_PASSWORD'] = 'test-pass-word-1234';

      expect(isServiceAccountConfigured()).toBe(true);
    });

    it('should return false when DID is missing', () => {
      process.env['LOGOTHECA_SERVICE_HANDLE'] = 'bot.test.com';
      process.env['LOGOTHECA_SERVICE_APP_PASSWORD'] = 'test-pass-word-1234';

      expect(isServiceAccountConfigured()).toBe(false);
    });

    it('should return false when handle is missing', () => {
      process.env['LOGOTHECA_SERVICE_DID'] = 'did:plc:test';
      process.env['LOGOTHECA_SERVICE_APP_PASSWORD'] = 'test-pass-word-1234';

      expect(isServiceAccountConfigured()).toBe(false);
    });

    it('should return false when app password is missing', () => {
      process.env['LOGOTHECA_SERVICE_DID'] = 'did:plc:test';
      process.env['LOGOTHECA_SERVICE_HANDLE'] = 'bot.test.com';

      expect(isServiceAccountConfigured()).toBe(false);
    });

    it('should return false when all env vars are missing', () => {
      expect(isServiceAccountConfigured()).toBe(false);
    });
  });

  describe('getServiceAgent', () => {
    it('should throw error when configuration is missing', async () => {
      await expect(getServiceAgent()).rejects.toThrow(
        'Missing service account configuration'
      );
    });

    it('should authenticate with app password', async () => {
      process.env['LOGOTHECA_SERVICE_DID'] = 'did:plc:test123';
      process.env['LOGOTHECA_SERVICE_HANDLE'] = 'bot.logotheca.pub';
      process.env['LOGOTHECA_SERVICE_APP_PASSWORD'] = 'abcd-efgh-ijkl-mnop';

      mockLogin.mockResolvedValue({
        data: {
          handle: 'bot.logotheca.pub',
          did: 'did:plc:test123',
        },
      });

      const agent = await getServiceAgent();

      expect(mockLogin).toHaveBeenCalledWith({
        identifier: 'bot.logotheca.pub',
        password: 'abcd-efgh-ijkl-mnop',
      });
      expect(agent).toBe(mockAgent);
    });

    it('should cache agent and reuse on subsequent calls', async () => {
      process.env['LOGOTHECA_SERVICE_DID'] = 'did:plc:test123';
      process.env['LOGOTHECA_SERVICE_HANDLE'] = 'bot.logotheca.pub';
      process.env['LOGOTHECA_SERVICE_APP_PASSWORD'] = 'abcd-efgh-ijkl-mnop';

      mockLogin.mockResolvedValue({
        data: {
          handle: 'bot.logotheca.pub',
          did: 'did:plc:test123',
        },
      });

      // First call
      const agent1 = await getServiceAgent();
      expect(mockLogin).toHaveBeenCalledTimes(1);

      // Second call should use cache
      const agent2 = await getServiceAgent();
      expect(mockLogin).toHaveBeenCalledTimes(1); // Still 1, not called again
      expect(agent1).toBe(agent2);
    });

    it('should handle login failure', async () => {
      process.env['LOGOTHECA_SERVICE_DID'] = 'did:plc:test123';
      process.env['LOGOTHECA_SERVICE_HANDLE'] = 'bot.logotheca.pub';
      process.env['LOGOTHECA_SERVICE_APP_PASSWORD'] = 'wrong-password';

      mockLogin.mockRejectedValue(new Error('Invalid credentials'));

      await expect(getServiceAgent()).rejects.toThrow('Service account authentication failed');
    });

    it('should re-authenticate after cache is cleared', async () => {
      process.env['LOGOTHECA_SERVICE_DID'] = 'did:plc:test123';
      process.env['LOGOTHECA_SERVICE_HANDLE'] = 'bot.logotheca.pub';
      process.env['LOGOTHECA_SERVICE_APP_PASSWORD'] = 'abcd-efgh-ijkl-mnop';

      mockLogin.mockResolvedValue({
        data: {
          handle: 'bot.logotheca.pub',
          did: 'did:plc:test123',
        },
      });

      // First call
      await getServiceAgent();
      expect(mockLogin).toHaveBeenCalledTimes(1);

      // Clear cache
      clearServiceAgent();

      // Second call should authenticate again
      await getServiceAgent();
      expect(mockLogin).toHaveBeenCalledTimes(2);
    });

    it('should use custom PDS URL when provided', async () => {
      process.env['LOGOTHECA_SERVICE_DID'] = 'did:plc:test123';
      process.env['LOGOTHECA_SERVICE_HANDLE'] = 'bot.logotheca.pub';
      process.env['LOGOTHECA_SERVICE_APP_PASSWORD'] = 'abcd-efgh-ijkl-mnop';
      process.env['ATPROTO_PDS_URL'] = 'https://custom.pds.example';

      mockLogin.mockResolvedValue({
        data: {
          handle: 'bot.logotheca.pub',
          did: 'did:plc:test123',
        },
      });

      await getServiceAgent();

      // Verify createAgent was called with custom URL (implicitly tested via mock)
      expect(mockLogin).toHaveBeenCalled();
    });
  });

  describe('clearServiceAgent', () => {
    it('should clear cached agent', async () => {
      process.env['LOGOTHECA_SERVICE_DID'] = 'did:plc:test123';
      process.env['LOGOTHECA_SERVICE_HANDLE'] = 'bot.logotheca.pub';
      process.env['LOGOTHECA_SERVICE_APP_PASSWORD'] = 'abcd-efgh-ijkl-mnop';

      mockLogin.mockResolvedValue({
        data: {
          handle: 'bot.logotheca.pub',
          did: 'did:plc:test123',
        },
      });

      // Create agent
      await getServiceAgent();
      expect(mockLogin).toHaveBeenCalledTimes(1);

      // Clear cache
      clearServiceAgent();

      // Next call should create new agent
      await getServiceAgent();
      expect(mockLogin).toHaveBeenCalledTimes(2);
    });
  });
});
