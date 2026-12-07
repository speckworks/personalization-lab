/**
 * Send exposures to a GA4 / Google Tag Manager dataLayer.
 *
 * Uses the `experience_impression` event with `exp_variant_string`, the shape
 * GA4 recognises for experiments, plus explicit keys for easier reporting.
 * Swap this adapter for Segment, Amplitude, Adobe or a warehouse endpoint
 * without touching the client.
 */
export function dataLayerExposure(dataLayer = (globalThis.dataLayer ??= []), prefix = 'PL') {
  return ({ experimentKey, variantKey }) => {
    dataLayer.push({
      event: 'experience_impression',
      exp_variant_string: `${prefix}-${experimentKey}-${variantKey}`,
      experiment_key: experimentKey,
      variant_key: variantKey,
    });
  };
}

/** Conversion events carry no experiment info; analysis joins on the visitor. */
export function trackConversion(dataLayer, name, params = {}) {
  dataLayer.push({ event: name, ...params });
}
