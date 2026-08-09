# HR Digital Twin — Training & Practice Platform

A browser app for training HR professionals on core People Analytics methods,
built so the same tool can go straight into real workplace use afterward —
because every module runs on aggregate rates and ratios, never individual
employee records.

## The six modules

Each module works two ways: **adjust the sliders** to simulate a scenario, or
**upload a CSV** of your own real (aggregate) numbers to see the same charts
built from your actual data. Every module shows a "Download sample template"
link so you know exactly what columns are expected.

1. **Recruitment & Hiring** — funnel conversion, time-to-hire, cost-per-hire.
   Upload: one row of real stage counts (applied/screened/interviewed/offered/hired).
2. **Performance Management** — rating-cycle calibration against a target
   distribution, and a 9-box performance/potential grid.
   Upload: one row per employee, `rating` (required) + `potential` (optional).
3. **Engagement & Attrition Risk** — a transparent, weighted risk score
   (documented formula, not a trained model) plus a risk-segmented workforce
   attrition forecast.
   Upload: one row per employee — engagement score, manager rating, comp
   ratio, months since promotion, tenure.
4. **Compensation & Benefits** — compa-ratio, range penetration, a total
   rewards breakdown, and a merit-cycle budget simulator.
   Upload: one row per employee — salary and salary band (min/mid/max).
5. **Learning & Development** — skill-gap radar chart, training hours/cost,
   and a relative ROI index.
   Upload: one row per employee, skill1–skill5 (0–5 scale); required levels
   stay a manual input (they describe a role, not a person).
6. **Workforce Planning** — month-by-month headcount and cost trajectory,
   time-to-target-headcount, and span of control.
   Upload: historical (month, headcount) pairs, overlaid on the projection.

## Running it

```bash
npm install
npm run dev       # local dev server
# or
npm run build     # production build to dist/
npm run preview   # serve the production build locally
```

Requires Node.js 18+.

## Why aggregate data only — even with uploads

Every module accepts a CSV upload now, but the shape of what's accepted is
still deliberately constrained:

- **Uploaded files are parsed entirely in your browser** using the
  PapaParse library — nothing is ever sent to a server, an API, or anywhere
  outside the tab you're using. There's no backend in this app at all.
- **Only aggregates and per-row computed scores are ever displayed** — a
  compa-ratio, a risk score, a bucketed count. The app never shows or stores
  a name, ID, or any other identifying field, and doesn't ask for one in any
  required column.
- **Nothing persists** — refresh the page and the uploaded data is gone.
  There's no database, no localStorage, no export of raw rows.

That combination is what keeps this safe for a training room (upload a
fictional roster, experiment freely) and legitimately useful back at a real
desk (upload a real team's numbers, get real answers) without turning this
into a system that needs a formal data-protection review to operate.

If you eventually want persistence, multi-user shared data, or fields like
employee name/ID for lookup, that's a meaningfully different (and more
sensitive) build — happy to help design that separately, with proper
consent and data-handling safeguards, if/when it's needed.

## Honest scope of the models

Every module documents its own formula in an in-app "How this is calculated"
panel. None of these are trained machine-learning models — they're
transparent, adjustable heuristics based on standard HR/People Analytics
methods (funnel conversion math, compa-ratio, 9-box grids, span of control,
etc.). A few things worth knowing before using this for real decisions:

- **Attrition risk weights** (`src/lib/attrition.js`) are a reasonable
  starting point, not validated against your organization's actual drivers
  — recalibrate them with real (aggregate) outcome data before relying on
  them.
- **Learning & Development ROI** is a relative index for comparing training
  options against each other, not a finance-grade ROI calculation.
- **Performance ratings** in the calibration module are synthetically
  generated (seeded, reproducible) for training purposes — not real
  appraisal data.

## Project structure

```
src/
  lib/                     # pure logic — unit tested independently of the UI
    recruitment.js, performance.js, attrition.js,
    compensation.js, learning.js, workforce.js
  components/
    Home.jsx, Shell.jsx
    modules/                 # one file per HR module
    ui/Primitives.jsx        # Card, Badge, Button, Slider, ProgressBar
    ui/MethodNote.jsx        # the "How this is calculated" expandable panel
tests/
  run_tests.mjs            # node-run unit tests for lib/ (43 assertions)
```

Run the tests any time with:

```bash
node tests/run_tests.mjs
```

## Design system

Navy-and-teal theme (distinct from the maroon/gold FDP deck, since this
platform is meant for a broader HR audience beyond the RUAS induction
session): `#143a5c` (navy), `#14b8a6` (teal), Space Grotesk for headings,
Inter for body text, JetBrains Mono for data/numbers.
