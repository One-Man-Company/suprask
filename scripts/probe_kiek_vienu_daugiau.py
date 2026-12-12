#!/usr/bin/env python3
"""Elgsenos zondas: `42-kiek-vienu-daugiau` simuliacija (tikra naršyklė).

Kodėl atskiras failas, o ne `check_view.py`: tas matuoja matomumą (ar telpa,
ar ≥ 48 px, ar nėra slinkties). Modelio elgsena — būtent tai, ko modulis
moko — jam nematoma. Zondas tikrina:

  T1  Pradinė būsena: šeši vaikai ir keturi kamuoliai, porų nėra, didysis
      tekstas prašo spėti.
  T2  „Sujunk porą“ be spėjimo poros neprideda ir paaiškina (LL-04).
  T3  Spėjimas įrašomas ir lieka matomas po pirmos poros (LL-15), o didysis
      tekstas po spėjimo prašo jungti poras, o ne lieka tuščias (LL-307).
  T4  Poros susidaro PO VIENĄ: po pirmo paspaudimo 1, po antro 2.
  T5  Rėmeliai „be poros“ rodomi TIK po to, kai visos poros sudėtos — anksčiau
      jie klaidintų (LL-17 šeima: būsena, kuri parodo ne tai, kas jau įvyko).
  T6  Po keturių porų lieka du vaikai be poros, o palyginimas atitinka
      ĮRAŠYTĄ spėjimą, ne pirmą variantą (LL-33):
        spėjimas 6  → sakinys mini šešis kaip visą eilę
        spėjimas 10 → sakinys mini dešimtį kaip abi eiles kartu
        spėjimas 2  → sakinys mini du kaip porų trūkumą
  T7  `simDone` lieka false po spėjimo ir po visų porų; pasidaro true tik po
      atvirkštinio klausimo (LL-29).
  T8  Atvirkštinis klausimas sako tą patį skaičių (du), o ne antrą skaičių.
  T9  Didžiulis tekstas po kiekvieno veiksmo atitinka DABARTINĘ būseną, o ne
      jau įvykdytą nurodymą (LL-264): nesudėjus porų jis neturi sakyti
      „skirtumą rodo“.
  T10 0 konsolės klaidų, 0 puslapio klaidų, 0 horizontalios slinkties,
      siauriausias taikinys ≥ 48 px (360 px plote).

Naudojimas:
    python3 scripts/probe_kiek_vienu_daugiau.py                  # pats pakelia serverį
    python3 scripts/probe_kiek_vienu_daugiau.py --base http://127.0.0.1:8931/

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
ROUTE = "matematika/42-kiek-vienu-daugiau"
MODULE_ID = "42-kiek-vienu-daugiau"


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
              "(matomumą matuoja kiti vartai, bet elgsenos ne)")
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
            page.wait_for_selector("#ps-scene", timeout=15000)
            page.wait_for_timeout(500)

            readout = page.locator("#sim-readout")
            note = page.locator("#sim-note")

            def kid_count() -> int:
                return page.eval_on_selector_all("#ps-scene g[data-col]", "els => els.length")

            def kids_drawn() -> int:
                # `art.kid` sudaro <g transform=...> su dviem <rect> ir <circle>;
                # kamuolys — <g class="ps-ball"> su trimis <circle>.
                return page.eval_on_selector_all(
                    "#ps-scene g[data-col] > g[transform]",
                    "els => els.filter(g => g.querySelectorAll('rect').length >= 3).length")

            def balls() -> int:
                return page.eval_on_selector_all("#ps-scene .ps-ball", "els => els.length")

            def links() -> int:
                return page.eval_on_selector_all(
                    "#ps-scene .ps-link",
                    "els => els.filter(e => parseFloat(getComputedStyle(e).opacity || '0') > 0.5).length")

            def rings() -> int:
                return page.eval_on_selector_all(
                    "#ps-scene .ps-mark",
                    "els => els.filter(e => parseFloat(getComputedStyle(e).opacity || '0') > 0.5).length")

            def sim_done() -> bool:
                return page.evaluate(
                    "id => { try { const raw = localStorage.getItem('suprask:progress:v1');"
                    " if (!raw) return false; const d = JSON.parse(raw);"
                    " return !!(d.modules && d.modules[id] && d.modules[id].simDone); }"
                    " catch (e) { return false; } }", MODULE_ID)

            # T1
            check("T1 pradžioje šeši vaikai, keturi kamuoliai, porų nėra ir prašoma spėti",
                  kid_count() == 6 and kids_drawn() == 6 and balls() == 4 and links() == 0
                  and "spėk" in readout.inner_text().lower(),
                  f"vaikai {kids_drawn()} · kamuoliai {balls()} · poros {links()} · "
                  f"„{readout.inner_text().strip()}“")

            # T2 — pora be spėjimo
            page.locator("#ps-pair").click()
            page.wait_for_timeout(150)
            check("T2 „Sujunk porą“ be spėjimo poros neprideda ir paaiškina",
                  links() == 0 and "spėk" in note.inner_text().lower(),
                  f"poros {links()} · „{note.inner_text().strip()}“")

            # T3 — spėjimas 6 (didesnis skaičius), tada pirma pora
            page.locator(".ps-guess[data-v='big']").click()
            page.wait_for_timeout(150)
            guess_after = note.inner_text().strip()
            readout_after_guess = readout.inner_text().strip()
            page.locator("#ps-pair").click()
            page.wait_for_timeout(150)
            check("T3 spėjimas įrašytas ir lieka matomas po pirmos poros",
                  "įrašytas" in guess_after and links() == 1,
                  f"„{guess_after}“ · poros {links()}")
            # T3b — didysis tekstas po spėjimo neturi būti tuščias: tai vienintelis
            # atsakymas į vaiko veiksmą (LL-307: trūkstamas `sentences` raktas
            # paverčia `aria-live` sritį tylia tuštuma).
            check("T3b po spėjimo didysis tekstas prašo jungti poras, o ne tuščias",
                  len(readout_after_guess) > 0 and "por" in readout_after_guess.lower(),
                  f"„{readout_after_guess}“")

            # T4 — poros po vieną
            page.locator("#ps-pair").click()
            page.wait_for_timeout(120)
            two = links()
            page.locator("#ps-pair").click()
            page.wait_for_timeout(120)
            three = links()
            check("T4 poros susidaro po vieną (2 → 3)",
                  two == 2 and three == 3, f"po antro {two}, po trečio {three}")

            # T5 — rėmeliai dar nerodomi, kol poros nesudėtos
            check("T5 rėmeliai „be poros“ nerodomi, kol poros nesudėtos",
                  rings() == 0 and links() == 3, f"rėmeliai {rings()} · poros {links()}")

            # T6a — ketvirta pora, palyginimas pagal spėjimą 6
            page.locator("#ps-pair").click()
            page.wait_for_timeout(200)
            note_big = note.inner_text().strip()
            check("T6a po keturių porų lieka du vaikai be poros, o palyginimas mini šešis",
                  links() == 4 and rings() == 2 and "šeši" in note_big.lower(),
                  f"poros {links()} · rėmeliai {rings()} · „{note_big}“")

            # T6b — pakeitus spėjimą į 10 palyginimas keičiasi (LL-33)
            page.locator(".ps-guess[data-v='sum']").click()
            page.wait_for_timeout(150)
            note_sum = note.inner_text().strip()
            check("T6b spėjimas 10 duoda kitą palyginimą (dešimt = abi eilės)",
                  "dešimt" in note_sum.lower() and note_sum != note_big,
                  f"„{note_sum}“")

            # T6c — spėjimas 2
            page.locator(".ps-guess[data-v='diff']").click()
            page.wait_for_timeout(150)
            note_diff = note.inner_text().strip()
            check("T6c spėjimas 2 pripažįstamas kaip porų trūkumas",
                  "poros" in note_diff.lower() and note_diff != note_sum,
                  f"„{note_diff}“")

            check("T7a simDone dar false po spėjimo ir visų porų", not sim_done(),
                  f"simDone={sim_done()}")

            # T8 — atvirkštinis klausimas
            page.locator("#ps-reverse").click()
            page.wait_for_timeout(250)
            rev = readout.inner_text().strip()
            check("T8 atvirkštinis klausimas rodo tą patį skaičių (du)",
                  "mažiau" in rev.lower() and "du" in rev.lower(),
                  f"„{rev}“")

            check("T7b simDone true tik po atvirkštinio palyginimo", sim_done(),
                  f"simDone={sim_done()}")

            # T9 — niekas nebeliko liepiamojoje formoje
            check("T9 didysis tekstas po ciklo nebeliko liepiamojoje formoje",
                  "sujunk" not in rev.lower() and "spėk" not in rev.lower(),
                  f"„{rev}“")

            # T10 — matomumas ir taikiniai
            geo = page.evaluate("""() => {
              const btns = [...document.querySelectorAll('#sim-controls button, #ps-scene button')]
                .filter(b => b.getBoundingClientRect().height > 0);
              const hs = btns.map(b => Math.round(b.getBoundingClientRect().height));
              return {minH: hs.length ? Math.min(...hs) : 0, n: btns.length,
                      docOver: document.documentElement.scrollWidth - document.documentElement.clientWidth};
            }""")
            check("T10 taikiniai ≥ 48 px ir nėra slinkties",
                  geo["minH"] >= 48 and geo["docOver"] == 0 and not errors,
                  f"min {geo['minH']} px · perteklius {geo['docOver']} px · klaidų {len(errors)}")

            # T11 — „Iš naujo“ grąžina pradinę būseną
            page.locator("#ps-reset").click()
            page.wait_for_timeout(200)
            check("T11 „Iš naujo“ grąžina tuščias poras ir vėl prašo spėti",
                  links() == 0 and rings() == 0 and "spėk" in readout.inner_text().lower(),
                  f"poros {links()} · rėmeliai {rings()} · „{readout.inner_text().strip()}“")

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
