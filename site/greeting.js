// The words the page shows. Pure: the page script only puts them on screen.
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function greeting(name) {
  const who = typeof name === 'string' ? name.trim() : '';
  if (!who) return 'Welcome!';
  const shown = who.length > 20 ? `${who.slice(0, 20)}…` : who;
  return `Welcome, ${shown}!`;
}

export function todayLine(date = new Date()) {
  return `Today is ${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export const COPY_RESET_MS = 2000;

export function copyButtonLabel(copied) {
  return copied ? 'Copied!' : 'Copy greeting';
}
