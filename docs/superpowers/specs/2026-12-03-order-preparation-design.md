# Order preparation: add parts, exclude parts, numbered saved orders

## Intent
The Stock Status table shows what to order, but the order is a live list: no numbering, analysis rows cannot be removed, and manual add is hidden in the New Analysis tab. The user wants to prepare numbered orders ("Order #12") and revisit them.

## Goals
- Add a part manually from the Stock Status table.
- Exclude unneeded analysis rows from the order (restorable); delete manual rows (exists).
- "Prepare order" saves an immutable snapshot with a per-vendor sequential number.
- An Orders tab lists saved orders, shows details, exports Excel/PDF with the order number.

## Non-goals
Order status (sent/received), editing or re-opening saved orders, global numbering, multi-user concurrency safety.

## Approaches
A (chosen): one `PurchaseOrder` entity with items embedded as an array. Simple, snapshot is unaffected by later analyses.
B: `PurchaseOrder` + `PurchaseOrderItem`. Queryable per part, but more calls and complexity; not needed now.

## Decisions
- Exclusion: boolean `excluded` on `AnalysisItem`; new analysis resets it. Filter "Excluded" with restore.
- Prepare order: saves non-excluded analysis rows + manual rows; then deletes the manual items so they do not carry into the next order.
- Number = max(order_number for vendor) + 1 (my call; fine for a single user).
- Saved orders are delete-only (my call).
