#!/usr/bin/env python3
"""Zondas `run.declared_proposals()` / `declaration_texts()` / `undeclared_targets()`.

Kodėl šis failas egzistuoja
---------------------------
Pasiūlymas `#100080`: `#95555` buvo įgyvendintas paleidime #869 (log
`agents/log/tikrintojas-2026-12-13T0604.md:3` — `ĮGYVENDINTA: #95555`, tame
pačiame commite `224d0bf9` yra `scripts/probe_vartu_suvestine.py` +176/−3), o
`agents/runs.db` iki šiol rodė `status='new'` ir tuščią `note`. Priežastis:
`declared_proposals()` skaitė TIK modelio išvedimą, o vaidmens failas liepia
ataskaitą rašyti į `agents/log/`. Modelis taip ir padarė — išvedime liko įrankių
išklotinė (`│ …`), kuri yra saugoma ir kaip `runs.summary` (60 iš 60 paskutinių
`published` suvestinių prasidėjo `│`).

Zondas tikrina **abi kryptis**, nes taisyklė gali pakenkti trimis būdais:
per siaura (įrodymo neranda — tai ir buvo defektas), per plati (numerį randa
ten, kur jo nėra) ir tylą (pakeistas tikslas be deklaracijos lieka nematomas).

  D1 tikras atvejis: išvedimas be žymeklio + `agents/log/…T0604.md` → [95555]
  D2 ta pati situacija, bet be log failo → [] (per platus skaitymas būtų
     klaidingas teigiamas)
  D3 žymeklis modelio išvedime (anksčiau veikęs kelias) → vis dar randamas
  D4 `declaration_texts()` perskaito ir `agents/work/<vaidmuo>/<paleidimas>/
     ataskaita-visa.md`, kai ji yra (kelias keičiamas laikiname kataloge)
  D5 `undeclared_targets()`: pakeistas tikslo failas be deklaracijos → [#100]
  D6 ta pati situacija SU deklaracija → [] (uždarymas nepranešamas du kartus)
  D7 tikslas „docs/“ (be failo kelio) → nepranešama (nerašoma į `detail`
     sąrašą to, ko negalima nei uždaryti, nei adresuoti)
  D8 be duomenų bazės (`.gitignore` → CI) → [], ne klaida

Be tinklo. Nerašo į repo: D4 naudoja `tempfile`, DB atveju naudojamos sintetinės
eilutės (`rows=`).

Naudojimas:
    python3 scripts/probe_deklaracijos_saltiniai.py      # 0 — visi lūkesčiai išsipildė
"""

from __future__ import annotations

import pathlib
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "agents"))

import run  # noqa: E402

TOOL_ECHO = (
    "│ scripts/probe_vartu_suvestine.py\n"
    "│ @@ -70,8 +70,10 @@ def main():\n"
    "│ +    checks = 0\n"
)
REAL_LOG = "agents/log/tikrintojas-2026-12-13T0604.md"
MODEL_ANSWER = (
    "## Ataskaita\n\n"
    "Sutvarkiau CI žingsnį.\n\n"
    "ĮGYVENDINTA: #95555\n"
)


def main() -> int:
    rows: list[tuple[str, bool, str]] = []

    # D1 — tikrasis #100080 atvejis: žymeklis yra MODELIO ataskaitoje.
    log = ROOT / REAL_LOG
    if log.is_file():
        texts = run.declaration_texts("tikrintojas", 869, TOOL_ECHO, [REAL_LOG])
        found = run.declared_proposals(texts)
        rows.append(("D1 tikras atvejis (log failas)", 95555 in found, f"gauta {found}"))
    else:
        rows.append(("D1 tikras atvejis (log failas)", False, f"nėra {REAL_LOG}"))

    # D2 — per platus skaitymas būtų klaidingas teigiamas.
    found = run.declared_proposals(run.declaration_texts("tikrintojas", 869, TOOL_ECHO, []))
    rows.append(("D2 be log failo nieko nerandame", found == [], f"gauta {found}"))

    # D3 — senasis kelias (žymeklis išvedime) neprapuolė.
    found = run.declared_proposals(MODEL_ANSWER)
    rows.append(("D3 žymeklis išvedime", found == [95555], f"gauta {found}"))

    # D11 — deklaracijos sąrašas neturi būti nukerpamas tyliai (LL-37):
    # paleidimas #929 deklaravo penkis numerius, o uždaryti tegalėjo tris
    # (#106266 ir #107536 liko `new`).
    five = "ĮGYVENDINTA: #24307, #24447, #29003, #106266, #107536\n"
    found = run.declared_proposals(five)
    rows.append(("D11 penki numeriai iš eilės", found == [24307, 24447, 29003, 106266, 107536],
                 f"gauta {found}"))

    # D12 — numeriai iš kelių eilučių sumuojasi, nesąrašo nė vienas neprarandamas.
    multi = "ĮGYVENDINTA: #106266, #107536\nPapildomai.\nĮGYVENDINTA: #55248, #44331\n"
    found = run.declared_proposals(multi)
    rows.append(("D12 keliomis eilėmis — visi numeriai",
                 found == [106266, 107536, 55248, 44331], f"gauta {found}"))

    # D13 — neigiama kontrolė: numeris, esantis NE deklaracijos eilutėje,
    # neimamas, kad platus skaitymas nepagrąžintų klaidingų teigiamų.
    prose = "Pasiūlymai #106266 ir #107536 dar eilėje, bet jų nedeclaruoju.\n"
    found = run.declared_proposals(prose)
    rows.append(("D13 ne deklaracijos eilutėje — nieko", found == [], f"gauta {found}"))

    # D4 — visa ataskaita `agents/work/` kataloge.
    with tempfile.TemporaryDirectory() as tmp:
        work = pathlib.Path(tmp) / "dizaineris" / "00123"
        work.mkdir(parents=True)
        (work / "ataskaita-visa.md").write_text("ĮGYVENDINTA: #777\n", encoding="utf-8")
        original = run.WORK_DIR
        try:
            run.WORK_DIR = pathlib.Path(tmp)
            found = run.declared_proposals(run.declaration_texts("dizaineris", 123, "", []))
        finally:
            run.WORK_DIR = original
    rows.append(("D4 ataskaita-visa.md", found == [777], f"gauta {found}"))

    # D5/D6/D7 — `undeclared_targets()`.
    synthetic = [
        {"id": 100, "target": "content/lt/grade-01/matematika/01-x.json"},
        {"id": 101, "target": "scripts/y.py"},
        {"id": 102, "target": "docs/"},
    ]
    files = ["content/lt/grade-01/matematika/01-x.json"]
    silent = run.undeclared_targets(files, declared=[], closed=[], rows=synthetic)
    rows.append(("D5 pakeistas tikslas be deklaracijos", silent == [100], f"gauta {silent}"))
    silent = run.undeclared_targets(files, declared=[100], closed=[], rows=synthetic)
    rows.append(("D6 deklaracija nutildo pranešimą", silent == [], f"gauta {silent}"))
    silent = run.undeclared_targets(["docs/"], declared=[], closed=[], rows=synthetic)
    rows.append(("D7 tikslas be failo kelio netriukšmauja", silent == [], f"gauta {silent}"))

    # D8 — be `agents/runs.db` (CI) grąžinama [], ne klaida.
    if not (ROOT / "agents" / "runs.db").exists():
        try:
            rows.append(("D8 be DB ne klaida", run.undeclared_targets(files) == [], "ok"))
        except Exception as exc:  # noqa: BLE001
            rows.append(("D8 be DB ne klaida", False, f"klaida {exc}"))
    else:
        rows.append(("D8 be DB ne klaida", True, "praleista: DB yra (vietinė mašina)"))

    # D9/D10 — `answer_tail()`: saugoma PABAIGA, ne pradžia (#100080 3 dalis).
    fake = ("│ įrankio išklotinė\n" * 400) + "Išvada: darbas padarytas.\n"
    rows.append(("D9 answer_tail = paskutiniai 4000 simb.",
                 run.answer_tail(fake) == fake.strip()[-4000:]
                 and run.answer_tail(fake).endswith("darbas padarytas."),
                 f"ilgis {len(run.answer_tail(fake))}"))
    rows.append(("D9b trumpas tekstas nekerpamas",
                 run.answer_tail("Trumpa išvada.") == "Trumpa išvada.", "ok"))

    work_dirs = sorted((ROOT / "agents" / "work").glob("*/*/ataskaita-visa.md"))
    if work_dirs:
        text = work_dirs[-1].read_text(encoding="utf-8", errors="replace")
        head = text.strip()[:4000]
        tail = run.answer_tail(text)
        head_echo = sum(1 for line in head.splitlines()
                         if line.strip().startswith(("│", "┃", "|")))
        ok = len(text.strip()) <= 4000 or (head_echo > 0 and tail != head)
        rows.append(("D10 tikra ataskaita: galva ≠ uodega", ok,
                     f"galvoje išklotinių eilučių {head_echo}"))
    else:
        rows.append(("D10 tikra ataskaita: galva ≠ uodega", True, "praleista: agents/work tuščias"))

    ok = True
    for name, passed, note in rows:
        print(f"{'✔' if passed else '✘'} {name} — {note}")
        ok = ok and passed
    print(f"{sum(1 for _, p, _ in rows if p)}/{len(rows)}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
