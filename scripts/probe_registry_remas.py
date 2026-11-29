#!/usr/bin/env python3
"""Zondas: ar `check_registry.py` mato modulius klasėje, kurios `grades.json`
neskelbia (pasiūlymas #48400).

Būsena iki šio zondo: įrankis eidavo per visus `content/lt/grade-*/index.json`,
nepaskelbtą klasę išspausdindavo („grade-02: kryptys 1 · index 1 · …“), bet
`PROBLEMŲ: 0` ir rc 0 — nes į `problems` patekdavo tik trūkstami failai, ID
neatitikimai, našlaičiai ir `path.json` aibė. Pasekmė: PR, kuris atneša naujos
klasės katalogą nepakeitęs `grades.json`, praeidavo visus vartus; `pages.yml`
nukopijuoja visą `content/`, tad moduliai svetainėje yra, o naršyklė jų niekada
neprašo (`app.js` rodo tik `status: live`) — vaikas jų nepasieks.

Zondas stato laikiną `content/lt/` su dviem klasėmis ir per patį `main()`
tikrina, kad katalogas be įrašo yra klaida, o deklaruota (`live` ar `planned`)
klasė — ne. Be tinklo, < 1 s.
"""
from __future__ import annotations

import contextlib
import io
import json
import pathlib
import shutil
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import check_registry as cr  # noqa: E402

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name}" + (f" — {detail}" if detail else ""))


def module(grade: int, mid: str) -> dict:
    return {
        "id": mid, "grade": grade, "strand": "matematika", "title": "A",
        "subtitle": "B", "minutes": 9,
        "tasks": [{"q": "Kiek?", "options": ["1", "2", "3"], "answer": 1,
                   "hint": "h", "why": "w", "optional": True}],
    }


def build(content: pathlib.Path, grades: list[dict]) -> None:
    for grade, mids in ((1, ["01-a"]), (2, ["01-b"])):
        gd = content / f"grade-{grade:02d}"
        (gd / "matematika").mkdir(parents=True, exist_ok=True)
        modules = []
        for mid in mids:
            (gd / "matematika" / f"{mid}.json").write_text(
                json.dumps(module(grade, mid), ensure_ascii=False), encoding="utf-8")
            modules.append({"id": mid, "title": "A", "subtitle": "B", "minutes": 9,
                            "file": f"grade-{grade:02d}/matematika/{mid}.json"})
        (gd / "index.json").write_text(json.dumps(
            {"grade": grade, "strands": [{"id": "matematika", "grade": grade,
                                          "modules": modules}]}, ensure_ascii=False),
            encoding="utf-8")
        (gd / "path.json").write_text(json.dumps({"sequence": mids}), encoding="utf-8")
    (content / "grades.json").write_text(json.dumps({"grades": grades}, ensure_ascii=False),
                                       encoding="utf-8")


def run(content: pathlib.Path, argv: list[str] | None = None) -> tuple[int, str]:
    """`main()` tame pačiame laikiname kataloge; rc seka `problems` sąrašą."""
    saved = (cr.CONTENT, cr.GRADES)
    buf = io.StringIO()
    err = io.StringIO()
    argv_saved = sys.argv
    try:
        cr.CONTENT, cr.GRADES = content, content / "grades.json"
        sys.argv = ["check_registry.py", *(argv or [])]
        # Klaidų pranešimai (pvz. sugadinto `grades.json` atveju) gaudomi
        # atskirai: zondo išvestis neturi atrodyti kaip vartų klaida, o
        # patikrinti reikia rc, ne teksto srauto.
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(err):
            rc = cr.main()
    finally:
        cr.CONTENT, cr.GRADES = saved
        sys.argv = argv_saved
    return rc, buf.getvalue() + err.getvalue()


tmp = pathlib.Path(tempfile.mkdtemp(prefix="zondas_reg_"))
try:
    content = tmp / "lt"
    content.mkdir()

    # A — abi klasės deklaruotos: vartai žali (teigiama kontrolė).
    build(content, [{"grade": 1, "status": "live"}, {"grade": 2, "status": "live"}])
    rc, out = run(content)
    check("A1 abi klasės `grades.json`e → rc 0, PROBLEMŲ: 0",
          rc == 0 and "PROBLEMŲ: 0" in out,
          f"rc {rc}, {out.strip().splitlines()[-1] if out.strip() else 'tyla'}")

    # B — grade-02 katalogas yra, `grades.json` jo visai neskelbia.
    build(content, [{"grade": 1, "status": "live"}])
    rc, out = run(content)
    check("B1 katalogas be įrašo → rc 1", rc == 1, f"rc {rc}")
    check("B2 eilutė įvardija klasę, modulių skaičių ir ką daryti",
          "NESKELBIAMA KLASĖ: grade-02" in out and "1 modulių" in out
          and "grades.json" in out,
          next((ln.strip() for ln in out.splitlines() if "NESKELBIAMA" in ln), "nėra eilutės"))

    # B3 — neigiama kontrolė: senasis elgesys su ta pačia būsena buvo žalias.
    saved_declared = cr.declared_grades
    try:
        cr.declared_grades = lambda: ({"grade-01", "grade-02"}, "")
        rc_old, _ = run(content)
    finally:
        cr.declared_grades = saved_declared
    check("B3 be `declared_grades()` būsena buvo žalia (defektas realus)",
          rc_old == 0 and rc == 1, f"sena rc {rc_old}, nauja rc {rc}")

    # C — `planned` yra deklaracija, ne pamirštas katalogas: ne klaida.
    build(content, [{"grade": 1, "status": "live"}, {"grade": 2, "status": "planned"}])
    rc, out = run(content)
    check("C1 `planned` klasė su katalogu → rc 0 (deklaruota, ne pamiršta)",
          rc == 0, f"rc {rc}")

    # D — sugadintas `grades.json` nėra „nieko netikrinti“: rc 2.
    (content / "grades.json").write_text("{ sugadintas", encoding="utf-8")
    rc, out = run(content)
    check("D1 sugadintas `grades.json` → rc 2, o ne žalias", rc == 2, f"rc {rc}")

    # E — `--grade 2` rėmas katalogo be įrašo nepaslepia.
    build(content, [{"grade": 1, "status": "live"}])
    rc, out = run(content, ["--grade", "2"])
    check("E1 `--grade 2` vis tiek raudonas dėl nedeklaruotos grade-02",
          rc == 1 and "NESKELBIAMA KLASĖ: grade-02" in out, f"rc {rc}")
finally:
    shutil.rmtree(tmp, ignore_errors=True)

failed = [n for n, ok, _ in results if not ok]
print()
print(f"{len(results) - len(failed)}/{len(results)} lūkesnių išsipildė"
      + (f"; nepraėjo: {', '.join(failed)}" if failed else ""))
raise SystemExit(0 if not failed else 1)
