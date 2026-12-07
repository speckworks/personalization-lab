/**
 * The statistics a front-end experimentation engineer actually needs day to
 * day: "how long do we have to run this?" and "is this result real?"
 * Fixed-horizon, two-sided tests on conversion rates.
 */

/** Standard normal CDF (Abramowitz & Stegun 7.1.26, |error| < 1.5e-7). */
export function normalCdf(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const poly =
    t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

/** Inverse standard normal CDF (Acklam's rational approximation). */
export function normalQuantile(p) {
  if (p <= 0 || p >= 1) throw new RangeError('p must be in (0, 1)');
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  if (p < lo) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - lo) return -normalQuantile(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/**
 * Visitors needed in EACH variant to detect a relative lift of `mde` over
 * `baseline` with the given significance and power.
 *
 * sampleSizePerVariant({ baseline: 0.03, mde: 0.10 }) // 3% CVR, detect a 10% relative lift
 */
export function sampleSizePerVariant({ baseline, mde, alpha = 0.05, power = 0.8 }) {
  if (!(baseline > 0 && baseline < 1)) throw new RangeError('baseline must be in (0, 1)');
  const p1 = baseline;
  const p2 = baseline * (1 + mde);
  if (!(p2 > 0 && p2 < 1) || p1 === p2) throw new RangeError('mde gives an impossible target rate');
  const zA = normalQuantile(1 - alpha / 2);
  const zB = normalQuantile(power);
  const pBar = (p1 + p2) / 2;
  const n =
    (zA * Math.sqrt(2 * pBar * (1 - pBar)) + zB * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2;
  return Math.ceil(n);
}

/**
 * Two-proportion z-test.
 *
 * @param {{conversions:number, visitors:number}} control
 * @param {{conversions:number, visitors:number}} treatment
 */
export function compareConversion(control, treatment, { alpha = 0.05 } = {}) {
  for (const g of [control, treatment]) {
    if (!(g.visitors > 0) || g.conversions < 0 || g.conversions > g.visitors) {
      throw new RangeError('each group needs visitors > 0 and 0 <= conversions <= visitors');
    }
  }
  const pA = control.conversions / control.visitors;
  const pB = treatment.conversions / treatment.visitors;
  const pooled = (control.conversions + treatment.conversions) / (control.visitors + treatment.visitors);
  const sePooled = Math.sqrt(pooled * (1 - pooled) * (1 / control.visitors + 1 / treatment.visitors));
  const z = sePooled === 0 ? 0 : (pB - pA) / sePooled;
  const pValue = 2 * (1 - normalCdf(Math.abs(z)));

  const seDiff = Math.sqrt((pA * (1 - pA)) / control.visitors + (pB * (1 - pB)) / treatment.visitors);
  const margin = normalQuantile(1 - alpha / 2) * seDiff;

  return {
    controlRate: pA,
    treatmentRate: pB,
    absoluteLift: pB - pA,
    relativeLift: pA === 0 ? null : (pB - pA) / pA,
    ci: [pB - pA - margin, pB - pA + margin],
    z,
    pValue,
    significant: pValue < alpha,
  };
}

/**
 * Sample ratio mismatch check. If a 50/50 test comes back 52/48 on big
 * numbers, assignment or tracking is broken and the result can't be trusted.
 * Chi-square goodness of fit, returns the p-value.
 */
export function sampleRatioMismatch(observed, expectedWeights) {
  const total = observed.reduce((s, n) => s + n, 0);
  const wTotal = expectedWeights.reduce((s, w) => s + w, 0);
  const chi = observed.reduce((s, n, i) => {
    const e = (total * expectedWeights[i]) / wTotal;
    return s + (n - e) ** 2 / e;
  }, 0);
  const df = observed.length - 1;
  // Wilson–Hilferty approximation of the chi-square upper tail.
  const x = (Math.cbrt(chi / df) - (1 - 2 / (9 * df))) / Math.sqrt(2 / (9 * df));
  return 1 - normalCdf(x);
}
