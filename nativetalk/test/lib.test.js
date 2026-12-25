import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roomId, validateSignup } from '../server/lib.js';

const good = { name: 'A', email: 'a@b.co', password: 'password1', native: 'Hindi', learning: 'Spanish' };

test('room id is the same from both sides', () => assert.equal(roomId('b', 'a'), roomId('a', 'b')));
test('valid signup passes', () => assert.equal(validateSignup(good), null));
test('short password fails', () => assert.ok(validateSignup({ ...good, password: 'x' })));
test('same languages fail', () => assert.ok(validateSignup({ ...good, learning: 'Hindi' })));
test('non-string input fails', () => assert.ok(validateSignup({ ...good, email: { $ne: null } })));
