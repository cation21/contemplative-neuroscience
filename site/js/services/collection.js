// The visitor's collection of saved papers, kept in localStorage (this browser only).
// Papers are stored as small plain objects so live-search and citation results survive reloads.
// Listeners on `events` hear "change" whenever the collection changes.

const KEY = "cn-collection";
const FIELDS = ["id", "kb_id", "title", "authors", "year", "venue", "doi", "link", "summary", "abstract", "source", "curated"];

/** Stable identity for a paper from any source: DOI first, then knowledge-base id, then title. */
export function paperKey(p) {
  if (p.doi) return `doi:${String(p.doi).toLowerCase()}`;
  if (p.kb_id || (p.id && !String(p.id).includes(":"))) return `kb:${p.kb_id || p.id}`;
  return `t:${String(p.title || "").toLowerCase().replace(/\W+/g, " ").trim()}`;
}

function slim(p) {
  const o = {};
  for (const f of FIELDS) if (p[f] != null && p[f] !== "") o[f] = p[f];
  if (o.abstract && o.abstract.length > 1200) o.abstract = `${o.abstract.slice(0, 1200)}…`;
  return o;
}

export function createCollection(storage = globalThis.localStorage) {
  const events = new EventTarget();
  let items = [];
  try { items = JSON.parse(storage?.getItem(KEY) || "[]"); } catch { items = []; }
  if (!Array.isArray(items)) items = [];

  const save = () => {
    try { storage?.setItem(KEY, JSON.stringify(items)); } catch { /* storage full or blocked */ }
    events.dispatchEvent(new CustomEvent("change", { detail: items.length }));
  };
  const has = (p) => items.some((x) => paperKey(x) === paperKey(p));

  return {
    events,
    list: () => items.slice(),
    get size() { return items.length; },
    has,
    add(p) { if (!has(p)) { items.unshift(slim(p)); save(); } },
    addMany(ps) {
      const before = items.length;
      ps.forEach((p) => { if (!has(p)) items.unshift(slim(p)); });
      if (items.length !== before) save();
      return items.length - before;
    },
    remove(p) { const k = paperKey(p); items = items.filter((x) => paperKey(x) !== k); save(); },
    toggle(p) { if (has(p)) this.remove(p); else this.add(p); return has(p); },
    clear() { items = []; save(); },
  };
}
