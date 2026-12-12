// Collection: the visitor's saved papers. Export them, open their earlier and later work, or
// rank the whole collection against everything else with the finder.

import { $, download } from "../core/dom.js";
import { paperText, toBibtex } from "../lib/search-core.js";

let ctx;

export function mount(c) {
  ctx = c;
  ctx.collection.events.addEventListener("change", () => { if (!$("#view-collection").hidden) render(); });
  $("#coll-bib").addEventListener("click", () => download("collection.bib", ctx.collection.list().map(toBibtex).join("\n\n")));
  $("#coll-csv").addEventListener("click", () => {
    const cols = ["title", "authors", "year", "venue", "doi", "link"];
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    download("collection.csv", [cols.join(","), ...ctx.collection.list().map((p) => cols.map((k) => q(p[k])).join(","))].join("\n"), "text/csv");
  });
  $("#coll-clear").addEventListener("click", () => {
    if (confirm(`Remove all ${ctx.collection.size} papers from your collection?`)) ctx.collection.clear();
  });
  $("#coll-similar").addEventListener("click", () => {
    // Titles of up to 12 saved papers make a query that sits near the centre of the collection.
    const text = ctx.collection.list().slice(0, 12).map((p) => paperText(p.title, "")).join(" ");
    ctx.store.set({ pendingQuery: text });
    ctx.router.go("find");
  });
}

export function show() { render(); }

function render() {
  const items = ctx.collection.list();
  for (const id of ["coll-similar", "coll-bib", "coll-csv", "coll-clear"]) $(`#${id}`).disabled = !items.length;
  $("#coll-list").innerHTML = items.length
    ? items.map((p) => ctx.ui.cite(p, { summary: true })).join("")
    : `<div class="empty">No saved papers yet. Use <b>Save</b> on any paper in the roadmaps, Explore, the finder or a paper's earlier and later work.</div>`;
  $("#coll-list").insertAdjacentHTML("afterbegin", items.length ? `<p class="small muted">${items.length} ${items.length === 1 ? "paper" : "papers"} · newest saved first</p>` : "");
}
