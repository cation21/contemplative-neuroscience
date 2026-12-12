// Earlier work (a paper's references) and later work (papers that cite it), from Europe PMC.
// Only the paper's identifier is sent. Results come back in the same shape as live search, so
// every list on the site can show and save them.

const stripTags = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

function toPaper(r) {
  const doi = r.doi || undefined;
  return {
    id: `epmc:${r.source || "X"}:${r.id || r.title}`,
    title: stripTags(r.title).replace(/\.$/, ""),
    authors: r.authorString || "",
    year: Number(r.pubYear) || undefined,
    venue: r.journalAbbreviation || r.journalTitle || r.journalInfo?.journal?.title || "",
    doi,
    source: "Europe PMC",
    citedBy: Number(r.citedByCount) || 0,
    link: doi ? `https://doi.org/${doi}` : r.id && r.source ? `https://europepmc.org/article/${r.source}/${r.id}` : "",
  };
}

export function createCitations(config, fetchImpl = (...a) => fetch(...a)) {
  const base = config.europe_pmc.replace(/\/search\/?$/, "");
  const cache = new Map();

  async function getJSON(url) {
    const r = await fetchImpl(url);
    if (!r.ok) throw new Error(`Europe PMC answered ${r.status}`);
    return r.json();
  }

  /** Find the Europe PMC record (source and id) for a paper, by DOI or by exact title. */
  async function resolve(p) {
    if (String(p.id || "").startsWith("epmc:")) {
      const [, source, id] = String(p.id).split(":");
      if (source && id && source !== "X") return { source, id };
    }
    const q = p.doi ? `DOI:"${p.doi}"` : p.title ? `TITLE:"${String(p.title).replace(/"/g, "")}"` : null;
    if (!q) return null;
    const url = new URL(`${base}/search`);
    Object.entries({ query: q, format: "json", resultType: "lite", pageSize: 1 }).forEach(([k, v]) => url.searchParams.set(k, v));
    const hit = (await getJSON(url)).resultList?.result?.[0];
    return hit?.id && hit?.source ? { source: hit.source, id: hit.id } : null;
  }

  /** kind: "references" (earlier work) or "citations" (later work). */
  async function related(p, kind) {
    const key = `${kind}|${p.doi || p.id || p.title}`;
    if (cache.has(key)) return cache.get(key);
    const job = (async () => {
      const rec = await resolve(p);
      if (!rec) return { papers: [], found: false };
      const url = new URL(`${base}/${rec.source}/${rec.id}/${kind}`);
      Object.entries({ format: "json", pageSize: 100, page: 1 }).forEach(([k, v]) => url.searchParams.set(k, v));
      const d = await getJSON(url);
      const list = kind === "references" ? d.referenceList?.reference : d.citationList?.citation;
      const papers = (list || []).filter((r) => r.title).map(toPaper);
      if (kind === "citations") papers.sort((a, b) => b.citedBy - a.citedBy || (b.year || 0) - (a.year || 0));
      else papers.sort((a, b) => (b.year || 0) - (a.year || 0));
      return { papers, found: true, total: d.hitCount };
    })();
    job.catch(() => cache.delete(key));
    cache.set(key, job);
    return job;
  }

  return { related, resolve };
}
