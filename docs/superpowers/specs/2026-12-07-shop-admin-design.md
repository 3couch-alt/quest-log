# Shop admin: print requests and sales

## Intent
Jeremy, Chucky and Yusiff want to keep track of print requests and what each sale
actually earned, behind a sign-in. First real example: South Park characters (4),
16.4 h printing, about 1 h painting, 785 g from a $13 1 kg roll, sold for $30,
which is $10.21 filament and $19.79 profit.

## Goals
- Sales: date, item, quantity, buyer, optional phone, print hours, paint hours,
  grams used, roll price, price, "for a friend" tick, optional discount of 1 to
  100 percent. What they pay, filament cost, profit and profit per hour are
  worked out. Add, edit, delete. Totals for money in, filament, profit.
- Requests: site requests are saved and still emailed. Status new, quoted,
  printing, ready, paid. Older ones can be typed in. "Mark sold" starts a sale
  filled in from the request and sets it to paid.
- Only the three shop accounts can read anything.

## Non-goals (later)
Expense list, who-is-owed-what, payments, inventory, public price label changes.

## Anti-goals
- Customer names or phone numbers in the repo or readable without signing in.
- A database problem stopping a customer's request from reaching the shop.

## Constraints
Static site on Vercel, no build step. Free Supabase project. `docs/` and `tests/`
are kept off the public site with `.vercelignore`.

## Approaches
1. **Static pages + Supabase (picked).** Free, sign-in and per-row access rules
   built in, no server code.
2. A Google Sheet: no new pages to maintain, but not "pages on the site with an
   account", and no automatic request capture.
3. Server functions on Vercel with our own sign-in: more code and more ways to
   get security wrong.

## Design
- `admin/index.html` sign in; `admin/sales.html`; `admin/requests.html`.
  `admin/shop.js` (client, sign-in guard, change password), `admin/calc.js`
  (money math), `admin/admin.css`, `shop-config.js` (project URL and public key).
- Tables `shop_members`, `print_requests`, `sales`. Row level security: signed-out
  visitors can only insert a new request; everything else needs a user listed in
  `shop_members`. A signed-up stranger sees nothing.
- Accounts are added by Jeremy in the Supabase dashboard with a temporary
  password; each person changes it on the site. Claude never handles passwords.
- `order.html` sends to the database and FormSubmit together, and reports success
  if either one worked.
- Anything typed by the public is shown as plain text, never as HTML.

## Known limit
A free Supabase project pauses after about a week without use. Email delivery of
requests does not depend on it.
