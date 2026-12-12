import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowRight, CheckCircle2, FileText, Loader2 } from 'lucide-react';
import BarcodeScanner from '@/components/stocktake/BarcodeScanner';
import LastScanCard from '@/components/stocktake/LastScanCard';
import ManualAddForm from '@/components/stocktake/ManualAddForm';
import CountedItemsTable from '@/components/stocktake/CountedItemsTable';
import UnknownBarcodesPanel from '@/components/stocktake/UnknownBarcodesPanel';
import SessionStats from '@/components/stocktake/SessionStats';
import ApproveDialog from '@/components/stocktake/ApproveDialog';
import { useStocktakeSession } from '@/hooks/useStocktakeSession';
import { summarize } from '@/lib/stocktake';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

export default function StocktakeSession() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    session,
    items,
    unknowns,
    loading,
    lastScan,
    approving,
    handleScan,
    addManual,
    stepItem,
    removeItem,
    resolveUnknown,
    approve,
  } = useStocktakeSession(sessionId);
  const [tab, setTab] = useState('items');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const pending = unknowns.filter((item) => item.status !== 'resolved');
  const stats = useMemo(() => summarize(items, pending.length), [items, pending.length]);

  const onScan = async (value) => {
    const saved = await handleScan(value);
    if (!saved) {
      toast({ title: 'باركود غير معروف', description: `تم تسجيل ${value} في قائمة المراجعة` });
    }
  };

  const onApprove = async () => {
    const saved = await approve(stats);
    setConfirmOpen(false);
    if (saved) navigate(`/stocktake/${session.id}/report`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="p-8">
        <Card className="p-10 text-center">
          <p className="text-sm font-medium">جلسة الجرد غير موجودة</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/stocktake')}>
            العودة إلى الجرد
          </Button>
        </Card>
      </div>
    );
  }

  const approved = session.status === 'approved';

  return (
    <div dir="rtl" className="font-arabic p-4 sm:p-8 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => navigate('/stocktake')}>
            <ArrowRight className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {session.warehouse_name || 'جرد المستودع'}
              <span className="text-muted-foreground font-normal text-sm mr-2">· {session.session_date}</span>
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {approved ? 'جرد معتمد ومحفوظ' : 'مسودة جرد قابلة للتعديل'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {approved ? (
            <Button onClick={() => navigate(`/stocktake/${session.id}/report`)} className="h-9 rounded-xl gap-2">
              <FileText className="w-4 h-4" /> عرض التقرير
            </Button>
          ) : (
            <Button onClick={() => setConfirmOpen(true)} className="h-9 rounded-xl gap-2" disabled={items.length === 0}>
              <CheckCircle2 className="w-4 h-4" /> اعتماد الجرد
            </Button>
          )}
        </div>
      </div>

      <SessionStats stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4 items-start">
        <div className="space-y-3">
          {!approved && <BarcodeScanner onDetect={onScan} />}
          <LastScanCard item={lastScan} onStep={stepItem} />
          {!approved && <ManualAddForm onAdd={addManual} />}
        </div>

        <div className="space-y-3">
          <div className="inline-flex items-center gap-1 bg-muted rounded-xl p-1 border">
            <button
              type="button"
              onClick={() => setTab('items')}
              className={cn(
                'px-4 py-1.5 rounded-lg text-sm font-medium transition-all',
                tab === 'items' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground'
              )}
            >
              الأصناف المعدودة ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('review')}
              className={cn(
                'px-4 py-1.5 rounded-lg text-sm font-medium transition-all',
                tab === 'review' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground'
              )}
            >
              للمراجعة ({pending.length})
            </button>
          </div>

          {tab === 'items' ? (
            <CountedItemsTable items={items} onStep={stepItem} onRemove={removeItem} />
          ) : (
            <UnknownBarcodesPanel items={unknowns} onResolve={resolveUnknown} />
          )}
        </div>
      </div>

      <ApproveDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={onApprove}
        approving={approving}
        stats={stats}
      />
    </div>
  );
}