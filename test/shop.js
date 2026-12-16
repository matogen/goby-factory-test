// Shop rules for the static page. Money is whole cents so totals stay exact.

export const CART_KEY = 'goby-shop-cart';
export const ORDERS_KEY = 'goby-shop-orders';
export const DELIVERY_CENTS = 6000;
export const FREE_DELIVERY_FROM_CENTS = 50000;
export const PROMO_CODE = 'GOBY10';

export const PRODUCTS = [
  { id: 'mug', name: 'Mug', description: 'A ceramic mug with the Goby mark.', priceCents: 14900, category: 'Drinkware' },
  { id: 't-shirt', name: 'T-shirt', description: 'A soft cotton t-shirt in charcoal.', priceCents: 29900, category: 'Clothing' },
  { id: 'hoodie', name: 'Hoodie', description: 'A warm hoodie for cooler days.', priceCents: 54900, category: 'Clothing' },
  { id: 'cap', name: 'Cap', description: 'A cotton cap with a small mark.', priceCents: 19900, category: 'Clothing' },
  { id: 'notebook', name: 'Notebook', description: 'A lined notebook for notes and lists.', priceCents: 8900, category: 'Stationery' },
  { id: 'sticker-pack', name: 'Sticker pack', description: 'A pack of eight vinyl stickers.', priceCents: 4900, category: 'Accessories' },
  { id: 'tote-bag', name: 'Tote bag', description: 'A sturdy canvas tote for everyday use.', priceCents: 17900, category: 'Accessories' },
  { id: 'water-bottle', name: 'Water bottle', description: 'A steel bottle that keeps drinks cold.', priceCents: 22900, category: 'Drinkware' },
];

const BY_ID = new Map(PRODUCTS.map((product) => [product.id, product]));

export function productById(id) {
  return BY_ID.get(id) || null;
}

export function formatMoney(cents) {
  const value = Number.isFinite(cents) ? Math.trunc(cents) : 0;
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}R ${grouped}.${frac}`;
}

export function initials(name) {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase())
    .join('');
}

export function filterProducts(products, { query = '', category = 'All', sort = 'name' } = {}) {
  const needle = String(query).trim().toLowerCase();
  const matched = products.filter((product) => {
    const categoryOk = !category || category === 'All' || product.category === category;
    const nameOk = !needle || product.name.toLowerCase().includes(needle);
    return categoryOk && nameOk;
  });
  const sorted = [...matched];
  if (sort === 'price-asc') sorted.sort((a, b) => a.priceCents - b.priceCents || a.name.localeCompare(b.name));
  else if (sort === 'price-desc') sorted.sort((a, b) => b.priceCents - a.priceCents || a.name.localeCompare(b.name));
  else sorted.sort((a, b) => a.name.localeCompare(b.name));
  return sorted;
}

export function addToCart(cart, id) {
  if (!productById(id)) return Array.isArray(cart) ? cart.map((line) => ({ ...line })) : [];
  const next = Array.isArray(cart) ? cart.map((line) => ({ ...line })) : [];
  const line = next.find((item) => item.id === id);
  if (line) line.qty += 1;
  else next.push({ id, qty: 1 });
  return next;
}

export function changeQty(cart, id, qty) {
  const amount = Math.max(1, Math.trunc(Number(qty) || 1));
  return (cart || []).map((line) => (line.id === id ? { ...line, qty: amount } : { ...line }));
}

export function removeLine(cart, id) {
  return (cart || []).filter((line) => line.id !== id).map((line) => ({ ...line }));
}

export function cartCount(cart) {
  return (cart || []).reduce((sum, line) => sum + (Number(line.qty) || 0), 0);
}

export function quote(cart, promo = '') {
  const lines = [];
  let subtotalCents = 0;
  for (const line of cart || []) {
    const product = productById(line.id);
    if (!product) continue;
    const qty = Math.max(0, Math.trunc(Number(line.qty) || 0));
    const lineCents = product.priceCents * qty;
    subtotalCents += lineCents;
    lines.push({ id: product.id, name: product.name, qty, priceCents: product.priceCents, lineCents });
  }
  const code = String(promo ?? '').trim().toUpperCase();
  let promoError = '';
  let promoApplied = false;
  let discountCents = 0;
  if (code && code !== PROMO_CODE) promoError = 'That code is not valid';
  if (code === PROMO_CODE) {
    promoApplied = true;
    discountCents = Math.round(subtotalCents * 10 / 100);
  }
  const deliveryCents = subtotalCents >= FREE_DELIVERY_FROM_CENTS ? 0 : (subtotalCents > 0 ? DELIVERY_CENTS : 0);
  const totalCents = subtotalCents - discountCents + deliveryCents;
  return { lines, subtotalCents, discountCents, deliveryCents, totalCents, promoError, promoApplied };
}

function digits(value) {
  return String(value ?? '').replace(/[\s-]/g, '');
}

export function fieldErrors(fields) {
  const errors = {};
  if (!String(fields.name ?? '').trim()) errors.name = 'Enter your full name';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(fields.email ?? '').trim())) errors.email = 'Enter a valid email address';
  const phone = digits(fields.cellphone);
  if (!/^0\d{9}$/.test(phone)) errors.cellphone = 'Enter a 10-digit number starting with 0';
  if (!String(fields.street ?? '').trim()) errors.street = 'Enter your street address';
  if (!String(fields.suburb ?? '').trim()) errors.suburb = 'Enter your suburb';
  if (!String(fields.city ?? '').trim()) errors.city = 'Enter your city';
  if (!/^\d{4}$/.test(String(fields.postal ?? '').trim())) errors.postal = 'Enter a 4-digit postal code';
  return { ...errors, ok: Object.keys(errors).length === 0 };
}

function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function dateTimeKey(date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${dateKey(date)} ${hours}:${minutes}`;
}

function nextNumber(orders) {
  const highest = (orders || []).reduce((max, order) => {
    const match = String(order.number || '').match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `ORD-${String(highest + 1).padStart(4, '0')}`;
}

export function placeOrder({ cart, orders, fields, now = new Date() }) {
  const errors = fieldErrors(fields);
  const priced = quote(cart, fields.promo);
  if (!errors.ok || priced.promoError || priced.lines.length === 0) {
    return { ok: false, errors, quote: priced, cart, orders: orders || [], order: null, confirmation: '' };
  }
  const order = {
    number: nextNumber(orders),
    date: dateKey(now),
    name: String(fields.name).trim(),
    email: String(fields.email).trim(),
    cellphone: digits(fields.cellphone),
    street: String(fields.street).trim(),
    suburb: String(fields.suburb).trim(),
    city: String(fields.city).trim(),
    postal: String(fields.postal).trim(),
    items: priced.lines.map((line) => ({ id: line.id, name: line.name, qty: line.qty, lineCents: line.lineCents })),
    subtotalCents: priced.subtotalCents,
    discountCents: priced.discountCents,
    deliveryCents: priced.deliveryCents,
    totalCents: priced.totalCents,
    status: 'New',
    statusChangedAt: dateTimeKey(now),
  };
  return {
    ok: true,
    errors,
    quote: priced,
    cart: [],
    orders: [order, ...(orders || [])],
    order,
    confirmation: `We will email you at ${order.email}`,
  };
}

const NEXT_STATUS = { New: 'Packed', Packed: 'Sent', Sent: 'Sent' };

export function nextStatus(orders, number, now = new Date()) {
  return (orders || []).map((order) => {
    if (order.number !== number) return { ...order };
    const status = NEXT_STATUS[order.status] || order.status;
    const changed = status !== order.status;
    return { ...order, status, statusChangedAt: changed ? dateTimeKey(now) : (order.statusChangedAt || dateTimeKey(now)) };
  });
}

export function ordersSummary(orders) {
  const list = orders || [];
  const salesCents = list.reduce((sum, order) => sum + order.totalCents, 0);
  const count = list.length;
  return {
    count,
    salesCents,
    averageCents: count === 0 ? 0 : Math.round(salesCents / count),
  };
}

function csvCell(value) {
  const text = String(value ?? '');
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function toCsv(orders) {
  const rows = ['order,date,name,email,cellphone,items,total,status'];
  for (const order of orders || []) {
    const items = (order.items || []).map((item) => `${item.name} x ${item.qty}`).join('; ');
    rows.push([
      order.number,
      order.date,
      order.name,
      order.email,
      order.cellphone,
      items,
      formatMoney(order.totalCents),
      order.status,
    ].map(csvCell).join(','));
  }
  return rows.join('\n');
}

export function readJson(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(storage, key, value) {
  storage.setItem(key, JSON.stringify(value));
}
