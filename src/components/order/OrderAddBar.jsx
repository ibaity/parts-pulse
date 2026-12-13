import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Plus } from 'lucide-react';
import { catalogCodeKey } from '@/lib/analysisUtils';
import { findMasterItem } from '@/lib/manualOrder';
import Money from '@/components/Money';
import PasteListDialog from '@/components/order/PasteListDialog';

// Adds parts to the order: type a code (live preview) or paste a list. `onOrder(key)` tells whether a part
// is already on the order, so the preview can say its quantity will be added.
export default function OrderAddBar({ masterItems, onOrder, onAddParts, currency, sarRate }) {
  const [code, setCode] = useState('');
  const [qty, setQty] = useState('1');
  const [adding, setAdding] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);

  const trimmed = code.trim();
  const match = useMemo(() => (trimmed ? findMasterItem(masterItems, trimmed, { partial: true }) : null), [trimmed, masterItems]);
  const matchCode = match ? (match.mediserv_item_code || match.manufacturer_item_code) : trimmed.toUpperCase();
  const alreadyOn = trimmed && onOrder(catalogCodeKey(matchCode));

  const add = async () => {
    if (!trimmed || adding) return;
    setAdding(true);
    const ok = await onAddParts([{ code: matchCode, quantity: parseInt(qty, 10) > 0 ? parseInt(qty, 10) : 1 }]);
    setAdding(false);
    if (ok) { setCode(''); setQty('1'); }
  };
  const onEnter = (e) => { if (e.key === 'Enter') add(); };

  return (
    <div className="px-4 sm:px-5 py-3 bg-muted/50 border-b">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={onEnter}
          placeholder="Add a part: type its code"
          aria-label="Part code"
          className="h-10 sm:h-9 flex-1 basis-full sm:basis-0 min-w-0 font-mono bg-card"
        />
        <Input
          type="number"
          min={1}
          inputMode="numeric"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          onKeyDown={onEnter}
          aria-label="Quantity"
          className="h-10 sm:h-9 w-20 text-center tabular-nums bg-card"
        />
        <Button size="sm" className="h-10 sm:h-9" onClick={add} disabled={!trimmed || adding}>
          {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}Add
        </Button>
        <Button size="sm" variant="ghost" className="h-10 sm:h-9 text-accent-ink hover:text-accent-ink font-semibold" onClick={() => setPasteOpen(true)}>
          Paste a list
        </Button>
      </div>
      {trimmed && (
        <p className={`mt-2 text-xs ${match ? 'text-accent-ink' : 'text-muted-foreground'}`}>
          {match ? (
            <>
              <span className="font-mono font-semibold">{matchCode}</span> · {match.description || 'No description'} ·{' '}
              <Money value={match.unit_price} currency={currency} sarRate={sarRate} emptyText="no price" />
              {alreadyOn && ' · already on the order, the quantity will be added'}
            </>
          ) : (
            'This code is not in the master list. Add it anyway and it goes on the order without a price.'
          )}
        </p>
      )}
      <PasteListDialog open={pasteOpen} onOpenChange={setPasteOpen} masterItems={masterItems} onOrder={onOrder} onAddParts={onAddParts} />
    </div>
  );
}
