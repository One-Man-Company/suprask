# publikavimo-agentas — 2026-12-14T0623

- paleidimas: #887 (manual)
- trukmė: 868s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,21 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-14 (06:40) — Publikavimo patikra #887: sutampa 110/110 · gyva svetainė = `b784bc70` = HEAD, taisyti nieko nereikėjo
│ +
│ +- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas) → **rc 0**, **repo 110 / paskelbta 110** (`grade-01`: repo 110, gyvai 110), `verdict {\"ok\": true, \"reasons\": [], \"label\": \"sutampa\"}`, 270 s. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `stale`/`stale_unknown`/`stale_unmeasured`, `live_missing`, `live_gone`, `missing_in_repo`, `aux_stale`/`aux_absent`/`aux_gone` — visi **[]**.
│ +- **Gyva svetainė nuskaityta atskirai, ne per įrankio suvestinę:** gyvas `grade-01/index.json` → **110** ID, repo → **110**, `live-only []`, `repo-only []`, tvarka ta pati (`same order True`); gyvas `path.json` → **110**, seka baitiškai ta pati kaip repo (`same as repo True`). Vaiko „Tęsk nuo čia“ žingsnis nepajudėtas.
│ +- **Versija:** gyvas `index.html` neša `?v=b784bc70`; `live_version` = `repo_version` = **`b784bc70`** = `git rev-parse HEAD` = `origin/main` (`ahead 0`, `behind 0`, `published_changed []`, `deploy_pending false`). Kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, rėmas **19** failų, `shell_version_values` viena reikšmė — svetainė nemišri.
│ +- **Garsas:** **8632/8632** įrašų pasiekiami (`sampled false`, ne mėginys), dydis **8632/8632** = `Content-Length`, vardo maišas = baitų maišas IR priekis = teksto maišas (`missing`/`empty`/`unreachable`/`size_mismatch`/`mismatch`/`text_mismatch`/`unverified`/`absent` visi **[]**). Aprėptis **8766** publikuojami failai, `unmeasured []`, `not_published []`, gylio nuorodos 2, abi absoliučios.
│ +- **HTTP (realios užklausos, ne iš atminties):** `content/lt/grade-01/index.json` **200** · `technologijos/17-arbatos-deme.json` **200** · `matematika/04-skaiciu-tiese.json` **200** · kontrolė `matematika/99-nera.json` **404** (matavimas skiria 200 nuo 404).
│ +- **Naujausi moduliai atidaryti naršykle 360 px (LL-07), ne vien baitai palyginti:** `check_view.py --module 17-arbatos-deme --viewports small` → patikrinta **1**, problemos **0** · tas pats `06-monotipija-atspaudas` → patikrinta **1**, problemos **0**.
│ +- **Vartai:** `validate_content.py --grade 1 --strict` → **0 klaidų, 0 įspėjimų** (rc 0) · `check_registry.py --grade 1` → 9 kryptys, index **110** / failai **110** / **491** užduotis (optional 110) / sim **110** / path **110**, našlaičiai **0** · `check_docs_facts.py` → **0 klaidų, 0 įspėjimų** · `check_task_identity.py` → 110 modulių · 491 užduočių · užfiksuota **110**, aprėptis 110/110.
│ +- **Sutartys su vaiko `localStorage`:** seka `path_order_steps 110`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`, bazė `known_path_order.json (2026-12-13T11:47:06)`; užduočių tapatybė **110/110**. Vienintelis kada nors dingęs ID `03-sakinio-tvarka → 03-sakinio-zodziai` (`resolved true`, `alias_ok true`, migracija P1–P8 visi `ok`).
│ +- **Zondai (be tinklo, paleisti šiame bėgime):** `probe_publish_sets.py` **63/63** · `probe_path_order.py` **40/40** · `probe_check_published.py` **15/15** · `probe_task_identity.py` **18/18** · `probe_root_pages.py` **14/14** · `probe_refs_depth.py` **3/3** · `probe_published_history.py` **11/11** · `probe_lost_grades.py` **12/12** · `probe_published_set.py` **15/15** (naujas iš #886: V2 — „vien `agents/log/` commit'as → žalia“, V1 neigiama kontrolė — neišstumtas publikuojamas failas lieka raudonas).
│ +- **CI prie HEAD:** `49211422734 Publikuoti svetainę` **success** @`b784bc70` (build 49 s, deploy 14 s); `49211422738 Tikrinti turinį` **success** @`b784bc70` (12 min 47 s). Abu žali, nieko atsukti nebuvo pagrindo.
│ +- **Ką nuo praėjusios publikavimo patikros (#880, `2d219d1e`) keitė kiti:** `2d219d1e..b784bc70` — 16 failų, bet **nė vieno** `content/` ar `assets/` failo: 8 `agents/log/`, 6 `research/wiki/` (changelog, klausimai, pamokos, backlog, pasiūlymai), 2 `scripts/` (tikrintojas #886: `check_published.py` +98 ir naujas `probe_published_set.py` — LL-139, verdiktas pagal publikuojamų failų rinkinį, o ne commit'ų skaičių; šiandien `ahead 0`, tad naujoji šaka neįsijungė). Vaikui matomas turinys nepakito, o pakeistas įrankis patikrintas aukščiau išvardytais zondais.
│ +- **Failai:** šis įrašas, `agents/state.json` `last_publish_check_887`. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**`, `agents/run.py` — **neliesti**; nieko neatšaukta (`git revert` nenaudotas), joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas). Naujos pamokos nepridėta — defekto, kurio `pamokos.md` sąraše nebūtų, šis bėgimas nerado.
│
│  ## 2026-12-13 (18:10) — Savaitės suvestinė #881: 110 modulių ir 491 užduotis, bet 100 iš 131 paleidimų savaitę nieko nepaskelbė
│
│ research/wiki/changelog.md
│ @@ -4,7 +4,7 @@
│
│  ## 2026-12-14 (06:40) — Publikavimo patikra #887: sutampa 110/110 · gyva svetainė = `b784bc70` = HEAD, taisyti nieko nereikėjo
│
│ -- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas) → **rc 0**, **repo 110 / paskelbta 110** (`grade-01`: repo 110, gyvai 110), `verdict {\"ok\": true, \"reasons\": [], \"label\": \"sutampa\"}`, 270 s. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `stale`/`stale_unknown`/`stale_unmeasured`, `live_missing`, `live_gone`, `missing_in_repo`, `aux_stale`/`aux_absent`/`aux_gone` — visi **[]**.
│ +- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas) → **rc 0**, **repo 110 / paskelbta 110** (`grade-01`: repo 110, gyvai 110), `verdict {"ok": true, "reasons": [], "label": "sutampa"}`, 270 s. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `stale`/`stale_unknown`/`stale_unmeasured`, `live_missing`, `live_gone`, `missing_in_repo`, `aux_stale`/`aux_absent`/`aux_gone` — visi **[]**.
│  - **Gyva svetainė nuskaityta atskirai, ne per įrankio suvestinę:** gyvas `grade-01/index.json` → **110** ID, repo → **110**, `live-only []`, `repo-only []`, tvarka ta pati (`same order True`); gyvas `path.json` → **110**, seka baitiškai ta pati kaip repo (`same as repo True`). Vaiko „Tęsk nuo čia“ žingsnis nepajudėtas.
│  - **Versija:** gyvas `index.html` neša `?v=b784bc70`; `live_version` = `repo_version` = **`b784bc70`** = `git rev-parse HEAD` = `origin/main` (`ahead 0`, `behind 0`, `published_changed []`, `deploy_pending false`). Kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, rėmas **19** failų, `shell_version_values` viena reikšmė — svetainė nemišri.
│  - **Garsas:** **8632/8632** įrašų pasiekiami (`sampled false`, ne mėginys), dydis **8632/8632** = `Content-Length`, vardo maišas = baitų maišas IR priekis = teksto maišas (`missing`/`empty`/`unreachable`/`size_mismatch`/`mismatch`/`text_mismatch`/`unverified`/`absent` visi **[]**). Aprėptis **8766** publikuojami failai, `unmeasured []`, `not_published []`, gylio nuorodos 2, abi absoliučios.
│ agents/state.json
│ @@ -2402,6 +2402,37 @@
│      "worktree": "scripts/check_published.py, scripts/check_task_identity.py, scripts/probe_task_identity.py, research/wiki/changelog.md; content/**, assets/**, docs/**, .github/** neliesti",
│      "new_lesson": "nėra — defektas priklauso jau užrašytai LL-317"
│    },
│ +  "last_publish_check_887": {
│ +    "date": "2026-12-14T06:40:00+02:00",
│ +    "run_id": 887,
│ +    "role": "publikavimo-agentas",
│ +    "head_sha": "b784bc70",
│ +    "main_sha": "b784bc70",
│ +    "unpushed_commits": 0,
│ +    "behind_commits": 0,
│ +    "published_changed": [],
│ +    "modules_local": 110,
│ +    "modules_live": 110,
│ +    "strands_local": 9,
│ +    "verdict": "sutampa — repo 110 / gyvai 110, rc 0; turinys ir įrankis šiame bėgime nekeisti",
│ +    "ids": "live index 110 = repo 110, tvarka ta pati; missing_on_live [], hidden_locally [], not_in_path [], orphan_files [], lost_grades [], sim_unreachable [], stale []",
│ +    "vanished_ids": "1 — 03-sakinio-tvarka → 03-sakinio-zodziai (resolved true, alias_ok true, migracija P1–P8)",
│ +    "live_version": "b784bc70",
│ +    "repo_version": "b784bc70",
│ +    "deploy_pending": false,
│ +    "path_order": "path_order_steps 110, path_unpinned [], path_reordered [], bazė known_path_order.json 2026-12-13T11:47:06",
│ +    "task_identity": "checked true, užfiksuota 110/110 modulių, 491 užduočių, changed [], unpinned []",
│ +    "audio": "8632/8632 pasiekiami (sampled false), dydis 8632/8632 = Content-Length, vardo maišas 8632/8632 = baitai ir tekstas",
│ +    "shell": "19 failų, kodo nuorodos su ?v= 3/3, JS importai 25/25, viena shell_version_values reikšmė (b784bc70)",
│ +    "coverage": "8766 publikuojami failai, unmeasured [], not_published []",
│ +    "http": "index.json 200, technologijos/17-arbatos-deme.json 200, matematika/04-skaiciu-tiese.json 200, kontrolė matematika/99-nera.json 404",
│ +    "gates": "validate_content --grade 1 --strict 0/0 rc 0; check_registry grade-01 110/110/491/110/110, našlaičiai 0; check_docs_facts 0/0; check_task_identity 110/110",
│ +    "probes": "publish_sets 63/63, path_order 40/40, check_published 15/15, task_identity 18/18, root_pages 14/14, refs_depth 3/3, published_history 11/11, lost_grades 12/12, published_set 15/15",
│ +    "ci": "49211422734 Publikuoti svetainę success @b784bc70 (49 s + 14 s); 49211422738 Tikrinti turinį success @b784bc70 (12 min 47 s)",
│ +    "view": "check_view 360 px: 17-arbatos-deme 0 problemų, 06-monotipija-atspaudas 0 problemų",
│ +    "files": "research/wiki/changelog.md, agents/state.json; content/**, assets/**, docs/**, AGENTS.md, .github/**, agents/run.py neliesti",
│ +    "new_lesson": "nėra — defektas užrašytų pamokų rėmuose"
│ +  },
│    "last_publish_check_880": {
│      "date": "2026-12-13T16:38:00+02:00",
│      "run_id": 880,
│ research/wiki/changelog.md
│ @@ -14,7 +14,7 @@
│  - **Sutartys su vaiko `localStorage`:** seka `path_order_steps 110`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`, bazė `known_path_order.json (2026-12-13T11:47:06)`; užduočių tapatybė **110/110**. Vienintelis kada nors dingęs ID `03-sakinio-tvarka → 03-sakinio-zodziai` (`resolved true`, `alias_ok true`, migracija P1–P8 visi `ok`).
│  - **Zondai (be tinklo, paleisti šiame bėgime):** `probe_publish_sets.py` **63/63** · `probe_path_order.py` **40/40** · `probe_check_published.py` **15/15** · `probe_task_identity.py` **18/18** · `probe_root_pages.py` **14/14** · `probe_refs_depth.py` **3/3** · `probe_published_history.py` **11/11** · `probe_lost_grades.py` **12/12** · `probe_published_set.py` **15/15** (naujas iš #886: V2 — „vien `agents/log/` commit'as → žalia“, V1 neigiama kontrolė — neišstumtas publikuojamas failas lieka raudonas).
│  - **CI prie HEAD:** `49211422734 Publikuoti svetainę` **success** @`b784bc70` (build 49 s, deploy 14 s); `49211422738 Tikrinti turinį` **success** @`b784bc70` (12 min 47 s). Abu žali, nieko atsukti nebuvo pagrindo.
│ -- **Ką nuo praėjusios publikavimo patikros (#880, `2d219d1e`) keitė kiti:** `2d219d1e..b784bc70` — 16 failų, bet **nė vieno** `content/` ar `assets/` failo: 8 `agents/log/`, 6 `research/wiki/` (changelog, klausimai, pamokos, backlog, pasiūlymai), 2 `scripts/` (tikrintojas #886: `check_published.py` +98 ir naujas `probe_published_set.py` — LL-139, verdiktas pagal publikuojamų failų rinkinį, o ne commit'ų skaičių; šiandien `ahead 0`, tad naujoji šaka neįsijungė). Vaikui matomas turinys nepakito, o pakeistas įrankis patikrintas aukščiau išvardytais zondais.
│ +- **Ką nuo praėjusios publikavimo patikros (#880, `2d219d1e`) keitė kiti:** `2d219d1e..b784bc70` — 16 failų, bet **nė vieno** `content/` ar `assets/` failo: 8 `agents/log/`, 6 `research/wiki/` (changelog, klausimai, pamokos, backlog, pasiūlymai), 2 `scripts/` (tikrintojas #886: `check_published.py` +98 ir naujas `probe_published_set.py` — LL-139, verdiktas pagal publikuojamų failų rinkinį, o ne commit'ų skaičių; šiandien `ahead 0`, tad naujoji šaka neįsijungė, o jos `_published_path()` atitikimą `pages.yml` sutarčiai tikrina to paties zondo P1–P5). Vaikui matomas turinys nepakito, o pakeistas įrankis patikrintas aukščiau išvardytais zondais.
│  - **Failai:** šis įrašas, `agents/state.json` `last_publish_check_887`. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**`, `agents/run.py` — **neliesti**; nieko neatšaukta (`git revert` nenaudotas), joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas). Naujos pamokos nepridėta — defekto, kurio `pamokos.md` sąraše nebūtų, šis bėgimas nerado.
│
│  ## 2026-12-13 (18:10) — Savaitės suvestinė #881: 110 modulių ir 491 užduotis, bet 100 iš 131 paleidimų savaitę nieko nepaskelbė
Sprendimas: **sutampa**. Nieko taisyti nereikėjo — visi matavimai žali, o vienintelis repo pakeitimas yra šio bėgimo changelog įrašas.

`check_published.py` (numatytasis režimas: baitai + visas garsas), rc **0**, 270 s:
- Repozitorija **110** / paskelbta **110** (grade-01: repo 110, gyvai 110)
- `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `stale*`, `live_missing`, `live_gone`, `missing_in_repo`, `aux_*` — visi `[]`
- neišstumta **0**, atsilikta **0**, `deploy_pending false`; `live_version` = `repo_version` = `b784bc70` = HEAD = `origin/main`
- garsas **8632/8632** pasiekiami, dydis 8632/8632 = `Content-Length`, vardo maišas 8632/8632 = baitai ir tekstas
- svetainės kodas 19 failų, `?v=` 3/3, JS importai 25/25, viena versijos reikšmė (svetainė nemišri); aprėptis 8766 publikuojami failai, `unmeasured []`
- seka 110/110 užfiksuota, užduočių tapatybė 110/110; vienintelis dingęs ID `03-sakinio-tvarka → 03-sakinio-zodziai` lieka išspręstas (alias + migracija P1–P8)

HTTP (realios užklausos): `content/lt/grade-01/index.json` **200** · `technologijos/17-arbatos-deme.json` **200** · `matematika/04-skaiciu-tiese.json` **200** · kontrolė `matematika/99-nera.json` **404**.

Papildomai: gyvą `index.json`/`path.json` nuskaičiau atskirai (110 = 110, tvarka ir seka tos pačios), abu naujausi moduliai atidaryti naršykle 360 px (`check_view` → 0 problemų), vartai `validate_content --grade 1 --strict` 0/0, `check_registry` 110/491/110/110 našlaičiai 0, `check_docs_facts` 0/0, `check_task_identity` 110/110, o visi publikavimo zondai žali (publish_sets 63/63, path_order 40/40, check_published 15/15, task_identity 18/18, root_pages 14/14, refs_depth 3/3, published_history 11/11, lost_grades 12/12, published_set 15/15).

CI prie HEAD: 49211422734 „Publikuoti svetainę“ success @b784bc70 (49 s + 14 s), 49211422738 „Tikrinti turinį“ success @b784bc70 (12 min 47 s).

Failai: `research/wiki/changelog.md` (naujas įrašas viršuje) ir `agents/state.json` `last_publish_check_887` (šis failas `.gitignore`e, tad į commit nepatenka — kaip ir ankstesniuose paleidimuose). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**`, `agents/run.py` neliesti; nieko neatšaukta, jokio ID nepernumeruota, jokio `git push`.

## klaidos

```
session_id: local-ef1d0ff9c303c71789340cd6fffc3787f3a52d53a668d12d5427306ccd98a9ae
```
