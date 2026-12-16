import { dateLine } from './greeting.js';

export const NAME_LIMIT = 40;
export const MESSAGE_LIMIT = 200;
export const STORAGE_KEY = 'goby-guestbook';
export const EMPTY_ENTRIES = 'No messages yet — be the first to sign.';

export function charactersLeft(message) {
  const text = typeof message === 'string' ? message : '';
  const left = MESSAGE_LIMIT - text.length;
  const count = Math.abs(left);
  const word = count === 1 ? 'character' : 'characters';
  if (left < 0) return `${count} ${word} over`;
  return `${left} ${word} left`;
}

export function nameError(name) {
  const text = typeof name === 'string' ? name : '';
  if (text.length > NAME_LIMIT) return 'Your name must be 40 characters or fewer.';
  if (!text.trim()) return 'Please enter your name.';
  return '';
}

export function messageError(message) {
  const text = typeof message === 'string' ? message : '';
  if (text.length > MESSAGE_LIMIT) return 'Your message must be 200 characters or fewer.';
  if (!text.trim()) return 'Please enter a message.';
  return '';
}

export function entryDate(writtenAt, date) {
  return dateLine(date || new Date(writtenAt));
}

function newestFirst(entries) {
  return [...entries].sort((a, b) => {
    if (a.writtenAt === b.writtenAt) return 0;
    return a.writtenAt < b.writtenAt ? 1 : -1;
  });
}

export function addEntry(entries, input) {
  const errors = {
    name: nameError(input?.name),
    message: messageError(input?.message),
  };
  if (errors.name || errors.message) return { ok: false, entries, errors };
  const entry = {
    id: input.id,
    name: input.name.trim(),
    message: input.message.trim(),
    writtenAt: input.writtenAt,
  };
  return { ok: true, entries: newestFirst([entry, ...entries]), errors };
}

export function removeEntry(entries, id) {
  return entries.filter((entry) => entry.id !== id);
}

function readableEntry(entry) {
  return entry
    && typeof entry.id === 'string'
    && typeof entry.name === 'string'
    && typeof entry.message === 'string'
    && typeof entry.writtenAt === 'string';
}

export function loadEntries(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return newestFirst(parsed.filter(readableEntry));
  } catch {
    return [];
  }
}

export function saveEntries(storage, entries) {
  storage.setItem(STORAGE_KEY, JSON.stringify(entries));
}
