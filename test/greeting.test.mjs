import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greeting, todayLine, copyButtonLabel, COPY_RESET_MS } from '../site/greeting.js';

test('greets a name', () => assert.equal(greeting('Ann'), 'Welcome, Ann!'));
test('greets someone without a name', () => assert.equal(greeting(''), 'Welcome!'));

test('shows today under the greeting in English', () => {
  const date = new Date(2026, 11, 15);
  assert.equal(todayLine(date), 'Today is Tuesday, 15 December 2026');
});

test('shortens a name longer than 20 characters', () => {
  assert.equal(greeting('Bartholomew Montgomery-Smythe'), 'Welcome, Bartholomew Montgome…!');
});

test('keeps a name of exactly 20 characters', () => {
  assert.equal(greeting('Bartholomew Montgome'), 'Welcome, Bartholomew Montgome!');
});

test('copy button starts as Copy greeting', () => {
  assert.equal(copyButtonLabel(false), 'Copy greeting');
});

test('copy button says Copied! after a copy', () => {
  assert.equal(copyButtonLabel(true), 'Copied!');
});

test('copied label lasts two seconds', () => {
  assert.equal(COPY_RESET_MS, 2000);
});
