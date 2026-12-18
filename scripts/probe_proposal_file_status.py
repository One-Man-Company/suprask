#!/usr/bin/env python3
"""Zondas `db.upsert_proposals()` kryptingam būsenos atnaujinimui.

Kodėl šis failas egzistuoja
---------------------------
`agents/README.md` žadėjo: „Jei nori, kad būsena pasikeistų iš failo, įrašyk ją
aiškiai (`done`, `blocked`, `obsolete`).“ O `agents/db.py::upsert_proposals()`
`ON CONFLICT` ignoravo VISAS failo būsenas. Todėl #41652 buvo įgyvendintas
paleidime #484 ir jo failas pažymėtas `status: done`, bet `agents/runs.db` liko
`new` — eilė 25 dienas kartojo jį kaip neatliktą darbą, o `check_agents.py`
skaičiavo kaip sisteminį pasiūlymą, laukiantį >3 d.

Pataisa leidžia TIK kryptingą perėjimą `new → done/obsolete/blocked` iš failo;
atgal (terminalus → `new`) būsena niekada negrįžta, o `blocked`/`done` DB
neaplenkdamas `new` šablonas iš failo neatidaro.

  S1 naujas failas su `new` → DB `new`
  S2 tas pats failas pakeistas į `done` → DB `done` (ir `note` užpildyta)
  S3 failas vėl `new` → DB lieka `done` (šablonas neatidaro)
  S4 DB `blocked`, failas `done` → DB lieka `blocked` (žmogaus sprendimo
     neperrašome)
  S5 DB `new`, failas `obsolete` → DB `obsolete` ir `note`
  S6 `title` atnaujinamas kaip ir anksčiau
  S7 negatyvi kontrolė: neegzistuojantis/netinkamas JSON nekeičia DB

Be tinklo. Dirba su laikina DB ir laikinais failais `agents/work/` viduje,
tikros `agents/runs.db` neliečia.

Naudojimas:
    python3 scripts/probe_proposal_file_status.py      # 0 — visi lūkesčiai
"""

from __future__ import annotations

import json
import pathlib
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "agents"))

import db  # noqa: E402


def write_proposal(path: pathlib.Path, status: str, title: str = "Zondas") -> None:
    path.write_text(json.dumps({
        "role": "kritikas",
        "run_id": 1,
        "created": "2026-11-23T11:58:00+02:00",
        "type": "kritika",
        "title": title,
        "body": "Zondo turinys.",
        "target": "scripts/check_published.py",
        "priority": "normal",
        "status": status,
        "evidence": ["zondas"],
    }, ensure_ascii=False), encoding="utf-8")


def row_for(pid: int) -> dict:
    return next(r for r in db.proposals(500) if int(r["id"]) == int(pid))


def main() -> int:
    old_path = db.DB_PATH
    work = ROOT / "agents" / "work"
    work.mkdir(parents=True, exist_ok=True)
    ok = fail = 0

    def check(name: str, cond: bool, extra: str = "") -> None:
        nonlocal ok, fail
        if cond:
            ok += 1
            print(f"OK   {name} {extra}")
        else:
            fail += 1
            print(f"FAIL {name} {extra}")

    with tempfile.TemporaryDirectory(prefix="probe-status-", dir=work) as td:
        tmp = pathlib.Path(td)
        try:
            db.DB_PATH = tmp / "runs.db"
            db.init()
            prop = tmp / "zondas.json"

            # S1 — naujas failas su `new` įrašomas kaip `new`.
            write_proposal(prop, "new", "Pirma versija")
            db.upsert_proposals([prop])
            rows = db.proposals(50)
            check("S1 naujas failas new", len(rows) == 1 and rows[0]["status"] == "new",
                  f"status={rows[0]['status'] if rows else None}")
            pid = int(rows[0]["id"])

            # S2 — failas pažymėtas `done`: DB atnaujinama, note užpildoma.
            write_proposal(prop, "done", "Antra versija")
            db.upsert_proposals([prop])
            r = row_for(pid)
            check("S2 new → done iš failo", r["status"] == "done",
                  f"status={r['status']}")
            check("S2 note užpildyta", "done" in (r["note"] or ""),
                  f"note={r['note']!r}")

            # S3 — failas vėl `new`: `done` neišjungiama.
            write_proposal(prop, "new", "Trečia versija")
            db.upsert_proposals([prop])
            r = row_for(pid)
            check("S3 šabloninis new neatidaro done", r["status"] == "done",
                  f"status={r['status']}")
            check("S3 note neprarasta", "done" in (r["note"] or ""),
                  f"note={r['note']!r}")
            check("S6 title atnaujintas", r["title"] == "Trečia versija",
                  f"title={r['title']!r}")

            # S4 — DB `blocked`, failas `done`: žmogaus sprendimas lieka.
            db.set_proposal_status(pid, "blocked", "žmogaus sprendimas")
            write_proposal(prop, "done", "Ketvirta versija")
            db.upsert_proposals([prop])
            r = row_for(pid)
            check("S4 blocked → done nekeičiama", r["status"] == "blocked",
                  f"status={r['status']}")
            check("S4 note nepakeista", r["note"] == "žmogaus sprendimas",
                  f"note={r['note']!r}")

            # S5 — DB `new`, failas `obsolete`: triage būsena pritaikyta.
            prop2 = tmp / "zondas2.json"
            write_proposal(prop2, "new", "Penkta")
            db.upsert_proposals([prop2])
            all_rows = {r["file"]: r for r in db.proposals(500)}
            rel2 = str(prop2.relative_to(ROOT))
            pid2 = int(all_rows[rel2]["id"])
            write_proposal(prop2, "obsolete", "Penkta")
            db.upsert_proposals([prop2])
            r2 = row_for(pid2)
            check("S5 new → obsolete iš failo", r2["status"] == "obsolete",
                  f"status={r2['status']}")
            check("S5 note užpildyta", "obsolete" in (r2["note"] or ""),
                  f"note={r2['note']!r}")

            # S7 — netinkamas JSON nekeičia būsenos ir nestabdo kitų.
            bad = tmp / "blogas.json"
            bad.write_text("{ne json", encoding="utf-8")
            db.upsert_proposals([bad])
            check("S7 blogas JSON neįrašytas",
                  not any(r["file"] == str(bad.relative_to(ROOT)) for r in db.proposals(500)))
        finally:
            db.DB_PATH = old_path

    print(f"\nRezultatas: {ok}/{ok + fail} lūkesčių")
    return 0 if fail == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
