# Editing jcyprints.com yourself

The easiest way is to edit right on GitHub's website. There's nothing to
install, and every change you save there goes live on jcyprints.com about a
minute later.

## The basic loop (any change)

1. Go to **github.com/3couch-alt/quest-log** and sign in.
2. Click the file you want to change, for example `gallery.html`.
3. Click the **pencil icon** (top right of the file) to edit.
4. Make your change. Press **Ctrl+F** to find the spot.
5. Click **Commit changes…**, write a short note like "Add dragon print",
   and click **Commit changes** again.
6. Wait 1–2 minutes, open jcyprints.com, and press **Ctrl+F5** to skip your
   browser's saved copy.

**Which file is which page:**

| File | Page |
|---|---|
| `index.html` | Home page |
| `gallery.html` | Shop page |
| `about.html` | About page |
| `order.html` | Request a print page |
| `terms.html` | Terms page |

## Change or add a paragraph

1. Open the page's file and edit it (pencil).
2. Ctrl+F for a few words of the paragraph you want to change.
3. Text sits between `<p>` and `</p>`. Change only the words between them.
4. To add a new paragraph, copy a whole line from `<p>` to `</p>`, paste it on
   the next line, and replace the words.
5. Commit.

**Rules that keep the page from breaking:**

- Never delete the `<` `>` tags or the quote marks around things like
  `class="..."`.
- If you type an ampersand, write it as `&amp;`, so "Masks & figures" becomes
  `Masks &amp; figures`.

## Add a picture

### 1. Get the photo ready

- **Size:** about **675 × 900** for tall shots (the Shop cards are tall) or
  **1200 × 900** for wide ones. In the Windows Photos app, open the photo,
  click **⋯ → Resize image**, and set the long side to 900 or 1200. Or drag it
  onto **squoosh.app**, which also shrinks the file.
- **File size:** aim for under about 150 KB.
- **Name:** lowercase with dashes, no spaces, like `print-dragon.jpg`.

### 2. Upload it

1. On GitHub, open the **images** folder.
2. Click **Add file → Upload files**, drag the photo in, and click
   **Commit changes**.

### 3. Put it on a page

Add a line like this where you want the picture:

```html
<img class="zoomable" src="images/print-dragon.jpg" alt="White 3D-printed dragon curled on a rock" loading="lazy">
```

- `alt` is a short description of the photo, for people using screen readers.
- `class="zoomable"` lets visitors click the photo to see it full size.

## Add a new print to the Shop

1. Upload the photo (above).
2. Edit `gallery.html` and Ctrl+F for `id="gallery"`. Right below it is the
   newest print, a block that starts with `<article class="product"` and ends
   with `</article>`.
3. Copy that whole block and paste it directly above itself.
4. In your copy, change:
   - `src="images/..."`: your photo's file name
   - `alt="..."`: what the photo shows
   - the text in `<h3>` and `</h3>`: the print's name
   - the text in `<p class="spec">`: the short details line
   - the text in `<p class="blurb">`: one or two sentences about it
   - `data-cat="..."` and `data-price="..."`: both get the same category, one
     of `masks`, `figures`, `painted`, `custom`, `wall`, `home`, `decor`,
     `props`
     (Pet statues are the exception: `data-cat="custom"` with
     `data-price="petPainted"` for painted, `data-price="pet"` for unpainted.)
   - in the link `order.html?item=Name+Here&amp;cat=...`: use the print's name
     with `+` instead of spaces, and the same category
5. Update the counts in `gallery.html`. Ctrl+F for `prints, prices` and add 1.
   Then find `All <span class="n">` and add 1, and do the same for the print's
   category button.
6. Commit.
7. **Home page (optional):** `index.html` shows the 8 newest prints. To add it
   there, paste the same block above the first `<article class="product"`,
   delete the last `<article>…</article>` block so it stays at 8, and update
   the counts. There are two "Shop all" numbers, plus the category count. The
   home page cards don't have the blurb line, so you can leave it out.

You don't need to type the price. It fills in automatically from the category.

## Change a price

Edit `prices.js` and change the number next to the category, for example
`painted: 45,`. Every "from $" on the site updates.

Pet statues have their own two prices there: `pet` (unpainted) and
`petPainted` (painted).

## Leave these alone

- **`admin/`, `shop-config.js`, `vercel.json`:** the shop office, the order
  database connection and the hosting settings.
- **`style.css`:** the look of every page. One typo there can affect all of
  them.

## If something breaks

On GitHub, click **Commits** and find your change; you can see exactly what
changed. The quick fix is to edit the file and put the old text back.

You can also just tell Claude "I broke the site" and it will find and fix it.
