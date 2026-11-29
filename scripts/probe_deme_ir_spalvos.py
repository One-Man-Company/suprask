#!/usr/bin/env python3
"""Elgsenos zondas: `01-spalva-ir-nuotaika` simuliacija (tikra naršyklė).

Kodėl šis failas egzistuoja
--------------------------
2026-11-29 (#628) ši simuliacija turėjo keturis defektus, kurių nė vienas
vartas nematė:

  * **LL-11 / LL-15** — žingsnis „Kas pasikeis?“ prašė ATSAKYMO, bet neturėjo
    nei pasirinkimo, nei teksto lauko: vienas mygtukas „Sakau“ nustatydavo
    `answered = true`, o spėjimas niekada nebuvo lyginamas su tuo, ką vaikas
    pamatė. Zondas tikrino, ar spėjimas tikrai egzistuoja ir atsakomas.
  * **LL-32 atvirkštinė pusė** — `.btn` turi autorinę `display`, kuri laimi
    prieš naršyklės `[hidden]`, todėl „Sakau“ po paspaudimo likdavo ekrane
    (matuota: `display:flex`, `hidden:true`, `visiblePixels:true`) ir antrą
    kartą perrašydavo `readout` į pradžią.
  * **LL-06** — spalvos etiketė buvo **11,5 px**, legenda **12,8 px**
    (matuota `check_view.py --sim-font-strict`), nors 1 klasėje skaitomas
    simuliacijos tekstas turi būti ≥ 14 px.
  * **LL-25** — modulis deklaruoja „nusakau, kaip pasikeitė įspūdis“, o
    modelis įspūdžio neįvardijo nė vienoje būsenoje: visi sakiniai sakė tik
    „formos tos pačios“.

Ką tikrina (be tinklo sąsajos, tik su `sim.config`)
--------------------------------------------------
 L1  Iki spėjimo spalvos **užrakintos** ir paspaudimas nieko nekeičia, o
     fokusas perkeliamas į spėjimą (LL-04 — užraktas su paaiškinimu).
 L2  Užraktas nuimamas po spėjimo; pasirinkimas matomas `aria-pressed`.
 L3  Dvi skirtingos spalvos be grįžimo **neįrašo pažangos** (LL-29).
 L4  Grįžimas į pirmą spalvą įrašo pažangą ir pasako, kad keitėsi spalva.
 L5  Klaidingas spėjimas (`forma`) pažangos NEUŽKERTA — modelis klaidos
     nebaudžia (P3), o atsakymas įvardija, kas pasikeitė.
 L6  „Iš naujo“ grąžina užraktą ir išvalo pasirinkimą (LL-17: būsena išvaloma).
 L7  Visi `sim.config` sakiniai, kuriems modelis gali parodyti, turi garso
     įrašą manifeste (LL-247: tai, ką vaikas skaito, turi būti ir girdima).
 L8  360 px: jokia horizontali slinktis, visi taikiniai ≥ 48 px, skaitomas
     simuliacijos tekstas ≥ 14 px, 0 konsolės klaidų.

Naudojimas:
    .venv/bin/python scripts/probe_deme_ir_spalvos.py      # pats pakelia serverį
    .venv/bin/python scripts/probe_deme_ir_spalvos.py --json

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
ROUTE = "daile/01-spalva-ir-nuotaika"
MODULE = ROOT / "content/lt/grade-01/daile/01-spalva-ir-nuotaika.json"
MANIFEST = ROOT / "assets/audio/lt/manifest.json"

# Visi matavimai atliekami puslapyje; rezultatas grąžinamas kaip JSON.
# Modelis tikrinamas TIK per `sim.config` raktus ir mygtukų duomenis, o ne per
# kietus spalvų ID — modulio pakeitimas zondo nekaltina be priežasties (LL-21).
DRIVE = r"""
async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const q = (s) => document.querySelector(s);
  const rd = () => (q("#sim-readout") || {}).textContent || "";
  const nt = () => (q("#sim-note") || {}).textContent || "";
  const colors = () => Array.from(document.querySelectorAll("[data-color]"));
  const guesses = () => Array.from(document.querySelectorAll("[data-guess]"));
  const locked = () => colors().every((b) => b.getAttribute("aria-disabled") === "true");
  const done = () => {
    const raw = localStorage.getItem("suprask:progress:v1");
    if (!raw) return null;
    const p = JSON.parse(raw);
    return ((p.modules || {})[MODULE_ID] || {}).simDone ?? null;
  };
  const out = {};

  out.initial = {
    colors: colors().length,
    guesses: guesses().length,
    locked: locked(),
    readout: rd(),
    note: nt(),
    activeIsGuess: !!(document.activeElement && document.activeElement.dataset
      && document.activeElement.dataset.guess !== undefined),
    simDone: done(),
  };

  /* L1 — užrakinta spalva: paspaudimas nieko nekeičia, o paaiškinimas pasakomas */
  if (colors()[1]) colors()[1].click();
  await sleep(140);
  out.l1 = {
    readoutUnchanged: rd() === out.initial.readout,
    note: nt(),
    activeIsGuess: !!(document.activeElement && document.activeElement.dataset
      && document.activeElement.dataset.guess !== undefined),
    simDone: done(),
  };

  /* L2 — spėjimas nuima užraktą ir lieka matomas kaip aria-pressed.
     Jei spėjimo mygtukų NĖRA (sena versija), tai yra defektas, o ne
     zondo lūžis — todėl grąžinama struktūra, o ne išimtis (LL-37). */
  const wrong = guesses().find((b) => b.dataset.guess !== "spalva") || guesses()[0];
  if (wrong) wrong.click();
  await sleep(150);
  out.l2 = {
    hasGuess: Boolean(wrong),
    locked: locked(),
    pressed: guesses().map((b) => b.getAttribute("aria-pressed")),
    chosen: wrong ? wrong.dataset.guess : null,
    readout: rd(),
  };

  /* L3 — dvi spalvos BE grįžimo: pažangos dar nėra */
  const pick = async (id) => {
    const b = colors().find((x) => x.dataset.color === id);
    if (!b) return { id, skipped: true, readout: rd(), note: nt().slice(0, 80), simDone: done() };
    b.click();
    await sleep(1500);
    return { id, readout: rd(), note: nt().slice(0, 80), simDone: done() };
  };
  const ids = colors().map((b) => b.dataset.color);
  const first = ids[0];
  const other = ids.find((x) => x !== first);
  out.l3 = await pick(other);
  out.l3.simDoneAfterTwo = done();

  /* L4 — grįžimas į pirmą: pažanga įrašoma ir sakoma, kas keitėsi */
  out.l4 = await pick(first);
  out.l4.simDoneAfterReturn = done();
  out.l4.mentionsColor = /spalv/i.test(out.l4.readout);

  /* L5 — klaidingas spėjimas neužkirto kelio (matuota aukščiau), o atsakymas
     kalba apie TAI, kas pasikeitė, o ne apie vaiko klaidą */
  out.l5 = { verdict: out.l4.readout, punished: /neteisingai|klaida|blogai/i.test(out.l4.readout) };

  /* L6 — „Iš naujo“ grąžina užraktą ir išvalo pasirinkimą */
  const resetBtn = q("#deme-reset");
  if (resetBtn) resetBtn.click();
  await sleep(160);
  out.l6 = {
    hasReset: Boolean(resetBtn),
    locked: locked(),
    pressed: guesses().map((b) => b.getAttribute("aria-pressed")),
    activeIsGuess: !!(document.activeElement && document.activeElement.dataset
      && document.activeElement.dataset.guess !== undefined),
  };

  /* L8 — matmenys ir skaitomas tekstas */
  const fontOf = (el) => (el ? +parseFloat(getComputedStyle(el).fontSize).toFixed(1) : null);
  out.l8 = {
    docScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    colors: colors().map((b) => {
      const r = b.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height),
               fs: fontOf(b.querySelector("span:last-child")) };
    }),
    guesses: guesses().map((b) => {
      const r = b.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), fs: fontOf(b) };
    }),
    legendFs: fontOf(Array.from(document.querySelectorAll(".sim-stage span"))
      .find((s) => s.textContent.trim() === LEGEND_WORD)),
    sceneTexts: Array.from(document.querySelectorAll(".sim-stage span"))
      .filter((s) => (s.textContent || "").trim())
      .map((s) => fontOf(s)),
  };
  return out;
}
"""


def serve() -> tuple[socketserver.TCPServer, str]:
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

    cfg = (json.loads(MODULE.read_text(encoding="utf-8")).get("sim") or {}).get("config") or {}
    sentences = cfg.get("sentences") or {}
    module_id = json.loads(MODULE.read_text(encoding="utf-8")).get("id") or "01-spalva-ir-nuotaika"
    legend_word = cfg.get("forma") or "Forma"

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
    data: dict = {}
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            ctx = browser.new_context(viewport={"width": 360, "height": 780})
            page = ctx.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)[:200]))
            page.on("console", lambda m: errors.append("console: " + m.text[:200])
                    if m.type == "error" else None)
            page.goto(f"{base}#/modulis/1/{ROUTE}", wait_until="networkidle")
            page.wait_for_timeout(700)
            driver = DRIVE.replace("MODULE_ID", json.dumps(module_id)) \
                         .replace("LEGEND_WORD", json.dumps(legend_word))
            data = page.evaluate(driver)
            browser.close()
    finally:
        if httpd:
            httpd.shutdown()

    if not data:
        print("KLAIDA: puslapis negrąžino matavimų — simuliacija neįsikėlė", file=sys.stderr)
        return 1

    init = data.get("initial", {})
    check("L0 spalvos ir spėjimai sukurti iš sim.config",
          init.get("colors") == len(cfg.get("colors") or [])
          and init.get("guesses") == len(cfg.get("guess") or []),
          f"spalvos {init.get('colors')}, spėjimai {init.get('guesses')}")
    check("L0 iki veiksmo pažangos nėra", init.get("simDone") in (None, False),
          f"simDone={init.get('simDone')}")

    l1 = data.get("l1", {})
    check("L1 užrakinta spalva nekeičia ekrano",
          init.get("locked") is True and l1.get("readoutUnchanged") is True,
          f"užrakinta={init.get('locked')}, readout nepakito={l1.get('readoutUnchanged')}")
    check("L1 užraktas paaiškinamas, o fokusas perkeliamas į spėjimą",
          bool(l1.get("note")) and l1.get("activeIsGuess") is True,
          f"note={l1.get('note')!r}, fokusas spėjime={l1.get('activeIsGuess')}")

    l2 = data.get("l2", {})
    pressed_true = [p for p in (l2.get("pressed") or []) if p == "true"]
    check("L2 spėjimas egzistuoja, nuima užraktą ir lieka matomas (LL-11)",
          l2.get("hasGuess") is True and l2.get("locked") is False and len(pressed_true) == 1,
          f"užrakinta={l2.get('locked')}, aria-pressed={l2.get('pressed')}")

    l3 = data.get("l3", {})
    check("L3 dvi spalvos BE grįžimo pažangos neįrašo (LL-29)",
          l3.get("simDone") in (None, False) and data.get("l3", {}).get("simDoneAfterTwo") in (None, False),
          f"simDone po antros spalvos={l3.get('simDoneAfterTwo')}")
    check("L3 antroji spalva pasakyta iš sim.config",
          (l3.get("readout") or "") in set(sentences.get(k) for k in sentences),
          f"readout={l3.get('readout')!r}")

    l4 = data.get("l4", {})
    check("L4 grįžimas į pirmą spalvą įrašo pažangą (LL-17)",
          l4.get("simDoneAfterReturn") is True,
          f"simDone={l4.get('simDoneAfterReturn')}")
    check("L4 atsakymas įvardija, kas pasikeitė",
          l4.get("mentionsColor") is True and (l4.get("readout") or "") in set(sentences.values()),
          f"readout={l4.get('readout')!r}")

    l5 = data.get("l5", {})
    check("L5 klaidingas spėjimas nebaudžiamas, o paaiškinamas (P3)",
          l5.get("punished") is False,
          f"verdict={l5.get('verdict')!r}")

    l6 = data.get("l6", {})
    check("L6 „Iš naujo“ grąžina užraktą ir išvalo pasirinkimą",
          l6.get("hasReset") is True and l6.get("locked") is True and all(p == "false" for p in (l6.get("pressed") or []))
          and l6.get("activeIsGuess") is True,
          f"užrakinta={l6.get('locked')}, pressed={l6.get('pressed')}")

    # L7 — kiekvienas modelio parodomas sakinys turi garso įrašą (LL-247).
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    evidence = [sentences.get("start"), sentences.get("verdictRight"),
                sentences.get("verdictWrong"), sentences.get("guessDone")]
    evidence += [sentences.get(k) for k in sentences if k in
                 {c.get("id") for c in cfg.get("colors") or []}]
    evidence += [sentences.get(f"vel-{c.get('id')}") for c in cfg.get("colors") or []]
    missing = [t for t in evidence if t and t not in manifest]
    check("L7 kiekvienas rodomas ir girdimas sakinys turi įrašą",
          not missing, f"be įrašo: {missing}" if missing else f"patikrinta {len([e for e in evidence if e])}")

    l8 = data.get("l8", {})
    check("L8 360 px: nėra horizontalios slinkties", l8.get("docScroll") == 0,
          f"slinktis={l8.get('docScroll')} px")
    targets = (l8.get("colors") or []) + (l8.get("guesses") or [])
    too_small = [t for t in targets if (t.get("h") or 0) < 48 or (t.get("w") or 0) < 48]
    check("L8 visi taikiniai ≥ 48 px abiem ašimis", not too_small,
          f"per maži: {too_small}" if too_small else f"{len(targets)} taikiniai")
    fonts = [f for f in (l8.get("sceneTexts") or []) if f]
    low = [f for f in fonts if f < 14]
    check("L8 skaitomas simuliacijos tekstas ≥ 14 px (LL-06)", not low,
          f"mažiausias={min(fonts) if fonts else None} px" + (f", per maži: {low}" if low else ""))
    check("L8 0 konsolės klaidų", not errors, f"{errors[:2]}" if errors else "")

    failed = [c for c in checks if not c["ok"]]
    if args.json:
        print(json.dumps({"checks": checks, "data": data}, ensure_ascii=False, indent=2))
    print()
    if failed:
        print(f"PROBLEMŲ: {len(failed)} iš {len(checks)}", file=sys.stderr)
        return 1
    print(f"✔ {len(checks)}/{len(checks)} lūkesčiai išpildyti")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
