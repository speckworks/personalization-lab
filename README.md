# personalization-lab

A small, zero-dependency toolkit for **A/B testing and personalization on the web**. It handles
deterministic bucketing, audience targeting, exposure tracking and test statistics. It comes with a
storefront demo you can click through.

**[Read the case study →](CASE_STUDY.md)** It covers four years of personalization and experimentation
work across eight retail brands. This repo is a clean-room version of the patterns behind that work.

![Demo storefront as a returning visitor, with the lab panel showing assignments and dataLayer events](docs/returning-visitor.png)

## Try the demo

```bash
git clone https://github.com/speckworks/personalization-lab
cd personalization-lab
npm run demo        # http://localhost:5173/demo/
```

No install step. Things to try:

- **Simulate return visit** and watch the hero switch from a first-order offer to a "welcome back"
  message that names the product you last looked at.
- Use the **preview chips** (`?pl_force=segment-promo:personalized`) to see any variant without
  affecting results.
- Watch the **dataLayer** log: exposure fires once, at the moment a variant is visible.
- Use the **sample-size calculator** to see how long a test needs to run.

## Use the library

```js
import { createClient, trackVisit, buildContext, dataLayerExposure, parseOverrides } from './src/index.js';

const visitor = trackVisit(localStorage);

const client = createClient({
  unitId: visitor.id,
  context: buildContext(visitor, { url: location.href, userAgent: navigator.userAgent }),
  storage: localStorage,
  overrides: parseOverrides(location.search),
  onExposure: dataLayerExposure(),
  experiments: [
    {
      key: 'signup-offer',
      audience: { segment: 'new' },   // or { all: [...] }, { any: [...] }, { attr, op, value }
      traffic: 0.5,                   // ramp safely; people already in stay in
      variants: [{ key: 'modal' }, { key: 'inline' }],
    },
  ],
});

const { variant } = client.getVariant('signup-offer'); // logs exposure once
```

Analyzing results:

```js
import { compareConversion, sampleSizePerVariant, sampleRatioMismatch } from './src/stats.js';

sampleSizePerVariant({ baseline: 0.03, mde: 0.10 });        // visitors needed per variant
compareConversion({ conversions: 412, visitors: 13800 },
                  { conversions: 468, visitors: 13750 });   // lift, CI, p-value
sampleRatioMismatch([13800, 13750], [1, 1]);                // p < .001 → tracking is broken
```

## Design decisions

- **Hash, don't store.** MurmurHash3 on `experiment:salt:visitor` gives the same answer in the
  browser, on the server or at the edge, with no lookup. Traffic allocation and variant choice use
  separate hashes, so ramping 10% → 50% never reshuffles people already in the test.
- **Sticky on top of the hash.** Assignments are also saved, so changing weights mid-test doesn't move
  anyone. Changing the `salt` restarts the test on purpose.
- **Audiences are data.** Targeting rules are plain JSON, so they can live in a CMS or flag service and
  be validated in CI.
- **Exposure means "saw it".** Deciding a variant and logging it are separate steps, so a modal that
  never opens is never counted.
- **QA overrides never pollute data.** Forced variants are never tracked.
- **Page speed is part of the test.** Slots reserve their space and the anti-flicker guard is scoped and
  time-boxed.
- **Fail open.** Blocked storage, corrupted state or an unknown experiment fall back to control
  instead of breaking the page.

## Project layout

```
src/        library (ES modules, no dependencies)
demo/       fictional "Juniper Row" storefront
test/       node:test suite (npm test)
scripts/    zero-dependency static server for the demo
```

## Tests

```bash
npm test
```

34 tests covering published MurmurHash3 vectors, split accuracy over 20,000 simulated visitors,
ramp stability, targeting logic, exposure de-duplication, sticky assignments and the statistics.

## License

MIT
