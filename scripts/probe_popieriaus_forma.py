#!/usr/bin/env python3
"""Zondas: „ta pati juostelė, kita forma“ modelis tikrai keičia laikomąją galią.

Kodėl šis failas egzistuoja (LL-03, LL-15, LL-21, LL-27, LL-29)
---------------------------------------------------------------
`check_view.py` pamatuoja, ar simuliacija įsikėlė ir ar tekstas telpa, bet
NEPASAKO, ar modelis daro tai, ką žada `concept.big_idea`: kad TA PATI
juostelė plokščia linksta nuo vienos monetos, perlenkta laiko tris, o
harmonika — šešias. Be šio zondo liktų nematomi:

  * LL-03 — komponentas ieško `#pf-...` elemento, kurio nesukuria;
  * LL-21 — modulio tekstas skelbia 1 / 3 / 6 monetas, o modelis laiko
    kitą skaičių (skaičius dokumente, kurio niekas neperskaičiuoja);
  * LL-27 — keičiant formą pasikeičia ir atramos, ir tada vaikas lygina
    ne formas (todėl tikrinama, kad `.mt-book` skaičius nekinta);
  * LL-15 — spėjimas pametamas: tekstas rašomas pagal rezultatą;
  * LL-29 — pažanga įrašoma po pirmos formos, nors palyginti dar nėra su kuo.

Ką tikrina (tikra naršyklė, tikras `technologijos.js`)
-----------------------------------------------------
  T1  Scena nusipiešia: yra knygų, juostelės, monetų dar nėra.
  T2  Be spėjimo „Dėk monetą“ nieko nededa ir pasako, ką daryti (LL-04).
  T3  Plokščia: 1 moneta laiko, 2-oji juostelę palenkia iki stalo.
  T4  Slinktis į kitą formą nuima monetas IR spėjimą; knygos lieka tos pačios.
  T5  Perlenkta pusiau: trys monetos laiko, ketvirta palenkia.
  T6  Harmonika: šešios monetos laiko, septinta palenkia.
  T7  Pažanga įrašoma TIK po visų trijų formų, ir tik tada, kai visos
      išbandytos iki galo.
  T8  „Iš naujo“ grąžina pradžią: monetų nėra, verdikto nėra, spėjimas tuščias.
  T9  360 px: jokia panelė neturi horizontalios slinkties, taikiniai ≥ 48 px.

Naudojimas:
    .venv/bin/python scripts/probe_popieriaus_forma.py
    .venv/bin/python scripts/probe_popieriaus_forma.py --base http://127.0.0.1:8987/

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

MODULE = "15-popieriaus-forma-duoda-tvirtuma"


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

  const scene = () => q("#pf-scene");
  const readout = () => (q("#sim-readout") || {}).textContent || "";
  const sceneLabel = () => (scene() ? scene().getAttribute("aria-label") || "" : "");
  const count = (sel) => (scene() ? scene().querySelectorAll(sel).length : -1);
  const coins = () => count(".mt-coin");
  const books = () => count(".mt-book");
  const creases = () => count(".mt-crease");
  const verdict = () => {
    const el = q("#pf-verdict");
    if (!el || el.hidden) return "";
    return (el.textContent || "").trim();
  };
  const pressed = (k) => (q(`#pf-form-${k}`) || {}).getAttribute?.("aria-pressed");
  const guessPressed = (n) => (q(`#pf-guess-${n}`) || {}).getAttribute?.("aria-pressed");
  const simDone = () => {
    try {
      const raw = localStorage.getItem("suprask:progress:v1");
      const d = raw ? JSON.parse(raw) : {};
      const rec = (d.modules || {})[""" + '"' + MODULE + '"' + r"""];
      return Boolean(rec && rec.simDone);
    } catch (e) { return "err"; }
  };

  /* T1 — pradinė scena. */
  out.steps.push({
    id: "T1",
    books: books(),
    coins: coins(),
    creases: creases(),
    verdict: verdict(),
    readout: readout(),
    aria: sceneLabel(),
  });

  /* T2 — be spėjimo nieko nededama, bet pasakoma, ką daryti. */
  q("#pf-place")?.click();
  await sleep(120);
  out.steps.push({ id: "T2", coins: coins(), readout: readout(), aria: sceneLabel() });

  /* T3 — plokščia: 1 moneta laiko, antra palenkia. */
  q("#pf-guess-1")?.click();
  await sleep(80);
  const guessSet = guessPressed(1);
  q("#pf-place")?.click();
  await sleep(140);
  const oneHolds = { coins: coins(), aria: sceneLabel(), verdict: verdict() };
  q("#pf-place")?.click();
  await sleep(160);
  out.steps.push({
    id: "T3",
    guessSet,
    oneHolds,
    twoCoins: coins(),
    aria: sceneLabel(),
    verdict: verdict(),
    readout: readout(),
  });

  /* T4 — forma keičiama: monetas ir spėjimą nuima, knygos lieka. */
  q("#pf-form-pusiau")?.click();
  await sleep(140);
  out.steps.push({
    id: "T4",
    coins: coins(),
    guess: guessPressed(1),
    pressedPusiau: pressed("pusiau"),
    books: books(),
    aria: sceneLabel(),
  });

  /* T5 — perlenkta pusiau: trys laiko, ketvirta palenkia. */
  q("#pf-guess-3")?.click();
  await sleep(80);
  for (let i = 0; i < 3; i += 1) { q("#pf-place")?.click(); await sleep(90); }
  const halfHolds = { coins: coins(), aria: sceneLabel(), verdict: verdict() };
  q("#pf-place")?.click();
  await sleep(150);
  out.steps.push({
    id: "T5",
    halfHolds,
    after: { coins: coins(), aria: sceneLabel(), verdict: verdict() },
    done: simDone(),
  });

  /* T6 — harmonika: šešios laiko, septinta palenkia. */
  q("#pf-form-harmonika")?.click();
  await sleep(120);
  q("#pf-guess-6")?.click();
  await sleep(80);
  for (let i = 0; i < 6; i += 1) { q("#pf-place")?.click(); await sleep(80); }
  const sixHolds = {
    coins: coins(), aria: sceneLabel(), verdict: verdict(), creases: creases(),
    readout: readout(), note: (q("#sim-note") || {}).textContent || "",
  };
  q("#pf-place")?.click();
  await sleep(160);
  out.steps.push({
    id: "T6",
    sixHolds,
    after: { coins: coins(), aria: sceneLabel(), verdict: verdict() },
    done: simDone(),
    readout: readout(),
  });

  /* T7 — matmenys 360 px ekrane (matuojama prieš reset, kad būtų turinio). */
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
  q("#pf-reset")?.click();
  await sleep(160);
  out.steps.push({
    id: "T8",
    coins: coins(),
    verdict: verdict(),
    guess: guessPressed(1),
    pressed: pressed("plokscias"),
    readout: readout(),
    aria: sceneLabel(),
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
        # `.venv/bin/python` yra autoriaus mašinos kelias (CI jo neturi), todėl
        # pranešimas jo nepasiūlo — komanda lieka docstringe (#95260).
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
    if t1.get("books", 0) < 4:
        fails.append(f"T1 knygos nenupieštos: {t1.get('books')}")
    if t1.get("coins") != 0:
        fails.append(f"T1 pradžioje jau yra monetų: {t1.get('coins')}")
    if t1.get("verdict"):
        fails.append(f"T1 verdiktas matomas be bandymo: {t1.get('verdict')!r}")

    t2 = by_id.get("T2", {})
    if t2.get("coins") != 0:
        fails.append(f"T2 be spėjimo monetos vis tiek padėtos: {t2.get('coins')}")
    if "Pirma spėk" not in (t2.get("readout") or ""):
        fails.append(f"T2 be spėjimo nepaaiškinta, ką daryti: {t2.get('readout')!r}")

    t3 = by_id.get("T3", {})
    if t3.get("guessSet") != "true":
        fails.append("T3 spėjimas neįrašytas (aria-pressed != true)")
    one = t3.get("oneHolds") or {}
    if one.get("coins") != 1:
        fails.append(f"T3 po vienos monetos ant juostelės yra {one.get('coins')} — LL-21")
    if "palinkusi iki stalo" in (one.get("aria") or ""):
        fails.append(f"T3 plokščia juostelė palinko jau nuo vienos monetos: {one.get('aria')!r}")
    # Ant juostelės monetų nebeliko (jos nusirito), bet piešinys turi rodyti
    # TIEK pat, kiek vaikas padėjo: 2 padėtos — 2 guli ant stalo (LL-21).
    if t3.get("twoCoins") != 2:
        fails.append(f"T3 po antros monetos ant stalo rodoma {t3.get('twoCoins')} monetos, o padėtos 2")
    if "palinkusi iki stalo" not in (t3.get("aria") or ""):
        fails.append(f"T3 antra moneta plokščios juostelės nepalenkė: {t3.get('aria')!r}")
    if "spėjai" not in (t3.get("verdict") or "").lower():
        fails.append(f"T3 verdiktas nepamena spėjimo: {t3.get('verdict')!r}")

    t4 = by_id.get("T4", {})
    if t4.get("coins") != 0:
        fails.append(f"T4 pakeitus formą monetos liko: {t4.get('coins')}")
    if t4.get("guess") == "true":
        fails.append("T4 pakeitus formą liko senas spėjimas (LL-15)")
    if t4.get("pressedPusiau") != "true":
        fails.append("T4 forma „pusiau“ nepažymėta (aria-pressed)")
    if t4.get("books") != t1.get("books"):
        fails.append(f"T4 knygų skaičius pasikeitė: {t4.get('books')} != {t1.get('books')} — LL-27")

    t5 = by_id.get("T5", {})
    half = t5.get("halfHolds") or {}
    if half.get("coins") != 3:
        fails.append(f"T5 perlenkta juostelė turi laikyti 3 monetas, o laiko {half.get('coins')}")
    if "palinkusi iki stalo" in (half.get("aria") or ""):
        fails.append(f"T5 perlenkta juostelė palinko nuo trijų monetų: {half.get('aria')!r}")
    after5 = t5.get("after") or {}
    if "palinkusi iki stalo" not in (after5.get("aria") or ""):
        fails.append(f"T5 ketvirta moneta perlenktos juostelės nepalenkė: {after5.get('aria')!r}")
    if t5.get("done") is True:
        fails.append("T5 pažanga įrašyta po dviejų formų — LL-29")

    t6 = by_id.get("T6", {})
    six = t6.get("sixHolds") or {}
    if six.get("coins") != 6:
        fails.append(f"T6 harmonika turi laikyti 6 monetas, o laiko {six.get('coins')} — LL-21")
    if "palinkusi iki stalo" in (six.get("aria") or ""):
        fails.append(f"T6 harmonika palinko nuo šešių monetų: {six.get('aria')!r}")
    if six.get("creases", 0) < 5:
        fails.append(f"T6 harmonikos klosčių nenupiešta: {six.get('creases')}")
    # Palyginimas turi būti PASIEKIAMAS, ne tik nupieštas: `.pf-verdict` nėra
    # aria-live, todėl tas pats sakinys privalo būti ir `#sim-readout`.
    summary = six.get("readout") or ""
    for want in ("Plokščia", "Perlenkta pusiau", "Harmonika"):
        if want not in summary:
            fails.append(f"T6 baigiamasis palyginimas nerašo „{want}“: {summary!r}")
    if "6" not in (six.get("verdict") or ""):
        fails.append(f"T6 verdiktas neįvardija šešių monetų: {six.get('verdict')!r}")
    after6 = t6.get("after") or {}
    if "palinkusi iki stalo" not in (after6.get("aria") or ""):
        fails.append(f"T6 septinta moneta harmonikos nepalenkė: {after6.get('aria')!r}")
    if t6.get("done") is not True:
        fails.append("T6 po visų trijų formų pažanga neįrašyta (LL-29)")

    t7 = by_id.get("T7", {})
    if t7.get("overflow", 0) > 0:
        fails.append(f"T7 horizontali slinktis 360 px: {t7['overflow']} px")
    small = [t for t in t7.get("targets", []) if t["h"] < 48]
    if small:
        fails.append(f"T7 per maži taikiniai: {small}")

    t8 = by_id.get("T8", {})
    if t8.get("coins") != 0:
        fails.append(f"T8 „Iš naujo“ nepašalino monetų: {t8.get('coins')}")
    if t8.get("verdict"):
        fails.append(f"T8 „Iš naujo“ nepašalino verdikto: {t8.get('verdict')!r}")
    if t8.get("guess") == "true":
        fails.append("T8 „Iš naujo“ nepašalino spėjimo")
    if t8.get("pressed") != "true":
        fails.append("T8 „Iš naujo“ negrąžino plokščios formos")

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
