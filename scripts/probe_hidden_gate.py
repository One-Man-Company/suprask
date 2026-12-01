#!/usr/bin/env python3
"""Zondas: ar `check_ui.py` tikrai kerta, kai `hidden` atributas nepasislepia
(LL-285, pasiūlymas #69172) — ir ar jis tyli, kai CSS tvarkingas.

Kodėl šis failas egzistuoja
---------------------------
2026-12-01 (#669) matavau `05-plakatas-ir-informacija`, `02-medziagu-bandymas`,
`03-lankstymas-ir-karpiniai` ir `04-skaiciu-tiese` realiame Chromium @360 ir
radau **septynis** elementus, kuriuos kodas pavadino paslėptais, o naršyklė
piešė: `el.hidden === true`, `display: "flex"`, 92–193 px pločio, 48 px
aukščio, `document.elementFromPoint()` centrą grąžino patį elementą
(`#sl-minus-ten`, `#sl-plus-ten`, `#lk-cut` — tikrai paspaudžiami).

Priežastis — kaskados tvarka, ne simuliacijos kodas: `assets/css/main.css`
`.btn` turi autorinę `display: inline-flex`, o naršyklės
`[hidden] { display: none }` yra autoriaus taisyklei nelygi. `muzika.js` tai
žinojo (1372 ir 1795 eilutėse rašo papildomą `style.display = "none"`),
kitos simuliacijos — ne.

Nė vienas vartas to nematė: `check_view.py` matuoja slinktį, taikinius ir
šriftą (`display: none` elementas tiesiog nematomas, tad jam nieko netinka),
`validate_content.py` — schemą, `check_audio.py` — garso įrašus. Todėl
`check_ui.py` (be naršyklės, veikia CI) gauna statinę taisyklę: `main.css`
privalo turėti `[hidden]` taisyklę su `display: none !important`.

Ką tikrina
----------
 S1  Dabartinis `main.css` turi `[hidden] { display: none !important }` —
     0 klaidų (teigiama kontrolė: vartas nešaukia be reikalo).
 S2  Grynai su CSS be `[hidden]` taisyklės vartas kerta ir įvardija
     `main.css` bei `LL-285`.
 S3  `[hidden] { display: none }` **be** `!important` irgi kerta — autorinė
     `display` bei inline `style` laimėtų.
 S4  Taisyklė su `!important`, bet ne `display: none` (pvz. `visibility`)
     kerta — ji nepasislepia piešinio.
 S5  Komentaras su žodžiu `[hidden]` taisyklės nebeatstoja (LL-277 šeima:
     ieškoma taisyklės, o ne žodžio).
 S6  Tikras repo: `check_ui.py` 0 klaidų ir 0 įspėjimų (šiandien) — vartas
     įsijungia be triukšmo.
 S7  NEIGIAMA KONTROLĖ PER PATĮ VARTĄ: laikinoje `main.css` kopijoje
     išimama `[hidden]` taisyklė, ir tas pats `check_ui.main()` failas turi
     kirsti — kitaip žalias zondas įrodo tik tai, kad funkcija iškviečiama.

Naudojimas:
    python3 scripts/probe_hidden_gate.py     # 0 — visi lūkesčiai išsipildė
"""

from __future__ import annotations

import pathlib
import re
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import check_ui  # noqa: E402

fails: list[str] = []
runs = 0


def check(name: str, ok: bool, detail: str = "") -> None:
    global runs
    runs += 1
    print(("✔" if ok else "✗"), name, ("— " + detail if detail else ""))
    if not ok:
        fails.append(name)


def hidden_gate(css: str) -> list[str]:
    """Ta pati taisyklė, kuri gyvena `check_ui.main()` — gryna funkcija."""
    css_nc = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    rules = [m.group(2) for m in re.finditer(r"([^{}]*\[hidden\][^{}]*)\{([^{}]*)\}", css_nc)]
    if not rules:
        return ["main.css: nėra `[hidden]` taisyklės (LL-285)"]
    if not any(re.search(r"display\s*:\s*none", b) and "!important" in b for b in rules):
        return ["main.css: `[hidden]` be `display: none !important` (LL-285)"]
    return []


REAL = (ROOT / "assets" / "css" / "main.css").read_text(encoding="utf-8")


# S1 — teigiama kontrolė: dabartinis CSS praeina.
check("S1 dabartinis main.css praeina", not hidden_gate(REAL))

# S2 — taisyklės visai nėra (buvusi būsena iki šio pataisymo).
no_rule = re.sub(r"(?s)#?\s*/\*[^*]*LL-285.*?\*/\s*\[hidden\]\s*\{[^}]*\}", "", REAL)
check("S2 be [hidden] taisyklės kerta", bool(hidden_gate(no_rule)),
      (hidden_gate(no_rule) or ["tyla — vartas būtų žalias"])[0][:80])

# S3 — taisyklė be !important.
weak = no_rule + "\n[hidden] { display: none; }\n"
check("S3 [hidden] be !important kerta", bool(hidden_gate(weak)),
      (hidden_gate(weak) or ["tyla"])[0][:80])

# S4 — taisyklė su !important, bet ne display: none.
other = no_rule + "\n[hidden] { visibility: hidden !important; }\n"
check("S4 !important be display:none kerta", bool(hidden_gate(other)),
      (hidden_gate(other) or ["tyla"])[0][:80])

# S5 — komentaras su [hidden] taisyklės nebeatstoja.
comment_only = no_rule + "\n/* sena taisyklė buvo [hidden] { display: none !important } */\n"
check("S5 komentaras taisyklės nebeatstoja", bool(hidden_gate(comment_only)),
      (hidden_gate(comment_only) or ["tyla"])[0][:80])

# S6 — tikras repo: check_ui.py tyli (0 klaidų, 0 įspėjimų).
saved_err, saved_warn = list(check_ui.errors), list(check_ui.warnings)
check_ui.errors.clear()
check_ui.warnings.clear()
try:
    rc = check_ui.main()
    live = (rc, list(check_ui.errors), list(check_ui.warnings))
finally:
    check_ui.errors[:] = saved_err
    check_ui.warnings[:] = saved_warn
check("S6 tikras repo: rc 0, 0 klaidų, 0 įspėjimų", live[0] == 0 and not live[1] and not live[2],
      f"rc {live[0]}, klaidų {len(live[1])}, įspėjimų {len(live[2])}")

# S7 — NEIGIAMA KONTROLĖ PER PATĮ VARTĄ: tas pats main(), tik be taisyklės.
with tempfile.TemporaryDirectory() as td:
    tmp = pathlib.Path(td) / "main.css"
    tmp.write_text(no_rule, encoding="utf-8")
    saved_css = check_ui.CSS
    check_ui.errors.clear()
    check_ui.warnings.clear()
    try:
        check_ui.CSS = tmp
        rc_neg = check_ui.main()
        neg_errors = list(check_ui.errors)
    finally:
        check_ui.CSS = saved_css
        check_ui.errors[:] = saved_err
        check_ui.warnings[:] = saved_warn
check(
    "S7 neigiama kontrolė per main(): be taisyklės rc 1",
    rc_neg == 1 and any("LL-285" in e for e in neg_errors),
    f"rc {rc_neg}, {neg_errors[:1]}",
)

print(f"\n{runs - len(fails)}/{runs} lūkesčių išsipildė")
if fails:
    print("KRITO:", ", ".join(fails))
sys.exit(1 if fails else 0)
