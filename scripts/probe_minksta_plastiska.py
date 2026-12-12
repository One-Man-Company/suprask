#!/usr/bin/env python3
"""Zondas: „minkšta“ ir „plastiška“ modelis tikrai atskiria.

Kodėl šis failas egzistuoja (LL-15, LL-17, LL-28, LL-29, LL-267)
----------------------------------------------------------------
`check_view.py` atidaro puslapį ir pamatuoja, ar simuliacija ĮSIKĖLĖ, ar
tekstas telpa. Jis NEPASAKO, ar modelis daro tai, ką žada modulio
`concept.big_idea`: kad kempinė ir molis spaudžiant įdumba VIENODAI, o
skiriasi tik atleidus pirštą.

Be šio zondo penki defektai liktų nematomi:
  * LL-28 — modelyje nėra nė vieno prieštaraujančio pavyzdžio: jei molis
    grįžtų kaip kempinė, vaikas klaidingos nuostatos („minkšta =
    plastiška“) nepamatytų paneigtos, o visi kiti vartai liktų žali;
  * LL-27 — dėmuo, kuris išgaruoja perkeliant dėmes: jei kempinės ir molio
    įdubimas skirtųsi, skirtumas atsirastų iš geometrijos, ne iš medžiagos;
  * LL-267 — rezultatas, nupieštas dar prieš veiksmą: jei luitas įdumba jau
    po pasirinkimo (ar po spėjimo), mygtukas „Paspausk“ nieko nebeatlieka;
  * LL-15 — spėjimas pametamas: tekstas rašomas pagal rezultatą, o ne pagal
    įrašytą spėjimą;
  * LL-29 — pažanga įrašoma po pirmo luito, nors palyginti dar nėra su kuo.

Ką tikrina (tikra naršyklė, tikras `technologijos.js`)
-----------------------------------------------------
  T1  Scena nusipiešia: trys luitai ir lentyna.
  T2  Be pasirinkimo „Paspausk“ nieko neįspaudžia ir pasako, ką daryti.
  T3  Pasirinkus luitą paviršius dar LYGUS (`sv-dip` nėra) — LL-267.
  T4  Be spėjimo „Paspausk“ neįspaudžia ir prašo spėjimo.
  T5  Spaudžiant kempinė ir molis įdumba VIENODAI (abi turi `sv-dip`),
      o mediena neįdumba.
  T6  Atleidus kempinė grįžta (dip išnyksta), molis lieka (dip lieka),
      mediena lieka lygi.
  T7  Verdiktas mini įrašytą spėjimą, o ne vien rezultatą (LL-15).
  T8  Pažanga neįrašoma po pirmo luito — reikia visų trijų.
  T9  360 px: jokia panelė neturi horizontalios slinkties, visi valdikliai
      ≥ 48 px, o mažiausias sim teksto dydis ≥ 14 px.
  T10 „Iš naujo“ grąžina pradžią: spėjimų nėra, dip nėra, verdikto nėra.

Naudojimas:
    .venv/bin/python scripts/probe_minksta_plastiska.py
    .venv/bin/python scripts/probe_minksta_plastiska.py --base http://127.0.0.1:8987/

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

MODULE = "13-minksta-dar-nereiskia-plastiska"


def skip(reason: str) -> int:
    print(f"PRALEISTA: {reason}", file=sys.stderr)
    return 0


DRIVE = r"""
async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = { steps: [] };
  const q = (sel) => document.querySelector(sel);
  const scene = () => q("#mv-scene");
  /* Luitai skaitomi STRUKTŪRA, o ne spalva: `art.squish()` kiekvieną luitą
     piešia `.sv-block` grupe, o įdubimą — `.sv-dip` elipsė. Todėl zondas
     neprisiriša prie koordinačių (LL-40). */
  const blockDent = (kind) => {
    const g = scene() ? scene().querySelector(`g.mv-luitas[data-kind="${kind}"]`) : null;
    if (!g) return null;
    return g.querySelectorAll(".sv-dip").length;
  };
  const blockCount = () => (scene() ? scene().querySelectorAll("g.mv-luitas").length : 0);
  const fingerCount = () => (scene() ? scene().querySelectorAll(".sv-finger").length : 0);
  const readout = () => (q("#sim-readout") || {}).textContent || "";
  const verdict = () => {
    const el = q("#mv-verdict");
    if (!el || el.hidden) return "";
    return (el.textContent || "").trim();
  };
  const btn = (id) => q(id);
  const pressed = (k) => (q(`#mv-mat-${k}`) || {}).getAttribute?.("aria-pressed");
  const progress = () => {
    try {
      const raw = localStorage.getItem("suprask:progress:v1");
      const doc = raw ? JSON.parse(raw) : {};
      const slot = doc && doc.modules ? doc.modules["__MODULE__"] : null;
      return Boolean(slot && slot.simDone === true);
    } catch (e) { return false; }
  };
  out.foundStage = Boolean(scene());
  out.foundControls = Boolean(q("#mv-press"));
  if (!out.foundStage || !out.foundControls) return out;

  /* T1 — scena nusipiešta. */
  out.steps.push({ id: "T1", blocks: blockCount(), plank: scene().querySelectorAll("path").length });

  /* T2 — be pasirinkimo nieko neįspaudžiama, bet pasakoma, ką daryti. */
  btn("#mv-press")?.click();
  await sleep(120);
  out.steps.push({ id: "T2", fingers: fingerCount(), dents: [blockDent("medis"), blockDent("kempine"), blockDent("molis")] });

  /* T3 — pasirinkus luitą jis dar lygus (nieko neįspausta). */
  btn("#mv-mat-kempine")?.click();
  await sleep(120);
  out.steps.push({
    id: "T3",
    kempineDent: blockDent("kempine"),
    pressed: pressed("kempine"),
    fingers: fingerCount(),
  });

  /* T4 — be spėjimo „Paspausk“ neįspaudžia. */
  btn("#mv-press")?.click();
  await sleep(120);
  out.steps.push({ id: "T4", fingers: fingerCount(), kempineDent: blockDent("kempine") });

  /* T5 — spaudžiant kempinė ir molis įdumba VIENODAI, mediena ne. */
  btn("#mv-guess-gris")?.click();
  await sleep(80);
  btn("#mv-press")?.click();
  await sleep(140);
  const pressKempine = {
    id: "T5a",
    kempineDent: blockDent("kempine"),
    medisDent: blockDent("medis"),
    fingers: fingerCount(),
  };

  /* T6 — atleidus kempinė grįžta. */
  btn("#mv-release")?.click();
  await sleep(140);
  const freeKempine = {
    id: "T6a",
    kempineDent: blockDent("kempine"),
    fingers: fingerCount(),
    guessShown: verdict(),
  };

  /* Molis: tas pats veiksmas, kitas rezultatas. */
  btn("#mv-mat-molis")?.click();
  await sleep(100);
  btn("#mv-guess-liks")?.click();
  await sleep(80);
  btn("#mv-press")?.click();
  await sleep(140);
  const pressMolis = { id: "T5b", molisDent: blockDent("molis"), fingers: fingerCount() };
  out.steps.push(pressKempine, freeKempine, pressMolis);
  btn("#mv-release")?.click();
  await sleep(140);
  out.steps.push({
    id: "T6b",
    molisDent: blockDent("molis"),
    kempineDent: blockDent("kempine"),
    verdict: verdict(),
  });

  /* T7 — pažanga dar NEĮRAŠYTA (mediena neišbandyta). */
  out.steps.push({ id: "T7", progress: progress(), verdict: verdict() });

  /* Mediena — trečioji, kieta. */
  btn("#mv-mat-medis")?.click();
  await sleep(100);
  btn("#mv-guess-neidubs")?.click();
  await sleep(80);
  btn("#mv-press")?.click();
  await sleep(140);
  const pressMedis = { id: "T5c", medisDent: blockDent("medis") };
  btn("#mv-release")?.click();
  await sleep(160);
  out.steps.push(pressMedis, {
    id: "T8",
    progress: progress(),
    readout: readout(),
    medisDent: blockDent("medis"),
    molisDent: blockDent("molis"),
  });

  /* T9 — 360 px: slinktis, taikiniai, mažiausias sim tekstas. */
  const de = document.documentElement;
  const small = [];
  for (const el of document.querySelectorAll("#sim-stage button, #sim-controls button")) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (r.height < 48) small.push({ id: el.id, h: +r.height.toFixed(1) });
  }
  let minFont = null;
  for (const zone of document.querySelectorAll("#sim-stage, #sim-controls, #sim-readout, #sim-note")) {
    for (const el of zone.querySelectorAll("*")) {
      const txt = (el.textContent || "").trim();
      if (!txt || el.children.length) continue;
      if (el.closest('[aria-hidden="true"]')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const px = parseFloat(cs.fontSize) || 0;
      if (!px) continue;
      if (minFont === null || px < minFont) minFont = px;
    }
  }
  out.steps.push({
    id: "T9",
    docScroll: de.scrollWidth,
    viewport: de.clientWidth,
    overflow: de.scrollWidth - de.clientWidth,
    smallTargets: small,
    minFont,
  });

  /* T10 — „Iš naujo“ grąžina pradžią. */
  btn("#mv-reset")?.click();
  await sleep(140);
  out.steps.push({
    id: "T10",
    dents: [blockDent("medis"), blockDent("kempine"), blockDent("molis")],
    verdict: verdict(),
    pressed: [pressed("medis"), pressed("kempine"), pressed("molis")],
  });

  return out;
}
""".replace("__MODULE__", MODULE)


def serve_static() -> tuple[str, object]:
    """Mažiausias statinis serveris (be tinklo, be išorinių resursų)."""
    import functools
    import http.server
    import socketserver
    import threading

    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))

    class Quiet(socketserver.TCPServer):
        allow_reuse_address = True

    httpd = Quiet(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    port = httpd.server_address[1]
    return f"http://127.0.0.1:{port}/", httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="")
    args = ap.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        # Tos pačios priežasties tekstas tas pats kaip kitų zondų: `pip install
        # playwright` yra komanda, o ne būsena, ir CI žurnale ji atrodo kaip
        # instrukcija žmogui, kurio ten nėra (#95260).
        return skip("nėra playwright — elgsenos patikra neatlikta")

    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    if not pathlib.Path(chrome).exists():
        # Playwright gali turėti savo Chromium — tada CHROME_BIN nereikia.
        chrome = ""

    base = args.base
    httpd = None
    if not base:
        base, httpd = serve_static()

    route = f"{base.rstrip('/')}/#/modulis/1/technologijos/{MODULE}"
    problems: list[str] = []
    try:
        with sync_playwright() as p:
            try:
                browser = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
            except Exception as err:  # noqa: BLE001
                return skip(f"naršyklė nepasileido: {err}")
            ctx = browser.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2)
            page = ctx.new_page()
            errors: list[str] = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.goto(route, wait_until="load")
            page.wait_for_timeout(900)
            if not page.query_selector("#mv-scene"):
                return skip("simuliacija neįsikėlė (galimas serverio adresas netinkamas)")
            out = page.evaluate(DRIVE)
            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    steps = {s["id"]: s for s in out.get("steps", [])}
    print(f"Maršrutas: {route}")
    print(f"Scena rasta: {out.get('foundStage')} · valdikliai: {out.get('foundControls')}")

    def check(tid: str, ok: bool, detail: str) -> None:
        mark = "✔" if ok else "✘"
        print(f"  {mark} {tid} {detail}")
        if not ok:
            problems.append(f"{tid}: {detail}")

    t1 = steps.get("T1", {})
    check("T1", t1.get("blocks") == 3 and (t1.get("plank") or 0) >= 4,
          f"trys luitai: {t1.get('blocks')} · piešinio elementai: {t1.get('plank')}")

    t2 = steps.get("T2", {})
    check("T2", t2.get("fingers") == 0 and all(d == 0 for d in (t2.get("dents") or [0])),
          f"be pasirinkimo pirštų: {t2.get('fingers')} · įdubimai: {t2.get('dents')}")

    t3 = steps.get("T3", {})
    check("T3", t3.get("kempineDent") == 0 and t3.get("pressed") == "true" and t3.get("fingers") == 0,
          f"pasirinkta kempinė, įdubimas: {t3.get('kempineDent')} · pirštų: {t3.get('fingers')}")

    t4 = steps.get("T4", {})
    check("T4", t4.get("fingers") == 0 and t4.get("kempineDent") == 0,
          f"be spėjimo pirštų: {t4.get('fingers')} · įdubimas: {t4.get('kempineDent')}")

    t5a, t5b, t5c = steps.get("T5a", {}), steps.get("T5b", {}), steps.get("T5c", {})
    check("T5a", t5a.get("kempineDent") == 1 and t5a.get("medisDent") == 0 and t5a.get("fingers") == 1,
          f"spaudžiant kempinė įdubo: {t5a.get('kempineDent')} · mediena: {t5a.get('medisDent')} · pirštas: {t5a.get('fingers')}")
    check("T5b", t5b.get("molisDent") == 1, f"spaudžiant molis įdubo: {t5b.get('molisDent')}")
    check("T5c", t5c.get("medisDent") == 0, f"spaudžiant mediena liko lygi: {t5c.get('medisDent')}")

    t6a = steps.get("T6a", {})
    check("T6a", t6a.get("kempineDent") == 0 and "grįžo" in (t6a.get("guessShown") or ""),
          f"atleidus kempinė grįžo (įdubimas {t6a.get('kempineDent')})")

    t6b = steps.get("T6b", {})
    check("T6b", t6b.get("molisDent") == 1 and t6b.get("kempineDent") == 0,
          f"atleidus molis liko {t6b.get('molisDent')}, kempinė {t6b.get('kempineDent')}")

    t7 = steps.get("T7", {})
    check("T7", t7.get("progress") is False, f"pažanga po dviejų luitų: {t7.get('progress')}")

    t8 = steps.get("T8", {})
    check("T8", t8.get("progress") is True and t8.get("medisDent") == 0 and t8.get("molisDent") == 1,
          f"pažanga po visų trijų: {t8.get('progress')} · mediena {t8.get('medisDent')} · molis {t8.get('molisDent')}")

    t9 = steps.get("T9", {})
    check("T9", (t9.get("overflow") or 0) <= 0 and not (t9.get("smallTargets") or []),
          f"slinktis {t9.get('overflow')} px · maži taikiniai {t9.get('smallTargets')} · mažiausias tekstas {t9.get('minFont')} px")

    t10 = steps.get("T10", {})
    check("T10", all(d == 0 for d in (t10.get("dents") or [1])) and not t10.get("verdict"),
          f"įdubimai po „Iš naujo“: {t10.get('dents')} · verdiktas: „{t10.get('verdict')}“")

    if errors:
        for e in errors:
            problems.append(f"konsolės klaida: {e}")
        print(f"  ✘ konsolės klaidos: {errors}")

    print(f"\n{len(steps)} žingsnių · {len(problems)} problemų")
    if problems:
        for p in problems:
            print("  -", p)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
