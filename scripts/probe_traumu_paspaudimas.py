#!/usr/bin/env python3
"""Elgsenos zondas: paspaudimas ANIMACIJOS metu (LL-288 / #77706).

Kodėl atskiras failas, o ne `check_view.py`: vartai matuoja matomumą, o čia
tikrinama elgsena, kurios jie nemato — ar vaiko paspaudimas, padarytas per
700 ms ėjimą (`traumos-priezastis`) ar per 420 ms kritimą
(`traumos-apsauga`), yra ĮSKAITOMAS, ar tyliai praryjamas.

Iki 2026-12-01 abi simuliacijos prasidėdavo `if (animating || …) return`, o
kortelės animacijos metu likdavo `disabled = false`. Vaikas matė veikiantį
valdiklį, bakstelėjo antrą daiktą, o ekrane liko pirmasis (LL-04 atvirkštinė
pusė). Dabar animacija yra iliustracija, ne vartai: `snapWalk()` /
`snapFall()` paveikslą pasiveja ir rezultatas įrašomas.

Zondas matuoja TRUMPESNIU už animaciją intervalu (LL-288) — lėtas zondas
šio defekto nemato iš principo.

Naudojimas:
    .venv/bin/python scripts/probe_traumu_paspaudimas.py
    .venv/bin/python scripts/probe_traumu_paspaudimas.py --base http://127.0.0.1:8977/ --json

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
CAUSE_ROUTE = "pasaulio-pazinimas/25-traumu-prevencija"
GUARD_ROUTE = "pasaulio-pazinimas/38-traumu-prevencija"
SIM_SRC = ROOT / "assets/js/sims/pasaulis.js"

CAUSES = ["slapia", "kuprine", "tamsu", "nieko"]
GEARS = ["keliai", "blauzdos", "grindys", "nieko"]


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
    base = base.rstrip("/")

    checks: list[dict] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        checks.append({"name": name, "ok": bool(ok), "detail": detail})
        print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")

    def open_page(pw, route: str, reduce: bool = False, patch: str | None = None):
        browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 360, "height": 780},
                                  reduced_motion="reduce" if reduce else "no-preference")
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)[:200]))
        page.on("console", lambda m: errors.append("console: " + m.text[:200])
                if m.type == "error" else None)
        if patch is not None:
            body = patch
            page.route("**/assets/js/sims/pasaulis.js",
                       lambda route_: route_.fulfill(status=200, body=body,
                                                     content_type="application/javascript"))
        page.goto(f"{base}/#/modulis/1/{route}", wait_until="domcontentloaded", timeout=25000)
        page.wait_for_selector(".task", timeout=15000)
        page.wait_for_timeout(700)
        return browser, page

    def pressed(page, attr: str) -> list[str]:
        return page.eval_on_selector_all(
            f"button[{attr}]", "els => els.map(e => e.getAttribute('aria-pressed'))")

    def rows(page, table: str) -> list[str]:
        return page.eval_on_selector_all(
            f"#{table} li", "els => els.map(e => e.textContent.trim())")

    src = SIM_SRC.read_text(encoding="utf-8")
    cause_sent = json.loads(
        (ROOT / "content/lt/grade-01/pasaulio-pazinimas/25-traumu-prevencija.json")
        .read_text(encoding="utf-8"))["sim"]["config"]["sentences"]

    try:
        with sync_playwright() as pw:
            # ---------- 25 Traumu prevencija: ejimas (700 ms) ----------
            browser, page = open_page(pw, CAUSE_ROUTE)
            readout = page.locator("#sim-readout")

            start_text = readout.inner_text().strip()
            check("pradinė būsena įvardyta", bool(start_text), start_text)
            check("iš karto „atlikta“ nėra",
                  page.locator(".sim-goal").count() == 0,
                  f"sim-goal {page.locator('.sim-goal').count()}")

            # Pirmas ėjimas: kliūtis → spėjimas → ėjimas; per 700 ms judesį
            # bakstelima ANTRA kortelė. Ji privalo būti įskaityta.
            page.click('[data-cause="slapia"]')
            page.wait_for_timeout(60)
            page.click('[data-guess="yes"]')
            page.wait_for_timeout(60)
            page.click("#tp-walk")
            page.wait_for_timeout(120)          # animacija dar eina
            mid = readout.inner_text().strip()
            check("judesio metu rezultatas dar nepraneštas (LL-14)",
                  mid == cause_sent["guess"], mid)
            page.click('[data-cause="kuprine"]')
            page.wait_for_timeout(80)
            after = pressed(page, "data-cause")
            readout_after = readout.inner_text().strip()
            table_after = rows(page, "tp-table")

            check("per ėjimą bakstelėta antra kortelė įskaitoma",
                  after == ["false", "true", "false", "false"], str(after))
            check("po bakstelėjimo grįžtama prie spėjimo klausimo",
                  readout_after == cause_sent["guess"] and readout_after != cause_sent["fall"],
                  readout_after)
            check("pirmo ėjimo rezultatas įrašytas (neprarastas)",
                  any("šlapios grindys" in r.lower() for r in table_after), str(table_after))

            # Visi keturi daiktai per greitą bakstelėjimą — kiekvienas ėjimas
            # pradedamas, kol praeitas dar eina.
            for key in CAUSES[1:]:
                page.eval_on_selector(f'[data-cause="{key}"]', "el => el.click()")
                page.wait_for_timeout(90)
                page.eval_on_selector('[data-guess="no"]', "el => el.click()")
                page.wait_for_timeout(90)
                page.eval_on_selector("#tp-walk", "el => el.click()")
                page.wait_for_timeout(150)
            page.wait_for_timeout(900)          # paskutinis ėjimas baigiasi pats
            fast_table = rows(page, "tp-table")
            goal = page.locator(".sim-goal").count()
            check("greitas bakstelėjimas: įrašyti VISI keturi daiktai",
                  len(fast_table) == 4, str(fast_table))
            check("greitas bakstelėjimas: pažanga pažymėta vieną kartą",
                  goal == 1, f"sim-goal {goal}")
            check("kiekvienas daiktas turi SAVO baigtį, o ne paskutinę",
                  sum("Kliudė" in r for r in fast_table) == 3
                  and sum("Saugiai" in r for r in fast_table) == 1
                  and fast_table[-1].lower().startswith("nieko"),
                  " | ".join(fast_table))

            # Lentelė čia PILNA, o `check_view.py` matuoja tik pradinę
            # būseną — tad tekstas ir slinktis matuojami čia (LL-06, LL-07).
            fam = page.evaluate("""() => {
              const t = document.querySelector('#tp-table');
              let min = 99;
              for (const el of t.querySelectorAll('*')) {
                if (el.children.length) continue;
                const px = parseFloat(getComputedStyle(el).fontSize);
                if (px) min = Math.min(min, px);
              }
              return {min: Math.round(min * 10) / 10,
                      overflow: document.documentElement.scrollWidth
                                - document.documentElement.clientWidth};
            }""")
            check("pilna lentelė: tekstas ≥ 14 px ir nėra slinkties",
                  fam["min"] >= 14 and fam["overflow"] == 0, str(fam))

            # „Iš naujo“ turi nurėžti ir animaciją, ir sprendimą.
            page.eval_on_selector('[data-cause="slapia"]', "el => el.click()")
            page.wait_for_timeout(60)
            page.eval_on_selector('[data-guess="yes"]', "el => el.click()")
            page.wait_for_timeout(60)
            page.eval_on_selector("#tp-walk", "el => el.click()")
            page.wait_for_timeout(100)
            page.eval_on_selector("#tp-again", "el => el.click()")
            page.wait_for_timeout(900)          # jei raf nebūtų atšauktas — čia grįžtų
            reset_pressed = pressed(page, "data-cause")
            check("„Iš naujo“ atšaukia ir nebaigtą ėjimą",
                  reset_pressed == ["false", "false", "false", "false"], str(reset_pressed))
            check("„Iš naujo“ grąžina pradinį klausimą",
                  readout.inner_text().strip() == start_text,
                  readout.inner_text().strip())
            browser.close()

            # ---------- 38 Traumu prevencija: kritimas (420 ms) ----------
            browser, page = open_page(pw, GUARD_ROUTE)
            readout = page.locator("#sim-readout")
            page.click('[data-gear="keliai"]')
            page.wait_for_timeout(60)
            page.click("#ta-fall")
            page.wait_for_timeout(100)          # animacija dar eina
            page.click('[data-gear="blauzdos"]')
            page.wait_for_timeout(80)
            g_pressed = pressed(page, "data-gear")
            g_table = rows(page, "ta-table")
            check("per kritimą bakstelėta kita vieta įskaitoma",
                  g_pressed == ["false", "true", "false", "false"], str(g_pressed))
            check("kritimo rezultatas įrašytas (neprarastas)",
                  any("ant kelių" in r for r in g_table) and len(g_table) == 1,
                  str(g_table))
            check("nauja vieta nėra pažymėta kaip nukritusi",
                  "nekrito" in readout.inner_text().lower()
                  or "Krentu" in page.locator("#ta-fall").inner_text(),
                  readout.inner_text().strip())
            browser.close()

            check("0 konsolės klaidų (teigiamas kelias)", not errors,
                  "; ".join(errors[:3]) or "0")

            # ---------- neigiamos kontrolės (LL-281) ----------
            # Atkuriama BŪTENT pašalinta šaka atsakymo kelyje, o ne git
            # istorijoje: `if (raf) snapWalk();` → `if (raf) return;` ir
            # `if (raf) snapFall();` → `if (raf) return;`.
            old_cause = src.replace(
                "      if (raf) snapWalk();\n      state.causeKey = key;",
                "      if (raf) return;\n      state.causeKey = key;")
            old_gear = old_cause.replace(
                "      if (raf) snapFall();\n      state.gearKey = key;",
                "      if (raf) return;\n      state.gearKey = key;")
            applied = (old_cause != src) and (old_gear != old_cause)
            check("neigiamos kontrolės pakeitimai pritaikyti (LL-281)", applied,
                  "chooseCause/chooseGear `if (raf) snap*()` → `if (raf) return;`")

            if applied:
                errors.clear()
                browser, page = open_page(pw, CAUSE_ROUTE, patch=old_gear)
                for key in CAUSES:
                    page.eval_on_selector(f'[data-cause="{key}"]', "el => el.click()")
                    page.wait_for_timeout(90)
                    page.eval_on_selector('[data-guess="yes"]', "el => el.click()")
                    page.wait_for_timeout(90)
                    page.eval_on_selector("#tp-walk", "el => el.click()")
                    page.wait_for_timeout(150)
                page.wait_for_timeout(900)
                neg_rows = rows(page, "tp-table")
                neg_goal = page.locator(".sim-goal").count()
                neg_pressed = pressed(page, "data-cause")
                browser.close()
                check("neigiama kontrolė: sena šaka PRARANDA paspaudimus",
                      len(neg_rows) < 4 and neg_goal == 0,
                      f"eilutės={neg_rows!r}, sim-goal={neg_goal}, "
                      f"aria-pressed={neg_pressed}")

                errors.clear()
                browser, page = open_page(pw, GUARD_ROUTE, patch=old_gear)
                page.eval_on_selector('[data-gear="keliai"]', "el => el.click()")
                page.wait_for_timeout(60)
                page.eval_on_selector("#ta-fall", "el => el.click()")
                page.wait_for_timeout(100)
                page.eval_on_selector('[data-gear="blauzdos"]', "el => el.click()")
                page.wait_for_timeout(80)
                neg_g = pressed(page, "data-gear")
                neg_g_rows = rows(page, "ta-table")
                browser.close()
                check("neigiama kontrolė: kritimo metu vieta nepasikeičia",
                      neg_g == ["true", "false", "false", "false"],
                      f"aria-pressed={neg_g}, eilutės={neg_g_rows!r}")

            # ---------- sumažintas judesys ----------
            errors.clear()
            browser, page = open_page(pw, CAUSE_ROUTE, reduce=True)
            page.eval_on_selector('[data-cause="slapia"]', "el => el.click()")
            page.wait_for_timeout(30)
            page.eval_on_selector('[data-guess="yes"]', "el => el.click()")
            page.wait_for_timeout(30)
            page.eval_on_selector("#tp-walk", "el => el.click()")
            page.wait_for_timeout(30)
            rm_readout = page.locator("#sim-readout").inner_text().strip()
            rm_rows = rows(page, "tp-table")
            page.eval_on_selector('[data-cause="nieko"]', "el => el.click()")
            page.wait_for_timeout(60)
            rm_pressed = pressed(page, "data-cause")
            browser.close()
            check("sumažintas judesys: rezultatas įrašytas per tą patį kadrą",
                  rm_readout == "Kliudė." and len(rm_rows) == 1,
                  f"readout={rm_readout!r}, eilutės={rm_rows!r}")
            check("sumažintas judesys: kita kortelė vis tiek įskaitoma",
                  rm_pressed == ["false", "false", "false", "true"], str(rm_pressed))
            check("0 konsolės klaidų (visi keliai)", not errors,
                  "; ".join(errors[:3]) or "0")
    finally:
        if httpd is not None:
            httpd.shutdown()

    failed = [c for c in checks if not c["ok"]]
    if args.json:
        print(json.dumps({"checks": checks, "failed": len(failed)}, ensure_ascii=False))
    print(f"Rezultatas: {len(checks) - len(failed)}/{len(checks)} lūkesčių išsipildė, "
          f"{len(errors)} konsolės klaidų")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
