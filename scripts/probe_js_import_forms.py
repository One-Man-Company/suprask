#!/usr/bin/env python3
"""Zondas: ar trys vartai mato TĄ PAČIĄ importo formų aibę — be tinklo, < 1 s.

Defektas (išmatuotas 2026-11-29, #635)
-------------------------------------
Trys vietos sprendė „ar čia importas“ ir trys atsakė skirtingai:

  vieta                     `import{a}from"./x.js"`   ``import(`./x.js`)``
  scripts/check_refs.py              ne                      ne
  scripts/check_published.py        taip                     ne
  .github/workflows/pages.yml sed   taip                     ne
  .github/workflows/pages.yml grep  ne                       ne

Pasekmės vaikui:
  · `check_refs.py` — importas į **nieką** be tarpų forma nepateko į sąrašą,
    tad deploy žalias, o modulių grafas naršyklėje lūžta (baltas puslapis).
    LL-167 defektas, tik kita forma.
  · `check_published.py` — ``import(`./x.js`)`` nepateko į vardiklį, o
    sėkmės eilutė vis tiek sakė „24/24“. Tyli riba (LL-37).
  · `pages.yml` `sed` — daugiaeilė forma (`from` eilutės gale) liko be `?v=`,
    o `leftover` vartas jos nemato, tad deploy žalias, o vaikas iki ~10 min.
    gauna seną failą (LL-233/LL-259).

Taisyklė: žymėjimas ir vartas mato **tą pačią** aibę, o aibė yra viena
(`scripts/js_imports.py`). Zondas to nepasitiki — jis paleidžia tikrą
`pages.yml` žymėjimo komandą ir tikrą `check_refs.py`, ir lygina su
`check_published.py`. Jei kas nors vėl įrašys savo raštą, zondas kris.

Naudojimas:
    python3 scripts/probe_js_import_forms.py    # rc 0 — visi lūkesčiai išsipildė
"""

from __future__ import annotations

import http.server
import functools
import pathlib
import shutil
import subprocess
import sys
import tempfile
import threading

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

import check_published as cp  # noqa: E402
import check_refs as cr  # noqa: E402
import js_imports as ji  # noqa: E402

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str) -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        pass


def serve(base: pathlib.Path):
    """Laikinas HTTP serveris — kad matavimas skaitytų **gyvus** baitus.

    `js_import_versions_all()` sąmoningai skaito gyvą katalogą (žymę deda
    statyba, ne repo), tad zondas negali jo tikrinti be serverio: repo
    skaitymas visada duotų 0/N (LL-37 atvirkštinė pusė).
    """
    handler = functools.partial(_QuietHandler, directory=str(base))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


SHA = "cdd8c73e"

# (pavadinimas, šaltinis, ar TURI būti atpažintas, ar TURI būti žymimas)
# `žymimas` = ar `pages.yml` privalo jam pridėti `?v=`. Šabloniniam importui
# `?v=` neįmanoma (kelias surenkamas vykdymo metu), todėl jis privalo būti
# įvardytas kaip neišmatuotas, o ne tyliai praleistas.
FORMS = [
    ("from, dvigubos", 'import { a } from "./x.js";', True),
    ("from, viengubos", "import { a } from './x.js';", True),
    ("from be tarpų", 'import{a} from"./x.js";', True),
    ("from be tarpų, viengubos", "import{a}from'./x.js';", True),
    ("šalutinio poveikio", 'import "./x.js";', True),
    ("šalutinio poveikio, viengubos", "import './x.js';", True),
    ("dinaminis", 'import("./x.js");', True),
    ("dinaminis su tarpu", 'import ( "./x.js" );', True),
    ("export * from", 'export * from "./x.js";', True),
    ("export be tarpų", 'export*from"./x.js";', True),
    ("export skliaustai", 'export{a}from"./x.js";', True),
    ("daugiaeilė", 'import { a } from\n  "./x.js";', True),
    ("katalogas kelyje", 'import * as t from "./sims/t.js";', True),
    ("aukštesnis katalogas", 'import y from "../up.js";', True),
    ("jau žymėtas", 'import x from "./x.js?v=deadbeef";', True),
]

# Šabloninis importas yra **neišmatuotas**, ne atpažintas: kelias surenkamas
# vykdymo metu, tad nei failo, nei `?v=` patikrinti neįmanoma. Jis turi būti
# įvardytas (`unmeasured`), o ne tyliai išmestas iš vardiklio (LL-37).
# Sąmoningai tik `import(…)`: statinis `import x from `…`` yra JS sintaksės
# klaida (specifikacija reikalauja eilutės literalo), tad ši forma negyva ir
# matuoti jos nereikia.
TEMPLATES = [
    ("šabloninis `import(\\`./${n}.js\\`)`", 'import(`./${n}.js`);'),
    ("šabloninis su dviem dalimis", 'import(`./${dir}/${n}.js`);'),
]

SED_CASES = FORMS


def _read_stamp_cmd() -> str:
    """Tikra `pages.yml` žymėjimo eilutė (su `\\` tęsiniu)."""
    wf = (ROOT / ".github" / "workflows" / "pages.yml").read_text(encoding="utf-8")
    lines = wf.splitlines()
    for i, line in enumerate(lines):
        if "js_imports.py --stamp" in line or "find _site/assets/js" in line:
            parts = [line.strip()]
            j = i + 1
            while parts[-1].endswith("\\") and j < len(lines):
                parts.append(lines[j].strip())
                j += 1
            return " ".join(p.rstrip("\\").strip() for p in parts)
    return ""


def _read_leftover_cmd() -> str:
    """Senojo `leftover` varto eilutė — jo gali nebūti (pašalintas #635)."""
    wf = (ROOT / ".github" / "workflows" / "pages.yml").read_text(encoding="utf-8")
    for line in wf.splitlines():
        if line.strip().startswith("leftover=$(grep"):
            return line.strip()
    return ""


STAMP_CMD = _read_stamp_cmd()
LEFTOVER_CMD = _read_leftover_cmd()

check("0a: pages.yml žymėjimo komanda rasta", bool(STAMP_CMD), STAMP_CMD[:90] or "—")
check("0b: pages.yml žymėjimas naudoja vieną šaltinį, ne savo `sed`",
      "js_imports.py --stamp" in STAMP_CMD,
      STAMP_CMD[:90] or "—")
check("0c: senojo `leftover` `grep` nebėra (vienas slenkstis, ne du)",
      LEFTOVER_CMD == "", LEFTOVER_CMD[:90] or "pašalintas")

# ---------------------------------------------------------------------------
# 1–15: gryna funkcija. Kiekviena forma — atskirai, nes būtent formų skirtumas
# ir buvo defektas.
# ---------------------------------------------------------------------------
for idx, (name, src, want_seen) in enumerate(FORMS, start=1):
    got = ji.scan(src)
    seen = got["total"] == 1
    check(
        f"1–15/{idx}: {name} → matomas {seen}",
        seen == want_seen,
        f"total {got['total']}, unstamped {got['unstamped']}",
    )

# 15a–15b: šabloninis importas įvardijamas, o ne išmetamas. Būtent šitaip
# `check_published.py` anksčiau galėjo rašyti „24/24“, nors vardiklis buvo
# nukirptas (LL-37).
for idx, (name, src) in enumerate(TEMPLATES, start=1):
    got = ji.scan(src)
    check(f"15a/{idx}: {name} → neišmatuotas, ne išmestas",
          got["total"] == 0 and bool(got["unmeasured"]),
          f"total {got['total']}, unmeasured {got['unmeasured']}")

# 17. Absoliutus adresas (CDN) neįtraukiamas: gairės draudžia, o vardiklio
#     išpūtimas būtų melas apie aprėptį (LL-37 „ne daugiau formų“).
got = ji.scan('import x from "https://cdn.example/x.js";')
check("17: absoliutus adresas neįtraukiamas", got["total"] == 0, f"total {got['total']}")

# 18. Komentaras NĖRA importas — ir jo **negalima** žymėti. Pirmas lūkštis
#     tikrina matavimą, antras — kad žymė neatsidurtų dokumentacijos eilutėje.
src = '// import { a } from "./old.js"\nimport a from "./x.js";'
got = ji.scan(src)
stamped_src, info = ji.stamp_text(src, SHA)
check("18a: komentaras neskaitomas importu",
      got["total"] == 1 and got["unstamped"] == ["./x.js"],
      f"total {got['total']}, unstamped {got['unstamped']}")
check("18b: komentaras nepažymimas, tikras importas pažymimas",
      "./old.js?v=" not in stamped_src and "./x.js?v=" + SHA in stamped_src,
      stamped_src.replace("\n", " ⏎ "))

# 19. Blokinis komentaras — ta pati taisyklė.
got = ji.scan('/* import "./gone.js" */\nconst b = 2;')
check("19: blokinis komentaras neskaitomas", got["total"] == 0, f"total {got['total']}")

# 20. Eilutė su `//` (adresas) neslopina po jos einančio importo.
got = ji.scan('const u = "http://x";\nimport a from "./x.js";')
check("20: `//` eilutėje neslopina importo",
      got["total"] == 1 and got["unstamped"] == ["./x.js"], f"{got['unstamped']}")

# 21. Idempotencija: antras žymėjimas nieko nedubliuoja. Be šios šakos
#     `workflow_dispatch` ant jau surinkto katalogo darytų `?v=a?v=a`.
once, i1 = ji.stamp_text('import a from "./a.js";', SHA)
twice, i2 = ji.stamp_text(once, SHA)
check("21: antras žymėjimas nedubliuoja",
      once == twice and i2["added"] == 0 and "?v=" + SHA + "?v=" not in twice,
      f"pirmas pridėjo {i1['added']}, antras {i2['added']}")

# 22. Mišrus failas: viena žymėta, viena ne → skaičiuojami atskirai.
got = ji.scan('import a from "./a.js?v=cdd8c73e";\nimport "./b.js";')
check("22: mišrus failas → 1 žymėtas, 1 ne",
      len(got["stamped"]) == 1 and got["unstamped"] == ["./b.js"],
      f"stamped {got['stamped']}, unstamped {got['unstamped']}")

# 23. Trys formos, kurių NEI vienas senas vartas nematė visos. Tai įrodymas,
#     kad defektas buvo realus, o ne teorinis.
NEWLY_COVERED = ['import{a}from"./x.js";', 'export*from"./x.js";',
                 'export{a}from"./x.js";', 'import { a } from\n  "./x.js";']
covered = sum(1 for s in NEWLY_COVERED if ji.scan(s)["total"] == 1)
check("23: keturios formos, kurias seni vartai matė ne visas, dabar matomos",
      covered == len(NEWLY_COVERED), f"{covered}/{len(NEWLY_COVERED)}")

# ---------------------------------------------------------------------------
# 24–27: TIKRA `pages.yml` komanda prieš laikiną katalogą.
# ---------------------------------------------------------------------------
if STAMP_CMD:
    with tempfile.TemporaryDirectory() as tmp:
        site = pathlib.Path(tmp)
        jsdir = site / "_site" / "assets" / "js"
        jsdir.mkdir(parents=True)
        # `scripts/` turi būti tame pačiame kataloge kaip `_site`, nes
        # `pages.yml` kviečia `python3 scripts/js_imports.py` repo šaknyje.
        shutil.copytree(HERE, site / "scripts",
                        ignore=shutil.ignore_patterns("__pycache__"))
        sources = [f[1] for f in SED_CASES]
        (jsdir / "e.js").write_text("\n".join(sources) + "\n", encoding="utf-8")
        proc = subprocess.run(["bash", "-c", f"SHA={SHA}; {STAMP_CMD}"],
                              cwd=site, capture_output=True, text=True, check=False)
        text = (jsdir / "e.js").read_text(encoding="utf-8")
        got = ji.scan(text)
        check("24: pages.yml komanda pažymi VISAS formas",
              proc.returncode == 0 and got["total"] == len(SED_CASES)
              and not got["unstamped"],
              f"rc {proc.returncode}, {got['total']}/{len(SED_CASES)} atpažinti, "
              f"unstamped {got['unstamped']}, stderr {proc.stderr.strip()[:100]}")

        # 25. Nugara: „import“ / „from“ dokumentacijoje nepažymimas. Tai vartas
        #     prieš žymėjimą, kuris paliečia daugiau, negu turi.
        doc = site / "_site" / "assets" / "js" / "doc.js"
        doc.write_text('// imported from "./old.js" in v1\nexport const a = 1;\n',
                       encoding="utf-8")
        subprocess.run(["bash", "-c", f"SHA={SHA}; {STAMP_CMD}"],
                       cwd=site, capture_output=True, text=True, check=False)
        check("25: komentaras `imported from \"./old.js\"` nepažymimas",
              "?v=" not in doc.read_text(encoding="utf-8"),
              doc.read_text(encoding="utf-8").splitlines()[0])

        # 26. Šabloninis importas, kurio pažymėti neįmanoma: `--stamp` TURI
        #     kristi rc 1 ir jį įvardyti. Be to deploy būtų žalias, o vaikas
        #     tam failui iki ~10 min. gautų seną kopiją (LL-233).
        bad = site / "_site" / "assets" / "js" / "tpl.js"
        bad.write_text('import(`./${n}.js`);\n', encoding="utf-8")
        proc2 = subprocess.run([sys.executable, str(HERE / "js_imports.py"),
                                "--stamp", str(jsdir), "--sha", SHA],
                               capture_output=True, text=True, check=False)
        check("26: nepažymimas šabloninis importas → žymėjimo vartas raudonas",
              proc2.returncode == 1 and "Šabloninis" in proc2.stderr,
              f"rc {proc2.returncode}, stderr {proc2.stderr.strip().splitlines()[:1]}")
        bad.unlink()

        # 27. Tusčias katalogas negali būti žalias: „0 failų, 0 liko“ yra
        #     aprėptis, kurios nėra (LL-37).
        empty = site / "empty"
        empty.mkdir()
        proc3 = subprocess.run([sys.executable, str(HERE / "js_imports.py"),
                                "--stamp", str(empty), "--sha", SHA],
                               capture_output=True, text=True, check=False)
        check("27: tuščias katalogas → rc 1, ne „viskas pažymėta“",
              proc3.returncode == 1, f"rc {proc3.returncode}")

        # 28. Netinkamas --sha (ne hex) negali tyliai pažymėti `?v=` šiukšlėmis.
        proc4 = subprocess.run([sys.executable, str(HERE / "js_imports.py"),
                                "--stamp", str(jsdir), "--sha", "../../x"],
                               capture_output=True, text=True, check=False)
        check("28: netinkamas --sha → rc 2, žymėta nebuvo",
              proc4.returncode == 2, f"rc {proc4.returncode}")

# ---------------------------------------------------------------------------
# 28–30: TIKRAS `check_refs.py` ir `check_published.py` prieš tuos pačius
#        šaltinius — trys vartai turi sutarti.
# ---------------------------------------------------------------------------
# Kiekviena forma — **atskiras** taikinys. Bendra `./nope.js` visoms šešioms
# reikštų vieną pranešimo eilutę, o tada „įvardyta 6/6“ būtų neįmanoma
# išmatuoti: vartas galėjo matyti vieną formą ir vis tiek atrodyti žalias.
DISAGREE = [
    ('a-nospace', 'import{X}from"./{f}";'),
    ('b-export-star', 'export*from"./{f}";'),
    ('c-export-braces', 'const Y = 1; export{Y}from"./{f}";'),
    ('d-multiline', 'import { Y } from\n  "./{f}";'),
    ('e-dynamic', 'import("./{f}");'),
    ('f-side-effect', 'import "./{f}";'),
]

with tempfile.TemporaryDirectory() as tmp:
    t = pathlib.Path(tmp)
    (t / "assets" / "js").mkdir(parents=True)
    (t / "index.html").write_text("<html></html>", encoding="utf-8")
    lines, refs = [], []
    for slug, tmpl in DISAGREE:
        ref = f"./nope-{slug}.js"
        refs.append(ref)
        # `str.replace`, ne `format`: formose yra `{ }`, o `format` jas laiko
        # laukais (KeyError 'a'). Zondo šaltinis neturi lūžti dėl kabučių.
        lines.append(tmpl.replace("{f}", f"nope-{slug}.js"))
    (t / "assets" / "js" / "x.js").write_text("\n".join(lines) + "\n", encoding="utf-8")
    missing, checked, _ = cr.scan(t)
    cr_refs = sorted({m["ref"] for m in missing})
    ji_refs = sorted({f.path for f in ji.find_imports(
        (t / "assets" / "js" / "x.js").read_text(encoding="utf-8"))})
    check("29: check_refs.py mato tas pačias nuorodas kaip js_imports.py",
          cr_refs == ji_refs and len(cr_refs) == len(DISAGREE),
          f"check_refs {cr_refs} vs js_imports {ji_refs}")

    # 30. Importas į nieką TURI būti klaida, o ne tyli žalia (LL-167).
    #     Kiekvienas variantas privalo būti **pavardintas** išvestyje: jei bent
    #     vieno trūksta, forma vėl iškrenta, o rc gali likti 1 dėl kitų.
    proc = subprocess.run([sys.executable, str(HERE / "check_refs.py"), "--root", str(t)],
                          capture_output=True, text=True, check=False)
    named = [r for r in refs if r in proc.stdout]
    check("30: importas į nieką → check_refs.py rc 1 ir įvardija VISAS šešias",
          proc.returncode == 1 and len(named) == len(DISAGREE),
          f"rc {proc.returncode}, įvardyta {len(named)}/{len(DISAGREE)}")

# 31. check_published.py ir js_imports.py — tas pats matavimas tam pačiam
#     tekstui. Be šios šakos du raštai vėl išsiskirtų, o zondas to nematytų.
src = "\n".join(f[1] for f in FORMS)
cp_got = cp.js_import_stamps(src)
ji_got = ji.scan(src)
check("31: check_published.py ir js_imports.py duoda tą patį rezultatą",
      len(cp_got["stamped"]) == len(ji_got["stamped"])
      and sorted(cp_got["unstamped"]) == sorted(ji_got["unstamped"]),
      f"cp {len(cp_got['stamped'])}/{cp_got['total']}, ji {len(ji_got['stamped'])}/{ji_got['total']}")

# 32. Vardiklis turi sutapti su repo katalogu: jei `assets/js` faile yra
#     importas, `js_imports.py` jį mato.
repo_total = sum(len(ji.find_imports(p.read_text(encoding="utf-8")))
                 for p in sorted((ROOT / "assets" / "js").rglob("*.js")))
repo_tmpl = sum(len(ji.unmeasured_templates(p.read_text(encoding="utf-8")))
                for p in sorted((ROOT / "assets" / "js").rglob("*.js")))
check("32: repo `assets/js` importai matomi, šabloninių 0",
      repo_total > 0 and repo_tmpl == 0,
      f"{repo_total} importų, {repo_tmpl} šabloninių")

# 33. `check_refs.py` repo būsenoje privalo rasti visus nuorodas — jei
#     importas į nieką jau yra, tai turi būti matoma be tinklo.
proc = subprocess.run([sys.executable, str(HERE / "check_refs.py")],
                      capture_output=True, text=True, check=False)
check("33: repo `check_refs.py` rc 0 (nėra importo į nieką)",
      proc.returncode == 0, (proc.stdout.strip().splitlines() or ["—"])[0][:110])

# ---------------------------------------------------------------------------
# 34–36: šabloninis importas turi būti **pamatomas ir įvardijamas**, o ne
#        tyliai iškristi iš vardiklio (LL-37 — tyli riba).
# ---------------------------------------------------------------------------
_base = {
    "js_import_unstamped": [], "js_import_measured": True,
    "shell_version_measured": True, "unpushed_checked": True,
    "published_measured": True, "bytes_checked": True, "live_measured": True,
}
clean = cp.verdict(dict(_base, js_import_unmeasured=[]))
check("34: be šabloninių importų → verdict žalias",
      clean["ok"] is True, clean["label"])

tpl_src = cp.verdict(dict(_base, js_import_unmeasured=[
    "assets/js/a.js: import(`./${n}.js`"]))
check("35: gyvas šabloninis importas → verdict raudonas ir įvardytas",
      tpl_src["ok"] is False
      and any("šabloninis" in r.lower() for r in tpl_src["reasons"]),
      tpl_src["label"])

with tempfile.TemporaryDirectory() as tmp:
    site = pathlib.Path(tmp)
    (site / "assets" / "js").mkdir(parents=True)
    (site / "index.html").write_text("<html></html>", encoding="utf-8")
    (site / "assets" / "js" / "a.js").write_text(
        'import x from "./b.js?v=%s";\nimport(`./${n}.js`);\n' % SHA,
        encoding="utf-8")
    (site / "assets" / "js" / "b.js").write_text("export const b = 1;\n",
                                                 encoding="utf-8")
    httpd, base = serve(site)
    orig_root, orig_live = cp.ROOT, cp.LIVE_ROOT
    try:
        cp.ROOT, cp.LIVE_ROOT = site, base
        got = cp.js_import_versions_all()
        check("36: gyvas matavimas atskiria žymėtą nuo neišmatuoto",
              got["refs"] == 1 and len(got["stamped"]) == 1
              and len(got["unmeasured"]) == 1
              and "a.js" in got["unmeasured"][0],
              f"refs {got['refs']}, stamped {len(got['stamped'])}, "
              f"unmeasured {got['unmeasured']}")
    finally:
        cp.ROOT, cp.LIVE_ROOT = orig_root, orig_live
        httpd.shutdown()
        httpd.server_close()

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n{passed}/{len(results)} lūkesčių išsipildė")
sys.exit(0 if passed == len(results) else 1)
