# SkillBridge AI — Explainable CV-to-Job Match Analyzer

**See exactly how a CV matches a job description — and why.**

SkillBridge AI compares a CV with a job description and produces an explainable
match score, a prioritised list of missing skills, honest CV bullet suggestions,
and interview preparation questions. It runs entirely in the browser: no
account, no server, no uploads, no tracking.

> **Honest by design.** Despite the name, this project is a transparent
> **rule-based demo**, not a trained AI/ML model. Every score is produced by a
> curated skill dictionary and a published weighting formula
> ([docs/METHODOLOGY.md](docs/METHODOLOGY.md)), so any result can be traced back
> to the exact words that produced it. It supports job seekers; it does not
> make hiring decisions.

## Features

- **Skill extraction** — a curated taxonomy of 100+ skills across languages,
  frontend, backend, data & AI, cloud/DevOps, quality, and professional skills,
  matched on word boundaries with alias support (e.g. `JS` → JavaScript,
  `postgres` → PostgreSQL).
- **Required vs preferred detection** — skills appearing in "must have /
  essential" language are prioritised above "nice to have / bonus" skills.
- **Explainable score (0–100)** with a visible breakdown:
  - Skill coverage — 60%
  - Required-skill coverage — 20%
  - Keyword alignment — 10%
  - Evidence strength — 10%
- **Matched / missing skill chips**, grouped by category, with mention counts
  in both documents.
- **Tailored bullet suggestions that never fabricate experience** — weak
  phrasing ("Responsible for…") is rephrased with stronger verbs, and evidence
  prompts use only skills already present in the CV. Outcomes are bracketed
  placeholders the user must verify.
- **Interview preparation** — evidence questions for matched skills and honest
  gap questions for missing ones.
- **Copyable Markdown report** with copy-to-clipboard and `.md` download.
- **Sample data** so the app can be evaluated in one click.
- **Privacy-first** — all analysis happens locally; CV text never leaves the device.
- Responsive, accessible UI (labels, focus states, live results region).

## Quick start

No build step and no dependencies. Serve the folder with any static server:

```bash
npm run serve
# then open http://localhost:8000
```

Or simply open `index.html` in a modern browser (ES modules require serving
over HTTP in some browsers, so the local server is recommended).

## Tests

```bash
npm test     # node:test suite for extraction, scoring, bullets, report
npm run check
```

## How it works

```
CV text ──────┐
              ├─► extractSkills() ─► matched / missing ─► weighted score
Job text ─────┘        (dictionary)     (priority)         + explanations
                                                              │
                          bullets · interview questions · Markdown report
```

- `src/skills.js` — the skill taxonomy (canonical names, categories, aliases).
- `src/analyzer.js` — pure, testable analysis logic: extraction, priority
  classification, scoring, bullet suggestions, interview questions, report.
- `src/app.js` — DOM wiring and rendering.
- `tests/analyzer.test.js` — unit tests for the analysis logic.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for design decisions and
[docs/METHODOLOGY.md](docs/METHODOLOGY.md) for the scoring formula, worked
example, and limitations.

## Limitations

- Dictionary matching cannot understand context, seniority, or recency; a skill
  mentioned once counts as evidenced, and synonyms outside the taxonomy are missed.
- Scores are a tailoring aid for applicants, **not** a measure of candidate
  quality and never a substitute for human judgement.
- Bullet suggestions are prompts, not facts: users must only keep claims they
  can evidence in an interview.

## Roadmap

- Expand taxonomy with community contributions and per-industry packs.
- Optional semantic matching behind a clearly labelled experimental flag,
  benchmarked against the rule-based baseline.
- PDF/DOCX CV import with local parsing.
- Skill-gap learning paths linked to reputable free resources.

## License

MIT — see [LICENSE](LICENSE).
