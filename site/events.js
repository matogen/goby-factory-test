const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function isoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shift(today, days) {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

function slug(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function buildEvents(today = new Date()) {
  return [
    {
      name: 'Year-end tidy-up',
      date: shift(today, -4),
      startTime: '09:00',
      venue: 'Old Harbour Hall',
      city: 'Cape Town',
      description: 'A short wrap-up that has already happened.',
      seats: 0,
    },
    {
      name: 'Morning welcome circle',
      date: shift(today, 1),
      startTime: '09:30',
      venue: 'Sea Point Studio',
      city: 'Cape Town',
      description: 'A short hello for new visitors, with tea afterwards.',
      seats: 18,
    },
    {
      name: 'City walk and chat',
      date: shift(today, 3),
      startTime: '10:00',
      venue: 'Library Gardens',
      city: 'Johannesburg',
      description: 'An easy outdoor walk and a chance to meet the team.',
      seats: 24,
    },
    {
      name: 'Harbour lunch hour',
      date: shift(today, 8),
      startTime: '12:15',
      venue: 'The Wharf Room',
      city: 'Durban',
      description: 'A seated lunch-hour talk about what is coming next.',
      seats: 30,
    },
    {
      name: 'Afternoon open house',
      date: shift(today, 12),
      startTime: '15:00',
      venue: 'Bo-Kaap Rooms',
      city: 'Cape Town',
      description: 'Drop in, look around, and ask anything.',
      seats: 40,
    },
    {
      name: 'New year planning table',
      date: shift(today, 18),
      startTime: '11:00',
      venue: 'Maboneng Loft',
      city: 'Johannesburg',
      description: 'A small table for people planning the months ahead.',
      seats: 4,
    },
    {
      name: 'Beachfront evening',
      date: shift(today, 35),
      startTime: '18:00',
      venue: 'North Beach Deck',
      city: 'Durban',
      description: 'An early evening gathering as the light goes.',
      seats: 36,
    },
  ].map((event) => ({ ...event, id: slug(event.name) }));
}

export const EVENTS = buildEvents();
export const RESERVATION_KEY = 'goby-event-reservations';

export function emptyReservations() {
  return { holds: [], waiting: [] };
}

export function loadReservations(raw) {
  if (!raw || typeof raw !== 'object') return emptyReservations();
  return {
    holds: Array.isArray(raw.holds) ? raw.holds : [],
    waiting: Array.isArray(raw.waiting) ? raw.waiting : [],
  };
}

function taken(event, state) {
  return (state?.holds ?? [])
    .filter((hold) => hold.eventId === event.id)
    .reduce((total, hold) => total + Number(hold.seats || 0), 0);
}

export function seatsLeft(event, state) {
  return Math.max(0, Number(event.seats) - taken(event, state));
}

export function myHold(event, state) {
  return (state?.holds ?? []).find((hold) => hold.eventId === event.id && hold.mine) ?? null;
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

export function seatsError(seats) {
  const count = Number(seats);
  if (!Number.isInteger(count) || count < 1 || count > 4) return 'Please choose 1 to 4 seats.';
  return '';
}

export function reserveSeats(state, event, input) {
  const current = loadReservations(state);
  const errors = {
    name: nameError(input?.name),
    email: emailError(input?.email),
    seats: seatsError(input?.seats),
  };
  if (errors.name || errors.email || errors.seats) return { ok: false, state: current, errors };
  if (myHold(event, current)) {
    return { ok: false, state: current, errors: { seats: 'You already have seats for this event.' } };
  }
  const count = Number(input.seats);
  if (count > seatsLeft(event, current)) {
    return { ok: false, state: current, errors: { seats: 'Not enough seats left.' } };
  }
  const hold = {
    eventId: event.id,
    name: String(input.name).trim(),
    email: String(input.email).trim(),
    seats: count,
    mine: true,
  };
  return { ok: true, state: { ...current, holds: [...current.holds, hold] }, errors: {} };
}

export function giveUpSeats(state, eventId) {
  const current = loadReservations(state);
  return {
    ...current,
    holds: current.holds.filter((hold) => !(hold.eventId === eventId && hold.mine)),
  };
}

export function reservationLine(event, state) {
  const hold = myHold(event, state);
  if (!hold) return '';
  const word = hold.seats === 1 ? 'seat' : 'seats';
  return `You have ${hold.seats} ${word} for ${event.name} on ${formatEventDate(event.date)}`;
}

export function seatsReserved(event, state) {
  return taken(event, state);
}

export function eventRows(events, state) {
  const current = loadReservations(state);
  return events.map((event) => ({
    id: event.id,
    name: event.name,
    reserved: seatsReserved(event, current),
    total: Number(event.seats),
    waiting: (current.waiting || []).filter((row) => row.eventId === event.id).length,
  }));
}

export function guestsFor(event, state) {
  return loadReservations(state).holds
    .filter((hold) => hold.eventId === event.id)
    .map((hold) => ({ name: hold.name, email: hold.email, seats: Number(hold.seats) }));
}

export function waitingFor(event, state) {
  return loadReservations(state).waiting
    .filter((row) => row.eventId === event.id)
    .map((row) => ({ name: row.name, email: row.email }));
}

function csvCell(value) {
  const text = String(value ?? '');
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function guestListCsv(event, state) {
  const lines = ['name,email,seats'];
  for (const guest of guestsFor(event, state)) {
    lines.push([csvCell(guest.name), csvCell(guest.email), csvCell(guest.seats)].join(','));
  }
  return lines.join('\n');
}

export function moveFirstWaiterToGuests(state, event) {
  const current = loadReservations(state);
  if (seatsLeft(event, current) < 1) {
    return { ok: false, state: current, error: 'No seats are free.' };
  }
  const index = current.waiting.findIndex((row) => row.eventId === event.id);
  if (index < 0) {
    return { ok: false, state: current, error: 'The waiting list is empty.' };
  }
  const person = current.waiting[index];
  const waiting = current.waiting.filter((_, i) => i !== index);
  return {
    ok: true,
    state: {
      ...current,
      waiting,
      holds: [...current.holds, {
        eventId: event.id,
        name: person.name,
        email: person.email,
        seats: 1,
        mine: false,
      }],
    },
    error: '',
  };
}

export function joinWaitingList(state, event, input) {
  const current = loadReservations(state);
  const errors = {
    name: nameError(input?.name),
    email: emailError(input?.email),
  };
  if (errors.name || errors.email) return { ok: false, state: current, errors };
  if (seatsLeft(event, current) > 0) {
    return { ok: false, state: current, errors: { email: 'Seats are still available.' } };
  }
  return {
    ok: true,
    state: {
      ...current,
      waiting: [...current.waiting, {
        eventId: event.id,
        name: String(input.name).trim(),
        email: String(input.email).trim(),
      }],
    },
    errors: {},
  };
}


export function eventAddress(id) {
  return `/event.html?id=${encodeURIComponent(id)}`;
}

export function formatEventDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return `${WEEKDAYS[date.getDay()]}, ${day} ${MONTHS[month - 1]} ${year}`;
}

export function upcomingEvents(events, today = new Date(), { city = 'All', thisMonth = false } = {}) {
  const todayIso = isoDate(today);
  const monthKey = todayIso.slice(0, 7);
  return events
    .filter((event) => event.date >= todayIso)
    .filter((event) => city === 'All' || event.city === city)
    .filter((event) => !thisMonth || event.date.startsWith(monthKey))
    .slice()
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
}

export function eventCities(events, today = new Date()) {
  return [...new Set(upcomingEvents(events, today).map((event) => event.city))].sort();
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function localStamp(date) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function eventMoment(event) {
  const [year, month, day] = event.date.split('-').map(Number);
  const [hour, minute] = event.startTime.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute, 0);
}

function icsEscape(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function calendarFile(event, now = new Date()) {
  const start = eventMoment(event);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Goby//Events//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}@goby-events`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${localStamp(start)}`,
    `DTEND:${localStamp(end)}`,
    `SUMMARY:${icsEscape(event.name)}`,
    `LOCATION:${icsEscape(event.venue)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function countdownText(event, now = new Date()) {
  if (isoDate(now) === event.date) return `Today at ${event.startTime}`;
  const start = eventMoment(event);
  const ms = Math.max(0, start.getTime() - now.getTime());
  const totalHours = Math.floor(ms / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const dayWord = days === 1 ? 'day' : 'days';
  const hourWord = hours === 1 ? 'hour' : 'hours';
  if (days === 0) return `Starts in ${hours} ${hourWord}`;
  return `Starts in ${days} ${dayWord} ${hours} ${hourWord}`;
}

export function eventPageAddress(pageUrl, eventId) {
  const url = new URL(pageUrl);
  url.search = '';
  url.hash = '';
  url.searchParams.set('event', eventId);
  return url.toString();
}
