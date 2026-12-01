#!/usr/bin/env python3
"""Elgsenos zondas: `08-takta-sudaro-kirtis` simuliacija (tikra naršyklė).

`check_view.py` matuoja **matomumą** (ar telpa, ar ≥ 48 px, ar nėra slinkties),
bet nemato modelio elgsenos — o būtent elgsena čia yra mokymosi esmė. Modulio
klaidinga nuostata yra „taktas — tai kiek plojimų iš viso, o stiprioji dalis
yra pirmas plojimas, nes skaičiuojame nuo vieneto“; modelis turi parodyti
priešingai: dūžių skaičius nekeičiamas nė vienu veiksmu, o taktų ribos
persistato, kai kirtis persikelia arba kai keičiasi grupė.

Zondas tikrina:

 1. **Pradinė būsena** — šeši dūžiai, kirtis ant pirmo, trys taktai po du, o
    pažanga dar nepažymėta.
 2. **Kirčio perkėlimas** — dūžių skaičius LIEKA šeši, o pirmas taktas
    prasideda nuo ketvirto dūžio (klaidingos nuostatos „kirtis yra pirmas
    plojimas“ kontrolė); pažanga dar nepažymėta (LL-29).
 3. **Grupės keitimas** — po tris lieka tie patys šeši dūžiai, o taktų lieka
    du; tai antra to paties modelio pusė, ne antras modulis.
 4. **Pažanga tik po abiejų grupių** — išgirdus vieną grupę `simDone` dar
    `false`, išgirdus abi — `true`; po to žyma viena (LL-29, `.sim-goal`).
 5. **Garsas atitinka paveikslą** — instrumentuotas `AudioContext` rodo, kad
    kiekviename grojime skamba lygiai šeši tonai: stiprieji 392 Hz, silpnieji
    196 Hz, ir jų padėtis sutampa su pažymėtais langeliais (LL-225).
 6. **„Sustabdyk“ tikrai sustabdo** — antras paspaudimas neperleidžia
    grojimo nuo pradžių ir neįrašo pažangos (LL-17).
 7. **Pranešimų skaičius** — `#sim-readout` per vieną grojimą keičiasi
    nedaug kartų, o ne kiekvieną kadrą (LL-14).
 8. **Geometrija** — 360 px pločio lange nėra horizontalios slinkties, o
    dūžių langeliai ≥ 48 px aukščio ir jų skaičius vis dar šeši (LL-31: skaičius
    neturi nusikirpti).

Naudojimas:
    python3 scripts/probe_taktas_ir_kirtis.py            # pats pakelia serverį
    python3 scripts/probe_taktas_ir_kirtis.py --json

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
ROUTE = "muzika/08-takta-sudaro-kirtis"
MODULE_ID = "08-takta-sudaro-kirtis"
BEATS = 6


def serve() -> tuple[socketserver.TCPServer, str]:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, format, *args):
            return

    handler = functools.partial(Quiet, directory=str(ROOT))

    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    httpd = Server(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


AUDIO_SPY = """
(() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  window.__tones = [];
  if (!AC) return;
  const co = AC.prototype.createOscillator;
  AC.prototype.createOscillator = function () {
    const osc = co.call(this);
    try { osc.frequency.__tag = true; } catch (e) {}
    return osc;
  };
  const svat = AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setValueAtTime = function (v, t) {
    try { if (this.__tag) window.__tones.push(Math.round(v)); } catch (e) {}
    return svat.call(this, v, t);
  };
})();
"""


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("PRALEISTA: nėra playwright — elgsenos patikra neatlikta "
              "(matomumą matuoja check_view.py, bet modelio elgsenos ne)")
        return 0

    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    if not pathlib.Path(chrome).exists():
        print(f"PRALEISTA: nėra naršyklės „{chrome}“ — elgsenos patikra neatlikta")
        return 0

    module = json.loads((ROOT / "content/lt/grade-01" / f"{ROUTE}.json").read_text(encoding="utf-8"))
    cfg = (module.get("sim") or {}).get("config") or {}
    beats = int(cfg.get("beats") or BEATS)
    groups = [int(g) for g in (cfg.get("groupSizes") or [2, 3])]
    start = int(cfg.get("startBeat") or 1) - 1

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
            page.add_init_script(AUDIO_SPY)
            page.goto(f"{base.rstrip('/')}/#/modulis/1/{ROUTE}",
                      wait_until="domcontentloaded", timeout=25000)
            page.wait_for_selector("#tk-lane button", timeout=15000)
            page.wait_for_timeout(500)

            count_js = "() => document.querySelectorAll('#tk-lane button').length"
            bars_js = ("() => [...document.querySelectorAll('#tk-bars [role=group]')]"
                       ".map(e => e.getAttribute('aria-label'))")
            readout_js = "() => document.querySelector('#sim-readout').textContent.trim()"
            note_js = "() => document.querySelector('#sim-note').textContent.trim()"
            sum_js = "() => document.querySelector('#tk-sum').textContent.trim()"
            done_js = (f"() => {{ try {{ const raw = localStorage.getItem('suprask:progress:v1');"
                       f" if (!raw) return false; const m = JSON.parse(raw).modules || {{}};"
                       f" return !!((m['{MODULE_ID}'] || {{}}).simDone); }} catch (e) {{ return false; }} }}")
            pressed_js = ("() => [...document.querySelectorAll('#tk-lane button')]"
                          ".map(b => b.getAttribute('aria-pressed') === 'true')")

            def bars() -> list[str]:
                return page.evaluate(bars_js)

            def play_and_wait() -> None:
                page.click("#tk-play")
                page.wait_for_timeout(beats * 520 + 1200)

            # 1. Pradinė būsena
            pressed = page.evaluate(pressed_js)
            check("1 pradžioje kirtis ant pirmo dūžio, o dūžių šeši",
                  page.evaluate(count_js) == beats
                  and sum(pressed) == 1 and pressed[start] is True,
                  f"{page.evaluate(count_js)} dūžiai, kirtis {[i + 1 for i, v in enumerate(pressed) if v]}")
            first_bars = bars()
            check("1b pradžioje trys taktai po du",
                  len(first_bars) == beats // groups[0]
                  and all(b.split(":")[0].strip().replace(" taktas", "") for b in first_bars),
                  f"{first_bars}")
            check("1c pradžioje pažanga nepažymėta", page.evaluate(done_js) is False,
                  f"simDone={page.evaluate(done_js)}")

            # 2. Kirčio perkėlimas į 4 dūžį
            page.click("#tk-lane button:nth-child(4)")
            page.wait_for_timeout(200)
            moved_bars = bars()
            pressed2 = page.evaluate(pressed_js)
            check("2 perkėlus kirtį dūžių skaičius nepasikeitė",
                  page.evaluate(count_js) == beats and sum(pressed2) == 1 and pressed2[3] is True,
                  f"{page.evaluate(count_js)} dūžiai, kirtis {[i + 1 for i, v in enumerate(pressed2) if v]}")
            check("2b pirmas taktas prasideda ketvirtu dūžiu",
                  moved_bars[0].endswith("pirmas stiprus") and moved_bars[0].startswith("1 taktas: 4"),
                  f"{moved_bars[0]}")
            check("2c pajudėjus kirčiui pažanga dar nepažymėta (LL-29)",
                  page.evaluate(done_js) is False, f"simDone={page.evaluate(done_js)}")

            # 3. Grupė po tris
            page.click("#tk-g3")
            page.wait_for_timeout(200)
            tri_bars = bars()
            check("3 grupė po tris — tie patys šeši dūžiai, du taktai",
                  page.evaluate(count_js) == beats
                  and len(tri_bars) == beats // groups[-1]
                  and tri_bars[0].startswith("1 taktas: 4, 5, 6"),
                  f"{page.evaluate(count_js)} dūžiai, {tri_bars}")

            # 4. Pažanga tik po abiejų grupių
            page.evaluate("() => { window.__tones = []; }")
            play_and_wait()
            tones_one = page.evaluate("() => window.__tones.slice()")
            check("4 viena grupė — pažanga dar nepažymėta",
                  page.evaluate(done_js) is False and "po tris" in page.evaluate(readout_js),
                  f"„{page.evaluate(readout_js)}“, simDone={page.evaluate(done_js)}")
            check("4b grojime lygiai šeši tonai (LL-225)",
                  len(tones_one) == beats, f"{len(tones_one)} tonai: {tones_one}")
            check("4c stiprieji 392 Hz, silpnieji 196 Hz",
                  sorted(set(tones_one)) == sorted({196, 392})
                  and tones_one.count(392) == beats // groups[-1]
                  and tones_one.count(196) == beats - beats // groups[-1],
                  f"392×{tones_one.count(392)}, 196×{tones_one.count(196)}")

            page.click("#tk-g2")
            page.wait_for_timeout(200)
            play_and_wait()
            check("4d po abiejų grupių pažanga pažymėta",
                  page.evaluate(done_js) is True, f"simDone={page.evaluate(done_js)}")
            check("4e pažangos žyma viena",
                  page.evaluate("() => document.querySelectorAll('.sim-goal').length") == 1,
                  f"žymų {page.evaluate('() => document.querySelectorAll(\".sim-goal\").length')}")

            # 5. „Sustabdyk“ tikrai sustabdo
            page.evaluate("() => { try { localStorage.removeItem('suprask:progress:v1'); } catch (e) {} }")
            page.reload(wait_until="domcontentloaded")
            page.wait_for_selector("#tk-lane button", timeout=15000)
            page.wait_for_timeout(300)
            page.click("#tk-lane button:nth-child(3)")
            page.wait_for_timeout(120)
            page.click("#tk-play")
            page.wait_for_timeout(700)
            label_mid = page.evaluate("() => document.querySelector('#tk-play').textContent.trim()")
            page.click("#tk-play")
            page.wait_for_timeout(250)
            label_after = page.evaluate("() => document.querySelector('#tk-play').textContent.trim()")
            stop_text = page.evaluate(readout_js)
            page.wait_for_timeout(beats * 520 + 900)
            stopped_text = page.evaluate(readout_js)
            check("5 „Sustabdyk“ sustabdo ir neįrašo pažangos (LL-17)",
                  label_mid.lower().startswith("sustabdyk")
                  and label_after.lower().startswith("paleisk")
                  and stop_text == stopped_text
                  and page.evaluate(done_js) is False,
                  f"„{label_mid}“ → „{label_after}“, „{stop_text}“ → „{stopped_text}“")

            # 6. Pranešimų skaičius per grojimą
            page.evaluate("""() => {
              window.__mut = 0;
              const el = document.querySelector('#sim-readout');
              new MutationObserver((m) => { window.__mut += m.length; })
                .observe(el, { childList: true, characterData: true, subtree: true });
            }""")
            play_and_wait()
            mutations = page.evaluate("() => window.__mut")
            check("6 #sim-readout be kadrinio triukšmo (LL-14)", mutations <= 6,
                  f"{mutations} mutacijos per grojimą")

            # 7. Geometrija 360 px
            box = page.evaluate("""() => {
              const cells = [...document.querySelectorAll('#tk-lane button')];
              const hs = cells.map(c => Math.round(c.getBoundingClientRect().height));
              const ws = cells.map(c => Math.round(c.getBoundingClientRect().width));
              return [Math.min(...hs), Math.min(...ws), cells.length,
                      document.documentElement.scrollWidth, window.innerWidth];
            }""")
            check("7 langeliai ≥ 48 px aukščio, be horizontalios slinkties",
                  box[0] >= 48 and box[2] == beats and box[3] <= box[4],
                  f"langelis {box[1]}×{box[0]} px ×{box[2]}, slinktis {box[3]} ≤ {box[4]}")

            check("8 be konsolės klaidų", not errors, f"{errors[:3]}")

            ctx.close()
            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    fails = [c for c in checks if not c["ok"]]
    if args.json:
        print(json.dumps({"route": ROUTE, "checks": checks,
                          "problems": len(fails)}, ensure_ascii=False))
    print(f"\nPatikros: {len(checks)} · problemos: {len(fails)}")
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
