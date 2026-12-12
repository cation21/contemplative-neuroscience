// Home: who the guide is for and where to start. Built from the knowledge base so it stays in
// step with the YAML. No animation.

import { $, esc } from "../core/dom.js";

const CAUTIONS = ["state-vs-trait", "active-control", "aperiodic-activity", "adverse-effects"];

/** Extra cards on the topic grid that are pages rather than roadmaps. */
const PAGES = [
  { href: "#methods", title: "Methods & courses", count: (kb) => `${kb.resources.length} courses and guides` },
  { href: "#india", title: "Indian traditions and research", count: (kb) => `${kb.papers.filter((p) => (p.region || []).includes("india") || (p.traditions || []).length).length} papers` },
];

export function mount(ctx) {
  const { kb } = ctx;
  const concepts = new Map(kb.concepts.map((c) => [c.id, c]));

  $("#hero-ask").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("#hero-q").value.trim();
    if (!q) return $("#hero-q").focus();
    ctx.store.set({ pendingQuery: q });
    ctx.router.go("find");
  });

  const levels = kb.roadmaps.filter((r) => r.kind === "level");
  $("#home-levels").innerHTML = levels.map((r) => `<article class="track">
      <h3>${esc(r.title)}</h3>
      <p class="who">${esc(r.audience)}</p>
      <a class="btn primary" href="#roadmaps?track=${esc(r.id)}">Open roadmap</a>
    </article>`).join("");

  const topics = kb.roadmaps.filter((r) => r.kind === "topic");
  const nPapers = (r) => new Set(r.steps.flatMap((s) => s.papers || [])).size;
  $("#home-topics").innerHTML = topics.map((r) => `<a class="topic" href="#roadmaps?track=${esc(r.id)}">
      <h3>${esc(r.title)}</h3><p class="meta">${nPapers(r)} papers</p></a>`).join("")
    + PAGES.map((pg) => `<a class="topic" href="${pg.href}"><h3>${esc(pg.title)}</h3><p class="meta">${esc(pg.count(kb))}</p></a>`).join("");

  $("#home-cautions").innerHTML = CAUTIONS.map((id) => concepts.get(id)).filter(Boolean).map((c) => `<article class="ccard">
      <h3>${esc(c.name)}</h3><p>${esc(c.definition)}</p>
      ${(c.papers || []).slice(0, 2).map((pid) => ctx.ui.get(pid)).filter(Boolean)
        .map((p) => `<button class="link" data-action="detail" data-ref="${esc(p.id)}">${esc(p.authors.split(/[ ,]/)[0])} ${p.year}</button>`).join("")}
    </article>`).join("");

  const reading = kb.papers.filter((p) => p.type === "review" || p.type === "meta-analysis")
    .sort((a, b) => b.year - a.year).slice(0, 6);
  $("#home-reading").innerHTML = reading.map((p) => `<li>
      <button class="link" data-action="detail" data-ref="${esc(p.id)}">${esc(p.title)}</button>
      <span class="muted small">${esc(p.authors)} · ${esc(p.venue)} · ${p.year} · ${esc(p.type)}</span></li>`).join("");
}
