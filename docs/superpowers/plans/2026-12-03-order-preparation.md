# Order Preparation Implementation Plan

> For agentic workers: use superpowers:executing-plans. The project has no test runner; verification is `npm run lint`, `npm run typecheck`, `npm run build`.

**Goal:** Add-part dialog, exclude rows, numbered saved orders with history.
**Architecture:** New `PurchaseOrder` entity (items embedded). `excluded` flag on `AnalysisItem`. Pure helpers in `src/lib/orders.js`; UI in `ResultsTable`, `Analysis`, new `OrdersList`.
**Tech Stack:** React, Base44 SDK, shadcn/ui, xlsx, jsPDF.
**Spec:** docs/superpowers/specs/2026-12-03-order-preparation-design.md

## Global Constraints
- Order number per vendor = max existing + 1. Saved orders are delete-only.
- Manual items are deleted after saving an order; excluded rows are not saved.

## Review Focus
- First order for a vendor -> number 1.
- All rows excluded / empty order -> Prepare disabled.
- Partial failure while clearing manual items after save -> order stays saved, warn.
- Re-running analysis -> excluded flags reset (new rows).
- Deleting the latest order -> its number is reused (accepted).

### Task 1: Data + helpers
Files: `base44/entities/PurchaseOrder.jsonc` (create), `base44/entities/AnalysisItem.jsonc` (add `excluded` boolean), `src/lib/orders.js`.
Produces: `nextOrderNumber(orders: {order_number}[]): number`; `buildOrderItems(rows): {item_code, description, quantity, unit_price, source}[]` (skips quantity<=0).
- [ ] Implement; run lint. Commit.

### Task 2: Exclude + add part in Stock Status
Files: `Analysis.jsx` (`handleToggleExcluded(ids, excluded)`), `ResultsTable.jsx` (selection for all rows, Exclude/Restore actions, "Excluded" filter, excluded rows out of totals), Add-part Dialog wrapping `ManualOrderPanel`; remove panel from New Analysis tab.
- [ ] Implement; lint/typecheck/build. Commit.

### Task 3: Prepare order + Orders tab
Files: `Analysis.jsx` (`handlePrepareOrder`), `ResultsTable.jsx` (Prepare button, `onPrepareOrder`), `src/components/OrdersList.jsx`, `exportUtils.js` (optional `orderNumber` arg in Excel/PDF filename and title).
- [ ] Implement; lint/typecheck/build. Commit.
