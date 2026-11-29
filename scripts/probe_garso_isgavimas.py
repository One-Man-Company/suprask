#!/usr/bin/env python3
"""Elgsenos zondas: `06-garso-isgavimas` simuliacija (tikra naršyklė).

Kodėl atskiras failas, o ne `check_view.py`: `check_view.py` matuoja matomumą
(ar telpa, ar ≥ 48 px, ar nėra slinkties). Modelio elgsena — būtent tai, ko
modulis moko — jam nematoma. Zondas tikrina:

  T1  Pradinė būsena: ekrane vienas daiktas (liniuotė), trys veiksmo
      mygtukai, visi `aria-disabled`, didysis tekstas netuščias.
  T2  Kol vaikas nepasakė spėjimo, veiksmas nevykdomas, bet PAAIŠKINAMA
      (LL-04 — užraktas niekada tylus), ir nieko neįrašoma į sąrašą.
  T3  Pasirinkus spėjimą, mygtukai atsirakina ir spėjimas pažymėtas
      (`aria-pressed`).
  T4  Po pirmo veiksmo `simDone` dar false (LL-29), o sąraše pasirodo BŪTENT
      to veiksmo eilutė.
  T5  Trys veiksmai iš to paties daikto: scena nekeičia liniuotės (tas pats
      `art.plank` kelias), keičiasi tik žymė.
  T6  `simDone` pasidaro true tik po trečio veiksmo (LL-29, LL-17).
  T7  Baigiamoji eilutė sako, kad daiktas tas pats, o garsas kitas — ir
      atitinka vaiko spėjimą.
  T8  „Iš naujo“ grąžina pradinę būseną: sąrašas tuščias, mygtukai vėl
      užrakinti, spėjimas nuimtas.
  T9  0 konsolės klaidų, 0 puslapio klaidų, 0 horizontalios slinkties,
      siauriausias taikinys ≥ 48 px (360 px plote).

Naudojimas:
    python3 scripts/probe_garso_isgavimas.py                  # pats pakelia serverį
    python3 scripts/probe_garso_isgavimas.py --base http://127.0.0.1:8907/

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
ROUTE = "muzika/06-garso-isgavimas"
MODULE_ID = "06-garso-isgavimas"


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
            page.wait_for_selector("#gi-scene svg", timeout=15000)
            page.wait_for_timeout(500)

            readout = page.locator("#sim-readout")
            note = page.locator("#sim-note")

            def rows() -> list[str]:
                return page.eval_on_selector_all(
                    "#gi-heard li span:last-child", "els => els.map(e => e.textContent.trim())")

            def locked() -> int:
                return page.eval_on_selector_all(
                    "#gi-actions button", "els => els.filter(e => e.getAttribute('aria-disabled') === 'true').length")

            def ruler() -> str:
                """Liniuotės korpusas — jis turi likti TAS PATS per visus veiksmus.

                Lyginamas `<rect>` (medinė lenta), o ne visas SVG turinys:
                veiksmo žymė sąmoningai keičiasi, o daiktas — ne. Jei
                lygintume visą SVG, T5 praeitų ir tada, kai daiktas
                perpiešiamas kitokiu.
                """
                return page.evaluate(
                    "() => { const r = document.querySelector('#gi-scene svg rect');"
                    " return r ? ['x','y','width','height'].map(a => r.getAttribute(a)).join(',') : ''; }")

            def sim_done() -> bool:
                return page.evaluate(
                    "id => { try { const raw = localStorage.getItem('suprask:progress:v1');"
                    " if (!raw) return false; const d = JSON.parse(raw);"
                    " return !!(d.modules && d.modules[id] && d.modules[id].simDone); }"
                    " catch (e) { return false; } }", MODULE_ID)

            def press(aid: str) -> None:
                """Paspaudžia ir tada, kai mygtukas `aria-disabled`.

                `aria-disabled` yra deklaracija, o ne `disabled`: vaikas jį
                tikrai gali paspausti (ir turi, kad išgirstų paaiškinimą,
                LL-04). Naršyklės automatika `click()` atsisako spausti tokį
                elementą, todėl spaudžiama tiesioginiu įvykiu — būtent taip,
                kaip tai daro pirštas.
                """
                page.eval_on_selector(f"#gi-actions [data-a='{aid}']",
                                      "el => el.dispatchEvent(new MouseEvent('click', {bubbles: true}))")

            # T1
            check("T1 pradžioje vienas daiktas ir trys užrakinti veiksmai",
                  len(rows()) == 3 and locked() == 3 and bool(readout.inner_text().strip()),
                  f"{len(rows())} eilutės · užrakinta {locked()} · „{readout.inner_text().strip()[:60]}“")

            # T2
            press("musti")
            page.wait_for_timeout(200)
            check("T2 veiksmas be spėjimo nevykdomas, bet paaiškinamas",
                  note.inner_text().strip() != "" and rows() == ["—", "—", "—"] and not sim_done(),
                  f"„{note.inner_text().strip()[:70]}“ · {rows()}")

            # T3
            page.locator("[data-g='other']").click()
            page.wait_for_timeout(200)
            pressed = page.eval_on_selector("[data-g='other']", "e => e.getAttribute('aria-pressed')")
            check("T3 pasirinkus spėjimą mygtukai atsirakina",
                  locked() == 0 and pressed == "true",
                  f"užrakinta {locked()} · aria-pressed={pressed}")

            # T4 + T5
            ruler_before = ruler()
            press("musti")
            page.wait_for_timeout(400)
            after_musti = rows()
            check("T4 po pirmo veiksmo simDone dar false, o eilutė pasirodė",
                  not sim_done() and after_musti[0] != "—" and after_musti[1] == "—",
                  f"simDone={sim_done()} · {after_musti}")

            press("braukti")
            page.wait_for_timeout(400)
            after_braukti = rows()
            ruler_after = ruler()
            check("T5 daiktas tas pats, keičiasi tik žymė",
                  ruler_before != "" and ruler_before == ruler_after and after_braukti[1] != "—",
                  f"liniuotė „{ruler_before}“ → „{ruler_after}“")

            check("T4b po dviejų veiksmų simDone dar false", not sim_done(), f"simDone={sim_done()}")

            # T6
            press("pusti")
            page.wait_for_timeout(600)
            all_rows = rows()
            check("T6 po trečio veiksmo simDone true ir visos trys eilutės pilnos",
                  sim_done() and all(r != "—" for r in all_rows),
                  f"simDone={sim_done()} · {all_rows}")

            # T7
            done_text = readout.inner_text().strip().lower()
            check("T7 baigiamoji eilutė sako, kad daiktas tas pats, o garsas kitas",
                  "tas pats" in done_text and "garsas" in done_text,
                  f"„{readout.inner_text().strip()[:80]}“")
            check("T7b palyginimas atitinka vaiko spėjimą („kitaip“)",
                  "teisingai" in note.inner_text().lower(),
                  f"„{note.inner_text().strip()[:80]}“")

            # T8
            page.locator("#gi-reset").click()
            page.wait_for_timeout(300)
            pressed_after = page.eval_on_selector_all("[data-g]", "els => els.map(e => e.getAttribute('aria-pressed'))")
            check("T8 „Iš naujo“ grąžina pradinę būseną",
                  rows() == ["—", "—", "—"] and locked() == 3 and set(pressed_after) == {"false"},
                  f"{rows()} · užrakinta {locked()} · {pressed_after}")

            # T9
            geo = page.evaluate("""() => {
              const btns = [...document.querySelectorAll('#sim-controls button')];
              const small = btns.map(b => Math.round(b.getBoundingClientRect().height))
                                .filter(h => h > 0 && h < 48);
              return {
                overflow: document.documentElement.scrollWidth - window.innerWidth,
                small,
                seen: btns.length,
              };
            }""")
            check("T9 0 konsolės klaidų, 0 slinkties, taikiniai ≥ 48 px",
                  not errors and geo["overflow"] <= 0 and not geo["small"] and geo["seen"] >= 4,
                  f"klaidos {len(errors)} · perteklius {geo['overflow']} px · "
                  f"taikinių {geo['seen']} · maži {geo['small']}")

            # T10 — išjungtas garsas. Modelis NEGALI teigti „išgirdai tris
            # skirtingus garsus“, jei nė vienas garsas nebuvo grotas
            # (LL-18 šeima: modelis tvirtina patirtį, kurios vaikas neturėjo),
            # ir negali žymėti pažangos. Atskira naršyklės sesija, kad
            # `localStorage` būtų švarus.
            ctx2 = browser.new_context(viewport={"width": 390, "height": 844})
            ctx2.add_init_script("try { localStorage.setItem('suprask:sound', 'off'); } catch (e) {}")
            page2 = ctx2.new_page()
            page2.on("pageerror", lambda e: errors.append("sound-off: " + str(e)[:160]))
            page2.goto(f"{base.rstrip('/')}/#/modulis/1/{ROUTE}",
                       wait_until="domcontentloaded", timeout=25000)
            page2.wait_for_selector("#gi-scene svg", timeout=15000)
            page2.wait_for_timeout(400)
            page2.locator("[data-g='other']").click()
            page2.wait_for_timeout(150)
            for aid in ("musti", "braukti", "pusti"):
                page2.eval_on_selector(f"#gi-actions [data-a='{aid}']",
                                       "el => el.dispatchEvent(new MouseEvent('click', {bubbles: true}))")
                page2.wait_for_timeout(250)
            off_readout = page2.locator("#sim-readout").inner_text().strip().lower()
            off_done = page2.evaluate(
                "id => { try { const raw = localStorage.getItem('suprask:progress:v1');"
                " if (!raw) return false; const d = JSON.parse(raw);"
                " return !!(d.modules && d.modules[id] && d.modules[id].simDone); }"
                " catch (e) { return false; } }", MODULE_ID)
            check("T10 išjungus garsą modelis nesako „išgirdai“ ir nežymi pažangos",
                  "išjungtas" in off_readout and not off_done,
                  f"„{page2.locator('#sim-readout').inner_text().strip()[:70]}“ · simDone={off_done}")
            ctx2.close()

            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    failed = [c for c in checks if not c["ok"]]
    if args.json:
        print(json.dumps({"checks": checks, "errors": errors}, ensure_ascii=False))
    print(f"\nRezultatas: {len(checks) - len(failed)}/{len(checks)} · klaidų {len(failed)}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
