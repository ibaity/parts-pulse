import { catalogCodeKey, splitItemCode, isMissingFromReport } from '@/lib/analysisUtils';

// Part key -> analysis row, so a manual part shows the stock the report has for the same part.
function indexByPart(results) {
  const map = new Map();
  for (const r of results) {
    for (const code of [r.item_code, ...splitItemCode(r.item_code)]) {
      const key = catalogCodeKey(code);
      if (key && !map.has(key)) map.set(key, r);
    }
  }
  return map;
}

const fill = (r) => {
  const min = Number(r.minimum_stock) || 0;
  return min > 0 ? (Number(r.current_stock) || 0) / min : 0;
};
const byUrgency = (a, b) => fill(a) - fill(b) || b.quantity - a.quantity;

// The order sheet of the Stock Status tab: short parts grouped by urgency, the user's own parts,
// and what goes into this order (parts left out are not counted).
export function buildOrderSheet(results, manualItems) {
  const short = results
    .filter(r => r.status === 'critical' || r.status === 'low')
    .map(r => ({
      key: r.id,
      source: 'analysis',
      id: r.id,
      item_code: r.item_code,
      description: r.description || '',
      status: r.status,
      current_stock: r.current_stock,
      minimum_stock: r.minimum_stock,
      monthly_consumption: r.monthly_consumption ?? null,
      unit_price: Number(r.unit_price) || 0,
      base_quantity: Number(r.recommended_quantity) || 0,
      added_quantity: 0,
      manual_ids: [],
      excluded: !!r.excluded,
      missing: isMissingFromReport(r),
      warehouse_breakdown: r.warehouse_breakdown || {},
    }));
  const shortByKey = new Map();
  for (const row of short) {
    for (const code of [row.item_code, ...splitItemCode(row.item_code)]) {
      const key = catalogCodeKey(code);
      if (key && !shortByKey.has(key)) shortByKey.set(key, row);
    }
  }

  const byPart = indexByPart(results);
  const added = [];
  for (const m of manualItems) {
    const key = catalogCodeKey(m.item_code);
    const qty = Number(m.quantity) || 0;
    const target = key ? shortByKey.get(key) : null;
    if (target) {
      target.added_quantity += qty;
      target.manual_ids.push(m.id);
      if (!target.unit_price) target.unit_price = Number(m.unit_price) || 0;
      continue;
    }
    const found = key ? byPart.get(key) : null;
    // A part the analysis only assumed as zero (absent from the report) has no stock reading.
    const match = found && found.status !== 'unknown' && !isMissingFromReport(found) ? found : null;
    added.push({
      key: `manual-${m.id}`,
      source: 'manual',
      manual_id: m.id,
      analysis_id: match?.id || null,
      item_code: m.item_code || '',
      description: m.description || match?.description || '',
      current_stock: match ? match.current_stock : null,
      minimum_stock: match ? match.minimum_stock : null,
      monthly_consumption: match?.monthly_consumption ?? null,
      unit_price: Number(m.unit_price) || Number(match?.unit_price) || 0,
      base_quantity: 0,
      added_quantity: qty,
      quantity: qty,
      excluded: false,
      missing: false,
      warehouse_breakdown: match?.warehouse_breakdown || {},
    });
  }
  for (const row of short) row.quantity = row.base_quantity + row.added_quantity;

  const outOfStock = short.filter(r => r.status === 'critical').sort(byUrgency);
  const atMinimum = short.filter(r => r.status === 'low').sort(byUrgency);
  const included = [...outOfStock, ...atMinimum].filter(r => !r.excluded).concat(added);
  const leftOut = [...outOfStock, ...atMinimum].filter(r => r.excluded);
  return {
    outOfStock,
    atMinimum,
    added,
    included,
    leftOut,
    partCount: included.length,
    total: included.reduce((sum, r) => sum + r.quantity * r.unit_price, 0),
  };
}

// What a quantity typed on a sheet row saves. A row from the report that also holds parts you added keeps
// those parts and saves the rest on the report row; it cannot go below what you added.
export function quantityChange(row, quantity) {
  const qty = Math.max(Math.round(Number(quantity) || 0), 0);
  if (row.source === 'manual') return { source: 'manual', manual_id: row.manual_id, quantity: Math.max(qty, 1) };
  const added = Number(row.added_quantity) || 0;
  if (qty < added) return { error: `This part includes ${added} you added. Remove those first (open the row) to order fewer.` };
  return { source: 'analysis', id: row.id, quantity: qty - added };
}
