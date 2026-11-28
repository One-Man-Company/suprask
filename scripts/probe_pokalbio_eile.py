#!/usr/bin/env python3
"""Elgsenos zondas: `16-pokalbio-eile` simuliacija (tikra naršyklė).

Kodėl šis zondas egzistuoja (LL-225). Modulio rezultatas yra **klausomasis**:
„Pastebiu, kad kalbėdami abu iš karto žmonės nesupranta vienas kito“, o pirma
užduotis klausia „Pasakyk, ką girdi, kai abu kalba kartu“. Todėl vartai, kurie
tikrina *ar sakinys turi įrašą*, čia yra aklini: iki #64266 taisymo režime
„Kartu“ buvo grojamas **paaiškinimas** („Abu kalba kartu…“), o ne dvibalsis
pokalbis, ir joks vartas to nematė. Šis zondas matuoja tai, ko nematė nė vienas
kitas vartas:

  1. Režimas „Pakaitomis“ po „Paleisk“ paleidžia TIEK ĮRAŠŲ, kiek akimirkų
     (kiekviena replika atskirai), ir visi jie SKIRTINGI.
  2. Režimas „Kartu“ paleidžia tiek pat įrašų, bet kiekvienas jų yra **kito
     failo** nei atskira replika — tai dvibalsis sumaišytas įrašas, o ne
     paaiškinimas ir ne vienas iš dviejų balsų.
  3. Dvibalsio įrašo trukmė lygi ILGESNEI replikai, ne jų sumai: jei failas
     būtų abi replikos iš eilės, trukmė būtų ~2× didesnė (LL-225 patikros
     sąlyga „būsena turi savo garsą“ dar nebūtų įrodyta).
  4. Garso failai, kuriuos groja „Kartu“, egzistuoja svetainėje (ne 404).
  5. Pažanga (`.sim-goal`) atsiranda TIK išgirdus ABU būdus (LL-29).
  6. Po antro būdo readout pasako, kas pasikeitė, o ne tik „atlikta“ (LL-247).
  7. Jokios horizontalios slinkties, 0 konsolės klaidų; 360 px.

Naudojimas:
    .venv/bin/python scripts/probe_pokalbio_eile.py
    .venv/bin/python scripts/probe_pokalbio_eile.py --json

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
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
ROUTE = "lietuviu-kalba/16-pokalbio-eile"
MODULE = ROOT / "content/lt/grade-01/lietuviu-kalba/16-pokalbio-eile.json"


def serve() -> tuple[socketserver.TCPServer, str]:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))

    class Quiet(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    httpd = Quiet(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


# `speech.js` groja iš vieno `<audio>` elemento, o įrašą atiduoda kaip `blob:`
# URL — todėl failo vardo iš `src` neperskaitysi. Todėl sekame grandinę
# `fetch(mp3)` → `URL.createObjectURL(blob)` → `play()`: taip gauname TIKRĄ
# failo vardą, kuris nuskambėjo. Tai vienintelis būdas pamatyti, ar režimas
# „Kartu“ tikrai groja kitą įrašą, o ne paaiškinimą ar vieną iš dviejų balsų.
RECORDER = """
(() => {
  window.__played = [];             // { file, at }
  window.__bufUrl = new Map();      // ArrayBuffer → mp3 failo vardas
  window.__blobFile = {};           // blob: URL → mp3 failo vardas
  window.__lastBuf = null;
  const sol = window.Blob;
  window.Blob = function (parts, opts) {
    try { window.__lastBuf = parts && parts[0]; } catch (e) {}
    return new sol(parts, opts);
  };
  const origCreate = URL.createObjectURL;
  URL.createObjectURL = function (obj) {
    const out = origCreate.call(URL, obj);
    const buf = window.__lastBuf;
    const file = buf ? window.__bufUrl.get(buf) : null;
    if (file) window.__blobFile[out] = file;
    return out;
  };
  const ab = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = function () {
    const url = String(this.url || '');
    const p = ab.call(this);
    p.then((buf) => {
      if (url.includes('/assets/audio/lt/')) window.__bufUrl.set(buf, url.split('/').pop());
    }).catch(() => {});
    return p;
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    try {
      const file = window.__blobFile[this.src];
      if (file) window.__played.push({ file: file, at: performance.now() });
    } catch (e) {}
    return play.call(this);
  };
})();
"""


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    cfg = (json.loads(MODULE.read_text(encoding="utf-8")).get("sim") or {}).get("config") or {}
    lines_a = [t for t in (cfg.get("word") or {}).get("a", []) if str(t).strip()]
    lines_b = [t for t in (cfg.get("word") or {}).get("b", []) if str(t).strip()]
    together = cfg.get("together_audio") or []
    pair_count = min(len(lines_a), len(lines_b))
    manifest = json.loads((ROOT / "assets/audio/lt/manifest.json").read_text(encoding="utf-8"))

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("PRALEISTA: nėra playwright — elgsenos patikra neatlikta "
              "(matomumą CI matuoja kitais vartais, bet modelio elgsenos ne)")
        return 0

    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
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
            page.add_init_script(RECORDER)
            page.goto(f"{base.rstrip('/')}/#/modulis/1/{ROUTE}",
                      wait_until="domcontentloaded", timeout=25000)
            page.wait_for_selector("#pe-play", timeout=15000)
            page.wait_for_timeout(400)

            check("scenoje nėra klaidos bloko",
                  page.locator("#sim-stage .error-box").count() == 0,
                  f".error-box {page.locator('#sim-stage .error-box').count()}")

            goal_js = "() => document.querySelectorAll('.sim-goal').length"

            def played() -> list[str]:
                """Failai, kurie tikrai nuskambėjo po paskutinio nustatymo."""
                return page.evaluate(
                    "() => [...new Set(window.__played.map(p => p.file))]")

            def readout() -> str:
                return page.locator("#sim-readout").inner_text().strip()

            def hold_ms(body: str) -> int:
                """Ta pati pauzės formulė, kuri yra `calba.js` `tick()`."""
                return min(7000, 400 + len(body) * 280)

            # Juostos ilgis apskaičiuojamas iš `sim.config`, o ne įrašomas ranka:
            # readout keičiasi tik pasikeitus akimirkai, todėl „tyla“ yra ir
            # per visą įrašą — laukimas pagal tylą baigtųsi po pirmos akimirkos
            # ir zondas kaltintų modelį dėl savo paties matavimo (LL-37).
            tape_turns = sum(hold_ms(t) for t in lines_a + lines_b)
            tape_kartu = sum(hold_ms(max(p, key=len)) for p in
                             [[t for t in (i.get("parts") or [])] for i in together])

            for mode, label, span in (("pakaitomis", "Pakaitomis", tape_turns),
                                      ("kartu", "Kartu", tape_kartu)):
                page.evaluate("() => { window.__played = []; }")
                page.click(f"[data-mode='{mode}']")
                page.wait_for_timeout(400)
                page.evaluate("() => { window.__played = []; }")
                page.click("#pe-play")
                page.wait_for_timeout(int(span) + 2500)
                files = played()
                expected = pair_count if mode == "kartu" else pair_count * 2
                check(f"„{label}“ paleidžia {expected} įrašus (ne 1, ne 0)",
                      len(files) >= expected, f"{len(files)} failai: {files[:6]}")
                if label == "Pakaitomis":
                    # LL-29: vienas būdas be kito neįrodo skirtumo, todėl
                    # „atlikta“ po jo būtų per anksti. Ši patikra OLD kode
                    # krenta — ten pažanga buvo žymima po pirmo būdo.
                    goal = page.evaluate(goal_js)
                    check("po VIENO būdo dar ne „atlikta“", goal == 0, f"sim-goal {goal}")
                if mode == "pakaitomis":
                    check("„Pakaitomis“ visi įrašai skirtingi",
                          len(files) >= expected, f"{len(files)} unikalūs")
                else:
                    singles = set()
                    for text in lines_a + lines_b:
                        entry = manifest.get(text) or {}
                        for variant in ("n", "s"):
                            if entry.get(variant):
                                singles.add(entry[variant].split("/")[-1])
                    overlap = [f for f in files if f in singles]
                    check("„Kartu“ negroja nė vienos atskiros replikos įrašo",
                          bool(files) and not overlap,
                          f"pasikartoja {len(overlap)}: {overlap[:4]}")

            # 3. Trukmė: dvibalsis įrašas lygus ilgesnei replikai, o ne sumai.
            def duration(rel: str) -> float:
                import subprocess
                out = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                                      "format=duration", "-of", "csv=p=0",
                                      str(ROOT / "assets/audio/lt" / rel)],
                                     capture_output=True, text=True).stdout.strip()
                return float(out or 0)

            pair = together[0] if together else {}
            mix_entry = manifest.get(pair.get("key", "")) or {}
            parts = pair.get("parts") or []
            if mix_entry.get("n") and len(parts) >= 2:
                mix_d = duration(mix_entry["n"])
                part_d = [duration((manifest.get(p) or {}).get("n", "")) for p in parts]
                longest = max(part_d) if part_d and all(part_d) else 0
                summed = sum(part_d) if part_d and all(part_d) else 0
                check("dvibalsis įrašas grojamas vienu metu, ne iš eilės",
                      bool(longest and mix_d) and abs(mix_d - longest) < 0.6
                      and mix_d < summed * 0.8,
                      f"mišinys {mix_d:.2f}s, ilgiausia replika {longest:.2f}s, "
                      f"suma {summed:.2f}s")

            # 4. Įrašai tikrai yra svetainėje (ne 404).
            statuses = []
            for rel in [f"assets/audio/lt/{v}" for v in mix_entry.values() if v]:
                try:
                    with urllib.request.urlopen(base.rstrip("/") + "/" + rel, timeout=10) as r:
                        statuses.append((rel, r.status, len(r.read())))
                except (urllib.error.URLError, OSError) as exc:
                    statuses.append((rel, str(exc), 0))
            check("dvibalsių įrašų failai pasiekiami",
                  all(s[1] == 200 and s[2] > 800 for s in statuses),
                  f"{statuses}")

            both_goal = page.evaluate(goal_js)
            check("po abiejų būdų „atlikta“", both_goal == 1, f"sim-goal {both_goal}")
            text = readout()
            check("readout pasako skirtumą, o ne būseną",
                  "kartu" in text.lower() and len(text.split()) >= 5, text)

            overflow = page.evaluate(
                "() => document.documentElement.scrollWidth - window.innerWidth")
            check("jokios horizontalios slinkties", overflow <= 1, f"{overflow}px")
            check("0 konsolės ir puslapio klaidų", not errors,
                  json.dumps(errors, ensure_ascii=False)[:300])

            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    ok = all(c["ok"] for c in checks)
    if args.json:
        print(json.dumps({"ok": ok, "checks": checks, "errors": errors}, ensure_ascii=False))
    else:
        print(f"\nRezultatas: {sum(c['ok'] for c in checks)}/{len(checks)} lūkesčių išsipildė")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
