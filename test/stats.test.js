import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalCdf,
  normalQuantile,
  sampleSizePerVariant,
  compareConversion,
  sampleRatioMismatch,
} from '../src/stats.js';

const close = (a, b, tol) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test('normal distribution helpers', () => {
  close(normalCdf(0), 0.5, 1e-7);
  close(normalCdf(1.959964), 0.975, 1e-6);
  close(normalQuantile(0.975), 1.959964, 1e-5);
  close(normalQuantile(0.8), 0.841621, 1e-5);
  close(normalQuantile(0.001), -3.090232, 1e-5);
});

test('sample size for a 10% baseline and 10% relative lift', () => {
  // Standard two-proportion formula: ~14,750 per variant at alpha .05, power .8.
  const n = sampleSizePerVariant({ baseline: 0.1, mde: 0.1 });
  assert.ok(n > 14_500 && n < 15_000, `n = ${n}`);
});

test('smaller effects need more traffic', () => {
  assert.ok(sampleSizePerVariant({ baseline: 0.03, mde: 0.05 }) > sampleSizePerVariant({ baseline: 0.03, mde: 0.1 }));
});

test('two-proportion z-test', () => {
  const r = compareConversion({ conversions: 200, visitors: 2000 }, { conversions: 250, visitors: 2000 });
  close(r.relativeLift, 0.25, 1e-9);
  close(r.z, 2.502, 0.01);
  close(r.pValue, 0.0123, 0.001);
  assert.equal(r.significant, true);
  assert.ok(r.ci[0] > 0 && r.ci[1] > r.ci[0]);
});

test('no difference is not significant', () => {
  const r = compareConversion({ conversions: 100, visitors: 1000 }, { conversions: 100, visitors: 1000 });
  assert.equal(r.z, 0);
  assert.equal(r.significant, false);
});

test('sample ratio mismatch flags broken splits', () => {
  assert.ok(sampleRatioMismatch([50_000, 50_200], [1, 1]) > 0.05);
  assert.ok(sampleRatioMismatch([50_000, 52_000], [1, 1]) < 0.001);
});

test('rejects impossible inputs', () => {
  assert.throws(() => compareConversion({ conversions: 5, visitors: 0 }, { conversions: 1, visitors: 10 }));
  assert.throws(() => sampleSizePerVariant({ baseline: 0.6, mde: 1 }));
});
