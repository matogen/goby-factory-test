import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { accountHash, checkLogin, STAFF_NOTES } from '../site/staff.js';

test('accepts the account whose hash is expected', async () => {
  const expected = await accountHash('ann', 'correct horse');
  assert.equal(await checkLogin('ann', 'correct horse', expected), true);
});
test('refuses a wrong password and empty fields', async () => {
  const expected = await accountHash('ann', 'correct horse');
  assert.equal(await checkLogin('ann', 'wrong', expected), false);
  assert.equal(await checkLogin('', '', expected), false);
});

test('has four staff notes including the vouchers note', () => {
  assert.equal(STAFF_NOTES.length, 4);
  assert.equal(STAFF_NOTES[3], 'Vouchers cannot be refunded for cash.');
});

const staffPage = readFileSync(new URL('../site/staff.html', import.meta.url), 'utf8');

test('shows how many notes there are above the list', () => {
  assert.match(staffPage, /id="staff-note-count"/);
  assert.match(staffPage, /id="staff-notes"/);
  const countPos = staffPage.indexOf('id="staff-note-count"');
  const listPos = staffPage.indexOf('id="staff-notes"');
  assert.ok(countPos < listPos);
});

test('shows today\'s date above the notes in same style as site', () => {
  assert.match(staffPage, /id="today"/);
  const todayPos = staffPage.indexOf('id="today"');
  const countPos = staffPage.indexOf('id="staff-note-count"');
  assert.ok(todayPos < countPos, 'date paragraph should appear above note count');
  assert.match(staffPage, /from ['"].*greeting\.js['"]/);
});

test('has a Print notes button under the list', () => {
  assert.match(staffPage, /id="print-notes"/);
  assert.match(staffPage, />Print notes</);
  const listPos = staffPage.indexOf('id="staff-notes"');
  const printPos = staffPage.indexOf('id="print-notes"');
  assert.ok(printPos > listPos);
  assert.match(staffPage, /window\.print\(\)/);
});

test('staff sign-in page has heading "Staff area"', () => {
  assert.match(staffPage, /<h1>Staff area<\/h1>/);
});

import { rememberUntil, isStaffRemembered } from '../site/staff.js';

test('remembers staff for 30 days from now', () => {
  const now = Date.UTC(2026, 0, 1, 12, 0, 0);
  const until = rememberUntil(now);
  assert.equal(until - now, 30 * 24 * 60 * 60 * 1000);
  assert.equal(isStaffRemembered(until, now), true);
  assert.equal(isStaffRemembered(until, now + 29 * 24 * 60 * 60 * 1000), true);
});

test('asks for the passcode again after 30 days', () => {
  const now = Date.UTC(2026, 0, 1, 12, 0, 0);
  const until = rememberUntil(now);
  assert.equal(isStaffRemembered(until, until), false);
  assert.equal(isStaffRemembered(until, until + 1), false);
  assert.equal(isStaffRemembered(null, now), false);
  assert.equal(isStaffRemembered(undefined, now), false);
});
