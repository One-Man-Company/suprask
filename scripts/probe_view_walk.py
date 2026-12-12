#!/usr/bin/env python3
"""Zondas: ar `check_view.py` mato būsenas, kurių iki #859 nematė.

Tikrina du naujus vartus (pasiūlymai #52529 ir #23765):

  A. `view_ok()` — pradinė būsena be `#sim-readout` teksto NĖRA tvarkinga.
     Anksčiau tokia būsena praeidavo visas šalis: 0 aukščio `aria-live`
     mazgas nepatenka į jokį geometrinį matavimą (LL-194).
  B. `--walk` — defektas, atsirandantis TIK po paspaudimo, turi būti
     pavadintas su moduliu, būsenos numeriu ir valdiklio pavadinimu (#23765).
     Tikrinama tikru puslaapiu: vienkartis `click` klausytojas po paspaudimo
     įterpia 900 px juostą (būdas, kurio neįmanoma pamatyti įkėlus).
  C. „Iš naujo“ — jei atstatymas sugadina išdėstymą, `reset.ok` turi būti
     False (kita būsena, tas pats slenkstis).

Naudojimas:
    .venv/bin/python scripts/probe_view_walk.py          # rc 0 = visi lūkesčiai
    .venv/bin/python scripts/probe_view_walk.py --keep   # palieka serverį

Zondas pats paleidžia `http.server` iš repo šaknies (be tinklo, be gyvos
svetainės), todėl nepriklauso nuo GitHub Pages dažnio ribos.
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

VIEWPORT = {"width": 390, "height": 844}

# 1 klasės modulis su keliais valdikliais ir „Iš naujo“ mygtuku.
ROUTE = "lietuviu-kalba/02-skiemenu-jungimas"

# Vienkartis klausytojas: po PIRMO paspaudimo įterpia tai, ko įkėlus nebuvo.
# Capture fazė — kad veiktų net jei simuliacija sustabdo įvykio sklidimą.
FIRE_JS = """
(mode) => {
  const fire = (e) => {
    const hit = (e.target && e.target.closest) ? e.target.closest('button, a') : null;
    const label = hit ? (hit.getAttribute('aria-label') || hit.innerText || '') : '';
    if (mode === 'reset' && !/(iš\\s*naujo|atstat|pradėk)/i.test(label)) return;
    if (mode === 'readout') {
      // Po simuliacijos, ne prieš: simuliacija pati rašo į #sim-readout savo
      // ranktimi, todėl ištrynimas capture fazėje būtų tuoj pat perrašytas.
      setTimeout(() => {
        const ro = document.querySelector('#sim-readout');
        if (ro) ro.textContent = '';
      }, 80);
    } else {
      // Į `body`, ne į #sim-controls: simuliacijos dėžutė gali kerpsti savo
      // turinį, o vaikui matoma būsena yra dokumento plotis (tą patį matuoja
      // `MEASURE`). 900 px juosta 390 px ekrane — 510 px slinktis.
      const d = document.createElement('div');
      d.id = 'cv-boom';
      d.textContent = 'X';
      d.style.cssText = 'width:900px;height:8px;background:#000';
      document.body.appendChild(d);
    }
    document.removeEventListener('click', fire, true);
  };
  document.addEventListener('click', fire, true);
}
"""

results: list[tuple[bool, str]] = []


def expect(ok: bool, what: str) -> None:
    results.append((bool(ok), what))
    print(f"  {'✔' if ok else '✘'} {what}")


def part_a() -> None:
    """Taisyklė be naršyklės: ar tuščias readout iš tikrųjų verčia būseną bloga."""
    print("\nA. `view_ok()` be naršyklės")
    base = {
        "overflow": 0, "tasks": 4, "tasksVisible": 4, "smallCount": 0, "clipped": [],
        "loading": False, "fatal": False, "errors": [], "eyebrowNowrapLines": 1,
        "eyebrowLines": 1, "simVisibleControls": 3, "chipTall": 0, "voiceOnly": False,
        "simHiddenControls": [], "svgClipped": [], "readoutEmpty": False,
    }
    expect(check_view.view_ok(base, VIEWPORT), "tvarkinga būsena praeina")
    empty = dict(base, readoutEmpty=True)
    # Sena taisyklė (iki #859) buvo ta pati be `readoutEmpty` — ji būseną
    # PRALEIDO, todėl pakeitimas keičia sprendimą, o ne kopijuoja esamą.
    old = {k: v for k, v in empty.items() if k != "readoutEmpty"}
    expect(check_view.view_ok(old, VIEWPORT), "senoji taisyklė tą pačią būseną praleisdavo")
    expect(not check_view.view_ok(empty, VIEWPORT), "tuščias readout dabar yra defektas")
    # Sąmoningai NEgriežtinama: 0 % pločio tolerancijos nepakeistos.
    expect(check_view.view_ok(dict(base, overflow=1), VIEWPORT), "1 px slinktis lieka toleruojama")
    expect(not check_view.view_ok(dict(base, overflow=2), VIEWPORT), "2 px slinktis — defektas")


def part_b(page) -> None:
    print("\nB. Defektas, kuris atsiranda TIK po paspaudimo")
    check_view.check_route(page, BASE, ROUTE, VIEWPORT)
    page.evaluate(FIRE_JS, "wide")
    walk = check_view.walk_module(page, ROUTE, VIEWPORT, 1, {})
    expect(walk["checked"] == 1, f"būsena paspausta ({walk['checked']})")
    probs = walk["problems"]
    expect(bool(probs), "po veiksmo atsiradęs defektas pagautas")
    if probs:
        expect(probs[0].get("overflow", 0) > 1,
               f"slinktis įvardyta ({probs[0].get('overflow')} px)")
        expect(bool(probs[0].get("label")),
               f"pranešime yra valdiklio vardas ({probs[0].get('label')!r})")


def part_c(page) -> None:
    print("\nC. Readout, kuris ištuštėja po veiksmo")
    check_view.check_route(page, BASE, ROUTE, VIEWPORT)
    page.evaluate(FIRE_JS, "readout")
    walk = check_view.walk_module(page, ROUTE, VIEWPORT, 1, {})
    expect(bool(walk["problems"]) and walk["problems"][0].get("readoutEmpty"),
           "tuščias readout po veiksmo pagautas")

    print("\nD. „Iš naujo“, kuris sulaužo išdėstymą")
    check_view.check_route(page, BASE, ROUTE, VIEWPORT)
    page.evaluate(FIRE_JS, "reset")
    walk = check_view.walk_module(page, ROUTE, VIEWPORT, 1, {})
    reset = walk.get("reset")
    expect(bool(reset), "„Iš naujo“ rastas ir paspaustas")
    expect(bool(reset) and not reset["ok"], "sugadintas atstatymas — klaida")
    expect(bool(reset) and reset.get("overflow", 0) > 1,
           f"atstatymo slinktis įvardyta ({reset.get('overflow') if reset else '—'} px)")


BASE = ""


def serve(keep: bool) -> tuple[http.server.ThreadingHTTPServer, str]:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args, **kwargs) -> None:  # tylu: zondas, ne serveris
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

    part_a()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        # LL-303: zondas, kuriam reikia naršyklės, be jos atsako PRALEISTA ir
        # rc 0 — kitaip jis tyliai raudonas CI ir tyliai žalias lokaliai.
        print(f"\nPRALEISTA: nėra playwright — B–D dalys (tikras puslapis) nematuotos; "
              f"A dalis: {sum(1 for ok, _ in results if ok)}/{len(results)} lūkesčių")
        return 0

    httpd, BASE = serve(args.keep)
    # Kelias į naršyklę: `CHROME_BIN` arba `~/.local/bin/google-chrome`, ir
    # PRIEŠ `launch()` patikrinama, ar jis egzistuoja. Čia anksčiau stovėjo
    # kietas autoriaus mašinos kelias, todėl CI (LL-304) ir bet kuri kita
    # mašina gaudavo `BrowserType.launch: … executable doesn't exist`, t. y.
    # KRITUSĮ zondą vietoj sąžiningo PRALEISTA (LL-303 1 punktas).
    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    if not pathlib.Path(chrome).exists():
        if not args.keep:
            httpd.shutdown()
        print(f"\nPRALEISTA: nėra naršyklės {chrome} (nustatyk CHROME_BIN) — "
              "B–D dalys (tikras puslapis) nematuotos; "
              f"A dalis: {sum(1 for ok, _ in results if ok)}/{len(results)} lūkesčių")
        return 0
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                executable_path=chrome, args=["--no-sandbox"]
            )
            ctx = browser.new_context(viewport=VIEWPORT, device_scale_factor=1)
            ctx.add_init_script(check_view.BRAVE_INIT)
            page = ctx.new_page()
            page.goto(BASE + "content/lt/grade-01/index.json")  # serveris gyvas
            for part in (part_b, part_c):
                page.goto(BASE + "#/modulis/1/" + ROUTE, wait_until="domcontentloaded", timeout=25000)
                page.wait_for_selector(".task", timeout=12000)
                page.wait_for_timeout(500)
                part(page)
            browser.close()
    finally:
        if not args.keep:
            httpd.shutdown()

    bad = [w for ok, w in results if not ok]
    print(f"\nZondas: {len(results) - len(bad)}/{len(results)} lūkesčių įvykdyta")
    if bad:
        for w in bad:
            print(f"  ✘ {w}")
    return 0 if not bad else 1


if __name__ == "__main__":
    raise SystemExit(main())
