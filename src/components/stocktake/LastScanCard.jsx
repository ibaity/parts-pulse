import { Minus, Plus, ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function LastScanCard({ item, onStep }) {
  if (!item) {
    return (
      <div className="rounded-xl border border-dashed bg-muted/30 p-6 text-center">
        <ScanLine className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
        <p className="text-xs text-muted-foreground">لم يتم مسح أي قطعة بعد</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted-foreground">{item.item_code}</p>
          <p className="font-semibold text-sm truncate">{item.description || 'قطعة بدون وصف'}</p>
        </div>
        <span className="text-[11px] px-2 py-0.5 rounded bg-primary/10 text-primary shrink-0">آخر مسح</span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" className="h-8 w-8 rounded-lg" onClick={() => onStep(item, -1)}>
            <Minus className="w-4 h-4" />
          </Button>
          <span className="text-2xl font-bold tabular-nums w-10 text-center">{item.quantity}</span>
          <Button size="icon" variant="outline" className="h-8 w-8 rounded-lg" onClick={() => onStep(item, 1)}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">الكمية المسجلة في هذا المستودع</p>
      </div>
    </div>
  );
}