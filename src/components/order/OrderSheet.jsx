import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ChevronDown, Search, X, CheckCircle2, ArrowRight } from 'lucide-react';
import moment from 'moment';
import Money from '@/components/Money';
import NumberEditor from '@/components/order/NumberEditor';
import OrderAddBar from '@/components/order/OrderAddBar';
import OrderPanel from '@/components/order/OrderPanel';
import { buildOrderSheet } from '@/lib/orderSheet';
import { catalogCodeKey, codeIncludes } from '@/lib/analysisUtils';

const GRID = 'grid grid-cols-[minmax(0,1fr)_6.5rem] md:grid-cols-[1.75rem_minmax(0,1fr)_5.5rem_5.5rem_5.5rem_8.5rem] gap-x-3 md:gap-x-4';
const MIN_TITLE = 'Edit the minimum (saved to the master list)';

const stockText = (r) => (r.current_stock === null || r.current_stock === undefined ? '—' : r.current_stock);
const usageText = (r) => (r.monthly_consumption === null || r.monthly_consumption === undefined ? '—' : `${r.monthly_consumption}/mo`);

// The order quantity: the one field on the row that stands out. Saved when the field is left or Enter is pressed.
function QuantityInput({ value, onSave, label, disabled }) {
  const [draft, setDraft] = useState(null);
  const shown = draft ?? String(value);
  const commit = async () => {
    if (draft === null) return;
    const n = parseInt(draft, 10);
    const next = Number.isFinite(n) && n >= 0 ? n : Number(value);
    if (next !== Number(value)) await onSave(next);
    setDraft(null); // a refused or failed save shows the saved quantity again
  };
  return (
    <Input
      type="number"
      min={0}
      inputMode="numeric"
      value={shown}
      disabled={disabled}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') setDraft(null);
      }}
      onClick={(e) => e.stopPropagation()}
      aria-label={label}
      className="h-10 md:h-9 w-full text-center text-base font-bold tabular-nums bg-accent/10 border-accent/40 focus-visible:ring-accent disabled:opacity-60 disabled:line-through"
    />
  );
}

function Row({ r, open, onToggleOpen, currency, sarRate, handlers }) {
  const manual = r.source === 'manual';
  const left = r.excluded;
  const zero = !manual && Number(r.current_stock) <= 0;
  const formula = !manual && r.monthly_consumption !== null && r.monthly_consumption !== undefined;
  return (
    <div className={`border-t ${left ? 'bg-muted/30' : ''}`}>
      <div className={`${GRID} items-center px-4 sm:px-5 py-2.5 hover:bg-muted/40`}>
        <div className="hidden md:flex items-center">
          {manual ? (
            <button
              onClick={() => handlers.onRemoveManual([r.manual_id])}
              className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              aria-label={`Remove ${r.item_code} from the order`}
              title="Remove from the order"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <Checkbox checked={!left} onCheckedChange={() => handlers.onToggleExcluded(r)} aria-label={`Include ${r.item_code} in this order`} />
          )}
        </div>
        <button className={`min-w-0 text-left ${left ? 'opacity-50' : ''}`} onClick={onToggleOpen} aria-expanded={open}>
          <span className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm font-bold">{r.item_code || '—'}</span>
            {!manual && r.added_quantity > 0 && <span className="text-xs font-semibold text-accent-ink">+{r.added_quantity} added by you</span>}
            <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
          </span>
          <span className="block text-sm text-muted-foreground truncate">{r.description || 'No description'}</span>
          {r.missing && <span className="block text-xs text-critical">Not in the report — counted as zero</span>}
          <span className="md:hidden block text-xs text-muted-foreground mt-0.5 tabular-nums">
            {manual && r.current_stock === null ? 'Added by you' : `Stock ${stockText(r)} / ${r.minimum_stock ?? '—'} · ${r.monthly_consumption == null ? 'no usage yet' : usageText(r)}`}
          </span>
        </button>
        <div className={`hidden md:block text-right tabular-nums ${left ? 'opacity-50' : ''}`}>
          <span className={`font-bold ${zero ? 'text-critical' : ''}`}>{stockText(r)}</span>
          <span className="text-muted-foreground"> / {r.minimum_stock ?? '—'}</span>
        </div>
        <div className={`hidden md:block text-right text-muted-foreground tabular-nums ${left ? 'opacity-50' : ''}`}>{manual ? '' : usageText(r)}</div>
        <div className="row-span-2 md:row-span-1 flex flex-col items-stretch gap-1">
          <QuantityInput value={r.quantity} disabled={left} label={`Order quantity for ${r.item_code}`} onSave={(v) => handlers.onUpdateQuantity(r, v)} />
          <span className="md:hidden text-right text-sm font-semibold tabular-nums">
            {left ? 'Left out' : <Money value={r.quantity * r.unit_price} currency={currency} sarRate={sarRate} emptyText="—" />}
          </span>
        </div>
        <div className="hidden md:block text-right font-semibold tabular-nums whitespace-nowrap">
          {left ? '—' : <Money value={r.quantity * r.unit_price} currency={currency} sarRate={sarRate} emptyText="—" />}
        </div>
      </div>
      {open && (
        <div className="px-4 sm:px-5 md:pl-[3.75rem] pb-3 space-y-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>Unit price <Money value={r.unit_price} currency={currency} sarRate={sarRate} emptyText="none" className="font-semibold text-foreground" /></span>
            {(manual ? r.analysis_id : r.id) && (
              <span className="inline-flex items-center gap-1">
                Minimum
                <NumberEditor size="sm" label="Minimum" title={MIN_TITLE} value={r.minimum_stock} onSave={(v) => handlers.onUpdateMinimum(manual ? r.analysis_id : r.id, v)} />
              </span>
            )}
            {formula && <span>{r.monthly_consumption}/mo × {handlers.coverMonths} months + minimum {r.minimum_stock} − stock {r.current_stock} = {r.base_quantity}</span>}
            {!manual && r.added_quantity > 0 && (
              <button className="text-destructive hover:underline" onClick={() => handlers.onRemoveManual(r.manual_ids)}>Remove the {r.added_quantity} you added</button>
            )}
            {!manual && (
              <button className="md:hidden py-2 text-accent-ink font-semibold" onClick={() => handlers.onToggleExcluded(r)}>
                {left ? 'Put back on the order' : 'Leave out of this order'}
              </button>
            )}
            {manual && (
              <button className="md:hidden py-2 text-destructive" onClick={() => handlers.onRemoveManual([r.manual_id])}>Remove from the order</button>
            )}
          </div>
          {Object.keys(r.warehouse_breakdown || {}).length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(r.warehouse_breakdown).map(([name, info]) => (
                <span
                  key={name}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border bg-card ${info?.enabled ? '' : 'line-through decoration-muted-foreground/40'}`}
                  title={info?.enabled ? 'Counted in stock' : 'Not counted (engineer or disabled warehouse)'}
                >
                  {name}{info?.name && <span>· {info.name}</span>}
                  <span className="font-semibold text-foreground tabular-nums">{info?.quantity ?? 0}</span>
                </span>
              ))}
            </div>
          ) : (
            <p>{manual && r.current_stock === null ? 'This code is not in the latest report, so its stock is unknown.' : 'Not found in the report — counted as zero stock.'}</p>
          )}
        </div>
      )}
    </div>
  );
}

function Group({ title, dot, rows, action, ...rowProps }) {
  if (rows.length === 0) return null;
  return (
    <section>
      <h2 className="flex items-center gap-2.5 px-4 sm:px-5 pt-5 pb-2 text-sm font-bold">
        <span className={`w-2.5 h-2.5 rounded-full ${dot}`} aria-hidden />
        {title}
        <span className="font-medium text-muted-foreground tabular-nums">{rows.length}</span>
        {action && <span className="ml-auto">{action}</span>}
      </h2>
      <div className={`${GRID} hidden md:grid px-4 sm:px-5 py-2 bg-muted/60 text-xs text-muted-foreground`}>
        <span />
        <span>Part</span>
        <span className="text-right">Stock / min</span>
        <span className="text-right">Monthly use</span>
        <span className="text-center">Order</span>
        <span className="text-right">Line total</span>
      </div>
      {rows.map(r => (
        <Row key={r.key} r={r} open={rowProps.openKey === r.key} onToggleOpen={() => rowProps.setOpenKey(rowProps.openKey === r.key ? null : r.key)} {...rowProps} />
      ))}
    </section>
  );
}

// Stock Status as an order sheet: what is short, what you added, and what goes into this order.
export default function OrderSheet({
  results, manualItems, masterItems, vendorId, vendorName, report, currency, sarRate, coverMonths,
  onAddParts, onUpdateQuantity, onUpdateMinimum, onToggleExcluded, onRemoveManual, onUploadReport,
}) {
  const [query, setQuery] = useState('');
  const [openKey, setOpenKey] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const sheet = useMemo(() => buildOrderSheet(results || [], manualItems), [results, manualItems]);
  const onOrderKeys = useMemo(() => new Set([...sheet.outOfStock, ...sheet.atMinimum, ...sheet.added].map(r => catalogCodeKey(r.item_code))), [sheet]);
  const onOrder = useMemo(() => (key) => onOrderKeys.has(key), [onOrderKeys]);
  const unknownCount = (results || []).filter(r => r.status === 'unknown').length;

  const q = query.trim().toLowerCase();
  const match = (r) => !q || codeIncludes(r.item_code, q) || (r.description || '').toLowerCase().includes(q);
  const groups = { outOfStock: sheet.outOfStock.filter(match), atMinimum: sheet.atMinimum.filter(match), added: sheet.added.filter(match) };
  const nothingShort = results && sheet.outOfStock.length + sheet.atMinimum.length === 0;

  const handleExport = async (type) => {
    const { exportPurchaseExcel, exportPurchasePDF } = await import('@/lib/exportUtils');
    const rows = sheet.included.map(r => ({
      item_code: r.item_code,
      description: r.description,
      current_stock: r.current_stock ?? '-',
      minimum_stock: r.minimum_stock ?? '-',
      recommended_quantity: r.quantity,
      unit_price: r.unit_price,
      status: r.source === 'manual' ? 'manual' : r.status,
    }));
    if (type === 'excel') exportPurchaseExcel(rows, vendorName, currency, sarRate);
    else exportPurchasePDF(rows, vendorName, currency, sarRate);
  };

  const rowProps = { openKey, setOpenKey, currency, sarRate, handlers: { onUpdateQuantity, onUpdateMinimum, onToggleExcluded, onRemoveManual, coverMonths } };

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_20rem] gap-4 items-start pb-24 lg:pb-0">
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b">
          <h2 className="text-xl font-bold tracking-tight">Order for {vendorName || 'this vendor'}</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {report ? (
              <>
                From the stock report of {moment(report.date).format('D MMM YYYY')}
                {!report.isLatest && (
                  <> · <span className="text-warning-ink font-medium">an older report</span> · <button className="text-accent-ink font-medium hover:underline" onClick={report.onBackToLatest}>Back to the latest</button></>
                )}
                {' · '}
              </>
            ) : 'No stock report yet · '}
            <button className="text-accent-ink font-medium hover:underline" onClick={onUploadReport}>{report ? 'Upload a newer report' : 'Upload a report'}</button>
          </p>
        </div>

        <OrderAddBar masterItems={masterItems} onOrder={onOrder} onAddParts={onAddParts} currency={currency} sarRate={sarRate} />

        <div className="px-4 sm:px-5 pt-3">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search code or name" className="h-10 md:h-9 pl-8" aria-label="Search the order" />
          </div>
        </div>

        {nothingShort && (
          <div className="flex items-center gap-2 px-4 sm:px-5 pt-5 text-sm text-muted-foreground">
            <CheckCircle2 className="w-4 h-4 text-success" />Nothing is at or below its minimum in this report.
          </div>
        )}

        <Group title="Out of stock" dot="bg-critical" rows={groups.outOfStock} {...rowProps} />
        <Group title="At or below minimum" dot="bg-warning" rows={groups.atMinimum} {...rowProps} />
        <Group
          title="Added by you"
          dot="bg-accent"
          rows={groups.added}
          action={<Button size="sm" variant="ghost" className="h-8 text-accent-ink hover:text-accent-ink" onClick={() => setConfirmClear(true)}>Clear added parts</Button>}
          {...rowProps}
        />
        {q && groups.outOfStock.length + groups.atMinimum.length + groups.added.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">No part on the order matches “{query}”.</p>
        )}

        {unknownCount > 0 && (
          <div className="mt-4 px-4 sm:px-5 py-3 border-t bg-muted/40 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {unknownCount} {unknownCount === 1 ? 'code in the report is' : 'codes in the report are'} not in the master list, so they are not checked.
            {vendorId && (
              <Link to={`/part-list?vendor=${vendorId}`} className="inline-flex items-center gap-1 text-accent-ink font-medium hover:underline">
                Classify them in Part List<ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}
        <div className="h-3" />
      </div>

      <OrderPanel sheet={sheet} currency={currency} sarRate={sarRate} onExport={handleExport} />

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove all {manualItems.length} parts you added?</AlertDialogTitle>
            <AlertDialogDescription>Do this after the order is sent, so the next order starts empty. Parts from the stock report stay.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => onRemoveManual(manualItems.map(m => m.id))}
            >
              Remove added parts
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
