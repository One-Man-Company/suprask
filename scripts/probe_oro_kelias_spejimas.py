#!/usr/bin/env python3
"""Elgsenos zondas: `07-balsiai-ir-priebalsiai` oro būsena (tikra naršyklė).

`check_view.py` matuoja matomumą, `probe_oro_kelias.py` — duomenų sutarimą.
Nė vienas nepasako, ką vaikas **išgirsta** paspaudęs „Tark ir pūsk“. Būtent
ten buvo defektas (#64266): `m` ir `s` tęsiasi, o simuliacija visiems
„kliūties“ garsams tardavo „Oras sustojo“ (LL-238).

Zondas tikrina tris būsenas toje pačioje scenoje:

  A. `m` (lūpos, oras pro nosį) → tekstas po keliu sako „ėjo toliau“, o ne
     „sustojo“, ir `<audio>` įrašas yra būtent `sentences.around`.
  B. `k` (liežuvis) → „sustojo“, įrašas — `sentences.blocked`.
  C. `a` (laisvas kelias) → „ėjo iki galo“, įrašas — `sentences.free`.
  D. Po trijų bandymų dar nėra „atlikta“ (pažanga žymima tik sudėjus visas
     plyteles, LL-29).

Naudojimas:
    .venv/bin/python scripts/probe_oro_kelias_spejimas.py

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
MODULE = ROOT / "content/lt/grade-01/lietuviu-kalba/07-balsiai-ir-priebalsiai.json"
ROUTE = "lietuviu-kalba/07-balsiai-ir-priebalsiai"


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
    args = ap.parse_args()

    cfg = (json.loads(MODULE.read_text(encoding="utf-8")).get("sim") or {}).get("config") or {}
    sentences = cfg.get("sentences") or {}
    sounds = {s["sound"]: s for s in (cfg.get("sounds") or []) if isinstance(s, dict)}
    order = [s["sound"] for s in (cfg.get("sounds") or []) if isinstance(s, dict)]

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("PRALEISTA: nėra playwright — elgsenos patikra neatlikta")
        return 0
    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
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
            ctx = browser.new_context(viewport={"width": 360, "height": 800})
            page = ctx.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)[:200]))
            page.on("console", lambda m: errors.append("console: " + m.text[:200])
                    if m.type == "error" else None)
            page.goto(f"{base.rstrip('/')}/#/modulis/1/{ROUTE}",
                      wait_until="domcontentloaded", timeout=25000)
            page.wait_for_selector("#ok-tiles button", timeout=15000)
            page.wait_for_timeout(300)

            def pick(sound: str) -> None:
                idx = order.index(sound)
                page.click(f"#ok-tiles button:nth-child({idx + 1})")
                page.wait_for_timeout(120)

            def blow() -> None:
                page.click("#ok-blow")
                page.wait_for_timeout(1600)

            def under() -> str:
                return page.locator("#ok-under").inner_text().strip()

            # Kurį įrašą simuliacija tikrai paleido. `speech.js` įrašą parsiunčia
            # kaip blob, tad tinklo užklausa yra vienintelis tiesus įrodymas —
            # tekstas DOM'e gali sutarti su config, o balsas vis tiek tardyti
            # „Oras sustojo“. Todėl manifestas čia yra atvirkštinis žemėlapis
            # failas → tekstas.
            manifest = json.loads((ROOT / "assets/audio/lt/manifest.json").read_text(encoding="utf-8"))
            by_file: dict[str, str] = {}
            for text, entry in manifest.items():
                for variant in ("n", "s"):
                    rel = entry.get(variant)
                    if rel:
                        by_file[pathlib.PurePosixPath(rel).name] = text
            played: list[str] = []

            def on_request(req) -> None:
                if req.url.endswith(".mp3"):
                    played.append(pathlib.PurePosixPath(req.url.split("?")[0]).name)

            page.on("request", on_request)

            def last_played_text() -> str:
                for name in reversed(played):
                    if name in by_file:
                        return by_file[name]
                return ""

            check("pradžioje dar ne „atlikta“", page.evaluate("() => document.querySelectorAll('.sim-goal').length") == 0,
                  f"sim-goal {page.evaluate('() => document.querySelectorAll(\".sim-goal\").length')}")

            for sound, air in (("m", "around"), ("k", "blocked"), ("a", "free")):
                if sound not in sounds:
                    check(f"garsas „{sound}“ yra modelyje", False, "nėra sim.config.sounds")
                    continue
                if sounds[sound].get("air") != air:
                    check(f"„{sound}“ būsena modelyje = {air}", False,
                          f"config sako {sounds[sound].get('air')!r}")
                    continue
                pick(sound)
                blow()
                text = under()
                expected = {
                    "around": "toliau",
                    "blocked": "sustojo",
                    "free": "iki galo",
                }[air]
                wrong = {"around": "sustojo", "blocked": "toliau", "free": "sustojo"}[air]
                check(f"„{sound}“: tekstas po keliu — „{expected}“",
                      expected in text and wrong not in text, text)
                said = last_played_text()
                target_text = str(sentences.get("free" if air == "free" else air) or "").strip()
                check(f"„{sound}“: paleistas įrašas yra „sentences.{air}“",
                      bool(target_text) and said == target_text,
                      f"paleista {said!r} (laukta {target_text!r})")

            check("po trijų bandymų dar ne „atlikta“",
                  page.evaluate("() => document.querySelectorAll('.sim-goal').length") == 0,
                  f"sim-goal {page.evaluate('() => document.querySelectorAll(\".sim-goal\").length')}")

            overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            check("jokios horizontalios slinkties", overflow <= 1, f"{overflow}px")
            check("0 konsolės ir puslapio klaidų", not errors,
                  json.dumps(errors, ensure_ascii=False)[:300])

            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    ok = all(c["ok"] for c in checks)
    print(f"\nRezultatas: {sum(c['ok'] for c in checks)}/{len(checks)} lūkesčių išsipildė")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
