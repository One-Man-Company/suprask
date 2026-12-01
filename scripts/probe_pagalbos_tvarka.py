#!/usr/bin/env python3
"""Elgsenos zondas: `43-pagalba-prasideda-nuo-saugios-vietos` simuliacija.

Kodėl atskiras failas, o ne `check_view.py` matavimas: vartai matuoja
**matomumą** (ar telpa, ar ≥ 48 px, ar nėra slinkties, ar sakiniai ≥ 14 px).
Modelio elgsenos jie nemato — o būtent elgsena čia ir yra mokymosi esmė:

 1. Pradinė būsena įvardyta (`#sim-readout` netuščias) ir joje nėra skaičiaus,
    kurio modelis dar negalėjo suskaičiuoti (LL-234). `.sim-goal` nėra.
 2. **Pagalba pirma** — vaikas dar prie stiklo: modelis pasako, kad tvarka
    netinkama, `.sim-goal` dar nėra, o piešinys rodo `data-child-zone="hazard"`
    (LL-17: būsena atitinka tai, ką vaikas mato).
 3. Klaidinga tvarka iki galo (112 → suauges → saugi-vieta) duoda `late`, o
    `.sim-goal` NEatsiranda: trys paspaudimai nėra sėkmė (LL-17, LL-18).
 4. Teisinga tvarka (saugi-vieta → suauges → 112) — TIK dabar `.sim-goal`;
    vaikas piešinyje yra `safe` zonoje.
 5. **Alternatyva** (saugi-vieta → 112 → suauges) taip pat laikoma teisinga:
    rekomendacija sako „suaugusiojo ARBA 112“, todėl modelis neturi teigti
    vienos grandinės (LL-18).
 6. „Iš naujo“ grąžina pradinę būseną: tvarka tuščia, vaikas prie stiklo.
 7. **Greitas bakstelėjimas** (visi trys žingsniai per ~270 ms, t. y. per
    700 ms ėjimo animaciją) duoda TĄ PAČIĄ tvarką ir „atlikta“. Tai atskiras
    lūkštis, nes iki 2026-12-01 (#675) modelis saugumą skaitė iš PIEŠINIO
    padėties (`childX`), o animacijos metu `if (animating || …) return`
    atmesdavo paspaudimus tyliai: vaikas matė vieną įrašytą žingsnį iš trijų.
    Lėtas zondas (950 ms tarp paspaudimų) to nematė iš principo.
 8. **`prefers-reduced-motion`** — judesys išjungiamas, bet MODELIS ne:
    sprendimas įrašytas per tą patį kadrą, trys žingsniai vis tiek įveikiami.
 9. 0 konsolės klaidų ir 0 puslapio klaidų.

Naudojimas:
    .venv/bin/python scripts/probe_pagalbos_tvarka.py
    .venv/bin/python scripts/probe_pagalbos_tvarka.py --base http://127.0.0.1:8977/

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
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
ROUTE = "pasaulio-pazinimas/43-pagalba-prasideda-nuo-saugios-vietos"
WAIT = 950          # žingsnio animacija 700 ms + paraštė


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
            page.wait_for_selector(".task", timeout=15000)
            page.wait_for_timeout(700)

            readout = page.locator("#sim-readout")
            note = page.locator("#sim-note")
            order = page.locator("#pg-order")

            def goal() -> int:
                return page.locator(".sim-goal").count()

            def zone() -> str:
                return page.eval_on_selector("#pg-scene [data-child-zone]",
                                             "el => el.dataset.childZone")

            def press(key: str, wait: int = 0) -> None:
                page.click(f'[data-step="{key}"]')
                page.wait_for_timeout(wait or 200)

            def reset() -> None:
                page.click("#pg-reset")
                page.wait_for_timeout(250)

            start_text = readout.inner_text().strip()
            check("pradinė būsena įvardyta", bool(start_text), start_text)
            check("pradinis sakinys be skaičiaus (LL-234)",
                  not re.search(r"\d", start_text), start_text)
            check("iš karto „atlikta“ nėra", goal() == 0, f"sim-goal {goal()}")
            check("vaikas pradeda pavojaus zonoje", zone() == "hazard", zone())
            check("tvarka pradžioje tuščia",
                  "dar nepasirinkti" in order.inner_text().lower(), order.inner_text().strip())
            check("gairė skatina rinktis žingsnį",
                  "spausk" in note.inner_text().lower(), note.inner_text().strip())

            # 2. Pagalba pirma, kol vaikas prie stiklo.
            press("suauges")
            first = readout.inner_text().strip().lower()
            check("pagalba pirma pasakoma kaip netinkama tvarka",
                  "prie stiklo" in first or "netinkama" in first, first)
            check("pagalba pirma — dar ne „atlikta“", goal() == 0, f"sim-goal {goal()}")
            check("piešinys rodo, kad vaikas vis dar prie stiklo",
                  zone() == "hazard", zone())
            check("pasakoma, ką daryti toliau",
                  "pirma" in note.inner_text().lower(), note.inner_text().strip())

            # 3. Klaidinga tvarka iki galo: 112 → suauges → saugi-vieta.
            reset()
            press("112")
            press("suauges")
            press("saugi-vieta", WAIT)
            late = readout.inner_text().strip().lower()
            check("klaidinga tvarka iki galo vadinama netinkama",
                  "netinkama" in late or "vėlai" in late, late)
            check("klaidinga tvarka „atlikta“ NEžymima (LL-17/LL-18)",
                  goal() == 0, f"sim-goal {goal()}")
            check("po klaidingos tvarkos vaikas vis tiek saugioje vietoje",
                  zone() == "safe", zone())

            # 4. Teisinga tvarka: saugi-vieta → suauges → 112.
            reset()
            check("„Iš naujo“ grąžina vaiką prie stiklo", zone() == "hazard", zone())
            check("„Iš naujo“ ištuština tvarką",
                  "dar nepasirinkti" in order.inner_text().lower(), order.inner_text().strip())
            press("saugi-vieta", WAIT)
            check("pirma saugi vieta: vaikas piešinyje saugus", zone() == "safe", zone())
            first_safe = readout.inner_text().strip().lower()
            check("pirma saugi vieta pasakoma žodžiais",
                  "nuėjai" in first_safe or "saugi" in first_safe, first_safe)
            check("po saugios vietos dar ne „atlikta“", goal() == 0, f"sim-goal {goal()}")
            press("suauges")
            check("du žingsniai — dar ne „atlikta“", goal() == 0, f"sim-goal {goal()}")
            press("112")
            check("teisinga tvarka — DABAR „atlikta“", goal() == 1, f"sim-goal {goal()}")
            check("tvarka rodoma visa",
                  "1." in order.inner_text() and "3." in order.inner_text(),
                  order.inner_text().strip())
            check("pasakoma, kodėl tvarka gelbsti",
                  len(note.inner_text().strip()) > 20, note.inner_text().strip())

            # 4a. Paspaudimas ant jau įrašyto žingsnio ne tyli ir nekeičia
            #     tvarkos — vaikas turi suprasti, kodėl nieko neatsitiko.
            before_order = order.inner_text().strip()
            press("saugi-vieta", WAIT)
            check("jau įrašytas žingsnis nepridedamas antrą kartą",
                  order.inner_text().strip() == before_order, order.inner_text().strip())
            check("jau įrašytas žingsnis paaiškinamas žodžiais",
                  "tvarkoje" in note.inner_text().lower(), note.inner_text().strip())

            # 4b. Scenos užrašai, įskaitant tuos, kurie atsiranda PO veiksmo
            #     (LL-246): `check_view.py` matuoja tik pradinę būseną, todėl
            #     „112“ ženklas iš jo akiračio iškrenta. Matuojama čia ir dabar.
            fonts = page.evaluate("""() => {
              const svg = document.querySelector('#pg-scene');
              const out = [];
              for (const t of svg.querySelectorAll('text')) {
                const cs = getComputedStyle(t);
                const ctm = t.getScreenCTM && t.getScreenCTM();
                const k = ctm && ctm.a > 0 ? ctm.a : 1;
                out.push({ t: t.textContent, px: Math.round(parseFloat(cs.fontSize) * k * 10) / 10 });
              }
              return out;
            }""")
            small = [f for f in fonts if f["px"] < 14]
            check("scenos užrašai ≥ 14 px (įskaitant po veiksmo atsiradusius)",
                  not small, "; ".join(f"{f['t']}={f['px']}px" for f in fonts) or "nėra užrašų")
            check("skambučio ženklas tikrai matomas scenoje",
                  any(f["t"] == "112" for f in fonts), str([f["t"] for f in fonts]))

            # 5. Alternatyva: suaugusysis ir 112 yra lygiaverčiai.
            reset()
            press("saugi-vieta", WAIT)
            press("112")
            press("suauges")
            alt = readout.inner_text().strip().lower()
            check("alternatyva (112 prieš suaugusį) irgi laikoma teisinga (LL-18)",
                  "teisinga" in alt or "gelbsti" in alt, alt)

            # 6. Pažanga nesidubliuoja: „Iš naujo“ grąžina būseną, o jau
            #    uždirbta žyma lieka VIENA (tai naršyklės pažanga, ne modelio
            #    būsena — modelis jos negrąžina atgal, LL-29 atvirkštinė pusė).
            reset()
            check("„Iš naujo“ grąžina būseną (vaikas prie stiklo)", zone() == "hazard", zone())
            check("„Iš naujo“ ištuština tvarką",
                  "dar nepasirinkti" in order.inner_text().lower(), order.inner_text().strip())
            check("pažangos žyma nesidubliuoja", goal() == 1, f"sim-goal {goal()}")

            # 7. GREITAS BAKSTELĖJIMAS. 6–7 metų vaikas baksteli iš eilės, o ne
            #    laukia 950 ms. Trys žingsniai per ~270 ms patenka į 700 ms
            #    ėjimo animaciją — būtent ten iki #675 modelis atmesdavo
            #    paspaudimus. Tikrinama ne „kažkas pasikeitė“, o TIKSLI tvarka:
            #    trys žingsniai, trys įrašai, vienas „atlikta“.
            def fast_tap() -> dict:
                seq = []
                for key in ("saugi-vieta", "suauges", "112"):
                    page.eval_on_selector(f'[data-step="{key}"]', "el => el.click()")
                    page.wait_for_timeout(90)
                    seq.append(readout.inner_text().strip())
                return {"seq": seq, "order": order.inner_text().strip(), "goal": goal()}

            reset()
            fast = fast_tap()
            check("greitas bakstelėjimas: visi trys žingsniai įrašyti",
                  fast["order"].count("·") == 2,
                  fast["order"])
            check("greitas bakstelėjimas pasiekia „atlikta“", fast["goal"] == 1,
                  f"sim-goal {fast['goal']}, tvarka={fast['order']!r}")
            check("greitas bakstelėjimas: kiekvienas žingsnis atsakytas žodžiu",
                  len({s for s in fast["seq"] if s}) == 3,
                  " | ".join(fast["seq"]))
            reset()
            slow_order = None
            for key in ("saugi-vieta", "suauges", "112"):
                page.eval_on_selector(f'[data-step="{key}"]', "el => el.click()")
                page.wait_for_timeout(950)
            slow_order = order.inner_text().strip()
            check("greita ir lėta tvarka duoda tą patį rezultatą",
                  fast["order"] == slow_order,
                  f"greita={fast['order']!r}, lėta={slow_order!r}")

            check("0 konsolės klaidų", not errors, "; ".join(errors[:3]) or "0")
            browser.close()

            # ---- neigiama kontrolė: paspaudimas per animaciją atmetamas ----
            # LL-281: elgsenos kontrolė atkuriama ATSAKYMO KELYJE (`page.route`),
            # o ne `git` istorijoje. Keičiama BŪTENT šio taisymo eilutė —
            # `if (raf) snapSafe();` → `if (raf) return;` — nes būtent ji
            # paverčia „paspaudimas per judesį įskaitomas“ į senąjį
            # „paspaudimas tyliai numetamas“. Jei pakeitimas nepavyksta,
            # kontrolė NEATLIKTA ir zondas krenta, o ne praneša apie sėkmę.
            errors.clear()
            neg_browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            neg_ctx = neg_browser.new_context(viewport={"width": 360, "height": 780})
            neg_page = neg_ctx.new_page()
            neg_page.on("pageerror", lambda e: errors.append(str(e)[:200]))
            src = (ROOT / "assets/js/sims/pasaulis.js").read_text(encoding="utf-8")
            old = src.replace("      if (raf) snapSafe();", "      if (raf) return;")
            applied = old != src
            neg_page.route("**/assets/js/sims/pasaulis.js",
                           lambda route: route.fulfill(status=200, body=old,
                                                       content_type="application/javascript"))
            neg_page.goto(f"{base.rstrip('/')}/#/modulis/1/{ROUTE}",
                          wait_until="domcontentloaded", timeout=25000)
            neg_page.wait_for_selector(".task", timeout=15000)
            neg_page.wait_for_timeout(700)
            neg_readout = neg_page.locator("#sim-readout")
            neg_order = neg_page.locator("#pg-order")
            for key in ("saugi-vieta", "suauges", "112"):
                neg_page.eval_on_selector(f'[data-step="{key}"]', "el => el.click()")
                neg_page.wait_for_timeout(90)
            neg_order_text = neg_order.inner_text().strip()
            neg_goal = neg_page.locator(".sim-goal").count()
            neg_final = neg_readout.inner_text().strip()
            neg_browser.close()
            check("neigiamos kontrolės pakeitimas pritaikytas (LL-281)",
                  applied, "`if (raf) snapSafe();` → `if (raf) return;`"
                  if applied else "senos šakos atkurti NEPAVYKO — kontrolė neatlikta")
            check("neigiama kontrolė: sena šaka PRARANDA žingsnius",
                  neg_order_text.count("·") < 2 and neg_goal == 0,
                  f"tvarka={neg_order_text!r}, sim-goal={neg_goal}, pabaiga={neg_final!r}")

            # ---- `prefers-reduced-motion`: judesio nėra, sprendimas lieka ----
            # Gairių T5.5 reikalauja gerbti sumažintą judesį, bet judesio
            # išjungimas neturi išjungti MODELIO. Anksčiau `reduce` šaka
            # iškart kvietė `done()`, t. y. atsiliepimas ateidavo per tą patį
            # kadrą; dabar ji tik stato `childX` ir piešia — sprendimas
            # įrašytas dar anksčiau, tad būsena tokia pati abiem atvejais.
            rm_browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            rm_ctx = rm_browser.new_context(viewport={"width": 360, "height": 780},
                                            reduced_motion="reduce")
            rm_page = rm_ctx.new_page()
            rm_page.on("pageerror", lambda e: errors.append(str(e)[:200]))
            rm_page.goto(f"{base.rstrip('/')}/#/modulis/1/{ROUTE}",
                         wait_until="domcontentloaded", timeout=25000)
            rm_page.wait_for_selector(".task", timeout=15000)
            rm_page.wait_for_timeout(700)
            # Sakiniai imami iš MODULIO, o ne rašomi zonde (LL-21): jei
            # turinys pakeis formuluotę, lūkštis neturi tapti raudonas be
            # priežasties — bet turi kirsti, jei sakinys ne iš modelio.
            rm_sent = json.loads((ROOT / "content/lt/grade-01/pasaulio-pazinimas/"
                                        "43-pagalba-prasideda-nuo-saugios-vietos.json")
                                 .read_text(encoding="utf-8"))["sim"]["config"]["sentences"]
            safe_texts = {rm_sent["safeFirst"], rm_sent["safeLate"]}
            rm_page.eval_on_selector('[data-step="saugi-vieta"]', "el => el.click()")
            rm_page.wait_for_timeout(30)
            rm_readout = rm_page.locator("#sim-readout").inner_text().strip()
            rm_zone = rm_page.eval_on_selector("#pg-scene [data-child-zone]",
                                               "el => el.dataset.childZone")
            rm_order = rm_page.locator("#pg-order").inner_text().strip()
            for key in ("suauges", "112"):
                rm_page.eval_on_selector(f'[data-step="{key}"]', "el => el.click()")
                rm_page.wait_for_timeout(60)
            rm_goal = rm_page.locator(".sim-goal").count()
            rm_browser.close()
            check("sumažintas judesys: sprendimas įrašytas per tą patį kadrą",
                  rm_zone == "safe" and rm_readout in safe_texts
                  and rm_order.startswith("1."),
                  f"zona={rm_zone}, readout={rm_readout!r}, tvarka={rm_order!r}")
            check("sumažintas judesys: trys žingsniai vis tiek įveikiami",
                  rm_goal == 1, f"sim-goal={rm_goal}")
    finally:
        if httpd is not None:
            httpd.shutdown()

    failed = [c for c in checks if not c["ok"]]
    if args.json:
        print(json.dumps({"route": ROUTE, "checks": checks, "failed": len(failed)},
                         ensure_ascii=False))
    print(f"Rezultatas: {len(checks) - len(failed)}/{len(checks)} lūkesčių išsipildė, "
          f"{len(errors)} konsolės klaidų")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
