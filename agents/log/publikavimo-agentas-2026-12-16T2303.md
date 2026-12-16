# publikavimo-agentas — 2026-12-16T2303

- paleidimas: #959 (manual)
- trukmė: 1083s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash
- backlog: backlog'o nėra

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,16 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-16 (23:20) — Publikavimo patikra #959: sutampa 118/118 · gyva svetainė = `b337dec5` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 118 / paskelbta 118).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9340/9340 = baitai ir tekstas, garso dydžiai 9340/9340 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 118/118 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-16T23:09:42+02:00)), užduočių tapatybė 118/118 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9482 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija b337dec5, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo 118, gyvai 118; `missing_on_live`, `hidden_locally`, `not_in_path`, `shell_version_unstamped`, `shell_version_values` — nėra. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `b337dec5`; gyvas `index.html` neša `?v=b337dec5`; gyvas `content/lt/grade-01/index.json` **200** (40 662 B, 118 modulių = repo).
│ +- **Aprėpties užfiksavimas (#959).** Pirmas paleidimas rodė 2 geltonas spragas: `path_unpinned` ir `task_identity_unpinned` — 1 ID `03-asmens-duomenys` (118-as modulis, #952) neturėjo nei maršruto etalono, nei užduočių tapatybės. Paleista `python3 scripts/check_published.py --accept-order --apply --run-id 959` (117 → 118 ID; įterpta į maršruto vidurį, 58 vieta iš 118, prieš `15-laikas` — leidžiama, bet „kitas žingsnis“ pasislinko po jo einantiems; senų ID santykinė tvarka nepakito) ir `python3 scripts/check_task_identity.py --accept --apply --run-id 959` (118 modulių). Pakartotinis `check_published.py` → **rc 0**, `path_unpinned` / `task_identity_unpinned` — nėra; įterpimo pėdsakas lieka matomas (lyginta su `745e4fc5`). Pervadintas ID `03-sakinio-tvarka → 03-sakinio-zodziai` kaip ir anksčiau priimtas ir užregistruotas (migracija įvykdyta).
│ +- **HTTP (šio bėgimo realios užklausos, 23:10):** `dorinis-ugdymas/03-asmens-duomenys.json` **200** (7 255 B, sha256 `939ee455…` = repo) · `matematika/44-nulis-yra-skaicius.json` **200** (8 919 B, sha256 `76e5d1cb…` = repo) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B, sha256 `959c9478…` = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Deploymentas:** `pages.yml` prie HEAD (`49901973171`, `b337dec5`) — **success** (1m0s); prieš jį keturi bėgimai (`49900111023` / `00610789`, `49894770892` / `9f47f3e4`, `49892944542` / `bd2fda62`, `49891004435` / `c3fe5845`) taip pat **success** (5/5).
│ +- **Nuo praėjusios publikavimo patikros (#950, 117 modulių):** moduliai **117 → 118** — naujas `dorinis-ugdymas/03-asmens-duomenys` (#952, 4 užduotys, 527 užduotys iš 118 modulių); garso įrašai **9256 → 9340** (+84 mp3; `manifest.json` +84 raktai); pakeistos simuliacijos `pasaulis.js` (#953, #957, #958), `calba.js` (#954), `daile.js` (#955), `dorinis.js` (#952); dokumentų/tyrimų darbai `docs/ARCHITEKTURA.md`, `research/wiki/curriculum/backlog.json`, `grades/01/index.md`, `README.md`; nauji zondai `probe_dumai_reset.py`, `probe_kas_parasyta_reset.py`, `probe_raide_is_daliu_reset.py`; `sistemos-architektas` #951 (`agents/run.py`, `agents/system-journal.md`, `probe_deklaracijos_saltiniai.py`).
│ +- **Rasta, bet ne publikavimo defektas:** `Tikrinti turinį` CI paleidimas prie HEAD (`49901972938`) baigėsi `failure` — visi žingsniai su `continue-on-error` praneša `success`, o „Vartų suvestinė“ raudona. Vietoje atkurta: `python3 scripts/curriculum_backlog.py --check` → rc 1 („`modules_now`: faile 117, dabar 118“; 26.5.1 eilutėje `07-muzikinis-pokalbis` → `03-asmens-duomenys`). Tai `research/wiki/curriculum/backlog.json` / programos derinimo sritis (jau minima 2026-11-23 ir 2026-12-14 pasiūlymuose), svetainei nepakenkė — `pages.yml` success, gyvai 118/118.
│ +- **Failai:** `scripts/known_path_order.json` (118 ID, run #959), `scripts/known_task_identity.json` (118 modulių, run #959), šis įrašas. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-16 (19:42) — Publikavimo patikra #950: sutampa 117/117 · gyva svetainė = `70e7961c` = HEAD · neišstumta 0
│
Abu foniniai `check_published.py` paleidimai baigtos ir jau panaudotos: pirmas (iki aprėpties užfiksavimo) → rc 1 su `path_unpinned` / `task_identity_unpinned`, antrasis (po `--accept-order` ir `--accept` su run-id 959) → rc 0, „Repо ir gyva svetainė sutampa“, 118/118. Papildomų veiksmų nereikia.

## klaidos

```
session_id: local-c50e5c8cad82e290ab0fc7d7899a8765d7e73119c1b3eccffb14c4647e75d4ec
```
