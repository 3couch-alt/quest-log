# JCY Printing Lodge

The website for JCY Printing Lodge: made-to-order 3D prints. It's plain HTML and CSS with no build tools or dependencies. Open `index.html` in a browser and it works.

**Editing the site yourself?** Step-by-step guide: [docs/editing-the-site.md](docs/editing-the-site.md)

## Pages

```
index.html     Home: hero, latest prints, custom orders, workbench, about the maker
gallery.html   The shop: every print with a price, filterable by category,
               plus Yusiff's prints and painting goals
order.html     Print request form (emails you), price list, what happens next
about.html     About the shop
printing.html  Redirect to gallery.html, so old links to the prints page still work
prices.js      Starting prices for every category (see below)
style.css      All styling. Colors and fonts are the :root variables at the top
lightbox.js    Click-to-enlarge for any <img class="zoomable">
images/        Photos (print-*.jpg are your prints)
```

## Change prices

All prices live in **`prices.js`**. Change a number there and every "from $" on the site updates: the shop cards, home page, order page price list and the top bar.

The numbers typed into the HTML are only a fallback for visitors with JavaScript turned off. Update them if you like, but `prices.js` is what people see.

## Add a print to the shop

1. Save the photo to `images/` as `print-<name>.jpg`, about 900px on the long edge. A 4:5 portrait crop looks best.
2. In `gallery.html`, copy one `<article class="product" ...>` block to the top of the list inside `<div class="products" id="gallery">`. Then change:
   - the image path and the `alt` text
   - the `No.` number (one higher than the last print)
   - the name, the short spec line (color, finish) and the one-line description
   - `data-cat` on the article and `data-price` on the price: one of `masks`, `figures`, `painted`, `custom`, `wall`, `home`, `decor`, `props`
   - the `item=` and `cat=` values in the "Request one" link
3. Bump the count on that category's filter button, and the "26 prints" counts on the shop and home pages.
4. To show it on the home page too, copy the same block into the "Latest prints" grid in `index.html` (without the description line) and drop the oldest one there.

## Order form

The form on `order.html` saves each request to the shop office and sends it to selloutcubicle@gmail.com through [FormSubmit](https://formsubmit.co), which is free and needs no account.

- **One-time setup:** the first time someone submits the form, FormSubmit emails that inbox an activation link. Click it once (send yourself a test request after the site goes live). Requests only come through after that.
- To send requests somewhere else, change the email address in the form's `action` attribute.
- If the form ever fails, visitors are shown the email address instead.

## Shop office (sign-in only)

`jcyprints.com/admin` holds the **Sales** and **Requests** pages.

- Data lives in the Supabase project `jcy-prints`, never in this repo. The key in `shop-config.js` is the public one; database access rules do the protecting.
- **Add a person:** Supabase dashboard > Authentication > Users > Add user (auto confirm), then add their user id to the `shop_members` table. They change the temporary password under **Account**.
- **Remove a person:** delete their row in `shop_members`.
- A free Supabase project pauses after about a week without use. Requests still arrive by email; restore the project in the dashboard.
- Tests: `node --test tests/calc.test.js`

## Hosting

**Vercel:** connect this GitHub repo in Vercel and every push to `main` redeploys.

**GitHub Pages:** in the repo, go to Settings → Pages and set the source to the `main` branch, root folder.

The site lives at jcyprints.com. `vercel.json` redirects the old questlogblog.com address there, and the share-preview tags (`og:url`, `og:image`) point at jcyprints.com.
