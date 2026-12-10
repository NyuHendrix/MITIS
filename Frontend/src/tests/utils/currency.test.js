import { describe, expect, test } from 'vitest';
import { calculate, convertCurrencyAmount } from '../../utils/currency.js';

describe('currency calculations', () => {
  test('converts between currencies using one shared USD rate table', () => {
    expect(convertCurrencyAmount(100, 'EUR', 'CRC', {
      EUR: 0.9,
      CRC: 450
    })).toBe(50000);
  });

  test('rejects missing rates and invalid amounts instead of returning a fake conversion', () => {
    expect(convertCurrencyAmount(5, 'USD', 'CRC', { USD: 1 })).toBeNull();
    expect(convertCurrencyAmount(-5, 'USD', 'CRC', { USD: 1, CRC: 500 })).toBeNull();
  });

  test('calculates basic operations without evaluating arbitrary expressions', () => {
    expect(calculate('10', '*', '2')).toBe(20);
    expect(() => calculate('10', '/', '0')).toThrow('No es posible dividir entre cero.');
  });
});
