# publikavimo-agentas — 2026-12-18T2302

- paleidimas: #1002 (manual)
- trukmė: 1283s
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
│ +## 2026-12-18 (23:22) — Publikavimo patikra #1002: **ištaisyta** — 121/121 sutampa; naujas `20-kalbos-vartojimo-tyrimas` nebuvo maršruto sekoje ir užduočių tapatybėje (užfiksuota #1002)
│ +
│ +- **Sprendimas: `ištaisyta` (repo 121 / paskelbta 121).** Pirmas pilnas `python3 scripts/check_published.py --json` bėgimas → **rc 1**, `verdict.ok = false`: „1 modulio užduočių tapatybė neužfiksuota (120/121 užfiksuota, pvz. grade-01/20-kalbos-vartojimo-tyrimas)“ ir „1 modulių tvarka neužfiksuota (jų perstatymas nematomas, iš 121 žingsnių)“; `local 121` / `published 121`; `missing_on_live 0`, `hidden_locally 0`, `not_in_path 0`, `orphan_files 0`, `path_unpinned ["20-kalbos-vartojimo-tyrimas"]`, `task_identity_unpinned ["grade-01/20-kalbos-vartojimo-tyrimas"]`, `task_identity_modules 121`, `task_identity_pinned 120`, `path_reordered 0`, `path_differs 0`, `path_inserted_midsequence 0`, `task_identity_changed 0`, `shell_version_unstamped 0`, `js_import_unstamped 0`, `live_version = repo_version = deploy_live_version = 09dc997a`, `deploy_pending false`, `unpushed_commits 0`, garso įrašai 9628/9628. Taisyta pagal vaidmens 4a žingsnį: `python3 scripts/check_published.py --accept-order --run-id 1002` (sausa eiga: būtų užfiksuota 1 ID, 120 → 121: `20-kalbos-vartojimo-tyrimas`) → `--accept-order --apply --run-id 1002` („✔ grade-01: užfiksuota 1 ID (120 → 121)“, `accepted_at 2026-12-18T23:09:30+02:00`); `python3 scripts/check_task_identity.py --accept --apply --run-id 1002` → „Užduočių tapatybė įrašyta: grade-01 121 · run #1002“ (naujo modulio 4 užduočių maišas pridėtas gale, jau užfiksuotų modulių tapatybė nepakito). Po to antras **pilnas** `check_published.py --json` → **rc 0**, `verdict.ok = true`, `verdict.label = "sutampa"`, `verdict.reasons = []`; `local 121` / `published 121`; `missing_on_live 0`, `hidden_locally 0`, `not_in_path 0`, `orphan_files 0`, `path_unpinned 0`, `path_reordered 0`, `path_differs 0`, `path_inserted_midsequence 0`, `task_identity_changed 0`, `task_identity_unpinned 0`, `task_identity_modules 121`, `task_identity_pinned 121`, `shell_version_unstamped 0`, `js_import_unstamped 0`, `shell_version_values ["09dc997a"]` (viena reikšmė, ne mišri), `live_version = repo_version = deploy_live_version = 09dc997a`, `deploy_pending false`, `deploy_waited 0`, `progress_key suprask:progress:v1` (nepakitęs), `unpushed_commits 0`, `behind_commits 0`, garso įrašai 9628/9628 pasiekiami ir 9628/9628 = Content-Length, vardo maišas 9628/9628, seka 121/121 (`scripts/known_path_order.json`, 2026-12-18T23:09:30+02:00), užduočių tapatybė 121/121, kodo nuorodos su `?v=`: 3/3 (`shell_count 19`), JS importai su `?v=`: 25/25, rėmas 9773 publikuojami failai visi matuoti. Pervadintas ID (1) — `03-sakinio-tvarka → 03-sakinio-zodziai`, migracija P1–P8 įvykdyta (anksčiau užregistruota), ne klaida.
│ +- **HTTP (šio bėgimo realios užklausos, 23:10):** `lietuviu-kalba/20-kalbos-vartojimo-tyrimas.json` **200** (8 665 B, sha256 `3ef8bddf…` = repo — naujas modulis) · `daile/07-skulptura-turi-daug-pusiu.json` **200** (8 000 B, sha256 `8657abf1…` = repo) · `lietuviu-kalba/04-kaip-zmones-sveikinasi.json` **200** (6 242 B, sha256 `b0b43e0a…` = repo) · **neigiama kontrolė** `daile/99-nera.json` **404**. Gyvas `content/lt/grade-01/index.json` **200** (41 677 B, sha256 `fcc16858…` = repo baitai); gyvas `index.html` neša vieną žymę `?v=09dc997a`.
│ +- **Deploymentas:** `pages.yml`: 4/4 **success** — `50373476381` (`09dc997a`, HEAD, 2026-12-18T19:39:33Z), `50371012516` (`166409fe`), `50369103455` (`8e3408f6`), `50362787523` (`db55f34a`). **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `09dc997a`.
│ +- **Nuo praėjusios publikavimo patikros (#997, 2026-12-18 19:42, 120 modulių, `8eede67a`):** moduliai **120 → 121** (naujas `lietuviu-kalba/20-kalbos-vartojimo-tyrimas.json` per #999; simuliacija `kalbos-vartojimo-tyrimas` tame pačiame `assets/js/sims/calba.js`, +216 eilučių per #999 ir #1001), užduotys 535 → 539, garso įrašai 9530 → 9628 (49 nauji tekstai × n/s); #1000 pataisė `daile/07-skulptura-turi-daug-pusiu.json` (4 eilutės); `content/lt/grade-01/index.json` (+8), `path.json` (+1 ID į pabaigą: `20-kalbos-vartojimo-tyrimas`), `grades.json` (modules 120 → 121), `README.md`, `docs/ARCHITEKTURA.md`, `research/wiki/grades/01/index.md`, `research/wiki/grades/README.md`. Modulių ID nepernumeruoti, nieko nešalinta.
│ +- **Vartai:** `python3 scripts/validate_content.py --grade 1 --strict` → 0 klaidų / 0 įspėjimų (rc 0); `python3 scripts/check_registry.py --grade 1` → kryptys 9 · index 121 · failai 121 · užduotys 539 (optional 121) · sim 121 · path 121 · našlaičiai 0 · PROBLEMŲ 0 (rc 0); `python3 scripts/check_docs_facts.py` → 0 klaidų / 0 įspėjimų (rc 0).
│ +- **Failai:** `scripts/known_path_order.json`, `scripts/known_task_identity.json`, šis įrašas, `agents/state.json` (`last_publish_check_1002`, gitignored). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-18 (19:42) — Publikavimo patikra #997: sutampa 120/120 · repo = gyva svetainė = `8eede67a` = HEAD · neišstumta 0
│
│ agents/state.json
│ @@ -105,6 +105,35 @@
│        "description": "Tiria naujus metodus ir tyrimus, papildo research/wiki/",
│        "cadence": "pirmadieniais"
│      }
│ +  },
│ +  "last_publish_check_1002": {
│ +    "date": "2026-12-18T23:22:00+02:00",
│ +    "run_id": 1002,
│ +    "role": "publikavimo-agentas",
│ +    "head_sha": "09dc997a",
│ +    "main_sha": "09dc997a",
│ +    "unpushed_commits": 0,
│ +    "behind_commits": 0,
│ +    "modules_local": 121,
│ +    "modules_live": 121,
│ +    "first_check": "rc 1 — repo 121 / paskelbta 121, bet path_unpinned 1 (20-kalbos-vartojimo-tyrimas, 120/121 seka) ir task_identity_unpinned 1 (grade-01/20-kalbos-vartojimo-tyrimas, 120/121); publikavimo defekto nebuvo",
│ +    "fixed": "scripts/known_path_order.json (--accept-order --apply --run-id 1002; 120→121 ID į pabaigą, accepted_at 2026-12-18T23:09:30+02:00); scripts/known_task_identity.json (--accept --apply --run-id 1002; grade-01 121, run #1002)",
│ +    "verdict": "ištaisyta",
│ +    "check_published": "rc 0 (--json, antras pilnas bėgimas): verdict.ok true, label sutampa, reasons []; local 121 / published 121; missing_on_live 0, hidden_locally 0, not_in_path 0, orphan_files 0, path_unpinned 0, path_reordered 0, path_differs 0, path_inserted_midsequence 0, task_identity_changed 0, task_identity_unpinned 0, task_identity_modules 121, task_identity_pinned 121, shell_version_unstamped 0, js_import_unstamped 0, shell_version_values [\"09dc997a\"] (viena reikšmė), live_version = repo_version = deploy_live_version = 09dc997a, deploy_pending false, deploy_waited 0, progress_key suprask:progress:v1 (nepakitęs), unpushed_commits 0, behind_commits 0, garso įrašai 9628/9628 pasiekiami ir 9628/9628 = Content-Length, vardo maišas 9628/9628, publikuojami failai 9773 visi matuoti, seka 121/121 (known_path_order 2026-12-18T23:09:30+02:00), užduočių tapatybė 121/121",
│ +    "http_codes": {
│ +      "lietuviu-kalba/20-kalbos-vartojimo-tyrimas.json": "200 (8665 B, sha256 3ef8bddf… = repo; naujas modulis)",
│ +      "daile/07-skulptura-turi-daug-pusiu.json": "200 (8000 B, sha256 8657abf1… = repo)",
│ +      "lietuviu-kalba/04-kaip-zmones-sveikinasi.json": "200 (6242 B, sha256 b0b43e0a… = repo)",
│ +      "daile/99-nera.json": "404 (neigiama kontrolė)",
│ +      "content/lt/grade-01/index.json": "200 (41677 B, sha256 fcc16858… = repo; 121 modulis = repo)",
│ +      "index.html": "200, viena žymė ?v=09dc997a"
│ +    },
│ +    "pages_yml": "4/4 success: 50373476381 (09dc997a), 50371012516 (166409fe), 50369103455 (8e3408f6), 50362787523 (db55f34a)",
│ +    "since_previous": "moduliai 120→121 (naujas lietuviu-kalba/20-kalbos-vartojimo-tyrimas per #999; sim kalbos-vartojimo-tyrimas calba.js +216 eilučių per #999 ir #1001), užduotys 535→539, garso įrašai 9530→9628; #1000 pataisė 07-skulptura-turi-daug-pusiu.json; index.json, path.json (+1 pabaigoje), grades.json 121, README.md, docs/ARCHITEKTURA.md, research/wiki/grades/01/index.md, research/wiki/grades/README.md",
│ +    "gates": "validate_content --grade 1 --strict 0/0 rc 0; check_registry --grade 1 kryptys 9 · index 121 · failai 121 · užduotys 539 (optional 121) · sim 121 · path 121 · našlaičiai 0 · PROBLEMŲ 0 rc 0; check_docs_facts 0/0 rc 0",
│ +    "decision": "ištaisyta",
│ +    "changelog": "research/wiki/changelog.md — 2026-12-18 (23:22)",
│ +    "touched": "scripts/known_path_order.json; scripts/known_task_identity.json; research/wiki/changelog.md; agents/state.json (gitignored)"
│    },
│    "last_publish_check_997": {
│      "date": "2026-12-18T19:42:00+02:00",
Abu foniniai `check_published.py --json` paleidimai jau buvo apdoroti: pirmas — rc 1 (path_unpinned 1, task_identity_unpinned 1), antras po užfiksavimo — rc 0, 121/121, `sutampa`. Būsena nepakito; papildomų veiksmų nėra.

## klaidos

```
session_id: local-6f7f5410cdfe2c3062cfa098025f507758d783b4977b7da070a5d916707afd4e
```
