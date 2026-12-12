import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

const ROWS = [
  ['الأصناف المعدودة', 'total_items'],
  ['إجمالي القطع', 'total_quantity'],
  ['فروقات عن الجرد السابق', 'variance_count'],
  ['باركودات للمراجعة', 'unknown_count'],
];

export default function ApproveDialog({ open, onOpenChange, onConfirm, approving, stats }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-right">
          <DialogTitle>اعتماد الجرد</DialogTitle>
          <DialogDescription>
            تُحفظ الكميات كلقطة مخزون لهذا المستودع وتُغلق الجلسة. لا يمكن التعديل بعد الاعتماد.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-lg bg-muted/40 p-3 text-sm space-y-1.5">
          {ROWS.map(([label, key]) => (
            <div key={key} className="flex items-center justify-between">
              <span className="text-muted-foreground">{label}</span>
              <span className="font-semibold tabular-nums">{Number(stats[key] || 0).toLocaleString('en-US')}</span>
            </div>
          ))}
        </div>
        <DialogFooter className="gap-2 sm:justify-start">
          <Button onClick={onConfirm} disabled={approving}>
            {approving ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : null}
            اعتماد وحفظ
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}