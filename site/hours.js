export const OPEN_DOT = '#3cba6c';
export const CLOSED_DOT = '#9aa1ab';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const OPEN_START = 8 * 60;
const OPEN_END = 17 * 60;
const HOLIDAYS = new Set(['12-25', '12-26', '01-01']);

function sastParts(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Johannesburg',
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    year: Number(value.year),
    month: Number(value.month),
    day: Number(value.day),
    hour: Number(value.hour === '24' ? '0' : value.hour),
    minute: Number(value.minute),
    weekday: value.weekday,
  };
}

function key(month, day) {
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function isWorkingDay(year, month, day) {
  const noon = new Date(Date.UTC(year, month - 1, day, 10, 0));
  const parts = sastParts(noon);
  const index = WEEKDAYS.indexOf(parts.weekday);
  return index >= 1 && index <= 5 && !HOLIDAYS.has(key(parts.month, parts.day));
}

function addDays(year, month, day, count) {
  const noon = new Date(Date.UTC(year, month - 1, day + count, 10, 0));
  const parts = sastParts(noon);
  return { year: parts.year, month: parts.month, day: parts.day, weekday: parts.weekday };
}

function nextOpening(year, month, day, skipToday) {
  for (let offset = skipToday ? 1 : 0; offset < 14; offset += 1) {
    const date = addDays(year, month, day, offset);
    if (isWorkingDay(date.year, date.month, date.day)) return { ...date, offset };
  }
  return { weekday: 'Monday', offset: 1 };
}

export function openStatus(now = new Date()) {
  const here = sastParts(now);
  const minutes = here.hour * 60 + here.minute;
  const working = isWorkingDay(here.year, here.month, here.day);
  if (working && minutes >= OPEN_START && minutes < OPEN_END) {
    return { open: true, label: 'Open now · closes at 17:00', dot: OPEN_DOT };
  }
  const next = nextOpening(here.year, here.month, here.day, !(working && minutes < OPEN_START));
  const when = next.offset === 0 ? 'today' : next.offset === 1 ? 'tomorrow' : next.weekday;
  return { open: false, label: `Closed · opens ${when} at 8:00`, dot: CLOSED_DOT };
}

function paint(status) {
  const notice = document.getElementById('open-status');
  if (!notice) return;
  const text = notice.querySelector('[data-open-text]');
  const dot = notice.querySelector('[data-open-dot]');
  if (text) text.textContent = status.label;
  if (dot) dot.style.background = status.dot;
}

if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = [
    'header { flex-wrap: wrap; }',
    '#open-status { display: inline-flex; align-items: center; gap: 0.45rem; margin-left: 0.25rem; font-size: 0.95rem; line-height: 1.3; }',
    '#open-status [data-open-dot] { width: 0.7rem; height: 0.7rem; border-radius: 50%; background: #9aa1ab; flex: none; }',
    '@media (max-width: 40rem) { header { padding-left: 1rem; padding-right: 1rem; } #open-status { flex-basis: 100%; margin-left: 0; } }',
  ].join('\n');
  document.head.appendChild(style);
  paint(openStatus(new Date()));
}
