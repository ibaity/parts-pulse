import { catalogCodeKey, codeIncludes } from '@/lib/analysisUtils';

// Exact part first ("D0064730", "IMM0064730" and "64730" are the same part); with `partial`, then a code containing it.
export function findMasterItem(masterItems, code, { partial = false } = {}) {
  const key = catalogCodeKey(code);
  if (!key) return null;
  return masterItems.find(i => catalogCodeKey(i.mediserv_item_code) === key || catalogCodeKey(i.manufacturer_item_code) === key)
    || (partial ? masterItems.find(i => codeIncludes(i.mediserv_item_code, code) || codeIncludes(i.manufacturer_item_code, code)) : null)
    || null;
}

const INTEGER = /^\d{1,3}(?:,\d{3})+$|^\d+$/;
const toInteger = (value) => {
  const t = String(value ?? '').trim();
  return INTEGER.test(t) ? parseInt(t.replace(/,/g, ''), 10) : NaN;
};

// One line -> { code, quantity } or null. The code runs up to its first part with a digit, so "IMM 0064730"
// and "D IMMU 0071190" stay whole; the quantity is the last field when it is a whole number (default 1);
// anything in between (a description) is ignored.
function readLine(line) {
  const cells = /[\t;]/.test(line) ? line.split(/[\t;]+/)
    : line.includes(',') ? line.split(',')
      : line.split(/\s{2,}/);
  const tokens = cells.length > 1 ? null : line.split(/\s+/);
  const parts = (tokens || cells).map(c => c.trim()).filter(Boolean);
  if (parts.length === 0) return null;

  let codeEnd = -1;
  if (tokens) {
    codeEnd = parts.findIndex(t => /\d/.test(t));
  } else if (/\d/.test(parts[0])) {
    codeEnd = 0;
  }
  if (codeEnd < 0) return null;
  const code = parts.slice(0, codeEnd + 1).join(' ').toUpperCase();
  if (!catalogCodeKey(code)) return null;
  const last = parts.length - 1 > codeEnd ? toInteger(parts[parts.length - 1]) : NaN;
  return { code, quantity: last > 0 ? last : 1 };
}

// One part per line, as copied from Excel or an email: "code<tab>qty", "code, qty", "code qty" or just "code".
// The same part twice is added up. `skipped` counts non-blank lines with no part code (e.g. a header row).
export function readPastedList(text) {
  const byKey = new Map();
  let skipped = 0;
  for (const raw of (text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const entry = readLine(line);
    if (!entry) { skipped += 1; continue; }
    const key = catalogCodeKey(entry.code);
    const seen = byKey.get(key);
    if (seen) seen.quantity += entry.quantity;
    else byKey.set(key, entry);
  }
  return { entries: [...byKey.values()], skipped };
}

export const parsePastedList = (text) => readPastedList(text).entries;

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
