#!/usr/bin/env python3
"""Elgsenos zondas: `39-seka-pagal-taisykle` simuliacija (tikra naršyklė).

Kodėl atskiras failas: `check_view.py` matuoja **matomumą**, o šios pamokos
mokymosi esmė — elgsena, kurios joks esamas vartas nemato:

 1. Pradinė būsena: taisyklė rodoma (tris žetonai), trys grupės tuščios,
    `#sim-readout` netuščias, `.sim-goal` nėra.
 2. **Viena teisinga grupė dar nėra „atlikta“** — tai klaidinga nuostata,
    kurią modelis turi paneigti: sudėjus tris teisingus žetonus `simDone`
    neturi atsirasti, o antra grupė turi likti tuščia.
 3. Klaidingas žetonas antroje grupėje įvardijamas kaip „skiriasi“ ir
    `.sim-goal` vis dar nėra — taisyklė tikrinama kiekvienoje grupėje.
 4. Sudėjus visą teisingą seką `.sim-goal` atsiranda TIK dabar.
 5. „Nuimk“ grąžina būseną atgal, o „Iš naujo“ pradeda iš naujo.
 6. Savo taisyklė: trys vaiko žetonai pakartojami visose grupėse (modelis
    pratęsia vaiko sprendimą už jo paties parašyto galo).
 7. 0 konsolės klaidų, 0 horizontalios slinkties ties 360 px.

Naudojimas:
    .venv/bin/python scripts/probe_seka_pagal_taisykle.py
    .venv/bin/python scripts/probe_seka_pagal_taisykle.py --base http://127.0.0.1:8990/

CI neturi nei playwright, nei Chrome, tad ten zondas atsako `PRALEISTA`
ir grąžina 0 — bet tai pasakoma žodžiu, o ne nutylima (LL-37).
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
ROUTE = "matematika/39-seka-pagal-taisykle"
RULE = ["geltonas-apskritimas", "geltonas-apskritimas", "zalias-kvadratas"]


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
        print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")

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
            page.wait_for_selector("#st-groups", timeout=15000)
            page.wait_for_timeout(700)

            readout = page.locator("#sim-readout")
            note = page.locator("#sim-note")
            filled = lambda: page.eval_on_selector_all(
                "#st-groups [data-cell]", "els => els.filter(e => !e.style.borderStyle.includes('dashed')).length")

            check("pradinė būsena įvardyta", bool(readout.inner_text().strip()),
                  readout.inner_text().strip())
            check("taisyklė rodoma (3 žetonai)",
                  page.eval_on_selector_all("#st-rule svg", "els => els.length") == 3,
                  str(page.eval_on_selector_all("#st-rule svg", "els => els.length")))
            check("trys grupės", page.eval_on_selector_all(
                      "#st-groups [data-group][role='group']", "els => els.length") == 3,
                  str(page.eval_on_selector_all(
                      "#st-groups [data-group][role='group']", "els => els.length")))
            check("pradžioje nė vieno žetono grupėse", filled() == 0, str(filled()))
            check("pradžioje dar ne „atlikta“", page.locator(".sim-goal").count() == 0,
                  f"sim-goal {page.locator('.sim-goal').count()}")

            def put(key: str) -> None:
                page.click(f'[data-token="{key}"]')
                page.wait_for_timeout(90)

            # 1) PIRMA grupė teisinga — ir VIS TIEK ne „atlikta“.
            for k in RULE:
                put(k)
            check("pirma grupė sudėta (3 žetonai)", filled() == 3, str(filled()))
            check("viena teisinga grupė — DAR NE „atlikta“",
                  page.locator(".sim-goal").count() == 0,
                  f"sim-goal {page.locator('.sim-goal').count()}")
            check("antra grupė lieka tuščia",
                  page.eval_on_selector_all(
                      "#st-groups [data-group='1'] [data-cell]",
                      "els => els.filter(e => e.style.borderStyle.includes('dashed')).length") == 3,
                  "3 tuščios")
            check("paaiškinimas kviečia tęsti",
                  "kita grupė" in note.inner_text().lower() or "taisyklė ta pati" in note.inner_text().lower(),
                  note.inner_text().strip())

            # 2) Antroje grupėje klaidingas žetonas → įvardijama, ne „neteisingai“.
            put("melynas-trikampis")
            check("klaidingas žetonas įvardytas kaip skirtumas",
                  "skiriasi" in readout.inner_text().lower() or "skiriasi" in note.inner_text().lower(),
                  readout.inner_text().strip() + " | " + note.inner_text().strip())
            check("klaida grupės viduje — vis dar ne „atlikta“",
                  page.locator(".sim-goal").count() == 0,
                  f"sim-goal {page.locator('.sim-goal').count()}")

            # 3) Nuimk grąžina būseną atgal.
            page.click("#st-undo")
            page.wait_for_timeout(150)
            check("„Nuimk“ nuima paskutinį žetoną", filled() == 3, str(filled()))

            # 4) Sudedama visa teisinga seka → „atlikta“ TIK dabar.
            # Po „Nuimk“ jau stovi pirma grupė (3 žetonai), liko dvi grupės.
            for k in RULE:
                put(k)
            for k in RULE:
                put(k)
            check("visa seka sudėta (9 žetonai)", filled() == 9, str(filled()))
            check("„atlikta“ atsiranda tik sudėjus visą seką",
                  page.locator(".sim-goal").count() == 1,
                  f"sim-goal {page.locator('.sim-goal').count()}")
            check("grįžtamasis ryšys įvardija kiekvieną grupę",
                  "kiekvienoje grupėje" in (readout.inner_text() + note.inner_text()).lower(),
                  readout.inner_text().strip())

            # 5) Savo taisyklė: vaiko trys žetonai pakartojami visose grupėse.
            own = page.locator("#st-own")
            check("savo taisyklės mygtukas atsirado", own.count() == 1, str(own.count()))
            if own.count():
                own.click()
                page.wait_for_timeout(200)
                check("savo taisyklė pradeda tuščia", filled() == 0, str(filled()))
                mine = ["melynas-trikampis", "zalias-kvadratas", "melynas-trikampis"]
                for k in mine:
                    put(k)
                shown = page.eval_on_selector_all(
                    "#st-groups [data-group='2'] [data-cell]",
                    "els => els.map(e => (e.querySelector('[role=img]') || {}).getAttribute"
                    " && e.querySelector('[role=img]').getAttribute('aria-label') || '')")
                check("modelis pratęsia tavo taisyklę trečioje grupėje",
                      any("mėlynas trikampis" in (s or "").lower() for s in shown),
                      json.dumps(shown, ensure_ascii=False)[:200])
                check("savo taisyklė — „atlikta“ neatsiranda dar kartą žymima",
                      page.locator(".sim-goal").count() == 1,
                      f"sim-goal {page.locator('.sim-goal').count()}")

            # 6) Iš naujo — pradinė būsena.
            page.click("#st-reset")
            page.wait_for_timeout(200)
            check("„Iš naujo“ išvalo grupes", filled() == 0, str(filled()))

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
