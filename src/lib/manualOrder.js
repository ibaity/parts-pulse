import { catalogCodeKey, codeIncludes } from '@/lib/analysisUtils';

// Exact part first ("D0064730", "IMM0064730" and "64730" are the same part); with `partial`, then a code containing it.
export function findMasterItem(masterItems, code, { partial = false } = {}) {
  const key = catalogCodeKey(code);
  if (!key) return null;
  return masterItems.find(i => catalogCodeKey(i.mediserv_item_code) === key || catalogCodeKey(i.manufacturer_item_code) === key)
    || (partial ? masterItems.find(i => codeIncludes(i.mediserv_item_code, code) || codeIncludes(i.manufacturer_item_code, code)) : null)
    || null;
}

const toQuantity = (value) => {
  const n = parseInt(String(value ?? '').trim(), 10);
  return n > 0 ? n : 1;
};

// One part per line, as copied from Excel or an email: "code<tab>qty", "code, qty", "code qty" or just "code".
// Blank lines and header rows (no digit in the code) are skipped; the same part twice is added up.
export function parsePastedList(text) {
  const byKey = new Map();
  for (const raw of (text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const fields = /[\t,;]/.test(line) ? line.split(/[\t,;]+/) : line.split(/\s+/);
    const code = (fields[0] || '').trim().toUpperCase();
    if (!/\d/.test(code)) continue;
    const key = catalogCodeKey(code);
    if (!key) continue;
    const quantity = toQuantity(fields[1]);
    const seen = byKey.get(key);
    if (seen) seen.quantity += quantity;
    else byKey.set(key, { code, quantity });
  }
  return [...byKey.values()];
}

// What to save for a list of {code, quantity}: a part already on the manual list gets its quantity raised,
// a master part is created with its description and price, an unknown code is created bare and reported.
export function planAdds(entries, masterItems, manualItems, vendorId) {
  const creates = [];
  const updates = [];
  const notFound = [];
  const onList = new Map(manualItems.map(m => [catalogCodeKey(m.item_code), { id: m.id, quantity: Number(m.quantity) || 0 }]));
  const created = new Map();
  for (const { code, quantity } of entries) {
    const key = catalogCodeKey(code);
    if (!key) continue;
    const existing = onList.get(key);
    if (existing) {
      existing.quantity += quantity;
      const update = updates.find(u => u.id === existing.id);
      if (update) update.quantity = existing.quantity;
      else updates.push({ id: existing.id, quantity: existing.quantity });
      continue;
    }
    if (created.has(key)) { created.get(key).quantity += quantity; continue; }
    const item = findMasterItem(masterItems, code);
    const upper = code.trim().toUpperCase();
    const create = item
      ? { vendor_id: vendorId, item_code: item.mediserv_item_code || item.manufacturer_item_code || upper, description: item.description || '', quantity, unit_price: Number(item.unit_price) || 0 }
      : { vendor_id: vendorId, item_code: upper, description: '', quantity, unit_price: 0 };
    if (!item) notFound.push(upper);
    created.set(key, create);
    creates.push(create);
  }
  return { creates, updates, notFound };
}
