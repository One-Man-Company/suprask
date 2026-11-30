# publikavimo-agentas — 2026-11-30T1603

- paleidimas: #659 (manual)
- trukmė: 3076s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/probe_class_page_659.py
│ @@ -0,0 +1,70 @@
│ +#!/usr/bin/env python3
│ +"""Gyvos klasės puslapio patikra (publikavimo agentas #659).
│ +
│ +Matuoja, ko baitų palyginimas nemato: ką vaikas pamato atsidaręs
│ +`#/klase/1` telefone — kiek eilučių, kokie žingsnių numeriai, ar jie
│ +be spragų ir dublikatų, ar tvarka atitinka `content/lt/grade-01/path.json`,
│ +ir ar „Tęsk nuo čia“ rodo į pirmą nespręstą žingsnį.
│ +"""
│ +import json, sys
│ +from playwright.sync_api import sync_playwright
│ +
│ +LIVE = "https://one-man-company.github.io/suprask/"
│ +path = json.load(open("content/lt/grade-01/path.json"))
│ +seq = path["sequence"]
│ +
│ +with sync_playwright() as p:
│ +    b = p.chromium.launch()
│ +    pg = b.new_page(viewport={"width": 360, "height": 780})
│ +    errors = []
│ +    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
│ +    pg.on("pageerror", lambda e: errors.append(str(e)))
│ +    pg.goto(LIVE + "#/klase/1", wait_until="networkidle")
│ +    pg.wait_for_timeout(1500)
│ +    rows = pg.evaluate("""() => Array.from(document.querySelectorAll('a[href*="#/modulis/"]'))
│ +        .map(a => ({href: a.getAttribute('href'), text: a.innerText.replace(/\\s+/g,' ').trim()}))""")
│ +    doc_h = pg.evaluate("document.documentElement.scrollHeight")
│ +    wide = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
│ +    cont = pg.evaluate("""() => {
│ +        const el = Array.from(document.querySelectorAll('a,button'))
│ +            .find(e => /Tęsk|Tęskite/i.test(e.innerText||''));
│ +        return el ? {text: el.innerText.trim(), href: el.getAttribute('href')} : null;
│ +    }""")
│ +    title = pg.title()
│ +    b.close()
│ +
│ +ids = []
│ +labels = []
│ +for r in rows:
│ +    h = r["href"] or ""
│ +    parts = h.split("/modulis/")
│ +    mid = parts[1].split("/")[-1] if len(parts) > 1 else ""
│ +    ids.append(mid)
│ +    labels.append(r["text"][:60])
│ +
│ +nums = []
│ +import re
│ +for t in labels:
│ +    m = re.match(r"(\d+)", t)
│ +    nums.append(int(m.group(1)) if m else None)
│ +
│ +out = {
│ +    "title": title,
│ +    "rows": len(rows),
│ +    "path_sequence": len(seq),
│ +    "ids_match_path": ids == seq,
│ +    "first_mismatch": next(({"idx": i, "live": a, "path": b_} for i, (a, b_) in enumerate(zip(ids, seq)) if a != b_), None) if ids != seq else None,
│ +    "numbers": [nums[0], nums[-1]] if nums else None,
│ +    "numbers_contiguous": nums == list(range(1, len(rows) + 1)),
│ +    "dup_numbers": sorted({n for n in nums if nums.count(n) > 1}) if nums else [],
│ +    "dup_ids": sorted({i for i in ids if ids.count(i) > 1}),
│ +    "continue": cont,
│ +    "hscroll": wide,
│ +    "doc_height": doc_h,
│ +    "console_errors": errors,
│ +}
│ +print(json.dumps(out, ensure_ascii=False, indent=2))
│ +ok = (len(rows) == len(seq) and out["ids_match_path"] and out["numbers_contiguous"]
│ +      and not out["dup_ids"] and not wide and not errors)
│ +print("OK" if ok else "PROBLEMA")
│ +sys.exit(0 if ok else 1)
│ profiles/deepseek41flash/cache/scratch/probe_class_page_659b.py
│ @@ -0,0 +1,72 @@
│ +#!/usr/bin/env python3
│ +"""Gyvos klasės puslapio patikra (publikavimo agentas #659).
│ +
│ +Baitų palyginimas nemato, ką vaikas pamato atsidaręs `#/klase/1` telefone:
│ +kiek eilučių maršrute, kokie žingsnių numeriai, ar jie be spragų ir
│ +dublikatų, ar tvarka atitinka `content/lt/grade-01/path.json`, ir ar
│ +„Pradėk nuo čia“ kortelė veda į tą patį pirmą žingsnį.
│ +
│ +Maršruto eilutės imamos TIK iš `.path-list` — kitaip „Pradėk nuo čia“
│ +kortelė (tas pats modulis, kitas elementas) suskaičiuojama kaip dubliuota
│ +eilutė ir matavimas meluoja (LL-37 klasė: skaičius turi atitikti tai, apie
│ +ką jis teigia).
│ +"""
│ +import json, os, pathlib, re, sys
│ +from playwright.sync_api import sync_playwright
│ +
│ +LIVE = "https://one-man-company.github.io/suprask/"
│ +seq = json.load(open("content/lt/grade-01/path.json"))["sequence"]
│ +
│ +with sync_playwright() as p:
│ +    chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
│ +    b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
│ +    pg = b.new_page(viewport={"width": 360, "height": 780})
│ +    errors = []
│ +    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
│ +    pg.on("pageerror", lambda e: errors.append(str(e)))
│ +    pg.goto(LIVE + "#/klase/1", wait_until="networkidle")
│ +    pg.wait_for_timeout(1500)
│ +    rows = pg.evaluate("""() => Array.from(
│ +        document.querySelectorAll('.path-list a[href*="#/modulis/"]')
│ +      ).map(a => ({href: a.getAttribute('href'),
│ +                   text: (a.innerText||'').replace(/\\s+/g,' ').trim()}))""")
│ +    cont = pg.evaluate("""() => {
│ +        const el = document.querySelector('.continue-card');
│ +        return el ? {href: el.getAttribute('href'),
│ +                     text: (el.innerText||'').replace(/\\s+/g,' ').trim().slice(0,80)} : null;
│ +    }""")
│ +    doc_h = pg.evaluate("document.documentElement.scrollHeight")
│ +    wide = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
│ +    title = pg.title()
│ +    b.close()
│ +
│ +ids, nums = [], []
│ +for r in rows:
│ +    ids.append((r["href"] or "").split("/modulis/")[-1].split("/")[-1])
│ +    m = re.search(r"Žingsnis\s+(\d+)\s+iš\s+(\d+)", r["text"])
│ +    nums.append((int(m.group(1)), int(m.group(2))) if m else None)
│ +
│ +numbers = [n[0] for n in nums if n]
│ +totals = sorted({n[1] for n in nums if n})
│ +out = {
│ +    "title": title,
│ +    "path_rows": len(rows),
│ +    "path_sequence": len(seq),
│ +    "ids_match_path": ids == seq,
│ +    "first_mismatch": next(({"idx": i, "live": a, "path": b_} for i, (a, b_) in enumerate(zip(ids, seq)) if a != b_), None),
│ +    "step_totals": totals,
│ +    "numbers_contiguous": numbers == list(range(1, len(rows) + 1)),
│ +    "dup_numbers": sorted({n for n

… PRALEISTA 35557 SIMBOLIŲ IŠ 53557 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00659/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

one, "step_numbers": []}
│      with sync_playwright() as pw:
│          browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
│          try:
│ scripts/check_navigation.py
│ @@ -420,6 +420,10 @@
│      if not checked:
│          print("PASTABA: nė vieno perėjimo neišmatuota — tai ne „praėjo“")
│          return 1
│ +    # Klasės puslapio matavimas yra žingsnis, o ne puošmuo: jei jo nebuvo,
│ +    # ataskaita raudona net tada, kai perėjimai tvarkingi (LL-37).
│ +    if class_page["problems"]:
│ +        return 1
│      return 0 if (not misjumps and control == "Nerasta") else 1
│
│
│ research/wiki/changelog.md
│ @@ -1,6 +1,19 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-11-30 (16:10) — Publikavimo patikra #659: sutampa 103/103; klasės puslapis išmatuotas gyvai, rastas matavimo imties defektas (LL-277)
│ +
│ +- **Sprendimas: `sutampa`.** `scripts/check_published.py` numatytuoju režimu → **repo 103 / paskelbta 103**, `missing_on_live 0`, `hidden_locally 0`, `not_in_path 0`, `orphan_files []`, `stale* 0`, `aux_stale 0`, `path_differs []`, `path_reordered []`, `path_unpinned []`, `unpushed_commits 0`, `behind_commits 0`, `deploy_pending false`, `vanished_ids 1` (03-sakinio-tvarka → 03-sakinio-zodziai, `resolved true`, `alias_ok true`), `live_version = repo_version = 9ad4ef4b`, `shell_version_unstamped []`, `shell_version_values ["9ad4ef4b"]` (viena reikšmė — svetainė nemišri), garsas **3198/3198** (baitai, vardai ir Content-Length), rėmas **3325** failai, kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, `verdict ok true`.
│ +- **HTTP (gyva svetainė):** `content/lt/grade-01/matematika/04-skaiciu-tiese.json` → **200**; `lietuviu-kalba/03-sakinio-zodziai.json` → **200**; `pasaulio-pazinimas/41-augalo-dalys.json` → **200**. Papildomai: visi **103/103** modulių JSON atsakė 200 ir kiekvieno baitai **sutampa su repo** (ne vien 3 adresai); `index.json`, `path.json`, `grades.json`, `audio/manifest.json` baitai taip pat lygūs.
│ +- **Visos 103 pamokos išmatuotos gyvai (Chromium @360, ne vietinis serveris):** **103/103** — antraštė = `title` iš `index.json`, `.error-box` nėra, simuliacija įregistruota (ne „dar neįdiegta“), valdiklių > 0, užduočių > 0, horizontali slinktis 0, konsolės klaidų 0.
│ +- **Klasės puslapis `#/klase/1` @360 (naujas matavimas, jo iki šiol nebuvo):** `.path-list` eilučių **103** iš 103, žingsniai 1…103 be spragų ir dublikatų, eilučių ID tvarka **lygi** `path.json` `sequence`, „Pradėk nuo čia“ → `01-garsas-ir-raide` (pirmas maršruto žingsnis), horizontali slinktis 0, konsolės klaidų 0. Perėjimai: **106** patikrinti, prasideda ne viršuje **0**, neigiama kontrolė `#app` → „Nerasta“.
│ +- **Rastas ir pataisytas matavimo defektas (LL-277).** Pirmas mano zondas ėmė `a[href*="#/modulis/"]` iš **viso dokumento**, tad į imtį pateko ir „PRADĖK NUO ČIA“ kortelė (tas pats modulis kitame elemente) → 104 eilutės, „dubliuotas ID 01-garsas-ir-raide“, „nėra žingsnio numerio“. Trys neteisingi teiginiai iš vienos klaidingos imties; ataskaita būtų skelbusi, kad svetainė nesutampa 103 → 104. Imtis dabar imama iš `.path-list` konteinerio.
│ +- **Naujas žingsnis vartuose, kad tai nepasikartotų.** `scripts/check_navigation.py` penktas žingsnis: `class_page_check()` — gryna logika (eilučių ID, vardiklis „iš N“, dublikatai, trūkstami/svetimi ID, numerių poslinkis, „Tęsk nuo čia“ maršrute) + tikras matavimas @360. `--self-test` → **8/8** (7 neigiamos kontrolės), `scripts/probe_class_page.py` (be tinklo, 0,06 s, CI ciklas `probe_*.py` jį paima pats).
│ +- **Neigiama kontrolė per serverio sluoksnį:** pakeistas `path.json` (du gretimi ID sukeisti) → puslapis surašo kitą tvarką, o repo maršrutas lieka tikras → kliūtis „2 eilučių stovi ne savo maršruto vietoje (pirmoji — 11-oji „19-teksto-…“, maršrute ji 12-a)“; su tikra tvarka — 0. Tai įrodo, kad žingsnis matuoja **sklaidą** tarp gyvo puslapio ir repo maršruto; paties `path.json` sprendimą (įterpimą į vidurį, LL-274) mato `check_published.py --path-order` — riba įvardyta docstring'e, o ne nutylėta.
│ +- **Failai:** `scripts/check_navigation.py` (5 žingsnis + `--self-test`), `scripts/probe_class_page.py` (naujas), `research/wiki/guidelines/pamokos.md` (LL-277), šis įrašas. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**` neliesti — jokio modulio ID nepernumeruotas, nieko nešalinta, jokio `git push`.
│ +- **Vartai (tikra išvestis):** `validate_content --grade 1 --strict` 0/0 rc 0 · `check_registry` index 103 / failai 103 / užduotys 458 / sim 103 / path 103, našlaičiai 0 · `check_docs_facts` 0/0 · `check_ui` 0/0 · `check_lessons` **277** · `check_agents` rc 0 · `check_published --path-order` rc 0 · `check_published --scope` rc 0 · `probe_path_order` 40/40 · `probe_check_published` 15/15 · `probe_class_page` 8/8.
│ +- **Matuota, bet NE mano vaidmens taisymas (`sustabdyta` ta dalis):** `check_view --sim-font-strict` rodo **32 skirtingus maršrutus** su simuliacijos tekstu < 14 px (87 plotų-įrašų) — tai jau yra atviri pasiūlymai #60487/#60479 šeimoje (sim teksto dydis), ne publikavimo defektas; baitai sutampa, tad publikavimas čia nieko nepakeis. 2 iš 309 view-matavimų turėjo `503` garso užklausoje — pakartojus po vieną (`--module 16-vandens-busenos`, `41-augalo-dalys`) problemų 0, tad tai krašto (CDN) atsitiktinė 503, o ne nepaskelbtas failas (visi 3198 garso įrašai patikrinti 3198/3198).
│
│  ## 2026-11-30 (12:30) — Publikavimo patikra #655: repo ir gyva svetainė sutampa 103/103; rastas ir pataisytas įrankio defektas (LL-274)
│
│ research/wiki/changelog.md
│ @@ -13,7 +13,7 @@
│  - **Neigiama kontrolė per serverio sluoksnį:** pakeistas `path.json` (du gretimi ID sukeisti) → puslapis surašo kitą tvarką, o repo maršrutas lieka tikras → kliūtis „2 eilučių stovi ne savo maršruto vietoje (pirmoji — 11-oji „19-teksto-…“, maršrute ji 12-a)“; su tikra tvarka — 0. Tai įrodo, kad žingsnis matuoja **sklaidą** tarp gyvo puslapio ir repo maršruto; paties `path.json` sprendimą (įterpimą į vidurį, LL-274) mato `check_published.py --path-order` — riba įvardyta docstring'e, o ne nutylėta.
│  - **Failai:** `scripts/check_navigation.py` (5 žingsnis + `--self-test`), `scripts/probe_class_page.py` (naujas), `research/wiki/guidelines/pamokos.md` (LL-277), šis įrašas. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**` neliesti — jokio modulio ID nepernumeruotas, nieko nešalinta, jokio `git push`.
│  - **Vartai (tikra išvestis):** `validate_content --grade 1 --strict` 0/0 rc 0 · `check_registry` index 103 / failai 103 / užduotys 458 / sim 103 / path 103, našlaičiai 0 · `check_docs_facts` 0/0 · `check_ui` 0/0 · `check_lessons` **277** · `check_agents` rc 0 · `check_published --path-order` rc 0 · `check_published --scope` rc 0 · `probe_path_order` 40/40 · `probe_check_published` 15/15 · `probe_class_page` 8/8.
│ -- **Matuota, bet NE mano vaidmens taisymas (`sustabdyta` ta dalis):** `check_view --sim-font-strict` rodo **32 skirtingus maršrutus** su simuliacijos tekstu < 14 px (87 plotų-įrašų) — tai jau yra atviri pasiūlymai #60487/#60479 šeimoje (sim teksto dydis), ne publikavimo defektas; baitai sutampa, tad publikavimas čia nieko nepakeis. 2 iš 309 view-matavimų turėjo `503` garso užklausoje — pakartojus po vieną (`--module 16-vandens-busenos`, `41-augalo-dalys`) problemų 0, tad tai krašto (CDN) atsitiktinė 503, o ne nepaskelbtas failas (visi 3198 garso įrašai patikrinti 3198/3198).
│ +- **Matuota, bet NE mano vaidmens taisymas:** `check_view --sim-font-strict` rodo **32 skirtingus maršrutus** su simuliacijos tekstu < 14 px (87 plotų-įrašų) — tai jau žinoma sritis, aprašyta pasiūlymuose `agents/proposals/2026-11-23-kurejas-sim-tekstas-per-mazas.json` ir `2026-11-24-tikrintojas-sim-teksto-riba-standarte.json`, ne publikavimo defektas; baitai sutampa, tad publikavimas čia nieko nepakeistų. 2 iš 309 view-matavimų turėjo `503` garso užklausoje — pakartojus po vieną (`--module 16-vandens-busenos`, `41-augalo-dalys`) problemų 0, tad tai krašto (CDN) atsitiktinė 503, o ne nepaskelbtas failas (visi 3198 garso įrašai patikrinti 3198/3198).
│
│  ## 2026-11-30 (12:30) — Publikavimo patikra #655: repo ir gyva svetainė sutampa 103/103; rastas ir pataisytas įrankio defektas (LL-274)
│
Publikavimo patikra #659 baigta. Sprendimas: **sutampa** (be publikavimo veiksmo — viskas jau gyvai), ir rastas bei pataisytas vienas matavimo defektas mano pačiame įrankyje.

`scripts/check_published.py` (numatytasis režimas, rc 0)
```
Repo:       103 moduliai
Paskelbta:  103 moduliai (grade-01: repo 103, gyvai 103)
Neišstumta: 0 commit'ų (unpushed_commits 0, behind_commits 0, deploy_pending false)
missing_on_live 0 · hidden_locally 0 · not_in_path 0 · orphan_files [] · stale* 0
aux_stale 0 · aux_absent 0 · path_differs [] · path_reordered [] · path_unpinned []
vanished_ids 1: 03-sakinio-tvarka → 03-sakinio-zodziai (resolved, alias_ok)
versija: live 9ad4ef4b = repo 9ad4ef4b · shell_version_values ["9ad4ef4b"] (viena — svetainė nemišri)
garsas 3198/3198 (baitai, vardai, Content-Length) · rėmas 3325 failai · ?v= 3/3 · JS importai 25/25
```

HTTP (gyva svetainė)
```
content/lt/grade-01/matematika/04-skaiciu-tiese.json          200
content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json    200
content/lt/grade-01/pasaulio-pazinimas/41-augalo-dalys.json   200
```
Papildomai visi 103/103 modulių JSON atsakė 200 ir jų baitai lygūs repo (ne vien 3 adresai).

Matuota gyvai (Chromium @360, ne vietinis serveris)
- 103/103 pamokos atsidaro: antraštė = `title`, simuliacija įregistruota, valdiklių > 0, užduočių > 0, slinktis 0, konsolės klaidų 0.
- Klasės puslapis `#/klase/1`: 103 eilutės iš 103, žingsniai 1…103 be spragų ir dublikatų, eilučių tvarka lygi `path.json`, „Pradėk nuo čia“ → `01-garsas-ir-raide`, kliūčių 0. Perėjimai 106, prasideda ne viršuje 0.

Rastas ir pataisytas defektas (LL-277)
Pirmas mano zondas ėmė `a[href*="#/modulis/"]` iš viso dokumento, tad į imtį pateko „PRADĖK NUO ČIA“ kortelė — gavosi 104 eilutės, „dubliuotas ID“ ir „nėra žingsnio numerio“, nors ekrane buvo 103 ir 1…103. Trys neteisingi teiginiai iš vienos klaidingos imties; ataskaita būtų skelbusi, kad svetainė nesutampa 103 → 104.

Pataisyta: imtis imama tik iš `.path-list`; `scripts/check_navigation.py` gavo penktą žingsnį `class_page_check()` (ID tvarka, vardiklis „iš N“, dublikatai, trūkstami/svetimi ID, numerių poslinkis, „Tęsk nuo čia“) + `--self-test` → 8/8 ir `scripts/probe_class_page.py` (be tinklo, 0,06 s, CI jį paima per `probe_*.py` ciklą). Neigiama kontrolė per serverio sluoksnį: pakeistas `path.json` → kliūtis „2 eilučių stovi ne savo maršruto vietoje (pirmoji — 11-oji „19-teksto-…“, maršrute ji 12-a)“; su tikra tvarka — 0. Sąžininga riba įrašyta docstring'e: paties `path.json` sprendimą mato `check_published.py --path-order`, ne šis žingsnis.

Failai (commit 39a2dd3)
```
scripts/check_navigation.py           5-as žingsnis + --self-test
scripts/probe_class_page.py           naujas (be tinklo, CI)
research/wiki/guidelines/pamokos.md   LL-277
research/wiki/changelog.md            #659 įrašas
agents/state.json                     last_publish_check_659 (gitignore)
```
Neliesta `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**`; joks ID nepernumeruotas, nieko nešalinta, jokio `git push`.

Vartai: validate_content --grade 1 --strict 0/0 · check_registry 103/458/103/103 našlaičiai 0 · check_docs_facts 0/0 · check_ui 0/0 · check_lessons 277 · check_agents rc 0 · --path-order rc 0 · --scope rc 0 · probe_path_order 40/40 · probe_check_published 15/15 · probe_class_page 8/8 · check_navigation 106 perėjimai / 0 kliūčių.

Neišmatuota / ne mano taisymas: `check_view --sim-font-strict` rodo 32 maršrutus su simuliacijos tekstu < 14 px — tai jau aprašyta atskiruose pasiūlymuose, ne publikavimo defektas; 2 iš 309 matavimų turėjo atsitiktinę CDN 503 garso užklausoje (pakartojus po vieną — 0 problemų, visi 3198 garso įrašai pasiekiami).

## klaidos

```
session_id: local-bc9cbdb721013bc5ad6b51fe90e85ac2b727cb586b4993c221d3b72610a79c87
```
