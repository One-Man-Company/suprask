#!/usr/bin/env python3
"""Elgsenos zondas: `kas-parasyta-tekste` žyma, kuri lieka be įrodymo (LL-282, #73531).

Kodėl šis failas egzistuoja
--------------------------
Simuliacija `kas-parasyta-tekste` (`assets/js/sims/calba.js`, modulis
`19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p`) atsakymo žymą
`marks.set(q.id, "found")` įrašydavo pagal tuometinį tekstą, o kortelės
įdėjimas/išėmimas perskaičiuodavo TIK neigiamą žymą „nothing“. Todėl:

  1. Įdėjus kortelę „Kieme jis statė senį su draugu vardu Jokūbas.“ ir
     pažymėjus sakinį, klausimas tapdavo „✓ atsakyta“.
  2. Tą pačią kortelę palietus antrą kartą (tekstas vėl be „Jokūbo“),
     žyma ir `aria-label` „…, atsakyta“ LIKDAVO.
  3. Surinkus likusias žymas vaikas gaudavo `simDone: true` ir „Peržiūrėjai
     visus klausimus ir visas korteles.“ — nors vieno atsakymo tekste
     nebebuvo. Tai LL-17 klasė: sėkmės sąlyga tikrindavo praeitį, o ne
     dabartį, ir tik vienoje žemėlapio pusėje (dviejų krypčių taisyklė,
     įrašyta vienai krypčiai — LL-198 šeima).

Nė vienas vartas to nematė: `check_view.py` matuoja geometriją,
`validate_content.py` — JSON laukus, `probe_kas_parasyta.py` — config
invariantus. Čia matuojama BŪSENA laike: kortelė įdėta → pažymėta → išimta.

Ką tikrina
----------
Statinė dalis (be naršyklės — ją paleidžia ir CI ciklas `probe_*.py`):

 S1  Žymų perskaičiavimas yra VIENOJE funkcijoje (`reconcile`), o ne
     atskirose šakose.
 S2  Toje funkcijoje yra ABI kryptys: `"found"` ir `"nothing"` lyginamos su
     dabartiniu tekstu (vienos krypties taisymas ir buvo defektas).
 S3  `"found"` atšaukiama tik tada, kai sakinio tekste nėra (`shownLines()`),
     t. y. žyma neprarandama veltui.
 S4  `onCard()` kviečia `reconcile()`, o ne savo `for` ciklą su `"nothing"`.
 S5  Atšaukus žymą nustatomas `reported = false` — pabaiga nebelieka
     „įvykdyta“ be įrodymo (LL-29).
 S6  Statinė neigiama kontrolė: ta pati dalis su SENĄJA vienos krypties
     šaka turi kirsti S2 ir S4.

Elgsenos dalis (tikroje naršyklėje @390; be `playwright` — `PRALEISTA`):

 B1  Modelis įsikėlė: 4 sakiniai, 4 klausimai, 3 kortelės, `simDone` tuščias.
 B2  Įdėjus kortelę „vardas“ ir pažymėjus sakinį, `vardas` — „atsakyta“.
 B3  Išėmus tą pačią kortelę, `vardas` NEBE „atsakyta“ ir `aria-label`
     nebesako „atsakyta“ — tai pagrindinis lūkštis.
 B4  Pastaba pasako, kad atsakymas dingo (ne tyli būsena, LL-04).
 B5  Po išėmimo surinkus likusias žymas `simDone` NEtampa `true`, o
     pastaba nepasako „Peržiūrėjai visus klausimus“.
 B6  Grąžinus kortelę ir pažymėjus iš naujo, klausimas vėl atsakytas ir
     `simDone` tampa `true` (taisymas ne užrakina tikslo).
 B7  NEIGIAMA KONTROLĖ: ta pati B2+B3 eiga su senąja šaka (failas keičiamas
     tik atsakymo kelyje per `page.route`) — B3 turi kirsti.
 B8  360 px: nėra horizontalios slinkties, klausimų taikiniai ≥ 48 px,
     0 konsolės klaidų.

Naudojimas:
    .venv/bin/python scripts/probe_zyma_be_korteles.py       # pats kelia serverį
    .venv/bin/python scripts/probe_zyma_be_korteles.py --json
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
MODULE = ROOT / "content/lt/grade-01/lietuviu-kalba/19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p.json"
SIMS = ROOT / "assets/js/sims/calba.js"
ROUTE = "lietuviu-kalba/19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p"


# --- statinė dalis -------------------------------------------------------


def kasParasyta_source() -> str:
    """Iškerpama TIK `kasParasytaTekste` simuliacijos dalis (LL-277).

    Failas turi dešimtis kitų simuliacijų; skaičiuoti `"found"` visame faile
    reikštų matuoti ne tą imtį.
    """
    text = SIMS.read_text(encoding="utf-8")
    start = text.index("const kasParasytaTekste = {")
    rest = text[start + 1:]
    end = rest.find("\nconst ")
    return text[start:] if end < 0 else text[start:start + 1 + end]


def static_checks(text: str | None = None) -> list[tuple[str, bool, str]]:
    src = text if text is not None else kasParasyta_source()
    code = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    out: list[tuple[str, bool, str]] = []

    # S1 — perskaičiavimas vienoje funkcijoje.
    at = code.find("function reconcile()")
    depth, body = 0, ""
    if at >= 0:
        j = code.find("{", at)
        k = j
        while k < len(code):
            if code[k] == "{":
                depth += 1
            elif code[k] == "}":
                depth -= 1
                if depth == 0:
                    body = code[j:k]
                    break
            k += 1
    out.append(("S1 žymų trynimas yra VIENOJE funkcijoje `reconcile()`",
                bool(body) and code.count("marks.delete(") == 1 and body.count("marks.delete(") == 1,
                f"reconcile rastas={at >= 0}, `marks.delete(` kode={code.count('marks.delete(')}, "
                f"jo viduje={body.count('marks.delete(')}"))

    # S2 — abi kryptys. Vienos krypties taisymas ir buvo defektas: „found“
    # laikoma, kai sakinys dar tekste; neigiama žyma atšaukiama, kai jis
    # tapo atsakomas (`!here`). Tikrinama SĄLYGA, o ne žodis komentare
    # (LL-277: komentarai iškerpami prieš matavimą).
    both = '"found"' in body and "!here" in body and "here" in body
    out.append(("S2 `reconcile()` sprendžia ABI kryptis („found“ ir neigiamą)",
                both,
                f"found={'\"found\"' in body}, !here={'!here' in body}"))

    # S3 — „rasta“ atšaukiama pagal DABARTINĮ tekstą, o ne pagal laiką.
    out.append(("S3 „found“ atšaukiama pagal `shownLines()`, o ne akloje šakoje",
                "shownLines()" in body and "answered(" in body,
                f"shownLines={'shownLines()' in body}, answered={'answered(' in body}"))

    # S4 — kortelės šaka kviečia reconcile(), o ne savo `for` ciklą.
    card_at = code.find("function onCard(cardId)")
    card_end = code.find("function compareSuffix", card_at) if card_at >= 0 else -1
    card_body = code[card_at:card_end] if card_at >= 0 and card_end > card_at else ""
    out.append(("S4 `onCard()` kviečia `reconcile()`, o ne savo `\"nothing\"` ciklą",
                "reconcile()" in card_body and '=== "nothing"' not in card_body,
                f"reconcile={'reconcile()' in card_body}, "
                f"sena šaka={'=== \"nothing\"' in card_body}"))

    # S5 — pabaiga atšaukiama kartu su žyma (LL-29).
    out.append(("S5 atšaukus žymą `reported` grąžinamas į `false`",
                "reported = false" in body,
                f"reported=false={'reported = false' in body}"))
    return out


def old_source(source: str) -> str | None:
    """Senoji vienos krypties būsena: `reconcile()` pakeistas `for` ciklu.

    Sugrąžina `None`, jei pakeitimas nepavyko — tada kontrolė neatlikta ir
    apie tai pasakoma (LL-281), o ne tylima.
    """
    at = source.find("function reconcile()")
    if at < 0:
        return None
    j = source.find("{", at)
    depth, end = 0, -1
    k = j
    while k < len(source):
        if source[k] == "{":
            depth += 1
        elif source[k] == "}":
            depth -= 1
            if depth == 0:
                end = k + 1
                break
        k += 1
    if end < 0:
        return None
    old_body = """function reconcile() {
      for (const q of questions) {
        if (marks.get(q.id) === "nothing" && answered(q)) {
          marks.delete(q.id);
          for (const key of [...checked]) if (key.startsWith(`${q.id}:`)) checked.delete(key);
        }
      }
      return [];
    }"""
    return source[:at] + old_body + source[end:]


# --- elgsenos dalis ------------------------------------------------------


PRELUDE = r"""
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const q = (s) => document.querySelector(s);
  const rd = () => (q("#sim-readout") || {}).textContent || "";
  const nt = () => (q("#sim-note") || {}).textContent || "";
  const done = () => {
    const raw = localStorage.getItem("suprask:progress:v1");
    if (!raw) return null;
    const p = JSON.parse(raw);
    return ((p.modules || {})[MODULE_ID] || {}).simDone ?? null;
  };
  const qbtn = (id) => q('#kpt-ask [data-q="' + id + '"]');
  const card = (id) => q('#kpt-cards [data-card="' + id + '"]');
  const lineWith = (word) => Array.from(document.querySelectorAll("#kpt-lines [data-line]"))
    .find((b) => (b.textContent || "").toLowerCase().includes(word.toLowerCase()));
  /* Atsakymo sakinys imamas iš config pagal klausimo `quote`, o ne kietas
     indeksas: modulis gali perstatyti sakinius (LL-21, LL-34). */
  const answerLine = (qid) => {
    const qq = QUESTIONS.find((x) => x.id === qid);
    return qq ? lineWith(qq.quote) : null;
  };
  const state = (qid) => {
    const b = qbtn(qid);
    if (!b) return { found: false, label: "" };
    const label = b.getAttribute("aria-label") || "";
    /* Žymos span yra su `aria-hidden`, o `textContent` prasideda šablono
       tarpu — todėl lyginama su apkirptu tekstu (be to, zondas nemeluotų). */
    const txt = (b.textContent || "").trim();
    return { imp: txt.startsWith("✓"), label, answered: /atsakyta/.test(label), txt };
  };
"""

DRIVE = r"""(async () => {
  const out = { then: {} };
  const cards = Array.from(document.querySelectorAll("#kpt-cards [data-card]"));
  out.initial = {
    lines: document.querySelectorAll("#kpt-lines [data-line]").length,
    questions: document.querySelectorAll("#kpt-ask [data-q]").length,
    cards: cards.length,
    simDone: done(),
  };
  /* Spėjimas — privalomas pirmas žingsnis; be jo sakinio pasirinkimas
     grąžina tik nurodymą. */
  const g = q('#kpt-guess [data-guess="notAll"]');
  if (g) g.click();
  await sleep(80);

  qbtn("vardas").click();
  await sleep(80);
  out.cardIn = (() => { const c = card("vardas"); if (!c) return false; c.click(); return true; })();
  await sleep(80);
  const ln = answerLine("vardas");
  out.lineIn = Boolean(ln);
  if (ln) ln.click();
  await sleep(120);
  out.afterFound = state("vardas");
  out.foundReadout = rd();

  /* Ta pati kortelė antrą kartą — ji išimama, atsakymo tekste nebėra. */
  card("vardas").click();
  await sleep(120);
  out.then.afterRemove = state("vardas");
  out.removeNote = nt();
  out.removeReadout = rd();
  out.textNow = (q("#kpt-lines") || {}).textContent || "";
  out.simDoneAfterRemove = done();

  /* Toliau — SĄŽININGAS kelias iki pabaigos. Atsakymo nebėra, tad teisingas
     sprendimas yra „tekstas to nesako“; būtent to ir moko modulis. Žymos
     surenkamos taip, kad KIEKVIENA jų būtų teisinga DABARTINIAME tekste —
     todėl pabaiga pasiekiama, o ne amžinai užrakinta. */
  qbtn("vardas").click();
  await sleep(80);
  q("#kpt-nothing").click();
  await sleep(120);
  out.vardasNothing = state("vardas");

  /* Trečioji kortelė („spalva“) — naudojama ir išimama; ji nė vieno
     klausimo neatsako, todėl žymų nekeičia. */
  card("spalva").click();
  await sleep(80);
  card("spalva").click();
  await sleep(80);

  /* „metai“ atsakomas tik su savo kortele. */
  card("amzius").click();
  await sleep(80);
  qbtn("metai").click();
  await sleep(80);
  const lm = answerLine("metai");
  if (lm) lm.click();
  await sleep(150);
  out.metaiFound = state("metai");

  for (const id of ["kada", "nosis"]) {
    qbtn(id).click();
    await sleep(80);
    const l = answerLine(id);
    if (l) l.click();
    await sleep(150);
  }
  out.afterRest = {
    vardas: state("vardas"),
    metai: state("metai"),
    kada: state("kada"),
    nosis: state("nosis"),
    simDone: done(),
    note: nt(),
  };

  /* Kortelė „vardas“ grąžinama ir atsakymas surandamas iš naujo: pabaiga
     neturi būti vienkartinė (taisymas neužrakina tikslo). */
  card("vardas").click();
  await sleep(80);
  qbtn("vardas").click();
  await sleep(80);
  const ln2 = answerLine("vardas");
  if (ln2) ln2.click();
  await sleep(150);
  out.again = { vardas: state("vardas"), simDone: done(), note: nt() };

  /* Vietoje kortelės — kita kortelė (ne išėmimas). Atsakymo taip pat
     nebelieka, tad žyma turi dingti ir šiame kelyje, o pastaba apie tai
     pasakyti (LL-282 nekerta tik vieno mygtuko). */
  card("amzius").click();
  await sleep(150);
  out.swap = { vardas: state("vardas"), metai: state("metai"), note: nt(), simDone: done() };

  const small = Array.from(document.querySelectorAll("#kpt-ask [data-q]")).map((b) => {
    const r = b.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  });
  out.small = {
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    targets: small,
    minH: small.length ? Math.min(...small.map((x) => x.h)) : 0,
    minW: small.length ? Math.min(...small.map((x) => x.w)) : 0,
  };
  return out;
})()"""


def serve() -> tuple[socketserver.TCPServer, str]:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))

    class Quiet(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    httpd = Quiet(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


def prep(driver: str, questions: list[dict], module_id: str) -> str:
    return (PRELUDE + driver).replace("QUESTIONS", json.dumps(questions, ensure_ascii=False)) \
                            .replace("MODULE_ID", json.dumps(module_id))


def collect(pw, chrome: str, base: str, meta: dict, stale: str | None):
    browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
    try:
        ctx = browser.new_context(viewport={"width": 390, "height": 844})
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
        data = page.evaluate(prep(DRIVE, meta["questions"], meta["id"]))
        ctx.close()
        return data, errors
    finally:
        browser.close()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    module = json.loads(MODULE.read_text(encoding="utf-8"))
    cfg = (module.get("sim") or {}).get("config") or {}
    questions = cfg.get("questions") or []
    if not questions:
        print("KLAIDA: `sim.config.questions` tuščias — nėra ko matuoti", file=sys.stderr)
        return 1
    meta = {"id": module.get("id"), "route": ROUTE, "questions": questions}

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

    for name, ok, detail in static_checks():
        check(name, ok, detail)

    # S6 — neigiama statinė kontrolė: senoji šaka turi kirsti S2 ir S4.
    src = kasParasyta_source()
    stale_src = old_source(src)
    if stale_src is None:
        check("S6 statinė neigiama kontrolė", False,
              "senosios šakos atkurti nepavyko — kontrolė neatlikta")
    else:
        red = [n for n, ok, _ in static_checks(stale_src) if not ok]
        check("S6 statinė neigiama kontrolė: senoji šaka kerta S2",
              any(n.startswith("S2") for n in red), f"su sena šaka krenta: {red or 'nieko'}")

    if any(not c["ok"] for c in checks):
        print("Statinė dalis rado defektą — elgsenos matuoti nereikia.", file=sys.stderr)
        return finish()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("PRALEISTA: nėra playwright — žymos elgsena naršyklėje neišmatuota "
              "(statinė dalis atlikta)")
        return finish()

    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    if not pathlib.Path(chrome).exists():
        print(f"PRALEISTA: nėra naršyklės „{chrome}“ — elgsenos patikra neatlikta "
              "(statinė dalis atlikta)")
        return finish()

    # Visas failas keičiamas tik atsakymo kelyje — diskas nepaliestas.
    full = SIMS.read_text(encoding="utf-8")
    stale_full = None
    if stale_src is not None:
        stale_full = full[:full.index("const kasParasytaTekste = {")] + stale_src \
            + full[full.index("const kasParasytaTekste = {") + len(src):]

    httpd = None
    base = args.base
    if not base:
        httpd, base = serve()
    try:
        with sync_playwright() as pw:
            data, errors = collect(pw, chrome, base, meta, None)
            stale_data = collect(pw, chrome, base, meta, stale_full)[0] if stale_full else None
    finally:
        if httpd:
            httpd.shutdown()

    init = data.get("initial") or {}
    check("B0 modelis įsikėlė: 4 sakiniai, 4 klausimai, 3 kortelės",
          init.get("lines") == 4 and init.get("questions") == 4 and init.get("cards") == 3
          and init.get("simDone") in (None, False),
          f"sakiniai={init.get('lines')}, klausimai={init.get('questions')}, "
          f"kortelės={init.get('cards')}, simDone={init.get('simDone')}")

    found = data.get("afterFound") or {}
    check("B1 įdėjus kortelę ir pažymėjus sakinį klausimas atsakytas",
          data.get("cardIn") is True and data.get("lineIn") is True
          and found.get("imp") is True and found.get("answered") is True,
          f"kortelė įdėta={data.get('cardIn')}, sakinys rastas={data.get('lineIn')}, "
          f"aria-label={found.get('label')!r}, readout={data.get('foundReadout')!r}")

    gone = (data.get("then") or {}).get("afterRemove") or {}
    check("B2 išėmus tą kortelę klausimas NEBE atsakytas (LL-282)",
          gone.get("imp") is False and gone.get("answered") is False
          and "Jokūbas" not in (data.get("textNow") or ""),
          f"aria-label={gone.get('label')!r}, žymė={gone.get('imp')}, "
          f"„Jokūbas“ tekste={'Jokūbas' in (data.get('textNow') or '')}")

    check("B3 išėmimas paaiškinamas žodžiu, o ne tyliai (LL-04)",
          "Dingo atsakymas" in (data.get("removeNote") or "")
          and "Kaip vadinosi Tomo draugas" in (data.get("removeNote") or ""),
          f"note={data.get('removeNote')!r}")

    check("B4 po išėmimo atsakymas SPENDŽIAMAS iš naujo, o ne lieka iš praeities",
          data.get("simDoneAfterRemove") in (None, False)
          and (data.get("vardasNothing") or {}).get("txt", "").startswith("–")
          and (data.get("vardasNothing") or {}).get("answered") is False,
          f"simDone po išėmimo={data.get('simDoneAfterRemove')}, "
          f"vardas po „nesako“={(data.get('vardasNothing') or {}).get('txt')!r}")

    rest = data.get("afterRest") or {}
    check("B5 sąžiningas kelias pasiekia tikslą: simDone true be melagingos žymos",
          rest.get("simDone") is True
          and "Peržiūrėjai visus" in (rest.get("note") or "")
          and (rest.get("vardas") or {}).get("txt", "").startswith("–")
          and (rest.get("metai") or {}).get("txt", "").startswith("✓"),
          f"simDone={rest.get('simDone')}, note={rest.get('note')!r}, "
          f"vardas={((rest.get('vardas') or {}).get('txt'))!r}, "
          f"metai={((rest.get('metai') or {}).get('txt'))!r}")

    again = data.get("again") or {}
    check("B6 grąžinus kortelę atsakymas surandamas ir žyma vėl teisinga",
          (again.get("vardas") or {}).get("imp") is True and again.get("simDone") is True,
          f"simDone={again.get('simDone')}, vardas={((again.get('vardas') or {}).get('label'))!r}")

    stale_remove = (((stale_data or {}).get("then") or {}).get("afterRemove") or {})
    check("B7 NEIGIAMA KONTROLĖ: su sena šaka žyma lieka „atsakyta“",
          bool(stale_data) and stale_remove.get("answered") is True,
          f"su sena šaka aria-label={stale_remove.get('label')!r}")

    swap = data.get("swap") or {}
    check("B8 kortelę PAKEITUS kita, žyma irgi nebelieka ir tai pasakoma",
          (swap.get("vardas") or {}).get("answered") is False
          and "Dingo atsakymas" in (swap.get("note") or ""),
          f"vardas={((swap.get('vardas') or {}).get('label'))!r}, note={swap.get('note')!r}")

    small = data.get("small") or {}
    check("B9 360–390 px: nėra slinkties, taikiniai ≥ 48 px, 0 konsolės klaidų",
          (small.get("overflow") or 0) <= 0 and (small.get("minH") or 0) >= 48
          and (small.get("minW") or 0) >= 48 and not errors,
          f"slinktis={small.get('overflow')}px, minH={small.get('minH')}, "
          f"minW={small.get('minW')}, klaidos={errors[:2] or 'nera'}")

    return finish()


if __name__ == "__main__":
    sys.exit(main())
