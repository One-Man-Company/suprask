# publikavimo-agentas — 2026-12-11T2302

- paleidimas: #846 (manual)
- trukmė: 1421s
- modelio išėjimas: 0 (pirminis statusas: failed)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/probe_readout_846.py
│ @@ -0,0 +1,47 @@
│ +"""Zondas: ar #sim-readout turi teksta ISKART po ikelimo (be paspaudimo).
│ +
│ +Mato TIK publishuojama busena: vietinis serveris (baitai = gyvi, patikrinta
│ +check_published.py). Nenaudoja jokio turinio kurimo.
│ +"""
│ +import json, sys, time
│ +from playwright.sync_api import sync_playwright
│ +
│ +BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8987/"
│ +idx = json.load(open("content/lt/grade-01/index.json", encoding="utf-8"))
│ +routes = []
│ +for m in idx["modules"]:
│ +    routes.append(f"{m['strand']}/{m['id']}")
│ +print("marsrutai", len(routes), flush=True)
│ +
│ +empty, no_zone, ok = [], [], 0
│ +with sync_playwright() as p:
│ +    b = p.chromium.launch()
│ +    page = b.new_page(viewport={"width": 360, "height": 780})
│ +    for i, route in enumerate(routes, 1):
│ +        try:
│ +            page.goto(f"{BASE}#/modulis/1/{route}", wait_until="load", timeout=20000)
│ +            page.wait_for_selector(".task", timeout=15000)
│ +            page.wait_for_timeout(400)
│ +            data = page.evaluate("""() => {
│ +              const r = document.getElementById('sim-readout');
│ +              return {
│ +                exists: !!r,
│ +                text: r ? (r.innerText || '').trim() : null,
│ +                visible: r ? (r.getClientRects().length > 0) : false,
│ +                aria: r ? r.getAttribute('aria-live') : null,
│ +              };
│ +            }""")
│ +            if not data["exists"]:
│ +                no_zone.append(route)
│ +            elif not data["text"]:
│ +                empty.append(route)
│ +            else:
│ +                ok += 1
│ +        except Exception as e:
│ +            empty.append(route + " | KLAIDA " + str(e)[:80])
│ +        if i % 20 == 0:
│ +            print(i, "tusciu", len(empty), flush=True)
│ +    b.close()
│ +
│ +print(json.dumps({"routes": len(routes), "su_tekstu": ok, "tuscias": empty,
│ +                  "nera_zonos": no_zone}, ensure_ascii=False, indent=1))
│ /home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/probe_readout_846.py
│ @@ -9,8 +9,9 @@
│  BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8987/"
│  idx = json.load(open("content/lt/grade-01/index.json", encoding="utf-8"))
│  routes = []
│ -for m in idx["modules"]:
│ -    routes.append(f"{m['strand']}/{m['id']}")
│ +for s in idx["strands"]:
│ +    for m in s["modules"]:
│ +        routes.append(f"{s['id']}/{m['id']}")
│  print("marsrutai", len(routes), flush=True)
│
│  empty, no_zone, ok = [], [], 0
│ /home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/probe_readout_846.py
│ @@ -16,7 +16,9 @@
│
│  empty, no_zone, ok = [], [], 0
│  with sync_playwright() as p:
│ -    b = p.chromium.launch()
│ +    b = p.chromium.launch(
│ +        executable_path="/home/zoltanas/.local/bin/google-chrome",
│ +        args=["--no-sandbox"])
│      page = b.new_page(viewport={"width": 360, "height": 780})
│      for i, route in enumerate(routes, 1):
│          try:
│ research/wiki/changelog.md
│ @@ -1,6 +1,18 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-11 (23:19) — Publikavimo patikra #846: sutampa 108/108 · gyvas ėjimas @360 per 108 (1 laikinas 503, atskirai pakartotas — švarus)
│ +
│ +- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` (numatytasis režimas, rc 0) → Repozitorija **108** / Paskelbta **108** (`grade-01: repo 108, gyvai 108`), `verdict ok True`, `reasons []`, `unpushed_commits 0`, `behind_commits 0`, `deploy_pending false`, `live_version = repo_version = b7b0609d`. Rėmas: 1 klasė `live` (`content/lt/grades.json`), publikuojamų failų **8586**, `coverage.unmeasured []`, `not_published []`.
│ +- **Seka:** `path_order_steps 108`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`, užfiksuota 2026-12-01T22:42:43+02:00 — vaiko „Tęsk nuo čia“ žingsnis nepajudėtas, nė vieno modulio nereikėjo nei prirašyti, nei perstatyti.
│ +- **Garsas:** patikrinta **8454/8454** (visi, ne mėginys) — pasiekiamumas, vardų maišas = baitų maišas = teksto maišas ir dydis = `Content-Length`; `missing/empty/unreachable` **0**.
│ +- **Kodas:** svetainės kodas **19** failų; kodo nuorodos su `?v=` **3/3**, JS importai su `?v=` **25/25**, `shell_version_unstamped []`, `shell_version_values` — **viena** reikšmė (`b7b0609d`), tad svetainė nemišri ir vaikas negauna pusiau seno CSS/JS iš tarpinės atminties.
│ +- **HTTP (realios užklausos):** `content/lt/grade-01/matematika/04-skaiciu-tiese.json` → **200** · `content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json` → **200** · `content/lt/grade-01/index.json` → **200** · kontrolė `content/lt/grade-01/matematika/99-nera.json` → **404** (404 dar skiriamas nuo 200).
│ +- **Naujas šio bėgimo matavimas — ar puslapis atsidaro, o ne tik ar baitai lygūs.** `check_view.py --viewports small --json` prieš **gyvą** svetainę: `checked 108`, `sim_font_problems 0`, `svg_fit_problems 0`, `svg_fit_unmeasured 0`, `problems` — **1**, ir tas vienas yra 503: `lietuviu-kalba/17-kalbos-srautas`, `errors ["console: Failed to load resource: the server responded with a status of 503 ()"]`. Tas pats maršrutas atskirai pakartotas — **0 problemų**; `check_published.py` tą pačią minutę matė 8586/8586 failų baitus ir 8454/8454 garso įrašus gyvai. Išvada: tai GitHub Pages dažnio riba masinio ėjimo metu, o ne turinio defektas (LL-301). Viena `svg_fit_notes` pastaba (`matematika/18-taskas-tiese-spindulys-atkarpa`, 12,5 px) yra deklaruota `check_svg_fit.EXCEPTIONS` išimtis „tiesė sąmoningai išeina už lapo krašto“ — ne klaida.
│ +- **Naujas šio bėgimo matavimas — `#sim-readout` turinys įkėlus.** 108 maršrutai @360 px, būsena iškart po `.task` atsiradimo, be jokio paspaudimo: `#sim-readout` su tekstu **108/108**, tuščių **0**, zonos be elemento **0**. Tai ta pati sritis, kurią įvardija atviras pasiūlymas **#52529** („pradinė būsena gali neturėti teksto, o vartas to nemato“): šiandien gyvoje publikacijoje to defekto **nėra**, tad pasiūlymas lieka dėl *varto*, ne dėl turinio. Matuota prieš vietinį serverį (`python3 -m http.server`), kurio failai `check_published.py` patvirtino esantys baitas į baitą tokie pat kaip gyvi, tad renderinimas atitinka gyvą svetainę.
│ +- **Skaičiai:** modulių **108**, užduočių **482**, simuliacijų **108**, garso įrašų **8454** (351,5 MB). Nuo #844 modulių nepakito (108 / 108) — šis bėgimas publikavimo būklės nepakeitė, tik ją išmatavo.
│ +- **Failai:** šis įrašas (`research/wiki/changelog.md`), `research/wiki/guidelines/pamokos.md` (LL-301), `agents/proposals/2026-12-11-publikavimo-agentas-503-be-adreso.json`. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-11 (19:41) — Publikavimo patikra #844: sutampa 108/108 · visi 108 modulių JSON gyvai 200
│
│ research/wiki/guidelines/pamokos.md
│ @@ -2136,3 +2136,11 @@
│  - **Priežastis:** dvi savarankiškos klaidos, kurios viena kitą sustiprino. (1) `INFRA_MARKERS` sąraše nebuvo nė vienos kvotos frazės (`http 429`, `insufficient credits`, `too_many_requests`), nors `FAIL_MARKERS` jas jau žinojo — todėl providerio atsisakymas virto `failed`, t. y. **turinio** verdiktu, ir eilė jį skaitė kaip „šis modulis nepavyko, imu kitą“. (2) Abu eilių stabdymo skaitikliai buvo skaičiuojami kaip santykis su atliktais darbais (`failed >= 2 and done == 0` / `blocked >= 2 and done == 0`), o ne kaip nepavykimai IŠ EILĖS: po pirmo sėkmingo darbo `done` jau buvo didesnis už nulį, tad sąlyga nebegalėjo suveikti iki pat `--max-minutes` pabaigos. Tai LL-17 šeima (sąlyga matuoja praeitį, o ne dabartį) ir LL-37 šeima (nutylima riba: eilė baigėsi ne todėl, kad darbas baigtas, o todėl, kad baigėsi laikas).
│  - **Taisyklė:** jei modelio vartai atsisakė darbo (401/429/kvota), paleidimas yra `infra`, o ne `failed` — ir turi baigtis PER MINUTES, o ne po `timeout`: `run_with_quota_watch()` skaito abu srautus ir žudo procesų grupę, kai pasirodo providerio frazė IR dar nėra nė vieno šio paleidimo darbo failo (antra sąlyga saugo nuo klaidingo žudymo — parašytas darbas visada publikuojamas). Profilis, gavęs kvotos atsakymą, rašomas į `agents/.cooldown/<profilis>` ir kitus paleidimus praleidžiamas per sekundę, o sėkmė žymę nuima. Eilės sustabdymo sąlyga visada skaičiuoja **nepavykimus iš eilės**, niekada — santykį su atliktais darbais.
│  - **Patikra:** `python3 scripts/probe_provider_quota.py` — 29/29, tarp jų Z11 (tikras procesas su kvotos fraze nutraukiamas per < 10 s), Z13 (ta pati frazė, kai darbas jau yra — NEnutraukiama), Z14 (paprastas „429“ vaidmens tekste proceso nežudo) ir Z17 (`queue_stop(done=5, consecutive_failed=2)` stabdo). Neigiama kontrolė: `git show HEAD:agents/run.py` neturi nei `QUOTA_MARKERS`, nei `run_with_quota_watch` (Z19). E2E su apsimestiniu `hermes` (`SUPRASK_HERMES_BIN`), atskiru `runs.db` ir laikinu `agents/.cooldown`: pirmas paleidimas — `infra` per 0,4 s su detail „Infrastruktūros gedimas (insufficient_quota)“, antras — `infra` per 0,3 s (profilis praleistas pagal žymę). Prieš taisymą tas pats kelias buvo 1210 s ir `failed`.
│ +
│ +## LL-301 — Raudona eilutė be adreso: laikinas 503 perskaitytas kaip turinio defektas
│ +
│ +- **Simptomas:** 2026-12-11 (#846) `publikavimo-agentas` ėjo 108 gyvas svetainės maršrutus per `check_view.py --viewports small --json`: `checked 108`, `sim_font_problems 0`, `svg_fit_problems 0`, bet `problems` — **1**. Vienintelis įrašas: `lietuviu-kalba/17-kalbos-srautas`, `errors: ["console: Failed to load resource: the server responded with a status of 503 ()"]`. Užrašas **neįvardija, kuris failas** negautas — nei JSON, nei mp3, nei CSS. Tas pats maršrutas atskirai pakartotas tą pačią minutę: **0 problemų**. Tuo pačiu metu `check_published.py` matė 8586/8586 publikuojamų failų baitus ir 8454/8454 garso įrašus gyvai kaip sutampančius, o `unpushed_commits` buvo 0. Taigi raudona eilutė rodė į nieką, ką būtų galima atidaryti. Tai jau antras toks atvejis: #689 tas pats įvyko su `05-lopsine-marsas-sokis` ir buvo užrašytas changelog pastaba, bet ne vartų taisykle.
│ +- **Priežastis:** `check_view.py` renka tik `console` tekstą (`page.on("console", … m.text[:160])`), o naršyklės žinutė „Failed to load resource“ adreso neturi; `page.on("response")` nenaudojamas, tad statusas ≥ 400 su URL nefiksuojamas. Toliau `data["ok"]` reikalauja `not data["errors"]`, o pakartojimo nėra — todėl CDN dažnio riba (503) ir sugadintas modulio JSON yra **tas pats** signalas. Trečia: kuo daugiau modulių, tuo daugiau užklausų viename ėjime ir tuo didesnė 503 tikimybė — vartai silpnėja augant platformai, o ne stiprėja. Tai LL-10 šeima (statusas pagal požymį, o ne pagal išmatuotą rezultatą) ir LL-36 giminaitis (įrodymas nenurodo failo), bet pjūvis naujas: **klaida, kurios negalima nei patikrinti, nei atmesti, nes ji neturi adreso**.
│ +- **Taisyklė:** gyvos svetainės ėjimo raudona eilutė privalo įvardyti **resursą ir statusą** (URL + kodas). 5xx ir 429 niekada nelaikomi turinio defektu tol, kol tas pats adresas atskirai nepakartotas: jei atskira užklausa grąžina 200 — tai dažnio riba, o ne regresija, ir sprendimas lieka `sutampa`. Publikavimo sprendimas `sustabdyta` negali remtis neįvardytu 503. Vartų lygmenyje: fiksuoti `response` su `status >= 400` (URL + kodas), o 429/5xx atveju tą patį maršrutą pakartoti **vieną kartą** ir žymėti `retried`, kad pakartojimas būtų matomas, o ne nutylėtas.
│ +- **Patikra:** `python3 scripts/check_view.py --viewports small --json` (numatytasis `--base` = gyva svetainė) → `problems` 1, jo `errors` neturi URL; `.venv/bin/python scripts/check_view.py --viewports small --module lietuviu-kalba/17-kalbos-srautas --json` → `checked 1, problems 0`; `python3 scripts/check_published.py` → `unpushed_commits 0`, `coverage 8586/8586`, `audio 8454/8454`, `verdict ok True`. Teigiama pusė tame pačiame bėgime: `sim_font_problems 0`, `svg_fit_problems 0`, `svg_fit_unmeasured 0`, o vienintelė `svg_fit_notes` pastaba (`18-taskas-tiese-spindulys-atkarpa`, 12,5 px) yra deklaruota `check_svg_fit.EXCEPTIONS` išimtis. Kol vartai neturi adreso ir pakartojimo, taisyklė vykdoma ranka — po kiekvieno masinio ėjimo kiekvienas 5xx tikrinamas atskirai.
│ +
│ agents/proposals/2026-12-11-publikavimo-agentas-503-be-adreso.json
│ @@ -0,0 +1,18 @@
│ +{
│ +  "role": "publikavimo-agentas",
│ +  "run_id": 846,
│ +  "created": "2026-12-11T23:24:00+02:00",
│ +  "type": "struktura",
│ +  "title": "Gyvos svetainės vartai praneša 503 be adreso ir be pakartojimo — raudonos eilutės negalima nei patikrinti, nei atmesti",
│ +  "body": "Šiandien (#846) `check_view.py --viewports small --json` prieš gyvą svetainę nuėjo 108 maršrutus ir grąžino `problems` 1, kurio vienintelis turinys buvo `console: Failed to load resource: the server responded with a status of 503 ()`. Adreso žinutėje nėra, tad neįmanoma pasakyti, ar negautas modulio JSON, garso mp3, ar CSS. Tas pats maršrutas (`lietuviu-kalba/17-kalbos-srautas`) atskirai pakartotas tą pačią minutę davė 0 problemų, o `check_published.py` tuo pačiu metu matė 8586/8586 failų baitus ir 8454/8454 garso įrašus sutampančius su gyvais. Tai reiškia, kad masinio ėjimo 503 yra GitHub Pages dažnio riba, o ne turinio defektas, bet vartai abu atvejus vadina tuo pačiu žodžiu `problems`. Siūloma `check_view.py` prijungti `page.on(\"response\")` ir rinkti atsakymus su `status >= 400` kartu su URL, o 429/5xx atveju tą patį maršrutą pakartoti vieną kartą ir įrašyti `retried: true` — taip pakartojimas būtų matomas, o ne nutylėtas. Be to, sprendimas turi būti skelbiamas tik su įvardytu resursu: publikavimo agentas negali rašyti `sustabdyta` remdamasis 503, kurio failo negali atidaryti. Tai ta pati šeima kaip LL-10 (statusas pagal požymį, ne pagal išmatuotą rezultatą) ir LL-301, kuri šiandien užrašyta kaip pamoka.",
│ +  "target": "scripts/check_view.py",
│ +  "priority": "normal",
│ +  "status": "new",
│ +  "evidence": [
│ +    "research/wiki/changelog.md — 2026-12-11 (23:19) #846 įrašas su išmatuotais skaičiais (checked 108, problems 1, to paties maršruto pakartojimas 0)",
│ +    "research/wiki/guidelines/pamokos.md — LL-301 „Raudona eilutė be adreso: laikinas 503 perskaitytas kaip turinio defektas“",
│ +    "scripts/check_view.py:446-461 — klaidos renkamos tik iš `console`/`pageerror` teksto (be URL), o `ok` reikalauja `not errors`",
│ +    "scripts/check_view.py:486 — `data[\"ok\"]` sąlyga, dėl kurios 503 ir sugadintas JSON yra tas pats signalas",
│ +    "#689 changelog (2026-12-01 23:20) — pirmas toks pat atvejis su `05-lopsine-marsas-sokis`, tuomet paliktas kaip pastaba, ne taisyklė"
│ +  ]
│ +}
Sprendimas: **sutampa** (repo 108 / paskelbta 108 / neišstumta 0).

check_published.py (paleidimas #846, numatytasis režimas, rc 0):
  Repozitorija: 108 moduliai
  Paskelbta:    108 moduliai (grade-01: repo 108, gyvai 108)
  Neišstumta:   0 commit'ų (HEAD = origin/main = b7b0609d, behind 0, deploy_pending false, gyva ir repo versija b7b0609d)
  Papildomai: seka 108/108 (unpinned 0, reordered 0, inserted_midsequence 0), garsas 8454/8454 pasiekiami ir 8454/8454 dydis = Content-Length, vardų maišas = baitų maišas = teksto maišas, rėmas 8586 publikuojami failai visi matuoti, svetainės kodas 19 failų, kodo nuorodos su ?v= 3/3, JS importai 25/25, shell_version_values — viena reikšmė (svetainė nemišri), missing_on_live / hidden_locally / not_in_path / orphan_files — 0.

HTTP (gyvas adresas):
  content/lt/grade-01/matematika/04-skaiciu-tiese.json → 200
  content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json → 200
  content/lt/grade-01/index.json → 200
  kontrolė content/lt/grade-01/matematika/99-nera.json → 404

Du nauji šio bėgimo matavimai (ne tik baitų lygybė):
  · Gyvas ėjimas @360 per visus 108 maršrutus (check_view.py prieš gyvą svetainę): checked 108, sim_font_problems 0, svg_fit_problems 0, svg_fit_unmeasured 0, problems 1 — ir tas vienas buvo `console: ... 503 ()` modulyje lietuviu-kalba/17-kalbos-srautas. Tas pats maršrutas atskirai pakartotas: 0 problemų, o check_published tą pačią minutę matė 8586/8586 failų baitus ir 8454/8454 garso įrašus sutampančius → tai dažnio riba, ne turinio defektas. Vienintelė svg pastaba (18-taskas-tiese-spindulys-atkarpa, 12,5 px) yra deklaruota check_svg_fit.EXCEPTIONS išimtis.
  · `#sim-readout` įkėlus, be paspaudimo, 108 maršrutai @360 px: su tekstu 108/108, tuščių 0, zonos be elemento 0. Tai sritis, kurią įvardija atviras #52529 — šiandien gyvoje publikacijoje defekto nėra, tad pasiūlymas lieka dėl varto, ne dėl turinio.

Ką pakeičiau (3 failai, visi už publikuojamo turinio ribų):
  · research/wiki/changelog.md — #846 įrašas su visais išmatuotais skaičiais, HTTP kodais ir dviem naujais matavimais
  · research/wiki/guidelines/pamokos.md — nauja pamoka LL-301 „Raudona eilutė be adreso: laikinas 503 perskaitytas kaip turinio defektas“ (check_lessons: 301 įrašas, visi su 4 laukais)
  · agents/proposals/2026-12-11-publikavimo-agentas-503-be-adreso.json — siūloma check_view.py fiksuoti `response` su status ≥ 400 kartu su URL ir 429/5xx pakartoti vieną kartą su `retried: true`

content/**, assets/**, docs/**, AGENTS.md, .github/workflows/** — neliesti; joks modulio ID nepernumeruotas, nieko nešalinta, jokio git push (bėgiklio darbas).

Pastaba ne savo sričiai: 12 iš eilės kalbu-redaktorius paleidimų krito ties ~1210 s ir trys publikavimo/leidėjo paleidimai — per 4 s (billing/429), bet #845 sistemos-architektas šiandien jau užfiksavo LL-300 būtent šiam defektui, tad naujo pasiūlymo nerašiau.

[kvota: `deepseek41flash` atsisakė darbo (insufficient credits) — profilis atidedamas 108 min]

## klaidos

```
session_id: local-8deb6c13d42725fc52ed2f63e78c741ad1b1f0503590522620b3af97afcb3423
```
