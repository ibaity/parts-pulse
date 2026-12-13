import { Button } from '@/components/ui/button';
import { FileSpreadsheet, FileText } from 'lucide-react';
import Money from '@/components/Money';

function Line({ r }) {
  return (
    <li className="flex items-baseline gap-2 px-4 py-1.5 text-sm">
      <span className="font-mono text-xs font-semibold shrink-0">{r.item_code}</span>
      <span className="text-muted-foreground truncate">{r.description}</span>
      <span className="ml-auto font-bold tabular-nums whitespace-nowrap">× {r.quantity}</span>
    </li>
  );
}

// What goes into this order: desktop shows a panel beside the sheet, phones a bar pinned to the bottom.
export default function OrderPanel({ sheet, currency, sarRate, onExport }) {
  const fromReport = sheet.included.filter(r => r.source === 'analysis');
  const added = sheet.included.filter(r => r.source === 'manual');
  const total = <Money value={sheet.total} currency={currency} sarRate={sarRate} emptyText="—" />;
  const exportButtons = (
    <>
      <Button size="sm" className="h-10 lg:h-9" onClick={() => onExport('excel')} disabled={sheet.partCount === 0}>
        <FileSpreadsheet className="w-4 h-4 mr-1.5" />Excel
      </Button>
      <Button size="sm" variant="outline" className="h-10 lg:h-9" onClick={() => onExport('pdf')} disabled={sheet.partCount === 0}>
        <FileText className="w-4 h-4 mr-1.5" />PDF
      </Button>
    </>
  );

  return (
    <>
      <aside className="hidden lg:block sticky top-4 rounded-xl border bg-card overflow-hidden" aria-label="This order">
        <div className="px-4 pt-4 pb-3 border-b">
          <h2 className="text-base font-bold">This order</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Untick a part on the left to leave it out of this order.</p>
        </div>
        <ul className="py-2 max-h-[52vh] overflow-y-auto">
          {fromReport.length > 0 && <li className="px-4 pt-1 pb-0.5 text-xs font-semibold text-muted-foreground">From the report · {fromReport.length}</li>}
          {fromReport.map(r => <Line key={r.key} r={r} />)}
          {added.length > 0 && <li className="px-4 pt-2 pb-0.5 text-xs font-semibold text-muted-foreground">Added by you · {added.length}</li>}
          {added.map(r => <Line key={r.key} r={r} />)}
          {sheet.partCount === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">Nothing on the order yet.</li>}
        </ul>
        {sheet.leftOut.length > 0 && (
          <p className="px-4 pb-3 text-xs text-muted-foreground">
            Left out: <span className="font-mono font-semibold text-foreground">{sheet.leftOut.map(r => r.item_code).join(', ')}</span>
          </p>
        )}
        <div className="px-4 py-3 border-t flex items-baseline justify-between font-bold">
          <span>{sheet.partCount} {sheet.partCount === 1 ? 'part' : 'parts'}</span>
          <span className="text-lg tabular-nums">{total}</span>
        </div>
        <div className="px-4 pb-4 grid grid-cols-2 gap-2">{exportButtons}</div>
      </aside>

      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className="flex items-center gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="min-w-0">
            <p className="text-base font-bold tabular-nums leading-tight">{total}</p>
            <p className="text-xs text-muted-foreground">
              {sheet.partCount} {sheet.partCount === 1 ? 'part' : 'parts'}
              {sheet.leftOut.length > 0 && ` · ${sheet.leftOut.length} left out`}
            </p>
          </div>
          <div className="ml-auto flex gap-2">
            {exportButtons}
          </div>
        </div>
      </div>
    </>
  );
}
