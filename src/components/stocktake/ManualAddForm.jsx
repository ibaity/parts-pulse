import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus } from 'lucide-react';

export default function ManualAddForm({ onAdd }) {
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');

  const submit = (event) => {
    event.preventDefault();
    const itemCode = code.trim();
    if (!itemCode) return;
    onAdd({
      item_code: itemCode,
      description: description.trim(),
      quantity: Math.max(1, Number(quantity) || 1),
    });
    setCode('');
    setDescription('');
    setQuantity('1');
  };

  return (
    <form onSubmit={submit} className="rounded-xl border bg-card p-4 space-y-3 shadow-sm">
      <div>
        <h3 className="text-sm font-semibold">إدخال يدوي</h3>
        <p className="text-[11px] text-muted-foreground">أضف قطعة بدون باركود أو صحّح كمية يدويًا.</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="col-span-2">
          <label className="text-[11px] text-muted-foreground">رقم الصنف</label>
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. 0064730" className="h-9 font-mono" />
        </div>
        <div className="col-span-2">
          <label className="text-[11px] text-muted-foreground">الوصف (اختياري)</label>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="اسم القطعة" className="h-9" />
        </div>
        <div>
          <label className="text-[11px] text-muted-foreground">الكمية</label>
          <Input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="h-9" />
        </div>
        <div className="flex items-end">
          <Button type="submit" className="h-9 w-full rounded-lg gap-1.5" disabled={!code.trim()}>
            <Plus className="w-4 h-4" /> إضافة
          </Button>
        </div>
      </div>
    </form>
  );
}