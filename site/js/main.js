// Composition root: load the two small data files, build the shared services once, and hand
// them to each view through `ctx`. Views never construct services themselves, so any of them
// can be swapped (a mock encoder in tests, another live-search provider) in this one place.

import { createActions } from "./core/actions.js";
import { $, $$, fetchJSON } from "./core/dom.js";
import { createRouter } from "./core/router.js";
import { createStore } from "./core/store.js";
import { createCitations } from "./services/citations.js";
import { createCollection } from "./services/collection.js";
import { createModelService } from "./services/model-service.js";
import { createPaperUI } from "./views/paper-ui.js";

const SITE = "Contemplative Neuroscience";
const ROUTES = {
  home: { title: SITE, load: () => import("./views/home.js") },
  roadmaps: { title: `Roadmaps · ${SITE}`, load: () => import("./views/roadmaps.js") },
  methods: { title: `Methods & courses · ${SITE}`, load: () => import("./views/methods.js") },
  india: { title: `India · ${SITE}`, load: () => import("./views/india.js") },
  explore: { title: `Explore · ${SITE}`, load: () => import("./views/explore.js") },
  find: { title: `Find papers · ${SITE}`, load: () => import("./views/finder.js") },
  map: { title: `Map · ${SITE}`, load: () => import("./views/map.js") },
  collection: { title: `Collection · ${SITE}`, load: () => import("./views/collection.js") },
  how: { title: `How the ranking works · ${SITE}`, load: () => import("./views/how.js") },
  about: { title: `About · ${SITE}`, load: async () => ({}) },
};

const [kb, config] = await Promise.all([fetchJSON("data/kb.json"), fetchJSON("data/config.json")]);
const ctx = { kb, config, store: createStore({ highlight: new Set(), queryPoint: null, pendingQuery: null }) };
ctx.actions = createActions();
ctx.collection = createCollection();
ctx.citations = createCitations(config);
ctx.models = createModelService({ config, kb });
ctx.router = createRouter({
  routes: ROUTES,
  fallback: "home",
  ctx,
  onChange(id, route) {
    document.title = route.title;
    for (const a of $$(".nav a[data-route]")) {
      if (a.dataset.route === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    document.body.dataset.route = id;
    $("#nav").classList.remove("open");
    $("#nav-toggle").setAttribute("aria-expanded", "false");
  },
});
ctx.ui = createPaperUI(ctx);

const showCount = () => {
  const n = ctx.collection.size, badge = $("#coll-count");
  badge.textContent = n;
  badge.classList.toggle("has", n > 0);
};
ctx.collection.events.addEventListener("change", showCount);
showCount();

const c = kb.counts;
$("#about-stats").textContent = `Knowledge base: ${c.papers} papers, ${c.roadmaps} roadmaps, ${c.resources} courses and guides, `
  + `${c.concepts} concepts, ${c.datasets} datasets, ${c.tools} tools, ${c.databases} databases, ${c.organizations} institutions.`;

$("#nav-toggle").addEventListener("click", () => {
  const open = $("#nav").classList.toggle("open");
  $("#nav-toggle").setAttribute("aria-expanded", String(open));
});

ctx.router.start();
