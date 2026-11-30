#!/usr/bin/env python3
"""Elgsenos zondas: `01-garsas-ir-raide` perėjimo langas (LL-275, #73529).

Kodėl šis failas egzistuoja
--------------------------
2026-11-30 (#657, pasiūlymas #73529) simuliacija `garso-raides`
(`assets/js/sims/calba.js`) teisingą raidę įskaitydavo IŠKART (`i += 1`), o
kitą žodį parodydavo po 1,4 s. Per tą langą mygtukai likdavo DOM'e, aktyvūs ir
net pažymėti teisingu rėmeliu. Antras vaiko paspaudimas (6–7 metų vaikui tai
įprastas gestas) įvykdydavo tą pačią šaką antrą kartą: `i` pašokdavo per vieną
žodį, tas žodis niekada nepasirodydavo, o pabaigoje vis tiek buvo sakoma
„Įveikei visas raides!“. Vaikas neturėjo jokio signalo, kad kažko nematė.

Nė vienas vartas to nematė: `check_view.py` matuoja geometriją,
`validate_content.py` — JSON laukus, o antras paspaudimas tame pačiame
elemente yra teisėtas įvykis. Todėl matuojama BŪSENA laike, o ne failas.

Ką tikrina
----------
Statinė dalis (be naršyklės — ją paleidžia ir CI ciklas `probe_*.py`):

 S1  `i += 1` garso-raides bloke yra lygiai viename kodo taške (imtis — tik
     tos simuliacijos blokas, komentarai iškerpami).
 S2  Tas didinimas yra `advance()` ATIDĖTOJE dalyje, o ne paspaudimo šakoje —
     būtent tai ir buvo defektas.
 S3  Užraktas uždedamas `advance()`, nuimamas `draw()`, o paspaudimas lange
     atmetamas SU paaiškinimu („Palauk…“), ne tyliai (LL-04).
 S4  „Bandyti dar kartą“ išvalo `busy` ir `transition` (LL-280).
 S5  Paveikslėlio garsas imamas iš scenoje esančio žodžio (`current`).
 S6  Statinė neigiama kontrolė: ta pati dalis su senąja šaka turi kirsti S2.

Elgsenos dalis (tikroje naršyklėje @360; be `playwright` — `PRALEISTA`):

 B1  Vienas paspaudimas → po 1,6 s „Žodis 2 iš N“ (perėjimas įvyksta vieną
     kartą).
 B2  Paspaudimas ir antras po 25 ms → po 1,6 s **irgi** „Žodis 3 iš N“, o ne
     „Žodis 4 iš N“ (LL-275). Tai pagrindinis lūkštis.
 B3  Perėjimo langą antras paspaudimas neturi pateikti neteisingo atsakymo
     grįžtamojo ryšio („Paklausyk dar kartą“): vaikas jau atsakė teisingai, o
     tekstas turi pasakyti, kad reikia palaukti (LL-04).
 B4  Švarus ciklas atskirai įkeltame puslapyje: readout seka 1…N be tarpų, o
     pabaigos sąraše lygiai N žodžių ir `simDone` tampa `true` tik su juo.
 B5  „Bandyti dar kartą“ paleidžia antrą ciklą, kuriame perėjimas vėl
     veikia (LL-280).
 B6  360 px: nėra horizontalios slinkties, raidžių taikiniai ≥ 48 px, 0
     konsolės klaidų.
 B7  NEIGIAMA KONTROLĖ: ta pati B1+B2 eiga su atšauktu taisymu (senoji šaka
     atkurta atsakymo kelyje per `page.route`, failas diske nepaliestas) —
     B2 lūkštis turi kristi ir įvardyti gautą „Žodis 4 iš N“.

Naudojimas:
    .venv/bin/python scripts/probe_garsas_ir_raide.py          # pats kelia serverį
    .venv/bin/python scripts/probe_garsas_ir_raide.py --json

Be `playwright` arba be naršyklės zondas atsako `PRALEISTA` ir grąžina 0 —
tai pasakoma žodžiu, o ne nutylima. CI neturi naršyklės, tad ten šis zondas
neįrodo nieko; modelio elgseną CI dengia tik tie zondai, kurie veikia be
tinklo (pvz. `probe_index_fields.py`).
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
MODULE = ROOT / "content/lt/grade-01/lietuviu-kalba/01-garsas-ir-raide.json"
SIMS = ROOT / "assets/js/sims/calba.js"
ROUTE = "lietuviu-kalba/01-garsas-ir-raide"

# Senoji šaka — LL-275 būsena. Keičiama TIK atsakymo kelyje, niekada faile.
OLD_BRANCH = (
    "            i += 1;\n"
    '            setTimeout(() => { if (i < items.length) draw(); else finish(); }, 1400);'
)
NEW_BRANCH = "            advance();"

# --- statinė dalis -------------------------------------------------------
# CI neturi naršyklės, tad elgsenos lūkščiai ten neįvyksta. Bet pats defektas
# turi statinį pėdsaką: `i` didinamas VEIKSMŲ ŠAKOJE, o ne atidėtoje funkcijoje.
# Ši dalis tikrina būtent tą pėdsaką ir todėl veikia ir be `playwright`.


def garsoRaides_source() -> str:
    """Iškerpama TIK `garsoRaides` simuliacijos dalis.

    Failas turi dešimtis kitų simuliacijų, todėl `i += 1` skaičiuoti visame
    faile būtų neteisinga imtis (LL-277: plati imtis duoda neteisingus
    skaičius). Blokas baigiasi pirmu `const <vardas> = {` po jo.
    """
    text = SIMS.read_text(encoding="utf-8")
    start = text.index("const garsoRaides = {")
    rest = text[start + 1:]
    end = rest.find("\nconst ")
    return text[start:] if end < 0 else text[start:start + 1 + end]


def static_checks(text: str | None = None) -> list[tuple[str, bool, str]]:
    src = text if text is not None else garsoRaides_source()
    # Komentarai neatmetami būtų tas pats LL-277 defektas kitoje vietoje:
    # pamoka apie `i += 1` minima komentaruose, tad skaičiuojant visą tekstą
    # gaunami du radiniai ten, kur kodo eilutė viena. Todėl `/* … */` blokai
    # iškerpami PRIEŠ skaičiuojant.
    code = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    out: list[tuple[str, bool, str]] = []

    # S1 — `i` didinamas vienoje vietoje (vienas būsenos šaltinis).
    incs = len(re.findall(r"\bi \+= 1", code))
    out.append(("S1 garso-raides: `i += 1` yra lygiai vienoje kodo vietoje",
                incs == 1, f"radinių kode: {incs}"))

    # S2 — tas vienas didinimas yra ATIDĖTOS funkcijos viduje, o ne paspaudimo
    # šakoje. Būtent tai ir buvo LL-275 defektas.
    adv_at = code.find("function advance()")
    body = code[adv_at:] if adv_at >= 0 else ""
    timer_at = body.find("setTimeout(")
    timer_end = body.find("}, 1400);", timer_at) if timer_at >= 0 else -1
    inside_timer = (adv_at >= 0 and timer_at >= 0 and timer_end > timer_at
                    and "i += 1" in body[timer_at:timer_end])
    out.append(("S2 `i += 1` yra `advance()` atidėtoje dalyje, o ne paspaudime",
                inside_timer,
                f"advance rastas={adv_at >= 0}, setTimeout rastas={timer_at >= 0}, "
                f"didinimas viduje={inside_timer}"))

    # S3 — užraktas: uždedamas veiksmo pradžioje, nuimamas perpiešiant, o
    # paspaudimas lange atmetamas SU paaiškinimu (LL-04), ne tyliai.
    draw_at = code.find("function draw()")
    draw_body = code[draw_at:adv_at] if draw_at >= 0 and adv_at > draw_at else ""
    out.append(("S3 užraktas uždedamas `advance()`, nuimamas `draw()`",
                "busy = true" in body and "busy = false" in draw_body,
                f"busy=true advance(): {'busy = true' in body}; "
                f"busy=false draw(): {'busy = false' in draw_body}"))
    guard_at = code.find("if (busy) {")
    guard_note = "Palauk" in code[guard_at:guard_at + 260] if guard_at >= 0 else False
    out.append(("S3 antras paspaudimas atmetamas su paaiškinimu, ne tyliai",
                guard_at >= 0 and guard_note,
                f"apsauga rasta={guard_at >= 0}, paaiškinimas={guard_note}"))

    # S4 — „Bandyti dar kartą“ atstato VISĄ būseną (LL-280), ne tik `i`.
    again_at = code.find('#gr-again')
    again_end = code.find("});", again_at) if again_at >= 0 else -1
    again_body = code[again_at:again_end] if again_at >= 0 and again_end > again_at else ""
    out.append(("S4 „Bandyti dar kartą“ išvalo `busy` ir `transition`",
                "busy = false" in again_body and "clearTimeout" in again_body,
                f"busy={('busy = false' in again_body)}, "
                f"clearTimeout={('clearTimeout' in again_body)}"))

    # S5 — paveikslėlio garsas imamas iš scenoje esančio žodžio, o ne `items[i]`.
    # Imtis — TIK to mygtuko apdorojimas, iki jo `});`: kitaip į ją patektų
    # `draw()` vidus su `items[i % items.length]` (LL-277).
    pic_at = code.find('querySelector(".picture").addEventListener')
    pic_end = code.find("});", pic_at) if pic_at >= 0 else -1
    pic_body = code[pic_at:pic_end] if pic_at >= 0 and pic_end > pic_at else ""
    out.append(("S5 paveikslėlis taria scenoje esantį žodį (`current`)",
                bool(pic_body) and "current ||" in pic_body and "items[i" not in pic_body,
                f"apdorojimas rastas={bool(pic_body)}, "
                f"current={('current ||' in pic_body)}, "
                f"items[i]={('items[i' in pic_body)}"))
    return out

def drop_function(text: str, name: str) -> tuple[str, bool]:
    """Pašalina `function <name>(…) { … }` bloką (skliaustų skaičiavimas).

    Reikia statinei neigiamai kontrolei: senoji šaka neturėjo `advance()`, o be
    jo pašalinimo `S2` liktų žalia ir su grąžintu defektu — matuoklis, žalias
    ir sergančiam modeliui, yra tas pats defektas, kurį taisome.
    """
    i = text.find(f"function {name}(")
    if i < 0:
        return text, False
    j = text.find("{", i)
    depth = 0
    while j < len(text):
        if text[j] == "{":
            depth += 1
        elif text[j] == "}":
            depth -= 1
            if depth == 0:
                return text[:i] + text[j + 1:], True
        j += 1
    return text, False


def old_source(source: str) -> str | None:
    """LL-275 būsena: `i += 1` ir `setTimeout` paspaudimo šakoje, be `advance()`.

    Sugrąžina `None`, jei bent vienas pakeitimas nepavyko — tada kontrolė
    neatlikta ir apie tai pasakoma, o ne tylima (LL-281).
    """
    stale = source.replace(NEW_BRANCH, OLD_BRANCH)
    if stale == source:
        return None
    stale, dropped = drop_function(stale, "advance")
    return stale if dropped else None


# Bendra pagalbinė dalis: tiek pirmame, tiek antrame važiavime ta pati.
PRELUDE = r"""
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const q = (s) => document.querySelector(s);
  const rd = () => (q("#sim-readout") || {}).textContent || "";
  const nt = () => (q("#sim-note") || {}).textContent || "";
  const letters = () => Array.from(document.querySelectorAll("#gr-letters [data-letter]"));
  const emoji = () => ((q("#gr-emoji") || {}).textContent || "").trim();
  const done = () => {
    const raw = localStorage.getItem("suprask:progress:v1");
    if (!raw) return null;
    const p = JSON.parse(raw);
    return ((p.modules || {})[MODULE_ID] || {}).simDone ?? null;
  };
  /* Teisinga raidė imama iš TIKRO `sim.config` pagal ekrane esantį paveikslėlį,
     o ne iš kietos raidės: modulis gali pakeisti žodžius, o zondas turi spausti
     tą raidę, kurią modulis laiko pirmąja (LL-21, LL-34). */
  const correctLetter = () => {
    const it = ITEMS.find((x) => String(x.emoji).trim() === emoji());
    return it ? String(it.letter) : "";
  };
  const clickCorrect = () => {
    const want = correctLetter();
    const b = letters().find((x) => x.dataset.letter === want);
    if (!b) return { clicked: false, want };
    b.click();
    return { clicked: true, want };
  };
  const indexOf = (text) => {
    const m = /Žodis (\d+) iš (\d+)/.exec(text || "");
    return m ? { i: Number(m[1]), n: Number(m[2]) } : null;
  };
"""

# Pirmas važiavimas: vienas paspaudimas, tada dvigubas per langą, matmenys.
DRIVE_A = "async () => {" + PRELUDE + r"""
  const out = {};
  out.initial = {
    letters: letters().length,
    configItems: ITEMS.length,
    hasEmoji: Boolean(emoji()),
    readout: rd(),
    simDone: done(),
  };

  /* B1 — vienas paspaudimas → tiksliai vienas žingsnis */
  const first = clickCorrect();
  out.b1First = first;
  await sleep(1650);
  out.b1 = { readout: rd(), parsed: indexOf(rd()), simDone: done() };

  /* B2 ir B3 — paspaudimas ir antras po 25 ms tame pačiame lange */
  const second = clickCorrect();
  await sleep(25);
  const third = clickCorrect();
  out.b2During = {
    first: second,
    second: third,
    note: nt(),
    readout: rd(),
    parsed: indexOf(rd()),
  };
  await sleep(1650);
  out.b2 = { readout: rd(), parsed: indexOf(rd()), simDone: done() };

  /* B6 — matmenys 360 px (prieš pabaigą, kol raidžių mygtukai yra) */
  out.b6 = {
    docScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    letters: letters().map((b) => {
      const r = b.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height),
               fs: +parseFloat(getComputedStyle(b).fontSize).toFixed(1) };
    }),
  };
  return out;
}"""

# Antras važiavimas (šviežiai įkeltas puslapis): visas ciklas ir antras ciklas.
DRIVE_B = "async () => {" + PRELUDE + r"""
  const out = {};
  const seen = [];
  const record = () => {
    const p = indexOf(rd());
    if (p && seen[seen.length - 1] !== p.i) seen.push(p.i);
  };
  record();
  let guard = 0;
  let clicks = 0;
  while (!q("#gr-again") && guard < 40) {
    guard += 1;
    if (!clickCorrect().clicked) { await sleep(120); continue; }
    clicks += 1;
    await sleep(1650);
    record();
  }
  const chips = Array.from(document.querySelectorAll("#sim-stage li"));
  out.b4 = {
    guard,
    clicks,
    seenIndices: seen,
    chips: chips.length,
    finished: Boolean(q("#gr-again")),
    readout: rd(),
    simDone: done(),
    firstSentence: (q("#gr-fin-q") || {}).textContent || "",
  };

  /* B5 — antras ciklas po „Bandyti dar kartą“ vėl turi perėjimą */
  const again = q("#gr-again");
  if (again) again.click();
  await sleep(250);
  out.b5Start = rd();
  const back = clickCorrect();
  await sleep(25);
  clickCorrect();
  await sleep(1650);
  out.b5 = { clicked: back.clicked, readout: rd(), parsed: indexOf(rd()) };
  return out;
}"""


def serve() -> tuple[socketserver.TCPServer, str]:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))

    class Quiet(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    httpd = Quiet(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


def prep(driver: str, items: list[dict], module_id: str) -> str:
    return (driver.replace("ITEMS", json.dumps(items, ensure_ascii=False))
                  .replace("MODULE_ID", json.dumps(module_id)))


def open_module(browser, base: str, meta: dict, stale: str | None):
    """Naujas kontekstas + puslapis su pasirinktinai pakeistu `calba.js`."""
    ctx = browser.new_context(viewport={"width": 360, "height": 780})
    page = ctx.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)[:200]))
    page.on("console", lambda m: errors.append("console: " + m.text[:200])
            if m.type == "error" else None)
    if stale is not None:
        page.route("**/assets/js/sims/calba.js", lambda route: route.fulfill(
            status=200, content_type="application/javascript", body=stale))
    page.goto(f"{base}#/modulis/1/{meta['route']}", wait_until="networkidle")
    page.wait_for_timeout(700)
    return ctx, page, errors


def collect(pw, chrome: str, base: str, meta: dict, stale: str | None) -> tuple[dict, list[str]]:
    browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
    try:
        ctx, page, errors = open_module(browser, base, meta, stale)
        a = page.evaluate(prep(DRIVE_A, meta["items"], meta["id"]))
        ctx.close()
        # Antras važiavimas tame pačiame puslapyje neįmanomas: būsena jau
        # pajudėjusi, o B4 reikalauja sekos nuo 1. Todėl puslapis įkeliamas iš
        # naujo — šviežias modelis, ta pati naršyklė.
        ctx2, page2, errors2 = open_module(browser, base, meta, stale)
        b = page2.evaluate(prep(DRIVE_B, meta["items"], meta["id"]))
        ctx2.close()
        return {**a, **b}, errors + errors2
    finally:
        browser.close()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    module = json.loads(MODULE.read_text(encoding="utf-8"))
    cfg = (module.get("sim") or {}).get("config") or {}
    items = cfg.get("items") or []
    if not items:
        print("KLAIDA: `sim.config.items` tuščias — nėra ko matuoti", file=sys.stderr)
        return 1
    meta = {"id": module.get("id"), "route": ROUTE, "items": items}
    n = len(items)

    checks: list[dict] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        checks.append({"name": name, "ok": bool(ok), "detail": detail})
        print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")

    def finish() -> int:
        if args.json:
            print(json.dumps({"checks": checks, "data": data, "stale": stale_data},
                             ensure_ascii=False, indent=2))
        failed = [c for c in checks if not c["ok"]]
        print()
        if failed:
            print(f"PROBLEMŲ: {len(failed)} iš {len(checks)}", file=sys.stderr)
            return 1
        print(f"✔ {len(checks)}/{len(checks)} lūkesčiai išpildyti")
        return 0

    data: dict = {}
    stale_data: dict | None = None

    # Statinė dalis — veikia VISADA, ir ten, kur naršyklės nėra (CI). Todėl
    # defektas, kurio pėdsakas yra kode, nepasilieka be jokio varto.
    for name, ok, detail in static_checks():
        check(name, ok, detail)

    # S6 — neigiama statinė kontrolė, veikianti be naršyklės: ta pati statinė
    # dalis su senąja šaka turi kristi. Kertantis lūkštis yra **S2** (vieta:
    # atidėtoje funkcijoje, ne paspaudime), o ne S1: senajame kode `i += 1`
    # irgi buvo vienas — jis buvo tik NE TOJE vietoje. Todėl S1 vienas
    # neįrodo nieko, ir kontrolė reikalauja būtent S2.
    source = SIMS.read_text(encoding="utf-8")
    src_only = garsoRaides_source()
    stale = old_source(src_only)
    if stale is None:
        check("S6 statinė neigiama kontrolė", False,
              "senojo kodo atkurti nepavyko — kontrolė neatlikta")
    else:
        old = static_checks(stale)
        red = [n for n, ok, _ in old if not ok]
        check("S6 statinė neigiama kontrolė: senasis kodas kerta S2",
              bool(red) and any(n.startswith("S2") for n in red),
              f"su sena šaka krenta: {red or 'nieko'}")

    if any(not c["ok"] for c in checks):
        print("Statinė dalis rado defektą — elgsenos matuoti nereikia.", file=sys.stderr)
        return finish()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("PRALEISTA: nėra playwright — perėjimo lango elgsena naršyklėje "
              "neišmatuota (statinė dalis atlikta)")
        return finish()

    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    if not pathlib.Path(chrome).exists():
        print(f"PRALEISTA: nėra naršyklės „{chrome}“ — elgsenos patikra neatlikta "
              "(statinė dalis atlikta)")
        return finish()

    stale = old_source(source)
    if stale is None:
        print("DĖMESIO: senosios šakos atkurti nepavyko — elgsenos neigiama "
              "kontrolė neatlikta", file=sys.stderr)

    httpd = None
    base = args.base
    if not base:
        httpd, base = serve()

    errors: list[str] = []
    try:
        with sync_playwright() as pw:
            data, errors = collect(pw, chrome, base, meta, None)
            stale_data = collect(pw, chrome, base, meta, stale)[0] if stale else None
    finally:
        if httpd:
            httpd.shutdown()

    init = data.get("initial") or {}
    check("B0 simuliacija įsikėlė: raidžių variantai ir pirmas žodis",
          (init.get("letters") or 0) >= 2 and init.get("configItems") == n
          and bool(init.get("hasEmoji")) and init.get("simDone") in (None, False),
          f"raidžių mygtukai={init.get('letters')}, config={init.get('configItems')}, "
          f"simDone={init.get('simDone')}, readout={init.get('readout')!r}")

    b1 = data.get("b1") or {}
    check("B1 vienas paspaudimas — tiksliai vienas žingsnis",
          (data.get("b1First") or {}).get("clicked") is True
          and (b1.get("parsed") or {}).get("i") == 2,
          f"po 1,6 s readout={b1.get('readout')!r}")

    during = data.get("b2During") or {}
    b2 = data.get("b2") or {}
    got = (b2.get("parsed") or {}).get("i")
    check("B2 antras paspaudimas per 25 ms nepraleidžia žodžio (LL-275)",
          (during.get("first") or {}).get("clicked") is True
          and (during.get("second") or {}).get("clicked") is True
          and got == 3,
          f"readout po 1,6 s={b2.get('readout')!r}, laukta „Žodis 3 iš {n}“, gauta {got}")

    check("B3 perėjimo lange grįžtamasis ryšys sako LAUKTI, o ne „neteisingai“ (LL-04)",
          "Palauk" in (during.get("note") or "")
          and "Paklausyk dar kartą" not in (during.get("note") or ""),
          f"note={during.get('note')!r}, readout={during.get('readout')!r}")

    b4 = data.get("b4") or {}
    seen = b4.get("seenIndices") or []
    check("B4 įveikiant visas raides readout seka 1…N be tarpų",
          seen == list(range(1, n + 1)),
          f"seka={seen}, laukta {list(range(1, n + 1))}, paspaudimų={b4.get('clicks')}")
    check("B4 pabaigos sąrašas turi lygiai tiek žodžių, kiek buvo parodyta",
          b4.get("finished") is True and b4.get("chips") == n,
          f"žodžių sąraše={b4.get('chips')}, laukta {n}, "
          f"pabaigos klausimas={b4.get('firstSentence')!r}")
    check("B4 „Įveikei visas raides“ tik tada, kai visi žodžiai tikrai parodyti",
          b4.get("simDone") is True and b4.get("chips") == n,
          f"simDone={b4.get('simDone')}, sąraše={b4.get('chips')}")

    b5 = data.get("b5") or {}
    check("B5 antras ciklas po „Bandyti dar kartą“ vėl turi perėjimą (LL-280)",
          (b5.get("parsed") or {}).get("i") == 2 and b5.get("clicked") is True,
          f"start={data.get('b5Start')!r}, po dvigubo paspaudimo={b5.get('readout')!r}")

    b6 = data.get("b6") or {}
    small = [t for t in (b6.get("letters") or [])
             if (t.get("h") or 0) < 48 or (t.get("w") or 0) < 48]
    check("B6 360 px: nėra horizontalios slinkties ir taikiniai ≥ 48 px",
          b6.get("docScroll") == 0 and not small,
          f"slinktis={b6.get('docScroll')} px, per maži={small}")
    check("B6 0 konsolės klaidų", not errors, f"{errors[:2]}" if errors else "")

    if stale_data is None:
        check("B7 neigiama kontrolė su senąja šaka", False,
              "senosios šakos atkurti nepavyko — kontrolė neatlikta")
    else:
        old_b2 = stale_data.get("b2") or {}
        old_got = (old_b2.get("parsed") or {}).get("i")
        # Skaičius, ne „skiriasi“: `!=` būtų patenkintas ir tada, jei abi
        # versijos būtų sugedusios savaip (LL-281).
        check("B7 neigiama kontrolė: senoji šaka B2 lūkštį tikrai kerta",
              old_got == got + 1,
              f"su sena šaka gauta {old_got} (readout={old_b2.get('readout')!r}), "
              f"su taisymu — {got}")

    return finish()

if __name__ == "__main__":
    raise SystemExit(main())
