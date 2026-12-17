# publikavimo-agentas — 2026-12-17T1603

- paleidimas: #972 (manual)
- trukmė: 654s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash
- backlog: backlog'o nėra

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,13 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-17 (16:13) — Publikavimo patikra #972: sutampa 119/119 · gyva svetainė = `966adcf8` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 119 / paskelbta 119).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9430/9430 = baitai ir tekstas, garso dydžiai 9430/9430 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 119/119 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-17T11:55:40+02:00)), užduočių tapatybė 119/119 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9573 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija 966adcf8, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“; garsas 9430/9430 pasiekiami ir 9430/9430 = Content-Length, vardo maišas 9430/9430. `grade-01`: repo 119, gyvai 119; `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped`, `shell_version_values` — nėra. **Neišstumta 0** (`HEAD` = `origin/main` = `966adcf8`); gyvas `index.html` neša `?v=966adcf8` (viena reikšmė, ne mišri); gyvas `content/lt/grade-01/index.json` **200** (40 973 B, sha256 `72b21d05…` = repo baitai, 119 modulių = repo 119).
│ +- **HTTP (šio bėgimo realios užklausos, 16:11):** `dorinis-ugdymas/04-saugu-nesaugu.json` **200** (7 040 B, sha256 = repo) · `lietuviu-kalba/12-zinute-skaitytojui.json` **200** (8 253 B, sha256 = repo) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B, sha256 = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Nuo praėjusios publikavimo patikros (#968, 2026-12-17 12:04, 119 modulių):** moduliai **119 → 119** (nepakito), užduotys 531, garso įrašai 9430; tarp `d5c09e3f` ir HEAD `966adcf8` — 4 commit'ai, turinio modulių failai nepakitę: `assets/css/main.css` (dizaineris #969, +24/-14), `research/wiki/guidelines/pamokos.md` (#969, #970), `pilotai.md` (#969), `lietuviu-kalba-1-klase.md` (#971), 1 kitas changelog įrašas, 6 pasiūlymai, 3 agentų log įrašai. Šaknis `index.html` kodo nuorodą `?v=` gauna statybos metu, tad `main.css` pakeitimą dengia versija `966adcf8`. Vartai: `validate_content.py --grade 1 --strict` 0 klaidų / 0 įspėjimų (rc 0); `check_registry.py --grade 1` kryptys 9 · index 119 · failai 119 · užduotys 531 (optional 119) · sim 119 · path 119 · našlaičiai 0 · PROBLEMŲ 0.
│ +- **Failai:** šis įrašas, `agents/state.json` (`last_publish_check_972`). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push`. `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-17 (12:04) — Publikavimo patikra #968: **ištaisyta** — 119/119 sutampa; seka ir užduočių tapatybė neapėmė naujo `04-saugu-nesaugu` (užfiksuota #968)
│
`check_published.py` — repo **119** / paskelbta **119**, neišstumta **0** (`HEAD` = `origin/main` = `966adcf8`), **rc 0**:

```
✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai,
svetainės kodas 19 failų, garso vardai 9430/9430 = baitai ir tekstas,
garso dydžiai 9430/9430 = Content-Length (senų ID tvarka nepajudėta —
užfiksuota 119/119 žingsnių, lyginta su grade-01 scripts/known_path_order.json
(2026-12-17T11:55:40+02:00)), užduočių tapatybė 119/119 modulių užfiksuota,
saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9573
publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios,
versija 966adcf8, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)
```

`grade-01`: repo 119, gyvai 119. Jokių geltonų spragų: `path_unpinned`, `task_identity_unpinned`, `missing_on_live`, `hidden_locally`, `not_in_path`, `shell_version_unstamped`, `shell_version_values` nėra (gyvas `index.html` neša vieną versiją `?v=966adcf8`).

HTTP (šio bėgimo realios užklausos):
- `dorinis-ugdymas/04-saugu-nesaugu.json` — **200** (7 040 B, sha256 = repo)
- `lietuviu-kalba/12-zinute-skaitytojui.json` — **200** (8 253 B, sha256 = repo)
- `matematika/04-skaiciu-tiese.json` — **200** (4 984 B, sha256 = repo)
- neigiama kontrolė `pasaulio-pazinimas/99-nera.json` — **404**
- papildomai gyvas `content/lt/grade-01/index.json` — **200** (40 973 B, sha256 `72b21d05…` = repo, 119 modulių)

Vartai: `validate_content.py --grade 1 --strict` 0 klaidų / 0 įspėjimų (rc 0); `check_registry.py --grade 1` kryptys 9 · index 119 · failai 119 · užduotys 531 (optional 119) · sim 119 · path 119 · našlaičiai 0 · PROBLEMŲ 0.

Nuo #968 (119 modulių) niekas turinyje nepakito: tarp `d5c09e3f` ir `966adcf8` — `assets/css/main.css` (#969), `pamokos.md` (#969, #970), `pilotai.md` (#969), `lietuviu-kalba-1-klase.md` (#971), 6 pasiūlymai, 3 log įrašai, 1 changelog įrašas; modulių failai, garsas ir užduotys nepakitę. `main.css` pakeitimą dengia statybos metu prirašyta `?v=966adcf8` žymė.

Sprendimas: **`sutampa`** — taisymo nereikėjo. Įrašyti failai: `research/wiki/changelog.md` (2026-12-17 16:13) ir `agents/state.json` → `last_publish_check_972` (gitignored, kaip ir tikėtasi). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` neliesti; jokio `git push`. `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.

## klaidos

```
session_id: local-35d64cd3f4f5667b4a451115994ed3a0a26b1ed5469704bc77c71e6037df5435
```
