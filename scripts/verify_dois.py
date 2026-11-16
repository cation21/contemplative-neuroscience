#!/usr/bin/env python3
"""Check every paper identifier in knowledge/papers.yaml against its registry and compare titles.

    python scripts/verify_dois.py              # report only
    python scripts/verify_dois.py --write      # set verified: true for entries that match

- DOIs are checked against Crossref. Crossref stores some subtitles separately ("Title" plus
  "A Systematic Review"), so our title is compared with both the title and title: subtitle.
- arXiv identifiers (papers without a DOI) are checked against the arXiv API.
- Entries with only a URL cannot be checked automatically and are listed.

Exits non-zero if any identifier fails to resolve or its title differs substantially.
Uses only the standard library (plus PyYAML) so it runs in a bare CI image.
"""
from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
PAPERS = ROOT / "knowledge" / "papers.yaml"
UA = "contemplative-neuroscience-kb/1.0 (https://github.com/cation21/contemplative-neuroscience)"


def norm(s: str) -> str:
    s = re.sub(r"<[^>]+>", "", s or "")
    return re.sub(r"[^a-z0-9 ]", "", " ".join(s.lower().split())).strip()


def fetch(url: str) -> bytes | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise


def crossref_titles(doi: str) -> list[str] | None:
    """Registered title, plus 'title: subtitle' when Crossref stores a subtitle."""
    raw = fetch("https://api.crossref.org/works/" + urllib.parse.quote(doi))
    if raw is None:
        return None
    msg = json.loads(raw)["message"]
    title = (msg.get("title") or [""])[0]
    subtitle = (msg.get("subtitle") or [""])[0]
    return [title] + ([f"{title}: {subtitle}"] if subtitle else [])


def arxiv_titles(arxiv_id: str) -> list[str] | None:
    raw = fetch("https://export.arxiv.org/api/query?" + urllib.parse.urlencode({"id_list": arxiv_id}))
    if raw is None:
        return None
    titles = re.findall(r"<title>(.*?)</title>", raw.decode("utf-8"), re.S)
    return [" ".join(titles[1].split())] if len(titles) > 1 else None   # titles[0] is the feed's


def best_ratio(candidates: list[str], ours: str) -> tuple[float, str]:
    scored = [(difflib.SequenceMatcher(None, norm(c), norm(ours)).ratio(), c) for c in candidates]
    return max(scored)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--threshold", type=float, default=0.85)
    args = ap.parse_args()

    text = PAPERS.read_text(encoding="utf-8")
    papers = yaml.safe_load(text)["papers"]
    failures, confirmed, unchecked = [], [], []

    for p in papers:
        if p.get("doi"):
            kind, ident, titles = "DOI", str(p["doi"]), crossref_titles(str(p["doi"]))
            time.sleep(0.2)
        elif p.get("arxiv"):
            kind, ident, titles = "arXiv", str(p["arxiv"]), arxiv_titles(str(p["arxiv"]))
            time.sleep(3)                     # arXiv asks for a 3 s gap between calls
        else:
            unchecked.append(p["id"])
            continue
        if not titles:
            failures.append(f"{p['id']}: {kind} {ident} not found")
            continue
        ratio, matched = best_ratio(titles, p["title"])
        if ratio < args.threshold:
            failures.append(f"{p['id']}: title mismatch ({ratio:.2f})\n    ours:     {p['title']}\n    {kind:<9} {matched}")
        else:
            confirmed.append(p["id"])

    print(f"Confirmed {len(confirmed)} identifiers (DOI and arXiv).")
    if unchecked:
        print("No DOI or arXiv id, checked by hand only: " + ", ".join(unchecked))
    if failures:
        print("Problems:\n  " + "\n  ".join(failures))

    if args.write and confirmed:
        # Flip `verified: false` to true only inside confirmed entries, preserving formatting.
        blocks = re.split(r"(?m)^(?=- id: )", text)
        for i, block in enumerate(blocks):
            m = re.match(r"- id: (\S+)", block)
            if m and m.group(1) in confirmed:
                blocks[i] = block.replace("verified: false", "verified: true", 1)
        PAPERS.write_text("".join(blocks), encoding="utf-8")
        print("Updated verified flags in knowledge/papers.yaml")

    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
