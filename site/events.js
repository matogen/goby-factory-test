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
      seats: 12,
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
  ];
}

export const EVENTS = buildEvents();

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
