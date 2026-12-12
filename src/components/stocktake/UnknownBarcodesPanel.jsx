import UnknownBarcodeRow from '@/components/stocktake/UnknownBarcodeRow';

export default function UnknownBarcodesPanel({ items, onResolve }) {
  const pending = items.filter((item) => item.status !== 'resolved');

  if (pending.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center">
        <p className="text-sm font-medium">لا توجد باركودات للمراجعة</p>
        <p className="text-xs text-muted-foreground mt-1">أي باركود غير معروف يُسجَّل هنا دون إيقاف الجرد.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">اربط كل باركود برقم الصنف ليُحتسب في الجرد.</p>
      {pending.map((item) => (
        <UnknownBarcodeRow key={item.id} item={item} onResolve={onResolve} />
      ))}
    </div>
  );
}