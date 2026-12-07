import { Link } from 'react-router-dom';
import { ClipboardList, ChevronLeft, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SessionCard({ session }) {
  const approved = session.status === 'approved';
  const pending = Number(session.unknown_count) || 0;

  return (
    <Link
      to={`/stocktake/${session.id}${approved ? '/report' : ''}`}
      className="flex flex-wrap items-center gap-4 p-4 rounded-xl border bg-card hover:bg-muted/40 hover:border-primary/30 transition-colors"
    >
      <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center shrink-0', approved ? 'bg-primary/10 text-primary' : 'bg-warning/10 text-warning')}>
        <ClipboardList className="w-5 h-5" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-semibold text-sm truncate">{session.warehouse_name || 'مستودع'}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{session.session_date}</p>
      </div>

      <div className="flex items-center gap-5">
        {[
          ['صنف', session.total_items],
          ['قطعة', session.total_quantity],
          ['فرق', session.variance_count],
        ].map(([label, value]) => (
          <div key={label} className="text-center">
            <p className="font-bold text-base tabular-nums leading-none">{(Number(value) || 0).toLocaleString('en-US')}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2">
        {pending > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-info/10 text-info text-[11px] font-medium">
            <AlertTriangle className="w-3 h-3" />
            {pending.toLocaleString('en-US')} للمراجعة
          </span>
        )}
        <span className={cn('px-2 py-1 rounded-md text-[11px] font-medium', approved ? 'bg-primary/10 text-primary' : 'bg-warning/10 text-warning')}>
          {approved ? 'معتمد' : 'مسودة'}
        </span>
        <ChevronLeft className="w-4 h-4 text-muted-foreground" />
      </div>
    </Link>
  );
}