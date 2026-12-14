#!/usr/bin/env python3
"""Zondas: publikavimo vartai matuoja publikuojamų failų rinkinį, ne commit'ų skaičių.

LL-139 (užrašyta 2026-11-22, #442): bėgiklio `[sistema]` likučio commit'as
(`agents/log/`, `research/`, `docs/`, `scripts/`) perkelia HEAD, bet vaikui
nieko nekeičia. Vartai, kurie skaičiuoja `origin/main..HEAD` commit'us, todėl
kiekvieną paleidimą skelbė raudoną „nepublikuota“ — matuota 2026-12-14 (#886):
repo HEAD 0260baf0, gyva svetainė a3261d1f, vienintelis neišstumtas commit
prideda `agents/log/publikavimo-agentas-2026-12-13T2300.md`, o 114/118
publikuojamų failų sutampa baitais (likę 4 skyrėsi tik `?v=` žyma).

Zondas be tinklo ir be modelio: `.venv` nereikia. Tikrina:
  P — `_published_path()` atpažįsta publikavimo sutartį (pages.yml);
  V — `verdict()`: publikuojamas failas → raudona; vien agents/log/ → žalia;
      senas snapshot'as be naujo rakto → raudona su žodžiais „neišmatuota“;
  G — `changed_since_origin()` tikrame git repo (su ir be `origin/main`);
  A — `origin_version()` grąžina `origin/main` SHA, ne HEAD.

Neigiamos kontrolės (LL-28) yra P3, P5, V3, V4, G2: kiekviena išima po vieną
taisyklę, ir zondas turi kristi. Jei kuri nustoja kristi — taisyklė dingo.
"""
from __future__ import annotations

import importlib.util
import pathlib
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
PASS = 0
FAIL: list[str] = []


def check(name: str, cond: bool, detail: str = "") -> None:
    global PASS
    if cond:
        PASS += 1
        print(f"✔ {name}" + (f" — {detail}" if detail else ""))
    else:
        FAIL.append(name)
        print(f"✘ {name}" + (f" — {detail}" if detail else ""))


def load():
    spec = importlib.util.spec_from_file_location("cp", ROOT / "scripts" / "check_published.py")
    assert spec is not None and spec.loader is not None
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)  # importas tik apibrėžia funkcijas; tinklo nekvietė
    return mod


def minimal(**extra) -> dict:
    data = {
        "scope_checked": True,
        "published_measured": True,
        "bytes_checked": True,
        "live_measured": True,
        "stale": [],
        "unpushed_checked": True,
        "unpushed_commits": 0,
        "behind_checked": True,
        "behind_commits": 0,
    }
    data.update(extra)
    return data


def git(repo: pathlib.Path, *args: str) -> str:
    proc = subprocess.run(["git", *args], cwd=repo, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"git {args} → {proc.returncode}: {proc.stderr.strip()}")
    return proc.stdout.strip()


def main() -> int:
    cp = load()

    # P — publikavimo sutartis (`pages.yml`: cp -r assets content + cp ./*.html)
    check("P1 content/ yra publikuojamas", cp._published_path("content/lt/grade-01/index.json"))
    check("P2 assets/ yra publikuojamas", cp._published_path("assets/js/sims/calba.js"))
    check("P3 šaknies html yra publikuojamas", cp._published_path("index.html"))
    check("P4 sąrašo failai nepublikuojami",
          not any(cp._published_path(p) for p in (
              "agents/log/tikrintojas-2026-12-14T0552.md", "research/wiki/changelog.md",
              "docs/KURINIO-STANDARTAS.md", "scripts/check_published.py",
              "AGENTS.md", ".probe-index.html", "content/AGENTS.md")),
          "agents/, research/, docs/, scripts/, AGENTS.md → ne")
    check("P5 AGENTS.md nepraeina nė iš content/",
          not cp._published_path("content/lt/grade-01/AGENTS.md"))

    # V — verdiktas
    v1 = cp.verdict(minimal(unpushed_commits=1, published_changed_checked=True,
                            published_changed=["content/lt/grade-01/index.json"]))
    check("V1 neišstumtas publikuojamas failas → raudona",
          not v1["ok"] and any("publikuojamas failas" in r for r in v1["reasons"]),
          str(v1["reasons"]))
    v2 = cp.verdict(minimal(unpushed_commits=1, published_changed_checked=True,
                            published_changed=[]))
    check("V2 vien agents/log/ commit'as → žalia", v2["ok"], str(v2["reasons"]))
    v3 = cp.verdict(minimal(unpushed_commits=1))
    check("V3 senas snapshot'as be skirtumo matavimo → raudona, bet žodžiais",
          not v3["ok"] and any("neišmatuotas" in r or "neišsiųst" in r for r in v3["reasons"]),
          str(v3["reasons"]))
    v4 = cp.verdict(minimal(unpushed_checked=False, unpushed_commits=0))
    check("V4 neįvykusi patikra → raudona", not v4["ok"], str(v4["reasons"]))

    # G/A — tikras git repo
    with tempfile.TemporaryDirectory() as tmp:
        repo = pathlib.Path(tmp)
        git(repo, "init", "-q", "-b", "main")
        git(repo, "config", "user.email", "zondas@example.invalid")
        git(repo, "config", "user.name", "zondas")
        (repo / "content").mkdir()
        (repo / "content" / "a.json").write_text("{}\n", encoding="utf-8")
        (repo / "index.html").write_text("<html></html>\n", encoding="utf-8")
        git(repo, "add", "-A")
        git(repo, "commit", "-qm", "bazė")
        base = git(repo, "rev-parse", "HEAD")
        git(repo, "update-ref", "refs/remotes/origin/main", base)
        (repo / "agents").mkdir()
        (repo / "agents" / "log").mkdir()
        (repo / "agents" / "log" / "x.md").write_text("ataskaita\n", encoding="utf-8")
        git(repo, "add", "-A")
        git(repo, "commit", "-qm", "[sistema] likutis")

        old_root = cp.ROOT
        cp.ROOT = repo
        try:
            changed, ok = cp.changed_since_origin()
            check("G1 agents/log/ commit'as matomas kaip skirtumas",
                  ok and changed == ["agents/log/x.md"], f"{changed} ok={ok}")
            check("G2 tas pats skirtumas nepublikuojamas",
                  not any(cp._published_path(p) for p in changed))
            check("A1 origin_version() = origin/main, ne HEAD",
                  cp.origin_version() == base[:8],
                  f"{cp.origin_version()} vs origin {base[:8]} / HEAD {git(repo, 'rev-parse', '--short=8', 'HEAD')}")

            (repo / "content" / "b.json").write_text("{}\n", encoding="utf-8")
            git(repo, "add", "-A")
            git(repo, "commit", "-qm", "turinys")
            changed2, ok2 = cp.changed_since_origin()
            check("G3 neišstumtas turinio commit'as lieka raudonas",
                  ok2 and any(cp._published_path(p) for p in changed2), f"{changed2}")

            git(repo, "update-ref", "-d", "refs/remotes/origin/main")
            changed3, ok3 = cp.changed_since_origin()
            check("G4 be origin/main matavimas neįvyko (ne „0“)", changed3 == [] and ok3 is False,
                  f"{changed3} ok={ok3}")
            v5 = cp.verdict(minimal(unpushed_checked=False, unpushed_commits=0))
            check("G4b be git verdiktas raudonas", not v5["ok"], str(v5["reasons"]))
        finally:
            cp.ROOT = old_root

    print()
    total = PASS + len(FAIL)
    print(f"{PASS} / {total} · {len(FAIL)} problemų")
    for name in FAIL:
        print(f"  KRITO: {name}")
    return 0 if not FAIL else 1


if __name__ == "__main__":
    sys.exit(main())
