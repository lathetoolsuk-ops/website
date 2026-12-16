# Lathe Tools UK website

A plain HTML/CSS/JavaScript site with no database, replacing the old WooCommerce shop.
Products link out to Amazon and eBay instead of a cart.

Every page keeps the same address as on the old site, and the sitemap files
(`sitemap_index.xml`, `page-sitemap.xml`, `product-sitemap.xml`, `product_cat-sitemap.xml`)
have the same names and list the same URLs, so Google Search Console keeps working.

## Things to fill in

1. **`assets/links.js`**: your contact email, Amazon/eBay store links, and the Amazon and eBay
   listing link for each product. No rebuild needed after editing it.
   A product with no links shows an "Email us to order" button instead.
2. **Product photos**: copy the old site's `wp-content/uploads` folder (from SiteGround File Manager,
   `public_html/wp-content/uploads`) into this repo at `wp-content/uploads/`, keeping the same
   folder structure. Only these files are used:

   - `/wp-content/uploads/2022/12/1-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_123241-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_123252-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_123306-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_123320-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_123442-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_123754-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_123828-Copy-2-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_124118-Copy-1-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_124118-Copy-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_124153-Copy-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_124153-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_124159-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_124819-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_125320-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_125345-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_130137-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_130445-Copy-1-scaled.jpg`
   - `/wp-content/uploads/2022/12/20230211_130445-Copy-scaled.jpg`
   - `/wp-content/uploads/2022/12/3-scaled.jpg`
   - `/wp-content/uploads/2022/12/4-scaled.jpg`
   - `/wp-content/uploads/2022/12/B073VMR3MD.jpeg`
   - `/wp-content/uploads/2022/12/BC.jpg`
   - `/wp-content/uploads/2022/12/FP.jpg`
   - `/wp-content/uploads/2022/12/FS.jpg`
   - `/wp-content/uploads/2022/12/SK.jpg`
   - `/wp-content/uploads/2022/12/SP.jpg`
   - `/wp-content/uploads/2022/12/cropped-favicon-270x270.png`
   - `/wp-content/uploads/2023/04/20230427_160408-scaled.jpg`
   - `/wp-content/uploads/2023/04/20230427_160434-scaled.jpg`
   - `/wp-content/uploads/2023/04/20230427_160440-scaled.jpg`
   - `/wp-content/uploads/2023/04/20230427_160445-scaled.jpg`
   - `/wp-content/uploads/2023/04/20230427_160506-scaled.jpg`
   - `/wp-content/uploads/2023/04/20230427_160509-scaled.jpg`
   - `/wp-content/uploads/2023/04/20230427_160515-scaled.jpg`
   - `/wp-content/uploads/2023/04/20230427_160517-scaled.jpg`
   - `/wp-content/uploads/2023/04/20230427_160537-scaled.jpg`
   - `/wp-content/uploads/2023/04/wide-cbn-wheel-3.jpg`
   - `/wp-content/uploads/2023/04/wide-cbn-wheel.jpg`
   - `/wp-content/uploads/2023/10/Lathe-Tools-UK-4-1.png`

## Changing product text or prices

Edit `src/products.js`, then run `node src/build.js` to regenerate the pages and sitemaps.
(Node.js only, nothing to install.)

- New photos: add them under `wp-content/uploads/`, run `sh src/images.sh` (needs ImageMagick) to make
  the smaller 480px/960px copies, and add a description for each photo to `src/alt.js`.
- Sitemap dates are kept in `src/lastmod.json` and only change when a page's content changes. Commit it.
- Cart, checkout and my-account pages still exist for old links but are marked noindex and left out of the sitemap.

## Hosting

Any static host works (GitHub Pages, Netlify, Cloudflare Pages, or plain web hosting).
Serve the repo root as the site, point `lathetoolsuk.com` at it, and use `404.html` as the not-found page.
