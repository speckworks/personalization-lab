import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matches, DEFAULT_SEGMENTS } from '../src/targeting.js';

const ctx = { visitCount: 3, device: 'mobile', utm: { medium: 'email', source: 'weekly' } };

test('no audience means everyone', () => {
  assert.equal(matches(undefined, ctx), true);
});

test('operators', () => {
  assert.equal(matches({ attr: 'visitCount', op: 'gte', value: 2 }, ctx), true);
  assert.equal(matches({ attr: 'visitCount', op: 'lt', value: 2 }, ctx), false);
  assert.equal(matches({ attr: 'device', op: 'in', value: ['mobile', 'tablet'] }, ctx), true);
  assert.equal(matches({ attr: 'utm.source', op: 'contains', value: 'week' }, ctx), true);
  assert.equal(matches({ attr: 'utm.campaign', op: 'exists' }, ctx), false);
});

test('all / any / not compose', () => {
  const rule = {
    all: [{ segment: 'returning' }, { not: { segment: 'fromEmail' } }],
  };
  assert.equal(matches(rule, ctx, DEFAULT_SEGMENTS), false);
  assert.equal(matches({ any: [rule, { segment: 'mobile' }] }, ctx, DEFAULT_SEGMENTS), true);
});

test('default new / returning segments are mutually exclusive', () => {
  for (const visitCount of [1, 2, 5]) {
    const c = { visitCount };
    assert.notEqual(matches({ segment: 'new' }, c, DEFAULT_SEGMENTS), matches({ segment: 'returning' }, c, DEFAULT_SEGMENTS));
  }
});

test('errors on unknown operators, segments and cycles', () => {
  assert.throws(() => matches({ attr: 'x', op: 'regex', value: 'a' }, ctx), /operator/);
  assert.throws(() => matches({ segment: 'vip' }, ctx, {}), /Unknown segment/);
  assert.throws(() => matches({ segment: 'a' }, ctx, { a: { segment: 'a' } }), /nests too deeply/);
});
