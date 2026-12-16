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
  ratingError,
  averageLine,
  starsLabel,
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
    rating: 5,
    writtenAt: '2026-12-15T12:00:00.000Z',
    id: 'old',
  });
  const second = addEntry(first.entries, {
    name: 'Bea',
    message: 'Later',
    rating: 4,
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
    rating: 3,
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

test('asks for a rating from 1 to 5 and keeps it with the message', () => {
  assert.equal(ratingError(undefined), 'Please choose a rating from 1 to 5.');
  assert.equal(ratingError(0), 'Please choose a rating from 1 to 5.');
  assert.equal(ratingError(6), 'Please choose a rating from 1 to 5.');
  assert.equal(ratingError(3.5), 'Please choose a rating from 1 to 5.');
  assert.equal(ratingError(4), '');
  const refused = addEntry([], {
    name: 'Ada',
    message: 'Hello',
    writtenAt: '2026-12-16T12:00:00.000Z',
    id: '1',
  });
  assert.equal(refused.ok, false);
  assert.equal(refused.errors.rating, 'Please choose a rating from 1 to 5.');
  const added = addEntry([], {
    name: 'Ada',
    message: 'Hello',
    rating: 4,
    writtenAt: '2026-12-16T12:00:00.000Z',
    id: '1',
  });
  assert.equal(added.ok, true);
  assert.equal(added.entries[0].rating, 4);
  assert.equal(starsLabel(4), '4 stars');
  assert.equal(starsLabel(1), '1 star');
});

test('shows the average of rated messages and leaves out old messages with no rating', () => {
  const entries = [
    { id: 'a', name: 'Ada', message: 'Hi', writtenAt: '2026-12-16T12:00:00.000Z', rating: 4 },
    { id: 'b', name: 'Bea', message: 'There', writtenAt: '2026-12-15T12:00:00.000Z', rating: 5 },
    { id: 'old', name: 'Cleo', message: 'Before ratings', writtenAt: '2026-12-14T12:00:00.000Z' },
  ];
  assert.equal(averageLine(entries), 'Average 4.5 from 2 messages');
  assert.equal(averageLine([entries[0]]), 'Average 4.0 from 1 message');
  assert.equal(averageLine([entries[2]]), 'No ratings yet');
  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
  };
  saveEntries(storage, entries);
  const loaded = loadEntries(storage);
  assert.equal(loaded.find((entry) => entry.id === 'old').rating, undefined);
  assert.equal(averageLine(loaded), 'Average 4.5 from 2 messages');
});

test('the guestbook offers 1 to 5 stars and shows the average at the top', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const heading = html.indexOf('id="guestbook-heading"');
  const average = html.indexOf('id="guestbook-average"');
  const form = html.indexOf('id="guestbook-form"');
  assert.ok(heading !== -1 && average > heading && average < form, 'Average sits at the top of the guestbook');
  assert.match(html, /No ratings yet/);
  assert.match(html, /Your rating/);
  assert.match(html, /name="rating" value="1"/);
  assert.match(html, /name="rating" value="5"/);
  assert.match(html, /guest-rating-error/);
  assert.match(html, /averageLine/);
  assert.match(html, /starsLabel/);
});
