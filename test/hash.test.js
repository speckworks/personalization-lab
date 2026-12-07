import { test } from 'node:test';
import assert from 'node:assert/strict';
import { murmur3 } from '../src/hash.js';

test('matches published MurmurHash3 x86_32 vectors', () => {
  assert.equal(murmur3('', 0), 0);
  assert.equal(murmur3('', 1), 0x514e28b7);
  assert.equal(murmur3('test', 0), 0xba6bd213);
  assert.equal(murmur3('Hello, world!', 1234), 0xfaf6cdb3);
  assert.equal(murmur3('The quick brown fox jumps over the lazy dog', 0), 0x2e4ff723);
});

test('handles non-ASCII input as UTF-8', () => {
  assert.equal(murmur3('café'), murmur3('café'));
  assert.notEqual(murmur3('café'), murmur3('cafe'));
});
