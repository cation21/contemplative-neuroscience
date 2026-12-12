# Contributing

Additions and corrections are welcome. Everything in the interface comes from the YAML files in
[`knowledge/`](knowledge), so most contributions are a small edit there.

## Add a paper

Append an entry to `knowledge/papers.yaml`:

```yaml
- id: surname-2025-keyword          # unique, lowercase
  title: "Exact published title"
  authors: "Surname A, et al."
  year: 2025
  venue: Journal name
  doi: 10.xxxx/xxxxx                 # or arxiv: "2501.01234", or url:
  verified: false                    # CI checks the DOI against Crossref and flips this
  type: empirical                    # empirical | review | meta-analysis | theory | methods | dataset | tool
  practices: [focused-attention]     # see the header of papers.yaml for the vocabulary
  modalities: [EEG]
  topics: [mind-wandering, theta]
  summary: >
    One or two sentences in your own words. Do not paste the abstract.
```

Then run:

```bash
pip install pyyaml
python scripts/build_kb.py        # validates, regenerates site/data/kb.json and the README lists
```

Commit the YAML change together with the regenerated files. CI fails if they are out of sync.

## Add a dataset, tool, database, lab or concept

Same pattern in the matching file. Link datasets and tools to a paper with `paper: <paper-id>`.
Concepts need a `group` (practice, tradition, cognition, emotion, self, methods or theory).

## Add a course, book or guide

Methodology contributions are the most useful thing a working researcher can add: courses,
textbooks, tutorials, summer schools, reporting guidelines, and your own lecture notes if they
are openly available. Append to `knowledge/resources.yaml`:

```yaml
- id: short-unique-id
  name: Course or book title
  provider: Who runs or wrote it
  kind: course                       # course | book | tutorial | programme | guideline | platform
  cost: free                         # free | free-to-audit | paid | application
  level: [student, phd]              # newcomer | student | phd
  topics: [EEG, statistics]
  languages: [en]                    # teaching languages, ISO 639-1
  url: https://...
  description: >
    Two sentences: what it teaches and who it is for.
```

## Improve a roadmap

Roadmaps live in `knowledge/roadmaps.yaml`. Each step has a `title`, a `why` (one or two
sentences), a concrete task in `do`, and lists of ids from the other files (`papers`,
`concepts`, `resources`, `tools`, `datasets`, `databases`, `organizations`). Keep steps small,
mix classic and recent work, and include at least one critical or null result in each roadmap.
The build fails if a step points to an id that does not exist.

## Papers in Indian languages

Papers and theses in Hindi, Telugu, Tamil, Kannada, Bengali, Marathi and other languages are
very welcome, as are English summaries of them. Add the paper as usual with two extra fields:

```yaml
  language: te                       # ISO 639-1 code of the paper's language
  title_en: "English translation of the title"
  region: [india]                    # if the research was done at an Indian institution
```

Theses from Indian universities can be cited by their Shodhganga handle URL. Add `traditions`
(for example `vipassana`, `pranayama`, `yoga-nidra`) when a paper studies a named tradition; see
the header of `papers.yaml` for the list.

## Standards

- Prefer primary sources and peer-reviewed work; mark preprints as such in `venue`.
- Summaries describe what a study did and found, including null results and limits.
- Keep claims proportional to the evidence. Small, cross-sectional or single-case studies
  should say so.

## Code

```bash
pytest -q clm/tests                       # Python
node --test tests/search-core.test.mjs    # JavaScript
python tests/ui_test.py                   # end-to-end UI test (needs Playwright + Chrome)
python scripts/verify_dois.py             # check every DOI against Crossref
```
