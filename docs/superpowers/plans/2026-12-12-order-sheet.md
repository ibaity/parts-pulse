# Order Sheet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Stock Status into an order sheet: shortages (stock ≤ minimum) grouped by urgency, consumption-based quantities covering 12 months, fast manual adds (code / pasted list, duplicates merged), a per-part "leave out" tick and an order panel with export.

**Architecture:** Pure logic goes in three small `src/lib` modules with unit tests (quantity math, manual-list planning, sheet grouping). The analysis flow computes monthly consumption from past runs once, at analysis time, and stores it on each AnalysisItem. The UI is a new `OrderSheet` component family that replaces `ResultsTable` on the Stock Status tab.

**Tech Stack:** React 18, Vite, Tailwind + shadcn/ui, Base44 SDK entities, Vitest (added in Task 0).

**Spec:** `docs/superpowers/specs/2026-11-25-order-prep-design.md`

## Global Constraints
- Shortage: `minimum > 0 && current <= minimum`. Minimum 0 is never a shortage.
- Suggested quantity: `ceil(monthly × coverMonths + minimum − current)`, never below 0. No history (`monthly == null`): `minimum − current`, and when `current == minimum` → `minimum`.
- `coverMonths` = `Vendor.order_cover_months`, default **12**. Consumption window = last 12 months of completed runs.
- Part identity is always `catalogCodeKey()` from `src/lib/analysisUtils.js` (D / DL / IMM / T prefixes and leading zeros ignored).
- Engineer stock stays excluded; only `current_stock` (counted warehouses) is used.
- Left-out flag lives on the AnalysisItem (`excluded: true`), so it resets with a new report.
- Keep app identity: existing Tailwind tokens (`primary`, `accent`, `warning`, `critical`, `muted`), Inter, English UI copy.
- Copy fixed by the spec: groups "Out of stock", "At or below minimum", "Added by you"; "Clear added parts"; "Paste a list"; "This order"; "Left out:"; row note "Not in the report — counted as zero"; tag "+N added by you".

## Review Focus
1. Pasted lists from Excel/Outlook: `\r\n` endings, blank lines, a header row ("Item Code Qty"), codes like `D-0064730` → blank/header lines skipped, codes matched by part key.
2. Adding a part already on the manual list under another spelling (`IMM0064730` vs `D0064730`) → quantity added to the existing row, no second row.
3. Quantity typed as `0`, empty, negative or text → saved as 0 for analysis rows (0 = order none), as 1 for manual adds; never NaN.
4. First report for a vendor (no earlier runs) → every row falls back to `minimum − current` (or `minimum` when equal); nothing crashes on empty history.
5. Negative stock in a report (`current = -2`, min 3) → treated as out of stock; quantity = `ceil(m×12 + 3 + 2)`.

---

### Task 0: Test runner

**Files:**
- Modify: `package.json` (devDependency `vitest`, script `"test": "vitest run"`)
- Create: `vitest.config.js` (alias `@` → `./src`, environment `node`; do not load the Base44 Vite plugin)
- Test: `src/lib/__tests__/smoke.test.js`

- [ ] **Step 1:** `npm ci` then `npm i -D vitest@3.2.4`.
- [ ] **Step 2:** Write `smoke.test.js` asserting `catalogCodeKey('IMM-0064730') === '64730'` (imports `@/lib/analysisUtils`).
- [ ] **Step 3:** Run `npm test` — Expected: 1 passed.
- [ ] **Step 4:** Commit `package.json package-lock.json vitest.config.js src/lib/__tests__/smoke.test.js` — "Add Vitest for unit tests".

### Task 1: Order quantity math + shortage rule

**Files:**
- Create: `src/lib/orderQuantity.js`
- Modify: `src/lib/analysisUtils.js` (`stockResult`, `runAnalysis` signature)
- Test: `src/lib/__tests__/orderQuantity.test.js`, `src/lib/__tests__/runAnalysis.test.js`

**Interfaces:**
- Produces:
  - `isShort(current: number, minimum: number) => boolean`
  - `suggestedQuantity({ current, minimum, monthly, coverMonths = 12 }) => number`
  - `monthlyConsumption(runsWithItems: {run, items}[]) => Map<partKey, number>` — uses `computePeriods` from `consumptionFromRuns.js`; a part gets a value only when it appears in at least two runs; value = total drops ÷ (days from first to last run ÷ 30.44), rounded to 1 decimal.
  - `runAnalysis(reportItems, masterItems, enabledWarehouses, { monthlyByKey = new Map(), coverMonths = 12 } = {})` — result rows gain `monthly_consumption: number | null`; `recommended_quantity` uses `suggestedQuantity` when short, else 0; status `critical` when `current <= 0`, `low` when short, else `sufficient`.

- [ ] **Step 1: Write failing tests**
```js
test('stock equal to minimum is short', () => expect(isShort(5, 5)).toBe(true));
test('minimum 0 is never short', () => expect(isShort(0, 0)).toBe(false));
test('above minimum is not short', () => expect(isShort(6, 5)).toBe(false));
test('consumption covers 12 months', () => expect(suggestedQuantity({ current: 5, minimum: 5, monthly: 0.5, coverMonths: 12 })).toBe(6));
test('rounds up', () => expect(suggestedQuantity({ current: 0, minimum: 5, monthly: 2.1 })).toBe(31));
test('no history, below minimum', () => expect(suggestedQuantity({ current: 3, minimum: 5, monthly: null })).toBe(2));
test('no history, at minimum', () => expect(suggestedQuantity({ current: 5, minimum: 5, monthly: null })).toBe(5));
test('negative stock', () => expect(suggestedQuantity({ current: -2, minimum: 3, monthly: 1 })).toBe(17));
test('monthlyConsumption: drop of 6 over ~3 months = 2/mo; single-run part absent', ...);
test('monthlyConsumption: empty history returns empty Map', () => expect(monthlyConsumption([]).size).toBe(0));
// runAnalysis.test.js
test('part at its minimum is listed as low with consumption quantity', ...); // master min 4, report qty 4, monthlyByKey {key: 0.5} → status 'low', recommended_quantity 6, monthly_consumption 0.5
test('master item with minimum 0 absent from report is not listed', ...);
```
- [ ] **Step 2:** `npm test` — Expected: FAIL (module not found).
- [ ] **Step 3:** Implement `orderQuantity.js`; change `stockResult` to take `(itemCode, masterItem, matchedVia, currentStock, warehouseBreakdown, monthly, coverMonths)`; `runAnalysis` looks up `monthlyByKey.get(catalogCodeKey(code)) ?? null`.
- [ ] **Step 4:** `npm test` — Expected: all pass.
- [ ] **Step 5:** Commit — "Count stock at the minimum as short; quantity from 12 months of consumption".

### Task 2: Store consumption, cover months and the left-out flag

**Files:**
- Modify: `base44/entities/AnalysisItem.jsonc` (add `monthly_consumption: number`, `excluded: boolean default false`)
- Modify: `base44/entities/Vendor.jsonc` (add `order_cover_months: number default 12`, title "Order covers (months)")
- Modify: `src/lib/analysisFlow.js` (`analyzeAndSave`)
- Modify: `src/pages/Analysis.jsx` (`withMinimum`)
- Modify: `src/components/VendorDialog.jsx` (number input "Order covers (months)", 1–36)

**Interfaces:**
- Consumes: `monthlyConsumption`, `suggestedQuantity`, `isShort`, new `runAnalysis` options (Task 1).
- Produces: `withMinimum(row, minimum, coverMonths) => { minimum_stock, recommended_quantity, status }` using `row.monthly_consumption`.

- [ ] **Step 1:** In `analyzeAndSave`, before `runAnalysis`: load the vendor (`base44.entities.Vendor.get`), completed runs of the vendor created in the last 365 days excluding the current run, and each run's items via `fetchAll(base44.entities.AnalysisItem, { analysis_run_id }, '-created_date', ['item_code','current_stock','status','warehouse_breakdown','unit_price','description'])`. Append the new results as the last run (`created_date: now`), then `monthlyConsumption` → `runAnalysis(..., { monthlyByKey, coverMonths: vendor.order_cover_months || 12 })`. Step text: "Reading consumption history...". A failure to load history logs a warning and continues with an empty Map.
  - Note: `runAnalysis` must run once without consumption to get current stock for the appended run, then again with `monthlyByKey` (cheap, in memory).
- [ ] **Step 2:** `withMinimum` uses `isShort` + `suggestedQuantity` with the vendor's cover months (Analysis.jsx reads `vendors.find(...)?.order_cover_months || 12`).
- [ ] **Step 3:** Verify: `npm test`, `npm run lint`, `npm run build` — Expected: pass.
- [ ] **Step 4:** Commit — "Save monthly consumption and cover months for order quantities".

### Task 3: Manual list — paste parsing and merge-by-part

**Files:**
- Create: `src/lib/manualOrder.js`
- Modify: `src/components/ManualOrderPanel.jsx` (use `planAdds`; qty saves on blur/Enter, updates local state)
- Modify: `src/pages/Analysis.jsx` (`loadManualItems` uses `fetchAll`, no 200 limit)
- Test: `src/lib/__tests__/manualOrder.test.js`

**Interfaces:**
- Produces:
  - `parsePastedList(text: string) => { code: string, quantity: number }[]` — split on `\r?\n`; fields split on tab, comma, semicolon or 2+ spaces, else single spaces; skip blank lines and lines whose quantity field is non-numeric text *and* whose code has no digit (header rows); missing/invalid qty → 1; same part key twice → quantities summed.
  - `findMasterItem(masterItems, code) => MasterItem | null` (moved from `ManualOrderPanel.findByCode`).
  - `planAdds(entries, masterItems, manualItems) => { creates: ManualOrderItemInput[], updates: {id, quantity}[], notFound: string[] }` — existing manual item with same part key → update with summed quantity; unknown code → create with `description: ''`, `unit_price: 0` and listed in `notFound`.

- [ ] **Step 1: Failing tests**
```js
test('parses tab, comma and spaces; skips header and blanks', () =>
  expect(parsePastedList('Item Code\tQty\r\nD0064730\t4\r\n\r\nIMM0071190, 2\nD0099999')).toEqual([
    { code: 'D0064730', quantity: 4 }, { code: 'IMM0071190', quantity: 2 }, { code: 'D0099999', quantity: 1 }]));
test('same part twice is summed', () => expect(parsePastedList('D0064730 2\nIMM-0064730 3')).toEqual([{ code: 'D0064730', quantity: 5 }]));
test('bad quantity becomes 1', () => expect(parsePastedList('D0064730 abc')[0].quantity).toBe(1));
test('planAdds merges into an existing manual row by part key', () => /* manual {id:'m1', item_code:'D0064730', quantity:2}, entry IMM0064730 ×3 → updates [{id:'m1', quantity:5}], creates [] */);
test('planAdds creates unknown codes and reports them', () => /* → creates 1, notFound ['D0099999'] */);
```
- [ ] **Step 2:** `npm test` — FAIL.
- [ ] **Step 3:** Implement; switch `ManualOrderPanel` single add to `planAdds([{code, quantity}], …)`.
- [ ] **Step 4:** `npm test` — PASS.
- [ ] **Step 5:** Commit — "Merge manual parts by part number and read pasted lists".

### Task 4: Order sheet model

**Files:**
- Create: `src/lib/orderSheet.js`
- Test: `src/lib/__tests__/orderSheet.test.js`

**Interfaces:**
- Produces: `buildOrderSheet(results, manualItems) => { outOfStock: Row[], atMinimum: Row[], added: Row[], included: Row[], leftOut: Row[], partCount: number, total: number }`
  - `Row = { key, source: 'analysis'|'manual', id?, manual_id?, item_code, description, current_stock, minimum_stock, monthly_consumption, unit_price, base_quantity, added_quantity, quantity, excluded, missing, warehouse_breakdown }`
  - Short analysis rows (status `critical`/`low`): `critical` → `outOfStock`, `low` → `atMinimum`, each sorted by `current/minimum` ascending then quantity desc. Manual items whose part key matches a short row add to its `added_quantity` (`quantity = base + added`). Other manual items → `added` (stock/minimum taken from the analysis row of that part if present, else null).
  - `included` = short rows not `excluded` + all `added`; `leftOut` = excluded short rows; `total = Σ quantity × unit_price` over `included`; `missing` = `isMissingFromReport(row)`.

- [ ] **Step 1: Failing tests** — groups split by status; a manual `IMM…` item on a short `D…` part merges (`added_quantity` 2, quantity base+2, not in `added`); excluded row is in `leftOut` and not in `total`; manual item for a part with enough stock lands in `added` with that part's stock.
- [ ] **Step 2:** `npm test` — FAIL. **Step 3:** implement. **Step 4:** `npm test` — PASS.
- [ ] **Step 5:** Commit — "Group the order sheet by urgency and merge manual parts".

### Task 5: Order sheet UI on the Stock Status tab

**Files:**
- Create: `src/components/order/OrderSheet.jsx` (header, groups, rows, open-row details)
- Create: `src/components/order/OrderAddBar.jsx` (code + qty + Add, live preview, "Paste a list")
- Create: `src/components/order/PasteListDialog.jsx` (textarea → preview table Found / On the order — quantity added / Not found — added as new part → "Add parts")
- Create: `src/components/order/OrderPanel.jsx` (desktop sticky panel; mobile sticky bottom bar)
- Modify: `src/pages/Analysis.jsx` (render `OrderSheet` instead of `ResultsTable`; handlers below)
- Modify: `src/lib/exportUtils.js` callers only (pass `included` rows with `recommended_quantity: quantity`)
- Delete: `src/components/ResultsTable.jsx` once nothing imports it (keep `NumberEditor` by moving it to `src/components/order/NumberEditor.jsx`).

**Interfaces:**
- Consumes: `buildOrderSheet` (Task 4), `parsePastedList`/`planAdds`/`findMasterItem` (Task 3), `withMinimum` (Task 2).
- `OrderSheet` props: `{ results, manualItems, masterItems, vendorName, reportDate, currency, sarRate, onAddParts(entries), onUpdateQuantity(row, qty), onUpdateMinimum(analysisId, min), onToggleExcluded(row), onRemoveManual(manualId), onClearManual(), onUploadReport() }`.
- Analysis.jsx handlers: `onToggleExcluded` → `AnalysisItem.update(id, { excluded })` + local state; `onUpdateQuantity` on a merged row saves `max(0, qty − added_quantity)` to the AnalysisItem; `onClearManual` deletes all manual items after an AlertDialog confirm ("Remove all N parts you added?"); `onAddParts` runs `planAdds` then creates/updates and toasts "Added N parts" (+ "M not in the master list").

- [ ] **Step 1:** Build the components to match the approved mockup (desktop grid: tick · part · Stock / min · Monthly use · Order · Line total; mobile two-line rows; order panel). Only the Order input is emphasised (`bg-accent/10 border-accent/40 font-bold`); status is shown only by group headings (dots `bg-critical`, `bg-warning`, `bg-accent`) and red `0` stock.
- [ ] **Step 2:** When there is no analysis yet, the add bar and "Added by you" group still show. Remove the four summary tiles, filter pills, row badges, coloured row borders and footer stats line.
- [ ] **Step 3:** Verify `npm test`, `npm run lint`, `npm run build` — Expected: pass.
- [ ] **Step 4:** Visual check: render `OrderSheet` with fixture data in a temporary Vite entry, screenshot desktop (1280) and mobile (390), compare with the mockup; delete the temporary entry.
- [ ] **Step 5:** Commit — "Show Stock Status as an order sheet with an order panel".
