import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, buildReport, extractSkills, suggestBullets } from "../src/analyzer.js";

const CV = `
Junior Software Engineer
Built web applications with JavaScript, React and Node.js. Used React daily for
customer-facing dashboards. Wrote unit tests with Jest and used Git and GitHub
for code review. Responsible for maintaining REST APIs backed by PostgreSQL.
Strong communication and teamwork in an Agile team.
`;

const JOB = `
Junior Full-Stack Developer
Requirements: strong experience with JavaScript, React and REST APIs.
You must have experience with TypeScript and Docker.
Nice to have: AWS and GraphQL.
We value communication, teamwork and unit testing.
`;

test("extractSkills finds canonical skills via aliases", () => {
  const skills = extractSkills("I use JS, ReactJS and postgres every day.");
  assert.ok(skills.has("JavaScript"));
  assert.ok(skills.has("React"));
  assert.ok(skills.has("PostgreSQL"));
});

test("extractSkills respects word boundaries", () => {
  const skills = extractSkills("I enjoy javascripting and reacting to feedback.");
  assert.equal(skills.has("JavaScript"), false);
  assert.equal(skills.has("React"), false);
});

test("analyze separates matched and missing skills with priorities", () => {
  const result = analyze(CV, JOB, "Junior Full-Stack Developer");
  const matchedNames = result.matched.map((s) => s.name);
  const missingNames = result.missing.map((s) => s.name);
  assert.ok(matchedNames.includes("JavaScript"));
  assert.ok(matchedNames.includes("React"));
  assert.ok(missingNames.includes("TypeScript"));
  assert.ok(missingNames.includes("Docker"));
  const aws = result.missing.find((s) => s.name === "AWS");
  assert.equal(aws.priority, "preferred");
  // Required gaps rank ahead of preferred gaps.
  assert.ok(missingNames.indexOf("TypeScript") < missingNames.indexOf("AWS"));
});

test("score is bounded, weighted and explainable", () => {
  const result = analyze(CV, JOB);
  assert.ok(result.score >= 0 && result.score <= 100);
  assert.equal(result.components.reduce((sum, c) => sum + c.weight, 0), 100);
  for (const component of result.components) {
    assert.ok(component.detail.length > 10, component.key);
    assert.ok(component.percent >= 0 && component.percent <= 100);
  }
  const perfect = analyze(JOB, JOB);
  assert.ok(perfect.score > result.score);
  assert.equal(perfect.missing.length, 0);
});

test("empty inputs do not crash and score zero", () => {
  const result = analyze("", "");
  assert.equal(result.score, 0);
  assert.equal(result.matched.length, 0);
  assert.equal(result.missing.length, 0);
});

test("bullet suggestions never invent outcomes", () => {
  const result = analyze(CV, JOB);
  const rewrites = result.bullets.filter((b) => b.type === "rewrite");
  assert.ok(rewrites.length >= 1);
  assert.match(rewrites[0].suggestion, /^Led maintaining REST APIs/);
  for (const bullet of result.bullets) {
    assert.ok(
      bullet.suggestion.includes("["),
      "every suggestion carries a bracketed placeholder the user must verify"
    );
  }
  const direct = suggestBullets("Responsible for serving customers during busy shifts.", []);
  assert.match(direct[0].suggestion, /\[add a truthful result/);
});

test("interview questions cover matched evidence and gaps", () => {
  const result = analyze(CV, JOB);
  assert.ok(result.questions.some((q) => q.kind === "evidence"));
  assert.ok(result.questions.some((q) => q.kind === "gap" && q.focus === "TypeScript"));
});

test("report is copyable markdown with honest framing", () => {
  const report = buildReport(analyze(CV, JOB, "Junior Full-Stack Developer"));
  assert.match(report, /# SkillBridge AI/);
  assert.match(report, /Match score:/);
  assert.match(report, /Missing skills/);
  assert.match(report, /rule-based demo/);
  assert.match(report, /Never add experience you do not have/);
});
