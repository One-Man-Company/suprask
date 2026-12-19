# publikavimo-agentas — 2026-12-19T0621

- paleidimas: #1004 (manual)
- trukmė: 473s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash
- backlog: išstumta 1 commit'ų

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,15 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-19 (06:27) — Publikavimo patikra #1004: sutampa 121/121 · repo = gyva svetainė = `59f86e2b` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 121 / paskelbta 121), nieko nereikėjo taisyti.** `python3 scripts/check_published.py --json` → rc 0, `verdict.ok = true`, `verdict.label = "sutampa"`, `verdict.reasons = []`; `local 121` / `published 121`; `missing_on_live 0`, `hidden_locally 0`, `not_in_path 0`, `orphan_files 0`, `path_unpinned 0`, `path_reordered 0`, `path_differs 0`, `path_inserted_midsequence 0`, `task_identity_changed 0`, `task_identity_unpinned 0`, `task_identity_modules 121`, `task_identity_pinned 121`, `shell_version_unstamped 0`, `js_import_unstamped 0`, kodo nuorodos su `?v=`: 3/3 (`shell_count 19`), JS importai su `?v=`: 25/25 (16 failų), `shell_version_values ["59f86e2b"]` (viena reikšmė, ne mišri), `live_version = repo_version = deploy_live_version = 59f86e2b`, `deploy_pending false`, `deploy_waited 31`, `progress_key suprask:progress:v1` (nepakitęs), `unpushed_commits 0`, `behind_commits 0`, garso įrašai 9628/9628 pasiekiami ir 9628/9628 = Content-Length, vardo maišas 9628/9628, publikuojami failai 9773 visi matuoti, seka 121/121 (`scripts/known_path_order.json`, 2026-12-18T23:09:30+02:00), užduočių tapatybė 121/121, `cdn_stale 0`. Pervadintas ID (1) — `03-sakinio-tvarka → 03-sakinio-zodziai`, migracija P1–P8 įvykdyta (anksčiau užregistruota), ne klaida.
│ +- **HTTP (šio bėgimo realios užklausos, 06:26):** `lietuviu-kalba/20-kalbos-vartojimo-tyrimas.json` **200** (8 665 B, sha256 `3ef8bddf…` = repo) · `daile/07-skulptura-turi-daug-pusiu.json` **200** (8 000 B, sha256 `8657abf1…` = repo) · `lietuviu-kalba/04-kaip-zmones-sveikinasi.json` **200** (6 242 B, sha256 `b0b43e0a…` = repo) · **neigiama kontrolė** `daile/99-nera.json` **404**. Gyvas `content/lt/grade-01/index.json` **200** (41 677 B, sha256 `fcc16858…` = repo baitai); gyvas `index.html` neša tik vieną žymę `?v=59f86e2b` (2 nuorodos).
│ +- **Deploymentas:** `pages.yml` prie HEAD `59f86e2b` (`50442763567`) — **success**, 2026-12-19T04:21:14Z; prieš jį `50391369259` (`c183f464`) — **success**. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `59f86e2b`.
│ +- **Nuo praėjusios publikavimo patikros (#1002, 2026-12-18 23:22, 121 modulių, `09dc997a`):** moduliai **121 → 121** (nepakito), užduotys 539 → 539, garso įrašai 9628 → 9628; vienintelis naujas commit `59f86e2b` — tik `agents/log/tikrintojas-2026-12-19T0552.md` (sistemos likutis prieš paleidimą; #1003 tikrintojas, 0 klaidų); publikuojamas turinys, assets ir sąsaja nepakitę.
│ +- **Vartai:** `python3 scripts/validate_content.py --grade 1 --strict` → 0 klaidų / 0 įspėjimų (rc 0); `python3 scripts/check_registry.py --grade 1` → kryptys 9 · index 121 · failai 121 · užduotys 539 (optional 121) · sim 121 · path 121 · našlaičiai 0 · PROBLEMŲ 0 (rc 0); `python3 scripts/check_docs_facts.py` → 0 klaidų / 0 įspėjimų (rc 0).
│ +- **Failai:** šis įrašas, `agents/state.json` (`last_publish_check_1004`, gitignored). `scripts/known_path_order.json`, `scripts/known_task_identity.json` — nepakito (nereikėjo, 121/121 abu); `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-18 (23:22) — Publikavimo patikra #1002: **ištaisyta** — 121/121 sutampa; naujas `20-kalbos-vartojimo-tyrimas` nebuvo maršruto sekoje ir užduočių tapatybėje (užfiksuota #1002)
│
Sprendimas: sutampa (repo 121 / paskelbta 121). ĮGYVENDINTA eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.

check_published.py --json (pilnas bėgimas):
- rc 0, verdict.ok true, label "sutampa", reasons []
- local 121 / published 121; missing_on_live 0, hidden_locally 0, not_in_path 0, orphan_files 0
- path_unpinned 0, path_reordered 0, path_differs 0, path_inserted_midsequence 0 (seka 121/121, known_path_order 2026-12-18T23:09:30+02:00)
- task_identity_changed 0, task_identity_unpinned 0 (121/121)
- shell_version_unstamped 0, js_import_unstamped 0 (kodo nuorodos ?v= 3/3, JS importai 25/25), shell_version_values ["59f86e2b"] (viena reikšmė)
- live_version = repo_version = deploy_live_version = 59f86e2b; deploy_pending false, deploy_waited 31
- progress_key suprask:progress:v1 nepakitęs; unpushed_commits 0, behind_commits 0 (HEAD = origin/main = 59f86e2b)
- garso įrašai 9628/9628 pasiekiami ir 9628/9628 = Content-Length; vardo maišas 9628/9628; publikuojami failai 9773 visi matuoti; cdn_stale 0
- Pervadintas ID 03-sakinio-tvarka -> 03-sakinio-zodziai: migracija P1–P8 įvykdyta, ne klaida

HTTP (šio bėgimo realios užklausos):
- 200 lietuviu-kalba/20-kalbos-vartojimo-tyrimas.json (8665 B, sha256 3ef8bddf = repo)
- 200 daile/07-skulptura-turi-daug-pusiu.json (8000 B, sha256 8657abf1 = repo)
- 200 lietuviu-kalba/04-kaip-zmones-sveikinasi.json (6242 B, sha256 b0b43e0a = repo)
- 404 daile/99-nera.json (neigiama kontrolė)
- 200 content/lt/grade-01/index.json (41677 B, sha256 fcc16858 = repo); gyvas index.html neša vieną žymę ?v=59f86e2b

Vartai: validate_content --grade 1 --strict 0 klaidų / 0 įspėjimų rc 0; check_registry --grade 1 kryptys 9 · index 121 · failai 121 · užduotys 539 (optional 121) · sim 121 · path 121 · našlaičiai 0 · PROBLEMŲ 0 rc 0; check_docs_facts 0/0 rc 0. pages.yml prie 59f86e2b (50442763567) success.

Nuo #1002 nepakito: moduliai 121, užduotys 539, garso įrašai 9628; vienintelis naujas commit 59f86e2b — tik tikrintojo #1003 logas.

Pakeistas failas: research/wiki/changelog.md (naujas įrašas 2026-12-19 06:27); agents/state.json papildytas last_publish_check_1004 (gitignored). content/**, assets/**, scripts/known_*.json neliesti.

## klaidos

```
session_id: local-70aafacba3f82e1398879c98dfd8e7a82fd0ad6a5ad674a9ec23cf173b7898bc
```
