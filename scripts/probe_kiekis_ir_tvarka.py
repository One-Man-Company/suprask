#!/usr/bin/env python3
"""Elgsenos zondas: `41-kiekis-ir-skaitavimo-tvarka` simuliacija (tikra naršyklė).

Kodėl atskiras failas, o ne `check_view.py`: `check_view.py` matuoja matomumą
(ar telpa, ar ≥ 48 px, ar nėra slinkties). Modelio elgsena — būtent tai, ko
modulis moko — jam nematoma. Zondas tikrina:

  T1  Pradinė būsena: penki kamuoliukai, didysis tekstas netuščias.
  T2  Skaičiuojant iš kairės numeriai eina 1, 2, 3, 4, 5 (paskutinis — kiekis).
  T3  Antras to paties kamuoliuko palietimas numerio NEDUODA, o paaiškina
      (LL-04; kiekis nėra paspaudimų skaičius).
  T4  Palietimas ne iš eilės numerio neduoda ir pasako, kuris sekantis.
  T5  Spėjimas prieš pirmą suskaičiavimą atmetamas su paaiškinimu (LL-04).
  T6  Pasirinkus spėjimą, skaičiavimas prasideda nuo DEŠINĖS: pirmas paliestas
      kamuoliukas (dešinėje) gauna numerį 1, o paskutinis skaičius vėl 5.
  T7  Palyginimo sakinys atitinka vaiko spėjimą (ne vienas bendras „gerai“).
  T8  `simDone` lieka false po pirmo ir antro ėjimo, o pasidaro true tik po
      trečio (LL-29, LL-17).
  T9  Nuėmus vieną kamuoliuką eilėje lieka keturi ir trečias skaičiavimas duoda
      4, o ne 5 (kiekis seka daiktus).
  T10 0 konsolės klaidų, 0 puslapio klaidų, 0 horizontalios slinkties,
      siauriausias taikinys ≥ 48 px (360 px plote).

Naudojimas:
    python3 scripts/probe_kiekis_ir_tvarka.py                  # pats pakelia serverį
    python3 scripts/probe_kiekis_ir_tvarka.py --base http://127.0.0.1:8907/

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
ROUTE = "matematika/41-kiekis-ir-skaitavimo-tvarka"
MODULE_ID = "41-kiekis-ir-skaitavimo-tvarka"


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
        print("PRALEISTA: nėra playwright — modelio elgsenos patikra neatlikta "
              "(matomumą CI matuoja kitais vartais, bet elgsenos ne)")
        return 0

    chrome = chromium_path()
    if not pathlib.Path(chrome).exists():
        print(f"PRALEISTA: nėra naršyklės „{chrome}“ — modelio elgsenos patikra neatlikta")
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
            page.wait_for_selector("#kt-row button", timeout=15000)
            page.wait_for_timeout(500)

            readout = page.locator("#sim-readout")
            note = page.locator("#sim-note")

            def nums() -> list[str]:
                return page.eval_on_selector_all(
                    "#kt-row span", "els => els.map(e => e.textContent.trim())")

            def visible() -> int:
                return page.eval_on_selector_all(
                    "#kt-row > div",
                    "els => els.filter(e => e.style.display !== 'none').length")

            def marks() -> str:
                return page.locator("#kt-marks").inner_text().strip()

            def last() -> str:
                return page.locator("#kt-last").inner_text().strip()

            def sim_done() -> bool:
                return page.evaluate(
                    "id => { try { const raw = localStorage.getItem('suprask:progress:v1');"
                    " if (!raw) return false; const d = JSON.parse(raw);"
                    " return !!(d.modules && d.modules[id] && d.modules[id].simDone); }"
                    " catch (e) { return false; } }", MODULE_ID)

            ball = lambda i: page.locator(f"#kt-row button").nth(i)

            # T1
            check("T1 pradžioje penki kamuoliukai ir tekstas",
                  visible() == 5 and bool(readout.inner_text().strip()),
                  f"{visible()} kamuoliukai · „{readout.inner_text().strip()}“")

            # T5 (prieš pirmą ėjimą — spėjimas atmetamas)
            page.locator("[data-g='same']").click()
            page.wait_for_timeout(150)
            check("T5 spėjimas prieš skaičiavimą atmetamas žodžiu",
                  "suskaičiuok" in note.inner_text().lower() and marks() == "0",
                  f"„{note.inner_text().strip()}“ · žymės {marks()}")

            # T4 (ne iš eilės)
            ball(3).click()
            page.wait_for_timeout(150)
            check("T4 palietimas ne iš eilės numerio neduoda",
                  marks() == "0" and "iš eilės" in note.inner_text(),
                  f"„{note.inner_text().strip()}“ · žymės {marks()}")

            # T2 — skaičiuojama iš kairės, o tarp žingsnių tikrinamas antras palietimas
            ball(0).click()
            page.wait_for_timeout(120)
            ball(0).click()
            page.wait_for_timeout(150)
            check("T3 antras to paties kamuoliuko palietimas numerio neduoda",
                  "jau turi numerį" in note.inner_text() and marks() == "1" and nums()[0] == "1",
                  f"„{note.inner_text().strip()}“ · žymės {marks()}")

            for i in range(1, 5):
                ball(i).click()
                page.wait_for_timeout(120)
            check("T2 iš kairės numeriai 1–5, paskutinis — kiekis",
                  nums() == ["1", "2", "3", "4", "5"] and marks() == "5" and last() == "5",
                  f"{nums()} · žymės {marks()} · paskutinis {last()}")

            check("T8a simDone dar false po pirmo ėjimo", not sim_done(), f"simDone={sim_done()}")

            # T6 — spėjimas „mažiau“, skaičiavimas iš dešinės
            page.locator("[data-g='fewer']").click()
            page.wait_for_timeout(200)
            first_right = nums()
            ball(4).click()
            page.wait_for_timeout(150)
            after_first_right = nums()
            check("T6 skaičiavimas prasideda nuo dešinės (pirmas numeris dešinėje)",
                  first_right == ["", "", "", "", ""] and after_first_right[4] == "1",
                  f"po pirmo palietimo: {after_first_right}")

            for i in (3, 2, 1, 0):
                ball(i).click()
                page.wait_for_timeout(120)
            check("T6b iš dešinės paskutinis skaičius vėl 5",
                  last() == "5" and after_first_right[4] == "1" and nums()[0] == "5",
                  f"{nums()} · paskutinis {last()} · žymės {marks()}")

            # T7
            check("T7 palyginimas atitinka vaiko spėjimą",
                  "mažiau" in readout.inner_text().lower(),
                  f"„{readout.inner_text().strip()}“")

            check("T8b simDone dar false po antro ėjimo", not sim_done(), f"simDone={sim_done()}")

            # T9 — nuimti vieną
            page.locator("#kt-remove").click()
            page.wait_for_timeout(200)
            check("T9a nuėmus vieną eilėje lieka keturi", visible() == 4, f"{visible()} kamuoliukai")
            check("T9a2 didysis tekstas sako, kas įvyko, o ne kartoja įvykdytą nurodymą",
                  "nebėra" in readout.inner_text().lower(),
                  f"„{readout.inner_text().strip()}“")

            # T9b — trečias skaičiavimas: pirma nuo DEŠINĖS (kryptis išlieka)
            for i in (3, 2, 1, 0):
                ball(i).click()
                page.wait_for_timeout(120)
            check("T9b trečias skaičiavimas duoda 4, ne 5",
                  last() == "4" and marks() == "4",
                  f"paskutinis {last()} · žymės {marks()}")

            check("T8c simDone true po trečio ėjimo", sim_done(), f"simDone={sim_done()}")

            # T10 — matomumas ir taikiniai
            geo = page.evaluate("""() => {
              const btns = [...document.querySelectorAll('#kt-row button, #sim-controls button')]
                .filter(b => b.getBoundingClientRect().height > 0);
              const hs = btns.map(b => Math.round(b.getBoundingClientRect().height));
              return {minH: Math.min(...hs), n: btns.length,
                      docOver: document.documentElement.scrollWidth - document.documentElement.clientWidth};
            }""")
            check("T10 taikiniai ≥ 48 px ir nėra slinkties",
                  geo["minH"] >= 48 and geo["docOver"] == 0 and not errors,
                  f"min {geo['minH']} px · perteklius {geo['docOver']} px · klaidų {len(errors)}")

            # T12 — antras nuėmimas nekeičia eilės ir paaiškinamas
            before = visible()
            page.locator("#kt-remove").click()
            page.wait_for_timeout(150)
            check("T12 antras nuėmimas eilės nekeičia ir paaiškinamas",
                  visible() == before and bool(note.inner_text().strip()),
                  f"{visible()} kamuoliukai · „{note.inner_text().strip()}“")

            # T11 — „Iš naujo“ grąžina pilną eilę, o ne perpus
            page.locator("#kt-reset").click()
            page.wait_for_timeout(200)
            check("T11 „Iš naujo“ grąžina penkis kamuoliukus ir tuščias žymes",
                  visible() == 5 and marks() == "0",
                  f"{visible()} kamuoliukai · žymės {marks()}")

            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    failed = [c for c in checks if not c["ok"]]
    if args.json:
        print(json.dumps({"checks": checks, "failed": len(failed), "errors": errors},
                         ensure_ascii=False, indent=2))
    if errors:
        print(f"Konsolės klaidos ({len(errors)}): " + "; ".join(errors[:5]))
    print(f"\nRezultatas: {len(checks) - len(failed)} / {len(checks)} · "
          f"{'0 problemų' if not failed else str(len(failed)) + ' problemų'}")
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
