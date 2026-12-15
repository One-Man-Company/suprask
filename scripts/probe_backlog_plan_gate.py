#!/usr/bin/env python3
"""Zondas #107536: ar `backlog_proposals.plan()` neatveria programos eilutės,
kuri nėra tikra pozicija, ir ar tikrina `target` numerį.

Atmetimo taisyklė turi gyventi producente (čia), o ne tik generatoriuje
(`curriculum_backlog.py`), nes vartas, lyginantis su tuo pačiu skaitytuvu,
klaidos nepamato iš principo (LL-326). Be tinklo, < 0,1 s; tinka CI ciklui.

Lūkesčiai:
  P1 komentaro eilutė (`section = Ko platformoje nėra`) atmetama
  P2 eilutė be `sritis` atmetama
  P3 eilutė su `outcome = programoje … nėra` atmetama
  P4 tikra pozicija su laisvu numeriu priimama (teigiama kontrolė)
  P5 jau esamas `target` failas atmetamas, o ne verčiamas antru darbu
  P6 pasislinkęs `target` numeris atmetamas
"""
from __future__ import annotations

import json
import pathlib
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "agents"))
import backlog_proposals as bp  # noqa: E402

fails: list[str] = []
runs = 0


def check(name: str, ok: bool, detail: str = "") -> None:
    global runs
    runs += 1
    print(("✔" if ok else "✗"), name, ("— " + detail if detail else ""))
    if not ok:
        fails.append(name)


def row(**kw) -> dict:
    base = {
        "key": "A:testas", "section": "A. Kalbinis ugdymas", "sritis": "Lietuvių kalba",
        "topic": "Testo tema", "outcome": "Tikras programos reikalavimas",
        "level": "", "interactivity": "", "svietimas": "", "hours": "1",
        "strand": "matematika", "modules": [], "status": "missing",
        "source": "zondas.md:1", "target": "",
    }
    base.update(kw)
    return base


mat_dir = ROOT / "content" / "lt" / "grade-01" / "matematika"
max_num = max(int(f.name.split("-")[0]) for f in mat_dir.glob("*.json") if f.name[:2].isdigit())
free_num = max_num + 1
free_target = f"content/lt/grade-01/matematika/{free_num:02d}-testas.json"
existing_target = f"content/lt/grade-01/matematika/04-skaiciu-tiese.json"

# Duomenys rašomi į laikiną failą, o ne į repo backlog.json.
with tempfile.TemporaryDirectory() as td:
    path = pathlib.Path(td) / "backlog.json"
    old_backlog = bp.BACKLOG
    bp.BACKLOG = path

    def run_plan(rows: list[dict]) -> tuple[list[dict], list[str]]:
        path.write_text(json.dumps({"grade": 1, "curriculum_positions": len(rows),
                                    "counts": {"covered": 0, "partial": 0, "missing": len(rows)},
                                    "rows": rows}, ensure_ascii=False), encoding="utf-8")
        rejected: list[str] = []
        items = bp.plan(1, 10, rejected)
        return items, rejected

    items, rej = run_plan([row(target=free_target, section="Ko platformoje nėra", sritis="")])
    check("P1 komentaro eilutė atmetama",
          not items and any("ne programos" in r for r in rej), "; ".join(rej)[:120])

    items, rej = run_plan([row(target=free_target, sritis="")])
    check("P2 eilutė be sritis atmetama",
          not items and any("ne programos" in r for r in rej), "; ".join(rej)[:120])

    items, rej = run_plan([row(target=free_target,
                               outcome="programoje 1 kl. nėra")])
    check("P3 outcome „programoje … nėra“ atmetama",
          not items and any("ne programos" in r for r in rej), "; ".join(rej)[:120])

    items, rej = run_plan([row(target=free_target)])
    check("P4 tikra pozicija priimama",
          len(items) == 1 and items[0]["payload"]["target"] == free_target and not rej,
          f"priimta {len(items)}, atmesta {rej}")

    items, rej = run_plan([row(target=existing_target)])
    check("P5 esamas target failas atmetamas",
          not items and any("jau yra" in r for r in rej), "; ".join(rej)[:120])

    items, rej = run_plan([row(target="content/lt/grade-01/matematika/01-testas.json")])
    check("P6 pasislinkęs numeris atmetamas",
          not items and any("nesutampa" in r for r in rej), "; ".join(rej)[:120])

    bp.BACKLOG = old_backlog

print(f"\nZondas: {fails} nepavykę lūkesčiai iš {runs}")
sys.exit(1 if fails else 0)
