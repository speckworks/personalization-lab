/**
 * Audience targeting as plain data, so marketers' audiences can live in config
 * (JSON, a CMS field, a feature-flag service) instead of in code.
 *
 *   { attr: 'visitCount', op: 'gte', value: 2 }
 *   { all: [ruleA, ruleB] }   { any: [ruleA, ruleB] }   { not: rule }
 *   { segment: 'returning' }  // named, reusable audience
 */

const OPS = {
  eq: (a, b) => a === b,
  neq: (a, b) => a !== b,
  gt: (a, b) => a > b,
  gte: (a, b) => a >= b,
  lt: (a, b) => a < b,
  lte: (a, b) => a <= b,
  in: (a, b) => Array.isArray(b) && b.includes(a),
  contains: (a, b) => (typeof a === 'string' || Array.isArray(a)) && a.includes(b),
  exists: (a, b = true) => (a !== undefined && a !== null) === b,
};

/** Read a dotted path such as "utm.source" from the context object. */
function read(context, path) {
  return path.split('.').reduce((obj, k) => (obj == null ? undefined : obj[k]), context);
}

/**
 * @param {object|undefined} rule
 * @param {object} context  facts about the visitor right now
 * @param {Record<string, object>} [segments]  named rules
 * @returns {boolean}
 */
export function matches(rule, context, segments = {}, _depth = 0) {
  if (rule == null) return true; // no audience = everyone
  if (_depth > 20) throw new Error('Targeting rule nests too deeply (segment cycle?)');
  const next = (r) => matches(r, context, segments, _depth + 1);

  if (rule.all) return rule.all.every(next);
  if (rule.any) return rule.any.some(next);
  if (rule.not) return !next(rule.not);
  if (rule.segment) {
    if (!(rule.segment in segments)) throw new Error(`Unknown segment "${rule.segment}"`);
    return next(segments[rule.segment]);
  }

  const op = OPS[rule.op];
  if (!op) throw new Error(`Unknown operator "${rule.op}"`);
  return op(read(context, rule.attr), rule.value);
}

/** Audiences most retail programs start with. Extend or replace freely. */
export const DEFAULT_SEGMENTS = {
  new: { attr: 'visitCount', op: 'lte', value: 1 },
  returning: { attr: 'visitCount', op: 'gte', value: 2 },
  mobile: { attr: 'device', op: 'eq', value: 'mobile' },
  fromEmail: { attr: 'utm.medium', op: 'eq', value: 'email' },
};
