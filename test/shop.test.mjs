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
  fieldErrors,
  placeOrder,
  nextStatus,
  ordersSummary,
  toCsv,
  initials,
  productById,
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

test('delivery is R 60.00 and free from R 500.00, and GOBY10 takes 10% off the subtotal', () => {
  const small = quote([{ id: 'notebook', qty: 1 }], 'GOBY10');
  assert.equal(small.subtotalCents, 8900);
  assert.equal(small.discountCents, 890);
  assert.equal(small.deliveryCents, 6000);
  assert.equal(small.totalCents, 8900 - 890 + 6000);
  assert.equal(small.promoApplied, true);
  const free = quote([{ id: 'hoodie', qty: 1 }], '');
  assert.equal(free.subtotalCents, 54900);
  assert.equal(free.deliveryCents, 0);
  assert.equal(free.totalCents, 54900);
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
      promo: '',
    },
    now: new Date(2026, 11, 16),
  });
  const csv = toCsv(placed.orders);
  assert.equal(csv.split('\n')[0], 'order,date,name,email,cellphone,items,total,status');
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
