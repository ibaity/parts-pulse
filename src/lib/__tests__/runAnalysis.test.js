import { test, expect } from 'vitest';
import { runAnalysis, catalogCodeKey } from '@/lib/analysisUtils';

const wh = [{ name: 'WH1', code: 'WH1', enabled: true }];
const master = (code, min) => ({ id: code, mediserv_item_code: code, description: 'Part', minimum_stock: min, unit_price: 10 });

test('part at its minimum is listed as low with consumption quantity', () => {
  const { results } = runAnalysis([{ item_code: 'D0062211', warehouse: 'WH1', quantity: 4 }], [master('D0062211', 4)], wh,
    { monthlyByKey: new Map([[catalogCodeKey('D0062211'), 0.5]]), coverMonths: 12 });
  expect(results[0]).toMatchObject({ status: 'low', recommended_quantity: 6, monthly_consumption: 0.5 });
});
test('part without history at its minimum suggests the minimum', () => {
  const { results } = runAnalysis([{ item_code: 'D0062211', warehouse: 'WH1', quantity: 4 }], [master('D0062211', 4)], wh);
  expect(results[0]).toMatchObject({ status: 'low', recommended_quantity: 4, monthly_consumption: null });
});
test('master item with minimum 0 absent from report is not listed', () => {
  const { results } = runAnalysis([], [master('D0062211', 0)], wh);
  expect(results).toHaveLength(0);
});
test('report stock 0 with minimum 0 is sufficient', () => {
  const { results } = runAnalysis([{ item_code: 'D0062211', warehouse: 'WH1', quantity: 0 }], [master('D0062211', 0)], wh);
  expect(results[0].status).toBe('sufficient');
});
