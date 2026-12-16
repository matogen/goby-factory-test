// The words the page shows. Pure: the page script only puts them on screen.
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function greeting(name) {
  const who = typeof name === 'string' ? name.trim() : '';
  if (!who) return 'Welcome!';
  const shown = who.length > 20 ? `${who.slice(0, 20)}…` : who;
  return `Welcome, ${shown}!`;
}

export function dateLine(date = new Date()) {
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function todayLine(date = new Date()) {
  return `Today is ${dateLine(date)}`;
}

export function lastUpdatedLine(date = new Date()) {
  return `Last updated ${dateLine(date)}`;
}

export function yearEndLine(date = new Date()) {
  const year = date.getFullYear();
  const today = new Date(year, date.getMonth(), date.getDate());
  const nextYear = new Date(year + 1, 0, 1);
  const days = Math.round((nextYear - today) / 86400000);
  const word = days === 1 ? 'day' : 'days';
  return `${days} ${word} left in ${year}`;
}

export const COPY_RESET_MS = 2000;

export function copyButtonLabel(copied) {
  return copied ? 'Copied!' : 'Copy greeting';
}
