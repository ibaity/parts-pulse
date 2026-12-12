import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Search, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const rank = (warehouse, query) => {
  const code = (warehouse.code || '').trim().toLowerCase();
  const name = (warehouse.name || '').trim().toLowerCase();
  if (code === query) return 0;
  if (code.startsWith(query)) return 1;
  if (name.startsWith(query)) return 2;
  return 3;
};

export default function WarehousePicker({ warehouses, value, onChange }) {
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const selected = warehouses.find((item) => item.id === value) || null;

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    return warehouses
      .filter(
        (item) =>
          !term ||
          (item.code || '').toLowerCase().includes(term) ||
          (item.name || '').toLowerCase().includes(term)
      )
      .sort((a, b) => rank(a, term) - rank(b, term));
  }, [warehouses, query]);

  const handleQueryChange = (raw) => {
    setQuery(raw);
    setHighlight(0);
    const term = raw.trim().toLowerCase();
    if (!term) return;
    const exact = warehouses.find((item) => (item.code || '').trim().toLowerCase() === term);
    if (exact) {
      onChange(exact.id);
      setQuery('');
    }
  };

  const pick = (warehouse) => {
    onChange(warehouse.id);
    setQuery('');
    setHighlight(0);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlight((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlight((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (results[highlight]) {
        onChange(results[highlight].id);
        setQuery('');
        setHighlight(0);
      }
    } else if (event.key === 'Escape') {
      setQuery('');
    }
  };

  return (
    <div className="space-y-2">
      {selected && (
        <div className="flex items-center gap-2 rounded-xl border border-primary bg-primary/5 p-2.5">
          <span className="rounded-lg bg-primary/10 text-primary text-[11px] font-semibold px-2 py-1 tabular-nums">
            {selected.code || '—'}
          </span>
          <span className="flex-1 text-sm font-medium truncate">{selected.name}</span>
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-muted-foreground hover:text-foreground shrink-0"
            aria-label="إلغاء الاختيار"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 right-3" />
        <Input
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="اكتب رقم المستودع أو اسمه…"
          autoComplete="off"
          className="h-10 pr-9 rounded-xl"
        />
      </div>

      {results.length === 0 ? (
        <p className="text-xs text-muted-foreground rounded-lg border border-dashed p-4 text-center">
          لا يوجد مستودع بهذا الرقم أو الاسم.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto">
            {results.map((warehouse, index) => {
              const isSelected = warehouse.id === value;
              const isHighlighted = query.trim().length > 0 && index === highlight;
              return (
                <button
                  key={warehouse.id}
                  type="button"
                  onClick={() => {
                    onChange(warehouse.id);
                    setQuery('');
                    setHighlight(0);
                  }}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border p-2.5 text-right transition-colors',
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : isHighlighted
                        ? 'border-accent bg-muted/60'
                        : 'hover:bg-muted/50'
                  )}
                >
                  <span
                    className={cn(
                      'rounded-lg text-[11px] font-semibold px-2 py-1 tabular-nums shrink-0',
                      isSelected ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {warehouse.code || '—'}
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-medium truncate text-right">{warehouse.name}</span>
                  {isSelected && <Check className="w-4 h-4 text-primary shrink-0" />}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-muted-foreground">
            اكتب رقم المستودع ثم Enter لاختياره، أو استخدم الأسهم للتنقل.
          </p>
        </>
      )}
    </div>
  );
}