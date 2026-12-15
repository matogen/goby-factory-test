// The words the page shows. Pure: the page script only puts them on screen.
export function greeting(name) {
  const who = typeof name === 'string' && name.trim() ? name.trim() : 'there';
  return `Hello, ${who}.`;
}
