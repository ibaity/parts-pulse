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
