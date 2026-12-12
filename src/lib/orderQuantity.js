import { catalogCodeKey } from '@/lib/analysisUtils';
import { computePeriods } from '@/lib/consumptionFromRuns';

const DAY = 86400000;
const DAYS_PER_MONTH = 30.44;
// Reports closer together than this say too little about monthly use (one bad day would look like a year's worth).
const MIN_HISTORY_DAYS = 28;

// A part needs ordering once its stock is at or below its minimum. A minimum of 0 means "do not stock".
export function isShort(current, minimum) {
  const min = Number(minimum) || 0;
  return min > 0 && (Number(current) || 0) <= min;
}

// Enough to cover `coverMonths` of use and still keep the minimum on the shelf.
// Without usage history: refill up to the minimum, or one full minimum when stock sits exactly on it.
export function suggestedQuantity({ current, minimum, monthly, coverMonths = 12 }) {
  const stock = Number(current) || 0;
  const min = Number(minimum) || 0;
  if (monthly === null || monthly === undefined) {
    return stock === min ? min : Math.max(min - stock, 0);
  }
  return Math.max(Math.ceil(Number(monthly) * coverMonths + min - stock - 1e-9), 0);
}

// Average monthly use per part key from consecutive analysis runs (a stock drop between two reports is use;
// a rise is a delivery and counts as 0). A part gets a value only when it appears in at least two runs
// that are at least 28 days apart.
export function monthlyConsumption(runsWithItems) {
  const result = new Map();
  if (!runsWithItems || runsWithItems.length < 2) return result;
  const { periods } = computePeriods(runsWithItems);

  const time = (r) => new Date(r.run.created_date).getTime();
  const sorted = [...runsWithItems].sort((a, b) => time(a) - time(b));
  const seen = new Map(); // part key -> { first, last, count }
  for (const r of sorted) {
    const keys = new Set(r.items.filter(i => i.status !== 'unknown').map(i => catalogCodeKey(i.item_code)).filter(Boolean));
    for (const key of keys) {
      const s = seen.get(key) || { first: time(r), last: time(r), count: 0 };
      s.last = time(r);
      s.count += 1;
      seen.set(key, s);
    }
  }

  const used = new Map();
  for (const p of periods) {
    for (const [key, part] of p.parts) used.set(key, (used.get(key) || 0) + part.qty);
  }

  for (const [key, s] of seen) {
    if (s.count < 2) continue;
    const days = (s.last - s.first) / DAY;
    if (days < MIN_HISTORY_DAYS) continue;
    const months = days / DAYS_PER_MONTH;
    result.set(key, Math.round(((used.get(key) || 0) / months) * 10) / 10);
  }
  return result;
}
