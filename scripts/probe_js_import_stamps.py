#!/usr/bin/env python3
"""Zondas santykinių JS importų žymėms — be tinklo, < 1 s.

Kodėl šis failas egzistuoja (LL-259)
------------------------------------
`check_published.py` turėjo **vieną** kodo nuorodų matavimą
(`shell_version_stamps()`), ir jis skaitė tik HTML puslapių atributus bei
scenarijaus literalus. Antra šeima — `assets/js/*.js` → kito `.js` importai,
kurių naršyklė įkelia 24 — nebuvo lyginama nė vieno varto.

Šiandien trūkumo nematyti: visi 24 gyvi importai turi `?v=`. Bet `.github/
workflows/pages.yml` žymės `sed` raštas ir jo `leftover` vartas mato tik
`from '…'` ir `import('…')` formas. Matuota 2026-11-29 trimis atvejais:

  `import "./bare.js"`        — šalutinio poveikio importas: `sed` nemato
                                (nėra `from`), vartas nemato (nėra `import(`);
  `import './bare2.js'`       — ta pati forma viengubose kabutėse;
  `import{A} from"./c.js"`    — be tarpų: `sed` nepagauna (`from ` su tarpu),
                                o vartas pagauna.

Pirmų dviejų pasekmė vaikui reali: tas failas iki ~10 min. imamas iš GitHub
Pages tarpinės atminties, o `_version_of()` vis tiek skelbia „versija <sha>“,
tad nė vienas signalas to nesako (LL-233 ta pati šeima, tik ne HTML
nuorodoje, o importe).

Zondas tikrina gryną funkciją `js_import_stamps()` (visos formos, žymėtos ir
ne), `js_import_versions_all()` prieš laikiną HTTP veidrodį ir `verdict()`
priežastį. Raštas imamas iš repo kodo, ne perrašomas: zondas neturi tikrinti
savo kopijos (LL-38 šeima).

Naudojimas:
    python3 scripts/probe_js_import_stamps.py     # rc 0 — visi lūkesčiai išsipildė
"""

from __future__ import annotations

import functools
import http.server
import pathlib
import sys
import tempfile
import threading

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

import check_published as cp  # noqa: E402

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str) -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")


# Neigiama kontrolė (senas `check_published.py`) neturi `js_import_stamps()`.
# Be šios šakos zondas lūžtų `AttributeError` ir nepasakytų, KO trūksta —
# tai LL-37 šeima: žondas, kuris krenta išimtimi, o ne įvardija lūkštį, nieko
# neįrodo. Todėl trūkstama funkcija virsta *kiekvieno* lūkščio klaida, o
# zondas vis tiek eina iki galo ir pasako, kiek praėjo.
HAS_FN = hasattr(cp, "js_import_stamps") and hasattr(cp, "js_import_versions_all")


def _missing() -> dict:
    """Pakaitas, kai funkcijos nėra: „nerasta“ NĖRA „viskas gerai“."""
    return {"stamped": [], "unstamped": [], "versions": [], "total": -1,
            "refs": -1, "files": -1, "measured": False}


if not HAS_FN:
    print("PRANEŠIMAS: check_published.py neturi js_import_stamps() / "
          "js_import_versions_all() — matuojama kaip „nieko nemato“.\n")


SHA = "cdd8c73e"


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        pass


def serve(base: pathlib.Path):
    handler = functools.partial(_QuietHandler, directory=str(base))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


# ---------------------------------------------------------------------------
# 1–8: gryna funkcija. Kiekviena forma atskirai, nes būtent formų skirtumas
#      ir yra defektas: `sed` mato vieną, vartas — kitą.
# ---------------------------------------------------------------------------

FORM_CASES = [
    # (pavadinimas, šaltinis, ar turi būti atpažintas, ar žymėtas)
    ("from forma", 'import { art } from "./art.js";', 1, 0),
    ("viengubos kabutės", "import * as p from './progress.js';", 1, 0),
    ("dinaminis import", 'import("./speech.js");', 1, 0),
    ("šalutinio poveikio, dvigubos", 'import "./bare.js";', 1, 0),
    ("šalutinio poveikio, viengubos", "import './bare2.js';", 1, 0),
    ("be tarpų prie from", 'import{A} from"./c.js";', 1, 0),
    ("jau žymėtas", 'import x from "./tagged.js?v=deadbeef";', 1, 1),
    ("export … from", 'export * from "./star.js";', 1, 0),
    ("katalogas kelyje", 'import * as t from "./sims/technologijos.js";', 1, 0),
    ("aukštesnis katalogas", 'import y from "../up.js";', 1, 0),
]

for name, src, want_total, want_stamped in FORM_CASES:
    got = cp.js_import_stamps(src) if HAS_FN else _missing()
    check(
        f"1–8: {name} → {want_total} atpažintas, {want_stamped} žymėtas",
        got["total"] == want_total and len(got["stamped"]) == want_stamped,
        f"total {got['total']}, stamped {got['stamped']}, unstamped {got['unstamped']}",
    )

# 9. Nesan tykinis adresas NĖRA santykinis importas: CDN draudžiamas, bet jei
#    atsirastų, jis neturi išpūsti vardiklio (LL-37: ne „daugiau formų“).
got = cp.js_import_stamps('import x from "https://cdn.example/x.js";') if HAS_FN else _missing()
check("9: absoliutus adresas neįtraukiamas į vardiklį",
      got["total"] == 0, f"total {got['total']}, unstamped {got['unstamped']}")

# 10. Neigiama kontrolė: DU importai, vienas žymėtas → būtent vienas
#     neženklintas, o ne „visi blogi“ ar „visi geri“.
got = cp.js_import_stamps('import a from "./a.js?v=cdd8c73e";\nimport "./b.js";') if HAS_FN else _missing()
check("10: mišrus failas → 1 žymėtas, 1 ne",
      len(got["stamped"]) == 1 and got["unstamped"] == ["./b.js"],
      f"stamped {got['stamped']}, unstamped {got['unstamped']}")

# 11. Šiandieninis repo: regresija, kuri šiandien neturi būti raudona.
repo_total = repo_stamped = 0
for path in sorted((ROOT / "assets" / "js").rglob("*.js")):
    got = cp.js_import_stamps(path.read_text(encoding="utf-8")) if HAS_FN else _missing()
    repo_total += got["total"]
    repo_stamped += len(got["stamped"])
check("11: repo JS importai — visi be žymės (žymę deda pages.yml, ne repo)",
      repo_total > 0 and repo_stamped == 0,
      f"repo {repo_stamped}/{repo_total} žymėti (tikėtasi 0/{repo_total})")

# 11a. Komentaras, kuriame parašyta `from "./x.js"`, NĖRA importas. Be šios
#      šakos vartas būtų raudonas dėl dokumentacijos eilutės — klaidingai
#      raudonas vartas moko jį apeiti (LL-38 atvirkštinė pusė). Būsena
#      `assets/` tokio komentaro šiandien neturi, tad defektas latentinis.
got = cp.js_import_stamps('// imported from "./old.js" in v1\nimport a from "./a.js";') \
    if HAS_FN else _missing()
check("11a: komentaras su `from \"./x.js\"` neįtraukiamas",
      got["total"] == 1 and got["unstamped"] == ["./a.js"],
      f"total {got['total']}, unstamped {got['unstamped']}")

# 11b. Blokinis komentaras — ta pati taisyklė kitu raštu.
got = cp.js_import_stamps('/* import "./gone.js" */\nconst b = 2;') if HAS_FN else _missing()
check("11b: blokinis komentaras su `import \"./x.js\"` neįtraukiamas",
      got["total"] == 0, f"total {got['total']}, unstamped {got['unstamped']}")

# 11c. Eilutė su `//` (adresas) neturi būti palaikyta komentaro pradžia.
got = cp.js_import_stamps('const u = "http://x";\nimport a from "./a.js";') \
    if HAS_FN else _missing()
check("11c: `//` eilutėje neslopina po jos einančio importo",
      got["total"] == 1 and got["unstamped"] == ["./a.js"],
      f"total {got['total']}, unstamped {got['unstamped']}")

# ---------------------------------------------------------------------------
# 12–14: HTTP veidrodis. `js_import_versions_all()` skaito GYVUS baitus, nes
#        repo faile žymės nėra niekada. Be šio matavimo jis visada duotų
#        „0 iš N“, t. y. vartą, kurio negalima praeiti (LL-37 atvirkštinė pusė).
# ---------------------------------------------------------------------------

with tempfile.TemporaryDirectory() as tmp:
    site = pathlib.Path(tmp) / "_site"
    (site / "assets" / "js").mkdir(parents=True)
    (site / "assets" / "js" / "app.js").write_text(
        'import { art } from "./art.js?v=%s";\nimport "./side.js?v=%s";\n' % (SHA, SHA),
        encoding="utf-8")
    (site / "assets" / "js" / "art.js").write_text("export const art = 1;\n", encoding="utf-8")
    (site / "assets" / "js" / "side.js").write_text("export const s = 1;\n", encoding="utf-8")

    httpd, base = serve(site)
    original_root, original_live = cp.ROOT, cp.LIVE_ROOT
    try:
        cp.ROOT = site
        cp.LIVE_ROOT = base

        got = cp.js_import_versions_all() if HAS_FN else _missing()
        check("12: HTTP veidrodis su žymėmis → 2/2, measured True",
              got["measured"] is True and got["refs"] == 2
              and len(got["stamped"]) == 2 and not got["unstamped"],
              f"refs {got['refs']}, stamped {len(got['stamped'])}, "
              f"unstamped {got['unstamped']}, measured {got['measured']}")

        check("13: visos žymės — viena versija",
              got["versions"] == [SHA], f"versions {got['versions']}")

        # 14. Šalutinio poveikio importas be žymės TURI būti įvardytas — tai
        #     būtent forma, kurios nei `pages.yml` sed, nei jo vartas nemato.
        (site / "assets" / "js" / "side.js").write_text(
            'import "./dep.js";\nexport const s = 1;\n', encoding="utf-8")
        got = cp.js_import_versions_all() if HAS_FN else _missing()
        check("14: šalutinio poveikio importas be žymės → unstamped 1, įvardytas",
              got["unstamped"] and "side.js" in got["unstamped"][0]
              and "./dep.js" in got["unstamped"][0],
              f"unstamped {got['unstamped']}")

        verdict = cp.verdict({
            "js_import_unstamped": got["unstamped"],
            "js_import_measured": True,
            "shell_version_measured": True,
            "unpushed_checked": True,
            "published_measured": True,
            "bytes_checked": True,
            "live_measured": True,
        })
        check("15: verdict raudonas ir įvardija IMPORTĄ, ne HTML nuorodą",
              verdict["ok"] is False
              and any("JS importas" in r for r in verdict["reasons"]),
              verdict["label"])

        # 16. Kai viskas žymėta — verdict žalias. Be šios šakos 15-as būtų
        #     žalias ir tada, kai priežastis visai neveikia.
        ok_verdict = cp.verdict({
            "js_import_unstamped": [],
            "js_import_measured": True,
            "shell_version_measured": True,
            "unpushed_checked": True,
            "published_measured": True,
            "bytes_checked": True,
            "live_measured": True,
        })
        check("16: visi importai žymėti → verdict žalias", ok_verdict["ok"] is True,
              ok_verdict["label"])

        # 17. LL-37: nepavykęs skaitymas negali virsti „visi žymėti“.
        cp.LIVE_ROOT = "http://127.0.0.1:1/"
        unmeasured = cp.js_import_versions_all() if HAS_FN else _missing()
        bad_verdict = cp.verdict({
            "js_import_unstamped": [],
            "js_import_measured": unmeasured["measured"],
            "shell_version_measured": True,
            "unpushed_checked": True,
            "published_measured": True,
            "bytes_checked": True,
            "live_measured": True,
        })
        check("17: nepaskaitęs importų → measured False ir verdict raudonas",
              unmeasured["measured"] is False and bad_verdict["ok"] is False
              and any("neįvyko" in r for r in bad_verdict["reasons"]),
              f"measured {unmeasured['measured']}, {bad_verdict['label']}")
    finally:
        cp.ROOT, cp.LIVE_ROOT = original_root, original_live
        httpd.shutdown()
        httpd.server_close()

# ---------------------------------------------------------------------------
# 18. Tikras `pages.yml` žymės raštas: jis TURI palikti šalutinio poveikio
#     importą be žymės. Tai ne zondo trūkumas, o matavimo įrodymas — su
#     taisytu raštu šis lūkštis turi pulti, o ne praeiti tyliai.
# ---------------------------------------------------------------------------

workflow = (ROOT / ".github" / "workflows" / "pages.yml").read_text(encoding="utf-8")
check("18: pages.yml žymės raštas perskaitomas",
      "find _site/assets/js" in workflow, "raštas yra workflow faile")

if "find _site/assets/js" in workflow:
    import subprocess
    # Imama TIKRA eilutė iš workflow (su `\` tęsiniu), o ne perrašoma zonde:
    # kitaip zondas tikrintų savo kopiją, o defektas „workflow raštas ir
    # vartas nesutaria“ liktų nematomas (LL-38 šeima).
    stamp_cmd = ""
    lines = workflow.splitlines()
    for i, line in enumerate(lines):
        if "find _site/assets/js" in line:
            parts = [line.strip().rstrip("\\").strip()]
            j = i + 1
            while j < len(lines) and lines[j].strip().startswith('"'):
                parts.append(lines[j].strip().rstrip("\\").strip())
                j += 1
            stamp_cmd = " ".join(parts)
            break
    with tempfile.TemporaryDirectory() as tmp:
        # Ta pati struktūra, kurią mato `pages.yml`: `_site/assets/js/*.js`.
        # Be jos `find _site/assets/js` nieko nerastų ir lūkštis tirtų tuščią
        # katalogą, t. y. praeitų dėl netinkamos priežasties (LL-37).
        jsdir = pathlib.Path(tmp) / "_site" / "assets" / "js"
        jsdir.mkdir(parents=True)
        js = jsdir / "e.js"
        # Visos formos, kurios iki #632 krisdavo pro `sed` IR pro vartą.
        js.write_text(
            'import a from "./a.js";\n'
            'import "./bare.js";\n'
            "import './bare2.js';\n"
            'import{A} from"./nospace.js";\n'
            'import("./dyn.js");\n',
            encoding="utf-8")
        proc = subprocess.run(["bash", "-c", f"SHA={SHA}; {stamp_cmd}"],
                              cwd=tmp, capture_output=True, text=True, check=False)
        text = js.read_text(encoding="utf-8")
        got = cp.js_import_stamps(text) if HAS_FN else _missing()
        check("19: šiandieninis raštas pažymi VISAS importo formas (5/5), "
              "tarp jų šalutinio poveikio ir be tarpų",
              got["total"] == 5 and not got["unstamped"],
              f"rc {proc.returncode}, stamped {len(got['stamped'])}/{got['total']}, "
              f"unstamped {got['unstamped']}")

# ---------------------------------------------------------------------------

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n{passed}/{len(results)} lūkesčių išsipildė")
sys.exit(0 if passed == len(results) else 1)
