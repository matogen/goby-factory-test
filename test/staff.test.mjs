import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accountHash, checkLogin } from '../site/staff.js';

test('accepts the account whose hash is expected', async () => {
  const expected = await accountHash('ann', 'correct horse');
  assert.equal(await checkLogin('ann', 'correct horse', expected), true);
});
test('refuses a wrong password and empty fields', async () => {
  const expected = await accountHash('ann', 'correct horse');
  assert.equal(await checkLogin('ann', 'wrong', expected), false);
  assert.equal(await checkLogin('', '', expected), false);
});
