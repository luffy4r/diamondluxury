'use strict';

/* ==========================================================================
   DIAMOND LUXURY — Application vitrine
   ========================================================================== */

const API_BASE = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://dlback-97h3.onrender.com';

const IMG_FAVICON = 'assets/IMG_7657.jpeg';
const IMG_LOGO_FULL = 'assets/IMG_7657.jpeg';
const IMG_LOGO_MARK = 'assets/IMG_7657.jpeg';

const STORES = [
  { label: 'Dely Brahim, Alger', url: 'https://maps.app.goo.gl/9hcaUQdDw8jSVwAY9' },
  { label: 'City Center, Alger', url: 'https://maps.app.goo.gl/puhCx3tUz9fS8rWA9' },
  { label: 'Park Mall, Sétif', url: 'https://maps.app.goo.gl/f7Liazjt8RhvCJEu9' }
];

const OPENING_HOURS = 'Tous les jours · 9h – minuit';

/* Logos / initiales des transporteurs.
   Pour afficher un vrai logo, renseignez simplement `logo` avec une URL
   (fichier local ou hébergé) : il remplacera les initiales automatiquement. */
const CARRIER_LOGOS = {
  yalidine: { match: /yalidine/i, name: 'Yalidine Express', initials: 'YA', logo: 'https://zimou.express/storage/5906/1twbrw8xoMWK1h9sdRhKdI1JQBkBqHpggcOytFDY.svg', color: '#0f6b3a', bg: '#e7f3ea' },
  noest: { match: /noest/i, name: 'Noest Express', initials: 'NO', logo: 'https://zimou.express/storage/5916/8zd2kfjvZbrvtUYQFUBpwKPmPK2m0yQvM3ITjYFd.svg', color: '#1d4ed8', bg: '#e8eefc' },
  zr: { match: /\bzr\b/i, name: 'ZR Express', initials: 'ZR', logo: 'https://zimou.express/storage/5902/0Q2ELStA5D4OdfncOY3zVvPSUijoLVknT1eEzyTv.svg', color: '#b45309', bg: '#fdf1e3' },
  dhd: { match: /\bdhd\b/i, name: 'DHD Express', initials: 'DHD', logo: 'https://zimou.express/storage/5913/3Wztz7vZNPTnXGSZpC4ew6KaHwX82Tmi2OEcahTz.svg', color: '#7c2d12', bg: '#fbeae3' },
  anderson: { match: /anderson/i, name: 'Anderson Express', initials: 'AN', logo: 'https://zimou.express/storage/5922/401VLgCQ3l7Kw97GnYZTwJlymnm1awY36cOghllI.svg', color: '#6d28d9', bg: '#f0e9fd' },
  zimou: { match: /zimou/i, name: 'Zimou Express', initials: 'ZE', logo: 'https://zimou.express/storage/5921/kgpDluZg45cjgvWacRcAnV6mEHwgRFG5dmAEB6AB.svg', color: '#0f766e', bg: '#e6f4f1' },
  default: { match: null, name: 'Partenaire Point Relais', initials: 'PR', logo: 'https://zimou.express/storage/5277/mKNdCFtYI5T9WW60HhrMMr1xDFGVTAkEgjveVwWc.svg', color: '#8a6a1f', bg: '#f7f0dc' },
maystro: { match: /maystro/i, name: 'Maystro Delivery', initials: 'MA', logo: 'https://zimou.express/storage/5918/vOigAOwX95np3YfAl2KHFZTxV4sgsApjFxyHdo1u.svg' },
  world: { match: /world/i, name: 'World Express', initials: 'WE', logo: 'https://zimou.express/storage/5919/zzgAcMgTGqN8e6A1g0FVV4rSgTu45rNrS3IzIqCH.svg' }
};


function carrierOf(office) {
  const raw = String((office && (office.carrier || office.provider || office.name)) || '');
  const found = Object.values(CARRIER_LOGOS).find((entry) => entry.match && entry.match.test(raw));
  return found || CARRIER_LOGOS.default;
}

function assetUrl(src) {
  if (!src || typeof src !== 'string') return src;
  if (/assets\/(favicon\.svg|logo-full\.svg|logo-mark\.svg)$/.test(src)) {
    return src.includes('favicon.svg') ? IMG_FAVICON : src.includes('logo-mark.svg') ? IMG_LOGO_MARK : IMG_LOGO_FULL;
  }
  if (src.startsWith('data:') || /^https?:\/\//i.test(src)) return src;
  return src.startsWith('/') ? API_BASE + src : src;
}

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const state = {
  settings: {},
  categories: [],
  products: [],
  cart: readStorage('dl_cart', []),
  wishlist: readStorage('dl_wish', []),
  shipping: {
    wilayas: [],
    communes: new Map(),
    stopdesks: new Map(),
    quotes: new Map(),
    zimouConfigured: false
  },
  filters: {
    cat: 'tout',
    q: '',
    sort: 'new',
    stockOnly: false,
    promoOnly: false,
    color: '',
    size: '',
    min: '',
    max: ''
  }
};

let productView = null;
let quickView = null;
let quickViewTrigger = null;
let revealObserver = null;
let smoothTopOnRoute = false;

/* ------------------------------ Utilitaires ------------------------------ */

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage indisponible */
  }
}

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

const priceFormatter = new Intl.NumberFormat('fr-FR');

function formatPrice(value) {
  return priceFormatter.format(Number(value) || 0) + ' ' + (state.settings.currency || 'DA');
}

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

function instagramUrl() {
  return 'https://instagram.com/' + (state.settings.instagram || 'diamond__luxury_');
}

function instagramDmUrl() {
  return 'https://ig.me/m/' + (state.settings.instagram || 'diamond__luxury_');
}

function phoneUrl() {
  const raw = digits(state.settings.phone);
  if (!raw) return '#';
  const international = raw.startsWith('0') ? '+213' + raw.slice(1) : '+' + raw;
  return 'tel:' + international;
}

const VARIANT_META = {
  taille: { label: 'Taille', choose: 'Choisir la taille', lower: 'taille', empty: 'taille' },
  format: { label: 'Format', choose: 'Choisir le format', lower: 'format', empty: 'format' },
  pointure: { label: 'Pointure', choose: 'Choisir la pointure', lower: 'pointure', empty: 'pointure' }
};

function variantMeta(product) {
  return VARIANT_META[product && product.variantType] || VARIANT_META.taille;
}

function variantText(product) {
  const meta = variantMeta(product);
  return meta.label + ' ' + (product ? product.sizes.length : '');
}

async function copyText(value) {
  const text = String(value || '');
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* on tente l'ancienne méthode */ }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

async function loadShippingWilayas() {
  try {
    const response = await fetch(API_BASE + '/api/shipping/wilayas', { headers: { Accept: 'application/json' } });
    if (!response.ok) return;
    const data = await response.json();
    state.shipping.wilayas = data.wilayas || [];
    state.shipping.zimouConfigured = Boolean(data.zimouConfigured);
  } catch { /* le checkout affichera un message */ }
}

async function shippingCommunes(wilayaId) {
  const key = String(wilayaId);
  if (state.shipping.communes.has(key)) return state.shipping.communes.get(key);
  const response = await fetch(API_BASE + '/api/shipping/communes?wilaya=' + encodeURIComponent(wilayaId), { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Impossible de charger les communes.');
  const data = await response.json();
  state.shipping.communes.set(key, data.communes || []);
  return data.communes || [];
}

async function shippingStopDesks(communeId, wilayaId, subtotal) {
  const key = [wilayaId, communeId, subtotal].join(':');
  if (state.shipping.stopdesks.has(key)) return state.shipping.stopdesks.get(key);
  const query = new URLSearchParams({
    commune: communeId,
    wilaya: wilayaId || '',
    subtotal: subtotal || 0
  });
  const response = await fetch(API_BASE + '/api/shipping/stopdesks?' + query.toString(), { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Impossible de charger les bureaux stop-desk.');
  const data = await response.json();
  const payload = { items: data.stopdesks || [], source: data.source, message: data.message || '' };
  state.shipping.stopdesks.set(key, payload);
  return payload;
}

async function shippingQuote(wilayaId, communeId, mode, subtotal, officeId) {
  const key = [wilayaId, communeId, mode, subtotal, officeId || ''].join(':');
  if (state.shipping.quotes.has(key)) return state.shipping.quotes.get(key);
  const query = new URLSearchParams({ wilaya: wilayaId, commune: communeId, mode, subtotal: subtotal || 0 });
  if (officeId != null && officeId !== '') query.set('office', officeId);
  const response = await fetch(API_BASE + '/api/shipping/quote?' + query.toString(), { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Impossible de calculer les frais de livraison.');
  const data = await response.json();
  state.shipping.quotes.set(key, data);
  return data;
}

function activeProducts() {
  return state.products.filter((product) => product.active !== false);
}

function productById(id) {
  return state.products.find((product) => product.id === id);
}

function categoryById(id) {
  return state.categories.find((category) => category.id === id);
}

function categoryOf(product) {
  return categoryById(product.categoryId);
}

function topCategories() {
  return state.categories
    .filter((category) => !category.parentId)
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
}

function childCategories(parentId) {
  return state.categories
    .filter((category) => category.parentId === parentId)
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
}

function categoryScopeIds(category) {
  if (!category) return null;
  const ids = new Set([category.id]);
  childCategories(category.id).forEach((child) => ids.add(child.id));
  return ids;
}

function categoryLabel(category) {
  if (!category) return '';
  const parent = category.parentId ? categoryById(category.parentId) : null;
  return parent ? parent.name + ' › ' + category.name : category.name;
}

function productUrl(product) {
  return '#/produit/' + encodeURIComponent(product.slug);
}

function productStock(product) {
  return (product.variants || []).reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0);
}

function variantStock(product, color, size) {
  const variant = (product.variants || []).find((row) => row.color === color && row.size === size);
  return variant ? Number(variant.stock) || 0 : 0;
}

function firstAvailableVariant(product, color) {
  const colors = product.colors && product.colors.length ? product.colors : [{ name: 'Unique', hex: '#c9a227' }];
  for (const tone of colors) {
    if (color && tone.name !== color) continue;
    for (const size of product.sizes || []) {
      if (variantStock(product, tone.name, size) > 0) return { color: tone.name, size };
    }
  }
  return null;
}

function isNew(product) {
  const created = new Date(product.createdAt).getTime();
  return Number.isFinite(created) && Date.now() - created < 1000 * 60 * 60 * 24 * 21;
}

function discountPercent(product) {
  if (!product.comparePrice || product.comparePrice <= product.price) return 0;
  return Math.round((1 - product.price / product.comparePrice) * 100);
}

function toast(message, type = 'success') {
  const stack = $('#toasts');
  if (!stack) return;
  const node = document.createElement('div');
  node.className = 'toast ' + (type === 'error' ? 'error' : '');
  node.innerHTML = '<svg class="icon"><use href="#' + (type === 'error' ? 'i-close' : 'i-check') + '"></use></svg><span>' + esc(message) + '</span>';
  stack.appendChild(node);
  setTimeout(() => {
    node.classList.add('out');
    setTimeout(() => node.remove(), 320);
  }, 3600);
}

function emptyState(title, text, linkLabel, linkHref) {
  return '<div class="empty-state" style="grid-column:1/-1">' +
    '<svg class="icon"><use href="#i-diamond"></use></svg>' +
    '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' +
    (linkLabel ? '<a class="btn btn-gold" href="' + linkHref + '">' + esc(linkLabel) + '</a>' : '') +
    '</div>';
}

/* ------------------------------ Données ------------------------------ */

async function loadStore() {
  const response = await fetch(API_BASE + '/api/store', { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Impossible de charger la boutique.');
  const data = await response.json();
  state.settings = data.settings || {};
  state.settings.heroImage = assetUrl(state.settings.heroImage);
  state.categories = (data.categories || []).map((category) => ({ ...category, image: assetUrl(category.image) }));
  state.products = (data.products || []).map((product) => ({ ...product, images: (product.images || []).map(assetUrl) }));
  sanitizeCart();
  renderChrome();
  loadShippingWilayas();
}

function sanitizeCart() {
  const next = [];
  state.cart.forEach((item) => {
    const product = productById(item.productId);
    if (!product) return;
    const stock = variantStock(product, item.color, item.size);
    if (stock <= 0) return;
    next.push({ productId: item.productId, color: item.color, size: item.size, qty: Math.min(item.qty, stock) });
  });
  if (JSON.stringify(next) !== JSON.stringify(state.cart)) {
    state.cart = next;
    writeStorage('dl_cart', next);
  }
}

/* ------------------------------ Chrome (header, footer) ------------------------------ */

function drawerCategoriesMarkup() {
  return topCategories().map((category) => {
    const children = childCategories(category.id);
    const count = Number(category.productCount) || 0;
    if (!children.length) {
      return '<a class="drawer-cat-link" href="#/boutique?cat=' + encodeURIComponent(category.slug) + '">' +
        esc(category.name) + ' <small>' + count + '</small></a>';
    }

    const subLinks = [
      '<a class="drawer-sub-link drawer-sub-all" href="#/boutique?cat=' + encodeURIComponent(category.slug) + '">Tout voir <small>' + count + '</small></a>'
    ].concat(children.map((child) =>
      '<a class="drawer-sub-link" href="#/boutique?cat=' + encodeURIComponent(child.slug) + '">' +
        esc(child.name) + ' <small>' + (Number(child.productCount) || 0) + '</small></a>'
    )).join('');

    return '<div class="drawer-cat-group">' +
      '<button class="drawer-cat-toggle" type="button" data-drawer-toggle aria-expanded="false">' +
        '<span class="drawer-cat-label">' + esc(category.name) + '</span>' +
        '<span class="drawer-cat-side"><small>' + count + '</small><span class="drawer-chev" aria-hidden="true">⌄</span></span>' +
      '</button>' +
      '<div class="drawer-sub-wrap"><div class="drawer-sub"><div class="drawer-sub-inner">' + subLinks + '</div></div></div>' +
    '</div>';
  }).join('');
}

function renderChrome() {
  const settings = state.settings;
  const announcement = settings.announcement || 'LIVRAISON 58 WILAYAS · PAIEMENT À LA LIVRAISON · PIÈCES LIMITÉES';
  const announceLine = Array(3).fill(announcement).join(' · ');
  $$('.announce-group').forEach((node) => { node.textContent = announceLine; });
  $('#year').textContent = new Date().getFullYear();

  const handle = '@' + (settings.instagram || 'diamond__luxury_');
  if ($('#instaHandle')) $('#instaHandle').textContent = handle;
  if ($('#instaLink')) $('#instaLink').href = instagramUrl();
  if ($('#footerInstagram')) $('#footerInstagram').href = instagramUrl();
  if ($('#footerPhoneIcon')) { $('#footerPhoneIcon').href = phoneUrl(); $('#footerPhoneIcon').hidden = !settings.phone; }
  if ($('#footerEmail')) $('#footerEmail').href = 'mailto:' + (settings.email || '');
  if ($('#contactInstagram')) $('#contactInstagram').href = instagramDmUrl();
  if ($('#drawerInstagram')) {
    $('#drawerInstagram').textContent = handle;
    $('#drawerInstagram').href = instagramUrl();
  }

  if ($('#footerCategories')) {
    $('#footerCategories').innerHTML = topCategories().map((category) =>
      '<li><a href="#/boutique?cat=' + encodeURIComponent(category.slug) + '">' + esc(category.name) + '</a></li>'
    ).join('');
  }

  if ($('#drawerCategories')) {
    $('#drawerCategories').innerHTML = drawerCategoriesMarkup();
  }

  if ($('#footerPhone')) {
    $('#footerPhone').textContent = settings.phone || '—';
    $('#footerPhone').href = phoneUrl();
  }
  if ($('#footerMail')) {
    $('#footerMail').textContent = settings.email || '—';
    $('#footerMail').href = 'mailto:' + (settings.email || '');
  }

  const storeItems = STORES.map((store) =>
    '<div class="contact-item store-item"><svg class="icon"><use href="#i-map"></use></svg><div><small>Magasin</small>' +
    '<a href="' + esc(store.url) + '" target="_blank" rel="noopener">' + esc(store.label) + '</a></div></div>'
  ).join('');

  if ($('#contactList')) {
    $('#contactList').innerHTML =
      '<div class="contact-item"><svg class="icon"><use href="#i-instagram"></use></svg><div><small>Instagram</small><a href="' + instagramUrl() + '" target="_blank" rel="noopener">' + esc(handle) + '</a></div></div>' +
      (settings.phone ? '<div class="contact-item"><svg class="icon"><use href="#i-phone"></use></svg><div><small>Téléphone</small><a href="' + phoneUrl() + '">' + esc(settings.phone) + '</a></div></div>' : '') +
      '<div class="contact-item"><svg class="icon"><use href="#i-mail"></use></svg><div><small>Email</small><a href="mailto:' + esc(settings.email || '') + '">' + esc(settings.email || '—') + '</a></div></div>' +
      storeItems +
      '<div class="contact-item"><svg class="icon"><use href="#i-clock"></use></svg><div><small>Horaires</small><span>' + esc(OPENING_HOURS) + '</span></div></div>';
  }

  updateBadges();
}

function updateBadges() {
  const cartQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const cartBadge = $('#cartCount');
  if (cartBadge) {
    cartBadge.textContent = cartQty;
    cartBadge.hidden = cartQty === 0;
  }
  const wishBadge = $('#wishCount');
  if (wishBadge) {
    wishBadge.textContent = state.wishlist.length;
    wishBadge.hidden = state.wishlist.length === 0;
  }
  const head = $('#cartHeadCount');
  if (head) head.textContent = cartQty ? '(' + cartQty + ')' : '';
}

/* ------------------------------ Cartes produit ------------------------------ */

function productCard(product, index = 0, reveal = false) {
  const category = categoryOf(product);
  const secondImage = product.images && product.images[1];
  const favorited = state.wishlist.includes(product.id);
  const promo = discountPercent(product);
  const badges = [];
  if (isNew(product)) badges.push('<span class="badge new">Nouveau</span>');
  if (promo) badges.push('<span class="badge promo">-' + promo + '%</span>');
  if (product.featured) badges.push('<span class="badge featured">Signature</span>');

  return '<article class="product-card' + (reveal ? ' reveal' : '') + '"' + (reveal ? ' style="animation-delay:' + Math.min(index, 3) * 90 + 'ms"' : '') + ' data-quick-view="' + esc(product.id) + '">' +
    '<div class="product-media">' +
      '<a href="' + productUrl(product) + '" aria-label="Voir ' + esc(product.name) + '">' +
        '<img class="product-img" src="' + esc(product.images[0] || IMG_LOGO_FULL) + '" alt="' + esc(product.name) + '" loading="lazy">' +
        (secondImage ? '<img class="product-img alt" src="' + esc(secondImage) + '" alt="" loading="lazy" aria-hidden="true">' : '') +
      '</a>' +
      '<div class="product-badges">' + badges.join('') + (product.stock === 0 ? '<span class="badge out">En rupture</span>' : '') + '</div>' +
      '<button class="wish-btn' + (favorited ? ' active' : '') + '" data-wish="' + esc(product.id) + '" aria-label="' + (favorited ? 'Retirer des favoris' : 'Ajouter aux favoris') + '">' +
        '<svg class="icon"><use href="#i-heart"></use></svg>' +
      '</button>' +
    '</div>' +
    '<div class="product-body">' +
      '<div class="product-cat">' + esc(category ? category.name : '') + '</div>' +
      '<h3 class="product-name"><a href="' + productUrl(product) + '">' + esc(product.name) + '</a></h3>' +
      '<div class="product-price">' +
        '<span class="price' + (promo ? ' price-promo' : '') + '">' + formatPrice(product.price) + '</span>' +
        (product.comparePrice > product.price ? '<span class="price-old">' + formatPrice(product.comparePrice) + '</span>' : '') +
      '</div>' +
    '</div>' +
  '</article>';
}

function productGrid(products, reveal = false) {
  return products.map((product, index) => productCard(product, index, reveal)).join('');
}

/* ------------------------------ Accueil ------------------------------ */

function renderHome() {
  const cats = topCategories();
  $('#homeCategories').innerHTML = cats.map((category, index) =>
    '<a class="cat-card reveal' + (index % 3 === 1 ? ' d1' : index % 3 === 2 ? ' d2' : '') + '" href="#/boutique?cat=' + encodeURIComponent(category.slug) + '">' +
      '<img src="' + esc(category.image || IMG_LOGO_FULL) + '" alt="' + esc(category.name) + '" loading="lazy">' +
      '<div class="cat-overlay">' +
        '<div class="cat-name">' + esc(category.name) + '</div>' +
        '<div class="cat-count">' + (category.productCount || 0) + ' pièce' + ((category.productCount || 0) > 1 ? 's' : '') + '</div>' +
      '</div>' +
    '</a>'
  ).join('');

  const newest = [...activeProducts()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);
  $('#homeProducts').innerHTML = productGrid(newest, true);

  const featured = activeProducts().filter((product) => product.featured).slice(0, 4);
  const fill = activeProducts().filter((product) => !product.featured).sort((a, b) => b.stock - a.stock);
  const selection = [...featured, ...fill].slice(0, 4);
  $('#featuredProducts').innerHTML = productGrid(selection, true);

  observeReveals();
}

/* ------------------------------ Boutique ------------------------------ */

function availableColors(products) {
  const map = new Map();
  products.forEach((product) => {
    (product.colors || []).forEach((color) => {
      if (!map.has(color.name)) map.set(color.name, color.hex);
    });
  });
  return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
}

function availableSizes(products) {
  const sizes = [];
  products.forEach((product) => {
    (product.sizes || []).forEach((size) => {
      if (!sizes.includes(size)) sizes.push(size);
    });
  });
  return sizes;
}

function filteredProducts() {
  const filters = state.filters;
  let list = activeProducts();

  if (filters.cat !== 'tout') {
    const category = state.categories.find((entry) => entry.slug === filters.cat);
    if (category) {
      const scope = categoryScopeIds(category);
      list = list.filter((product) => scope.has(product.categoryId));
    }
  }
  if (filters.q) {
    const query = filters.q.toLowerCase();
    list = list.filter((product) => {
      const category = categoryOf(product);
      return (product.name + ' ' + (product.description || '') + ' ' + (category ? categoryLabel(category) : ''))
        .toLowerCase().includes(query);
    });
  }
  if (filters.stockOnly) list = list.filter((product) => product.stock > 0);
  if (filters.promoOnly) list = list.filter((product) => product.comparePrice > product.price);
  if (filters.color) list = list.filter((product) => (product.colors || []).some((color) => color.name === filters.color));
  if (filters.size) list = list.filter((product) => (product.sizes || []).includes(filters.size));
  if (filters.min !== '') list = list.filter((product) => product.price >= Number(filters.min));
  if (filters.max !== '') list = list.filter((product) => product.price <= Number(filters.max));

  switch (filters.sort) {
    case 'price-asc': list.sort((a, b) => a.price - b.price); break;
    case 'price-desc': list.sort((a, b) => b.price - a.price); break;
    case 'name': list.sort((a, b) => a.name.localeCompare(b.name, 'fr')); break;
    default: list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  return list;
}

function renderFilters() {
  const container = $('#shopFilters');
  if (!container) return;
  const currentCategory = state.categories.find((category) => category.slug === state.filters.cat);
  const scopeIds = currentCategory ? categoryScopeIds(currentCategory) : null;
  const scope = currentCategory
    ? activeProducts().filter((product) => scopeIds.has(product.categoryId))
    : activeProducts();
  const colors = availableColors(scope);
  const sizes = availableSizes(scope);

  const activeClass = (slug) => state.filters.cat === slug ? ' active' : '';
  const filterLink = (category, child) =>
    '<a class="filter-link' + (child ? ' child' : '') + activeClass(category.slug) + '" href="#/boutique?cat=' + encodeURIComponent(category.slug) + '" data-filter-cat="' + esc(category.slug) + '">' +
      esc(category.name) + '<span>' + (Number(category.productCount) || 0) + '</span></a>';

  const categoryList = topCategories().map((category) => {
    const children = childCategories(category.id);
    if (!children.length) return '<li>' + filterLink(category, false) + '</li>';
    return '<li class="filter-group">' + filterLink(category, false) +
      '<ul class="filter-sublist">' + children.map((child) => '<li>' + filterLink(child, true) + '</li>').join('') + '</ul>' +
    '</li>';
  }).join('');

  container.innerHTML =
    '<div class="filter-block">' +
      '<div class="filter-title">Catégories</div>' +
      '<ul class="filter-list">' +
        '<li><a class="filter-link' + activeClass('tout') + '" href="#/boutique" data-filter-cat="tout">Tout voir<span>' + activeProducts().length + '</span></a></li>' +
        categoryList +
      '</ul>' +
    '</div>' +
    '<div class="filter-block">' +
      '<div class="filter-title">Disponibilité</div>' +
      '<label class="checkline"><input type="checkbox" data-filter-stock ' + (state.filters.stockOnly ? 'checked' : '') + '> En stock uniquement</label>' +
      '<label class="checkline"><input type="checkbox" data-filter-promo ' + (state.filters.promoOnly ? 'checked' : '') + '> En promotion</label>' +
    '</div>' +
    '<div class="filter-block">' +
      '<div class="filter-title">Prix</div>' +
      '<div class="price-inputs">' +
        '<input type="number" min="0" placeholder="Min" value="' + esc(state.filters.min) + '" data-price-min aria-label="Prix minimum">' +
        '<span style="color:var(--muted)">–</span>' +
        '<input type="number" min="0" placeholder="Max" value="' + esc(state.filters.max) + '" data-price-max aria-label="Prix maximum">' +
      '</div>' +
    '</div>' +
    (colors.length ?
    '<div class="filter-block">' +
      '<div class="filter-title">Couleurs</div>' +
      '<div class="swatches">' + colors.map((color) =>
        '<button class="swatch' + (state.filters.color === color.name ? ' active' : '') + '" style="background:' + esc(color.hex) + '" data-filter-color="' + esc(color.name) + '" title="' + esc(color.name) + '" aria-label="' + esc(color.name) + '"></button>'
      ).join('') + '</div>' +
    '</div>' : '') +
    (sizes.length > 1 ?
    '<div class="filter-block">' +
      '<div class="filter-title">Tailles &amp; formats</div>' +
      '<div class="size-chips">' + sizes.map((size) =>
        '<button class="chip' + (state.filters.size === size ? ' active' : '') + '" data-filter-size="' + esc(size) + '">' + esc(size) + '</button>'
      ).join('') + '</div>' +
    '</div>' : '') +
    '<div class="filter-actions">' +
      '<button class="btn btn-outline btn-sm" data-filter-reset>Réinitialiser</button>' +
      '<button class="btn btn-dark btn-sm filter-toggle" data-close-filters>Voir les articles</button>' +
    '</div>';
}

function renderShopPills(selected, parent) {
  const container = $('#shopPills');
  if (!container) return;
  const children = parent ? childCategories(parent.id) : [];
  if (!selected || !parent || !children.length) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }
  const isParent = selected.id === parent.id;
  container.hidden = false;
  container.innerHTML = [
    '<a class="shop-pill' + (isParent ? ' active' : '') + '" href="#/boutique?cat=' + encodeURIComponent(parent.slug) + '">Tout <small>' + (Number(parent.productCount) || 0) + '</small></a>'
  ].concat(children.map((child) =>
    '<a class="shop-pill' + (selected.id === child.id ? ' active' : '') + '" href="#/boutique?cat=' + encodeURIComponent(child.slug) + '">' +
      esc(child.name) + ' <small>' + (Number(child.productCount) || 0) + '</small></a>'
  )).join('');
}

function renderShop(animate = false) {
  const category = state.categories.find((entry) => entry.slug === state.filters.cat);
  const parent = category ? (category.parentId ? categoryById(category.parentId) : category) : null;
  $('#shopTitle').textContent = category ? category.name : 'La boutique';
  $('#shopSubtitle').textContent = category
    ? (category.parentId && parent ? parent.name + ' · ' + (category.description || '') : (category.description || ''))
    : 'Toutes les pièces Diamond Luxury, réunies avec soin.';
  $('#shopSort').value = state.filters.sort;
  renderFilters();
  renderShopPills(category, parent);

  const list = filteredProducts();
  $('#shopCount').innerHTML = '<strong>' + list.length + '</strong> article' + (list.length > 1 ? 's' : '');
  $('#shopGrid').innerHTML = list.length
    ? productGrid(list)
    : emptyState('Aucun article trouvé', 'Essayez d’élargir vos filtres ou de parcourir une autre catégorie.', 'Réinitialiser les filtres', '#/boutique');

  if (animate) animateShopEntry();
}

function animateShopEntry() {
  [$('#shopTitle'), $('#shopSubtitle')].forEach((element, index) => {
    if (!element) return;
    element.classList.remove('shop-enter');
    void element.offsetWidth;
    element.style.animationDelay = (index * 60) + 'ms';
    element.classList.add('shop-enter');
  });

  $$('#shopGrid .product-card').forEach((card, index) => {
    card.classList.remove('shop-card-enter');
    void card.offsetWidth;
    card.style.animationDelay = (Math.min(index, 12) * 55) + 'ms';
    card.classList.add('shop-card-enter');
  });
}

function resetFilters() {
  state.filters = { cat: 'tout', q: '', sort: 'new', stockOnly: false, promoOnly: false, color: '', size: '', min: '', max: '' };
  if (location.hash !== '#/boutique') {
    location.hash = '#/boutique';
  } else {
    renderShop(true);
  }
}

/* ------------------------------ Fiche produit ------------------------------ */

function renderProduct(slug) {
  const product = state.products.find((entry) => entry.slug === slug);
  const container = $('#productPage');
  if (!product || !product.active) {
    container.innerHTML = emptyState('Pièce introuvable', 'Cette pièce n’est plus disponible ou l’adresse est incorrecte.', 'Retour à la boutique', '#/boutique');
    return;
  }

  const category = categoryOf(product);
  const meta = variantMeta(product);
  const initial = firstAvailableVariant(product);
  productView = {
    productId: product.id,
    color: initial ? initial.color : (product.colors[0] ? product.colors[0].name : 'Unique'),
    size: initial ? initial.size : (product.sizes[0] || 'Taille unique'),
    qty: 1,
    image: 0
  };

  const related = activeProducts()
    .filter((entry) => entry.categoryId === product.categoryId && entry.id !== product.id)
    .slice(0, 4);

  container.innerHTML =
    '<div class="breadcrumb"><a href="#/">Accueil</a><span>/</span><a href="#/boutique">Boutique</a><span>/</span>' +
      (category ? '<a href="#/boutique?cat=' + encodeURIComponent(category.slug) + '">' + esc(category.name) + '</a><span>/</span>' : '') +
      '<span>' + esc(product.name) + '</span></div>' +
    '<div class="product-page">' +
      '<div class="gallery">' +
        '<div class="gallery-thumbs">' + (product.images || []).map((image, index) =>
          '<button class="gallery-thumb' + (index === 0 ? ' active' : '') + '" data-image="' + index + '" aria-label="Image ' + (index + 1) + '">' +
            '<img src="' + esc(image) + '" alt="' + esc(product.name) + ' — vue ' + (index + 1) + '"></button>'
        ).join('') + '</div>' +
        '<div class="gallery-main">' +
          '<img id="galleryMain" src="' + esc(product.images[0] || IMG_LOGO_FULL) + '" alt="' + esc(product.name) + '">' +
          ((product.images || []).length > 1 ? '<div class="gallery-nav">' +
            '<button data-gallery="prev" aria-label="Image précédente"><svg class="icon"><use href="#i-chevron-left"></use></svg></button>' +
            '<button data-gallery="next" aria-label="Image suivante"><svg class="icon"><use href="#i-chevron-right"></use></svg></button>' +
          '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="product-info">' +
        '<div class="product-cat">' + esc(category ? category.name : '') + '</div>' +
        '<h1 class="product-title">' + esc(product.name) + '</h1>' +
        '<div class="product-price-lg">' +
          '<span class="price">' + formatPrice(product.price) + '</span>' +
          (product.comparePrice > product.price ? '<span class="price-old">' + formatPrice(product.comparePrice) + '</span><span class="badge promo">-' + discountPercent(product) + '%</span>' : '') +
        '</div>' +
        '<div class="availability" id="availabilityLine"></div>' +
        (product.description ? '<p class="product-desc">' + esc(product.description) + '</p>' : '') +
        '<div class="option-row">' +
          '<div class="option-label">Couleur <span id="colorLabel"></span></div>' +
          '<div class="color-options" id="colorOptions">' + (product.colors || []).map((color) => {
            const available = (product.sizes || []).some((size) => variantStock(product, color.name, size) > 0);
            return '<button class="color-option' + (!available ? ' disabled' : '') + '" data-color="' + esc(color.name) + '"' + (!available ? ' disabled' : '') + '>' +
              '<span class="dot" style="background:' + esc(color.hex) + '"></span>' + esc(color.name) + '</button>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="option-row">' +
          '<div class="option-label">' + esc(meta.choose) + ' <span id="sizeLabel"></span></div>' +
          '<div class="size-options" id="sizeOptions">' + (product.sizes || []).map((size) => {
            const stock = variantStock(product, productView.color, size);
            return '<button class="size-option' + (stock <= 0 ? ' disabled' : '') + '" data-size="' + esc(size) + '"' + (stock <= 0 ? ' disabled' : '') + '>' + esc(size) + '</button>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="stock-note" id="stockNote"></div>' +
        '<div class="add-row">' +
          '<div class="qty">' +
            '<button class="qty-btn" data-qty="minus" aria-label="Diminuer la quantité"><svg class="icon sm"><use href="#i-minus"></use></svg></button>' +
            '<span class="qty-num" id="qtyNum">1</span>' +
            '<button class="qty-btn" data-qty="plus" aria-label="Augmenter la quantité"><svg class="icon sm"><use href="#i-plus"></use></svg></button>' +
          '</div>' +
          '<button class="btn btn-gold add-cart" id="addToCart">' + addCartInner('Ajouter au panier') + '</button>' +
        '</div>' +
        '<div class="product-actions">' +
          '<button class="icon-action' + (state.wishlist.includes(product.id) ? ' active' : '') + '" data-wish="' + esc(product.id) + '" aria-label="Ajouter aux favoris"><svg class="icon"><use href="#i-heart"></use></svg></button>' +
          '<a class="btn btn-outline" id="productInstagram" href="' + instagramDmUrl() + '" target="_blank" rel="noopener"><svg class="icon sm"><use href="#i-instagram"></use></svg> Commander sur Instagram</a>' +
        '</div>' +
        '<div class="perks">' +
          '<div class="perk"><svg class="icon"><use href="#i-truck"></use></svg><span><strong>Livraison</strong> — 58 wilayas' + (state.settings.freeShippingFrom > 0 ? ' · offerte dès ' + formatPrice(state.settings.freeShippingFrom) : '') + '</span></div>' +
          '<div class="perk"><svg class="icon"><use href="#i-shield"></use></svg><span><strong>Paiement à la livraison</strong> — vous vérifiez avant de payer</span></div>' +
          '<div class="perk"><svg class="icon"><use href="#i-instagram"></use></svg><span><strong>Conseil personnalisé</strong> — écrivez-nous sur Instagram</span></div>' +
        '</div>' +
        '<div class="accordion" style="margin-top:8px">' +
          '<div class="accordion-item open">' +
            '<button class="accordion-head">Détails de la pièce <svg class="icon"><use href="#i-chevron"></use></svg></button>' +
            '<div class="accordion-body"><ul>' + (product.details && product.details.length ? product.details.map((line) => '<li>' + esc(line) + '</li>').join('') : '<li>Une pièce sélectionnée avec soin par Diamond Luxury.</li>') + '</ul></div>' +
          '</div>' +
          '<div class="accordion-item">' +
            '<button class="accordion-head">Livraison & paiement <svg class="icon"><use href="#i-chevron"></use></svg></button>' +
            '<div class="accordion-body"><ul><li>Livraison dans les 58 wilayas sous 2 à 5 jours ouvrés.</li><li>Paiement à la livraison, après vérification de votre pièce.</li><li>Frais calculés selon votre wilaya et le mode choisi (domicile ou bureau)' + (state.settings.freeShippingFrom > 0 ? ' — offerts dès ' + formatPrice(state.settings.freeShippingFrom) + ' d’achat.' : '.') + '</li></ul></div>' +
          '</div>' +
          '<div class="accordion-item">' +
            '<button class="accordion-head">Échanges & retours <svg class="icon"><use href="#i-chevron"></use></svg></button>' +
            '<div class="accordion-body"><ul><li>Échange possible sous 48 h, article non porté et dans son emballage.</li><li>Contactez-nous sur Instagram pour organiser un retour.</li><li>Les bijoux et parfums ne peuvent pas être échangés pour des raisons d’hygiène.</li></ul></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    (related.length ?
      '<div class="section tight" style="padding-bottom:0">' +
        '<div class="section-head"><div class="eyebrow">À compléter avec</div><h2 style="font-size:clamp(30px,3.4vw,42px)">Dans le même <em class="gold-text">univers.</em></h2></div>' +
        '<div class="product-grid">' + productGrid(related) + '</div>' +
      '</div>' : '');

  bindProduct(product);
  updateVariantUI(product);
}

function bindProduct(product) {
  const main = $('#galleryMain');

  $$('#productPage .gallery-thumb').forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.image);
      productView.image = index;
      main.src = product.images[index];
      $$('#productPage .gallery-thumb').forEach((thumb) => thumb.classList.toggle('active', thumb === button));
    });
  });

  $$('#productPage [data-gallery]').forEach((button) => {
    button.addEventListener('click', () => {
      const total = (product.images || []).length;
      if (!total) return;
      productView.image = (productView.image + (button.dataset.gallery === 'next' ? 1 : -1) + total) % total;
      main.src = product.images[productView.image];
      $$('#productPage .gallery-thumb').forEach((thumb, index) => thumb.classList.toggle('active', index === productView.image));
    });
  });

  $$('#productPage [data-color]').forEach((button) => {
    if (button.disabled) return;
    button.addEventListener('click', () => {
      const color = button.dataset.color;
      productView.color = color;
      const available = (product.sizes || []).find((size) => variantStock(product, color, size) > 0);
      if (!available) {
        productView.size = product.sizes[0];
      } else if (variantStock(product, color, productView.size) <= 0) {
        productView.size = available;
      }
      productView.qty = 1;
      $$('#productPage [data-color]').forEach((entry) => entry.classList.toggle('active', entry.dataset.color === color));
      $$('#productPage [data-size]').forEach((entry) => {
        const stock = variantStock(product, color, entry.dataset.size);
        entry.classList.toggle('disabled', stock <= 0);
        entry.disabled = stock <= 0;
        entry.classList.toggle('active', entry.dataset.size === productView.size);
      });
      updateVariantUI(product);
    });
  });

  $$('#productPage [data-size]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.disabled) return;
      productView.size = button.dataset.size;
      productView.qty = 1;
      $$('#productPage [data-size]').forEach((entry) => entry.classList.toggle('active', entry === button));
      updateVariantUI(product);
    });
  });

  $$('#productPage [data-qty]').forEach((button) => {
    button.addEventListener('click', () => {
      const stock = variantStock(product, productView.color, productView.size);
      const delta = button.dataset.qty === 'plus' ? 1 : -1;
      productView.qty = Math.max(1, Math.min(stock || 1, productView.qty + delta));
      $('#qtyNum').textContent = productView.qty;
    });
  });

  $('#addToCart').addEventListener('click', () => {
    const add = $('#addToCart');
    const done = () => addToCart(product, productView.color, productView.size, productView.qty);
    if (!playAddToCart(add, done)) done();
  });

  $$('#productPage .accordion-head').forEach((head) => {
    head.addEventListener('click', () => head.parentElement.classList.toggle('open'));
  });
}

function updateVariantUI(product) {
  const color = productView.color;
  const size = productView.size;
  const stock = variantStock(product, color, size);
  const available = stock > 0;

  $$('#productPage [data-color]').forEach((button) => button.classList.toggle('active', button.dataset.color === color));
  $$('#productPage [data-size]').forEach((button) => {
    const buttonStock = variantStock(product, color, button.dataset.size);
    button.classList.toggle('active', button.dataset.size === size);
    button.classList.toggle('disabled', buttonStock <= 0);
    button.disabled = buttonStock <= 0;
  });

  const colorLabel = $('#colorLabel');
  if (colorLabel) colorLabel.textContent = color;
  const sizeLabel = $('#sizeLabel');
  if (sizeLabel) sizeLabel.textContent = size;

  const availability = $('#availabilityLine');
  if (availability) {
    if (!available) {
      availability.className = 'availability out';
      availability.textContent = 'En rupture';
    } else {
      availability.className = 'availability';
      availability.textContent = 'En stock — prêt à être expédié';
    }
  }

  const note = $('#stockNote');
  if (note) {
    note.className = 'stock-note' + (!available ? ' out' : '');
    note.textContent = !available
      ? 'En rupture. Choisissez une autre couleur ou ' + variantMeta(product).lower + '.'
      : '';
  }

  const add = $('#addToCart');
  if (add) {
    add.disabled = !available;
    setAddCartLabel(add, available ? 'Ajouter au panier' : 'En rupture');
  }
  const qty = $('#qtyNum');
  if (qty) qty.textContent = productView.qty;

  const insta = $('#productInstagram');
  if (insta) {
    const category = categoryOf(product);
    insta.href = instagramDmUrl();
    insta.dataset.category = category ? category.name : '';
  }
}

/* ------------------------------ Aperçu rapide (Quick View) ------------------------------ */

function quickViewProduct() {
  return quickView ? productById(quickView.productId) : null;
}

function quickViewMarkup(product) {
  const category = categoryOf(product);
  const images = product.images || [];
  const meta = variantMeta(product);
  const color = quickView.color;
  const favorited = state.wishlist.includes(product.id);

  const thumbs = images.length > 1
    ? '<div class="qv-thumbs">' + images.map((image, index) =>
        '<button type="button" class="qv-thumb' + (index === quickView.image ? ' active' : '') + '" data-qv-image="' + index + '" aria-label="Vue ' + (index + 1) + '">' +
          '<img src="' + esc(image) + '" alt="" loading="lazy">' +
        '</button>').join('') + '</div>'
    : '';

  const arrows = images.length > 1
    ? '<div class="gallery-nav">' +
        '<button type="button" data-qv-gallery="prev" aria-label="Image précédente"><svg class="icon"><use href="#i-chevron-left"></use></svg></button>' +
        '<button type="button" data-qv-gallery="next" aria-label="Image suivante"><svg class="icon"><use href="#i-chevron-right"></use></svg></button>' +
      '</div>'
    : '';

  const colorOptions = (product.colors || []).map((tone) => {
    const available = (product.sizes || []).some((size) => variantStock(product, tone.name, size) > 0);
    return '<button type="button" class="color-option' + (!available ? ' disabled' : '') + '" data-qv-color="' + esc(tone.name) + '"' + (!available ? ' disabled' : '') + '>' +
      '<span class="dot" style="background:' + esc(tone.hex) + '"></span>' + esc(tone.name) + '</button>';
  }).join('');

  const sizeOptions = (product.sizes || []).map((size) => {
    const stock = variantStock(product, color, size);
    return '<button type="button" class="size-option' + (stock <= 0 ? ' disabled' : '') + '" data-qv-size="' + esc(size) + '"' + (stock <= 0 ? ' disabled' : '') + '>' + esc(size) + '</button>';
  }).join('');

  const details = product.details && product.details.length
    ? product.details
    : ['Une pièce sélectionnée avec soin par Diamond Luxury.'];

  return '<div class="qv-grid">' +
    '<div class="qv-gallery">' +
      '<div class="qv-main">' +
        '<img id="qvMainImage" src="' + esc(images[0] || IMG_LOGO_FULL) + '" alt="' + esc(product.name) + '">' +
        arrows +
      '</div>' +
      thumbs +
    '</div>' +
    '<div class="qv-info">' +
      '<div class="product-cat">' + esc(category ? category.name : '') + '</div>' +
      '<h2 class="qv-title" id="qvTitle">' + esc(product.name) + '</h2>' +
      '<div class="product-price-lg">' +
        '<span class="price' + (discountPercent(product) ? ' price-promo' : '') + '">' + formatPrice(product.price) + '</span>' +
        (product.comparePrice > product.price ? '<span class="price-old">' + formatPrice(product.comparePrice) + '</span><span class="badge promo">-' + discountPercent(product) + '%</span>' : '') +
      '</div>' +
      '<div class="availability" id="qvAvailability"></div>' +
      (product.description ? '<p class="product-desc">' + esc(product.description) + '</p>' : '') +
      '<div class="option-row">' +
        '<div class="option-label">Couleur <span id="qvColorLabel"></span></div>' +
        '<div class="color-options" id="qvColorOptions">' + colorOptions + '</div>' +
      '</div>' +
      '<div class="option-row">' +
        '<div class="option-label">' + esc(meta.choose) + ' <span id="qvSizeLabel"></span></div>' +
        '<div class="size-options" id="qvSizeOptions">' + sizeOptions + '</div>' +
      '</div>' +
      '<div class="stock-note" id="qvStockNote"></div>' +
      '<div class="add-row">' +
        '<div class="qty">' +
          '<button type="button" class="qty-btn" data-qv-qty="minus" aria-label="Diminuer la quantité"><svg class="icon sm"><use href="#i-minus"></use></svg></button>' +
          '<span class="qty-num" id="qvQtyNum">1</span>' +
          '<button type="button" class="qty-btn" data-qv-qty="plus" aria-label="Augmenter la quantité"><svg class="icon sm"><use href="#i-plus"></use></svg></button>' +
        '</div>' +
        '<button type="button" class="btn btn-gold add-cart" id="qvAddToCart">' + addCartInner('Ajouter au panier') + '</button>' +
      '</div>' +
      '<div class="product-actions">' +
        '<button type="button" class="icon-action' + (favorited ? ' active' : '') + '" data-wish="' + esc(product.id) + '" aria-label="' + (favorited ? 'Retirer des favoris' : 'Ajouter aux favoris') + '"><svg class="icon"><use href="#i-heart"></use></svg></button>' +
        '<a class="btn btn-outline" id="qvInstagram" href="' + instagramDmUrl() + '" target="_blank" rel="noopener"><svg class="icon sm"><use href="#i-instagram"></use></svg> Commander sur Instagram</a>' +
      '</div>' +
      '<div class="perks qv-perks">' +
        '<div class="perk"><svg class="icon"><use href="#i-truck"></use></svg><span><strong>Livraison</strong> — 58 wilayas' + (state.settings.freeShippingFrom > 0 ? ' · offerte dès ' + formatPrice(state.settings.freeShippingFrom) : '') + '</span></div>' +
        '<div class="perk"><svg class="icon"><use href="#i-shield"></use></svg><span><strong>Paiement à la livraison</strong> — vous vérifiez avant de payer</span></div>' +
      '</div>' +
      '<div class="accordion">' +
        '<div class="accordion-item open">' +
          '<button type="button" class="accordion-head" aria-expanded="true">Détails de la pièce <svg class="icon"><use href="#i-chevron"></use></svg></button>' +
          '<div class="accordion-body"><ul>' + details.map((line) => '<li>' + esc(line) + '</li>').join('') + '</ul></div>' +
        '</div>' +
        '<div class="accordion-item">' +
          '<button type="button" class="accordion-head" aria-expanded="false">Livraison & paiement <svg class="icon"><use href="#i-chevron"></use></svg></button>' +
          '<div class="accordion-body"><ul><li>Livraison dans les 58 wilayas sous 2 à 5 jours ouvrés.</li><li>Paiement à la livraison, après vérification de votre pièce.</li><li>Frais calculés selon votre wilaya et le mode choisi (domicile ou bureau)' + (state.settings.freeShippingFrom > 0 ? ' — offerts dès ' + formatPrice(state.settings.freeShippingFrom) + ' d’achat.' : '.') + '</li></ul></div>' +
        '</div>' +
        '<div class="accordion-item">' +
          '<button type="button" class="accordion-head" aria-expanded="false">Échanges & retours <svg class="icon"><use href="#i-chevron"></use></svg></button>' +
          '<div class="accordion-body"><ul><li>Échange possible sous 48 h, article non porté et dans son emballage.</li><li>Contactez-nous sur Instagram pour organiser un retour.</li><li>Les bijoux et parfums ne peuvent pas être échangés pour des raisons d’hygiène.</li></ul></div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function openQuickView(idOrSlug) {
  const product = productById(idOrSlug) || state.products.find((entry) => entry.slug === idOrSlug);
  if (!product || !product.active) return;

  closeSearch();
  closeSideDrawer();
  closeCart();
  $('#shopFilters').classList.remove('open');

  const wasOpen = $('#quickViewOverlay').classList.contains('open');
  const initial = firstAvailableVariant(product);
  quickView = {
    productId: product.id,
    color: initial ? initial.color : (product.colors[0] ? product.colors[0].name : 'Unique'),
    size: initial ? initial.size : (product.sizes[0] || 'Taille unique'),
    qty: 1,
    image: 0
  };
  if (!wasOpen) quickViewTrigger = document.activeElement;

  $('#quickViewContent').innerHTML = quickViewMarkup(product);
  bindQuickView(product);
  updateQuickViewUI(product);
  $('#quickViewOverlay').classList.add('open');
  $('#quickViewOverlay').setAttribute('aria-hidden', 'false');
  syncBodyLock();
  setTimeout(() => {
    const close = $('#quickViewClose');
    if (close && $('#quickViewOverlay').classList.contains('open')) close.focus();
  }, 60);
}

function closeQuickView() {
  const overlay = $('#quickViewOverlay');
  if (!overlay.classList.contains('open')) return;
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
  syncBodyLock();
  const trigger = quickViewTrigger;
  quickView = null;
  quickViewTrigger = null;
  setTimeout(() => {
    const content = $('#quickViewContent');
    if (content && !overlay.classList.contains('open')) content.innerHTML = '';
  }, 280);
  if (trigger && trigger.isConnected) setTimeout(() => trigger.focus({ preventScroll: true }), 80);
}

function setQuickViewImage(index) {
  const product = quickViewProduct();
  if (!product || !quickView) return;
  const images = product.images || [];
  if (!images.length) return;
  quickView.image = (index + images.length) % images.length;
  const main = $('#qvMainImage');
  if (main) main.src = images[quickView.image];
  $$('#quickViewContent [data-qv-image]').forEach((thumb) => {
    thumb.classList.toggle('active', Number(thumb.dataset.qvImage) === quickView.image);
  });
}

function bindQuickView(product) {
  $$('#quickViewContent [data-qv-image]').forEach((thumb) => {
    thumb.addEventListener('click', () => setQuickViewImage(Number(thumb.dataset.qvImage)));
  });

  $$('#quickViewContent [data-qv-gallery]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!quickView) return;
      setQuickViewImage(quickView.image + (button.dataset.qvGallery === 'next' ? 1 : -1));
    });
  });

  $$('#quickViewContent [data-qv-color]').forEach((button) => {
    if (button.disabled) return;
    button.addEventListener('click', () => {
      if (!quickView) return;
      const tone = button.dataset.qvColor;
      quickView.color = tone;
      const available = (product.sizes || []).find((size) => variantStock(product, tone, size) > 0);
      if (!available) quickView.size = product.sizes[0];
      else if (variantStock(product, tone, quickView.size) <= 0) quickView.size = available;
      quickView.qty = 1;
      updateQuickViewUI(product);
    });
  });

  $$('#quickViewContent [data-qv-size]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!quickView || button.disabled) return;
      quickView.size = button.dataset.qvSize;
      quickView.qty = 1;
      updateQuickViewUI(product);
    });
  });

  $$('#quickViewContent [data-qv-qty]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!quickView) return;
      const stock = variantStock(product, quickView.color, quickView.size);
      const delta = button.dataset.qvQty === 'plus' ? 1 : -1;
      quickView.qty = Math.max(1, Math.min(stock || 1, quickView.qty + delta));
      $('#qvQtyNum').textContent = quickView.qty;
    });
  });

  const add = $('#qvAddToCart');
  if (add) {
    add.addEventListener('click', () => {
      if (!quickView) return;
      const { color, size, qty } = quickView;
      if (variantStock(product, color, size) <= 0) return;
      const done = () => {
        closeQuickView();
        addToCart(product, color, size, qty);
      };
      if (!playAddToCart(add, done)) done();
    });
  }

  $$('#quickViewContent .accordion-head').forEach((head) => {
    head.addEventListener('click', () => {
      const item = head.parentElement;
      item.classList.toggle('open');
      head.setAttribute('aria-expanded', item.classList.contains('open') ? 'true' : 'false');
    });
  });
}

function updateQuickViewUI(product) {
  if (!quickView) return;
  const { color, size } = quickView;
  const stock = variantStock(product, color, size);
  const available = stock > 0;

  $$('#quickViewContent [data-qv-color]').forEach((button) => button.classList.toggle('active', button.dataset.qvColor === color));
  $$('#quickViewContent [data-qv-size]').forEach((button) => {
    const buttonStock = variantStock(product, color, button.dataset.qvSize);
    button.classList.toggle('disabled', buttonStock <= 0);
    button.disabled = buttonStock <= 0;
    button.classList.toggle('active', button.dataset.qvSize === size);
  });

  const colorLabel = $('#qvColorLabel');
  if (colorLabel) colorLabel.textContent = color;
  const sizeLabel = $('#qvSizeLabel');
  if (sizeLabel) sizeLabel.textContent = size;

  const availability = $('#qvAvailability');
  if (availability) {
    availability.className = 'availability' + (!available ? ' out' : '');
    availability.textContent = available ? 'En stock — prêt à être expédié' : 'En rupture';
  }

  const note = $('#qvStockNote');
  if (note) {
    note.className = 'stock-note' + (!available ? ' out' : '');
    note.textContent = available ? '' : 'En rupture. Choisissez une autre couleur ou ' + variantMeta(product).lower + '.';
  }

  const add = $('#qvAddToCart');
  if (add) {
    add.disabled = !available;
    setAddCartLabel(add, available ? 'Ajouter au panier' : 'En rupture');
  }

  const qty = $('#qvQtyNum');
  if (qty) qty.textContent = quickView.qty;

  const insta = $('#qvInstagram');
  if (insta) insta.href = instagramDmUrl();
}

/* ------------------------------ Favoris ------------------------------ */

function toggleWishlist(id) {
  const index = state.wishlist.indexOf(id);
  if (index === -1) {
    state.wishlist.push(id);
    toast('Ajouté à vos favoris.');
  } else {
    state.wishlist.splice(index, 1);
    toast('Retiré de vos favoris.');
  }
  writeStorage('dl_wish', state.wishlist);
  updateBadges();
  $$('[data-wish="' + CSS.escape(id) + '"]').forEach((button) => {
    const active = state.wishlist.includes(id);
    button.classList.toggle('active', active);
    button.setAttribute('aria-label', active ? 'Retirer des favoris' : 'Ajouter aux favoris');
  });
  if (location.hash.startsWith('#/favoris')) renderWishlist();
}

function renderWishlist() {
  const products = state.wishlist.map(productById).filter(Boolean);
  $('#wishlistGrid').innerHTML = products.length
    ? productGrid(products)
    : emptyState('Aucun favori pour l’instant', 'Cliquez sur le cœur d’une pièce pour la retrouver ici.', 'Découvrir la boutique', '#/boutique');
}

/* ------------------------------ Panier ------------------------------ */

function cartLines() {
  return state.cart.map((item) => {
    const product = productById(item.productId);
    if (!product) return null;
    return { ...item, product, stock: variantStock(product, item.color, item.size) };
  }).filter(Boolean);
}

function cartSubtotal() {
  return cartLines().reduce((sum, line) => sum + line.product.price * line.qty, 0);
}

/* ------------------------------ Animation « Ajouter au panier » ------------------------------ */

function addCartInner(label) {
  return '<span class="ac-label">' + esc(label) + '</span>' +
    '<span class="ac-cart" aria-hidden="true">' +
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 4h2.3l2.3 10.3h9.9l2-7.1H7.2"/><circle cx="9.6" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/></svg>' +
      '<span class="ac-dot"></span>' +
    '</span>' +
    '<span class="ac-check" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.6l4.4 4.4L19 6.6"/></svg>' +
    '</span>';
}

function setAddCartLabel(button, label) {
  if (!button) return;
  const node = $('.ac-label', button);
  if (node) node.textContent = label;
  else button.textContent = label;
}

function playAddToCart(button, onDone) {
  if (!button || button.disabled) return false;
  if (button.dataset.busy === 'true') return true;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

  button.dataset.busy = 'true';
  button.setAttribute('aria-busy', 'true');
  button.classList.remove('is-success');
  button.classList.add('is-adding');

  window.setTimeout(() => {
    button.classList.remove('is-adding');
    button.classList.add('is-success');
    window.setTimeout(() => {
      button.classList.remove('is-success');
      delete button.dataset.busy;
      button.removeAttribute('aria-busy');
      if (typeof onDone === 'function') onDone();
    }, 1400);
  }, 1200);

  return true;
}

function addToCart(product, color, size, qty) {
  const stock = variantStock(product, color, size);
  if (stock <= 0) {
    toast('Cette variante est en rupture.', 'error');
    return;
  }
  const existing = state.cart.find((item) => item.productId === product.id && item.color === color && item.size === size);
  if (existing) {
    existing.qty = Math.min(stock, existing.qty + qty);
  } else {
    state.cart.push({ productId: product.id, color, size, qty: Math.min(stock, qty) });
  }
  writeStorage('dl_cart', state.cart);
  updateBadges();
  renderCart();
  openCart();
  toast(product.name + ' a été ajouté au panier.');
}

function updateCartQty(index, delta) {
  const item = state.cart[index];
  if (!item) return;
  const product = productById(item.productId);
  if (!product) return;
  const stock = variantStock(product, item.color, item.size);
  const next = Math.min(stock, Math.max(0, item.qty + delta));
  if (next <= 0) {
    state.cart.splice(index, 1);
  } else {
    item.qty = next;
  }
  writeStorage('dl_cart', state.cart);
  updateBadges();
  renderCart();
}

function removeCartItem(index) {
  state.cart.splice(index, 1);
  writeStorage('dl_cart', state.cart);
  updateBadges();
  renderCart();
}

function renderCart() {
  const lines = cartLines();
  const container = $('#cartItems');
  const foot = $('#cartFoot');
  if (!container || !foot) return;

  if (!lines.length) {
    container.innerHTML =
      '<div class="cart-empty">' +
        '<svg class="icon"><use href="#i-bag"></use></svg>' +
        '<h3>Votre panier est vide</h3>' +
        '<p>Laissez-vous séduire par nos pièces sélectionnées.</p>' +
        '<button class="btn btn-gold" data-go-shop>Découvrir la boutique</button>' +
      '</div>';
    foot.innerHTML = '';
    return;
  }

  container.innerHTML = lines.map((line, index) =>
    '<div class="cart-item">' +
      '<a class="cart-thumb" href="' + productUrl(line.product) + '"><img src="' + esc(line.product.images[0] || IMG_LOGO_FULL) + '" alt="' + esc(line.product.name) + '"></a>' +
      '<div>' +
        '<div class="cart-item-top">' +
          '<div>' +
            '<h3><a href="' + productUrl(line.product) + '">' + esc(line.product.name) + '</a></h3>' +
            '<div class="variant">' + esc(line.color) + ' · ' + esc(variantMeta(line.product).label) + ' ' + esc(line.size) + '</div>' +
            '<div class="price">' + formatPrice(line.product.price) + '</div>' +
          '</div>' +
          '<button class="cart-remove" data-cart-remove="' + index + '" aria-label="Retirer ' + esc(line.product.name) + '"><svg class="icon"><use href="#i-trash"></use></svg></button>' +
        '</div>' +
        '<div class="cart-item-bottom">' +
          '<div class="qty sm">' +
            '<button class="qty-btn" data-cart-qty="' + index + '" data-delta="-1" aria-label="Diminuer"><svg class="icon sm"><use href="#i-minus"></use></svg></button>' +
            '<span class="qty-num">' + line.qty + '</span>' +
            '<button class="qty-btn" data-cart-qty="' + index + '" data-delta="1" aria-label="Augmenter"><svg class="icon sm"><use href="#i-plus"></use></svg></button>' +
          '</div>' +
          '<span class="line-total">' + formatPrice(line.product.price * line.qty) + '</span>' +
        '</div>' +
      '</div>' +
    '</div>'
  ).join('');

  const subtotal = cartSubtotal();
  const threshold = Number(state.settings.freeShippingFrom) || 0;
  const freeShipping = threshold > 0 && subtotal >= threshold;
  const remaining = threshold > 0 ? threshold - subtotal : 0;

  foot.innerHTML =
    (threshold > 0 && remaining > 0
      ? '<div class="free-ship-note">Plus que ' + formatPrice(remaining) + ' pour la livraison offerte.</div>'
      : threshold > 0 && remaining <= 0
        ? '<div class="free-ship-note">Livraison offerte sur cette commande.</div>'
        : '') +
    '<div class="summary-row"><span>Sous-total</span><span>' + formatPrice(subtotal) + '</span></div>' +
    '<div class="summary-row"><span>Livraison</span><span>' + (freeShipping ? 'Offerte' : 'Calculée au checkout') + '</span></div>' +
    '<div class="summary-row total"><span>Total articles</span><span>' + formatPrice(subtotal) + '</span></div>' +
    '<button class="btn btn-gold btn-block" id="checkoutBtn" style="margin-top:16px">Passer la commande</button>' +
    '<div style="font-size:10px;color:var(--muted);text-align:center;margin-top:10px">Paiement à la livraison · Confirmation par Instagram</div>';

  $('#checkoutBtn').addEventListener('click', openCheckout);
}

/* ------------------------------ Reçu de commande ------------------------------ */

let activeReceipt = null;

const RECEIPT_LEAD = 'Votre commande est bien enregistrée. Pour la confirmer, envoyez-nous votre référence en message direct sur Instagram, ou attendez que notre équipe vous appelle pour confirmer votre commande.';

function capitalizeFirst(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatOrderDate(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }).format(date).replace(':', 'h');
  } catch {
    return date.toLocaleString('fr-FR');
  }
}

function orderVariantText(item) {
  return [item && item.color, item && item.size].filter(Boolean).join(' · ');
}

function orderReceiptData(result) {
  const receipt = result && result.receipt ? result.receipt : (result || {});
  return {
    ref: receipt.ref || (result && result.ref) || '',
    createdAt: receipt.createdAt || (result && result.createdAt) || new Date().toISOString(),
    brandName: receipt.brandName || state.settings.brandName || 'Diamond Luxury',
    instagram: receipt.instagram || state.settings.instagram || 'diamond__luxury_',
    customer: receipt.customer || {},
    items: Array.isArray(receipt.items) ? receipt.items : [],
    shipping: receipt.shipping || {},
    subtotal: Number(receipt.subtotal) || 0,
    discount: Number(receipt.discount) || 0,
    promo: receipt.promo || null,
    delivery: Number(receipt.delivery) || 0,
    total: Number(receipt.total) || 0
  };
}

function buildReceiptHtml(result) {
  const data = orderReceiptData(result);
  const firstName = capitalizeFirst(data.customer.firstName || data.customer.fullName);
  const dateText = formatOrderDate(data.createdAt);
  const shipping = data.shipping;
  const office = shipping.stopdesk || null;
  const isStop = shipping.mode === 'stopdesk';
  const modeLabel = isStop ? 'Livraison au bureau' : 'Livraison à domicile';
  const deliveryText = data.delivery > 0 ? formatPrice(data.delivery) : 'Offerte';

  const itemRows = data.items.map((item) => {
    const variant = orderVariantText(item);
    const lineTotal = item.lineTotal != null ? item.lineTotal : (Number(item.price) || 0) * (Number(item.qty) || 1);
    return '<li class="receipt-item">' +
      '<div class="receipt-item-main">' +
        '<span class="receipt-item-name">' + esc(item.name) + '</span>' +
        (variant ? '<span class="receipt-item-variant">' + esc(variant) + '</span>' : '') +
      '</div>' +
      '<span class="receipt-item-qty">×' + (Number(item.qty) || 1) + '</span>' +
      '<span class="receipt-item-price">' + formatPrice(lineTotal) + '</span>' +
    '</li>';
  }).join('');

  const shippingLines = [
    ['Mode', modeLabel]
  ];
  if (isStop) {
    if (office && office.carrier) shippingLines.push(['Transporteur', office.carrier]);
    if (office && office.name) shippingLines.push(['Bureau', office.name]);
    if (office && office.address) shippingLines.push(['Adresse du bureau', office.address]);
  } else if (shipping.address) {
    shippingLines.push(['Adresse', shipping.address]);
  }
  if (shipping.wilayaName) shippingLines.push(['Wilaya', shipping.wilayaName]);
  if (shipping.communeName) shippingLines.push(['Commune', shipping.communeName]);
  shippingLines.push(['Frais de livraison', deliveryText]);

  const promoBlock = data.promo && data.discount > 0
    ? '<section class="receipt-block receipt-promo">' +
        '<h3>Remise promo</h3>' +
        '<div class="receipt-line"><span>Code <strong>' + esc(data.promo.code) + '</strong> (−' + (Number(data.promo.percent) || 0) + '%)</span><span>−' + formatPrice(data.discount) + '</span></div>' +
      '</section>'
    : '';

  const handle = data.instagram;
  const instagramHref = 'https://ig.me/m/' + encodeURIComponent(handle);
  const downloadIcon = '<svg class="icon sm" viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/></svg>';

  return '<div class="receipt" id="orderReceipt">' +
    '<div class="receipt-paper">' +
      '<header class="receipt-head">' +
        '<div class="receipt-logo"><img src="' + IMG_LOGO_FULL + '" alt="' + esc(data.brandName) + '"></div>' +
        '<p class="receipt-kicker">Diamond Luxury</p>' +
        '<p class="receipt-date">' + esc(dateText) + '</p>' +
      '</header>' +

      '<div class="receipt-seal" aria-hidden="true">' +
        '<svg viewBox="0 0 64 64">' +
          '<circle class="receipt-seal-ring" cx="32" cy="32" r="29"></circle>' +
          '<path class="receipt-seal-check" d="M19 33.5l8.5 8.5L45.5 22"></path>' +
        '</svg>' +
      '</div>' +

      '<h2 class="receipt-title">Merci <em>' + esc(firstName) + '</em> !</h2>' +
      '<p class="receipt-lead">' + esc(RECEIPT_LEAD) + '</p>' +

      '<ol class="receipt-tracker" aria-label="Suivi de la commande">' +
        '<li class="is-active is-done">' +
          '<span class="receipt-step-dot">1</span>' +
          '<span class="receipt-step-label">Enregistrée <svg class="icon receipt-step-check" viewBox="0 0 24 24"><use href="#i-check"></use></svg></span>' +
        '</li>' +
        '<li><span class="receipt-step-dot">2</span><span class="receipt-step-label">Confirmation</span></li>' +
        '<li><span class="receipt-step-dot">3</span><span class="receipt-step-label">Expédition</span></li>' +
      '</ol>' +

      '<div class="receipt-refbox">' +
        '<span class="receipt-ref-label">Référence de commande</span>' +
        '<strong class="receipt-ref">' + esc(data.ref) + '</strong>' +
        '<button type="button" class="btn btn-outline btn-sm receipt-copy" data-receipt-copy="' + esc(data.ref) + '">' +
          '<svg class="icon sm"><use href="#i-copy"></use></svg><span>Copier la référence</span>' +
        '</button>' +
      '</div>' +

      '<section class="receipt-block">' +
        '<h3>Articles commandés</h3>' +
        '<ul class="receipt-items">' + itemRows + '</ul>' +
      '</section>' +

      '<section class="receipt-block">' +
        '<h3>Livraison</h3>' +
        '<div class="receipt-lines">' +
          shippingLines.map((line) =>
            '<div class="receipt-line"><span>' + esc(line[0]) + '</span><span>' + esc(line[1]) + '</span></div>'
          ).join('') +
        '</div>' +
      '</section>' +

      promoBlock +

      '<div class="receipt-totals">' +
        '<div class="receipt-line"><span>Sous-total</span><span>' + formatPrice(data.subtotal) + '</span></div>' +
        '<div class="receipt-line"><span>Livraison</span><span>' + deliveryText + '</span></div>' +
        (promoBlock ? '<div class="receipt-line"><span>Remise ' + esc(data.promo.code) + '</span><span>−' + formatPrice(data.discount) + '</span></div>' : '') +
        '<div class="receipt-net">' +
          '<div class="receipt-net-label">Total net à régler</div>' +
          '<div class="receipt-net-value">' + formatPrice(data.total) + '</div>' +
          '<div class="receipt-net-note">Paiement à la livraison</div>' +
        '</div>' +
      '</div>' +

      '<div class="receipt-actions">' +
        '<a class="btn btn-gold btn-block" href="' + instagramHref + '" target="_blank" rel="noopener" data-instagram-confirm="' + esc(data.ref) + '">' +
          '<svg class="icon sm"><use href="#i-instagram"></use></svg> CONFIRMER SUR INSTAGRAM' +
        '</a>' +
        '<button type="button" class="btn btn-outline btn-block" data-receipt-download>' + downloadIcon + ' Télécharger mon reçu</button>' +
        '<button type="button" class="btn btn-block receipt-continue" data-close-modal>Continuer mes achats</button>' +
      '</div>' +
      '<p class="receipt-foot">Merci pour votre confiance · @' + esc(handle) + '</p>' +
    '</div>' +
  '</div>';
}

function buildReceiptSkeletonHtml() {
  return '<div class="receipt-paper receipt-skeleton" role="status" aria-live="polite">' +
    '<div class="sk-logo sk-shimmer"></div>' +
    '<div class="sk-line sk-shimmer sk-kicker"></div>' +
    '<div class="sk-line sk-shimmer sk-date"></div>' +
    '<div class="sk-seal sk-shimmer"></div>' +
    '<div class="sk-line sk-shimmer sk-title"></div>' +
    '<div class="sk-line sk-shimmer sk-lead"></div>' +
    '<div class="sk-line sk-shimmer sk-lead sk-lead-short"></div>' +
    '<div class="sk-tracker">' +
      '<span class="sk-step sk-shimmer"></span>' +
      '<span class="sk-step sk-shimmer"></span>' +
      '<span class="sk-step sk-shimmer"></span>' +
    '</div>' +
    '<div class="sk-refbox">' +
      '<div class="sk-line sk-shimmer sk-ref"></div>' +
      '<div class="sk-line sk-shimmer sk-refbtn"></div>' +
    '</div>' +
    '<div class="sk-section">' +
      '<div class="sk-line sk-shimmer sk-heading"></div>' +
      '<div class="sk-line sk-shimmer sk-item"></div>' +
      '<div class="sk-line sk-shimmer sk-item sk-item-short"></div>' +
    '</div>' +
    '<div class="sk-section">' +
      '<div class="sk-line sk-shimmer sk-heading"></div>' +
      '<div class="sk-line sk-shimmer sk-item"></div>' +
      '<div class="sk-line sk-shimmer sk-item sk-item-short"></div>' +
    '</div>' +
    '<div class="sk-total sk-shimmer"></div>' +
    '<p class="sk-caption">Enregistrement de votre commande…</p>' +
  '</div>';
}

function showOrderReceipt(result) {
  activeReceipt = orderReceiptData(result);
  const content = $('#modalContent');
  const skeleton = content && content.querySelector('.receipt-skeleton');
  if (skeleton) {
    skeleton.classList.add('is-leaving');
    setTimeout(() => {
      if (content.querySelector('.receipt-skeleton')) openModal(buildReceiptHtml(result));
    }, 220);
    return;
  }
  openModal(buildReceiptHtml(result));
}

function truncateCanvasText(ctx, text, maxWidth) {
  let value = String(text || '');
  if (ctx.measureText(value).width <= maxWidth) return value;
  while (value.length > 1 && ctx.measureText(value + '…').width > maxWidth) {
    value = value.slice(0, -1);
  }
  return value + '…';
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  words.forEach((word) => {
    const candidate = line ? line + ' ' + word : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function drawCanvasSpacedText(ctx, text, x, y, spacing, align) {
  const chars = Array.from(String(text || ''));
  const widths = chars.map((char) => ctx.measureText(char).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * Math.max(0, chars.length - 1);
  let cursor = align === 'center' ? x - total / 2 : x;
  const previousAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((char, index) => {
    ctx.fillText(char, cursor, y);
    cursor += widths[index] + spacing;
  });
  ctx.textAlign = previousAlign;
}

function loadReceiptLogo() {
  return new Promise((resolve) => {
    const image = new Image();
    let settled = false;
    const done = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    image.onload = () => done(image);
    image.onerror = () => done(null);
    image.src = IMG_LOGO_FULL;
    setTimeout(() => done(image.complete && image.naturalWidth ? image : null), 2500);
  });
}

function renderReceiptCanvas(data, logo) {
  const scale = 2;
  const W = 760;
  const M = 54;
  const contentW = W - M * 2;
  const serif = '"Didot", "Bodoni 72", "Playfair Display", Georgia, "Times New Roman", serif';
  const sans = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
  const gold = '#c9a227';
  const goldDeep = '#8a6a1f';
  const goldSoft = '#e8cd82';
  const ink = '#1a1815';
  const muted = '#7a7268';
  const line = '#e3d6b8';

  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '14px ' + sans;
  const leadLines = wrapCanvasText(measure, RECEIPT_LEAD, contentW - 40);

  const shipping = data.shipping || {};
  const office = shipping.stopdesk || null;
  const isStop = shipping.mode === 'stopdesk';
  const modeLabel = isStop ? 'Livraison au bureau' : 'Livraison à domicile';
  const deliveryText = data.delivery > 0 ? formatPrice(data.delivery) : 'Offerte';
  const shippingLines = [['Mode', modeLabel]];
  if (isStop) {
    if (office && office.carrier) shippingLines.push(['Transporteur', office.carrier]);
    if (office && office.name) shippingLines.push(['Bureau', office.name]);
    if (office && office.address) shippingLines.push(['Adresse du bureau', office.address]);
  } else if (shipping.address) {
    shippingLines.push(['Adresse', shipping.address]);
  }
  if (shipping.wilayaName) shippingLines.push(['Wilaya', shipping.wilayaName]);
  if (shipping.communeName) shippingLines.push(['Commune', shipping.communeName]);
  shippingLines.push(['Frais de livraison', deliveryText]);

  const items = data.items.map((item) => ({
    name: item.name || '',
    variant: orderVariantText(item),
    qty: Number(item.qty) || 1,
    lineTotal: item.lineTotal != null ? item.lineTotal : (Number(item.price) || 0) * (Number(item.qty) || 1)
  }));
  const itemsHeight = items.reduce((sum, item) => sum + (item.variant ? 48 : 36), 0);
  const promoBlock = data.promo && data.discount > 0;

  let y = 54;
  const logoTop = y; y += 84 + 24;
  const kickerY = y; y += 20;
  const dateY = y; y += 28;
  const dividerY = y; y += 32;
  const sealCy = y + 28; y += 56 + 22;
  const titleY = y + 32; y += 48;
  const leadTop = y + 14; y += leadLines.length * 22 + 16;
  const trackerTop = y; y += 52 + 22;
  const refTop = y; y += 86 + 30;
  const itemsTitleY = y + 10; y += 28;
  const itemsTop = y; y += itemsHeight + 12;
  const shipDividerY = y + 4; y += 28;
  const shipTitleY = y + 10; y += 26;
  const shipTop = y; y += shippingLines.length * 24 + 10;
  let promoDividerY = 0;
  let promoTitleY = 0;
  let promoLineY = 0;
  if (promoBlock) {
    promoDividerY = y + 4; y += 28;
    promoTitleY = y + 10; y += 24;
    promoLineY = y + 10; y += 24;
  }
  const totalsDividerY = y + 10; y += 26;
  const subtotalY = y + 12; y += 25;
  const deliveryY = y + 12; y += 25;
  let discountY = 0;
  if (promoBlock) { discountY = y + 12; y += 25; }
  const netTop = y + 10;
  const netH = 86;
  y = netTop + netH + 30;
  const footY = y;
  const totalH = Math.ceil(y + 42);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(totalH * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#fbf7f0';
  ctx.fillRect(0, 0, W, totalH);
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(18, 18, W - 36, totalH - 36);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(26.5, 26.5, W - 53, totalH - 53);
  ctx.strokeStyle = 'rgba(201,162,39,.45)';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(33.5, 33.5, W - 67, totalH - 67);

  const drawCorner = (cx, cy) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 3.4);
    ctx.lineTo(cx + 3.4, cy);
    ctx.lineTo(cx, cy + 3.4);
    ctx.lineTo(cx - 3.4, cy);
    ctx.closePath();
    ctx.fillStyle = gold;
    ctx.fill();
  };
  drawCorner(33.5, 33.5);
  drawCorner(W - 33.5, 33.5);
  drawCorner(33.5, totalH - 33.5);
  drawCorner(W - 33.5, totalH - 33.5);

  const logoSize = 84;
  if (logo && logo.naturalWidth) {
    const ratio = Math.min(logoSize / logo.naturalWidth, logoSize / logo.naturalHeight);
    const width = logo.naturalWidth * ratio;
    const height = logo.naturalHeight * ratio;
    ctx.drawImage(logo, W / 2 - width / 2, logoTop + (logoSize - height) / 2, width, height);
  } else {
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(W / 2, logoTop + 12);
    ctx.lineTo(W / 2 + 24, logoTop + 32);
    ctx.lineTo(W / 2, logoTop + 72);
    ctx.lineTo(W / 2 - 24, logoTop + 32);
    ctx.closePath();
    ctx.stroke();
    ctx.font = '18px ' + serif;
    ctx.fillStyle = goldDeep;
    ctx.textAlign = 'center';
    ctx.fillText('DL', W / 2, logoTop + 52);
  }

  ctx.textAlign = 'center';
  ctx.font = '600 10.5px ' + sans;
  ctx.fillStyle = goldDeep;
  drawCanvasSpacedText(ctx, 'DIAMOND LUXURY', W / 2, kickerY, 2.6, 'center');
  ctx.font = '13px ' + sans;
  ctx.fillStyle = muted;
  ctx.fillText(formatOrderDate(data.createdAt), W / 2, dateY);

  ctx.strokeStyle = 'rgba(201,162,39,.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(M + 30, dividerY);
  ctx.lineTo(W - M - 30, dividerY);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(W / 2, sealCy, 28, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(201,162,39,.09)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,39,.55)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 13, sealCy + 1.5);
  ctx.lineTo(W / 2 - 4.5, sealCy + 10);
  ctx.lineTo(W / 2 + 14, sealCy - 9);
  ctx.strokeStyle = goldDeep;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  const firstName = capitalizeFirst(data.customer.firstName || data.customer.fullName);
  if (firstName) {
    const pre = 'Merci ';
    const post = ' !';
    ctx.font = '32px ' + serif;
    const preW = ctx.measureText(pre).width;
    ctx.font = 'italic 32px ' + serif;
    const nameW = ctx.measureText(firstName).width;
    ctx.font = '32px ' + serif;
    const postW = ctx.measureText(post).width;
    let cursor = W / 2 - (preW + nameW + postW) / 2;
    ctx.textAlign = 'left';
    ctx.font = '32px ' + serif;
    ctx.fillStyle = ink;
    ctx.fillText(pre, cursor, titleY);
    cursor += preW;
    ctx.font = 'italic 32px ' + serif;
    ctx.fillStyle = goldDeep;
    ctx.fillText(firstName, cursor, titleY);
    cursor += nameW;
    ctx.font = '32px ' + serif;
    ctx.fillStyle = ink;
    ctx.fillText(post, cursor, titleY);
  } else {
    ctx.textAlign = 'center';
    ctx.font = '32px ' + serif;
    ctx.fillStyle = ink;
    ctx.fillText('Merci !', W / 2, titleY);
  }

  ctx.textAlign = 'center';
  ctx.font = '13.5px ' + sans;
  ctx.fillStyle = muted;
  leadLines.forEach((textLine, index) => {
    ctx.fillText(textLine, W / 2, leadTop + index * 22);
  });

  const colW = contentW / 3;
  const labels = ['ENREGISTRÉE ✓', 'CONFIRMATION', 'EXPÉDITION'];
  for (let index = 0; index < 3; index += 1) {
    const cx = M + colW * (index + 0.5);
    if (index < 2) {
      ctx.strokeStyle = '#e9dfcb';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + 17, trackerTop + 13);
      ctx.lineTo(cx + colW - 17, trackerTop + 13);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, trackerTop + 13, 13, 0, Math.PI * 2);
    if (index === 0) {
      ctx.fillStyle = gold;
      ctx.fill();
      ctx.strokeStyle = gold;
    } else {
      ctx.fillStyle = '#fffdf8';
      ctx.fill();
      ctx.strokeStyle = line;
    }
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = '600 10px ' + sans;
    ctx.fillStyle = index === 0 ? '#ffffff' : muted;
    ctx.textAlign = 'center';
    ctx.fillText(String(index + 1), cx, trackerTop + 17);
    ctx.font = '600 8.5px ' + sans;
    ctx.fillStyle = index === 0 ? goldDeep : '#a8a095';
    drawCanvasSpacedText(ctx, labels[index], cx, trackerTop + 43, 0.7, 'center');
  }

  const refX = M + 40;
  const refW = contentW - 80;
  const refH = 86;
  ctx.fillStyle = 'rgba(201,162,39,.08)';
  ctx.fillRect(refX, refTop, refW, refH);
  ctx.strokeStyle = 'rgba(201,162,39,.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(refX + 0.5, refTop + 0.5, refW - 1, refH - 1);
  ctx.textAlign = 'center';
  ctx.font = '600 8.5px ' + sans;
  ctx.fillStyle = muted;
  drawCanvasSpacedText(ctx, 'RÉFÉRENCE DE COMMANDE', W / 2, refTop + 24, 1.8, 'center');
  ctx.font = '23px ' + serif;
  ctx.fillStyle = ink;
  drawCanvasSpacedText(ctx, data.ref, W / 2, refTop + 58, 2.4, 'center');

  const drawSectionTitle = (text, baselineY, topY) => {
    ctx.textAlign = 'left';
    ctx.font = '600 9px ' + sans;
    ctx.fillStyle = goldDeep;
    drawCanvasSpacedText(ctx, text, M, baselineY, 1.7, 'left');
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M, topY);
    ctx.lineTo(W - M, topY);
    ctx.stroke();
  };

  drawSectionTitle('ARTICLES COMMANDÉS', itemsTitleY, itemsTitleY + 8);

  let rowY = itemsTop;
  items.forEach((item, index) => {
    const rowH = item.variant ? 48 : 36;
    ctx.textAlign = 'left';
    ctx.font = '13px ' + sans;
    ctx.fillStyle = ink;
    ctx.fillText(truncateCanvasText(ctx, item.name, contentW - 160), M, rowY + 14);
    if (item.variant) {
      ctx.font = '10.5px ' + sans;
      ctx.fillStyle = muted;
      ctx.fillText(truncateCanvasText(ctx, item.variant, contentW - 160), M, rowY + 31);
    }
    ctx.textAlign = 'right';
    ctx.font = '11px ' + sans;
    ctx.fillStyle = muted;
    ctx.fillText('×' + item.qty, W - M - 92, rowY + 14);
    ctx.font = '13px ' + sans;
    ctx.fillStyle = ink;
    ctx.fillText(formatPrice(item.lineTotal), W - M, rowY + 14);
    if (index < items.length - 1) {
      ctx.strokeStyle = '#f0e9dc';
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(M, rowY + rowH - 5);
      ctx.lineTo(W - M, rowY + rowH - 5);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    rowY += rowH;
  });

  drawSectionTitle('LIVRAISON', shipTitleY, shipDividerY);

  shippingLines.forEach((entry, index) => {
    const lineY = shipTop + index * 24;
    ctx.textAlign = 'left';
    ctx.font = '12px ' + sans;
    ctx.fillStyle = muted;
    ctx.fillText(entry[0], M, lineY);
    ctx.textAlign = 'right';
    ctx.font = '12px ' + sans;
    ctx.fillStyle = ink;
    ctx.fillText(truncateCanvasText(ctx, entry[1], contentW * 0.62), W - M, lineY);
  });

  if (promoBlock) {
    drawSectionTitle('REMISE PROMO', promoTitleY, promoDividerY);
    ctx.textAlign = 'left';
    ctx.font = '12px ' + sans;
    ctx.fillStyle = muted;
    ctx.fillText('Code ' + data.promo.code + ' (−' + (Number(data.promo.percent) || 0) + '%)', M, promoLineY);
    ctx.textAlign = 'right';
    ctx.fillStyle = goldDeep;
    ctx.fillText('−' + formatPrice(data.discount), W - M, promoLineY);
  }

  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(M, totalsDividerY);
  ctx.lineTo(W - M, totalsDividerY);
  ctx.stroke();

  const drawTotalLine = (label, value, lineY, color) => {
    ctx.textAlign = 'left';
    ctx.font = '12px ' + sans;
    ctx.fillStyle = muted;
    ctx.fillText(label, M, lineY);
    ctx.textAlign = 'right';
    ctx.font = '12px ' + sans;
    ctx.fillStyle = color || ink;
    ctx.fillText(value, W - M, lineY);
  };
  drawTotalLine('Sous-total', formatPrice(data.subtotal), subtotalY);
  drawTotalLine('Livraison', deliveryText, deliveryY);
  if (promoBlock) drawTotalLine('Remise ' + data.promo.code, '−' + formatPrice(data.discount), discountY, goldDeep);

  const netX = M + 20;
  const netW = contentW - 40;
  ctx.fillStyle = ink;
  ctx.fillRect(netX, netTop, netW, netH);
  ctx.strokeStyle = 'rgba(201,162,39,.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(netX + 5.5, netTop + 5.5, netW - 11, netH - 11);
  ctx.textAlign = 'center';
  ctx.font = '600 8.5px ' + sans;
  ctx.fillStyle = goldSoft;
  drawCanvasSpacedText(ctx, 'TOTAL NET À RÉGLER', W / 2, netTop + 24, 2.1, 'center');
  ctx.font = '28px ' + serif;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(formatPrice(data.total), W / 2, netTop + 56);
  ctx.font = '600 8.5px ' + sans;
  ctx.fillStyle = '#cfc6b8';
  drawCanvasSpacedText(ctx, 'PAIEMENT À LA LIVRAISON', W / 2, netTop + 73, 1.4, 'center');

  ctx.textAlign = 'center';
  ctx.font = '10px ' + sans;
  ctx.fillStyle = muted;
  ctx.fillText('Merci pour votre confiance · @' + data.instagram, W / 2, footY);

  return canvas;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Image indisponible.'));
      }, 'image/png');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const binary = atob(dataUrl.split(',')[1]);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
      resolve(new Blob([bytes], { type: 'image/png' }));
    } catch (error) {
      reject(error);
    }
  });
}

async function saveReceiptBlob(blob, filename) {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS && typeof File === 'function' && navigator.canShare) {
    const file = new File([blob], filename, { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: filename });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function downloadOrderReceipt(button) {
  const data = activeReceipt;
  if (!data) return;
  const original = button.innerHTML;
  button.disabled = true;
  button.textContent = 'Préparation de l’image…';
  try {
    const logo = await loadReceiptLogo();
    const canvas = renderReceiptCanvas(data, logo);
    const blob = await canvasToBlob(canvas);
    const filename = 'Recu-DiamondLuxury-' + (data.ref || 'commande') + '.png';
    await saveReceiptBlob(blob, filename);
    toast('Reçu téléchargé.');
  } catch (error) {
    toast('Téléchargement impossible. Réessayez.', 'error');
  } finally {
    button.disabled = false;
    button.innerHTML = original;
  }
}

/* ------------------------------ Commande ------------------------------ */

async function openCheckout() {
  const lines = cartLines();
  if (!lines.length) return;
  if (!state.shipping.wilayas.length) await loadShippingWilayas();

  const subtotal = cartSubtotal();
  const settings = state.settings;
  const draft = {
    wilayaId: '',
    communeId: '',
    mode: '',
    stopdeskId: '',
    stopdesk: null,
    quote: null,
    homeQuote: null,
    stopQuote: null,
    promo: null,
    stopdesks: []
  };

  const wilayaOptions = state.shipping.wilayas.length
    ? '<option value="">Choisir la wilaya…</option>' + state.shipping.wilayas.map((wilaya) =>
        '<option value="' + wilaya.id + '">' + esc(wilaya.label) + '</option>').join('')
    : '<option value="">Wilayas indisponibles</option>';

  openModal(
    '<h2>Finaliser la commande</h2>' +
    '<p class="modal-sub">Livraison dans les 58 wilayas — paiement à la réception de votre colis.</p>' +
    '<div class="checkout-progress" id="checkoutProgress">' +
      '<div class="cp-head"><span class="cp-label">Votre progression</span><span class="cp-count" id="cpCount">0/6</span></div>' +
      '<div class="cp-track"><span class="cp-fill" id="cpFill"></span></div>' +
    '</div>' +
    '<form id="checkoutForm" novalidate>' +
      '<div class="form-grid">' +
        '<div class="field"><label for="oFirstName">Prénom *</label><div class="field-control"><input id="oFirstName" name="firstName" required maxlength="60" autocomplete="given-name" placeholder="Votre prénom"></div></div>' +
        '<div class="field"><label for="oLastName">Nom *</label><div class="field-control"><input id="oLastName" name="lastName" required maxlength="60" autocomplete="family-name" placeholder="Votre nom"></div></div>' +
        '<div class="field"><label for="oPhone">Téléphone *</label><div class="field-control"><input id="oPhone" name="phone" required inputmode="numeric" maxlength="13" autocomplete="tel" placeholder="0555 00 00 00"></div><span class="field-hint" id="phoneHint">Format : 05, 06 ou 07 suivi de 8 chiffres</span></div>' +
        '<div class="field field-select"><label for="oWilaya">Wilaya *</label><div class="field-control"><select id="oWilaya" name="wilaya" required>' + wilayaOptions + '</select></div></div>' +
        '<div class="field field-select"><label for="oCommune">Commune *</label><div class="field-control"><select id="oCommune" name="commune" required disabled><option value="">Choisissez la wilaya d’abord</option></select></div></div>' +
        '<div class="field full"><label>Mode de livraison *</label>' +
          '<div class="delivery-modes" id="deliveryModes" role="radiogroup" aria-label="Mode de livraison">' +
            '<div class="delivery-card" data-mode-card="stopdesk">' +
              '<button type="button" class="delivery-mode" data-mode="stopdesk" role="radio" aria-checked="false">' +
                '<span class="mode-icon"><svg class="icon sm"><use href="#i-map"></use></svg></span>' +
                '<span class="mode-text"><strong>Livraison au bureau</strong><small>Retrait dans un point relais</small></span>' +
                '<span class="mode-radio" aria-hidden="true"></span>' +
              '</button>' +
              '<div class="stopdesk-panel" id="stopdeskPanel" hidden>' +
                '<div class="stopdesk-list" id="stopdeskList" role="radiogroup" aria-label="Bureaux de livraison"></div>' +
                '<span class="field-hint" id="stopdeskHint"></span>' +
              '</div>' +
            '</div>' +
            '<div class="delivery-card" data-mode-card="domicile">' +
              '<button type="button" class="delivery-mode" data-mode="domicile" role="radio" aria-checked="false">' +
                '<span class="mode-icon"><svg class="icon sm"><use href="#i-truck"></use></svg></span>' +
                '<span class="mode-text"><strong>Livraison à domicile</strong><small>Chez vous, à l’adresse indiquée</small></span>' +
                '<span class="mode-price" id="homePrice"></span>' +
                '<span class="mode-radio" aria-hidden="true"></span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="field full" id="addressField" hidden><label for="oAddress">Adresse *</label><div class="field-control"><input id="oAddress" name="address" autocomplete="street-address" placeholder="Cité, rue, numéro, repère…"></div></div>' +
        '<div class="field full"><label for="oNotes">Note (facultatif)</label><textarea id="oNotes" name="notes" rows="2" placeholder="Repère, préférence de livraison…"></textarea></div>' +
        '<div class="field full promo-field"><label for="oPromo">Code promo (facultatif)</label>' +
          '<div class="promo-input">' +
            '<input id="oPromo" name="promo" autocomplete="off" spellcheck="false" placeholder="EX. DIAMOND10" maxlength="30">' +
            '<button type="button" class="btn btn-outline" id="applyPromo">Appliquer</button>' +
          '</div>' +
          '<span class="field-hint" id="promoHint"></span>' +
        '</div>' +
      '</div>' +
      '<div class="checkout-summary">' +
        lines.map((line) =>
          '<div class="summary-row"><span>' + esc(line.product.name) + ' × ' + line.qty + ' <small style="color:var(--muted)">(' + esc(line.color) + ' · ' + esc(variantMeta(line.product).label) + ' ' + esc(line.size) + ')</small></span><span>' + formatPrice(line.product.price * line.qty) + '</span></div>'
        ).join('') +
        '<div class="summary-row promo-summary" id="promoSummary" hidden><span>Réduction <small id="promoLabel"></small></span><span id="promoAmount"></span></div>' +
        '<div class="summary-row"><span>Livraison</span><span id="checkoutDelivery">Choisissez un mode de livraison</span></div>' +
        '<div class="summary-row total"><span>Total</span><span id="checkoutTotal">' + formatPrice(subtotal) + '</span></div>' +
      '</div>' +
      '<div class="shipping-source" id="shippingSource"></div>' +
      '<div class="form-error" id="checkoutError"></div>' +
      '<div style="margin-top:18px"><button type="submit" class="btn btn-block btn-checkout" id="checkoutSubmit">Confirmer la commande</button></div>' +
      '<p class="wa-note" style="text-align:center">En confirmant, votre commande est enregistrée et vous pourrez la confirmer directement sur notre Instagram.</p>' +
    '</form>'
  );

  const form = $('#checkoutForm');
  const firstNameInput = $('#oFirstName');
  const lastNameInput = $('#oLastName');
  const wilayaSelect = $('#oWilaya');
  const communeSelect = $('#oCommune');
  const stopdeskPanel = $('#stopdeskPanel');
  const stopdeskList = $('#stopdeskList');
  const stopdeskHint = $('#stopdeskHint');
  const homePrice = $('#homePrice');
  const addressField = $('#addressField');
  const addressInput = $('#oAddress');
  const phoneInput = $('#oPhone');
  const phoneHint = $('#phoneHint');
  const deliveryLabel = $('#checkoutDelivery');
  const totalLabel = $('#checkoutTotal');
  const shippingSource = $('#shippingSource');
  const submit = $('#checkoutSubmit');
  const errorBox = $('#checkoutError');
  const deliveryModesEl = $('#deliveryModes');
  const stopdeskModeButton = $('#deliveryModes [data-mode="stopdesk"]');
  const promoInput = $('#oPromo');
  const promoApply = $('#applyPromo');
  const promoHint = $('#promoHint');
  const promoSummary = $('#promoSummary');
  const promoLabel = $('#promoLabel');
  const promoAmount = $('#promoAmount');
  const progressCount = $('#cpCount');
  const progressFill = $('#cpFill');
  const progressTrack = progressFill ? progressFill.parentElement : null;

  const validPhone = (value) => /^0[567]\d{8}$/.test(digits(value));

  function formatPhone(value) {
    const d = digits(value).slice(0, 10);
    let out = d.slice(0, 4);
    if (d.length > 4) out += ' ' + d.slice(4, 6);
    if (d.length > 6) out += ' ' + d.slice(6, 8);
    if (d.length > 8) out += ' ' + d.slice(8, 10);
    return out;
  }

  const textOk = (input) => input.value.trim().length >= 3;

  function markField(input, ok) {
    const field = input ? input.closest('.field') : null;
    if (field) field.classList.toggle('is-valid', !!ok);
  }

  function updateProgress() {
    const firstOk = textOk(firstNameInput);
    const lastOk = textOk(lastNameInput);
    const phoneOk = validPhone(phoneInput.value);
    const wilayaOk = !!wilayaSelect.value;
    const communeOk = !!communeSelect.value;
    const modeOk = !!draft.mode;
    const extraOk = draft.mode === 'domicile'
      ? textOk(addressInput)
      : draft.mode === 'stopdesk' ? !!draft.stopdesk : false;

    markField(firstNameInput, firstOk);
    markField(lastNameInput, lastOk);
    markField(phoneInput, phoneOk);
    markField(wilayaSelect, wilayaOk);
    markField(communeSelect, communeOk);
    markField(addressInput, draft.mode === 'domicile' && extraOk);

    const total = modeOk ? 7 : 6;
    let done = 0;
    if (firstOk) done += 1;
    if (lastOk) done += 1;
    if (phoneOk) done += 1;
    if (wilayaOk) done += 1;
    if (communeOk) done += 1;
    if (modeOk) done += 1;
    if (modeOk && extraOk) done += 1;
    done = Math.min(done, total);

    if (progressCount) progressCount.textContent = done + '/' + total;
    if (progressFill) progressFill.style.width = Math.round((done / total) * 100) + '%';
    if (progressTrack) progressTrack.classList.toggle('is-complete', done === total);

    const ready = firstOk && lastOk && phoneOk && wilayaOk && communeOk && modeOk && extraOk;
    submit.classList.toggle('is-ready', ready);
  }

  function showError(message, scroll = true) {
    errorBox.textContent = message;
    errorBox.classList.add('show');
    if (scroll) errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hideError() {
    errorBox.classList.remove('show');
    errorBox.textContent = '';
  }

  function focusMissingField(target, focusTarget) {
    if (!target) return;
    const field = target.closest ? (target.closest('.field') || target) : target;
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const focusEl = focusTarget || target;
    if (focusEl && typeof focusEl.focus === 'function') {
      try { focusEl.focus({ preventScroll: true }); } catch { focusEl.focus(); }
    }
    field.classList.remove('is-invalid-pulse');
    void field.offsetWidth;
    field.classList.add('is-invalid-pulse');
    setTimeout(() => field.classList.remove('is-invalid-pulse'), 1100);
  }

  function firstInvalidField() {
    const first = firstNameInput.value.trim();
    if (first.length < 3) return { el: firstNameInput, message: first ? 'Le prénom doit contenir au moins 3 caractères.' : 'Votre prénom est obligatoire.' };
    const last = lastNameInput.value.trim();
    if (last.length < 3) return { el: lastNameInput, message: last ? 'Le nom doit contenir au moins 3 caractères.' : 'Votre nom est obligatoire.' };
    if (!validPhone(phoneInput.value)) return { el: phoneInput, message: 'Numéro invalide : il doit commencer par 05, 06 ou 07 et contenir exactement 10 chiffres.' };
    if (!draft.wilayaId) return { el: wilayaSelect, message: 'Choisissez votre wilaya.' };
    if (!draft.communeId) return { el: communeSelect, message: 'Choisissez votre commune.' };
    if (!draft.mode) return { el: deliveryModesEl, focus: deliveryModesEl.querySelector('[data-mode]'), message: 'Choisissez un mode de livraison.' };
    if (draft.mode === 'domicile') {
      const address = addressInput.value.trim();
      if (address.length < 3) return { el: addressInput, message: address ? 'L’adresse doit contenir au moins 3 caractères.' : 'Votre adresse est obligatoire pour la livraison à domicile.' };
    }
    if (draft.mode === 'stopdesk' && !draft.stopdesk) {
      return { el: stopdeskPanel, focus: stopdeskList.querySelector('.stopdesk-card') || stopdeskModeButton, message: 'Choisissez un bureau de livraison.' };
    }
    if (!draft.quote) return { el: null, message: 'Patientez pendant le calcul des frais de livraison.' };
    return null;
  }

  function setPhoneHint() {
    const value = digits(phoneInput.value);
    if (!value) {
      phoneHint.textContent = 'Format : 05, 06 ou 07 suivi de 8 chiffres';
      phoneHint.classList.remove('error');
      phoneInput.classList.remove('invalid');
      return;
    }
    const ok = validPhone(value);
    phoneInput.classList.toggle('invalid', !ok);
    phoneHint.textContent = ok ? 'Format : 05, 06 ou 07 suivi de 8 chiffres' : 'Le numéro doit commencer par 05, 06 ou 07 et contenir exactement 10 chiffres.';
    phoneHint.classList.toggle('error', !ok);
  }

  function onPhoneInput() {
    const caret = phoneInput.selectionStart || 0;
    const digitsBefore = digits(phoneInput.value.slice(0, caret)).length;
    const formatted = formatPhone(phoneInput.value);
    phoneInput.value = formatted;

    let pos = 0;
    let seen = 0;
    while (pos < formatted.length && seen < digitsBefore) {
      if (/\d/.test(formatted[pos])) seen += 1;
      pos += 1;
    }
    if (document.activeElement === phoneInput) {
      phoneInput.setSelectionRange(pos, pos);
    }

    setPhoneHint();
    updateProgress();
  }

  phoneInput.addEventListener('input', onPhoneInput);
  phoneInput.addEventListener('blur', () => {
    phoneInput.value = formatPhone(phoneInput.value);
    setPhoneHint();
    updateProgress();
  });

  function quoteText(quote) {
    if (!quote) return '';
    return quote.price === 0 ? 'Offerte' : formatPrice(quote.price);
  }

  function officeDeliveryPrice(office) {
    if (!office) return null;
    const freeFrom = Number(state.settings.freeShippingFrom) || 0;
    if (freeFrom > 0 && subtotal >= freeFrom) return 0;
    const price = Number(office.price);
    return Number.isFinite(price) ? price : null;
  }

  function promoDiscount() {
    if (!draft.promo) return 0;
    return Math.round(subtotal * (Number(draft.promo.percent) || 0) / 100);
  }

  function updateTotal() {
    const delivery = draft.quote ? draft.quote.price : null;
    const discount = promoDiscount();
    totalLabel.textContent = formatPrice(Math.max(0, subtotal - discount) + (delivery || 0));
    if (draft.promo && discount > 0) {
      promoSummary.hidden = false;
      promoLabel.textContent = '(' + draft.promo.code + ' · −' + draft.promo.percent + '%)';
      promoAmount.textContent = '−' + formatPrice(discount);
    } else {
      promoSummary.hidden = true;
      promoLabel.textContent = '';
      promoAmount.textContent = '';
    }
  }

  async function applyPromo() {
    const code = promoInput.value.trim().toUpperCase();
    promoHint.classList.remove('error');
    if (!code) {
      draft.promo = null;
      promoHint.textContent = 'Saisissez un code pour bénéficier de la réduction.';
      applyQuote();
      return;
    }
    promoApply.disabled = true;
    promoApply.textContent = 'Vérification…';
    promoHint.textContent = '';
    try {
      const response = await fetch(API_BASE + '/api/promos/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Vérification impossible.');
      if (!result.valid) {
        draft.promo = null;
        promoHint.textContent = result.error || 'Code promo invalide ou désactivé.';
        promoHint.classList.add('error');
      } else {
        draft.promo = { code: result.code, percent: result.percent };
        promoHint.textContent = 'Code ' + result.code + ' appliqué : −' + result.percent + '% sur les articles.';
      }
      applyQuote();
    } catch (error) {
      draft.promo = null;
      promoHint.textContent = error.message;
      promoHint.classList.add('error');
      applyQuote();
    } finally {
      promoApply.disabled = false;
      promoApply.textContent = 'Appliquer';
    }
  }

  promoInput.addEventListener('input', () => {
    promoInput.value = promoInput.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  });
  promoInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    applyPromo();
  });
  promoApply.addEventListener('click', applyPromo);

  function updateStopDeskPrices() {
    $$('[data-office-index]', stopdeskList).forEach((button) => {
      const office = draft.stopdesks[Number(button.dataset.officeIndex)];
      const price = officeDeliveryPrice(office);
      const node = $('.stopdesk-price', button);
      if (node) node.textContent = '— ' + (price != null ? formatPrice(price) : (quoteText(draft.stopQuote) || '…'));
    });
  }

  function applyQuote() {
    draft.quote = draft.mode === 'stopdesk'
      ? draft.stopQuote
      : draft.mode === 'domicile' ? draft.homeQuote : null;
    const quote = draft.quote;

    if (!draft.mode) {
      deliveryLabel.textContent = 'Choisissez un mode de livraison';
      shippingSource.textContent = '';
    } else if (!draft.wilayaId || !draft.communeId) {
      deliveryLabel.textContent = draft.wilayaId ? 'Choisissez votre commune' : 'Choisissez votre wilaya';
      shippingSource.textContent = '';
    } else if (!quote) {
      deliveryLabel.textContent = 'Calcul en cours…';
      shippingSource.textContent = '';
    } else {
      deliveryLabel.textContent = quoteText(quote);
      if (quote.price === 0 && quote.basePrice > 0) {
        shippingSource.textContent = 'Livraison offerte : votre panier dépasse ' + formatPrice(quote.freeShippingFrom) + '.';
      } else if (quote.source === 'zimou') {
        shippingSource.textContent = 'Tarif Zimou Express · ' + (quote.label || (draft.mode === 'stopdesk' ? 'Point relais' : 'Domicile'));
      } else {
        shippingSource.textContent = 'Tarif indicatif · Zimou Express sera utilisé dès que la clé API sera configurée.';
      }
    }

    homePrice.textContent = quoteText(draft.homeQuote);
    updateStopDeskPrices();
    updateTotal();
  }

  let officeQuoteRequest = 0;

  async function refreshSelectedOfficeQuote() {
    const office = draft.stopdesk;
    if (draft.mode !== 'stopdesk' || !office) {
      applyQuote();
      return;
    }
    const requestId = ++officeQuoteRequest;
    const localPrice = officeDeliveryPrice(office);
    draft.stopQuote = localPrice != null
      ? { price: localPrice, source: 'zimou', method: 'stopdesk', label: office.carrier ? 'Point relais · ' + office.carrier : 'Point relais' }
      : null;
    applyQuote();

    if (office.id == null) return;
    try {
      const quote = await shippingQuote(draft.wilayaId, draft.communeId, 'stopdesk', subtotal, office.id);
      if (requestId !== officeQuoteRequest) return;
      draft.stopQuote = quote;
    } catch {
      if (requestId !== officeQuoteRequest) return;
    }
    applyQuote();
  }

  function selectStopDesk(index) {
    const office = draft.stopdesks[index];
    if (!office) return;
    draft.stopdesk = office;
    draft.stopdeskId = office.id != null ? String(office.id) : '';
    $$('[data-office-index]', stopdeskList).forEach((button) => {
      const active = Number(button.dataset.officeIndex) === index;
      button.classList.toggle('active', active);
      button.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    refreshSelectedOfficeQuote();
    updateProgress();
  }

  function renderStopDesks() {
    stopdeskList.innerHTML = draft.stopdesks.map((office, index) => {
      const carrier = carrierOf(office);
      const selected = draft.stopdesk === office;
      const officePrice = officeDeliveryPrice(office);
      const priceLabel = officePrice != null ? formatPrice(officePrice) : (quoteText(draft.stopQuote) || '…');
      const logo = office.logo || carrier.logo;
      return '<button type="button" class="stopdesk-card' + (selected ? ' active' : '') + '" data-office-index="' + index + '" role="radio" aria-checked="' + (selected ? 'true' : 'false') + '">' +
        '<span class="carrier-logo" style="color:' + carrier.color + ';background:' + carrier.bg + '">' +
          (logo
            ? '<img src="' + esc(logo) + '" alt="' + esc(carrier.name) + '">'
            : esc(carrier.initials)) +
        '</span>' +
        '<span class="stopdesk-main">' +
          '<span class="stopdesk-title"><strong>' + esc(carrier.name) + '</strong> <span class="stopdesk-price">— ' + esc(priceLabel) + '</span></span>' +
          '<span class="stopdesk-address">' + esc(office.address || '') + '</span>' +
        '</span>' +
        '<span class="mode-radio" aria-hidden="true"></span>' +
      '</button>';
    }).join('');

    $$('[data-office-index]', stopdeskList).forEach((button) => {
      button.addEventListener('click', () => selectStopDesk(Number(button.dataset.officeIndex)));
    });
  }

  function setMode(mode) {
    draft.mode = mode;
    $$('#deliveryModes [data-mode]').forEach((button) => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-checked', active ? 'true' : 'false');
      const card = button.closest('.delivery-card');
      if (card) card.classList.toggle('active', active);
    });

    const isHome = mode === 'domicile';
    const isStop = mode === 'stopdesk';
    addressField.hidden = !isHome;
    addressInput.required = isHome;
    stopdeskPanel.hidden = !isStop || !draft.communeId;

    if (!isHome) addressInput.value = '';
    if (isStop && draft.communeId) loadStopDesks();

    if (draft.communeId && (!draft.homeQuote || !draft.stopQuote)) refreshQuote();
    else applyQuote();
    updateProgress();
  }

  async function loadCommunes() {
    draft.wilayaId = wilayaSelect.value;
    draft.communeId = '';
    draft.stopdeskId = '';
    draft.stopdesk = null;
    draft.quote = null;
    draft.homeQuote = null;
    draft.stopQuote = null;
    draft.stopdesks = [];
    stopdeskList.innerHTML = '';
    stopdeskPanel.hidden = true;
    stopdeskHint.textContent = '';
    homePrice.textContent = '';
    deliveryLabel.textContent = 'Choisissez votre commune';
    shippingSource.textContent = '';
    updateTotal();
    updateProgress();

    if (!draft.wilayaId) {
      communeSelect.innerHTML = '<option value="">Choisissez la wilaya d’abord</option>';
      communeSelect.disabled = true;
      return;
    }
    communeSelect.innerHTML = '<option value="">Chargement des communes…</option>';
    communeSelect.disabled = true;
    try {
      const communes = await shippingCommunes(draft.wilayaId);
      communeSelect.innerHTML = '<option value="">Choisir la commune…</option>' + communes.map((commune) =>
        '<option value="' + commune.id + '">' + esc(commune.name) + '</option>').join('');
      communeSelect.disabled = false;
    } catch (error) {
      communeSelect.innerHTML = '<option value="">Erreur de chargement</option>';
      showError(error.message);
    }
  }

  async function loadStopDesks() {
    if (!draft.communeId) {
      stopdeskList.innerHTML = '';
      stopdeskPanel.hidden = true;
      stopdeskHint.textContent = '';
      return;
    }

    stopdeskPanel.hidden = draft.mode !== 'stopdesk';
    stopdeskList.innerHTML = '<div class="stopdesk-state">Chargement des bureaux…</div>';
    stopdeskHint.textContent = '';
    officeQuoteRequest += 1;

    try {
      const result = await shippingStopDesks(draft.communeId, draft.wilayaId, subtotal);
      draft.stopdesks = result.items || [];

      if (!draft.stopdesks.length) {
        draft.stopdesk = null;
        draft.stopdeskId = '';
        draft.stopQuote = null;
        stopdeskList.innerHTML = '<div class="stopdesk-state">Aucun bureau dans votre commune</div>';
        stopdeskHint.textContent = '';
        applyQuote();
        return;
      }

      renderStopDesks();
      if (draft.stopdesks.length === 1 && !draft.stopdesk) selectStopDesk(0);
      else if (draft.stopdesk) refreshSelectedOfficeQuote();
    } catch (error) {
      stopdeskList.innerHTML = '<div class="stopdesk-state">Impossible de charger les bureaux.</div>';
      stopdeskHint.textContent = error.message;
    }
  }

  async function refreshQuote() {
    draft.homeQuote = null;
    draft.stopQuote = null;
    draft.quote = null;

    if (!draft.wilayaId || !draft.communeId) {
      applyQuote();
      return;
    }

    deliveryLabel.textContent = 'Calcul en cours…';
    shippingSource.textContent = '';

    try {
      const [homeQuote, stopQuote] = await Promise.all([
        shippingQuote(draft.wilayaId, draft.communeId, 'domicile', subtotal),
        shippingQuote(draft.wilayaId, draft.communeId, 'stopdesk', subtotal, draft.stopdesk && draft.stopdesk.id)
      ]);
      draft.homeQuote = homeQuote;
      draft.stopQuote = stopQuote;
      applyQuote();
    } catch (error) {
      deliveryLabel.textContent = 'Indisponible';
      shippingSource.textContent = error.message;
      draft.quote = null;
      homePrice.textContent = '';
      updateTotal();
    }
  }

  wilayaSelect.addEventListener('change', loadCommunes);
  communeSelect.addEventListener('change', async () => {
    draft.communeId = communeSelect.value;
    draft.stopdeskId = '';
    draft.stopdesk = null;
    draft.stopdesks = [];
    stopdeskList.innerHTML = '';
    stopdeskPanel.hidden = draft.mode !== 'stopdesk' || !draft.communeId;
    updateProgress();
    if (!draft.communeId) {
      await refreshQuote();
      return;
    }
    if (draft.mode === 'stopdesk') await loadStopDesks();
    await refreshQuote();
  });
  $$('#deliveryModes [data-mode]').forEach((button) => {
    button.addEventListener('click', () => setMode(button.dataset.mode));
  });

  [firstNameInput, lastNameInput, addressInput].forEach((input) => {
    input.addEventListener('input', updateProgress);
  });

  updateProgress();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideError();
    const firstName = firstNameInput.value.trim();
    const lastName = lastNameInput.value.trim();
    const fullName = [firstName, lastName].filter(Boolean).join(' ');
    const phone = digits(phoneInput.value);
    const address = addressInput.value.trim();
    const notes = $('#oNotes').value.trim();

    const invalid = firstInvalidField();
    if (invalid) {
      if (!validPhone(phone)) setPhoneHint();
      showError(invalid.message, !invalid.el);
      if (invalid.el) focusMissingField(invalid.el, invalid.focus);
      return;
    }

    const stopdeskId = draft.mode === 'stopdesk' && draft.stopdesk && draft.stopdesk.id != null
      ? String(draft.stopdesk.id)
      : '';

    openModal(buildReceiptSkeletonHtml());
    try {
      const response = await fetch(API_BASE + '/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: {
            firstName,
            lastName,
            fullName,
            name: fullName,
            phone,
            wilayaId: Number(draft.wilayaId),
            communeId: Number(draft.communeId),
            deliveryMode: draft.mode,
            address: draft.mode === 'domicile' ? address : '',
            notes
          },
          stopdeskId,
          promoCode: draft.promo ? draft.promo.code : '',
          items: state.cart.map((item) => ({ productId: item.productId, color: item.color, size: item.size, qty: item.qty }))
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'La commande n’a pas pu être enregistrée.');

      state.cart = [];
      writeStorage('dl_cart', state.cart);
      updateBadges();
      closeCart();
      try { await loadStore(); renderAll(); } catch { /* la commande est enregistrée */ }

      showOrderReceipt(result);
    } catch (error) {
      closeModal();
      toast(error.message || 'La commande n’a pas pu être enregistrée.', 'error');
    }
  });
}

/* ------------------------------ Recherche ------------------------------ */

function renderSearch(query) {
  const container = $('#searchResults');
  const q = query.trim().toLowerCase();
  if (!q) {
    const suggestions = activeProducts().filter((product) => product.featured).slice(0, 4);
    container.innerHTML = '<div class="search-hint">Nos pièces signature</div><div class="product-grid">' + productGrid(suggestions) + '</div>';
    return;
  }
  const results = activeProducts().filter((product) => {
    const category = categoryOf(product);
    return (product.name + ' ' + (product.description || '') + ' ' + (category ? category.name : '')).toLowerCase().includes(q);
  }).slice(0, 8);

  container.innerHTML = results.length
    ? '<div class="search-hint">' + results.length + ' résultat' + (results.length > 1 ? 's' : '') + '</div><div class="product-grid">' + productGrid(results) + '</div>'
    : '<div class="search-empty">Aucun résultat pour « ' + esc(query) + ' ». Essayez un autre mot-clé.</div>';
}

/* ------------------------------ Overlays ------------------------------ */

function syncBodyLock() {
  const open = $('#sideDrawer').classList.contains('open') ||
    $('#cartDrawer').classList.contains('open') ||
    $('#quickViewOverlay').classList.contains('open') ||
    $('#modalOverlay').classList.contains('open') ||
    $('#searchOverlay').classList.contains('open') ||
    $('#shopFilters').classList.contains('open');
  document.body.classList.toggle('no-scroll', open);
}

function openSideDrawer() {
  closeCart();
  $('#sideDrawer').classList.add('open');
  $('#drawerOverlay').classList.add('open');
  syncBodyLock();
}

function closeSideDrawer() {
  $('#sideDrawer').classList.remove('open');
  $('#drawerOverlay').classList.remove('open');
  $('#shopFilters').classList.remove('open');
  syncBodyLock();
}

function openCart() {
  renderCart();
  $('#cartDrawer').classList.add('open');
  $('#cartOverlay').classList.add('open');
  syncBodyLock();
}

function closeCart() {
  $('#cartDrawer').classList.remove('open');
  $('#cartOverlay').classList.remove('open');
  syncBodyLock();
}

function openModal(html) {
  $('#modalContent').innerHTML = html;
  $('#modalOverlay').classList.toggle('wide', html.indexOf('receipt-paper') !== -1);
  $('#modalOverlay').classList.add('open');
  syncBodyLock();
  const field = $('#modalContent input, #modalContent textarea');
  if (field) setTimeout(() => field.focus(), 80);
}

function closeModal() {
  $('#modalOverlay').classList.remove('open');
  $('#modalOverlay').classList.remove('wide');
  syncBodyLock();
}

function openSearch() {
  $('#searchOverlay').classList.add('open');
  syncBodyLock();
  renderSearch('');
  setTimeout(() => $('#searchInput').focus(), 80);
}

function closeSearch() {
  $('#searchOverlay').classList.remove('open');
  syncBodyLock();
  $('#searchInput').value = '';
}

/* ------------------------------ Routage ------------------------------ */

function showView(name) {
  $$('.view').forEach((view) => { view.hidden = true; });
  const target = $('#view-' + name);
  if (target) target.hidden = false;
  const map = { shop: 'boutique', product: 'boutique', home: 'home', about: 'histoire', contact: 'contact', wishlist: 'wishlist' };
  $$('.nav-link').forEach((link) => link.classList.remove('active'));
  const key = map[name];
  const link = key ? $('.nav-link[data-nav="' + key + '"]') : null;
  if (link) link.classList.add('active');
}

function router() {
  const raw = (location.hash || '#/').replace(/^#\/?/, '');
  const [pathPart, queryString] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryString || '');
  const name = segments[0] || 'home';
  closeSideDrawer();
  closeCart();
  closeQuickView();
  closeModal();
  closeSearch();
  $('#shopFilters').classList.remove('open');

  if (name === 'boutique') {
    state.filters.cat = params.get('cat') || 'tout';
    state.filters.q = params.get('q') || '';
    state.filters.sort = params.get('sort') || 'new';
    showView('shop');
    renderShop(true);
  } else if (name === 'produit') {
    showView('product');
    renderProduct(decodeURIComponent(segments[1] || ''));
  } else if (name === 'favoris') {
    showView('wishlist');
    renderWishlist();
  } else if (name === 'histoire') {
    showView('about');
  } else if (name === 'contact') {
    showView('contact');
  } else {
    showView('home');
    renderHome();
    restartHeroAnimation();
  }

  $$('.nav-link').forEach((link) => link.classList.remove('active'));
  const navKey = (name === 'boutique' || name === 'produit') ? 'boutique'
    : name === 'histoire' ? 'histoire'
      : name === 'contact' ? 'contact' : '';
  if (navKey) {
    const link = $('.nav-link[data-nav="' + navKey + '"]');
    if (link) link.classList.add('active');
  }

  window.scrollTo({ top: 0, behavior: smoothTopOnRoute ? 'smooth' : 'auto' });
  smoothTopOnRoute = false;
  observeReveals();
}

function restartHeroAnimation() {
  const inner = $('#heroInner');
  if (!inner) return;
  inner.classList.remove('hero-enter');
  void inner.offsetWidth;
  inner.classList.add('hero-enter');
}

function renderAll() {
  renderChrome();
  renderHome();
  if (!$('#view-shop').hidden) renderShop();
  if (!$('#view-wishlist').hidden) renderWishlist();
  if (!$('#view-product').hidden) {
    const raw = (location.hash || '').replace(/^#\/?/, '').split('?')[0].split('/');
    if (raw[0] === 'produit') renderProduct(decodeURIComponent(raw[1] || ''));
  }
  renderCart();
}

/* ------------------------------ Reveal ------------------------------ */

function observeReveals() {
  const elements = $$('.reveal:not(.in)');
  if (!('IntersectionObserver' in window)) {
    elements.forEach((element) => element.classList.add('in'));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  }
  elements.forEach((element) => revealObserver.observe(element));
}

/* ------------------------------ Écouteurs ------------------------------ */

function bindGlobalEvents() {
  window.addEventListener('hashchange', router);

  const brand = $('.site-header .brand');
  if (brand) {
    brand.addEventListener('click', (event) => {
      event.preventDefault();
      const onHome = !location.hash || location.hash === '#/' || location.hash === '#';
      if (onHome) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        smoothTopOnRoute = true;
        location.hash = '#/';
      }
    });
  }

  $('#openMenu').addEventListener('click', openSideDrawer);
  $('#closeMenu').addEventListener('click', closeSideDrawer);
  $('#drawerOverlay').addEventListener('click', () => {
    closeSideDrawer();
    $('#shopFilters').classList.remove('open');
    syncBodyLock();
  });

  const drawerCategories = $('#drawerCategories');
  if (drawerCategories) {
    drawerCategories.addEventListener('click', (event) => {
      const toggle = event.target.closest('[data-drawer-toggle]');
      if (toggle) {
        const group = toggle.closest('.drawer-cat-group');
        const willOpen = !group.classList.contains('open');
        $$('#drawerCategories .drawer-cat-group.open').forEach((openGroup) => {
          openGroup.classList.remove('open');
          const button = openGroup.querySelector('[data-drawer-toggle]');
          if (button) button.setAttribute('aria-expanded', 'false');
        });
        group.classList.toggle('open', willOpen);
        toggle.setAttribute('aria-expanded', String(willOpen));
        return;
      }
      if (event.target.closest('a')) closeSideDrawer();
    });
  }

  $('#openCart').addEventListener('click', openCart);
  $('#closeCart').addEventListener('click', closeCart);
  $('#cartOverlay').addEventListener('click', closeCart);

  $('#openSearch').addEventListener('click', openSearch);
  $('#closeSearch').addEventListener('click', closeSearch);
  $('#searchInput').addEventListener('input', (event) => renderSearch(event.target.value));

  $('#modalClose').addEventListener('click', closeModal);
  $('#modalOverlay').addEventListener('click', (event) => {
    if (event.target === $('#modalOverlay')) closeModal();
  });

  $('#quickViewClose').addEventListener('click', closeQuickView);
  $('#quickViewOverlay').addEventListener('click', (event) => {
    if (event.target === $('#quickViewOverlay')) closeQuickView();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if ($('#quickViewOverlay').classList.contains('open')) return closeQuickView();
    if ($('#modalOverlay').classList.contains('open')) return closeModal();
    if ($('#searchOverlay').classList.contains('open')) return closeSearch();
    if ($('#cartDrawer').classList.contains('open')) return closeCart();
    if ($('#sideDrawer').classList.contains('open')) return closeSideDrawer();
    if ($('#shopFilters').classList.contains('open')) {
      $('#shopFilters').classList.remove('open');
      syncBodyLock();
    }
  });

  document.addEventListener('click', (event) => {
    const instaConfirm = event.target.closest('[data-instagram-confirm]');
    if (instaConfirm) {
      event.preventDefault();
      const ref = instaConfirm.dataset.instagramConfirm || '';
      const message = 'Bonjour Diamond Luxury, je souhaite confirmer ma commande ' + ref;
      const url = instaConfirm.getAttribute('href') || instagramDmUrl();
      let opened = null;
      try { opened = window.open(url, '_blank'); } catch { opened = null; }
      if (opened) {
        try { opened.opener = null; } catch { /* navigation externe */ }
      } else {
        window.location.href = url;
      }
      copyText(message).then((ok) => {
        toast(ok ? "Message copié — il ne vous reste qu'à coller sur Instagram" : 'Copie impossible : copiez votre référence manuellement.', ok ? 'success' : 'error');
      });
      return;
    }
    const receiptCopy = event.target.closest('[data-receipt-copy]');
    if (receiptCopy) {
      const value = receiptCopy.dataset.receiptCopy || '';
      copyText(value).then((ok) => {
        if (!ok) {
          toast('Copie impossible : sélectionnez la référence manuellement.', 'error');
          return;
        }
        const label = receiptCopy.querySelector('span') || receiptCopy;
        if (!receiptCopy.dataset.originalLabel) {
          receiptCopy.dataset.originalLabel = label.textContent;
        }
        label.textContent = '✓ Copié';
        receiptCopy.classList.add('is-copied');
        clearTimeout(receiptCopy.copyTimer);
        receiptCopy.copyTimer = setTimeout(() => {
          receiptCopy.classList.remove('is-copied');
          label.textContent = receiptCopy.dataset.originalLabel;
        }, 2000);
      });
      return;
    }
    const download = event.target.closest('[data-receipt-download]');
    if (download) {
      downloadOrderReceipt(download);
      return;
    }
    const copy = event.target.closest('[data-copy-ref]');
    if (copy) {
      copyText(copy.dataset.copyRef).then((ok) => {
        toast(ok ? 'Référence copiée. Collez-la dans votre message Instagram.' : 'Copie impossible : sélectionnez la référence manuellement.', ok ? 'success' : 'error');
      });
      return;
    }
    const wish = event.target.closest('[data-wish]');
    if (wish) {
      event.preventDefault();
      toggleWishlist(wish.dataset.wish);
      return;
    }
    const quick = event.target.closest('[data-quick-view]');
    if (quick) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      openQuickView(quick.dataset.quickView);
      return;
    }
    if (event.target.closest('[data-go-shop]')) {
      closeCart();
      location.hash = '#/boutique';
      return;
    }
    if (event.target.closest('[data-close-modal]')) {
      closeModal();
      return;
    }
    const cartQty = event.target.closest('[data-cart-qty]');
    if (cartQty) {
      updateCartQty(Number(cartQty.dataset.cartQty), Number(cartQty.dataset.delta));
      return;
    }
    const cartRemove = event.target.closest('[data-cart-remove]');
    if (cartRemove) {
      removeCartItem(Number(cartRemove.dataset.cartRemove));
      return;
    }
    if (event.target.closest('[data-filter-reset]')) {
      resetFilters();
      return;
    }
    if (event.target.closest('[data-close-filters]')) {
      $('#shopFilters').classList.remove('open');
      $('#drawerOverlay').classList.remove('open');
      syncBodyLock();
      return;
    }
    if (event.target.closest('#openFilters')) {
      $('#shopFilters').classList.add('open');
      $('#drawerOverlay').classList.add('open');
      syncBodyLock();
      return;
    }
    const addBtn = event.target.closest('[data-add-default]');
    if (addBtn) {
      const product = productById(addBtn.dataset.addDefault);
      const variant = product && firstAvailableVariant(product);
      if (product && variant) addToCart(product, variant.color, variant.size, 1);
      return;
    }
  });

  $('#shopSort').addEventListener('change', (event) => {
    state.filters.sort = event.target.value;
    renderShop();
  });

  $('#shopFilters').addEventListener('click', (event) => {
    const color = event.target.closest('[data-filter-color]');
    if (color) {
      state.filters.color = state.filters.color === color.dataset.filterColor ? '' : color.dataset.filterColor;
      renderShop();
      return;
    }
    const size = event.target.closest('[data-filter-size]');
    if (size) {
      state.filters.size = state.filters.size === size.dataset.filterSize ? '' : size.dataset.filterSize;
      renderShop();
      return;
    }
  });

  $('#shopFilters').addEventListener('change', (event) => {
    if (event.target.matches('[data-filter-stock]')) {
      state.filters.stockOnly = event.target.checked;
      renderShop();
    }
    if (event.target.matches('[data-filter-promo]')) {
      state.filters.promoOnly = event.target.checked;
      renderShop();
    }
    if (event.target.matches('[data-price-min]')) {
      state.filters.min = event.target.value;
      renderShop();
    }
    if (event.target.matches('[data-price-max]')) {
      state.filters.max = event.target.value;
      renderShop();
    }
  });

  $('#newsletterForm').addEventListener('submit', (event) => {
    event.preventDefault();
    event.target.reset();
    toast('Merci ! Vous êtes inscrit(e) au cercle privé.');
  });

  $('#contactForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.target;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();

    if (!name || !phone || !message) {
      toast('Merci de renseigner votre nom, votre téléphone et votre message.', 'error');
      return;
    }

    const button = form.querySelector('button[type="submit"]');
    const original = form.dataset.originalHtml || form.innerHTML;
    form.dataset.originalHtml = original;
    if (button) {
      button.disabled = true;
      button.textContent = 'Envoi en cours…';
    }

    try {
      const response = await fetch(API_BASE + '/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nom: name, téléphone: phone, email, message })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Votre message n’a pas pu être envoyé.');

      form.innerHTML =
        '<div class="success-panel contact-success">' +
          '<div class="success-icon"><svg class="icon"><use href="#i-check"></use></svg></div>' +
          '<h3>Merci ' + esc(name.split(' ')[0]) + ' !</h3>' +
          '<p>Votre message a bien été reçu. Notre équipe vous répondra avec attention dans les plus brefs délais.</p>' +
          '<button type="button" class="btn btn-outline btn-block" data-contact-reset>Envoyer un autre message</button>' +
        '</div>';
      form.querySelector('[data-contact-reset]').addEventListener('click', () => {
        form.innerHTML = original;
      });
    } catch (error) {
      if (button) {
        button.disabled = false;
        button.textContent = 'Envoyer le message';
      }
      toast(error.message, 'error');
    }
  });

  const header = $('#siteHeader');
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });
}

/* ------------------------------ Init ------------------------------ */

async function init() {
  bindGlobalEvents();
  try {
    await loadStore();
    renderAll();
    router();
  } catch (error) {
    console.error(error);
    const main = $('#main');
    if (main) {
      main.insertAdjacentHTML('afterbegin', '<div class="container" style="padding:60px 0"><div class="empty-state"><h3>Boutique momentanément indisponible</h3><p>Vérifiez que le serveur est bien démarré, puis rechargez la page.</p></div></div>');
    }
  }
}

init();
