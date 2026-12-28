// Explainable, rule-based CV-to-job analysis.
// No machine-learning model is used: every score can be traced to the
// dictionary matches and weights documented in docs/METHODOLOGY.md.
import { SKILL_TAXONOMY } from "./skills.js";

const REQUIRED_CUES = [
  "required", "must have", "must-have", "essential", "you will need",
  "we need", "minimum", "at least", "strong experience", "proven experience",
  "requirements", "what you'll bring", "what you will bring", "about you",
];
const PREFERRED_CUES = [
  "preferred", "nice to have", "nice-to-have", "bonus", "desirable",
  "advantage", "a plus", "ideally", "would be great",
];

const STOPWORDS = new Set(
  ("a an the and or of to in for with on at by from as is are be will you your we our " +
   "this that these those it its who what when where which while can could should would " +
   "have has had having do does did done i me my he she they them his her their ours " +
   "about into over under more most other some such no nor not only own same so than " +
   "too very just also within across per via etc including include includes role job " +
   "work working team teams experience years year day days time new help support ensure " +
   "using use used ability able strong good great excellent looking join opportunity " +
   "candidate candidates applicant applicants responsibilities requirements skills skill " +
   "knowledge understanding environment business company based london uk").split(" ")
);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aliasPattern(alias) {
  // Word-boundary matching that still works for aliases like "c#", ".net", "ci/cd".
  const body = escapeRegExp(alias).replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![a-z0-9])${body}(?![a-z0-9])`, "gi");
}

function countMatches(text, alias) {
  const matches = text.match(aliasPattern(alias));
  return matches ? matches.length : 0;
}

/**
 * Extract taxonomy skills from free text.
 * Returns Map<canonicalName, {name, category, count, aliasesFound[]}>.
 */
export function extractSkills(text) {
  const found = new Map();
  if (!text) return found;
  for (const skill of SKILL_TAXONOMY) {
    let count = 0;
    const aliasesFound = [];
    for (const alias of skill.aliases) {
      const n = countMatches(text, alias);
      if (n > 0) {
        count += n;
        aliasesFound.push(alias);
      }
    }
    if (count > 0) {
      found.set(skill.name, { name: skill.name, category: skill.category, count, aliasesFound });
    }
  }
  return found;
}

function classifyJobSkills(jobText, jobSkills) {
  const lines = jobText.split(/\n|(?<=[.!?])\s+/).map((l) => l.trim()).filter(Boolean);
  const required = new Set();
  const preferred = new Set();
  for (const line of lines) {
    const lower = line.toLowerCase();
    const isPreferred = PREFERRED_CUES.some((cue) => lower.includes(cue));
    const isRequired = REQUIRED_CUES.some((cue) => lower.includes(cue));
    if (!isPreferred && !isRequired) continue;
    for (const skill of extractSkills(line).keys()) {
      if (isPreferred) preferred.add(skill);
      else required.add(skill);
    }
  }
  // Skills never labelled either way are treated as core expectations.
  const core = new Set([...jobSkills.keys()].filter((s) => !required.has(s) && !preferred.has(s)));
  return { required, preferred, core };
}

export function topKeywords(text, limit = 25) {
  const freq = new Map();
  for (const token of (text || "").toLowerCase().match(/[a-z][a-z+#.-]{2,}/g) || []) {
    const word = token.replace(/^[.-]+|[.-]+$/g, "");
    if (word.length < 3 || STOPWORDS.has(word)) continue;
    freq.set(word, (freq.get(word) || 0) + 1);
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}

const WEAK_PHRASES = [
  [/^responsible for\s+/i, "Led"],
  [/^was responsible for\s+/i, "Led"],
  [/^worked on\s+/i, "Built"],
  [/^helped with\s+/i, "Supported"],
  [/^helped to\s+/i, "Supported"],
  [/^assisted with\s+/i, "Supported"],
  [/^involved in\s+/i, "Contributed to"],
  [/^duties included\s+/i, "Delivered"],
];

/**
 * Suggest stronger CV bullets. Suggestions only rephrase the user's own
 * lines or use skills already evidenced in the CV, with bracketed
 * placeholders for outcomes the user must verify. Nothing is invented.
 */
export function suggestBullets(cvText, matchedSkills) {
  const suggestions = [];
  const lines = (cvText || "")
    .split(/\n|(?<=[.!?])\s+/)
    .map((l) => l.replace(/^[\s•\-*·]+/, "").trim())
    .filter((l) => l.length >= 25 && l.length <= 220);

  for (const line of lines) {
    for (const [pattern, verb] of WEAK_PHRASES) {
      if (pattern.test(line)) {
        const rest = line.replace(pattern, "");
        suggestions.push({
          type: "rewrite",
          original: line,
          suggestion: `${verb} ${rest.charAt(0).toLowerCase()}${rest.slice(1)} — [add a truthful result, e.g. scale, time saved, or quality improvement]`,
          note: "Same experience, stronger verb. Only keep the result placeholder if you can evidence it.",
        });
        break;
      }
    }
    if (suggestions.length >= 4) break;
  }

  for (const skill of matchedSkills.slice(0, 4)) {
    suggestions.push({
      type: "evidence",
      original: null,
      suggestion: `Applied ${skill.name} to [project or task from your experience], resulting in [measurable outcome you can verify].`,
      note: `"${skill.name}" is already evidenced in your CV and asked for in this job — make that evidence specific. Fill the brackets only with facts.`,
    });
  }
  return suggestions.slice(0, 6);
}

export function interviewQuestions(matched, missing) {
  const questions = [];
  for (const skill of matched.slice(0, 4)) {
    questions.push({
      focus: skill.name,
      kind: "evidence",
      question: `Tell me about a time you used ${skill.name}. What was the problem, what did you do, and how did you know it worked?`,
    });
  }
  for (const skill of missing.slice(0, 4)) {
    questions.push({
      focus: skill.name,
      kind: "gap",
      question: `This role mentions ${skill.name}, which is not evidenced in your CV yet. What is your plan to get up to speed, and what related experience transfers?`,
    });
  }
  questions.push(
    {
      focus: "Motivation",
      kind: "general",
      question: "Why this role and this organisation, and what would success look like in your first 90 days?",
    },
    {
      focus: "Evidence",
      kind: "general",
      question: "Which achievement on your CV are you most proud of, and what measurable difference did it make?",
    }
  );
  return questions;
}

function bandFor(score) {
  if (score >= 80) return { label: "Strong match", advice: "Your evidenced skills cover most of what this job asks for. Tailor your bullets to the matched skills and apply with confidence." };
  if (score >= 60) return { label: "Good match", advice: "You cover a solid share of the requirements. Address the highest-priority gaps honestly in your cover letter." };
  if (score >= 40) return { label: "Partial match", advice: "There is real overlap, but several asked-for skills are not evidenced yet. Strengthen evidence or build the missing skills before applying." };
  return { label: "Low match", advice: "Little overlap was detected between this CV and job description. Check the texts are complete, or target roles closer to your evidenced skills." };
}

/**
 * Main entry point. Returns a fully explainable analysis object.
 */
export function analyze(cvText, jobText, roleTitle = "") {
  const cvSkills = extractSkills(cvText);
  const jobSkills = extractSkills(jobText);
  const { required, preferred, core } = classifyJobSkills(jobText, jobSkills);

  const matched = [];
  const missing = [];
  for (const jobSkill of jobSkills.values()) {
    const priority = required.has(jobSkill.name) ? "required" : preferred.has(jobSkill.name) ? "preferred" : "core";
    const entry = { ...jobSkill, priority, cvCount: cvSkills.get(jobSkill.name)?.count || 0 };
    (cvSkills.has(jobSkill.name) ? matched : missing).push(entry);
  }
  const priorityRank = { required: 0, core: 1, preferred: 2 };
  matched.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  missing.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] || b.count - a.count || a.name.localeCompare(b.name));

  const totalJob = jobSkills.size;
  const skillCoverage = totalJob ? matched.length / totalJob : 0;

  const requiredList = [...required];
  const requiredMatched = requiredList.filter((s) => cvSkills.has(s)).length;
  const requiredCoverage = requiredList.length ? requiredMatched / requiredList.length : skillCoverage;

  const jobKeywords = topKeywords(jobText);
  const cvLower = (cvText || "").toLowerCase();
  const keywordHits = jobKeywords.filter(({ word }) => cvLower.includes(word));
  const keywordAlignment = jobKeywords.length ? keywordHits.length / jobKeywords.length : 0;

  const strongEvidence = matched.filter((s) => s.cvCount >= 2).length;
  const evidenceStrength = matched.length ? strongEvidence / matched.length : 0;

  const components = [
    { key: "skillCoverage", label: "Skill coverage", weight: 60, value: skillCoverage,
      detail: `${matched.length} of ${totalJob} skills named in the job description are evidenced in the CV.` },
    { key: "requiredCoverage", label: "Required-skill coverage", weight: 20, value: requiredCoverage,
      detail: requiredList.length
        ? `${requiredMatched} of ${requiredList.length} skills in "required" language are evidenced in the CV.`
        : "No explicit required/preferred language detected, so this mirrors overall skill coverage." },
    { key: "keywordAlignment", label: "Keyword alignment", weight: 10, value: keywordAlignment,
      detail: `${keywordHits.length} of the job description's ${jobKeywords.length} most frequent content words also appear in the CV.` },
    { key: "evidenceStrength", label: "Evidence strength", weight: 10, value: evidenceStrength,
      detail: `${strongEvidence} of ${matched.length} matched skills are mentioned at least twice in the CV, suggesting deeper evidence.` },
  ];
  const score = Math.round(components.reduce((sum, c) => sum + c.weight * c.value, 0));
  const band = bandFor(score);

  const byCategory = {};
  for (const skill of [...matched.map((s) => ({ ...s, status: "matched" })), ...missing.map((s) => ({ ...s, status: "missing" }))]) {
    (byCategory[skill.category] ||= []).push(skill);
  }

  const extraCvSkills = [...cvSkills.values()]
    .filter((s) => !jobSkills.has(s.name))
    .sort((a, b) => b.count - a.count);

  return {
    roleTitle: roleTitle.trim(),
    score,
    band,
    components: components.map((c) => ({ ...c, percent: Math.round(c.value * 100), points: Math.round(c.weight * c.value * 10) / 10 })),
    matched,
    missing,
    extraCvSkills,
    byCategory,
    jobKeywords,
    keywordHits: keywordHits.map((k) => k.word),
    counts: {
      cvSkills: cvSkills.size,
      jobSkills: totalJob,
      matched: matched.length,
      missing: missing.length,
      required: requiredList.length,
      preferred: preferred.size,
      core: core.size,
    },
    bullets: suggestBullets(cvText, matched),
    questions: interviewQuestions(matched, missing),
  };
}

export function buildReport(result) {
  const lines = [];
  lines.push(`# SkillBridge AI — CV-to-Job Match Report${result.roleTitle ? `: ${result.roleTitle}` : ""}`);
  lines.push("");
  lines.push(`**Match score:** ${result.score}/100 (${result.band.label})`);
  lines.push("");
  lines.push(result.band.advice);
  lines.push("");
  lines.push("## Score breakdown");
  for (const c of result.components) {
    lines.push(`- **${c.label}** (${c.weight}% weight): ${c.percent}% → ${c.points} points. ${c.detail}`);
  }
  lines.push("");
  lines.push(`## Matched skills (${result.matched.length})`);
  lines.push(result.matched.length
    ? result.matched.map((s) => `- ${s.name} (${s.category}, ${s.priority}) — mentioned ${s.cvCount}× in CV, ${s.count}× in job description`).join("\n")
    : "- None detected.");
  lines.push("");
  lines.push(`## Missing skills (${result.missing.length})`);
  lines.push(result.missing.length
    ? result.missing.map((s) => `- ${s.name} (${s.category}, ${s.priority}) — mentioned ${s.count}× in job description, not evidenced in CV`).join("\n")
    : "- None. Every detected job skill is evidenced in the CV.");
  lines.push("");
  lines.push("## Tailored bullet suggestions (verify before use)");
  for (const b of result.bullets) lines.push(`- ${b.suggestion}`);
  lines.push("");
  lines.push("## Interview preparation");
  for (const q of result.questions) lines.push(`- (${q.focus}) ${q.question}`);
  lines.push("");
  lines.push("---");
  lines.push("Generated locally by SkillBridge AI, a transparent rule-based demo. Scores reflect dictionary skill matching, not a hiring decision. Never add experience you do not have.");
  return lines.join("\n");
}
