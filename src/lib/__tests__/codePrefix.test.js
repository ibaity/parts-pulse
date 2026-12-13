import { describe, it, expect } from 'vitest';
import { catalogCodeKey, catalogCodesInText } from '@/lib/analysisUtils';

describe('catalogCodeKey', () => {
  it.each(['0064799', 'D0064799', 'D-0064799', 'IMMU0064799', 'D IMMU 0064799', 'T0064799', 'E0064799', 'DIMMUT0064799', 'd imm u t 0064799', '64799'])(
    '%s -> 64799', (c) => expect(catalogCodeKey(c)).toBe('64799'));
  it('keeps real alphanumeric codes distinct', () => {
    expect(catalogCodeKey('AB-123')).toBe('ab123');
  });
});

describe('catalogCodesInText', () => {
  it('finds prefixed numbers in text', () => {
    expect(catalogCodesInText('E0064799 Wash Pump')).toContain('64799');
  });
});

import { findMasterDuplicates } from '@/lib/dedupe';
describe('findMasterDuplicates (Werfen)', () => {
  it('merges D-prefixed Mediserv code with a bare manufacturer number', () => {
    const items = [
      { id: 1, mediserv_item_code: 'D0064799', manufacturer_item_code: '' },
      { id: 2, mediserv_item_code: '', manufacturer_item_code: '0064799' },
      { id: 3, mediserv_item_code: 'IMMU0064799', manufacturer_item_code: 'Werfen' },
      { id: 4, mediserv_item_code: 'D0011111', manufacturer_item_code: 'Werfen' },
    ];
    const { groups } = findMasterDuplicates(items);
    expect(groups).toHaveLength(1);
    expect(groups[0].map(g => g.id).sort()).toEqual([1, 2, 3]);
  });
});
