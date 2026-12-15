import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greeting, todayLine } from '../site/greeting.js';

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
