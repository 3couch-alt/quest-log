# Orders table Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the shop office Requests page into an editable, sortable, draggable spreadsheet of orders.

**Architecture:** Extra columns on `print_requests`; a small pure module for order positions, sorting and money owed; a page script that draws one editable row per order and saves each cell on change; SortableJS for drag.

**Tech Stack:** Plain HTML/CSS/JS, Supabase (existing project `hgxouhzwzhptocbpwolc`), SortableJS 1.15.6 from jsDelivr, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-12-orders-table-design.md`

## Global Constraints

- No build step; no secrets in the repo; customer text is only ever set with `textContent` or `.value`.
- Priority values: `low`, `medium` (default), `high`. Status values unchanged: `new`, `quoted`, `printing`, `ready`, `paid`.
- Visitors may insert only `category, details, email, finish, item, name, needed_by, quantity, phone`.
- Local only until Jeremy says "Push".

## Review Focus

- Order with no quoted price, phone or due date: blank cells, owed shows "—", no NaN.
- Quoted price lower than paid: owed is negative and shown as overpaid, not hidden.
- Two rows with equal sort positions after many drags: renumbered, no lost order.
- Dragging while sorted/filtered: disabled, with a visible note.
- A customer name or notes containing `<img onerror>`: shown as plain text.

---

### Task 1: Order logic (`admin/order.js`)

**Files:**
- Create: `admin/order.js`, `tests/order.test.js`

**Interfaces:**
- Produces (UMD like `calc.js`, global `Order`):
  - `between(prev: number|null, next: number|null): number` — position for a row dropped between neighbours; `null` means no neighbour on that side (`prev` null → `next - 1`; `next` null → `prev + 1`; both null → `0`).
  - `tooClose(prev, next): boolean` — true when both exist and `next - prev < 1e-6`.
  - `renumber(ids: string[]): {id, sort_order}[]` — `sort_order` 1..n in order.
  - `owed(quoted, paid): number|null` — null when quoted is blank, else cents-rounded `quoted - paid`.
  - `rank(priority): number` — high 0, medium 1, low 2, anything else 1.
  - `sortRows(rows, key, dir): row[]` — new array; `key` one of `sort_order, priority, created_at, name, item, needed_by, quoted_price, status`; `dir` `1` or `-1`; blanks always last; stable.

- [ ] **Step 1: Write `tests/order.test.js`** with tests: `between` (two neighbours → midpoint 1.5 for 1 and 2; top → first − 1; bottom → last + 1; empty list → 0), `tooClose` (1 and 1.0000001 true; 1 and 2 false; null false), `renumber(['a','b'])` → `[{id:'a',sort_order:1},{id:'b',sort_order:2}]`, `owed(60,20) === 40`, `owed('',20) === null`, `owed(10,25) === -15`, `owed('19.99','0.01') === 19.98`, `sortRows` by priority high first both directions, blanks last for `needed_by` in both directions, original array not mutated.
- [ ] **Step 2: Run** `node --test tests/` — expect FAIL (`Cannot find module '../admin/order.js'`).
- [ ] **Step 3: Implement `admin/order.js`** per the Interfaces block.
- [ ] **Step 4: Run** `node --test tests/` — expect all pass (calc tests included).

### Task 2: Database and public form

**Files:**
- Modify: `order.html` (optional phone field, sent in the database post)
- Database migration `orders_table_columns` via the Supabase connector

**Interfaces:**
- Produces: `print_requests` columns `phone text (≤30)`, `priority text not null default 'medium'`, `quoted_price numeric(10,2) ≥0 null`, `paid_amount numeric(10,2) not null default 0 ≥0`, `sort_order double precision not null`, default `(-extract(epoch from clock_timestamp()))::double precision`, existing rows backfilled to `-extract(epoch from created_at)`; `grant insert (phone) on print_requests to anon`.

- [ ] **Step 1: Apply the migration.**
- [ ] **Step 2: Verify** with SQL: anon column privileges are the old eight plus `phone`; a new row gets a `sort_order` below every existing one; `priority = 'urgent'` is rejected.
- [ ] **Step 3: Add the phone field** to `order.html` (`<input id="phone" name="phone" type="tel" maxlength="30" autocomplete="tel">`, optional) and `phone: data.phone || null` to the database post body.

### Task 3: Orders page

**Files:**
- Create: `admin/orders.html`, `admin/orders.js`
- Modify: `admin/admin.css`, `admin/shop.js` (nav: Orders), `tests/stub.js` (new columns, update by id, sample rows), `vercel.json` (redirect `/admin/requests.html` → `/admin/orders.html`)
- Delete: `admin/requests.html`, `admin/requests.js`

**Interfaces:**
- Consumes: `Order.*` (Task 1), `Calc.money`, `Shop.db/el/say/requireMember`.
- Produces: page at `admin/orders.html` with the columns in the spec.

- [ ] **Step 1: Page and rows.** One `<tr data-id>` per order; cells are inputs/selects bound to a column name; `change` → `db.from('print_requests').update({col: value}).eq('id', id)` with blanks as `null`; failures shown in the status line and the cell reverted by reloading.
- [ ] **Step 2: Sort, search, filter, totals.** Header click toggles asc/desc on that key; `sort_order` ascending is "my order". Dragging disabled (and a note shown) when sort ≠ my order, search text, or a status filter other than "Everything not paid" … use "All" as the default so nothing hides.
- [ ] **Step 3: Drag.** SortableJS `handle: '.grip'`; on drop compute `Order.between` from the neighbours in the full list; if `Order.tooClose`, `Order.renumber` all ids and update them.
- [ ] **Step 4: Add-an-order form** (details panel): name, phone, email, item, type, quantity, finish, due, quoted, paid, priority, notes.
- [ ] **Step 5: Verify in the preview** with the stub: rows draw, editing a cell logs the right update, dragging logs a `sort_order`, the `<img onerror>` note does not run, a row with blanks shows no NaN, mobile width scrolls sideways.

### Task 4: Mark sold carries more, data, tidy

**Files:**
- Modify: `admin/sales.js` (prefill price from `quoted_price`, phone from `phone`; link text unchanged), `admin/index.html` and any link to `requests.html`
- Database: insert the South Park characters order

- [ ] **Step 1: Update the prefill** and the sign-in/other links; grep for `requests.html`.
- [ ] **Step 2: Insert** South Park characters, qty 4, quoted 30, paid 30, status `paid`, ordered 2026-12-07, finish "Hand-painted" only if Jeremy said so (he said painted about an hour: leave finish blank).
- [ ] **Step 3: Run** `node --test tests/`; check the preview once more; commit locally (not pushed).
