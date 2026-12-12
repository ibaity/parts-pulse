import { test, expect } from 'vitest';
import { catalogCodeKey } from '@/lib/analysisUtils';

test('part key ignores the IMM prefix and leading zeros', () => {
  expect(catalogCodeKey('IMM-0064730')).toBe('64730');
});
