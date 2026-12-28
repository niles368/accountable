import { describe, expect, test } from 'vitest';
import { formatUSD, expectedRevenue } from '../src/lib/currency';

describe('formatUSD', () => {
  test('formats whole dollars with two decimals', () => {
    // Why: money must always carry the currency and two decimals, per brand tone.
    expect(formatUSD(123456)).toBe('$1,234.56');
  });

  test('formats zero and negative amounts', () => {
    expect(formatUSD(0)).toBe('$0.00');
    expect(formatUSD(-500)).toBe('-$5.00');
  });

  test('treats null as zero', () => {
    expect(formatUSD(null)).toBe('$0.00');
    expect(formatUSD(undefined)).toBe('$0.00');
  });
});

describe('expectedRevenue', () => {
  test('weights deal value by close probability', () => {
    expect(expectedRevenue(100_000, 50)).toBe(50_000);
    expect(expectedRevenue(100_000, 0)).toBe(0);
    expect(expectedRevenue(100_000, 100)).toBe(100_000);
  });
});
