// Methods & courses: the methodological concepts, then a filterable library of courses, books,
// tutorials, programmes and guidelines (knowledge/resources.yaml).

import { $, esc } from "../core/dom.js";
import { CARDS } from "./cards.js";

const LEVELS = [["all", "All levels"], ["newcomer", "New to the field"], ["student", "First project"], ["phd", "PhD"]];
const KINDS = { course: "Courses", book: "Books", tutorial: "Tutorials", programme: "Programmes", guideline: "Guidelines", platform: "Platforms" };
const COSTS = { free: "Free", "free-to-audit": "Free to audit", paid: "Paid", application: "By application" };

const state = { level: "all", kind: "", cost: "" };
let ctx;

export function mount(c) {
  ctx = c;
  const concepts = ctx.kb.concepts.filter((x) => x.group === "methods");
  $("#methods-concepts").innerHTML = concepts.map((x) => `<article class="ccard">
      <h3>${esc(x.name)}</h3><p>${esc(x.definition)}</p>
      ${(x.papers || []).slice(0, 2).map((id) => ctx.ui.get(id)).filter(Boolean)
        .map((p) => `<button class="link" data-action="detail" data-ref="${esc(p.id)}">${esc(p.authors.split(/[ ,]/)[0])} ${p.year}</button>`).join("")}
    </article>`).join("");

  const present = (key) => new Set(ctx.kb.resources.map((r) => r[key]));
  const opts = (map, have) => `<option value="">All</option>` + Object.entries(map).filter(([k]) => have.has(k)).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  $("#res-kind").innerHTML = opts(KINDS, present("kind"));
  $("#res-cost").innerHTML = opts(COSTS, present("cost"));
  $("#res-kind").addEventListener("change", (e) => { state.kind = e.target.value; render(); });
  $("#res-cost").addEventListener("change", (e) => { state.cost = e.target.value; render(); });
  $("#res-level").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-l]");
    if (b) { state.level = b.dataset.l; render(); }
  });
  render();
}

function render() {
  $("#res-level").innerHTML = LEVELS.map(([k, v]) => `<button type="button" data-l="${k}" aria-pressed="${k === state.level}">${v}</button>`).join("");
  const items = ctx.kb.resources.filter((r) => (state.level === "all" || r.level.includes(state.level))
    && (!state.kind || r.kind === state.kind) && (!state.cost || r.cost === state.cost));
  $("#res-count").textContent = `${items.length} of ${ctx.kb.resources.length} resources`;
  $("#res-list").innerHTML = items.length ? items.map((r) => CARDS.resources(r, ctx)).join("")
    : `<div class="empty">Nothing matches these filters.</div>`;
}
