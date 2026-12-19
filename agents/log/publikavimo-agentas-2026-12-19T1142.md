# publikavimo-agentas — 2026-12-19T1142

- paleidimas: #1010 (manual)
- trukmė: 1368s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash
- backlog: backlog'o nėra

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,15 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-19 (12:03) — Publikavimo patikra #1010: **ištaisyta** — 122/122 sutampa; naujas `08-du-dazai-gimdo-nauja-spalva` nebuvo maršruto sekoje ir užduočių tapatybėje (užfiksuota #1010; įterptas į vidurį — 116 vieta iš 122, prieš `17-arbatos-deme`)
│ +
│ +- **Sprendimas: `ištaisyta` (repo 122 / paskelbta 122).** Pirmas pilnas `python3 scripts/check_published.py --json` bėgimas → **rc 1**, `verdict.ok = false`: „1 modulio užduočių tapatybė neužfiksuota (121/122 užfiksuota, pvz. grade-01/08-du-dazai-gimdo-nauja-spalva)“ ir „1 modulių tvarka neužfiksuota (jų perstatymas nematomas, iš 122 žingsnių)“; `local 122` / `published 122`; `missing_on_live 0`, `hidden_locally 0`, `not_in_path 0`, `orphan_files 0`, `path_unpinned [\"08-du-dazai-gimdo-nauja-spalva\"]`, `path_inserted_midsequence [\"08-du-dazai-gimdo-nauja-spalva\"]`, `path_reordered 0`, `path_differs 0`, `task_identity_changed 0`, `task_identity_unpinned [\"grade-01/08-du-dazai-gimdo-nauja-spalva\"]`, `task_identity_modules 122`, `task_identity_pinned 121`, `shell_version_unstamped 0`, `js_import_unstamped 0`, `live_version = repo_version = deploy_live_version = 55360556`, `deploy_pending false`, `unpushed_commits 0`, `behind_commits 0`, `cdn_stale 0`, garso įrašai 9754/9754 pasiekiami ir 9754/9754 = Content-Length, vardo maišas 9754/9754, publikuojami failai 9900 visi matuoti. Taisyta pagal vaidmens 4a žingsnį: `python3 scripts/check_published.py --accept-order --run-id 1010` (sausa eiga: būtų užfiksuota 1 ID, 121 → 122) → `--accept-order --apply --run-id 1010` („✔ grade-01: užfiksuota 1 ID (121 → 122): 08-du-dazai-gimdo-nauja-spalva“; `accepted_at 2026-12-19T11:53:59+02:00`; pastaba fiksuoja, kad ID įterptas į maršruto vidurį, o jau užfiksuotų ID santykinė tvarka nepakito); `python3 scripts/check_task_identity.py --accept --apply --run-id 1010` → „Užduočių tapatybė įrašyta: grade-01 122 · run #1010“ (naujo modulio 4 užduotys pridėtos gale, jau užfiksuotų modulių tapatybė nepakito). Po to antras **pilnas** `check_published.py --json` → **rc 0**, `verdict.ok = true`, `verdict.label = \"sutampa\"`, `verdict.reasons = []`; `local 122` / `published 122`; `missing_on_live 0`, `hidden_locally 0`, `not_in_path 0`, `orphan_files 0`, `path_unpinned 0`, `path_reordered 0`, `path_differs 0`, `path_inserted_midsequence 0`, `path_pin_inserted [{\"id\": \"08-du-dazai-gimdo-nauja-spalva\", \"position\": 116, \"of\": 122, \"before\": \"17-arbatos-deme\"}]`, `task_identity_changed 0`, `task_identity_unpinned 0`, `task_identity_modules 122`, `task_identity_pinned 122`, `shell_version_unstamped 0`, `js_import_unstamped 0`, kodo nuorodos su `?v=`: 3/3 (`shell_count 19`), JS importai su `?v=`: 25/25 (16 failų), `shell_version_values [\"55360556\"]` (viena reikšmė, ne mišri), `live_version = repo_version = deploy_live_version = 55360556`, `deploy_pending false`, `deploy_waited 0`, `progress_key suprask:progress:v1` (nepakitęs), `unpushed_commits 0`, `behind_commits 0`, garso įrašai 9754/9754 ir dydžiai 9754/9754 = Content-Length, vardo maišas 9754/9754, publikuojami failai 9900 visi matuoti, seka 122/122 (`scripts/known_path_order.json`, 2026-12-19T11:53:59+02:00), užduočių tapatybė 122/122, `cdn_stale 0`. Pervadintas ID (1) — `03-sakinio-tvarka → 03-sakinio-zodziai`, migracija P1–P8 įvykdyta (anksčiau užregistruota), ne klaida.
│ +- **HTTP (šio bėgimo realios užklausos, 12:00):** `daile/08-du-dazai-gimdo-nauja-spalva.json` **200** (9 668 B, sha256 `5bcbe17f…` = repo — naujas modulis) · `daile/07-skulptura-turi-daug-pusiu.json` **200** (8 000 B, sha256 `8657abf1…` = repo) · `lietuviu-kalba/20-kalbos-vartojimo-tyrimas.json` **200** (8 665 B, sha256 `3ef8bddf…` = repo) · **neigiama kontrolė** `daile/99-nera.json` **404**. Gyvas `content/lt/grade-01/index.json` **200** (42 035 B, sha256 `b0226416…` = repo baitai, 122 moduliai = repo); gyvas `index.html` neša vieną žymę `?v=55360556`.
│ +- **Deploymentas:** `pages.yml` prie HEAD `55360556` (`50471205131`) — **success**, 2026-12-19T09:32:24Z; prieš jį `50460728593` (`d81cde2c`) ir `50455920798` (`09dcd9fc`) — abu **success**. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `55360556`.
│ +- **Nuo praėjusios publikavimo patikros (#1004, 2026-12-19 06:27, 121 modulių, `59f86e2b`):** moduliai **121 → 122** (naujas `daile/08-du-dazai-gimdo-nauja-spalva.json` „Dailė: du dažai gimdo naują spalvą“, 4 užduotys, per #1008), simuliacijos **121 → 122** (`assets/js/sims/daile.js` +431 per #1008 ir #1009), užduotys **539 → 543**, garso įrašai **9628 → 9754** (63 nauji tekstai × n/s; manifestas 4814 → 4877 raktų, 0 pašalinta, 0 pakeista); `content/lt/grade-01/index.json` (+8), `path.json` (+1 ID **įterptas į vidurį** — 116 vieta iš 122, prieš `17-arbatos-deme`), `grades.json` (modules 121 → 122), `README.md`, `docs/ARCHITEKTURA.md`, `research/wiki/grades/01/index.md`, `research/wiki/grades/README.md`, `research/wiki/curriculum/backlog.json`/`backlog.md`, `research/wiki/foundations/maisymas-ir-nauja-spalva.md` (naujas), `research/wiki/grades/01/metodai.md`. Modulių ID nepernumeruoti, nieko nešalinta.
│ +- **Vartai:** `python3 scripts/validate_content.py --grade 1 --strict` → 0 klaidų / 0 įspėjimų (rc 0); `python3 scripts/check_registry.py --grade 1` → kryptys 9 · index 122 · failai 122 · užduotys 543 (optional 122) · sim 122 · path 122 · našlaičiai 0 · PROBLEMŲ 0 (rc 0); `python3 scripts/check_docs_facts.py` → 0 klaidų / 0 įspėjimų (rc 0).
│ +- **Failai:** `scripts/known_path_order.json`, `scripts/known_task_identity.json`, šis įrašas, `agents/state.json` (`last_publish_check_1010`, gitignored). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-19 (06:27) — Publikavimo patikra #1004: sutampa 121/121 · repo = gyva svetainė = `59f86e2b` = HEAD · neišstumta 0
│
│ agents/state.json
│ @@ -105,6 +105,35 @@
│        "description": "Tiria naujus metodus ir tyrimus, papildo research/wiki/",
│        "cadence": "pirmadieniais"
│      }
│ +  },
│ +  "last_publish_check_1010": {
│ +    "date": "2026-12-19T12:03:00+02:00",
│ +    "run_id": 1010,
│ +    "role": "publikavimo-agentas",
│ +    "head_sha": "55360556",
│ +    "main_sha": "55360556",
│ +    "unpushed_commits": 0,
│ +    "behind_commits": 0,
│ +    "modules_local": 122,
│ +    "modules_live": 122,
│ +    "first_check": "rc 1 — repo 122 / paskelbta 122, bet path_unpinned 1 (08-du-dazai-gimdo-nauja-spalva, 121/122 seka, path_inserted_midsequence ['08-du-dazai-gimdo-nauja-spalva']) ir task_identity_unpinned 1 (grade-01/08-du-dazai-gimdo-nauja-spalva, 121/122); publikavimo defekto nebuvo",
│ +    "fixed": "scripts/known_path_order.json (--accept-order --apply --run-id 1010; 121→122 ID, įterptas į vidurį — 116 vieta iš 122, prieš 17-arbatos-deme, accepted_at 2026-12-19T11:53:59+02:00); scripts/known_task_identity.json (--accept --apply --run-id 1010; grade-01 122, run #1010)",
│ +    "verdict": "ištaisyta",
│ +    "check_published": "rc 0 (--json, antras pilnas bėgimas): verdict.ok true, label sutampa, reasons []; local 122 / published 122; missing_on_live 0, hidden_locally 0, not_in_path 0, orphan_files 0, path_unpinned 0, path_reordered 0, path_differs 0, path_inserted_midsequence 0, path_pin_inserted [08-du-dazai-gimdo-nauja-spalva 116/122 prieš 17-arbatos-deme], task_identity_changed 0, task_identity_unpinned 0, task_identity_modules 122, task_identity_pinned 122, shell_version_unstamped 0, js_import_unstamped 0, shell_version_stamped 3/3, js_import_stamped 25/25 (16 failų), shell_version_values [\"55360556\"] (viena reikšmė), live_version = repo_version = deploy_live_version = 55360556, deploy_pending false, deploy_waited 0, progress_key suprask:progress:v1 (nepakitęs), unpushed_commits 0, behind_commits 0, garso įrašai 9754/9754 pasiekiami ir 9754/9754 = Content-Length, vardo maišas 9754/9754, publikuojami failai 9900 visi matuoti, seka 122/122 (known_path_order 2026-12-19T11:53:59+02:00), užduočių tapatybė 122/122, cdn_stale 0",
│ +    "http_codes": {
│ +      "daile/08-du-dazai-gimdo-nauja-spalva.json": "200 (9668 B, sha256 5bcbe17f… = repo; naujas modulis)",
│ +      "daile/07-skulptura-turi-daug-pusiu.json": "200 (8000 B, sha256 8657abf1… = repo)",
│ +      "lietuviu-kalba/20-kalbos-vartojimo-tyrimas.json": "200 (8665 B, sha256 3ef8bddf… = repo)",
│ +      "daile/99-nera.json": "404 (neigiama kontrolė)",
│ +      "content/lt/grade-01/index.json": "200 (42035 B, sha256 b0226416… = repo; 122 moduliai = repo)",
│ +      "index.html": "200, viena žymė ?v=55360556"
│ +    },
│ +    "pages_yml": "prie HEAD 55360556: 50471205131 success (2026-12-19T09:32:24Z); prieš jį 50460728593 (d81cde2c) ir 50455920798 (09dcd9fc) success",
│ +    "since_previous": "moduliai 121→122 (naujas daile/08-du-dazai-gimdo-nauja-spalva per #1008), sims 121→122 (daile.js +431 per #1008 ir #1009), užduotys 539→543, garso įrašai 9628→9754 (63 nauji tekstai × n/s; manifestas 4814→4877, 0 pašalinta, 0 pakeista); index.json +8, path.json +1 ID įterptas į vidurį (116/122), grades.json, README, ARCHITEKTURA, wiki grades/curriculum",
│ +    "gates": "validate_content --grade 1 --strict 0/0 rc 0; check_registry --grade 1 kryptys 9 · index 122 · failai 122 · užduotys 543 (optional 122) · sim 122 · path 122 · našlaičiai 0 · PROBLEMŲ 0 rc 0; check_docs_facts 0/0 rc 0",
│ +    "decision": "ištaisyta",
│ +    "changelog": "research/wiki/changelog.md — 2026-12-19 (12:03)",
│ +    "touched": "scripts/known_path_order.json; scripts/known_task_identity.json; research/wiki/changelog.md; agents/state.json (gitignored)"
│    },
│    "last_publish_check_1004": {
│      "date": "2026-12-19T06:27:00+02:00",
Žinutė apie `proc_965a197d9454` pabaigą — tai jau apdorotas antras `check_published.py --json` bėgimas (rc 0, `sutampa`, 122/122), kurio rezultatai jau įtraukti į `research/wiki/changelog.md` ir `agents/state.json`. Papildomų veiksmų nereikia.

## klaidos

```
session_id: local-7212710f329b962694fa4fd42b72f3f33a637549a95a835d5a776578c9e1a016
```
