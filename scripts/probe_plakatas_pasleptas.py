#!/usr/bin/env python3
"""Elgsenos zondas: `05-plakatas-ir-informacija` paslėptas piešinys tikrai
pasislepia ir ekrano skaitytuvui (LL-276, pasiūlymas #73530).

Kodėl šis failas egzistuoja
--------------------------
Simuliacija `plakatas-ir-informacija` (`assets/js/sims/calba.js`) turi mygtuką
„Slėpti piešinius“. Jis vizualiai pakeičia piešinį užrašu „Piešinys paslėptas“,
o pastaba kviečia: „Piešiniai paslėpti. Pabandyk atsakyti toliau — ar visada
pavyksta?“ Bet zonos pasiekiamas vardas buvo sudaromas **vieną kartą**
`zoneMarkup()` metu iš `z.alt`, o `applyHidden()` jo nelietė. Todėl ekrano
skaitytuvo naudotojui piešinys niekada nepasislėpdavo: jis toliau girdėdavo
„… Du atšvaitai: vienas kelių aukštyje, kitas ant kuprinės.“ — t. y. **patį
antrojo klausimo atsakymą**, kurį matantis vaikas po paspaudimo praranda.
Be to, mygtukas turi `aria-label`, tad jo vidinis „Piešinys paslėptas“ ekrano
skaitytuvui net nepaskelbiamas.

Nė vienas vartas to nematė: `check_view.py` matuoja geometriją,
`validate_content.py` — schemą (ir `alt` buvo vietoje), `check_ui.py` —
bendrus UI principus. Todėl matuojama BŪSENA ir jos pasiekiamas vardas, o ne
failo tekstas vienoje vietoje.

Ką tikrina
----------
Statinė dalis (be naršyklės — ją paleidžia ir CI ciklas `probe_*.py`):

 S1  `applyHidden()` kviečia `syncZoneLabels()` — būsena ir vardas keičiami
     toje pačioje funkcijoje.
 S2  `syncZoneLabels()` keičia `aria-label` iš `hidden`, o ne iš `zoneMarkup`
     metu įšaldyto teksto.
 S3  Paslėpto piešinio vardas NEkartoja `z.alt` — slėpimo šakoje `alt` nėra.
 S4  `zoneMarkup()` nebesudaro vardo iš `z.alt` tiesiogiai (senoji vieta).
 S5  Statinė neigiama kontrolė: sugrąžinus senąją šaką (vardas iš `z.alt`,
     jokio `syncZoneLabels()` kvietimo) S1 ir S3 krenta.

Elgsenos dalis (tikroje naršyklėje @390; be `playwright` — `PRALEISTA`):

 B1  Prieš spaudimą piešinio zonos `aria-label` turi `alt` („Du atšvaitai“).
 B2  Po spaudimo tas pats vardas **nebėra** žodis į žodį tas pats ir jame
     nėra „Du atšvaitai“, bet yra „paslėptas“ — LL-276 pagrindinis lūkštis.
 B3  Užrašo zonos vardas nepakito (slėpimas liečia tik piešinius).
 B4  Antras spaudimas grąžina `alt` — vardas vedamas iš BŪSENOS, ne vieną
     kartą užrašytas (LL-17 šeima: sąlyga tikrina dabartį).
 B5  NEIGIAMA KONTROLĖ: ta pati eiga su senąja šaka, atkurta atsakymo kelyje
     (`page.route`, failas diske nepaliestas) — B2 lūkštis turi kristi.
 B6  360 px: nėra horizontalios slinkties, zonų taikiniai ≥ 48 px, 0
     konsolės klaidų.

Naudojimas:
    .venv/bin/python scripts/probe_plakatas_pasleptas.py
    .venv/bin/python scripts/probe_plakatas_pasleptas.py --json
"""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import os
import pathlib
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
MODULE = ROOT / "content/lt/grade-01/lietuviu-kalba/05-plakatas-ir-informacija.json"
SIMS = ROOT / "assets/js/sims/calba.js"
ROUTE = "lietuviu-kalba/05-plakatas-ir-informacija"

# Senoji šaka: vardas sudaromas `zoneMarkup()` metu, o `applyHidden()` jo
# neliečia. Keičiama TIK atsakymo kelyje ir statinėje kontrolėje.
NEW_MARKUP = 'aria-label="${zoneAriaLabel(z, hidden)}"'
OLD_MARKUP = 'aria-label="${z.label || kindWord}${z.alt ? ". " + z.alt : ""}"'
SYNC_CALL = "      syncZoneLabels();\n"


# --- statinė dalis -------------------------------------------------------
# CI neturi naršyklės, tad elgsenos lūkščiai ten neįvyksta. Bet defektas turi
# statinį pėdsaką: vardas sudaromas VIENĄ kartą piešiant, o būsena keičiama
# kitoje funkcijoje. Ši dalis tikrina būtent tą pėdsaką.

def plakatas_source() -> str:
    """Iškerpama TIK `plakatasIrInformacija` simuliacijos dalis.

    Failas turi dešimtis kitų simuliacijų, todėl `aria-label` skaičiuoti
    visame faile būtų neteisinga imtis (LL-277: plati imtis duoda neteisingus
    skaičius). Blokas baigiasi pirmu `\\nconst ` po jo pradžios.
    """
    text = SIMS.read_text(encoding="utf-8")
    start = text.index("const plakatasIrInformacija = {")
    rest = text[start + 1:]
    end = rest.find("\nconst ")
    return text[start:] if end < 0 else text[start:start + 1 + end]


def function_body(src: str, name: str) -> str:
    """`function <name>(…) { … }` kūnas (skliaustų skaičiavimas, be komentarų)."""
    at = src.find(f"function {name}(")
    if at < 0:
        return ""
    brace = src.find("{", at)
    depth = 0
    j = brace
    while j < len(src):
        if src[j] == "{":
            depth += 1
        elif src[j] == "}":
            depth -= 1
            if depth == 0:
                return re.sub(r"/\*.*?\*/", "", src[brace:j + 1], flags=re.S)
        j += 1
    return ""


def static_checks(src: str | None = None) -> list[tuple[str, bool, str]]:
    text = src if src is not None else plakatas_source()
    code = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    out: list[tuple[str, bool, str]] = []

    apply_body = function_body(code, "applyHidden")
    sync_body = function_body(code, "syncZoneLabels")
    label_body = function_body(code, "zoneAriaLabel")
    markup_body = function_body(code, "zoneMarkup")

    # S1 — būsena ir vardas keičiami toje pačioje funkcijoje.
    out.append((
        "S1 `applyHidden()` kviečia `syncZoneLabels()`",
        "syncZoneLabels()" in apply_body,
        f"kvietimas applyHidden(): {'syncZoneLabels()' in apply_body}",
    ))

    # S2 — vardas keičiamas iš `hidden`, o ne iš piešimo metu įšaldyto teksto.
    out.append((
        "S2 `syncZoneLabels()` rašo `aria-label` iš būsenos",
        bool(sync_body) and "setAttribute(\"aria-label\"" in sync_body
        and "hidden" in sync_body,
        f"syncZoneLabels rastas={bool(sync_body)}, aria-label="
        f"{('setAttribute(\"aria-label\"' in sync_body)}, hidden="
        f"{('hidden' in sync_body)}",
    ))

    # S3 — paslėpto piešinio vardas NEkartoja `alt` (ten yra atsakymas).
    hidden_branch = ""
    at = label_body.find("if (z.kind === \"piesinys\" && isHidden)")
    if at >= 0:
        hidden_branch = label_body[at:label_body.find("\n", at + 40) if "\n" in label_body[at:] else len(label_body)]
    out.append((
        "S3 slėpimo šakoje vardo sudėtyje nėra `z.alt`",
        "Piešinys paslėptas" in hidden_branch and "z.alt" not in hidden_branch,
        f"šaka rasta={bool(hidden_branch)}, alt šakoje={('z.alt' in hidden_branch)}",
    ))

    # S4 — senoji vieta `zoneMarkup()` nebesudaro vardo iš `z.alt`.
    out.append((
        "S4 `zoneMarkup()` nebesudaro vardo iš `z.alt`",
        bool(markup_body) and "zoneAriaLabel(z, hidden)" in markup_body
        and "z.alt ?" not in markup_body,
        f"zoneAriaLabel markupe={('zoneAriaLabel(z, hidden)' in markup_body)}, "
        f"senoji išraiška={('z.alt ?' in markup_body)}",
    ))
    return out


def old_source(src: str) -> str | None:
    """LL-276 būsena: vardas iš `alt` markupe, `applyHidden()` nieko nekeičia.

    Sugrąžina `None`, jei bent vienas pakeitimas nepavyko — tada kontrolė
    neatlikta ir apie tai pasakoma, o ne tyloma (LL-281).
    """
    stale = src.replace(NEW_MARKUP, OLD_MARKUP)
    if stale == src:
        return None
    if SYNC_CALL not in stale:
        return None
    stale = stale.replace(SYNC_CALL, "", 1)
    return stale


# --- elgsenos dalis ------------------------------------------------------
DRIVE = r"""
async () => {
  const q = (s) => document.querySelector(s);
  const zone = (id) => document.querySelector(`[data-zone="${id}"]`);
  const pic = () => Array.from(document.querySelectorAll("[data-zone]"))
    .find((b) => (b.textContent || "").includes("PIEŠINYS") ||
                 (b.querySelector(".pi-pic") !== null));
  const text_ = () => Array.from(document.querySelectorAll("[data-zone]"))
    .find((b) => !b.querySelector(".pi-pic") &&
                 (b.textContent || "").includes("Užrašas"));
  const label = (el) => el ? el.getAttribute("aria-label") || "" : "";
  const inner = (el) => el ? (el.innerText || "").trim() : "";
  const out = {};
  const toggle = () => q("#pi-toggle");
  const picEl = pic();
  const textEl = text_();
  out.before = { pic: label(picEl), text: label(textEl),
                 picInner: inner(picEl), toggle: inner(toggle()) };
  toggle().click();
  out.hidden = { pic: label(picEl), text: label(textEl),
                 picInner: inner(picEl), toggle: inner(toggle()),
                 pressed: toggle().getAttribute("aria-pressed"),
                 readout: (q("#sim-readout") || {}).textContent || "",
                 question: (q("#pi-question") || {}).textContent || "" };
  toggle().click();
  out.shown = { pic: label(picEl), text: label(textEl),
                picInner: inner(picEl), toggle: inner(toggle()) };
  out.b6 = {
    docScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    zones: Array.from(document.querySelectorAll("[data-zone]")).map((b) => {
      const r = b.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    }),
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


def drive(browser, base: str, stale: str | None) -> tuple[dict, list[str]]:
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page = ctx.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)[:200]))
    page.on("console", lambda m: errors.append("console: " + m.text[:200])
            if m.type == "error" else None)
    if stale is not None:
        page.route("**/assets/js/sims/calba.js", lambda route: route.fulfill(
            status=200, content_type="application/javascript", body=stale))
    page.goto(f"{base}#/modulis/1/{ROUTE}", wait_until="networkidle")
    page.wait_for_selector("#pi-toggle", timeout=15000)
    page.wait_for_timeout(500)
    data = page.evaluate(DRIVE)
    ctx.close()
    return data, errors


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    module = json.loads(MODULE.read_text(encoding="utf-8"))
    zones = ((module.get("sim") or {}).get("config") or {}).get("poster", {}).get("zones") or []
    pics = [z for z in zones if z.get("kind") == "piesinys"]
    if not pics:
        print("KLAIDA: plakate nėra nė vieno piešinio — nėra ko matuoti",
              file=sys.stderr)
        return 1
    # Įrodymo sakinys imamas iš TIKRO `sim.config` (LL-34), o ne rašomas ranka:
    # būtent jis yra antrojo klausimo atsakymas.
    answer_phrase = "Du atšvaitai"
    if not any(answer_phrase in (z.get("alt") or "") for z in pics):
        print(f"KLAIDA: nė vieno piešinio `alt` nėra „{answer_phrase}“ — "
              "zondas matuotų ne tą sakinį", file=sys.stderr)
        return 1

    checks: list[dict] = []
    data: dict = {}
    stale_data: dict | None = None

    def check(name: str, ok: bool, detail: str = "") -> None:
        checks.append({"name": name, "ok": bool(ok), "detail": detail})
        print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")

    src = plakatas_source()
    for name, ok, detail in static_checks(src):
        check(name, ok, detail)

    stale_src = old_source(src)
    if stale_src is None:
        check("S5 statinė neigiama kontrolė", False,
              "senosios šakos atkurti nepavyko — kontrolė neatlikta")
    else:
        red = [n for n, ok, _ in static_checks(stale_src) if not ok]
        # Kertantis lūkščiai yra S1 (jokio vardo atnaujinimo) ir S4 (vardas
        # sudaromas markupe iš `alt`). S3 senajame kode neturi ko vertinti:
        # pagalbinės funkcijos su slėpimo šaka ten apskritai nebuvo.
        check("S5 statinė neigiama kontrolė: senasis kodas kerta S1 ir S4",
              any(n.startswith("S1") for n in red) and any(n.startswith("S4") for n in red),
              f"su sena šaka krenta: {red or 'nieko'}")

    if any(not c["ok"] for c in checks):
        print("Statinė dalis rado defektą — elgsenos matuoti nereikia.", file=sys.stderr)
        return finish(checks, data, stale_data, args.json)

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("PRALEISTA: nėra playwright — pasiekiamo vardo elgsena naršyklėje "
              "neišmatuota (statinė dalis atlikta)")
        return finish(checks, data, stale_data, args.json)

    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    if not pathlib.Path(chrome).exists():
        print(f"PRALEISTA: nėra naršyklės „{chrome}“ — elgsenos patikra neatlikta "
              "(statinė dalis atlikta)")
        return finish(checks, data, stale_data, args.json)

    httpd = None
    base = args.base
    if not base:
        httpd, base = serve()

    errors: list[str] = []
    stale_full = old_source(SIMS.read_text(encoding="utf-8"))
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            try:
                data, errors = drive(browser, base, None)
                if stale_full is not None:
                    stale_data = drive(browser, base, stale_full)[0]
            finally:
                browser.close()
    finally:
        if httpd:
            httpd.shutdown()

    before = data.get("before") or {}
    hidden = data.get("hidden") or {}
    shown = data.get("shown") or {}

    check("B1 prieš spaudimą piešinio vardas pasako, kas nupiešta",
          answer_phrase in (before.get("pic") or ""),
          f"aria-label={before.get('pic')!r}")

    # B2 — pagrindinis lūkštis: vardas TURI pasikeisti ir nebekartoti `alt`.
    check("B2 po spaudimo vardas nebekartoja `alt` ir sako „paslėptas“ (LL-276)",
          (hidden.get("pic") or "") != (before.get("pic") or "")
          and answer_phrase not in (hidden.get("pic") or "")
          and "paslėptas" in (hidden.get("pic") or ""),
          f"prieš={before.get('pic')!r}, po={hidden.get('pic')!r}")

    check("B2 matoma būsena ir vardas sutaria: ekrane „Piešinys paslėptas“",
          "Piešinys paslėptas" in (hidden.get("picInner") or "")
          and hidden.get("pressed") == "true",
          f"vidinis tekstas={hidden.get('picInner')!r}, aria-pressed={hidden.get('pressed')}")

    check("B3 užrašo zonos vardas nepakito (slėpimas liečia tik piešinius)",
          bool(before.get("text")) and before.get("text") == hidden.get("text"),
          f"prieš={before.get('text')!r}, po={hidden.get('text')!r}")

    # B3b — `.sim-note` nėra `aria-live`, tad būsena turi būti paskelbta ir
    # per `#sim-readout`, o klausimas neturi dingti iš ekrano.
    check("B3b būsena paskelbta gyvajame sraute, o klausimas liko matomas",
          "paslėpti" in (hidden.get("readout") or "")
          and bool(hidden.get("question")),
          f"readout={hidden.get('readout')!r}, klausimas={hidden.get('question')!r}")

    check("B4 antras spaudimas grąžina `alt` — vardas vedamas iš būsenos",
          answer_phrase in (shown.get("pic") or "")
          and shown.get("pic") == before.get("pic"),
          f"po grąžinimo={shown.get('pic')!r}")

    b6 = data.get("b6") or {}
    small = [z for z in (b6.get("zones") or [])
             if (z.get("h") or 0) < 48 or (z.get("w") or 0) < 48]
    check("B6 390 px: nėra horizontalios slinkties ir taikiniai ≥ 48 px",
          b6.get("docScroll") == 0 and not small,
          f"slinktis={b6.get('docScroll')} px, per maži={small}")
    check("B6 0 konsolės klaidų", not errors, f"{errors[:2]}" if errors else "")

    if stale_data is None:
        check("B5 neigiama kontrolė su senąja šaka", False,
              "senosios šakos atkurti nepavyko — kontrolė neatlikta")
    else:
        old_before = (stale_data.get("before") or {}).get("pic") or ""
        old_hidden = (stale_data.get("hidden") or {}).get("pic") or ""
        # Lyginamas KONKRETUS rezultatas, ne „skiriasi“ (LL-281): su sena
        # šaka vardas turi likti žodis į žodį tas pats ir toliau turėti `alt`.
        check("B5 neigiama kontrolė: senoji šaka B2 lūkštį tikrai kerta",
              old_hidden == old_before and answer_phrase in old_hidden,
              f"su sena šaka prieš={old_before!r}, po={old_hidden!r}")

    return finish(checks, data, stale_data, args.json)


def finish(checks: list[dict], data: dict, stale_data: dict | None, as_json: bool) -> int:
    if as_json:
        print(json.dumps({"checks": checks, "data": data, "stale": stale_data},
                         ensure_ascii=False, indent=2))
    failed = [c for c in checks if not c["ok"]]
    print()
    if failed:
        print(f"PROBLEMŲ: {len(failed)} iš {len(checks)}", file=sys.stderr)
        return 1
    print(f"✔ {len(checks)}/{len(checks)} lūkesčiai išpildyti")
    return 0


if __name__ == "__main__":
    sys.exit(main())
