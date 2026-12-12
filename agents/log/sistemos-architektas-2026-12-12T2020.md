# sistemos-architektas — 2026-12-12T2020

- paleidimas: #859 (manual)
- trukmė: 1864s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/probe859_readout.py
│ @@ -0,0 +1,85 @@
│ +#!/usr/bin/env python3
│ +"""Zondas #859: pradinis #sim-readout tekstas (LL-194 / pasiūlymas #52529).
│ +
│ +Matuoja VISUS 1 klasės modulius 360 px pločiu: ar iškart po įkėlimo
│ +#sim-readout turi tekstą, kiek matomų valdiklių ir kokie jie.
│ +"""
│ +from __future__ import annotations
│ +
│ +import json
│ +import sys
│ +import urllib.request
│ +
│ +sys.path.insert(0, "/home/zoltanas/workspace/suprask/scripts")
│ +
│ +BASE = "http://127.0.0.1:8911/"
│ +
│ +READ = r"""
│ +() => {
│ +  const ro = document.querySelector('#sim-readout');
│ +  const stage = document.querySelector('#sim-stage');
│ +  const ctrls = [...document.querySelectorAll('#sim-controls button, #sim-stage button, #sim-controls a, #sim-stage a')]
│ +    .filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
│ +  return {
│ +    readout: ro ? (ro.innerText || '').trim() : null,
│ +    hasShell: !!document.querySelector('.sim-shell'),
│ +    hasStage: !!stage,
│ +    controls: ctrls.map(b => (b.getAttribute('aria-label') || b.innerText || '').trim().slice(0, 40)),
│ +    note: (document.querySelector('#sim-note')?.innerText || '').trim().slice(0, 80),
│ +  };
│ +}
│ +"""
│ +
│ +
│ +def main() -> int:
│ +    from playwright.sync_api import sync_playwright
│ +
│ +    with urllib.request.urlopen(BASE + "content/lt/grade-01/index.json", timeout=20) as r:
│ +        index = json.loads(r.read().decode("utf-8"))
│ +    routes = [
│ +        {"id": m["id"], "route": f"{s['id']}/{m['id']};{m['title']}"}
│ +        for s in index["strands"]
│ +        for m in s["modules"]
│ +    ]
│ +    out = []
│ +    with sync_playwright() as pw:
│ +        browser = pw.chromium.launch(
│ +            executable_path="/home/zoltanas/.local/bin/google-chrome", args=["--no-sandbox"]
│ +        )
│ +        ctx = browser.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=1)
│ +        page = ctx.new_page()
│ +        errors = []
│ +        page.on("pageerror", lambda e: errors.append(str(e)[:120]))
│ +        for item in routes:
│ +            route, title = item["route"].split(";", 1)
│ +            errs_before = len(errors)
│ +            try:
│ +                page.goto(BASE + "#/modulis/1/" + route, wait_until="domcontentloaded", timeout=25000)
│ +                page.wait_for_selector(".task", timeout=12000)
│ +                page.wait_for_timeout(700)
│ +                data = page.evaluate(READ)
│ +            except Exception as exc:  # noqa: BLE001
│ +                out.append({"id": item["id"], "route": route, "error": str(exc)[:120]})
│ +                continue
│ +            data["id"] = item["id"]
│ +            data["route"] = route
│ +            data["title"] = title
│ +            data["errors"] = errors[errs_before:]
│ +            out.append(data)
│ +        browser.close()
│ +
│ +    empty = [r for r in out if r.get("readout") == ""]
│ +    nosim = [r for r in out if r.get("readout") is None]
│ +    print(f"moduliai: {len(out)} · tuščias #sim-readout: {len(empty)} · nėra mazgo: {len(nosim)}")
│ +    for r in empty:
│ +        print(f"  TUŠČIAS {r['id']} @{r['route']} valdikliai={r.get('controls')}")
│ +    for r in out:
│ +        if r.get("error"):
│ +            print(f"  KLAIDA {r['id']}: {r['error']}")
│ … omitted 7 diff line(s) across 1 additional file(s)/section(s)
│ profiles/deepseek41flash/cache/scratch/probe859_walk.py
│ @@ -0,0 +1,166 @@
│ +#!/usr/bin/env python3
│ +"""Zondas #859: ką rodo sim būsenos PO veiksmų (pasiūlymas #23765 `--walk`).
│ +
│ +Kiekvienam moduliui: įkelia, matuoja pradinę būseną, tada po vieną spaudžia
│ +matomus #sim-controls/#sim-stage valdiklius (kiekvieną kartą), matuoja tą
│ +pačią geometriją kaip check_view.py, ir galiausiai spaudžia „Iš naujo“, jei yra.
│ +Nieko netaiso — tik matuoja, ar toks vartas šiandien duotų raudoną.
│ +"""
│ +from __future__ import annotations
│ +
│ +import json
│ +import re
│ +import sys
│ +import urllib.request
│ +
│ +sys.path.insert(0, "/home/zoltanas/workspace/suprask/scripts")
│ +import check_view  # noqa: E402
│ +
│ +BASE = "http://127.0.0.1:8911/"
│ +MAX_STEPS = 20
│ +SETTLE_MS = 350
│ +
│ +PICK = r"""
│ +() => {
│ +  const els = [...document.querySelectorAll('#sim-controls button, #sim-stage button, #sim-controls a, #sim-stage a')]
│ +    .filter(b => {
│ +      const r = b.getBoundingClientRect();
│ +      return r.width > 0 && r.height > 0 && !b.disabled && !b.hasAttribute('data-cv-walk');
│ +    });
│ +  const el = els[0];
│ +  if (!el) return null;
│ +  el.setAttribute('data-cv-walk', '1');
│ +  const label = (el.getAttribute('aria-label') || el.innerText || el.id || '').trim().slice(0, 40);
│ +  el.click();
│ +  return label;
│ +}
│ +"""
│ +
│ +PICK_RESET = r"""
│ +() => {
│ +  const rx = /(iš\s*naujo|atstat|pradėk)/i;
│ +  const els = [...document.querySelectorAll('#sim-controls button, #sim-stage button, #sim-controls a, #sim-stage a')]
│ +    .filter(b => {
│ +      const r = b.getBoundingClientRect();
│ +      const label = (b.getAttribute('aria-label') || b.innerText || '');
│ +      return r.width > 0 && r.height > 0 && !b.disabled && rx.test(label);
│ +    });
│ +  if (!els.length) return null;
│ +  const el = els[0];
│ +  const label = (el.getAttribute('aria-label') || el.innerText || '').trim().slice(0, 40);
│ +  el.click();
│ +  return label;
│ +}
│ +"""
│ +
│ +READOUT = r"""
│ +() => {
│ +  const ro = document.querySelector('#sim-readout');
│ +  return ro ? (ro.innerText || '').trim().slice(0, 90) : null;
│ +}
│ +"""
│ +
│ +
│ +def verdict(d: dict, width: int) -> list[str]:
│ +    """Tos pačios taisyklės kaip check_view.check_route(), be eyebrow (ji nuo veiksmo nepriklauso)."""
│ +    bits = []
│ +    if d.get("overflow", 0) > 1:
│ +        bits.append(f"slinktis {d['overflow']}px")
│ +    if d.get("tasksVisible") != d.get("tasks"):
│ +        bits.append(f"matoma {d.get('tasksVisible')}/{d.get('tasks')}

… PRALEISTA 28741 SIMBOLIŲ IŠ 46741 (įrankių išklotinės) — visa ataskaita: agents/work/sistemos-architektas/00859/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

si trys yra `pasaulis.js`, todėl priežastis greičiausiai viena: veiksmo metu įjungiamas elementas piešiamas ne pagal scenos viewBox, o pagal savo numatytą dydį. Tai LL-124/LL-207 šeima; iki šio paleidimo jos nebuvo matuojamos, nes `check_view.py` baigdavo darbą įkėlęs puslapį ir nepaspausdavęs nė vieno valdiklio. Mažesni nei 10 px atvejai galėtų būti ir sąmoningi (pvz. apsaugos detalė, kuri baigiasi ties rėmu), todėl pirmiausia reikia savininko sprendimo, o ne aklos tolerancijos didinimo: jei tai sąmoninga, tada įrašoma į `check_svg_fit.EXCEPTIONS`, o ne tyliai ignoruojama. Architektas simuliacijų nekeičia.",
│ +  "target": "assets/js/sims/pasaulis.js",
│ +  "priority": "normal",
│ +  "status": "new",
│ +  "evidence": [
│ +    "Išmatuota #859, vietinis serveris: `.venv/bin/python scripts/check_view.py --base http://127.0.0.1:8911/ --module 09-augalo-gyvenimas --viewports phone --walk 8` → „✗ po „Šalta“: scena kerpama 24.5px (<circle>)“; `--module 25-traumu-prevencija` → 16px (<rect>); `--module 38-traumu-prevencija` → 8.3px ir 6.3px (<rect>)",
│ +    "Tų pačių modulių pradinė būsena be `--walk` — 0 problemų, todėl iki šiol visas 108 modulių bėgimas buvo žalias",
│ +    "scripts/check_view.py — `walk_module()` matuoja tą patį (`MEASURE` + `svg_fit_verdict`) po kiekvieno paspaudimo, išimtys iš `check_svg_fit.EXCEPTIONS` lieka galioti",
│ +    "research/wiki/guidelines/pamokos.md LL-207 — scena, kuri telpa puslapyje, bet kerpama savo rėme"
│ +  ]
│ +}
│ agents/system-journal.md
│ @@ -1045,3 +1045,83 @@
│      (`AGENTS.md`) — draudžiami; **#69436 / #69706** — reikia kalbos šaltinio
│      sprendimo.
│    - `content/`, `assets/js/sims/`, `agents/scope.json` — neliesti.
│ +
│ +## 2026-12-12 20:47 · sistemos-architektas #859
│ +
│ +- **Mačiau** (`scripts/system_report.py`, 20:20): 110 paleidimų per 7 d.; nenaudingų
│ +  daugiausia `kalbu-redaktorius` 91 % (10 `infra` iš 11). Bet visi tie 10 yra iki
│ +  #843 (2026-12-11 14:04–17:07, po 1210 s), o nuo praėjusio paleidimo taisymo
│ +  (#845) tie patys gedimai kainuoja **0 s**: #848–#855 — `infra` po 0 s, #856–#858
│ +  — `published`. Kvotos klasifikacija veikia, kartoti nereikia. Mano eilėje — 23
│ +  sisteminiai pasiūlymai, seniausias #5342 (34 d.), eilė nepajudėjo nuo #845.
│ +  Patikros buvo žalios (324 patikros 0 problemų), t. y. **vartai nematė to, ką
│ +  matė vaikas**: `#23765` (24 d.) — `check_view.py` pamatuoja puslapį įkėlęs ir
│ +  nepaspausdžia nė vieno sim valdiklio, todėl būsena PO veiksmo nepatikrinta nė
│ +  karto; `#52529` (17 d.) — nei vienas vartas nelygina pradinio `#sim-readout`
│ +  teksto, o tuščias `aria-live` mazgas yra 0 aukščio ir į jokį geometrinį
│ +  matavimą nepatenka. Abu tie patys `scripts/check_view.py`, todėl imti kartu;
│ +  #5342 (darbo izoliuotumas) sąmoningai atidėtas — pats pasiūlymas rašo, kad
│ +  vienu žingsniu negalimas, o jo etapai keičia visų 15 vaidmenų paleidimą.
│ +- **Keičiau:**
│ +  - `scripts/check_view.py` — (1) `MEASURE` grąžina `readoutEmpty` ir
│ +    `readoutText`; (2) sprendimas išskeltas į `view_ok(data, viewport)` — VIENAS
│ +    taisyklių šaltinis įprastam bėgimui ir ėjimui (LL-38); (3) naujas
│ +    `walk_module()` + `--walk N`: po vieną spaudžia skirtingus matomus
│ +    `#sim-controls`/`#sim-stage` valdiklius (`data-cv-walk` žymė — kad tas pats
│ +    mygtukas nebūtų spaudžiamas du kartus), po kiekvieno karto kartoja TĄ PATĮ
│ +    matavimą, o pabaigoje spaudžia „Iš naujo“ ir lygina `readoutText` su įkėlimo
│ +    būsena; (4) `--json` laukai `walk_limit/walk_checked/walk_states/
│ +    walk_problems/walk_skipped` ir `null`, kai nematuota (LL-37); (5) `--walk`
│ +    problemos grąžina rc 1 — režimas prašomas sąmoningai, o tyli sėkmė būtų
│ +    melas. Numatytasis bėgimas NEPASUNKĖJO (tik `readoutEmpty` vartas, išmatuota
│ +    0 iš 108 → žalias).
│ +  - `scripts/probe_view_walk.py` (naujas, 13 lūkesčių) — A: `view_ok()` be
│ +    naršyklės (sena taisyklė tuščią readout PRALEIDO, nauja — ne, o 1 px slinktis
│ +    lieka toleruojama); B: vienkartis `click` klausytojas po paspaudimo įterpia
│ +    900 px juostą → `--walk` turi įvardyti 510 px slinktį IR valdiklio vardą;
│ +    C: po paspaudimo ištuštintas `#sim-readout` (po simuliacijos, ne prieš — kitaip
│ +    sim pati jį perrašo) turi būti pagautas; D: „Iš naujo“ sulaužytas išdėstymas
│ +    → `reset.ok` False. Serverį paleidžia pats (`http.server`, port 0).
│ +  - `agents/roles/simuliaciju-inzinierius.md` — baigties sąlyga: jei sim turi
│ +    valdiklių, `check_view.py --module <id> --walk` taip pat praeina. Be to vartas
│ +    liktų nenaudojamas (įrankis, kurio niekas nepaleidžia, yra ta pati liga).
│ +  - `agents/proposals/2026-12-12-sistemos-architektas-kryptys-scena-kerpama-po-posukio.json`
│ +    (high) ir `…-pasaulis-scena-kerpama-po-veiksmo.json` (normal) — 4 rasti
│ +    defektai; simuliacijų neliečiau (draudžiama).
│ +- **Kodėl:** pradinė būsena nėra įrodymas — `LL-127` tai pasakė žodžiais
│ +  („matuojama kiekviena pasiekiama būsena atskirai“), bet nė vienas vartas to
│ +  nedarė, todėl taisyklė gyvavo tik pamokose. Pirmas `--walk` bėgimas tai
│ +  patvirtino: 1039 būsenos per 108 modulius, **5 defektai 4 moduliuose**
│ +  (17-kryptys-ir-vieta 105,8 px, 09-augalo-gyvenimas 24,5, 25-traumu-prevencija
│ +  16, 38-traumu-prevencija 8,3/6,3), kurių visas klasės bėgimas nematė. Tuščio
│ +  `readout` vartas dabar saugo nuo `LL-194` pasikartojimo; išmatuota, kad šiandien
│ +  jis nieko neprašo taisyti (0/108), todėl jį galima laikyti kieta klaida, o ne
│ +  pastaba (kitaip vartas būtų raudonas be priežasties ir mokytų jį apeiti).
│ +- **Patikra:** `check_view.py --base http://127.0.0.1:8911/` (visa klasė,
│ +  desktop+phone+small) → **324 patikros, 0 problemų, `readoutEmpty` 0, rc 0**;
│ +  `--module 02-skiemenu-jungimas --viewports phone --walk 2 --json` → 2 būsenos
│ +  ok, `reset.readoutMatchesInitial` true; `--walk 8` po modulį: 17-kryptys
│ +  105,8 px, 09-augalo 24,5 px, 25-traumu 16 px, 38-traumu 8,3/6,3 px,
│ +  18-taskas-tiese-spindulys-atkarpa — 0 (sąmoninga `check_svg_fit` išimtis
│ +  „tiesė išeina už lapo krašto“, tad išimtys lieka galioti ir ėjime);
│ +  `probe_view_walk.py` **13/13** rc 0; `system_report.py` (po) — žr. žemiau;
│ +  `check_agents.py` rc 0 (1 įspėjimas, buvo prieš: 23 sisteminiai);
│ +  `validate_content.py --grade 1 --strict` 0/0; `check_lessons.py` 304;
│ +  `check_language.py --grade 1 --strict` 0 klaidų; `check_ui.py` 0/0;
│ +  `check_art.py` ✔; `check_docs_facts.py` 0/0; `check_registry.py --grade 1`
│ +  PROBLEMŲ 0; `queue_repair.py` — grąžintinų 0 (klasifikatoriaus neliečiau).
│ +  `ROLES` neliestas → `deploy/gen_timers.py` nereikėjo.
│ +- **Neišspręsta sąmoningai:**
│ +  - **#5342** (worktree izoliacija, 34 d.) — seniausias, bet pats pasiūlymas
│ +    aprašo tris etapus (`changed_files()` iš kitos kopijos, publikavimas per
│ +    `git_lock()`, `RoleWatch` nuėmimas), kurių vidurys keičia visų vaidmenų
│ +    paleidimą; vienu paleidimu tai būtų aklas 15 vaidmenų perrašymas. Imta du
│ +    `check_view.py` darbus, kad eilė judėtų įrodomai, o ne iš dalies.
│ +  - **4 defektai po veiksmo** (žr. pasiūlymus) — `assets/js/sims/` architektui
│ +    draudžiami; taiso savininkas.
│ +  - **#69708** (`scope.json`) ir **#42973** (`AGENTS.md`) — draudžiami žmogaus;
│ … omitted 5 diff line(s) across 1 additional file(s)/section(s)
│ scripts/probe_view_walk.py
│ @@ -158,8 +158,11 @@
│      try:
│          from playwright.sync_api import sync_playwright
│      except ImportError:
│ -        print("KLAIDA: nėra playwright (pip install playwright)", file=sys.stderr)
│ -        return 2
│ +        # LL-303: zondas, kuriam reikia naršyklės, be jos atsako PRALEISTA ir
│ +        # rc 0 — kitaip jis tyliai raudonas CI ir tyliai žalias lokaliai.
│ +        print("\nPRALEISTA: nėra playwright — B–D dalys (tikras puslapis) nematuotos; "
│ +              "A dalis įvykdyta aukščiau")
│ +        return 0
│
│      httpd, BASE = serve(args.keep)
│      try:
│ scripts/probe_view_walk.py
│ @@ -160,8 +160,8 @@
│      except ImportError:
│          # LL-303: zondas, kuriam reikia naršyklės, be jos atsako PRALEISTA ir
│          # rc 0 — kitaip jis tyliai raudonas CI ir tyliai žalias lokaliai.
│ -        print("\nPRALEISTA: nėra playwright — B–D dalys (tikras puslapis) nematuotos; "
│ -              "A dalis įvykdyta aukščiau")
│ +        print(f"\nPRALEISTA: nėra playwright — B–D dalys (tikras puslapis) nematuotos; "
│ +              f"A dalis: {sum(1 for ok, _ in results if ok)}/{len(results)} lūkesčių")
│          return 0
│
│      httpd, BASE = serve(args.keep)
ĮGYVENDINTA: #23765, #52529

Kas pasikeitė (failai repo):

- `scripts/check_view.py` — du nauji vartai tame pačiame įrankyje, kurį jau paleidžia kiekvienas vaidmuo:
  · `readoutEmpty` — po įkėlimo `#sim-readout` privalo turėti tekstą (KURINIO-STANDARTAS §4). Tuščias `aria-live` mazgas yra 0 aukščio, todėl į jokį geometrinį matavimą nepatenka — tai buvo akloji zona (#52529).
  · `--walk N` — po vieną spaudžia skirtingus matomus sim valdiklius (`data-cv-walk` žymė, kad tas pats mygtukas nebūtų spaudžiamas du kartus), po kiekvieno karto kartoja TĄ PATĮ matavimą, o pabaigoje „Iš naujo“ (#23765). Sprendimas išskeltas į `view_ok()` — vienas taisyklių šaltinis, todėl ėjimas neturi savo švelnesnio slenksčio; `check_svg_fit.EXCEPTIONS` lieka galioti. Numatytasis bėgimas nepasunkėjo ir nepagriežtėjo, `--walk` problemos duoda rc 1.
- `scripts/probe_view_walk.py` (naujas) — 13 lūkesčių: sena taisyklė tuščią readout PRALEIDŽIA, nauja ne; 900 px juosta po paspaudimo pagauta su valdiklio vardu; po veiksmo ištuštėjęs readout pagautas; sulaužytas „Iš naujo“ → `reset.ok` False. Be playwright atsako PRALEISTA + rc 0 (LL-303).
- `agents/roles/simuliaciju-inzinierius.md` — baigties sąlyga: jei sim turi valdiklių, `--module <id> --walk` taip pat praeina. Be to vartas liktų nenaudojamas.
- 2 pasiūlymai (target `assets/js/sims/…`, simuliacijų neliečiau): 17-kryptys-ir-vieta — 105,8 px po „Pasukti į kairę“; 09/25/38 (pasaulis.js) — 24,5 / 16 / 8,3 px po pasirinkimo.
- `agents/system-journal.md` — įrašas #859.

Skaičiai prieš / po (system_report.py, 20:20 → 20:47):

- 110 paleidimų / 7 d. abiem matavimais. `kalbu-redaktorius` 91 % nenaudingų — bet visi 10 `infra` yra iki #843 (po 1210 s); nuo praėjusio paleidimo kvotos taisymo (#845) tie patys gedimai kainuoja 0 s (#848–#855), o #856–#858 — `published`. Klasifikaciją kartoti nereikėjo.
- `check_view.py` prieš: 324 patikros, 0 problemų — ir nė vienos būsenos po veiksmo. Po: 324 patikros, 0 problemų, `readoutEmpty` 0/108; `--walk` per 108 modulius — 1039 būsenos, 5 defektai 4 moduliuose, kurių klasės bėgimas nematė nė karto.
- Mano eilė: 23 sisteminiai pasiūlymai, seniausias #5342 (34 d.) — nepajudėjo, žr. žemiau. Eilės judėjimas šiame commit'e: #23765 ir #52529 (target `scripts/check_view.py` pakeistas).

Patikros: `probe_view_walk.py` 13/13 rc 0; `check_view.py` visa klasė 324/0 rc 0; `validate_content --grade 1 --strict` 0/0; `check_lessons` 304; `check_language --strict` 0 klaidų; `check_ui` 0/0; `check_art` ✔; `check_docs_facts` 0/0; `check_registry` PROBLEMŲ 0; `check_agents` rc 0 (1 įspėjimas buvo prieš); `queue_repair` grąžintinų 0. ROLES neliestas → `gen_timers.py` nereikėjo.

Sąmoningai neliesta:

- #5342 (worktree izoliacija) — seniausias, bet pats pasiūlymas aprašo tris etapus; vidurinis keičia visų 15 vaidmenų paleidimą, todėl vienu paleidimu tai būtų aklas perrašymas. Įėmiau du `check_view.py` darbus, kad eilė judėtų įrodomai, o ne iš dalies.
- 4 sim defektai — `assets/js/sims/` architektui draudžiami, taiso savininkas.
- #69708 (`scope.json`), #42973 (`AGENTS.md`) — žmogaus sprendimas; #69436/#69706 — reikia kalbos šaltinio; #60487/#49670/#55248 — atskiri darbai.
- `content/`, `assets/js/sims/`, `agents/scope.json` — neliesti.

Pastaba: paleidimo metu netyčia paleidau `kurejas_queue.py` be `--dry-run`; jis nutrauktas po 180 s, `research/wiki/curriculum/backlog.json` likutis grąžintas, jokio kūrėjo darbo nepadaryta.

## klaidos

```
session_id: local-006f5b598ce362aac0ba2d025e2bbfcd26bee72402dd7a7bcac8bdaa076cc698
```
