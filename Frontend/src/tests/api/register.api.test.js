import { describe, expect, test, vi } from 'vitest';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('../../config/env.js', () => ({ default: { useMocks: false } }));
vi.mock('../../api/httpClient.js', () => ({ default: { post } }));

import { authApi } from '../../api/auth.api.js';

describe('authApi.register', () => {
  test('sends the registration contract without confirmation or UI-only fields', async () => {
    const form = {
      email: 'ana@example.com',
      password: 'strong-pass-123',
      confirmation: 'strong-pass-123',
      fullName: 'Ana Vargas',
      organization: 'Café Central',
      taxId: '',
      terms: true,
      privacy: true,
      ai: false,
      monthlyReport: true,
    };

    await authApi.register(form);

    expect(post).toHaveBeenCalledWith('/auth/register', {
      email: 'ana@example.com',
      password: 'strong-pass-123',
      fullName: 'Ana Vargas',
      organization: 'Café Central',
      taxId: '',
      termsAccepted: true,
      privacyAccepted: true,
      aiRecommendations: false,
      monthlyReport: true,
    });
  });
});
