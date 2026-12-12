// Shared paper UI: the detail dialog, the compact citation row every list uses, and the actions
// every list offers (details, save to collection, earlier and later work, find similar, BibTeX).
// Papers are passed by reference key, never serialised into HTML attributes.
//
// The dialog follows the literature-mapping idea of tools like ResearchRabbit: from any paper,
// step to its earlier work (references), later work (citations) or similar work (the finder),
// and save what is useful to a collection.

import { $, esc } from "../core/dom.js";
import { paperText, toBibtex } from "../lib/search-core.js";

const LIST_LIMIT = 25;

export function createPaperUI({ kb, actions, router, store, collection, citations }) {
  const refs = new Map();
  kb.papers.forEach((p) => refs.set(p.id, { ...p, kb_id: p.id, curated: true }));
  let anon = 0;

  /** Register a paper object and return the key that markup uses to point at it. */
  const ref = (p) => {
    const key = p.kb_id || p.id || `anon-${anon++}`;
    if (!refs.has(key)) refs.set(key, p);
    return key;
  };
  const get = (key) => refs.get(key);

  const saveLabel = (p) => (collection.has(p) ? "Saved" : "Save");
  const saveBtn = (p, cls = "link") =>
    `<button class="${cls}${collection.has(p) ? " is-on" : ""}" data-action="save" data-ref="${esc(ref(p))}" aria-pressed="${collection.has(p)}">${saveLabel(p)}</button>`;

  /** One citation row: title, authors · year · venue, optional summary, and actions. */
  function cite(p, { summary = false, extra = "" } = {}) {
    const key = ref(p);
    const meta = [p.authors, p.year, p.venue].filter(Boolean).map(esc).join(" · ");
    const flags = (p.region || []).includes("india") ? ` <span class="tag region">India</span>` : "";
    const lang = p.language && p.language !== "en" ? ` <span class="tag">${esc(p.language)}</span>` : "";
    return `<div class="cite">
      <div class="t"><button class="link" data-action="detail" data-ref="${esc(key)}">${esc(p.title_en ? `${p.title} (${p.title_en})` : p.title)}</button>${flags}${lang}</div>
      <div class="m">${meta}${p.type ? ` · ${esc(p.type)}` : ""}</div>
      ${summary && (p.summary || p.abstract) ? `<p class="s">${esc(p.summary || p.abstract)}</p>` : ""}
      <div class="acts">${saveBtn(p)}${extra}</div>
    </div>`;
  }

  /** Keep every Save button for this paper in step after a change. */
  function syncSaved(p) {
    const key = ref(p), on = collection.has(p);
    for (const b of document.querySelectorAll(`[data-action="save"][data-ref="${CSS.escape(key)}"]`)) {
      b.textContent = on ? "Saved" : "Save";
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    }
  }

  const dialog = $("#detail");
  let current = null;

  function openDetail(p) {
    current = p;
    const abs = p.abstract || p.summary || "";
    const key = ref(p);
    $("#detail-body").innerHTML = `
      <p class="eyebrow">${esc(p.curated ? "Curated paper" : p.source || "Paper")}${p.type ? ` · ${esc(p.type)}` : ""}</p>
      <h2 id="detail-title">${esc(p.title)}</h2>
      ${p.title_en ? `<p class="meta">English title: ${esc(p.title_en)}</p>` : ""}
      <p class="meta">${[p.authors, p.year, p.venue].filter(Boolean).map(esc).join(" · ")}</p>
      ${abs ? `<p>${esc(abs)}</p>` : ""}
      <p class="small muted">${p.abstract ? `Abstract licence: ${esc(p.license || "open")}` : p.summary ? "Summary written for this site, not the abstract." : ""}</p>
      <div class="row-actions">
        ${p.link ? `<a class="btn" href="${esc(p.link)}" target="_blank" rel="noopener">Open paper ↗</a>` : ""}
        ${saveBtn(p, "btn")}
        <button class="btn" data-action="similar" data-ref="${esc(key)}">Similar work</button>
        <button class="btn ghost" data-action="bibtex" data-ref="${esc(key)}">Copy BibTeX</button>
      </div>`;
    $("#detail-related").innerHTML = (p.doi || p.title) ? `
      <div class="tabs" role="tablist" aria-label="Connected papers">
        <button role="tab" aria-selected="false" data-kind="references">Earlier work</button>
        <button role="tab" aria-selected="false" data-kind="citations">Later work</button>
      </div>
      <div id="related-body"><p class="note">Earlier work lists the papers this one cites; later work lists papers that cite it (from Europe PMC).</p></div>` : "";
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  async function showRelated(kind) {
    const p = current;
    for (const b of document.querySelectorAll("#detail-related [role=tab]")) b.setAttribute("aria-selected", String(b.dataset.kind === kind));
    const body = $("#related-body");
    body.innerHTML = `<p class="note">Loading ${kind === "references" ? "earlier" : "later"} work from Europe PMC…</p>`;
    try {
      const { papers, found } = await citations.related(p, kind);
      if (current !== p) return;
      if (!found) { body.innerHTML = `<p class="note">This paper was not found in Europe PMC, so its references and citations are not available here.</p>`; return; }
      if (!papers.length) { body.innerHTML = `<p class="note">Europe PMC lists no ${kind === "references" ? "references" : "citing papers"} for this paper.</p>`; return; }
      const shown = papers.slice(0, LIST_LIMIT);
      body.innerHTML = `<div class="cite-list">${shown.map((x) => cite(x)).join("")}</div>
        <p class="note">${papers.length > LIST_LIMIT ? `Showing ${LIST_LIMIT} of ${papers.length}, ` : `${papers.length} ${papers.length === 1 ? "paper" : "papers"}, `}${kind === "citations" ? "most cited first" : "newest first"}.
        <button class="link" data-action="save-related" data-kind="${kind}">${shown.length === 1 ? "Save it" : `Save all ${shown.length}`} to collection</button></p>`;
    } catch (e) {
      body.innerHTML = `<p class="note">Could not reach Europe PMC: ${esc(e.message)}</p>`;
    }
  }

  $("#detail-related").addEventListener("click", (e) => {
    const tab = e.target.closest("[role=tab]");
    if (tab) showRelated(tab.dataset.kind);
  });

  actions.on("detail", (el) => openDetail(get(el.dataset.ref)));
  actions.on("save", (el) => { const p = get(el.dataset.ref); collection.toggle(p); syncSaved(p); });
  actions.on("save-related", async (el) => {
    const { papers } = await citations.related(current, el.dataset.kind);
    const shown = papers.slice(0, LIST_LIMIT);
    collection.addMany(shown);
    shown.forEach(syncSaved);
    el.textContent = "Saved";
  });
  actions.on("similar", (el) => {
    const p = get(el.dataset.ref);
    if (dialog.open) dialog.close();
    store.set({ pendingQuery: paperText(p.title, p.summary || p.abstract || "") });
    router.go("find");
  });
  actions.on("bibtex", async (el) => {
    const p = get(el.dataset.ref);
    try { await navigator.clipboard.writeText(toBibtex(p)); } catch { /* clipboard blocked */ }
    const was = el.textContent;
    el.textContent = "Copied";
    setTimeout(() => (el.textContent = was), 1200);
  });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });   // click on backdrop

  return { ref, get, openDetail, cite, saveBtn, syncSaved };
}
