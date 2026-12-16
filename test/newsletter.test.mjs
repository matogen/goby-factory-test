import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  emailError,
  subscribe,
  unsubscribe,
  loadSubscriptions,
  saveSubscriptions,
  loadCurrentEmail,
  saveCurrentEmail,
  csvText,
  thanksMessage,
  ALREADY_SUBSCRIBED,
  INVALID_EMAIL,
} from '../site/newsletter.js';

test('rejects an address that does not look like an email', () => {
  assert.equal(emailError('not-an-email'), INVALID_EMAIL);
  assert.equal(INVALID_EMAIL, 'Enter a valid email address');
  const result = subscribe([], { email: 'nope', subscribedAt: '2026-12-16T00:00:00.000Z' });
  assert.equal(result.ok, false);
  assert.equal(result.error, INVALID_EMAIL);
  assert.deepEqual(result.subscriptions, []);
});

test('subscribes a valid email and thanks with that address', () => {
  const result = subscribe([], { email: 'ann@example.com', subscribedAt: '2026-12-16T08:00:00.000Z' });
  assert.equal(result.ok, true);
  assert.equal(result.email, 'ann@example.com');
  assert.equal(thanksMessage(result.email), "Thanks — you're subscribed as ann@example.com");
  assert.equal(result.subscriptions.length, 1);
  assert.equal(result.subscriptions[0].email, 'ann@example.com');
  assert.equal(result.subscriptions[0].date, '2026-12-16');
});

test('subscribing with an address that is already subscribed says you are already subscribed', () => {
  const first = subscribe([], { email: 'ann@example.com', subscribedAt: '2026-12-16T08:00:00.000Z' });
  const again = subscribe(first.subscriptions, { email: 'Ann@example.com', subscribedAt: '2026-12-16T09:00:00.000Z' });
  assert.equal(again.ok, false);
  assert.equal(again.error, ALREADY_SUBSCRIBED);
  assert.equal(ALREADY_SUBSCRIBED, "You're already subscribed");
  assert.equal(again.subscriptions.length, 1);
});

test('unsubscribe removes that address', () => {
  const first = subscribe([], { email: 'ann@example.com', subscribedAt: '2026-12-16T08:00:00.000Z' });
  const left = unsubscribe(first.subscriptions, 'ann@example.com');
  assert.deepEqual(left, []);
});

test('keeps subscriptions in browser storage so a reload can show them', () => {
  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
  };
  const added = subscribe([], { email: 'ann@example.com', subscribedAt: '2026-12-16T08:00:00.000Z' });
  saveSubscriptions(storage, added.subscriptions);
  saveCurrentEmail(storage, added.email);
  assert.equal(loadSubscriptions(storage)[0].email, 'ann@example.com');
  assert.equal(loadCurrentEmail(storage), 'ann@example.com');
});

test('owner csv lists email and date', () => {
  const rows = [{ email: 'ann@example.com', date: '2026-12-16' }];
  assert.equal(csvText(rows), 'email,date\nann@example.com,2026-12-16\n');
});

test('newsletter box sits above the footer on the main page', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const box = html.indexOf('id="newsletter"');
  const footer = html.indexOf('<footer');
  assert.ok(box !== -1 && footer !== -1 && box < footer, 'Newsletter should sit above the footer');
  assert.match(html, /Get our newsletter/);
  assert.match(html, />Subscribe</);
  assert.match(html, />Unsubscribe</);
  assert.match(html, /index\.html\?owner=1|owner=1/);
  assert.match(html, /Download CSV/);
  assert.match(html, /id="newsletter-form"[^>]*novalidate/);
  assert.match(html, /id="newsletter-email-error"/);
});
