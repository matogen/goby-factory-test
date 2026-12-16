// Booking rules for the static page. Pure: the page only shows the result.
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const TOPIC_LIMIT = 300;
export const STORAGE_KEY = 'goby-bookings';

export const SLOT_TIMES = [];
for (let minutes = 9 * 60; minutes <= 16 * 60 + 30; minutes += 30) {
  const hour = String(Math.floor(minutes / 60)).padStart(2, '0');
  const minute = String(minutes % 60).padStart(2, '0');
  SLOT_TIMES.push(`${hour}:${minute}`);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, count) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
}

export function isAfterCutoff(date) {
  return date.getHours() > 16 || (date.getHours() === 16 && date.getMinutes() > 0) || (date.getHours() === 16 && date.getMinutes() === 0 && (date.getSeconds() > 0 || date.getMilliseconds() > 0));
}

export function nextWorkingDays(now = new Date(), count = 5) {
  const days = [];
  let cursor = startOfDay(now);
  if (isAfterCutoff(now)) cursor = addDays(cursor, 1);
  while (days.length < count) {
    const weekday = cursor.getDay();
    if (weekday !== 0 && weekday !== 6) days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

export function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseDate(iso) {
  const [year, month, day] = String(iso).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function slotStart(day, time) {
  const [hour, minute] = time.split(':').map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute, 0, 0);
}

export function slotsForDay(day, now = new Date()) {
  return SLOT_TIMES.filter((time) => slotStart(day, time) >= now);
}

export function dayHeading(date) {
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function whenLine(date, time) {
  const parsed = typeof date === 'string' ? parseDate(date) : date;
  return `${WEEKDAYS[parsed.getDay()]} ${parsed.getDate()} ${MONTHS[parsed.getMonth()]} at ${time}`;
}

export function confirmationLine(date, time) {
  return `You're booked for ${whenLine(date, time)}`;
}

export function alreadyBookedLine(booking) {
  if (!booking) return 'You already have a booking.';
  return `You already have a booking for ${whenLine(booking.date, booking.time)}.`;
}

export function myBooking(state) {
  if (!state?.mine) return null;
  return state.bookings.find((booking) => booking.id === state.mine) ?? null;
}

export function bannerLine(booking) {
  if (!booking?.date || !booking?.time) return '';
  return `Your call is booked for ${whenLine(booking.date, booking.time)}`;
}

export function nameError(name) {
  return String(name ?? '').trim() ? '' : 'Please enter your name.';
}

export function emailError(email) {
  const value = String(email ?? '').trim();
  if (!value) return 'Please enter your email.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Please enter an email address.';
  return '';
}

export function topicError(topic) {
  return String(topic ?? '').length > TOPIC_LIMIT ? 'Please keep this to 300 characters or fewer.' : '';
}

export function isBooked(state, date, time) {
  return state.bookings.some((booking) => booking.date === date && booking.time === time);
}

export function bookSlot(state, input) {
  const errors = {
    name: nameError(input.name),
    email: emailError(input.email),
    topic: topicError(input.topic),
  };
  if (errors.name || errors.email || errors.topic) {
    return { ok: false, state, errors };
  }
  if (state.mine) {
    const existing = state.bookings.find((booking) => booking.id === state.mine);
    return { ok: false, state, message: alreadyBookedLine(existing), errors: {} };
  }
  if (isBooked(state, input.date, input.time)) {
    return { ok: false, state, message: 'That time is already booked.', errors: {} };
  }
  const booking = {
    id: input.id,
    date: input.date,
    time: input.time,
    name: String(input.name).trim(),
    email: String(input.email).trim(),
    topic: String(input.topic ?? '').trim(),
  };
  return {
    ok: true,
    state: { bookings: [...state.bookings, booking], mine: booking.id },
    errors: {},
  };
}

export function cancelBooking(state, id) {
  if (!id || state.mine !== id) return state;
  return {
    bookings: state.bookings.filter((booking) => booking.id !== id),
    mine: null,
  };
}

export function shortDayLabel(date) {
  const parsed = typeof date === 'string' ? parseDate(date) : date;
  return `${SHORT_WEEKDAYS[parsed.getDay()]} ${parsed.getDate()} ${SHORT_MONTHS[parsed.getMonth()]}`;
}

export function dayFilterButtons(bookings) {
  const counts = new Map();
  for (const booking of bookings) {
    if (!booking?.date) continue;
    counts.set(booking.date, (counts.get(booking.date) ?? 0) + 1);
  }
  const days = [...counts.keys()].sort();
  return [
    { key: 'all', label: 'All', count: bookings.length },
    ...days.map((date) => ({
      key: date,
      label: `${shortDayLabel(date)} (${counts.get(date)})`,
      count: counts.get(date),
    })),
  ];
}

export function bookingsForFilter(bookings, day = 'all') {
  const shown = day && day !== 'all' ? bookings.filter((booking) => booking.date === day) : bookings;
  return bookingsInTimeOrder(shown);
}

export function rescheduleBooking(state, id, date, time) {
  if (!id || state.mine !== id) {
    return { ok: false, state, message: 'You do not have a booking to move.' };
  }
  const current = state.bookings.find((booking) => booking.id === id);
  if (!current) {
    return { ok: false, state, message: 'You do not have a booking to move.' };
  }
  if (current.date === date && current.time === time) {
    return { ok: true, state };
  }
  if (isBooked(state, date, time)) {
    return { ok: false, state, message: 'That time is already booked.' };
  }
  const bookings = state.bookings.map((booking) => (
    booking.id === id ? { ...booking, date, time } : booking
  ));
  return { ok: true, state: { bookings, mine: id } };
}

export function bookingsInTimeOrder(bookings) {
  return [...bookings].sort((left, right) => `${left.date} ${left.time}`.localeCompare(`${right.date} ${right.time}`));
}

function csvCell(value) {
  const text = String(value ?? '');
  if (/[",\n\r]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function bookingsCsv(bookings) {
  const rows = [['date', 'time', 'name', 'email', 'topic']];
  for (const booking of bookingsInTimeOrder(bookings)) {
    rows.push([booking.date, booking.time, booking.name, booking.email, booking.topic]);
  }
  return `${rows.map((row) => row.map(csvCell).join(',')).join('\n')}\n`;
}

export function emptyState() {
  return { bookings: [], mine: null };
}

export function loadState(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    const bookings = Array.isArray(parsed.bookings) ? parsed.bookings : [];
    const mine = typeof parsed.mine === 'string' ? parsed.mine : null;
    return { bookings, mine };
  } catch {
    return emptyState();
  }
}

export function saveState(storage, state) {
  storage.setItem(STORAGE_KEY, JSON.stringify({ bookings: state.bookings, mine: state.mine }));
}
