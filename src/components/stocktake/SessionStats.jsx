import { Card } from '@/components/ui/card';
import { PackageSearch, Boxes, GitCompare, AlertTriangle } from 'lucide-react';

const TILES = [
  { key: 'total_items', label: 'أصناف معدودة', icon: PackageSearch, tone: 'text-primary bg-primary/10' },
  { key: 'total_quantity', label: 'إجمالي القطع', icon: Boxes, tone: 'text-info bg-info/10' },
  { key: 'variance_count', label: 'فروقات عن الجرد السابق', icon: GitCompare, tone: 'text-warning bg-warning/10' },
  { key: 'unknown_count', label: 'باركود للمراجعة', icon: AlertTriangle, tone: 'text-critical bg-critical/10' },
];

export default function SessionStats({ stats }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {TILES.map(({ key, label, icon: Icon, tone }) => (
        <Card key={key} className="p-3.5 flex items-center gap-3 shadow-sm">
          <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${tone}`}>
            <Icon className="w-4 h-4" />
          </span>
          <div>
            <p className="text-xl font-bold tabular-nums leading-none">
              {Number(stats[key] || 0).toLocaleString('en-US')}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">{label}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}