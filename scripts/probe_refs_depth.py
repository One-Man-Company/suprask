#!/usr/bin/env python3
"""Zondas: ar `check_refs.py` mato gylio taisyklę ir ar sąrašas vienas.

Kodėl šis failas egzistuoja (LL-36, LL-38, LL-210). `404.html` GitHub Pages
atiduoda **bet kuriame** neteisingame adrese, tad naršyklė jį renderina to
adreso gylyje. Santykinė `./assets/css/main.css` tokiame puslapyje veda į 404 —
vaikas pamato baltą nestiliuotą puslapį. `check_published.py` tą taisyklę turi
nuo #560 (`depth_refs()`), bet `check_refs.py` — vienintelis įrankis, kuris
tikrina, ar nuorodos taikinys apskritai yra, — iki šiol sprendė nuorodą failo
katalogo atžvilgiu ir tokį puslapį laikė sveiku.

Trys dalykai, kuriuos šis zondas įrodo paleidžiamai, o ne docstringu:
  S1 — `check_refs.py --self-test` kerta (5 neigiamos kontrolės: R1–R5).
  S2 — realaus repo `404.html` neturi nė vienos santykinės nuorodos
       (`check_published.depth_refs`), tad taisyklė ne tik egzistuoja, bet ir
       šiandien yra žalia dėl teisingo puslapio, ne dėl aklos patikros.
  S3 — sąrašas tikrai vienas: `check_published.DEPTH_SERVED` yra **tas pats**
       objektas kaip `served_at_depth.SERVED_AT_DEPTH`. Jei kas nors vėl
       įrašys sąrašą ranka, du vartai išsiskirs tyliai (LL-38), o šis zondas
       bus raudonas.

Be tinklo, < 5 s (CI ciklas `scripts/probe_*.py` jį paima pats).

Naudojimas:
    python3 scripts/probe_refs_depth.py      # 0 — visi trys teiginiai įrodyti
"""

from __future__ import annotations

import pathlib
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import check_published  # noqa: E402  — sąrašo identity patikra
import served_at_depth  # noqa: E402


def main() -> int:
    failures: list[str] = []

    # S1: savitikra per CLI — tas pats kelias, kurį paleistų žmogus.
    proc = subprocess.run(
        [sys.executable, str(HERE / "check_refs.py"), "--self-test"],
        capture_output=True, text=True, timeout=60,
    )
    last = (proc.stdout.strip().splitlines() or [""])[-1]
    ok = proc.returncode == 0 and "5/5" in proc.stdout
    print(f"{'✔' if ok else '✘'} S1: check_refs --self-test → {last}")
    if not ok:
        failures.append("S1")

    # S2: realus 404.html — taisyklė žalia dėl teisingo puslapio.
    rel = "404.html"
    info = check_published.depth_refs(rel)
    ok = (not info["skipped"] and info["checked"] > 0 and not info["relative"])
    print(f"  {'✔' if ok else '✘'} S2: {rel} — nuorodų iš viso {info['checked']}, "
          f"santykinės: {len(info['relative'])}")
    if not ok:
        failures.append("S2")

    # S3: vienas sąrašas, ne dvi kopijos.
    ok = check_published.DEPTH_SERVED is served_at_depth.SERVED_AT_DEPTH
    print(f"  {'✔' if ok else '✘'} S3: DEPTH_SERVED vienas šaltinis "
          f"({', '.join(served_at_depth.SERVED_AT_DEPTH)})")
    if not ok:
        failures.append("S3")

    print(f"Zondas refs-gylis: {3 - len(failures)}/3"
          + ("" if not failures else f" — klaida: {', '.join(failures)}"))
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
