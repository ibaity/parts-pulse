import { test, expect } from 'vitest';
import { isShort, suggestedQuantity, monthlyConsumption } from '@/lib/orderQuantity';
import { catalogCodeKey } from '@/lib/analysisUtils';

test('stock equal to minimum is short', () => expect(isShort(5, 5)).toBe(true));
test('minimum 0 is never short', () => expect(isShort(0, 0)).toBe(false));
test('above minimum is not short', () => expect(isShort(6, 5)).toBe(false));
test('consumption covers 12 months', () => expect(suggestedQuantity({ current: 5, minimum: 5, monthly: 0.5, coverMonths: 12 })).toBe(6));
test('rounds up', () => expect(suggestedQuantity({ current: 0, minimum: 5, monthly: 2.1 })).toBe(31));
test('no history, below minimum', () => expect(suggestedQuantity({ current: 3, minimum: 5, monthly: null })).toBe(2));
test('no history, at minimum', () => expect(suggestedQuantity({ current: 5, minimum: 5, monthly: null })).toBe(5));
test('negative stock', () => expect(suggestedQuantity({ current: -2, minimum: 3, monthly: 1 })).toBe(17));
test('never below zero', () => expect(suggestedQuantity({ current: 50, minimum: 5, monthly: 1 })).toBe(0));

const run = (date, items) => ({ run: { created_date: date }, items });
const item = (code, stock) => ({ item_code: code, current_stock: stock, status: 'low', warehouse_breakdown: {} });

test('monthlyConsumption: drop of 6 over ~3 months is about 2 a month; single-run part absent', () => {
  const m = monthlyConsumption([
    run('2026-01-01T00:00:00Z', [item('D0064730', 10)]),
    run('2026-04-02T00:00:00Z', [item('IMM0064730', 4), item('D0011111', 3)]),
  ]);
  expect(m.get(catalogCodeKey('D0064730'))).toBeCloseTo(2, 0);
  expect(m.has(catalogCodeKey('D0011111'))).toBe(false);
});
test('monthlyConsumption: a part with no drop uses 0 a month', () => {
  const m = monthlyConsumption([run('2026-01-01T00:00:00Z', [item('D1', 5)]), run('2026-03-01T00:00:00Z', [item('D1', 7)])]);
  expect(m.get(catalogCodeKey('D1'))).toBe(0);
});
test('monthlyConsumption: empty history returns empty Map', () => expect(monthlyConsumption([]).size).toBe(0));

test('history shorter than 28 days gives no monthly use (falls back to the minimum)', () => {
  const m = monthlyConsumption([run('2026-05-01T00:00:00Z', [item('D1', 10)]), run('2026-05-01T06:00:00Z', [item('D1', 7)])]);
  expect(m.has(catalogCodeKey('D1'))).toBe(false);
});
