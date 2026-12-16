#!/usr/bin/env python3
"""Elgsenos zondas: dumai-ir-isejimas ir antras bandymas po "Iš naujo".

Kritika #120537: "Iš naujo" turi atstatyti ir routesSeen, levelsSeen,
reported, kitaip antras ciklas praranda grįžtamąjį ryšį (LL-280).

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
ROUTE = "pasaulio-pazinimas/19-dumai-ir-isejimas"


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

    def check(name, ok, detail=""):
        ok = bool(ok)
        checks.append({"name": name, "ok": ok, "detail": detail})
        print(f"{'OK  ' if ok else 'KLAIDA'} {name} - {detail}")

    errors = []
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

            readout = page.locator("#sim-readout")
            note = page.locator("#sim-note")

            def say():
                return (readout.inner_text() + " " + note.inner_text()).lower()

            def click(sel):
                page.click(sel)
                page.wait_for_timeout(260)

            # Pirmas pilnas ciklas.
            click('[data-level="2"]')
            click('[data-route="durys"]')
            check("T1 dar ne pabaiga", "pasakyk, kodėl" not in say(), say())
            click('[data-route="spinta"]')
            check("T1 abu keliai, vienas kiekis - patarimas",
                  "padidink dūmus" in say() and "pasakyk, kodėl" not in say(), say())
            click('[data-level="3"]')
            check("T1 antras kiekis - baigtis", "pasakyk, kodėl" in say(), say())

            # "Iš naujo" atstato viska.
            click("#dm-reset")
            check("T2 po is naujo baigties nera", "pasakyk, kodėl" not in say(), say())
            check("T2 kelias lauk", "kelias lauk" in page.locator("#dm-way").inner_text().lower(),
                  page.locator("#dm-way").inner_text())

            # Antras pilnas ciklas.
            click('[data-level="0"]')
            click('[data-route="durys"]')
            check("T3 antras ciklas dar ne pabaiga", "pasakyk, kodėl" not in say(), say())
            click('[data-route="spinta"]')
            check("T3 po reset vel patarimas", "padidink dūmus" in say(), say())
            click('[data-level="1"]')
            check("T3 antras ciklas vel baigtis", "pasakyk, kodėl" in say(), say())

            overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            check("T4 nera horizontalios slinkties", overflow <= 1, f"{overflow}px")
            check("T4 0 konsoles klaidu", not errors, json.dumps(errors, ensure_ascii=False)[:300])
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
