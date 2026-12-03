import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ClipboardList, ChevronDown, FileSpreadsheet, FileText, Trash2 } from 'lucide-react';
import moment from 'moment';
import Money from '@/components/Money';

// Saved orders of the selected vendor, newest first. An order is a fixed snapshot: it can be exported or deleted.
export default function OrdersList({ orders, vendorName, onDelete }) {
  const [openId, setOpenId] = useState(null);
  const [confirmOrder, setConfirmOrder] = useState(null);

  const exportOrder = async (order, type) => {
    const { exportPurchaseExcel, exportPurchasePDF } = await import('@/lib/exportUtils');
    const rows = (order.items || []).map(i => ({
      item_code: i.item_code,
      description: i.description,
      current_stock: '-',
      minimum_stock: '-',
      recommended_quantity: i.quantity,
      unit_price: i.unit_price,
      status: i.source === 'manual' ? 'manual' : 'low',
    }));
    const fn = type === 'excel' ? exportPurchaseExcel : exportPurchasePDF;
    fn(rows, vendorName, order.currency, order.sar_rate, order.order_number);
  };

  if (orders.length === 0) {
    return (
      <Card className="p-10 text-center text-muted-foreground">
        <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No saved orders yet. Use "Prepare order" in Stock Status.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      {orders.map(order => {
        const isOpen = openId === order.id;
        return (
          <Card key={order.id} className="shadow-sm overflow-hidden">
            <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <button className="flex items-center gap-3 min-w-0 flex-1 text-left" onClick={() => setOpenId(isOpen ? null : order.id)}>
                <span className="px-2.5 py-1 rounded-md bg-primary/10 text-primary font-bold text-sm tabular-nums">#{order.order_number}</span>
                <span className="text-sm text-muted-foreground">
                  {moment(order.created_date).format('MMM D, YYYY HH:mm')} · {order.item_count} {order.item_count === 1 ? 'item' : 'items'}
                </span>
                <ChevronDown className={`w-4 h-4 ml-auto transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-semibold"><Money value={order.total} currency={order.currency} sarRate={order.sar_rate} /></span>
                <Button size="sm" variant="outline" className="h-8" onClick={() => exportOrder(order, 'excel')}>
                  <FileSpreadsheet className="w-4 h-4 mr-1 text-success" />Excel
                </Button>
                <Button size="sm" variant="outline" className="h-8" onClick={() => exportOrder(order, 'pdf')}>
                  <FileText className="w-4 h-4 mr-1 text-critical" />PDF
                </Button>
                <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setConfirmOrder(order)} aria-label={`Delete order ${order.order_number}`}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
            {isOpen && (
              <div className="border-t overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="text-left p-2 pl-4 font-medium">Item No.</th>
                      <th className="text-left p-2 font-medium">Item</th>
                      <th className="text-right p-2 font-medium">Qty</th>
                      <th className="text-right p-2 font-medium">Unit price</th>
                      <th className="text-right p-2 pr-4 font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(order.items || []).map((i, idx) => (
                      <tr key={idx} className="border-t">
                        <td className="p-2 pl-4 font-mono text-xs font-bold">{i.item_code}</td>
                        <td className="p-2">{i.description || '-'}</td>
                        <td className="p-2 text-right tabular-nums">{i.quantity}</td>
                        <td className="p-2 text-right text-xs"><Money value={i.unit_price} currency={order.currency} sarRate={order.sar_rate} /></td>
                        <td className="p-2 pr-4 text-right text-xs font-medium"><Money value={i.quantity * i.unit_price} currency={order.currency} sarRate={order.sar_rate} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        );
      })}

      <AlertDialog open={!!confirmOrder} onOpenChange={(open) => { if (!open) setConfirmOrder(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete order #{confirmOrder?.order_number}?</AlertDialogTitle>
            <AlertDialogDescription>The saved order is removed for good. If it is the latest one, its number is used again by the next order.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { onDelete(confirmOrder); setConfirmOrder(null); }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
