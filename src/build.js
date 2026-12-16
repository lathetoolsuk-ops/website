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
const ALT = require('./alt');
const fmtDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const reviewHtml = ([name, date, text], p) => `<blockquote class="review"><p class="stars" role="img" aria-label="5 out of 5 stars">★★★★★</p><p>${esc(text)}</p><footer>${esc(name)} &middot; ${fmtDate(date)}${p ? ` &middot; <a href="${productUrl(p)}">${esc(p.name)}</a>` : ''}</footer></blockquote>`;

const ROOT = path.join(__dirname, '..');
const SITE = 'https://lathetoolsuk.com';
const TODAY = new Date().toISOString().slice(0, 10);
// Sitemap <lastmod> dates only change when a page's content really changes
// (Google ignores lastmod if every page claims to change on every build).
const LASTMOD_FILE = path.join(__dirname, 'lastmod.json');
const LASTMOD_OLD = fs.existsSync(LASTMOD_FILE) ? JSON.parse(fs.readFileSync(LASTMOD_FILE, 'utf8')) : {};
const LASTMOD = {};
function track(url, content) {
  const hash = require('crypto').createHash('md5').update(content).digest('hex').slice(0, 12);
  const old = LASTMOD_OLD[url];
  LASTMOD[url] = old && old.hash === hash ? old : { hash, date: TODAY };
}
const lastmod = (url) => (LASTMOD[url] || {}).date || TODAY;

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

// ---------- Images: width/height (stops the page jumping as it loads) and
// smaller copies for phones (made by src/images.sh) ----------
function dims(file) {
  const b = fs.readFileSync(file);
  if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)]; // PNG
  for (let i = 2; i < b.length;) { // JPEG: find the frame header
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + len;
  }
  return [0, 0];
}
const local = (src) => path.join(ROOT, src);
const variant = (src, w) => src.replace(/(\.[a-z]+)$/i, `-${w}w$1`);
function img(src, alt, { sizes = '100vw', lazy = true, cls = '', extra = '' } = {}) {
  const [w, h] = dims(local(src));
  const set = [480, 960].filter((v) => v < w && fs.existsSync(local(variant(src, v)))).map((v) => `${variant(src, v)} ${v}w`);
  const srcset = set.length ? ` srcset="${[...set, `${src} ${w}w`].join(', ')}" sizes="${sizes}"` : '';
  return `<img${cls ? ` class="${cls}"` : ''} src="${src}"${srcset} alt="${esc(alt)}" width="${w}" height="${h}"${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}${extra}>`;
}
const altFor = (p, src) => ALT[path.basename(src)] || p.name;

// Delivery wording (Darren, 2026-12-16). Used on product pages, the about page and the footer.
const DELIVERY_SHORT = 'Free delivery to UK mainland addresses';
const DELIVERY_FULL = 'Free delivery to UK mainland addresses; some remote areas may carry a surcharge. Please allow 3 to 5 working days from your order, unless Amazon shows a different delivery date. Delivery outside the UK is charged by location and takes longer.';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A link that site.js turns into a mailto: link. Without JS it goes to the contact page.
// Use {email} in the label to show the address itself.
const mail = (label, { subject = '', cls = '' } = {}) =>
  `<a href="/contact-us/" data-email${subject ? ` data-subject="${esc(subject)}"` : ''}${cls ? ` class="${cls}"` : ''} data-label="${esc(label)}">${esc(label.replace('{email}', 'contact us'))}</a>`;

const DEFAULT_IMAGE = '/wp-content/uploads/2022/12/20230211_124118-Copy-1-scaled.jpg';
function layout({ url, title, description, body, jsonld, noindex, image, imageAlt, ogType = 'website', ogExtra = '' }) {
  if (!noindex) track(url, title + (description || '') + body);
  const img0 = image || DEFAULT_IMAGE;
  const ogImage = SITE + img0;
  const [ogW, ogH] = dims(local(img0));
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
<meta property="og:image:width" content="${ogW}">
<meta property="og:image:height" content="${ogH}">
<meta property="og:image:alt" content="${esc(imageAlt || 'Lathe Tools UK sharpening jigs on a bench grinder')}">
${ogExtra}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
${description ? `<meta name="twitter:description" content="${esc(description)}">\n` : ''}<meta name="twitter:image" content="${ogImage}">
<meta name="theme-color" content="#2b2118">
<link rel="icon" href="/wp-content/uploads/2022/12/cropped-favicon-270x270.png">
<link rel="apple-touch-icon" href="/wp-content/uploads/2022/12/cropped-favicon-270x270.png">
<link rel="stylesheet" href="${asset('assets/style.css')}">
${(Array.isArray(jsonld) ? jsonld : jsonld ? [jsonld] : []).map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>\n`).join('')}</head>
<body>
<a class="skip-link" href="#main">Skip to main content</a>
<div class="topbar">${DELIVERY_SHORT} &middot; usually 3 to 5 working days</div>
<header class="site-header">
  <a class="logo" href="/"><img src="/wp-content/uploads/2023/10/Lathe-Tools-UK-4-1.png" alt="Lathe Tools UK home" width="1882" height="630"></a>
  <nav class="nav" aria-label="Main">
    <a href="/">Home</a>
    <a href="/shop/">Shop</a>
    <a href="/about-us/">About us</a>
    <a href="/contact-us/">Contact us</a>
  </nav>
  <div class="header-buy"><a class="btn btn-amazon" href="${AMAZON_HREF}" data-amazon-store target="_blank" rel="noopener">Buy on Amazon</a><a class="btn btn-ebay" href="${EBAY_HREF}" data-ebay-store target="_blank" rel="noopener">Buy on eBay</a></div>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <p><strong>Lathe Tools UK</strong> &middot; Sharpening jigs for woodturners, made in the UK</p>
  <nav class="footer-links" aria-label="Products">${products.map((p) => `<a href="${productUrl(p)}">${esc(p.name)}</a>`).join(' ')}</nav>
  <p class="footer-links"><a href="/">Home</a> <a href="/shop/">Shop</a> <a href="/about-us/">About us</a> <a href="/contact-us/">Contact us</a> <a href="/privacy-policy/">Privacy policy</a></p>
  <p class="stores" data-stores></p>
  <p>Email: ${mail('{email}')}</p>
  <p>${DELIVERY_SHORT}, usually 3 to 5 working days. <a href="/about-us/#delivery">Delivery details</a></p>
  <p class="cookie-note">Cookies: we only use Google Analytics (visitor counts and which buttons are clicked), and only if you accept. No advertising cookies. <button type="button" class="link-btn" data-cookie-settings>Cookie settings</button></p>
</footer>
<script src="${asset('assets/links.js')}" defer></script>
<script src="${asset('assets/site.js')}" defer></script>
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
  return html.replace(/(href|src|data-full)="\/(?!\/)/g, `$1="${prefix}`)
    .replace(/srcset="([^"]*)"/g, (m, v) => `srcset="${v.replace(/(^|, )\/(?!\/)/g, `$1${prefix}`)}"`);
}

const productUrl = (p) => `/product/${p.slug}/`;
const catUrl = (p) => `/product-category/${p.category.slug}/`;

function buyBox(p) {
  if (!p.inStock) {
    return `<div class="buy"><p class="stock out">Currently out of stock</p>
<p><a class="btn btn-amazon" href="${AMAZON_HREF}" data-amazon-store="${p.slug}" target="_blank" rel="noopener">Buy on Amazon</a><a class="btn btn-ebay" href="${EBAY_HREF}" data-ebay-store="${p.slug}" target="_blank" rel="noopener">Buy on eBay</a> ${mail('Email us about availability', { subject: p.name, cls: 'btn btn-alt' })}</p></div>`;
  }
  return `<div class="buy" data-buy="${p.slug}">
  <p class="fallback small">Questions? ${mail('Email us', { subject: 'Question: ' + p.name })}</p>
</div>`;
}

function card(p) {
  return `<article class="card">
  <a href="${productUrl(p)}">${img(p.images[0], altFor(p, p.images[0]), { sizes: '(max-width: 760px) 50vw, 250px' })}</a>
  <h3><a href="${productUrl(p)}">${esc(p.name)}</a></h3>
  ${(reviews[p.slug] || []).length ? `<p class="rating"><span class="star-icons" aria-hidden="true">★★★★★</span> <span>(${reviews[p.slug].length} review${reviews[p.slug].length > 1 ? 's' : ''})</span></p>` : ''}
  <p class="price">£${p.price}${p.inStock ? '' : ' <span class="stock out">Out of stock</span>'}</p>
  <p class="card-btns"><a class="btn btn-small" href="${productUrl(p)}">View details</a></p>
</article>`;
}

function productSchema(p, offer) {
  const r = reviews[p.slug] || [];
  return {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.meta, sku: p.sku || undefined,
    url: SITE + productUrl(p), brand: { '@type': 'Brand', name: 'Lathe Tools UK' }, manufacturer: { '@id': SITE + '/#org' },
    category: p.category.name, countryOfOrigin: 'GB', image: p.images.map((i) => SITE + i), offers: offer,
    ...(weightKg(p) ? { weight: { '@type': 'QuantitativeValue', value: weightKg(p), unitCode: 'KGM' } } : {}),
    ...(r.length ? {
      aggregateRating: { '@type': 'AggregateRating', ratingValue: '5', bestRating: '5', reviewCount: r.length },
      review: r.map(([name, date, text]) => ({ '@type': 'Review', author: { '@type': 'Person', name }, datePublished: date, reviewBody: text, reviewRating: { '@type': 'Rating', ratingValue: '5', bestRating: '5' } })),
    } : {}),
  };
}
const weightKg = (p) => { const w = (p.specs.find(([k]) => k === 'Weight') || [])[1]; return w ? parseFloat(w) : 0; };
// Free delivery within the UK, 3 to 5 working days from order (0-1 day handling + 3-4 days transit).
// Only the UK is listed: delivery outside the UK is charged by location, so no price is claimed for it.
const SHIPPING = {
  '@type': 'OfferShippingDetails',
  shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'GBP' },
  shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'GB' },
  deliveryTime: { '@type': 'ShippingDeliveryTime',
    handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
    transitTime: { '@type': 'QuantitativeValue', minValue: 3, maxValue: 4, unitCode: 'DAY' } },
};
const breadcrumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) });

function galleryItem(p, i) {
  return `<article class="gallery-item">
  <a class="gallery-img" href="${productUrl(p)}">${img(p.images[0], altFor(p, p.images[0]), { sizes: '(max-width: 760px) 100vw, 350px', lazy: i > 1 })}</a>
  <div class="gallery-text">
    <h2><a href="${productUrl(p)}">${esc(p.name)}</a></h2>
    ${(reviews[p.slug] || []).length ? `<p class="rating"><span class="star-icons" aria-hidden="true">★★★★★</span> <span>${reviews[p.slug].length} review${reviews[p.slug].length > 1 ? 's' : ''}</span></p>` : ''}
    <p>${esc(p.short)}</p>
    <p class="price">£${p.price}</p>
    <p class="card-btns"><a class="btn btn-small" href="${productUrl(p)}">View details</a><a class="btn btn-small btn-amazon" href="${AMAZON_HREF}" data-amazon-store="${p.slug}" target="_blank" rel="noopener">Buy on Amazon</a><a class="btn btn-small btn-ebay" href="${EBAY_HREF}" data-ebay-store="${p.slug}" target="_blank" rel="noopener">Buy on eBay</a></p>
  </div>
</article>`;
}

// Link mentions of our other products inside description text (first mention only).
const LINK_TERMS = [
  ['gouge sharpening jigs', 'gouge-chisel-sharpening-jig'], ['gouge sharpening jig', 'gouge-chisel-sharpening-jig'], ['gouge jig', 'gouge-chisel-sharpening-jig'],
  ['skew chisel sharpening attachment', 'skew-chisel-sharpening-jig-attachment'], ['bench grinder tool rest', 'bench-grinder-tool-rest'],
  ['extra bases', 'extra-base-clamp'],
];
function linkify(html, self, done) {
  for (const [term, slug] of LINK_TERMS) {
    if (done.has(slug)) continue;
    const re = new RegExp(`\\b(${term})\\b`, 'i');
    if (re.test(html)) { html = html.replace(re, `<a href="/product/${slug}/">$1</a>`); done.add(slug); }
  }
  return html;
}
const bySlug = (s) => products.find((x) => x.slug === s);
const grid = (list) => `<div class="grid">\n${list.map(card).join('\n')}\n</div>`;
const byPrice = [...products].sort((a, b) => b.price - a.price);

const SHOP_REVIEWS = [['gouge-chisel-sharpening-jig', 2], ['bench-grinder-tool-rest', 0], ['full-set-of-sharpening-jigs', 2], ['full-set-of-sharpening-jigs', 1], ['gouge-chisel-sharpening-jig', 4], ['bench-grinder-tool-rest', 6]];

// ---------- Home ----------
write('/', layout({
  url: '/',
  title: 'Woodturning Sharpening Jigs UK | Gouge & Skew Jigs | Lathe Tools UK',
  description: 'UK-made sharpening jigs for woodturning gouges, skew chisels, scrapers and parting tools. Used by beginners and professionals. Free UK mainland delivery.',
  jsonld: [
    { '@context': 'https://schema.org', '@type': 'OnlineStore', '@id': SITE + '/#org', name: 'Lathe Tools UK', url: SITE + '/', logo: SITE + '/wp-content/uploads/2023/10/Lathe-Tools-UK-4-1.png',
      description: 'UK maker of steel sharpening jigs for woodturning gouges, skew chisels, scrapers and parting tools.', areaServed: 'GB',
      sameAs: [STORES.amazonStore, STORES.ebayStore].filter(Boolean),
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', availableLanguage: 'English', url: SITE + '/contact-us/' } },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Lathe Tools UK', alternateName: 'lathetoolsuk.com', url: SITE + '/', inLanguage: 'en-GB', publisher: { '@id': SITE + '/#org' } },
  ],
  body: `<section class="hero">
  <div>
    <h1>Sharpening jigs for woodturning chisels</h1>
    <p>Designed by a retired engineer and woodturner, made in the UK from steel, and used by beginners and professionals alike.</p>
    <p><a class="btn btn-amazon" href="${AMAZON_HREF}" data-amazon-store target="_blank" rel="noopener">Buy on Amazon</a><a class="btn btn-ebay" href="${EBAY_HREF}" data-ebay-store target="_blank" rel="noopener">Buy on eBay</a></p>
  </div>
  ${img(DEFAULT_IMAGE, 'Gouge sharpening jig and bench grinder tool rest fitted to a bench grinder in a woodturning workshop', { lazy: false, sizes: '(max-width: 760px) 100vw, 530px' })}
</section>
<section class="prose">
  <h2>Why use a sharpening jig?</h2>
  <p>Sharpening bowl, spindle and roughing gouges freehand is hard to get right, and a slip on the grinder can ruin a tool. A poor edge means tear-out and a lot more sanding.</p>
  <p>Our jigs hold the tool at a fixed angle so you get the same uniform bevel every time, including the fingernail (Ellsworth) grind on bowl gouges. With the tool rest and skew attachment you can also sharpen skews, scrapers and parting tools.</p>
</section>
<section class="features">
  <a href="/product/gouge-chisel-sharpening-jig/">${img('/wp-content/uploads/2022/12/20230211_123828-Copy-2-scaled.jpg', ALT['20230211_123828-Copy-2-scaled.jpg'], { sizes: '(max-width: 760px) 100vw, 350px' })}<span>Bowl, roughing &amp; spindle gouges</span></a>
  <a href="/product/skew-chisel-sharpening-jig-attachment/">${img('/wp-content/uploads/2022/12/20230211_123306-scaled.jpg', ALT['20230211_123306-scaled.jpg'], { sizes: '(max-width: 760px) 100vw, 350px' })}<span>Skew chisels</span></a>
  <a href="/product/bench-grinder-tool-rest/">${img('/wp-content/uploads/2022/12/20230211_130445-Copy-1-scaled.jpg', ALT['20230211_130445-Copy-1-scaled.jpg'], { sizes: '(max-width: 760px) 100vw, 350px' })}<span>Scrapers &amp; parting tools</span></a>
</section>
<section>
  <h2>Our sharpening jigs and tool rests</h2>
  ${grid(byPrice)}
</section>
<section class="reviews">
  <h2>What our customers say</h2>
  <div class="review-list">${SHOP_REVIEWS.slice(0, 3).map(([slug, i]) => reviewHtml(reviews[slug][i], bySlug(slug))).join('\n')}</div>
  <p><a href="/shop/">See all products and reviews</a></p>
</section>`,
}));

// ---------- Shop ----------
write('/shop/', layout({
  url: '/shop/',
  title: 'Shop Woodturning Sharpening Jigs & Tool Rests | Lathe Tools UK',
  description: 'UK-made sharpening jigs for woodturning gouges and skew chisels, plus bench grinder tool rests. Rated 5 stars by our customers. Buy on Amazon.',
  jsonld: [breadcrumbs([['Home', '/'], ['Shop', '/shop/']]), { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: byPrice.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + productUrl(p), name: p.name })) }],
  body: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / Shop</nav>
<h1>Woodturning sharpening jigs and tool rests</h1>
<p>Steel sharpening jigs for woodturners, designed and made in the UK. Choose a product for full details and photos, or buy straight from Amazon or eBay.</p>
<div class="gallery-grid">
${byPrice.map((p, i) => galleryItem(p, i)).join('\n')}
</div>
<section class="reviews">
  <h2>What our customers say</h2>
  <p class="rating"><span class="star-icons" aria-hidden="true">★★★★★</span> <span>Every review on our website is 5 stars</span></p>
  <div class="review-list">${SHOP_REVIEWS.map(([slug, i]) => reviewHtml(reviews[slug][i], products.find((x) => x.slug === slug))).join('\n')}</div>
  <p><a class="btn btn-amazon" href="${AMAZON_HREF}" data-amazon-store target="_blank" rel="noopener">See our products and reviews on Amazon</a><a class="btn btn-ebay" href="${EBAY_HREF}" data-ebay-store target="_blank" rel="noopener">See our products on eBay</a></p>
</section>`,
}));

// ---------- Products & categories ----------
for (const p of products) {
  const offer = { '@type': 'Offer', price: p.price, priceCurrency: 'GBP', availability: 'https://schema.org/' + (p.inStock ? 'InStock' : 'OutOfStock'), itemCondition: 'https://schema.org/NewCondition', url: SITE + productUrl(p), seller: { '@id': SITE + '/#org' }, shippingDetails: SHIPPING };
  write(productUrl(p), layout({
    url: productUrl(p),
    title: p.title || `${p.name} - Lathe Tools UK`,
    description: p.meta,
    image: p.images[0],
    imageAlt: altFor(p, p.images[0]),
    ogType: 'product',
    ogExtra: `<meta property="product:price:amount" content="${p.price}">\n<meta property="product:price:currency" content="GBP">\n<meta property="product:availability" content="${p.inStock ? 'in stock' : 'out of stock'}">\n<meta property="product:condition" content="new">\n`,
    jsonld: [productSchema(p, offer), breadcrumbs([['Home', '/'], ['Shop', '/shop/'], [p.name, productUrl(p)]])],
    body: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/shop/">Shop</a> / ${esc(p.name)}</nav>
<div class="product">
  <div class="details">
    <h1>${esc(p.name)}</h1>
    ${(reviews[p.slug] || []).length ? `<p class="rating"><a href="#reviews"><span class="star-icons" aria-hidden="true">★★★★★</span> <span>Rated 5 out of 5 by ${reviews[p.slug].length} customer${reviews[p.slug].length > 1 ? 's' : ''}</span></a></p>` : ''}
    <p class="price big">£${p.price}</p>
    <p class="price-note small">Prices on Amazon and eBay can change; the price shown there applies.</p>
    <p class="lead">${esc(p.short)}</p>
    ${buyBox(p)}
  </div>
  <div class="gallery">
    <button type="button" class="zoom" aria-label="Enlarge photo">${img(p.images[0], altFor(p, p.images[0]), { cls: 'main', lazy: false, sizes: '(max-width: 760px) 100vw, 560px', extra: ` data-full="${p.images[0]}"` })}<span class="zoom-hint" aria-hidden="true">Enlarge photo</span></button>
    ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((i) => `<button type="button" class="thumb" aria-label="Show photo: ${esc(altFor(p, i))}">${img(i, altFor(p, i), { sizes: '80px', extra: ` data-full="${i}"` })}</button>`).join('')}</div>` : ''}
  </div>
  <div class="details-more">
    <p class="small">${esc(DELIVERY_FULL)}</p>
    <p class="small">${p.sku ? `SKU: ${esc(p.sku)}. ` : ''}Category: <a href="${catUrl(p)}">${esc(p.category.name)}</a></p>
  </div>
</div>
<section class="prose">
  <h2>Description</h2>
  ${((done) => p.description.map((d) => `<p>${linkify(esc(d), p, done)}</p>`).join('\n  '))(new Set([p.slug]))}
  ${p.specs.length ? `<h2>Specifications</h2>\n  <table class="specs">${p.specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>` : ''}
</section>
${(reviews[p.slug] || []).length ? `<section class="reviews" id="reviews">
  <h2>Customer reviews (${reviews[p.slug].length})</h2>
  <div class="review-list">${reviews[p.slug].map((r) => reviewHtml(r)).join('\n')}</div>
  <p class="small">Reviews from customers who bought directly from our old website. See more reviews on <a href="${AMAZON_HREF}" data-amazon-store target="_blank" rel="noopener">our Amazon store</a> and <a href="${EBAY_HREF}" data-ebay-store target="_blank" rel="noopener">our eBay shop</a>.</p>
</section>` : ''}
<details class="write-review" id="write-review">
  <summary><h2>Write a review</h2></summary>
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
  <div class="form-thanks" hidden><p class="thanks-title"><strong>Thank you for your review!</strong></p><p>We'll publish it on this page after checking it.</p></div>
</details>
<section>
  <h2>You might also need</h2>
  ${grid((p.related || []).map(bySlug).filter(Boolean))}
</section>`,
  }));

  write(catUrl(p), layout({
    url: catUrl(p),
    title: p.category.title || `${p.category.name} - Lathe Tools UK`,
    description: p.category.meta || p.meta,
    image: p.images[0],
    imageAlt: altFor(p, p.images[0]),
    jsonld: [breadcrumbs([['Home', '/'], ['Shop', '/shop/'], [p.category.name, catUrl(p)]]),
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: p.category.name, url: SITE + catUrl(p), mainEntity: { '@type': 'ItemList', itemListElement: [{ '@type': 'ListItem', position: 1, url: SITE + productUrl(p), name: p.name }] } }],
    body: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/shop/">Shop</a> / ${esc(p.category.name)}</nav>
<h1>${esc(p.category.name)}</h1>
${p.category.intro ? `<p class="prose">${esc(p.category.intro)}</p>` : ''}
<h2 class="visually-hidden">Products</h2>
${grid([p])}
<section>
  <h2>Other sharpening jigs and accessories</h2>
  ${grid((p.related || []).map(bySlug).filter(Boolean))}
</section>`,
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
<p>We have sold thousands of jigs and have had great feedback from our customers. Give them a try: we're confident you won't be disappointed!</p>
<h2>Where to buy</h2>
<p>You can buy our products through our Amazon store or our eBay shop. See them all in our <a href="/shop/">shop</a>, where each product has its own Buy on Amazon and Buy on eBay buttons.</p>
<p class="stores" data-stores></p>
<h2 id="delivery">Delivery</h2>
<p>Delivery is free to UK mainland addresses. Some remote areas may carry a surcharge.</p>
<p>Please allow 3 to 5 working days from your order for delivery, unless Amazon shows a different delivery date.</p>
<p>Delivery outside the UK is charged depending on the location and will take longer.</p>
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
<p>If you bought through Amazon or eBay you can also message us there.</p>
</div>`,
}));

// ---------- Privacy policy ----------
write('/privacy-policy/', layout({
  url: '/privacy-policy/',
  title: 'Privacy Policy | Lathe Tools UK',
  description: 'How Lathe Tools UK uses cookies, Google Analytics, review submissions and emails, and your rights over your personal data.',
  jsonld: breadcrumbs([['Home', '/'], ['Privacy policy', '/privacy-policy/']]),
  body: `<div class="prose">
<h1>Privacy policy</h1>
<p>This page explains what personal information this website collects, why, and what you can ask us to do with it. Lathe Tools UK is a small UK business; you can reach us at ${mail('{email}', { subject: 'Privacy question' })}.</p>
<h2>Buying our products</h2>
<p>We don't sell through this website and it has no checkout or customer accounts. When you buy from us on Amazon or eBay, your order and payment details are handled by them under their own privacy policies. We receive what we need to post your order to you.</p>
<h2>Cookies and Google Analytics</h2>
<p>If you click "Accept" on our cookie banner, we use Google Analytics to count visits and see which pages and buttons are used (for example, how many people click "Buy on Amazon"). This sets cookies whose names start with <code>_ga</code>. Google processes this data for us. We don't use advertising cookies and we don't sell data.</p>
<p>If you click "Decline", Google Analytics is not loaded. Your choice is saved in your browser so we don't ask again. You can change it at any time with the "Cookie settings" link at the bottom of every page.</p>
<h2>Reviews you send us</h2>
<p>When you use the "Write a review" form, your name, star rating and review are sent to us through Formspree, a form service, and arrive in our email. We read every review before publishing it. If we publish it, your name (as you typed it), the date and your review appear on the product page. Ask us at any time and we'll remove it.</p>
<h2>Emails</h2>
<p>If you email us, we use your email address and message only to reply to you and help with your order or question. We keep emails only as long as we need them.</p>
<h2>Your rights</h2>
<p>Under UK data protection law you can ask to see the personal data we hold about you, ask us to correct or delete it, or object to how we use it. Email us and we'll respond within one month. If you're unhappy with how we've handled your data, you can complain to the Information Commissioner's Office (ico.org.uk).</p>
<p class="small">Last updated ${fmtDate('2026-12-16')}.</p>
</div>`,
}));

// ---------- Old WooCommerce pages (kept so links and the sitemap still work) ----------
const moved = (url, title) => write(url, layout({
  url,
  title: `${title} - Lathe Tools UK`,
  description: 'Lathe Tools UK products are now sold through Amazon and eBay.',
  noindex: true,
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
// Cart, checkout and my-account still exist (old links work) but are left out of
// the sitemap and marked noindex: they have no content worth ranking.
const IMAGES = { '/': [DEFAULT_IMAGE] };
for (const p of products) IMAGES[productUrl(p)] = p.images;
const urlset = (urls) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${lastmod(u)}</lastmod>${(IMAGES[u] || []).map((i) => `<image:image><image:loc>${SITE}${i}</image:loc></image:image>`).join('')}</url>`).join('\n')}
</urlset>
`;
const SITEMAPS = { 'page-sitemap.xml': ['/', '/contact-us/', '/about-us/', '/shop/', '/privacy-policy/'], 'product-sitemap.xml': ['/shop/', ...products.map(productUrl)], 'product_cat-sitemap.xml': products.map(catUrl) };
const newest = (urls) => urls.map(lastmod).sort().pop();
fs.writeFileSync(path.join(ROOT, 'page-sitemap.xml'), urlset(SITEMAPS['page-sitemap.xml']));
fs.writeFileSync(path.join(ROOT, 'product-sitemap.xml'), urlset(SITEMAPS['product-sitemap.xml']));
fs.writeFileSync(path.join(ROOT, 'product_cat-sitemap.xml'), urlset(SITEMAPS['product_cat-sitemap.xml']));
const index = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['page-sitemap.xml', 'product-sitemap.xml', 'product_cat-sitemap.xml'].map((s) => `  <sitemap><loc>${SITE}/${s}</loc><lastmod>${newest(SITEMAPS[s])}</lastmod></sitemap>`).join('\n')}
</sitemapindex>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap_index.xml'), index);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), index);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap_index.xml\n`);
fs.writeFileSync(LASTMOD_FILE, JSON.stringify(LASTMOD, null, 1) + '\n');

// ---------- 404 ----------
fs.writeFileSync(path.join(ROOT, '404.html'), layout({
  url: '/404.html', title: 'Page not found - Lathe Tools UK', noindex: true,
  description: 'Sorry, that page could not be found. Browse our woodturning sharpening jigs and tool rests instead.',
  body: `<div class="prose"><h1>Page not found</h1><p>Sorry, that page doesn't exist or has moved. Try the <a href="/shop/">shop</a> or the <a href="/">home page</a>, or pick a product below.</p></div>
<section>
  <h2>Our sharpening jigs and tool rests</h2>
  ${grid(byPrice)}
</section>`,
}));

console.log('Built', products.length, 'products,', products.length * 2 + 7, 'pages + 404 + sitemaps');
