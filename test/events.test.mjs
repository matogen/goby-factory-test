import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEvents,
  upcomingEvents,
  eventCities,
  formatEventDate,
} from '../site/events.js';

const today = new Date(2026, 11, 16);

test('stores six upcoming events in one place, soonest first, and hides past events', () => {
  const stored = buildEvents(today);
  assert.ok(stored.length > 6);
  const shown = upcomingEvents(stored, today, { city: 'All', thisMonth: false });
  assert.equal(shown.length, 6);
  for (const event of shown) {
    assert.ok(event.name);
    assert.match(event.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(event.startTime, /^\d{2}:\d{2}$/);
    assert.ok(event.venue);
    assert.ok(event.city);
    assert.ok(event.description);
    assert.equal(typeof event.seats, 'number');
    assert.ok(event.seats >= 0);
    assert.ok(event.date >= '2026-12-16');
  }
  const order = shown.map((event) => `${event.date} ${event.startTime}`);
  assert.deepEqual(order, [...order].sort());
  assert.ok(stored.some((event) => event.date < '2026-12-16'));
  assert.ok(shown.every((event) => event.date >= '2026-12-16'));
});

test('filters by city and by this month', () => {
  const stored = buildEvents(today);
  const cities = eventCities(stored, today);
  assert.ok(cities.includes('Cape Town'));
  assert.ok(cities.includes('Johannesburg'));
  const cape = upcomingEvents(stored, today, { city: 'Cape Town', thisMonth: false });
  assert.ok(cape.length >= 1);
  assert.ok(cape.every((event) => event.city === 'Cape Town'));
  const month = upcomingEvents(stored, today, { city: 'All', thisMonth: true });
  assert.ok(month.length >= 1);
  assert.ok(month.length < 6);
  assert.ok(month.every((event) => event.date.startsWith('2026-12')));
  assert.equal(formatEventDate('2026-12-17'), 'Thursday, 17 December 2026');
});

test('the main page links to Events and the events page links back', () => {
  const home = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../site/events.html', import.meta.url), 'utf8');
  assert.match(home, /href="events\.html"/);
  assert.match(home, />Events</);
  assert.match(page, /href="index\.html"/);
  assert.match(page, /id="city"/);
  assert.match(page, /id="this-month"/);
  assert.match(page, /This month/);
  assert.match(page, /id="events"/);
  assert.match(page, /upcomingEvents/);
});
