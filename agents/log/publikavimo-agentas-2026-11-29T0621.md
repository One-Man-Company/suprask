# publikavimo-agentas — 2026-11-29T0621

- paleidimas: #622 (manual)
- trukmė: 1835s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/check_published.py
│ @@ -728,6 +728,14 @@
│  # matuojama tik vieno commit'o atžvilgiu — t. y. viena diena, o ne sutartis.
│  PATH_ORDER = pathlib.Path(os.environ.get("SUPRASK_PATH_ORDER")
│                            or (ROOT / "scripts" / "known_path_order.json"))
│ +# Paleidimų bazė (`agents/run.py` → `agents/db.py`). Skaitoma TIK tam, kad
│ +# `--accept-order --apply` pastaba turėtų paleidimo numerį be žmogaus
│ +# atminties (LL-236): kiekvienas agentas dirba **savo** paleidime, o šis
│ +# įrašas tame pačiame `runs.db` yra `status='running'`. Zondai nukreipia į
│ +# `None` arba į laikiną failą, kad rezultatas nepriklausytų nuo to, ar
│ +# šiuo metu tikrai kas nors veikia.
│ +RUN_DB = pathlib.Path(os.environ.get("SUPRASK_RUN_DB")
│ +                      or (ROOT / "agents" / "runs.db"))
│  # Viršutinė riba, kiek `index.json` revizijų dar skaitoma. Tai **išteklių**
│  # apsauga (kad vienas bėgimas nepradėtų trinti dešimčių tūkstančių blob'ų), o
│  # ne matavimo riba: viršijus ją patikra grąžinama kaip **neįvykusi**
│ scripts/check_published.py
│ @@ -1722,6 +1722,42 @@
│                            encoding="utf-8")
│      out["applied"] = True
│      return out
│ +
│ +
│ +def current_run_id() -> int | None:
│ +    """Paleidimo numeris, kuriame šis procesas dirba — arba `None`.
│ +
│ +    Kodėl reikia (LL-236, LL-254). Iki šio pakeitimo `--run-id` pagalba
│ +    skelbė „paduoda `agents/run.py`“, bet `run.py` jo NIEKADA nepaduoda
│ +    (`grep -- '--run-id' agents/run.py` → nieko). Pasekmė: kiekvienas
│ +    agento bėgimas rašydavo pastabą **be numerio**, nors numeris buvo
│ +    žinomas — 2026-11-29 paleidimas #616 užfiksavo 93 žingsnius, o
│ +    `accepted_at` 01:29:59 patenka į #616 langą (00:44:37–01:51:43).
│ +    Proza buvo teisinga („be numerio rašoma data“), bet teiginys apie
│ +    šaltinį — ne, ir būtent tas teiginys žmogui sakė „numerį turi įrankis“.
│ +
│ +    Numeris imamas iš `runs.db` (`status='running'`) — tai tas pats
│ +    šaltinis, kurį `agents/run.py` pats įrašo. Sąmoningai NESPĖJAMA:
│ +    jei veikiančių eilučių yra 0 (rankinis bėgimas) arba daugiau nei 1
│ +    (pvz. lygiagretus paleidimas), grąžinama `None` ir pastaba rašoma
│ +    be numerio. Vienas `running` įrašas nėra „tikėtina, kad tas“ — jis
│ +    yra vienintelis įrašas, kuris gali būti šis procesas, o `--run-id`
│ +    visada turi pirmenybę.
│ +    """
│ +    if not RUN_DB.is_file():
│ +        return None
│ +    try:
│ +        conn = sqlite3.connect(f"file:{RUN_DB}?mode=ro", uri=True, timeout=10)
│ +        try:
│ +            rows = conn.execute(
│ +                "SELECT id FROM runs WHERE status='running' ORDER BY id DESC"
│ +            ).fetchall()
│ +        finally:
│ +            conn.close()
│ +    except sqlite3.Error:  # DB užrakinta/neperskaitoma — ne spėliojame
│ +        return None
│ +    ids = [int(r[0]) for r in rows if r and r[0] is not None]
│ +    return ids[0] if len(ids) == 1 else None
│
│
│  def _coverage_note(before: int, after: int, added: int,
│ scripts/check_published.py
│ @@ -608,6 +608,7 @@
│  import os
│  import pathlib
│  import re
│ +import sqlite3
│  import subprocess
│  import sys
│  import time
│ scripts/check_published.py
│ @@ -3673,7 +3673,9 @@
│                           "`scripts/known_path_order.json`")
│      ap.add_argument("--run-id", type=int, default=0,
│                      help="paleidimo numeris, įrašomas į sekos failo pastabą "
│ -                         "(paduoda agents/run.py; be jo rašoma data be numerio)")
│ +                         "(be jo numeris imamas iš `agents/runs.db` "
│ +                         "`status='running'` įrašo; jei jo nėra arba jų "
│ +                         "keli — rašoma data be numerio)")
│      ap.add_argument("--audio-full", action="store_true",
│                      help="tikrinti visus garso įrašus (tai yra ir numatytasis režimas)")
│      ap.add_argument("--audio-sample", type=int, default=0,
│ scripts/check_published.py
│ @@ -3691,7 +3691,7 @@
│          return path_order_main(args.grade, args.json)
│      if args.accept_order:
│          return accept_order_main(args.grade, args.apply, args.json,
│ -                                 args.run_id or None)
│ +                                 args.run_id or current_run_id())
│      if args.scope:
│          return scope_main(args.json)
│
│ scripts/probe_path_order.py
│ @@ -378,6 +378,64 @@
│                and f"seka aprėpė {len(base8[:6])}" in note_no_run,
│                f"note={note_no_run[:90]!r}")
│
│ +        #    L3d — paleidimo numerio ŠALTINIS (LL-254). L3a įrodo, kad
│ +        #    perduotas numeris įrašomas; neįrodo, kad jį kas nors perduoda.
│ +        #    Iki šio pakeitimo `--run-id` pagalba skelbė „paduoda
│ +        #    agents/run.py“, o `run.py` jo niekada nepaduodavo: kiekviena
│ +        #    agento pastaba likdavo be numerio, nors numeris buvo žinomas
│ +        #    (`runs.db`, status='running'). Zondas kalba su TIKRA sqlite
│ +        #    baze laikname kataloge — tikrina, ką `current_run_id()` grąžina,
│ +        #    o ne ką ji galėtų grąžinti.
│ +        real_run_db = cp.RUN_DB
│ +        db_path = tmp / "runs.db"
│ +        try:
│ +            def write_runs(statuses: list[str]) -> None:
│ +                db_path.unlink(missing_ok=True)
│ +                conn = sqlite3.connect(db_path)
│ +                conn.execute("CREATE TABLE runs (id INTEGER PRIMARY KEY "
│ +                             "AUTOINCREMENT, role TEXT NOT NULL, "
│ +                             "trigger TEXT NOT NULL DEFAULT 'manual', "
│ +                             "status TEXT NOT NULL DEFAULT 'running', "
│ +                             "started TEXT NOT NULL)")
│ +                for st in statuses:
│ +                    conn.execute("INSERT INTO runs (role, status, started) "
│ +                                 "VALUES ('zondas', ?, '2026-11-29T00:00:00')", (st,))
│ +                conn.commit()
│ +                conn.close()
│ +
│ +            cp.RUN_DB

… PRALEISTA 8887 SIMBOLIŲ IŠ 26887 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00622/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

taisytas, kad nebesakytų netiesos apie šaltinį.
│ +- **`scripts/known_path_order.json`** — #616 pastaba papildyta numeriu `#616` (įrodymas: `accepted_at` 01:29:59 patenka į #616 langą 00:44:37–01:51:43, o commit `48ef5db` yra #616). Seka nekeista — 93/93, `--path-order` rc 0.
│ +- **`guidelines/pamokos.md`** — LL-254 „Pagalba, kuri nurodo šaltinį, o tas šaltinis parametro niekada nepaduoda“.
│ +- **Poveikis platformai:** modulių, simuliacijų, užduočių ir garso skaičiai nekinta (93 / 93 / 414 / 2 878) — keitėsi tik įrankio provenencija ir jos zondas. Patikra: `validate_content.py --grade 1 --strict` 0/0 · `check_docs_facts.py` 0 klaidų · `check_registry.py` PROBLEMŲ 0 · `check_language.py --grade 1 --strict` 0/0 · `check_refs.py` 26/26 · `check_ui.py` 0/0 · `check_lessons.py` 254 įrašai · `probe_path_order.py` **37/37** (su `HEAD` kodu — 27/37, krenta 5 L3d) · `probe_publish_sets.py` 63/63 · `probe_check_published.py` 15/15 · `probe_published_history.py` 11/11 · `probe_shell_version.py` 25/25 · `probe_root_pages.py` 14/14.
│
│  ## 2026-11-29 — Tikrinimas #621: du vartai, kurie buvo žali prie išmatuoto defekto (pasiūlymai #52082, #48400)
│
│ research/wiki/changelog.md
│ @@ -5,7 +5,7 @@
│  ## 2026-11-29 — Publikavimo patikra #622: repo **93 / paskelbta 93**, o provenencijos numerį įrankis galėjo žinoti, bet niekada nepaklausė
│
│  - **Būsena (`python3 scripts/check_published.py`, rc 0).** „Repozitorija: 93 moduliai / Klasės: grade-01 / Paskelbta: 93 moduliai · grade-01: repo 93, gyvai 93“. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `missing_in_repo`, `live_missing`, `stale`, `stale_unknown` — visi tušti; `vanished_ids` 1 ir tai **priimtas** pervadinimas (`03-sakinio-tvarka → 03-sakinio-zodziai`, `alias_ok: true`, `index.json` turi `renamed_from`, `progress.js` migruoja). Garsas 2 878/2 878 pasiekiami, dydžiai 2 878/2 878 = `Content-Length`, vardo maišas = baitai IR tekstas. Svetainės kodas 19 failų, visi baitais lygūs; **kodo nuorodos su `?v=`: 3/3**, `shell_version_values` vienas (`b412fb73`), `deploy_pending: false`. Seka 93/93; neįstumtų commit'ų 0, atsilikusių 0. `coverage`: publikuojama 2 995, neišmatuota 0. Rėmas 2 995 failai — sutampa su disku (patikrinta abiem kryptimis: diske 2 993 + 2 šaknies puslapiai = 2 995, `AGENTS.md` po `assets/`/`content/` nėra).
│ -- **Officia nustatyta nepriklausomai, ne iš įrankio sakinio:** visi 93 modulių failai iš `index.json` atsakė **200**; `index.json` ir `path.json` baitais lygūs repo; 9 failai iš paskutinių kūrėjo commit'ų (`#613–#620`) lygūs baitais; visi 24 gyvi JS importai turi `?v=`; `path.json` (93) ir `index.json` (93) aibių skirtumas tuščias, dublikatų nėra; kiekvieno modulio `sim` atsiranda registre (`SIMS`, 173 raktai) — neregistruotų 0. Pervadinimo maršrutas gyvas: `check_route_alias.py` → „Kas? Ką veikia?“ (`#/modulis/1/lietuviu-kalba/03-sakinio-zodziai`). Chromium (390 ir 1440 px) gyvame adresе: 0 `pageerror`, horizontali slinktis 0, modulio puslapis atsidaro; gilus 404 (`…/99-nera.json`) rodo stilingą lietuvišką puslapį, 0 `pageerror`.
│ +- **Papildomai nustatyta nepriklausomai, ne iš įrankio sakinio:** visi 93 modulių failai iš `index.json` atsakė **200**; `index.json` ir `path.json` baitais lygūs repo; 9 failai iš paskutinių kūrėjo commit'ų (`#613–#620`) lygūs baitais; visi 24 gyvi JS importai turi `?v=`; `path.json` (93) ir `index.json` (93) aibių skirtumas tuščias, dublikatų nėra; kiekvieno modulio `sim` atsiranda registre (`SIMS`, 173 raktai) — neregistruotų 0. Pervadinimo maršrutas gyvas: `check_route_alias.py` → „Kas? Ką veikia?“ (`#/modulis/1/lietuviu-kalba/03-sakinio-zodziai`). Chromium (390 ir 1440 px) gyvame adresе: 0 `pageerror`, horizontali slinktis 0, modulio puslapis atsidaro; gilus 404 (`…/99-nera.json`) rodo stilingą lietuvišką puslapį, 0 `pageerror`.
│  - **`scripts/check_published.py`** — defektas mano paties įrankyje (LL-254). `--run-id` pagalba skelbė „paduoda `agents/run.py`“, o `grep -rn -- '--run-id' agents/run.py` duoda **nieko**: kelias `args.run_id or None` visada buvo `None`. Todėl #616 pastaba į `known_path_order.json` įrašyta **be numerio**, nors numeris buvo žinomas (`agents/runs.db`, `status='running'`). Dabar `current_run_id()` skaito tą pačią bazę (read-only `uri`, `sqlite3.Error` → `None`), o `--run-id` lieka pirmenybe: vienas `running` → jo numeris; nė vieno arba **keli** → `None` ir data be numerio (nespėliojama). Pagalbos tekstas pataisytas, kad nebesakytų netiesos apie šaltinį.
│  - **`scripts/known_path_order.json`** — #616 pastaba papildyta numeriu `#616` (įrodymas: `accepted_at` 01:29:59 patenka į #616 langą 00:44:37–01:51:43, o commit `48ef5db` yra #616). Seka nekeista — 93/93, `--path-order` rc 0.
│  - **`guidelines/pamokos.md`** — LL-254 „Pagalba, kuri nurodo šaltinį, o tas šaltinis parametro niekada nepaduoda“.
│ research/wiki/changelog.md
│ @@ -6,7 +6,7 @@
│
│  - **Būsena (`python3 scripts/check_published.py`, rc 0).** „Repozitorija: 93 moduliai / Klasės: grade-01 / Paskelbta: 93 moduliai · grade-01: repo 93, gyvai 93“. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `missing_in_repo`, `live_missing`, `stale`, `stale_unknown` — visi tušti; `vanished_ids` 1 ir tai **priimtas** pervadinimas (`03-sakinio-tvarka → 03-sakinio-zodziai`, `alias_ok: true`, `index.json` turi `renamed_from`, `progress.js` migruoja). Garsas 2 878/2 878 pasiekiami, dydžiai 2 878/2 878 = `Content-Length`, vardo maišas = baitai IR tekstas. Svetainės kodas 19 failų, visi baitais lygūs; **kodo nuorodos su `?v=`: 3/3**, `shell_version_values` vienas (`b412fb73`), `deploy_pending: false`. Seka 93/93; neįstumtų commit'ų 0, atsilikusių 0. `coverage`: publikuojama 2 995, neišmatuota 0. Rėmas 2 995 failai — sutampa su disku (patikrinta abiem kryptimis: diske 2 993 + 2 šaknies puslapiai = 2 995, `AGENTS.md` po `assets/`/`content/` nėra).
│  - **Papildomai nustatyta nepriklausomai, ne iš įrankio sakinio:** visi 93 modulių failai iš `index.json` atsakė **200**; `index.json` ir `path.json` baitais lygūs repo; 9 failai iš paskutinių kūrėjo commit'ų (`#613–#620`) lygūs baitais; visi 24 gyvi JS importai turi `?v=`; `path.json` (93) ir `index.json` (93) aibių skirtumas tuščias, dublikatų nėra; kiekvieno modulio `sim` atsiranda registre (`SIMS`, 173 raktai) — neregistruotų 0. Pervadinimo maršrutas gyvas: `check_route_alias.py` → „Kas? Ką veikia?“ (`#/modulis/1/lietuviu-kalba/03-sakinio-zodziai`). Chromium (390 ir 1440 px) gyvame adresе: 0 `pageerror`, horizontali slinktis 0, modulio puslapis atsidaro; gilus 404 (`…/99-nera.json`) rodo stilingą lietuvišką puslapį, 0 `pageerror`.
│ -- **`scripts/check_published.py`** — defektas mano paties įrankyje (LL-254). `--run-id` pagalba skelbė „paduoda `agents/run.py`“, o `grep -rn -- '--run-id' agents/run.py` duoda **nieko**: kelias `args.run_id or None` visada buvo `None`. Todėl #616 pastaba į `known_path_order.json` įrašyta **be numerio**, nors numeris buvo žinomas (`agents/runs.db`, `status='running'`). Dabar `current_run_id()` skaito tą pačią bazę (read-only `uri`, `sqlite3.Error` → `None`), o `--run-id` lieka pirmenybe: vienas `running` → jo numeris; nė vieno arba **keli** → `None` ir data be numerio (nespėliojama). Pagalbos tekstas pataisytas, kad nebesakytų netiesos apie šaltinį.
│ +- **`scripts/check_published.py`** — defektas mano paties įrankyje (LL-254). `--run-id` pagalba skelbė „paduoda `agents/run.py`“, o `grep -rn -- '--run-id' agents/run.py` duoda **nieko**: kelias `args.run_id or None` visada buvo `None`. Todėl #616 pastaba į `known_path_order.json` įrašyta **be numerio**, nors numeris buvo žinomas (`agents/runs.db`, `status='running'`). Dabar `current_run_id()` skaito tą pačią bazę (read-only `uri`, `sqlite3.Error` → `None`), o `--run-id` lieka pirmenybė: vienas `running` → jo numeris; nė vieno arba **keli** → `None` ir data be numerio (nespėliojama). Pagalbos tekstas pataisytas, kad nebesakytų netiesos apie šaltinį.
│  - **`scripts/known_path_order.json`** — #616 pastaba papildyta numeriu `#616` (įrodymas: `accepted_at` 01:29:59 patenka į #616 langą 00:44:37–01:51:43, o commit `48ef5db` yra #616). Seka nekeista — 93/93, `--path-order` rc 0.
│  - **`guidelines/pamokos.md`** — LL-254 „Pagalba, kuri nurodo šaltinį, o tas šaltinis parametro niekada nepaduoda“.
│  - **Poveikis platformai:** modulių, simuliacijų, užduočių ir garso skaičiai nekinta (93 / 93 / 414 / 2 878) — keitėsi tik įrankio provenencija ir jos zondas. Patikra: `validate_content.py --grade 1 --strict` 0/0 · `check_docs_facts.py` 0 klaidų · `check_registry.py` PROBLEMŲ 0 · `check_language.py --grade 1 --strict` 0/0 · `check_refs.py` 26/26 · `check_ui.py` 0/0 · `check_lessons.py` 254 įrašai · `probe_path_order.py` **37/37** (su `HEAD` kodu — 27/37, krenta 5 L3d) · `probe_publish_sets.py` 63/63 · `probe_check_published.py` 15/15 · `probe_published_history.py` 11/11 · `probe_shell_version.py` 25/25 · `probe_root_pages.py` 14/14.
Verification is complete. Only tooling and data changed — no content, assets, docs, IDs, or other roles' files.

Sprendimas: **SUTAMPA** (repo 93 / paskelbta 93). Be to, ištaisytas defektas mano paties įrankyje.

`check_published.py` išvestis
```
Repozitorija: 93 moduliai
Klasės:       grade-01
Paskelbta:    93 moduliai   · grade-01: repo 93, gyvai 93
Neišstumta commit'ų: 0   (ahead/behind 0/0)
missing_on_live 0 · hidden_locally 0 · not_in_path 0 · orphan_files 0
stale 0 · seka 93/93 · versija b412fb73 abiejose pusėse · deploy_pending false
kodo nuorodos su ?v=: 3/3 · shell_version_values: [b412fb73] (ne mišri)
garsas 2878/2878 pasiekiami · dydžiai 2878/2878 = Content-Length · vardai 2878/2878
coverage: publikuojama 2995, neišmatuota 0
verdict: {"ok": true, "reasons": []}
```

HTTP kodai (gyvi adresai)
```
/lietuviu-kalba/03-sakinio-zodziai.json  200  (5 459 B)
/muzika/04-dermes-garsai.json            200  (8 629 B)
/grade-01/index.json                     200  (28 577 B)
index.html 200 · 404.html 200 · neigiama kontrolė 99-nera.json 404
```

Nepriklausomai patikrinta, ne vien įrankio sakinyje: visi 93 modulių failai iš `index.json` → 200; `index.json`/`path.json` ir 9 failai iš #613–#620 lygūs baitais; visi 24 gyvi JS importai turi `?v=`; `path.json`↔`index.json` aibių skirtumas tuščias; kiekvieno modulio `sim` rastas registre (173 raktai, neregistruotų 0); pervadinimo maršrutas `#/modulis/1/lietuviu-kalba/03-sakinio-zodziai` → „Kas? Ką veikia?“; Chromium 390/1440 px gyvame adrese 0 `pageerror`, slinktis 0.

Kas pakeista (5 failai, tik įrankiai ir jų duomenys)
1. `scripts/check_published.py` — defektas (LL-254): `--run-id` pagalba skelbė „paduoda `agents/run.py`“, o tas parametro niekada nepaduoda. Pasekmė reali: #616 pastaba į `known_path_order.json` įrašyta be numerio, nors numeris buvo žinomas `agents/runs.db` (`status='running'`). Dabar `current_run_id()` skaito tą bazę pats; vienas `running` → jo numeris, nė vieno arba **keli** → `None` (nespėliojama). `--run-id` lieka pirmenybė.
2. `scripts/known_path_order.json` — pastaba papildyta `#616` (įrodymas: `accepted_at` 01:29:59 patenka į #616 langą 00:44:37–01:51:43; commit `48ef5db` yra #616). Seka nekeista, 93/93.
3. `scripts/probe_path_order.py` — 5 nauji L3d lūksčiai su tikra sqlite baze: vienas `running` → numeris; nė vieno → `None`; **du** `running` → `None`; nėra bazės → `None`, ne lūžis; rankinis `--run-id` turi pirmenybę. **37/37**; neigiama kontrolė su `HEAD` kodu → **27/37** (krenta būtent L3d).
4. `research/wiki/guidelines/pamokos.md` — LL-254.
5. `research/wiki/changelog.md` — įrašas su skaičiais.

Vartai: `validate_content --grade 1 --strict` 0/0 · `check_docs_facts` 0 klaidų · `check_registry` PROBLEMŲ 0 · `check_language --strict` 0/0 · `check_refs` 26/26 · `check_ui` 0/0 · `check_lessons` 254 · `check_agents` rc 0 · visi `probe_*.py` rc 0 · `--path-order` rc 0.

Neliesta: `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, modulio ID, `index.json`/`path.json`, garsas, kitų vaidmenų failai. Vertės: moduliai 93, simuliacijos 93, užduotys 414, garsas 2 878 — nepakito.

## klaidos

```
session_id: local-d2c78885c90a1d3fae8e96a592b64cfef7947d37db419cfce3b3f9e6a7dab76e
```
