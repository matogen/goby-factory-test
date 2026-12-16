import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NAME_LIMIT,
  MESSAGE_LIMIT,
  EMPTY_ENTRIES,
  charactersLeft,
  nameError,
  messageError,
  addEntry,
  removeEntry,
  loadEntries,
  saveEntries,
  entryDate,
} from '../site/guestbook.js';

test('shows how many characters are left in the message', () => {
  assert.equal(charactersLeft('x'.repeat(20)), '180 characters left');
  assert.equal(charactersLeft(''), '200 characters left');
  assert.equal(charactersLeft('x'.repeat(199)), '1 character left');
});

test('asks for a name when it is empty and refuses a name that is too long', () => {
  assert.equal(nameError(''), 'Please enter your name.');
  assert.equal(nameError('   '), 'Please enter your name.');
  assert.equal(nameError('x'.repeat(NAME_LIMIT + 1)), 'Your name must be 40 characters or fewer.');
  assert.equal(nameError('Ada'), '');
});

test('asks for a message when it is empty and refuses a message that is too long', () => {
  assert.equal(messageError(''), 'Please enter a message.');
  assert.equal(messageError('x'.repeat(MESSAGE_LIMIT + 1)), 'Your message must be 200 characters or fewer.');
  assert.equal(messageError('Hello'), '');
});

test('does not add an entry when the name is empty', () => {
  const result = addEntry([], { name: '', message: 'Hi', writtenAt: '2026-12-16T00:00:00.000Z', id: '1' });
  assert.equal(result.ok, false);
  assert.deepEqual(result.entries, []);
  assert.equal(result.errors.name, 'Please enter your name.');
});

test('keeps the newest entry first and dates it like the date line', () => {
  const first = addEntry([], {
    name: 'Ada',
    message: 'Hello',
    writtenAt: '2026-12-15T12:00:00.000Z',
    id: 'old',
  });
  const second = addEntry(first.entries, {
    name: 'Bea',
    message: 'Later',
    writtenAt: '2026-12-16T12:00:00.000Z',
    id: 'new',
  });
  assert.equal(second.ok, true);
  assert.deepEqual(second.entries.map((entry) => entry.id), ['new', 'old']);
  assert.equal(entryDate('2026-12-16T12:00:00.000Z', new Date(2026, 11, 16)), 'Wednesday, 16 December 2026');
});

test('removes only the chosen entry', () => {
  const left = removeEntry([{ id: 'a' }, { id: 'b' }], 'a');
  assert.deepEqual(left, [{ id: 'b' }]);
});

test('keeps entries in browser storage so a reload can show them', () => {
  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
  };
  const added = addEntry([], {
    name: 'Ada',
    message: 'Still here',
    writtenAt: '2026-12-16T08:00:00.000Z',
    id: 'kept',
  });
  saveEntries(storage, added.entries);
  assert.equal(loadEntries(storage)[0].message, 'Still here');
});

test('guestbook sits under the greeting and above the footer', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const greeting = html.indexOf('id="greeting"');
  const section = html.indexOf('id="guestbook"');
  const footer = html.indexOf('<footer');
  assert.ok(greeting !== -1 && section > greeting, 'Guestbook should sit under the greeting');
  assert.ok(footer !== -1 && section < footer, 'Guestbook should sit above the footer');
  assert.match(html, /<h2[^>]*>Guestbook<\/h2>/);
  assert.match(html, /Your name/);
  assert.match(html, /<label[^>]*for="guest-name"/);
  assert.match(html, /<label[^>]*for="guest-message"/);
  assert.match(html, />Sign the guestbook</);
  assert.match(html, /No messages yet — be the first to sign\./);
  assert.equal(EMPTY_ENTRIES, 'No messages yet — be the first to sign.');
  assert.match(html, /guest-name-error/);
  assert.match(html, /guest-message-error/);
  assert.match(html, /role="alert"/);
  assert.match(html, /characters left/);
});
