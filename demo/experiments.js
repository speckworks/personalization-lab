// Experiment definitions for the demo storefront. In production this would be
// JSON from a CMS, a flag service or a build step, validated in CI.
export const experiments = [
  {
    key: 'segment-promo',
    description: 'Same hero for everyone vs. messaging tailored to new and returning visitors',
    variants: [
      { key: 'control', weight: 50 },
      { key: 'personalized', weight: 50 },
    ],
  },
  {
    key: 'signup-offer',
    description: 'Interrupting email modal vs. an inline offer in reserved space (new visitors only)',
    audience: { segment: 'new' },
    traffic: 0.8,
    variants: [
      { key: 'modal', weight: 50 },
      { key: 'inline', weight: 50 },
    ],
  },
];
