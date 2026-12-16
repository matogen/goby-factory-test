export const STORAGE_KEY = 'goby-newsletter';
export const CURRENT_KEY = 'goby-newsletter-current';
export const INVALID_EMAIL = 'Enter a valid email address';
export const ALREADY_SUBSCRIBED = "You're already subscribed";

export function emailError(email) {
  const text = typeof email === 'string' ? email.trim() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return INVALID_EMAIL;
  return '';
}

function normalise(email) {
  return (typeof email === 'string' ? email : '').trim().toLowerCase();
}

function dateOnly(subscribedAt) {
  return String(subscribedAt).slice(0, 10);
}

export function thanksMessage(email) {
  return `Thanks — you're subscribed as ${email}`;
}

export function subscribe(subscriptions, input) {
  const error = emailError(input?.email);
  if (error) return { ok: false, error, subscriptions, email: '' };
  const email = input.email.trim();
  const key = normalise(email);
  if (subscriptions.some((row) => normalise(row.email) === key)) {
    return { ok: false, error: ALREADY_SUBSCRIBED, subscriptions, email };
  }
  const row = { email, date: dateOnly(input.subscribedAt) };
  return { ok: true, error: '', email, subscriptions: [...subscriptions, row] };
}

export function unsubscribe(subscriptions, email) {
  const key = normalise(email);
  return subscriptions.filter((row) => normalise(row.email) !== key);
}

function readableRow(row) {
  return row && typeof row.email === 'string' && typeof row.date === 'string';
}

export function loadSubscriptions(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(readableRow);
  } catch {
    return [];
  }
}

export function saveSubscriptions(storage, subscriptions) {
  storage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
}

export function loadCurrentEmail(storage) {
  try {
    return storage.getItem(CURRENT_KEY) || '';
  } catch {
    return '';
  }
}

export function saveCurrentEmail(storage, email) {
  if (!email) storage.removeItem(CURRENT_KEY);
  else storage.setItem(CURRENT_KEY, email);
}

export function csvText(rows) {
  const lines = ['email,date', ...rows.map((row) => `${row.email},${row.date}`)];
  return `${lines.join('\n')}\n`;
}
