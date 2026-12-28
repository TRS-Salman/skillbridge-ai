import { analyze, buildReport } from "./analyzer.js";

const $ = (id) => document.getElementById(id);
const cvEl = $("cv"), jobEl = $("job"), roleEl = $("role");

const SAMPLE_CV = `Alex Rahman — Junior Software Engineer
BSc Computer Science, University of Westminster (2:1).

Experience
- Built customer-facing web applications with JavaScript, React and Node.js.
- Used React daily to build dashboards with responsive design and accessibility in mind.
- Responsible for maintaining REST APIs backed by PostgreSQL.
- Wrote unit tests with Jest; used Git and GitHub for code review.
- Worked in an Agile team with strong communication and teamwork.
- Helped with debugging production issues and documentation.

Projects
- Full-stack booking system using JavaScript, HTML, CSS and SQL.
- Python data analysis project using Pandas and statistics.`;

const SAMPLE_JOB = `Junior Full-Stack Developer — London (hybrid)

About the role
Join our product team building customer-facing web applications.

Requirements
- Strong experience with JavaScript, React and REST APIs.
- You must have experience with TypeScript and Docker.
- Experience with unit testing, Git and Agile delivery.
- Excellent communication and problem solving skills.

Nice to have
- AWS, GraphQL and CI/CD experience would be a bonus.`;

function wordCount(text) {
  return (text.trim().match(/\S+/g) || []).length;
}
function refreshCounts() {
  $("cv-count").textContent = cvEl.value ? `(${wordCount(cvEl.value)} words)` : "";
  $("job-count").textContent = jobEl.value ? `(${wordCount(jobEl.value)} words)` : "";
}
cvEl.addEventListener("input", refreshCounts);
jobEl.addEventListener("input", refreshCounts);

function chip(skill, kind) {
  const el = document.createElement("span");
  el.className = `chip ${kind}`;
  el.textContent = skill.name;
  const small = document.createElement("small");
  small.textContent = kind === "matched"
    ? ` · CV ×${skill.cvCount}`
    : ` · ${skill.priority}`;
  el.appendChild(small);
  el.title = `${skill.category} — mentioned ${skill.count}× in the job description` +
    (kind === "matched" ? `, ${skill.cvCount}× in the CV.` : ", not evidenced in the CV.");
  return el;
}

function render(result) {
  $("results").hidden = false;
  $("score").textContent = result.score;
  $("score-ring").style.setProperty("--score", result.score);
  $("score-ring").setAttribute("aria-label", `Match score ${result.score} out of 100, ${result.band.label}`);
  $("band").textContent = result.roleTitle ? `${result.band.label} — ${result.roleTitle}` : result.band.label;
  $("advice").textContent = result.band.advice;
  $("counts").textContent =
    `${result.counts.matched} matched · ${result.counts.missing} missing · ` +
    `${result.counts.jobSkills} skills detected in the job description · ` +
    `${result.counts.cvSkills} in the CV` +
    (result.extraCvSkills.length ? ` · extra CV strengths not asked for: ${result.extraCvSkills.slice(0, 5).map((s) => s.name).join(", ")}` : "");

  const breakdown = $("breakdown");
  breakdown.replaceChildren();
  for (const c of result.components) {
    const block = document.createElement("div");
    block.className = "component";
    const head = document.createElement("div");
    head.className = "component-head";
    head.innerHTML = `<span></span><span></span>`;
    head.children[0].textContent = `${c.label} (${c.weight}% weight)`;
    head.children[1].textContent = `${c.percent}% → ${c.points} pts`;
    const bar = document.createElement("div");
    bar.className = "bar";
    const fill = document.createElement("div");
    fill.style.width = `${c.percent}%`;
    bar.appendChild(fill);
    const detail = document.createElement("p");
    detail.textContent = c.detail;
    block.append(head, bar, detail);
    breakdown.appendChild(block);
  }

  const matched = $("matched");
  matched.replaceChildren(...result.matched.map((s) => chip(s, "matched")));
  if (!result.matched.length) matched.textContent = "No matched skills detected.";

  const missing = $("missing");
  missing.replaceChildren(...result.missing.map((s) => chip(s, `missing-${s.priority}`)));
  if (!result.missing.length) missing.textContent = "No missing skills — every detected job skill is evidenced in the CV.";

  const categories = $("categories");
  categories.replaceChildren();
  for (const [category, skills] of Object.entries(result.byCategory)) {
    const section = document.createElement("div");
    section.className = "category";
    const heading = document.createElement("h3");
    const hit = skills.filter((s) => s.status === "matched").length;
    heading.textContent = `${category} — ${hit}/${skills.length} matched`;
    const chips = document.createElement("div");
    chips.className = "chips";
    chips.append(...skills.map((s) => chip(s, s.status === "matched" ? "matched" : `missing-${s.priority}`)));
    section.append(heading, chips);
    categories.appendChild(section);
  }

  const bullets = $("bullets");
  bullets.replaceChildren();
  for (const b of result.bullets) {
    const li = document.createElement("li");
    if (b.original) {
      const original = document.createElement("span");
      original.className = "original";
      original.textContent = b.original;
      li.appendChild(original);
    }
    li.appendChild(document.createTextNode(b.suggestion));
    const note = document.createElement("span");
    note.className = "note";
    note.textContent = b.note;
    li.appendChild(note);
    bullets.appendChild(li);
  }

  const questions = $("questions");
  questions.replaceChildren();
  for (const q of result.questions) {
    const li = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = `${q.focus}: `;
    li.append(strong, document.createTextNode(q.question));
    questions.appendChild(li);
  }

  $("report").value = buildReport(result);
  $("results").scrollIntoView({ behavior: "smooth", block: "start" });
}

$("analyze").addEventListener("click", () => {
  const error = $("error");
  if (wordCount(cvEl.value) < 20 || wordCount(jobEl.value) < 20) {
    error.textContent = "Please paste a fuller CV and job description (at least about 20 words each) so the analysis is meaningful.";
    error.hidden = false;
    return;
  }
  error.hidden = true;
  render(analyze(cvEl.value, jobEl.value, roleEl.value));
});

$("sample").addEventListener("click", () => {
  roleEl.value = "Junior Full-Stack Developer";
  cvEl.value = SAMPLE_CV;
  jobEl.value = SAMPLE_JOB;
  refreshCounts();
  $("error").hidden = true;
  render(analyze(cvEl.value, jobEl.value, roleEl.value));
});

$("clear").addEventListener("click", () => {
  roleEl.value = cvEl.value = jobEl.value = "";
  $("results").hidden = true;
  $("error").hidden = true;
  refreshCounts();
});

$("copy").addEventListener("click", async () => {
  const report = $("report");
  try {
    await navigator.clipboard.writeText(report.value);
  } catch {
    report.select();
    document.execCommand("copy");
  }
  $("copied").hidden = false;
  setTimeout(() => { $("copied").hidden = true; }, 2000);
});

$("download").addEventListener("click", () => {
  const blob = new Blob([$("report").value], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "skillbridge-match-report.md";
  a.click();
  URL.revokeObjectURL(url);
});

refreshCounts();
