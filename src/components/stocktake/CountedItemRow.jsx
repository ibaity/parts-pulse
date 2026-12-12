import { Button } from '@/components/ui/button';
import { Minus, Plus, Trash2 } from 'lucide-react';

export default function CountedItemRow({ item, onStep, onRemove }) {
  const quantity = Number(item.quantity) || 0;
  const diff = quantity - (Number(item.previous_quantity) || 0);

  return (
    <tr className="border-t hover:bg-muted/30">
      <td className="p-2.5">
        <p className="font-mono text-xs text-muted-foreground">{item.item_code}</p>
        <p className="text-[13px] truncate max-w-[220px]">{item.description || '—'}</p>
      </td>
      <td className="p-2">
        <div className="flex items-center justify-center gap-1">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onStep(item, -1)}>
            <Minus className="w-3.5 h-3.5" />
          </Button>
          <span className="tabular-nums font-semibold w-8 text-center">{quantity}</span>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onStep(item, 1)}>
            <Plus className="w-3.5 h-3.5" />
          </Button>
        </div>
      </td>
      <td className="p-2 text-center">
        <span className={`text-[11px] font-semibold tabular-nums ${diff > 0 ? 'text-success' : diff < 0 ? 'text-critical' : 'text-muted-foreground'}`}>
          {diff > 0 ? `+${diff}` : diff}
        </span>
      </td>
      <td className="p-1">
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7 text-muted-foreground hover:text-destructive"
          onClick={() => onRemove(item)}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </td>
    </tr>
  );
}