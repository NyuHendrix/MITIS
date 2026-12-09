import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const auth = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  getSession: vi.fn()
}));

vi.mock('../../services/supabaseAuth.js', () => ({
  clearSupabaseOAuthSession: vi.fn(),
  getSupabaseClient: () => ({ auth })
}));
vi.mock('../../api/auth.api.js', () => ({
  authApi: { googleLogin: vi.fn() }
}));

import GoogleAuthCallbackPage from '../../pages/public/GoogleAuthCallbackPage.jsx';

describe('GoogleAuthCallbackPage', () => {
  beforeEach(() => {
    auth.exchangeCodeForSession.mockReset();
    auth.getSession.mockReset();
    window.history.replaceState({}, '', '/auth/callback?code=oauth-code');
  });

  test('exchanges the PKCE code and shows Supabase errors instead of hiding them', async () => {
    auth.exchangeCodeForSession.mockResolvedValue({
      error: new Error('Invalid OAuth callback: code verifier not found')
    });

    render(
      <MemoryRouter initialEntries={['/auth/callback?code=oauth-code']}>
        <GoogleAuthCallbackPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(auth.exchangeCodeForSession).toHaveBeenCalledWith('oauth-code');
    });
    expect(await screen.findByText('Invalid OAuth callback: code verifier not found')).toBeInTheDocument();
    expect(auth.getSession).not.toHaveBeenCalled();
  });

  test('shows OAuth errors returned in the URL fragment', async () => {
    window.history.replaceState({}, '', '/auth/callback#error=access_denied&error_description=Google%20denied%20access');

    render(
      <MemoryRouter initialEntries={['/auth/callback']}>
        <GoogleAuthCallbackPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Google denied access')).toBeInTheDocument();
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });
});
