# Part Plus design system

The source of truth for how the app looks and how we change it. Read this before touching UI. `AGENTS.md` covers Base44 workflow; this file covers design.

## Who it is for

Service engineers and storekeepers who order, count and look up spare parts. They use it on a desktop to prepare orders and on a phone in the stockroom to count. They scan part numbers all day, so scanning speed matters more than decoration.

## Principles

1. **Numbers first.** Part numbers, quantities and prices are the content. Set them in tabular figures, align them right, never truncate them.
2. **One accent, spent on status.** Green is the brand. Amber means *to buy*, red means *critical*, violet means *unknown*. Do not use these colors for decoration.
3. **Quiet surfaces.** One card style, one radius per level (see below). No gradients, no per-card shadow variety.
4. **Phone-ready.** Every page works at 390px wide. Touch targets are at least 40px high.
5. **Same thing, same name.** An action keeps its name through the flow: the "Approve" button produces an "Approved" toast.

## Tokens

All colors come from CSS variables in `src/index.css`. Never write a raw Tailwind palette color (`bg-green-500`) or a hex value in a component. The only allowed hex is the vendor color a user picked (`vendor.color`).

| Role | Token | Use |
|---|---|---|
| Page | `background` | Page background |
| Surface | `card` | Cards, dialogs, tables |
| Brand | `primary` | Header, primary buttons |
| Interactive | `accent` | Links, focus, selected |
| To buy | `warning` | Items to purchase |
| Critical | `critical` | Items below the safe level |
| Unknown | `info` | Items not in the master file |
| Done | `success` | Completed, matched |
| Small text | `accent-ink`, `warning-ink` | Links and status text under 18px on light surfaces. `accent` and `warning` are too light there (about 3.5:1); use the `-ink` twins (4.5:1 or more). |

## Type

- **IBM Plex Sans** for text, **IBM Plex Sans Arabic** as its Arabic partner (same family, so mixed English and Arabic lines sit on one baseline), **IBM Plex Mono** for part numbers and barcodes (`font-mono`).
- Scale: page title `text-2xl font-bold`, section title `font-semibold`, body `text-sm`, secondary `text-xs text-muted-foreground`.
- **No text below 12px.** `text-[10px]` and `text-[11px]` are used about 45 times today; replace them with `text-xs` when you touch the file.
- Numeric columns: `tabular-nums text-right`.
- Line length under 80 characters for any paragraph.
- Do not put an all-caps label above a heading, and do not accent one word of a heading.

## Layout and shape

- Page padding: `p-4 sm:p-8`, vertical rhythm `space-y-6`.
- Radius: `rounded-xl` for cards and dialogs, `rounded-lg` for buttons, inputs and rows, `rounded-full` only for badges and avatars. Do not use `rounded-2xl`, `rounded-md` or `rounded-sm` on new surfaces.
- Shadow: cards use `shadow-sm`. Nothing else casts a shadow except popovers.
- Motion: only in response to a user action (open, expand, confirm). No entrance animations. Respect `prefers-reduced-motion`.

## Shared pieces (use these, do not rebuild them)

| Need | Component |
|---|---|
| Page title, subtitle, actions | `PageHeader` |
| Headline number | `StatCard` |
| Tab-style sections | `SectionTabs` in `Layout.jsx` |
| Sortable table header | `table/SortHeader` |
| Status pill | one `StatusBadge` (move the copy in `Dashboard.jsx` to `components/` when a second page needs it) |
| Empty state | icon chip, one sentence saying what is missing, one link or button that fixes it |

## Language

The app is English, except the Stocktake pages, which are Arabic and right-to-left (`dir="rtl"`). Keep each page in one language. Part numbers, codes and numbers stay left-to-right inside Arabic text (`dir="ltr"` on the element).

## How to change the UI (the process)

Work one page at a time, in the order below. Do not restyle several pages in one change.

1. **Pick one page** and write down the one job it does and the one number or action the user needs first.
2. **Reuse before you build.** Check the shared pieces above. If you need a third copy of something, extract it first.
3. **Change tokens, not classes.** If a color or radius is wrong everywhere, fix it in `src/index.css` or `tailwind.config.js`.
4. **Check the page against the list below.**
5. **Run the gates:** `npm run lint`, `npm run test`, `npm run build`. (`npm run typecheck` already reports about 700 errors on untouched code, so it is not a gate yet; make sure your change adds none.)
6. **Look at it.** Take a screenshot at 390px and 1440px wide with real or realistic data, in loading, empty and filled states. Attach both to the change.

### Page checklist

- [ ] Uses `PageHeader` (or has a stated reason not to)
- [ ] No raw palette colors, no hex, no text under 12px
- [ ] Numbers are tabular and right-aligned
- [ ] Works at 390px: no horizontal page scroll, targets 40px or taller
- [ ] Loading, empty and error states each tell the user what to do next
- [ ] Every control reachable and visible with the keyboard (focus ring shows)
- [ ] Text contrast at least 4.5:1 (muted text on `card` and `background` included)
- [ ] One language per page

### Order of work

1. ~~Stock (Analysis, order sheet)~~ and ~~Consumption~~ done: the daily workflow
2. Parts and Parts Catalog: lookup speed on mobile
3. Stocktake (phone, scanning)
4. Non Stock
5. Dashboard
6. Setup pages (Vendors, Warehouses, Master Files, Device Models)
7. Sign-in and account pages

## Open decisions

- Should Stocktake stay Arabic while the rest of the app is English? Recommended: yes, but add a language switch later rather than mixing per page.
- Dark mode tokens in `src/index.css` are the unmodified shadcn defaults and do not match the green brand. Nothing uses them. Either design them properly or remove the `.dark` block.

## Tools

- **unslop** (plugin, enabled for this project in `.claude/settings.json`): run `/unslop` on a screen to audit it for AI-looking tells (gradients, glows, emoji labels, uneven spacing) and fix them. Use it after a page passes the checklist above, not instead of it. Credit: Damir Sokolovsky, CC BY 4.0.
