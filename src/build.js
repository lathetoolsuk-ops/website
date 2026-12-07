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

const ROOT = path.join(__dirname, '..');
const SITE = 'https://lathetoolsuk.com';
const TODAY = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A link that site.js turns into a mailto: link. Without JS it goes to the contact page.
// Use {email} in the label to show the address itself.
const mail = (label, { subject = '', cls = '' } = {}) =>
  `<a href="/contact-us/" data-email${subject ? ` data-subject="${esc(subject)}"` : ''}${cls ? ` class="${cls}"` : ''} data-label="${esc(label)}">${esc(label.replace('{email}', 'contact us'))}</a>`;

function layout({ url, title, description, body, jsonld, noindex }) {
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
<link rel="icon" href="/wp-content/uploads/2022/12/cropped-favicon-270x270.png">
<link rel="stylesheet" href="/assets/style.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>\n` : ''}</head>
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
  <a class="btn btn-amazon header-amazon" href="/shop/" data-amazon-store target="_blank" rel="noopener">Buy on Amazon</a>
</header>
<main>
${body}
</main>
<footer class="site-footer">
  <p><strong>Lathe Tools UK</strong> &middot; Sharpening jigs for woodturners, made in the UK</p>
  <p class="stores" data-stores></p>
  <p>Email: ${mail('{email}')} &middot; Free UK mainland delivery</p>
</footer>
<script src="/assets/links.js"></script>
<script src="/assets/site.js"></script>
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
  return html.replace(/(href|src)="\/(?!\/)/g, `$1="${prefix}`);
}

const productUrl = (p) => `/product/${p.slug}/`;
const catUrl = (p) => `/product-category/${p.category.slug}/`;

function buyBox(p) {
  if (!p.inStock) {
    return `<div class="buy"><p class="stock out">Currently out of stock</p>
<p><a class="btn btn-amazon" href="/shop/" data-amazon-store="${p.slug}" target="_blank" rel="noopener">Buy on Amazon</a> ${mail('Email us about availability', { subject: p.name, cls: 'btn btn-alt' })}</p></div>`;
  }
  return `<div class="buy" data-buy="${p.slug}">
  <p class="fallback">${mail('Email us to order', { subject: 'Order: ' + p.name, cls: 'btn' })}</p>
</div>`;
}

function card(p) {
  return `<article class="card">
  <a href="${productUrl(p)}"><img src="${p.images[0]}" alt="${esc(p.name)}" loading="lazy"></a>
  <h3><a href="${productUrl(p)}">${esc(p.name)}</a></h3>
  ${p.rating ? `<p class="rating">★★★★★ <span>${p.rating.value} (${p.rating.count})</span></p>` : ''}
  <p class="price">£${p.price}${p.inStock ? '' : ' <span class="stock out">Out of stock</span>'}</p>
  <p class="card-btns"><a class="btn btn-small" href="${productUrl(p)}">View details</a><a class="btn btn-small btn-amazon" href="${productUrl(p)}" data-amazon-store="${p.slug}" target="_blank" rel="noopener">Buy on Amazon</a></p>
</article>`;
}

const grid = (list) => `<div class="grid">\n${list.map(card).join('\n')}\n</div>`;
const byPrice = [...products].sort((a, b) => b.price - a.price);

// ---------- Home ----------
write('/', layout({
  url: '/',
  title: 'Lathe Tools UK | Sharpening Jigs for Woodturning Chisels',
  description: 'Manufacturers of high quality sharpening jigs for woodturning & wood lathe tools, used by beginners & professionals alike.',
  jsonld: { '@context': 'https://schema.org', '@type': 'Organization', name: 'Lathe Tools UK', url: SITE + '/', logo: SITE + '/wp-content/uploads/2023/10/Lathe-Tools-UK-4-1.png' },
  body: `<section class="hero">
  <div>
    <h1>Sharpening jigs for woodturning chisels</h1>
    <p>Designed by a retired engineer and woodturner, made in the UK from steel, and used by beginners and professionals alike.</p>
    <p><a class="btn btn-amazon" href="/shop/" data-amazon-store target="_blank" rel="noopener">Buy on Amazon</a></p>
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
write('/shop/', layout({
  url: '/shop/',
  title: 'Shop - Lathe Tools UK',
  description: 'Sharpening jigs, bench grinder tool rests and CBN grinding wheels for woodturners. Buy on Amazon or eBay.',
  body: `<nav class="crumbs"><a href="/">Home</a> / Shop</nav>
<h1>Shop</h1>
<p>Our jigs are sold through our Amazon store. Choose a product for details, or buy straight from Amazon.</p>
${grid(byPrice)}`,
}));

// ---------- Products & categories ----------
for (const p of products) {
  const offer = { '@type': 'Offer', price: p.price, priceCurrency: 'GBP', availability: 'https://schema.org/' + (p.inStock ? 'InStock' : 'OutOfStock'), url: SITE + productUrl(p) };
  write(productUrl(p), layout({
    url: productUrl(p),
    title: p.title || `${p.name} - Lathe Tools UK`,
    description: p.meta,
    jsonld: { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.short, sku: p.sku || undefined, brand: { '@type': 'Brand', name: 'Lathe Tools UK' }, image: p.images.map((i) => SITE + i), offers: offer },
    body: `<nav class="crumbs"><a href="/">Home</a> / <a href="${catUrl(p)}">${esc(p.category.name)}</a> / ${esc(p.name)}</nav>
<div class="product">
  <div class="gallery">
    <img class="main" src="${p.images[0]}" alt="${esc(p.name)}">
    ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((i, n) => `<img src="${i}" alt="${esc(p.name)} photo ${n + 1}" loading="lazy">`).join('')}</div>` : ''}
  </div>
  <div class="details">
    <h1>${esc(p.name)}</h1>
    ${p.rating ? `<p class="rating">★★★★★ <span>Rated ${p.rating.value} out of 5 by ${p.rating.count} customer${p.rating.count > 1 ? 's' : ''}</span></p>` : ''}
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

// ---------- About ----------
write('/about-us/', layout({
  url: '/about-us/',
  title: 'About us - Lathe Tools Uk',
  description: 'Lathe Tools UK is a small UK company making affordable steel sharpening jigs for woodturners.',
  body: `<div class="prose">
<h1>About us</h1>
<p>Lathe Tools UK is a small UK company selling sharpening tools for woodturners at an affordable price.</p>
<p>Our sharpening jigs were designed by a retired engineer who is also a keen woodturner. They are made from high quality steel and will give you the Ellsworth (fingernail) grind on your bowl gouges, and sharp edges on all your other woodturning tools.</p>
<p>We have sold thousands of jigs and have had great feedback from our customers.</p>
<h2>Where to buy</h2>
<p>You can buy our products through our Amazon and eBay stores. Links are on each <a href="/shop/">product page</a>.</p>
<p class="stores" data-stores></p>
<h2>Free UK mainland delivery</h2>
<p>Delivery is free to UK mainland addresses. Remote areas and other countries may take longer.</p>
<p>Any questions? Email us at ${mail('{email}')}.</p>
</div>`,
}));

// ---------- Contact ----------
write('/contact-us/', layout({
  url: '/contact-us/',
  title: 'Contact Us - Lathe Tools Uk',
  description: 'Get in touch with Lathe Tools UK about our woodturning sharpening jigs.',
  body: `<div class="prose">
<h1>Contact Us</h1>
<p>Questions about our jigs, fitting them to your grinder, or an order? We're happy to help.</p>
<p class="contact-email">${mail('Email {email}', { cls: 'btn' })}</p>
<p>If you bought through Amazon or eBay you can also message us there.</p>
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
<p><a class="btn btn-amazon" href="/shop/" data-amazon-store target="_blank" rel="noopener">Buy on Amazon</a></p>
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
