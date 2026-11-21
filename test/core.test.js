import test from 'node:test';
import assert from 'node:assert/strict';

import { flatten, unflatten } from '../src/index.js';

test('flatten turns nested objects into dotted keys', () => {
  const input = { a: { b: { c: 1 } }, d: 2 };
  assert.deepEqual(flatten(input), { 'a.b.c': 1, d: 2 });
});

test('flatten accepts a custom separator', () => {
  const input = { a: { b: 1 }, c: 2 };
  assert.deepEqual(flatten(input, { separator: '/' }), { 'a/b': 1, c: 2 });
});

test('flatten treats arrays as leaf values', () => {
  const input = { a: { b: [1, 2, 3] } };
  assert.deepEqual(flatten(input), { 'a.b': [1, 2, 3] });
});

test('flatten keeps empty objects as leaves', () => {
  const input = { a: {}, b: { c: {} } };
  assert.deepEqual(flatten(input), { a: {}, 'b.c': {} });
});

test('flatten rejects an empty separator', () => {
  assert.throws(() => flatten({ a: 1 }, { separator: '' }), RangeError);
});

test('unflatten rebuilds the original shape', () => {
  const flat = { 'a.b.c': 1, d: 2 };
  assert.deepEqual(unflatten(flat), { a: { b: { c: 1 } }, d: 2 });
});

test('unflatten accepts a custom separator', () => {
  const flat = { 'a/b': 1, c: 2 };
  assert.deepEqual(unflatten(flat, { separator: '/' }), { a: { b: 1 }, c: 2 });
});

test('unflatten throws when a path descends through a leaf', () => {
  const flat = { a: 1, 'a.b': 2 };
  assert.throws(() => unflatten(flat), TypeError);
});

test('round-trip preserves nested values', () => {
  const input = { a: { b: { c: 1 } }, d: [1, 2], e: {} };
  assert.deepEqual(unflatten(flatten(input)), input);
});

test('flatten output is safe for __proto__ keys', () => {
  const input = JSON.parse('{"__proto__": {"x": 1}}');
  const flat = flatten(input);
  assert.equal(Object.prototype.hasOwnProperty.call(flat, '__proto__.x'), true);
  assert.equal(flat['__proto__.x'], 1);
});

test('unflatten output is safe for __proto__ keys', () => {
  const flat = { '__proto__.x': 1 };
  const nested = unflatten(flat);
  assert.equal(Object.prototype.hasOwnProperty.call(nested, '__proto__'), true);
  assert.equal(Object.getPrototypeOf(nested), Object.prototype);
  assert.equal(nested['__proto__'].x, 1);
});
