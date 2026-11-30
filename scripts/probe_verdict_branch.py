#!/usr/bin/env python3
"""Vartas: neteisinga spėjimo šaka turi SAKyti ką nors, ko nesako teisingoji.

Kodėl šis zondas egzistuoja
--------------------------
2026-11-30 (#663) modulyje `01-spalva-ir-nuotaika` dviejų spėjimo šakų
sakiniai skyrėsi **vienu žodžiu**: `verdictRight` = „Taip. Pasikeitė spalva, o
forma liko ta pati.“, `verdictWrong` = „Pasikeitė spalva, o forma liko ta pati.“
Simuliacija spėjimą lygino (`daile.js`), tad šaka egzistavo — bet išvestis jos
neparodė. Vaikas, spėjęs „Formą“, išgirdo tą patį sakinį kaip teisingai
atspėjęs. Visi vartai buvo žali: `check_audio.py` klausė „ar yra įrašas“,
`check_language.py` — „ar sakinys trumpas“, `validate_content.py` — „ar laukas
ne tuščias“. Nė vienas nelygino dviejų šakų tarpusavyje (LL-258).

Ką tikrina
----------
  T1  Gryna funkcija: sena pora (skirtumas vienas žodis) → problema.
  T2  Gryna funkcija: pataisyta pora (įvardija vaiko pasirinkimą) → švaru.
  T3  Tuščia neteisinga šaka → problema (tylus grįžtamasis ryšys).
  T4  Tikroji repo būsena: `01-spalva-ir-nuotaika` pora praeina.
  T5  **Neigiama kontrolė per vartą**: į laikiną modulio kopiją įrašius senąją
      eilutę `validate_content.check_module` privalo duoti klaidą, o su
      dabartine — ne. Be šio lūkščio žalias T4 reikštų tik „failas įskaitomas“.

Be tinklo, be naršyklės, < 1 s — įsijungia į CI `probe_*.py` ciklą.
"""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import validate_content as vc  # noqa: E402

MODULE = ROOT / "content/lt/grade-01/daile/01-spalva-ir-nuotaika.json"
OLD_RIGHT = "Taip. Pasikeitė spalva, o forma liko ta pati."
OLD_WRONG = "Pasikeitė spalva, o forma liko ta pati."

checks: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    checks.append((name, bool(ok), detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")


def module_errors(sentences: dict, tmp: Path) -> list[str]:
    """`check_module` su pakeistais sakiniais — per laikiną modulio kopiją.

    Kopija dedama į `content/lt/grade-01/daile/`, kad `relative_to(ROOT)` ir
    klasės indekso sankirta liktų tokios pat kaip tikrame faile.
    """
    data = json.loads(MODULE.read_text(encoding="utf-8"))
    data["sim"]["config"]["sentences"].update(sentences)
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    rep = vc.Report()
    grades_meta = json.loads((ROOT / "content/lt/grades.json").read_text(encoding="utf-8"))
    vc.check_module(tmp, data, rep, vc.registered_sims(), grades_meta)
    return [e for e in rep.errors if "verdictWrong" in e]


def main() -> int:
    target_dir = MODULE.parent
    created: list[Path] = []

    try:
        # T1 — senoji pora (būtent tas defektas, dėl kurio zondas rašytas)
        r = vc.verdict_pair_problem(OLD_RIGHT, OLD_WRONG)
        check("T1 sena pora (skirtumas vienas žodis) pagauta", bool(r), r or "nepagauta")

        # T2 — pataisyta pora praeina
        good = json.loads(MODULE.read_text(encoding="utf-8"))
        good_s = good["sim"]["config"]["sentences"]
        r = vc.verdict_pair_problem(good_s["verdictRight"], good_s["verdictWrong"])
        check("T2 pataisyta pora švari", not r, r or f"bendrų žodžių < {int(vc.VERDICT_SHARE_LIMIT * 100)} %")

        # T3 — tuščia / nevertinga neteisinga šaka
        r = vc.verdict_pair_problem(OLD_RIGHT, "   ")
        check("T3 tuščia neteisinga šaka pagauta", "tuščia" in r, r or "nepagauta")

        # T3b — antras kriterijaus sluoksnis: šaka gali būti visai kitaip
        # suformuluota, bet vis tiek nepavadinti vaiko spėjimo. Be šio lūkščio
        # vartas gaudytų tik „nukopijuotą sakinį“, o ne prasmę.
        unnamed = vc.verdict_unnamed_guess(good["sim"]["config"], "Dėmė liko toje pat vietoje.")
        check("T3b šaka, kuri neįvardija spėjimo, pagauta", bool(unnamed), unnamed or "nepagauta")
        named = vc.verdict_unnamed_guess(good["sim"]["config"], good_s["verdictWrong"])
        check("T3c dabartinė šaka įvardija spėjimą", not named, named or "įvardytas")

        # T4 + T5 — per tikrą vartą (check_module), su dabartine ir sena eilute
        cur = target_dir / f"_{MODULE.stem}-probe-t4.json"
        created.append(cur)
        errs_now = module_errors({}, cur)
        check("T4 dabartinis modulis per validate_content — 0 klaidų",
              not errs_now, "; ".join(errs_now)[:160] or "0")

        old = target_dir / f"_{MODULE.stem}-probe-t5.json"
        created.append(old)
        errs_old = module_errors({"verdictWrong": OLD_WRONG}, old)
        caught = any(OLD_WRONG in e for e in errs_old)
        check("T5 neigiama kontrolė: sena eilutė per tą patį vartą — klaida",
              caught, f"{len(errs_old)} klaida(os); {errs_old[0][:120] + '…' if errs_old else 'NEPAGAUTA'}")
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
