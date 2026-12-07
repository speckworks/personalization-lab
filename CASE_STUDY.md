# Case study: Personalization and experimentation across eight retail brands

**John Speck** · Software Developer, Personalization & Experimentation · May 2022 to present

> **About this write-up.** It describes work I did for a multi-brand specialty retailer. It contains no
> proprietary code, data, screenshots, vendor configuration or internal names. Results are given as I
> report them on my résumé. The code in this repository is a clean-room reimplementation of general
> industry patterns, written from scratch on my own time with a fictional brand and fake data.

---

## At a glance

| | |
|---|---|
| **Scope** | 8 retail brands on a shared e-commerce platform |
| **Testing** | 100+ A/B and multivariate tests designed, built and shipped |
| **Revenue** | Part of the team behind an eight-figure annual revenue lift |
| **Performance** | ~20% improvement in Cumulative Layout Shift and load time |
| **Team velocity** | Build time down 60–80%; build-to-launch from weeks to days with AI-assisted workflows |

## The problem

Running personalization for eight brands from one team creates a set of competing pressures:

- **Velocity.** Marketing and merchandising want a steady stream of tests. Each brand has its own look
  and audience, so the same idea gets rebuilt again and again.
- **Performance.** Every test adds code to the page. Tests that inject content late make the page jump,
  which hurts Core Web Vitals, SEO and the conversion rate the test is trying to improve.
- **Relevance.** First-time and returning visitors were often shown the same message, even though they
  want different things.
- **Trust in results.** A test is only worth running if the assignment, exposure tracking and analysis
  can be trusted.

## What I did

### 1. Shipped a high-volume testing program

I built and launched more than 100 A/B and multivariate tests across all eight brands. They covered
promotional messaging, page modules and conversion flows. The work ran from development through QA and
launch, in partnership with marketing, design and analytics.

### 2. Segment-aware messaging for new and returning visitors

I built promotional messaging that changes with the visitor's relationship to the brand. A first-time
visitor sees an introductory offer. A returning visitor sees a message that recognizes they've been
there before.

*In this repo:* [`src/targeting.js`](src/targeting.js) and [`src/visitor.js`](src/visitor.js) define the
segments. The `segment-promo` experiment in the [demo](demo/) shows both experiences.

### 3. Made testing faster for users, not slower

I improved Cumulative Layout Shift and load time by about 20%. Personalized content shouldn't cost
page speed.

*In this repo:* experiment slots reserve their space up front, so no variant moves the page. The
anti-flicker guard hides only the slots being tested, never the whole page, and has a hard timeout. See
[`demo/index.html`](demo/index.html) and [`demo/styles.css`](demo/styles.css).

### 4. Cross-team features

- Large feature modules for the **My Account** page.
- A streamlined **email signup overlay**, built with the Email team.
- Reused backend logic from an existing Vue component inside **Salesforce Marketing Cloud** templates,
  instead of maintaining two copies.

*In this repo:* the `signup-offer` experiment compares an interrupting modal with an inline offer in
reserved space, and only new visitors are targeted.

### 5. AI-assisted engineering workflow

I brought Claude Code and GitHub Copilot into the team's daily work and built tooling around them:

- **A personalization MCP server** that helps develop and debug Salesforce Marketing Cloud templates.
- **Shareable repo templates**, so a new test starts from a known-good structure instead of a copy-paste.
- **A curated library of skills** drawn from patterns the team repeated across brands and treatments.

The result: about a dozen common templates standardized across brands and page types, build time down
60–80%, and build-to-launch cut from weeks to days for a four-developer team.

## What I'd emphasize to another team

1. **Make assignment deterministic.** Hash-based bucketing gives every visitor the same experience on
   every page and every visit, with no lookup and no flicker from waiting on a network call.
2. **Treat a test's footprint on page speed as part of the test.** A variant that shifts the layout
   carries its own performance penalty, which muddies the result.
3. **Standardize the boring parts.** Templates and shared patterns turn eight brand-specific builds into
   one build with eight configurations. That's where most of the speed came from.
4. **Log exposure when the visitor actually sees the experience,** not when the page loads. Otherwise
   people who never saw the change get counted in the results.

## How this repository maps to the work

| Pattern | Where |
|---|---|
| Deterministic bucketing, weighted variants, traffic ramps | [`src/bucketing.js`](src/bucketing.js) |
| Audience rules as config (new / returning / device / UTM) | [`src/targeting.js`](src/targeting.js) |
| Sticky assignment, QA preview overrides, paused / launched states | [`src/client.js`](src/client.js) |
| GA4 `experience_impression` exposure events | [`src/analytics.js`](src/analytics.js) |
| Sample size, significance, sample-ratio-mismatch check | [`src/stats.js`](src/stats.js) |
| CLS-safe slots and scoped anti-flicker | [`demo/`](demo/) |
