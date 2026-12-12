// Roadmaps: ordered reading and skills paths, by experience level or by topic.
// Each step shows why it matters, one task, and its papers, concepts, courses, tools and data.
// "Mark as done" progress is kept in localStorage, per browser.

import { $, esc } from "../core/dom.js";

const PROGRESS_KEY = "cn-roadmap-progress";

function loadProgress() {
  try { return new Set(JSON.parse(localStorage.getItem(PROGRESS_KEY) || "[]")); } catch { return new Set(); }
}
function saveProgress(done) {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify([...done])); } catch { /* storage blocked */ }
}

let ctx, byId, current, done;

export function mount(c) {
  ctx = c;
  done = loadProgress();
  byId = {};
  for (const key of ["concepts", "resources", "tools", "datasets", "databases", "organizations"]) {
    byId[key] = new Map(ctx.kb[key].map((x) => [x.id, x]));
  }
  $("#rm-body").addEventListener("change", (e) => {
    const box = e.target.closest("input[data-step]");
    if (!box) return;
    const k = `${current.id}:${box.dataset.step}`;
    if (box.checked) done.add(k); else done.delete(k);
    saveProgress(done);
    box.closest(".rm-step").classList.toggle("done", box.checked);
    renderProgress();
    renderTracks();
  });
}

export function show(_, params) {
  const all = ctx.kb.roadmaps;
  current = all.find((r) => r.id === params.track) || current || all[0];
  renderTracks();
  render();
}

const pct = (r) => Math.round((r.steps.filter((_, i) => done.has(`${r.id}:${i}`)).length / r.steps.length) * 100);

function renderTracks() {
  const group = (kind, label) => `<h2>${label}</h2><ul>${ctx.kb.roadmaps.filter((r) => r.kind === kind).map((r) =>
    `<li><a href="#roadmaps?track=${esc(r.id)}" aria-current="${r.id === current.id}"><span>${esc(r.title)}</span>${pct(r) ? `<span class="pct">${pct(r)}%</span>` : ""}</a></li>`).join("")}</ul>`;
  $("#rm-tracks").innerHTML = group("level", "By experience") + group("topic", "By topic");
}

function renderProgress() {
  const n = current.steps.filter((_, i) => done.has(`${current.id}:${i}`)).length;
  $("#rm-progress").innerHTML = `<span class="progress" role="progressbar" aria-label="Roadmap progress" aria-valuemin="0" aria-valuemax="${current.steps.length}" aria-valuenow="${n}"><span style="width:${(n / current.steps.length) * 100}%"></span></span>
    <span>${n} of ${current.steps.length} steps done</span>`;
}

function linkList(items, render) {
  return items.length ? `<div class="rm-links">${items.map(render).join("")}</div>` : "";
}

function group(label, html) {
  return html ? `<div class="rm-group"><p>${label}</p>${html}</div>` : "";
}

function stepHTML(s, i) {
  const ui = ctx.ui, get = (key, ids) => (ids || []).map((id) => byId[key].get(id)).filter(Boolean);
  const papers = (s.papers || []).map((id) => ui.get(id)).filter(Boolean);
  const concepts = get("concepts", s.concepts);
  const learn = get("resources", s.resources);
  const tools = [...get("tools", s.tools), ...get("datasets", s.datasets), ...get("databases", s.databases), ...get("organizations", s.organizations)];
  const ext = (x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`;
  const isDone = done.has(`${current.id}:${i}`);
  return `<li class="rm-step${isDone ? " done" : ""}">
    <h3>${esc(s.title)}</h3>
    <p class="why">${esc(s.why)}</p>
    <p class="rm-task"><b>Task</b>${esc(s.do)}</p>
    ${group("Read", papers.length ? `<div class="cite-list">${papers.map((p) => ui.cite(p)).join("")}</div>` : "")}
    ${group("Concepts", linkList(concepts, (c) => `<a href="#explore?section=concepts&q=${encodeURIComponent(c.name)}" title="${esc(c.definition)}">${esc(c.name)}</a>`))}
    ${group("Learn", linkList(learn, (r) => `${ext(r)} <span class="muted small">(${esc(r.kind)}, ${esc(r.cost.replace(/-/g, " "))})</span>`))}
    ${group("Tools, data and people", linkList(tools, ext))}
    <label class="inline check rm-done"><input type="checkbox" data-step="${i}" ${isDone ? "checked" : ""}> Mark step ${i + 1} as done</label>
  </li>`;
}

function render() {
  const r = current;
  $("#rm-body").innerHTML = `
    <header class="rm-head">
      <p class="kicker">${r.kind === "level" ? "Roadmap by experience" : "Roadmap by topic"}</p>
      <h2>${esc(r.title)}</h2>
      <dl class="rm-facts">
        <div><dt>For</dt><dd>${esc(r.audience)}</dd></div>
        <div><dt>Time</dt><dd>${esc(r.time || "Self-paced")}</dd></div>
        <div><dt>Goal</dt><dd>${esc(r.goal)}</dd></div>
      </dl>
      <div id="rm-progress" class="rm-progress"></div>
    </header>
    <ol class="rm-steps">${r.steps.map(stepHTML).join("")}</ol>
    <p class="small muted">Missing a key paper or a better task? Roadmaps live in <code>knowledge/roadmaps.yaml</code>; see
      <a href="https://github.com/cation21/contemplative-neuroscience/blob/main/CONTRIBUTING.md#improve-a-roadmap" target="_blank" rel="noopener">how to contribute</a>.</p>`;
  renderProgress();
}
