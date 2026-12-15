import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greeting } from '../site/greeting.js';

test('greets a name', () => assert.equal(greeting('Ann'), 'Hello, Ann.'));
test('greets someone without a name', () => assert.equal(greeting(''), 'Hello, there.'));
