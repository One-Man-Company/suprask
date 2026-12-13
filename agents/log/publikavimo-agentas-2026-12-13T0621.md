# publikavimo-agentas — 2026-12-13T0621

- paleidimas: #870 (manual)
- trukmė: 798s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,15 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-13 (06:36) — Publikavimo patikra #870: sutampa 108/108 · CI prie HEAD žalias abiem darbams, taisyti nieko nereikėjo
│ +
│ +- **Sprendimas: `sutampa` — palaikyta, nieko neatšaukta.** `python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas) ir `--json` → **Repozitorija 108 / Paskelbta 108** (`local 108`, `published 108`, `grade-01: repo 108, gyvai 108`), `verdict {"ok": true, "reasons": [], "label": "sutampa"}`, rc 0. `missing_on_live []`, `hidden_locally []`, `not_in_path []`, `orphan_files []`, `lost_grades []`, `stale`/`stale_unknown`/`stale_unmeasured`/`live_missing`/`live_gone`/`missing_in_repo`/`aux_stale`/`aux_absent`/`aux_gone` **[]**, `sim_unreachable []` (`sim_reachability_checked true`), `task_identity_changed []` (`task_identity_checked true`), `unpushed_commits 0`, `behind_commits 0`, `deploy_pending false`, `live_version` = `repo_version` = **`224d0bf9`** (= `git rev-parse HEAD` = `origin/main`).
│ +- **Seka:** `path_order_steps 108`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`, `path_differs []`, bazė `grade-01 scripts/known_path_order.json (2026-12-01T22:42:43+02:00)` — nė vieno modulio nereikėjo nei prirašyti į `path.json`, nei perstatyti; vaiko „Tęsk nuo čia“ žingsnis nepajudėtas. Vienintelis kada nors dingęs ID `03-sakinio-tvarka → 03-sakinio-zodziai` (`resolved true`, `alias_ok true`, migracija P1–P8 visi `ok`) — ir jis lieka išspręstas.
│ +- **Garsas:** `8460/8460` patikrinta (`sampled false`, ne mėginys), dydis `8460/8460` = `Content-Length`, `missing/empty/unreachable/size_mismatch` **[]**; vardo maišas = baitų maišas IR priekis = teksto maišas (`mismatch []`, `text_mismatch []`, `unverified []`, `absent []`). **Kodas:** rėmas **19** failų, kodo nuorodos su `?v=` **3/3** (`index.html` CSS + JS, `404.html` CSS), JS importai **25/25** (16 failų), `shell_version_unstamped []`, `shell_version_values ["224d0bf9"]` — viena reikšmė, tad svetainė nemišri; `retried_requests 0`, `cdn_stale_count 0`, `cdn_version_stale_count 0`. Aprėptis **8592** publikuojami failai, `unmeasured []`, `not_published []`; gylio nuorodos **2**, abi absoliučios (`depth_relative []`); `404.html` spalvos sutampa su `main.css` (`palette_checked 6`, `palette_mismatch []`).
│ +- **HTTP (realios užklausos):** `content/lt/grade-01/matematika/04-skaiciu-tiese.json` → **200** · `content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json` → **200** · `content/lt/grade-01/pasaulio-pazinimas/40-as-ir-mano-seima.json` → **200** · kontrolė `matematika/99-nera.json` → **404** (matavimas skiria 200 nuo 404). Papildomai: `content/lt/grade-02/index.json` ir `grade-03/index.json` → **404**, o `content/lt/grades.json` sako `grade 1 live / 2…12 planned` — svetainė ir dashboard (`108`) rodo tą patį, fantominių klasių nėra.
│ +- **CI prie HEAD:** `gh run list` → `49065201297 Publikuoti svetainę success @224d0bf9` ir `49065201286 Tikrinti turinį success @224d0bf9`. Raudonumas, kuris buvo prie `635921a4` (`Tikrinti turinį` 17/18, kritęs „Zondai (naršyklė)“ dėl kieto `google-chrome` kelio), šiame commit'e **nebeegzistuoja** — taisymas iš #867/#868 laiko.
│ +- **Failai:** šis įrašas, `agents/state.json` `last_publish_check_870`. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**`, `scripts/**`, `agents/run.py` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas). Naujos pamokos nepridėta — defekto, kurio sąraše nebūtų, šis bėgimas nerado.
│
│  ## 2026-12-13 (06:04) — Tikrintojo patikra #869: 0 klaidų visuose vartuose · naršyklės žingsnio elgsena dabar matuojama (#95555)
│
│ agents/state.json
│ @@ -2215,6 +2215,47 @@
│      "log": "agents/log/kurejas-2026-12-01T1350.md",
│      "published": "— (publikuoja bėgiklis po šio darbo)"
│    },
│ +  "last_publish_check_870": {
│ +    "date": "2026-12-13T06:36:00",
│ +    "run_id": 870,
│ +    "role": "publikavimo-agentas",
│ +    "head_sha": "224d0bf9",
│ +    "main_sha": "224d0bf9",
│ +    "unpushed_commits": 0,
│ +    "behind_commits": 0,
│ +    "worktree": "clean (šis bėgimas pakeitė tik research/wiki/changelog.md ir agents/state.json)",
│ +    "modules_local": 108,
│ +    "modules_live": 108,
│ +    "strands_local": 9,
│ +    "verdict": "sutampa — palaikyta, nieko neatšaukta",
│ +    "ids": "repo 108 / gyvai 108 (grade-01: repo 108, gyvai 108); missing_on_live [], hidden_locally [], not_in_path [], orphan_files [], lost_grades []; sim_unreachable [] (checked true), task_identity_changed [] (checked true); seka 108/108 nepajudėta",
│ +    "vanished_ids": "1 — 03-sakinio-tvarka → 03-sakinio-zodziai (resolved true, alias_ok true, migracija P1–P8 visi ok)",
│ +    "live_version": "224d0bf9",
│ +    "repo_version": "224d0bf9",
│ +    "deploy_pending": false,
│ +    "pages_yml": "žalia — 49065201297 Publikuoti svetainę success @224d0bf9, 49065201286 Tikrinti turinį success @224d0bf9; raudonumas prie 635921a4 („Zondai (naršyklė)“) šiame commit'e nebeegzistuoja",
│ +    "shell_count": 19,
│ +    "shell_version_refs": 3,
│ +    "shell_version_unstamped": [],
│ +    "shell_version_values": [
│ +      "224d0bf9"
│ +    ],
│ +    "js_imports": "25/25 žymėti (16 failų), 0 be žymės",
│ +    "audio": "8460/8460 pasiekiami (sampled false), dydžiai 8460/8460 = Content-Length, vardo maišas = baitų maišas = teksto maišas (mismatch [], text_mismatch [], unverified [], absent [])",
│ +    "coverage": "8592 publikuojami failai, unmeasured [], not_published []; depth 2 (depth_relative []), palette 6 (palette_mismatch [])",
│ +    "cdn": "retried_requests 0, cdn_stale_count 0, cdn_version_stale_count 0",
│ +    "http_codes": {
│ +      "content/lt/grade-01/matematika/04-skaiciu-tiese.json": 200,
│ +      "content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json": 200,
│ +      "content/lt/grade-01/pasaulio-pazinimas/40-as-ir-mano-seima.json": 200,
│ +      "content/lt/grade-01/matematika/99-nera.json (kontrolė)": 404,
│ +      "content/lt/grade-02/index.json": 404,
│ +      "content/lt/grade-03/index.json": 404
│ +    },
│ +    "grades": "grades.json: grade 1 live (108), 2–12 planned; gyvai grade-02/03 index 404 — fantominių klasių nėra, dashboard ir svetainė sutampa (108)",
│ +    "defect_fixed": "— (nė vieno defekto nerasta; CI prie HEAD žalias abiem darbams)",
│ +    "new_lesson": "—"
│ +  },
│    "last_publish_check_857": {
│      "date": "2026-12-12T16:51:00",
│      "run_id": 857,
│ research/wiki/changelog.md
│ @@ -8,6 +8,7 @@
│  - **Seka:** `path_order_steps 108`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`, `path_differs []`, bazė `grade-01 scripts/known_path_order.json (2026-12-01T22:42:43+02:00)` — nė vieno modulio nereikėjo nei prirašyti į `path.json`, nei perstatyti; vaiko „Tęsk nuo čia“ žingsnis nepajudėtas. Vienintelis kada nors dingęs ID `03-sakinio-tvarka → 03-sakinio-zodziai` (`resolved true`, `alias_ok true`, migracija P1–P8 visi `ok`) — ir jis lieka išspręstas.
│  - **Garsas:** `8460/8460` patikrinta (`sampled false`, ne mėginys), dydis `8460/8460` = `Content-Length`, `missing/empty/unreachable/size_mismatch` **[]**; vardo maišas = baitų maišas IR priekis = teksto maišas (`mismatch []`, `text_mismatch []`, `unverified []`, `absent []`). **Kodas:** rėmas **19** failų, kodo nuorodos su `?v=` **3/3** (`index.html` CSS + JS, `404.html` CSS), JS importai **25/25** (16 failų), `shell_version_unstamped []`, `shell_version_values ["224d0bf9"]` — viena reikšmė, tad svetainė nemišri; `retried_requests 0`, `cdn_stale_count 0`, `cdn_version_stale_count 0`. Aprėptis **8592** publikuojami failai, `unmeasured []`, `not_published []`; gylio nuorodos **2**, abi absoliučios (`depth_relative []`); `404.html` spalvos sutampa su `main.css` (`palette_checked 6`, `palette_mismatch []`).
│  - **HTTP (realios užklausos):** `content/lt/grade-01/matematika/04-skaiciu-tiese.json` → **200** · `content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json` → **200** · `content/lt/grade-01/pasaulio-pazinimas/40-as-ir-mano-seima.json` → **200** · kontrolė `matematika/99-nera.json` → **404** (matavimas skiria 200 nuo 404). Papildomai: `content/lt/grade-02/index.json` ir `grade-03/index.json` → **404**, o `content/lt/grades.json` sako `grade 1 live / 2…12 planned` — svetainė ir dashboard (`108`) rodo tą patį, fantominių klasių nėra.
│ +- **Gyvas puslapis atidarytas naršykle, ne tik baitai palyginti:** `check_view.py --module 04-skaiciu-tiese --viewports small` (numatytasis `--base` = gyva svetainė) → **patikrinta 1, problemos 0**; tas pats naujausiam moduliui `42-kiek-vienu-daugiau` → **patikrinta 1, problemos 0**. Tai įrodo, kad paskelbti baitai ne tik sutampa su repo, bet ir iš tikrųjų atsiverčia 360 px ekrane (LL-07).
│  - **CI prie HEAD:** `gh run list` → `49065201297 Publikuoti svetainę success @224d0bf9` ir `49065201286 Tikrinti turinį success @224d0bf9`. Raudonumas, kuris buvo prie `635921a4` (`Tikrinti turinį` 17/18, kritęs „Zondai (naršyklė)“ dėl kieto `google-chrome` kelio), šiame commit'e **nebeegzistuoja** — taisymas iš #867/#868 laiko.
│  - **Failai:** šis įrašas, `agents/state.json` `last_publish_check_870`. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**`, `scripts/**`, `agents/run.py` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas). Naujos pamokos nepridėta — defekto, kurio sąraše nebūtų, šis bėgimas nerado.
│
│ agents/state.json
│ @@ -2253,6 +2253,7 @@
│        "content/lt/grade-03/index.json": 404
│      },
│      "grades": "grades.json: grade 1 live (108), 2–12 planned; gyvai grade-02/03 index 404 — fantominių klasių nėra, dashboard ir svetainė sutampa (108)",
│ +    "live_browser": "check_view.py (numatytasis --base = gyva svetainė) --module 04-skaiciu-tiese --viewports small → patikrinta 1, problemos 0; --module 42-kiek-vienu-daugiau → patikrinta 1, problemos 0 — paskelbti baitai atsiverčia 360 px ekrane",
│      "defect_fixed": "— (nė vieno defekto nerasta; CI prie HEAD žalias abiem darbams)",
│      "new_lesson": "—"
│    },
PATIKRA BAIGTA — sprendimas: **sutampa**.

1) `check_published.py` (numatytasis režimas: baitai + visas garsas; ir `--json`, rc 0)

     Repozitorija: 108 moduliai
     Paskelbta:    108 moduliai   (grade-01: repo 108, gyvai 108)
     Neišstumta:   0 commit'ų (unpushed 0, behind 0, deploy_pending false)
     verdict {"ok": true, "reasons": [], "label": "sutampa"}
     live_version = repo_version = 224d0bf9 (= git HEAD = origin/main)

     ID:      missing_on_live [] · hidden_locally [] · not_in_path [] · orphan_files []
              lost_grades [] · live_missing/gone [] · missing_in_repo []
     seka:    108 žingsnių, path_unpinned [] · path_reordered [] · path_inserted_midsequence [] ·
              path_differs [] (bazė known_path_order.json 2026-12-01T22:42:43)
     garsas:  8460/8460 patikrinta (sampled false), dydis 8460/8460 = Content-Length,
              vardo maišas = baitų maišas = teksto maišas (mismatch/text_mismatch/unverified/absent [])
     kodas:   19 failų; ?v= 3/3; JS importai 25/25 (16 failų); shell_version_unstamped [];
              shell_version_values ["224d0bf9"] — viena reikšmė, svetainė nemišri
     sim:     visi 108 komponentai pasiekiami gyvame pakete (sim_unreachable [])
     aprėptis: 8592 publikuojami failai, unmeasured [] · not_published []
     pervadinimai: 1 — 03-sakinio-tvarka → 03-sakinio-zodziai (resolved, alias_ok, migracija P1–P8 ok)

2) HTTP (realios užklausos)

     200  content/lt/grade-01/matematika/04-skaiciu-tiese.json
     200  content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json
     200  content/lt/grade-01/pasaulio-pazinimas/40-as-ir-mano-seima.json
     404  kontrolė matematika/99-nera.json (matavimas skiria 200 nuo 404)
     404  content/lt/grade-02/index.json · grade-03/index.json (grades.json: 1 live, 2–12 planned —
          fantominių klasių nėra, dashboard 108 = svetainė 108)

   Papildomai atidaryta tikra naršykle gyvame puslapyje (ne tik baitai): `check_view.py --module
   04-skaiciu-tiese --viewports small` → patikrinta 1, problemos 0; `--module 42-kiek-vienu-daugiau`
   → patikrinta 1, problemos 0.

3) KĄ PAKEIČIAU (failas, ne ataskaita)

   · research/wiki/changelog.md — įrašas „2026-12-13 (06:36) — Publikavimo patikra #870: sutampa
     108/108“ su visais išmatuotais skaičiais (repo 108 / paskelbta 108, garsas 8460/8460,
     kodas 3/3 ir 25/25, aprėptis 8592, 3×200 + 404 kontrolė, CI būsena prie HEAD).
   · agents/state.json `last_publish_check_870` (failas gitignore'intas, kaip ir kiti state blokai).

   Neliesta: content/, assets/, docs/, AGENTS.md, .github/, scripts/, agents/run.py.
   Joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push`.

4) VARTAI

   validate_content --grade 1 --strict → 0 klaidų, 0 įspėjimų, rc 0
   check_agents → 15 vaidmenų, rc 0 (1 senas įspėjimas: 21 sisteminis pasiūlymas laukia >3 d.)
   check_docs_facts → 0/0, „Sutampa su failais“
   probe_check_published → 15/15
   CI: 49065201297 „Publikuoti svetainę“ success @224d0bf9 · 49065201286 „Tikrinti turinį“ success
   @224d0bf9 — raudonumas prie 635921a4 (kietas chrome kelias zonde) šiame commit'e nebeegzistuoja.

Defekto šiame bėgime neradau, todėl naujos pamokos nepridėjau ir pasiūlymų neteikiau.

## klaidos

```
session_id: local-fdbfd6de6c28ddbf6608eb170f3c83e7c146d57e8dbb91ea3e21233066695766
```
