# Architecture

## Principles

1. **Explainability first** — every output traces to dictionary matches and a
   published formula; no black box.
2. **Privacy by architecture** — static site, no backend, no analytics; CV
   text is processed in memory and never transmitted or stored.
3. **Zero dependencies** — plain HTML, CSS, and ES modules; nothing to install
   and nothing to break.
4. **Honesty in product copy** — the UI and README state plainly that the
   system is rule-based and that suggestions must be verified.

## Structure

```
skillbridge-ai/
├── index.html            # Page structure and copy
├── src/
│   ├── skills.js         # Skill taxonomy (data only)
│   ├── analyzer.js       # Pure analysis logic (no DOM access)
│   ├── app.js            # DOM wiring, rendering, sample data
│   └── styles.css        # Responsive styling
├── tests/
│   └── analyzer.test.js  # node:test unit tests for analyzer.js
└── docs/
    ├── METHODOLOGY.md    # Scoring specification and limitations
    └── ARCHITECTURE.md   # This file
```

## Data flow

`app.js` collects the two texts and calls `analyze(cv, job, role)` from
`analyzer.js`, which returns a single result object (score, components,
matched/missing skills, categories, bullets, questions). Rendering is a pure
function of that object. `buildReport(result)` serialises the same object to
Markdown for copy/download, so the on-screen view and the exported report can
never disagree.

## Key decisions

- **Pure logic module** — `analyzer.js` has no DOM or browser dependencies, so
  it is unit-tested directly under Node and could be reused server-side later.
- **Taxonomy as data** — adding a skill is a one-line data change in
  `skills.js`; extraction, scoring, and UI update automatically.
- **Word-boundary alias matching** — avoids false positives from substrings
  ("reacting" ≠ React) while supporting aliases with symbols (`C#`, `.NET`,
  `CI/CD`) via lookaround-based patterns.
- **Weighted, capped components** — each component is normalised to 0–1 before
  weighting, keeping the total interpretable as points out of 100.

## Testing

`npm test` runs the Node test runner against `analyzer.js`: alias extraction,
word boundaries, priority ordering, score bounds and weighting, empty-input
safety, fabrication-safe bullets, interview question generation, and report
framing. `npm run check` syntax-checks every JavaScript file.

## Future work

- Optional, clearly labelled semantic matching evaluated against this
  rule-based baseline (precision/recall on a labelled CV–job dataset).
- Local PDF/DOCX parsing for CV import.
- Taxonomy packs per industry, contributed as data pull requests.
