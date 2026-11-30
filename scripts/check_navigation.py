#!/usr/bin/env python3
"""Ar naujas puslapis atsidaro nuo SAVO viršaus, o ne ten, kur baigėsi senasis.

Kodėl šis zondas egzistuoja. Visi maršrutai gyvena **viename** dokumente
(hash maršrutizatorius, `docs/ARCHITEKTURA.md`). Fragmento navigacija
dokumento neperkrauna, todėl naršyklė slinkties nekeičia: paspaudus „Toliau“
modulio apačioje, dokumentas lieka toje pačioje vietoje ir vaikas pamato
NAUJO modulio vidurį, o antraštė lieka už ekrano. Naršyklės atkurta slinktis
taip pat yra **seno** puslapio likutis (ir dar nukerpama pagal naujo puslapio
aukštį), tad „atgal“ grąžindavo į sąrašo apačią.

To negauna nė vienas esamas vartas: `check_view.py` kiekvieną maršrutą atidaro
NAUJU įkėlimu (`page.goto`), o tada slinktis visada 0; `check_ui.py` skaito
tik CSS. Defektas matomas TIK perėjime, todėl matuojamas perėjimas.

Tikrinama tikra naršyklė, kaip `check_view.py` ir `check_route_alias.py`
(CI neturi nei playwright, nei Chrome):

  1. kiekvienas modulis, turintis „Toliau“ kortelę, atidaromas nuslinkus į
     puslapio apačią → kitas modulis prasideda viršuje (y = 0);
  2. klasės sąrašo eilutė, paspausta nuslinkus žemyn → modulis prasideda viršuje;
  3. „Pereiti prie turinio“ nekeičia puslapio: lieka ta pati antraštė, o
     fokusas atsiduria `#app` (anksčiau `#app` buvo maršrutas → „Nerasta“);
  4. neigiamos kontrolės — (a) `#app` adresas VIS DAR rodo „Nerasta“, t. y.
     zondas tikrai matytų perėjimą į svetimą puslapį; (b) modulio apačioje
     prieš paspaudimą `scrollY` tikrai nėra 0, t. y. matuojama tikra būsena,
     o ne „visada 0“;
  5. **klasės puslapio maršrutas** (nuo #659) — `#/klase/1` eilutės:
     kiek jų, ar žingsnių numeriai eina 1…N be spragų ir dublikatų, ar
     eilučių ID tvarka lygi `content/lt/grade-01/path.json` `sequence`, ir
     ar „Pradėk nuo čia“ kortelė rodo esamą maršruto žingsnį. Šito nemato
     nė vienas kitas vartas: `check_view.py` atidaro modulį, ne sąrašą, o
     `check_published.py` lygina failų baitus ir `path.json` su
     `known_path_order.json`, ne su tuo, ką puslapis surašė ekrane.
     Sąžininga riba: paties `path.json` pakeitimo (įterpimo į vidurį,
     LL-274) šis žingsnis **nematytų**, nes tada puslapis ir failas sutampa;
     jį mato `check_published.py --path-order`. Čia matuojama dviejų
     šaltinių (gyvo puslapio ir repo maršruto) **sklaida**, ne maršruto
     sprendimas.

Naudojimas:
    .venv/bin/python scripts/check_navigation.py            # rc 0 — gerai
    .venv/bin/python scripts/check_navigation.py --json
    .venv/bin/python scripts/check_navigation.py --limit 12 # greitas rinkinys
    .venv/bin/python scripts/check_navigation.py --self-test # gryna logika

Išėjimas: rc 0 — visi lūkesčiai išsipildė; rc 1 — bent vienas perėjimas
prasideda ne viršuje; rc 2 — nėra playwright / Chrome.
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
GRADE = 1

STATE = r"""
() => ({
  y: Math.round(window.scrollY),
  hash: location.hash,
  heading: (document.querySelector('#app h1') || {}).textContent || '',
  focusInApp: !!(document.activeElement && document.activeElement.closest && document.activeElement.closest('#app')),
})
"""


def module_routes() -> list[str]:
    """`<kryptis>/<id>` visų 1 klasės modulių, `path.json` eile."""
    index = json.loads((ROOT / "content" / "lt" / f"grade-{GRADE:02d}" / "index.json").read_text(encoding="utf-8"))
    path = json.loads((ROOT / "content" / "lt" / f"grade-{GRADE:02d}" / "path.json").read_text(encoding="utf-8"))
    by_id = {}
    for strand in index.get("strands", []):
        for mod in strand.get("modules", []):
            by_id[mod.get("id")] = strand.get("id")
    seq = [mid for mid in (path.get("sequence") or []) if mid in by_id]
    for mid, sid in by_id.items():          # kelyje dar nebuvę — indekso eile
        if mid not in seq:
            seq.append(mid)
    return [f"{by_id[mid]}/{mid}" for mid in seq]


def path_sequence() -> list[str]:
    """`path.json` `sequence` — sutartis, su kuria lyginama klasės puslapio eilė."""
    path = json.loads((ROOT / "content" / "lt" / f"grade-{GRADE:02d}" / "path.json").read_text(encoding="utf-8"))
    return list(path.get("sequence") or [])


def route_id(href: str) -> str:
    """`#/modulis/1/matematika/04-skaiciu-tiese` → `04-skaiciu-tiese`."""
    return (href or "").split("/modulis/")[-1].rstrip("/").split("/")[-1]


def class_page_check(ids: list[str], total: int | None, sequence: list[str], continue_href: str | None) -> dict:
    """Gryna klasės puslapio eilučių logika, be naršyklės (todėl `--self-test`).

    `ids` — eilučių ID DOM tvarka; `total` — žingsnių vardiklis, perskaitytas iš
    „Žingsnis n iš N“ etiketės (ne iš `len(ids)`: vardiklis ir eilučių skaičius
    yra du skirtingi teiginiai, o jų sutapimas yra tai, ką reikia patikrinti).
    """
    problems = []
    if not ids:
        problems.append("klasės puslapyje nėra nė vienos maršruto eilutės")
    if total is None:
        problems.append("nė vienoje eilutėje nėra „Žingsnis n iš N“ etiketės")
    elif total != len(ids):
        problems.append(f"vardiklis „iš {total}“ nesutampa su eilučių skaičiumi {len(ids)}")
    dups = sorted({i for i in ids if ids.count(i) > 1})
    if dups:
        problems.append(f"dubliuoti ID maršrute: {', '.join(dups)}")
    missing = [i for i in sequence if i not in ids]
    extra = [i for i in ids if i not in sequence]
    if missing:
        problems.append(f"maršrute trūksta {len(missing)} ID iš path.json: {', '.join(missing[:5])}")
    if extra:
        problems.append(f"maršrute yra {len(extra)} ID, kurių nėra path.json: {', '.join(extra[:5])}")
    pos = {mid: n for n, mid in enumerate(sequence)}
    shifted = [(n, mid, pos[mid]) for n, mid in enumerate(ids) if mid in pos and pos[mid] != n]
    if shifted:
        n, mid, want_pos = shifted[0]
        problems.append(f"eilučių numeriai pasislinko: {len(shifted)} eilučių stovi ne savo maršruto vietoje "
                        f"(pirmoji — {n + 1}-oji „{mid}“, maršrute ji {want_pos + 1}-a)")
    if continue_href is None:
        problems.append("nėra „Pradėk nuo čia“ / „Tęsk nuo čia“ kortelės")
    elif sequence and route_id(continue_href) not in sequence:
        problems.append(f"„Tęsk nuo čia“ veda į ID, kurio nėra maršrute: {route_id(continue_href)}")
    return {"problems": problems, "rows": len(ids), "start": route_id(continue_href) if continue_href else None}


def serve() -> tuple[socketserver.TCPServer, str]:
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args, **kwargs):  # noqa: D401
            pass

    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


def wait_ready(page) -> None:
    page.wait_for_function(
        "() => { const h = document.querySelector('#app h1');"
        " return h && h.textContent.trim().length > 0; }",
        timeout=20000,
    )
    page.wait_for_timeout(150)


def transition(browser, base: str, start: str, selector: str, index: int = 0) -> dict:
    """Atidaro `start`, nuslenka į apačią, spaudžia `selector` ir matuoja, kur atsidūrė.

    `page.goto` NAUJAME puslapyje (ne `location.hash`): keičiant hash tame
    pačiame dokumente ankstesnio (lėtesnio) maršruto `await` gali baigtis po
    naujojo ir perpiešti jo turinį — tada būtų matuojamos lenktynės, ne maršrutas.

    Paspaudimas — **sintetinė nuoroda**, o ne Playwright `click()`: pastarasis
    prieš paspaudimą pats priscrollina elementą į matomą sritį, tad matavimas
    „prieš“ būtų apie zondo sugalvotą geometriją (LL-40), o ne apie vaiko
    būseną. `document.createElement('a') + click()` yra ta pati fragmento
    navigacija, be jokio slinkties keitimo.
    """
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    try:
        page.goto(base + start, wait_until="load", timeout=30000)
        wait_ready(page)
        try:
            page.wait_for_selector(selector, timeout=12000)
        except Exception:
            # Paskutinis kelio modulis „Toliau“ kortelės neturi, o klasės
            # sąrašas gali būti trumpesnis — tai ne defektas, o neturima
            # matuoti. Sąžiningai pasakoma, o ne apeinama tyliai (LL-37).
            return {"start": start, "selector": selector, "before": None,
                    "after": None, "href": None}
        page.evaluate("() => window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_timeout(250)
        before = page.evaluate(STATE)
        href = page.evaluate(
            "(sel) => document.querySelectorAll(sel)[%d].getAttribute('href')" % index, selector
        )
        if not href:
            return {"start": start, "selector": selector, "before": before,
                    "after": before, "href": None}
        after = page.evaluate(
            """async (href) => {
              const a = document.createElement('a');
              a.href = href; document.body.appendChild(a); a.click(); a.remove();
              await new Promise(r => setTimeout(r, 700));
              return {
                y: Math.round(window.scrollY),
                hash: location.hash,
                heading: (document.querySelector('#app h1') || {}).textContent || '',
                focusInApp: !!(document.activeElement && document.activeElement.closest && document.activeElement.closest('#app')),
              };
            }""",
            href,
        )
        return {"start": start, "selector": selector, "before": before, "after": after, "href": href}
    finally:
        page.close()


def self_test() -> int:
    """Gryna logika: 8 lūkesčiai, iš jų 6 neigiamos kontrolės.

    Kodėl tai yra repo failas, o ne scratch zondas (LL-36): teiginys
    „perstatymas dabar raudonas“ turi turėti paleidžiamą įrodymą, kuris
    lieka istorijoje. Be neigiamų kontrolių `class_page_check` galėtų
    grąžinti `problems: []` visada ir visi tikri bėgimai būtų žali.
    """
    seq = ["a-1", "b-2", "c-3"]
    mid_continue = "#/modulis/1/x/a-1"
    cases = [
        ("T1 teisinga eilė → 0 problemų",
         dict(ids=seq, total=3, sequence=seq, continue_href=mid_continue), []),
        ("T2 NEIGIAMA: naujas ID įterptas į vidurį → 2 klaidos (svetimas ID + poslinkis)",
         dict(ids=["a-1", "n-9", "b-2", "c-3"], total=4, sequence=seq, continue_href=mid_continue),
         ["kurių nėra path.json", "pasislinko"]),
        ("T2b NEIGIAMA: tie patys ID, tik perstatyti → numerių poslinkio klaida su skaičiumi",
         dict(ids=["a-1", "c-3", "b-2"], total=3, sequence=seq, continue_href=mid_continue),
         ["pasislinko: 2 eilučių"]),
        ("T3 NEIGIAMA: dubliuotas ID → dublikato klaida",
         dict(ids=["a-1", "b-2", "b-2", "c-3"], total=4, sequence=seq, continue_href=mid_continue),
         ["dubliuoti ID"]),
        ("T4 NEIGIAMA: trūksta ID → trūkstamo ID klaida",
         dict(ids=["a-1", "b-2"], total=2, sequence=seq, continue_href=mid_continue),
         ["maršrute trūksta"]),
        ("T5 NEIGIAMA: vardiklis „iš 103“ ne eilučių skaičius → vardiklio klaida",
         dict(ids=seq, total=103, sequence=seq, continue_href=mid_continue),
         ["vardiklis"]),
        ("T6 NEIGIAMA: nėra „Tęsk nuo čia“ kortelės → klaida",
         dict(ids=seq, total=3, sequence=seq, continue_href=None),
         ["nėra „Pradėk nuo čia“"]),
        ("T7 NEIGIAMA: „Tęsk nuo čia“ veda už maršruto → klaida",
         dict(ids=seq, total=3, sequence=seq, continue_href="#/modulis/1/x/z-0"),
         ["kurio nėra maršrute"]),
    ]
    ok = True
    for title, kwargs, want_parts in cases:
        got = class_page_check(**kwargs)
        # lūkestis — ne „kiek klaidų“, o KURIOS klaidos: bendras skaičius leistų
        # vienai klaidai išnykti, o kitai atsirasti tam pačiam defektui
        good = (not got["problems"] if not want_parts
                else all(any(part in p for p in got["problems"]) for part in want_parts))
        print(("OK  " if good else "NE  ") + title
              + ("" if good else f" → {got['problems']}"))
        ok = ok and good
    # T8: tikras repo maršrutas praeina su tikru `path.json` (be naršyklės)
    real = path_sequence()
    got = class_page_check(ids=real, total=len(real), sequence=real,
                           continue_href="#/modulis/1/x/" + (real[0] if real else ""))
    good = not got["problems"] and len(real) > 0
    print(("OK  " if good else "NE  ") + f"T8 tikras path.json ({len(real)} ID) → 0 problemų"
          + ("" if good else f" → {got['problems']}"))
    ok = ok and good
    print(f"{'8/8' if ok else 'NE VISI'} lūkesčiai išsipildė")
    return 0 if ok else 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--limit", type=int, default=0, help="tikrinti tik N modulių (greitas rinkinys)")
    ap.add_argument("--self-test", action="store_true",
                    help="tik gryna klasės puslapio logika (be naršyklės, be tinklo)")
    args = ap.parse_args()

    if args.self_test:
        return self_test()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("KLAIDA: nėra playwright (naudok .venv/bin/python)", file=sys.stderr)
        return 2

    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    routes = module_routes()
    if args.limit:
        step = max(1, len(routes) // args.limit)
        routes = routes[::step][: args.limit]

    httpd, base = serve()
    misjumps: list[dict] = []
    checked = 0
    noscroll = 0
    # Pradinė reikšmė: jei naršyklės žingsnis lūžtų, ataskaita neturi mesti
    # `NameError` ir paslėpti to, kas jau išmatuota (LL-10 dvasia — būsena pagal
    # išmatuotus skaičius, o ne pagal sėkmingą kelią).
    class_page: dict = {"problems": ["klasės puslapio neišmatuota"], "rows": 0,
                        "start": None, "step_numbers": []}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
        try:
            # 1. „Toliau“ į kitą modulį
            for route in routes:
                res = transition(browser, base, f"#/modulis/{GRADE}/{route}", "[data-next-module]")
                if not res["before"] or not res["href"]:
                    continue                      # nėra „Toliau“ kortelės — nieko nematuotume
                if not res["before"]["y"]:
                    noscroll += 1
                    continue                      # modulis trumpesnis už ekraną
                checked += 1
                if res["after"]["y"] != 0:
                    misjumps.append({**res, "kind": "toliau"})

            # 2. Klasės sąrašo eilutė
            for row in (29, 50, 70):
                res = transition(browser, base, f"#/klase/{GRADE}", ".mod-row", index=row)
                if not res["before"] or not res["href"]:
                    continue
                checked += 1
                if res["after"]["y"] != 0 or res["after"]["heading"] == f"{GRADE} klasė":
                    misjumps.append({**res, "kind": "eilutė"})

            # 3. „Pereiti prie turinio“
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            page.goto(base + f"#/klase/{GRADE}", wait_until="load", timeout=30000)
            wait_ready(page)
            title_before = page.evaluate("() => (document.querySelector('#app h1') || {}).textContent || ''")
            page.evaluate("() => document.querySelector('.skip-link').click()")
            page.wait_for_timeout(300)
            skip = page.evaluate(STATE)
            page.close()
            checked += 1
            skip_ok = skip["heading"] == title_before and title_before != "Nerasta" and skip["focusInApp"]
            if not skip_ok:
                misjumps.append({"kind": "skip", "before": title_before, "after": skip})

            # 4a. Neigiama kontrolė: `#app` VIS DAR yra maršrutas į „Nerasta“.
            #     Jei ir šis taptų puslapiu, zondas nebegalėtų atskirti
            #     perėjimo į svetimą vietą nuo teisingo.
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            page.goto(base + "#app", wait_until="load", timeout=30000)
            wait_ready(page)
            control = page.evaluate("() => (document.querySelector('#app h1') || {}).textContent || ''")
            page.close()

            # 5. Klasės puslapio maršrutas (nuo #659). Eilutės imamos TIK iš
            #    `.path-list`: „Pradėk nuo čia“ kortelė yra tas pats modulis
            #    kitame elemente, tad be šios sąlygos ji suskaičiuojama kaip
            #    dubliuota eilutė ir matavimas meluoja (LL-37).
            page = browser.new_page(viewport={"width": 360, "height": 780})
            page.goto(base + f"#/klase/{GRADE}", wait_until="load", timeout=30000)
            wait_ready(page)
            measured = page.evaluate("""() => {
                const rows = [...document.querySelectorAll('.path-list a[href*="#/modulis/"]')]
                  .map(a => ({href: a.getAttribute('href'),
                              text: (a.innerText || '').replace(/\\s+/g, ' ').trim()}));
                const cont = document.querySelector('.continue-card');
                const totals = [...new Set(rows.map(r => {
                    const m = r.text.match(/Žingsnis\\s+(\\d+)\\s+iš\\s+(\\d+)/);
                    return m ? Number(m[2]) : null;
                }).filter(v => v !== null))];
                const steps = rows.map(r => {
                    const m = r.text.match(/Žingsnis\\s+(\\d+)\\s+iš\\s+(\\d+)/);
                    return m ? Number(m[1]) : null;
                });
                return {
                    ids: rows.map(r => (r.href || '').split('/modulis/').pop().split('/').pop()),
                    totals,
                    steps,
                    continueHref: cont ? cont.getAttribute('href') : null,
                    hscroll: document.documentElement.scrollWidth > window.innerWidth + 1,
                    errors: 0,
                };
            }""")
            page.close()
            class_page = class_page_check(measured["ids"], (measured["totals"] or [None])[0],
                                          path_sequence(), measured["continueHref"])
            class_page["step_numbers"] = measured["steps"][:1] + measured["steps"][-1:]
            class_page["hscroll"] = measured["hscroll"]
            if measured["hscroll"]:
                class_page["problems"].append("klasės puslapyje yra horizontali slinktis @360")
            if not measured["steps"] or measured["steps"] != list(range(1, len(measured["steps"]) + 1)):
                class_page["problems"].append("žingsnių numeriai nėra 1…N be spragų ir dublikatų")
            for problem in class_page["problems"]:
                misjumps.append({"kind": "klasė", "problem": problem})
        finally:
            browser.close()
    httpd.shutdown()
    httpd.server_close()

    if args.json:
        print(json.dumps({"checked": checked, "noscroll": noscroll,
                          "misjumps": misjumps, "control_app_route": control,
                          "class_page": class_page},
                         ensure_ascii=False, indent=2))
    else:
        print(f"Perėjimų patikrinta: {checked} · prasideda ne viršuje: "
              f"{sum(1 for m in misjumps if m['kind'] != 'klasė')}"
              f" · trumpesni už ekraną (nematuota): {noscroll}")
        for m in misjumps[:12]:
            kind = m["kind"]
            if kind == "klasė":
                print(f"  NE  klasės puslapis: {m['problem']}")
            elif kind == "toliau":
                print(f"  NE  {m['start']}: {m['before']['y']} px → {m['after']['y']} px "
                      f"(atsidarė {m['after']['heading']!r})")
            elif kind == "eilutė":
                print(f"  NE  eilutė {m['start']}: {m['before']['y']} px → {m['after']['y']} px "
                      f"(atsidarė {m['after']['heading']!r})")
            else:
                print(f"  NE  „Pereiti prie turinio“: „{m['before']}“ → „{m['after']['heading']}“, "
                      f"fokusas turinyje={m['after']['focusInApp']}")
        print(f"Klasės puslapis @360: eilučių {class_page['rows']} iš {len(path_sequence())} · "
              f"žingsniai {class_page['step_numbers']} · "
              f"„Tęsk nuo čia“ {class_page['start']} · kliūčių {len(class_page['problems'])}")
        print(f"Neigiama kontrolė #app: „{control}“ — {'OK' if control == 'Nerasta' else 'NE'}")

    if not checked:
        print("PASTABA: nė vieno perėjimo neišmatuota — tai ne „praėjo“")
        return 1
    # Klasės puslapio matavimas yra žingsnis, o ne puošmuo: jei jo nebuvo,
    # ataskaita raudona net tada, kai perėjimai tvarkingi (LL-37).
    if class_page["problems"]:
        return 1
    return 0 if (not misjumps and control == "Nerasta") else 1


if __name__ == "__main__":
    sys.exit(main())
