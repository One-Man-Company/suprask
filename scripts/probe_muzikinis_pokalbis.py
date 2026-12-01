#!/usr/bin/env python3
"""Elgsenos zondas: `07-muzikinis-pokalbis` simuliacija (tikra naršyklė).

`check_view.py` matuoja **matomumą** (ar telpa, ar ≥ 48 px, ar nėra slinkties),
bet nemato modelio elgsenos — o būtent elgsena čia yra mokymosi esmė. Modulio
klaidinga nuostata yra „atsakyti reiškia tiksliai pakartoti klausimą“; modelis
turi parodyti priešingai: aidas yra pradžia, o atsakymas — ta pati keturių
dūžių aikštė su kita fraze.

Zondas tikrina:

 1. **Pradinė būsena** — atsakymo juosta lygi `sim.config.question` (t. y.
    vaikas pirmiausia išgirsta mėgdžiojimą, kaip sako programa), o pažanga dar
    nepažymėta.
 2. **Aidas** — pirmas pokalbis, kai frazė nepakeista, baigiasi tekstu
    „Aidas…“, o `simDone` **lieka** `false` (LL-18: aidas nėra klaida, bet ir
    ne tikslas; LL-29: pažanga ne po pirmo žingsnio).
 3. **Atsakymas** — pakeitus vieną dūžį ir paleidus pokalbį, tekstas sako
    „Atsakymas…“, o `simDone` tampa `true`.
 4. **Dūžių skaičius nekinta** — abiejose juostose visą laiką lygiai keturi
    langeliai (klaidingos nuostatos „atsakymas gali būti bet kokio ilgio“
    kontrolė).
 5. **Tyla** — visas atsakymas iš eilės perjungiamas į tylą: tekstas sako, kad
    atsakymo nebuvo, o `simDone` neatsiranda (LL-141: trys baigtys, ne dvi).
 6. **Garsas atitinka paveikslą** — su instrumentuotu `AudioContext` užrašomi
    suplanuoti dažniai ir lyginami su tuo, kas parašyta juostose (LL-225).
 7. **Pranešimų skaičius** — `#sim-readout` per vieną pokalbį keičiasi tiek
    kartų, kiek skirtingų reikšmių, o ne kiekvieną kadrą (LL-14).
 8. **Geometrija** — 360 px pločio lange nėra horizontalios slinkties, o
    atsakymo langeliai ≥ 48 px.

Naudojimas:
    python3 scripts/probe_muzikinis_pokalbis.py            # pats pakelia serverį
    python3 scripts/probe_muzikinis_pokalbis.py --json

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
ROUTE = "muzika/07-muzikinis-pokalbis"
MODULE = ROOT / "content/lt/grade-01/muzika/07-muzikinis-pokalbis.json"
BEATS = 4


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

    cfg = (json.loads(MODULE.read_text(encoding="utf-8")).get("sim") or {}).get("config") or {}
    notes = {n["id"]: int(round(n["hz"])) for n in cfg.get("notes") or []}
    question = [n for n in (cfg.get("question") or []) if n][:BEATS]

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
            page.wait_for_selector("#mp-a button", timeout=15000)
            page.wait_for_timeout(400)

            answer_js = ("() => [...document.querySelectorAll('#mp-a button .mp-name')]"
                         ".map(e => e.textContent.trim())")
            count_js = "() => document.querySelectorAll('#mp-a button').length"
            readout_js = "() => document.querySelector('#sim-readout').textContent.trim()"
            note_js = "() => document.querySelector('#sim-note').textContent.trim()"
            done_js = ("() => { try { const raw = localStorage.getItem('suprask:progress:v1');"
                       " if (!raw) return false; const m = JSON.parse(raw).modules || {};"
                       " return !!(m['07-muzikinis-pokalbis'] || {}).simDone; } catch (e) { return false; } }")

            def beat_name(index: int) -> str:
                return page.evaluate(
                    f"() => (document.querySelectorAll('#mp-a button .mp-name')[{index}] || {{}}).textContent")

            def cycle_to_silence(index: int) -> None:
                for _ in range(8):
                    if beat_name(index).strip().lower() == "tyla":
                        return
                    page.click(f"#mp-a button:nth-child({index + 1})")
                    page.wait_for_timeout(90)

            def play_and_wait() -> None:
                page.click("#mp-play")
                page.wait_for_timeout(BEATS * 520 * 2 + 1200)

            # 1. Pradinė būsena — atsakymas lygus klausimui, pažanga nepažymėta
            initial = page.evaluate(answer_js)
            labels = {n["id"]: n["label"] for n in cfg.get("notes") or []}
            check("1 pradinė atsakymo frazė = klausimas",
                  initial == [labels.get(k, k) for k in question],
                  f"{initial} (laukta {[labels.get(k, k) for k in question]})")
            check("1b pradžioje pažanga nepažymėta", page.evaluate(done_js) is False,
                  f"simDone={page.evaluate(done_js)}")
            check("1c abi juostos po keturis dūžius",
                  page.evaluate(count_js) == BEATS and len(initial) == BEATS,
                  f"{page.evaluate(count_js)} ir {len(initial)}")

            # 2. Aidas: frazė nepakeista
            page.evaluate("() => { window.__tones = []; }")
            play_and_wait()
            echo_text = page.evaluate(readout_js)
            echo_tones = page.evaluate("() => window.__tones.slice()")
            check("2 aidas atpažįstamas žodžiu", echo_text.lower().startswith("aidas"),
                  f"„{echo_text}“")
            check("2b aidas nepažymi pažangos", page.evaluate(done_js) is False,
                  f"simDone={page.evaluate(done_js)}")
            want = [notes[k] for k in question if k in notes] * 2
            check("2c garsas atitinka abi juostas (LL-225)", echo_tones == want,
                  f"{echo_tones} (laukta {want})")

            # 3. Atsakymas: pakeistas vienas dūžys
            page.click("#mp-a button:nth-child(2)")
            page.wait_for_timeout(150)
            changed = page.evaluate(answer_js)
            check("3 pakeistas lygiai vienas dūžys",
                  sum(1 for a, b in zip(changed, initial) if a != b) == 1,
                  f"{changed}")
            play_and_wait()
            answer_text = page.evaluate(readout_js)
            check("3b atsakymas atpažįstamas žodžiu",
                  answer_text.lower().startswith("atsakymas"), f"„{answer_text}“")
            check("3c atsakymas pažymi pažangą", page.evaluate(done_js) is True,
                  f"simDone={page.evaluate(done_js)}")
            check("3d pažanga — viena žyma", page.evaluate("() => document.querySelectorAll('.sim-goal').length") == 1,
                  f"žymų {page.evaluate('() => document.querySelectorAll(\".sim-goal\").length')}")

            # 4. Dūžių skaičius nepakito
            check("4 po keitimo vis dar keturi dūžiai", page.evaluate(count_js) == BEATS,
                  f"{page.evaluate(count_js)}")

            # 5. Tyla: visas atsakymas be gaidų
            for i in range(BEATS):
                cycle_to_silence(i)
            silent = page.evaluate(answer_js)
            play_and_wait()
            silence_text = page.evaluate(readout_js)
            check("5 tylos atvejis turi savo tekstą",
                  [s.lower() for s in silent] == ["tyla"] * BEATS
                  and silence_text.lower().startswith("tyla"),
                  f"{silent} → „{silence_text}“")

            # 5b. „Abu drauge“ — prieštaraujantis pavyzdys (LL-28).
            # Kiekviena `teacher.misconceptions` nuostata turi turėti atitikmenį
            # modelyje: čia parodoma, kad dvi frazės TĄ PAČIĄ akimirką susilieja ir
            # pokalbio nebelieka. Tikrinama: (1) tekstas sako „drauge“, (2) abi
            # juostos šviečia tuo pačiu dūžiu (laikas tas pats, ne dvi eilės),
            # (3) paveikslo langeliai nepakito nė vienu, (4) pažanga neįrašoma.
            # Atsakymas pirmiausia grąžinamas į klausimo kopiją, kad abi frazės
            # tikrai skambėtų — kitaip matuotume tylos atvejį (LL-40: matuok tai,
            # ką nori įrodyti, o ne tai, kas liko nuo praėjusio žingsnio).
            page.evaluate("() => { try { localStorage.removeItem('suprask:progress:v1'); } catch (e) {} }")
            page.click("#mp-reset")
            page.wait_for_timeout(150)
            before_cells = page.evaluate(answer_js)
            page.evaluate("() => { window.__tones = []; }")
            page.click("#mp-together")
            page.wait_for_timeout(180)
            pairs = page.evaluate("""() => {
              const on = (sel) => [...document.querySelectorAll(sel)]
                .map((el) => getComputedStyle(el).borderColor === getComputedStyle(el).getPropertyValue('--accent-press')
                  || el.style.boxShadow !== 'none');
              return on('#mp-q [data-q]').map((v, i) => [v, on('#mp-a button')[i]]);
            }""")
            page.wait_for_timeout(BEATS * 520 + 900)
            together_text = page.evaluate(readout_js)
            together_tones = page.evaluate("() => window.__tones.slice()")
            after_cells = page.evaluate(answer_js)
            # Klausimas ir atsakymas po atstatymo sutampa, tad tikimasi dviejų
            # balsų KIEKVIENAM dūžiui, kuriame yra gaida.
            want_tones = 2 * sum(1 for k in question if k in notes)
            check("5b „Abu drauge“ — prieštaraujantis pavyzdys",
                  together_text.lower().startswith("abu drauge")
                  and after_cells == before_cells
                  and page.evaluate(done_js) is False
                  and len(together_tones) == want_tones,
                  f"„{together_text}“, {len(together_tones)} tonai (laukta {want_tones}), langeliai "
                  f"{'nepakito' if after_cells == before_cells else 'PASIKAITĖ'}, simDone={page.evaluate(done_js)}")
            check("5c abi juostos šviečia drauge (tas pats laikas, ne dvi eilės)",
                  any(q and a for q, a in pairs), f"{pairs}")

            # 6. Pranešimų skaičius per vieną pokalbį
            page.reload(wait_until="domcontentloaded")
            page.wait_for_selector("#mp-a button", timeout=15000)
            page.wait_for_timeout(300)
            page.evaluate("""() => {
              window.__mut = 0;
              const el = document.querySelector('#sim-readout');
              new MutationObserver((m) => { window.__mut += m.length; })
                .observe(el, { childList: true, characterData: true, subtree: true });
            }""")
            page.click("#mp-a button:nth-child(4)")
            page.wait_for_timeout(120)
            page.click("#mp-play")
            page.wait_for_timeout(BEATS * 520 * 2 + 1200)
            mutations = page.evaluate("() => window.__mut")
            check("6 #sim-readout be kadrinio triukšmo (LL-14)", mutations <= 8,
                  f"{mutations} mutacijos per pokalbį")

            # 6b. „Sustabdyk“ tikrai sustabdo, o ne paleidžia iš naujo (LL-17)
            page.evaluate("() => { try { localStorage.removeItem('suprask:progress:v1'); } catch (e) {} }")
            page.click("#mp-a button:nth-child(3)")
            page.wait_for_timeout(120)
            page.click("#mp-play")
            page.wait_for_timeout(700)
            label_mid = page.evaluate("() => document.querySelector('#mp-play').textContent.trim()")
            page.click("#mp-play")
            page.wait_for_timeout(200)
            label_after = page.evaluate("() => document.querySelector('#mp-play').textContent.trim()")
            stop_text = page.evaluate(readout_js)
            page.wait_for_timeout(BEATS * 520 * 2 + 900)
            stopped_text = page.evaluate(readout_js)
            check("6b „Sustabdyk“ sustabdo ir neįrašo pažangos",
                  label_mid.lower().startswith("sustabdyk")
                  and label_after.lower().startswith("pokalbis")
                  and stop_text == stopped_text
                  and page.evaluate(done_js) is False,
                  f"„{label_mid}“ → „{label_after}“, tekstas „{stop_text}“ → „{stopped_text}“, simDone={page.evaluate(done_js)}")

            # 7. Geometrija 360 px
            box = page.evaluate("""() => {
              const b = document.querySelector('#mp-a button').getBoundingClientRect();
              return [Math.round(b.width), Math.round(b.height),
                      document.documentElement.scrollWidth, window.innerWidth];
            }""")
            check("7 langelis ≥ 48 px, be horizontalios slinkties",
                  box[0] >= 48 and box[1] >= 48 and box[2] <= box[3],
                  f"langelis {box[0]}×{box[1]} px, slinktis {box[2]} ≤ {box[3]}")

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
    raise SystemExit(main())
