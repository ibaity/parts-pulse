import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScanLine, Plus, ClipboardList, PackageSearch, AlertTriangle } from 'lucide-react';
import SessionCard from '@/components/stocktake/SessionCard';
import NewSessionDialog from '@/components/stocktake/NewSessionDialog';
import { cn } from '@/lib/utils';

export default function Stocktake() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    base44.entities.Warehouse.list('-created_date', 200).then(setWarehouses);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const query = {};
    if (warehouseFilter) query.warehouse_id = warehouseFilter;
    if (fromDate) query.session_date = { ...(query.session_date || {}), $gte: fromDate };
    if (toDate) query.session_date = { ...(query.session_date || {}), $lte: toDate };
    base44.entities.StocktakeSession.filter(query, '-session_date', 100).then((list) => {
      if (cancelled) return;
      setSessions(list);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [warehouseFilter, fromDate, toDate]);

  const startSession = async ({ warehouse_id, session_date, notes }) => {
    const warehouse = warehouses.find((item) => item.id === warehouse_id);
    setCreating(true);
    const created = await base44.entities.StocktakeSession.create({
      warehouse_id,
      warehouse_name: warehouse?.name || '',
      session_date,
      notes,
    });
    setCreating(false);
    setDialogOpen(false);
    navigate(`/stocktake/${created.id}`);
  };

  const totalItems = sessions.reduce((sum, item) => sum + (Number(item.total_items) || 0), 0);
  const pendingReviews = sessions.reduce((sum, item) => sum + (Number(item.unknown_count) || 0), 0);

  const stats = [
    { label: 'جلسات الجرد', value: sessions.length, icon: ClipboardList, tone: 'text-primary bg-primary/10' },
    { label: 'أصناف معدودة', value: totalItems, icon: PackageSearch, tone: 'text-info bg-info/10' },
    { label: 'باركود للمراجعة', value: pendingReviews, icon: AlertTriangle, tone: 'text-warning bg-warning/10' },
  ];

  return (
    <div dir="rtl" className="font-arabic p-4 sm:p-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">الجرد بالباركود</h1>
          <p className="text-sm text-muted-foreground mt-1">
            امسح باركود القطع بكاميرا الجوال أو أدخلها يدويًا، واحفظ الجرد تقريرًا لكل مستودع.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="h-10 rounded-xl gap-2 shrink-0">
          <Plus className="w-4 h-4" /> بدء جرد جديد
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="p-5 flex items-center gap-4 shadow-sm">
            <span className={cn('w-11 h-11 rounded-xl flex items-center justify-center', tone)}>
              <Icon className="w-5 h-5" />
            </span>
            <div>
              <p className="text-2xl font-bold tabular-nums leading-none">
                {Number(value).toLocaleString('en-US')}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{label}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setWarehouseFilter('')}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
              warehouseFilter === '' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
            )}
          >
            كل المستودعات
          </button>
          {warehouses.map((warehouse) => (
            <button
              key={warehouse.id}
              type="button"
              onClick={() => setWarehouseFilter(warehouse.id)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                warehouseFilter === warehouse.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              )}
            >
              {warehouse.name}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="text-[11px] text-muted-foreground">من تاريخ</label>
            <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-9" />
          </div>
          <div className="flex-1">
            <label className="text-[11px] text-muted-foreground">إلى تاريخ</label>
            <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-9" />
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ScanLine className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold">سجل الجرد والتقارير</h2>
        </div>
        {loading ? (
          <Card className="p-12 text-center">
            <p className="text-xs text-muted-foreground">جارٍ التحميل…</p>
          </Card>
        ) : sessions.length === 0 ? (
          <Card className="p-12 text-center">
            <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">لا توجد جلسات جرد بعد</p>
            <p className="text-xs text-muted-foreground mt-1">ابدأ جردًا جديدًا واختر المستودع لتظهر الجلسة هنا.</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {sessions.map((session) => (
              <SessionCard key={session.id} session={session} />
            ))}
          </div>
        )}
      </div>

      <NewSessionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        warehouses={warehouses}
        onCreate={startSession}
        creating={creating}
      />
    </div>
  );
}