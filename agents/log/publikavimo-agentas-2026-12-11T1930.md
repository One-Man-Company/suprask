# publikavimo-agentas — 2026-12-11T1930

- paleidimas: #844 (manual)
- trukmė: 711s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,17 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-11 (19:41) — Publikavimo patikra #844: sutampa 108/108 · visi 108 modulių JSON gyvai 200
│ +
│ +- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` → Repozitorija **108** / Paskelbta **108** (`grade-01: repo 108, gyvai 108`), `verdict ok True`, `reasons []`, `unpushed_commits 0`, `behind_commits 0`, `deploy_pending false`, gyva ir repo versija sutampa — `5a16c233`. Rėmas: 1 klasė `live` (`content/lt/grades.json`), publikuojamų failų **8586**, `coverage.unmeasured []`. Svetainės kodas 19 failų; kodo nuorodos su `?v=` **3/3**, JS importai su `?v=` **25/25** — nė vienos nenumeruotos nuorodos (`shell_version_unstamped []`), tad vaikas negauna pasenusio CSS/JS iš tarpinės atminties.
│ +- **Seka:** užfiksuota 2026-12-01T22:42:43+02:00; `path_order_steps 108`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []` — vaiko „Tęsk nuo čia“ žingsnis nepajudėtas.
│ +- **Garsas:** vardo maišas **8454/8454**, priekis = teksto maišas (4227 manifesto tekstai × 2 tempai), dydis = `Content-Length` **8454/8454**, `missing/empty` **0**. Visi 8454 mp3 gyvai pasiekiami ir tokio pat dydžio kaip repo.
│ +- **HTTP (realios užklausos gyvame adrese):** `matematika/04-skaiciu-tiese.json`, `lietuviu-kalba/03-sakinio-zodziai.json`, `grade-01/index.json` → **200** · `assets/audio/lt/manifest.json` → **200** (563 423 B) · kontrolė `matematika/99-nera.json` → **404** (404 dar atskiriamas nuo 200). Papildomai *visi* **108/108** modulių JSON pagal `index.json` `file` lauką → **200** (nė vieno 429/503).
│ +- **Pervadinimas:** `grade-01 03-sakinio-tvarka → 03-sakinio-zodziui`… tiksliai — `03-sakinio-zodziai`; `alias_ok true`, migracija **įvykdyta** (P1–P8, `probe_pervadinimo_zema.py`), t. y. žyma perkeliama matuotai, ne paliudyta.
│ +- **Kiti matavimai tame pačiame bėgime:** užduočių tapatybė `checked true`, `changed []`; paletė tikrinta 6, `mismatch []`; simuliacijų registras `sim_unreachable []`; CDN senų/neigiamų kopijų `0`, pakartotų užklausų `0`, `orphan_files []`, `missing_on_live []`, `hidden_locally []`.
│ +- **Skaičiai:** modulių **108**, užduočių **482**, simuliacijų **108**, garso įrašų **8454** (351,5 MB). Nuo praeito publikavimo įrašo (#689, 2026-12-01) modulių skaičius nepakito (108 / 108), garso failų **3366 → 8454** — tai garso generavimo darbas, ne turinio publikavimo pakeitimas.
│ +- **Failai:** šis įrašas (`research/wiki/changelog.md`). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `agents/proposals/**`, `.github/workflows/**` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-01 (23:20) — Publikavimo patikra #689: sutampa 108/108 · visi 108 moduliai atsidaro gyvai @360 (problemų 0)
│
│ research/wiki/changelog.md
│ @@ -8,7 +8,7 @@
│  - **Seka:** užfiksuota 2026-12-01T22:42:43+02:00; `path_order_steps 108`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []` — vaiko „Tęsk nuo čia“ žingsnis nepajudėtas.
│  - **Garsas:** vardo maišas **8454/8454**, priekis = teksto maišas (4227 manifesto tekstai × 2 tempai), dydis = `Content-Length` **8454/8454**, `missing/empty` **0**. Visi 8454 mp3 gyvai pasiekiami ir tokio pat dydžio kaip repo.
│  - **HTTP (realios užklausos gyvame adrese):** `matematika/04-skaiciu-tiese.json`, `lietuviu-kalba/03-sakinio-zodziai.json`, `grade-01/index.json` → **200** · `assets/audio/lt/manifest.json` → **200** (563 423 B) · kontrolė `matematika/99-nera.json` → **404** (404 dar atskiriamas nuo 200). Papildomai *visi* **108/108** modulių JSON pagal `index.json` `file` lauką → **200** (nė vieno 429/503).
│ -- **Pervadinimas:** `grade-01 03-sakinio-tvarka → 03-sakinio-zodziui`… tiksliai — `03-sakinio-zodziai`; `alias_ok true`, migracija **įvykdyta** (P1–P8, `probe_pervadinimo_zema.py`), t. y. žyma perkeliama matuotai, ne paliudyta.
│ +- **Pervadinimas:** `grade-01` `03-sakinio-tvarka → 03-sakinio-zodziai` — `alias_ok true`, migracija **įvykdyta** (P1–P8, `probe_pervadinimo_zema.py`), t. y. žyma perkeliama matuotai, ne paliudyta.
│  - **Kiti matavimai tame pačiame bėgime:** užduočių tapatybė `checked true`, `changed []`; paletė tikrinta 6, `mismatch []`; simuliacijų registras `sim_unreachable []`; CDN senų/neigiamų kopijų `0`, pakartotų užklausų `0`, `orphan_files []`, `missing_on_live []`, `hidden_locally []`.
│  - **Skaičiai:** modulių **108**, užduočių **482**, simuliacijų **108**, garso įrašų **8454** (351,5 MB). Nuo praeito publikavimo įrašo (#689, 2026-12-01) modulių skaičius nepakito (108 / 108), garso failų **3366 → 8454** — tai garso generavimo darbas, ne turinio publikavimo pakeitimas.
│  - **Failai:** šis įrašas (`research/wiki/changelog.md`). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `agents/proposals/**`, `.github/workflows/**` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
Sprendimas: **sutampa**

check_published.py (paleidimas #844, numatytasis režimas, rc 0):
  Repozitorija: 108 moduliai
  Paskelbta:    108 moduliai (grade-01: repo 108, gyvai 108)
  Neišstumta:   0 commit'ų (HEAD = origin/main = 5a16c233; deploy nepasivijęs: false, versija abiejose pusėse 5a16c233)
  Papildomai: seka 108/108 (known_path_order 2026-12-01, unpinned 0, reordered 0), garsas 8454/8454 vardai = baitai ir tekstas bei 8454/8454 dydis = Content-Length, svetainės kodas 19 failų, kodo nuorodos su ?v= 3/3, JS importai 25/25, rėmas 8586 publikuojami failai visi matuoti, missing_on_live / hidden_locally / orphan_files — 0.

HTTP (gyvas adresas):
  content/lt/grade-01/matematika/04-skaiciu-tiese.json → 200
  content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json → 200
  content/lt/grade-01/index.json → 200
  kontrolė content/lt/grade-01/matematika/99-nera.json → 404
  Papildomai visi 108/108 modulių JSON pagal index.json `file` lauką → 200 (nė vieno 429/503).

Ką pakeičiau: research/wiki/changelog.md — vienas įrašas (2026-12-11 19:41, #844) su visais išmatuotais skaičiais, HTTP kodais ir tuo, kad modulių skaičius nuo #689 nepakito (108/108), o garso failai 3366 → 8454. Kito turinio, kodų, ID ar dokumentų neliečiau; git push — bėgiklio darbas.

Ko nepamaniau: naujo defekto tipo šiame bėgime neradau (visi vartai matavo, ne paliudijo), tad pamokos į guidelines/pamokos.md nepridėjau. Pastebėjimas ne savo vaidmens sričiai: 12 iš eilės kalbu-redaktorius paleidimų krito ties ~1210 s (laiko riba), o 3 publikavimo/leidėjo paleidimai — per 4 s su billing/429 klaida; tai bėgiklio lygmuo, ne publikavimo būklė.

## klaidos

```
session_id: local-2d7f8bf35f50c79669f569732a9ff829a441bb3e1603cd4467c7e23dd70332fa
```
