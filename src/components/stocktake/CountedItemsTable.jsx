import { useMemo, useState } from 'react';
import CountedItemRow from '@/components/stocktake/CountedItemRow';

export default function CountedItemsTable({ items, onStep, onRemove }) {
  const [search, setSearch] = useState('');

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = term
      ? items.filter(
          (item) =>
            (item.item_code || '').toLowerCase().includes(term) ||
            (item.description || '').toLowerCase().includes(term)
        )
      : items;
    return [...list].sort((a, b) => String(a.item_code).localeCompare(String(b.item_code)));
  }, [items, search]);

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center">
        <p className="text-sm font-medium">لم تُسجل أي قطعة بعد</p>
        <p className="text-xs text-muted-foreground mt-1">امسح باركود أو أضف القطعة يدويًا.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="ابحث برقم الصنف أو الوصف"
        className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm"
      />
      <div className="rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="text-right p-2.5 font-medium">الصنف</th>
              <th className="text-center p-2.5 font-medium w-28">الكمية</th>
              <th className="text-center p-2.5 font-medium w-16">الفرق</th>
              <th className="w-9" />
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => (
              <CountedItemRow key={item.id} item={item} onStep={onStep} onRemove={onRemove} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}