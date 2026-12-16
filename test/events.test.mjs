import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEvents,
  upcomingEvents,
  eventCities,
  formatEventDate,
  seatsLeft,
  reserveSeats,
  giveUpSeats,
  joinWaitingList,
  calendarFile,
  countdownText,
  eventPageAddress,
  reservationLine,
  emptyReservations,
  eventRows,
  guestsFor,
  waitingFor,
  guestListCsv,
  moveFirstWaiterToGuests,
  eventAddress,
} from '../site/events.js';

const today = new Date(2026, 11, 16);

test('stores six upcoming events in one place, soonest first, and hides past events', () => {
  const stored = buildEvents(today);
  assert.ok(stored.length > 6);
  const shown = upcomingEvents(stored, today, { city: 'All', thisMonth: false });
  assert.equal(shown.length, 6);
  for (const event of shown) {
    assert.ok(event.name);
    assert.match(event.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(event.startTime, /^\d{2}:\d{2}$/);
    assert.ok(event.venue);
    assert.ok(event.city);
    assert.ok(event.description);
    assert.equal(typeof event.seats, 'number');
    assert.ok(event.seats >= 0);
    assert.ok(event.date >= '2026-12-16');
  }
  const order = shown.map((event) => `${event.date} ${event.startTime}`);
  assert.deepEqual(order, [...order].sort());
  assert.ok(stored.some((event) => event.date < '2026-12-16'));
  assert.ok(shown.every((event) => event.date >= '2026-12-16'));
});

test('filters by city and by this month', () => {
  const stored = buildEvents(today);
  const cities = eventCities(stored, today);
  assert.ok(cities.includes('Cape Town'));
  assert.ok(cities.includes('Johannesburg'));
  const cape = upcomingEvents(stored, today, { city: 'Cape Town', thisMonth: false });
  assert.ok(cape.length >= 1);
  assert.ok(cape.every((event) => event.city === 'Cape Town'));
  const month = upcomingEvents(stored, today, { city: 'All', thisMonth: true });
  assert.ok(month.length >= 1);
  assert.ok(month.length < 6);
  assert.ok(month.every((event) => event.date.startsWith('2026-12')));
  assert.equal(formatEventDate('2026-12-17'), 'Thursday, 17 December 2026');
});

test('the main page links to Events and the events page links back', () => {
  const home = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../site/events.html', import.meta.url), 'utf8');
  assert.match(home, /href="events\.html"/);
  assert.match(home, />Events</);
  assert.match(page, /href="index\.html"/);
  assert.match(page, /id="city"/);
  assert.match(page, /id="this-month"/);
  assert.match(page, /This month/);
  assert.match(page, /id="events"/);
  assert.match(page, /upcomingEvents/);
  assert.match(page, /Upcoming events/);
});

test('reserving seats lowers seats left, and giving them up frees them', () => {
  const event = buildEvents(today).find((item) => item.name === 'Morning welcome circle');
  assert.equal(seatsLeft(event, emptyReservations()), event.seats);
  const reserved = reserveSeats(emptyReservations(), event, {
    name: 'Ada',
    email: 'ada@example.com',
    seats: 2,
  });
  assert.equal(reserved.ok, true);
  assert.equal(seatsLeft(event, reserved.state), event.seats - 2);
  assert.equal(reservationLine(event, reserved.state), `You have 2 seats for ${event.name} on ${formatEventDate(event.date)}`);
  const freed = giveUpSeats(reserved.state, event.id);
  assert.equal(seatsLeft(event, freed), event.seats);
  assert.equal(reservationLine(event, freed), '');
});

test('name is required, email must be valid, and seats are 1 to 4', () => {
  const event = buildEvents(today).find((item) => item.name === 'Morning welcome circle');
  const missing = reserveSeats(emptyReservations(), event, { name: ' ', email: 'ada@example.com', seats: 1 });
  assert.equal(missing.ok, false);
  assert.match(missing.errors.name, /name/i);
  const badEmail = reserveSeats(emptyReservations(), event, { name: 'Ada', email: 'not-an-email', seats: 1 });
  assert.equal(badEmail.ok, false);
  assert.match(badEmail.errors.email, /email/i);
  const tooMany = reserveSeats(emptyReservations(), event, { name: 'Ada', email: 'ada@example.com', seats: 5 });
  assert.equal(tooMany.ok, false);
  assert.match(tooMany.errors.seats, /1/);
  const none = reserveSeats(emptyReservations(), event, { name: 'Ada', email: 'ada@example.com', seats: 0 });
  assert.equal(none.ok, false);
});

test('one upcoming event can be filled by reserving at most 4 seats', () => {
  const upcoming = upcomingEvents(buildEvents(today), today, { city: 'All', thisMonth: false });
  const smallest = upcoming.reduce((best, event) => (event.seats < best.seats ? event : best));
  assert.ok(smallest.seats >= 1 && smallest.seats <= 4, `${smallest.name} starts with ${smallest.seats} seats`);
  const filled = reserveSeats(emptyReservations(), smallest, {
    name: 'Ada',
    email: 'ada@example.com',
    seats: smallest.seats,
  });
  assert.equal(filled.ok, true);
  assert.equal(seatsLeft(smallest, filled.state), 0);
});

test('when no seats are left it is fully booked and a waiting list is offered', () => {
  const event = { ...buildEvents(today)[1], seats: 2 };
  const first = reserveSeats(emptyReservations(), event, { name: 'Ada', email: 'ada@example.com', seats: 2 });
  assert.equal(seatsLeft(event, first.state), 0);
  const page = readFileSync(new URL('../site/events.html', import.meta.url), 'utf8');
  assert.match(page, /Reserve a seat/);
  assert.match(page, /Fully booked/);
  assert.match(page, /Join the waiting list/);
  assert.match(page, /Give up my seats/);
  assert.match(page, /id="reserve-name"/);
  assert.match(page, /id="reserve-email"/);
  assert.match(page, /id="reserve-seats"/);
  const wait = joinWaitingList(first.state, event, { name: 'Bea', email: 'bea@example.com' });
  assert.equal(wait.ok, true);
  assert.ok(wait.state.waiting.some((row) => row.eventId === event.id && row.email === 'bea@example.com'));
});

test('add to calendar is one hour at the venue, and the countdown names days and hours', () => {
  const event = buildEvents(today).find((item) => item.name === 'City walk and chat');
  const file = calendarFile(event, new Date('2026-12-16T08:00:00Z'));
  const start = event.date.replaceAll('-', '') + 'T' + event.startTime.replace(':', '') + '00';
  const [hour, minute] = event.startTime.split(':').map(Number);
  const endHour = String(hour + 1).padStart(2, '0');
  const end = event.date.replaceAll('-', '') + 'T' + endHour + String(minute).padStart(2, '0') + '00';
  assert.match(file, new RegExp('DTSTART:' + start));
  assert.match(file, new RegExp('DTEND:' + end));
  assert.match(file, new RegExp('LOCATION:' + event.venue));
  const now = new Date(2026, 11, 16, 6, 0, 0);
  const later = buildEvents(now).find((item) => item.name === 'City walk and chat');
  assert.equal(countdownText(later, now), 'Starts in 3 days 4 hours');
  assert.equal(countdownText(later, new Date(2026, 11, 19, 8, 0, 0)), `Today at ${later.startTime}`);
  assert.equal(eventPageAddress('https://example.test/events.html', later.id), `https://example.test/events.html?event=${later.id}`);
  const page = readFileSync(new URL('../site/events.html', import.meta.url), 'utf8');
  assert.match(page, /Add to calendar/);
  assert.match(page, /Copy link/);
  assert.match(page, /Link copied/);
  assert.match(page, /id="countdown"/);
});

test('organiser sees reserved seats, waiting list size, guests in join order, a csv, and can move the first waiter when a seat is free', () => {
  const event = { ...buildEvents(today).find((item) => item.name === 'Morning welcome circle'), seats: 2 };
  const held = reserveSeats(emptyReservations(), event, { name: 'Ada', email: 'ada@example.com', seats: 2 });
  const firstWait = joinWaitingList(held.state, event, { name: 'Bea', email: 'bea@example.com' });
  const secondWait = joinWaitingList(firstWait.state, event, { name: 'Cam', email: 'cam@example.com' });
  const row = eventRows([event], secondWait.state)[0];
  assert.equal(row.reserved, 2);
  assert.equal(row.total, 2);
  assert.equal(`${row.reserved} / ${row.total}`, '2 / 2');
  assert.equal(row.waiting, 2);
  assert.deepEqual(guestsFor(event, secondWait.state).map((guest) => guest.name), ['Ada']);
  assert.deepEqual(waitingFor(event, secondWait.state).map((person) => person.name), ['Bea', 'Cam']);
  assert.equal(guestListCsv(event, secondWait.state), 'name,email,seats\nAda,ada@example.com,2');
  const blocked = moveFirstWaiterToGuests(secondWait.state, event);
  assert.equal(blocked.ok, false);
  const freed = giveUpSeats(secondWait.state, event.id);
  const moved = moveFirstWaiterToGuests(freed, event);
  assert.equal(moved.ok, true);
  assert.equal(seatsLeft(event, moved.state), event.seats - 1);
  assert.deepEqual(guestsFor(event, moved.state).map((guest) => [guest.name, guest.email, guest.seats]), [['Bea', 'bea@example.com', 1]]);
  assert.deepEqual(waitingFor(event, moved.state).map((person) => person.name), ['Cam']);
  const page = readFileSync(new URL('../site/events.html', import.meta.url), 'utf8');
  assert.match(page, /get\('owner'\) === '1'/);
  assert.match(page, /id="organiser-events"/);
  assert.match(page, /Download guest list \(CSV\)/);
  assert.match(page, /Move first in waiting list to guests/);
  assert.equal(existsSync(new URL('../site/organiser.html', import.meta.url)), false);
  const home = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  assert.match(home, /href="events\.html\?owner=1"/);
  assert.match(home, /Organiser view/);
  assert.doesNotMatch(home, /organiser\.html/);
});

test('each event has its own address, the list links to it, and copy link copies it', () => {
  const event = buildEvents(today).find((item) => item.name === 'Morning welcome circle');
  assert.equal(eventAddress(event.id), `/event.html?id=${event.id}`);
  const list = readFileSync(new URL('../site/events.html', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../site/event.html', import.meta.url), 'utf8');
  assert.match(list, /event\.html\?id=/);
  assert.match(page, /id="copy-link"/);
  assert.match(page, /Copy link/);
  assert.match(page, />Link copied</);
  assert.doesNotMatch(page, /Link copied\./);
  assert.match(page, /setTimeout\(\(\) => \{ note\.hidden = true; \}, 2000\)/);
  assert.match(page, /Add to calendar/);
  assert.match(page, /id="add-calendar"/);
  assert.match(page, /id="countdown"/);
  assert.match(page, /countdownText/);
  assert.match(page, /calendarFile/);
  assert.match(page, /setInterval/);
  assert.match(page, /Reserve a seat/);
  assert.match(page, /URLSearchParams/);
  assert.match(page, /eventAddress/);
});
