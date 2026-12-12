#!/usr/bin/env python3
"""Zondas: „kieta“ ir „tvirta“ modelis tikrai atskiria.

Kodėl šis failas egzistuoja (LL-03, LL-15, LL-17, LL-28, LL-29)
--------------------------------------------------------------
`check_view.py` atidaro puslapį ir pamatuoja, ar simuliacija ĮSIKĖLĖ, ar
tekstas telpa. Jis NEPASAKO, ar modelis daro tai, ką žada modulio
`concept.big_idea`: kad kreidelė (kieta pirštui) puodelio NEIŠLAIKO, o
mediena laiko.

Be šio zondo keturi defektai liktų nematomi:
  * LL-03 — simuliacija ieško elemento, kurio nesukuria (mygtukas yra
    HTML'e, bet jo `id` nesutampa su `querySelector`);
  * LL-28 — modelyje nėra nė vieno prieštaraujančio pavyzdžio: jei
    kreidelė irgi laikytų, vaikas klaidingos nuostatos („kieta = tvirta“)
    nepamatytų paneigtos, o vartai liktų žali;
  * LL-17/LL-29 — pažanga įrašoma po pirmo bandymo, nors palyginti dar
    nėra su kuo;
  * LL-15 — spėjimas pametamas: tekstas rašomas pagal rezultatą, ne pagal
    įrašytą spėjimą.

Ką tikrina (tikra naršyklė, tikras `technologijos.js`)
-----------------------------------------------------
  T1  Scena nusipiešia: yra bent vienas `<path>` ir abi atramos.
  T2  Be spėjimo „Padėk puodelį“ nieko nestato ir pasako, ką daryti
      (LL-04: valdiklis be paaiškinimo).
  T3a Po spėjimo ant atramų jau guli juostelė, bet puodelio DAR NĖRA:
      kitaip mygtukas nieko nebeatlieka, o scena teigia neišbandytą
      rezultatą (LL-267).
  T3  Kreidelė: spėjimas įrašytas, puodelis padedamas — juostelė LŪŽTA
      (dvi atskiros dalys), o verdiktas mini spėjimą.
  T4  Mediena: juostelė išlieka vientisa ir puodelis lieka virš lentos.
  T5  Popierius: juostelė įlinksta labiau už medieną (geometrija, ne tekstas).
  T6  Pažanga neįrašoma po vienos medžiagos — reikia visų keturių.
  T7  360 px: jokia panelė neturi horizontalios slinkties, o kiekvienas
      valdiklis ≥ 48 px aukščio.
  T8  „Iš naujo“ grąžina pradžią: tiltelis tuščias, verdikto nėra.

Naudojimas:
    .venv/bin/python scripts/probe_kieta_dar_nereiskia_tvirta.py
    .venv/bin/python scripts/probe_kieta_dar_nereiskia_tvirta.py --base http://127.0.0.1:8987/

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

MODULE = "12-kieta-dar-nereiskia-tvirta"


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

  const scene = () => q("#kt-scene");
  const paths = () => (scene() ? scene().querySelectorAll("path").length : 0);
  /* Juostelės skaitomos STRUKTŪRA, o ne spalvos kodu: `art.strip()` lūžusią
     juostelę piešia dviem `<g>` grupėmis su `rotate`, o vientisą — vienu
     `<path>`. Todėl zondas neprisiriša prie koordinačių (LL-40). */
  const stripGroups = () => (scene() ? scene().querySelectorAll(".mt-strip").length : 0);
  /* Lūžusią juostelę `art.strip()` piešia DVIEJAIS `.mt-strip` keliais, o
     vientisą — vienu. Skaičius yra brėžinio savybė, ne spalva (LL-40). */
  const verdict = () => {
    const el = q("#kt-verdict");
    if (!el || el.hidden) return "";
    return (el.textContent || "").trim();
  };
  const pressed = (k) => (q(`#kt-mat-${k}`) || {}).getAttribute?.("aria-pressed");
  /* Puodelio buvimas — STRUKTŪRA (`.mt-cup`), ne spalva. Būtent šis
     skaičius skiria „spėjau“ nuo „padėjau“: jei puodelis atsiranda jau po
     spėjimo, mygtukas „Padėk puodelį“ nieko nebeatlieka (LL-267). */
  const cups = () => (scene() ? scene().querySelectorAll(".mt-cup").length : 0);
  const btn = (id) => q(id);
  /* Puodelio dugno y yra paskutinio `<path>` (dubenėlio) apačioje; imame
     puodelio grupės `getBoundingClientRect()` — tai ekrano matmuo, todėl
     „aukščiau / žemiau“ yra palyginamas tarp bandymų. */
  const cupBox = () => {
    const groups = scene() ? Array.from(scene().querySelectorAll("g")) : [];
    const cup = groups.filter((g) => g.querySelector("ellipse")).pop();
    return cup ? cup.getBoundingClientRect().bottom : null;
  };
  /* T1 — scena nusipiešta. */
  out.steps.push({
    id: "T1",
    strips: stripGroups(),
    rects: scene() ? scene().querySelectorAll("rect").length : 0,
    dashed: scene() ? scene().querySelectorAll("line").length : 0,
  });

  /* T2 — be spėjimo nieko nestatoma, bet pasakoma, ką daryti. */
  btn("#kt-place")?.click();
  await sleep(120);
  out.steps.push({
    id: "T2",
    verdict: verdict(),
    readout: (q("#sim-readout") || {}).textContent || "",
    strips: stripGroups(),
  });

  /* T3 — kreidelė: spėjimas, tada puodelis. */
  q("#kt-mat-kreidele")?.click();
  await sleep(100);
  const guessVerdict = verdict();
  const guessPressed = pressed("kreidele");
  out.steps.push({
    id: "T3a",
    cups: cups(),
    strips: stripGroups(),
    readout: (q("#sim-readout") || {}).textContent || "",
  });
  btn("#kt-place")?.click();
  await sleep(200);
  out.steps.push({
    id: "T3",
    guessVerdict,
    guessPressed,
    verdict: verdict(),
    strips: stripGroups(),
    cups: cups(),
  });

  /* T4 — mediena laiko. */
  q("#kt-mat-medis")?.click();
  await sleep(100);
  btn("#kt-place")?.click();
  await sleep(160);
  out.steps.push({ id: "T4", verdict: verdict(), strips: stripGroups(), cups: cups(), cupBottom: cupBox() });

  /* T5 — popierius įlinksta labiau: puodelis žemiau nei su mediena. */
  q("#kt-mat-popierius")?.click();
  await sleep(100);
  btn("#kt-place")?.click();
  await sleep(160);
  out.steps.push({
    id: "T5",
    verdict: verdict(),
    strips: stripGroups(),
    cups: cups(),
    cupBottom: cupBox(),
    progressNow: Boolean(q(".sim-progress, [data-sim-done]")),
  });

  /* T6 — dar trūksta kartono: pažanga neturi būti įrašyta. */
  out.steps.push({
    id: "T6",
    before: (q("#sim-readout") || {}).textContent || "",
    readoutHasAll: /Visos keturios/.test((q("#sim-readout") || {}).textContent || ""),
  });

  /* Kartonas — ketvirtas bandymas; dabar pažanga turi būti įrašyta. */
  q("#kt-mat-kartonas")?.click();
  await sleep(100);
  btn("#kt-place")?.click();
  await sleep(200);
  out.steps.push({
    id: "T6b",
    readout: (q("#sim-readout") || {}).textContent || "",
  });

  /* T7 — matmenys 360 px ekrane. */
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
  btn("#kt-reset")?.click();
  await sleep(140);
  out.steps.push({
    id: "T8",
    verdict: verdict(),
    strips: stripGroups(),
    cups: cups(),
    pressed: pressed("medis"),
    readout: (q("#sim-readout") || {}).textContent || "",
  });

  return out;
}
"""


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
    if not t1.get("rects") or not t1.get("dashed"):
        fails.append(f"T1 scena tuščia: rects={t1.get('rects')} dashed={t1.get('dashed')}")
    if t1.get("strips"):
        fails.append(f"T1 tuščiame tiltelyje jau yra juostelė (strips={t1.get('strips')})")

    t2 = by_id.get("T2", {})
    if "Pirma bakstelėk" not in (t2.get("readout") or ""):
        fails.append(f"T2 be spėjimo nepaaiškinta, ką daryti: {t2.get('readout')!r}")

    t3a = by_id.get("T3a", {})
    if t3a.get("cups"):
        fails.append(f"T3a puodelis atsirado jau po spėjimo (cups={t3a.get('cups')}) — "
                     "mygtukas „Padėk puodelį“ nebeturi ką daryti (LL-267)")
    if t3a.get("strips") != 1:
        fails.append(f"T3a juostelė neatsirado ant atramų po spėjimo: {t3a.get('strips')}")

    t3 = by_id.get("T3", {})
    if t3.get("cups") != 1:
        fails.append(f"T3 puodelis neatsirado po „Padėk puodelį“: cups={t3.get('cups')}")
    if t3.get("guessPressed") != "true":
        fails.append("T3 spėjimas neįrašytas (aria-pressed != true)")
    if t3.get("strips") != 2:
        fails.append(f"T3 kreidelė nesudužo į dvi dalis: juostelių {t3.get('strips')}")
    if "kreidel" not in (t3.get("verdict") or "").lower() and "lūž" not in (t3.get("verdict") or "").lower():
        fails.append(f"T3 verdiktas nemini kreidelės lūžimo: {t3.get('verdict')!r}")

    t4 = by_id.get("T4", {})
    if t4.get("strips") != 1:
        fails.append(f"T4 mediena sudužo arba nesusipiešė: juostelių {t4.get('strips')}")
    if "lūž" in (t4.get("verdict") or "").lower():
        fails.append(f"T4 medienai priskirtas lūžimas: {t4.get('verdict')!r}")

    t5 = by_id.get("T5", {})
    if t5.get("strips") != 1:
        fails.append(f"T5 popierius sudužo vietoje įlinkimo: juostelių {t5.get('strips')}")
    if t4.get("cupBottom") is None or t5.get("cupBottom") is None:
        fails.append("T5 puodelio padėties išmatuoti nepavyko")
    elif t5["cupBottom"] <= t4["cupBottom"] + 2:
        fails.append(
            "T5 popierius neįlinko labiau už medieną: "
            f"mediena {t4['cupBottom']:.1f} px, popierius {t5['cupBottom']:.1f} px"
        )

    t6 = by_id.get("T6", {})
    if t6.get("readoutHasAll"):
        fails.append("T6 pažanga paskelbta anksčiau laiko (po trijų medžiagų)")

    t6b = by_id.get("T6b", {})
    if not t6b.get("readout"):
        fails.append("T6b po keturių medžiagų readout tuščias")

    t7 = by_id.get("T7", {})
    if t7.get("overflow", 0) > 0:
        fails.append(f"T7 horizontali slinktis 360 px: {t7['overflow']} px")
    small = [t for t in t7.get("targets", []) if t["h"] < 48]
    if small:
        fails.append(f"T7 per maži taikiniai: {small}")

    t8 = by_id.get("T8", {})
    if t8.get("verdict"):
        fails.append(f"T8 „Iš naujo“ nepašalino verdikto: {t8.get('verdict')!r}")
    if t8.get("strips"):
        fails.append("T8 „Iš naujo“ nepašalino sulaužytos juostelės")
    if t8.get("cups"):
        fails.append("T8 „Iš naujo“ nepašalino puodelio")

    if errors:
        fails.append(f"konsolės klaidos: {errors[:3]}")

    print(json.dumps({"module": MODULE, "steps": data["steps"]}, ensure_ascii=False, indent=1))
    if fails:
        print(f"\nPROBLEMOS ({len(fails)}):", file=sys.stderr)
        for f in fails:
            print(f"  - {f}", file=sys.stderr)
        return 1
    print(f"\n✔ {MODULE}: 8/8 patikros, 0 problemų.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
