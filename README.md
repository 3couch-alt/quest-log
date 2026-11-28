# Side Quest Prints

The website for Side Quest Prints: made-to-order 3D prints. It's plain HTML and CSS with no build tools or dependencies. Open `index.html` in a browser and it works.

## Pages

```
index.html     Home: shop categories with starting prices, custom work, how ordering works
gallery.html   Every print, filterable by category, plus Yusiff's guest prints and painting goals
order.html     Print request form (emails you) and the price list
about.html     About the shop
printing.html  Redirect to gallery.html, so old links to the prints page still work
style.css      All styling. Colors and fonts are the :root variables at the top
lightbox.js    Click-to-enlarge for any <img class="zoomable">
images/        Photos (print-*.jpg are your prints)
```

## Change prices

Prices are placeholders. They live in two places, so change both:

1. `index.html`: the `from $…` line on each category card in the Shop section
2. `order.html`: the "Starting prices" list in the sidebar

## Add a print to the gallery

1. Save the photo to `images/` as `print-<name>.jpg`, about 900px on the long edge. A 3:4 portrait crop looks best.
2. In `gallery.html`, copy one `<figure class="item" ...>` block inside `<div class="gallery" id="gallery">`. Then change:
   - the image path and the `alt` text
   - the title in `<b>` and the caption
   - `data-cat` and the tag text: one of `masks`, `figures`, `painted`, `custom`, `wall`, `home`, `decor`, `props`
   - the `item=` and `cat=` values in the "Request one like this" link

## Order form

The form on `order.html` sends each request to selloutcubicle@gmail.com through [FormSubmit](https://formsubmit.co), which is free and needs no account.

- **One-time setup:** the first time someone submits the form, FormSubmit emails that inbox an activation link. Click it once (send yourself a test request after the site goes live). Requests only come through after that.
- To send requests somewhere else, change the email address in the form's `action` attribute.
- If the form ever fails, visitors are shown the email address instead.

## Hosting

**Vercel:** connect this GitHub repo in Vercel and every push to `main` redeploys.

**GitHub Pages:** in the repo, go to Settings → Pages and set the source to the `main` branch, root folder.

The share-preview tags (`og:url`, `og:image`) still point at questlogblog.com. If you move to a new domain, find and replace `questlogblog.com` in the HTML files.
