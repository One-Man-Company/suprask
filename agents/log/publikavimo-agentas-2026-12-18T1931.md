# publikavimo-agentas — 2026-12-18T1931

- paleidimas: #997 (manual)
- trukmė: 725s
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
│ +## 2026-12-18 (19:42) — Publikavimo patikra #997: sutampa 120/120 · repo = gyva svetainė = `8eede67a` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 120 / paskelbta 120).** `python3 scripts/check_published.py --json` → rc 0, `verdict.ok = true`, `verdict.label = "sutampa"`, `verdict.reasons = []`; `local 120` / `published 120`; `missing_on_live 0`, `hidden_locally 0`, `not_in_path 0`, `orphan_files 0`, `path_unpinned 0`, `path_reordered 0`, `path_differs 0`, `path_inserted_midsequence 0`, `task_identity_changed 0`, `task_identity_unpinned 0`, `task_identity_modules 120`, `task_identity_pinned 120`, `shell_version_unstamped 0`, `js_import_unstamped 0`, `shell_version_values ["8eede67a"]` (viena reikšmė, ne mišri), `live_version = repo_version = deploy_live_version = 8eede67a`, `deploy_pending false`, `deploy_waited 0`, `progress_key suprask:progress:v1` (nepakitęs), `unpushed_commits 0`, `behind_commits 0`, garso įrašai 9530/9530 pasiekiami ir 9530/9530 = Content-Length, vardo maišas 9530/9530, publikuojami failai 9674 visi matuoti, seka 120/120 (`scripts/known_path_order.json`, 2026-12-18T11:49:04+02:00), užduočių tapatybė 120/120. Pervadintas ID (1) — `03-sakinio-tvarka → 03-sakinio-zodziai`, migracija P1–P8 įvykdyta (anksčiau užregistruota), ne klaida. Įterpimo pėdsakas `07-skulptura-turi-daug-pusiu` (115 vieta iš 120, prieš `17-arbatos-deme`) — užfiksuotas #989, ne klaida.
│ +- **HTTP (šio bėgimo realios užklausos, 19:42):** `daile/07-skulptura-turi-daug-pusiu.json` **200** (7 988 B, sha256 `54f55191…` = repo) · `lietuviu-kalba/04-kaip-zmones-sveikinasi.json` **200** (6 242 B, sha256 `b0b43e0a…` = repo) · `matematika/07-desningumai.json` **200** (6 696 B, sha256 `42e085a6…` = repo) · **neigiama kontrolė** `daile/99-nera.json` **404**. Gyvas `content/lt/grade-01/index.json` **200** (41 303 B, sha256 `7842df0a…` = repo baitai); gyvas `index.html` neša vieną žymę `?v=8eede67a`.
│ +- **Deploymentas:** `pages.yml` prie HEAD `8eede67a` (`50326305643`) — **success**, 2026-12-18T15:25:40Z; prieš jį `50322923491` (`cb98f23f`) ir `50317501045` (`c10856a4`) — abu **success** (3/3). **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `8eede67a`.
│ +- **Nuo praėjusios publikavimo patikros (#996, 2026-12-18 17:25, 120 modulių):** moduliai **120 → 120** (nepakito), užduotys 535 → 535, garso įrašai 9530 → 9530; nuo `cb98f23f` pasikeitė tik `research/wiki/changelog.md`, `scripts/known_task_identity.json` (priėmimas #996) ir `agents/log/leidejas-2026-12-18T1708.md` — publikuojamas turinys, assets ir sąsaja nepakitę.
│ +- **Vartai:** `python3 scripts/validate_content.py --grade 1 --strict` → 0 klaidų / 0 įspėjimų (rc 0); `python3 scripts/check_registry.py --grade 1` → kryptys 9 · index 120 · failai 120 · užduotys 535 (optional 120) · sim 120 · path 120 · našlaičiai 0 · PROBLEMŲ 0 (rc 0).
│ +- **Failai:** šis įrašas, `agents/state.json` (`last_publish_check_997`, gitignored). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-18 (17:25) — Publikavimo patikra #996: **ištaisyta** — 120/120 sutampa; užduočių tapatybė priimta sąmoningai po #995 formuluočių perrašymo
│
│ agents/state.json
│ @@ -105,6 +105,33 @@
│        "description": "Tiria naujus metodus ir tyrimus, papildo research/wiki/",
│        "cadence": "pirmadieniais"
│      }
│ +  },
│ +  "last_publish_check_997": {
│ +    "date": "2026-12-18T19:42:00+02:00",
│ +    "run_id": 997,
│ +    "role": "publikavimo-agentas",
│ +    "head_sha": "8eede67a",
│ +    "main_sha": "8eede67a",
│ +    "unpushed_commits": 0,
│ +    "behind_commits": 0,
│ +    "modules_local": 120,
│ +    "modules_live": 120,
│ +    "verdict": "sutampa",
│ +    "check_published": "rc 0 (--json): verdict.ok true, label sutampa, reasons []; local 120 / published 120; missing_on_live 0, hidden_locally 0, not_in_path 0, orphan_files 0, path_unpinned 0, path_reordered 0, path_differs 0, path_inserted_midsequence 0, task_identity_changed 0, task_identity_unpinned 0, task_identity_modules 120, task_identity_pinned 120, shell_version_unstamped 0, js_import_unstamped 0, shell_version_values [\"8eede67a\"] (viena reikšmė), live_version = repo_version = deploy_live_version = 8eede67a, deploy_pending false, deploy_waited 0, progress_key suprask:progress:v1 (nepakitęs), unpushed_commits 0, behind_commits 0, garso įrašai 9530/9530 pasiekiami ir 9530/9530 = Content-Length, vardo maišas 9530/9530, publikuojami failai 9674 visi matuoti, seka 120/120 (known_path_order 2026-12-18T11:49:04+02:00), užduočių tapatybė 120/120",
│ +    "http_codes": {
│ +      "daile/07-skulptura-turi-daug-pusiu.json": "200 (7988 B, sha256 54f55191… = repo)",
│ +      "lietuviu-kalba/04-kaip-zmones-sveikinasi.json": "200 (6242 B, sha256 b0b43e0a… = repo)",
│ +      "matematika/07-desningumai.json": "200 (6696 B, sha256 42e085a6… = repo)",
│ +      "daile/99-nera.json": "404 (neigiama kontrolė)",
│ +      "content/lt/grade-01/index.json": "200 (41303 B, sha256 7842df0a… = repo; 120 modulių = repo)",
│ +      "index.html": "200, viena žymė ?v=8eede67a"
│ +    },
│ +    "pages_yml": "3/3 success: 50326305643 (8eede67a), 50322923491 (cb98f23f), 50317501045 (c10856a4)",
│ +    "since_previous": "moduliai 120→120; nuo #996 (8eede67a) nepakito nieko publikuojamo: tik research/wiki/changelog.md, scripts/known_task_identity.json (priėmimas #996), agents/log/leidejas-2026-12-18T1708.md",
│ +    "gates": "validate_content --grade 1 --strict 0/0 rc 0; check_registry --grade 1 kryptys 9 · index 120 · failai 120 · užduotys 535 (optional 120) · sim 120 · path 120 · našlaičiai 0 · PROBLEMŲ 0",
│ +    "decision": "sutampa",
│ +    "changelog": "research/wiki/changelog.md — 2026-12-18 (19:42)",
│ +    "touched": "research/wiki/changelog.md; agents/state.json (gitignored)"
│    },
│    "last_publish_check_983": {
│      "date": "2026-12-18T06:29:00+02:00",
Foninis `check_published.py --json` bėgimas baigėsi kodu 0 — sutampa su jau pateikta ataskaita (rc 0, 120/120, sutampa). Daugiau darbų nėra.

## klaidos

```
session_id: local-edc3d4a74e8647c4d40624b37b60773b4058a8986d8544a53c53d551a1b510ea
```
