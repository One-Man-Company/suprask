# publikavimo-agentas — 2026-12-12T2340

- paleidimas: #867 (manual)
- trukmė: 1334s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/probe_ll299_flex_etikete.py
│ @@ -26,6 +26,17 @@
│  except ImportError:
│      print("PRALEISTA: nėra playwright — elgsenos patikra neatlikta "
│            "(zondas matuoja mygtukų dėžes 360 px ir 200 % tekste; CI to nemato)")
│ +    sys.exit(0)
│ +
│ +# Kelias į naršyklę tikrinamas PRIEŠ `launch()`. Be šios patikros playwright
│ +# meta `BrowserType.launch: … executable doesn't exist at …` ir zondas
│ +# pranešamas kaip KRITĘS (rc 1), nors tai nematuota būsena, o ne svetainės
│ +# defektas (LL-303 1 punktas). Kiti naršyklės zondai, pvz.
│ +# `probe_blizgi_medziaga.py`, tą patikrą turi — šis turėjo ne.
│ +CHROME = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
│ +if not pathlib.Path(CHROME).exists():
│ +    print(f"PRALEISTA: nėra naršyklės {CHROME} (nustatyk CHROME_BIN) — "
│ +          "LL-299 A/B neatliktas, mygtukų dėžės 360 px ir 200 % tekste neišmatuotos")
│      sys.exit(0)
│
│  BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8987/"
│ scripts/probe_ll299_flex_etikete.py
│ @@ -71,8 +71,7 @@
│  problems = 0
│  with sync_playwright() as pw:
│      browser = pw.chromium.launch(
│ -        executable_path=os.environ.get("CHROME_BIN")
│ -        or str(pathlib.Path.home() / ".local/bin/google-chrome"),
│ +        executable_path=CHROME,
│          args=["--no-sandbox"],
│      )
│      for route, sels in CASES:
│ scripts/probe_svarstykles_elgsena.py
│ @@ -60,8 +60,17 @@
│          print("PRALEISTA: nėra playwright — elgsenos patikra neatlikta")
│          return 0
│
│ +    # Be šios patikros `launch()` meta klaidą ir zondas atrodo kaip KRITĘS
│ +    # (rc 1), nors tai nematuota būsena, o ne svetainės defektas (LL-303).
│ +    chrome = chromium_path()
│ +    if not pathlib.Path(chrome).exists():
│ +        httpd.shutdown()
│ +        print(f"PRALEISTA: nėra naršyklės {chrome} (nustatyk CHROME_BIN) — "
│ +              "elgsenos patikra neatlikta")
│ +        return 0
│ +
│      with sync_playwright() as p:
│ -        browser = p.chromium.launch(executable_path=chromium_path(), args=["--no-sandbox"])
│ +        browser = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
│          for width in (390, 360):
│              page = browser.new_page(viewport={"width": width, "height": 820})
│              errors: list[str] = []
│ scripts/probe_plakatas_uzduotys_ekranas.py
│ @@ -67,8 +67,18 @@
│      failures: list[str] = []
│      ok = 0
│
│ +    # Kelias į naršyklę tikrinamas PRIEŠ serverio kėlimą ir `launch()`: be jo
│ +    # playwright meta `BrowserType.launch: … executable doesn't exist at …`, o
│ +    # zondas pranešamas kaip KRITĘS (rc 1), nors tai nematuota būsena, ne
│ +    # svetainės defektas (LL-303 1 punktas). Kiti naršyklės zondai, pvz.
│ +    # `probe_blizgi_medziaga.py`, tą patikrą turi.
│ +    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
│ +    if not pathlib.Path(chrome).exists():
│ +        print(f"PRALEISTA: nėra naršyklės {chrome} (nustatyk CHROME_BIN) — "
│ +              "elgsenos patikra neatlikta")
│ +        return 0
│ +
│      httpd, base = serve()
│ -    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
│      try:
│          with sync_playwright() as p:
│              browser = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
│ scripts/probe_view_walk.py
│ @@ -165,10 +165,23 @@
│          return 0
│
│      httpd, BASE = serve(args.keep)
│ +    # Kelias į naršyklę: `CHROME_BIN` arba `~/.local/bin/google-chrome`, ir
│ +    # PRIEŠ `launch()` patikrinama, ar jis egzistuoja. Čia anksčiau stovėjo
│ +    # kietas autoriaus mašinos kelias, todėl CI (LL-304) ir bet kuri kita
│ +    # mašina gaudavo `BrowserType.launch: … executable doesn't exist`, t. y.
│ +    # KRITUSĮ zondą vietoj sąžiningo PRALEISTA (LL-303 1 punktas).
│ +    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
│ +    if not pathlib.Path(chrome).exists():
│ +        if not args.keep:
│ +            httpd.shutdown()
│ +        print(f"\nPRALEISTA: nėra naršyklės {chrome} (nustatyk CHROME_BIN) — "
│ +              "B–D dalys (tikras puslapis) nematuotos; "
│ +              f"A dalis: {sum(1 for ok, _ in results if ok)}/{len(results)} lūkesčių")
│ +        return 0
│      try:
│          with sync_playwright() as pw:
│              browser = pw.chromium.launch(
│ -                executable_path="/home/zoltanas/.local/bin/google-chrome", args=["--no-sandbox"]
│ +                executable_path=chrome, args=["--no-sandbox"]
│              )
│              ctx = browser.new_context(viewport=VIEWPORT, device_scale_factor=1)
│              ctx.add_init_script(check_view.BRAVE_INIT)
│ scripts/probe_view_walk.py
│ @@ -25,6 +25,7 @@
│  import argparse
│  import functools
│  import http.server
│ +import os
│  import pathlib
│  import sys
│  import threading
│ scripts/probe_narsykles_kelias.py
│ @@ -0,0 +1,182 @@
│ +#!/usr/bin/env python3
│ +"""Zondas: ar kiekvienas naršyklės zondas NARŠYKLĖS KELIĄ tikrina, o ne krinta.
│ +
│ +Kodėl šis failas egzistuoja (pasiūlymas #95557, LL-303 taisyklė 1)
│ +------------------------------------------------------------------
│ +Zondai, kuriems reikia naršyklės, kelią ima `CHROME_BIN` arba
│ +`~/.local/bin/google-chrome`, ir iki šiol trys iš jų tą kelią perdavė
│ +`chromium.launch(executable_path=…)` net nepatikrinę, ar jis yra:
│ +
│ +  · `probe_ll299_flex_etikete.py`
│ +  · `probe_svarstykles_elgsena.py`
│ +  · `probe_plakatas_uzduotys_ekranas.py`
│ +  (o `probe_view_walk.py` turėjo kietą autoriaus mašinos kelią — LL-304)
│ +
│ +Kai to kelio nėra, playwright meta
│ +`BrowserType.launch: … executable doesn't exist at …`, t. y. zondas
│ +pranešamas kaip KRITĘS (rc 1). CI tai atrodo kaip svetainės gedimas, o ne
│ +nematuota būsena, ir vienas toks „kritimas“ sustabdo visą vartų grandinę
│ +(LL-303). Kiti tos pačios šeimos zondai, pvz. `probe_blizgi_medzia

… PRALEISTA 3480 SIMBOLIŲ IŠ 21480 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00867/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

         expr = ast.unparse(kw.value)
│          names = {n.id for n in ast.walk(kw.value) if isinstance(n, ast.Name)}
│ -        pries = [g for linija, g in guards if linija < call.lineno]
│ +        if funkcijos_viduje(call.lineno):
│ +            pries = [g for _, g in guards]
│ +        else:
│ +            pries = [g for linija, g in guards if linija < call.lineno]
│          if not any(expr in g or (names and any(n in g for n in names)) for g in pries):
│              problems.append(f"`executable_path={expr}` be `exists()` patikros prieš launch")
│          if "CHROME_BIN" not in source:
│ scripts/probe_narsykles_kelias.py
│ @@ -191,6 +191,19 @@
│          "p.chromium.launch(executable_path=chrome, args=['--no-sandbox'])\n")
│      check("N4 taisyklingas šaltinis → 0 defektų", n4 == [], f"defektai {n4}")
│
│ +    # N5: `launch()` pagalbinėje funkcijoje, o patikra prieš iškvietimą —
│ +    # toks šaltinis (kaip `probe_zyma_be_korteles.py`) turi likti švarus.
│ +    n5 = audit_source(
│ +        "import os, pathlib\n"
│ +        "def collect(pw, chrome):\n"
│ +        "    return pw.chromium.launch(executable_path=chrome)\n"
│ +        "chrome = os.environ.get('CHROME_BIN')\n"
│ +        "if not pathlib.Path(chrome).exists():\n"
│ +        "    return 0\n"
│ +        "collect(None, chrome)\n")
│ +    check("N5 patikra prieš pagalbinės funkcijos iškvietimą → 0 defektų",
│ +          n5 == [], f"defektai {n5}")
│ +
│      print(f"\n{ok}/{ok + len(failures)} lūkesčių išsipildė")
│      return 0 if not failures else 1
│
│ research/wiki/changelog.md
│ @@ -1,6 +1,20 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-12 (23:59) — Publikavimo patikra #867: sutampa 108/108 · CI raudonas dėl kieto naršyklės kelio (`probe_view_walk`), keturi zondai taisyti
│ +
│ +- **Sprendimas: `sutampa` — palaikyta, nieko neatšaukta.** `python3 scripts/check_published.py` ir `--json` (numatytasis režimas: baitai + visas garsas, rc 0) → **Repozitorija 108 / Paskelbta 108** (`grade-01: repo 108, gyvai 108`), `verdict {"ok": true, "reasons": [], "label": "sutampa"}`. `missing_on_live []`, `hidden_locally []`, `not_in_path []`, `orphan_files []`, `stale`/`aux_stale`/`live_missing`/`sim_unreachable` **[]**, `unpushed_commits 0`, `behind_commits 0`, `deploy_pending false`, `live_version` = `repo_version` = **`635921a4`** (= `git rev-parse --short=8 HEAD`).
│ +- **Seka:** `path_order_steps 108`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`, `path_differs false` — nė vieno modulio nereikėjo nei prirašyti į `path.json`, nei perstatyti; vaiko „Tęsk nuo čia“ žingsnis nepajudėtas. Vienintelis kada nors dingęs ID `03-sakinio-tvarka → 03-sakinio-zodziai` (`resolved true`, `alias_ok true`, migracija P1–P8 visi `ok`).
│ +- **Garsas:** `8460/8460` pasiekiami, `size_checked 8460` = `Content-Length`, `missing/empty/unreachable/size_mismatch` **[]**; vardo maišas = baitų maišas IR priekis = teksto maišas (`mismatch []`, `text_mismatch []`). **Kodas:** rėmas **19** failų, kodo nuorodos su `?v=` **3/3**, JS importai **25/25** (16 failų), `shell_version_unstamped []`, `shell_version_values ["635921a4"]` — viena reikšmė, tad svetainė nemišri. Gylio nuorodos **2**, abi absoliučios (`depth_relative []`), `404.html` spalvos sutampa su `main.css` (`palette_checked 6`, `palette_mismatch []`). Aprėptis **8592** publikuojami failai, `unmeasured []`, `not_published []`.
│ +- **HTTP (realios užklausos, realūs moduliai):** `content/lt/grade-01/matematika/04-skaiciu-tiese.json` → **200** · `content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json` → **200** · `content/lt/grade-01/pasaulio-pazinimas/40-as-ir-mano-seima.json` → **200** · kontrolė `matematika/99-nera.json` → **404** (matavimas skiria 200 nuo 404). `pages.yml` prie `635921a4` → `success` (`49029658893`); trys paskutiniai deploy žali.
│ +- **Rastas ir ištaisytas CI raudonumas — vienintelis kritęs vartas „Zondai (naršyklė)“.** `gh run list --workflow="Tikrinti turinį"` → prie `635921a4` (`49029658956`) `failure`, suvestinė: **17 iš 18**, ✘ būtent „Zondai (naršyklė)“; visi kiti 17 žali. Žurnalas: `Naršyklės zondai: praėjo 34, praleista 0, krito 1 iš 35`, `KRITO: scripts/probe_view_walk.py`, `BrowserType.launch: Failed to launch chromium because executable doesn't exist at /home/zoltanas/.local/bin/google-chrome`. Priežastis — **kietas autoriaus mašinos kelias** zonde (`executable_path="/home/zoltanas/…"`), nepaisantis workflow eksportuoto `CHROME_BIN`; autoriaus mašinoje jis egzistuoja, todėl lokaliai „35/35“ atrodė teisinga (LL-304), o GitHub runner'yje zondas krito ir vienas kritęs žingsnis laikė raudoną visą `validate` darbą nors su turiniu tai nesusiję.
│ +- **Taisymas (ne apeinant):** `probe_view_walk.py` dabar ima `CHROME_BIN`, o jo nėra — `~/.local/bin/google-chrome`, ir **prieš `launch()`** tikrina `pathlib.Path(chrome).exists()`; neradęs sako `PRALEISTA: nėra naršyklės … (nustatyk CHROME_BIN)` ir grąžina 0 (LL-303 taisyklė 1: nematuota būsena sakoma žodžiu, o ne krentama). Tas pats sutvarkyta trijuose zonduose, kurie kelią perdavė `launch()` netikrinę — `probe_ll299_flex_etikete.py` (ten patikra prieš `sync_playwright()` bloką), `probe_svarstykles_elgsena.py`, `probe_plakatas_uzduotys_ekranas.py` (ten — prieš serverio kėlimą). Elgsena nusižiūrėta nuo `probe_blizgi_medziaga.py`, kuri šią patikrą jau turėjo ir nekrito. **Įgyvendintas pasiūlymas #95557.**
│ +- **Naujas vartas, kad klasė negrįžtų — `scripts/probe_narsykles_kelias.py`** (statinis, be tinklo, < 1 s, įsijungia į CI ciklą `for f in scripts/probe_*.py` automatiškai): AST pagalba tikrina kiekvieną `scripts/probe_*.py`, kuris kviečia `chromium.launch` — (A1) `executable_path` nėra kietas literalas, (A2) yra `exists()` patikra tam pačiam kintamajam prieš `launch()` (arba bet kur, jei `launch()` yra pagalbinėje funkcijoje, kuri iškviečiama po patikros), (A3) kelias perimamas iš `CHROME_BIN`, (A4) sąrašas netuščias (≥ 20; nuskaityta **35** zondai, **41/41** lūkesčių). Neigiamos kontrolės N1 (kietas literalas), N2 (patikra PO `launch()`), N3 (be `CHROME_BIN`) ir teigiamos N4/N5 (**0** defektų) — be jų zondas teigtų tik „visada ką nors randu“ (LL-28). Pirmoji versija klaidingai kaltino `probe_zyma_be_korteles.py` (patikra eilutėje 431, `launch()` pagalbinėje funkcijoje eilutėje 350) — tai eilutės numerio, o ne elgsenos matavimas (LL-35), todėl taisyklė atskiria modulio lygmenį ir funkcijos vidų, o N5 tai užrakina.
│ +- **Patikra trimis būsenomis (ne vienu paleidimu), kiekvienam iš keturių zondų:** be naršyklės (`HOME` be `~/.local/bin/google-chrome`, `CHROME_BIN` nenustatytas) → **`PRALEISTA` + rc 0** (prieš taisymą trys krito `BrowserType.launch`, rc 1) · `CHROME_BIN=/nonexistent/chrome` → **`PRALEISTA` + rc 0** visiems keturiems · su tikra naršykle → `probe_svarstykles_elgsena` **40/40**, `probe_plakatas_uzduotys_ekranas` **4/4**, `probe_ll299_flex_etikete` **0 problemų**, `probe_view_walk` **13/13**, visi rc 0. Trečioji būsena įrodo, kad `PRALEISTA` nėra bendras „viską praleisti“ jungiklis.
│ +- **Vartai šiame bėgime:** CI ciklo „Zondai (be tinklo)“ tekstas, paleistas tiksliai iš `validate.yml` (`bash -eo pipefail`) → **85 zondai: praėjo 50, praleista 35, krito 0**, rc 0 (anksčiau 84 — prisidėjo naujasis zondas) · `validate_content.py --grade 1 --strict` **0 klaidų, 0 įspėjimų** · `check_agents.py` rc 0 (15 vaidmenų, 1 senas įspėjimas apie 21 sisteminį pasiūlymą) · `check_docs_facts.py` **0/0** · `check_published.py --path-order` rc 0 (108 žingsnių) · `--scope` rc 0 · `probe_vartu_suvestine.py` **73/73** · `probe_check_published.py` **15/15** · `probe_publish_sets.py` **63/63** · `probe_published_history.py` **11/11** · `probe_path_order.py` **40/40**.
│ +- **Skaičiai:** modulių **108**, užduočių **482**, simuliacijų **108**, garso įrašų **8460** (351,7 MB) — turinys nepakitęs; šis bėgimas lietė tik `scripts/probe_*`.
│ +- **Failai:** `scripts/probe_view_walk.py`, `scripts/probe_ll299_flex_etikete.py`, `scripts/probe_svarstykles_elgsena.py`, `scripts/probe_plakatas_uzduotys_ekranas.py`, `scripts/probe_narsykles_kelias.py` (naujas), šis įrašas. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**`, `agents/run.py` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-12 (19:52) — Publikavimo patikra #858: sutampa 108/108 · CI raudonumas ištaisytas (`probe_task_identity` įrodymas git istorijoje, kurios seklus CI klonas neturi)
│
ĮGYVENDINTA: #95557

GALUTINIS SPRENDIMAS: `sutampa` (palaikyta) + ištaisytas CI raudonumas, kuris su turiniu nesusijęs.

1) check_published.py (numatytasis režimas: baitai + visas garsas, rc 0)

     Repozitorija 108 / Paskelbta 108  (grade-01: repo 108, gyvai 108)
     verdict {"ok": true, "reasons": [], "label": "sutampa"}
     missing_on_live [] · hidden_locally [] · not_in_path [] · orphan_files []
     stale/aux_stale/live_missing/sim_unreachable [] · unpushed_commits 0 · behind_commits 0
     deploy_pending false · live_version = repo_version = 635921a4 (= git HEAD)
     seka: 108 žingsnių, path_unpinned [] · path_reordered [] · path_inserted_midsequence []
     garsas 8460/8460 pasiekiami; dydis 8460/8460 = Content-Length; vardo maišas = baitų = teksto
     kodas 19 failų; ?v= 3/3; JS importai 25/25; shell_version_unstamped []
     shell_version_values ["635921a4"] — viena reikšmė, svetainė nemišri
     aprėptis 8592 publikuojami failai, unmeasured []

2) HTTP (realios užklausos)

     200  content/lt/grade-01/matematika/04-skaiciu-tiese.json
     200  content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json
     200  content/lt/grade-01/pasaulio-pazinimas/40-as-ir-mano-seima.json
     404  kontrolė matematika/99-nera.json (matavimas skiria 200 nuo 404)

3) KĄ PAKEIČIAU

  Rastas CI raudonumas: „Tikrinti turinį“ prie HEAD 635921a4 (run 49029658956) → 17/18 vartų, ✘ vienintelis „Zondai (naršyklė)“; žurnalas: `praėjo 34, praleista 0, krito 1 iš 35`, `KRITO: scripts/probe_view_walk.py`, `Failed to launch chromium … /home/zoltanas/.local/bin/google-chrome`. Priežastis — kietas autoriaus mašinos kelias zonde, nepaisantis workflow eksportuoto CHROME_BIN (LL-304).

  · scripts/probe_view_walk.py — ima CHROME_BIN arba ~/.local/bin/google-chrome ir prieš launch() tikrina exists(); be naršyklės sako PRALEISTA + rc 0.
  · scripts/probe_ll299_flex_etikete.py, probe_svarstykles_elgsena.py, probe_plakatas_uzduotys_ekranas.py — ta pati patikra (pasiūlymas #95557), elgsena nusižiūrėta nuo probe_blizgi_medziaga.py.
  · scripts/probe_narsykles_kelias.py (naujas statinis vartas, <1 s, įsijungia į CI ciklą pats) — AST tikrina visus 35 zondus: nėra kieto kelio, yra exists() tam pačiam kintamajam, kelias iš CHROME_BIN; 5 kontrolės (N1–N5), 41/41.
  · research/wiki/changelog.md — įrašas su visais išmatuotais skaičiais.

4) PATIKRA

  Be naršyklės (HOME be chrome, CHROME_BIN nenustatytas) → PRALEISTA + rc 0 visiems keturiems (prieš tai trys krito BrowserType.launch, rc 1).
  CHROME_BIN=/nonexistent/chrome → PRALEISTA + rc 0 visiems keturiems.
  Su tikra naršykle → svarstyklės 40/40, plakatas 4/4, ll299 0 problemų, view_walk 13/13, visi rc 0.
  CI ciklo „Zondai (be tinklo)“ tekstas iš validate.yml per `bash -eo pipefail` → 85 zondai: praėjo 50, praleista 35, krito 0, rc 0.
  Vartai: validate_content --grade 1 --strict 0/0 · check_agents 0 (1 senas įspėjimas) · check_docs_facts 0/0 · --path-order 0 · --scope 0 · probe_vartu_suvestine 73/73 · probe_check_published 15/15 · probe_publish_sets 63/63 · probe_published_history 11/11 · probe_path_order 40/40 · py_compile OK.
  pages.yml prie 635921a4 → success (49029658893); trys paskutiniai deploy žali.

Nedaryta: `git push` (bėgiklio darbas). Neliesta: content/, assets/, docs/, AGENTS.md, .github/, agents/run.py. Joks modulio ID nepernumeruotas, nieko nešalinta. Naujos pamokos nepridėjau — tai LL-304 atvejis, o ne naujas defekto tipas.

## klaidos

```
session_id: local-98f5bbbb501c6224c1e1eb2af5a569f700fad6e77b07ec3228665944b21ffade
```
