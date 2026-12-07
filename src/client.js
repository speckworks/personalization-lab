import { assign, controlOf, validateExperiment } from './bucketing.js';
import { matches, DEFAULT_SEGMENTS } from './targeting.js';

const STICKY_KEY = 'pl_assignments';

/**
 * Parse QA overrides from a query string:
 *   ?pl_force=segment-promo:personalized,signup-offer:inline
 * Lets QA, designers and stakeholders preview any variant on any device
 * without touching bucketing or polluting results.
 */
export function parseOverrides(search = '') {
  const raw = new URLSearchParams(search).get('pl_force');
  if (!raw) return {};
  return Object.fromEntries(
    raw
      .split(',')
      .map((pair) => pair.split(':').map((s) => s.trim()))
      .filter(([k, v]) => k && v),
  );
}

/**
 * @param {object} options
 * @param {object[]} options.experiments
 * @param {string} options.unitId  stable id the visitor is bucketed on
 * @param {object} [options.context]  facts for targeting (see visitor.buildContext)
 * @param {Record<string, object>} [options.segments]
 * @param {Storage} [options.storage]  persists assignments across config changes
 * @param {Record<string, string>} [options.overrides]
 * @param {(e: object) => void} [options.onExposure]  fired once per experiment per client
 */
export function createClient({
  experiments,
  unitId,
  context = {},
  segments = DEFAULT_SEGMENTS,
  storage,
  overrides = {},
  onExposure = () => {},
}) {
  if (!unitId) throw new Error('createClient needs a unitId');
  const byKey = new Map();
  for (const exp of experiments) {
    validateExperiment(exp);
    if (byKey.has(exp.key)) throw new Error(`Duplicate experiment key "${exp.key}"`);
    byKey.set(exp.key, exp);
  }
  const exposed = new Set();

  const readSticky = () => {
    try {
      return JSON.parse(storage?.getItem(STICKY_KEY) ?? '{}') ?? {};
    } catch {
      return {};
    }
  };
  const writeSticky = (all) => {
    try {
      storage?.setItem(STICKY_KEY, JSON.stringify(all));
    } catch {
      /* ignore */
    }
  };

  function decide(exp) {
    const variantKeys = exp.variants.map((v) => v.key);

    const forced = overrides[exp.key];
    if (forced && variantKeys.includes(forced)) return { variant: forced, reason: 'override', track: false };

    if (exp.status === 'paused') return { variant: controlOf(exp), reason: 'paused', track: false };
    if (exp.status === 'launched' && exp.winner) return { variant: exp.winner, reason: 'launched', track: false };

    if (!matches(exp.audience, context, segments)) {
      return { variant: controlOf(exp), reason: 'not_targeted', track: false };
    }

    // Sticky assignments keep a visitor's experience stable if weights change
    // mid-test (e.g. ramping 10% -> 50%). A new salt deliberately breaks this.
    const salt = exp.salt ?? 'v1';
    const sticky = readSticky();
    const saved = sticky[exp.key];
    if (saved && saved.salt === salt && variantKeys.includes(saved.variant)) {
      return { variant: saved.variant, reason: 'sticky', track: true };
    }

    const { inExperiment, variant } = assign(exp, unitId);
    if (!inExperiment) return { variant, reason: 'not_allocated', track: false };

    sticky[exp.key] = { variant, salt };
    writeSticky(sticky);
    return { variant, reason: 'assigned', track: true };
  }

  return {
    /**
     * Decide the variant for an experiment and log one exposure the first time
     * a tracked visitor actually sees it. Call this where the experience
     * renders, not on page load, so exposure means "saw it".
     */
    getVariant(key, { trackExposure = true } = {}) {
      const exp = byKey.get(key);
      if (!exp) return { key, variant: null, reason: 'unknown_experiment' };
      const { variant, reason, track } = decide(exp);
      if (track && trackExposure && !exposed.has(key)) {
        exposed.add(key);
        onExposure({ experimentKey: key, variantKey: variant, unitId, reason });
      }
      return { key, variant, reason };
    },

    /** Everything at once, for debug panels and server-side rendering. No exposures fired. */
    getAll() {
      return [...byKey.keys()].map((k) => this.getVariant(k, { trackExposure: false }));
    },
  };
}
