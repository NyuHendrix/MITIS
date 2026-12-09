import { beforeEach, describe, expect, test, vi } from 'vitest';

const signInWithOAuth = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { signInWithOAuth } })
}));
vi.mock('../../config/env.js', () => ({
  default: {
    supabaseUrl: 'https://test.supabase.co',
    supabaseAnonKey: 'test-publishable-key'
  }
}));

import { beginGoogleOAuth } from '../../services/supabaseAuth.js';

describe('beginGoogleOAuth', () => {
  beforeEach(() => {
    signInWithOAuth.mockClear();
  });

  test('redirects to the callback without forcing Google account selection', async () => {
    await beginGoogleOAuth();

    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` }
    });
  });
});
