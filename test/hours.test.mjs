import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStatus, OPEN_DOT, CLOSED_DOT } from '../site/hours.js';

function at(iso) {
  return new Date(iso);
}

test('open on a weekday during South African hours', () => {
  const status = openStatus(at('2026-12-17T08:00:00+02:00'));
  assert.equal(status.open, true);
  assert.equal(status.label, 'Open now · closes at 17:00');
  assert.equal(status.dot, OPEN_DOT);
});

test('still open one minute before 17:00 South African time', () => {
  const status = openStatus(at('2026-12-17T16:59:00+02:00'));
  assert.equal(status.open, true);
  assert.equal(status.label, 'Open now · closes at 17:00');
});

test('closed at 17:00 and says it opens tomorrow', () => {
  const status = openStatus(at('2026-12-17T17:00:00+02:00'));
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed · opens tomorrow at 8:00');
  assert.equal(status.dot, CLOSED_DOT);
});

test('closed before 8:00 and says it opens today', () => {
  const status = openStatus(at('2026-12-17T07:59:00+02:00'));
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed · opens today at 8:00');
});

test('uses South African time even when the visitor is in another country', () => {
  const status = openStatus(at('2026-12-17T06:30:00Z'));
  assert.equal(status.open, true);
  assert.equal(status.label, 'Open now · closes at 17:00');
});

test('Saturday says it opens Monday', () => {
  const status = openStatus(at('2026-12-19T10:00:00+02:00'));
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed · opens Monday at 8:00');
});

test('Sunday says it opens tomorrow', () => {
  const status = openStatus(at('2026-12-20T18:00:00+02:00'));
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed · opens tomorrow at 8:00');
});

test('closed on 25 December and names the next opening day', () => {
  const status = openStatus(at('2026-12-25T10:00:00+02:00'));
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed · opens Monday at 8:00');
});

test('closed on 26 December', () => {
  const status = openStatus(at('2027-12-26T10:00:00+02:00'));
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed · opens tomorrow at 8:00');
});

test('closed on 1 January and opens the next working day', () => {
  const status = openStatus(at('2027-01-01T09:00:00+02:00'));
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed · opens Monday at 8:00');
});

test('Friday evening skips the weekend', () => {
  const status = openStatus(at('2026-12-18T17:00:00+02:00'));
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed · opens Monday at 8:00');
});

test('green dot is green and grey dot is grey', () => {
  assert.equal(OPEN_DOT, '#3cba6c');
  assert.equal(CLOSED_DOT, '#9aa1ab');
});

test('every page shows the open notice next to the menu and works on a phone', () => {
  const pages = readdirSync(new URL('../site/', import.meta.url)).filter((name) => name.endsWith('.html'));
  assert.ok(pages.length > 0);
  for (const page of pages) {
    const html = readFileSync(new URL(`../site/${page}`, import.meta.url), 'utf8');
    const header = html.match(/<header[\s\S]*?<\/header>/);
    assert.ok(header, `${page} should have a menu`);
    assert.match(header[0], /id="open-status"/, `${page} should show whether we are open next to the menu`);
    assert.match(html, /viewport" content="width=device-width/);
    assert.match(html, /hours\.js/);
  }
});
