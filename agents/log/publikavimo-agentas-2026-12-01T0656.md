# publikavimo-agentas — 2026-12-01T0656

- paleidimas: #670 (manual)
- trukmė: 3078s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/check_registry.py
│ @@ -31,6 +31,23 @@
│  # „neregistruotas“ signalą (paleidimas #309).
│  KEY_FULL = re.compile(r'^\s{2}"([a-z0-9-]+)":', re.M)
│  KEY_SHORT = re.compile(r'^\s{2}([a-z][a-z0-9-]*),\s*$', re.M)
│ +
│ +
│ +def sim_keys_by_file() -> dict[str, set[str]]:
│ +    """`{failo vardas: SIMS raktai tame faile}` — vienas šaltinis abiem vartams.
│ +
│ +    Atskira nuo `sim_keys()`, nes publikavimo vartams reikia **kur** raktas
│ +    gyvena: `check_registry.py` klausia „ar toks raktas apskritai yra“, o
│ +    `check_published.sim_reachability()` — „ar naršyklė tą failą įkelia“.
│ +    Dvi raktų formos (įprastas ir trumpasis) aprašytos prie `KEY_FULL`.
│ +    """
│ +    out: dict[str, set[str]] = {}
│ +    for path in sorted(SIMS_DIR.glob("*.js")):
│ +        src = path.read_text(encoding="utf-8")
│ +        keys = set(KEY_FULL.findall(src)) | set(KEY_SHORT.findall(src))
│ +        if keys:
│ +            out[path.name] = keys
│ +    return out
│
│
│  def sim_keys() -> set[str]:
│ scripts/check_published.py
│ @@ -3003,6 +3003,104 @@
│              continue
│          out.append({"grade": grade, "id": path.stem,
│                      "file": str(path.relative_to(CONTENT))})
│ +    return out
│ +
│ +
│ +def sim_reachability(grade: int) -> dict:
│ +    """Ar kiekviena modulio simuliacija **pasiekiama naršyklėje**, o ne tik diske.
│ +
│ +    Kodėl šis vartas egzistuoja (LL-286). `validate_content.py` ir
│ +    `check_registry.py` renka `SIMS` raktus `assets/js/sims/*.js` failuose ir
│ +    lygina su `index.json` `sim` — bet **failo buvimas direktorijoje** dar
│ +    nereiškia, kad jis įkeliamas. `registry.js` turi du sąrašus: `import * as
│ +    <vardas> from "./sims/<failas>.js"` ir
│ +    `Object.assign({}, <vardas>.SIMS, …)`. Failas, kurio nėra pirmame
│ +    sąraše, niekada neįkeliamas, tad `getSim()` grąžina `undefined`, o
│ +    `app.js:600` vaikui parodo „Simuliacija „X“ dar neįdiegta.“
│ +
│ +    Matuota 2026-12-01 laikinoje repo kopijoje: naujas modulis su simuliacija
│ +    `assets/js/sims/nauja-sritis.js` (failas egzistuoja, `SIMS` raktas
│ +    egzistuoja, bet į `registry.js` neįtrauktas) davė
│ +    `validate_content --grade 1 --strict` **0 klaidų, 0 įspėjimų**,
│ +    `check_registry` **PROBLEMŲ: 0**, `check_refs` **rc 0** (tik įspėjimas),
│ +    o Chromium @390 modulio puslapyje — „Simuliacija „zondo-sim“ dar
│ +    neįdiegta.“ Antra pusė ta pati: failas įtrauktas į `import`, bet
│ +    praleistas `Object.assign` faile yra toks pats.
│ +
│ +    Grąžina `{"sim_unreachable": [...], "sim_reachability_checked": bool,
│ +    "sim_reachability_note": str}`. `checked=False`, kai `registry.js`
│ +    neperskaitytas arba jame nerasta nė viena importo/assign pora — kitaip
│ +    „0 problemų“ būtų teiginys apie failą, kurio nematėme (LL-37).
│ +    """
│ +    out: dict = {"sim_unreachable": [], "sim_reachability_checked": False,
│ +                 "sim_reachability_note": ""}
│ +    try:
│ +        registry = (ROOT / "assets" / "js" / "registry.js").read_text(encoding="utf-8")
│ +    except OSError as exc:
│ +        out["sim_reachability_note"] = (f"assets/js/registry.js neperskaitytas "
│ +                                        f"({type(exc).__name__})")
│ +        return out
│ +    # `import * as vardas from "./sims/failas.js"` — tik ši forma įkelia
│ +    # simuliacijų modulį. Importas be `* as` (pvz. `import "./sims/x.js"`)
│ +    # turi šalutinį poveikį, bet `SIMS` eksporto į `Object.assign` neįneša,
│ +    # tad skaitomas tik tas variantas, kuris duoda vardą.
│ +    imported: dict[str, str] = {}
│ +    for name, file in re.findall(
│ +            r'import\s+\*\s+as\s+(\w+)\s+from\s+["\']\./sims/([\w.-]+)\.js["\']', registry):
│ +        imported[name] = f"{file}.js"
│ +    merged_match = re.search(r"Object\.assign\(\s*\{\}\s*,(.*?)\)\s*;", registry, re.S)
│ +    merged = set(re.findall(r"(\w+)\.SIMS", merged_match.group(1))) if merged_match else set()
│ +    if not imported or not merged:
│ +        out["sim_reachability_note"] = (
│ +            "registry.js neturi importų/`Object.assign` poros — pasiekiamumo "
│ +            "patikra neatlikta")
│ +        return out
│ +    out["sim_reachability_checked"] = True
│ +
│ +    gu = grade_dir(grade)
│ +    try:
│ +        data = json.loads((CONTENT / gu / "index.json").read_text(encoding="utf-8"))
│ +    except (OSError, json.JSONDecodeError) as exc:
│ +        out["sim_reachability_checked"] = False
│ +        out["sim_reachability_note"] = (f"{gu}/index.json neperskaitytas "
│ +                                        f"({type(exc).__name__})")
│ +        return out
│ +
│ +    # Kuris failas deklaruoja kurį raktą — raktų formos imamos iš
│ +    # `check_registry.py`, kad abu vartai nematuotų skirtingos formų aibės
│ +    # (LL-38: dvi tos pačios taisyklės kopijos išsiskiria tyliai).
│ +    import check_registry as cr  # noqa: PLC0415 — vienas raktų formų šaltinis
│ +    owner: dict[str, str] = {}
│ +    sims_dir = ROOT / "assets" / "js" / "sims"
│ +    if sims_dir.is_dir():
│ +        for path in sorted(sims_dir.glob("*.js")):
│ +            src = path.read_text(encoding="utf-8")
│ +            for key in set(cr.KEY_FULL.findall(src)) | set(cr.KEY_SHORT.findall(src)):
│ +                owner.setdefault(key, path.name)
│ +
│ … omitted 26 diff line(s) across 1 additional file(s)/section(s)
│ scripts/check_published.py
│ @@ -3292,6 +3292,11 @@
│      out["aux_stale"] = aux_stale
│      out["aux_absent"] = aux_absent
│      out["aux_gone"] = aux_gone
│ +    # Ar simuliacijos failai įkeliami naršyklėje (LL-286). Vietinė patikra,
│ +    # tad atliekama ir tada, kai gyvo indekso nepavyko perskaityti: tai faktas
│ +    # apie repo, ne apie tinklą.
│ +    if files:
│ +        out.update(sim_reachability(grade))
│      return out
│
│
│ scripts/check_published.py
│ @@ -3539,6 +3539,15 @@
│          "aux_stale": aux_stale,
│          "aux_absent": aux_absent,
│          "aux_gone": aux_gone,
│ +        # Ar simuliacijos failas,

… PRALEISTA 32619 SIMBOLIŲ IŠ 50619 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00670/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

ort` → kerta `02-beta` su „neįtrauktas į registry.js importus“; S4 **neigiama kontrolė** importas be `Object.assign` → kerta su „nėra `Object.assign` sąraše“; S5 raktas, kurio nė viename faile nėra, čia nekartojamas (LL-129); S6 `registry.js` nėra → `checked=False` (ne „0 problemų“); S7 trys `verdict()` atvejai: su defektu → ne ok ir įvardija `beta-sim`, be defekto → ok, su `checked=False` → ne ok; S8 abu vartai naudoja tą pačią raktų formų aibę iš `check_registry`; S10 fixtūra be sim + be `registry.js` → `checked=True`, 0 klaidų; S9 po zondo `ROOT` atkurtas. Tikras defektas (ne fixtūra) patikrintas laikinoje `rsync` repo kopijoje: seni vartai davė 0 klaidų / PROBLEMŲ 0 / rc 0 ir „dar neįdiegta“ naršyklėje, o naujasis — `SIMULIACIJA NEPASIEKIAMA NARŠYKLĖJE (1): grade-01 99-zondo-modulis → „zondo-sim“` ir rc 1.
│ +- **Patikra:** `python3 scripts/probe_sim_reachability.py` → **16/16**, be tinklo, < 1 s, todėl CI ciklas `for f in scripts/probe_*.py` jį paleidžia be workflow pakeitimo. S1 tikras repo (103 moduliai, 0 nepasiekiamų, `checked=True`); S2 sveikas laikinas repo (0 problemų — vartas nekerta teisingo darbo); S3 **neigiama kontrolė** failas be `import` → kerta `02-beta` su „neįtrauktas į registry.js importus“; S4 **neigiama kontrolė** importas be `Object.assign` → kerta su „nėra `Object.assign` sąraše“; S5 raktas, kurio nė viename faile nėra, čia nekartojamas (LL-129); S6 `registry.js` nėra → `checked=False` (ne „0 problemų“); S7 trys `verdict()` atvejai: su defektu → ne ok ir įvardija `beta-sim`, be defekto → ok, su `checked=False` → ne ok; S10 fixtūra be sim + be `registry.js` → `checked=True`, 0 klaidų; **S11 CI vartas `check_registry.main()` su defektu → rc 1** ir įvardija `beta.js` (`check_published.py` CI nepaleidžiamas, tad vartas, gyvenantis tik jame, kūrėjo PR nepraleistų); **S12 tas pats CI vartas su tikru repo → rc 0**; S8 abu vartai naudoja tą pačią raktų formų aibę; S9 po zondo `ROOT` atkurtas. Tikras defektas (ne fixtūra) patikrintas laikinoje `rsync` repo kopijoje: seni vartai davė 0 klaidų / PROBLEMŲ 0 / rc 0 ir „dar neįdiegta“ naršyklėje, o naujasis — `SIMULIACIJA NEPASIEKIAMA NARŠYKLĖJE (1): grade-01 99-zondo-modulis → „zondo-sim“` ir rc 1.
│ research/wiki/changelog.md
│ @@ -1,6 +1,19 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-01 (07:50) — #670: simuliacija, kuri yra faile, bet niekada neįkeliama (LL-286)
│ +
│ +- **Sprendimas: `sutampa`.** `check_published.py` → Repozitorija **103** / Paskelbta **103** (grade-01: repo 103, gyvai 103); `unpushed_commits 0`, `behind_commits 0`, `deploy_pending false`, `live_version = repo_version = 2dedfacc`; garsas **3198/3198** (baitai, vardai, Content-Length); rėmas **3325** publikuojami failai, `unmeasured 0`; svetainės kodas **19** failų, `shell_version_values ["2dedfacc"]`; kodo nuorodos su `?v=` **3/3**, JS importai **25/25**; `sim_unreachable []`, `sim_reachability_checked true`; `vanished_ids 1` (`03-sakinio-tvarka` → `03-sakinio-zodziai`, `resolved`, `alias_ok`); verdict ok true, rc 0.
│ +- **HTTP (gyva svetainė):** `content/lt/grade-01/matematika/04-skaiciu-tiese.json` **200** · `content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json` **200** · `content/lt/grade-01/pasaulio-pazinimas/16-vandens-busenos.json` **200** · neigiama kontrolė `content/lt/grade-01/matematika/99-nera.json` **404**.
│ +- **Išmatuotas defektas, kurio nematė nė vienas vartas (LL-286).** Laikinoje `rsync` repo kopijoje sukūriau modulį, kurio `sim.component` = `zondo-sim`, ir simuliacijos failą `assets/js/sims/nauja-sritis.js` su `export const SIMS = { "zondo-sim": … }` — bet failo **neįtraukiau** į `assets/js/registry.js`. Rezultatas: `validate_content --grade 1 --strict` → **0 klaidų** („✔ Turinys atitinka standartą“), `check_registry --grade 1` → **PROBLEMŲ: 0** (ir „SIMS raktai kode: 135“ — raktas rastas), `check_refs` → **rc 0** (tik įspėjimas „1 JS failų nepasiekia jokia nuoroda“), o Chromium @390 tame modulio puslapyje vaikas pamatė **„Simuliacija „zondo-sim“ dar neįdiegta.“** — be mokymosi vietos, be valdiklių. Reiškia: 103 moduliai galėjo turėti tuščią simuliacijos vietą, ir visi vartai liktų žali.
│ +- **Priežastis — trys vartai matavo ne tą aibę.** `validate_content.registered_sims()` ir `check_registry.sim_keys()` renka `SIMS` raktus **iš `sims/*.js` failų diske**, tad raktas „egzistuoja“ nepriklausomai nuo įkėlimo. `registry.js` turi **du** sąrašus — `import * as <vardas> from "./sims/<failas>.js"` ir `Object.assign({}, <vardas>.SIMS, …)` — ir nė vieno iš jų nelygino nė vienas vartas. `check_refs.reachable_js()` importų grafą skaičiuoja, bet pasiekiamumą praneša **įspėjimu**, o rc lieka 0.
│ +- **Taisymas — vienas šaltinis, trys žingsniai.** `check_registry.sim_reachability()` (nauja) tikrina grandinę iki `getSim()`: kuriame faile gyvena raktas → ar failas yra `import * as` → ar jo vardas yra `Object.assign`. Jis įtrauktas į **CI vartą** `check_registry.py` (rc 1, pranešimas įvardija failą), o `check_published.sim_reachability()` naudoja **tą patį** šaltinį modulio lygmenyje, tad du vartai negali išsiskirti (LL-38). Tuščia fixtūra (nė vienas modulis neturi `sim`) yra „įvykdyta tuščiai“, o ne klaida — kitaip visi zondai su minimaliomis fixtūromis taptų raudoni ir mokytų apeiti vartus.
│ +- **Įrodyta, ne docstringu.** `python3 scripts/probe_sim_reachability.py` → **16/16**, be tinklo, < 1 s, įsijungia į CI ciklą `probe_*.py` be workflow pakeitimo: S3/S4 **neigiamos kontrolės** (failas be `import`; importas be `Object.assign`) → kerta `02-beta`; S11 **CI vartas `check_registry.main()` su defektu → rc 1** ir įvardija `beta.js`; S12 tas pats vartas su tikru repo → rc 0; S6 `registry.js` nėra → `checked=False`, ne „0 problemų“; S10 tuščia fixtūra → `checked=True` be klaidų; S7 trys `verdict()` atvejai. Du zondai (`probe_publish_sets.py` 63/63, `probe_lost_grades.py` 12/12) pagavo, kad pirmoji varto versija buvo per griežta — tai ištaisyta ir įtraukta kaip S10.
│ +- **Tikras defektas, ne fixtūra.** Laikinoje kopijoje seni vartai: 0 klaidų / PROBLEMŲ 0 / rc 0 ir „dar neįdiegta“ naršyklėje; naujasis: `SIMULIACIJA NEPASIEKIAMA NARŠYKLĖJE (1): grade-01 99-zondo-modulis → „zondo-sim“` ir rc 1.
│ +- **Nauja pamoka LL-286** — simuliacijos failas, kuris yra, bet niekada neįkeliamas. `check_lessons` 285 → **286**.
│ +- **Vartai (tikra išvestis):** `validate_content --grade 1 --strict` **0 klaidų, 0 įspėjimų** rc 0 · `check_registry` 103/458/103/103, našlaičiai 0, **PROBLEMŲ 0** rc 0 · `check_refs` 27 nuorodos, visos gyvos rc 0 · `check_language --grade 1 --strict` 103 moduliai, 0 klaidų rc 0 · `check_audio` 1599 tekstų, **3198/3198** rc 0 · `check_art` rc 0 · `check_ui` 0/0 rc 0 · `check_docs_facts` 0/0 · `check_lessons` **286** · `curriculum_backlog --check` 47 pozicijos, 0 be modulio · `check_published --path-order` 103 žingsniai nepajudėta · `--scope` rėmas vientisas · visi `scripts/probe_*.py` **rc 0** (naujas `probe_sim_reachability` 16/16).
│ +- **Failai:** `scripts/check_registry.py` (`sim_keys_by_file()`, `sim_reachability()`, CI vartas), `scripts/check_published.py` (modulio lygmens vartas, `verdict()` priežastis, pranešimas, JSON raktai), `scripts/probe_sim_reachability.py` (naujas), `research/wiki/guidelines/pamokos.md` (LL-286), šis įrašas. `content/**`, `assets/**`, `docs/**`, `AGENTS.md` — **neliesti**; modulių 103, garso 3198/3198, naujų tekstų nėra, tad `generate_audio` nereikėjo; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-01 (06:40) — #669: paslėptas mygtukas tikrai pasislepia (LL-285, #69172)
│
│ scripts/check_registry.py
│ @@ -274,7 +274,13 @@
│          total_problems += len(reach["unimported"]) + len(reach["unmerged"])
│
│      if args.json:
│ -        print(json.dumps({"sim_keys": len(keys), "grades": reports}, ensure_ascii=False, indent=1))
│ +        # `sim_reachability` įtraukiama į JSON: be jos skaitytojas (dashboard)
│ +        # gautų rc 1 be priežasties — būsena turi keliauti su duomenimis
│ +        # (LL-10, tas pats argumentas kaip `check_published.verdict()`).
│ +        print(json.dumps({"sim_keys": len(keys), "grades": reports,
│ +                          "sim_reachability": reach,
│ +                          "problems": total_problems},
│ +                         ensure_ascii=False, indent=1))
│      else:
│          print(f"SIMS raktai kode: {len(keys)}")
│          for r in reports:
Sprendimas: **sutampa**, be publikavimo defektų — bet su ištaisytu vartu, kuris iki šiol nematė tikro defekto.

check_published.py (repo / paskelbta / neišstumta)
```
Repozitorija 103 / Paskelbta 103 (grade-01: repo 103, gyvai 103)
neišstumta 0 · behind 0 · deploy_pending false
live_version = repo_version = 2dedfacc
garsas 3198/3198 (baitai, vardai, Content-Length)
rėmas 3325 publikuojami failai, unmeasured 0 · kodas 19 failų
kodo nuorodos su ?v= 3/3 · JS importai 25/25
sim_unreachable [] · sim_reachability_checked true
verdict ok, rc 0
```

HTTP (gyva svetainė)
```
04-skaiciu-tiese.json              200
03-sakinio-zodziai.json            200
16-vandens-busenos.json            200
99-nera.json (neigiama kontrolė)   404
```

Sprendimas: **sutampa** dėl turinio — ir **ištaisyta** dėl vartų.

Ką radau ir sutaisiau (LL-286)

Radau ne publikavimo defektą, o aklą zoną pačiuose vartuose. Laikinoje `rsync` repo kopijoje sukūriau modulį, kurio `sim.component` = `zondo-sim`, o simuliacijos failas egzistavo su `SIMS` raktu — bet neįtrauktas į `registry.js`. Rezultatas:

```
validate_content --grade 1 --strict   0 klaidų      ✔ Turinys atitinka standartą
check_registry --grade 1              PROBLEMŲ: 0    (raktas rastas: 135)
check_refs                            rc 0           (tik įspėjimas)
Chromium @390, modulio puslapis       „Simuliacija „zondo-sim“ dar neįdiegta.“
```

Trys vartai matavo „ar raktas yra `sims/*.js` faile diske“, o ne „ar `getSim()` jį grąžins“. `registry.js` turi du sąrašus — `import * as …` ir `Object.assign(…, .SIMS)` — ir nė vieno nelygino nė vienas vartas. 103 moduliai galėjo turėti tuščią mokymosi vietą, ir visi vartai liktų žali.

Taisymas: `check_registry.sim_reachability()` (vienas šaltinis, trys žingsniai iki `getSim()`) įtrauktas į **CI vartą** `check_registry.py` (rc 1, įvardija failą) ir į `check_published.verdict()`. Tuščia fixtūra = „įvykdyta tuščiai“, ne klaida — kitaip zondai su minimaliomis fixtūromis taptų raudoni ir mokytų apeiti vartus.

Įrodyta: `probe_sim_reachability.py` **16/16** — S3/S4 neigiamos kontrolės (failas be `import`; importas be `Object.assign`), S11 CI vartas su defektu → rc 1, S12 tas pats su tikru repo → rc 0, S6 `registry.js` nėra → `checked=False`, S7 trys `verdict()` atvejai. Du esami zondai (`probe_publish_sets` 63/63, `probe_lost_grades` 12/12) pagavo, kad pirmoji versija buvo per griežta — ištaisyta ir įtraukta kaip S10.

Vartai: `validate_content --grade 1 --strict` 0/0 · `check_registry` 103/458/103/103, PROBLEMŲ 0 · `check_refs` 27 nuorodos gyvos · `check_language --strict` 0 · `check_audio` 3198/3198 · `check_art`, `check_ui`, `check_docs_facts` 0/0 · `check_lessons` 286 · `curriculum_backlog --check` 0 be modulio · `--path-order` 103 žingsniai nepajudėta · `--scope` vientisas · visi `probe_*.py` rc 0.

Failai (darbinėje kopijoje, be `git push`)
```
scripts/check_registry.py             sim_keys_by_file(), sim_reachability(), CI vartas
scripts/check_published.py            modulio lygmens vartas, verdict() priežastis, pranešimas
scripts/probe_sim_reachability.py     naujas zondas 16/16
research/wiki/guidelines/pamokos.md   LL-286
research/wiki/changelog.md            #670 įrašas su skaičiais
```

Neliesta: `content/**`, `assets/**`, `docs/**`, `AGENTS.md`. Modulių 103, garso 3198/3198, joks ID nepernumeruotas, nieko nešalinta. Ataskaitoje nėra `ĮGYVENDINTA:` eilutės — nė vienas eilės pasiūlymas (#69708, #69706, #60488, #60487, #56655, #55248, #52529, #49670) neturi tikslo mano srityje.

## klaidos

```
session_id: local-62a6b216c52fe8bb2ca7b1bac2f79736ce6428293ded28a02f678a187c335194
```
