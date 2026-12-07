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
    if (!amazon && !l.ebay) return; // keep the "Email us to order" fallback
    var row = document.createElement('p');
    row.className = 'buy-row';
    if (amazon) row.appendChild(btn(amazon, 'Buy on Amazon', 'btn-amazon'));
    if (l.ebay) row.appendChild(btn(l.ebay, 'Buy on eBay', 'btn-ebay'));
    box.insertBefore(row, box.firstChild); // "Email us to order" stays underneath
  });

  // "Buy on Amazon" buttons that go to the Amazon store
  // (or to the product's own Amazon listing, if one is set in links.js)
  document.querySelectorAll('[data-amazon-store]').forEach(function (a) {
    var own = (links[a.getAttribute('data-amazon-store')] || {}).amazon;
    var url = own || stores.amazonStore;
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

  // Product photo gallery
  var main = document.querySelector('.gallery .main');
  document.querySelectorAll('.gallery .thumbs img').forEach(function (t) {
    t.addEventListener('click', function () { main.src = t.src; });
  });
})();
