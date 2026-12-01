#!/usr/bin/env python3
"""Zondas: ar publikavimo vartai mato simuliaciją, kurios failas neįkeliamas.

Kodėl šis failas egzistuoja (LL-286). `validate_content.py` ir
`check_registry.py` renka `SIMS` raktus iš `assets/js/sims/*.js` ir lygina su
`index.json` `sim`. Bet failo buvimas **direktorijoje** nereiškia, kad jis
įkeliamas naršyklėje: `assets/js/registry.js` turi du sąrašus —

    import * as <vardas> from "./sims/<failas>.js"     ← 1) įkėlimas
    Object.assign({}, <vardas>.SIMS, …)                ← 2) registravimas

Failas, kurio nėra pirmame sąraše, niekada neįkeliamas; failas, kurio nėra
antrame, neįkeliamas į `SIMS` žemėlapį. Abiem atvejais `getSim()` grąžina
`undefined`, o `assets/js/app.js:600` vaikui parodo
„Simuliacija „X“ dar neįdiegta.“

Matuota 2026-12-01 laikinoje repo kopijoje su moduliu, kurio `sim` gyvena
neįtrauktame faile:

    validate_content --grade 1 --strict   0 klaidų, 0 įspėjimų
    check_registry --grade 1              PROBLEMŲ: 0
    check_refs                            rc 0 (tik įspėjimas)
    Chromium @390, modulio puslapis        „Simuliacija „zondo-sim“ dar neįdiegta.“

Todėl šis zondas turi abi puses: statinę (be naršyklės, CI ciklas
`for f in scripts/probe_*.py` ją paleidžia pats) ir neigiamas kontroles,
kurios atkuria abu defekto variantus laikiname repo. Zondas, kuris tik
patikrintų „šiandien 0 problemų“, neįrodytų, kad vartas kerta (LL-36).

Naudojimas:
    python3 scripts/probe_sim_reachability.py     # 0 — visi lūkesčiai išsipildė
"""
from __future__ import annotations

import json
import pathlib
import shutil
import sys
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

import check_published as cp  # noqa: E402
import check_registry as cr  # noqa: E402

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name}" + (f" — {detail}" if detail else ""))


REGISTRY = '''import * as alfa from "./sims/alfa.js";
import * as beta from "./sims/beta.js";
const SIMS = Object.assign({}, alfa.SIMS, beta.SIMS);
export function getSim(id) { return SIMS[id]; }
'''

INDEX = {
    "grade": 1,
    "strands": [
        {
            "id": "matematika",
            "title": "Matematika",
            "modules": [
                {"id": "01-alfa", "title": "Alfa", "sim": "alfa-sim",
                 "file": "grade-01/matematika/01-alfa.json"},
                {"id": "02-beta", "title": "Beta", "sim": "beta-sim",
                 "file": "grade-01/matematika/02-beta.json"},
            ],
        }
    ],
}


def plant(root: pathlib.Path, *, registry: str, files: dict[str, str]) -> None:
    """Laikinas repo: `registry.js`, sims failai, klasės indeksas."""
    js = root / "assets" / "js"
    (js / "sims").mkdir(parents=True, exist_ok=True)
    (js / "registry.js").write_text(registry, encoding="utf-8")
    for name, body in files.items():
        (js / "sims" / name).write_text(body, encoding="utf-8")
    gdir = root / "content" / "lt" / "grade-01"
    gdir.mkdir(parents=True, exist_ok=True)
    (gdir / "index.json").write_text(json.dumps(INDEX, ensure_ascii=False), encoding="utf-8")


SIMS_BODY = 'export const SIMS = {\n  "%s": {\n    mount() { return () => {}; },\n  },\n};\n'


def run(root: pathlib.Path) -> dict:
    """`sim_reachability()` prieš laikiną repo; `ROOT` grąžinamas."""
    original = cp.ROOT
    try:
        cp.ROOT = root
        return cp.sim_reachability(1)
    finally:
        cp.ROOT = original


def main() -> int:
    # --- S1: šiandieninis repo — 103 moduliai, nė vieno nepasiekiamo.
    on_real = cp.sim_reachability(1)
    check("S1 tikras repo: patikra įvyko (ne „nežinau“)",
          on_real["sim_reachability_checked"] is True,
          f"checked={on_real['sim_reachability_checked']} note={on_real['sim_reachability_note']!r}")
    check("S1 tikras repo: 0 nepasiekiamų simuliacijų iš 103 modulių",
          on_real["sim_unreachable"] == [], str(on_real["sim_unreachable"]))

    # --- S2: sveikas laikinas repo — abu failai įkelti ir suregistruoti.
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="probe_sim_reach_"))
    try:
        plant(tmp, registry=REGISTRY,
              files={"alfa.js": SIMS_BODY % "alfa-sim", "beta.js": SIMS_BODY % "beta-sim"})
        healthy = run(tmp)
        check("S2 sveikas laikinas repo: 0 problemų (vartas nekerta teisingo darbo)",
              healthy["sim_unreachable"] == [] and healthy["sim_reachability_checked"],
              str(healthy["sim_unreachable"]))

        # --- S3: NEIGIAMA KONTROLĖ №1 — failas neįtrauktas į `import`.
        plant(tmp,
              registry='''import * as alfa from "./sims/alfa.js";
const SIMS = Object.assign({}, alfa.SIMS);
export function getSim(id) { return SIMS[id]; }
''',
              files={"alfa.js": SIMS_BODY % "alfa-sim", "beta.js": SIMS_BODY % "beta-sim"})
        got = run(tmp)
        ids = [i["id"] for i in got["sim_unreachable"]]
        check("S3 neigiama kontrolė: failas be `import` → kerta (02-beta)",
              ids == ["02-beta"], f"{ids} | {got['sim_unreachable'][:1]}")

        # --- S4: NEIGIAMA KONTROLĖ №2 — failas importuotas, bet ne `Object.assign`.
        plant(tmp,
              registry='''import * as alfa from "./sims/alfa.js";
import * as beta from "./sims/beta.js";
const SIMS = Object.assign({}, alfa.SIMS);
export function getSim(id) { return SIMS[id]; }
''',
              files={"alfa.js": SIMS_BODY % "alfa-sim", "beta.js": SIMS_BODY % "beta-sim"})
        got = run(tmp)
        ids = [i["id"] for i in got["sim_unreachable"]]
        check("S4 neigiama kontrolė: importas be `Object.assign` → kerta (02-beta)",
              ids == ["02-beta"] and "Object.assign" in got["sim_unreachable"][0]["why"],
              f"{ids} | {got['sim_unreachable'][:1]}")

        # --- S5: rakto nė viename faile NEKARTOJAMA — tai `check_registry.py`
        #     darbas (LL-129: vienas defektas, viena eilutė).
        index = json.loads(json.dumps(INDEX))
        index["strands"][0]["modules"].append(
            {"id": "03-nera", "title": "Nėra", "sim": "nera-sim",
             "file": "grade-01/matematika/03-nera.json"})
        (tmp / "content" / "lt" / "grade-01" / "index.json").write_text(
            json.dumps(index, ensure_ascii=False), encoding="utf-8")
        got = run(tmp)
        ids = [i["id"] for i in got["sim_unreachable"]]
        check("S5 raktas, kurio nė viename faile nėra — čia nekartojamas",
              "03-nera" not in ids, f"{ids}")

        # --- S6: neperskaitytas `registry.js` yra NEIŠMATUOTA, ne „švaru“.
        (tmp / "assets" / "js" / "registry.js").unlink()
        got = run(tmp)
        check("S6 registry.js nėra → checked=False (ne „0 problemų“)",
              got["sim_reachability_checked"] is False and got["sim_reachability_note"],
              f"checked={got['sim_reachability_checked']} note={got['sim_reachability_note']!r}")

        # --- S7: vartas per `verdict()` — neigiama kontrolė per PATĮ vartą,
        #     o ne per funkciją (LL-36: įrodymas turi kirsti tą patį slenkstį).
        base = {"unpushed_checked": True, "published_measured": True,
                "scope_checked": True, "bytes_checked": True,
                "sim_reachability_checked": True}
        bad = dict(base, sim_unreachable=[
            {"grade": 1, "id": "02-beta", "sim": "beta-sim",
             "file": "beta.js", "why": "failas neįtrauktas į registry.js importus"}])
        good = dict(base, sim_unreachable=[])
        v_bad, v_good = cp.verdict(bad), cp.verdict(good)
        check("S7 `verdict()` su nepasiekiama simuliacija → ne ok ir įvardija sim",
              v_bad["ok"] is False and "beta-sim" in v_bad["reasons"][0],
              v_bad["reasons"][:1])
        check("S7 `verdict()` be nepasiekiamų → ok (kontrolė nesukuria klaidos)",
              v_good["ok"] is True, str(v_good["reasons"][:1]))
        v_unknown = cp.verdict(dict(base, sim_reachability_checked=False,
                                    sim_reachability_note="registry.js neperskaitytas"))
        check("S7 `verdict()` su neišmatuota būsena → ne ok (LL-37)",
              v_unknown["ok"] is False
              and "pasiekiamumo patikra neįvyko" in v_unknown["reasons"][0],
              v_unknown["reasons"][:1])

        # --- S10: fixtūra BE simuliacijų (nė vienas modulis `sim` neturi) ir
        #     be `registry.js` — patikra turi būti „įvykdyta tuščiai“, o ne
        #     klaida. Būtent tai krito `probe_publish_sets.py` (13 lūkesčių) ir
        #     `probe_lost_grades.py` (3), kai vartas buvo per griežtas.
        empty_index = {"grade": 1, "strands": [{"id": "matematika", "modules": [
            {"id": "01-a", "title": "A"}]}]}
        (tmp / "content" / "lt" / "grade-01" / "index.json").write_text(
            json.dumps(empty_index, ensure_ascii=False), encoding="utf-8")
        got = run(tmp)   # registry.js vis dar nėra (ištrintas S6)
        check("S10 fixtūra be sim + be registry.js → checked=True, 0 klaidų",
              got["sim_reachability_checked"] is True and got["sim_unreachable"] == [],
              f"checked={got['sim_reachability_checked']} note={got['sim_reachability_note']!r}")

        # --- S11: CI vartas (`check_registry.main()`) turi kirsti tą patį
        #     defektą. `check_published.py` CI nepaleidžiamas, tad vartas, kuris
        #     gyvena TIK jame, kūrėjo PR nepraleistų tik tada, kai niekas jo
        #     nepaleidžia — t. y. niekada (LL-36: įrodymas turi kirsti tą patį
        #     slenkstį, kuris saugo publikavimą).
        import contextlib
        import io
        plant(tmp,
              registry='''import * as alfa from "./sims/alfa.js";
const SIMS = Object.assign({}, alfa.SIMS);
export function getSim(id) { return SIMS[id]; }
''',
              files={"alfa.js": SIMS_BODY % "alfa-sim", "beta.js": SIMS_BODY % "beta-sim"})
        old_sims = cr.SIMS_DIR
        rc, out = 0, ""
        try:
            cr.SIMS_DIR = tmp / "assets" / "js" / "sims"
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                rc = cr.main()
            out = buf.getvalue()
        finally:
            cr.SIMS_DIR = old_sims
        check("S11 CI vartas `check_registry.main()` su defektu → rc 1 ir įvardija failą",
              rc == 1 and "SIMULIACIJOS FAILAS NEĮKELIAMAS" in out and "beta.js" in out,
              f"rc={rc}, {(out.strip().splitlines() or [''])[-1]}")

        # --- S12: tas pats CI vartas su SVEIKU repo — rc 0. Matuojama tikrame
        #     repo, o ne fixtūroje: `check_registry.main()` eina per visą
        #     `CONTENT` (modulių failus, `path.json`, `grades.json`), tad
        #     minimali fixtūra reikalautų atkartoti visą schemą ir zondas
        #     matuotų savo kūrimo pilnumą, o ne vartą. Tikras repo yra
        #     autoritetingas „teisingo darbo“ pavyzdys — jei jis raudonas,
        #     zondas turi kristi.
        old_sims = cr.SIMS_DIR
        old_content, old_grades = cr.CONTENT, cr.GRADES
        rc2, out2 = 0, ""
        try:
            cr.SIMS_DIR = ROOT / "assets" / "js" / "sims"
            cr.CONTENT = ROOT / "content" / "lt"
            cr.GRADES = cr.CONTENT / "grades.json"
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                rc2 = cr.main()
            out2 = buf.getvalue()
        finally:
            cr.SIMS_DIR, cr.CONTENT, cr.GRADES = old_sims, old_content, old_grades
        check("S12 CI vartas su sveiku (tikru) repo → rc 0",
              rc2 == 0 and "PROBLEMŲ: 0" in out2,
              f"rc={rc2}, {(out2.strip().splitlines() or [''])[-1]}")

        # --- S8: abu vartai skaito TĄ PAČIĄ raktų formų aibę (LL-38).
        #     `check_registry.sim_keys_by_file()` buvo atskirtas būtent tam.
        by_file = cr.sim_keys_by_file()
        flat = cr.sim_keys()
        check("S8 `check_registry` raktų formos = `check_registry.sim_keys()` aibė",
              set().union(*by_file.values()) == flat if by_file else False,
              f"failų {len(by_file)}, raktų {len(flat)}")
        check("S8 `check_published` naudoja `check_registry` raktų raštus",
              "check_registry" in pathlib.Path(cp.__file__).read_text(encoding="utf-8"),
              "import check_registry")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    # --- S9: po zondo tikras repo matuojamas kaip anksčiau.
    after = cp.sim_reachability(1)
    check("S9 po zondo tikras repo: ROOT atkurtas, 0 nepasiekiamų",
          cp.ROOT == ROOT and after["sim_unreachable"] == [] and
          after["sim_reachability_checked"] is True,
          f"ROOT {cp.ROOT.name}")

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} lūkesčių išsipildė")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
