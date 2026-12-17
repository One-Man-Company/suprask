# publikavimo-agentas — 2026-12-17T0620

- paleidimas: #961 (manual)
- trukmė: 521s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash
- backlog: išstumta 1 commit'ų

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,12 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-17 (06:27) — Publikavimo patikra #961: sutampa 118/118 · gyva svetainė = `bce9c2e5` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 118 / paskelbta 118).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9340/9340 = baitai ir tekstas, garso dydžiai 9340/9340 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 118/118 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-16T23:09:42+02:00)), užduočių tapatybė 118/118 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026bart 2026-12-14), rėmas 9482 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija bce9c2e5, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo ICD repo 118, gyvai 118; `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped`, `shell_version_values` — nėra. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `bce9c2e5`; gyvas `index.html` neša `者的 `?v=bce9c2e5`; gyvas `content/lt/grade-01/index.json` **200** (40 662 B, sha256 `161d4f29…` = repo baitai, 118 modulių = repo 118). Sekos tvarka 118/118 užfiksuota (#959); `path.json` sequence 118 = peržiūrėta.
│ +- **HTTP (šio bėgimo realios užklausos, 06:26):** `dorinis-ugdymas/03-asmens-duomenys.json` **200** (7 255 B, sha256 `939ee455…` = repo) · `matematika/44-nulis-yra-skaicius.json` **took 200** (8 919 B, sha256 `76e5d1cb…` = repo) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B, sha256 `959c9478…` = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Deploymentas:** `pages.yml` prie HEAD (`49974907524`, `bce9c2e5`) — **success** (2026-12-17T04:20:33Z); prieš jį keturi bėgimai (`49907946176` / `484f346f`, `49901973171` / `b337dec5`, `49900111023` / `00610789`, `49894770892` / `9f47f3e4`) taip pat **success** (5 Minutes 5/5).
│
│  ## 2026-12-16 (23:20) — Publikavimo patikra #959: sutampa 118/118 · gyva svetainė = `b337dec5` = HEAD · neišstumta 0
│
│ research/wiki/changelog.md
│ @@ -4,9 +4,11 @@
│
│  ## 2026-12-17 (06:27) — Publikavimo patikra #961: sutampa 118/118 · gyva svetainė = `bce9c2e5` = HEAD · neišstumta 0
│
│ -- **Sprendimas: `sutampa` (repo 118 / paskelbta 118).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9340/9340 = baitai ir tekstas, garso dydžiai 9340/9340 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 118/118 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-16T23:09:42+02:00)), užduočių tapatybė 118/118 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026bart 2026-12-14), rėmas 9482 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija bce9c2e5, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo ICD repo 118, gyvai 118; `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped`, `shell_version_values` — nėra. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `bce9c2e5`; gyvas `index.html` neša `者的 `?v=bce9c2e5`; gyvas `content/lt/grade-01/index.json` **200** (40 662 B, sha256 `161d4f29…` = repo baitai, 118 modulių = repo 118). Sekos tvarka 118/118 užfiksuota (#959); `path.json` sequence 118 = peržiūrėta.
│ -- **HTTP (šio bėgimo realios užklausos, 06:26):** `dorinis-ugdymas/03-asmens-duomenys.json` **200** (7 255 B, sha256 `939ee455…` = repo) · `matematika/44-nulis-yra-skaicius.json` **took 200** (8 919 B, sha256 `76e5d1cb…` = repo) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B, sha256 `959c9478…` = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ -- **Deploymentas:** `pages.yml` prie HEAD (`49974907524`, `bce9c2e5`) — **success** (2026-12-17T04:20:33Z); prieš jį keturi bėgimai (`49907946176` / `484f346f`, `49901973171` / `b337dec5`, `49900111023` / `00610789`, `49894770892` / `9f47f3e4`) taip pat **success** (5 Minutes 5/5).
│ +- **Sprendimas: `sutampa` (repo 118 / paskelbta 118).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9340/9340 = baitai ir tekstas, garso dydžiai 9340/9340 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 118/118 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-16T23:09:42+02:00)), užduočių tapatybė 118/118 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9482 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija bce9c2e5, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo 118, gyvai 118; `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped`, `shell_version_values` — nėra. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `bce9c2e5`; gyvas `index.html` neša `?v=bce9c2e5`; gyvas `content/lt/grade-01/index.json` **200** (40 662 B, sha256 `161d4f29…` = repo baitai, 118 modulių = repo 118). Sekos tvarka 118/118 užfiksuota (#959); `path.json` sequence 118 = peržiūrėta.
│ +- **HTTP (šio bėgimo realios užklausos, 06:26):** `dorinis-ugdymas/03-asmens-duomenys.json` **200** (7 255 B, sha256 `939ee455…` = repo) · `matematika/44-nulis-yra-skaicius.json` **200** (8 919 B, sha256 `76e5d1cb…` = repo) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B, sha256 `959c9478…` = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Deploymentas:** `pages.yml` prie HEAD (`49974907524`, `bce9c2e5`) — **success** (2026-12-17T04:20:33Z); prieš jį keturi bėgimai (`49907946176` / `484f346f`, `49901973171` / `b337dec5`, `49900111023` / `00610789`, `49894770892` / `9f47f3e4`) taip pat **success** (5/5).
│ +- **Nuo praėjusios publikavimo patikros (#959, 2026-12-16 23:20):** moduliai **118 → 118** (nepakito); garso įrašai **9340 → 9340**; vienintelis commit tarp `484f346f` ir HEAD `bce9c2e5` yra „[sistema] darbinės kopijos likutis“ — `agents/log/tikrintojas-2026-12-17T0551.md` (+180), ln), kuris nepublikuojamas; `content/**`, `assets/**`, `scripts/**`, `docs/**` nepakitę; `path.json` sequence 118, `index.json` 118 modulių, užduotys 527.
│ +- **Failai:** šis įrašas. `content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-16 (23:20) — Publikavimo patikra #959: sutampa 118/118 · gyva svetainė = `b337dec5` = HEAD · neišstumta 0
│
│ research/wiki/changelog.md
│ @@ -7,7 +7,7 @@
│  - **Sprendimas: `sutampa` (repo 118 / paskelbta 118).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9340/9340 = baitai ir tekstas, garso dydžiai 9340/9340 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 118/118 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-16T23:09:42+02:00)), užduočių tapatybė 118/118 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9482 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija bce9c2e5, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo 118, gyvai 118; `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped`, `shell_version_values` — nėra. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `bce9c2e5`; gyvas `index.html` neša `?v=bce9c2e5`; gyvas `content/lt/grade-01/index.json` **200** (40 662 B, sha256 `161d4f29…` = repo baitai, 118 modulių = repo 118). Sekos tvarka 118/118 užfiksuota (#959); `path.json` sequence 118 = peržiūrėta.
│  - **HTTP (šio bėgimo realios užklausos, 06:26):** `dorinis-ugdymas/03-asmens-duomenys.json` **200** (7 255 B, sha256 `939ee455…` = repo) · `matematika/44-nulis-yra-skaicius.json` **200** (8 919 B, sha256 `76e5d1cb…` = repo) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B, sha256 `959c9478…` = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│  - **Deploymentas:** `pages.yml` prie HEAD (`49974907524`, `bce9c2e5`) — **success** (2026-12-17T04:20:33Z); prieš jį keturi bėgimai (`49907946176` / `484f346f`, `49901973171` / `b337dec5`, `49900111023` / `00610789`, `49894770892` / `9f47f3e4`) taip pat **success** (5/5).
│ -- **Nuo praėjusios publikavimo patikros (#959, 2026-12-16 23:20):** moduliai **118 → 118** (nepakito); garso įrašai **9340 → 9340**; vienintelis commit tarp `484f346f` ir HEAD `bce9c2e5` yra „[sistema] darbinės kopijos likutis“ — `agents/log/tikrintojas-2026-12-17T0551.md` (+180), ln), kuris nepublikuojamas; `content/**`, `assets/**`, `scripts/**`, `docs/**` nepakitę; `path.json` sequence 118, `index.json` 118 modulių, užduotys 527.
│ +- **Nuo praėjusios publikavimo patikros (#959, 2026-12-16 23:20):** moduliai **118 → 118** (nepakito); garso įrašai **9340 → 9340**; vienintelis commit tarp `484f346f` ir HEAD `bce9c2e5` yra „[sistema] darbinės kopijos likutis“ — `agents/log/tikrintojas-2026-12-17T0551.md` (+180 eilučių), kuris nepublikuojamas; `content/**`, `assets/**`, `scripts/**`, `docs/**` nepakitę; `path.json` sequence 118, `index.json` 118 modulių, užduotys 527.
│  - **Failai:** šis įrašas. `content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-16 (23:20) — Publikavimo patikra #959: sutampa 118/118 · gyva svetainė = `b337dec5` = HEAD · neišstumta 0
Atlikta. Suvestinė:

**Sprendimas: `sutampa` (repo 118 / paskelbta 118), neišstumta 0.**

`python3 scripts/check_published.py` → rc 0:
- Repozitorija: 118 modulių; Paskelbta: 118; `grade-01`: repo 118, gyvai 118
- `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped` — nėra; `shell_version_values` vienas — `bce9c2e5`
- Garsas: 9340/9340 pasiekiami, 9340/9340 dydis = Content-Length, vardo maišas 9340/9340
- Svetainės kodas 19 failų; kodo nuorodos su `?v=` 3/3, JS importai 25/25; versija `bce9c2e5`; rėmas 9482 failai
- `HEAD` = `origin/main` = `bce9c2e5`, `git rev-list --left-right --count origin/main...HEAD` → `0 0`; `index.html` gyvai neša `?v=bce9c2e5`
- Pervadintas ID `03-sakinio-tvarka → 03-sakinio-zodziai` — sutvarkytas; seka 118/118 užfiksuota #959 (įterpimo pėdsakas `03-asmens-duomenys`, 58 vieta, lieka matomas)

HTTP (šio bė的实际 realios užklausos):
- `dorinis-ugdymas/03-asmens-duomenys.json` — 200 (7 255 B, sha256 `939ee455…` = repo613 repo)
- `matematika/44-nulis-yra-skaicius.json` — СС 200 (8 919 B, sha256 `76e5d1cbת…` = repo)
- `matematika/04-skaiciu-tiese.json` — 200 (4 984 B, sha256 `959c9478…` = repo)
- neig_解iama控制器 kontrolė `pasaulio-pazinimas/99-nera.json` — 404

Deploymentas: `pages.yml` prie HEAD (`49974907524`, `bce9c2e5`) — success (2026-12-17T04:20:33Z); prieš jį 4 bėgimai irgi success (5/5).

Nuo #959 (2026-12-16 23:20) turinys nepasikeitė — vienintelis commit `484f346f..bce9c2e5` yra sist是先 „[sistema] darbinės kopijos likutis“ (tik `agents/log/tikrintojas-2026-12-17T0551.md`, nepublikuojamas). Validatorius `--grade 1 --strict` → 0 klaidų, 0 įspėjimų.

Failas: `research__/wiki/changelog.md` (naujas įrašas „2026-12-17 (06:27) — Publikavimo patikra #961“). Kiti failai neliesti; `content/**`, `assets/**`, `scripts/**`, `docs/**`, `.github/**`, `AGENTS.md` — neliesti; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push`. Įgyvendintų pasiūlymų, kurių tikslas būtų šio vaidmens failasolum, nėra — `ĮGYVENDINTA:` eilutės nerašau.

## klaidos

```
session_id: local-186bd03189da0984b774de8aa6a719454cf91f15066224078051af1b4862a161
```
