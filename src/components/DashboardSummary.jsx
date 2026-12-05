import { Card } from '@/components/ui/card';
import { Package, ShoppingCart, AlertTriangle, HelpCircle } from 'lucide-react';

const TONES = {
  primary: { text: 'text-foreground', chip: 'bg-primary/10 text-primary', bar: 'bg-primary' },
  warning: { text: 'text-warning', chip: 'bg-warning/10 text-warning', bar: 'bg-warning' },
  critical: { text: 'text-critical', chip: 'bg-critical/10 text-critical', bar: 'bg-critical' },
  info: { text: 'text-info', chip: 'bg-info/10 text-info', bar: 'bg-info' },
};

const METRICS = [
  { key: 'total_items', title: 'Total Items', subtitle: 'Across all vendors', icon: Package, tone: 'primary' },
  { key: 'items_to_purchase', title: 'Items to Purchase', subtitle: 'Below minimum stock', icon: ShoppingCart, tone: 'warning' },
  { key: 'critical_items', title: 'Critical Items', subtitle: 'Zero stock', icon: AlertTriangle, tone: 'critical' },
  { key: 'unknown_items', title: 'Unknown Items', subtitle: 'Not in master file', icon: HelpCircle, tone: 'info' },
];

export default function DashboardSummary({ stats, lastAnalysisLabel }) {
  const total = stats.total_items || 0;

  return (
    <Card className="overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b bg-muted/30">
        <div>
          <h2 className="font-semibold">Quick Summary</h2>
          <p className="text-xs text-muted-foreground">Latest stock picture across all vendors</p>
        </div>
        {lastAnalysisLabel && (
          <span className="text-xs text-muted-foreground">Last analysis {lastAnalysisLabel}</span>
        )}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border">
        {METRICS.map(({ key, title, subtitle, icon: Icon, tone }) => {
          const t = TONES[tone];
          const value = stats[key] || 0;
          const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
          return (
            <div key={key} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${t.chip}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className={`text-3xl font-bold mt-1 tabular-nums tracking-tight ${t.text}`}>
                {value.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
              <div className="mt-3 h-1 rounded-full bg-muted overflow-hidden">
                <div className={`h-full rounded-full ${t.bar}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}