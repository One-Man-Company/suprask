# publikavimo-agentas — 2026-12-01T2302

- paleidimas: #689 (manual)
- trukmė: 1012s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/live108.py
│ @@ -0,0 +1,54 @@
│ +#!/usr/bin/env python3
│ +"""Gyvos svetainės patikra: visi moduliai @360 px."""
│ +import json, pathlib, sys, time
│ +from playwright.sync_api import sync_playwright
│ +
│ +ROOT = pathlib.Path("/home/zoltanas/workspace/suprask")
│ +BASE = "https://one-man-company.github.io/suprask/"
│ +idx = json.load(open(ROOT / "content/lt/grade-01/index.json"))
│ +mods = [(s.get("id"), m) for s in idx["strands"] for m in s["modules"]]
│ +print("modulių:", len(mods), flush=True)
│ +
│ +fails = []
│ +with sync_playwright() as pw:
│ +    b = pw.chromium.launch()
│ +    ctx = b.new_context(viewport={"width": 360, "height": 720})
│ +    page = ctx.new_page()
│ +    for i, (sid, m) in enumerate(mods, 1):
│ +        errs = []
│ +        page.on("console", lambda msg: errs.append(("console", msg.text)) if msg.type == "error" else None)
│ +        page.on("pageerror", lambda e: errs.append(("pageerror", str(e))))
│ +        url = f"{BASE}#/modulis/1/{sid}/{m['id']}"
│ +        page.goto(url, wait_until="load")
│ +        try:
│ +            page.wait_for_selector("[data-task]", timeout=8000)
│ +        except Exception as e:
│ +            fails.append((m["id"], "no [data-task]", str(e)[:80]))
│ +            page.remove_listener if False else None
│ +            continue
│ +        h1 = page.inner_text("h1")
│ +        err_box = page.query_selector(".error-box")
│ +        notimpl = page.inner_text("body").find("dar neįdiegta")
│ +        tasks = len(page.query_selector_all("[data-task]"))
│ +        over = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
│ +        if h1.strip() != m["title"].strip():
│ +            fails.append((m["id"], "title", f"{h1.strip()!r} != {m['title']!r}"))
│ +        if err_box:
│ +            fails.append((m["id"], ".error-box", err_box.inner_text()[:80]))
│ +        if notimpl >= 0:
│ +            fails.append((m["id"], "sim not mounted", ""))
│ +        if tasks < 1:
│ +            fails.append((m["id"], "no tasks", ""))
│ +        if over > 0:
│ +            fails.append((m["id"], "overflow", str(over)))
│ +        if errs:
│ +            fails.append((m["id"], "console", str(errs[:2])[:160]))
│ +        page.remove_listener("console", page.listeners("console")[0]) if False else None
│ +        if i % 20 == 0:
│ +            print(f"  ...{i}/{len(mods)}", flush=True)
│ +    b.close()
│ +
│ +print("kliūtys:", len(fails))
│ +for f in fails:
│ +    print("  ", f)
│ +sys.exit(1 if fails else 0)
│ /home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/live108.py
│ @@ -11,7 +11,7 @@
│
│  fails = []
│  with sync_playwright() as pw:
│ -    b = pw.chromium.launch()
│ +    b = pw.chromium.launch(executable_path="/home/zoltanas/.local/bin/google-chrome")
│      ctx = b.new_context(viewport={"width": 360, "height": 720})
│      page = ctx.new_page()
│      for i, (sid, m) in enumerate(mods, 1):
│ profiles/deepseek41flash/cache/scratch/one.py
│ @@ -0,0 +1,22 @@
│ +import json, pathlib, sys
│ +from playwright.sync_api import sync_playwright
│ +ROOT = pathlib.Path("/home/zoltanas/workspace/suprask")
│ +BASE = "https://one-man-company.github.io/suprask/"
│ +idx = json.load(open(ROOT / "content/lt/grade-01/index.json"))
│ +mods = [(s.get("id"), m) for s in idx["strands"] for m in s["modules"]]
│ +target = sys.argv[1]
│ +sid = [s for s, m in mods if m["id"] == target][0]
│ +with sync_playwright() as pw:
│ +    b = pw.chromium.launch(executable_path="/home/zoltanas/.local/bin/google-chrome")
│ +    ctx = b.new_context(viewport={"width": 360, "height": 720})
│ +    page = ctx.new_page()
│ +    bad = []
│ +    page.on("response", lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None)
│ +    page.on("console", lambda m: bad.append(("console", m.type, m.text[:120])) if m.type == "error" else None)
│ +    page.on("pageerror", lambda e: bad.append(("pageerror", str(e)[:200])))
│ +    page.goto(f"{BASE}#/modulis/1/{sid}/{target}", wait_until="load")
│ +    page.wait_for_selector("[data-task]", timeout=8000)
│ +    page.wait_for_timeout(1500)
│ +    print("h1:", page.inner_text("h1"))
│ +    print("bad:", bad)
│ +    b.close()
│ research/wiki/changelog.md
│ @@ -1,6 +1,19 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-01 (23:20) — Publikavimo patikra #689: sutampa 108/108 · visi 108 moduliai atsidaro gyvai @360 (problemų 0)
│ +
│ +- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` → Repozitorija **108** / Paskelbta **108** (`grade-01: repo 108, gyvai 108`), `verdict ok True`, `reasons []`, `unpushed_commits 0`, `behind_commits 0`, `deploy_pending false`, `live_version = repo_version = c23c8942`, deploy pasivijo per **21 s**. Seka **108/108** (`path_order_steps 108`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`, užfiksuota 2026-12-01T22:42:43+02:00). Garsas **3366/3366** baitais, **3366/3366** dydžiais (`Content-Length`) ir **3366/3366** vardais (`audio_name.unverified []`, `absent []`). Rėmas **3498** publikuojami failai, `coverage.unmeasured []`, `not_published []`. Svetainės kodas 19 failų, kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, `shell_version_values` — **viena** reikšmė (svetainė nemišri). `sim_reachability_checked true`, `sim_unreachable []`; `task_identity_checked true`, `task_identity_changed []`.
│ +- **Pervadinimo žyma — matuota, ne paliudyta.** `vanished_ids` (1): `grade-01 03-sakinio-tvarka → 03-sakinio-zodziai`, o migracija **įvykdyta** — `probe_pervadinimo_zema.py` vykdo tikrą `progress.js` su tikru indeksu: **10/10, problemos 0** (P1–P8 + dvi neigiamos kontrolės). Tai tas pats kelias, kurį #685 pavertė matavimu; šiandien jis grįžo žalias.
│ +- **HTTP (realios užklausos gyvame adrese, 3 + kontrolė):** `content/lt/grade-01/technologijos/16-brezinys-sako-ka-padaryti.json` → **200** · `content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json` → **200** · `content/lt/grade-01/index.json` → **200** · kontrolė `content/lt/grade-01/matematika/99-nera.json` → **404**. Atskirai: adresas `muzika/08-takta-sudaro-kirtis.json`, kuris #685 ataskaitoje buvo **404 kontrolė**, dabar atsako **200** — tai tas pats įrodymas iš kitos pusės: #688 modulis tikrai pasiekė svetainę.
│ +- **Naujas matavimas, kurio `check_published.py` nedaro: ar puslapis atsidaro.** Baitų lygybė sako, kad svetainė turi tą patį failą, bet ne kad vaikas pamato modulį. `python3 scripts/check_view.py --viewports small --json` prieš **gyvą** svetainę (numatytasis `--base`), visi atrasti maršrutai: **108 patikrinta, `problems 0`, `notes 0`**, `sim_font_problems 0` (32 pastabos apie sim teksto dydį — ne klaidos), `svg_fit_problems 0`, `svg_fit_unmeasured 0`. Tai pirmas kartas, kai gyvai @360 išmatuoti **visi 108**, įskaitant du naujausius (`daile/05-rasta-kuria-zingsnis`, `muzika/08-takta-sudaro-kirtis`) — #682 matavo 105.
│ +- **Trumpalaikis 503 — ne defektas, bet verta užrašyti.** Greitas nuoseklus 108 puslapių ėjimas davė vieną `503` viename modulyje (`05-lopsine-marsas-sokis`); pakartotina atskira to paties modulio apkrova — **0 klaidų, 0 atsakymų ≥ 400**. Tai GitHub Pages dažnio riba, o ne repo bėda; `check_view` bėgimas po jo buvo švarus. Ateities bėgimui: vienas 503 masinio ėjimo metu neturi būti skelbiamas regresija be pakartotinės atskiros apkrovos.
│ +- **Kiti vartai (tikra išvestis).** `validate_content.py` — **0 klaidų, 0 įspėjimų** · `check_registry --grade 1` — index **108** / failai 108 / užduotys **482** (optional 108) / sim 108 / path 108 / našlaičiai **0** / PROBLEMŲ **0** · `check_task_identity` — **108 moduliai · 482 užduotys · PROBLEMŲ 0** · `check_audio` — **1683 tekstai, 3366 įrašai, 3366/3366 mp3** · `check_lessons` — **298** · zondai `probe_check_published` **15/15**, `probe_publish_sets` **63/63**, `probe_published_history` **11/11**, `probe_pervadinimo_zema` **10/10**.
│ +- **Viena pastaba apie provenanciją, ne defektas.** `scripts/known_path_order.json` `note` neturi paleidimo numerio (`accepted_at` 22:42:43). Šaltinis nustatytas iš git, ne iš atminties: failą paskutinį kartą keitė commit `c23c894` („[kurejas] #688“), tad įrašas yra **#688** darbo, ne šio bėgimo. Įrašo neperrašiau — numerio įrašymas ranka būtų teiginys apie tai, kas įvyko, kurio negaliu įrodyti `git diff`'u; užrašau tai, ką galima perskaityti.
│ +- **Failai:** šis įrašas (`research/wiki/changelog.md`). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `agents/proposals/**`, `.github/workflows/**` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas). Modulių **108**, užduočių **482**, simuliacijų **108**, garso **3366/3366**.
│ +- **Atviri pasiūlymai, kurių šis vaidmuo neliečia:** #78275 (482 užduotys netaria garso), #78274 (`optional` užduotis privaloma ir nepažymėta), #78273 (16-brėžinio mokytojo blokas prieštarauja savo `sources`), #77989 (200 % tekste du technologijų moduliai slenka), #77706 (animacija praryja paspaudimą `pasaulyje`), #69708/#69706 (struktūra/kritika), #60488/#60487 (dokumentas/garso generavimas). Nė vienas neturi tikslo šio vaidmens srityje (`scripts/check_published.py`, `content/lt/grade-01/path.json`, `scripts/known_path_order.json`).
│ +
│
│  ## 2026-12-01 (20:20) — Publikavimo patikra #685: sutampa 106/106 · teiginys „žyma perkeliama“ tapo matavimu (LL-295)
│
**Sprendimas: `sutampa`** (repo 108 / paskelbta 108). Pakeistas vienas failas — `research/wiki/changelog.md` (įrašas #689).

`check_published.py` (tikra išvestis):
- Repozitorija **108** moduliai, Paskelbta **108** (`grade-01: repo 108, gyvai 108`), `verdict ok True`, `reasons []`
- neišstumta (`unpushed_commits`) **0**, atsilikimas (`behind_commits`) **0**, `deploy_pending false`, versija `c23c8942` abiejose pusėse, deploy pasivijo per 21 s
- seka **108/108** nepajudėta (`path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`)
- garsas **3366/3366** baitais, dydžiais ir vardais; rėmas **3498** failai, `unmeasured []`; `?v=` **3/3**; JS importai **25/25**; viena versijos reikšmė (svetainė nemišri)
- pervadinimas `03-sakinio-tvarka → 03-sakinio-zodziai`: migracija **įvykdyta** (zondas 10/10)

HTTP (gyvas adresas):
- `.../technologijos/16-brezinys-sako-ka-padaryti.json` → **200**
- `.../lietuviu-kalba/03-sakinio-zodziai.json` → **200**
- `.../grade-01/index.json` → **200**
- kontrolė `.../matematika/99-nera.json` → **404**
- papildomai: buvusi #685 kontrolė `muzika/08-takta-sudaro-kirtis.json` dabar **200** — #688 modulis tikrai pasiekė svetainę

Naujas matavimas šiame bėgime: `check_view.py --viewports small --json` prieš **gyvą** svetainę — **108 patikrinta, problems 0, notes 0** (sim teksto pastabų 32, klaidų 0; SVG kerpamų 0). Tai pirmas kartas, kai gyvai @360 išmatuoti visi 108, įskaitant du naujausius.

Kiti vartai: `validate_content` 0/0 · `check_registry` 108/108/482/108/108, našlaičiai 0, PROBLEMŲ 0 · `check_task_identity` 108/482/0 · `check_audio` 1683 tekstai, 3366/3366 · `check_lessons` 298 · `check_docs_facts` 0/0 · zondai 15/15, 63/63, 11/11, 10/10.

Vienas pastebėjimas, ne defektas: greitas 108 puslapių ėjimas davė vieną trumpalaikį `503` (`05-lopsine-marsas-sokis`); pakartotinė atskira apkrova — 0 klaidų, 0 atsakymų ≥ 400 (GitHub Pages dažnio riba, #50319 šeima).

Neliesta: `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `agents/proposals/**`, `.github/workflows/**`. Joks ID nepernumeruotas, nieko nešalinta, jokio `git push`.

Ataskaitoje nėra `ĮGYVENDINTA:` eilutės — nė vienas eilės pasiūlymas (#78275, #78274, #78273, #77989, #77706, #69708, #69706, #60488, #60487) neturi tikslo publikavimo vaidmens srityje.

## klaidos

```
session_id: local-8f5ea074d49268b269c767e606a8f8eba3ac6d0728ac5347ec6b73a4f035f8d3
```
