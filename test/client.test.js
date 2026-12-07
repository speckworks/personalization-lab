import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient, parseOverrides } from '../src/client.js';
import { trackVisit, buildContext } from '../src/visitor.js';
import { dataLayerExposure } from '../src/analytics.js';

function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

const experiments = [
  {
    key: 'welcome-back',
    audience: { segment: 'returning' },
    variants: [{ key: 'control' }, { key: 'personalized' }],
  },
  { key: 'paused-test', status: 'paused', variants: [{ key: 'control' }, { key: 'b' }] },
  { key: 'shipped', status: 'launched', winner: 'b', variants: [{ key: 'control' }, { key: 'b' }] },
];

test('untargeted visitors get control and fire no exposure', () => {
  const events = [];
  const client = createClient({ experiments, unitId: 'u1', context: { visitCount: 1 }, onExposure: (e) => events.push(e) });
  assert.deepEqual(client.getVariant('welcome-back'), { key: 'welcome-back', variant: 'control', reason: 'not_targeted' });
  assert.equal(events.length, 0);
});

test('targeted visitors are assigned and exposure fires exactly once', () => {
  const events = [];
  const client = createClient({ experiments, unitId: 'u1', context: { visitCount: 4 }, onExposure: (e) => events.push(e) });
  const first = client.getVariant('welcome-back');
  client.getVariant('welcome-back');
  client.getVariant('welcome-back');
  assert.equal(first.reason, 'assigned');
  assert.equal(events.length, 1);
  assert.equal(events[0].variantKey, first.variant);
});

test('overrides win and are never tracked', () => {
  const events = [];
  const client = createClient({
    experiments,
    unitId: 'u1',
    context: { visitCount: 1 },
    overrides: parseOverrides('?pl_force=welcome-back:personalized'),
    onExposure: (e) => events.push(e),
  });
  assert.equal(client.getVariant('welcome-back').variant, 'personalized');
  assert.equal(events.length, 0);
});

test('invalid override values are ignored', () => {
  const client = createClient({ experiments, unitId: 'u1', context: { visitCount: 1 }, overrides: { 'welcome-back': 'nope' } });
  assert.equal(client.getVariant('welcome-back').reason, 'not_targeted');
});

test('paused and launched experiments', () => {
  const client = createClient({ experiments, unitId: 'u1' });
  assert.equal(client.getVariant('paused-test').variant, 'control');
  assert.deepEqual(client.getVariant('shipped'), { key: 'shipped', variant: 'b', reason: 'launched' });
});

test('sticky assignment survives a weight change', () => {
  const storage = memoryStorage();
  const v1 = createClient({ experiments, unitId: 'u7', context: { visitCount: 2 }, storage }).getVariant('welcome-back');
  const reweighted = [{ ...experiments[0], variants: [{ key: 'control', weight: 1 }, { key: 'personalized', weight: 99 }] }];
  const v2 = createClient({ experiments: reweighted, unitId: 'u7', context: { visitCount: 2 }, storage }).getVariant('welcome-back');
  assert.equal(v2.variant, v1.variant);
  assert.equal(v2.reason, 'sticky');
});

test('unknown experiments return null instead of throwing', () => {
  const client = createClient({ experiments, unitId: 'u1' });
  assert.equal(client.getVariant('nope').variant, null);
});

test('rejects duplicate experiment keys', () => {
  assert.throws(() => createClient({ experiments: [experiments[0], experiments[0]], unitId: 'u1' }), /Duplicate/);
});

test('visitor tracking counts a new visit after 30 idle minutes', () => {
  const storage = memoryStorage();
  const t0 = 1_700_000_000_000;
  assert.equal(trackVisit(storage, t0).visitCount, 1);
  assert.equal(trackVisit(storage, t0 + 10 * 60_000).visitCount, 1);
  assert.equal(trackVisit(storage, t0 + 50 * 60_000).visitCount, 2);
});

test('visitor tracking survives corrupted storage', () => {
  const storage = memoryStorage();
  storage.setItem('pl_visitor', '{not json');
  assert.equal(trackVisit(storage).visitCount, 1);
});

test('context reads utm params and device', () => {
  const ctx = buildContext(
    { visitCount: 2, firstSeen: 0, lastSeen: 3 * 86_400_000 },
    { url: 'https://shop.example/?utm_medium=email&utm_source=weekly', userAgent: 'Mozilla/5.0 (iPhone)' },
  );
  assert.equal(ctx.utm.medium, 'email');
  assert.equal(ctx.device, 'mobile');
  assert.equal(ctx.daysSinceFirstVisit, 3);
});

test('dataLayer adapter pushes GA4 experience_impression events', () => {
  const dl = [];
  dataLayerExposure(dl)({ experimentKey: 'welcome-back', variantKey: 'personalized' });
  assert.deepEqual(dl[0], {
    event: 'experience_impression',
    exp_variant_string: 'PL-welcome-back-personalized',
    experiment_key: 'welcome-back',
    variant_key: 'personalized',
  });
});
