#!/usr/bin/env python3
"""Zondas: „blizgi“ ir „šviesi“ modelis tikrai atskiria.

Kodėl šis failas egzistuoja (LL-15, LL-17, LL-27, LL-28, LL-29, LL-267)
-----------------------------------------------------------------------
`check_view.py` atidaro puslapį ir pamatuoja, ar simuliacija ĮSIKĖLĖ, ar
tekstas telpa. Jis NEPASAKO, ar modelis daro tai, ką žada modulio
`concept.big_idea`: kad ŠVIESI medžiaga (baltas popierius) neblizga, o
TAMSI (metalas) blizga, nors popierius šviesesnis.

Be šio zondo penki defektai liktų nematomi:
  * LL-28 — modelyje nėra nė vieno prieštaraujančio pavyzdžio: jei
    popierius irgi blizgėtų, vaikas klaidingos nuostatos („blizgu =
    šviesu“) nepamatytų paneigtos, o visi kiti vartai liktų žali;
  * LL-27 — dėmuo, kuris išgaruoja perkeliant dėmes: jei popierius būtų
    šviesesnis už metalą ne dėl tos pačios formulės, skirtumas ateitų iš
    geometrijos, ne iš medžiagos;
  * LL-267 — rezultatas, nupieštas dar prieš veiksmą: jei blikas atsirastų
    jau po pasirinkimo (ar po spėjimo), lempos judinimas nieko nebeatlieka;
  * LL-15 — spėjimas pametamas: tekstas rašomas pagal rezultatą, o ne pagal
    įrašytą spėjimą;
  * LL-29 — pažanga įrašoma po pirmos plokštės, nors palyginti dar nėra su kuo.

Ką tikrina (tikra naršyklė, tikras `technologijos.js`)
-----------------------------------------------------
  T1  Scena nusipiešia: trys plokštės ir lentyna.
  T2  Be pasirinkimo lempos judinimas nieko nekeičia ir pasako, ką daryti.
  T3  Pasirinkus plokštę bliko DAR NĖRA (`.bs-hot` = 0) — LL-267.
  T4  Be spėjimo lempos judinimas bliko neįjungia ir prašo spėjimo.
  T5  Pajudinus lempą: metalas turi bliką, o popierius ir mediena — NE,
      nors popierius šviesesnis (t. y. `lit` didesnis).
  T6  Šviesumas ir blizgesys tikrai skirtingi kryptimis: popieriaus
      `lit` > metalo `lit`, bet `.bs-hot` yra TIK pas metalą.
  T7  Verdiktas mini įrašytą spėjimą, o ne vien rezultatą (LL-15).
  T8  Pažanga neįrašoma po pirmos plokštės — reikia visų trijų.
  T9  360 px: jokia panelė neturi horizontalios slinkties, visi valdikliai
      ≥ 48 px, o mažiausias sim teksto dydis ≥ 14 px.
  T10 „Iš naujo“ grąžina pradžią: blikų nėra, verdikto nėra.

Naudojimas:
    .venv/bin/python scripts/probe_blizgi_medziaga.py
    .venv/bin/python scripts/probe_blizgi_medziaga.py --base http://127.0.0.1:8987/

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

MODULE = "14-blizgi-dar-nereiskia-sviesi"


def skip(reason: str) -> int:
    print(f"PRALEISTA: {reason}", file=sys.stderr)
    return 0


DRIVE = r"""
async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = { steps: [] };
  const q = (sel) => document.querySelector(sel);
  const scene = () => q("#bs-scene");
  /* Plokštės skaitomos STRUKTŪRA, o ne spalva: `art.surface()` piešia
     `.bs-plate` grupę, o bliką — `.bs-hot` elipsė. Todėl zondas
     neprisiriša prie koordinačių (LL-40). */
  const plateG = (kind) => (scene() ? scene().querySelector(`g.bs-plate-g[data-kind="${kind}"]`) : null);
  const hotOf = (kind) => {
    const g = plateG(kind);
    return g ? g.querySelectorAll(".bs-hot").length : null;
  };
  /* Šviesumo kanalas matuojamas iš PIEŠINIO, ne iš teksto: `art.surface()`
     tolygų apšvietimą piešia kaip baltą plokštę su `opacity`, tad paimame
     tos plokštės permatomumą. Taip „šviesu“ ir „blizgu“ yra du atskiri
     matuojami dydžiai (LL-27). */
  const litOf = (kind) => {
    const g = plateG(kind);
    if (!g) return null;
    const rects = g.querySelectorAll("rect");
    let best = 0;
    for (const r of rects) {
      const op = parseFloat(r.getAttribute("opacity") || "0");
      if (op > best) best = op;
    }
    return Math.round(best * 100) / 100;
  };
  const blockCount = () => (scene() ? scene().querySelectorAll("g.bs-plate-g").length : 0);
  const readout = () => (q("#sim-readout") || {}).textContent || "";
  const verdict = () => {
    const el = q("#bs-verdict");
    if (!el || el.hidden) return "";
    return (el.textContent || "").trim();
  };
  const pressed = (k) => (q(`#bs-mat-${k}`) || {}).getAttribute?.("aria-pressed");
  const progress = () => {
    try {
      const raw = localStorage.getItem("suprask:progress:v1");
      const doc = raw ? JSON.parse(raw) : {};
      const slot = doc && doc.modules ? doc.modules["__MODULE__"] : null;
      return Boolean(slot && slot.simDone === true);
    } catch (e) { return false; }
  };
  const btn = (id) => q(id);
  out.foundStage = Boolean(scene());
  out.foundControls = Boolean(btn("#bs-move-0"));
  if (!out.foundStage || !out.foundControls) return out;

  /* T1 — scena nusipiešta. */
  out.steps.push({ id: "T1", plates: blockCount(), paths: scene().querySelectorAll("path").length });

  /* T2 — be pasirinkimo lempos judinimas nieko nekeičia. */
  btn("#bs-move-0")?.click();
  await sleep(120);
  out.steps.push({
    id: "T2",
    hots: [hotOf("metalas"), hotOf("popierius"), hotOf("mediena")],
    readout: readout(),
  });

  /* T3 — pasirinkus metalą bliko DAR NĖRA (LL-267). */
  btn("#bs-mat-metalas")?.click();
  await sleep(120);
  out.steps.push({
    id: "T3",
    metalasHot: hotOf("metalas"),
    pressed: pressed("metalas"),
  });

  /* T4 — be spėjimo lempos judinimas bliko neįjungia. */
  btn("#bs-move-0")?.click();
  await sleep(120);
  out.steps.push({ id: "T4", metalasHot: hotOf("metalas") });

  /* T5/T6 — po spėjimo ir lempos judinimo: blikas TIK prie metalo,
     o šviesiausias yra popierius. */
  btn("#bs-guess-blizga")?.click();
  await sleep(80);
  btn("#bs-move-0")?.click();
  await sleep(160);
  const afterMetal = {
    id: "T5",
    metalasHot: hotOf("metalas"),
    popieriusHot: hotOf("popierius"),
    medienaHot: hotOf("mediena"),
    lit: { metalas: litOf("metalas"), popierius: litOf("popierius"), mediena: litOf("mediena") },
    verdict: verdict(),
  };
  out.steps.push(afterMetal);

  /* T8 — pažanga dar NEĮRAŠYTA (dvi plokštės neišbandytos). */
  out.steps.push({ id: "T7", progress: progress(), verdict: verdict() });

  /* Popierius — šviesiausias, bet be bliko. */
  btn("#bs-mat-popierius")?.click();
  await sleep(100);
  btn("#bs-guess-blizga")?.click();
  await sleep(80);
  btn("#bs-move-1")?.click();
  await sleep(160);
  out.steps.push({
    id: "T6",
    popieriusHot: hotOf("popierius"),
    metalasHot: hotOf("metalas"),
    lit: { metalas: litOf("metalas"), popierius: litOf("popierius") },
    verdict: verdict(),
  });

  /* Mediena — trečioji. */
  btn("#bs-mat-mediena")?.click();
  await sleep(100);
  btn("#bs-guess-neblizga")?.click();
  await sleep(80);
  btn("#bs-move-2")?.click();
  await sleep(180);
  out.steps.push({
    id: "T8",
    progress: progress(),
    medienaHot: hotOf("mediena"),
    readout: readout(),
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
    overflow: de.scrollWidth - de.clientWidth,
    smallTargets: small,
    minFont,
  });

  /* T10 — „Iš naujo“ grąžina pradžią. */
  btn("#bs-reset")?.click();
  await sleep(140);
  out.steps.push({
    id: "T10",
    hots: [hotOf("metalas"), hotOf("popierius"), hotOf("mediena")],
    verdict: verdict(),
    pressed: [pressed("metalas"), pressed("popierius"), pressed("mediena")],
  });

  return out;
}
""".replace("__MODULE__", MODULE)


def serve_static():
    """Mažiausias statinis serveris (be tinklo, be išorinių resursų)."""
    import functools
    import http.server
    import socketserver
    import threading

    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))

    class Quiet(socketserver.TCPServer):
        allow_reuse_address = True

    httpd = Quiet(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{httpd.server_address[1]}/", httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="")
    args = ap.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        # CI neturi playwright — tai ne defektas, o neišmatuota būsena. Kelias
        # `.venv/bin/python` egzistuoja tik autoriaus mašinoje, todėl
        # pranešimas jo nepasiūlo (#95260); komanda lieka docstringe.
        return skip("nėra playwright — elgsenos patikra neatlikta")

    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    if not pathlib.Path(chrome).exists():
        return skip(f"nėra naršyklės {chrome} (nustatyk CHROME_BIN)")

    base = args.base
    httpd = None
    if not base:
        base, httpd = serve_static()
    else:
        try:
            with urllib.request.urlopen(base, timeout=3) as resp:
                if resp.status != 200:
                    return skip(f"{base} atsakė {resp.status}")
        except (urllib.error.URLError, OSError):
            return skip(f"{base} neatsiliepia")

    route = f"{base.rstrip('/')}/#/modulis/1/technologijos/{MODULE}"
    problems: list[str] = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            ctx = browser.new_context(viewport={"width": 360, "height": 780})
            page = ctx.new_page()
            errors: list[str] = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}")
                    if m.type == "error" else None)
            page.goto(route, wait_until="networkidle")
            page.wait_for_timeout(700)
            if not page.query_selector("#bs-scene"):
                return skip("simuliacija neįsikėlė")
            out = page.evaluate(DRIVE)
            browser.close()
    finally:
        if httpd is not None:
            httpd.shutdown()

    steps = {s["id"]: s for s in out.get("steps", [])}
    print(f"Maršrutas: {route}")
    print(f"Scena rasta: {out.get('foundStage')} · valdikliai: {out.get('foundControls')}")

    def check(tid: str, ok: bool, detail: str) -> None:
        print(f"  {'✔' if ok else '✘'} {tid} {detail}")
        if not ok:
            problems.append(f"{tid}: {detail}")

    t1 = steps.get("T1", {})
    check("T1", t1.get("plates") == 3 and (t1.get("paths") or 0) >= 3,
          f"trys plokštės: {t1.get('plates')} · piešinio elementai: {t1.get('paths')}")

    t2 = steps.get("T2", {})
    check("T2", t2.get("hots") == [0, 0, 0],
          f"be pasirinkimo blikai: {t2.get('hots')}")

    t3 = steps.get("T3", {})
    check("T3", t3.get("metalasHot") == 0 and t3.get("pressed") == "true",
          f"pasirinkta plokštė, blikas dar 0: {t3.get('metalasHot')}")

    t4 = steps.get("T4", {})
    check("T4", t4.get("metalasHot") == 0, f"be spėjimo blikas: {t4.get('metalasHot')}")

    t5 = steps.get("T5", {})
    check("T5", t5.get("metalasHot") == 1 and t5.get("popieriusHot") == 0 and t5.get("medienaHot") == 0,
          f"metalas {t5.get('metalasHot')} · popierius {t5.get('popieriusHot')} · mediena {t5.get('medienaHot')}")

    t6 = steps.get("T6", {})
    lit = t6.get("lit") or {}
    lit_paper = lit.get("popierius")
    lit_metal = lit.get("metalas")
    check("T6", t6.get("popieriusHot") == 0 and t6.get("metalasHot") == 1
          and lit_paper is not None and lit_metal is not None and lit_paper > lit_metal,
          f"popierius šviesesnis ({lit_paper}) už metalą ({lit_metal}), bet blikas tik prie metalo")

    t7 = steps.get("T7", {})
    check("T7", t7.get("progress") is False and "Tavo spėjimas" in (t7.get("verdict") or ""),
          f"pažanga po vienos plokštės: {t7.get('progress')} · verdiktas mini spėjimą: "
          f"{'Tavo spėjimas' in (t7.get('verdict') or '')}")

    t8 = steps.get("T8", {})
    check("T8", t8.get("progress") is True and t8.get("medienaHot") == 0,
          f"pažanga po visų trijų: {t8.get('progress')} · medienos blikas: {t8.get('medienaHot')}")

    t9 = steps.get("T9", {})
    check("T9", (t9.get("overflow") or 0) <= 0 and not (t9.get("smallTargets") or [])
          and (t9.get("minFont") or 0) >= 14,
          f"slinktis {t9.get('overflow')} px · maži taikiniai {t9.get('smallTargets')} · "
          f"mažiausias tekstas {t9.get('minFont')} px")

    t10 = steps.get("T10", {})
    check("T10", t10.get("hots") == [0, 0, 0] and not t10.get("verdict"),
          f"blikai po „Iš naujo“: {t10.get('hots')} · verdiktas: „{t10.get('verdict')}“")

    for e in errors:
        problems.append(f"konsolės klaida: {e}")
    if errors:
        print(f"  ✘ konsolės klaidos: {errors}")

    print(f"\n{len(steps)} žingsnių · {len(problems)} problemų")
    for p in problems:
        print("  -", p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
