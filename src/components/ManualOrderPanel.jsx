import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { fetchAll } from '@/lib/fetchAll';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { Plus, Trash2, ShoppingCart } from 'lucide-react';
import { getCurrencySymbol, formatPrice } from '@/lib/partConstants';
import Money from '@/components/Money';
import { findMasterItem, planAdds } from '@/lib/manualOrder';

const findByCode = (masterItems, code) => findMasterItem(masterItems, code, { partial: true });

// Saves a plan from planAdds: new parts are created, parts already on the list get the added quantity.
export async function savePlan(plan) {
  await Promise.all([
    ...plan.creates.map(c => base44.entities.ManualOrderItem.create(c)),
    ...plan.updates.map(u => base44.entities.ManualOrderItem.update(u.id, { quantity: u.quantity })),
  ]);
}

export default function ManualOrderPanel({ vendorId, currency, sarRate, items, onAdded, onDeleted, onUpdated }) {
  const [masterItems, setMasterItems] = useState([]);
  const [quickCode, setQuickCode] = useState('');
  const [quickQty, setQuickQty] = useState('1');
  const [preview, setPreview] = useState(null);
  const [adding, setAdding] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [customItem, setCustomItem] = useState({ item_code: '', description: '', quantity: 1, unit_price: 0 });
  const { toast } = useToast();

  const symbol = getCurrencySymbol(currency);

  useEffect(() => {
    if (vendorId) {
      fetchAll(base44.entities.MasterItem, { vendor_id: vendorId })
        .then(setMasterItems)
        .catch(() => {});
    } else {
      setMasterItems([]);
    }
  }, [vendorId]);

  // Live preview as user types the code
  useEffect(() => {
    const code = quickCode.trim();
    if (!code) { setPreview(null); return; }
    setPreview(findByCode(masterItems, code) || null);
  }, [quickCode, masterItems]);

  const handleQuickAdd = async () => {
    const code = quickCode.trim();
    if (!code) return;
    const item = findByCode(masterItems, code);
    if (!item) {
      toast({ title: 'Not Found', description: 'No master item with this code. Use Custom Item button.', variant: 'destructive' });
      return;
    }
    setAdding(true);
    try {
      const plan = planAdds([{ code: item.mediserv_item_code || item.manufacturer_item_code || code, quantity: parseInt(quickQty, 10) > 0 ? parseInt(quickQty, 10) : 1 }], masterItems, items, vendorId);
      await savePlan(plan);
      onAdded?.();
      setQuickCode('');
      setQuickQty('1');
      setPreview(null);
      toast({ title: plan.updates.length ? 'Quantity added' : 'Added', description: item.description || 'Item added' });
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to add item', variant: 'destructive' });
    }
    setAdding(false);
  };

  const handleAddCustom = async () => {
    if (!customItem.description.trim()) {
      toast({ title: 'Error', description: 'Description is required', variant: 'destructive' });
      return;
    }
    setAdding(true);
    try {
      await base44.entities.ManualOrderItem.create({
        vendor_id: vendorId,
        item_code: customItem.item_code,
        description: customItem.description,
        quantity: Number(customItem.quantity) || 1,
        unit_price: Number(customItem.unit_price) || 0,
      });
      onAdded?.();
      setCustomItem({ item_code: '', description: '', quantity: 1, unit_price: 0 });
      setShowCustom(false);
      toast({ title: 'Added', description: 'Custom item added' });
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to add item', variant: 'destructive' });
    }
    setAdding(false);
  };

  // Saved when the field is left or Enter is pressed, not on every keystroke.
  const handleUpdateQty = async (item, value) => {
    const qty = parseInt(value, 10) > 0 ? parseInt(value, 10) : 1;
    if (qty === Number(item.quantity)) return;
    try {
      await base44.entities.ManualOrderItem.update(item.id, { quantity: qty });
      onUpdated?.(item.id, qty);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to update', variant: 'destructive' });
    }
  };

  const handleDelete = async (id) => {
    try {
      await base44.entities.ManualOrderItem.delete(id);
      onDeleted?.(id);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
    }
  };

  return (
    <Card className="overflow-hidden border-info/30">
      <div className="p-4 border-b bg-info/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-info" />
          <h3 className="font-semibold text-foreground">Manual Order Items</h3>
          <span className="text-sm text-info">({items.length})</span>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowCustom(!showCustom)}>
          <Plus className="w-4 h-4 mr-1" /> Custom Item
        </Button>
      </div>

      <div className="p-4 space-y-3">
        {/* Quick add by code */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Input
              value={quickCode}
              onChange={e => setQuickCode(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleQuickAdd(); }}
              placeholder="Type item code and press Enter..."
              className="h-10 sm:h-9 flex-1 font-mono"
            />
            <Input
              type="number"
              value={quickQty}
              onChange={e => setQuickQty(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleQuickAdd(); }}
              placeholder="Qty"
              className="h-10 sm:h-9 w-20 text-center"
            />
            <Button size="sm" onClick={handleQuickAdd} disabled={adding || !quickCode.trim()}>
              <Plus className="w-4 h-4" /> Add
            </Button>
          </div>
          {/* Live preview */}
          {quickCode.trim() && (
            <div className={`text-xs px-3 py-2 rounded-md border ${preview ? 'bg-success/10 border-success/30 text-success' : 'bg-warning/10 border-warning/30 text-warning'}`}>
              {preview ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium truncate">{preview.description || 'No description'}</span>
                  <span className="shrink-0">{symbol} {formatPrice(preview.unit_price)}</span>
                </div>
              ) : (
                'No matching master item. Use Custom Item to add manually.'
              )}
            </div>
          )}
        </div>

        {/* Custom item form */}
        {showCustom && (
          <div className="p-3 border rounded-lg bg-muted/30 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="Item Code" value={customItem.item_code} onChange={e => setCustomItem({ ...customItem, item_code: e.target.value })} />
              <Input placeholder="Quantity" type="number" value={customItem.quantity} onChange={e => setCustomItem({ ...customItem, quantity: e.target.value })} />
            </div>
            <Input placeholder="Description *" value={customItem.description} onChange={e => setCustomItem({ ...customItem, description: e.target.value })} />
            <div className="flex items-center gap-2">
              <Input placeholder={`Price (${symbol})`} type="number" step="0.01" value={customItem.unit_price} onChange={e => setCustomItem({ ...customItem, unit_price: e.target.value })} />
              <Button size="sm" onClick={handleAddCustom} disabled={adding}>Add</Button>
            </div>
          </div>
        )}

        {/* Manual items table */}
        {items.length > 0 && (
          <div className="overflow-x-auto border rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-2 font-medium">Item Code</th>
                  <th className="text-left p-2 font-medium">Description</th>
                  <th className="text-right p-2 font-medium">Qty</th>
                  <th className="text-right p-2 font-medium">Price</th>
                  <th className="text-right p-2 font-medium">Total</th>
                  <th className="text-center p-2"></th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="p-2 font-mono text-xs">{item.item_code || '-'}</td>
                    <td className="p-2">{item.description || '-'}</td>
                    <td className="p-2">
                      <input
                        type="number"
                        className="w-16 bg-transparent rounded px-1 py-0.5 text-right text-xs focus:bg-white focus:ring-1 focus:ring-primary outline-none"
                        key={`${item.id}-${item.quantity}`}
                        defaultValue={item.quantity}
                        aria-label={`Quantity for ${item.item_code || item.description}`}
                        onBlur={e => handleUpdateQty(item, e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                      />
                    </td>
                    <td className="p-2 text-right text-xs"><Money value={item.unit_price} currency={currency} sarRate={sarRate} emptyText={`${symbol} ${formatPrice(0)}`} /></td>
                    <td className="p-2 text-right text-xs font-medium"><Money value={(Number(item.unit_price) || 0) * (item.quantity || 0)} currency={currency} sarRate={sarRate} emptyText={`${symbol} ${formatPrice(0)}`} /></td>
                    <td className="p-2 text-center">
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(item.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
}