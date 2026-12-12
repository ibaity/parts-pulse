import { test, expect } from 'vitest';
import { buildOrderSheet } from '@/lib/orderSheet';

const row = (id, code, status, stock, min, qty, extra = {}) => ({
  id, item_code: code, description: code, status, current_stock: stock, minimum_stock: min,
  recommended_quantity: qty, unit_price: 10, monthly_consumption: 1, warehouse_breakdown: { WH1: { quantity: stock, enabled: true } }, ...extra,
});
const results = [
  row('a', 'D0000001', 'critical', 0, 5, 17),
  row('b', 'D0000002', 'low', 3, 5, 14),
  row('c', 'D0000003', 'low', 1, 5, 16),
  row('d', 'D0000004', 'sufficient', 9, 5, 0),
  row('e', 'D0000005', 'unknown', 2, 0, 0),
];

test('short rows are grouped by status and sorted by how empty they are', () => {
  const s = buildOrderSheet(results, []);
  expect(s.outOfStock.map(r => r.id)).toEqual(['a']);
  expect(s.atMinimum.map(r => r.id)).toEqual(['c', 'b']);
  expect(s.added).toEqual([]);
});

test('a manual part on a short row merges into it', () => {
  const s = buildOrderSheet(results, [{ id: 'm1', item_code: 'IMM0000002', quantity: 2, unit_price: 10 }]);
  const b = s.atMinimum.find(r => r.id === 'b');
  expect(b).toMatchObject({ base_quantity: 14, added_quantity: 2, quantity: 16, manual_ids: ['m1'] });
  expect(s.added).toHaveLength(0);
});

test('a manual part with enough stock is listed under added with its stock', () => {
  const s = buildOrderSheet(results, [{ id: 'm2', item_code: 'D0000004', quantity: 3, unit_price: 7 }]);
  expect(s.added[0]).toMatchObject({ source: 'manual', manual_id: 'm2', current_stock: 9, minimum_stock: 5, quantity: 3 });
});

test('a manual part not in the report has no stock', () => {
  const s = buildOrderSheet(results, [{ id: 'm3', item_code: 'D0099999', quantity: 1, unit_price: 0 }]);
  expect(s.added[0]).toMatchObject({ current_stock: null, minimum_stock: null });
});

test('left-out rows are not in the total or the part count', () => {
  const withExcluded = results.map(r => (r.id === 'a' ? { ...r, excluded: true } : r));
  const s = buildOrderSheet(withExcluded, [{ id: 'm2', item_code: 'D0000004', quantity: 3, unit_price: 7 }]);
  expect(s.leftOut.map(r => r.id)).toEqual(['a']);
  expect(s.included.map(r => r.key)).toEqual(['c', 'b', 'manual-m2']);
  expect(s.partCount).toBe(3);
  expect(s.total).toBe(16 * 10 + 14 * 10 + 3 * 7);
});

test('an analysis row absent from the report is flagged missing', () => {
  const s = buildOrderSheet([row('x', 'D0000009', 'critical', 0, 2, 2, { warehouse_breakdown: {} })], []);
  expect(s.outOfStock[0].missing).toBe(true);
});

import { quantityChange } from '@/lib/orderSheet';
test('quantity on a merged row below what you added is refused', () =>
  expect(quantityChange({ source: 'analysis', id: 'b', added_quantity: 5 }, 3)).toEqual({ error: 'This part includes 5 you added. Remove those first (open the row) to order fewer.' }));
test('quantity on a merged row saves the report part of it', () =>
  expect(quantityChange({ source: 'analysis', id: 'b', added_quantity: 5 }, 12)).toEqual({ source: 'analysis', id: 'b', quantity: 7 }));
test('a manual row keeps at least 1', () =>
  expect(quantityChange({ source: 'manual', manual_id: 'm1', added_quantity: 2 }, 0)).toEqual({ source: 'manual', manual_id: 'm1', quantity: 1 }));
