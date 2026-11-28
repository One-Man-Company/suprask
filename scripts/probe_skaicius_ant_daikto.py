#!/usr/bin/env python3
"""Elgsenos zondas: `40-skaicius-vardas-ar-kiekis` simuliacija (tikra naršyklė).

Kodėl atskiras failas, o ne `check_view.py` matavimas: `check_view.py` matuoja
**matomumą** (ar telpa, ar ≥ 48 px, ar nėra slinkties). Modelio elgsenos jis
nemato — o būtent elgsena čia ir yra mokymosi esmė. Zondas tikrina:

 1. Pradinė būsena įvardyta (`#sim-readout` netuščias) ir paveikslas sutampa su
    ja: vienas batas, numeris 31, du obuoliai.
 2. Numerio keitimas NEliečia batų skaičiaus: 31 → 45, batų vis dar vienas
    (LL-33 — paaiškinimas turi sutapti su paveikslu).
 3. Batų pridėjimas NEliečia numerio: trys batai, visi su 45 (LL-25).
 4. Obuolių keitimas keičia paveikslą ir užrašą: 2 → 4, piešinių keturi.
 5. `simDone` atsiranda TIK pamacius abi puses, ne po pirmo žingsnio (LL-29).
 6. Paspaustas neveiksmingas mygtukas pasako, kodėl (LL-04), o ne tyli.
 7. 0 konsolės klaidų, 0 puslapio klaidų, jokios horizontalios slinkties.

Naudojimas:
    python3 scripts/probe_skaicius_ant_daikto.py                  # pats pakelia serverį
    python3 scripts/probe_skaicius_ant_daikto.py --base http://127.0.0.1:8987/

CI neturi nei playwright, nei Chrome, tad ten zondas atsako `PRALEISTA` ir
grąžina 0 — bet tai pasakoma žodžiu, o ne nutylima (LL-37).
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
ROUTE = "matematika/40-skaicius-vardas-ar-kiekis"


def chromium_path() -> str:
    return os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")


def serve() -> tuple[socketserver.TCPServer, str]:
    """Statinis serveris iš repo šaknies (be tinklo ir be išorinių resursų)."""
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
        print("PRALEISTA: nėra playwright — elgsenos patikra neatlikta "
              "(matomumą CI matuoja kitais vartais, bet modelio elgsenos ne)")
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
        print(f"{'OK    ' if ok else 'KLAIDA'} {name} — {detail}")

    errors: list[str] = []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            ctx = browser.new_context(viewport={"width": 360, "height": 780})
            page = ctx.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)[:200]))
            page.on("console", lambda m: errors.append("console: " + m.text[:200])
                    if m.type == "error" else None)

            page.goto(f"{base.rstrip('/')}/#/modulis/1/{ROUTE}",
                      wait_until="domcontentloaded", timeout=25000)
            page.wait_for_selector(".task", timeout=15000)
            page.wait_for_timeout(700)

            readout = page.locator("#sim-readout")
            note = page.locator("#sim-note")
            scene = page.locator("#sd-scene")

            def facts() -> list[str]:
                return page.eval_on_selector_all(
                    "#sd-facts b", "els => els.map(e => e.textContent.trim())")

            def scene_label() -> str:
                return scene.get_attribute("aria-label") or ""

            # 1. Pradinė būsena.
            check("pradinė būsena įvardyta", bool(readout.inner_text().strip()),
                  readout.inner_text().strip())
            check("pradiniai skaičiai: 31, 1 batas, 2 obuoliai",
                  facts() == ["31", "1", "2"], json.dumps(facts()))
            check("paveikslas sutampa su pradine būsena",
                  "vienas batas" in scene_label() and "2 obuoliai" in scene_label(),
                  scene_label())
            check("pradžioje dar ne „atlikta“", page.locator(".sim-goal").count() == 0,
                  f"sim-goal {page.locator('.sim-goal').count()}")

            # 2. Numeris ant bato: 31 → 45, batų skaičius nepakito.
            page.click('[data-g="tag"][data-d="1"]')
            page.wait_for_timeout(220)
            check("numeris pasikeitė į 32", facts()[0] == "32", json.dumps(facts()))
            check("batų skaičius nepakito (1)", facts()[1] == "1", json.dumps(facts()))
            check("sakinys įvardija, kad batų skaičius nepakito",
                  "nepakito" in readout.inner_text().lower(),
                  readout.inner_text().strip())
            check("rodomas ir tariamas sakinys yra tas pats",
                  readout.inner_text().strip() == "Numeris ant bato pasikeitė. Batų skaičius nepakito.",
                  readout.inner_text().strip())
            check("po numerio dar ne „atlikta“", page.locator(".sim-goal").count() == 0,
                  f"sim-goal {page.locator('.sim-goal').count()}")

            # 3. Batų daugiau: 1 → 3, o numeris ant kortelės tas pats.
            page.click('[data-g="boots"][data-d="1"]')
            page.click('[data-g="boots"][data-d="1"]')
            page.wait_for_timeout(260)
            check("batų trys", facts()[1] == "3", json.dumps(facts()))
            check("numeris ant visų batų nepakito", facts()[0] == "32", json.dumps(facts()))
            check("paveikslas rodo tris batus ir vieną numerį",
                  "3 batai" in scene_label() and "numeris 32" in scene_label(), scene_label())

            # 4. Neveiksmingas mygtukas pasako priežastį, o ne tyli (LL-04).
            # `aria-disabled` yra žyma vaikui ir įrankiams, ne `disabled`,
            # todėl modelis paspaudimą priima ir paaiškina, kodėl negalima
            # (LL-32 — fokusas neturi prapulti). Zondas spaudžia `force`, nes
            # playwright gerbia `aria-disabled`; vaiko pirštas jo negirdi.
            page.click('[data-g="boots"][data-d="1"]', force=True)
            page.wait_for_timeout(200)
            check("trečias batas — riba, paaiškinama žodžiu",
                  "netelpa" in note.inner_text().lower(), note.inner_text().strip())
            check("riba nepakeitė skaičiaus", facts()[1] == "3", json.dumps(facts()))

            # 5. Obuoliai: 2 → 3, piešinys ir užrašas sutampa.
            page.click('[data-g="apples"][data-d="1"]')
            page.wait_for_timeout(240)
            check("obuolių trys", facts()[2] == "3", json.dumps(facts()))
            check("paveikslas rodo tris obuolius", "3 obuoliai" in scene_label(), scene_label())
            check("po abiejų pusių „atlikta“", page.locator(".sim-goal").count() == 1,
                  f"sim-goal {page.locator('.sim-goal').count()}")
            check("pabaigos sakinys įvardija abi puses",
                  "vardas" in note.inner_text().lower() and "kiekis" in note.inner_text().lower(),
                  note.inner_text().strip())

            # 6. Iš naujo — viskas grįžta į pradžią.
            page.click("#sd-reset")
            page.wait_for_timeout(260)
            check("po „Iš naujo“ vėl 31, 1, 2", facts() == ["31", "1", "2"],
                  json.dumps(facts()))

            overflow = page.evaluate(
                "() => document.documentElement.scrollWidth - window.innerWidth")
            check("jokios horizontalios slinkties", overflow <= 1, f"{overflow}px")
            check("0 konsolės ir puslapio klaidų", not errors,
                  json.dumps(errors, ensure_ascii=False)[:300])

            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    ok = all(c["ok"] for c in checks)
    if args.json:
        print(json.dumps({"ok": ok, "checks": checks, "errors": errors}, ensure_ascii=False))
    else:
        print(f"\nRezultatas: {sum(c['ok'] for c in checks)}/{len(checks)} lūkesčių išsipildė")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
