import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { fetchAll } from '@/lib/fetchAll';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowRight, Download, Printer, Loader2, GitCompare, AlertTriangle } from 'lucide-react';
import SessionStats from '@/components/stocktake/SessionStats';
import { summarize } from '@/lib/stocktake';
import { exportStocktakeExcel } from '@/lib/exportUtils';

export default function StocktakeReport() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [items, setItems] = useState([]);
  const [unknowns, setUnknowns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const record = await base44.entities.StocktakeSession.get(sessionId);
      const [loadedItems, loadedUnknowns] = await Promise.all([
        fetchAll(base44.entities.StocktakeItem, { session_id: sessionId }),
        fetchAll(base44.entities.UnknownBarcode, { session_id: sessionId }),
      ]);
      if (cancelled) return;
      setSession(record);
      setItems(loadedItems);
      setUnknowns(loadedUnknowns);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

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
          <p className="text-sm font-medium">التقرير غير موجود</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/stocktake')}>
            العودة إلى الجرد
          </Button>
        </Card>
      </div>
    );
  }

  const pending = unknowns.filter((item) => item.status !== 'resolved');
  const stats = summarize(items, pending.length);
  const variances = items.filter(
    (item) => (Number(item.quantity) || 0) !== (Number(item.previous_quantity) || 0)
  );

  return (
    <div dir="rtl" className="font-arabic p-4 sm:p-8 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => navigate('/stocktake')}>
            <ArrowRight className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight">تقرير جرد {session.warehouse_name || 'المستودع'}</h1>
            <p className="text-xs text-muted-foreground mt-0.5">{session.session_date}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-9 rounded-xl gap-2" onClick={() => window.print()}>
            <Printer className="w-4 h-4" /> طباعة
          </Button>
          <Button
            className="h-9 rounded-xl gap-2"
            onClick={() => exportStocktakeExcel(session, items, pending)}
          >
            <Download className="w-4 h-4" /> تصدير Excel
          </Button>
        </div>
      </div>

      <SessionStats stats={stats} />

      <Card className="p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <GitCompare className="w-4 h-4 text-warning" />
          <h2 className="text-sm font-semibold">فروقات الجرد ({variances.length})</h2>
        </div>
        {variances.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">لا توجد فروقات عن الجرد السابق.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="text-right p-2.5 font-medium">الصنف</th>
                  <th className="text-center p-2.5 font-medium">السابق</th>
                  <th className="text-center p-2.5 font-medium">المعدود</th>
                  <th className="text-center p-2.5 font-medium">الفرق</th>
                </tr>
              </thead>
              <tbody>
                {variances.map((item) => {
                  const diff = (Number(item.quantity) || 0) - (Number(item.previous_quantity) || 0);
                  return (
                    <tr key={item.id} className="border-t">
                      <td className="p-2.5">
                        <p className="font-mono text-xs text-muted-foreground">{item.item_code}</p>
                        <p className="text-[13px] truncate max-w-[240px]">{item.description || '—'}</p>
                      </td>
                      <td className="text-center p-2.5 tabular-nums">{Number(item.previous_quantity) || 0}</td>
                      <td className="text-center p-2.5 font-semibold tabular-nums">{Number(item.quantity) || 0}</td>
                      <td className="text-center p-2.5">
                        <span className={`text-[11px] font-semibold ${diff > 0 ? 'text-success' : 'text-critical'}`}>
                          {diff > 0 ? `+${diff}` : diff}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-info" />
          <h2 className="text-sm font-semibold">باركودات للمراجعة ({pending.length})</h2>
        </div>
        {pending.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">كل الباركودات مرتبطة بأصناف معروفة.</p>
        ) : (
          <ul className="space-y-1.5">
            {pending.map((item) => (
              <li key={item.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                <span className="font-mono text-xs">{item.barcode}</span>
                <span className="text-[11px] text-muted-foreground">
                  {Number(item.scan_count) || 1} مسحة
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}