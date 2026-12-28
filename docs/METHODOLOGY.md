# Methodology

SkillBridge AI is deliberately transparent: this document is the complete
specification of how every number in the app is produced. There is no trained
model, no embeddings, and no hidden inference.

## 1. Skill extraction

Both texts are scanned against the taxonomy in `src/skills.js`. Each skill has
a canonical name, a category, and aliases. An alias matches when it appears
case-insensitively on word boundaries, so `JS` and `JavaScript` both count as
JavaScript, while "javascripting" and "reacting" do not match JavaScript or
React. Mention counts are kept for both documents.

## 2. Priority classification

Job-description lines (split on newlines and sentence boundaries) are checked
for cue phrases:

- **Required** — "required", "must have", "essential", "proven experience", …
- **Preferred** — "nice to have", "bonus", "desirable", "a plus", …
- **Core** — skills named without either cue.

Missing skills are listed required-first, then core, then preferred, ordered
by mention frequency within each group.

## 3. Score formula

| Component | Weight | Definition |
| --- | ---: | --- |
| Skill coverage | 60% | Matched job skills ÷ all detected job skills |
| Required-skill coverage | 20% | Matched required skills ÷ required skills (mirrors skill coverage if no required language is detected) |
| Keyword alignment | 10% | Share of the job description's 25 most frequent content words (stopwords removed) that also appear in the CV |
| Evidence strength | 10% | Share of matched skills mentioned at least twice in the CV |

`score = round(60·coverage + 20·required + 10·keywords + 10·evidence)`

Bands: 80+ Strong match · 60–79 Good match · 40–59 Partial match · below 40 Low match.

### Worked example

A job description names 10 skills; the CV evidences 7 of them, including 3 of
4 required skills. 15 of the top 25 keywords appear in the CV, and 4 of the 7
matched skills are mentioned twice or more.

`score = round(60×0.70 + 20×0.75 + 10×0.60 + 10×0.57) = round(42 + 15 + 6 + 5.7) = 69` → Good match.

## 4. Bullet suggestions

Two kinds, both fabrication-safe:

1. **Rewrites** — CV lines starting with weak phrases ("Responsible for…",
   "Worked on…", "Helped with…") are rephrased with a stronger verb, keeping
   the user's own words and appending a bracketed placeholder for a truthful,
   verifiable result.
2. **Evidence prompts** — for matched skills, a template asks the user to name
   the project and measurable outcome. Brackets must be filled with facts or
   the bullet deleted.

The app never invents employers, dates, metrics, or skills the CV does not
already evidence. Unit tests enforce that every suggestion contains a
bracketed placeholder.

## 5. Interview questions

Evidence questions are generated for the top matched skills ("Tell me about a
time you used X…"), gap questions for the top missing skills (honest framing
plus transferable experience), and two general questions on motivation and
achievements.

## 6. Limitations and fairness

- Dictionary matching misses synonyms outside the taxonomy and cannot judge
  depth, recency, or quality of experience.
- Keyword alignment rewards vocabulary overlap, which correlates with, but
  does not prove, suitability.
- The tool is designed to help applicants tailor honestly. Using match scores
  to screen or rank people would be inappropriate without validation,
  bias testing, and human oversight.
