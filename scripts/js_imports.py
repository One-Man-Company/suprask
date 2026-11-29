#!/usr/bin/env python3
"""Vienas šaltinis tam, kas yra **santykinis JS importas**.

Kodėl šis failas egzistuoja
---------------------------
2026-11-29 (#635) išmatuota: trys vietos, kurios sprendžia „ar čia importas“,
atpažino **skirtingas** formas. Zondas `probe_js_import_forms.py`, 16 formų:

  forma                     check_refs   check_published   pages.yml sed   leftover
  `import{a} from"./x.js"`     NE           TAIP              TAIP          ne
  `export*from"./x.js"`        NE           TAIP              TAIP          ne
  `export{a}from"./x.js"`      NE           TAIP              TAIP          ne
  `import {a} from\\n "./x.js"` TAIP        TAIP              NE            ne
  ``import(`./x.js`)``         NE           NE                NE            ne

Pasekmės vaikui, o ne estetikai:
  · `check_refs.py` egzistuoja tam, kad importas į **nieką** būtų raudonas
    (LL-167: baltas puslapis). Be tarpų parašyti trys variantai (`import{a}
    from"…"`, `export*from"…"`, `export{a}from"…"`) yra galiojantis JS, tad
    naršyklė juos įkelia, o patikra jų nelygino **su niekuo** — trūkstamas
    failas tiesiog nepatekdavo į sąrašą, o deploy likdavo žalias.
  · `check_published.py` skelbė „JS importai su `?v=`: 24/24“, o šabloninis
    importas (``import(`./x.js`)``) į tą vardiklį nepatekdavo — tyli riba
    (LL-37), t. y. teiginys apie svetainę, kurio vardiklis nukirptas.
  · `pages.yml` `sed` nepažymėjo daugiaeilės formos (`from` eilutės gale,
    kabutė kitoje). Deploy praeidavo žalias:žymės nėra, o `leftover` vartas
    jos nemato — vaikas tam failui iki ~10 min. gauna seną kopiją iš GitHub
    Pages tarpinės atminties (LL-233/LL-259 ta pati šeima).

Taisyklė iš LL-259 pamokos: žymėjimas ir vartas turi matyti **tą pačią**
formų aibę. Šiandien tai reiškia, kad aibė turi būti viena — čia. Du
kopijavimai (`sed` raštas + `grep` raštas + du Python raštai) išsiskyrė
tris kartus per dvi savaites; ketvirtas išsiskyrimas būtų tik laiko klausimas.

Ką failas daro
--------------
  · `mask_comments()` — komentarus pakeičia tarpais (ilgis išlieka), tad
    radiniai nejuda ir žymė dedama į **tikrą** importą, o ne į dokumentacijos
    eilutę. Ankstesnis `strip_js_comments()` keitė ilgį, todėl žymėti pagal
    radinio poziciją buvo neįmanoma.
  · `find_imports()` — visos formos su pozicijomis: `from '…'`, `import '…'`,
    `import('…')`, `export … from '…'`, `export*from"…"`, be tarpų,
    daugiaeilės, viengubos/dvigubos/backtick kabutės.
  · `scan()` — ką matuoja `check_published.py` (žymėta / ne / neišmatuota).
  · `stamp_text()` — ką daro `pages.yml`: prideda `?v=<sha>` prie kiekvieno
    importo, komentarus palieka, antras bėgimas nieko nedubliuoja.
  · CLI — `--stamp KATALOGAS --sha SHA`: žymi ir, jei liko neženklintas
    importas, grąžina rc 1 (vartas toje pačioje vietoje, kur žymėjimas).

Naudojimas:
    python3 scripts/js_imports.py --stamp _site/assets/js --sha abc12345
    python3 scripts/js_imports.py --list assets/js/app.js
"""

from __future__ import annotations

import argparse
import pathlib
import re
import sys
from typing import NamedTuple

# Santykinis kelias iki `.js` / `.mjs`. Absoliutus (`https:`, `/`, `//`),
# plikas (`x.js`) ir duomenų (`data:`) adresai neįtraukiami: CDN draudžiamas
# (gairės), o `/`-pradžios kelias ne importo grafo dalis šiame repo.
SPECIFIER = r"""\.\.?/[^"'`\s]+?\.m?js"""

# **Vienintelis** importo raštas. Alternatyvos eilės tvarka svarbi:
# `import\s*\(` pirmas, kitaip `import` suvalgytų dinaminį importą.
# `[^;"'`]*?` tarp `export` ir `from` praleidžia `*`, `{a, b}`, be tarpų —
# bet ne kabutes, tad `export const x = "from ..."` nepagaunamas.
IMPORT = re.compile(
    r"""(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*|\bexport\s*[^;"'`]*?\bfrom\s*)"""
    r"""(?P<q>["'`])(?P<path>""" + SPECIFIER + r""")(?P<v>\?v=[0-9a-f]{6,40})?(?P=q)"""
)

# Šabloninis importas su `${…}` — kelias surenkamas vykdymo metu. Jo
# **neįmanoma** pažymėti `?v=` (o `find_imports()` jo ir nemato, nes
# specifikacijoje yra `{`/`}`), tad jis negali būti tyliai praleistas:
# skaičiuojamas atskirai (`unmeasured`) ir yra klaida vartams (LL-37).
DYNAMIC_TEMPLATE = re.compile(r"""\bimport\s*\(\s*`[^`]*\$\{[^`]*`""")


def _interpolated(path: str) -> bool:
    """Ar specifikacija surenkama vykdymo metu (`${…}` jos viduje)."""
    return "{" in path or "}" in path


class Import(NamedTuple):
    path: str          # kabutėse esantis kelias, be `?v=`
    start: int         # pirmo kelio simbolio pozicija šaltinyje
    end: int           # pozicija po paskutinio kelio simbolio
    quote: str         # `"`, `'` arba `` ` ``
    version: str       # rasta žymė be `?v=` (arba "")
    kind: str          # from | import | dynamic | export


def mask_comments(source: str) -> str:
    """Komentarus pakeičia tarpais; **eilučių ir ilgio nepakeičia**.

    Kodėl ne pašalinimas. Žymė dedama pagal radinio poziciją, o pašalinus
    komentarą visos vėlesnės pozicijos pasistumia — tada `?v=` atsidurtų ne
    tame importe. Be to, komentaras su `from "./x.js"` (dokumentacija,
    pavyzdys) neturi nei būti skaičiuojamas vardiklyje, nei žymimas: tai
    klaidingai raudonas vartas, o toks vartas moko jį apeiti (LL-38).

    Kabutės saugomos, todėl `"http://…"` eilutėje neslopina po jos einančio
    importo. Blokinis komentaras keičiamas tarpais, bet **naujos eilutės
    paliekamos**, kad eilučių numeriai pranešimuose liktų teisingi (LL-21).
    """
    out = list(source)
    n = len(source)
    i = 0
    quote: str | None = None
    while i < n:
        ch = source[i]
        nxt = source[i + 1] if i + 1 < n else ""
        if quote:
            if ch == "\\":
                i += 2
                continue
            if ch == quote:
                quote = None
            i += 1
            continue
        if ch in "\"'`":
            quote = ch
            i += 1
            continue
        if ch == "/" and nxt == "/":
            while i < n and source[i] != "\n":
                out[i] = " "
                i += 1
            continue
        if ch == "/" and nxt == "*":
            out[i] = out[i + 1] = " "
            i += 2
            while i < n and not (source[i] == "*" and i + 1 < n and source[i + 1] == "/"):
                if source[i] != "\n":
                    out[i] = " "
                i += 1
            if i < n:
                out[i] = " "
                if i + 1 < n:
                    out[i + 1] = " "
                i += 2
            continue
        i += 1
    return "".join(out)


def _kind(masked: str, at: int) -> str:
    """Kuris raštas priskyrė radinį — pranešimui, ne logikai."""
    head = masked[max(0, at - 60):at]
    if re.search(r"\bexport\b", head):
        return "export"
    if re.search(r"\bimport\s*\(\s*$", head):
        return "dynamic"
    if re.search(r"\bimport\s*$", head):
        return "import"
    return "from"


def find_imports(source: str) -> list[Import]:
    """Visos santykinės `import`/`export … from` specifikacijos su pozicijomis.

    Šabloninės (`${…}`) specifikacijos **neįtraukiamos**: jų kelias
    surenkamas vykdymo metu, tad nei failo egzistavimo, nei `?v=` žymės
    patikrinti neįmanoma. Jos grąžinamos atskirai (`unmeasured_templates()`),
    kad vardiklis nebūtų tyliai nukirptas (LL-37), o žymėjimas neįrašytų
    `?v=` į `${…}` vidų (žr. `stamp_text`).
    """
    masked = mask_comments(source)
    found: list[Import] = []
    for m in IMPORT.finditer(masked):
        if _interpolated(m.group("path")):
            continue
        # Pozicijos imamos iš užmaskuoto teksto, kuris **to paties ilgio**,
        # tad jos galioja ir originalui.
        found.append(
            Import(
                path=m.group("path"),
                start=m.start("path"),
                end=m.end("path"),
                quote=m.group("q"),
                version=(m.group("v") or "")[3:],
                kind=_kind(masked, m.start()),
            )
        )
    return found


def masked_text(source: str) -> str:
    """Užmaskuotas tekstas — reikalingas žymėjimui, kuris pats keičia eilutes."""
    return mask_comments(source)


def unmeasured_templates(source: str) -> list[str]:
    """Šabloniniai importai su `${…}` — neišmatuojami, bet turi būti įvardyti."""
    return DYNAMIC_TEMPLATE.findall(mask_comments(source))


def scan(source: str) -> dict:
    """`check_published.py` matavimas vienam failui (LL-259, LL-37)."""
    found = find_imports(source)
    stamped = [f.path for f in found if f.version]
    unstamped = [f.path for f in found if not f.version]
    return {
        "stamped": stamped,
        "unstamped": unstamped,
        "versions": sorted({f.version for f in found if f.version}),
        "unmeasured": unmeasured_templates(source),
        "total": len(found),
    }


def stamp_text(text: str, sha: str) -> tuple[str, dict]:
    """Prideda `?v=<sha>` prie kiekvieno importo; grąžina (tekstas, suvestinė).

    Idempotentiška: jau pažymėtas importas nekeičiamas, tad antras bėgimas
    (arba `workflow_dispatch` ant jau surinkto katalogo) žymės nedubliuoja.

    Komentarų neliečia, nes `find_imports()` skaito užmaskuotą tekstą, o
    maskavimas **ilgio nekeičia** — todėl pozicijos galioja originalui ir
    `?v=` atsiduria tikrame importe. Nuo galo į priekį, kad ankstesnės
    pozicijos liktų teisingos.
    """
    found = find_imports(text)
    out = text
    added = 0
    for item in sorted(found, key=lambda f: f.end, reverse=True):
        if item.version:
            continue
        out = out[: item.end] + f"?v={sha}" + out[item.end:]
        added += 1
    leftover = [f.path for f in find_imports(out) if not f.version]
    return out, {
        "added": added,
        "stamped": len(find_imports(out)),
        "leftover": leftover,
        "unmeasured": unmeasured_templates(out),
    }


def stamp_tree(root: pathlib.Path, sha: str) -> dict:
    """Žymi visus `*.js` po katalogu. Grąžina suvestinę su failų vardais."""
    files = sorted(p for p in root.rglob("*.js") if p.is_file())
    added = stamped = 0
    leftover: list[str] = []
    unmeasured: list[str] = []
    touched: list[str] = []
    for path in files:
        try:
            text = path.read_text(encoding="utf-8")
        except OSError as exc:
            leftover.append(f"{path}: neperskaitomas ({exc})")
            continue
        new, info = stamp_text(text, sha)
        added += info["added"]
        stamped += info["stamped"]
        leftover += [f"{path.relative_to(root)}: {p}" for p in info["leftover"]]
        unmeasured += [f"{path.relative_to(root)}: {t}" for t in info["unmeasured"]]
        if new != text:
            path.write_text(new, encoding="utf-8")
            touched.append(str(path.relative_to(root)))
    return {
        "files": len(files),
        "added": added,
        "stamped": stamped,
        "leftover": leftover,
        "unmeasured": unmeasured,
        "touched": touched,
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Santykiniai JS importai: žymėjimas ir matavimas")
    ap.add_argument("--stamp", type=pathlib.Path, help="katalogas, kuriame žymėti *.js")
    ap.add_argument("--sha", help="commit'o trumpinys žymei ?v=<sha>")
    ap.add_argument("--list", type=pathlib.Path, action="append", default=[],
                    help="išvardyti vieno failo importus")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args(argv)

    if args.list:
        import json
        data = {str(p): [i._asdict() for i in find_imports(p.read_text(encoding="utf-8"))]
                for p in args.list}
        print(json.dumps(data, ensure_ascii=False, indent=None if args.json else 2))
        return 0

    if not args.stamp or not args.sha:
        ap.error("reikia --stamp KATALOGAS ir --sha SHA (arba --list FAILAS)")
    if not re.fullmatch(r"[0-9a-f]{6,40}", args.sha):
        print(f"KLAIDA: --sha turi būti 6–40 hex simbolių, gauta {args.sha!r}", file=sys.stderr)
        return 2
    if not args.stamp.is_dir():
        print(f"KLAIDA: {args.stamp} nėra katalogas", file=sys.stderr)
        return 2

    info = stamp_tree(args.stamp, args.sha)
    bad = bool(info["leftover"] or info["unmeasured"] or info["files"] == 0)
    if bad:
        if info["files"] == 0:
            print(f"::error::{args.stamp} neturi nė vieno *.js — žymėti nebuvo ko", file=sys.stderr)
        for line in info["leftover"]:
            print(f"::error::Importas liko be ?v= — {line}", file=sys.stderr)
        for line in info["unmeasured"]:
            print(f"::error::Šabloninis importas su ${{…}} — ?v= neįmanoma — {line}", file=sys.stderr)
        return 1
    print(
        f"JS importai: {info['stamped']} pažymėti, pridėta {info['added']} žymių "
        f"({info['files']} failai, pakeisti {len(info['touched'])})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
