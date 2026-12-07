import { useCallback, useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { fetchAll } from '@/lib/fetchAll';
import { catalogCodeKey } from '@/lib/analysisUtils';
import { loadPreviousCounts } from '@/lib/stocktake';
import { findPartByBarcode, linkBarcodeToPart } from '@/lib/barcodeLookup';

export function useStocktakeSession(sessionId) {
  const [session, setSession] = useState(null);
  const [items, setItems] = useState([]);
  const [unknowns, setUnknowns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastScan, setLastScan] = useState(null);
  const [approving, setApproving] = useState(false);

  const itemsRef = useRef([]);
  const previousRef = useRef(new Map());
  const lastCodeRef = useRef({ code: '', at: 0 });

  itemsRef.current = items;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const record = await base44.entities.StocktakeSession.get(sessionId);
      const [loadedItems, loadedUnknowns, previous] = await Promise.all([
        fetchAll(base44.entities.StocktakeItem, { session_id: sessionId }),
        fetchAll(base44.entities.UnknownBarcode, { session_id: sessionId }),
        loadPreviousCounts(record.warehouse_id, sessionId),
      ]);
      if (cancelled) return;
      previousRef.current = previous.counts;
      setSession(record);
      setItems(loadedItems);
      setUnknowns(loadedUnknowns);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const addOrIncrement = useCallback(
    async ({ code, description, barcode, quantity, method, source }) => {
      const key = catalogCodeKey(code);
      const existing = itemsRef.current.find((item) => catalogCodeKey(item.item_code) === key);
      if (existing) {
        const next = (Number(existing.quantity) || 0) + quantity;
        await base44.entities.StocktakeItem.update(existing.id, { quantity: next });
        const updated = { ...existing, quantity: next };
        setItems((prev) => prev.map((item) => (item.id === existing.id ? updated : item)));
        setLastScan(updated);
        return updated;
      }
      const created = await base44.entities.StocktakeItem.create({
        session_id: sessionId,
        warehouse_id: session.warehouse_id,
        item_code: code,
        barcode: barcode || '',
        description: description || '',
        quantity,
        previous_quantity: previousRef.current.get(key) || 0,
        entry_method: method,
        match_source: source,
      });
      setItems((prev) => [...prev, created]);
      setLastScan(created);
      return created;
    },
    [sessionId, session]
  );

  const recordUnknown = useCallback(
    async (barcode) => {
      const existing = unknowns.find((item) => item.barcode === barcode && item.status !== 'resolved');
      if (existing) {
        const scanCount = (Number(existing.scan_count) || 1) + 1;
        await base44.entities.UnknownBarcode.update(existing.id, { scan_count: scanCount });
        setUnknowns((prev) => prev.map((item) => (item.id === existing.id ? { ...item, scan_count: scanCount } : item)));
        return null;
      }
      const created = await base44.entities.UnknownBarcode.create({
        session_id: sessionId,
        warehouse_id: session.warehouse_id,
        barcode,
        scan_count: 1,
        status: 'pending',
      });
      setUnknowns((prev) => [...prev, created]);
      return null;
    },
    [unknowns, sessionId, session]
  );

  const handleScan = useCallback(
    async (raw) => {
      const value = String(raw || '').trim();
      if (!value || !session) return null;
      const now = Date.now();
      if (lastCodeRef.current.code === value && now - lastCodeRef.current.at < 1500) return null;
      lastCodeRef.current = { code: value, at: now };

      const match = await findPartByBarcode(value);
      if (!match) return recordUnknown(value);
      const saved = await addOrIncrement({
        code: match.item_code,
        description: match.description,
        barcode: value,
        quantity: 1,
        method: 'scan',
        source: match.match_source,
      });
      setLastScan(saved);
      return saved;
    },
    [addOrIncrement, recordUnknown, session]
  );

  const stepItem = useCallback(async (item, delta) => {
    const next = Math.max(0, (Number(item.quantity) || 0) + delta);
    await base44.entities.StocktakeItem.update(item.id, { quantity: next });
    setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, quantity: next } : row)));
    setLastScan((prev) => (prev && prev.id === item.id ? { ...prev, quantity: next } : prev));
  }, []);

  const removeItem = useCallback(async (item) => {
    await base44.entities.StocktakeItem.delete(item.id);
    setItems((prev) => prev.filter((row) => row.id !== item.id));
    setLastScan((prev) => (prev && prev.id === item.id ? null : prev));
  }, []);

  const addManual = useCallback(
    ({ item_code, description, quantity }) =>
      addOrIncrement({
        code: item_code,
        description,
        barcode: '',
        quantity: Number(quantity) || 1,
        method: 'manual',
        source: 'manual',
      }),
    [addOrIncrement]
  );

  const resolveUnknown = useCallback(
    async (unknown, code) => {
      await addOrIncrement({
        code,
        description: '',
        barcode: unknown.barcode,
        quantity: Number(unknown.scan_count) || 1,
        method: 'manual',
        source: 'code',
      });
      await linkBarcodeToPart(unknown.barcode, code);
      await base44.entities.UnknownBarcode.update(unknown.id, { status: 'resolved', resolved_item_code: code });
      setUnknowns((prev) =>
        prev.map((item) => (item.id === unknown.id ? { ...item, status: 'resolved', resolved_item_code: code } : item))
      );
    },
    [addOrIncrement]
  );

  // Approving turns the count into this warehouse's stock snapshot and closes the session.
  const approve = useCallback(
    async (totals) => {
      if (!session) return null;
      setApproving(true);
      const snapshot = await base44.entities.InventorySnapshot.create({
        warehouse_id: session.warehouse_id,
        snapshot_date: session.session_date,
        file_name: 'جرد بالباركود',
        notes: session.notes || '',
        item_count: items.length,
      });
      const records = items.map((item) => ({
        snapshot_id: snapshot.id,
        warehouse_id: session.warehouse_id,
        item_code: item.item_code,
        description: item.description || '',
        quantity: Number(item.quantity) || 0,
      }));
      for (let i = 0; i < records.length; i += 500) {
        await base44.entities.StockRecord.bulkCreate(records.slice(i, i + 500));
      }
      const updated = await base44.entities.StocktakeSession.update(session.id, {
        status: 'approved',
        approved_at: new Date().toISOString(),
        ...totals,
      });
      setSession(updated);
      setApproving(false);
      return updated;
    },
    [items, session]
  );

  return {
    session,
    items,
    unknowns,
    loading,
    lastScan,
    approving,
    handleScan,
    addManual,
    stepItem,
    removeItem,
    resolveUnknown,
    approve,
  };
}