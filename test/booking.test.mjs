import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TOPIC_LIMIT,
  nextWorkingDays,
  slotsForDay,
  nameError,
  emailError,
  topicError,
  bookSlot,
  cancelBooking,
  rescheduleBooking,
  confirmationLine,
  alreadyBookedLine,
  bannerLine,
  myBooking,
  bookingsCsv,
  dayFilterButtons,
  bookingsForFilter,
  loadState,
  saveState,
  isBooked,
} from '../site/booking.js';

const mondayMorning = new Date(2026, 11, 14, 8, 0, 0);

test('shows the next 5 working days and skips the weekend', () => {
  const days = nextWorkingDays(mondayMorning);
  assert.deepEqual(days.map((day) => day.getDate()), [14, 15, 16, 17, 18]);
  const fromFriday = nextWorkingDays(new Date(2026, 11, 18, 9, 0));
  assert.deepEqual(fromFriday.map((day) => day.getDate()), [18, 21, 22, 23, 24]);
});

test('skips today after 16:00 and keeps today before then', () => {
  const late = nextWorkingDays(new Date(2026, 11, 14, 16, 1));
  assert.equal(late[0].getDate(), 15);
  const onTime = nextWorkingDays(new Date(2026, 11, 14, 16, 0, 0));
  assert.equal(onTime[0].getDate(), 14);
});

test('hides slots that have already started', () => {
  const day = new Date(2026, 11, 14);
  const slots = slotsForDay(day, new Date(2026, 11, 14, 10, 0, 0));
  assert.equal(slots[0], '10:00');
  assert.equal(slots.at(-1), '16:30');
  assert.equal(slotsForDay(day, new Date(2026, 11, 14, 8, 0))[0], '09:00');
});

test('asks for a name and an email that looks like an email', () => {
  assert.equal(nameError(''), 'Please enter your name.');
  assert.equal(nameError('Ada'), '');
  assert.equal(emailError(''), 'Please enter your email.');
  assert.equal(emailError('ada'), 'Please enter an email address.');
  assert.equal(emailError('ada@example.com'), '');
  assert.equal(topicError('x'.repeat(TOPIC_LIMIT + 1)), 'Please keep this to 300 characters or fewer.');
  assert.equal(topicError(''), '');
});

test('books a free slot and refuses a second booking', () => {
  const first = bookSlot({ bookings: [], mine: null }, {
    date: '2026-12-17',
    time: '10:30',
    name: 'Ada',
    email: 'ada@example.com',
    topic: 'A short chat',
    id: 'one',
  });
  assert.equal(first.ok, true);
  assert.equal(isBooked(first.state, '2026-12-17', '10:30'), true);
  assert.equal(confirmationLine('2026-12-17', '10:30'), "You're booked for Thursday 17 December at 10:30");
  const second = bookSlot(first.state, {
    date: '2026-12-18',
    time: '11:00',
    name: 'Ada',
    email: 'ada@example.com',
    topic: '',
    id: 'two',
  });
  assert.equal(second.ok, false);
  assert.match(second.message, /You already have a booking/);
  assert.match(alreadyBookedLine(first.state.bookings[0]), /Thursday 17 December at 10:30/);
});

test('cancelling frees the slot so it can be booked again', () => {
  const booked = bookSlot({ bookings: [], mine: null }, {
    date: '2026-12-17',
    time: '10:30',
    name: 'Ada',
    email: 'ada@example.com',
    topic: '',
    id: 'one',
  });
  const freed = cancelBooking(booked.state, 'one');
  assert.equal(isBooked(freed, '2026-12-17', '10:30'), false);
  assert.equal(freed.mine, null);
  const again = bookSlot(freed, {
    date: '2026-12-17',
    time: '10:30',
    name: 'Bea',
    email: 'bea@example.com',
    topic: '',
    id: 'two',
  });
  assert.equal(again.ok, true);
});

test('lists bookings in time order as a csv with the agreed columns', () => {
  const csv = bookingsCsv([
    { date: '2026-12-18', time: '09:00', name: 'Bea', email: 'bea@example.com', topic: 'Later' },
    { date: '2026-12-17', time: '10:30', name: 'Ada, Jr', email: 'ada@example.com', topic: 'Hello' },
  ]);
  assert.equal(csv.split('\n')[0], 'date,time,name,email,topic');
  assert.match(csv, /2026-12-17,10:30,"Ada, Jr",ada@example.com,Hello/);
  assert.ok(csv.indexOf('2026-12-17') < csv.indexOf('2026-12-18'));
});

test('keeps bookings in browser storage', () => {
  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
  };
  saveState(storage, {
    bookings: [{ id: 'one', date: '2026-12-17', time: '10:30', name: 'Ada', email: 'ada@example.com', topic: '' }],
    mine: 'one',
  });
  assert.equal(loadState(storage).mine, 'one');
});

test('the main page links to Book a call under the greeting, and the booking page has the form and owner download', () => {
  const home = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const greeting = home.indexOf('id="greeting"');
  const link = home.indexOf('>Book a call</');
  const copy = home.indexOf('id="copy-greeting"');
  assert.ok(greeting !== -1 && link > greeting && link < copy, 'Book a call should sit under the greeting');
  assert.match(home, /href="book.html">Book a call</);

  const page = readFileSync(new URL('../site/book.html', import.meta.url), 'utf8');
  assert.match(page, /Book a call/);
  assert.match(page, /href="index.html"/);
  assert.match(page, /What would you like to talk about\?/);
  assert.match(page, /Cancel this booking/);
  const reschedule = page.indexOf('>Reschedule<');
  const cancel = page.indexOf('>Cancel this booking<');
  assert.ok(reschedule !== -1 && cancel > reschedule, 'Reschedule should sit next to Cancel this booking');
  assert.match(page, /Download CSV/);
  assert.match(page, /owner/);
  assert.match(page, /viewport/);
});

test('banner names the visitor\'s booked call', () => {
  const booking = { id: 'one', date: '2026-12-17', time: '10:30', name: 'Ada', email: 'ada@example.com', topic: '' };
  assert.equal(bannerLine(booking), 'Your call is booked for Thursday 17 December at 10:30');
  assert.equal(bannerLine(null), '');
  const state = { bookings: [booking], mine: 'one' };
  assert.equal(myBooking(state)?.id, 'one');
  assert.equal(myBooking({ bookings: [booking], mine: null }), null);
  assert.equal(myBooking({ bookings: [], mine: 'missing' }), null);
});

test('the main page shows a booking banner at the top only when the visitor holds a booking', () => {
  const home = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const banner = home.indexOf('id="booking-banner"');
  const main = home.indexOf('<main>');
  assert.ok(banner !== -1 && banner < main, 'banner should sit at the top of the page');
  assert.match(home, />Change or cancel</);
  assert.match(home, /id="booking-banner"[^>]*hidden/);
  assert.match(home, /href="book.html">Change or cancel</);
  assert.match(home, /bannerLine/);
  assert.match(home, /myBooking/);
});

test('owner can filter bookings by day and download only what is shown', () => {
  const bookings = [
    { date: '2026-12-18', time: '09:00', name: 'Bea', email: 'bea@example.com', topic: 'Later' },
    { date: '2026-12-17', time: '11:00', name: 'Cy', email: 'cy@example.com', topic: '' },
    { date: '2026-12-17', time: '10:30', name: 'Ada', email: 'ada@example.com', topic: 'Hello' },
  ];
  const buttons = dayFilterButtons(bookings);
  assert.equal(buttons[0].label, 'All');
  assert.equal(buttons[0].key, 'all');
  assert.equal(buttons[1].label, 'Thu 17 Dec (2)');
  assert.equal(buttons[1].key, '2026-12-17');
  assert.equal(buttons[2].label, 'Fri 18 Dec (1)');
  const shown = bookingsForFilter(bookings, '2026-12-17');
  assert.deepEqual(shown.map((booking) => booking.time), ['10:30', '11:00']);
  const csv = bookingsCsv(shown);
  assert.match(csv, /2026-12-17,10:30,Ada/);
  assert.doesNotMatch(csv, /2026-12-18/);
  assert.equal(bookingsForFilter(bookings, 'all').length, 3);
  assert.equal(bookingsForFilter(bookings, 'missing').length, 0);

  const page = readFileSync(new URL('../site/book.html', import.meta.url), 'utf8');
  assert.match(page, /id="day-filters"/);
  assert.match(page, /dayFilterButtons/);
  assert.match(page, /bookingsForFilter/);
});

test('moves a booking to another free slot and keeps the name, email and topic', () => {
  const booked = bookSlot({ bookings: [], mine: null }, {
    date: '2026-12-17',
    time: '10:30',
    name: 'Ada',
    email: 'ada@example.com',
    topic: 'A short chat',
    id: 'one',
  });
  const other = bookSlot({ bookings: booked.state.bookings, mine: null }, {
    date: '2026-12-18',
    time: '09:00',
    name: 'Bea',
    email: 'bea@example.com',
    topic: 'Taken',
    id: 'two',
  });
  const blocked = rescheduleBooking(
    { bookings: other.state.bookings, mine: 'one' },
    'one',
    '2026-12-18',
    '09:00',
  );
  assert.equal(blocked.ok, false);
  assert.equal(blocked.state.bookings.find((booking) => booking.id === 'one').time, '10:30');

  const moved = rescheduleBooking(booked.state, 'one', '2026-12-18', '11:00');
  assert.equal(moved.ok, true);
  assert.equal(isBooked(moved.state, '2026-12-17', '10:30'), false);
  assert.equal(isBooked(moved.state, '2026-12-18', '11:00'), true);
  const mine = moved.state.bookings.find((booking) => booking.id === 'one');
  assert.equal(mine.name, 'Ada');
  assert.equal(mine.email, 'ada@example.com');
  assert.equal(mine.topic, 'A short chat');
  assert.equal(moved.state.mine, 'one');
  assert.equal(confirmationLine(mine.date, mine.time), "You're booked for Friday 18 December at 11:00");
});
