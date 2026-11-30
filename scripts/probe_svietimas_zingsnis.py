#!/usr/bin/env python3
"""Vartas: `svietimas1` citata turi nurodyti TĄ žingsnį, kuris egzistuoja gairėse.

Kodėl šis zondas egzistuoja (LL-283)
------------------------------------
Modulyje `11-ikraunama-ar-vienkartine` (1 kl., technologijos) trečia
`svietimas1` eilutė skelbė:

    „4 žingsnis — skirtingi keliai prie to paties: baterijos rūšį vaikas
    atpažįsta ir iš ženklo, ir iš pasekmės žaislui, ir iš mokytojo atneštų
    daiktų.“

Eilutė rodoma mokytojui modulio puslapyje (`assets/js/app.js:578`, skiltis
„Švietimas #1 sąsaja“) ir atrodo kaip citata iš dešimties žingsnių programos.
Bet „Švietimo kelrodyje“ 4 žingsnis yra „Profesionalūs ir autonomiškai
veikiantys mokyklų vadovai“ (`sources/kelrodis-istplestine.txt:58–62`), o
žodžių „skirtingi keliai“ visuose trijuose `sources/*.txt` nėra nė karto.
`docs/SVIETIMAS-1-GAIRES.md` 4 žingsniui skyriaus neturi — platforma mokyklų
vadovų nevertina.

Kodėl to nematė joks vartas: `validate_content.py` klausė tik „ar
`svietimas1` netuščias“; `check_language.py` šio lauko neskaito (tai
suaugusiojo tekstas), `check_audio.py` jo nerenka. Numeris nebuvo lyginamas
su dokumentu, iš kurio cituojama — tas pats dviejų egzempliorių defektas kaip
LL-38, tik ne apie skaičių ribą, o apie citatos šaltinį.

Ką tikrina
----------
  S1  Gairių dokumente rasti žingsniai yra būtent 1, 2, 3, 5, 6, 8, 9, 10 —
      t. y. 4 ir 7 neturi skyriaus. Skaičiai imami iš failo, ne iš kodo.
  S2  Senoji eilutė („4 žingsnis“) grynoje funkcijoje — pažeidimas.
  S3  Dabartinė modulio eilutė („5 žingsnis“) — švari.
  S4  Eilutė su teisingu numeriu, bet svetimu taisyklių kodu („5 žingsnis …
      (T3.1)“) — pažeidimas; suderintas kodas („3 žingsnis … (T3.1)“) — ne.
  S5  **Neigiama kontrolė per patį vartą**: laikina modulio kopija su senąja
      eilute turi duoti `validate_content.check_module` klaidą, o dabartinis
      failas — ne. Be šio lūkščio S3 reikštų tik „failas įskaitomas“.
  S6  Visas repo 1 klasės turinys praeina vartą (103 moduliai) — taisyklė
      negrūna to, ką jau patvirtino žmogus.

Be tinklo, be naršyklės, < 2 s — įsijungia į CI `probe_*.py` ciklą.
"""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import validate_content as vc  # noqa: E402

MODULE = ROOT / "content/lt/grade-01/technologijos/11-ikraunama-ar-vienkartine.json"
OLD_LINE = (
    "4 žingsnis — skirtingi keliai prie to paties: baterijos rūšį vaikas "
    "atpažįsta ir iš ženklo, ir iš pasekmės žaislui, ir iš mokytojo atneštų daiktų."
)

checks: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    checks.append((name, bool(ok), detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")


def module_errors(lines: list[str] | None, tmp: Path) -> list[str]:
    """`check_module` laikinoje kopijoje su pakeistu `svietimas1`."""
    data = json.loads(MODULE.read_text(encoding="utf-8"))
    if lines is not None:
        data["svietimas1"] = lines
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    rep = vc.Report()
    grades_meta = json.loads((ROOT / "content/lt/grades.json").read_text(encoding="utf-8"))
    vc.check_module(tmp, data, rep, vc.registered_sims(), grades_meta)
    return [e for e in rep.errors if "svietimas1" in e]


def main() -> int:
    target_dir = MODULE.parent
    created: list[Path] = []
    allowed = vc.svietimas_steps()

    try:
        # S1 — normos šaltinis yra dokumentas, o ne kodo lentelė
        check(
            "S1 gairės turi žingsnius 1,2,3,5,6,8,9,10 (4 ir 7 — ne)",
            allowed == {1, 2, 3, 5, 6, 8, 9, 10},
            f"rasta: {sorted(allowed)}",
        )

        # S2 — būtent tas defektas, dėl kurio zondas rašytas
        r = vc.svietimas_step_problems([OLD_LINE], allowed)
        check("S2 sena eilutė („4 žingsnis“) pagauta", bool(r),
              r[0][1] if r else "nepagauta")

        # S3 — dabartinė modulio būsena
        current = json.loads(MODULE.read_text(encoding="utf-8"))["svietimas1"]
        r = vc.svietimas_step_problems(current, allowed)
        check("S3 dabartinė modulio eilutė švari", not r,
              "; ".join(w for _, w in r)[:160] or "0")

        # S4 — taisyklių kodo ir žingsnio sankirta
        r = vc.svietimas_step_problems(
            ["5 žingsnis — pozityvi aplinka: užuomina laiku (T3.1)."], allowed)
        ok = bool(r) and "T3.x" in r[0][1]
        check("S4 „5 žingsnis … (T3.1)“ pagautas", ok, r[0][1] if r else "nepagauta")
        r = vc.svietimas_step_problems(
            ["3 žingsnis — pagalba laiku: užuomina kiekvienai užduočiai (T3.1, T3.3)."], allowed)
        check("S4b suderintas kodas („3 žingsnis … (T3.1)“) švarus", not r,
              "; ".join(w for _, w in r) or "0")

        # S5 — per tikrą vartą, su sena ir dabartine eilute
        cur = target_dir / f"_{MODULE.stem}-probe-s5-now.json"
        created.append(cur)
        errs_now = module_errors(None, cur)
        check("S5 dabartinis modulis per validate_content — 0 klaidų",
              not errs_now, "; ".join(errs_now)[:160] or "0")

        old = target_dir / f"_{MODULE.stem}-probe-s5-old.json"
        created.append(old)
        errs_old = module_errors(
            ["1 žingsnis — mažiau temų, daugiau gylio: viena sąvoka.", OLD_LINE], old)
        caught = any("4 žingsnis" in e for e in errs_old)
        check("S5b neigiama kontrolė: sena eilutė per tą patį vartą — klaida",
              caught,
              f"{len(errs_old)} klaida(os); {errs_old[0][:120] + '…' if errs_old else 'NEPAGAUTA'}")

        # S6 — taisyklė neduoda klaidų tam, ką jau patvirtino žmogus
        bad: list[str] = []
        mods = 0
        for path in sorted((ROOT / "content/lt/grade-01").glob("*/*.json")):
            if path.name.startswith("_"):
                continue  # laikinos zondo kopijos, ne turinys (LL-37)
            data = json.loads(path.read_text(encoding="utf-8"))
            mods += 1
            for i, why in vc.svietimas_step_problems(data.get("svietimas1") or [], allowed):
                bad.append(f"{path.name}[{i}] {why}")
        check(f"S6 visi 1 klasės moduliai ({mods}) praeina vartą",
              not bad and mods > 100,
              f"{len(bad)} pažeidimų" + (f": {bad[0][:120]}" if bad else " · 0"))
    finally:
        for p in created:
            p.unlink(missing_ok=True)

    failed = [c for c in checks if not c[1]]
    print()
    if failed:
        print(f"PROBLEMŲ: {len(failed)} iš {len(checks)}", file=sys.stderr)
        return 1
    print(f"✔ {len(checks)}/{len(checks)} lūkesčiai išpildyti")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
