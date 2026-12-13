import { catalogCodeKey, isPartNumberKey } from '@/lib/analysisUtils';
import { findCatalogPart } from '@/lib/catalogLookup';

const time = (r) => new Date(r.updated_date || r.created_date || 0).getTime();
const newestFirst = (a, b) => time(b) - time(a);

// Codes are compared by part key, so "D0064730", "IMM0064730" and "0064730" are one part.
// Manufacturer codes are often a brand name ("Werfen") shared by many different parts,
// so the mediserv code is the part's identity. A manufacturer code is only used for records
// that have no mediserv code, and only when almost nobody else uses it.
const MAX_SHARED_MANUFACTURER = 2;
const MAX_GROUP_SIZE = 5;

// One key per master record. A numeric part number wins whichever field holds it, so a record with
// Mediserv "D0064799" and another with only manufacturer "0064799" are the same part.
function identityKey(m, usage) {
  const mediserv = catalogCodeKey(m.mediserv_item_code);
  const maker = catalogCodeKey(m.manufacturer_item_code);
  if (isPartNumberKey(mediserv)) return `p:${mediserv}`;
  if (isPartNumberKey(maker) && usage.get(maker) <= MAX_SHARED_MANUFACTURER) return `p:${maker}`;
  if (mediserv) return `m:${mediserv}`;
  if (maker && usage.get(maker) <= MAX_SHARED_MANUFACTURER) return `f:${maker}`;
  return null;
}

export function manufacturerUsage(masterItems) {
  const usage = new Map();
  for (const m of masterItems) {
    const code = catalogCodeKey(m.manufacturer_item_code);
    if (code) usage.set(code, (usage.get(code) || 0) + 1);
  }
  return usage;
}

// Unknown items are saved once per analysis run, so the same code repeats across reports.
// Keep one row per code (the newest) and remember every copy's id.
export function groupUnknownItems(unknownItems, masterItems) {
  const usage = manufacturerUsage(masterItems);
  const masterCodes = new Set();
  for (const m of masterItems) {
    const key = identityKey(m, usage);
    if (key) masterCodes.add(key.slice(2));
  }
  const groups = new Map();
  for (const u of unknownItems) {
    const code = catalogCodeKey(u.item_code);
    if (!code || masterCodes.has(code) || findCatalogPart(u.item_code)) continue;
    if (!groups.has(code)) groups.set(code, []);
    groups.get(code).push(u);
  }
  return [...groups.values()].map(copies => {
    const sorted = [...copies].sort(newestFirst);
    return { ...sorted[0], duplicateIds: sorted.map(c => c.id), reportCount: sorted.length };
  });
}

// Finds master items that are the same part recorded more than once.
// Returns { groups, suspicious }: groups are safe to merge; suspicious groups are too large
// to be a plain duplicate (probably unrelated parts sharing a code) and are never auto-merged.
export function findMasterDuplicates(masterItems) {
  const usage = manufacturerUsage(masterItems);
  const byKey = new Map();
  for (const m of masterItems) {
    const key = identityKey(m, usage);
    if (!key) continue;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(m);
  }
  const groups = [];
  const suspicious = [];
  for (const g of byKey.values()) {
    if (g.length < 2) continue;
    (g.length > MAX_GROUP_SIZE ? suspicious : groups).push([...g].sort(newestFirst));
  }
  return { groups, suspicious };
}

const MERGE_FIELDS = ['mediserv_item_code', 'manufacturer_item_code', 'description', 'category', 'unit', 'master_file_id', 'minimum_stock', 'unit_price'];
const NUMERIC = new Set(['minimum_stock', 'unit_price']);

const isEmpty = (field, value) =>
  value === undefined || value === null || value === '' || (NUMERIC.has(field) && (Number(value) || 0) === 0);

// Newest record wins; its empty fields are filled from older copies (newest first).
export function planMerge(group) {
  const [keep, ...rest] = [...group].sort(newestFirst);
  const changes = {};
  for (const field of MERGE_FIELDS) {
    if (!isEmpty(field, keep[field])) continue;
    const donor = rest.find(r => !isEmpty(field, r[field]));
    if (donor) changes[field] = donor[field];
  }
  return { keepId: keep.id, keep, changes, removeIds: rest.map(r => r.id) };
}