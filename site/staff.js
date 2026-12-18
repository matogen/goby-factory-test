// Staff sign-in for the test site. One test account; only a hash of it is kept here.
export const STAFF_KEY = 'goby-staff-signed-in';
const ACCOUNT_HASH = '344805d4f904b5167364602f8e56dff93e35286f533a22d87eb9d38a6f82294f';

export async function accountHash(username, password) {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function checkLogin(username, password, expected = ACCOUNT_HASH) {
  if (!username || !password) return false;
  return (await accountHash(username.trim(), password)) === expected;
}

export const STAFF_NOTES = ['Stock count is every Friday.', 'Orders over R 2 000.00 need a second check.', 'Returns are accepted within 30 days.', 'Vouchers cannot be refunded for cash.'];

export const STAFF_REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;

export function rememberUntil(nowMs) {
  return nowMs + STAFF_REMEMBER_MS;
}

export function isStaffRemembered(storedUntilMs, nowMs) {
  return typeof storedUntilMs === 'number' && Number.isFinite(storedUntilMs) && storedUntilMs > nowMs;
}

export function parseRememberUntil(raw) {
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}
