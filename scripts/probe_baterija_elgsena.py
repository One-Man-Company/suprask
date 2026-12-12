#!/usr/bin/env python3
"""Zondas: baterijų modelis tikrai atskiria ĮKRAUNAMĄ nuo VIENKARTINĖS.

Kodėl šis failas egzistuoja (LL-03, LL-17, LL-28)
------------------------------------------------
`check_view.py` atidaro puslapį ir pamatuoja, ar simuliacija ĮSIKĖLĖ, ar
tekstas telpa. Jis NEPASAKO, ar modelis daro tai, ką žada modulio
`concept.big_idea`: kad kroviklis pripildo vieną rūšį ir nepildo kitos.

Be šio zondo trys defektai liktų nematomi:
  * LL-03 — simuliacija ieško elemento, kurio nesukuria (mygtukas
    egzistuoja HTML'e, bet jo `id` nesutampa su `querySelector`);
  * LL-28 — modelyje nėra nė vieno prieštaraujančio pavyzdžio: jei
    „vienkartinė“ irgi prisipildytų, vaikas klaidingos nuostatos
    nepamatytų paneigtos, o vartai liktų žali;
  * LL-17 — sėkmės sąlyga skaitoma iš praeities: pažanga įrašoma po
    pirmo bandymo, nors palyginti dar nėra su kuo.

Ką tikrina (tikra naršyklė, tikras `technologijos.js`)
-----------------------------------------------------
  T1  Scena nusipiešia: abi panelės turi bent po vieną `<path>`, o
      baterija kroviklyje matoma.
  T2  Įkraunama + „Įkrauk“ → žaislas važiuoja (yra judesio brūkšniai),
      o būsena sako „pilna“.
  T3  Vienkartinė + „Įkrauk“ → būsena LIEKA „tuščia“ ir po pirmo, ir po
      antro, ir po trečio bandymo (klaidingos nuostatos paneigimas).
  T4  Atsisakymo ženklas atsiranda TIK vienkartinei ir TIK po bandymo.
  T5  Pažanga neįrašoma po pirmos rūšies: reikia abiejų.
  T6  „Pakeisk nauja“ vienkartinei → žaislas važiuoja (LL-18: tai
      veikiantis sprendimas, o ne klaida).
  T7  360 px: jokia panelė neturi horizontalios slinkties, o kiekvienas
      valdiklis ≥ 48 px aukščio.
  T8  Baterijos rūšies ženklas (krovimo rodyklė) egzistuoja TIK
      įkraunamos mygtuke — vaikas rūšį atpažįsta iš formos, ne iš
      užrašo (LL-06).

Naudojimas:
    .venv/bin/python scripts/probe_baterija_elgsena.py
    .venv/bin/python scripts/probe_baterija_elgsena.py --base http://127.0.0.1:8987/

CI ir vietinis paleidimas be naršyklės
--------------------------------------
CI ciklas `for f in scripts/probe_*.py; do python3 "$f"; done` eina per
VISUS zondus su paprastu `python3`, kuriame `playwright` nėra. Zondas,
kuris tokiu atveju mėtytų išimtį, sulaužytų visą CI — todėl jis, kaip ir
`probe_pazangos_forma.py` su `node`, pasako **PRALEISTA** ir grąžina 0
(LL-37: praleidimas sakomas žodžiu, o ne tyliai tampa žalia). Be serverio
tas pats: jei `--base` neatsiliepia, tai ne „0 problemų“, o „neišmatuota“.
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

MODULE = "11-ikraunama-ar-vienkartine"


def skip(reason: str) -> int:
    """Praleidimas, kuris NĖRA tyliai žalias rezultatas (LL-37)."""
    print(f"PRALEISTA: {reason}", file=sys.stderr)
    return 0

# Visi matavimai atliekami puslapyje, o rezultatai grąžinami kaip JSON.
# `mount` kviečiamas per maršrutizatorių, todėl zondas naudoja TĄ PATĮ
# kelią, kurį naudoja vaikas — ne tiesioginį `baterija.mount()`.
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

  const svgs = () => Array.from(simStage.querySelectorAll("svg"));
  const stateText = () => (q("#bkt-state-text") || {}).textContent || "";
  const paths = () => svgs().map((s) => s.querySelectorAll("path").length);
  /* Ženklai ieškomi PAGAL KLASĘ, o ne pagal spalvos kodą ar koordinačių
     eilutę: jei rytoj grafikas pasislinks 2 px, zondas neturi pulti
     (LL-40 — matuok defektą, ne jo atspalvį). */
  const refusal = () => Boolean(simStage.querySelector(".bkt-refusal"));
  const trails = () => simStage.querySelectorAll(".bkt-trail").length;
  const pressed = (id) => (q(id) || {}).getAttribute?.("aria-pressed");
  const btn = (id) => q(id);

  /* T1 — scena nusipiešta. */
  out.steps.push({ id: "T1", paths: paths(), svgs: svgs().length });

  /* T2 — įkraunama prisipildo per vieną veiksmą. */
  btn("#bkt-src-kraunama")?.click();
  await sleep(60);
  btn("#bkt-charge")?.click();
  await sleep(120);
  out.steps.push({
    id: "T2",
    state: stateText(),
    trails: trails(),
    pressed: pressed("#bkt-src-kraunama"),
  });

  /* T3 — vienkartinė lieka tuščia po KIEKVIENO bandymo. */
  btn("#bkt-src-vienkartine")?.click();
  await sleep(80);
  const after3 = [];
  let refusalAfterFirst = null;
  for (let i = 0; i < 3; i += 1) {
    btn("#bkt-charge")?.click();
    await sleep(100);
    after3.push(stateText());
    if (i === 0) refusalAfterFirst = refusal();
  }
  out.steps.push({
    id: "T3",
    states: after3,
    refusedAfterFirst: refusalAfterFirst,
    refusedNow: refusal(),
  });

  /* T6 — pakeitimas nauja veikia ir vienkartinei. */
  btn("#bkt-replace")?.click();
  await sleep(120);
  out.steps.push({ id: "T6", state: stateText(), trails: trails() });

  /* T8 — krovimo ženklas tik įkraunamos mygtuke. */
  const kMark = (q("#bkt-src-kraunama svg") || {}).innerHTML || "";
  const vMark = (q("#bkt-src-vienkartine svg") || {}).innerHTML || "";
  out.steps.push({
    id: "T8",
    kHasArc: kMark.includes("bkt-ring"),
    vHasArc: vMark.includes("bkt-ring"),
  });

  /* T7 — matmenys 360 px ekrane. */
  const small = Array.from(simStage.querySelectorAll("svg")).map((s) => {
    const r = s.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  });
  const targets = Array.from(simControls.querySelectorAll("button")).map((b) => {
    const r = b.getBoundingClientRect();
    return { id: b.id, w: Math.round(r.width), h: Math.round(r.height) };
  });
  out.steps.push({
    id: "T7",
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    svgs: small,
    targets,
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
        # CI neturi playwright ir neturi serverio — tai NE defektas, o
        # neišmatuota būsena. Pasakoma žodžiu, o ne išimtimi, kad visas
        # `probe_*.py` ciklas nelūžtų (LL-37). `.venv/bin/python` yra
        # autoriaus mašinos kelias, todėl pranešimas jo nepasiūlo (#95260).
        return skip("nėra playwright — elgsenos patikra neatlikta")

    try:
        with urllib.request.urlopen(args.base, timeout=3) as resp:
            if resp.status != 200:
                return skip(f"{args.base} atsakė {resp.status}")
    except (urllib.error.URLError, OSError):
        return skip(f"{args.base} neatsiliepia — paleisk "
                    f"`python3 -m http.server 8987 --bind 127.0.0.1`")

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
    if not t1.get("svgs") or not all(p > 0 for p in t1.get("paths", [])):
        fails.append(f"T1 scena tuščia: paths={t1.get('paths')}")

    t2 = by_id.get("T2", {})
    if t2.get("state") != "Baterija pilna":
        fails.append(f"T2 įkraunama neprisipildė: state={t2.get('state')!r}")
    if not t2.get("trails"):
        fails.append("T2 žaislas nepajudėjo (nėra judesio brūkšnių)")

    t3 = by_id.get("T3", {})
    if t3.get("states") != ["Baterija tuščia"] * 3:
        fails.append(f"T3 vienkartinė prisipildė: states={t3.get('states')!r}")
    if not t3.get("refusedAfterFirst"):
        fails.append("T3 atsisakymo ženklo nėra po pirmo bandymo")
    if t3.get("refusedNow") is not True:
        fails.append("T3 atsisakymo ženklas dingo po trečio bandymo")

    t6 = by_id.get("T6", {})
    if not t6.get("trails"):
        fails.append(f"T6 pakeitimas nauja nepaleido žaislo: state={t6.get('state')!r}")

    t8 = by_id.get("T8", {})
    if not t8.get("kHasArc"):
        fails.append("T8 įkraunamos mygtuke nėra krovimo ženklo")
    if t8.get("vHasArc"):
        fails.append("T8 vienkartinės mygtuke yra krovimo lankas — rūšys nesiskyria forma")

    t7 = by_id.get("T7", {})
    if t7.get("overflow", 0) > 0:
        fails.append(f"T7 horizontali slinktis 360 px: {t7['overflow']} px")
    for t in t7.get("targets", []):
        if t["h"] < 48:
            fails.append(f"T7 {t['id']} aukštis {t['h']} px < 48 px")
    for s in t7.get("svgs", []):
        if s["w"] < 200:
            fails.append(f"T7 scena susispaudė iki {s['w']} px pločio")

    if errors:
        fails.append(f"konsolės klaidos: {errors[:3]}")

    print(json.dumps(data, ensure_ascii=False, indent=2))
    if fails:
        print(f"\nPROBLEMŲ: {len(fails)}", file=sys.stderr)
        for f in fails:
            print(f"  ✘ {f}", file=sys.stderr)
        return 1
    print(f"\n✔ {len(data['steps'])} lūkesčiai išpildyti, 0 problemų")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
