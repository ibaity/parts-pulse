// Next order number of a vendor: one more than its highest saved number (1 for the first order).
export function nextOrderNumber(orders) {
  return orders.reduce((max, o) => Math.max(max, Number(o.order_number) || 0), 0) + 1;
}

// Snapshot lines of an order from the table rows; rows without a quantity are left out.
export function buildOrderItems(rows) {
  return rows
    .filter(r => (Number(r.recommended_quantity) || 0) > 0)
    .map(r => ({
      item_code: r.item_code || '',
      description: r.description || '',
      quantity: Number(r.recommended_quantity) || 0,
      unit_price: Number(r.unit_price) || 0,
      source: r.source === 'manual' ? 'manual' : 'analysis',
    }));
}

export const orderTotal = (items) => items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);
