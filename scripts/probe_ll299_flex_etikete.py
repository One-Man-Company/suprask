#!/usr/bin/env python3
"""LL-299 A/B: 16 px vaizdas neturi pasikeisti nuo flex vaiko taisyklės.

Krauna du taisytus modulius 360 px plote, išmatuoja mygtukų dėžes, tada
perrašo naują taisyklę senuoju elgesiu (min-width:auto, max-width:none,
overflow-wrap:break-word) ir matuoja dar kartą. Skirtumas = regresija.

Tas pats matavimas atliekamas 200 % tekste: ten dėžės privalo skirtis —
kitaip zondas nemato, kad taisyklė apskritai ką nors daro (LL-40).

CI neturi nei playwright, nei Chrome, tad ten zondas atsako `PRALEISTA` ir
grąžina 0 — kaip ir kiti 25 naršyklės zondai (`probe_kruva_ir_buriai.py`,
`probe_baterija_elgsena.py`, …). Anksčiau šis failas importavo playwright
module lygmenyje, todėl CI žingsnyje „Zondai (be tinklo)“ (`bash -e`,
`for f in scripts/probe_*.py`) jis krito su `ModuleNotFoundError` ir
**nutraukdavo visą ciklą**: visi zondai, einantys po jo pavadinimo tvarka,
nebuvo paleisti nė karto, o CI rodė tik „nepraėjo“ (LL-37 šeima — tyliai
nukirpta visuma, pranešta kaip visuma).
"""
import os
import pathlib
import sys

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print("PRALEISTA: nėra playwright — elgsenos patikra neatlikta "
          "(zondas matuoja mygtukų dėžes 360 px ir 200 % tekste; CI to nemato)")
    sys.exit(0)

# Kelias į naršyklę tikrinamas PRIEŠ `launch()`. Be šios patikros playwright
# meta `BrowserType.launch: … executable doesn't exist at …` ir zondas
# pranešamas kaip KRITĘS (rc 1), nors tai nematuota būsena, o ne svetainės
# defektas (LL-303 1 punktas). Kiti naršyklės zondai, pvz.
# `probe_blizgi_medziaga.py`, tą patikrą turi — šis turėjo ne.
CHROME = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
if not pathlib.Path(CHROME).exists():
    print(f"PRALEISTA: nėra naršyklės {CHROME} (nustatyk CHROME_BIN) — "
          "LL-299 A/B neatliktas, mygtukų dėžės 360 px ir 200 % tekste neišmatuotos")
    sys.exit(0)

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8987/"
CASES = [
    ("technologijos/15-popieriaus-forma-duoda-tvirtuma", [".pf-form", ".pf-guess"]),
    ("technologijos/11-ikraunama-ar-vienkartine", [".bkt-src"]),
]

REVERT = """
.pf-form > span, .pf-guess > span, .pf-guess > small, .bkt-src > span {
  min-width: auto !important;
  max-width: none !important;
  overflow-wrap: break-word !important;
}
"""

MEASURE = """(sels) => sels.flatMap((sel) =>
  [...document.querySelectorAll(sel)].map((el) => {
    const r = el.getBoundingClientRect();
    return [sel, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10,
            Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10];
  }))"""

OVERFLOW = "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"


def scale(page, value):
    page.evaluate("(s) => { document.documentElement.style.fontSize = s }", value)
    page.wait_for_timeout(120)


problems = 0
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=CHROME,
        args=["--no-sandbox"],
    )
    for route, sels in CASES:
        page = browser.new_page(viewport={"width": 360, "height": 780})
        page.goto(f"{BASE.rstrip('/')}/#/modulis/1/{route}", wait_until="networkidle")
        page.wait_for_timeout(400)

        # 16 px: taisyklė turi būti nepastebima.
        base = page.evaluate(MEASURE, sels)
        tag = page.add_style_tag(content=REVERT)
        page.wait_for_timeout(120)
        reverted = page.evaluate(MEASURE, sels)
        page.evaluate("(el) => el.remove()", tag)
        page.wait_for_timeout(120)

        same16 = base == reverted
        problems += 0 if same16 else 1
        print(("OK  " if same16 else "FAIL"), route.split("/")[1],
              "16 px:", len(base), "dėžės, skirtumų",
              sum(1 for a, b in zip(base, reverted) if a != b))

        # 200 %: be taisyklės turi būti slanktis, su taisykle — 0.
        scale(page, "32px")
        with_rule = page.evaluate(OVERFLOW)
        tag = page.add_style_tag(content=REVERT)
        page.wait_for_timeout(150)
        without = page.evaluate(OVERFLOW)
        page.evaluate("(el) => el.remove()", tag)
        ok200 = with_rule == 0 and without > 0
        problems += 0 if ok200 else 1
        print(("OK  " if ok200 else "FAIL"), route.split("/")[1],
              f"200 %: su taisykle {with_rule} px, be taisyklės {without} px")
        page.close()
    browser.close()

print(f"Problemų: {problems}")
sys.exit(1 if problems else 0)
