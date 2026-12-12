import { test, expect } from 'vitest';
import { parsePastedList, readPastedList, planAdds, findMasterItem } from '@/lib/manualOrder';

test('parses tab, comma and spaces; skips header and blanks', () =>
  expect(parsePastedList('Item Code\tQty\r\nD0064730\t4\r\n\r\nIMM0071190, 2\nD0099999')).toEqual([
    { code: 'D0064730', quantity: 4 }, { code: 'IMM0071190', quantity: 2 }, { code: 'D0099999', quantity: 1 }]));
test('same part twice is summed', () =>
  expect(parsePastedList('D0064730 2\nIMM-0064730 3')).toEqual([{ code: 'D0064730', quantity: 5 }]));
test('bad quantity becomes 1', () => expect(parsePastedList('D0064730 abc')[0].quantity).toBe(1));
test('zero or negative quantity becomes 1', () => expect(parsePastedList('D0064730 0\nD0011111 -3').map(e => e.quantity)).toEqual([1, 1]));

const master = [
  { id: 'a', mediserv_item_code: 'D0064730', description: 'Wash station pump', unit_price: 1400 },
  { id: 'b', mediserv_item_code: 'D0071190', description: 'Waste valve', unit_price: 520 },
];

test('findMasterItem matches by part key', () => expect(findMasterItem(master, 'IMM0064730')?.id).toBe('a'));
test('findMasterItem returns null when nothing matches', () => expect(findMasterItem(master, 'D0099999')).toBeNull());

test('planAdds merges into an existing manual row by part key', () => {
  const plan = planAdds([{ code: 'IMM0064730', quantity: 3 }], master, [{ id: 'm1', item_code: 'D0064730', quantity: 2 }], 'v1');
  expect(plan).toEqual({ creates: [], updates: [{ id: 'm1', quantity: 5 }], notFound: [] });
});
test('planAdds creates known parts with master data and unknown codes as bare parts', () => {
  const plan = planAdds([{ code: '71190', quantity: 2 }, { code: 'd0099999', quantity: 1 }], master, [], 'v1');
  expect(plan.creates).toEqual([
    { vendor_id: 'v1', item_code: 'D0071190', description: 'Waste valve', quantity: 2, unit_price: 520 },
    { vendor_id: 'v1', item_code: 'D0099999', description: '', quantity: 1, unit_price: 0 },
  ]);
  expect(plan.notFound).toEqual(['D0099999']);
});

test('codes written with spaces keep their quantity', () =>
  expect(parsePastedList('IMM 0064730 2\nD IMMU 0071190 3')).toEqual([{ code: 'IMM 0064730', quantity: 2 }, { code: 'D IMMU 0071190', quantity: 3 }]));
test('a description between code and quantity is ignored', () =>
  expect(parsePastedList('D0064730  Wash pump  4')).toEqual([{ code: 'D0064730', quantity: 4 }]));
test('thousands separator in a tab-separated quantity', () =>
  expect(parsePastedList('D0011111\t1,000')).toEqual([{ code: 'D0011111', quantity: 1000 }]));
test('readPastedList counts lines it could not read', () =>
  expect(readPastedList('Item Code\tQty\nD0064730\t4\nhello there').skipped).toBe(2));
