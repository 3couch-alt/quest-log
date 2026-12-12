# Orders table: spreadsheet-style order tracking

## Intent
Jeremy, Chucky and Yusiff want to keep track of orders in a spreadsheet-style
page behind the shop sign-in, with enough detail to run the business from it:
who ordered, what, when, due date, quoted price, what's been paid, priority,
and a manual order they can drag around.

## Goals
- The existing Requests page becomes **Orders**: one editable row per order.
- Columns: drag handle, priority (low/medium/high), ordered date, customer,
  phone, email, item, type, quantity, finish, due date, quoted price, paid so
  far, owed (worked out), status, notes, Mark sold / Delete.
- Click a cell to edit, each change saves on its own.
- Drag a row by its handle to reorder; the order is saved for all three people.
- Click a column heading to sort; a search box and a status filter. Dragging is
  off while sorted by a column (filtering and searching don't stop it).
- Two lists: **Active** (the default, draggable) and **Completed** (newest first).
  A Complete button moves an order across, Reopen brings it back. Stored as
  `completed_at` (empty = active). Mark sold also completes the order.
- Totals for the rows shown: how many, quoted, still owed.
- Website orders arrive at the top as "new". The public order form gets an
  optional phone field.
- "Mark sold" fills the sale with the item, quantity, name, phone and quoted price.
- The South Park characters order is entered in the Completed list.

## Non-goals
Email or text from the page, invoices, payments, customer accounts, public
order tracking.

## Anti-goals
- A visitor being able to set a price, priority, paid amount or order position.
- A broken page for orders that have no quoted price, phone or due date.

## Constraints
Static site, no build step, existing Supabase project and sign-in. `docs/` and
`tests/` stay off the public site. Phone friendly: the table scrolls sideways,
drag works by touch.

## Approaches
1. **Editable table on the existing requests table (picked).** Same data, same
   sign-in, same "Mark sold" link.
2. Read-only table plus an edit form like Sales: not spreadsheet-like.
3. A Google Sheet: ruled out earlier, no automatic capture of site orders.

## Design
- Database: new columns on `print_requests` (`phone`, `priority`,
  `quoted_price`, `paid_amount`, `sort_order`). The due date is the existing
  `needed_by`. Visitors keep insert rights on their original columns plus
  `phone` only (column-level grant), so nothing else can be set from outside.
- New orders get a `sort_order` smaller than every existing one so they land at
  the top; moving a row sets it to halfway between its new neighbours, and the
  whole list is renumbered if two values get too close.
- `admin/order.js` holds the testable logic (position between neighbours,
  sorting, owed). `admin/orders.js` draws the table. Rows are built with text
  only, so nothing a customer typed runs as HTML.
- Drag and drop uses SortableJS (pinned version, from jsDelivr like the
  database library), which handles touch.
- `admin/requests.html` and `requests.js` are replaced by `orders.html` and
  `orders.js`; the old address redirects.

## Left to the builder
Exact styling, widths and colors, within the existing office look.

## Open
Which earlier orders to enter: only South Park characters was found in the
conversation (already in Sales). Asked Jeremy to name any others.
