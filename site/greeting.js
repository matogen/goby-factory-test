// The words the page shows. Pure: the page script only puts them on screen.
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function greeting(name) {
  const who = typeof name === 'string' ? name.trim() : '';
  return who ? `Welcome, ${who}!` : 'Welcome!';
}

export function todayLine(date = new Date()) {
  return `Today is ${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}
