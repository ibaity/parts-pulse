import { base44 } from '@/api/base44Client';
import { catalogCodeKey } from '@/lib/analysisUtils';

// Finds the part behind a scanned barcode: a barcode saved on a catalog part, then a part/supplier
// number, then a master item code. Returns null when the barcode is not known to the app.
export async function findPartByBarcode(raw) {
  const value = (raw || '').toString().trim();
  if (!value) return null;
  const key = catalogCodeKey(value);

  const [catalog] = await base44.entities.CatalogEntry.filter(
    { $or: [{ barcode: value }, { code_key: key }, { part_no: value }, { supplier_no: value }] },
    '-created_date',
    1
  );
  if (catalog) {
    return {
      item_code: catalog.code_key || catalogCodeKey(catalog.part_no),
      description: catalog.name || catalog.description || '',
      match_source: catalog.barcode === value ? 'barcode' : 'code',
    };
  }

  const [master] = await base44.entities.MasterItem.filter(
    { $or: [{ mediserv_item_code: value }, { manufacturer_item_code: value }] },
    '-created_date',
    1
  );
  if (master) {
    return {
      item_code: catalogCodeKey(master.mediserv_item_code || master.manufacturer_item_code),
      description: master.description || '',
      match_source: 'code',
    };
  }

  return null;
}

// Saves a barcode onto the catalog part, so the next scan of it is recognised.
export async function linkBarcodeToPart(barcode, itemCode) {
  const key = catalogCodeKey(itemCode);
  const [entry] = await base44.entities.CatalogEntry.filter({ code_key: key }, '-created_date', 1);
  if (entry) await base44.entities.CatalogEntry.update(entry.id, { barcode });
}