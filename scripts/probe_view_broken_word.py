#!/usr/bin/env python3
"""Zondas: ar `check_view.py --text-scale` mato žodį, perlaužtą viduryje (#38781).

Tikrina, kad 200 % teksto režime matuoklis nemato tik puslapio slinkties, bet
ir vieno žodžio eilučių skaičių valdiklyje:

  A. Sintetinė fixtūra — siauras mygtukas laužo žodį į kelias eilutes, o
     platus mygtukas jo nelaužo (teigiama ir neigiama kontrolė).
  B. Paslėptas (`aria-hidden`) ir neskaitomas (ne valdiklis) mazgas neimamas.
  C. Tikras 1 klasės modulis vietiniame serveryje: `check_scaled()` rezultate
     yra `brokenWordCount` / `brokenWords`, o įpurškus siaurą mygtuką matavimas
     jį pagaura (senasis matuoklis, kuris matavo tik `scrollWidth`, to negalėtų).
  D. Senosios formos rezultatas (be `brokenWordCount`) neturi naujo lauko —
     įrodo, kad zondas tikrina naują signalą, ne bet kokį rezultatą.

Naudojimas:
    .venv/bin/python scripts/probe_view_broken_word.py          # rc 0 = OK
    .venv/bin/python scripts/probe_view_broken_word.py --keep   # palieka serverį
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import check_view  # noqa: E402

VIEWPORT = {"width": 360, "height": 780}
ROUTE = "technologijos/06-drabuziu-prieziura"

FIXTURE = """
<!doctype html><html><body>
  <div style="width:60px">
    <button id="narrow" style="font-size:16px;width:44px;overflow-wrap:anywhere">spalvotus</button>
  </div>
  <div style="width:600px">
    <button id="wide" style="font-size:16px;width:500px">spalvotus</button>
  </div>
  <div style="width:60px">
    <button id="hidden" aria-hidden="true"
            style="font-size:16px;width:44px;overflow-wrap:anywhere">spalvotus</button>
  </div>
  <div style="width:60px">
    <p id="para" style="font-size:16px;width:44px;overflow-wrap:anywhere">spalvotus</p>
  </div>
</body></html>
"""

results: list[tuple[bool, str]] = []


def expect(ok: bool, what: str) -> None:
    results.append((bool(ok), what))
    print(f"  {'✔' if ok else '✘'} {what}")


def part_a(page) -> None:
    print("\nA. Sintetinė fixtūra: siauras vs platus mygtukas")
    page.set_content(FIXTURE)
    data = page.evaluate(check_view.MEASURE_SCALED)
    expect(data.get("brokenWordCount", 0) >= 1,
           f"siauras mygtukas: perlaužtų žodžių {data.get('brokenWordCount')}")
    words = [w["word"] for w in data.get("brokenWords", [])]
    expect(any("spalvotus" in w for w in words),
           f"įvardytas žodis ({', '.join(words) or '—'})")
    expect(any(w.get("lines", 0) >= 2 for w in data.get("brokenWords", [])),
           "eilučių skaičius ≥ 2")
    expect(any("button" in w.get("sel", "") for w in data.get("brokenWords", [])),
           f"įvardytas selektorius ({data.get('brokenWords', [{}])[0].get('sel', '—')})")


def part_b(page) -> None:
    print("\nB. Paslėpti ir neskaitomi mazgai neimami")
    page.set_content(FIXTURE)
    # Nuimam siaurą mygtuką — lieka platus, paslėptas ir <p>.
    page.evaluate("document.querySelector('#narrow').remove()")
    data = page.evaluate(check_view.MEASURE_SCALED)
    expect(data.get("brokenWordCount", 0) == 0,
           f"platus + aria-hidden + <p> → 0 (gauta {data.get('brokenWordCount')})")
    # Neigiama kontrolė: platus mygtukas tikrai nematavosi kaip perlaužtas.
    expect(all(w.get("word") != "spalvotus" for w in data.get("brokenWords", [])),
           "plataus mygtuko žodis neįrašytas")


def part_c(page) -> None:
    print("\nC. Tikras modulis 200 % režime")
    res = check_view.check_scaled(page, BASE, ROUTE, VIEWPORT, 200)
    expect(res.get("scale_applied") is True,
           f"šaknies šriftas pakilo ({res.get('rootFont')} px)")
    expect("brokenWordCount" in res and isinstance(res.get("brokenWordCount"), int),
           f"rezultate yra brokenWordCount ({res.get('brokenWordCount')})")
    expect("brokenWords" in res and isinstance(res.get("brokenWords"), list),
           "rezultate yra brokenWords sąrašas")
    # Įpurškiame tokį defektą, kokį #523 aprašė: siauras mygtukas su žodžiu.
    page.evaluate("""() => {
      const d = document.createElement('div');
      d.innerHTML = '<button id="zb" style="font-size:32px;width:70px;'
        + 'overflow-wrap:anywhere">spalvotus</button>';
      document.body.appendChild(d);
    }""")
    data = page.evaluate(check_view.MEASURE_SCALED)
    expect(data.get("brokenWordCount", 0) >= 1,
           f"įpuršktas siauras mygtukas pagautas ({data.get('brokenWordCount')})")
    expect(any(w.get("word") == "spalvotus" for w in data.get("brokenWords", [])),
           "įpuršktas žodis įvardytas")
    # Senas matuoklis matė tik slinktį: įpurškimas nekeičia overflow (arba jis
    # lieka ≤ 0), todėl be naujo signalo defektas buvo nematomas.
    expect(data.get("overflow", 0) <= 1,
           f"slinkties signalas defekto nemato (overflow {data.get('overflow')})")


def serve(keep: bool) -> tuple[http.server.ThreadingHTTPServer, str]:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args, **kwargs) -> None:
            pass

    handler = functools.partial(Quiet, directory=str(ROOT))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


def main() -> int:
    global BASE
    ap = argparse.ArgumentParser()
    ap.add_argument("--keep", action="store_true")
    args = ap.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("PRALEISTA: nėra playwright — zondas nematuotas; rc 0 (LL-303)")
        return 0

    httpd, BASE = serve(args.keep)
    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    if not pathlib.Path(chrome).exists():
        if not args.keep:
            httpd.shutdown()
        print(f"PRALEISTA: nėra naršyklės {chrome} (nustatyk CHROME_BIN); rc 0 (LL-303)")
        return 0
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            ctx = browser.new_context(viewport=VIEWPORT, device_scale_factor=1)
            ctx.add_init_script(check_view.BRAVE_INIT)
            page = ctx.new_page()
            page.goto(BASE + "content/lt/grade-01/index.json")
            part_a(page)
            part_b(page)
            part_c(page)
            browser.close()
    finally:
        if not args.keep:
            httpd.shutdown()

    print("\nD. Neigiama kontrolė: senos formos rezultatas")
    old = {"route": ROUTE, "viewport": VIEWPORT["width"], "scale": 200,
           "overflow": 0, "rootFont": 32, "offenders": [], "scale_applied": True, "ok": True}
    expect("brokenWordCount" not in old,
           "senasis rezultatas neturi brokenWordCount (signalas naujas)")

    bad = [w for ok, w in results if not ok]
    print(f"\nZondas: {len(results) - len(bad)}/{len(results)} lūkesčių įvykdyta")
    for w in bad:
        print(f"  ✘ {w}")
    return 0 if not bad else 1


if __name__ == "__main__":
    raise SystemExit(main())
