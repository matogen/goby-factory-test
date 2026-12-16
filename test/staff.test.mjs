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

test('has three staff notes including the returns note', () => {
  assert.equal(STAFF_NOTES.length, 3);
  assert.equal(STAFF_NOTES[2], 'Returns are accepted within 30 days.');
});

const staffPage = readFileSync(new URL('../site/staff.html', import.meta.url), 'utf8');

test('shows how many notes there are above the list', () => {
  assert.match(staffPage, /id="staff-note-count"/);
  assert.match(staffPage, /id="staff-notes"/);
  const countPos = staffPage.indexOf('id="staff-note-count"');
  const listPos = staffPage.indexOf('id="staff-notes"');
  assert.ok(countPos < listPos);
});

test('has a Print notes button under the list', () => {
  assert.match(staffPage, /id="print-notes"/);
  assert.match(staffPage, />Print notes</);
  const listPos = staffPage.indexOf('id="staff-notes"');
  const printPos = staffPage.indexOf('id="print-notes"');
  assert.ok(printPos > listPos);
  assert.match(staffPage, /window\.print\(\)/);
});
