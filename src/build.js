#!/usr/bin/env node
// Builds every page of the static site from src/products.js.
// Usage: node src/build.js   (no dependencies needed)
// Each page is written as <path>/index.html so the URLs match the old
// WordPress site exactly (e.g. /shop/, /product/extra-base-clamp/).
//
// The contact email address is NOT written into the HTML: it is set in
// /assets/links.js (CONTACT_EMAIL) and filled in by /assets/site.js.

const fs = require('fs');
const path = require('path');
const products = require('./products');
const reviews = require('./reviews');
const fmtDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const reviewHtml = ([name, date, text], p) => `<blockquote class="review"><p class="stars">★★★★★</p><p>${esc(text)}</p><footer>${esc(name)} &middot; ${fmtDate(date)}${p ? ` &middot; <a href="${productUrl(p)}">${esc(p.name)}</a>` : ''}</footer></blockquote>`;

const ROOT = path.join(__dirname, '..');
const SITE = 'https://lathetoolsuk.com';
const TODAY = new Date().toISOString().slice(0, 10);

// Store links from /assets/links.js, written straight into each button's href
// so the buttons work even before (or without) the JavaScript loading.
const STORES = (() => {
  const w = {};
  require('vm').runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/links.js'), 'utf8'), { window: w });
  return w.STORE_LINKS || {};
})();
const attr = (u) => String(u).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const AMAZON_HREF = attr(STORES.amazonStore || '/shop/');
const EBAY_HREF = attr(STORES.ebayStore || '/shop/');

// ?v=<hash> on CSS/JS so browsers fetch new copies after each change.
const ver = (f) => require('crypto').createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8);
const asset = (f) => `/${f}?v=${ver(f)}`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A link that site.js turns into a mailto: link. Without JS it goes to the contact page.
// Use {email} in the label to show the address itself.
const mail = (label, { subject = '', cls = '' } = {}) =>
  `<a href="/contact-us/" data-email${subject ? ` data-subject="${esc(subject)}"` : ''}${cls ? ` class="${cls}"` : ''} data-label="${esc(label)}">${esc(label.replace('{email}', 'contact us'))}</a>`;

function layout({ url, title, description, body, jsonld, noindex, image, ogType = 'website' }) {
  const ogImage = SITE + (image || '/wp-content/uploads/2022/12/20230211_124118-Copy-1-scaled.jpg');
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}<link rel="canonical" href="${SITE}${url}">
${noindex ? '<meta name="robots" content="noindex, follow">\n' : ''}<meta property="og:title" content="${esc(title)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:site_name" content="Lathe Tools UK">
<meta property="og:type" content="${ogType}">
<meta property="og:locale" content="en_GB">
${description ? `<meta property="og:description" content="${esc(description)}">\n` : ''}<meta property="og:image" content="${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/wp-content/uploads/2022/12/cropped-favicon-270x270.png">
<link rel="stylesheet" href="${asset('assets/style.css')}">
${(Array.isArray(jsonld) ? jsonld : jsonld ? [jsonld] : []).map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>\n`).join('')}</head>
<body>
<div class="topbar">Free UK mainland delivery</div>
<header class="site-header">
  <a class="logo" href="/"><img src="/wp-content/uploads/2023/10/Lathe-Tools-UK-4-1.png" alt="Lathe Tools UK"></a>
  <nav class="nav">
    <a href="/">Home</a>
    <a href="/shop/">Shop</a>
    <a href="/about-us/">About us</a>
    <a href="/contact-us/">Contact us</a>
  </nav>
  <div class="header-buy"><a class="btn btn-amazon" href="${AMAZON_HREF}" data-amazon-store target="_blank" rel="noopener">Buy on Amazon</a><a class="btn btn-ebay" href="${EBAY_HREF}" data-ebay-store target="_blank" rel="noopener">Buy on eBay</a></div>
</header>
<main>
${body}
</main>
<footer class="site-footer">
  <p><strong>Lathe Tools UK</strong> &middot; Sharpening jigs for woodturners, made in the UK</p>
  <p class="stores" data-stores></p>
  <p>Email: ${mail('{email}')} &middot; Free UK mainland delivery</p>
  <p class="cookie-note">Cookies: we only use Google Analytics (visitor counts and which buttons are clicked), and only if you accept. No advertising cookies. <button type="button" class="link-btn" data-cookie-settings>Cookie settings</button></p>
</footer>
<script src="${asset('assets/links.js')}"></script>
<script src="${asset('assets/site.js')}"></script>
</body>
</html>
`;
}

function write(url, html) {
  const dir = path.join(ROOT, url);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), relativize(html, url));
}

// Turn root links (/shop/, /assets/...) into relative ones so the site works
// both at the domain root and under a subpath such as username.github.io/website/.
function relativize(html, url) {
  const depth = url.split('/').filter(Boolean).length;
  const prefix = depth ? '../'.repeat(depth) : './';
  return html.replace(/(href|src)="\/(?!\/)/g, `$1="${prefix}`).replace(/loading="lazy">/g, 'loading="lazy" decoding="async">');
}

const productUrl = (p) => `/product/${p.slug}/`;
const catUrl = (p) => `/product-category/${p.category.slug}/`;

function buyBox(p) {
  if (!p.inStock) {
    return `<div class="buy"><p class="stock out">Currently out of stock</p>
<p><a class="btn btn-amazon" href="${AMAZON_HREF}" data-amazon-store="${p.slug}" target="_blank" rel="noopener">Buy on Amazon</a><a class="btn btn-ebay" href="${EBAY_HREF}" data-ebay-store="${p.slug}" target="_blank" rel="noopener">Buy on eBay</a> ${mail('Email us about availability', { subject: p.name, cls: 'btn btn-alt' })}</p></div>`;
  }
  return `<div class="buy" data-buy="${p.slug}">
  <p class="fallback">${mail('Email us to order', { subject: 'Order: ' + p.name, cls: 'btn btn-alt' })}</p>
</div>`;
}

function card(p) {
  return `<article class="card">
  <a href="${productUrl(p)}"><img src="${p.images[0]}" alt="${esc(p.name)}" loading="lazy"></a>
  <h3><a href="${productUrl(p)}">${esc(p.name)}</a></h3>
  ${(reviews[p.slug] || []).length ? `<p class="rating">★★★★★ <span>(${reviews[p.slug].length})</span></p>` : ''}
  <p class="price">£${p.price}${p.inStock ? '' : ' <span class="stock out">Out of stock</span>'}</p>
  <p class="card-btns"><a class="btn btn-small" href="${productUrl(p)}">View details</a><a class="btn btn-small btn-amazon" href="${AMAZON_HREF}" data-amazon-store="${p.slug}" target="_blank" rel="noopener">Buy on Amazon</a><a class="btn btn-small btn-ebay" href="${EBAY_HREF}" data-ebay-store="${p.slug}" target="_blank" rel="noopener">Buy on eBay</a></p>
</article>`;
}

function productSchema(p, offer) {
  const r = reviews[p.slug] || [];
  return {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.meta, sku: p.sku || undefined,
    url: SITE + productUrl(p), brand: { '@type': 'Brand', name: 'Lathe Tools UK' }, image: p.images.map((i) => SITE + i), offers: offer,
    ...(r.length ? {
      aggregateRating: { '@type': 'AggregateRating', ratingValue: '5', bestRating: '5', reviewCount: r.length },
      review: r.map(([name, date, text]) => ({ '@type': 'Review', author: { '@type': 'Person', name }, datePublished: date, reviewBody: text, reviewRating: { '@type': 'Rating', ratingValue: '5', bestRating: '5' } })),
    } : {}),
  };
}
const breadcrumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) });

function galleryItem(p) {
  return `<article class="gallery-item">
  <a class="gallery-img" href="${productUrl(p)}"><img src="${p.images[0]}" alt="${esc(p.name)}" loading="lazy"></a>
  <div class="gallery-text">
    <h2><a href="${productUrl(p)}">${esc(p.name)}</a></h2>
    ${(reviews[p.slug] || []).length ? `<p class="rating">★★★★★ <span>${reviews[p.slug].length} review${reviews[p.slug].length > 1 ? 's' : ''}</span></p>` : ''}
    <p>${esc(p.short)}</p>
    <p class="price">£${p.price}</p>
    <p class="card-btns"><a class="btn btn-small" href="${productUrl(p)}">View details</a><a class="btn btn-small btn-amazon" href="${AMAZON_HREF}" data-amazon-store="${p.slug}" target="_blank" rel="noopener">Buy on Amazon</a><a class="btn btn-small btn-ebay" href="${EBAY_HREF}" data-ebay-store="${p.slug}" target="_blank" rel="noopener">Buy on eBay</a></p>
  </div>
</article>`;
}

const grid = (list) => `<div class="grid">\n${list.map(card).join('\n')}\n</div>`;
const byPrice = [...products].sort((a, b) => b.price - a.price);

// ---------- Home ----------
write('/', layout({
  url: '/',
  title: 'Woodturning Sharpening Jigs UK | Gouge & Skew Jigs | Lathe Tools UK',
  description: 'Manufacturers of high quality sharpening jigs for woodturning & wood lathe tools, used by beginners & professionals alike. Made in the UK, free UK mainland delivery.',
  jsonld: [
    { '@context': 'https://schema.org', '@type': 'OnlineStore', '@id': SITE + '/#org', name: 'Lathe Tools UK', url: SITE + '/', logo: SITE + '/wp-content/uploads/2023/10/Lathe-Tools-UK-4-1.png',
      description: 'UK maker of steel sharpening jigs for woodturning gouges, skew chisels, scrapers and parting tools.', areaServed: 'GB',
      sameAs: ['https://www.amazon.co.uk/s?me=AVGWKZRKKEZMF&marketplaceID=A1F83G8C2ARO7P'],
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', availableLanguage: 'English', url: SITE + '/contact-us/' } },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Lathe Tools UK', url: SITE + '/', publisher: { '@id': SITE + '/#org' } },
  ],
  body: `<section class="hero">
  <div>
    <h1>Sharpening jigs for woodturning chisels</h1>
    <p>Designed by a retired engineer and woodturner, made in the UK from steel, and used by beginners and professionals alike.</p>
    <p><a class="btn btn-amazon" href="${AMAZON_HREF}" data-amazon-store target="_blank" rel="noopener">Buy on Amazon</a><a class="btn btn-ebay" href="${EBAY_HREF}" data-ebay-store target="_blank" rel="noopener">Buy on eBay</a></p>
  </div>
  <img src="/wp-content/uploads/2022/12/20230211_124118-Copy-1-scaled.jpg" alt="Gouge sharpening jig on a bench grinder">
</section>
<section class="prose">
  <h2>Why use a sharpening jig?</h2>
  <p>Sharpening bowl, spindle and roughing gouges freehand is hard to get right, and a slip on the grinder can ruin a tool. A poor edge means tear-out and a lot more sanding.</p>
  <p>Our jigs hold the tool at a fixed angle so you get the same uniform bevel every time, including the fingernail (Ellsworth) grind on bowl gouges. With the tool rest and skew attachment you can also sharpen skews, scrapers and parting tools.</p>
</section>
<section class="features">
  <a href="/product/gouge-chisel-sharpening-jig/"><img src="/wp-content/uploads/2022/12/20230211_123828-Copy-2-scaled.jpg" alt="Gouge jig" loading="lazy"><span>Bowl, roughing &amp; spindle gouges</span></a>
  <a href="/product/skew-chisel-sharpening-jig-attachment/"><img src="/wp-content/uploads/2022/12/20230211_123306-scaled.jpg" alt="Skew jig" loading="lazy"><span>Skew chisels</span></a>
  <a href="/product/bench-grinder-tool-rest/"><img src="/wp-content/uploads/2022/12/20230211_130445-Copy-1-scaled.jpg" alt="Tool rest" loading="lazy"><span>Scrapers &amp; parting tools</span></a>
</section>
<section>
  <h2>Our products</h2>
  ${grid(byPrice)}
</section>`,
}));

// ---------- Shop ----------
const SHOP_REVIEWS = [['gouge-chisel-sharpening-jig', 2], ['bench-grinder-tool-rest', 0], ['full-set-of-sharpening-jigs', 2], ['full-set-of-sharpening-jigs', 1], ['gouge-chisel-sharpening-jig', 4], ['bench-grinder-tool-rest', 6]];
write('/shop/', layout({
  url: '/shop/',
  title: 'Shop Woodturning Sharpening Jigs & Tool Rests | Lathe Tools UK',
  description: 'UK-made sharpening jigs for woodturning gouges and skew chisels, plus bench grinder tool rests. Rated 5 stars by our customers. Buy on Amazon.',
  jsonld: { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: byPrice.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + productUrl(p), name: p.name })) },
  body: `<nav class="crumbs"><a href="/">Home</a> / Shop</nav>
<h1>Shop</h1>
<p>Steel sharpening jigs for woodturners, designed and made in the UK. Choose a product for full details and photos, or buy straight from our Amazon store.</p>
<div class="gallery-grid">
${byPrice.map(galleryItem).join('\n')}
</div>
<section class="reviews">
  <h2>What our customers say</h2>
  <p class="rating">★★★★★ <span>Every review on our website is 5 stars</span></p>
  <div class="review-list">${SHOP_REVIEWS.map(([slug, i]) => reviewHtml(reviews[slug][i], products.find((x) => x.slug === slug))).join('\n')}</div>
  <p><a class="btn btn-amazon" href="${AMAZON_HREF}" data-amazon-store target="_blank" rel="noopener">See our products and reviews on Amazon</a><a class="btn btn-ebay" href="${EBAY_HREF}" data-ebay-store target="_blank" rel="noopener">See our products on eBay</a></p>
</section>`,
}));

// ---------- Products & categories ----------
for (const p of products) {
  const offer = { '@type': 'Offer', price: p.price, priceCurrency: 'GBP', availability: 'https://schema.org/' + (p.inStock ? 'InStock' : 'OutOfStock'), url: SITE + productUrl(p) };
  write(productUrl(p), layout({
    url: productUrl(p),
    title: p.title || `${p.name} - Lathe Tools UK`,
    description: p.meta,
    image: p.images[0],
    ogType: 'product',
    jsonld: [productSchema(p, offer), breadcrumbs([['Home', '/'], ['Shop', '/shop/'], [p.name, productUrl(p)]])],
    body: `<nav class="crumbs"><a href="/">Home</a> / <a href="/shop/">Shop</a> / ${esc(p.name)}</nav>
<div class="product">
  <div class="gallery">
    <img class="main" src="${p.images[0]}" alt="${esc(p.name)} for woodturning lathe tools, by Lathe Tools UK" width="600" height="600">
    ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((i, n) => `<img src="${i}" alt="${esc(p.name)}, photo ${n + 1} of ${p.images.length}" loading="lazy">`).join('')}</div>` : ''}
  </div>
  <div class="details">
    <h1>${esc(p.name)}</h1>
    ${(reviews[p.slug] || []).length ? `<p class="rating">★★★★★ <span>Rated 5 out of 5 by ${reviews[p.slug].length} customer${reviews[p.slug].length > 1 ? 's' : ''}</span></p>` : ''}
    <p class="price big">£${p.price}</p>
    <p class="lead">${esc(p.short)}</p>
    ${buyBox(p)}
    <p class="small">Free UK mainland delivery.${p.sku ? ` SKU: ${esc(p.sku)}.` : ''} Category: <a href="${catUrl(p)}">${esc(p.category.name)}</a></p>
  </div>
</div>
<section class="prose">
  <h2>Description</h2>
  ${p.description.map((d) => `<p>${esc(d)}</p>`).join('\n  ')}
  ${p.specs.length ? `<h2>Specifications</h2>\n  <table class="specs">${p.specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>` : ''}
</section>
${(reviews[p.slug] || []).length ? `<section class="reviews">
  <h2>Customer reviews (${reviews[p.slug].length})</h2>
  <div class="review-list">${reviews[p.slug].map((r) => reviewHtml(r)).join('\n')}</div>
  <p class="small">Reviews from customers who bought directly from our old website. See more reviews on <a href="${AMAZON_HREF}" data-amazon-store target="_blank" rel="noopener">our Amazon store</a>.</p>
</section>` : ''}
<section class="write-review" id="write-review">
  <h2>Write a review</h2>
  <p>Bought this from us? We'd love to hear how you got on. Reviews are checked before they appear on the site.</p>
  <form class="review-form" data-review-form>
    <input type="hidden" name="product" value="${esc(p.name)}">
    <input type="hidden" name="_subject" value="New review: ${esc(p.name)}">
    <input type="text" name="_gotcha" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label for="rv-name">Your name</label>
    <input id="rv-name" type="text" name="name" required maxlength="60" autocomplete="name">
    <fieldset class="star-input">
      <legend>Your rating</legend>
      <div class="stars-row">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" id="rv-star${n}" name="rating" value="${n}"${n === 5 ? ' required' : ''}><label for="rv-star${n}" title="${n} star${n > 1 ? 's' : ''}">★</label>`).join('')}</div>
    </fieldset>
    <label for="rv-text">Your review</label>
    <textarea id="rv-text" name="review" rows="5" required maxlength="2000"></textarea>
    <button class="btn" type="submit">Send review</button>
    <p class="form-error" role="alert" hidden>Sorry, your review couldn't be sent just now. Please try again in a moment, or ${mail('email it to us', { subject: 'Review: ' + p.name })}.</p>
  </form>
  <div class="form-thanks" hidden><h3>Thank you for your review!</h3><p>We'll publish it on this page after checking it.</p></div>
</section>
<section>
  <h2>Related products</h2>
  ${grid(products.filter((o) => o !== p).slice(0, 3))}
</section>`,
  }));

  write(catUrl(p), layout({
    url: catUrl(p),
    title: `${p.category.name} - Lathe Tools UK`,
    description: p.meta,
    body: `<nav class="crumbs"><a href="/">Home</a> / <a href="/shop/">Shop</a> / ${esc(p.category.name)}</nav>
<h1>${esc(p.category.name)}</h1>
${grid([p])}`,
  }));
}

// ---------- Removed products: redirect old URLs to the shop ----------
const redirect = (url) => {
  const dir = path.join(ROOT, url);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), relativize(`<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><title>Moved - Lathe Tools UK</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${SITE}/shop/">
<meta http-equiv="refresh" content="0; url=/shop/">
</head><body><p>This product is no longer available. <a href="/shop/">See our shop</a>.</p>
<script>location.replace(document.querySelector('a').href)</script></body></html>
`, url).replace('url=/shop/', 'url=' + '../'.repeat(url.split('/').filter(Boolean).length) + 'shop/'));
};
redirect('/product/cbn-grinding-wheel-6-x-1-5-wide-1-2-arbor-180-grit/');
redirect('/product-category/grinding-wheels/');

// ---------- About ----------
write('/about-us/', layout({
  url: '/about-us/',
  title: 'About Lathe Tools UK | UK-Made Woodturning Sharpening Jigs',
  description: 'Lathe Tools UK is a small British company making affordable steel sharpening jigs for woodturners, designed by a retired engineer. Free UK mainland delivery.',
  jsonld: breadcrumbs([['Home', '/'], ['About us', '/about-us/']]),
  body: `<div class="prose">
<h1>About us</h1>
<p>Lathe Tools UK is a small UK company selling sharpening tools for woodturners at an affordable price.</p>
<p>Our sharpening jigs were designed by a retired engineer who is also a keen woodturner. They are made from high quality steel and will give you the Ellsworth (fingernail) grind on your bowl gouges, and sharp edges on all your other woodturning tools.</p>
<p>We have sold thousands of jigs and have had great feedback from our customers.</p>
<h2>Where to buy</h2>
<p>You can buy our products through our Amazon store. See them all in our <a href="/shop/">shop</a>.</p>
<p class="stores" data-stores></p>
<h2>Free UK mainland delivery</h2>
<p>Delivery is free to UK mainland addresses. Remote areas and other countries may take longer.</p>
<p>Any questions? Email us at ${mail('{email}')}.</p>
</div>`,
}));

// ---------- Contact ----------
write('/contact-us/', layout({
  url: '/contact-us/',
  title: 'Contact Lathe Tools UK | Questions About Our Sharpening Jigs',
  description: 'Email Lathe Tools UK with questions about our woodturning sharpening jigs, fitting them to your bench grinder, or an order.',
  jsonld: [breadcrumbs([['Home', '/'], ['Contact us', '/contact-us/']]), { '@context': 'https://schema.org', '@type': 'ContactPage', url: SITE + '/contact-us/', mainEntity: { '@id': SITE + '/#org' } }],
  body: `<div class="prose">
<h1>Contact us</h1>
<p>Questions about our jigs, fitting them to your grinder, or an order? Send us an email and we'll get back to you.</p>
<p class="contact-email">${mail('Email {email}', { subject: 'Enquiry from lathetoolsuk.com', cls: 'btn' })}</p>
<p>If you bought through Amazon you can also message us there.</p>
</div>`,
}));

// ---------- Old WooCommerce pages (kept so links and the sitemap still work) ----------
const moved = (url, title) => write(url, layout({
  url,
  title: `${title} - Lathe Tools Uk`,
  description: 'Lathe Tools UK products are now sold through Amazon and eBay.',
  body: `<div class="prose">
<h1>${title}</h1>
<p>We no longer take orders on this website. Our sharpening jigs are now sold through Amazon and eBay, with the same free UK mainland delivery.</p>
<p><a class="btn btn-amazon" href="${AMAZON_HREF}" data-amazon-store target="_blank" rel="noopener">Buy on Amazon</a><a class="btn btn-ebay" href="${EBAY_HREF}" data-ebay-store target="_blank" rel="noopener">Buy on eBay</a></p>
<p>If you have a question about a previous order, email ${mail('{email}')}.</p>
</div>`,
}));
moved('/cart/', 'Cart');
moved('/checkout/', 'Checkout');
moved('/my-account/', 'My account');

// ---------- Sitemaps (same file names and URLs as the old Yoast sitemaps) ----------
const urlset = (urls) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'page-sitemap.xml'), urlset(['/', '/cart/', '/checkout/', '/contact-us/', '/my-account/', '/about-us/', '/shop/']));
fs.writeFileSync(path.join(ROOT, 'product-sitemap.xml'), urlset(['/shop/', ...products.map(productUrl)]));
fs.writeFileSync(path.join(ROOT, 'product_cat-sitemap.xml'), urlset(products.map(catUrl)));
const index = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['page-sitemap.xml', 'product-sitemap.xml', 'product_cat-sitemap.xml'].map((s) => `  <sitemap><loc>${SITE}/${s}</loc><lastmod>${TODAY}</lastmod></sitemap>`).join('\n')}
</sitemapindex>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap_index.xml'), index);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), index);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap_index.xml\n`);

// ---------- 404 ----------
fs.writeFileSync(path.join(ROOT, '404.html'), layout({
  url: '/404.html', title: 'Page not found - Lathe Tools UK', noindex: true,
  body: `<div class="prose"><h1>Page not found</h1><p>Sorry, that page doesn't exist. Try the <a href="/shop/">shop</a> or the <a href="/">home page</a>.</p></div>`,
}));

console.log('Built', products.length, 'products,', products.length * 2 + 7, 'pages + 404 + sitemaps');
