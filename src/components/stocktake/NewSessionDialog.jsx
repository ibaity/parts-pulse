import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Warehouse as WarehouseIcon, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const today = () => new Date().toISOString().split('T')[0];

export default function NewStocktakeDialog({ open, onOpenChange, warehouses, onCreate, creating }) {
  const [warehouseId, setWarehouseId] = useState('');
  const [date, setDate] = useState(today());
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open) {
      setWarehouseId('');
      setDate(today());
      setNotes('');
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="text-right">
          <DialogTitle>جرد جديد</DialogTitle>
          <DialogDescription>اختر المستودع الذي تريد جرده، ثم ابدأ الإدخال اليدوي أو المسح بالكاميرا.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">المستودع</Label>
            {warehouses.length === 0 ? (
              <p className="text-xs text-muted-foreground rounded-lg border border-dashed p-4 text-center">
                لا توجد مستودعات. أضف مستودعاً من صفحة المستودعات أولاً.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto">
                {warehouses.map((wh) => {
                  const active = wh.id === warehouseId;
                  return (
                    <button
                      key={wh.id}
                      type="button"
                      onClick={() => setWarehouseId(wh.id)}
                      className={cn(
                        'flex items-center gap-2 rounded-xl border p-3 text-right transition-colors',
                        active ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'
                      )}
                    >
                      <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>
                        <WarehouseIcon className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium truncate">{wh.name}</span>
                        <span className="block text-[11px] text-muted-foreground">{wh.code || 'بدون رمز'}</span>
                      </span>
                      {active && <Check className="w-4 h-4 text-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">تاريخ الجرد</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-9" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">ملاحظات (اختياري)</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="جرد شهري" className="h-9" />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-start">
          <Button onClick={() => onCreate({ warehouse_id: warehouseId, session_date: date, notes })} disabled={!warehouseId || creating}>
            {creating ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : null}
            بدء الجرد
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}