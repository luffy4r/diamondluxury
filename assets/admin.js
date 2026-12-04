'use strict';

/* ==========================================================================
   DIAMOND LUXURY — Dashboard
   ========================================================================== */

const API_BASE = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://dlback-97h3.onrender.com';
const API_CREDENTIALS = 'omit';
const ADMIN_TOKEN_KEY = 'dl_admin_token';

function adminToken() {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function setAdminToken(token) {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    /* localStorage indisponible (navigation privée) : la session ne survivra pas au rechargement. */
  }
}

function adminAuthHeaders(extra = {}) {
  const token = adminToken();
  return token ? { ...extra, Authorization: 'Bearer ' + token } : { ...extra };
}

const IMG_FAVICON = 'assets/IMG_7657.jpeg';
const IMG_LOGO_FULL = 'assets/IMG_7657.jpeg';
const IMG_LOGO_MARK = 'assets/IMG_7657.jpeg';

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

/* Logos / initiales des transporteurs (identiques au site vitrine). */
const CARRIER_LOGOS = {
  yalidine: { match: /yalidine/i, name: 'Yalidine Express', initials: 'YA', logo: 'https://zimou.express/storage/5906/1twbrw8xoMWK1h9sdRhKdI1JQBkBqHpggcOytFDY.svg', color: '#0f6b3a', bg: '#e7f3ea' },
  noest: { match: /noest/i, name: 'Noest Express', initials: 'NO', logo: 'https://zimou.express/storage/5916/8zd2kfjvZbrvtUYQFUBpwKPmPK2m0yQvM3ITjYFd.svg', color: '#1d4ed8', bg: '#e8eefc' },
  zr: { match: /\bzr\b/i, name: 'ZR Express', initials: 'ZR', logo: 'https://zimou.express/storage/5902/0Q2ELStA5D4OdfncOY3zVvPSUijoLVknT1eEzyTv.svg', color: '#b45309', bg: '#fdf1e3' },
  dhd: { match: /\bdhd\b/i, name: 'DHD Express', initials: 'DHD', logo: 'https://zimou.express/storage/5913/3Wztz7vZNPTnXGSZpC4ew6KaHwX82Tmi2OEcahTz.svg', color: '#7c2d12', bg: '#fbeae3' },
  anderson: { match: /anderson/i, name: 'Anderson Express', initials: 'AN', logo: 'https://zimou.express/storage/5922/401VLgCQ3l7Kw97GnYZTwJlymnm1awY36cOghllI.svg', color: '#6d28d9', bg: '#f0e9fd' },
  zimou: { match: /zimou/i, name: 'Zimou Express', initials: 'ZE', logo: 'https://zimou.express/storage/5921/kgpDluZg45cjgvWacRcAnV6mEHwgRFG5dmAEB6AB.svg', color: '#0f766e', bg: '#e6f4f1' },
  maystro: { match: /maystro/i, name: 'Maystro Delivery', initials: 'MA', logo: 'https://zimou.express/storage/5918/vOigAOwX95np3YfAl2KHFZTxV4sgsApjFxyHdo1u.svg', color: '#8a6a1f', bg: '#f7f0dc' },
  world: { match: /world/i, name: 'World Express', initials: 'WE', logo: 'https://zimou.express/storage/5919/zzgAcMgTGqN8e6A1g0FVV4rSgTu45rNrS3IzIqCH.svg', color: '#8a6a1f', bg: '#f7f0dc' },
  default: { match: null, name: 'Partenaire Point Relais', initials: 'PR', logo: 'https://zimou.express/storage/5277/mKNdCFtYI5T9WW60HhrMMr1xDFGVTAkEgjveVwWc.svg', color: '#8a6a1f', bg: '#f7f0dc' }
};

function carrierOf(office) {
  const raw = String((office && (office.carrier || office.provider || office.name)) || '');
  const found = Object.values(CARRIER_LOGOS).find((entry) => entry.match && entry.match.test(raw));
  return found || CARRIER_LOGOS.default;
}

function localDateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

function todayKey() {
  return localDateKey(new Date());
}

function shiftedDateKey(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

function weekStartKey() {
  /* La semaine commence le dimanche (dimanche → samedi). */
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - date.getDay());
  return localDateKey(date);
}

const PERIOD_LABELS = {
  today: 'Aujourd’hui',
  yesterday: 'Hier',
  week: 'Cette semaine',
  month: 'Ce mois-ci',
  year: 'Cette année',
  all: 'Tout',
  custom: 'Période personnalisée'
};

function periodBounds() {
  const today = todayKey();
  if (admin.period === 'yesterday') return { from: shiftedDateKey(-1), to: shiftedDateKey(-1) };
  if (admin.period === 'week') return { from: weekStartKey(), to: today };
  if (admin.period === 'month') return { from: today.slice(0, 7) + '-01', to: today };
  if (admin.period === 'year') return { from: today.slice(0, 4) + '-01-01', to: today };
  if (admin.period === 'all') return { from: '', to: '' };
  if (admin.period === 'custom') return { from: admin.periodFrom || '', to: admin.periodTo || '' };
  return { from: today, to: today };
}

function shortPeriodDate(key) {
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' }).format(new Date(key + 'T12:00:00'));
}

function periodLabel() {
  if (admin.period === 'custom') {
    return 'Du ' + shortPeriodDate(admin.periodFrom) + ' au ' + shortPeriodDate(admin.periodTo);
  }
  return PERIOD_LABELS[admin.period] || PERIOD_LABELS.today;
}

function periodCaption(from, to) {
  if (!from && !to) return 'Cumul global';
  if (from === to) {
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(from + 'T12:00:00'));
  }
  return 'Du ' + shortPeriodDate(from) + ' au ' + shortPeriodDate(to);
}

const admin = {
  data: null,
  section: 'dashboard',
  period: 'today',
  periodFrom: todayKey(),
  periodTo: todayKey(),
  productSearch: '',
  productCategory: 'all',
  productStatus: 'all',
  orderFilter: 'all',
  messageFilter: 'all',
  productDraft: null,
  categoryDraft: null,
  orderDraft: null,
  heroDraft: '',
  saving: false,
  shipping: {
    wilayas: null,
    communes: new Map(),
    stopdesks: new Map(),
    quotes: new Map()
  }
};

const VARIANT_TYPES = {
  taille: {
    label: 'Taille',
    plural: 'Tailles',
    hint: 'S, M, L, XL…',
    placeholder: 'Ex : M',
    matrix: 'Couleur / Taille',
    empty: 'Ajoutez au moins une taille (ou gardez « Taille unique »).'
  },
  format: {
    label: 'Format',
    plural: 'Formats',
    hint: '50 ml, 100 ml, Standard…',
    placeholder: 'Ex : 50 ml',
    matrix: 'Couleur / Format',
    empty: 'Ajoutez au moins un format (ou gardez « Taille unique »).'
  },
  pointure: {
    label: 'Pointure',
    plural: 'Pointures',
    hint: '37, 38, 39, 40…',
    placeholder: 'Ex : 38',
    matrix: 'Couleur / Pointure',
    empty: 'Ajoutez au moins une pointure.'
  }
};

function variantInfo(type) {
  return VARIANT_TYPES[type] || VARIANT_TYPES.taille;
}

const STATUSES = ['nouvelle', 'confirmée', 'expédiée', 'livrée', 'annulée'];

/* ------------------------------ Helpers ------------------------------ */

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

function money(value) {
  const currency = admin.data ? admin.data.settings.currency : 'DA';
  return new Intl.NumberFormat('fr-FR').format(Number(value) || 0) + ' ' + currency;
}

function shortDate(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(iso));
}

function dateTime(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'à l’instant';
  if (minutes < 60) return 'il y a ' + minutes + ' min';
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return 'il y a ' + hours + ' h';
  const days = Math.floor(hours / 24);
  if (days < 30) return 'il y a ' + days + ' j';
  return shortDate(iso);
}

function toast(message, type = 'success') {
  const stack = $('#adminToasts');
  const node = document.createElement('div');
  node.className = 'admin-toast' + (type === 'error' ? ' error' : '');
  node.innerHTML = '<svg class="icon"><use href="#' + (type === 'error' ? 'a-alert' : 'a-check') + '"></use></svg><span>' + esc(message) + '</span>';
  stack.appendChild(node);
  setTimeout(() => {
    node.classList.add('out');
    setTimeout(() => node.remove(), 300);
  }, 3800);
}

function statusBadge(status) {
  return '<span class="status-badge ' + esc(status) + '">' + esc(status) + '</span>';
}

function stockBadge(stock) {
  if (stock === 0) return '<span class="stock-badge out">En rupture</span>';
  return '';
}

function productStock(product) {
  return (product.variants || []).reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0);
}

function categoryById(id) {
  return admin.data.categories.find((entry) => entry.id === id);
}

function topAdminCategories() {
  return admin.data.categories
    .filter((category) => !category.parentId)
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
}

function childAdminCategories(parentId) {
  return admin.data.categories
    .filter((category) => category.parentId === parentId)
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
}

function categoryLabel(category) {
  if (!category) return '—';
  const parent = category.parentId ? categoryById(category.parentId) : null;
  return parent ? parent.name + ' › ' + category.name : category.name;
}

function categoryScopeIds(category) {
  const ids = new Set([category.id]);
  childAdminCategories(category.id).forEach((child) => ids.add(child.id));
  return ids;
}

function categoryProductCount(category) {
  const ids = categoryScopeIds(category);
  return admin.data.products.filter((product) => ids.has(product.categoryId)).length;
}

function categoryName(id) {
  const category = categoryById(id);
  return category ? categoryLabel(category) : '—';
}

/* ------------------------------ Livraison ------------------------------ */

async function shippingWilayas() {
  if (admin.shipping.wilayas) return admin.shipping.wilayas;
  const response = await fetch(API_BASE + '/api/shipping/wilayas', { credentials: API_CREDENTIALS, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Impossible de charger les wilayas.');
  const data = await response.json();
  admin.shipping.wilayas = data.wilayas || [];
  return admin.shipping.wilayas;
}

async function shippingCommunes(wilayaId) {
  const key = String(wilayaId);
  if (admin.shipping.communes.has(key)) return admin.shipping.communes.get(key);
  const response = await fetch(API_BASE + '/api/shipping/communes?wilaya=' + encodeURIComponent(wilayaId), { credentials: API_CREDENTIALS, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Impossible de charger les communes.');
  const data = await response.json();
  admin.shipping.communes.set(key, data.communes || []);
  return data.communes || [];
}

async function shippingStopDesks(communeId) {
  const key = String(communeId);
  if (admin.shipping.stopdesks.has(key)) return admin.shipping.stopdesks.get(key);
  const response = await fetch(API_BASE + '/api/shipping/stopdesks?commune=' + encodeURIComponent(communeId), { credentials: API_CREDENTIALS, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Impossible de charger les bureaux stop-desk.');
  const data = await response.json();
  const payload = { items: data.stopdesks || [], source: data.source, message: data.message || '' };
  admin.shipping.stopdesks.set(key, payload);
  return payload;
}

async function shippingQuote(wilayaId, communeId, mode, subtotal) {
  const key = [wilayaId, communeId, mode, subtotal].join(':');
  if (admin.shipping.quotes.has(key)) return admin.shipping.quotes.get(key);
  const query = new URLSearchParams({ wilaya: wilayaId, commune: communeId, mode, subtotal: subtotal || 0 });
  const response = await fetch(API_BASE + '/api/shipping/quote?' + query.toString(), { credentials: API_CREDENTIALS, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Impossible de calculer les frais de livraison.');
  const data = await response.json();
  admin.shipping.quotes.set(key, data);
  return data;
}

async function copyValue(value) {
  try {
    await navigator.clipboard.writeText(String(value));
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = String(value);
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
}

/* ------------------------------ API ------------------------------ */

async function api(path, options = {}) {
  const headers = adminAuthHeaders({ Accept: 'application/json', ...(options.headers || {}) });
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  const settings = {
    credentials: API_CREDENTIALS,
    ...options,
    headers
  };
  const response = await fetch(API_BASE + path, settings);
  if (response.status === 401) {
    setAdminToken('');
    showLogin();
    throw new Error('Session expirée, reconnectez-vous.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Une erreur est survenue.');
  return data;
}

async function loadData() {
  admin.data = await api('/api/admin/bootstrap');
  admin.heroDraft = admin.data.settings.heroImage || '';
  updateSidebar();
  render();
}

async function refresh(message) {
  try {
    await loadData();
    if (message) toast(message);
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ------------------------------ Auth ------------------------------ */

function showLogin() {
  $('#appView').hidden = true;
  $('#loginView').hidden = false;
  closeModal();
  document.body.style.overflow = '';
}

function showApp() {
  $('#loginView').hidden = true;
  $('#appView').hidden = false;
}

async function boot() {
  $('#loginYear').textContent = new Date().getFullYear();
  if (!adminToken()) {
    showLogin();
    return;
  }
  try {
    const response = await fetch(API_BASE + '/api/admin/session', {
      credentials: API_CREDENTIALS,
      headers: adminAuthHeaders({ Accept: 'application/json' })
    });
    const session = await response.json().catch(() => ({}));
    if (response.ok && session.authenticated) {
      showApp();
      await loadData();
    } else {
      setAdminToken('');
      showLogin();
    }
  } catch {
    showLogin();
  }
}

/* ------------------------------ Overlays ------------------------------ */

function syncAdminBodyLock() {
  const locked = $('#adminModalOverlay').classList.contains('open') ||
    $('#adminConfirmOverlay').classList.contains('open') ||
    $('#adminPickerOverlay').classList.contains('open');
  document.body.style.overflow = locked ? 'hidden' : '';
}

function openModal(html, wide = false) {
  $('#adminModalContent').innerHTML = html;
  $('#adminModal').classList.toggle('wide', wide);
  $('#adminModalOverlay').classList.add('open');
  syncAdminBodyLock();
  $('#adminModal').scrollTop = 0;
}

function closeModal() {
  $('#adminModalOverlay').classList.remove('open');
  $('#adminModal').classList.remove('wide');
  $('#adminModalContent').innerHTML = '';
  syncAdminBodyLock();
}

function confirmAction(options = {}) {
  const overlay = $('#adminConfirmOverlay');
  const title = $('#adminConfirmTitle');
  const message = $('#adminConfirmMessage');
  const ok = $('#adminConfirmOk');
  const cancel = $('#adminConfirmCancel');
  const icon = $('#adminConfirmIcon');

  title.textContent = options.title || 'Confirmer l’action';
  message.textContent = options.message || '';
  ok.textContent = options.confirmLabel || 'Confirmer';
  const danger = !!options.danger;
  ok.classList.toggle('btn-danger', danger);
  ok.classList.toggle('btn-gold', !danger);
  icon.classList.toggle('danger', danger);
  icon.innerHTML = '<svg class="icon"><use href="#' + (danger ? 'a-trash' : 'a-alert') + '"></use></svg>';
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  syncAdminBodyLock();

  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
      document.removeEventListener('keydown', onKey);
      ok.onclick = null;
      cancel.onclick = null;
      overlay.onclick = null;
      syncAdminBodyLock();
      resolve(value);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); finish(false); }
      else if (event.key === 'Enter') { event.preventDefault(); finish(true); }
    };
    ok.onclick = () => finish(true);
    cancel.onclick = () => finish(false);
    overlay.onclick = (event) => { if (event.target === overlay) finish(false); };
    document.addEventListener('keydown', onKey);
    setTimeout(() => ok.focus(), 60);
  });
}

function openProductPicker(onPick) {
  const overlay = $('#adminPickerOverlay');
  const list = $('#adminPickerList');
  const search = $('#adminPickerSearch');
  const products = admin.data.products.filter((product) => product.active);

  const render = (query = '') => {
    const q = query.trim().toLowerCase();
    const filtered = products.filter((product) => {
      if (!q) return true;
      return (product.name + ' ' + categoryName(product.categoryId) + ' ' + (product.slug || '')).toLowerCase().includes(q);
    });
    list.innerHTML = filtered.length
      ? filtered.map((product) => {
          const image = assetUrl((product.images && product.images[0]) || IMG_LOGO_MARK);
          const stock = productStock(product);
          return '<button type="button" class="picker-product" data-picker-product="' + esc(product.id) + '">' +
            '<span class="picker-thumb"><img src="' + esc(image) + '" alt="' + esc(product.name) + '" loading="lazy"></span>' +
            '<span class="picker-info"><strong>' + esc(product.name) + '</strong><small>' + esc(categoryName(product.categoryId)) + ' · ' + (stock > 0 ? stock + ' en stock' : 'rupture') + '</small></span>' +
            '<span class="picker-price">' + money(product.price) + '</span>' +
            '<span class="picker-plus" aria-hidden="true">+</span>' +
          '</button>';
        }).join('')
      : '<div class="admin-empty"><svg class="icon"><use href="#a-box"></use></svg><h3>Aucun article</h3><p>Essayez un autre mot-clé.</p></div>';
  };

  render();
  search.value = '';
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  syncAdminBodyLock();
  setTimeout(() => search.focus(), 80);

  const close = () => {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.removeEventListener('keydown', onKey);
    syncAdminBodyLock();
  };
  const onKey = (event) => {
    if (event.key === 'Escape') { event.preventDefault(); close(); }
  };

  search.oninput = () => render(search.value);
  list.onclick = (event) => {
    const button = event.target.closest('[data-picker-product]');
    if (!button) return;
    const product = products.find((entry) => entry.id === button.dataset.pickerProduct);
    if (!product) return;
    close();
    onPick(product);
  };
  $('#adminPickerClose').onclick = close;
  overlay.onclick = (event) => { if (event.target === overlay) close(); };
  document.addEventListener('keydown', onKey);
}

function openSidebar() {
  $('#sidebar').classList.add('open');
  $('#sidebarOverlay').classList.add('open');
}

function closeSidebar() {
  $('#sidebar').classList.remove('open');
  $('#sidebarOverlay').classList.remove('open');
}

/* ------------------------------ Navigation ------------------------------ */

const SECTION_META = {
  dashboard: ['Tableau de bord', 'Vue d’ensemble de Diamond Luxury.'],
  products: ['Articles', 'Gérez votre catalogue, les variantes et le stock.'],
  categories: ['Catégories', 'Organisez les univers de la boutique.'],
  orders: ['Commandes', 'Suivez et traitez les commandes reçues.'],
  messages: ['Boîte de réception', 'Les messages reçus depuis la boutique.'],
  settings: ['Réglages', 'Identité, livraison, codes promo et sécurité.']
};

function setSection(section) {
  admin.section = section;
  closeSidebar();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateSidebar() {
  const newOrders = admin.data ? admin.data.stats.newOrders : 0;
  const pill = $('#sideOrdersCount');
  pill.textContent = newOrders;
  pill.hidden = newOrders === 0;
  const unread = admin.data ? (admin.data.stats.unreadMessages || 0) : 0;
  const messagePill = $('#sideMessagesCount');
  if (messagePill) {
    messagePill.textContent = unread;
    messagePill.hidden = unread === 0;
  }
  $$('.side-link[data-section]').forEach((link) => link.classList.toggle('active', link.dataset.section === admin.section));
}

function animateSection() {
  const content = $('#adminContent');
  if (!content) return;
  content.classList.remove('section-anim');
  void content.offsetWidth;
  content.classList.add('section-anim');
}

function render() {
  if (!admin.data) return;
  updateSidebar();
  const meta = SECTION_META[admin.section] || SECTION_META.dashboard;
  $('#pageTitle').textContent = meta[0];
  $('#pageSubtitle').textContent = meta[1];

  if (admin.section === 'dashboard') renderDashboard();
  else if (admin.section === 'products') renderProducts();
  else if (admin.section === 'categories') renderCategories();
  else if (admin.section === 'orders') renderOrders();
  else if (admin.section === 'messages') renderMessages();
  else if (admin.section === 'settings') renderSettings();
  animateSection();
}

/* ------------------------------ Dashboard ------------------------------ */

function renderDashboard(animateNumbers = false) {
  const data = admin.data;
  const stats = data.stats;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';
  const { from, to } = periodBounds();
  const dateLabel = periodCaption(from, to);
  const isToday = admin.period === 'today';

  const dayOrders = data.orders.filter((order) => {
    const key = localDateKey(order.createdAt);
    return (!from || key >= from) && (!to || key <= to);
  });
  const validDayOrders = dayOrders.filter((order) => order.status !== 'annulée');
  const revenue = validDayOrders.reduce((sum, order) => sum + order.total, 0);
  const soldItems = validDayOrders.reduce((sum, order) => sum + order.items.reduce((qty, item) => qty + item.qty, 0), 0);
  const dayNewOrders = dayOrders.filter((order) => order.status === 'nouvelle').length;

  const alerts = data.products
    .filter((product) => product.stock === 0)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 6);

  const categoryStats = data.categories.map((category) => {
    const products = data.products.filter((product) => product.categoryId === category.id);
    return {
      ...category,
      products: products.length,
      stock: products.reduce((sum, product) => sum + product.stock, 0)
    };
  });
  const maxStock = Math.max(1, ...categoryStats.map((category) => category.stock));

  $('#adminContent').innerHTML =
    '<div class="page-greeting">' +
      '<div><h2>' + greeting + ', <em style="font-style:italic;color:var(--gold-deep)">Diamond</em></h2>' +
      '<p>' + (admin.period === 'all' ? 'Vue globale de votre activité.' : isToday ? 'Voici ce qui se passe chez Diamond Luxury aujourd’hui.' : 'Activité — ' + esc(dateLabel) + '.') + '</p></div>' +
      '<div class="period-picker" id="periodPicker">' +
        '<button type="button" class="period-trigger" id="periodTrigger" aria-haspopup="listbox" aria-expanded="false">' +
          '<svg class="icon sm"><use href="#a-calendar"></use></svg>' +
          '<span id="periodTriggerLabel">' + esc(periodLabel()) + '</span>' +
          '<svg class="icon sm period-chevron"><use href="#a-chevron"></use></svg>' +
        '</button>' +
        '<div class="period-menu" id="periodMenu" role="listbox">' +
          Object.keys(PERIOD_LABELS).filter((key) => key !== 'custom').map((key) =>
            '<button type="button" class="period-option' + (admin.period === key ? ' active' : '') + '" data-period="' + key + '" role="option" aria-selected="' + (admin.period === key ? 'true' : 'false') + '">' + PERIOD_LABELS[key] + '</button>'
          ).join('') +
          '<div class="period-custom">' +
            '<button type="button" class="period-custom-title" id="periodCustomFocus">Période personnalisée</button>' +
            '<div class="period-custom-fields">' +
              '<label>Du <input type="date" id="periodFrom" value="' + esc(admin.periodFrom) + '"></label>' +
              '<label>Au <input type="date" id="periodTo" value="' + esc(admin.periodTo) + '"></label>' +
            '</div>' +
            '<button type="button" class="btn btn-gold btn-sm btn-block" data-period="custom">Appliquer</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +

    (stats.newOrders > 0
      ? '<div class="panel" style="margin-bottom:20px;border-color:#e6d5a9;background:#fffdf7"><div class="panel-body" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">' +
          '<svg class="icon" style="color:var(--gold-deep)"><use href="#a-alert"></use></svg>' +
          '<span style="flex:1;font-size:12.5px;color:var(--ink)"><strong style="font-weight:500">' + stats.newOrders + ' nouvelle' + (stats.newOrders > 1 ? 's' : '') + ' commande' + (stats.newOrders > 1 ? 's' : '') + '</strong> à traiter.</span>' +
          '<button class="btn btn-gold btn-sm" data-go-orders>Voir les commandes</button>' +
        '</div></div>'
      : '') +

    '<div class="stat-grid">' +
      '<div class="stat-card"><div class="stat-top"><div><div class="stat-label">Chiffre d’affaires</div><div class="stat-value">' + money(revenue) + '</div></div><div class="stat-icon"><svg class="icon"><use href="#a-tag"></use></svg></div></div><div class="stat-foot">' + esc(dateLabel) + '</div></div>' +
      '<div class="stat-card"><div class="stat-top"><div><div class="stat-label">Commandes</div><div class="stat-value">' + dayOrders.length + '</div></div><div class="stat-icon"><svg class="icon"><use href="#a-receipt"></use></svg></div></div><div class="stat-foot"><strong>' + dayNewOrders + '</strong> nouvelle' + (dayNewOrders > 1 ? 's' : '') + ' · ' + soldItems + ' article' + (soldItems > 1 ? 's' : '') + ' vendu' + (soldItems > 1 ? 's' : '') + '</div></div>' +
      '<div class="stat-card"><div class="stat-top"><div><div class="stat-label">Articles en ligne</div><div class="stat-value">' + stats.activeProducts + '</div></div><div class="stat-icon"><svg class="icon"><use href="#a-box"></use></svg></div></div><div class="stat-foot">' + stats.products + ' article' + (stats.products > 1 ? 's' : '') + ' au total</div></div>' +
      '<div class="stat-card"><div class="stat-top"><div><div class="stat-label">Ruptures</div><div class="stat-value">' + (stats.outOfStock > 0 ? 'En rupture' : 'Aucune') + '</div></div><div class="stat-icon"><svg class="icon"><use href="#a-diamond"></use></svg></div></div><div class="stat-foot">' + (stats.outOfStock > 0 ? 'Articles à réassortir' : 'Tous les articles sont disponibles') + '</div></div>' +
    '</div>' +

    '<div class="dash-grid">' +
      '<div class="dash-stack">' +
        '<div class="panel">' +
          '<div class="panel-head"><div><h3>' + (admin.period === 'all' ? 'Toutes les commandes' : from === to ? 'Commandes du jour' : 'Commandes de la période') + '</h3><div class="panel-sub">' + esc(dateLabel) + '</div></div><button class="panel-link" data-go-orders>Tout voir <svg class="icon sm"><use href="#a-chevron"></use></svg></button></div>' +
          '<div class="panel-body flush"><div class="table-wrap">' +
            (dayOrders.length
              ? '<table class="data-table"><thead><tr><th>Référence</th><th>Client</th><th>Date</th><th>Total</th><th>Statut</th><th></th></tr></thead><tbody>' +
                dayOrders.map((order) =>
                  '<tr><td class="table-nowrap"><strong style="font-weight:500;color:var(--ink)">' + esc(order.ref) + '</strong></td>' +
                  '<td class="order-customer"><strong>' + esc(order.customer.name) + '</strong><small>' + esc(order.customer.phone) + '</small></td>' +
                  '<td class="table-muted table-nowrap">' + timeAgo(order.createdAt) + '</td>' +
                  '<td class="num">' + money(order.total) + '</td>' +
                  '<td>' + statusBadge(order.status) + '</td>' +
                  '<td class="num"><button class="row-btn" data-view-order="' + esc(order.id) + '" aria-label="Voir la commande"><svg class="icon"><use href="#a-eye"></use></svg></button></td></tr>'
                ).join('') + '</tbody></table>'
              : '<div class="admin-empty" style="padding:36px"><p style="margin:0">Aucune commande pour cette période.</p></div>') +
          '</div></div>' +
        '</div>' +

        '<div class="panel">' +
          '<div class="panel-head"><div><h3>Stock par univers</h3><div class="panel-sub">Répartition de vos pièces disponibles</div></div></div>' +
          '<div class="panel-body"><div class="category-bars">' +
            categoryStats.map((category) =>
              '<div><div class="category-bar-top"><span>' + esc(category.name) + '</span><span>' + category.products + ' article' + (category.products > 1 ? 's' : '') + '</span></div>' +
              '<div class="category-bar-track"><div class="category-bar-fill" style="width:' + Math.max(3, Math.round((category.stock / maxStock) * 100)) + '%"></div></div></div>'
            ).join('') +
          '</div></div>' +
        '</div>' +
      '</div>' +

      '<div class="dash-stack">' +
        '<div class="panel">' +
          '<div class="panel-head"><div><h3>Articles en rupture</h3><div class="panel-sub">Pièces à réassortir</div></div><button class="panel-link" data-go-products>Tout voir</button></div>' +
          '<div class="panel-body">' +
            (alerts.length
              ? '<div class="alert-list">' + alerts.map((product) =>
                  '<div class="alert-row"><img src="' + esc(assetUrl(product.images[0] || IMG_LOGO_FULL)) + '" alt="">' +
                  '<div class="alert-info"><strong>' + esc(product.name) + '</strong><small>' + stockBadge(product.stock).replace(/<\/?span[^>]*>/g, '') + ' · ' + esc(categoryName(product.categoryId)) + '</small></div>' +
                  '<button class="btn btn-outline" data-edit-product="' + esc(product.id) + '">Gérer</button></div>'
                ).join('') + '</div>'
              : '<div class="admin-empty" style="padding:26px 10px"><svg class="icon"><use href="#a-check"></use></svg><p style="margin:0;font-size:12px">Tous vos articles sont disponibles.</p></div>') +
          '</div>' +
        '</div>' +

        '<div class="panel">' +
          '<div class="panel-head"><div><h3>Actions rapides</h3><div class="panel-sub">Les gestes du quotidien</div></div></div>' +
          '<div class="panel-body"><div class="quick-actions">' +
            '<button class="quick-action" data-quick-add-product><svg class="icon"><use href="#a-plus"></use></svg><strong>Ajouter un article</strong><small>Photos, tailles et stock</small></button>' +
            '<button class="quick-action" data-quick-add-category><svg class="icon"><use href="#a-folder"></use></svg><strong>Nouvelle catégorie</strong><small>Organiser la boutique</small></button>' +
            '<button class="quick-action" data-go-orders><svg class="icon"><use href="#a-receipt"></use></svg><strong>Commandes</strong><small>Suivre les livraisons</small></button>' +
            '<button class="quick-action" data-go-settings><svg class="icon"><use href="#a-settings"></use></svg><strong>Réglages</strong><small>Identité et codes promo</small></button>' +
          '</div></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  if (animateNumbers) animateKpis();
}

function animateKpis() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('#adminContent .stat-value').forEach((element) => {
    const original = element.textContent.trim();
    const match = original.match(/(\d[\d\u00a0\u202f,\.]*)/);
    if (!match) return;
    const target = Number(match[1].replace(/[^\d]/g, ''));
    if (!Number.isFinite(target)) return;
    const isMoney = /\bDA\b/.test(original);
    const format = (value) => isMoney ? money(value) : new Intl.NumberFormat('fr-FR').format(value);
    const start = performance.now();
    const duration = 700;
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = format(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(step);
      else element.textContent = original;
    };
    requestAnimationFrame(step);
  });
}

function setPeriodMenu(open) {
  const picker = $('#periodPicker');
  if (!picker) return;
  picker.classList.toggle('open', open);
  const trigger = $('#periodTrigger');
  if (trigger) trigger.setAttribute('aria-expanded', String(open));
}

function applyPeriod(key) {
  if (key === 'custom') {
    const from = $('#periodFrom') ? $('#periodFrom').value : '';
    const to = $('#periodTo') ? $('#periodTo').value : '';
    if (!from || !to || from > to) {
      toast('Choisissez une période valide (du avant au).', 'error');
      return;
    }
    admin.periodFrom = from;
    admin.periodTo = to;
  }
  admin.period = key;
  setPeriodMenu(false);
  renderDashboard(true);
  animateSection();
}

/* ------------------------------ Produits ------------------------------ */

function filteredAdminProducts() {
  let products = admin.data.products;
  if (admin.productSearch) {
    const query = admin.productSearch.toLowerCase();
    products = products.filter((product) => (product.name + ' ' + categoryName(product.categoryId)).toLowerCase().includes(query));
  }
  if (admin.productCategory !== 'all') {
    const category = categoryById(admin.productCategory);
    const ids = category ? categoryScopeIds(category) : new Set([admin.productCategory]);
    products = products.filter((product) => ids.has(product.categoryId));
  }
  if (admin.productStatus === 'active') products = products.filter((product) => product.active);
  if (admin.productStatus === 'inactive') products = products.filter((product) => !product.active);
  if (admin.productStatus === 'low') products = products.filter((product) => product.stock > 0 && product.stock <= 3);
  if (admin.productStatus === 'out') products = products.filter((product) => product.stock === 0);
  return products;
}

function renderProducts() {
  const products = filteredAdminProducts();

  $('#adminContent').innerHTML =
    '<div class="admin-toolbar">' +
      '<div class="admin-toolbar-left">' +
        '<div class="search-field"><svg class="icon sm"><use href="#a-search"></use></svg><input id="productSearch" type="search" placeholder="Rechercher un article…" value="' + esc(admin.productSearch) + '"></div>' +
        '<select class="admin-select" id="productCategoryFilter" aria-label="Filtrer par catégorie"><option value="all">Toutes les catégories</option>' +
          admin.data.categories.map((category) => '<option value="' + esc(category.id) + '"' + (admin.productCategory === category.id ? ' selected' : '') + '>' + esc(categoryLabel(category)) + '</option>').join('') +
        '</select>' +
        '<select class="admin-select" id="productStatusFilter" aria-label="Filtrer par statut">' +
          '<option value="all"' + (admin.productStatus === 'all' ? ' selected' : '') + '>Tous les statuts</option>' +
          '<option value="active"' + (admin.productStatus === 'active' ? ' selected' : '') + '>En ligne</option>' +
          '<option value="inactive"' + (admin.productStatus === 'inactive' ? ' selected' : '') + '>Masqués</option>' +
          '<option value="low"' + (admin.productStatus === 'low' ? ' selected' : '') + '>Stock faible</option>' +
          '<option value="out"' + (admin.productStatus === 'out' ? ' selected' : '') + '>En rupture</option>' +
        '</select>' +
      '</div>' +
      '<div class="admin-toolbar-right">' +
        '<span style="font-size:10.5px;color:var(--muted)">' + products.length + ' article' + (products.length > 1 ? 's' : '') + '</span>' +
        '<button class="btn btn-gold btn-sm" data-quick-add-product><svg class="icon sm"><use href="#a-plus"></use></svg> Nouvel article</button>' +
      '</div>' +
    '</div>' +

    '<div class="panel"><div class="table-wrap">' +
      (products.length
        ? '<table class="data-table"><thead><tr><th>Article</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Variantes</th><th>En ligne</th><th></th></tr></thead><tbody>' +
          products.map((product) =>
            '<tr>' +
              '<td><div class="table-product"><img src="' + esc(assetUrl(product.images[0] || IMG_LOGO_FULL)) + '" alt=""><div><strong>' + esc(product.name) + '</strong><small>' + (product.comparePrice > product.price ? '<span style="color:var(--red)">Promo</span> · ' : '') + (product.featured ? 'Signature' : 'Réf. ' + esc(product.id.slice(-6))) + '</small></div></div></td>' +
              '<td class="table-muted">' + esc(categoryName(product.categoryId)) + '</td>' +
              '<td class="table-nowrap">' + money(product.price) + (product.comparePrice > product.price ? '<br><small class="table-muted" style="text-decoration:line-through">' + money(product.comparePrice) + '</small>' : '') + '</td>' +
              '<td>' + stockBadge(product.stock) + '</td>' +
              '<td class="table-muted table-nowrap">' + product.colors.length + ' couleur' + (product.colors.length > 1 ? 's' : '') + '<br>' + product.sizes.length + ' ' + variantInfo(product.variantType || 'taille').label.toLowerCase() + (product.sizes.length > 1 ? 's' : '') + '</td>' +
              '<td><label class="switch" title="Afficher ou masquer"><input type="checkbox" data-product-active="' + esc(product.id) + '"' + (product.active ? ' checked' : '') + '><span></span></label></td>' +
              '<td><div class="row-actions">' +
                '<button class="row-btn" data-edit-product="' + esc(product.id) + '" aria-label="Modifier" title="Modifier"><svg class="icon"><use href="#a-edit"></use></svg></button>' +
                '<button class="row-btn" data-duplicate-product="' + esc(product.id) + '" aria-label="Dupliquer" title="Dupliquer"><svg class="icon"><use href="#a-copy"></use></svg></button>' +
                '<button class="row-btn danger" data-delete-product="' + esc(product.id) + '" aria-label="Supprimer" title="Supprimer"><svg class="icon"><use href="#a-trash"></use></svg></button>' +
              '</div></td>' +
            '</tr>'
          ).join('') + '</tbody></table>'
        : '<div class="admin-empty"><svg class="icon"><use href="#a-box"></use></svg><h3>Aucun article</h3><p>Ajoutez votre première pièce ou modifiez vos filtres.</p><button class="btn btn-gold" data-quick-add-product>Ajouter un article</button></div>') +
    '</div></div>';
}

/* ------------------------------ Formulaire produit ------------------------------ */

function productDraftFrom(product) {
  const draft = {
    id: product ? product.id : null,
    images: product ? [...(product.images || [])] : [],
    colors: product && product.colors.length ? product.colors.map((color) => ({ ...color })) : [{ name: 'Unique', hex: '#c9a227' }],
    sizes: product && product.sizes.length ? [...product.sizes] : ['Taille unique'],
    variantType: product ? (product.variantType || 'taille') : 'taille',
    variants: {},
    featured: product ? Boolean(product.featured) : false,
    active: product ? Boolean(product.active) : true
  };
  if (product) {
    product.variants.forEach((variant) => {
      draft.variants[variant.color + '||' + variant.size] = variant.stock;
    });
  }
  return draft;
}

function openProductForm(id) {
  const product = id ? admin.data.products.find((entry) => entry.id === id) : null;
  admin.productDraft = productDraftFrom(product);
  const draft = admin.productDraft;

  openModal(
    '<div class="modal-head"><h2>' + (product ? 'Modifier l’article' : 'Nouvel article') + '</h2>' +
      '<p>' + (product ? esc(product.name) : 'Ajoutez une nouvelle pièce à votre catalogue.') + '</p></div>' +
    '<div class="modal-body">' +

      '<div class="form-section">' +
        '<div class="form-section-head"><h3>Informations</h3></div>' +
        '<div class="form-grid">' +
          '<div class="field full"><label for="pfName">Nom de l’article *</label><input id="pfName" maxlength="120" value="' + esc(product ? product.name : '') + '" placeholder="Ex : Sac Émeraude"></div>' +
          '<div class="field"><label for="pfCategory">Catégorie *</label><select id="pfCategory"><option value="">Choisir…</option>' +
            admin.data.categories.map((category) => '<option value="' + esc(category.id) + '"' + (product && product.categoryId === category.id ? ' selected' : '') + '>' + esc(categoryLabel(category)) + '</option>').join('') +
          '</select></div>' +
          '<div class="field"><label for="pfPrice">Prix (' + esc(admin.data.settings.currency) + ') *</label><input id="pfPrice" type="number" min="0" step="1" value="' + (product ? product.price : '') + '" placeholder="0"></div>' +
          '<div class="field"><label for="pfCompare">Ancien prix (facultatif)</label><input id="pfCompare" type="number" min="0" step="1" value="' + (product && product.comparePrice ? product.comparePrice : '') + '" placeholder="0"><span class="hint">Affiché barré si supérieur au prix.</span></div>' +
          '<div class="field full"><label for="pfDescription">Description</label><textarea id="pfDescription" rows="3" maxlength="4000" placeholder="Matière, allure, occasion…">' + esc(product ? product.description : '') + '</textarea></div>' +
          '<div class="field full"><label for="pfDetails">Détails (une ligne par point)</label><textarea id="pfDetails" rows="4" placeholder="Cuir véritable&#10;Dimensions : 24 × 18 cm">' + esc(product ? (product.details || []).join('\n') : '') + '</textarea></div>' +
        '</div>' +
      '</div>' +

      '<div class="form-section">' +
        '<div class="form-section-head"><h3>Photos</h3><span class="badge-total" id="imageCount">0 / 8</span></div>' +
        '<div class="upload-zone" id="uploadZone"><svg class="icon"><use href="#a-upload"></use></svg><strong>Cliquez ou déposez vos photos</strong><small>JPG, PNG ou WebP — 8 photos max. Elles sont optimisées automatiquement.</small></div>' +
        '<input type="file" id="productImages" accept="image/*" multiple hidden>' +
        '<div class="image-grid" id="imageGrid"></div>' +
      '</div>' +

      '<div class="form-section">' +
        '<div class="form-section-head"><div><h3>Couleurs</h3><p>Ajoutez chaque coloris proposé.</p></div></div>' +
        '<div class="color-list" id="colorList"></div>' +
        '<div class="inline-add">' +
          '<input type="text" id="newColorName" maxlength="40" placeholder="Ex : Noir">' +
          '<input type="color" id="newColorHex" value="#c9a227" aria-label="Couleur">' +
          '<button type="button" class="btn btn-outline btn-sm" id="addColorBtn"><svg class="icon sm"><use href="#a-plus"></use></svg> Ajouter</button>' +
          '<span class="hint">Appuyez sur Entrée pour valider.</span>' +
        '</div>' +
      '</div>' +

      '<div class="form-section">' +
        '<div class="form-section-head"><div><h3 id="sizeSectionTitle">Taille / format / pointure</h3><p id="sizeSectionHint">Choisissez le type d\'attribut puis ajoutez les valeurs.</p></div></div>' +
        '<div class="variant-type-tabs" id="variantTypeTabs">' +
          ['taille','format','pointure'].map((type) => '<button type="button" class="variant-type-tab' + (admin.productDraft.variantType === type ? ' active' : '') + '" data-variant-type="' + type + '">' + variantInfo(type).label + '</button>').join('') +
        '</div>' +
        '<div class="size-list" id="sizeList"></div>' +
        '<div class="inline-add">' +
          '<input type="text" id="newSizeName" maxlength="30" placeholder="Ex : M">' +
          '<button type="button" class="btn btn-outline btn-sm" id="addSizeBtn"><svg class="icon sm"><use href="#a-plus"></use></svg> Ajouter</button>' +
          '<span class="hint">Appuyez sur Entrée pour valider.</span>' +
        '</div>' +
      '</div>' +

      '<div class="form-section">' +
        '<div class="form-section-head"><div><h3>Stock par variante</h3><p>Indiquez le stock exact pour chaque couleur et ' + variantInfo(admin.productDraft.variantType).label.toLowerCase() + '.</p></div><span class="badge-total" id="stockTotal"></span></div>' +
        '<div id="variantWrap"></div>' +
      '</div>' +

      '<div class="form-section">' +
        '<div class="form-section-head"><h3>Publication</h3></div>' +
        '<label class="check-line"><input type="checkbox" id="pfActive"' + (draft.active ? ' checked' : '') + '> Article visible dans la boutique</label>' +
        '<label class="check-line"><input type="checkbox" id="pfFeatured"' + (draft.featured ? ' checked' : '') + '> Mettre en avant sur la page d’accueil</label>' +
      '</div>' +

      '<div class="form-error" id="productError"></div>' +
    '</div>' +
    '<div class="modal-footer">' +
      '<button class="btn btn-outline" id="cancelProduct">Annuler</button>' +
      '<button class="btn btn-gold" id="saveProduct">' + (product ? 'Enregistrer les modifications' : 'Créer l’article') + '</button>' +
    '</div>',
    true
  );

  renderProductImages();
  renderProductColors();
  renderProductSizes();
  renderVariantMatrix();

  /* Photos */
  const uploadZone = $('#uploadZone');
  const fileInput = $('#productImages');
  uploadZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    addProductImages(Array.from(fileInput.files || []));
    fileInput.value = '';
  });
  ['dragenter', 'dragover'].forEach((eventName) => uploadZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadZone.classList.add('dragover');
  }));
  ['dragleave', 'drop'].forEach((eventName) => uploadZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadZone.classList.remove('dragover');
  }));
  uploadZone.addEventListener('drop', (event) => {
    addProductImages(Array.from(event.dataTransfer.files || []));
  });

  $('#imageGrid').addEventListener('click', (event) => {
    const remove = event.target.closest('[data-image-remove]');
    if (remove) {
      draft.images.splice(Number(remove.dataset.imageRemove), 1);
      renderProductImages();
      return;
    }
    const main = event.target.closest('[data-image-main]');
    if (main) {
      const index = Number(main.dataset.imageMain);
      const [image] = draft.images.splice(index, 1);
      draft.images.unshift(image);
      renderProductImages();
    }
  });

  /* Couleurs */
  const addColor = () => {
    const nameInput = $('#newColorName');
    const name = nameInput.value.trim();
    if (!name) { nameInput.focus(); return; }
    if (draft.colors.some((color) => color.name.toLowerCase() === name.toLowerCase())) {
      toast('Cette couleur existe déjà.', 'error');
      return;
    }
    if (draft.colors.length >= 12) {
      toast('12 couleurs maximum.', 'error');
      return;
    }
    collectProductStocks();
    draft.colors.push({ name, hex: $('#newColorHex').value || '#c9a227' });
    nameInput.value = '';
    renderProductColors();
    renderVariantMatrix();
  };
  $('#addColorBtn').addEventListener('click', addColor);
  $('#newColorName').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); addColor(); }
  });
  $('#colorList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-color-remove]');
    if (!button) return;
    collectProductStocks();
    draft.colors.splice(Number(button.dataset.colorRemove), 1);
    if (!draft.colors.length) draft.colors.push({ name: 'Unique', hex: '#c9a227' });
    renderProductColors();
    renderVariantMatrix();
  });

  /* Tailles */
  const addSize = () => {
    const input = $('#newSizeName');
    const name = input.value.trim();
    if (!name) { input.focus(); return; }
    if (draft.sizes.some((size) => size.toLowerCase() === name.toLowerCase())) {
      toast('Cette taille existe déjà.', 'error');
      return;
    }
    if (draft.sizes.length >= 15) {
      toast('15 tailles maximum.', 'error');
      return;
    }
    collectProductStocks();
    draft.sizes.push(name);
    input.value = '';
    renderProductSizes();
    renderVariantMatrix();
  };
  $('#addSizeBtn').addEventListener('click', addSize);
  $('#newSizeName').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); addSize(); }
  });
  $('#sizeList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-size-remove]');
    if (!button) return;
    collectProductStocks();
    draft.sizes.splice(Number(button.dataset.sizeRemove), 1);
    if (!draft.sizes.length) draft.sizes.push('Taille unique');
    renderProductSizes();
    renderVariantMatrix();
  });

  /* Type de variante */
  $('#variantTypeTabs').addEventListener('click', (event) => {
    const button = event.target.closest('[data-variant-type]');
    if (!button) return;
    collectProductStocks();
    draft.variantType = button.dataset.variantType;
    $$('#variantTypeTabs [data-variant-type]').forEach((tab) => tab.classList.toggle('active', tab.dataset.variantType === draft.variantType));
    const hint = $('#stockSectionHint');
    if (hint) hint.textContent = 'Indiquez le stock exact pour chaque couleur et ' + variantInfo(draft.variantType).label.toLowerCase() + '.';
    const sizeInput = $('#newSizeName');
    if (sizeInput) sizeInput.placeholder = variantInfo(draft.variantType).placeholder;
    const sizeHint = $('#sizeSectionHint');
    if (sizeHint) sizeHint.textContent = 'Type : ' + variantInfo(draft.variantType).label + ' — ' + variantInfo(draft.variantType).hint + '.';
    renderProductSizes();
    renderVariantMatrix();
  });

  /* Stock */
  $('#variantWrap').addEventListener('input', (event) => {
    const input = event.target.closest('[data-variant]');
    if (!input) return;
    const key = input.dataset.color + '||' + input.dataset.size;
    draft.variants[key] = Math.max(0, Math.min(99999, Math.round(Number(input.value) || 0)));
    input.classList.toggle('zero', draft.variants[key] === 0);
    input.classList.toggle('low', draft.variants[key] > 0 && draft.variants[key] <= 3);
    updateProductStockTotal();
  });

  $('#cancelProduct').addEventListener('click', closeModal);
  $('#saveProduct').addEventListener('click', () => saveProduct(product));
}

function renderProductImages() {
  const grid = $('#imageGrid');
  if (!grid) return;
  const draft = admin.productDraft;
  $('#imageCount').textContent = draft.images.length + ' / 8';
  grid.innerHTML = draft.images.map((image, index) =>
    '<div class="image-tile">' +
      '<img src="' + esc(assetUrl(image)) + '" alt="Photo ' + (index + 1) + '">' +
      (index === 0 ? '<span class="main-tag">Principale</span>' : '') +
      '<div class="tile-actions">' +
        (index !== 0 ? '<button type="button" data-image-main="' + index + '" title="Mettre en principale"><svg class="icon"><use href="#a-star"></use></svg></button>' : '') +
        '<button type="button" data-image-remove="' + index + '" title="Supprimer"><svg class="icon"><use href="#a-trash"></use></svg></button>' +
      '</div>' +
    '</div>'
  ).join('');
}

async function addProductImages(files) {
  const draft = admin.productDraft;
  const remaining = 8 - draft.images.length;
  if (remaining <= 0) {
    toast('8 photos maximum.', 'error');
    return;
  }
  const accepted = files.filter((file) => file.type.startsWith('image/')).slice(0, remaining);
  if (!accepted.length) return;
  try {
    const images = await Promise.all(accepted.map((file) => compressImage(file, 1300, 0.82)));
    draft.images.push(...images);
    renderProductImages();
    toast(images.length + ' photo' + (images.length > 1 ? 's' : '') + ' ajoutée' + (images.length > 1 ? 's' : '') + '.');
  } catch {
    toast('Impossible de lire cette image.', 'error');
  }
}

function renderProductColors() {
  const list = $('#colorList');
  if (!list) return;
  const draft = admin.productDraft;
  list.innerHTML = draft.colors.map((color, index) =>
    '<span class="color-chip"><span class="dot" style="background:' + esc(color.hex) + '"></span>' + esc(color.name) +
    '<button type="button" data-color-remove="' + index + '" aria-label="Supprimer ' + esc(color.name) + '">×</button></span>'
  ).join('') || '<span class="hint">Ajoutez au moins une couleur (ou gardez « Unique »).</span>';
}

function renderProductSizes() {
  const list = $('#sizeList');
  if (!list) return;
  const draft = admin.productDraft;
  list.innerHTML = draft.sizes.map((size, index) =>
    '<span class="size-chip">' + esc(size) +
    '<button type="button" data-size-remove="' + index + '" aria-label="Supprimer ' + esc(size) + '">×</button></span>'
  ).join('') || '<span class="hint">Ajoutez au moins une taille (ou gardez « Taille unique »).</span>';
}

function renderVariantMatrix() {
  const wrap = $('#variantWrap');
  if (!wrap) return;
  const draft = admin.productDraft;
  if (!draft.colors.length || !draft.sizes.length) {
    wrap.innerHTML = '<div class="admin-empty" style="padding:26px"><p style="margin:0;font-size:12px">Ajoutez une couleur et une taille pour saisir le stock.</p></div>';
    updateProductStockTotal();
    return;
  }

  wrap.innerHTML =
    '<div class="variant-scroll"><table class="variant-table"><thead><tr><th>Couleur / ' + variantInfo(draft.variantType).label + '</th>' +
      draft.sizes.map((size) => '<th>' + esc(size) + '</th>').join('') +
    '</tr></thead><tbody>' +
      draft.colors.map((color) =>
        '<tr><td><span class="cell-color"><span class="dot" style="background:' + esc(color.hex) + '"></span>' + esc(color.name) + '</span></td>' +
          draft.sizes.map((size) => {
            const key = color.name + '||' + size;
            const stock = Number(draft.variants[key]) || 0;
            return '<td><input type="number" min="0" max="99999" data-variant data-color="' + esc(color.name) + '" data-size="' + esc(size) + '" value="' + stock + '" class="' + (stock === 0 ? 'zero' : stock <= 3 ? 'low' : '') + '" aria-label="Stock ' + esc(color.name) + ' ' + esc(size) + '"></td>';
          }).join('') +
        '</tr>'
      ).join('') +
    '</tbody></table></div>';
  updateProductStockTotal();
}

function collectProductStocks() {
  const draft = admin.productDraft;
  if (!draft) return;
  $$('#variantWrap [data-variant]').forEach((input) => {
    const key = input.dataset.color + '||' + input.dataset.size;
    draft.variants[key] = Math.max(0, Math.min(99999, Math.round(Number(input.value) || 0)));
  });
}

function updateProductStockTotal() {
  const badge = $('#stockTotal');
  if (!badge) return;
  const draft = admin.productDraft;
  let total = 0;
  if ($('#variantWrap [data-variant]')) {
    $$('#variantWrap [data-variant]').forEach((input) => { total += Math.max(0, Number(input.value) || 0); });
  } else {
    draft.colors.forEach((color) => draft.sizes.forEach((size) => { total += Number(draft.variants[color.name + '||' + size]) || 0; }));
  }
  badge.textContent = total === 0 ? 'En rupture' : '';
}

async function saveProduct(existing) {
  if (admin.saving) return;
  const draft = admin.productDraft;
  const errorBox = $('#productError');
  const name = $('#pfName').value.trim();
  const categoryId = $('#pfCategory').value;
  const price = Number($('#pfPrice').value);
  const comparePrice = Number($('#pfCompare').value) || 0;

  const fail = (message) => {
    errorBox.textContent = message;
    errorBox.classList.add('show');
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  if (!name) return fail('Le nom de l’article est obligatoire.');
  if (!categoryId) return fail('Choisissez une catégorie.');
  if (!price || price <= 0) return fail('Indiquez un prix supérieur à 0.');
  if (!draft.colors.length || !draft.sizes.length) return fail('Ajoutez au moins une couleur et une taille.');

  collectProductStocks();
  const variants = [];
  draft.colors.forEach((color) => {
    draft.sizes.forEach((size) => {
      variants.push({ color: color.name, size, stock: Number(draft.variants[color.name + '||' + size]) || 0 });
    });
  });

  const payload = {
    name,
    categoryId,
    price,
    comparePrice,
    description: $('#pfDescription').value.trim(),
    details: $('#pfDetails').value.split('\n').map((line) => line.trim()).filter(Boolean),
    images: draft.images,
    colors: draft.colors,
    sizes: draft.sizes,
    variantType: draft.variantType,
    variants,
    active: $('#pfActive').checked,
    featured: $('#pfFeatured').checked
  };

  const button = $('#saveProduct');
  admin.saving = true;
  button.disabled = true;
  button.textContent = 'Enregistrement…';
  errorBox.classList.remove('show');

  try {
    if (existing) await api('/api/admin/products/' + encodeURIComponent(existing.id), { method: 'PUT', body: JSON.stringify(payload) });
    else await api('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
    closeModal();
    admin.section = 'products';
    await refresh(existing ? 'Article mis à jour.' : 'Article créé et ajouté à la boutique.');
  } catch (error) {
    fail(error.message);
    button.disabled = false;
    button.textContent = existing ? 'Enregistrer les modifications' : 'Créer l’article';
  } finally {
    admin.saving = false;
  }
}

async function duplicateProduct(id) {
  const product = admin.data.products.find((entry) => entry.id === id);
  if (!product) return;
  try {
    await api('/api/admin/products/' + encodeURIComponent(id) + '/duplicate', { method: 'POST' });
    await refresh('Article dupliqué. Pensez à mettre à jour les photos et le stock.');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function deleteProduct(id) {
  const product = admin.data.products.find((entry) => entry.id === id);
  if (!product) return;
  const confirmed = await confirmAction({
    title: 'Supprimer cet article ?',
    message: '« ' + product.name + ' » sera définitivement retiré du catalogue. Cette action est irréversible.',
    confirmLabel: 'Supprimer',
    danger: true
  });
  if (!confirmed) return;
  try {
    await api('/api/admin/products/' + encodeURIComponent(id), { method: 'DELETE' });
    await refresh('Article supprimé.');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function toggleProductActive(id, active) {
  try {
    await api('/api/admin/products/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify({ active }) });
    await refresh(active ? 'Article remis en ligne.' : 'Article masqué de la boutique.');
  } catch (error) {
    toast(error.message, 'error');
    await refresh();
  }
}

/* ------------------------------ Catégories ------------------------------ */

function adminCategoriesHierarchical() {
  const output = [];
  topAdminCategories().forEach((parent) => {
    output.push(parent);
    childAdminCategories(parent.id).forEach((child) => output.push(child));
  });
  admin.data.categories.forEach((category) => {
    if (!output.includes(category)) output.push(category);
  });
  return output;
}

function renderCategories() {
  const categories = adminCategoriesHierarchical();
  const parents = categories.filter((category) => !category.parentId).length;
  const children = categories.length - parents;
  $('#adminContent').innerHTML =
    '<div class="admin-toolbar">' +
      '<div class="admin-toolbar-left"><span style="font-size:11.5px;color:var(--muted)">' + parents + ' catégorie' + (parents > 1 ? 's' : '') + ' principale' + (parents > 1 ? 's' : '') + (children ? ' · ' + children + ' sous-catégorie' + (children > 1 ? 's' : '') : '') + ' · ' + admin.data.products.length + ' articles</span></div>' +
      '<div class="admin-toolbar-right"><button class="btn btn-gold btn-sm" data-quick-add-category><svg class="icon sm"><use href="#a-plus"></use></svg> Nouvelle catégorie</button></div>' +
    '</div>' +
    (categories.length
      ? '<div class="category-admin-grid">' + categories.map((category) => {
          const count = categoryProductCount(category);
          const parent = category.parentId ? categoryById(category.parentId) : null;
          const subcategories = childAdminCategories(category.id);
          return '<div class="admin-category-card">' +
            '<div class="admin-category-media"><img src="' + esc(assetUrl(category.image || IMG_LOGO_FULL)) + '" alt="' + esc(category.name) + '"><span class="cat-order">N° ' + category.order + '</span></div>' +
            '<div class="admin-category-body">' +
              (parent ? '<span class="admin-cat-parent">' + esc(parent.name) + ' ›</span>' : '') +
              '<h3>' + esc(category.name) + '</h3>' +
              '<p>' + esc(category.description || 'Aucune description.') + '</p>' +
              '<div class="admin-category-meta"><span>' + count + ' article' + (count > 1 ? 's' : '') +
                (subcategories.length ? ' · ' + subcategories.length + ' sous-catégorie' + (subcategories.length > 1 ? 's' : '') : '') + '</span>' +
                '<div class="admin-category-actions">' +
                  '<button class="row-btn" data-edit-category="' + esc(category.id) + '" aria-label="Modifier"><svg class="icon"><use href="#a-edit"></use></svg></button>' +
                  '<button class="row-btn danger" data-delete-category="' + esc(category.id) + '" aria-label="Supprimer"><svg class="icon"><use href="#a-trash"></use></svg></button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>'
      : '<div class="admin-empty"><svg class="icon"><use href="#a-folder"></use></svg><h3>Aucune catégorie</h3><p>Créez vos univers pour organiser la boutique.</p><button class="btn btn-gold" data-quick-add-category>Créer une catégorie</button></div>');
}

function openCategoryForm(id) {
  const category = id ? admin.data.categories.find((entry) => entry.id === id) : null;
  admin.categoryDraft = { id: category ? category.id : null, image: category ? category.image : '' };
  const subcategories = category ? childAdminCategories(category.id) : [];
  const parentOptions = topAdminCategories().filter((entry) => !category || entry.id !== category.id);
  const parentField =
    '<div class="field"><label for="cfParent">Catégorie parente</label>' +
      '<select id="cfParent"' + (subcategories.length ? ' disabled' : '') + '>' +
        '<option value="">Aucune — Catégorie principale</option>' +
        parentOptions.map((entry) =>
          '<option value="' + esc(entry.id) + '"' + (category && category.parentId === entry.id ? ' selected' : '') + '>' + esc(entry.name) + '</option>'
        ).join('') +
      '</select>' +
      '<span class="hint">' + (subcategories.length ? 'Cette catégorie contient des sous-catégories.' : 'Laissez vide pour une catégorie principale.') + '</span>' +
    '</div>';

  openModal(
    '<div class="modal-head"><h2>' + (category ? 'Modifier la catégorie' : 'Nouvelle catégorie') + '</h2><p>Un univers clair aide vos clientes à trouver leur pièce.</p></div>' +
    '<div class="modal-body">' +
      '<div class="form-grid">' +
        '<div class="field"><label for="cfName">Nom *</label><input id="cfName" maxlength="60" value="' + esc(category ? category.name : '') + '" placeholder="Ex : Sacs"></div>' +
        parentField +
        '<div class="field"><label for="cfOrder">Ordre d’affichage</label><input id="cfOrder" type="number" min="1" max="999" value="' + (category ? category.order : admin.data.categories.length + 1) + '"></div>' +
        '<div class="field full"><label for="cfDescription">Description</label><textarea id="cfDescription" rows="3" maxlength="500" placeholder="Quelques mots sur cet univers…">' + esc(category ? category.description : '') + '</textarea></div>' +
      '</div>' +
      '<div class="form-section">' +
        '<div class="form-section-head"><h3>Visuel de la catégorie</h3></div>' +
        '<div class="upload-zone" id="categoryUpload"><svg class="icon"><use href="#a-image"></use></svg><strong>Cliquez pour choisir une image</strong><small>Format paysage conseillé.</small></div>' +
        '<input type="file" id="categoryImageInput" accept="image/*" hidden>' +
        '<div class="hero-preview" id="categoryPreview"' + (category && category.image ? '' : ' hidden') + '><img src="' + esc(assetUrl(category && category.image ? category.image : IMG_LOGO_FULL)) + '" alt="Visuel"></div>' +
      '</div>' +
      '<div class="form-error" id="categoryError"></div>' +
    '</div>' +
    '<div class="modal-footer"><button class="btn btn-outline" id="cancelCategory">Annuler</button><button class="btn btn-gold" id="saveCategory">' + (category ? 'Enregistrer' : 'Créer la catégorie') + '</button></div>'
  );

  $('#categoryUpload').addEventListener('click', () => $('#categoryImageInput').click());
  $('#categoryImageInput').addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 1400, 0.82);
      admin.categoryDraft.image = compressed;
      const preview = $('#categoryPreview');
      preview.hidden = false;
      preview.querySelector('img').src = compressed;
    } catch {
      toast('Impossible de lire cette image.', 'error');
    }
  });
  $('#cancelCategory').addEventListener('click', closeModal);
  $('#saveCategory').addEventListener('click', () => saveCategory(category));
}

async function saveCategory(existing) {
  const errorBox = $('#categoryError');
  const name = $('#cfName').value.trim();
  if (!name) {
    errorBox.textContent = 'Le nom est obligatoire.';
    errorBox.classList.add('show');
    return;
  }
  const payload = {
    name,
    description: $('#cfDescription').value.trim(),
    order: Number($('#cfOrder').value) || admin.data.categories.length + 1,
    parentId: $('#cfParent') && !$('#cfParent').disabled ? ($('#cfParent').value || null) : (existing ? existing.parentId || null : null),
    image: admin.categoryDraft.image
  };
  const button = $('#saveCategory');
  button.disabled = true;
  button.textContent = 'Enregistrement…';
  try {
    if (existing) await api('/api/admin/categories/' + encodeURIComponent(existing.id), { method: 'PUT', body: JSON.stringify(payload) });
    else await api('/api/admin/categories', { method: 'POST', body: JSON.stringify(payload) });
    closeModal();
    await refresh(existing ? 'Catégorie mise à jour.' : 'Catégorie créée.');
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.add('show');
    button.disabled = false;
    button.textContent = existing ? 'Enregistrer' : 'Créer la catégorie';
  }
}

async function deleteCategory(id) {
  const category = admin.data.categories.find((entry) => entry.id === id);
  if (!category) return;
  const subcategories = childAdminCategories(category.id);
  const confirmed = await confirmAction({
    title: 'Supprimer cette catégorie ?',
    message: subcategories.length
      ? 'La catégorie « ' + category.name + ' » contient des sous-catégories. Supprimez ou déplacez-les d’abord.'
      : 'La catégorie « ' + category.name + ' » sera supprimée. Les articles associés ne seront pas supprimés.',
    confirmLabel: 'Supprimer',
    danger: true
  });
  if (!confirmed) return;
  if (subcategories.length) {
    toast('Supprimez d’abord ses sous-catégories.', 'error');
    return;
  }
  try {
    await api('/api/admin/categories/' + encodeURIComponent(id), { method: 'DELETE' });
    await refresh('Catégorie supprimée.');
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ------------------------------ Commandes ------------------------------ */

function renderOrders() {
  const orders = admin.data.orders;
  const filtered = admin.orderFilter === 'all' ? orders : orders.filter((order) => order.status === admin.orderFilter);
  const counts = { all: orders.length };
  STATUSES.forEach((status) => { counts[status] = orders.filter((order) => order.status === status).length; });

  $('#adminContent').innerHTML =
    '<div class="admin-toolbar">' +
      '<div class="filter-tabs">' +
        '<button class="filter-tab' + (admin.orderFilter === 'all' ? ' active' : '') + '" data-order-filter="all">Toutes (' + counts.all + ')</button>' +
        STATUSES.map((status) => '<button class="filter-tab' + (admin.orderFilter === status ? ' active' : '') + '" data-order-filter="' + status + '">' + status.charAt(0).toUpperCase() + status.slice(1) + ' (' + counts[status] + ')</button>').join('') +
      '</div>' +
      '<div class="admin-toolbar-right"><span style="font-size:10.5px;color:var(--muted)">' + filtered.length + ' commande' + (filtered.length > 1 ? 's' : '') + '</span></div>' +
    '</div>' +
    '<div class="panel"><div class="table-wrap">' +
      (filtered.length
        ? '<table class="data-table"><thead><tr><th>Référence</th><th>Client</th><th>Articles</th><th>Total</th><th>Date</th><th>Statut</th><th></th></tr></thead><tbody>' +
          filtered.map((order) =>
            '<tr>' +
              '<td class="table-nowrap"><strong style="font-weight:500;color:var(--ink)">' + esc(order.ref) + '</strong><br><small class="table-muted">' + esc(order.customer.city) + '</small></td>' +
              '<td class="order-customer"><strong>' + esc(order.customer.name) + '</strong><small>' + esc(order.customer.phone) + '</small></td>' +
              '<td class="table-muted">' + order.items.reduce((sum, item) => sum + item.qty, 0) + ' pièce' + (order.items.reduce((sum, item) => sum + item.qty, 0) > 1 ? 's' : '') + '</td>' +
              '<td class="num">' + money(order.total) + '</td>' +
              '<td class="table-muted table-nowrap">' + shortDate(order.createdAt) + '</td>' +
              '<td><select class="status-select" data-order-status="' + esc(order.id) + '">' + STATUSES.map((status) => '<option value="' + status + '"' + (order.status === status ? ' selected' : '') + '>' + status.charAt(0).toUpperCase() + status.slice(1) + '</option>').join('') + '</select></td>' +
              '<td class="num"><button class="row-btn" data-view-order="' + esc(order.id) + '" aria-label="Voir la commande"><svg class="icon"><use href="#a-eye"></use></svg></button></td>' +
            '</tr>'
          ).join('') + '</tbody></table>'
        : '<div class="admin-empty"><svg class="icon"><use href="#a-receipt"></use></svg><h3>Aucune commande</h3><p>Les commandes passées depuis la boutique apparaîtront ici.</p></div>') +
    '</div></div>';
}

function openOrderDetail(id) {
  const order = admin.data.orders.find((entry) => entry.id === id);
  if (!order) return;
  const phone = order.customer.phone ? 'tel:' + (digits(order.customer.phone).startsWith('0') ? '+213' + digits(order.customer.phone).slice(1) : '+' + digits(order.customer.phone)) : '';
  openModal(
    '<div class="modal-head"><h2>Commande ' + esc(order.ref) + '</h2><p>' + dateTime(order.createdAt) + ' · ' + order.items.reduce((sum, item) => sum + item.qty, 0) + ' article' + (order.items.length > 1 ? 's' : '') + '</p></div>' +
    '<div class="modal-body">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:20px">' +
        statusBadge(order.status) +
        '<select class="status-select" id="detailStatus" data-order-status="' + esc(order.id) + '">' + STATUSES.map((status) => '<option value="' + status + '"' + (order.status === status ? ' selected' : '') + '>' + status.charAt(0).toUpperCase() + status.slice(1) + '</option>').join('') + '</select>' +
      '</div>' +
      '<div class="order-detail-grid">' +
        '<div>' +
          '<div class="detail-label">Articles commandés</div>' +
          order.items.map((item) =>
            '<div class="order-item"><img src="' + esc(assetUrl(item.image || IMG_LOGO_FULL)) + '" alt="">' +
              '<div class="order-item-info"><strong>' + esc(item.name) + '</strong><small>' + esc(item.color) + ' · ' + esc(item.size) + ' · Qté ' + item.qty + '</small></div>' +
              '<div class="order-item-price">' + money(item.price * item.qty) + '</div>' +
            '</div>'
          ).join('') +
          '<div class="order-totals">' +
            '<div class="order-total-row"><span>Sous-total</span><span>' + money(order.subtotal) + '</span></div>' +
            (order.promo && order.promo.code
              ? '<div class="order-total-row discount"><span>Code ' + esc(order.promo.code) + ' (−' + Number(order.promo.percent) + '%)</span><span>−' + money(order.discount || 0) + '</span></div>'
              : '') +
            '<div class="order-total-row"><span>Livraison</span><span>' + (order.delivery === 0 ? 'Offerte' : money(order.delivery)) + '</span></div>' +
            '<div class="order-total-row grand"><span>Total</span><span>' + money(order.total) + '</span></div>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<div class="detail-label">Client</div>' +
          '<div class="customer-box"><strong>' + esc(order.customer.name) + '</strong>' +
            '<span>' + esc(order.customer.phone) + '</span>' +
            '<span>' + esc(order.customer.wilayaName || order.customer.city) + (order.customer.communeName ? ' — ' + esc(order.customer.communeName) : '') + '</span>' +
            '<span>Mode : ' + esc(order.customer.deliveryMode === 'stopdesk' ? 'Stop-desk' : 'Domicile') + '</span>' +
            (order.customer.address ? '<span>' + esc(order.customer.address) + '</span>' : '') +
            (order.customer.stopdesk ? '<span>Stop-desk : ' + esc(order.customer.stopdesk.name) + '</span>' : '') +
            (order.customer.notes ? '<span style="margin-top:6px;font-style:italic">« ' + esc(order.customer.notes) + ' »</span>' : '') +
            (phone ? '<a class="btn btn-outline btn-sm" href="' + phone + '"><svg class="icon sm"><use href="#a-phone"></use></svg> Appeler</a>' : '') +
            (order.customer.phone ? '<button type="button" class="btn btn-outline btn-sm" data-copy-phone="' + esc(order.customer.phone) + '"><svg class="icon sm"><use href="#a-copy"></use></svg> Copier le numéro</button>' : '') +
          '</div>' +
          '<div class="detail-label" style="margin-top:20px">Zimou Express</div>' +
          '<div class="customer-box" style="margin-bottom:12px">' +
            '<span>Statut : ' + esc((order.zimou && order.zimou.status) || 'non envoyé') + '</span>' +
            (order.zimou && order.zimou.tracking ? '<span>Suivi : ' + esc(order.zimou.tracking) + '</span>' : '') +
            (order.zimou && order.zimou.message ? '<span style="font-style:italic">' + esc(order.zimou.message) + '</span>' : '') +
            (order.zimou && order.zimou.error ? '<span style="color:var(--red)">' + esc(order.zimou.error) + '</span>' : '') +
            (order.zimou && order.zimou.status !== 'created' ? '<button type="button" class="btn btn-outline btn-sm" data-zimou-retry="' + esc(order.id) + '" style="margin-top:8px">Créer le colis Zimou</button>' : '') +
          '</div>' +
          '<div class="detail-label" style="margin-top:20px">Gestion</div>' +
          '<button class="btn btn-gold btn-sm btn-block" data-edit-order="' + esc(order.id) + '" style="margin-bottom:8px"><svg class="icon sm"><use href="#a-edit"></use></svg> Modifier la commande</button>' +
          '<button class="btn btn-danger btn-sm btn-block" data-delete-order="' + esc(order.id) + '"><svg class="icon sm"><use href="#a-trash"></use></svg> Supprimer la commande</button>' +
          '<p style="font-size:10px;color:var(--muted);margin-top:10px">La suppression d’une commande active remet automatiquement les articles en stock.</p>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="modal-footer"><button class="btn btn-outline" data-close-admin-modal>Fermer</button></div>'
  );
}

async function openOrderEdit(id) {
  const order = admin.data.orders.find((entry) => entry.id === id);
  if (!order) return;
  admin.orderDraft = JSON.parse(JSON.stringify(order));
  const draft = admin.orderDraft;

  if (!admin.shipping.wilayas) {
    try { admin.shipping.wilayas = await shippingWilayas(); } catch (error) { toast(error.message, 'error'); admin.shipping.wilayas = []; }
  }

  const wilayaOptions = (admin.shipping.wilayas || []).map((wilaya) =>
    '<option value="' + wilaya.id + '"' + (Number(wilaya.id) === Number(draft.customer.wilayaId) ? ' selected' : '') + '>' + esc(wilaya.label) + '</option>').join('');

  const renderItems = () => {
    const products = admin.data.products;
    return draft.items.map((item, index) => {
      const product = products.find((p) => p.id === item.productId) || {};
      const colors = product.colors || [{ name: item.color, hex: '#c9a227' }];
      const sizes = product.sizes || [item.size];
      const meta = variantInfo(product.variantType || item.variantType || 'taille');
      return '<div class="order-edit-item" data-order-item="' + index + '">' +
        '<div class="order-edit-item-head">' +
          '<strong>' + esc(item.name || product.name || item.productId) + '</strong>' +
          '<button type="button" class="row-btn danger" data-remove-order-item="' + index + '" title="Retirer"><svg class="icon sm"><use href="#a-trash"></use></svg></button>' +
        '</div>' +
        '<div class="form-grid" style="margin-top:8px">' +
          '<div class="field"><label>Couleur</label><select data-item-color="' + index + '">' +
            colors.map((color) => '<option value="' + esc(color.name) + '"' + (color.name === item.color ? ' selected' : '') + '>' + esc(color.name) + '</option>').join('') +
          '</select></div>' +
          '<div class="field"><label>' + esc(meta.label) + '</label><select data-item-size="' + index + '">' +
            sizes.map((size) => '<option value="' + esc(size) + '"' + (size === item.size ? ' selected' : '') + '>' + esc(size) + '</option>').join('') +
          '</select></div>' +
          '<div class="field"><label>Quantité</label><input type="number" min="1" max="99" data-item-qty="' + index + '" value="' + item.qty + '"></div>' +
          '<div class="field"><label>Prix unitaire</label><input type="number" min="0" step="1" data-item-price="' + index + '" value="' + item.price + '"></div>' +
        '</div>' +
      '</div>';
    }).join('') || '<p class="hint">Aucun article. Ajoutez-en un depuis le catalogue.</p>';
  };

  const officePriceLabel = (office) => {
    const price = (office && office.price != null) ? Number(office.price) : NaN;
    if (Number.isFinite(price)) return money(price);
    return Number(draft.delivery) ? money(draft.delivery) : '—';
  };

  const renderStopdeskCards = () => {
    const offices = draft.stopdesks || [];
    if (!offices.length) return '<div class="stopdesk-state">Aucun bureau disponible dans cette commune.</div>';
    return offices.map((office, index) => {
      const carrier = carrierOf(office);
      const logo = office.logo || carrier.logo;
      const selected = draft.customer.stopdesk && String(draft.customer.stopdesk.id) === String(office.id);
      return '<button type="button" class="stopdesk-card' + (selected ? ' active' : '') + '" data-oe-office="' + index + '" role="radio" aria-checked="' + (selected ? 'true' : 'false') + '">' +
        '<span class="carrier-logo" style="color:' + (carrier.color || '#8a6a1f') + ';background:' + (carrier.bg || '#f7f0dc') + '">' +
          (logo ? '<img src="' + esc(logo) + '" alt="' + esc(carrier.name) + '">' : esc(carrier.initials)) +
        '</span>' +
        '<span class="stopdesk-main">' +
          '<span class="stopdesk-title"><strong>' + esc(carrier.name) + '</strong> <span class="stopdesk-price">— ' + esc(officePriceLabel(office)) + '</span></span>' +
          '<span class="stopdesk-address">' + esc(office.address || 'Adresse non renseignée') + '</span>' +
        '</span>' +
        '<span class="mode-radio" aria-hidden="true"></span>' +
      '</button>';
    }).join('');
  };

  const stopdeskFieldHtml = () =>
    '<div class="field full" id="oeStopdeskField"><label>Bureau stop-desk</label>' +
      '<div class="stopdesk-panel" id="oeStopdeskList" role="radiogroup" aria-label="Bureaux de livraison">' + renderStopdeskCards() + '</div>' +
    '</div>';

  const build = async () => {
    const communes = await shippingCommunes(draft.customer.wilayaId).catch(() => []);
    const communeOptions = communes.map((commune) =>
      '<option value="' + commune.id + '"' + (Number(commune.id) === Number(draft.customer.communeId) ? ' selected' : '') + '>' + esc(commune.name) + '</option>').join('');

    let stopdeskField = '';
    if (draft.customer.deliveryMode === 'stopdesk') {
      const result = await shippingStopDesks(draft.customer.communeId).catch(() => ({ items: [] }));
      draft.stopdesks = result.items || [];
      if (!draft.customer.stopdesk && draft.stopdesks.length === 1) draft.customer.stopdesk = draft.stopdesks[0];
      stopdeskField = stopdeskFieldHtml();
    }

    openModal(
      '<div class="modal-head"><h2>Modifier la commande ' + esc(order.ref) + '</h2><p>' + dateTime(order.createdAt) + '</p></div>' +
      '<div class="modal-body">' +
        '<div class="form-section">' +
          '<div class="form-section-head"><h3>Client</h3></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>Nom complet</label><input id="oeName" value="' + esc(draft.customer.name) + '"></div>' +
            '<div class="field"><label>Téléphone</label><input id="oePhone" value="' + esc(draft.customer.phone) + '" inputmode="numeric"></div>' +
            '<div class="field"><label>Wilaya</label><select id="oeWilaya">' + wilayaOptions + '</select></div>' +
            '<div class="field"><label>Commune</label><select id="oeCommune">' + communeOptions + '</select></div>' +
            '<div class="field full"><label>Mode de livraison</label>' +
              '<div class="delivery-modes">' +
                '<button type="button" class="delivery-mode' + (draft.customer.deliveryMode === 'domicile' ? ' active' : '') + '" data-oe-mode="domicile">Livraison à domicile</button>' +
                '<button type="button" class="delivery-mode' + (draft.customer.deliveryMode === 'stopdesk' ? ' active' : '') + '" data-oe-mode="stopdesk">Retrait en stop-desk</button>' +
              '</div>' +
            '</div>' +
            '<div class="field full" id="oeAddressField"' + (draft.customer.deliveryMode === 'stopdesk' ? ' hidden' : '') + '><label>Adresse</label><input id="oeAddress" value="' + esc(draft.customer.address || '') + '"></div>' +
            stopdeskField +
            '<div class="field full"><label>Note</label><textarea id="oeNotes" rows="2">' + esc(draft.customer.notes || '') + '</textarea></div>' +
          '</div>' +
        '</div>' +
        '<div class="form-section">' +
          '<div class="form-section-head"><div><h3>Articles</h3></div><button type="button" class="btn btn-outline btn-sm" id="oeAddItem">+ Ajouter un article</button></div>' +
          '<div id="oeItems">' + renderItems() + '</div>' +
        '</div>' +
        '<div class="form-section">' +
          '<div class="form-section-head"><h3>Totaux</h3></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label>Frais de livraison (DA)</label><input id="oeDelivery" type="number" min="0" step="1" value="' + (draft.delivery || 0) + '"></div>' +
            '<div class="field"><label>Sous-total</label><input id="oeSubtotal" readonly value="' + (draft.subtotal || 0) + '"></div>' +
            '<div class="field"><label>Réduction' + (draft.promo && draft.promo.code ? ' (' + esc(draft.promo.code) + ')' : '') + '</label><input id="oeDiscount" readonly value="' + (draft.discount || 0) + '"></div>' +
            '<div class="field"><label>Total</label><input id="oeTotal" readonly value="' + (draft.total || 0) + '"></div>' +
          '</div>' +
        '</div>' +
        '<div class="form-error" id="oeError"></div>' +
      '</div>' +
      '<div class="modal-footer">' +
        '<button class="btn btn-outline" id="oeCancel">Annuler</button>' +
        '<button class="btn btn-gold" id="oeSave">Enregistrer les modifications</button>' +
      '</div>',
      true
    );

    const recalc = () => {
      let subtotal = 0;
      draft.items.forEach((item) => { subtotal += Number(item.price || 0) * Number(item.qty || 0); });
      draft.subtotal = subtotal;
      const delivery = Number($('#oeDelivery').value) || 0;
      draft.delivery = delivery;
      const discount = draft.promo ? Math.round(subtotal * (Number(draft.promo.percent) || 0) / 100) : 0;
      draft.discount = Math.min(discount, subtotal);
      draft.total = Math.max(0, subtotal - draft.discount) + delivery;
      $('#oeSubtotal').value = subtotal;
      if ($('#oeDiscount')) $('#oeDiscount').value = draft.discount;
      $('#oeTotal').value = draft.total;
    };

    const refreshItems = () => {
      $('#oeItems').innerHTML = renderItems();
    };

    const selectOffice = (office) => {
      if (!office) return;
      draft.customer.stopdesk = office;
      $$('[data-oe-office]').forEach((button) => {
        const candidate = (draft.stopdesks || [])[Number(button.dataset.oeOffice)];
        const active = candidate && String(candidate.id) === String(office.id);
        button.classList.toggle('active', !!active);
        button.setAttribute('aria-checked', active ? 'true' : 'false');
      });
      const price = office.price != null ? Number(office.price) : NaN;
      if (Number.isFinite(price)) {
        draft.delivery = price;
        const deliveryInput = $('#oeDelivery');
        if (deliveryInput) deliveryInput.value = price;
        recalc();
      }
    };

    const loadOfficesForCommune = async () => {
      const result = await shippingStopDesks(draft.customer.communeId).catch(() => ({ items: [] }));
      draft.stopdesks = result.items || [];
      const match = draft.stopdesks.find((office) => draft.customer.stopdesk && String(office.id) === String(draft.customer.stopdesk.id));
      draft.customer.stopdesk = match || (draft.stopdesks.length === 1 ? draft.stopdesks[0] : null);
      if ($('#oeStopdeskList')) $('#oeStopdeskList').innerHTML = renderStopdeskCards();
    };

    $('#adminModalContent').onclick = (event) => {
      const card = event.target.closest('[data-oe-office]');
      if (!card) return;
      selectOffice((draft.stopdesks || [])[Number(card.dataset.oeOffice)]);
    };

    // wilaya change
    $('#oeWilaya').addEventListener('change', async () => {
      draft.customer.wilayaId = Number($('#oeWilaya').value);
      const wilaya = (admin.shipping.wilayas || []).find((w) => Number(w.id) === draft.customer.wilayaId);
      if (wilaya) draft.customer.wilayaName = wilaya.name;
      const communes = await shippingCommunes(draft.customer.wilayaId).catch(() => []);
      $('#oeCommune').innerHTML = communes.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('');
      draft.customer.communeId = communes[0] ? communes[0].id : null;
      draft.customer.communeName = communes[0] ? communes[0].name : '';
      if (draft.customer.deliveryMode === 'stopdesk') await loadOfficesForCommune();
    });

    $('#oeCommune').addEventListener('change', async () => {
      draft.customer.communeId = Number($('#oeCommune').value);
      const opt = $('#oeCommune').selectedOptions[0];
      if (opt) draft.customer.communeName = opt.textContent;
      if (draft.customer.deliveryMode === 'stopdesk') await loadOfficesForCommune();
    });

    // mode
    document.querySelectorAll('[data-oe-mode]').forEach((button) => {
      button.addEventListener('click', async () => {
        draft.customer.deliveryMode = button.dataset.oeMode;
        document.querySelectorAll('[data-oe-mode]').forEach((b) => b.classList.toggle('active', b === button));
        const isStop = draft.customer.deliveryMode === 'stopdesk';
        $('#oeAddressField').hidden = isStop;

        const existing = $('#oeStopdeskField');
        if (isStop) {
          if (!existing) {
            const result = await shippingStopDesks(draft.customer.communeId).catch(() => ({ items: [] }));
            draft.stopdesks = result.items || [];
            if (!draft.customer.stopdesk && draft.stopdesks.length === 1) draft.customer.stopdesk = draft.stopdesks[0];
            const container = $('#oeAddressField').parentNode;
            const div = document.createElement('div');
            div.innerHTML = stopdeskFieldHtml();
            container.insertBefore(div.firstElementChild, $('#oeNotes').closest('.field'));
          } else {
            $('#oeStopdeskList').innerHTML = renderStopdeskCards();
          }
        } else if (existing) {
          existing.remove();
        }
      });
    });

    // items events delegation
    $('#oeItems').addEventListener('change', (event) => {
      const colorSel = event.target.closest('[data-item-color]');
      if (colorSel) {
        const idx = Number(colorSel.dataset.itemColor);
        draft.items[idx].color = colorSel.value;
        return;
      }
      const sizeSel = event.target.closest('[data-item-size]');
      if (sizeSel) {
        const idx = Number(sizeSel.dataset.itemSize);
        draft.items[idx].size = sizeSel.value;
        return;
      }
      const qtyInput = event.target.closest('[data-item-qty]');
      if (qtyInput) {
        const idx = Number(qtyInput.dataset.itemQty);
        draft.items[idx].qty = Math.max(1, Math.min(99, Number(qtyInput.value) || 1));
        qtyInput.value = draft.items[idx].qty;
        recalc();
        return;
      }
      const priceInput = event.target.closest('[data-item-price]');
      if (priceInput) {
        const idx = Number(priceInput.dataset.itemPrice);
        draft.items[idx].price = Math.max(0, Number(priceInput.value) || 0);
        recalc();
        return;
      }
    });

    $('#oeItems').addEventListener('click', (event) => {
      const remove = event.target.closest('[data-remove-order-item]');
      if (remove) {
        const idx = Number(remove.dataset.removeOrderItem);
        draft.items.splice(idx, 1);
        refreshItems();
        recalc();
      }
    });

    $('#oeAddItem').addEventListener('click', () => {
      openProductPicker((product) => {
        const color = (product.colors && product.colors[0] && product.colors[0].name) || 'Unique';
        const size = (product.sizes && product.sizes[0]) || 'Taille unique';
        draft.items.push({
          productId: product.id,
          name: product.name,
          slug: product.slug,
          image: (product.images && product.images[0]) || '',
          categoryId: product.categoryId,
          variantType: product.variantType || 'taille',
          color,
          size,
          price: product.price,
          qty: 1
        });
        refreshItems();
        recalc();
        toast(product.name + ' ajouté à la commande.');
      });
    });

    $('#oeDelivery').addEventListener('input', recalc);

    $('#oeCancel').addEventListener('click', () => openOrderDetail(id));

    $('#oeSave').addEventListener('click', async () => {
      const errorBox = $('#oeError');
      errorBox.classList.remove('show');
      draft.customer.name = $('#oeName').value.trim();
      draft.customer.phone = $('#oePhone').value.trim();
      draft.customer.address = $('#oeAddress') ? $('#oeAddress').value.trim() : (draft.customer.address || '');
      draft.customer.notes = $('#oeNotes').value.trim();
      if (draft.customer.deliveryMode === 'stopdesk' && !draft.customer.stopdesk) {
        errorBox.textContent = 'Choisissez un bureau stop-desk.';
        errorBox.classList.add('show');
        return;
      }
      const button = $('#oeSave');
      button.disabled = true;
      button.textContent = 'Enregistrement…';
      try {
        await api('/api/admin/orders/' + encodeURIComponent(id), {
          method: 'PUT',
          body: JSON.stringify({
            customer: {
              name: draft.customer.name,
              phone: draft.customer.phone,
              wilayaId: draft.customer.wilayaId,
              communeId: draft.customer.communeId,
              deliveryMode: draft.customer.deliveryMode,
              address: draft.customer.address,
              notes: draft.customer.notes,
              stopdesk: draft.customer.stopdesk
            },
            shipping: { stopdeskId: draft.customer.stopdesk ? draft.customer.stopdesk.id : null },
            items: draft.items.map((item) => ({ productId: item.productId, color: item.color, size: item.size, qty: item.qty, price: item.price })),
            delivery: draft.delivery
          })
        });
        closeModal();
        await refresh('Commande modifiée.');
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.add('show');
        button.disabled = false;
        button.textContent = 'Enregistrer les modifications';
      }
    });

    recalc();
  };

  build();
}

async function updateOrderStatus(id, status) {
  try {
    await api('/api/admin/orders/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify({ status }) });
    closeModal();
    await refresh('Statut de la commande mis à jour.');
  } catch (error) {
    toast(error.message, 'error');
    await refresh();
  }
}

async function deleteOrder(id) {
  const confirmed = await confirmAction({
    title: 'Supprimer cette commande ?',
    message: 'La commande sera définitivement supprimée et le stock des articles sera automatiquement restauré.',
    confirmLabel: 'Supprimer',
    danger: true
  });
  if (!confirmed) return;
  try {
    await api('/api/admin/orders/' + encodeURIComponent(id), { method: 'DELETE' });
    closeModal();
    await refresh('Commande supprimée, stock restauré.');
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ------------------------------ Boîte de réception ------------------------------ */

function renderMessages() {
  const messages = admin.data.messages || [];
  const unread = messages.filter((message) => !message.read).length;
  const filtered = admin.messageFilter === 'unread'
    ? messages.filter((message) => !message.read)
    : admin.messageFilter === 'read'
      ? messages.filter((message) => message.read)
      : messages;

  $('#adminContent').innerHTML =
    '<div class="admin-toolbar">' +
      '<div class="filter-tabs">' +
        '<button class="filter-tab' + (admin.messageFilter === 'all' ? ' active' : '') + '" data-message-filter="all">Tous (' + messages.length + ')</button>' +
        '<button class="filter-tab' + (admin.messageFilter === 'unread' ? ' active' : '') + '" data-message-filter="unread">Non lus (' + unread + ')</button>' +
        '<button class="filter-tab' + (admin.messageFilter === 'read' ? ' active' : '') + '" data-message-filter="read">Lus (' + (messages.length - unread) + ')</button>' +
      '</div>' +
      '<div class="admin-toolbar-right">' +
        (unread ? '<button class="btn btn-outline btn-sm" data-mark-all-read><svg class="icon sm"><use href="#a-check"></use></svg> Tout marquer comme lu</button>' : '') +
        '<span style="font-size:10.5px;color:var(--muted)">' + filtered.length + ' message' + (filtered.length > 1 ? 's' : '') + '</span>' +
      '</div>' +
    '</div>' +
    (filtered.length
      ? '<div class="message-list">' + filtered.map((message, index) =>
          '<article class="message-card' + (message.read ? '' : ' unread') + '" style="animation-delay:' + Math.min(index, 8) * 55 + 'ms">' +
            '<div class="message-head">' +
              '<div class="message-avatar">' + esc(message.name.slice(0, 1).toUpperCase()) + '</div>' +
              '<div class="message-who"><strong>' + esc(message.name) + '</strong><small>' + dateTime(message.createdAt) + '</small></div>' +
              (message.read ? '<span class="message-state">Lu</span>' : '<span class="message-state new">Nouveau</span>') +
            '</div>' +
            '<div class="message-contact">' +
              '<a href="tel:' + esc(message.phone) + '"><svg class="icon sm"><use href="#a-phone"></use></svg> ' + esc(message.phone) + '</a>' +
              (message.email ? '<a href="mailto:' + esc(message.email) + '"><svg class="icon sm"><use href="#a-mail"></use></svg> ' + esc(message.email) + '</a>' : '') +
            '</div>' +
            '<p class="message-body">' + esc(message.message) + '</p>' +
            '<div class="message-actions">' +
              '<button class="btn btn-outline btn-sm" data-message-toggle="' + esc(message.id) + '" data-read="' + (message.read ? 'false' : 'true') + '"><svg class="icon sm"><use href="#a-' + (message.read ? 'mail' : 'check') + '"></use></svg> ' + (message.read ? 'Marquer non lu' : 'Marquer lu') + '</button>' +
              '<button class="btn btn-danger btn-sm" data-delete-message="' + esc(message.id) + '"><svg class="icon sm"><use href="#a-trash"></use></svg> Supprimer</button>' +
            '</div>' +
          '</article>'
        ).join('') + '</div>'
      : '<div class="admin-empty"><svg class="icon"><use href="#a-mail"></use></svg><h3>Aucun message</h3><p>Les messages envoyés depuis la boutique apparaîtront ici.</p></div>'
    );
}

async function setMessageRead(id, read) {
  try {
    await api('/api/admin/messages/' + encodeURIComponent(id) + '/read', {
      method: 'PATCH',
      body: JSON.stringify({ read })
    });
    await refresh(read ? 'Message marqué comme lu.' : 'Message marqué comme non lu.');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function markAllMessagesRead() {
  const unread = (admin.data.messages || []).filter((message) => !message.read);
  if (!unread.length) return;
  try {
    await Promise.all(unread.map((message) => api('/api/admin/messages/' + encodeURIComponent(message.id) + '/read', {
      method: 'PATCH',
      body: JSON.stringify({ read: true })
    })));
    await refresh(unread.length + ' message' + (unread.length > 1 ? 's' : '') + ' marqué' + (unread.length > 1 ? 's' : '') + ' comme lu' + (unread.length > 1 ? 's' : '') + '.');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function deleteMessage(id) {
  const confirmed = await confirmAction({
    title: 'Supprimer ce message ?',
    message: 'Ce message sera définitivement supprimé de votre boîte de réception.',
    confirmLabel: 'Supprimer',
    danger: true
  });
  if (!confirmed) return;
  try {
    await api('/api/admin/messages/' + encodeURIComponent(id), { method: 'DELETE' });
    await refresh('Message supprimé.');
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ------------------------------ Réglages ------------------------------ */

function renderSettings() {
  const settings = admin.data.settings;
  $('#adminContent').innerHTML =
    '<div class="settings-grid">' +
      '<form class="form-card" id="settingsForm">' +
        '<h3>Identité Diamond Luxury</h3>' +
        '<p>Ces informations apparaissent sur la boutique, le footer et dans les messages reçus depuis le site.</p>' +
        '<div class="form-grid">' +
          '<div class="field"><label for="setBrand">Nom de la marque</label><input id="setBrand" value="' + esc(settings.brandName) + '" maxlength="60"></div>' +
          '<div class="field"><label for="setInstagram">Compte Instagram</label><input id="setInstagram" value="' + esc(settings.instagram) + '" maxlength="80" placeholder="diamond__luxury_"></div>' +
          '<div class="field"><label for="setPhone">Téléphone</label><input id="setPhone" value="' + esc(settings.phone) + '" maxlength="30" placeholder="+213 555 00 00 00"></div>' +
          '<div class="field"><label for="setEmail">Email</label><input id="setEmail" type="email" value="' + esc(settings.email) + '" maxlength="120"></div>' +
          '<div class="field full"><label for="setAddress">Adresse / ville</label><input id="setAddress" value="' + esc(settings.address) + '" maxlength="200"></div>' +
        '</div>' +
        '<div class="form-section">' +
          '<div class="form-section-head"><h3>Boutique</h3></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label for="setCurrency">Devise</label><input id="setCurrency" value="' + esc(settings.currency) + '" maxlength="8" placeholder="DA"></div>' +
            '<div class="field"><label for="setFreeShipping">Livraison offerte dès</label><input id="setFreeShipping" type="number" min="0" step="1" value="' + settings.freeShippingFrom + '"><span class="hint">0 pour désactiver.</span></div>' +
            '<div class="field full"><label for="setAnnouncement">Bandeau d’annonce</label><input id="setAnnouncement" value="' + esc(settings.announcement) + '" maxlength="180"></div>' +
          '</div>' +
        '</div>' +
        '<div class="form-section">' +
          '<div class="form-section-head"><h3>Page d’accueil</h3></div>' +
          '<div class="upload-zone" id="heroUpload"><svg class="icon"><use href="#a-image"></use></svg><strong>Remplacer le visuel principal</strong><small>Photo verticale conseillée (4:5).</small></div>' +
          '<input type="file" id="heroInput" accept="image/*" hidden>' +
          '<div class="hero-preview"><img id="heroPreview" src="' + esc(assetUrl(settings.heroImage || IMG_LOGO_FULL)) + '" alt="Visuel d’accueil"></div>' +
        '</div>' +
        '<div class="form-section">' +
          '<div class="form-section-head"><h3>Texte « Diamond Luxury »</h3></div>' +
          '<div class="field"><textarea id="setAbout" rows="6" maxlength="3000">' + esc(settings.about) + '</textarea></div>' +
        '</div>' +
        '<div class="form-error" id="settingsError"></div>' +
        '<button type="submit" class="btn btn-gold" id="saveSettings">Enregistrer les réglages</button>' +
      '</form>' +

      '<div class="settings-side">' +
        '<div class="form-card">' +
          '<h3>Sécurité</h3><p>Changez régulièrement votre mot de passe.</p>' +
          '<form id="passwordForm">' +
            '<div class="field" style="margin-bottom:12px"><label for="pwCurrent">Mot de passe actuel</label><input id="pwCurrent" type="password" autocomplete="current-password" required></div>' +
            '<div class="field" style="margin-bottom:12px"><label for="pwNext">Nouveau mot de passe</label><input id="pwNext" type="password" autocomplete="new-password" minlength="6" required></div>' +
            '<div class="field"><label for="pwConfirm">Confirmer</label><input id="pwConfirm" type="password" autocomplete="new-password" minlength="6" required></div>' +
            '<div class="form-error" id="passwordError"></div>' +
            '<button type="submit" class="btn btn-dark btn-block" id="savePassword" style="margin-top:16px"><svg class="icon sm"><use href="#a-key"></use></svg> Mettre à jour</button>' +
          '</form>' +
        '</div>' +
        '<div class="form-card" id="promoCard">' +
          '<h3>Codes promo</h3><p>Créez plusieurs codes, choisissez leur réduction et activez-les quand vous le souhaitez.</p>' +
          '<form id="promoForm">' +
            '<div class="promo-form-row">' +
              '<div class="field"><label for="promoCode">Nom du code</label><input id="promoCode" placeholder="DIAMOND10" maxlength="30" required autocomplete="off" spellcheck="false"></div>' +
              '<div class="field promo-percent-field"><label for="promoPercent">Réduction (%)</label><input id="promoPercent" type="number" min="1" max="100" step="1" value="10" required></div>' +
            '</div>' +
            '<div class="form-error" id="promoError"></div>' +
            '<button type="submit" class="btn btn-gold btn-block" id="addPromo"><svg class="icon sm"><use href="#a-tag"></use></svg> Ajouter le code</button>' +
          '</form>' +
          '<div class="promo-list" id="promoList">' +
            (Array.isArray(settings.promoCodes) && settings.promoCodes.length
              ? settings.promoCodes.map((promo) =>
                  '<div class="promo-row' + (promo.active === false ? ' disabled' : '') + '">' +
                    '<div class="promo-info"><strong>' + esc(promo.code) + '</strong><small>−' + Number(promo.percent) + '% sur les articles' + (promo.active === false ? ' · désactivé' : '') + '</small></div>' +
                    '<button type="button" class="promo-toggle' + (promo.active === false ? '' : ' active') + '" data-promo-toggle="' + esc(promo.id) + '" aria-label="' + (promo.active === false ? 'Activer' : 'Désactiver') + ' ' + esc(promo.code) + '"><svg class="icon sm"><use href="#a-' + (promo.active === false ? 'check' : 'close') + '"></use></svg></button>' +
                    '<button type="button" class="row-btn danger" data-promo-delete="' + esc(promo.id) + '" aria-label="Supprimer ' + esc(promo.code) + '"><svg class="icon sm"><use href="#a-trash"></use></svg></button>' +
                  '</div>'
                ).join('')
              : '<p class="hint">Aucun code promo pour le moment.</p>') +
          '</div>' +
        '</div>' +
        '<div class="form-card">' +
          '<h3>Sauvegarde</h3><p>Vos articles, stocks et commandes sont enregistrés dans un fichier local.</p>' +
          '<div class="backup-row"><div><strong>Exporter les données</strong><span>Fichier JSON complet</span></div><button type="button" class="btn btn-outline btn-sm" id="downloadBackup"><svg class="icon sm"><use href="#a-download"></use></svg> Télécharger</button></div>' +
          '<div class="danger-note" style="margin-top:14px">Pensez à télécharger une sauvegarde avant chaque grosse modification. Les photos ajoutées sont incluses dans cette sauvegarde.</div>' +
        '</div>' +
        '<div class="form-card">' +
          '<h3>Accès boutique</h3><p>Votre vitrine est visible à l’adresse du site. Le dashboard reste protégé par mot de passe.</p>' +
          '<a class="btn btn-outline btn-block" href="./" target="_blank" rel="noopener"><svg class="icon sm"><use href="#a-external"></use></svg> Ouvrir la boutique</a>' +
        '</div>' +
      '</div>' +
    '</div>';

  $('#heroUpload').addEventListener('click', () => $('#heroInput').click());
  $('#heroInput').addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const image = await compressImage(file, 1600, 0.82);
      admin.heroDraft = image;
      $('#heroPreview').src = image;
      toast('Visuel chargé. Enregistrez pour appliquer.');
    } catch {
      toast('Impossible de lire cette image.', 'error');
    }
  });

  $('#settingsForm').addEventListener('submit', saveSettings);
  $('#passwordForm').addEventListener('submit', savePassword);
  $('#downloadBackup').addEventListener('click', downloadBackup);

  const promoInput = $('#promoCode');
  promoInput.addEventListener('input', () => {
    promoInput.value = promoInput.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  });
  $('#promoForm').addEventListener('submit', createPromo);
}

async function createPromo(event) {
  event.preventDefault();
  const errorBox = $('#promoError');
  const button = $('#addPromo');
  errorBox.classList.remove('show');
  const code = $('#promoCode').value.trim();
  const percent = Number($('#promoPercent').value);
  if (!code) {
    errorBox.textContent = 'Saisissez un nom de code promo.';
    errorBox.classList.add('show');
    return;
  }
  if (!Number.isFinite(percent) || percent < 1 || percent > 100) {
    errorBox.textContent = 'La réduction doit être comprise entre 1 et 100 %.';
    errorBox.classList.add('show');
    return;
  }
  button.disabled = true;
  try {
    await api('/api/admin/promos', {
      method: 'POST',
      body: JSON.stringify({ code, percent })
    });
    await refresh('Code promo ' + code.toUpperCase() + ' ajouté.');
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.add('show');
    button.disabled = false;
  }
}

async function togglePromo(id) {
  const promo = ((admin.data.settings && admin.data.settings.promoCodes) || []).find((entry) => entry.id === id);
  if (!promo) return;
  try {
    await api('/api/admin/promos/' + encodeURIComponent(id), {
      method: 'PUT',
      body: JSON.stringify({ active: promo.active === false })
    });
    await refresh(promo.active === false ? 'Code promo activé.' : 'Code promo désactivé.');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function deletePromo(id) {
  const confirmed = await confirmAction({
    title: 'Supprimer ce code promo ?',
    message: 'Ce code promo sera définitivement supprimé et ne pourra plus être utilisé par vos clients.',
    confirmLabel: 'Supprimer',
    danger: true
  });
  if (!confirmed) return;
  try {
    await api('/api/admin/promos/' + encodeURIComponent(id), { method: 'DELETE' });
    await refresh('Code promo supprimé.');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function downloadBackup() {
  try {
    const response = await fetch(API_BASE + '/api/admin/backup', {
      credentials: API_CREDENTIALS,
      headers: adminAuthHeaders({ Accept: 'application/json' })
    });
    if (response.status === 401) {
      setAdminToken('');
      showLogin();
      throw new Error('Session expirée, reconnectez-vous.');
    }
    if (!response.ok) throw new Error('Téléchargement impossible.');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'diamond-luxury-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function saveSettings(event) {
  event.preventDefault();
  const errorBox = $('#settingsError');
  const button = $('#saveSettings');
  button.disabled = true;
  button.textContent = 'Enregistrement…';
  errorBox.classList.remove('show');
  try {
    await api('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        brandName: $('#setBrand').value,
        instagram: $('#setInstagram').value,
        phone: $('#setPhone').value,
        email: $('#setEmail').value,
        address: $('#setAddress').value,
        currency: $('#setCurrency').value,
        freeShippingFrom: Number($('#setFreeShipping').value) || 0,
        announcement: $('#setAnnouncement').value,
        about: $('#setAbout').value,
        heroImage: admin.heroDraft
      })
    });
    await refresh('Réglages enregistrés.');
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.add('show');
    button.disabled = false;
    button.textContent = 'Enregistrer les réglages';
  }
}

async function savePassword(event) {
  event.preventDefault();
  const errorBox = $('#passwordError');
  const current = $('#pwCurrent').value;
  const next = $('#pwNext').value;
  const confirm = $('#pwConfirm').value;
  errorBox.classList.remove('show');
  if (next.length < 6) {
    errorBox.textContent = 'Le nouveau mot de passe doit contenir au moins 6 caractères.';
    errorBox.classList.add('show');
    return;
  }
  if (next !== confirm) {
    errorBox.textContent = 'Les deux nouveaux mots de passe ne correspondent pas.';
    errorBox.classList.add('show');
    return;
  }
  const button = $('#savePassword');
  button.disabled = true;
  button.textContent = 'Mise à jour…';
  try {
    await api('/api/admin/password', { method: 'POST', body: JSON.stringify({ current, next }) });
    $('#passwordForm').reset();
    toast('Mot de passe mis à jour.');
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.add('show');
  } finally {
    button.disabled = false;
    button.innerHTML = '<svg class="icon sm"><use href="#a-key"></use></svg> Mettre à jour';
  }
}

/* ------------------------------ Images ------------------------------ */

function compressImage(file, maxDimension = 1300, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('decode'));
      image.onload = () => {
        let { width, height } = image;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ------------------------------ Événements ------------------------------ */

function bindEvents() {
  /* Connexion */
  $('#loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('#loginSubmit');
    const errorBox = $('#loginError');
    errorBox.classList.remove('show');
    button.disabled = true;
    button.textContent = 'Connexion…';
    try {
      const response = await fetch(API_BASE + '/api/admin/login', {
        method: 'POST',
        credentials: API_CREDENTIALS,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: $('#loginPassword').value })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Connexion impossible.');
      if (!data.token) throw new Error('Réponse de connexion invalide.');
      setAdminToken(data.token);
      $('#loginPassword').value = '';
      showApp();
      await loadData();
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.classList.add('show');
    } finally {
      button.disabled = false;
      button.textContent = 'Se connecter';
    }
  });

  $('#togglePassword').addEventListener('click', () => {
    const input = $('#loginPassword');
    input.type = input.type === 'password' ? 'text' : 'password';
    input.focus();
  });

  /* Sidebar */
  $$('.side-link[data-section]').forEach((link) => link.addEventListener('click', () => setSection(link.dataset.section)));
  $('#openSidebar').addEventListener('click', openSidebar);
  $('#sidebarOverlay').addEventListener('click', closeSidebar);
  $('#closeSidebar').addEventListener('click', closeSidebar);
  $$('#sidebar a.side-link').forEach((link) => link.addEventListener('click', closeSidebar));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    closeSidebar();
    setPeriodMenu(false);
    if ($('#adminModalOverlay').classList.contains('open')) closeModal();
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#periodPicker')) setPeriodMenu(false);
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024) closeSidebar();
  });
  $('#logoutBtn').addEventListener('click', async () => {
    await fetch(API_BASE + '/api/admin/logout', {
      method: 'POST',
      credentials: API_CREDENTIALS,
      headers: adminAuthHeaders()
    }).catch(() => {});
    setAdminToken('');
    location.reload();
  });

  /* Topbar */
  $('#quickAddProduct').addEventListener('click', () => {
    if (!admin.data) return;
    setSection('products');
    openProductForm();
  });
  $('#globalSearch').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    admin.productSearch = event.target.value.trim();
    admin.section = 'products';
    render();
    event.target.value = '';
  });

  /* Modale */
  $('#adminModalClose').addEventListener('click', closeModal);
  $('#adminModalOverlay').addEventListener('click', (event) => {
    if (event.target === $('#adminModalOverlay')) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && $('#adminModalOverlay').classList.contains('open')) closeModal();
  });

  /* Délégation contenu */
  $('#adminContent').addEventListener('click', (event) => {
    const quickAdd = event.target.closest('[data-quick-add-product]');
    if (quickAdd) {
      if (admin.section !== 'products') setSection('products');
      openProductForm();
      return;
    }
    const quickCategory = event.target.closest('[data-quick-add-category]');
    if (quickCategory) {
      if (admin.section !== 'categories') setSection('categories');
      openCategoryForm();
      return;
    }
    if (event.target.closest('[data-go-orders]')) { setSection('orders'); return; }
    if (event.target.closest('[data-go-settings]')) { setSection('settings'); return; }
    if (event.target.closest('[data-go-products]')) { setSection('products'); return; }

    if (event.target.closest('#periodTrigger')) { setPeriodMenu(!$('#periodPicker').classList.contains('open')); return; }
    if (event.target.closest('#periodCustomFocus')) {
      const input = $('#periodFrom');
      if (input) input.focus();
      return;
    }
    const periodOption = event.target.closest('[data-period]');
    if (periodOption) { applyPeriod(periodOption.dataset.period); return; }

    const messageFilter = event.target.closest('[data-message-filter]');
    if (messageFilter) { admin.messageFilter = messageFilter.dataset.messageFilter; renderMessages(); return; }
    if (event.target.closest('[data-mark-all-read]')) { markAllMessagesRead(); return; }
    const messageToggle = event.target.closest('[data-message-toggle]');
    if (messageToggle) { setMessageRead(messageToggle.dataset.messageToggle, messageToggle.dataset.read === 'true'); return; }
    const messageDelete = event.target.closest('[data-delete-message]');
    if (messageDelete) { deleteMessage(messageDelete.dataset.deleteMessage); return; }

    const promoToggle = event.target.closest('[data-promo-toggle]');
    if (promoToggle) { togglePromo(promoToggle.dataset.promoToggle); return; }
    const promoDelete = event.target.closest('[data-promo-delete]');
    if (promoDelete) { deletePromo(promoDelete.dataset.promoDelete); return; }

    const editProduct = event.target.closest('[data-edit-product]');
    if (editProduct) { openProductForm(editProduct.dataset.editProduct); return; }
    const duplicate = event.target.closest('[data-duplicate-product]');
    if (duplicate) { duplicateProduct(duplicate.dataset.duplicateProduct); return; }
    const removeProduct = event.target.closest('[data-delete-product]');
    if (removeProduct) { deleteProduct(removeProduct.dataset.deleteProduct); return; }

    const editCategory = event.target.closest('[data-edit-category]');
    if (editCategory) { openCategoryForm(editCategory.dataset.editCategory); return; }
    const removeCategory = event.target.closest('[data-delete-category]');
    if (removeCategory) { deleteCategory(removeCategory.dataset.deleteCategory); return; }

    const orderFilter = event.target.closest('[data-order-filter]');
    if (orderFilter) { admin.orderFilter = orderFilter.dataset.orderFilter; renderOrders(); animateSection(); return; }

    const viewOrder = event.target.closest('[data-view-order]');
    if (viewOrder) { openOrderDetail(viewOrder.dataset.viewOrder); return; }
  });

  /* Recherche & filtres produits */
  $('#adminContent').addEventListener('input', (event) => {
    if (event.target.id !== 'productSearch') return;
    const value = event.target.value;
    admin.productSearch = value;
    renderProducts();
    const input = $('#productSearch');
    if (input) {
      input.focus();
      input.setSelectionRange(value.length, value.length);
    }
  });

  $('#adminContent').addEventListener('change', (event) => {
    if (event.target.id === 'productCategoryFilter') {
      admin.productCategory = event.target.value;
      renderProducts();
      return;
    }
    if (event.target.id === 'productStatusFilter') {
      admin.productStatus = event.target.value;
      renderProducts();
      return;
    }
    const toggle = event.target.closest('[data-product-active]');
    if (toggle) {
      toggleProductActive(toggle.dataset.productActive, toggle.checked);
      return;
    }
    const statusSelect = event.target.closest('[data-order-status]');
    if (statusSelect) {
      updateOrderStatus(statusSelect.dataset.orderStatus, statusSelect.value);
    }
  });

  /* Actions dans la modale */
  document.addEventListener('click', (event) => {
    const close = event.target.closest('[data-close-admin-modal]');
    if (close) { closeModal(); return; }
    const removeOrder = event.target.closest('[data-delete-order]');
    if (removeOrder) { deleteOrder(removeOrder.dataset.deleteOrder); return; }
    const editOrder = event.target.closest('[data-edit-order]');
    if (editOrder) { openOrderEdit(editOrder.dataset.editOrder); return; }
    const copyPhone = event.target.closest('[data-copy-phone]');
    if (copyPhone) { copyValue(copyPhone.dataset.copyPhone).then((ok) => toast(ok ? 'Numéro copié.' : 'Copie impossible.', ok ? 'success' : 'error')); return; }
    const zimouRetry = event.target.closest('[data-zimou-retry]');
    if (zimouRetry) {
      api('/api/admin/orders/' + encodeURIComponent(zimouRetry.dataset.zimouRetry) + '/zimou', { method: 'POST' })
        .then(() => { toast('Colis Zimou créé.'); openOrderDetail(zimouRetry.dataset.zimouRetry); })
        .catch((error) => toast(error.message || 'Échec Zimou.', 'error'));
    }
  });
}

/* ------------------------------ Démarrage ------------------------------ */

bindEvents();
boot();
