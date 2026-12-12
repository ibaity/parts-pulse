# Order preparation: faster manual adds + "at minimum = short"

## Intent
Make preparing the next purchase order fast: see the shortages and add the extra parts by hand
in the same place. No tracking after the order is sent (explicit non-goal).

## Goals
- Add manual items directly from the **Stock Status** tab (where the order is reviewed), not only from New Analysis.
- Add many items at once by pasting lines `code  qty` (from Excel / email).
- Adding a code that is already on the manual list adds to its quantity instead of creating a duplicate row.
- Stock **equal to** the minimum counts as a shortage (decided by the user).
- Clear the manual list in one action after the order is sent, so the next order starts empty.
- Stop saving the manual quantity to the database on every keystroke.

## Non-goals / anti-goals
- No "ordered / in transit / received" tracking.
- No new order page or order-draft entity (would duplicate the Stock Status table).
- No pack size / minimum order quantity yet.
- Engineer stock stays excluded from the count.
- Anti-goal: parts with minimum 0 must NOT become shortages (0 ≤ 0) — the new rule only applies when minimum > 0.

## Approaches considered
- **A. Quick-add bar inside Stock Status + bulk paste + merge duplicates + clear list** — chosen.
- B. A + consumption-based quantity — chosen together with A after the user asked for quantities based on consumption.
- C. Separate "Prepare Order" page — rejected; duplicates Stock Status and adds a step.

## Design
1. **Shortage rule** (`src/lib/analysisUtils.js` `stockResult`, `src/pages/Analysis.jsx` `withMinimum`):
   `needsPurchase = min > 0 && current <= min`. Status: `critical` when current ≤ 0, else `low`.
   Manual "stock is enough" hint (`ResultsTable.jsx` `stockIsEnough`) becomes `current > min`.
   Saved analyses keep their old status until re-run; the user re-runs the latest report once (existing Re-run button).
2. **Consumption-based suggested quantity** (user decision: cover one year):
   `suggested = ceil(monthly_consumption × cover_months + min − current)`, never below 0, only for shortage rows.
   - `cover_months`: new Vendor field `order_cover_months`, default **12**, editable per vendor.
   - `monthly_consumption`: average monthly drop in main (counted-warehouse) stock over the completed runs of the
     last 12 months, reusing `computePeriods` from `src/lib/consumptionFromRuns.js` (restocks count as 0, so it
     slightly under-counts periods with deliveries — known limitation).
   - Computed at analysis time in `src/lib/analysisFlow.js` (loads past runs' items with only the needed fields)
     and saved on a new AnalysisItem field `monthly_consumption`, so opening Stock Status stays fast.
     `withMinimum` in `Analysis.jsx` uses the saved value when the minimum is edited.
   - No history (fewer than 2 runs covering the part): fall back to `min − current`; when stock = minimum, suggest `min`.
   - Stock Status shows a "Monthly use" column next to the quantity so the user sees why; quantity stays editable.
   - Consumption only sets **how much** to order; only the minimum decides **what** is short.
   - Existing runs get the new numbers after one Re-run of the latest report.
3. **Quick-add bar in Stock Status**: reuse the code lookup of `ManualOrderPanel` (exact part key, then partial)
   as a compact bar above the Stock Status table; Enter adds; live preview of description + price.
   Shown also when there is no analysis yet. The New Analysis tab keeps its panel.
4. **Bulk paste**: a "Paste list" dialog. Each line = code + optional quantity (tab, comma or spaces; default 1).
   Preview shows found / not found / already on list (qty will be added); not-found lines can be added as custom items
   (code only, no price) or skipped. One click adds all.
5. **Merge duplicates**: on any add, if the part key (`catalogCodeKey`) is already on the manual list, update its quantity
   (old + new) instead of creating a row.
6. **Clear order**: "Clear manual items" button in Stock Status with confirmation; deletes all manual items of the vendor.
7. **Quantity edit**: `ManualOrderPanel` table saves on blur/Enter (like `NumberEditor`), not on each keystroke,
   and updates local state instead of reloading the whole list.
8. Manual list load limit 200 → load all (`fetchAll`).


## Left to the builder
Exact layout of the bar/dialog, toast wording, splitting helpers into `src/lib`.

## Stock Status layout (approved: mockup "A + C combined")
The Stock Status tab becomes an order sheet. Mockup screenshots were reviewed with the user.

- **Header**: "Order for <vendor>", report date, link to upload a newer report. The four summary tiles,
  the five filter pills and the footer stats line are removed.
- **Add bar** directly under the header: code + qty + Add, and "Paste a list" (design items 3–4).
- **Search** box (code or name).
- **Three groups** instead of filters/badges/coloured row borders:
  1. Out of stock (red dot) — includes "Not in the report — counted as zero" as a small note on the row.
  2. At or below minimum (amber dot).
  3. Added by you (green dot) with "Clear added parts" — manual parts that are not already short.
  A manual part whose part key is already short merges into that row: "+N added by you", its quantity added to the row's order.
- **Row columns** (desktop): include tick · part (code, description below) · Stock / min (`3 / 5`, red when 0) ·
  Monthly use · Order (the one emphasised field, editable) · Line total. Unit price, warehouse breakdown, the editable
  minimum and the quantity formula show when the row is opened. Manual rows have a remove (✕) instead of the tick.
- **Include tick**: unticking leaves a part out of this order (row dimmed, total "—"). Left-out parts are remembered
  for the shown analysis run only (stored on the AnalysisItem, e.g. `excluded: true`) and reset with a new report.
- **"This order" panel** on the right (sticky): included parts with quantities grouped "From the report" / "Added by you",
  "Left out: …", part count, total, Export Excel / PDF. Export contains included parts only, in the sheet's order.
- **Mobile**: rows show code/description + "Stock x / y · n/mo" on the left, quantity and line total on the right;
  the order panel becomes a sticky bottom bar (part count, total, Export) instead of repeating the list.
- App identity (green palette, Inter, English UI) is kept.
