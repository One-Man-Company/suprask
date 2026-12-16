#!/usr/bin/env python3
"""Elgsenos zondas: `kas-parasyta-tekste` „Iš naujo“ ir antras pilnas ciklas.

Kritika #120538: „Iš naujo“ (`#kpt-again`) turi atstatyti ir `reported`,
kitaip `announceDone()` antram ciklui grįžta tyliai ir baigties sakinys
„Peržiūrėjai visus klausimus ir visas korteles.“ dingsta (LL-17, LL-29).

Simuliacija `kas-parasyta-tekste` (`assets/js/sims/calba.js`, modulis
`19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p`).

CI neturi playwright ar Chrome: tada zondas atsako PRALEISTA ir grąžina 0.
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
ROUTE = "lietuviu-kalba/19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p"
DONE = "Peržiūrėjai visus klausimus ir visas korteles."


def chromium_path() -> str:
    return os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")


def serve():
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
        print("PRALEISTA: nėra playwright - zondas neatliktas")
        return 0

    chrome = chromium_path()
    if not pathlib.Path(chrome).exists():
        print(f"PRALEISTA: nėra naršyklės {chrome} - zondas neatliktas")
        return 0

    httpd = None
    base = args.base
    if not base:
        httpd, base = serve()

    checks = []
    errors = []

    def check(name, ok, detail=""):
        ok = bool(ok)
        checks.append({"name": name, "ok": ok, "detail": detail})
        print(f"{'OK  ' if ok else 'KLAIDA'} {name} - {detail}")

    def full_cycle(page, tag):
        """Vienas pilnas ciklas: spėjimas, visos kortelės, visi klausimai."""
        page.click('#kpt-guess [data-guess="notAll"]')
        page.wait_for_timeout(260)

        def q(qid):
            page.click(f'#kpt-ask [data-q="{qid}"]')
            page.wait_for_timeout(260)

        def card(cid):
            page.click(f'#kpt-cards [data-card="{cid}"]')
            page.wait_for_timeout(260)

        def line(word):
            page.evaluate(
                "(w) => { const b = [...document.querySelectorAll('#kpt-lines [data-line]')]"
                ".find((x) => x.textContent.toLowerCase().includes(w)); if (b) b.click(); }",
                word,
            )
            page.wait_for_timeout(260)

        # spalva ir vardas įdėta/išimta BE žymų: kortelės panaudotos, žymų
        # neatšaukia, tad `reconcile()` nekeičia `reported` ir nešvarina
        # bandymo (kontrolė matuoja būtent „Iš naujo“ atstatymą).
        card("spalva")
        card("spalva")
        card("vardas")
        card("vardas")

        # metai: atsakomas tik su savo kortele
        card("amzius")
        q("metai")
        line("septyneri")
        check(f"{tag} klausimas „metai“ pažymėtas su kortele",
              "✓" in page.locator('#kpt-ask [data-q="metai"]').inner_text(),
              page.locator('#kpt-ask [data-q="metai"]').inner_text())

        # vardas: be kortelės tekstas jo nesako
        q("vardas")
        page.click("#kpt-nothing")
        page.wait_for_timeout(260)
        check(f"{tag} klausimas „vardas“ pažymėtas „nesako“",
              "–" in page.locator('#kpt-ask [data-q="vardas"]').inner_text(),
              page.locator('#kpt-ask [data-q="vardas"]').inner_text())

        # kontrolinis klausimas su baziniu sakiniu
        q("kada")
        line("po pietų")

        # nosį atsako bazinis sakinys
        q("nosis")
        line("morkos")

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            ctx = browser.new_context(viewport={"width": 360, "height": 780})
            page = ctx.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)[:200]))
            page.on("console", lambda m: errors.append("console: " + m.text[:200]) if m.type == "error" else None)

            page.goto(f"{base.rstrip('/')}/#/modulis/1/{ROUTE}", wait_until="domcontentloaded", timeout=25000)
            page.wait_for_selector(".task", timeout=15000)
            page.wait_for_timeout(700)

            note = page.locator("#sim-note")

            # Pirmas pilnas ciklas.
            full_cycle(page, "T1")
            t1 = note.inner_text()
            check("T1 pirmas ciklas pasiekia baigties sakinį", DONE in t1, t1)

            # „Iš naujo“ atstato būseną.
            page.click("#kpt-again")
            page.wait_for_timeout(300)
            t2 = note.inner_text()
            check("T2 po „Iš naujo“ baigties sakinio nėra", DONE not in t2, t2)
            check("T2 po „Iš naujo“ vėl rodomas pradinis nurodymas",
                  "Pirma spėk" in t2, t2)
            check("T2 po „Iš naujo“ žymų nėra",
                  "✓" not in page.locator("#kpt-ask").inner_text(), page.locator("#kpt-ask").inner_text())

            # Antras pilnas ciklas tame pačiame tekste.
            full_cycle(page, "T3")
            t3 = note.inner_text()
            check("T3 antras ciklas vėl pasiekia baigties sakinį", DONE in t3, t3)

            overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            check("T4 nėra horizontalios slinkties", overflow <= 1, f"{overflow}px")
            check("T4 0 konsolės klaidų", not errors, json.dumps(errors, ensure_ascii=False)[:300])
            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    ok = all(c["ok"] for c in checks)
    if args.json:
        print(json.dumps({"ok": ok, "checks": checks, "errors": errors}, ensure_ascii=False))
    else:
        print(f"\nRezultatas: {sum(c['ok'] for c in checks)}/{len(checks)}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
