// Shop rules for the static page. Money is whole cents so totals stay exact.

export const CART_KEY = 'goby-shop-cart';
export const WISHLIST_KEY = 'goby-shop-wishlist';
export const STOCK_KEY = 'goby-shop-stock';
export const DEFAULT_STOCK = 12;
export const RATINGS_KEY = 'goby-shop-ratings';
export const ORDERS_KEY = 'goby-shop-orders';
export const POINTS_KEY = 'goby-shop-points';
export const VOUCHERS_KEY = 'goby-shop-vouchers';
export const DELIVERY_CENTS = 6000;
export const FREE_DELIVERY_FROM_CENTS = 75000;
export const PROVINCES = [
  'Eastern Cape',
  'Free State',
  'Gauteng',
  'KwaZulu-Natal',
  'Limpopo',
  'Mpumalanga',
  'Northern Cape',
  'North West',
  'Western Cape',
];
const DELIVERY_BY_PROVINCE = {
  Gauteng: 6000,
  'North West': 6000,
  'Western Cape': 8500,
  'KwaZulu-Natal': 8500,
  'Free State': 8500,
};
export const PROMO_CODE = 'GOBY10';
export const CENTS_PER_POINT_EARN = 1000;
export const CENTS_PER_POINT_SPEND = 50;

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

export const VOUCHER_PRODUCTS = [
  { id: 'voucher-100', name: 'Gift voucher R 100.00', description: 'A gift voucher for R 100.00. No VAT is charged.', priceCents: 10000, category: 'Vouchers', voucher: true },
  { id: 'voucher-250', name: 'Gift voucher R 250.00', description: 'A gift voucher for R 250.00. No VAT is charged.', priceCents: 25000, category: 'Vouchers', voucher: true },
  { id: 'voucher-500', name: 'Gift voucher R 500.00', description: 'A gift voucher for R 500.00. No VAT is charged.', priceCents: 50000, category: 'Vouchers', voucher: true },
];

const BY_ID = new Map([...PRODUCTS, ...VOUCHER_PRODUCTS].map((product) => [product.id, product]));
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function productById(id) {
  return BY_ID.get(id) || null;
}

export function stockFor(stock, productId) {
  if (!productById(productId)) return 0;
  if (stock && Object.prototype.hasOwnProperty.call(stock, productId)) {
    const n = Math.trunc(Number(stock[productId]));
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return DEFAULT_STOCK;
}

function stockObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

export function loadStock(storage) {
  const stored = stockObject(readJson(storage, STOCK_KEY, {}));
  const alias = stockObject(readJson(storage, 'stocks', {}));
  const merged = { ...stored, ...alias };
  const next = { ...merged };
  for (const product of [...PRODUCTS, ...VOUCHER_PRODUCTS]) {
    if (!Object.prototype.hasOwnProperty.call(next, product.id)) {
      next[product.id] = DEFAULT_STOCK;
    }
  }
  writeJson(storage, STOCK_KEY, next);
  return next;
}

export function stockStatus(quantity) {
  const n = Math.max(0, Math.trunc(Number(quantity) || 0));
  if (n <= 0) return { label: 'Sold out', soldOut: true };
  if (n <= 3) return { label: `Only ${n} left`, soldOut: false };
  return { label: 'In stock', soldOut: false };
}

export const STOCK_MIN = 0;
export const STOCK_MAX = 999;

export function clampStock(quantity) {
  const n = Math.trunc(Number(quantity));
  if (!Number.isFinite(n)) return STOCK_MIN;
  return Math.min(STOCK_MAX, Math.max(STOCK_MIN, n));
}

export function isLowStock(quantity) {
  return clampStock(quantity) <= 3;
}

export function setStock(stock, productId, quantity) {
  const next = { ...(stock && typeof stock === 'object' ? stock : {}) };
  if (!productById(productId)) return next;
  next[productId] = clampStock(quantity);
  return next;
}

export function changeStock(stock, productId, delta) {
  const step = Math.trunc(Number(delta));
  const amount = Number.isFinite(step) ? step : 0;
  return setStock(stock, productId, stockFor(stock, productId) + amount);
}

export function stockCsv(stock, products = [...PRODUCTS, ...VOUCHER_PRODUCTS]) {
  const rows = ['product,stock'];
  for (const product of products) {
    rows.push([product.name, stockFor(stock, product.id)].map(csvCell).join(','));
  }
  return rows.join('\n');
}



export function setRating(ratings, productId, stars) {
  const next = ratings && typeof ratings === 'object' ? { ...ratings } : {};
  const n = Math.trunc(Number(stars));
  if (!productById(productId) || n < 1 || n > 5) return next;
  next[productId] = n;
  return next;
}

export function ratingFor(ratings, productId) {
  const n = Math.trunc(Number(ratings?.[productId]));
  return n >= 1 && n <= 5 ? n : null;
}

export function ratingSummary(ratings, productId) {
  const mine = ratingFor(ratings, productId);
  if (!mine) return { average: null, count: 0, mine: null, text: 'No ratings yet' };
  const count = 1;
  const average = mine;
  const label = count === 1 ? '1 rating' : `${count} ratings`;
  return { average, count, mine, text: `${average.toFixed(1)} (${label})` };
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

export function filterProducts(products, { query = '', category = 'All', sort = 'name', ratingOf } = {}) {
  const needle = String(query).trim().toLowerCase();
  const matched = products.filter((product) => {
    const categoryOk = !category || category === 'All' || product.category === category;
    const nameOk = !needle || product.name.toLowerCase().includes(needle);
    return categoryOk && nameOk;
  });
  const sorted = [...matched];
  sorted.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'price-asc') sorted.sort((a, b) => a.priceCents - b.priceCents || a.name.localeCompare(b.name));
  else if (sort === 'price-desc') sorted.sort((a, b) => b.priceCents - a.priceCents || a.name.localeCompare(b.name));
  else if (sort === 'rating') {
    sorted.sort((a, b) => {
      const av = typeof ratingOf === 'function' ? ratingOf(a.id) : null;
      const bv = typeof ratingOf === 'function' ? ratingOf(b.id) : null;
      const aHas = typeof av === 'number' && Number.isFinite(av);
      const bHas = typeof bv === 'number' && Number.isFinite(bv);
      if (aHas && !bHas) return -1;
      if (!aHas && bHas) return 1;
      if (!aHas && !bHas) return 0;
      if (bv !== av) return bv - av;
      return 0;
    });
  }
  return sorted;
}

export function stockMessage(name, left) {
  return `Only ${Math.max(0, Math.trunc(Number(left) || 0))} left of ${name}`;
}

export function stockProblems(cart, stock) {
  const problems = [];
  for (const line of cart || []) {
    const product = productById(line.id);
    if (!product) continue;
    const qty = Math.max(0, Math.trunc(Number(line.qty) || 0));
    const left = stockFor(stock, line.id);
    if (qty > left) problems.push({ id: line.id, name: product.name, left, message: stockMessage(product.name, left) });
  }
  return problems;
}

export function deductStock(stock, cart) {
  const next = { ...(stock && typeof stock === 'object' ? stock : {}) };
  for (const line of cart || []) {
    if (!productById(line.id)) continue;
    const qty = Math.max(0, Math.trunc(Number(line.qty) || 0));
    next[line.id] = stockFor(next, line.id) - qty;
  }
  return next;
}

export function addToCart(cart, id, stock) {
  if (!productById(id)) return Array.isArray(cart) ? cart.map((line) => ({ ...line })) : [];
  const next = Array.isArray(cart) ? cart.map((line) => ({ ...line })) : [];
  const left = stock === undefined ? Infinity : stockFor(stock, id);
  if (left <= 0) return next;
  const line = next.find((item) => item.id === id);
  if (line) {
    if (line.qty >= left) return next;
    line.qty += 1;
  } else next.push({ id, qty: 1 });
  return next;
}

export function changeQty(cart, id, qty, stock) {
  const left = stock === undefined ? Infinity : stockFor(stock, id);
  if (stock !== undefined && left <= 0) return removeLine(cart, id);
  const amount = Math.min(Math.max(1, Math.trunc(Number(qty) || 1)), left);
  return (cart || []).map((line) => (line.id === id ? { ...line, qty: amount } : { ...line }));
}

export function removeLine(cart, id) {
  return (cart || []).filter((line) => line.id !== id).map((line) => ({ ...line }));
}

export function cartCount(cart) {
  return (cart || []).reduce((sum, line) => sum + (Number(line.qty) || 0), 0);
}

export function isOnWishlist(list, id) {
  return (Array.isArray(list) ? list : []).includes(id);
}

export function toggleWishlist(list, id) {
  const next = Array.isArray(list) ? [...list] : [];
  if (!productById(id)) return next;
  const index = next.indexOf(id);
  if (index >= 0) next.splice(index, 1);
  else next.push(id);
  return next;
}

export function wishlistItems(list) {
  const ids = Array.isArray(list) ? list : [];
  return ids.map((id) => productById(id)).filter(Boolean);
}

export function wishlistCount(list) {
  return wishlistItems(list).length;
}

export function removeFromWishlist(list, id) {
  return (Array.isArray(list) ? list : []).filter((item) => item !== id);
}

export function wishlistNavText(count) {
  const n = Math.max(0, Math.trunc(Number(count) || 0));
  return `Wish list (${n})`;
}

export function productCountText(count) {
  const n = Math.max(0, Math.trunc(Number(count) || 0));
  return n === 1 ? '1 product' : `${n} products`;
}

function rangeAmount(cents) {
  const value = Math.trunc(Number(cents) || 0);
  const abs = Math.abs(value);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  const amount = frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, '0')}`;
  return `${value < 0 ? '-' : ''}R${amount}`;
}

export function priceRangeText(products) {
  const list = Array.isArray(products) ? products.filter((product) => product && Number.isFinite(product.priceCents)) : [];
  if (list.length === 0) return '';
  const cents = list.map((product) => product.priceCents);
  return `from ${rangeAmount(Math.min(...cents))} to ${rangeAmount(Math.max(...cents))}`;
}

export function listedProductsText(products) {
  const list = Array.isArray(products) ? products : [];
  const count = productCountText(list.length);
  const range = priceRangeText(list);
  return range ? `${count} ${range}` : count;
}

export function clearedFilters() {
  return { query: '', category: 'All', sort: 'name' };
}

export function addAllWishlistToBasket(list, cart, stock) {
  const ids = Array.isArray(list) ? list : [];
  let nextCart = Array.isArray(cart) ? cart.map((line) => ({ ...line })) : [];
  const remaining = [];
  let added = 0;
  let stayed = 0;
  for (const id of ids) {
    if (!productById(id)) {
      remaining.push(id);
      continue;
    }
    if (stockFor(stock, id) <= 0) {
      remaining.push(id);
      stayed += 1;
      continue;
    }
    const before = cartCount(nextCart);
    nextCart = addToCart(nextCart, id, stock);
    if (cartCount(nextCart) > before) added += 1;
    else remaining.push(id);
  }
  return { cart: nextCart, list: remaining, added, stayed };
}

export function addAllMessage(added, stayed) {
  const n = Math.max(0, Math.trunc(Number(added) || 0));
  const left = Math.max(0, Math.trunc(Number(stayed) || 0));
  const stay = left === 1
    ? '1 is sold out and stayed on your list'
    : `${left} are sold out and stayed on your list`;
  return `${n} added, ${stay}`;
}

export function roundHalfUp(amount, numerator, denominator) {
  const product = Math.trunc(amount) * numerator;
  return Math.floor((product + Math.floor(denominator / 2)) / denominator);
}

export function bulkPercentForQty(qty) {
  const count = Math.max(0, Math.trunc(Number(qty) || 0));
  if (count >= 10) return 10;
  if (count >= 5) return 5;
  return 0;
}

export function bulkDiscountForLine(lineCents, qty) {
  const bulkPercent = bulkPercentForQty(qty);
  const amount = Math.max(0, Math.trunc(Number(lineCents) || 0));
  const bulkDiscountCents = bulkPercent ? roundHalfUp(amount, bulkPercent, 100) : 0;
  return { bulkPercent, bulkDiscountCents };
}

export function bulkDiscountText(percent, cents) {
  return `Bulk discount ${percent}%: ${formatMoney(-Math.abs(Math.trunc(Number(cents) || 0)))}`;
}

export function payableAfterBulk(province, moneyGoodsCents, bulkDiscountCents, hasGoods) {
  const bulk = Math.max(0, Math.trunc(Number(bulkDiscountCents) || 0));
  const moneyGoods = Math.max(0, Math.trunc(Number(moneyGoodsCents) || 0) - bulk);
  const delivery = deliveryFor(province, moneyGoods, Boolean(hasGoods));
  return {
    moneyGoodsCents: moneyGoods,
    province: delivery.province,
    deliveryCents: delivery.deliveryCents,
    freeDelivery: delivery.freeDelivery,
    freeDeliveryShortfallCents: delivery.freeDeliveryShortfallCents,
    vatCents: roundHalfUp(moneyGoods, 15, 115),
    totalCents: moneyGoods + delivery.deliveryCents,
    pointsEarned: pointsFromMoneyGoods(moneyGoods),
  };
}

export function maxSpendablePoints(goodsCents) {
  const goods = Math.max(0, Math.trunc(Number(goodsCents) || 0));
  return Math.floor(goods / (CENTS_PER_POINT_SPEND * 2));
}

export function pointsFromMoneyGoods(moneyGoodsCents) {
  const money = Math.max(0, Math.trunc(Number(moneyGoodsCents) || 0));
  return Math.floor(money / CENTS_PER_POINT_EARN);
}

export function normalizeProvince(province) {
  const name = String(province ?? '').trim();
  return PROVINCES.includes(name) ? name : '';
}

export function deliveryFor(province, amountCents, hasGoods) {
  const name = normalizeProvince(province);
  const amount = Math.max(0, Math.trunc(Number(amountCents) || 0));
  if (!hasGoods) {
    return { deliveryCents: 0, province: name, freeDelivery: false, freeDeliveryShortfallCents: 0 };
  }
  if (amount >= FREE_DELIVERY_FROM_CENTS) {
    return { deliveryCents: 0, province: name, freeDelivery: true, freeDeliveryShortfallCents: 0 };
  }
  const rate = name ? (DELIVERY_BY_PROVINCE[name] ?? 11000) : DELIVERY_CENTS;
  return {
    deliveryCents: rate,
    province: name,
    freeDelivery: false,
    freeDeliveryShortfallCents: FREE_DELIVERY_FROM_CENTS - amount,
  };
}

export function freeDeliveryPrompt(cents) {
  const abs = Math.max(0, Math.trunc(Number(cents) || 0));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `Add R${grouped}.${frac} more for free delivery`;
}

export function priceBreakdown({ subtotalCents = 0, itemCount = 0, promo = '', spendPoints = 0, pointsBalance = Infinity, province = '' } = {}) {
  const subtotal = Math.max(0, Math.trunc(Number(subtotalCents) || 0));
  const count = Math.max(0, Math.trunc(Number(itemCount) || 0));
  const code = String(promo ?? '').trim().toUpperCase();
  let promoError = '';
  let promoApplied = false;
  if (code && code !== PROMO_CODE) promoError = 'That code is not valid';
  const volumePercent = count >= 10 ? 10 : (count >= 5 ? 5 : 0);
  const volumeDiscountCents = volumePercent ? roundHalfUp(subtotal, volumePercent, 100) : 0;
  const afterVolume = subtotal - volumeDiscountCents;
  let promoDiscountCents = 0;
  if (code === PROMO_CODE) {
    promoApplied = true;
    promoDiscountCents = roundHalfUp(afterVolume, 10, 100);
  }
  const discountCents = volumeDiscountCents + promoDiscountCents;
  const goodsCents = subtotal - discountCents;
  const cap = maxSpendablePoints(goodsCents);
  const requested = Math.max(0, Math.trunc(Number(spendPoints) || 0));
  const balance = Number.isFinite(pointsBalance) ? Math.max(0, Math.trunc(Number(pointsBalance) || 0)) : Infinity;
  let pointsError = '';
  let pointsSpent = 0;
  if (requested > 0) {
    if (Number.isFinite(balance) && requested > balance) {
      pointsError = 'You do not have that many points';
    } else if (requested > cap) {
      pointsError = `You can spend at most ${cap} points on this order`;
    } else {
      pointsSpent = requested;
    }
  }
  const pointsDiscountCents = pointsSpent * CENTS_PER_POINT_SPEND;
  const moneyGoodsCents = goodsCents - pointsDiscountCents;
  const delivery = deliveryFor(province, moneyGoodsCents, goodsCents > 0);
  const vatCents = roundHalfUp(moneyGoodsCents, 15, 115);
  const totalCents = moneyGoodsCents + delivery.deliveryCents;
  const pointsEarned = pointsFromMoneyGoods(moneyGoodsCents);
  return {
    subtotalCents: subtotal,
    itemCount: count,
    volumePercent,
    volumeDiscountCents,
    promoDiscountCents,
    discountCents,
    goodsCents,
    moneyGoodsCents,
    province: delivery.province,
    deliveryCents: delivery.deliveryCents,
    freeDelivery: delivery.freeDelivery,
    freeDeliveryShortfallCents: delivery.freeDeliveryShortfallCents,
    vatCents,
    totalCents,
    promoError,
    promoApplied,
    pointsSpent,
    pointsDiscountCents,
    pointsEarned,
    pointsError,
  };
}

export function totalsText(priced, { pointsBalance } = {}) {
  const rows = [`Subtotal ${formatMoney(priced.subtotalCents)}`];
  if (priced.volumeDiscountCents > 0) {
    rows.push(`Volume discount ${priced.volumePercent}% ${formatMoney(priced.volumeDiscountCents)}`);
  }
  if (priced.promoDiscountCents > 0) {
    rows.push(`Promo code ${formatMoney(priced.promoDiscountCents)}`);
  }
  if (priced.pointsDiscountCents > 0) {
    rows.push(`Points ${formatMoney(priced.pointsDiscountCents)}`);
  }
  if (priced.freeDelivery) {
    rows.push('Delivery: Free');
  } else {
    const place = priced.province ? ` ${priced.province}` : '';
    rows.push(`Delivery${place} ${formatMoney(priced.deliveryCents)}`);
    if (priced.freeDeliveryShortfallCents > 0) {
      rows.push(freeDeliveryPrompt(priced.freeDeliveryShortfallCents));
    }
  }
  if (priced.voucherAppliedCents > 0) {
    rows.push(`Voucher ${priced.voucherCode} off ${formatMoney(priced.voucherAppliedCents)}`);
  }
  rows.push(`Total ${formatMoney(priced.totalCents)}`);
  if (priced.voucherAppliedCents > 0 && priced.voucherRemainingCents != null) {
    rows.push(`Voucher remaining ${formatMoney(priced.voucherRemainingCents)}`);
  }
  for (const issued of priced.issuedVouchers || []) {
    rows.push(`Gift voucher ${issued.code} remaining ${formatMoney(issued.remainingCents)}`);
  }
  if (priced.pointsEarned > 0) {
    rows.push(`Points earned ${priced.pointsEarned}`);
  }
  if (Number.isFinite(pointsBalance)) {
    rows.push(`Your points ${Math.max(0, Math.trunc(Number(pointsBalance) || 0))}`);
  }
  rows.push(`Includes VAT ${formatMoney(priced.vatCents)}`);
  return rows;
}

export function normalizeVoucherCode(code) {
  return String(code ?? '').trim().toUpperCase();
}

export function makeVoucherCode(random = Math.random) {
  const block = () => Array.from({ length: 4 }, () => CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)]).join('');
  return `GV-${block()}-${block()}`;
}

function voucherCoverCents(code, vouchers) {
  const key = normalizeVoucherCode(code);
  if (!key) return 0;
  const found = (vouchers || []).find((item) => item.code === key);
  if (!found) return 0;
  return Math.max(0, Math.trunc(Number(found.remainingCents) || 0));
}

export function applyVoucher(totalCents, code, vouchers) {
  const key = normalizeVoucherCode(code);
  if (!key) {
    return { voucherError: '', voucherCode: '', voucherAppliedCents: 0, voucherRemainingCents: null };
  }
  const found = (vouchers || []).find((item) => item.code === key);
  if (!found) {
    return { voucherError: 'That voucher code is not valid', voucherCode: key, voucherAppliedCents: 0, voucherRemainingCents: null };
  }
  const balance = Math.max(0, Math.trunc(Number(found.remainingCents) || 0));
  if (balance <= 0) {
    return { voucherError: 'That voucher has no value left', voucherCode: key, voucherAppliedCents: 0, voucherRemainingCents: 0 };
  }
  const due = Math.max(0, Math.trunc(Number(totalCents) || 0));
  const applied = Math.min(balance, due);
  return { voucherError: '', voucherCode: key, voucherAppliedCents: applied, voucherRemainingCents: balance - applied };
}

function issueVoucherCodes(lines, existing, random) {
  const next = (existing || []).map((item) => ({ ...item }));
  const issued = [];
  for (const line of lines) {
    if (!line.voucher) continue;
    for (let i = 0; i < line.qty; i += 1) {
      let code = makeVoucherCode(random);
      let guard = 0;
      while (next.some((item) => item.code === code) && guard < 30) {
        code = makeVoucherCode(random);
        guard += 1;
      }
      const created = { code, remainingCents: line.priceCents, initialCents: line.priceCents };
      next.push(created);
      issued.push(created);
    }
  }
  return { vouchers: next, issued };
}

export function quote(cart, promo = '', spendPoints = 0, pointsBalance = Infinity, voucherCode = '', vouchers = [], province = '') {
  const lines = [];
  let goodsCents = 0;
  let goodsCount = 0;
  let voucherPurchaseCents = 0;
  for (const line of cart || []) {
    const product = productById(line.id);
    if (!product) continue;
    const qty = Math.max(0, Math.trunc(Number(line.qty) || 0));
    const lineCents = product.priceCents * qty;
    const isVoucher = Boolean(product.voucher);
    const bulk = isVoucher ? { bulkPercent: 0, bulkDiscountCents: 0 } : bulkDiscountForLine(lineCents, qty);
    lines.push({ id: product.id, name: product.name, qty, priceCents: product.priceCents, lineCents, voucher: isVoucher, ...bulk });
    if (isVoucher) voucherPurchaseCents += lineCents;
    else {
      goodsCents += lineCents;
      goodsCount += qty;
    }
  }
  const priced = priceBreakdown({ subtotalCents: goodsCents, itemCount: goodsCount, promo, spendPoints, pointsBalance, province });
  const bulkDiscountCents = lines.reduce((sum, line) => sum + line.bulkDiscountCents, 0);
  const afterBulk = bulkDiscountCents
    ? payableAfterBulk(priced.province, priced.moneyGoodsCents, bulkDiscountCents, priced.goodsCents > 0)
    : {
      moneyGoodsCents: priced.moneyGoodsCents,
      province: priced.province,
      deliveryCents: priced.deliveryCents,
      vatCents: priced.vatCents,
      totalCents: priced.totalCents,
      pointsEarned: priced.pointsEarned,
    };
  const cover = voucherCoverCents(voucherCode, vouchers);
  const qualifying = Math.max(0, afterBulk.moneyGoodsCents - Math.min(afterBulk.moneyGoodsCents, cover));
  const delivery = deliveryFor(afterBulk.province, qualifying, priced.goodsCents > 0);
  const beforeVoucher = afterBulk.moneyGoodsCents + delivery.deliveryCents + voucherPurchaseCents;
  const voucher = applyVoucher(beforeVoucher, voucherCode, vouchers);
  return {
    lines,
    ...priced,
    ...afterBulk,
    province: delivery.province,
    deliveryCents: delivery.deliveryCents,
    freeDelivery: delivery.freeDelivery,
    freeDeliveryShortfallCents: delivery.freeDeliveryShortfallCents,
    bulkDiscountCents,
    subtotalCents: goodsCents + voucherPurchaseCents,
    voucherPurchaseCents,
    ...voucher,
    totalCents: beforeVoucher - voucher.voucherAppliedCents,
  };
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
  if (!normalizeProvince(fields.province)) errors.province = 'Choose a province';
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

export function placeOrder({ cart, orders, fields, pointsBalance = 0, vouchers = [], stock, now = new Date(), random = Math.random }) {
  const errors = fieldErrors(fields);
  const balance = Math.max(0, Math.trunc(Number(pointsBalance) || 0));
  const held = (vouchers || []).map((item) => ({ ...item }));
  const priced = quote(cart, fields.promo, fields.points, balance, fields.voucher, held, fields.province);
  const checkingStock = stock !== undefined;
  const shortages = checkingStock ? stockProblems(cart, stock) : [];
  const keptStock = checkingStock ? { ...stock } : stock;
  if (!errors.ok || priced.promoError || priced.pointsError || priced.voucherError || priced.lines.length === 0 || shortages.length > 0) {
    return { ok: false, errors, quote: priced, cart, orders: orders || [], order: null, confirmation: '', pointsBalance: balance, vouchers: held, stock: keptStock, shortages };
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
    province: normalizeProvince(fields.province),
    items: priced.lines.map((line) => ({ id: line.id, name: line.name, qty: line.qty, lineCents: line.lineCents, bulkPercent: line.bulkPercent, bulkDiscountCents: line.bulkDiscountCents })),
    bulkDiscountCents: priced.bulkDiscountCents,
    subtotalCents: priced.subtotalCents,
    volumePercent: priced.volumePercent,
    volumeDiscountCents: priced.volumeDiscountCents,
    promoDiscountCents: priced.promoDiscountCents,
    discountCents: priced.discountCents,
    goodsCents: priced.goodsCents,
    deliveryCents: priced.deliveryCents,
    freeDelivery: priced.freeDelivery,
    freeDeliveryShortfallCents: priced.freeDeliveryShortfallCents,
    vatCents: priced.vatCents,
    totalCents: priced.totalCents,
    pointsSpent: priced.pointsSpent,
    pointsDiscountCents: priced.pointsDiscountCents,
    pointsEarned: priced.pointsEarned,
    pointsBalance: balance - priced.pointsSpent + priced.pointsEarned,
    voucherCode: priced.voucherCode,
    voucherAppliedCents: priced.voucherAppliedCents,
    voucherRemainingCents: priced.voucherRemainingCents,
    status: 'New',
    statusChangedAt: dateTimeKey(now),
  };
  let nextVouchers = held.map((item) => (
    item.code === priced.voucherCode ? { ...item, remainingCents: priced.voucherRemainingCents } : item
  ));
  const issued = issueVoucherCodes(priced.lines, nextVouchers, random);
  nextVouchers = issued.vouchers;
  order.issuedVouchers = issued.issued;
  return {
    ok: true,
    errors,
    quote: priced,
    cart: [],
    orders: [order, ...(orders || [])],
    order,
    confirmation: `We will email you at ${order.email}`,
    pointsBalance: order.pointsBalance,
    vouchers: nextVouchers,
    issuedVouchers: issued.issued,
    stock: checkingStock ? deductStock(stock, cart) : stock,
    shortages: [],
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
  const rows = ['order,date,name,email,cellphone,province,items,total,status,discount,vat'];
  for (const order of orders || []) {
    const items = (order.items || []).map((item) => `${item.name} x ${item.qty}`).join('; ');
    rows.push([
      order.number,
      order.date,
      order.name,
      order.email,
      order.cellphone,
      order.province || '',
      items,
      formatMoney(order.totalCents),
      order.status,
      formatMoney(order.discountCents),
      formatMoney(order.vatCents),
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

export function shouldShowBackToTop(pageHeight, screenHeight) {
  return Number(pageHeight) > Number(screenHeight);
}
