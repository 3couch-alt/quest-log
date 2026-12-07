# Shop Admin Implementation Plan

> Executed natively in the session that wrote it: the user's "go" asked for the
> build itself.

**Goal:** Sign-in-only sales and print request pages for JCY Printing Lodge.
**Architecture:** Static pages talking to a free Supabase project; row level
security is the only access control that counts.
**Tech Stack:** HTML/CSS/JS, supabase-js from a pinned CDN URL, `node --test`.
**Spec:** `docs/superpowers/specs/2026-12-07-shop-admin-design.md`

## Global Constraints
- No customer data in the repo. No build step.
- Public input is rendered with `textContent` only.
- South Park: 785 g, $13 per 1000 g, sold $30 -> cost 10.21, profit 19.79.

## Review Focus
- Blank hours or grams: no `NaN`, per-hour shows a dash.
- Selling below filament cost: profit shows negative.
- Signed-in user who is not a shop member: reads and writes nothing.
- HTML typed into the public form: shown as text.
- Database down: the order form still emails and reports success.

## Tasks
1. **Database.** Tables `shop_members`, `print_requests`, `sales` (with generated
   `filament_cost`, `profit`), RLS policies. Check as `anon`, as a non-member and
   as a member with SQL inside a rolled-back transaction.
2. **Money math.** `admin/calc.js` exporting `compute({grams, rollPrice,
   rollGrams, soldFor, printHours, paintHours}) -> {filamentCost, profit,
   hours, perHour}` and `money(n) -> string`. Tests first in `tests/calc.test.js`.
3. **Pages.** `admin/index.html`, `sales.html`, `requests.html`, `shop.js`
   (`requireMember()`), `admin.css`, `shop-config.js`. Check in the preview with
   a stand-in client.
4. **Order form.** `order.html` posts to `print_requests` and FormSubmit; success
   if either works.
5. **Finish.** Security advisors, README, South Park row, hand-off steps.
