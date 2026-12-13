import { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { catalogCodeKey } from '@/lib/analysisUtils';
import { readPastedList, findMasterItem } from '@/lib/manualOrder';

// Paste parts copied from Excel or an email, check what was recognised, then add them all at once.
export default function PasteListDialog({ open, onOpenChange, masterItems, onOrder, onAddParts }) {
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);

  const { entries, skipped } = useMemo(() => readPastedList(text), [text]);
  const lines = useMemo(() => entries.map(entry => {
    const item = findMasterItem(masterItems, entry.code);
    const code = item ? (item.mediserv_item_code || item.manufacturer_item_code) : entry.code;
    return { ...entry, code, item, onOrder: onOrder(catalogCodeKey(code)) };
  }), [entries, masterItems, onOrder]);
  const unknown = lines.filter(l => !l.item).length;

  const add = async () => {
    setAdding(true);
    const ok = await onAddParts(lines.map(({ code, quantity }) => ({ code, quantity })));
    setAdding(false);
    if (ok) { setText(''); onOpenChange(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!adding) onOpenChange(v); }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Paste a list</DialogTitle>
          <DialogDescription>One part per line: its code, then the quantity. Copy the two columns straight from Excel or an email.</DialogDescription>
        </DialogHeader>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'D0064730\t4\nD0071190\t2'}
          className="h-36 font-mono text-sm"
          aria-label="Parts and quantities"
          autoFocus
        />
        {lines.length > 0 && (
          <div className="max-h-56 overflow-y-auto rounded-md border text-sm">
            <table className="w-full">
              <tbody className="divide-y">
                {lines.map(l => (
                  <tr key={l.code}>
                    <td className="px-2.5 py-1.5 font-mono text-xs font-semibold whitespace-nowrap">{l.code}</td>
                    <td className="px-2.5 py-1.5 text-muted-foreground truncate max-w-[12rem]">{l.item?.description || '—'}</td>
                    <td className="px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap">× {l.quantity}</td>
                    <td className={`px-2.5 py-1.5 text-xs whitespace-nowrap ${!l.item ? 'text-critical' : l.onOrder ? 'text-warning-ink' : 'text-accent-ink'}`}>
                      {!l.item ? 'Not in the master list' : l.onOrder ? 'On the order, quantity added' : 'Found'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {skipped > 0 && (
          <p className="text-xs text-warning">
            {skipped} {skipped === 1 ? 'line has' : 'lines have'} no part code and will be skipped (a header row is fine).
          </p>
        )}
        {unknown > 0 && (
          <p className="text-xs text-muted-foreground">
            {unknown} {unknown === 1 ? 'code is' : 'codes are'} not in the master list. They go on the order without a price; remove them from the text to skip them.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={adding}>Cancel</Button>
          <Button onClick={add} disabled={lines.length === 0 || adding}>
            {adding && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
            Add {lines.length || ''} {lines.length === 1 ? 'part' : 'parts'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
