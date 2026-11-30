# publikavimo-agentas — 2026-11-30T1210

- paleidimas: #655 (manual)
- trukmė: 1845s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/probe655.py
│ @@ -0,0 +1,96 @@
│ +#!/usr/bin/env python3
│ +"""#655: ar pervadinto modulio vaiko pažanga išgyvena GYVOJE svetainėje."""
│ +import json
│ +import pathlib
│ +import sys
│ +
│ +from playwright.sync_api import sync_playwright
│ +
│ +BASE = "https://one-man-company.github.io/suprask/"
│ +CHROME = str(pathlib.Path.home() / ".local/bin/google-chrome")
│ +KEY = "suprask:progress:v1"
│ +
│ +OLD = "03-sakinio-tvarka"
│ +NEW = "03-sakinio-zodziai"
│ +MODULE = "19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p"
│ +STRAND_NEW = "lietuviu-kalba"
│ +STRAND_MOD = "lietuviu-kalba"
│ +
│ +
│ +def seed_old_record(page):
│ +    """Senas įrašas po senu ID, pilnos užduotys — kaip vaiko, kuris modulį pabaigė."""
│ +    rec = {"modules": {OLD: {"seen": 3, "attempts": 9, "total": 4,
│ +                             "solved": [0, 1, 2, 3], "last": "2026-11-20T10:00:00.000Z",
│ +                             "simDone": True}},
│ +           "updated": "2026-11-20T10:00:00.000Z"}
│ +    page.goto(BASE + "#/", wait_until="load")
│ +    page.evaluate("([k,v]) => localStorage.setItem(k, v)", [KEY, json.dumps(rec)])
│ +
│ +
│ +def read_store(page):
│ +    return page.evaluate("(k) => JSON.parse(localStorage.getItem(k) || 'null')", KEY)
│ +
│ +
│ +def main():
│ +    out = {}
│ +    errors = []
│ +    with sync_playwright() as pw:
│ +        browser = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
│ +
│ +        # A — vaiko žyma po senu ID, senas adresas
│ +        page = browser.new_page(viewport={"width": 1024, "height": 900})
│ +        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
│ +        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
│ +        seed_old_record(page)
│ +        page.goto(BASE + f"#/modulis/1/{STRAND_NEW}/{OLD}", wait_until="load")
│ +        page.wait_for_function("() => {const h=document.querySelector('#app h1');"
│ +                               "return h && h.textContent.trim().length>0;}", timeout=20000)
│ +        out["A_heading"] = page.evaluate("() => document.querySelector('#app h1').textContent.trim()")
│ +        out["A_hash"] = page.evaluate("() => location.hash")
│ +        # užduočių eilutė / pažangos ženklai
│ +        out["A_tasks_locked"] = page.evaluate(
│ +            "() => document.querySelectorAll('.task .btn[disabled], .task .option[disabled]').length")
│ +        out["A_done_marker"] = page.evaluate(
│ +            "() => (document.querySelector('.mod-done, .is-done, .progress-done')||{}).textContent || ''")
│ +        store = read_store(page)
│ +        out["A_store_keys"] = sorted(store["modules"].keys()) if store else None
│ +        out["A_new_record"] = store["modules"].get(NEW) if store else None
│ +        out["A_old_record_left"] = store["modules"].get(OLD) if store else None
│ +        page.close()
│ +
│ +        # B — 103-iasis modulis (naujausias) gyvai
│ +        page = browser.new_page(viewport={"width": 360, "height": 780})
│ +        local_err = []
│ +        page.on("console", lambda m: local_err.append(m.text) if m.type == "error" else None)
│ +        page.on("pageerror", lambda e: local_err.append("pageerror: " + str(e)))
│ +        page.goto(BASE + f"#/modulis/1/{STRAND_MOD}/{MODULE}", wait_until="load")
│ +        page.wait_for_function("() => !!document.querySelector('#app h1')", timeout=20000)
│ +        page.wait_for_timeout(1200)
│ +        out["B_heading"] = page.evaluate("() => document.querySelector('#app h1').textContent.trim()")
│ +        out["B_tasks"] = page.evaluate("() => document.querySelectorAll('.task').length")
│ +        out["B_sim"] = page.evaluate("() => !!document.querySelector('#sim-stage svg, #sim-stage canvas, #sim-stage [role=group], #sim-stage .sim-shell')")
│ +        out["B_overflow"] = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
│ +        out["B_errors"] = local_err
│ +        page.close()
│ +
│ +        # C — klasės sąrašas: 103 eilutės gyvai
│ +        page = browser.new_page(viewport={"width": 1024, "height": 900})
│ +        page.goto(BASE + "#/klase/1", wait_until="load")
│ … omitted 18 diff line(s) across 1 additional file(s)/section(s)
│ profiles/deepseek41flash/cache/scratch/scan655.py
│ @@ -0,0 +1,54 @@
│ +#!/usr/bin/env python3
│ +"""#655: visi 103 gyvi moduliai realiame Chromium @360."""
│ +import json
│ +import pathlib
│ +import sys
│ +import urllib.request
│ +
│ +from playwright.sync_api import sync_playwright
│ +
│ +BASE = "https://one-man-company.github.io/suprask/"
│ +CHROME = str(pathlib.Path.home() / ".local/bin/google-chrome")
│ +
│ +
│ +def main():
│ +    idx = json.loads(urllib.request.urlopen(BASE + "content/lt/grade-01/index.json").read())
│ +    rows = []
│ +    for s in idx["strands"]:
│ +        for m in s["modules"]:
│ +            rows.append((s["id"], m["id"], m["title"]))
│ +    bad = []
│ +    total = 0
│ +    with sync_playwright() as pw:
│ +        browser = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
│ +        page = browser.new_page(viewport={"width": 360, "height": 780})
│ +        cur = {"errs": []}
│ +        page.on("console", lambda m: cur["errs"].append(m.text) if m.type == "error" else None)
│ +        page.on("pageerror", lambda e: cur["errs"].append("pageerror: " + str(e)))
│ +        for strand, mid, title in rows:
│ +            cur["errs"] = []
│ +            total += 1
│ +            url = f"{BASE}#/modulis/1/{strand}/{mid}"
│ +            try:
│ +                page.goto(url, wait_until="load", timeout=45000)
│ +                page.wait_for_function(
│ +                    "() => {const h=document.querySelector('#app h1');"
│ +                    " return h && h.textContent.trim().length>0;}", timeout=30000)
│ +                page.wait_for_timeout(400)
│ +                h = page.evaluate("() => document.querySelector('#app h1').textContent.trim()")
│ +                tasks = page

… PRALEISTA 13336 SIMBOLIŲ IŠ 31336 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00655/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

if mid:
│ -        tail = (f"{len(mid)} iš jų įterpti į maršruto VIDURĮ, o ne į pabaigą: "
│ -                f"{', '.join(mid)}. Tai leidžiama, bet „kitas žingsnis“ "
│ -                f"pasislinko jiems ir po jų einantiems; eilės numeriai "
│ -                f"klasės puslapyje perskaičiuojami. {tail}")
│ +        shifted = added - len(mid)
│ +        tail = (f"{len(mid)} iš jų įterpt{'as' if len(mid) == 1 else 'i'} į maršruto "
│ +                f"VIDURĮ, o ne į pabaigą: {', '.join(mid)}. Tai leidžiama, bet "
│ +                f"„kitas žingsnis“ ir eilės numeriai pasislinko jiems ir po jų "
│ +                f"einantiems moduliams"
│ +                f"{f'; gale prirašyta {shifted}' if shifted else ''}. "
│ +                f"Jau užfiksuotų ID santykinė tvarka nepasikeitė — tai "
│ +                f"patikrinta prieš įrašant.")
│ +        coverage = (f"pridėta {added} ID: {len(mid)} į vidurį, "
│ +                    f"{shifted} į pabaigą")
│ +    else:
│ +        tail = ("Jau užfiksuotų ID santykinė tvarka nepasikeitė — tai "
│ +                "patikrinta prieš įrašant.")
│ +        coverage = (f"pridėta {added} ID į pabaigą, tad jų perstatymas "
│ +                    f"anksčiau nebuvo pastebimas")
│      return (f"{head}: seka aprėpė {before} ID, o `path.json` turi {after}; "
│ -            f"pridėta {added} ID, kurių tvarka anksčiau nebuvo matuojama "
│ -            f"(jų perstatymas nebuvo pastebimas). {tail}")
│ +            f"{coverage}. {tail}")
│
│
│  def accept_order_main(grade: int, apply: bool, as_json: bool,
│ scripts/check_published.py
│ @@ -1834,24 +1834,23 @@
│      # „Perstatymas nebuvo pastebimas“ yra teisybė TIK tada, kai visi nauji ID
│      # įrašyti į pabaigą. Jei kas nors įterpta į vidurį, ankstesnis sakinys
│      # prieštarautų tam pačiam sakiniui (LL-42: vienas šaltinis, ne du).
│ +    # Skaičiai skaičiuojami, o ne rašomi ranka (LL-21).
│      if mid:
│          shifted = added - len(mid)
│ +        where = (f", {shifted} į pabaigą" if shifted else "")
│          tail = (f"{len(mid)} iš jų įterpt{'as' if len(mid) == 1 else 'i'} į maršruto "
│ -                f"VIDURĮ, o ne į pabaigą: {', '.join(mid)}. Tai leidžiama, bet "
│ -                f"„kitas žingsnis“ ir eilės numeriai pasislinko jiems ir po jų "
│ -                f"einantiems moduliams"
│ -                f"{f'; gale prirašyta {shifted}' if shifted else ''}. "
│ +                f"VIDURĮ (ne į pabaigą), tad „kitas žingsnis“ ir eilės numeriai "
│ +                f"pasislinko jiems ir po jų einantiems moduliams. "
│                  f"Jau užfiksuotų ID santykinė tvarka nepasikeitė — tai "
│                  f"patikrinta prieš įrašant.")
│ -        coverage = (f"pridėta {added} ID: {len(mid)} į vidurį, "
│ -                    f"{shifted} į pabaigą")
│ +        coverage = f"pridėta {added} ID: {len(mid)} į vidurį{where}"
│      else:
│          tail = ("Jau užfiksuotų ID santykinė tvarka nepasikeitė — tai "
│                  "patikrinta prieš įrašant.")
│          coverage = (f"pridėta {added} ID į pabaigą, tad jų perstatymas "
│                      f"anksčiau nebuvo pastebimas")
│      return (f"{head}: seka aprėpė {before} ID, o `path.json` turi {after}; "
│ -            f"{coverage}. {tail}")
│ +            f"{coverage} ({', '.join(mid) if mid else '—'}). {tail}")
│
│
│  def accept_order_main(grade: int, apply: bool, as_json: bool,
│ scripts/check_published.py
│ @@ -1837,20 +1837,23 @@
│      # Skaičiai skaičiuojami, o ne rašomi ranka (LL-21).
│      if mid:
│          shifted = added - len(mid)
│ -        where = (f", {shifted} į pabaigą" if shifted else "")
│ +        if shifted:
│ +            coverage = f"pridėta {added} ID: {len(mid)} į vidurį, {shifted} į pabaigą"
│ +        else:
│ +            coverage = f"pridėta {added} ID"
│ +        listed = f" ({', '.join(mid)})"
│          tail = (f"{len(mid)} iš jų įterpt{'as' if len(mid) == 1 else 'i'} į maršruto "
│ -                f"VIDURĮ (ne į pabaigą), tad „kitas žingsnis“ ir eilės numeriai "
│ -                f"pasislinko jiems ir po jų einantiems moduliams. "
│ +                f"VIDURĮ (ne į pabaigą){listed}, tad „kitas žingsnis“ ir eilės "
│ +                f"numeriai pasislinko jiems ir po jų einantiems moduliams. "
│                  f"Jau užfiksuotų ID santykinė tvarka nepasikeitė — tai "
│                  f"patikrinta prieš įrašant.")
│ -        coverage = f"pridėta {added} ID: {len(mid)} į vidurį{where}"
│      else:
│          tail = ("Jau užfiksuotų ID santykinė tvarka nepasikeitė — tai "
│                  "patikrinta prieš įrašant.")
│          coverage = (f"pridėta {added} ID į pabaigą, tad jų perstatymas "
│                      f"anksčiau nebuvo pastebimas")
│      return (f"{head}: seka aprėpė {before} ID, o `path.json` turi {after}; "
│ -            f"{coverage} ({', '.join(mid) if mid else '—'}). {tail}")
│ +            f"{coverage}. {tail}")
│
│
│  def accept_order_main(grade: int, apply: bool, as_json: bool,
│ scripts/check_published.py
│ @@ -1841,7 +1841,7 @@
│              coverage = f"pridėta {added} ID: {len(mid)} į vidurį, {shifted} į pabaigą"
│          else:
│              coverage = f"pridėta {added} ID"
│ -        listed = f" ({', '.join(mid)})"
│ +        listed = f" — {', '.join(mid)}"
│          tail = (f"{len(mid)} iš jų įterpt{'as' if len(mid) == 1 else 'i'} į maršruto "
│                  f"VIDURĮ (ne į pabaigą){listed}, tad „kitas žingsnis“ ir eilės "
│                  f"numeriai pasislinko jiems ir po jų einantiems moduliams. "
│ research/wiki/changelog.md
│ @@ -1,6 +1,18 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-11-30 (12:30) — Publikavimo patikra #655: repo ir gyva svetainė sutampa 103/103; rastas ir pataisytas įrankio defektas (LL-274)
│ +
│ +- **Sprendimas: `sutampa`.** `scripts/check_published.py` numatytuoju režimu → **repo 103 / paskelbta 103**, `missing_on_live 0`, `hidden_locally 0`, `not_in_path 0`, `stale 0`, `stale_unknown 0`, `stale_unmeasured 0`, `aux_stale 0`, `shell_stale 0`, `shell_unreachable 0`, `path_differs []`, `path_reordered []`, `unpushed_commits 0`, `behind_commits 0`, `vanished_ids 1` (03-sakinio-tvarka → 03-sakinio-zodziai, resolved, `alias_ok`), `live_version = repo_version = 28175a4c`, garsas 3198/3198 (baitai, vardai ir Content-Length), rėmas 3325 failai, kodo nuorodos su `?v=` 3/3, JS importai 25/25.
│ +- **HTTP:** `content/lt/grade-01/matematika/04-skaiciu-tiese.json` → **200**; `lietuviu-kalba/03-sakinio-zodziai.json` → **200**; `pasaulio-pazinimas/41-augalo-dalys.json` → **200**.
│ +- **Naujas 103-iasis modulis gyvai.** 103 eilutė klasės puslapyje (`Žingsnis n iš 103`, 1–103 be spragų ir be dublikatų, DOM tvarka monotoniška). `19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p` atsidaro 12-uoju žingsniu ir veda į `13-pasakojimo-vidurys` — tiksliai kaip `path.json`.
│ +- **Vaiko pažanga po pervadinimo (matuota gyvai, Chromium).** Į `localStorage` įrašius seną raktą `03-sakinio-tvarka` su `solved [0,1,2,3], simDone true`, atidarius seną adresą naršyklė nukreipia į `03-sakinio-zodziai`, raktas **migruoja** (liko tik naujasis, senojo nebėra), `seen` 3 → 4, `solved` ir `simDone` išlieka, mokytojo eilutė „Įveiktas šioje naršyklėje.“ Vaikas darbo nepraranda.
│ +- **Visos 103 pamokos tikrame Chromium @360.** Kiekviena atidaryta gyvai: antraštė = `title`, simuliacija įregistruota (ne „dar neįdiegta“), valdikliai yra, užduočių yra, horizontali slinktis 0, konsolės klaidų 0 — **103/103**.
│ +- **Rastas ir pataisytas defektas (LL-274).** Modulis #653 įrašytas ne į maršruto pabaigą, o **12-uoju žingsniu iš 103**, todėl 91 vėlesnio modulio eilės numeris pasikeitė. `--accept-order --apply` tą faktą matavo prieš įrašydamas, bet po įrašymo signalas išnykdavo, o pastaba `scripts/known_path_order.json` skelbė priešingai — „jų perstatymas nebuvo pastebimas“. Pataisyta: `accept_order()` perduoda `inserted_midsequence`, `_coverage_note()` turi atskirą sakinį įterpimui į vidurį (skaičiai skaičiuojami), CLI tai išveda žmogui. Tikroji pastaba pataisyta ranka; `sequence` (103 ID) ir `accepted_at` nekeisti.
│ +- **Failai:** `scripts/check_published.py`, `scripts/probe_path_order.py` (L3e, L3f → **40/40**), `scripts/known_path_order.json` (tik pastaba), `research/wiki/guidelines/pamokos.md` (LL-274), šis įrašas.
│ +- **Vartai (tikra išvestis):** `validate_content --grade 1 --strict` 0/0 rc 0 · `check_registry` index 103 / failai 103 / užduotys 458 / sim 103 / path 103, našlaičiai 0, PROBLEMŲ 0 · `check_docs_facts` 0 klaidų, 0 įspėjimų · `check_ui` 0/0 · `check_lessons` **274** · `check_agents` rc 0 · `check_published --path-order` rc 0 (103 žingsniai) · `probe_path_order` 40/40 · `probe_check_published` 15/15.
│ +- **Neliesta:** `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**`; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push`.
│
│  ## 2026-11-30 (11:45) — Modulis #653: `19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p` — neatsakomas klausimas kaip atskira būsena (LL-273)
│
Sprendimas: **sutampa**.

check_published.py (numatytasis režimas, rc 0)
  Repo:       103 moduliai
  Paskelbta:  103 moduliai (grade-01: repo 103, gyvai 103)
  Neišstumta: 0 commit'ų (`unpushed_commits 0`, `behind_commits 0`)
  missing_on_live 0 · hidden_locally 0 · not_in_path 0 · stale 0 · stale_unknown 0 · aux_stale 0
  vanished_ids 1: 03-sakinio-tvarka → 03-sakinio-zodziai (resolved, alias_ok)
  versija: live 28175a4c = repo 28175a4c · garsas 3198/3198 (baitai, vardai, Content-Length)
  kodo nuorodos su `?v=`: 3/3 · JS importai: 25/25

HTTP
  content/lt/grade-01/matematika/04-skaiciu-tiese.json            200
  content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json      200
  content/lt/grade-01/pasaulio-pazinimas/41-augalo-dalys.json     200

Matuota gyvai (Chromium, ne vien baitai)
  103/103 pamokos atsidaro @360: antraštė = title, simuliacija įregistruota, valdikliai yra, slinktis 0, konsolės klaidų 0.
  Klasės puslapis: 103 eilutės, žingsniai 1–103 be spragų ir dublikatų.
  Vaiko pažanga po pervadinimo: senas raktas `03-sakinio-tvarka` su solved+s simDone migruoja į `03-sakinio-zodziai`, senojo nelieka, `seen` 3→4, mokytojo eilutė „Įveiktas šioje naršyklėje.“

Rastas ir pataisytas defektas — mano paties įrankyje (LL-274)
  #653 modulis įrašytas ne į pabaigą, o 12-uoju žingsniu iš 103, todėl 91 vėlesnio modulio eilės numeris pasikeitė. `--accept-order --apply` tą faktą matavo prieš įrašydamas, bet po įrašymo signalas tapdavo tuščias, o pastaba `scripts/known_path_order.json` skelbė priešingai — „jų perstatymas nebuvo pastebimas“. Įrankis įrašydamas sunaikindavo vienintelę vietą, kur defektas būtų matomas.

  Pataisyta:
   - `scripts/check_published.py` — `accept_order()` matuoja `inserted_midsequence` prieš perrašant seką ir perduoda `_coverage_note()`; pastaba turi atskirą sakinį įterpimui į vidurį, skaičiai skaičiuojami; CLI išveda žmogui „Įterpta į maršruto VIDURĮ (ne į pabaigą)“. Prirašymo gale atvejis nepakito.
   - `scripts/probe_path_order.py` — L3e (įterpimas į vidurį įvardijamas, ir signalas tikrai išnyksta po įrašymo) + L3f (neigiama kontrolė: prirašymas gale nevadinamas įterpimu) → **40/40**.
   - `scripts/known_path_order.json` — tik pastaba pataisyta ranka; `sequence` (103 ID) ir `accepted_at` nekeisti.
   - `research/wiki/guidelines/pamokos.md` LL-274, `research/wiki/changelog.md` įrašas.

Vartai: validate_content --grade 1 --strict 0/0 · check_registry 103/103/458/103/103, našlaičiai 0 · check_docs_facts 0/0 · check_ui 0/0 · check_lessons 274 · check_agents rc 0 · --path-order rc 0 · probe_path_order 40/40 · probe_check_published 15/15.

Neliesta: `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**`; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push`.

Neišmatuota: CI neturi Playwright/Chrome, tad browserio patikros liko šioje mašinoje; `check_navigation` visai klasei nepaleistas.

## klaidos

```
session_id: local-7ef3dadc418e5489f955263be6ae9e670bf54479b9e44e85db2c8f7915d62969
```
