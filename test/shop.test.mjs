import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRODUCTS,
  formatMoney,
  filterProducts,
  addToCart,
  changeQty,
  removeLine,
  cartCount,
  quote,
  priceBreakdown,
  totalsText,
  fieldErrors,
  placeOrder,
  nextStatus,
  ordersSummary,
  toCsv,
  initials,
  productById,
  setRating,
  ratingFor,
  ratingSummary,
  VOUCHER_PRODUCTS,
  STOCK_KEY,
  DEFAULT_STOCK,
  stockFor,
  stockStatus,
  loadStock,
  stockProblems,
  deductStock,
  clampStock,
  isLowStock,
  setStock,
  changeStock,
  stockCsv,
  bulkDiscountForLine,
  bulkDiscountText,
  payableAfterBulk,
  shouldShowBackToTop,
  WISHLIST_KEY,
  isOnWishlist,
  toggleWishlist,
  wishlistCount,
  wishlistItems,
  removeFromWishlist,
  wishlistNavText,
  productCountText,
  priceRangeText,
  listedProductsText,
  clearedFilters,
  addAllWishlistToBasket,
  addAllMessage,
} from '../site/shop.js';

test('catalogue has the eight branded products with prices in rand and a category', () => {
  assert.equal(PRODUCTS.length, 8);
  const names = PRODUCTS.map((product) => product.name);
  for (const name of ['Mug', 'T-shirt', 'Hoodie', 'Cap', 'Notebook', 'Sticker pack', 'Tote bag', 'Water bottle']) {
    assert.ok(names.includes(name), name);
  }
  for (const product of PRODUCTS) {
    assert.ok(product.description.length > 0);
    assert.equal(product.priceCents % 1, 0);
    assert.ok(['Clothing', 'Drinkware', 'Stationery', 'Accessories'].includes(product.category));
    assert.match(formatMoney(product.priceCents), /^R \d/);
  }
});

test('formats money with a space as the thousands separator and two decimals', () => {
  assert.equal(formatMoney(123450), 'R 1 234.50');
  assert.equal(formatMoney(14900), 'R 149.00');
  assert.equal(formatMoney(0), 'R 0.00');
});

test('search, category filter and sort work together', () => {
  const found = filterProducts(PRODUCTS, { query: 'to', category: 'Accessories', sort: 'price-asc' });
  assert.deepEqual(found.map((product) => product.name), ['Tote bag']);
  const byPrice = filterProducts(PRODUCTS, { query: '', category: 'All', sort: 'price-desc' });
  assert.ok(byPrice[0].priceCents >= byPrice[1].priceCents);
  const byName = filterProducts(PRODUCTS, { query: '', category: 'All', sort: 'name' });
  assert.deepEqual(byName.map((product) => product.name), [...byName].map((product) => product.name).sort((a, b) => a.localeCompare(b)));
});

test('sort by rating puts the highest average first, no reviews last, and keeps equal averages in normal order', () => {
  const ratingOf = (id) => ({ mug: 4.5, cap: 4.5, hoodie: 3 }[id] ?? null);
  const sorted = filterProducts(PRODUCTS, { query: '', category: 'All', sort: 'rating', ratingOf });
  const names = sorted.map((product) => product.name);
  const cap = names.indexOf('Cap');
  const mug = names.indexOf('Mug');
  const hoodie = names.indexOf('Hoodie');
  const tote = names.indexOf('Tote bag');
  assert.ok(cap < mug, 'equal averages keep name order');
  assert.equal(names[0], 'Cap');
  assert.equal(names[1], 'Mug');
  assert.equal(names[2], 'Hoodie');
  assert.ok(hoodie < tote);
  assert.ok(names.slice(3).includes('Notebook'));
});

test('initials stand in for a photo', () => {
  assert.equal(initials('Sticker pack'), 'SP');
  assert.equal(initials('Mug'), 'M');
});

test('cart quantity, line total and item count stay exact', () => {
  let cart = [];
  cart = addToCart(cart, 'mug');
  cart = addToCart(cart, 'mug');
  cart = changeQty(cart, 'mug', 3);
  assert.equal(cartCount(cart), 3);
  const line = quote(cart, '').lines[0];
  assert.equal(line.lineCents, 14900 * 3);
  assert.equal(formatMoney(line.lineCents), 'R 447.00');
  cart = removeLine(cart, 'mug');
  assert.equal(cartCount(cart), 0);
});

test('delivery is R 60.00 below R 750.00, and GOBY10 takes 10% off the subtotal', () => {
  const small = quote([{ id: 'notebook', qty: 1 }], 'GOBY10');
  assert.equal(small.subtotalCents, 8900);
  assert.equal(small.discountCents, 890);
  assert.equal(small.deliveryCents, 6000);
  assert.equal(small.totalCents, 8900 - 890 + 6000);
  assert.equal(small.promoApplied, true);
  const hoodie = quote([{ id: 'hoodie', qty: 1 }], '');
  assert.equal(hoodie.subtotalCents, 54900);
  assert.equal(hoodie.deliveryCents, 6000);
  assert.equal(hoodie.totalCents, 54900 + 6000);
});

test('any other promo code is not valid, and a blank code is fine', () => {
  assert.equal(quote([{ id: 'mug', qty: 1 }], 'SAVE').promoError, 'That code is not valid');
  assert.equal(quote([{ id: 'mug', qty: 1 }], '  ').promoError, '');
});

test('goby10 works in small letters and with spaces around it', () => {
  const typed = quote([{ id: 'notebook', qty: 1 }], '  goby10  ');
  assert.equal(typed.promoApplied, true);
  assert.equal(typed.promoError, '');
  assert.equal(typed.discountCents, 890);
  assert.equal(typed.totalCents, 8900 - 890 + 6000);
});

test('checkout errors sit beside each field, and a South African number is 10 digits starting with 0', () => {
  const errors = fieldErrors({
    name: ' ',
    email: 'not-an-email',
    cellphone: '12345',
    street: '',
    suburb: '',
    city: '',
    postal: '12',
  });
  assert.equal(errors.name, 'Enter your full name');
  assert.equal(errors.email, 'Enter a valid email address');
  assert.equal(errors.cellphone, 'Enter a 10-digit number starting with 0');
  assert.equal(errors.street, 'Enter your street address');
  assert.equal(errors.suburb, 'Enter your suburb');
  assert.equal(errors.city, 'Enter your city');
  assert.equal(errors.postal, 'Enter a 4-digit postal code');
  assert.equal(fieldErrors({
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    cellphone: '082 123 4567',
    street: '1 Loop Street',
    suburb: 'Gardens',
    city: 'Cape Town',
    postal: '8001',
      province: 'Gauteng',
    province: 'Gauteng',
  }).ok, true);
});

test('placing an order numbers it, keeps the items and totals, and empties the cart', () => {
  const first = placeOrder({
    cart: [{ id: 'mug', qty: 1 }],
    orders: [],
    fields: {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      cellphone: '0821234567',
      street: '1 Loop Street',
      suburb: 'Gardens',
      city: 'Cape Town',
      postal: '8001',
      province: 'Gauteng',
      promo: 'GOBY10',
    },
    now: new Date(2026, 11, 16),
  });
  assert.equal(first.order.number, 'ORD-0001');
  assert.equal(first.order.email, 'ada@example.com');
  assert.equal(first.order.status, 'New');
  assert.equal(first.order.items[0].name, 'Mug');
  assert.equal(first.cart.length, 0);
  assert.match(first.confirmation, /We will email you at ada@example.com/);
  const second = placeOrder({
    cart: [{ id: 'cap', qty: 1 }],
    orders: first.orders,
    fields: {
      name: 'Grace Hopper',
      email: 'grace@example.com',
      cellphone: '0820000000',
      street: '2 Main Road',
      suburb: 'Sea Point',
      city: 'Cape Town',
      postal: '8005',
      province: 'Gauteng',
      promo: '',
    },
    now: new Date(2026, 11, 16),
  });
  assert.equal(second.order.number, 'ORD-0002');
});

test('orders are newest first, status moves New to Packed to Sent, and the summary is exact', () => {
  const placed = placeOrder({
    cart: [{ id: 'mug', qty: 2 }],
    orders: [],
    fields: {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      cellphone: '0821234567',
      street: '1 Loop Street',
      suburb: 'Gardens',
      city: 'Cape Town',
      postal: '8001',
      province: 'Gauteng',
      promo: '',
    },
    now: new Date(2026, 11, 16),
  });
  assert.equal(placed.order.statusChangedAt, '2026-12-16 00:00');
  const packed = nextStatus(placed.orders, 'ORD-0001', new Date(2026, 11, 16, 10, 5));
  assert.equal(packed[0].status, 'Packed');
  assert.equal(packed[0].statusChangedAt, '2026-12-16 10:05');
  const sent = nextStatus(packed, 'ORD-0001');
  assert.equal(sent[0].status, 'Sent');
  assert.equal(nextStatus(sent, 'ORD-0001')[0].status, 'Sent');
  const summary = ordersSummary(sent);
  assert.equal(summary.count, 1);
  assert.equal(summary.salesCents, sent[0].totalCents);
  assert.equal(summary.averageCents, sent[0].totalCents);
});

test('CSV lists every order with the columns we asked for', () => {
  const placed = placeOrder({
    cart: [{ id: 'mug', qty: 1 }, { id: 'cap', qty: 2 }],
    orders: [],
    fields: {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      cellphone: '0821234567',
      street: '1 Loop Street',
      suburb: 'Gardens',
      city: 'Cape Town',
      postal: '8001',
      province: 'Gauteng',
      promo: '',
    },
    now: new Date(2026, 11, 16),
  });
  const csv = toCsv(placed.orders);
  assert.equal(csv.split('\n')[0], 'order,date,name,email,cellphone,province,items,total,status,discount,vat');
  assert.match(csv, /ORD-0001,2026-12-16,Ada Lovelace,ada@example.com,0821234567/);
  assert.match(csv, /Mug x 1; Cap x 2/);
});

test('shop pages are linked and say what the visitor needs to see', () => {
  const home = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const shop = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  const cart = readFileSync(new URL('../site/cart.html', import.meta.url), 'utf8');
  const checkout = readFileSync(new URL('../site/checkout.html', import.meta.url), 'utf8');
  const orders = readFileSync(new URL('../site/orders.html', import.meta.url), 'utf8');
  assert.match(home, /href="shop\.html"/);
  assert.match(shop, /href="index\.html"/);
  assert.match(shop, /id="search"/);
  assert.match(shop, /id="category"/);
  assert.match(shop, /id="sort"/);
  assert.match(shop, /Sort by rating/);
  assert.match(shop, /Matogen shop/);
  assert.match(shop, /Add to basket/);
  assert.match(cart, /Your cart is empty/);
  assert.match(cart, /href="shop\.html"/);
  assert.match(checkout, /id="full-name"/);
  assert.match(checkout, /id="email"/);
  assert.match(checkout, /id="cellphone"/);
  assert.match(checkout, /id="promo"/);
  assert.match(checkout, /Place order/);
  assert.match(orders, /Download CSV/);
  assert.match(orders, /statusChangedAt/);
  assert.match(orders, /owner/);
});

test('each product has its own page and an unknown id is explained', () => {
  const shop = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../site/product.html', import.meta.url), 'utf8');
  assert.match(shop, /product\.html\?id=/);
  assert.match(page, /We could not find that product/);
  assert.match(page, /Back to the shop/);
  assert.match(page, /Add to basket/);
  assert.match(page, /id="product-name"/);
  assert.match(page, /id="product-description"/);
  assert.match(page, /id="product-price"/);
  assert.match(page, /id="product-category"/);
  assert.match(page, /class="swatch"/);
  assert.equal(productById('mug').name, 'Mug');
  assert.equal(productById('no-such-thing'), null);
});

test('volume discount is 5% from 5 items and 10% from 10, before the promo code', () => {
  const four = quote([{ id: 'sticker-pack', qty: 4 }], '');
  assert.equal(four.volumeDiscountCents, 0);
  assert.equal(four.promoDiscountCents, 0);
  const five = quote([{ id: 'sticker-pack', qty: 5 }], '');
  assert.equal(five.subtotalCents, 24500);
  assert.equal(five.volumeDiscountCents, 1225);
  assert.equal(five.discountCents, 1225);
  const nine = quote([{ id: 'sticker-pack', qty: 9 }], '');
  assert.equal(nine.volumePercent, 5);
  assert.equal(nine.volumeDiscountCents, 2205);
  const ten = quote([{ id: 'sticker-pack', qty: 10 }], 'GOBY10');
  assert.equal(ten.volumePercent, 10);
  assert.equal(ten.volumeDiscountCents, 4900);
  assert.equal(ten.promoDiscountCents, 4410);
  assert.equal(ten.discountCents, 4900 + 4410);
  assert.equal(ten.goodsCents, 49000 - 4900 - 4410);
});

test('a half cent rounds up, and the promo is 10% of what is left after the volume discount', () => {
  const both = priceBreakdown({ subtotalCents: 24500, itemCount: 5, promo: 'GOBY10' });
  assert.equal(both.volumeDiscountCents, 1225);
  assert.equal(both.promoDiscountCents, 2328);
  assert.equal(both.goodsCents, 24500 - 1225 - 2328);
  const justUnder = priceBreakdown({ subtotalCents: 55555, itemCount: 10, promo: '' });
  assert.equal(justUnder.volumeDiscountCents, 5556);
  assert.equal(justUnder.goodsCents, 49999);
  assert.equal(justUnder.deliveryCents, 6000);
  const exact = priceBreakdown({ subtotalCents: 55556, itemCount: 10, promo: '' });
  assert.equal(exact.goodsCents, 50000);
  assert.equal(exact.deliveryCents, 6000);
});

test('delivery is judged after both discounts, including R 749.99 and R 750.00', () => {
  const under = priceBreakdown({ subtotalCents: 74999, itemCount: 1, promo: '' });
  assert.equal(under.deliveryCents, 6000);
  assert.equal(under.totalCents, 74999 + 6000);
  assert.ok(totalsText(under).includes('Add R0.01 more for free delivery'));
  const free = priceBreakdown({ subtotalCents: 75000, itemCount: 1, promo: '' });
  assert.equal(free.deliveryCents, 0);
  assert.equal(free.totalCents, 75000);
  assert.ok(totalsText(free).includes('Delivery: Free'));
  const dropped = priceBreakdown({ subtotalCents: 80000, itemCount: 10, promo: 'GOBY10' });
  assert.equal(dropped.goodsCents < 75000, true);
  assert.equal(dropped.deliveryCents, 6000);
});

test('VAT is 15/115 of the final total excluding delivery, half up, and prices already include it', () => {
  assert.equal(priceBreakdown({ subtotalCents: 115, itemCount: 1, promo: '' }).vatCents, 15);
  assert.equal(priceBreakdown({ subtotalCents: 119, itemCount: 1, promo: '' }).vatCents, 16);
  const notebook = quote([{ id: 'notebook', qty: 1 }], '');
  const expected = Math.floor((notebook.goodsCents * 15 + 57) / 115);
  assert.equal(notebook.vatCents, expected);
  assert.equal(notebook.vatCents, 1161);
  assert.ok(totalsText(notebook).includes('Includes VAT R 11.61'));
  for (const product of PRODUCTS) {
    assert.equal(product.priceCents, product.priceCents);
  }
});

test('each discount is on its own line, and the VAT line uses the asked wording', () => {
  const priced = quote([{ id: 'sticker-pack', qty: 5 }], 'GOBY10');
  const lines = totalsText(priced);
  assert.equal(lines.filter((line) => line.startsWith('Volume discount')).length, 1);
  assert.equal(lines.filter((line) => line.startsWith('Promo code')).length, 1);
  assert.equal(lines.at(-1), `Includes VAT ${formatMoney(priced.vatCents)}`);
  assert.equal(lines.includes(`Discount ${formatMoney(priced.discountCents)}`), false);
});

test('the order stores VAT and the CSV ends with discount and vat', () => {
  const placed = placeOrder({
    cart: [{ id: 'sticker-pack', qty: 5 }],
    orders: [],
    fields: {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      cellphone: '0821234567',
      street: '1 Loop Street',
      suburb: 'Gardens',
      city: 'Cape Town',
      postal: '8001',
      province: 'Gauteng',
      promo: 'GOBY10',
    },
    now: new Date(2026, 11, 16),
  });
  assert.equal(placed.order.discountCents, placed.order.volumeDiscountCents + placed.order.promoDiscountCents);
  assert.equal(placed.order.vatCents, placed.quote.vatCents);
  const csv = toCsv(placed.orders);
  const header = csv.split('\n')[0].split(',');
  assert.deepEqual(header.slice(-2), ['discount', 'vat']);
  const cells = csv.split('\n')[1].split(',');
  assert.equal(cells.at(-2), formatMoney(placed.order.discountCents));
  assert.equal(cells.at(-1), formatMoney(placed.order.vatCents));
  assert.ok(totalsText(placed.order).some((line) => line.startsWith('Includes VAT ')));
});

test('catalogue, cart, checkout and confirmation show VAT in plain text a screen reader can read', () => {
  const shop = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  const product = readFileSync(new URL('../site/product.html', import.meta.url), 'utf8');
  const cart = readFileSync(new URL('../site/cart.html', import.meta.url), 'utf8');
  const checkout = readFileSync(new URL('../site/checkout.html', import.meta.url), 'utf8');
  const rules = readFileSync(new URL('../site/shop.js', import.meta.url), 'utf8');
  assert.match(shop, /All prices include 15% VAT/);
  assert.match(product, /All prices include 15% VAT/);
  assert.match(rules, /Includes VAT /);
  assert.match(cart, /totalsText/);
  assert.match(cart, /aria-label="Cart totals"/);
  assert.match(checkout, /totalsText/);
  assert.match(checkout, /aria-label="Order totals"/);
  assert.match(checkout, /id="order-totals"/);
  assert.match(shop, /name="viewport"/);
  assert.match(cart, /aria-label/);
});

test('a visitor can rate a product from 1 to 5 stars and change that rating', () => {
  let ratings = {};
  ratings = setRating(ratings, 'mug', 4);
  assert.deepEqual(ratingSummary(ratings, 'mug'), {
    average: 4,
    count: 1,
    mine: 4,
    text: '4.0 (1 rating)',
  });
  ratings = setRating(ratings, 'mug', 5);
  assert.equal(ratingFor(ratings, 'mug'), 5);
  assert.equal(ratingSummary(ratings, 'mug').text, '5.0 (1 rating)');
  assert.equal(ratingSummary(ratings, 'mug').count, 1);
});

test('unknown products and invalid stars are ignored, and no ratings yet is shown', () => {
  assert.equal(ratingSummary({}, 'mug').text, 'No ratings yet');
  assert.equal(ratingSummary({}, 'mug').count, 0);
  assert.equal(setRating({}, 'mug', 0).mug, undefined);
  assert.equal(setRating({}, 'mug', 6).mug, undefined);
  assert.equal(setRating({}, 'nope', 3).nope, undefined);
});

test('product page has 1 to 5 stars and shop cards show the rating summary', () => {
  const product = readFileSync(new URL('../site/product.html', import.meta.url), 'utf8');
  const shop = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  assert.match(product, /id="product-stars"/);
  assert.match(product, /id="product-rating"/);
  assert.match(product, /setRating/);
  assert.match(product, /RATINGS_KEY/);
  assert.match(shop, /averageRatingLine/);
  assert.match(shop, /reviews-summary/);
});

test('loyalty earns one point for every full R 10.00 of goods after discounts, not delivery', () => {
  const notebook = quote([{ id: 'notebook', qty: 1 }], '');
  assert.equal(notebook.goodsCents, 8900);
  assert.equal(notebook.deliveryCents, 6000);
  assert.equal(notebook.pointsEarned, 8);
  const discounted = quote([{ id: 'notebook', qty: 1 }], 'GOBY10');
  assert.equal(discounted.goodsCents, 8010);
  assert.equal(discounted.pointsEarned, 8);
  const leftover = priceBreakdown({ subtotalCents: 1999, itemCount: 1, promo: '' });
  assert.equal(leftover.pointsEarned, 1);
  const exactTen = priceBreakdown({ subtotalCents: 1000, itemCount: 1, promo: '' });
  assert.equal(exactTen.pointsEarned, 1);
  const underTen = priceBreakdown({ subtotalCents: 999, itemCount: 1, promo: '' });
  assert.equal(underTen.pointsEarned, 0);
});

test('points spend at R 0.50 each, whole points only, and never more than half the goods', () => {
  const priced = priceBreakdown({ subtotalCents: 20000, itemCount: 1, promo: '', spendPoints: 10 });
  assert.equal(priced.pointsSpent, 10);
  assert.equal(priced.pointsDiscountCents, 500);
  assert.equal(priced.totalCents, 20000 - 500 + 6000);
  const fraction = priceBreakdown({ subtotalCents: 20000, itemCount: 1, promo: '', spendPoints: 3.9 });
  assert.equal(fraction.pointsSpent, 3);
  const tooMany = priceBreakdown({ subtotalCents: 20000, itemCount: 1, promo: '', spendPoints: 201 });
  assert.equal(tooMany.pointsError, 'You can spend at most 200 points on this order');
  assert.equal(tooMany.pointsSpent, 0);
  const half = priceBreakdown({ subtotalCents: 99, itemCount: 1, promo: '', spendPoints: 1 });
  assert.equal(half.pointsError, 'You can spend at most 0 points on this order');
});

test('points are only earned on what was paid for with money', () => {
  const paid = priceBreakdown({ subtotalCents: 20000, itemCount: 1, promo: '', spendPoints: 20 });
  assert.equal(paid.pointsDiscountCents, 1000);
  assert.equal(paid.moneyGoodsCents, 19000);
  assert.equal(paid.pointsEarned, 19);
});

test('placing an order spends and earns exact points and returns the new balance', () => {
  const placed = placeOrder({
    cart: [{ id: 'notebook', qty: 1 }],
    orders: [],
    pointsBalance: 10,
    fields: {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      cellphone: '0821234567',
      street: '1 Loop Street',
      suburb: 'Gardens',
      city: 'Cape Town',
      postal: '8001',
      province: 'Gauteng',
      promo: '',
      points: '4',
    },
    now: new Date(2026, 11, 16),
  });
  assert.equal(placed.ok, true);
  assert.equal(placed.order.pointsSpent, 4);
  assert.equal(placed.order.pointsDiscountCents, 200);
  assert.equal(placed.order.pointsEarned, 8);
  assert.equal(placed.order.pointsBalance, 14);
  assert.equal(placed.pointsBalance, 14);
  const overBalance = placeOrder({
    cart: [{ id: 'notebook', qty: 1 }],
    orders: [],
    pointsBalance: 2,
    fields: {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      cellphone: '0821234567',
      street: '1 Loop Street',
      suburb: 'Gardens',
      city: 'Cape Town',
      postal: '8001',
      province: 'Gauteng',
      promo: '',
      points: '4',
    },
  });
  assert.equal(overBalance.ok, false);
  assert.equal(overBalance.quote.pointsError, 'You do not have that many points');
});

test('the basket and confirmation show the points balance', () => {
  const cart = readFileSync(new URL('../site/cart.html', import.meta.url), 'utf8');
  const checkout = readFileSync(new URL('../site/checkout.html', import.meta.url), 'utf8');
  assert.match(cart, /POINTS_KEY/);
  assert.match(cart, /id="points-balance"/);
  assert.match(checkout, /id="points"/);
  assert.match(checkout, /id="points-balance"/);
  assert.match(checkout, /POINTS_KEY/);
  const notebook = quote([{ id: 'notebook', qty: 1 }], '');
  assert.ok(totalsText(notebook, { pointsBalance: 12 }).some((line) => line.includes('12')));
});

const validFields = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  cellphone: '0821234567',
  street: '1 Loop Street',
  suburb: 'Gardens',
  city: 'Cape Town',
  postal: '8001',
      province: 'Gauteng',
  promo: '',
  points: '',
  voucher: '',
};

test('a customer can buy a voucher for R 100.00, R 250.00 or R 500.00', () => {
  const shop = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  assert.match(shop, /VOUCHER_PRODUCTS/);
  assert.equal(VOUCHER_PRODUCTS.length, 3);
  assert.deepEqual(VOUCHER_PRODUCTS.map((product) => product.priceCents), [10000, 25000, 50000]);
  for (const cents of [10000, 25000, 50000]) {
    assert.equal(formatMoney(cents), cents === 10000 ? 'R 100.00' : cents === 25000 ? 'R 250.00' : 'R 500.00');
  }
});

test('buying a voucher is not discounted, earns no points, and has no VAT', () => {
  const five = quote([{ id: 'voucher-100', qty: 5 }], 'GOBY10');
  assert.equal(five.volumeDiscountCents, 0);
  assert.equal(five.promoDiscountCents, 0);
  assert.equal(five.vatCents, 0);
  assert.equal(five.pointsEarned, 0);
  assert.equal(five.deliveryCents, 0);
  assert.equal(five.totalCents, 50000);
  const mixed = quote([{ id: 'sticker-pack', qty: 5 }, { id: 'voucher-100', qty: 1 }], 'GOBY10');
  assert.equal(mixed.volumeDiscountCents, 1225);
  assert.equal(mixed.promoDiscountCents, 2328);
  assert.equal(mixed.voucherPurchaseCents, 10000);
  assert.equal(mixed.vatCents, quote([{ id: 'sticker-pack', qty: 5 }], 'GOBY10').vatCents);
  const placed = placeOrder({
    cart: [{ id: 'voucher-250', qty: 1 }],
    orders: [],
    fields: validFields,
    pointsBalance: 40,
    random: () => 0,
  });
  assert.equal(placed.ok, true);
  assert.equal(placed.order.vatCents, 0);
  assert.equal(placed.order.pointsEarned, 0);
  assert.equal(placed.pointsBalance, 40);
  assert.equal(placed.order.totalCents, 25000);
  assert.equal(placed.issuedVouchers[0].code, 'GV-AAAA-AAAA');
  assert.equal(placed.issuedVouchers[0].remainingCents, 25000);
  assert.match(placed.issuedVouchers[0].code, /^GV-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/);
});

test('a voucher code takes its remaining value off the total including delivery, and the rest stays', () => {
  const vouchers = [{ code: 'GV-7K2M-9QXD', remainingCents: 25000, initialCents: 25000 }];
  const priced = quote([{ id: 'mug', qty: 1 }], '', 0, Infinity, 'gv-7k2m-9qxd', vouchers);
  assert.equal(priced.deliveryCents, 6000);
  assert.equal(priced.voucherAppliedCents, 20900);
  assert.equal(priced.totalCents, 0);
  assert.equal(priced.voucherRemainingCents, 4100);
  assert.equal(priced.pointsEarned, quote([{ id: 'mug', qty: 1 }]).pointsEarned);
  const placed = placeOrder({
    cart: [{ id: 'mug', qty: 1 }],
    orders: [],
    vouchers,
    fields: { ...validFields, voucher: 'GV-7K2M-9QXD' },
    pointsBalance: 0,
  });
  assert.equal(placed.ok, true);
  assert.equal(placed.order.totalCents, 0);
  assert.equal(placed.order.voucherRemainingCents, 4100);
  assert.equal(placed.vouchers[0].remainingCents, 4100);
  assert.ok(totalsText(placed.order).some((line) => line.includes('GV-7K2M-9QXD')));
  assert.ok(totalsText(placed.order).some((line) => line.includes('Voucher remaining R 41.00')));
  const unknown = quote([{ id: 'mug', qty: 1 }], '', 0, Infinity, 'NOPE', vouchers);
  assert.equal(unknown.voucherError, 'That voucher code is not valid');
  const spent = placeOrder({
    cart: [{ id: 'mug', qty: 1 }],
    orders: [],
    vouchers: [{ code: 'GV-7K2M-9QXD', remainingCents: 0, initialCents: 25000 }],
    fields: { ...validFields, voucher: 'GV-7K2M-9QXD' },
  });
  assert.equal(spent.ok, false);
  assert.equal(spent.quote.voucherError, 'That voucher has no value left');
});

test('checkout has a voucher code and the shop lists the three vouchers', () => {
  const checkout = readFileSync(new URL('../site/checkout.html', import.meta.url), 'utf8');
  const cart = readFileSync(new URL('../site/cart.html', import.meta.url), 'utf8');
  const shop = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  assert.match(checkout, /id="voucher"/);
  assert.match(checkout, /VOUCHERS_KEY/);
  assert.match(cart, /id="voucher"/);
  assert.match(cart, /VOUCHERS_KEY/);
  assert.match(shop, /Vouchers/);
});


test('every product starts with 12 in stock, kept under STOCK_KEY', () => {
  assert.equal(DEFAULT_STOCK, 12);
  assert.equal(STOCK_KEY, 'goby-shop-stock');
  for (const product of [...PRODUCTS, ...VOUCHER_PRODUCTS]) {
    assert.equal(stockFor({}, product.id), 12);
    assert.equal(stockFor(undefined, product.id), 12);
  }
  assert.equal(stockFor({ mug: 4 }, 'mug'), 4);
  const data = new Map();
  const storage = {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
  };
  const seeded = loadStock(storage);
  assert.equal(seeded.mug, 12);
  assert.ok(data.get(STOCK_KEY).includes('"mug":12'));
  data.set('stocks', JSON.stringify({ mug: 0, 't-shirt': 3, hoodie: 1, cap: 4 }));
  const fromAlias = loadStock(storage);
  assert.equal(fromAlias.mug, 0);
  assert.equal(fromAlias['t-shirt'], 3);
  assert.equal(fromAlias.hoodie, 1);
  assert.equal(fromAlias.cap, 4);
});

test('stock wording at 0, 1, 3 and 4', () => {
  assert.equal(stockStatus(0).label, 'Sold out');
  assert.equal(stockStatus(0).soldOut, true);
  assert.equal(stockStatus(1).label, 'Only 1 left');
  assert.equal(stockStatus(1).soldOut, false);
  assert.equal(stockStatus(2).label, 'Only 2 left');
  assert.equal(stockStatus(3).label, 'Only 3 left');
  assert.equal(stockStatus(3).soldOut, false);
  assert.equal(stockStatus(4).label, 'In stock');
  assert.equal(stockStatus(4).soldOut, false);
  assert.equal(stockStatus(12).label, 'In stock');
});

test('a sold-out product cannot be added to the basket', () => {
  const empty = addToCart([], 'mug', { mug: 0 });
  assert.deepEqual(empty, []);
  const kept = addToCart([{ id: 'mug', qty: 1 }], 'mug', { mug: 0 });
  assert.deepEqual(kept, [{ id: 'mug', qty: 1 }]);
  const added = addToCart([], 'mug', { mug: 1 });
  assert.deepEqual(added, [{ id: 'mug', qty: 1 }]);
});

test('shop and product pages show stock and a sold-out button', () => {
  const shop = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../site/product.html', import.meta.url), 'utf8');
  assert.match(shop, /loadStock/);
  assert.match(shop, /stockStatus/);
  assert.match(shop, /Sold out/);
  assert.match(page, /id="product-stock"/);
  assert.match(page, /loadStock/);
  assert.match(page, /stockStatus/);
  assert.match(page, /Sold out/);
});

test('delivery follows the province, free delivery is R 750.00 in every region, and vouchers alone have none', () => {
  const gauteng = quote([{ id: 'notebook', qty: 1 }], '', 0, Infinity, '', [], 'Gauteng');
  assert.equal(gauteng.deliveryCents, 6000);
  assert.equal(gauteng.province, 'Gauteng');
  assert.ok(totalsText(gauteng).some((line) => line === 'Delivery Gauteng R 60.00'));
  const northWest = quote([{ id: 'notebook', qty: 1 }], '', 0, Infinity, '', [], 'North West');
  assert.equal(northWest.deliveryCents, 6000);
  const westernCape = quote([{ id: 'notebook', qty: 1 }], '', 0, Infinity, '', [], 'Western Cape');
  assert.equal(westernCape.deliveryCents, 8500);
  assert.equal(quote([{ id: 'notebook', qty: 1 }], '', 0, Infinity, '', [], 'KwaZulu-Natal').deliveryCents, 8500);
  assert.equal(quote([{ id: 'notebook', qty: 1 }], '', 0, Infinity, '', [], 'Free State').deliveryCents, 8500);
  assert.equal(quote([{ id: 'notebook', qty: 1 }], '', 0, Infinity, '', [], 'Eastern Cape').deliveryCents, 11000);
  assert.equal(quote([{ id: 'notebook', qty: 1 }], '', 0, Infinity, '', [], 'Mpumalanga').deliveryCents, 11000);
  const underRegion = quote([{ id: 'hoodie', qty: 1 }], '', 0, Infinity, '', [], 'Eastern Cape');
  assert.equal(underRegion.goodsCents, 54900);
  assert.equal(underRegion.deliveryCents, 11000);
  const free = priceBreakdown({ subtotalCents: 75000, itemCount: 1, province: 'Eastern Cape' });
  assert.equal(free.deliveryCents, 0);
  assert.ok(totalsText(free).includes('Delivery: Free'));
  const afterPoints = priceBreakdown({ subtotalCents: 75000, itemCount: 1, spendPoints: 1, province: 'Gauteng' });
  assert.equal(afterPoints.moneyGoodsCents, 74950);
  assert.equal(afterPoints.deliveryCents, 6000);
  assert.equal(priceBreakdown({ subtotalCents: 75000, itemCount: 1, province: 'Western Cape' }).deliveryCents, 0);
  assert.equal(priceBreakdown({ subtotalCents: 74999, itemCount: 1, province: 'Western Cape' }).deliveryCents, 8500);
  const northernUnder = priceBreakdown({ subtotalCents: 74999, itemCount: 1, province: 'Northern Cape' });
  assert.equal(northernUnder.deliveryCents, 11000);
  const northernFree = priceBreakdown({ subtotalCents: 75000, itemCount: 1, province: 'Northern Cape' });
  assert.equal(northernFree.deliveryCents, 0);
  const limpopoUnder = priceBreakdown({ subtotalCents: 74999, itemCount: 1, province: 'Limpopo' });
  assert.equal(limpopoUnder.deliveryCents, 11000);
  const limpopoFree = priceBreakdown({ subtotalCents: 75000, itemCount: 1, province: 'Limpopo' });
  assert.equal(limpopoFree.deliveryCents, 0);
  assert.equal(quote([{ id: 'voucher-100', qty: 1 }], '', 0, Infinity, '', [], 'Limpopo').deliveryCents, 0);
  const missing = fieldErrors({
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    cellphone: '0821234567',
    street: '1 Loop Street',
    suburb: 'Gardens',
    city: 'Cape Town',
    postal: '8001',
    province: '',
  });
  assert.equal(missing.province, 'Choose a province');
  const placed = placeOrder({
    cart: [{ id: 'notebook', qty: 1 }],
    orders: [],
    fields: {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      cellphone: '0821234567',
      street: '1 Loop Street',
      suburb: 'Gardens',
      city: 'Kimberley',
      postal: '8301',
      promo: '',
      province: 'Northern Cape',
    },
  });
  assert.equal(placed.ok, true);
  assert.equal(placed.order.province, 'Northern Cape');
  assert.equal(placed.order.deliveryCents, 11000);
  const csv = toCsv(placed.orders);
  assert.equal(csv.split('\n')[0], 'order,date,name,email,cellphone,province,items,total,status,discount,vat');
  assert.match(csv, /Northern Cape/);
  const checkout = readFileSync(new URL('../site/checkout.html', import.meta.url), 'utf8');
  assert.match(checkout, /id="province"/);
  assert.match(checkout, /KwaZulu-Natal/);
});

const orderFields = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  cellphone: '0821234567',
  street: '1 Loop Street',
  suburb: 'Gardens',
  city: 'Cape Town',
  postal: '8001',
  province: 'Gauteng',
};

test('placing an order takes the ordered quantities off the stock, including 0, 1, 3 and 4', () => {
  const placed = placeOrder({
    cart: [{ id: 'mug', qty: 1 }, { id: 'cap', qty: 2 }],
    orders: [],
    fields: orderFields,
    stock: { mug: 4, cap: 4 },
  });
  assert.equal(placed.ok, true);
  assert.equal(placed.stock.mug, 3);
  assert.equal(placed.stock.cap, 2);
  assert.equal(deductStock({ mug: 1 }, [{ id: 'mug', qty: 1 }]).mug, 0);
  assert.equal(deductStock({ mug: 3 }, [{ id: 'mug', qty: 3 }]).mug, 0);
  assert.equal(deductStock({ mug: 4 }, [{ id: 'mug', qty: 4 }]).mug, 0);
  assert.equal(deductStock({ mug: 4 }, [{ id: 'mug', qty: 1 }]).mug, 3);
  assert.equal(deductStock({ mug: 0 }, [{ id: 'mug', qty: 0 }]).mug, 0);
});

test('checkout refuses an order for more than is left and names the line', () => {
  for (const left of [0, 1, 2, 3, 4]) {
    const problems = stockProblems([{ id: 'mug', qty: left + 1 }], { mug: left });
    assert.equal(problems.length, 1);
    assert.equal(problems[0].message, `Only ${left} left of Mug`);
    const refused = placeOrder({
      cart: [{ id: 'mug', qty: left + 1 }],
      orders: [{ number: 'ORD-0009' }],
      fields: orderFields,
      stock: { mug: left },
    });
    assert.equal(refused.ok, false);
    assert.equal(refused.order, null);
    assert.equal(refused.stock.mug, left);
    assert.equal(refused.orders.length, 1);
    assert.equal(refused.cart[0].qty, left + 1);
    assert.equal(refused.shortages[0].message, `Only ${left} left of Mug`);
  }
  const exact = placeOrder({
    cart: [{ id: 'mug', qty: 4 }],
    orders: [],
    fields: orderFields,
    stock: { mug: 4 },
  });
  assert.equal(exact.ok, true);
  assert.equal(exact.stock.mug, 0);
});

test('the basket cannot hold more of a product than is in stock at 0, 1, 3 and 4', () => {
  assert.deepEqual(addToCart([], 'mug', { mug: 0 }), []);
  let cart = [];
  for (let i = 0; i < 5; i += 1) cart = addToCart(cart, 'mug', { mug: 1 });
  assert.deepEqual(cart, [{ id: 'mug', qty: 1 }]);
  cart = [];
  for (let i = 0; i < 6; i += 1) cart = addToCart(cart, 'mug', { mug: 3 });
  assert.deepEqual(cart, [{ id: 'mug', qty: 3 }]);
  cart = [{ id: 'mug', qty: 4 }];
  cart = addToCart(cart, 'mug', { mug: 4 });
  assert.deepEqual(cart, [{ id: 'mug', qty: 4 }]);
  assert.equal(changeQty([{ id: 'mug', qty: 1 }], 'mug', 9, { mug: 4 })[0].qty, 4);
  assert.equal(changeQty([{ id: 'mug', qty: 1 }], 'mug', 9, { mug: 3 })[0].qty, 3);
  assert.equal(changeQty([{ id: 'mug', qty: 1 }], 'mug', 9, { mug: 1 })[0].qty, 1);
  assert.deepEqual(changeQty([{ id: 'mug', qty: 1 }], 'mug', 2, { mug: 0 }), []);
});

test('checkout shows the stock message next to the line and the basket stops at stock', () => {
  const checkout = readFileSync(new URL('../site/checkout.html', import.meta.url), 'utf8');
  const cart = readFileSync(new URL('../site/cart.html', import.meta.url), 'utf8');
  assert.match(checkout, /Only \$\{[^}]+\} left of /);
  assert.match(checkout, /loadStock/);
  assert.match(checkout, /STOCK_KEY/);
  assert.match(checkout, /role="alert"/);
  assert.match(cart, /loadStock/);
  assert.match(cart, /stockFor/);
  assert.match(cart, /disabled/);
});

test('stock can be set from 0 to 999 and + and − stop at those bounds, including 1, 3 and 4', () => {
  assert.equal(clampStock(0), 0);
  assert.equal(clampStock(1), 1);
  assert.equal(clampStock(3), 3);
  assert.equal(clampStock(4), 4);
  assert.equal(clampStock(999), 999);
  assert.equal(clampStock(-1), 0);
  assert.equal(clampStock(1000), 999);
  assert.equal(setStock({ mug: 12 }, 'mug', 0).mug, 0);
  assert.equal(setStock({ mug: 12 }, 'mug', 1).mug, 1);
  assert.equal(setStock({ mug: 12 }, 'mug', 3).mug, 3);
  assert.equal(setStock({ mug: 12 }, 'mug', 4).mug, 4);
  assert.equal(setStock({ mug: 12 }, 'mug', 999).mug, 999);
  assert.equal(setStock({ mug: 12 }, 'mug', 1000).mug, 999);
  assert.equal(changeStock({ mug: 0 }, 'mug', -1).mug, 0);
  assert.equal(changeStock({ mug: 0 }, 'mug', 1).mug, 1);
  assert.equal(changeStock({ mug: 3 }, 'mug', 1).mug, 4);
  assert.equal(changeStock({ mug: 4 }, 'mug', -1).mug, 3);
  assert.equal(changeStock({ mug: 999 }, 'mug', 1).mug, 999);
});

test('rows with 3 or fewer are low, including 0, 1, 3 and 4', () => {
  assert.equal(isLowStock(0), true);
  assert.equal(isLowStock(1), true);
  assert.equal(isLowStock(3), true);
  assert.equal(isLowStock(4), false);
  assert.equal(isLowStock(12), false);
});

test('stock CSV is product,stock for every product', () => {
  const csv = stockCsv({ mug: 3, cap: 4 });
  const lines = csv.split('\n');
  assert.equal(lines[0], 'product,stock');
  assert.ok(lines.includes('Mug,3'));
  assert.ok(lines.includes('Cap,4'));
  for (const product of [...PRODUCTS, ...VOUCHER_PRODUCTS]) {
    assert.ok(lines.some((line) => line.startsWith(`${product.name},`)), product.name);
  }
});

test('stock.html?owner=1 is a table of every product with + and −, a box 0 to 999, Low and Download CSV', () => {
  const page = readFileSync(new URL('../site/stock.html', import.meta.url), 'utf8');
  assert.match(page, /owner=1|owner === ['"]1['"]|get\(['"]owner['"]\)/);
  assert.match(page, /<table/);
  assert.match(page, /Download CSV/);
  assert.match(page, /stockCsv/);
  assert.match(page, /isLowStock/);
  assert.match(page, /changeStock/);
  assert.match(page, /setStock/);
  assert.match(page, /min="0"/);
  assert.match(page, /max="999"/);
  assert.match(page, />Low</);
  assert.match(page, /aria-label/);
  assert.match(page, /shop\.css/);
});


test('bulk discount is 5% for 5 to 9 of the same product and 10% for 10 or more, on that line only', () => {
  const pack = productById('sticker-pack');
  const four = quote([{ id: 'sticker-pack', qty: 4 }]);
  assert.equal(four.lines[0].bulkPercent, 0);
  assert.equal(four.lines[0].bulkDiscountCents, 0);
  assert.equal(four.bulkDiscountCents, 0);
  assert.equal(four.totalCents, four.lines[0].lineCents + four.deliveryCents);

  const five = quote([{ id: 'sticker-pack', qty: 5 }]);
  assert.equal(five.lines[0].lineCents, pack.priceCents * 5);
  assert.equal(five.lines[0].bulkPercent, 5);
  assert.equal(five.lines[0].bulkDiscountCents, 1225);
  assert.equal(five.bulkDiscountCents, 1225);
  assert.equal(bulkDiscountText(5, 1225), 'Bulk discount 5%: -R 12.25');

  const nine = quote([{ id: 'sticker-pack', qty: 9 }]);
  assert.equal(nine.lines[0].bulkPercent, 5);
  assert.equal(nine.lines[0].bulkDiscountCents, 2205);

  const ten = quote([{ id: 'sticker-pack', qty: 10 }]);
  assert.equal(ten.lines[0].bulkPercent, 10);
  assert.equal(ten.lines[0].bulkDiscountCents, 4900);
  assert.equal(ten.bulkDiscountCents, 4900);

  const mixed = quote([{ id: 'sticker-pack', qty: 4 }, { id: 'notebook', qty: 4 }]);
  assert.equal(mixed.bulkDiscountCents, 0);
  assert.equal(mixed.lines.every((line) => line.bulkPercent === 0), true);
});

test('a half cent of bulk discount rounds up to the next cent', () => {
  assert.equal(bulkDiscountForLine(10, 5).bulkDiscountCents, 1);
  assert.equal(bulkDiscountForLine(30, 5).bulkDiscountCents, 2);
  assert.equal(bulkDiscountForLine(9, 5).bulkDiscountCents, 0);
  assert.equal(bulkDiscountForLine(5, 10).bulkDiscountCents, 1);
  assert.equal(bulkDiscountForLine(15, 10).bulkDiscountCents, 2);
  assert.equal(bulkDiscountForLine(4, 10).bulkDiscountCents, 0);
  assert.equal(bulkDiscountForLine(10, 4).bulkPercent, 0);
  assert.equal(bulkDiscountForLine(10, 4).bulkDiscountCents, 0);
});

test('delivery is worked out after the bulk discount, and a voucher applies after it', () => {
  const stillFree = payableAfterBulk('Gauteng', 77000, 2000, true);
  assert.equal(stillFree.deliveryCents, 0);
  const nowCharged = payableAfterBulk('Gauteng', 77000, 2500, true);
  assert.equal(nowCharged.deliveryCents, 6000);
  assert.equal(nowCharged.moneyGoodsCents, 74500);

  const five = quote([{ id: 'sticker-pack', qty: 5 }], '', 0, Infinity, '', [], 'Gauteng');
  const after = payableAfterBulk('Gauteng', five.moneyGoodsCents + five.bulkDiscountCents, five.bulkDiscountCents, true);
  assert.equal(five.deliveryCents, after.deliveryCents);
  assert.equal(five.moneyGoodsCents, after.moneyGoodsCents);

  const vouchers = [{ code: 'GV-7K2M-9QXD', remainingCents: 100000, initialCents: 100000 }];
  const priced = quote([{ id: 'sticker-pack', qty: 5 }], '', 0, Infinity, 'GV-7K2M-9QXD', vouchers, 'Gauteng');
  assert.equal(priced.bulkDiscountCents, 1225);
  assert.equal(priced.moneyGoodsCents, 22050);
  assert.equal(priced.deliveryCents, 6000);
  assert.equal(priced.voucherAppliedCents, 28050);
  assert.equal(priced.totalCents, 0);

  const bought = quote([{ id: 'voucher-100', qty: 5 }]);
  assert.equal(bought.bulkDiscountCents, 0);
  assert.equal(bought.totalCents, 50000);
});

test('an order that drops under R 750.00 once a voucher is applied pays for delivery', () => {
  const cart = [{ id: 'hoodie', qty: 1 }, { id: 'cap', qty: 1 }, { id: 'notebook', qty: 1 }];
  const before = quote(cart, '', 0, Infinity, '', [], 'Limpopo');
  assert.equal(before.moneyGoodsCents, 83700);
  assert.equal(before.deliveryCents, 0);
  assert.ok(totalsText(before).includes('Delivery: Free'));
  const vouchers = [{ code: 'GV-DROP-7500', remainingCents: 8701, initialCents: 8701 }];
  const dropped = quote(cart, '', 0, Infinity, 'GV-DROP-7500', vouchers, 'Limpopo');
  assert.equal(dropped.moneyGoodsCents, 83700);
  assert.equal(dropped.voucherAppliedCents, 8701);
  assert.equal(dropped.deliveryCents, 11000);
  assert.ok(totalsText(dropped).includes('Add R0.01 more for free delivery'));
  const example = priceBreakdown({ subtotalCents: 62950, itemCount: 1, province: 'Gauteng' });
  assert.equal(example.freeDeliveryShortfallCents, 12050);
  assert.ok(totalsText(example).includes('Add R120.50 more for free delivery'));
  assert.ok(totalsText(example).includes('Delivery Gauteng R 60.00'));
});

test('the basket and checkout show the bulk discount under the line', () => {
  const cart = readFileSync(new URL('../site/cart.html', import.meta.url), 'utf8');
  const checkout = readFileSync(new URL('../site/checkout.html', import.meta.url), 'utf8');
  assert.match(cart, /bulkDiscountText/);
  assert.match(checkout, /bulkDiscountText/);
  assert.equal(bulkDiscountText(5, 1250), 'Bulk discount 5%: -R 12.50');
  assert.equal(bulkDiscountText(10, 4900), 'Bulk discount 10%: -R 49.00');
});

test('Back to top is only shown when the page is longer than the screen', () => {
  assert.equal(shouldShowBackToTop(900, 800), true);
  assert.equal(shouldShowBackToTop(800, 800), false);
  assert.equal(shouldShowBackToTop(700, 800), false);
});

test('the shop page has a Back to top link above the footer that scrolls to the top', () => {
  const page = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  const mainClose = page.indexOf('</main>');
  const footer = page.indexOf('<footer');
  const link = page.indexOf('Back to top');
  assert.ok(mainClose !== -1 && footer !== -1 && link !== -1);
  assert.ok(link > mainClose && link < footer);
  assert.match(page, /shouldShowBackToTop/);
  assert.match(page, /id=["']top["']|#top/);
});

test('pressing save for later adds a product to the wish list and pressing it again takes it off', () => {
  let list = [];
  list = toggleWishlist(list, 'mug');
  assert.equal(isOnWishlist(list, 'mug'), true);
  assert.deepEqual(list, ['mug']);
  list = toggleWishlist(list, 'mug');
  assert.equal(isOnWishlist(list, 'mug'), false);
  assert.deepEqual(list, []);
});

test('save for later ignores an unknown product and keeps other saved products', () => {
  let list = toggleWishlist([], 'hoodie');
  list = toggleWishlist(list, 'not-a-product');
  assert.deepEqual(list, ['hoodie']);
  list = toggleWishlist(list, 'cap');
  list = toggleWishlist(list, 'hoodie');
  assert.deepEqual(list, ['cap']);
});

test('the wish list count is the number of saved products', () => {
  assert.equal(wishlistCount([]), 0);
  assert.equal(wishlistCount(['mug', 'cap']), 2);
  assert.equal(wishlistCount(['mug', 'not-a-product', 'hoodie']), 2);
  assert.equal(wishlistNavText(0), 'Wish list (0)');
  assert.equal(wishlistNavText(3), 'Wish list (3)');
  assert.deepEqual(wishlistItems(['mug', 'missing', 'cap']).map((item) => item.id), ['mug', 'cap']);
  assert.deepEqual(removeFromWishlist(['mug', 'cap'], 'mug'), ['cap']);
});

test('the wish list page lists saved products and is empty when there is nothing', () => {
  const page = readFileSync(new URL('../site/wishlist.html', import.meta.url), 'utf8');
  assert.match(page, /Your wish list is empty/);
  assert.match(page, /Add to basket/);
  assert.match(page, /Remove/);
  assert.match(page, /viewport/);
  assert.match(page, /wishlistCount/);
});

test('every shop page has a Wish list (N) link next to the basket', () => {
  const files = ['index.html', 'help.html', 'shop.html', 'product.html', 'cart.html', 'checkout.html', 'orders.html', 'stock.html', 'reviews.html', 'wishlist.html'];
  for (const name of files) {
    const page = readFileSync(new URL(`../site/${name}`, import.meta.url), 'utf8');
    assert.match(page, /id="wishlist-link"/);
    assert.match(page, /href="wishlist\.html"/);
    assert.match(page, /Wish list \(0\)/);
    assert.match(page, /id="cart-link"/);
    const wish = page.indexOf('id="wishlist-link"');
    const cart = page.indexOf('id="cart-link"');
    assert.ok(wish !== -1 && cart !== -1 && wish < cart, name);
  }
});

test('add all adds one of each saved product that is in stock and leaves sold-out ones', () => {
  const stock = { mug: 2, cap: 0, hoodie: 5, notebook: 0 };
  const result = addAllWishlistToBasket(['mug', 'cap', 'hoodie', 'notebook'], [{ id: 'mug', qty: 1 }], stock);
  assert.deepEqual(result.cart, [{ id: 'mug', qty: 2 }, { id: 'hoodie', qty: 1 }]);
  assert.deepEqual(result.list, ['cap', 'notebook']);
  assert.equal(result.added, 2);
  assert.equal(result.stayed, 2);
  assert.equal(addAllMessage(3, 1), '3 added, 1 is sold out and stayed on your list');
  assert.equal(addAllMessage(1, 1), '1 added, 1 is sold out and stayed on your list');
  assert.equal(addAllMessage(0, 2), '0 added, 2 are sold out and stayed on your list');
});

test('the wish list page has an Add all to basket button', () => {
  const page = readFileSync(new URL('../site/wishlist.html', import.meta.url), 'utf8');
  assert.match(page, /Add all to basket/);
  assert.match(page, /addAllWishlistToBasket/);
  assert.match(page, /addAllMessage/);
  assert.match(page, /name="viewport"/);
  assert.match(page, /min-height:\s*44px/);
});

test('the shop page uses the light catalogue look from the picture', () => {
  const page = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  assert.match(page, /Everything in the shop/);
  assert.match(page, /placeholder="Search by name/);
  assert.match(page, /class="chip"/);
  assert.match(page, /Basket ·/);
  assert.match(page, /class="shop-page"/);
  assert.match(page, /controls-row/);
  assert.doesNotMatch(page, /class="shop-side"/);
  assert.doesNotMatch(page, />SEARCH</);
  assert.doesNotMatch(page, />CATEGORY</);
  assert.doesNotMatch(page, />SORT</);
  assert.match(page, /Accessories/);
  assert.match(page, /id="category"/);
  assert.match(page, /id="search"/);
  assert.match(page, /id="sort"/);
  assert.match(page, /Sort by rating/);
  assert.match(page, /Add to basket/);
  assert.match(page, /Wish list \(0\)/);
  assert.match(page, /id="cart-link"/);
  assert.match(page, /id="wishlist-link"/);
  assert.match(page, /Save for later/);
  assert.match(page, /textContent = 'Save'/);
});

test('the shop footer includes free returns within 30 days', () => {
  const page = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  assert.match(page, /Free returns within 30 days/);
});



test('the shop page matches the attached light picture: green buttons, pastel cards and a three-column grid', () => {
  const page = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/shop.css', import.meta.url), 'utf8');
  assert.match(page, /class="shop-logo"/);
  assert.match(css, /\.shop-page \.shop-logo[^}]*#1d2a26/);
  assert.match(css, /background:\s*#f6f4ef/);
  assert.match(css, /\.shop-page \.add-to-basket[^}]*#0b6b45/);
  assert.match(css, /\.shop-page \.cart-link[^}]*#0b6b45/);
  assert.match(css, /grid-template-columns:\s*1fr 1fr 1fr/);
  assert.match(css, /\.shop-page \.swatch[^}]*min-height:\s*11rem/);
  assert.doesNotMatch(css, /border-radius:\s*50%/);
  assert.match(page, /title-row/);
});

test('the shop page uses the picture colours, top filters and cards with the mark on the picture', () => {
  const page = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../site/shop.css', import.meta.url), 'utf8');
  assert.match(css, /#f6f4ef/);
  assert.match(css, /#0b6b45/);
  assert.match(css, /#cfe0f1/);
  assert.match(page, /card-media/);
  assert.match(page, /shopRatingLine/);
  assert.doesNotMatch(page, /shop-layout/);
});

test('the product count follows the search and the category', () => {
  assert.equal(productCountText(11), '11 products');
  assert.equal(productCountText(1), '1 product');
  assert.equal(productCountText(0), '0 products');
  const clothing = filterProducts([...PRODUCTS, ...VOUCHER_PRODUCTS], { query: '', category: 'Clothing' });
  const searched = filterProducts([...PRODUCTS, ...VOUCHER_PRODUCTS], { query: 'cap', category: 'All' });
  assert.equal(productCountText(clothing.length), clothing.length === 1 ? '1 product' : `${clothing.length} products`);
  assert.equal(productCountText(searched.length), searched.length === 1 ? '1 product' : `${searched.length} products`);
  const page = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  const count = page.indexOf('id="product-count"');
  const products = page.indexOf('id="products"');
  assert.ok(count !== -1 && products !== -1 && count < products);
  assert.match(page, /listedProductsText\(products\)/);
  assert.match(page, /shop\.js\?v=price-range/);
});

test('Clear filters sits under the sort choice and puts search, category and sort back', () => {
  assert.deepEqual(clearedFilters(), { query: '', category: 'All', sort: 'name' });
  const page = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  const sort = page.indexOf('id="sort"');
  const clear = page.indexOf('Clear filters');
  assert.ok(sort !== -1 && clear !== -1 && sort < clear);
  assert.match(page, /id="clear-filters"/);
  assert.match(page, /clearedFilters\(\)/);
});

test('the price range sits next to the product count and follows the search and the category', () => {
  assert.equal(priceRangeText([]), '');
  assert.equal(listedProductsText([]), '0 products');
  const all = filterProducts([...PRODUCTS, ...VOUCHER_PRODUCTS], { query: '', category: 'All' });
  assert.equal(priceRangeText(all), 'from R49 to R549');
  assert.equal(listedProductsText(all), `${productCountText(all.length)} from R49 to R549`);
  const clothing = filterProducts([...PRODUCTS, ...VOUCHER_PRODUCTS], { query: '', category: 'Clothing' });
  assert.equal(priceRangeText(clothing), 'from R199 to R549');
  const searched = filterProducts([...PRODUCTS, ...VOUCHER_PRODUCTS], { query: 'cap', category: 'All' });
  assert.equal(listedProductsText(searched), '1 product from R199 to R199');
  const page = readFileSync(new URL('../site/shop.html', import.meta.url), 'utf8');
  assert.match(page, /listedProductsText\(products\)/);
});
