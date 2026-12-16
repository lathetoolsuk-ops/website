(function () {
  var links = window.BUY_LINKS || {};
  var stores = window.STORE_LINKS || {};

  function btn(href, label, cls) {
    var a = document.createElement('a');
    a.href = href;
    a.className = 'btn ' + cls;
    a.textContent = label;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }

  // Buy buttons on product pages
  document.querySelectorAll('[data-buy]').forEach(function (box) {
    var l = links[box.getAttribute('data-buy')] || {};
    var amazon = l.amazon || stores.amazonStore;
    var ebay = l.ebay || stores.ebayStore;
    if (!amazon && !ebay) return; // keep the "Email us to order" fallback
    var row = document.createElement('p');
    row.className = 'buy-row';
    if (amazon) row.appendChild(btn(amazon, 'Buy on Amazon', 'btn-amazon'));
    if (ebay) row.appendChild(btn(ebay, 'Buy on eBay', 'btn-ebay'));
    box.insertBefore(row, box.firstChild); // "Email us to order" stays underneath
  });

  // "Buy on Amazon" buttons that go to the Amazon store
  // (or to the product's own Amazon listing, if one is set in links.js)
  document.querySelectorAll('[data-amazon-store]').forEach(function (a) {
    var own = (links[a.getAttribute('data-amazon-store')] || {}).amazon;
    var url = own || stores.amazonStore;
    if (url) a.href = url; else a.remove();
  });

  // "Buy on eBay" buttons: the product's own eBay listing if set, else the eBay shop
  document.querySelectorAll('[data-ebay-store]').forEach(function (a) {
    var own = (links[a.getAttribute('data-ebay-store')] || {}).ebay;
    var url = own || stores.ebayStore;
    if (url) a.href = url; else a.remove();
  });

  // Store links in footer / about page
  document.querySelectorAll('[data-stores]').forEach(function (el) {
    if (stores.amazonStore) el.appendChild(btn(stores.amazonStore, 'Our Amazon store', 'btn-amazon btn-small'));
    if (stores.ebayStore) el.appendChild(btn(stores.ebayStore, 'Our eBay shop', 'btn-ebay btn-small'));
  });

  // Email links (address set in links.js)
  var email = window.CONTACT_EMAIL || '';
  document.querySelectorAll('[data-email]').forEach(function (a) {
    if (email) {
      var subj = a.getAttribute('data-subject');
      a.href = 'mailto:' + email + (subj ? '?subject=' + encodeURIComponent(subj) : '');
    }
    if (email) a.textContent = a.getAttribute('data-label').replace('{email}', email);
  });

  // "Write a review" form. Sends to Formspree when REVIEW_FORM_ID is set in
  // links.js; until then it opens an email with the review filled in.
  document.querySelectorAll('[data-review-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData(form);
      if (data.get('_gotcha')) return; // spam bot
      var thanks = form.parentNode.querySelector('.form-thanks');
      var error = form.querySelector('.form-error');
      var done = function () { form.hidden = true; thanks.hidden = false; thanks.scrollIntoView({ block: 'center' }); };
      var id = window.REVIEW_FORM_ID;
      if (!id) {
        var body = 'Product: ' + data.get('product') + '\nName: ' + data.get('name') +
          '\nRating: ' + data.get('rating') + ' stars\n\n' + data.get('review');
        location.href = 'mailto:' + email + '?subject=' + encodeURIComponent(data.get('_subject')) + '&body=' + encodeURIComponent(body);
        done();
        return;
      }
      var button = form.querySelector('button');
      button.disabled = true;
      error.hidden = true;
      fetch('https://formspree.io/f/' + id, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw r; done(); })
        .catch(function () { error.hidden = false; button.disabled = false; });
    });
  });

  // ---------- Cookie banner + Google Analytics ----------
  // GA only loads after the visitor clicks Accept. The choice is remembered
  // in this browser; "Cookie settings" in the footer shows the banner again.
  var GA_ID = window.GA_MEASUREMENT_ID;
  var CONSENT_KEY = 'ltuk-cookie-consent';
  var gaLoaded = false;
  function getConsent() { try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; } }
  function setConsent(v) { try { localStorage.setItem(CONSENT_KEY, v); } catch (e) {} }

  function loadGA() {
    if (gaLoaded || !GA_ID) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }

  function clearGACookies() {
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('_ga') !== 0) return;
      var host = location.hostname.replace(/^www\./, '');
      ['', '; domain=' + host, '; domain=.' + host, '; domain=' + location.hostname].forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  var banner;
  function showBanner() {
    if (!GA_ID) return;
    if (banner) { banner.hidden = false; return; }
    banner = document.createElement('div');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Cookie choice');
    var priv = document.querySelector('a[href$="privacy-policy/"]');
    banner.innerHTML = '<p>Can we use Google Analytics cookies to count visits? No advertising. ' +
      (priv ? '<a href="' + priv.getAttribute('href') + '">Privacy policy</a>' : '') + '</p>' +
      '<p class="cookie-btns"><button type="button" class="btn btn-small" data-consent="accepted">Accept</button>' +
      '<button type="button" class="btn btn-small btn-alt" data-consent="declined">Decline</button></p>';
    banner.addEventListener('click', function (e) {
      var choice = e.target.getAttribute && e.target.getAttribute('data-consent');
      if (!choice) return;
      var was = getConsent();
      setConsent(choice);
      banner.hidden = true;
      if (choice === 'accepted') loadGA();
      else if (was === 'accepted') { clearGACookies(); location.reload(); } // stop GA already running on this page
    });
    document.body.appendChild(banner);
  }

  var consent = getConsent();
  if (consent === 'accepted') loadGA();
  else if (consent !== 'declined') showBanner();
  document.querySelectorAll('[data-cookie-settings]').forEach(function (b) {
    if (!GA_ID) { b.hidden = true; return; }
    b.addEventListener('click', function (e) { e.preventDefault(); showBanner(); });
  });

  // ---------- Track "Buy on Amazon" / "Buy on eBay" clicks ----------
  // Sent to GA as the event "buy_click" (only when the visitor accepted cookies).
  function buttonLocation(a) {
    if (a.closest('.site-header')) return 'header';
    if (a.closest('.site-footer')) return 'footer';
    if (a.closest('.buy')) return 'product_buy_box';
    if (a.closest('.card, .card-btns')) return 'product_card';
    return 'page_body';
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.btn-amazon, a.btn-ebay');
    if (!a || !gaLoaded || !window.gtag) return;
    var box = a.closest('[data-buy]');
    var product = a.getAttribute('data-amazon-store') || a.getAttribute('data-ebay-store') ||
      (box && box.getAttribute('data-buy')) || '';
    var h1 = document.querySelector('.product h1, main h1');
    window.gtag('event', 'buy_click', {
      marketplace: a.classList.contains('btn-ebay') ? 'ebay' : 'amazon',
      product: product || 'store',
      page_title_short: h1 ? h1.textContent.trim().slice(0, 100) : document.title,
      button_location: buttonLocation(a),
      link_url: a.href,
      transport_type: 'beacon',
    });
  }, true);

  // Product photo gallery
  var main = document.querySelector('.gallery .main');
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('.gallery .thumb'));
  var current = 0;
  function show(n) {
    var t = thumbs[n] && thumbs[n].querySelector('img');
    if (!t) return;
    current = n;
    if (t.srcset) { main.srcset = t.srcset; main.sizes = '(max-width: 760px) 100vw, 560px'; } else main.removeAttribute('srcset');
    main.src = t.getAttribute('data-full') || t.src;
    main.setAttribute('data-full', t.getAttribute('data-full') || t.src);
    main.alt = t.alt;
    thumbs.forEach(function (b, i) { b.setAttribute('aria-current', i === n ? 'true' : 'false'); });
  }
  thumbs.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });

  // Tap the main photo to see it full size
  var zoom = document.querySelector('.gallery .zoom');
  if (zoom && main && window.HTMLDialogElement) {
    var box = document.createElement('dialog');
    box.className = 'lightbox';
    box.innerHTML = '<img alt=""><p class="lb-caption"></p>' +
      '<div class="lb-btns">' + (thumbs.length > 1 ? '<button type="button" class="btn btn-small" data-lb="-1">&larr; Previous</button><button type="button" class="btn btn-small" data-lb="1">Next &rarr;</button>' : '') +
      '<button type="button" class="btn btn-small btn-alt" data-lb="close">Close</button></div>';
    document.body.appendChild(box);
    var big = box.querySelector('img'), cap = box.querySelector('.lb-caption');
    var fill = function () { big.src = main.getAttribute('data-full') || main.src; big.alt = main.alt; cap.textContent = main.alt; };
    zoom.addEventListener('click', function () { fill(); box.showModal(); });
    box.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-lb');
      if (a === 'close' || e.target === box) box.close();
      else if (a) { show((current + Number(a) + thumbs.length) % thumbs.length); fill(); }
    });
    box.addEventListener('keydown', function (e) {
      if (thumbs.length < 2) return;
      if (e.key === 'ArrowRight') { show((current + 1) % thumbs.length); fill(); }
      if (e.key === 'ArrowLeft') { show((current - 1 + thumbs.length) % thumbs.length); fill(); }
    });
  }

  // Open the review form when someone follows a link to #write-review
  var rv = document.getElementById('write-review');
  if (rv && location.hash === '#write-review') rv.open = true;
})();
