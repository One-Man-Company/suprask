#!/usr/bin/env python3
"""Registrų sankirta: index.json ↔ modulių failai ↔ path.json ↔ SIMS.

`validate_content.py` tikrina `id`/`strand` ir simuliacijos egzistavimą, bet ne
`title/subtitle/minutes/sim` sutapimą tarp `index.json` ir modulio failo
(#16892), ne `path.json` sekos pilnumą ir ne našlaičius failus. Šis įrankis
tą spragą uždaro be playwright ir be tinklo — tik skaitymas.

Naudojimas:
    python3 scripts/check_registry.py            # visos klasės su index.json
    python3 scripts/check_registry.py --grade 1
    python3 scripts/check_registry.py --json
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content" / "lt"
GRADES = CONTENT / "grades.json"
SIMS_DIR = ROOT / "assets" / "js" / "sims"

# SIMS registre raktas gali būti parašytas dviem būdais:
#   "raktas": { ... }      (įprastas)
#   raktas,                (trumpasis žymėjimas, matematika.js:3631)
# Todėl vien `"\w+":` grep praleidžia tris raktus ir duoda klaidingą
# „neregistruotas“ signalą (paleidimas #309).
KEY_FULL = re.compile(r'^\s{2}"([a-z0-9-]+)":', re.M)
KEY_SHORT = re.compile(r'^\s{2}([a-z][a-z0-9-]*),\s*$', re.M)


def sim_keys_by_file() -> dict[str, set[str]]:
    """`{failo vardas: SIMS raktai tame faile}` — vienas šaltinis abiem vartams.

    Atskira nuo `sim_keys()`, nes publikavimo vartams reikia **kur** raktas
    gyvena: `check_registry.py` klausia „ar toks raktas apskritai yra“, o
    `check_published.sim_reachability()` — „ar naršyklė tą failą įkelia“.
    Dvi raktų formos (įprastas ir trumpasis) aprašytos prie `KEY_FULL`.
    """
    out: dict[str, set[str]] = {}
    for path in sorted(SIMS_DIR.glob("*.js")):
        src = path.read_text(encoding="utf-8")
        keys = set(KEY_FULL.findall(src)) | set(KEY_SHORT.findall(src))
        if keys:
            out[path.name] = keys
    return out


def sim_keys() -> set[str]:
    keys: set[str] = set()
    for path in sorted(SIMS_DIR.glob("*.js")):
        src = path.read_text(encoding="utf-8")
        keys |= set(KEY_FULL.findall(src))
        keys |= set(KEY_SHORT.findall(src))
    return keys


def sim_reachability(sims_dir: pathlib.Path | None = None) -> dict:
    """Ar `registry.js` įkelia **visus** `sims/*.js` failus, kurie turi `SIMS`.

    Kodėl. `sim_keys()` atsako „ar raktas yra kode“, o vaikui svarbu „ar
    `getSim()` jį grąžins“. `assets/js/registry.js` turi **du** sąrašus:
    `import * as <vardas> from "./sims/<failas>.js"` (įkėlimas) ir
    `Object.assign({}, <vardas>.SIMS, …)` (registravimas). Failas, kurio
    trūksta pirmame, niekada neįkeliamas; failas, kurio trūksta antrame,
    neįkeliamas į žemėlapį. Abiem atvejais `getSim()` grąžina `undefined`, o
    `assets/js/app.js:600` vaikui parodo „Simuliacija „X“ dar neįdiegta.“

    Matuota 2026-12-01 (#670): modulis su simuliacija iš neįtraukto failo
    davė `validate_content --strict` 0 klaidų, `check_registry` PROBLEMŲ 0,
    `check_refs` rc 0, o Chromium @390 — „dar neįdiegta“ (LL-286).

    Grąžina `{"checked": bool, "unimported": [...], "unmerged": [...],
    "note": str}`. `checked=False`, kai yra ką matuoti (bent vienas failas su
    `SIMS`), o `registry.js` neperskaitytas arba neturi nė vienos poros —
    kitaip „0 problemų“ būtų teiginys apie failą, kurio nematėme (LL-37).
    Kai `sims/` neturi nė vieno `SIMS` failo, matuoti nėra ko, tad
    `checked=True` su tuščiais sąrašais.
    """
    base = sims_dir or SIMS_DIR
    files = sim_keys_by_file() if base == SIMS_DIR else {
        p.name: set(KEY_FULL.findall(p.read_text(encoding="utf-8")))
                 | set(KEY_SHORT.findall(p.read_text(encoding="utf-8")))
        for p in sorted(base.glob("*.js"))
    }
    out: dict = {"checked": False, "unimported": [], "unmerged": [], "note": ""}
    if not files:
        # Sąmoningai ne klaida: fixtūra be simuliacijų nėra neišmatuota sritis.
        out["checked"] = True
        return out
    registry_path = base.parent / "registry.js"
    try:
        registry = registry_path.read_text(encoding="utf-8")
    except OSError as exc:
        out["note"] = f"assets/js/registry.js neperskaitytas ({type(exc).__name__})"
        return out
    # `import * as vardas from "./sims/failas.js"` — tik ši forma duoda vardą,
    # kurį galima įtraukti į `Object.assign`. Šalutinio poveikio importas
    # (`import "./sims/x.js"`) SIMS eksporto į žemėlapį neįneša.
    imported: dict[str, str] = {}
    for name, file in re.findall(
            r'import\s+\*\s+as\s+(\w+)\s+from\s+["\']\./sims/([\w.-]+)\.js["\']', registry):
        imported[name] = f"{file}.js"
    merged_match = re.search(r"Object\.assign\(\s*\{\}\s*,(.*?)\)\s*;", registry, re.S)
    merged = set(re.findall(r"(\w+)\.SIMS", merged_match.group(1))) if merged_match else set()
    if not imported or not merged:
        out["note"] = ("registry.js neturi importų/`Object.assign` poros — "
                       "pasiekiamumo patikra neatlikta")
        return out
    out["checked"] = True
    for file in sorted(files):
        names = [n for n, f in imported.items() if f == file]
        if not names:
            out["unimported"].append(file)
        elif not (set(names) & merged):
            out["unmerged"].append(file)
    return out


def declared_grades() -> tuple[set[str], str]:
    """Klasės, kurias `content/lt/grades.json` apskritai skelbia (ir klaida, jei neperskaityta).

    Sąmoningai imamos ir `planned` klasės: tai, kad klasės turinys ruošiamas, yra
    deklaracija, o ne pamirštas katalogas. Klaida yra katalogas, kurio sąraše
    visai nėra — `app.js` rodo tik `status: live`, `pages.yml` vis tiek nukopijuoja
    visą `content/`, tad tokie moduliai svetainėje yra, o vaikas jų nepasieks.
    Iki #48400 šis įrankis tokią klasę atspausdindavo, bet `PROBLEMŲ: 0`.
    """
    try:
        data = json.loads(GRADES.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        try:
            where = GRADES.relative_to(ROOT)
        except ValueError:
            where = GRADES
        return set(), f"{where}: {type(exc).__name__}: {exc}"
    out: set[str] = set()
    for entry in data.get("grades", []):
        if not isinstance(entry, dict):
            continue
        try:
            out.add(f"grade-{int(entry['grade']):02d}")
        except (KeyError, TypeError, ValueError):
            continue
    return out, ""


def check_grade(grade_dir: pathlib.Path, keys: set[str]) -> dict:
    index_path = grade_dir / "index.json"
    idx = json.loads(index_path.read_text(encoding="utf-8"))
    problems: list[str] = []
    entries: list[dict] = []
    tasks = optional = 0

    for strand in idx.get("strands", []):
        for m in strand.get("modules", []):
            entries.append(m)
            rel = m.get("file", "").split(f"{grade_dir.name}/", 1)[-1]
            f = grade_dir / rel
            if not f.exists():
                problems.append(f"TRŪKSTA FAILO: {m.get('file')}")
                continue
            data = json.loads(f.read_text(encoding="utf-8"))
            if data.get("id") != f.stem:
                problems.append(f"ID != failo vardas: {f.name} → {data.get('id')}")
            if data.get("id") != m.get("id"):
                problems.append(f"ID != index: {m.get('id')} → {data.get('id')}")
            for k in ("title", "subtitle", "minutes"):
                if m.get(k) != data.get(k):
                    problems.append(
                        f"NESUTAMPA {k}: {m.get('id')} index={m.get(k)!r} modulis={data.get(k)!r}"
                    )
            sim = (data.get("sim") or {}).get("component")
            if m.get("sim") != sim:
                problems.append(f"SIM nesutampa: {m.get('id')} index={m.get('sim')!r} modulis={sim!r}")
            if sim and sim not in keys:
                problems.append(f"SIM neregistruotas: {m.get('id')} → {sim}")
            t = data.get("tasks") or []
            tasks += len(t)
            opt = sum(1 for x in t if x.get("optional"))
            optional += opt
            if opt == 0:
                problems.append(f"BE optional užduoties: {m.get('id')}")

    files = {p.stem for p in grade_dir.glob("*/*.json")}
    listed = {m.get("id") for m in entries}
    orphans = sorted(files - listed)
    # Našlaitis buvo tik išspausdinamas (`našlaičiai N`), bet į `problems`
    # neįtraukiamas, todėl rc liko 0. #404 zondas: failas + sutvarkytas
    # `grades.json` skaičius → `validate_content.py` 0 klaidų, šis įrankis
    # „našlaičiai 1 / PROBLEMŲ: 0“. Įrankis, kuris defektą mato ir jo
    # neįvardija, yra tyli žalia (LL-37/LL-10): `pages.yml` kopijuoja visą
    # `content/`, tad failas svetainėje yra, bet naršyklė modulio ieško per
    # `index.json` ir vaikas jo nepasieks.
    for o in orphans:
        problems.append(f"NAŠLAITIS: {o}.json yra, bet index.json įrašo nėra")

    path_file = grade_dir / "path.json"
    path_ids: list[str] = []
    if path_file.exists():
        path = json.loads(path_file.read_text(encoding="utf-8"))
        path_ids = path.get("sequence") or [
            (p.get("id") or p.get("module")) for p in (path.get("steps") or path.get("modules") or [])
        ]
        listed = {str(m.get("id")) for m in entries}
        not_in_path = [i for i in listed if i not in path_ids]
        path_extra = [i for i in path_ids if i not in listed]
        if not_in_path:
            problems.append(f"path.json be įrašo: {', '.join(not_in_path)}")
        if path_extra:
            problems.append(f"path.json turi ne indekse: {', '.join(path_extra)}")

    return {
        "grade": grade_dir.name,
        "strands": len(idx.get("strands", [])),
        "entries": len(entries),
        "files": len(files),
        "tasks": tasks,
        "optional": optional,
        "sims": len({m.get("sim") for m in entries if m.get("sim")}),
        "path_steps": len(path_ids),
        "orphans": orphans,
        "problems": problems,
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--grade", type=int, default=0)
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    keys = sim_keys()
    declared, grades_error = declared_grades()
    if args.grade:
        dirs = [CONTENT / f"grade-{args.grade:02d}"]
    else:
        dirs = sorted(p for p in CONTENT.glob("grade-*") if (p / "index.json").exists())
    dirs = [d for d in dirs if (d / "index.json").exists()]
    if not dirs:
        print("KLAIDA: nerasta klasių su index.json", file=sys.stderr)
        return 2

    reports = [check_grade(d, keys) for d in dirs]
    # Neskelbiama klasė (žr. `declared_grades()`): moduliai svetainėje yra, o
    # vaikas jų nepasieks. Tai klaida, ne pastaba — kitaip PR su nauju
    # `grade-XX/` katalogu praeina vartus ir tik po publikavimo paaiškėja, kad
    # niekas jo nerodo (LL-10: statusas pagal defektą, o ne pagal tai, kad
    # failai egzistuoja).
    if grades_error:
        print(f"KLAIDA: {grades_error}", file=sys.stderr)
        return 2
    for r in reports:
        if r["grade"] not in declared and (r["entries"] or r["files"]):
            r["problems"].append(
                f"NESKELBIAMA KLASĖ: {r['grade']} turi {r['entries']} modulių, o "
                f"content/lt/grades.json jos neskelbia — įrašyk klasę į `grades.json` "
                f"arba nelaikyk katalogo `content/`"
            )
    total_problems = sum(len(r["problems"]) for r in reports)

    # LL-286: failas `sims/*.js` yra, jo `SIMS` raktą mato visi trys vartai, o
    # `registry.js` jo neįkelia — vaikas pamato „Simuliacija „X“ dar
    # neįdiegta.“ Matuojama per visus sims failus, ne per modulius: failas be
    # modulio irgi yra darbas, kuris tyliai nepasiekia naršyklės.
    reach = sim_reachability()
    if not reach["checked"]:
        total_problems += 1
    else:
        total_problems += len(reach["unimported"]) + len(reach["unmerged"])

    if args.json:
        # `sim_reachability` įtraukiama į JSON: be jos skaitytojas (dashboard)
        # gautų rc 1 be priežasties — būsena turi keliauti su duomenimis
        # (LL-10, tas pats argumentas kaip `check_published.verdict()`).
        print(json.dumps({"sim_keys": len(keys), "grades": reports,
                          "sim_reachability": reach,
                          "problems": total_problems},
                         ensure_ascii=False, indent=1))
    else:
        print(f"SIMS raktai kode: {len(keys)}")
        for r in reports:
            print(
                f"{r['grade']}: kryptys {r['strands']} · index {r['entries']} · failai {r['files']} · "
                f"užduotys {r['tasks']} (optional {r['optional']}) · sim {r['sims']} · "
                f"path {r['path_steps']} · našlaičiai {len(r['orphans'])}"
            )
            for p in r["problems"]:
                print("    " + p)
        if not reach["checked"]:
            print(f"    SIMULIACIJŲ ĮKĖLIMAS NEPATIKRINTAS: {reach['note']}")
        for name in reach["unimported"]:
            print(f"    SIMULIACIJOS FAILAS NEĮKELIAMAS: assets/js/sims/{name} "
                  f"nėra `registry.js` importuose — vaikas pamatys „dar neįdiegta“")
        for name in reach["unmerged"]:
            print(f"    SIMULIACIJOS FAILAS NEREGISTRUOTAS: assets/js/sims/{name} "
                  f"importuotas, bet nėra `Object.assign` sąraše — vaikas pamatys "
                  f"„dar neįdiegta“")
        print(f"PROBLEMŲ: {total_problems}")
    return 1 if total_problems else 0


if __name__ == "__main__":
    sys.exit(main())
