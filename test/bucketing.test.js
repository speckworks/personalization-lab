import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assign, validateExperiment } from '../src/bucketing.js';

const exp = (over = {}) => ({
  key: 'hero',
  variants: [{ key: 'control' }, { key: 'treatment' }],
  ...over,
});

const ids = Array.from({ length: 20_000 }, (_, i) => `visitor-${i}`);

test('assignment is deterministic', () => {
  for (const id of ids.slice(0, 500)) assert.deepEqual(assign(exp(), id), assign(exp(), id));
});

test('50/50 split lands within 1.5 points of even', () => {
  const t = ids.filter((id) => assign(exp(), id).variant === 'treatment').length / ids.length;
  assert.ok(Math.abs(t - 0.5) < 0.015, `treatment share ${t}`);
});

test('respects weights', () => {
  const e = exp({ variants: [{ key: 'a', weight: 80 }, { key: 'b', weight: 20 }] });
  const b = ids.filter((id) => assign(e, id).variant === 'b').length / ids.length;
  assert.ok(Math.abs(b - 0.2) < 0.015, `b share ${b}`);
});

test('traffic allocation holds people out and gives them control', () => {
  const e = exp({ traffic: 0.25 });
  const results = ids.map((id) => assign(e, id));
  const inShare = results.filter((r) => r.inExperiment).length / ids.length;
  assert.ok(Math.abs(inShare - 0.25) < 0.015, `in-experiment share ${inShare}`);
  assert.ok(results.filter((r) => !r.inExperiment).every((r) => r.variant === 'control'));
});

test('ramping traffic up keeps everyone already in the test in it', () => {
  const at10 = ids.filter((id) => assign(exp({ traffic: 0.1 }), id).inExperiment);
  assert.ok(at10.every((id) => assign(exp({ traffic: 0.5 }), id).inExperiment));
});

test('a new salt re-randomizes', () => {
  const changed = ids
    .slice(0, 2000)
    .filter((id) => assign(exp(), id).variant !== assign(exp({ salt: 'v2' }), id).variant).length;
  assert.ok(changed > 800 && changed < 1200, `changed ${changed}`);
});

test('experiments bucket independently of each other', () => {
  const a = exp({ key: 'a' });
  const b = exp({ key: 'b' });
  const both = ids.filter((id) => assign(a, id).variant === 'treatment' && assign(b, id).variant === 'treatment');
  assert.ok(Math.abs(both.length / ids.length - 0.25) < 0.015);
});

test('validation catches bad configs', () => {
  assert.throws(() => validateExperiment({ key: 'x', variants: [{ key: 'a' }] }), /two variants/);
  assert.throws(() => validateExperiment(exp({ variants: [{ key: 'a' }, { key: 'a' }] })), /duplicate/);
  assert.throws(() => validateExperiment(exp({ traffic: 1.5 })), /traffic/);
  assert.throws(() => validateExperiment(exp({ control: 'nope' })), /control/);
  assert.ok(validateExperiment(exp()));
});
