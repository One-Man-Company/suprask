#!/usr/bin/env python3
"""Elgsenos zondas: `raide-is-daliu` „Iš naujo“ ir antras pilnas ciklas.

Kritika #120539: „Iš naujo“ (`#lr-reset`) turi atstatyti ir `seen`,
`withDeco`, `withoutDeco`, `compareAsked` bei `reported`, kitaip antras
ciklas nebesulaukia nei palyginimo užuominos (`hint-palygink`), nei
išvados sakinio „Dalys keičia raidę. Puošyba nekeičia.“ (LL-17, LL-280).

Simuliacija `raide-is-daliu` (`assets/js/sims/daile.js`, modulis
`02-erdvines-raides`).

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
ROUTE = "daile/02-erdvines-raides"
HINT = "Dabar papuošk raidę"
DONE = "Dalys keičia raidę. Puošyba nekeičia."
START = "Sudėk raidę iš dalių."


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

    def full_cycle(page, note, readout, tag):
        """Vienas pilnas ciklas: I -> P (užuomina) -> taškeliai (išvada)."""
        page.click('[data-part="lazdele"]')
        page.wait_for_timeout(260)
        check(f"{tag} po lazdelės skaitoma raidė I",
              "raidė I" in readout.inner_text(), readout.inner_text())
        page.click('[data-part="kilpa"]')
        page.wait_for_timeout(260)
        r2 = readout.inner_text()
        n2 = note.inner_text()
        check(f"{tag} dvi raidės be puošybos → užuomina „{HINT}“",
              HINT in n2, n2)
        check(f"{tag} po kilpos skaitoma raidė P", "raidė P" in r2, r2)
        page.click('[data-deco="taskai"]')
        page.wait_for_timeout(260)
        n3 = note.inner_text()
        check(f"{tag} palyginus tą patį su puošyba → išvada „{DONE}“",
              DONE in n3, n3)

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            ctx = browser.new_context(viewport={"width": 360, "height": 780})
            page = ctx.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)[:200]))
            page.on("console", lambda m: errors.append("console: " + m.text[:200]) if m.type == "error" else None)

            page.goto(f"{base.rstrip('/')}/#/modulis/1/{ROUTE}", wait_until="domcontentloaded", timeout=25000)
            page.wait_for_selector("#lr-reset", timeout=15000)
            page.wait_for_timeout(700)

            note = page.locator("#sim-note")
            readout = page.locator("#sim-readout")

            # Pirmas pilnas ciklas.
            full_cycle(page, note, readout, "T1")

            # „Iš naujo“ atstato visą ciklą.
            page.click("#lr-reset")
            page.wait_for_timeout(300)
            r2 = readout.inner_text()
            n2 = note.inner_text()
            check("T2 po „Iš naujo“ išvados nėra", DONE not in n2, n2)
            check("T2 po „Iš naujo“ užuominos nėra", HINT not in n2, n2)
            check("T2 po „Iš naujo“ vėl rodomas pradinis nurodymas",
                  START in r2, r2)

            # Antras pilnas ciklas tame pačiame modulyje.
            full_cycle(page, note, readout, "T3")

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
