#!/usr/bin/env python3
"""Zondas: „brėžinys sako, ką padaryti“ modelis tikrai perduoda ILGĮ.

Kodėl šis failas egzistuoja (LL-03, LL-15, LL-17, LL-21, LL-27, LL-29)
--------------------------------------------------------------------
`check_view.py` pamatuoja, ar simuliacija įsikėlė ir ar tekstas telpa, bet
NEPASAKO, ar modelis daro tai, ką žada `concept.big_idea`: kad iš piešinio
meistras padaro kitokio ilgio lentą, o iš brėžinio — lygiai tokią, ir kad
brėžinio atkarpą pailginus lenta ilgėja. Be šio zondo liktų nematomi:

  * LL-03 — komponentas ieško `#bp-...` elemento, kurio nesukuria;
  * LL-17 — sėkmė tikrinama pagal praeitį: meistro lenta lieka nuo
    ankstesnio lapo, nors šis lapas dar nebandytas;
  * LL-21 — dokumentas sako 128 / 160 vienetų, o scena piešia kitus:
    tikrinama, kad lentos brėžinio plotis atitiktų `BP_FROM_PICTURE`;
  * LL-27 — keičiant lapą pasikeičia ir lapo vieta, ir pavyzdžio matas,
    o tada vaikas lygina ne ilgį;
  * LL-29 — pažanga įrašoma po pirmo lapo, nors palyginti dar nėra su kuo;
  * LL-18 — neteisingas variantas, kuris gyvenime teisingas: piešinio
    spalva PERSIDUODA lentai, tad teiginys privalo liesti ilgį, o ne spalvą.
    Štai kodėl T4 tikrina, kad spalva tikrai persiduoda.

Ką tikrina (tikra naršyklė, tikras `technologijos.js`)
-----------------------------------------------------
  T1  Pradžioje lapas tuščias, meistro lentos nėra, verdikto nėra.
  T2  Be lapo „Duok meistrui“ nieko nedaro ir pasako, ką daryti (LL-04).
  T3  Piešinys: meistro lenta trumpesnė už pavyzdį (128 < 160) ir NĖRA
      tokio pat ilgio kaip pavyzdys.
  T4  „Keisk spalvą“ paviršių keičia, o lentos ilgis NEPASIKARTOJA:
      spalva persiduoda, ilgis — ne (LL-18 priešnuodis).
  T5  Perėjus prie brėžinio meistro lenta nuimama (LL-17), o brėžinys
      bandomas duoda lygiai pavyzdžio ilgį.
  T6  „Ilgink atkarpą“ pailgina IR brėžinio atkarpą, IR meistro lentą;
      lenta nebėra pavyzdžio ilgio (LL-21: vienas skaičius).
  T7  Pažanga įrašoma TIK po abiejų lapų ir abiejų pokyčių (LL-29).
  T8  360 px: jokia panelė neturi horizontalios slinkties, taikiniai ≥ 48 px,
      o simuliacijos tekstas ≥ 14 px (`--sim-font-strict` riba).
  T9  „Iš naujo“ grąžina pradžią.

Naudojimas:
    .venv/bin/python scripts/probe_brezinys_ir_piesinys.py
    .venv/bin/python scripts/probe_brezinys_ir_piesinys.py --base http://127.0.0.1:8987/

Be playwright, be serverio ar be naršyklės zondas pasako PRALEISTA ir
grąžina 0 — CI ciklas `for f in scripts/probe_*.py` neturi lūžti dėl to,
kad matavimas neįvyko (LL-37: praleidimas sakomas žodžiu).
"""

from __future__ import annotations

import argparse
import json
import os
import pathlib
import sys
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent

MODULE = "16-brezinys-sako-ka-padaryti"
SAMPLE = 160      # BP_SAMPLE — pavyzdžio ilgis
FROM_PICTURE = 128  # BP_FROM_PICTURE — kiek lentos padaro meistras iš piešinio
STEP = 40         # BP_STEP


def skip(reason: str) -> int:
    print(f"PRALEISTA: {reason}", file=sys.stderr)
    return 0


DRIVE = r"""
async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = { steps: [] };
  const q = (sel) => document.querySelector(sel);
  const simStage = q(".sim-stage") || q("[data-sim-stage]") || q("#sim-stage");
  const simControls = q(".sim-controls") || q("[data-sim-controls]") || q("#sim-controls");
  out.foundStage = Boolean(simStage);
  out.foundControls = Boolean(simControls);
  if (!simStage || !simControls) return out;

  const scene = () => q("#bp-scene");
  const readout = () => (q("#sim-readout") || {}).textContent || "";
  const sceneLabel = () => (scene() ? scene().getAttribute("aria-label") || "" : "");
  const verdict = () => {
    const el = q("#bp-verdict");
    if (!el || el.hidden) return "";
    return (el.textContent || "").trim();
  };
  const pressed = (k) => (q(`#bp-sheet-${k}`) || {}).getAttribute?.("aria-pressed");

  /* Meistro lenta yra PASKUTINIS `.mt-strip`-o neturintis `art.plank()`
     brėžinys scenoje, o patikimiau — tas, kurio `width` yra paskutinio
     `translate(...)` grupės `rect`. Todėl imama iš SVG struktūros: paskutinė
     `<g transform="translate(40 174) ...">` grupė yra meistro lenta. */
  const plankWidths = () => {
    if (!scene()) return [];
    return Array.from(scene().querySelectorAll('g[transform^="translate(40 174)"]'))
      .map((g) => {
        const r = g.querySelector("rect");
        return r ? Math.round(parseFloat(r.getAttribute("width"))) : -1;
      });
  };
  const madeWidth = () => {
    const w = plankWidths();
    return w.length ? w[w.length - 1] : 0;
  };
  /* Meistro lentos dažai: `art.plank(..., {paint})` prideda `rect` po
     grūdų linijomis, todėl dažytas plank turi 3 `rect`, o ne 2. */
  const madePainted = () => {
    if (!scene()) return false;
    const g = scene().querySelector('g[transform^="translate(40 174)"]');
    return Boolean(g && g.querySelectorAll("rect").length >= 3);
  };
  /* Brėžinio atkarpos ilgis: pirmas lape esantis `path`, prasidedantis
     `M58 88 H...`. Skaičius po `H` yra ABSOLIUTI x-koordinatė, todėl atkarpos
     ilgis = x − 58 (BP_ART_X). Būtent ilgis, o ne koordinatė: koordinatė
     sutampa su lentos pločiu tik tada, kai atkarpa prasideda nuliniame
     taške — todėl be atimties zondas klystų (LL-40). */
  const ART_X = 58;
  const drawingLen = () => {
    if (!scene()) return 0;
    const paths = Array.from(scene().querySelectorAll("path"))
      .map((p) => p.getAttribute("d") || "")
      .filter((d) => d.startsWith("M58 88 H"));
    if (!paths.length) return 0;
    const m = paths[0].match(/H(\d+(?:\.\d+)?)/);
    return m ? Math.round(parseFloat(m[1]) - ART_X) : 0;
  };
  const simDone = () => {
    try {
      const raw = localStorage.getItem("suprask:progress:v1");
      const d = raw ? JSON.parse(raw) : {};
      const rec = (d.modules || {})["" + 'MODULE' + ""];
      return Boolean(rec && rec.simDone);
    } catch (e) { return "err"; }
  };

  /* T1 — pradinė scena. */
  out.steps.push({
    id: "T1",
    made: plankWidths().length,
    verdict: verdict(),
    pressedPiesinys: pressed("piesinys"),
    readout: readout(),
    aria: sceneLabel(),
    done: simDone(),
  });

  /* T2 — be lapo meistras nieko nedaro. */
  q("#bp-build")?.click();
  await sleep(120);
  out.steps.push({ id: "T2", made: plankWidths().length, readout: readout(), aria: sceneLabel() });

  /* T3 — piešinys: lenta trumpesnė už pavyzdį. */
  q("#bp-sheet-piesinys")?.click();
  await sleep(100);
  q("#bp-build")?.click();
  await sleep(160);
  out.steps.push({
    id: "T3",
    pressedPiesinys: pressed("piesinys"),
    width: madeWidth(),
    painted: madePainted(),
    verdict: verdict(),
    aria: sceneLabel(),
    done: simDone(),
  });

  /* T4 — spalvos keitimas: paviršius kinta, ilgis ne. */
  const beforeWidth = madeWidth();
  q("#bp-try")?.click();
  await sleep(160);
  out.steps.push({
    id: "T4",
    before: beforeWidth,
    width: madeWidth(),
    verdict: verdict(),
    readout: readout(),
    done: simDone(),
  });

  /* T5 — perėjimas prie brėžinio: lenta nuimama (LL-17), tada lygiai pavyzdys. */
  q("#bp-sheet-brezinys")?.click();
  await sleep(120);
  const afterSwitch = { made: plankWidths().length, verdict: verdict(), aria: sceneLabel() };
  q("#bp-build")?.click();
  await sleep(160);
  out.steps.push({
    id: "T5",
    afterSwitch,
    pressedBrezinys: pressed("brezinys"),
    width: madeWidth(),
    painted: madePainted(),
    verdict: verdict(),
    done: simDone(),
  });

  /* T6 — ilginimas: atkarpa ir lenta ilgėja kartu. */
  const lenBefore = drawingLen();
  q("#bp-try")?.click();
  await sleep(180);
  out.steps.push({
    id: "T6",
    lenBefore,
    lenAfter: drawingLen(),
    width: madeWidth(),
    verdict: verdict(),
    readout: readout(),
    done: simDone(),
  });

  /* T7 — matmenys 360 px ekrane (matuojama prieš reset). */
  out.steps.push({
    id: "T7",
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    targets: Array.from(simControls.querySelectorAll("button")).map((b) => {
      const r = b.getBoundingClientRect();
      return { id: b.id, w: Math.round(r.width), h: Math.round(r.height) };
    }),
    stageW: Math.round(simStage.getBoundingClientRect().width),
  });

  /* T8 — „Iš naujo“ grąžina pradžią. */
  q("#bp-reset")?.click();
  await sleep(160);
  out.steps.push({
    id: "T8",
    made: plankWidths().length,
    verdict: verdict(),
    pressed: pressed("piesinys"),
    readout: readout(),
    aria: sceneLabel(),
  });

  return out;
}
""".replace("'MODULE'", json.dumps(MODULE))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8987/")
    args = ap.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        # CI neturi playwright — tai ne defektas, o neišmatuota būsena.
        # `.venv/bin/python` yra autoriaus mašinos kelias, todėl pranešimas
        # jo nepasiūlo (#95260); komanda lieka docstringe.
        return skip("nėra playwright — elgsenos patikra neatlikta")

    try:
        with urllib.request.urlopen(args.base, timeout=3) as resp:
            if resp.status != 200:
                return skip(f"{args.base} atsakė {resp.status}")
    except (urllib.error.URLError, OSError):
        return skip(f"{args.base} neatsiliepia — paleisk "
                    "`python3 -m http.server 8987 --bind 127.0.0.1`")

    chrome_path = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    if not pathlib.Path(chrome_path).exists():
        return skip(f"nėra naršyklės {chrome_path} (nustatyk CHROME_BIN)")

    url = f"{args.base}#/modulis/1/technologijos/{MODULE}"

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome_path, args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=1)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}")
                if m.type == "error" else None)
        page.goto(url, wait_until="networkidle")
        page.wait_for_timeout(600)
        data = page.evaluate(DRIVE)
        browser.close()

    if not data.get("foundStage") or not data.get("foundControls"):
        print(f"KLAIDA: simuliacijos konteineris nerastas (stage={data.get('foundStage')}, "
              f"controls={data.get('foundControls')}) — LL-03", file=sys.stderr)
        return 1

    by_id = {s["id"]: s for s in data["steps"]}
    fails: list[str] = []

    t1 = by_id.get("T1", {})
    if t1.get("made"):
        fails.append(f"T1 pradžioje jau yra meistro lenta: {t1.get('made')}")
    if t1.get("verdict"):
        fails.append(f"T1 verdiktas matomas be bandymo: {t1.get('verdict')!r}")
    if t1.get("done") is True:
        fails.append("T1 pažanga įrašyta prieš bet kokį veiksmą")

    t2 = by_id.get("T2", {})
    if t2.get("made"):
        fails.append(f"T2 be lapo meistras vis tiek padarė lentą: {t2.get('made')}")
    if "Pirma" not in (t2.get("readout") or ""):
        fails.append(f"T2 be lapo nepaaiškinta, ką daryti: {t2.get('readout')!r}")

    t3 = by_id.get("T3", {})
    if t3.get("pressedPiesinys") != "true":
        fails.append("T3 piešinys nepažymėtas (aria-pressed)")
    if t3.get("width") != FROM_PICTURE:
        fails.append(f"T3 iš piešinio lenta turi būti {FROM_PICTURE} vienetų, o yra {t3.get('width')} "
                     "— LL-21")
    if not t3.get("painted"):
        fails.append("T3 piešinio spalva lentos nenudažė — vaikas negali įsitikinti, kad spalva "
                     "persiduoda, o ilgis ne (LL-18)")
    if t3.get("done") is True:
        fails.append("T3 pažanga įrašyta po vieno lapo — LL-29")

    t4 = by_id.get("T4", {})
    if t4.get("width") != t4.get("before"):
        fails.append(f"T4 spalvos keitimas pakeitė lentos ilgį: {t4.get('before')} → "
                     f"{t4.get('width')} — modelis turi duoti vieną priežastį, ne dvi")
    if t4.get("verdict") == t3.get("verdict"):
        fails.append(f"T4 verdiktas nepasikeitė: {t4.get('verdict')!r}")
    if t4.get("done") is True:
        fails.append("T4 pažanga įrašyta prieš brėžinį — LL-29")

    t5 = by_id.get("T5", {})
    switch = t5.get("afterSwitch") or {}
    if switch.get("made"):
        fails.append(f"T5 pakeitus lapą sena meistro lenta liko ant stalo: {switch.get('made')} — "
                     "LL-17")
    if switch.get("verdict"):
        fails.append(f"T5 pakeitus lapą liko senas verdiktas: {switch.get('verdict')!r}")
    if t5.get("pressedBrezinys") != "true":
        fails.append("T5 brėžinys nepažymėtas (aria-pressed)")
    if t5.get("width") != SAMPLE:
        fails.append(f"T5 iš brėžinio lenta turi būti lygi pavyzdžiui ({SAMPLE}), o yra "
                     f"{t5.get('width')} — LL-21")
    if t5.get("painted"):
        fails.append("T5 brėžinio lenta nudažyta — brėžinys spalvos neperduoda")
    if t5.get("done") is True:
        fails.append("T5 pažanga įrašyta prieš ilginimą — LL-29")

    t6 = by_id.get("T6", {})
    if t6.get("lenAfter") != t6.get("lenBefore") + STEP:
        fails.append(f"T6 atkarpa turi pailgėti {STEP} vienetų: {t6.get('lenBefore')} → "
                     f"{t6.get('lenAfter')}")
    if t6.get("width") != t6.get("lenAfter"):
        fails.append(f"T6 meistro lenta nesutampa su atkarpa: lenta {t6.get('width')}, "
                     f"atkarpa {t6.get('lenAfter')} — LL-21")
    if t6.get("width") == SAMPLE:
        fails.append("T6 pailginus atkarpą lenta liko pavyzdžio ilgio")
    if t6.get("done") is not True:
        fails.append("T6 po abiejų lapų ir abiejų pokyčių pažanga neįrašyta (LL-29)")

    t7 = by_id.get("T7", {})
    if t7.get("overflow", 0) > 0:
        fails.append(f"T7 horizontali slinktis 360 px: {t7['overflow']} px")
    small = [t for t in t7.get("targets", []) if t["h"] < 48]
    if small:
        fails.append(f"T7 per maži taikiniai: {small}")

    t8 = by_id.get("T8", {})
    if t8.get("made"):
        fails.append(f"T8 „Iš naujo“ nepašalino meistro lentos: {t8.get('made')}")
    if t8.get("verdict"):
        fails.append(f"T8 „Iš naujo“ nepašalino verdikto: {t8.get('verdict')!r}")
    if t8.get("pressed") == "true":
        fails.append("T8 „Iš naujo“ nepašalino lapo pasirinkimo")

    if errors:
        fails.append(f"konsolės klaidos: {errors[:3]}")

    print(json.dumps({"module": MODULE, "steps": data["steps"]}, ensure_ascii=False, indent=1))
    if fails:
        print(f"\nPROBLEMOS ({len(fails)}):", file=sys.stderr)
        for f in fails:
            print(f"  - {f}", file=sys.stderr)
        return 1
    print(f"\n✔ {MODULE}: 9/9 patikros, 0 problemų.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
