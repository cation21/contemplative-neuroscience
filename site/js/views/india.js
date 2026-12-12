// India: traditions of Indian origin, research from Indian institutions, Indian institutions and
// sources, and papers in Indian languages. Everything is selected from the knowledge base by the
// `origin`, `region` and `language` fields, so new entries appear here automatically.

import { $, esc } from "../core/dom.js";
import { CARDS } from "./cards.js";

const LANGS = { hi: "Hindi", te: "Telugu", ta: "Tamil", kn: "Kannada", ml: "Malayalam", bn: "Bengali", mr: "Marathi", gu: "Gujarati", pa: "Punjabi", or: "Odia", ur: "Urdu", sa: "Sanskrit" };
const inIndia = (x) => (x.region || []).includes("india");

export function mount(ctx) {
  const { kb, ui } = ctx;

  const traditions = kb.concepts.filter((c) => c.group === "tradition" && c.origin === "India");
  $("#india-traditions").innerHTML = traditions.map((c) => {
    const papers = (c.papers || []).map((id) => ui.get(id)).filter(Boolean);
    return `<article class="card practice"><h3>${esc(c.name)}</h3><p>${esc(c.definition)}</p>
      ${papers.length ? `<p class="meta">Studies</p><div class="cite-list">${papers.map((p) => ui.cite(p)).join("")}</div>` : ""}</article>`;
  }).join("");

  const papers = kb.papers.filter(inIndia).sort((a, b) => b.year - a.year);
  $("#india-papers").innerHTML = papers.length ? papers.map((p) => ui.cite(ui.get(p.id), { summary: true })).join("")
    : `<div class="empty">No papers yet.</div>`;

  $("#india-orgs").innerHTML = kb.organizations.filter(inIndia).map((o) => CARDS.organizations(o)).join("");
  $("#india-sources").innerHTML = [
    ...kb.databases.filter(inIndia).map((d) => CARDS.databases(d)),
    ...kb.resources.filter(inIndia).map((r) => CARDS.resources(r, ctx)),
  ].join("");

  const other = kb.papers.filter((p) => p.language && p.language !== "en");
  const counts = other.reduce((m, p) => m.set(p.language, (m.get(p.language) || 0) + 1), new Map());
  $("#india-langs").textContent = other.length
    ? `Papers in other languages so far: ${[...counts].map(([l, n]) => `${LANGS[l] || l} (${n})`).join(", ")}.`
    : "No papers in Indian languages are listed yet. Be the first to add one.";
}
