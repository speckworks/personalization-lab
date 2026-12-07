import { murmur3 } from './hash.js';

/** Resolution of every bucketing decision: 10,000 buckets = 0.01% granularity. */
export const BUCKETS = 10_000;

/**
 * Map a unit (visitor, account, device) into [0, BUCKETS) for a given namespace.
 * Different namespaces give independent buckets for the same unit, so traffic
 * allocation and variant choice never correlate with each other or across tests.
 */
export function bucketFor(namespace, unitId) {
  return murmur3(`${namespace}:${unitId}`) % BUCKETS;
}

/**
 * Throws on a malformed experiment definition. Run this at build/CI time so a
 * typo in a config never reaches production traffic.
 */
export function validateExperiment(exp) {
  const errors = [];
  if (!exp || typeof exp.key !== 'string' || !exp.key) errors.push('missing key');
  if (!Array.isArray(exp?.variants) || exp.variants.length < 2) {
    errors.push('needs at least two variants');
  } else {
    const keys = exp.variants.map((v) => v.key);
    if (new Set(keys).size !== keys.length) errors.push('duplicate variant keys');
    if (exp.variants.some((v) => (v.weight ?? 1) < 0)) errors.push('negative weight');
    if (exp.variants.reduce((s, v) => s + (v.weight ?? 1), 0) <= 0) errors.push('weights sum to zero');
    if (exp.control && !keys.includes(exp.control)) errors.push(`control "${exp.control}" is not a variant`);
  }
  const t = exp?.traffic ?? 1;
  if (typeof t !== 'number' || t < 0 || t > 1) errors.push('traffic must be between 0 and 1');
  if (errors.length) throw new Error(`Invalid experiment "${exp?.key}": ${errors.join('; ')}`);
  return true;
}

/** The variant shown to anyone who is not in the test. Defaults to the first variant. */
export function controlOf(exp) {
  return exp.control ?? exp.variants[0].key;
}

/**
 * Pure assignment: same experiment + same unit => same answer, everywhere.
 *
 * Changing `salt` re-randomizes everyone (use it when restarting a test so
 * returning visitors don't carry over a stale experience).
 *
 * @returns {{ inExperiment: boolean, variant: string }}
 */
export function assign(exp, unitId) {
  const traffic = exp.traffic ?? 1;
  const salt = exp.salt ?? 'v1';

  if (bucketFor(`${exp.key}:${salt}:traffic`, unitId) >= Math.round(traffic * BUCKETS)) {
    return { inExperiment: false, variant: controlOf(exp) };
  }

  const total = exp.variants.reduce((s, v) => s + (v.weight ?? 1), 0);
  const point = (bucketFor(`${exp.key}:${salt}:variant`, unitId) / BUCKETS) * total;
  let cumulative = 0;
  for (const v of exp.variants) {
    cumulative += v.weight ?? 1;
    if (point < cumulative) return { inExperiment: true, variant: v.key };
  }
  return { inExperiment: true, variant: exp.variants[exp.variants.length - 1].key };
}
