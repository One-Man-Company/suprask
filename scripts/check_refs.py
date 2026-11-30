#!/usr/bin/env python3
"""Vidinių nuorodų patikra: ar tai, į ką nurodo puslapis ir kodas, tikrai yra.

Defekto klasė (nauja, iki šio įrankio nematyta). `scripts/check_published.py`
lygina **failus, kurie repo yra**, su gyva svetaine. Tai reiškia: jei `index.html`
nurodo `./assets/js/app.js`, o `app.js` importuoja `./registry.js` — abu failai
lyginami ir sutampa. Bet jei importas parašytas su klaida (`./registrys.js`) arba
į failą, kurio niekas nesukūrė, tai **nelyginama su niekuo**: trūkstamas failas
tiesiog nepatenka į sąrašą, o esamas lieka baitiškai lygus. Rezultatas: deploy
žalias, `check_published` sako „sutampa“, o vaikas naršyklėje gauna baltą
puslapį, nes modulio grafas lūžta ties pirmu importu.

Tas pats galioja CSS (`url(...)` į paveikslą, kurio nėra) ir `404.html`
nuorodoms. `.github/workflows/pages.yml` rašo `?v=` prie importų ir neturi
varto, kuris patikrintų, ar pats importo taikinys egzistuoja — ten patikra
vyksta **po** merge, kai taisyti jau vėlu.

Ką įrankis daro:
  1. skaito `index.html`, `404.html` ir visus `*.html` šaknyje — `href`/`src`;
  2. skaito `assets/**/*.js` — statinius `import … from "x"`, `export … from "x"`
     ir dinaminius `import("x")`;
  3. skaito `assets/**/*.css` — `url(...)`;
  4. palieka tik **vietines** nuorodas (ne `http(s):`, ne `data:`, ne `#…`);
  5. kiekvieną išsprendžia to failo katalogo atžvilgiu ir patikrina, kad failas
     yra. Trūkstamas — klaida (rc 1), su failu ir eilute.

Išimtis — failai, kuriuos svetainė atiduoda **bet kuriame** adresų gylyje
(`404.html`). Juos naršyklė renderina to adreso, kurio buvo prašyta, atžvilgiu,
ne repo katalogo: santykinė `./assets/css/main.css` adresu
`/suprask/content/lt/grade-01/matematika/99-nera.json` virsta
`…/matematika/assets/css/main.css` → 404, o vaikas pamato baltą nestiliuotą
puslapį (LL-210, matuota gyvai 2026-11-26). Tokiame puslapyje santykinė nuoroda
yra **klaida**, net jei failo katalogo atžvilgiu taikinys egzistuoja. Sąrašas
sąmoningai ne čia: `scripts/served_at_depth.py`, nes tą patį sąrašą skaito
`check_published.py` — dvi kopijos išsiskirtų tyliai (LL-38). Taisyklės
neigiamos kontrolės: `--self-test` (R1–R5), CI paleidžia per
`scripts/probe_refs_depth.py`.

Papildomai (įspėjimas, ne klaida): JS failai, kurių nepasiekia jokia nuoroda
iš `index.html` — paskelbtas, bet nevykdomas kodas; jis gali slėpti pasenusią
simuliacijos versiją.

Naudojimas:
    python3 scripts/check_refs.py             # rc 0 — visos nuorodos veda į failą
    python3 scripts/check_refs.py --json      # ta pati informacija mašinai
    python3 scripts/check_refs.py --root DIR  # zondas: veidrodis su defektu
    python3 scripts/check_refs.py --self-test # neigiamos kontrolės (R1–R5)
"""

from __future__ import annotations

import argparse
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import js_imports  # noqa: E402  — vienas šaltinis, kas yra importas (LL-260)
# Tas pats sąrašas, kurį naudoja `check_published.py`: failai, atiduodami bet
# kuriame adresų gylyje. Du egzemplioriai išsiskirtų tyliai (LL-260/LL-38), o
# būtent šis įrankis — vienintelis, kuris tikrina, ar nuorodos taikinys yra.
from served_at_depth import ABSOLUTE_REF as DEPTH_ABSOLUTE_REF  # noqa: E402
from served_at_depth import is_served_at_depth  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent

# `href="x"` ir `src='x'` — abi kabutės, nes HTML leidžia abi.
MARKUP_REF = re.compile(r"""\b(?:href|src)\s*=\s*["']([^"']+)["']""")
# Statiniai ir dinaminiai importai skaitomi **vienu** raštu iš `js_imports.py`,
# o ne kopija čia. Matuota 2026-11-29 (#635, `probe_js_import_forms.py`):
# šio failo senasis `STATIC_REF` nematė `import{a}from"./x.js"`,
# `export*from"./x.js"` ir `export{a}from"./x.js"` — trys galiojančios JS
# formos, kurias naršyklė įkelia, tad importas į nieką likdavo nežymimas
# (LL-167 baltas puslapis), o deploy žalias. Rašto kopija išsiskyrė nuo
# `check_published.py` ir nuo `pages.yml` — trys vartai, trys aibės (LL-260).
# Dinaminis šablonas (``import(`./x.js`)``) — atskirai, nes jo taikinys
# surenkamas vykdymo metu (skaičiuojamas, ne tikrinamas).
CSS_URL = re.compile(r"""url\(\s*["']?([^"')]+)["']?\s*\)""")

SCHEME = re.compile(r"^[a-zA-Z][a-zA-Z0-9+.\-]*:")


def is_local(ref: str) -> bool:
    ref = ref.strip()
    if not ref or ref.startswith("#") or ref.startswith("//"):
        return False
    if ref.startswith("/"):
        # Absoliutus kelias svetainės šaknyje — `pages.yml` publikuoja tik
        # `index.html`, `assets/`, `content/`, tad toks kelias taip pat
        # tikrinamas, tik iš repo šaknies.
        return True
    return not SCHEME.match(ref)


def rel_target(raw: str) -> str | None:
    """Nuoroda be `?v=` žymos ir `#fragmento`. `None` — nuoroda ne į failą."""
    ref = raw.strip()
    for sep in ("#", "?"):
        idx = ref.find(sep)
        if idx >= 0:
            ref = ref[:idx]
    if not ref or ref.endswith("/"):
        # `href="./"` — šaknis, ne failas; katalogai netikrinami.
        return None
    return ref


def root_html(root: pathlib.Path) -> list[pathlib.Path]:
    """Šaknies HTML failai, kuriuos `pages.yml` publikuoja.

    Paslėpti failai (`.probe-*.html`) praleidžiami sąmoningai: jie yra zondų
    likučiai darbo kopijoje, į svetainę nepatenka (`pages.yml` kopijuoja
    `index.html` ir `404.html`), o jų nuorodos iškreiptų matuojamą skaičių —
    tas pats principas kaip „matuok artefaktą, ne katalogą“ (LL-167).
    """
    return [p for p in sorted(root.glob("*.html")) if not p.name.startswith(".")]


def scan(root: pathlib.Path) -> tuple[list[dict], int, int]:
    """Grąžina (trūkstami, patikrintų nuorodų skaičius, neišmatuotų dinaminių)."""
    missing: list[dict] = []
    checked = 0
    unmeasured = 0

    def report(path: pathlib.Path, ref: str, why: str) -> None:
        rel = str(path.relative_to(root))
        missing.append({"file": rel, "line": 0, "ref": ref, "why": why})

    for html in root_html(root):
        try:
            text = html.read_text(encoding="utf-8")
        except OSError as exc:
            report(html, "", f"failo nepavyko perskaityti: {exc}")
            continue
        # Failas, kuris atiduodamas **bet kuriame** adresų gylyje (`404.html`),
        # renderinamas to adreso atžvilgiu, ne to katalogo, kuriame guli repo.
        # Santykinė nuoroda jame todėl veda į neegzistuojantį kelią, net jei
        # failo katalogo atžvilgiu taikinys yra (LL-210). Iki šios taisyklės
        # `check_refs.py` tokį puslapį laikė sveiku: `./assets/css/main.css`
        # išspręsdavo nuo repo šaknies, kur failas tikrai yra.
        depth_served = is_served_at_depth(html.name)
        for m in MARKUP_REF.finditer(text):
            raw = m.group(1)
            if not is_local(raw):
                continue
            target = rel_target(raw)
            if target is None:
                continue
            checked += 1
            if depth_served and not DEPTH_ABSOLUTE_REF.match(raw.strip()):
                line = text.count("\n", 0, m.start()) + 1
                missing.append(
                    {
                        "file": str(html.relative_to(root)), "line": line, "ref": raw,
                        "why": "santykinė nuoroda puslapyje, atiduodamame bet kuriame "
                               "gylyje — adresu giliau ji veda į 404 (LL-210)",
                    }
                )
                continue
            base = root if target.startswith("/") else html.parent
            if not (base / target.lstrip("/")).resolve().exists():
                line = text.count("\n", 0, m.start()) + 1
                missing.append(
                    {"file": str(html.relative_to(root)), "line": line,
                     "ref": raw, "why": "nėra tokio failo repo"}
                )

    for js in sorted((root / "assets").rglob("*.js")):
        try:
            text = js.read_text(encoding="utf-8")
        except OSError as exc:
            report(js, "", f"failo nepavyko perskaityti: {exc}")
            continue
        # Vienas šaltinis (`js_imports.find_imports`), ne rašto kopija: forma,
        # kurios šis vartas nemato, importą į nieką praleistų tyliai (LL-167).
        for item in js_imports.find_imports(text):
            ref = item.path
            if not is_local(ref):
                continue
            checked += 1
            if not (js.parent / ref).resolve().exists():
                line = text.count("\n", 0, item.start) + 1
                missing.append(
                    {"file": str(js.relative_to(root)), "line": line,
                     "ref": ref, "why": "nėra tokio failo repo"}
                )
        unmeasured += len(js_imports.unmeasured_templates(text))

    for css in sorted((root / "assets").rglob("*.css")):
        try:
            text = css.read_text(encoding="utf-8")
        except OSError as exc:
            report(css, "", f"failo nepavyko perskaityti: {exc}")
            continue
        for m in CSS_URL.finditer(text):
            raw = m.group(1)
            if not is_local(raw):
                continue
            target = rel_target(raw)
            if target is None:
                continue
            checked += 1
            base = root if target.startswith("/") else css.parent
            if not (base / target.lstrip("/")).resolve().exists():
                line = text.count("\n", 0, m.start()) + 1
                missing.append(
                    {"file": str(css.relative_to(root)), "line": line,
                     "ref": raw, "why": "nėra tokio failo repo"}
                )
    return missing, checked, unmeasured


def reachable_js(root: pathlib.Path) -> tuple[list[str], int]:
    """JS failai, pasiekiami nuo `index.html` per `import`/`src` grandinę."""
    graph: dict[pathlib.Path, list[pathlib.Path]] = {}
    js_files = sorted((root / "assets").rglob("*.js"))
    for js in js_files:
        text = js.read_text(encoding="utf-8", errors="replace")
        deps: list[pathlib.Path] = []
        for item in js_imports.find_imports(text):
            ref = item.path
            if not is_local(ref):
                continue
            resolved = (js.parent / ref).resolve()
            if resolved.suffix in {".js", ".mjs"}:
                deps.append(resolved)
        graph[js.resolve()] = deps

    entries: list[pathlib.Path] = []
    for html in root_html(root):
        text = html.read_text(encoding="utf-8", errors="replace")
        for m in MARKUP_REF.finditer(text):
            raw = m.group(1)
            if not is_local(raw):
                continue
            target = rel_target(raw)
            if target is None:
                continue
            resolved = (root / target.lstrip("/")).resolve()
            if resolved.suffix == ".js":
                entries.append(resolved)

    seen: set[pathlib.Path] = set()
    stack = list(entries)
    while stack:
        cur = stack.pop()
        if cur in seen:
            continue
        seen.add(cur)
        stack.extend(graph.get(cur, []))

    orphan = [
        str(p.relative_to(root))
        for p in graph
        if p not in seen and p.exists()
    ]
    return sorted(orphan), len(seen)


def self_test() -> int:
    """Neigiamos kontrolės be tinklo: ar taisyklė tikrai kerta.

    Kiekviena kontrolė turi savo defektą laikiname kataloge, tad žalias
    rezultatas įrodo, kad būsena matoma, o ne kad sąrašas tuščias (LL-36,
    LL-37). Be jų taisyklė „santykinė nuoroda gilioje atidavimo vietoje —
    klaida“ galėtų būti parašyta taip, kad nekirstų nė vieno tikro atvejo, ir
    visi bėgimai liktų žali.

    R1 — `404.html` su `./assets/css/main.css`: klaida, įvardyta failu ir eilute.
    R2 — tas pats puslapis su `/assets/css/main.css`: žalia.
    R3 — `index.html` su ta pačia santykine nuoroda: žalia (taisyklė taikoma
         tik bet kuriame gylyje atiduodamiems puslapiams).
    R4 — `index.html` su santykine nuoroda į neegzistuojantį failą: klaida
         (senoji taisyklė nepakito).
    R5 — `404.html` su `href="/"`: neklaida (bare šaknis yra absoliuti).
    """
    import shutil
    import tempfile

    def build(files: dict[str, str]) -> pathlib.Path:
        root = pathlib.Path(tempfile.mkdtemp(prefix="refs-selftest-"))
        (root / "assets" / "css").mkdir(parents=True)
        (root / "assets" / "css" / "main.css").write_text("body{}\n", encoding="utf-8")
        for name, text in files.items():
            (root / name).write_text(text, encoding="utf-8")
        return root

    def missing_of(root: pathlib.Path) -> list[dict]:
        return scan(root)[0]

    results: list[tuple[str, bool, str]] = []
    cases = [
        (
            "R1",
            {"404.html": '<link rel="stylesheet" href="./assets/css/main.css">\n'},
            True,
            "santykinė nuoroda 404.html faile → klaida",
        ),
        (
            "R2",
            {"404.html": '<link rel="stylesheet" href="/assets/css/main.css">\n'},
            False,
            "absoliuti nuoroda tame pačiame faile → žalia",
        ),
        (
            "R3",
            {
                "index.html": '<link rel="stylesheet" href="./assets/css/main.css">\n',
                "404.html": '<link rel="stylesheet" href="/assets/css/main.css">\n',
            },
            False,
            "santykinė nuoroda index.html faile → žalia (taisyklė netaikoma)",
        ),
        (
            "R4",
            {
                "index.html": '<link rel="stylesheet" href="./assets/css/nera.css">\n',
                "404.html": '<link rel="stylesheet" href="/assets/css/main.css">\n',
            },
            True,
            "santykinė nuoroda į neegzistuojantį failą → klaida",
        ),
        (
            "R5",
            {"404.html": '<a href="/">pradžia</a>\n'},
            False,
            'bare href="/" 404.html faile → žalia',
        ),
    ]
    for name, files, expect_error, detail in cases:
        root = build(files)
        try:
            missing = missing_of(root)
        finally:
            shutil.rmtree(root, ignore_errors=True)
        ok = bool(missing) is expect_error
        # R1 papildomai: pranešimas turi įvardyti failą ir eilutę, o ne tik
        # „kažkas negerai“ — kitaip vaiko nematomas defektas lieka nenurodytas.
        if ok and name == "R1":
            ok = missing[0]["file"] == "404.html" and missing[0]["line"] == 1
        print(f"  {'✔' if ok else '✘'} {name}: {detail}"
              + ("" if ok else f" — gauta {missing}"))
        results.append((name, ok, detail))

    bad = [name for name, ok, _ in results if not ok]
    print(f"check_refs savitikra: {len(results) - len(bad)}/{len(results)}"
          + ("" if not bad else f" — klaida: {', '.join(bad)}"))
    return 1 if bad else 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Vidinių nuorodų patikra")
    ap.add_argument("--root", type=pathlib.Path, default=ROOT)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--quiet", action="store_true", help="tik rc")
    # Savitikra — ne patikra, o įrodymas, kad taisyklė mato savo defektus
    # (LL-36). Be vartų ji būtų rankinė, t. y. niekada nepaleidžiama.
    ap.add_argument("--self-test", action="store_true",
                    help="neigiamos kontrolės be tinklo (CI paleidžia per zondą)")
    args = ap.parse_args()
    if args.self_test:
        return self_test()
    root = args.root.resolve()

    if not (root / "assets").is_dir():
        print(f"KLAIDA: {root} neturi assets/ — netikrinta", file=sys.stderr)
        return 1

    missing, checked, unmeasured = scan(root)
    orphan, js_seen = reachable_js(root)

    if args.json:
        print(
            json.dumps(
                {
                    "root": str(root),
                    "refs_checked": checked,
                    "missing": missing,
                    "dynamic_template_refs": unmeasured,
                    "js_files_reachable": js_seen,
                    "js_files_unreachable": orphan,
                    "ok": not missing and checked > 0,
                },
                ensure_ascii=False,
            )
        )
    elif not args.quiet:
        if checked == 0:
            print("NEIŠMATUOTA: nerasta nė vienos vidinės nuorodos — patikra nieko nepasakė")
        if missing:
            print(f"KLAIDA: {len(missing)} vidinių nuorodų veda į nieką (LL-167):")
            for item in missing:
                print(f"  · {item['file']}:{item['line']} → {item['ref'] or '—'} ({item['why']})")
        else:
            print(
                f"✔ Vidaus nuorodos: {checked} nuorodų {js_seen} JS failuose ir "
                f"{len(root_html(root))} HTML — visos veda į esantį failą"
                + (f"; {unmeasured} dinaminės su šablonu neišmatuotos" if unmeasured else "")
            )
        if orphan:
            print(f"Įspėjimas: {len(orphan)} JS failų nepasiekia jokia nuoroda:")
            for name in orphan:
                print(f"  · {name}")

    return 1 if missing or checked == 0 else 0


if __name__ == "__main__":
    sys.exit(main())
