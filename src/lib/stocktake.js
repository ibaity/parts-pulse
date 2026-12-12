import { base44 } from '@/api/base44Client';
import { fetchAll } from '@/lib/fetchAll';
import { catalogCodeKey } from '@/lib/analysisUtils';

// Counts of the last approved stocktake of this warehouse, so a new count can show its differences.
export async function loadPreviousCounts(warehouseId, excludeSessionId) {
  const sessions = await base44.entities.StocktakeSession.filter(
    { warehouse_id: warehouseId, status: 'approved' },
    '-session_date',
    10
  );
  const previous = sessions.find((s) => s.id !== excludeSessionId);
  if (!previous) return { session: null, counts: new Map() };
  const items = await fetchAll(base44.entities.StocktakeItem, { session_id: previous.id });
  const counts = new Map();
  for (const item of items) counts.set(catalogCodeKey(item.item_code), Number(item.quantity) || 0);
  return { session: previous, counts };
}

export function previousOf(code, previousCounts) {
  return previousCounts.get(catalogCodeKey(code)) || 0;
}

// Totals shown on the session and stored on it when it is approved.
export function summarize(items, unknownCount) {
  const totalQuantity = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const variance = items.filter(
    (item) => (Number(item.quantity) || 0) !== (Number(item.previous_quantity) || 0)
  ).length;
  return {
    total_items: items.length,
    total_quantity: totalQuantity,
    variance_count: variance,
    unknown_count: unknownCount || 0,
  };
}