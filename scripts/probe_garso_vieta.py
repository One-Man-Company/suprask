#!/usr/bin/env python3
"""Zondas: „garso-vieta“ modelis tikrai parodo, kad garsas turi vietą.

Kodėl šis failas egzistuoja (LL-03, LL-15, LL-17, LL-28, LL-29, LL-34)
---------------------------------------------------------------------
`check_view.py` atsako, ar simuliacija įsikėlė ir ar tekstas telpa. Jis
NEPASAKO, ar modelis daro tai, ką žada `concept.big_idea`: kad pakeistas
garsas keičia žodį IR kad skirtumas gali būti ne pirmoje vietoje.

Be šio zondo liktų nematomi keturi defektai:
  * LL-28 — modelyje nėra prieštaraujančio pavyzdžio: jei visų porų
    skirtumas būtų pirmoje raidėje, vaikas klaidingos nuostatos
    („skiriasi tik pradžia“) nepamatytų paneigtos, o vartai liktų žali;
  * LL-22 — atsakymo nutekėjimas: antro žodžio raidės neturi būti
    matomos prieš vaikui klausantis;
  * LL-17/LL-29 — pažanga įrašoma ne po visų porų, o po pirmos;
  * LL-15 — spėjimas pametamas: grįžtamasis ryšys turi būti apie tą
    vietą, kurią vaikas bakstelėjo, o ne apie bendrą rezultatą.

Ką tikrina (tikra naršyklė, tikras `calba.js`)
---------------------------------------------
  T1  Scena nusipiešia: abi kortelės ir pirmo žodžio raidės yra.
  T2  Antro žodžio raidės PASLĖPTOS, kol vaikas nepaklausė antro žodžio
      ir nepabandė du kartus (neatskleidžiamas atsakymas).
  T3  Kiekvienos poros skirtumas yra lygiai vienoje vietoje, o tos vietos
      NĖRA visos pirmos (LL-28): randamos bent dvi skirtingos pozicijos.
  T4  Neteisingas bakstelėjimas pasako, kad ŠIOJE vietoje garsai sutampa,
      o ne kad vaikas klydo; bandymas neįšaldomas (galima bandyti toliau).
  T5  Po dviejų bandymų parodomos antro žodžio raidės — modelio žingsnis.
  T6  Teisingas bakstelėjimas užrašo pažangą TIK po visų porų (LL-17).
  T7  360 px: jokia panelė neturi horizontalios slinkties, raidžių
      taikiniai ≥ 48 px.
  T8  „Iš naujo“ grąžina pradžią: pažymėta nė viena pora, raidės vėl
      paslėptos.

Naudojimas:
    .venv/bin/python scripts/probe_garso_vieta.py
    .venv/bin/python scripts/probe_garso_vieta.py --base http://127.0.0.1:8987/

Be playwright, be serverio ar be naršyklės zondas pasako PRALEISTA ir
grąžina 0 — CI ciklas neturi lūžti dėl to, kad matavimas neįvyko (LL-37).
"""

from __future__ import annotations

import argparse
import json
import pathlib
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
MODULE = ROOT / "content" / "lt" / "grade-01" / "lietuviu-kalba" / "18-garso-vieta.json"
ROUTE = "#/modulis/1/lietuviu-kalba/18-garso-vieta"


def skip(reason: str) -> None:
    print(f"PRALEISTA: {reason}", file=sys.stderr)


def diff_positions(cfg: dict) -> list[int]:
    """Skirtumo vietos (1 pagrindu) kiekvienoje poroje — iš raidžių, ne iš lauko."""
    out = []
    for p in cfg.get("pairs") or []:
        a = p["first"]["word"]
        b = p["second"]["word"]
        if len(a) != len(b):
            out.append(-1)
            continue
        d = [i + 1 for i, (x, y) in enumerate(zip(a, b)) if x != y]
        out.append(d[0] if len(d) == 1 else -1)
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="", help="serverio adresas T1–T8")
    args = ap.parse_args()

    data = json.loads(MODULE.read_text(encoding="utf-8"))
    cfg = data["sim"]["config"]
    problems: list[str] = []
    skipped: list[str] = []

    # T3 (be naršyklės): skirtumas lygiai vienas ir ne visada pirmoje vietoje.
    pos = diff_positions(cfg)
    print(f"  T3 porų skirtumų vietos (1 pagrindu): {pos}")
    if any(p < 1 for p in pos):
        problems.append(f"T3: pora be lygiai vieno skirtumo: {pos}")
    if len(set(pos)) < 2:
        problems.append(f"T3: visų porų skirtumas toje pačioje vietoje ({pos}) — "
                        "modelis nepaneigtų nuostatos „skiriasi tik pradžia“ (LL-28)")

    if not args.base:
        skip("nėra --base — T1, T2, T4–T8 neišmatuoti")
        skipped += ["T1", "T2", "T4", "T5", "T6", "T7", "T8"]
    else:
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            skip("nėra playwright — T1, T2, T4–T8 neišmatuoti")
            skipped += ["T1", "T2", "T4", "T5", "T6", "T7", "T8"]
        else:
            try:
                urllib.request.urlopen(args.base, timeout=5).read(1)
            except Exception:  # noqa: BLE001
                skip(f"serveris {args.base} neatsiliepia — T1, T2, T4–T8 neišmatuoti")
                skipped += ["T1", "T2", "T4", "T5", "T6", "T7", "T8"]
            else:
                chrome = pathlib.Path.home() / ".local" / "bin" / "google-chrome"
                launch: dict[str, object] = {"args": ["--no-sandbox"]}
                if chrome.exists():
                    launch["executable_path"] = str(chrome)
                with sync_playwright() as p:
                    browser = p.chromium.launch(**launch)
                    page = browser.new_page(viewport={"width": 360, "height": 780})
                    page.goto(args.base.rstrip("/") + "/" + ROUTE)
                    page.wait_for_selector("#gv-word button", timeout=15000)
                    page.wait_for_timeout(400)

                    # T1 — scena nusipiešta.
                    if page.locator("#gv-emoji-a").inner_text().strip() == "":
                        problems.append("T1: pirmo žodžio paveikslėlis tuščias")
                    if page.locator("#gv-word button").count() != len(cfg["pairs"][0]["first"]["word"]):
                        problems.append("T1: pirmo žodžio raidžių skaičius nesutampa su žodžiu")
                    print(f"  T1 raidės: {page.locator('#gv-word button').count()}, "
                          f"emoji: „{page.locator('#gv-emoji-a').inner_text().strip()}“")

                    # T2 — antro žodžio raidės paslėptos prieš bandymus.
                    hidden = page.locator("#gv-word-b").is_hidden()
                    print(f"  T2 antras žodis paslėptas prieš bandymus: {hidden}")
                    if not hidden:
                        problems.append("T2: antro žodžio raidės matomos iš karto — "
                                        "vaikas perskaito atsakymą, o ne klauso (LL-22)")

                    # T4 — neteisingas bakstelėjimas: paaiškinimas apie vietą, ne apie vaiką.
                    wrong = next(i for i in range(len(cfg["pairs"][0]["first"]["word"]))
                                 if i + 1 != pos[0])
                    page.locator("#gv-second").click()
                    page.wait_for_timeout(250)
                    page.locator(f'#gv-word button[data-i="{wrong}"]').click()
                    page.wait_for_timeout(250)
                    status = page.locator("#gv-status").inner_text().strip()
                    still = page.locator(f'#gv-word button[data-i="{wrong}"]').count()
                    print(f"  T4 po neteisingo: „{status}“, mygtukas liko: {bool(still)}")
                    if "sutampa" not in status.lower():
                        problems.append(f"T4: neteisingas bandymas neįvardija vietos („{status}“)")
                    if any(w in status.lower() for w in ("klydai", "neteisingai", "blogai")):
                        problems.append(f"T4: grįžtamasis ryšys apie vaiką, ne apie veiksmą („{status}“)")
                    if not still:
                        problems.append("T4: mygtukas dingo — bandymas tapo galutinis (P3)")

                    # T5 — po dviejų bandymų raidės parodomos.
                    page.locator(f'#gv-word button[data-i="{wrong}"]').click()
                    page.wait_for_timeout(250)
                    shown = not page.locator("#gv-word-b").is_hidden()
                    print(f"  T5 po dviejų bandymų antro žodžio raidės matomos: {shown}")
                    if not shown:
                        problems.append("T5: po dviejų bandymų raidės neparodomos — "
                                        "pagalbos kopėčios neveikia (T3.2)")

                    # T6 — teisingas bakstelėjimas po vienos poros neįrašo pažangos.
                    page.locator(f'#gv-word button[data-i="{pos[0] - 1}"]').click()
                    page.wait_for_timeout(300)
                    done_early = page.locator(".sim-goal").count()
                    print(f"  T6 pažymėta po pirmos poros: {done_early > 0}")
                    if done_early:
                        problems.append("T6: pažanga įrašyta po pirmos poros, nors porų daugiau (LL-29)")

                    # T6b — perėjus visas poras ir išsprendus, pažanga įrašoma.
                    for k in range(1, len(cfg["pairs"])):
                        page.locator("#gv-next").click()
                        page.wait_for_timeout(150)
                        page.locator("#gv-second").click()
                        page.wait_for_timeout(150)
                        page.locator(f'#gv-word button[data-i="{pos[k] - 1}"]').click()
                        page.wait_for_timeout(250)
                    done_all = page.locator(".sim-goal").count()
                    print(f"  T6b pažymėta po visų porų: {done_all > 0}")
                    if not done_all:
                        problems.append("T6b: pažanga neįrašyta net išsprendus visas poras")

                    # T7 — 360 px be horizontalios slinkties, taikiniai ≥ 48 px.
                    over = page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
                    heights = page.evaluate(
                        "() => [...document.querySelectorAll('#gv-word button, #sim-controls button')]"
                        ".map(b => Math.round(b.getBoundingClientRect().height))")
                    small = [h for h in heights if 0 < h < 48]
                    print(f"  T7 overflow {over} px, maži taikiniai: {small}")
                    if over > 1:
                        problems.append(f"T7: 360 px horizontali slinktis {over} px")
                    if small:
                        problems.append(f"T7: taikiniai žemiau 48 px: {small}")

                    # T8 — „Iš naujo“.
                    page.locator("#gv-again").click()
                    page.wait_for_timeout(300)
                    dots = page.evaluate("() => document.querySelectorAll('#gv-dots .done').length")
                    reset_hidden = page.locator("#gv-word-b").is_hidden()
                    print(f"  T8 po „Iš naujo“: pažymėta {dots}, antro žodžio raidės paslėptos: {reset_hidden}")
                    if dots:
                        problems.append(f"T8: „Iš naujo“ paliko {dots} pažymėtų porų")
                    if not reset_hidden:
                        problems.append("T8: „Iš naujo“ nepaslėpė antro žodžio raidžių")

                    browser.close()

    total = 8
    failed = len(problems)
    print(f"\n{total - failed - len(skipped)}/{total} · {failed} problemų"
          + (f" · {len(skipped)} praleista" if skipped else ""))
    for p in problems:
        print(f"  ✗ {p}")
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
