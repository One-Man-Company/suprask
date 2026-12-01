#!/usr/bin/env python3
"""Elgsenos zondas: `05-rasta-kuria-zingsnis` simuliacija (tikra naršyklė).

`check_view.py` matuoja matomumą, o čia tikrinama MODELIO elgsena — tai, kas
yra mokymosi esmė:

 1. Pradžioje juosta tuščia (tik popierius), o spėjimas yra SĄLYGA.
 2. Be spėjimo žingsnio mygtukas nelukinamas tyliai: pasakoma ir fokusas
    grąžinamas į spėjimą (LL-04, LL-110).
 3. Po spėjimo tolygus žingsnis TEIGIA raštą, nors motyvai skirtingi.
 4. „Vienas pastumtas“ ir „Vienas išimtas“ keičia TIK tarpus ir praneša,
    kad juosta subyra; grįžus į tolygų — vėl raštas.
 5. Motyvų rinkinio keitimas atstumų NEPAKeičia (LL-28: priešingas pavyzdys
    tame pačiame modelyje).
 6. `simDone` atsiranda TIK po to, kai vaikas matė subyrėjusią juostą IR
    dabar rodo skirtingus motyvus tolygiu žingsniu (LL-17, LL-29).
 7. `aria-label` įvardija TIK nupieštus motyvus, o MATOMI tarpai (rašalo
    kraštai, ne centrai) tolygiu žingsniu tikrai vienodi — LL-296.
 8. 0 konsolės klaidų, 0 horizontalios slinkties.

Naudojimas:
    python3 scripts/probe_rasto_zingsnis.py                 # pats pakelia serverį
    python3 scripts/probe_rasto_zingsnis.py --base http://127.0.0.1:8931/
"""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import os
import pathlib
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
ROUTE = "daile/05-rasta-kuria-zingsnis"


def chromium_path() -> str:
    return os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")


def serve() -> tuple[socketserver.TCPServer, str]:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))

    class Quiet(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    httpd = Quiet(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("PRALEISTA: nėra playwright — elgsenos patikra neatlikta")
        return 0

    chrome = chromium_path()
    if not pathlib.Path(chrome).exists():
        print(f"PRALEISTA: nėra naršyklės „{chrome}“ — elgsenos patikra neatlikta")
        return 0

    httpd = None
    base = args.base
    if not base:
        httpd, base = serve()

    checks: list[dict] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        checks.append({"name": name, "ok": bool(ok), "detail": detail})

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome)
        page = browser.new_page(viewport={"width": 360, "height": 780})
        errors: list[str] = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base + f"#/modulis/1/{ROUTE}", wait_until="networkidle")
        page.wait_for_selector("#sim-stage svg#rz-scene")

        sim_done = "() => { const raw = localStorage.getItem('suprask:progress'); return raw ? JSON.parse(raw) : null; }"

        def done(mod_id: str = "05-rasta-kuria-zingsnis") -> bool:
            return page.evaluate(
                """(id) => {
                    for (const k of Object.keys(localStorage)) {
                      if (!k.toLowerCase().includes('progress')) continue;
                      const v = localStorage.getItem(k) || '';
                      if (v.includes(id) && v.includes('simDone')) return true;
                    }
                    return false;
                }""",
                mod_id,
            )

        def readout() -> str:
            return page.inner_text("#sim-readout").strip()

        def note() -> str:
            return page.inner_text("#sim-note").strip()

        def scene_label() -> str:
            return page.get_attribute("#rz-scene", "aria-label") or ""

        def step_gaps() -> list[float]:
            return page.evaluate(
                """() => [...document.querySelectorAll('#rz-scene g.rz-gap line:first-child')]
                    .map((l) => Math.round(Number(l.getAttribute('x2')) - Number(l.getAttribute('x1'))))"""
            )

        def edge_gaps() -> list[float]:
            """Matomi tarpai — nuo vieno motyvo RAŠALO dešinio krašto iki kito
            kairio. Būtent juos vaikas lygina, o ne centrų atstumus."""
            return page.evaluate(
                """() => {
                    const svg = document.querySelector('#rz-scene');
                    const ct = svg.getScreenCTM();
                    const v = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(ct.inverse()); return p.x; };
                    const b = [...svg.querySelectorAll('g.rz-motif')].map((g) => {
                      const r = g.getBoundingClientRect();
                      return [v(r.left, r.top), v(r.right, r.bottom)];
                    });
                    return b.slice(1).map((x, i) => Math.round((x[0] - b[i][1]) * 10) / 10)
                      .map((d) => Math.round(d));
                }"""
            )

        def motif_count() -> int:
            return page.eval_on_selector_all("#rz-scene g.rz-motif", "els => els.length")

        # 1. Pradinė būsena
        check("1a pradžioje juosta nupiešta (popierius)",
              page.eval_on_selector_all("#rz-scene path", "els => els.length") >= 1)
        check("1b pradžioje nėra nė vieno motyvo", motif_count() == 0, f"motyvų: {motif_count()}")
        check("1c simDone dar nėra", not done())

        # 2. Be spėjimo — nelukinama tyliai
        page.click("[data-step='perstumtas']")
        check("2a be spėjimo pasakoma, ko trūksta",
              "spėk" in readout().lower(), readout())
        check("2b be spėjimo juosta nepasikeitė", motif_count() == 0)
        check("2c fokusas grąžintas į spėjimą",
              page.evaluate("() => document.activeElement?.dataset?.guess") in ("taip", "ne"),
              str(page.evaluate("() => document.activeElement?.outerHTML?.slice(0, 80)")))

        # 3. Spėjimas + tolygus žingsnis
        page.click("[data-guess='taip']")
        check("3a po spėjimo brėžiami 4 motyvai", motif_count() == 4, str(motif_count()))
        check("3b tolygus žingsnis praneša raštą", "rašt" in readout().lower(), readout())
        check("3c trys vienodi tarpai", step_gaps() == [72, 72, 72], str(step_gaps()))
        # Sakinys teigia „tarpai vienodi“ — tai turi būti tiesa apie TAI, KĄ
        # VAIKAS MATO (rašalo kraštus), ne tik apie centrus. Matuota prieš
        # taisymą: 44,1 / 46,5 / 45,9 px su vienodais centrais.
        eg = edge_gaps()
        check("3d matomi tarpai vienodi (rašalo kraštai)", len(set(eg)) == 1 and len(eg) == 3, str(eg))
        label_even = scene_label()
        check("3e aria-label įvardija skirtingus motyvus",
              all(w in label_even.lower() for w in ("gėl", "lap", "paukšt", "drugel")), label_even)
        check("3f simDone dar nėra (vaikas nematė suirusios juostos)", not done())

        # 4. Perstumtas
        page.click("[data-step='perstumtas']")
        gaps_broken = step_gaps()
        check("4a perstumtas keičia tarpus", len(set(gaps_broken)) > 1, str(gaps_broken))
        check("4b pranešama, kad juosta subyra", "subyr" in readout().lower(), readout())
        check("4c motyvų skaičius nepasikeitė", motif_count() == 4)
        check("4d simDone dar nėra", not done())

        # 5. Išimtas
        page.click("[data-step='tarpas']")
        check("5a išimtas palieka 3 motyvus", motif_count() == 3)
        label_gap = scene_label()
        check("5b aria-label neįvardija išimto motyvo (paukščio)",
              "paukšt" not in label_gap.lower(), label_gap)
        check("5c tarpai nevienodi", len(set(step_gaps())) > 1, str(step_gaps()))

        # 6. Motyvų rinkinys atstumų nekeičia (LL-28)
        before = step_gaps()
        page.click("[data-set='vienodi']")
        after = step_gaps()
        check("6a vienodi motyvai tarpų nekeičia", before == after, f"{before} → {after}")
        check("6b sakinys įvardija, kad motyvai vienodi", "vienod" in readout().lower(), readout())
        label_same = scene_label()
        # Aria-label „vienodame“ rinkinyje kartoja TĄ PATĮ vardo žodį (gėlė),
        # o ne išvardija keturis skirtingus — kitaip ekrano skaitytuvas
        # pasakytų paveikslą, kurio ekrane nebėra (LL-34).
        check("6c aria-label kartoja tą patį motyvą",
              label_same.lower().count("gėl") == motif_count() and "drugel" not in label_same.lower(),
              label_same)
        check("6d simDone dar nėra (motyvai vienodi)", not done())

        # 7. Grįžtama: skirtingi motyvai + tolygus žingsnis → užbaigta
        page.click("[data-set='skirtingi']")
        check("7a grįžus skirtingi motyvai vėl rodomi", motif_count() == 3)
        page.click("[data-step='tolygus']")
        check("7b tolygus žingsnis praneša raštą", "rašt" in readout().lower(), readout())
        check("7c simDone atsirado", done(), note())
        check("7d baigiamasis sakinys pasako taisyklę", "žingsn" in (readout() + note()).lower(),
              readout() + " | " + note())
        check("7e note nebekartoja readout sakinio", note().lower() != readout().lower(),
              readout() + " | " + note())

        # 8. Trumpasis kelias: be prieštaraujančio pavyzdžio pažanga nežymima
        #    (LL-28 — vaikas, įsitikinęs „raštas = vienodi motyvai“, negali
        #    laimėti vien perjungęs rinkinį ir nė karto nepamatęs, kaip
        #    juosta subyra).
        page.evaluate("() => localStorage.clear()")
        page.reload(wait_until="networkidle")
        page.wait_for_selector("#sim-stage svg#rz-scene")
        page.click("[data-guess='taip']")
        page.click("[data-set='vienodi']")
        page.click("[data-set='skirtingi']")
        check("8a be suirusios juostos simDone neatsirado", not done(), readout())
        page.click("[data-step='perstumtas']")
        page.click("[data-step='tolygus']")
        check("8b po prieštaraujančio pavyzdžio simDone atsirado", done(), readout())

        # 9. Iš naujo — spėjimas vėl prašomas
        page.click("#rz-reset")
        check("9a po „Iš naujo“ vėl prašoma spėti", "spėk" in readout().lower(), readout())
        check("9b po „Iš naujo“ juosta tuščia", motif_count() == 0)
        check("9c po „Iš naujo“ simDone išlieka (pažanga neatšaukiama)", done())

        # 10. Klaviatūra
        page.focus("[data-step='tolygus']")
        page.keyboard.press("ArrowRight")
        active = page.evaluate("() => document.activeElement?.dataset?.step")
        check("10 rodyklė perkelia fokusą tarp žingsnių", active == "perstumtas", str(active))

        # 11. Sąranka
        check("11a 0 konsolės klaidų", not errors, "; ".join(errors[:3]))
        overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        check("11b 0 horizontalios slinkties", overflow <= 1, f"perteklius {overflow}")

        browser.close()

    if httpd:
        httpd.shutdown()

    failed = [c for c in checks if not c["ok"]]
    if args.json:
        print(json.dumps({"checks": checks, "failed": len(failed)}, ensure_ascii=False, indent=1))
    else:
        for c in checks:
            print(("✔ " if c["ok"] else "✘ ") + c["name"] + (f" — {c['detail']}" if c["detail"] and not c["ok"] else ""))
        print(f"\n{len(checks) - len(failed)}/{len(checks)} patikrų, problemų {len(failed)}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
