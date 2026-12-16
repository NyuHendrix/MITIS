import { describe, expect, test, vi } from 'vitest';

const createClient = vi.hoisted(() => vi.fn(() => {
  throw new Error('No se debe crear el cliente de Supabase sin configuración.');
}));

vi.mock('@supabase/supabase-js', () => ({ createClient }));
vi.mock('../../config/env.js', () => ({
  default: {
    supabaseUrl: '',
    supabaseAnonKey: ''
  }
}));

import {
  getSupabaseClient,
  subscribeToAuthStateChange,
  unsubscribeFromAuthStateChange
} from '../../services/supabaseAuth.js';

describe('Supabase sin configurar', () => {
  test('getSupabaseClient explica qué variables faltan', () => {
    expect(() => getSupabaseClient()).toThrow('Google no está configurado');
    expect(createClient).not.toHaveBeenCalled();
  });

  test('la suscripción a cambios de sesión no rompe la app y se puede cancelar', () => {
    const callback = vi.fn();
    const unsubscribe = subscribeToAuthStateChange(callback);

    expect(typeof unsubscribe).toBe('function');
    expect(() => unsubscribe()).not.toThrow();
    expect(() => unsubscribeFromAuthStateChange()).not.toThrow();
    expect(callback).not.toHaveBeenCalled();
    expect(createClient).not.toHaveBeenCalled();
  });
});
