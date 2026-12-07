import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link2 } from 'lucide-react';

export default function UnknownBarcodeRow({ item, onResolve }) {
  const [code, setCode] = useState('');
  const count = Number(item.scan_count) || 1;

  return (
    <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-lg border bg-card">
      <div className="min-w-0 flex-1">
        <p className="font-mono text-xs">{item.barcode}</p>
        <p className="text-[11px] text-muted-foreground">{count > 1 ? 'مسح ' + count + ' مرات' : 'مسح مرة واحدة'}</p>
      </div>
      <Input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="رقم الصنف"
        className="h-8 w-32 text-xs font-mono"
      />
      <Button
        size="sm"
        variant="secondary"
        className="h-8 gap-1"
        disabled={!code.trim()}
        onClick={() => onResolve(item, code.trim())}
      >
        <Link2 className="w-3.5 h-3.5" /> ربط
      </Button>
    </div>
  );
}