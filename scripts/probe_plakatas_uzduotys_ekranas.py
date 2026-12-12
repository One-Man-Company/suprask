#!/usr/bin/env python3
"""Elgsenos zondas: ar kiekvienos užduoties teisingą variantą vaikas randa
SCENOJE, kurią mato (tikra naršyklė).

Kodėl šis failas egzistuoja (pasiūlymas #60736, LL-250)
------------------------------------------------------
`probe_plakatas_uzduotys.py` lygina **duomenis**: ar teisingo varianto tekstas
yra plakato tekste. Šis zondas atidaro modulį ir klausia to paties, bet taip,
kaip tai patiria vaikas: ima `#sim-stage` tekstą ir ieško jame kiekvieno
teisingo varianto.

Antroji versija čia buvo „spauskim teisingą variantą ir tikrinkim `Teisingai“.
Ji buvo **bevertis vartas**: su `HEAD` (sena, su gesintuvo plakatu) versija
zondas taip pat davė 4/4, nes `app.js` variantus rodo net neatsižvelgęs į tai,
ar jie egzistuoja plakate. Tai LL-36 atvejis (įrodymas, kuris nepraeina per
defektą). Todėl tikrinama ne atsakymo priėmimas, o **atsakymo buvimas
scenoje**.

Naudojimas:
    .venv/bin/python scripts/probe_plakatas_uzduotys_ekranas.py

CI neturi nei playwright, nei Chrome, tad ten zondas atsako `PRALEISTA` ir
grąžina 0 — bet tai pasakoma žodžiu, o ne nutylima (LL-37).
"""

from __future__ import annotations

import http.server
import json
import os
import pathlib
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
MODULE = ROOT / "content/lt/grade-01/lietuviu-kalba/05-plakatas-ir-informacija.json"
ROUTE = "#/modulis/1/lietuviu-kalba/05-plakatas-ir-informacija"


def serve() -> tuple[socketserver.TCPServer, str]:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(ROOT), **kw)

        def log_message(self, format, *args):  # noqa: A002 — bazinės klasės vardas
            pass

    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    httpd = Server(("127.0.0.1", 0), Quiet)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


def main() -> int:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("PRALEISTA: nėra playwright — elgsenos patikra neatlikta")
        return 0

    data = json.loads(MODULE.read_text(encoding="utf-8"))
    tasks = data["tasks"]
    failures: list[str] = []
    ok = 0

    # Kelias į naršyklę tikrinamas PRIEŠ serverio kėlimą ir `launch()`: be jo
    # playwright meta `BrowserType.launch: … executable doesn't exist at …`, o
    # zondas pranešamas kaip KRITĘS (rc 1), nors tai nematuota būsena, ne
    # svetainės defektas (LL-303 1 punktas). Kiti naršyklės zondai, pvz.
    # `probe_blizgi_medziaga.py`, tą patikrą turi.
    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
    if not pathlib.Path(chrome).exists():
        print(f"PRALEISTA: nėra naršyklės {chrome} (nustatyk CHROME_BIN) — "
              "elgsenos patikra neatlikta")
        return 0

    httpd, base = serve()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            page = browser.new_page(viewport={"width": 390, "height": 844})
            page.goto(base + ROUTE)
            page.wait_for_selector(".task", timeout=15000)
            page.wait_for_timeout(600)
            cards = page.locator(".task")
            count = cards.count()
            if count != len(tasks):
                failures.append(f"ekrane {count} užduočių, JSON {len(tasks)}")

            # Sąlyga: teisingas variantas turi būti tame, ką vaikas mato ar girdi
            # scenoje. Trys kanalai, visi realūs: matomas plakato tekstas,
            # zonos `aria-label` (ten yra piešinio `alt`, kurį skaito ekrano
            # skaitytuvas) ir simuliacijos klausimas, kuris sukasi virš plakato.
            # Būtent to trūko: atsakymas „Užrašas po pavadinimu“, o plakate
            # jokio pavadinimo nėra.
            parts = [page.locator("#sim-stage").inner_text()]
            parts += [el.get_attribute("aria-label") or ""
                      for el in page.locator("#sim-stage [aria-label]").all()]
            parts += [page.locator("#pi-question").inner_text() or ""]
            stage_n = " ".join(" ".join(parts).lower().replace("„", "").replace("“", "").split())

            for i, task in enumerate(tasks):
                if i >= count:
                    break
                card = cards.nth(i)
                choice = card.locator(".choice").nth(task["answer"])
                label = choice.inner_text().strip()
                if label != task["options"][task["answer"]]:
                    failures.append(f"{i + 1}: varianto tekstas ekrane „{label}“ ≠ JSON")
                want = " ".join(task["options"][task["answer"]].lower()
                                .replace("„", "").replace("“", "").split()).strip(" .,:;!?")
                general = want.startswith(("kad ", "kai ", "jei "))
                if not general and want not in stage_n:
                    failures.append(
                        f"{i + 1}: teisingo varianto „{task['options'][task['answer']]}“ "
                        "scenoje nėra — vaikas jo negali rasti")
                else:
                    ok += 1
            # Neigiama kontrolė tame pačiame procese: sakinys, kurio scenoje
            # tikrai nėra, privalo kelti problemą (kitaip matuojama tuščiai).
            for fake in ("Užrašas po pavadinimu", "Gaisro gesintuvo plakate"):
                if " ".join(fake.lower().split()) in stage_n:
                    failures.append(f"scenoje rastas „{fake}“ — zondas nematuoja to, ko reikia")
            errors = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            browser.close()
    finally:
        httpd.shutdown()

    for f in failures:
        print("KLAIDA", f)
    print(f"Rezultatas: {ok}/{len(tasks)} užduočių teisingas variantas rastas scenoje")
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
