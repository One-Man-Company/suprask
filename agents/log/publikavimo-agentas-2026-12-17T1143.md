# publikavimo-agentas — 2026-12-17T1143

- paleidimas: #968 (manual)
- trukmė: 1329s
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
│ +## 2026-12-17 (12:04) — Publikavimo patikra #968: **ištaisyta** — 119/119 sutampa; seka ir užduočių tapatybė neapėmė naujo `04-saugu-nesaugu` (užfiksuota #968)
│ +
│ +- **Sprendimas: `ištaisyta` (su failais `scripts/known_path_order.json`, `scripts/known_task_identity.json`).** Pirmas `python3 scripts/check_published.py` → **rc 1**: repo **119** / paskelbta **119** (`grade-01`: repo 119, gyvai 119), bet dvi aprėpties spragos: naujas `dorinis-ugdymas/04-saugu-nesaugu` (#966) neturėjo nei maršruto etalono (`path_unpinned` — 1 ID iš 119), nei užduočių tapatybės (`task_identity_unpinned` — užfiksuota 118/119). Publikavimo defekto nebuvo: svetainė naują modulį jau turėjo (200, 7 040 B = repo).
│ +- **Ką pakeičiau.** `python3 scripts/check_published.py --accept-order` (sausa eiga: „būtų užfiksuota 1 ID (118 → 119): 04-saugu-nesaugu“) → `--accept-order --apply --run-id 968`; `check_task_identity.py --accept --run-id 968` (sausa eiga: 119 · run #968) → `--apply --run-id 968`. `scripts/known_path_order.json`: 119/119 ID, `04-saugu-nesaugu` **59 vieta iš 119**, prieš `15-laikas` (po `03-asmens-duomenys`); senų 118 ID santykinė tvarka nepakito — tai patikrinta prieš įrašant. `scripts/known_task_identity.json`: 119/119 modulių. Pakartotinis `check_published.py` → **rc 0**, `path_unpinned` / `task_identity_unpinned` — nėra; įterpimo pėdsakas lieka matomas („ĮTERPIMAS, KURĮ PASLĖPĖ SEKOS UŽFIKSAVIMAS (1): lyginta su `484f346f`, 2026-12-16 — 04-saugu-nesaugu — 59 vieta iš 119, prieš 15-laikas“).
│ +- **HTTP (šio bėgimo realios užklausos, 11:52):** `dorinis-ugdymas/04-saugu-nesaugu.json` **200** (7 040 B = repo) · `pasaulio-pazinimas/47-asmens-higiena.json` **200** (8 159 B, sha256 `44b1b06a…` = repo) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Deploymentas:** `pages.yml` prie HEAD (`50020024347`, `d5c09e3f`) — **success** (2026-12-17T09:24:02Z); prieš jį keturi bėgimai (`49999341579` / `e95df910`, `49994784707` / `47793040`, `49986618337` / `bc8968b7`, `49983296273` / `87d814d6`) taip pat **success** (5/5). `HEAD` = `origin/main` = `d5c09e3f` (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); gyvas `index.html` neša `?v=d5c09e3f`; gyvas `content/lt/grade-01/index.json` **200** (40 973 B, sha256 `72b21d05…` = repo baitai, 119 modulių = repo 119). Garsas: 9430/9430 pasiekiami, 9430/9430 dydis = Content-Length, vardo maišas 9430/9430; rėmas 9573 publikuojami failai; versija `d5c09e3f`; kodo nuorodos su `?v=`: 3/3, JS importai: 25/25.
│ +- **Nuo praėjusios publikavimo patikros (#961, 2026-12-17 06:27, 118 modulių):** moduliai **118 → 119** — naujas `dorinis-ugdymas/04-saugu-nesaugu` (#966, 4 užduotys; 531 užduotis iš 119 modulių); `assets/js/sims/dorinis.js` +307; `assets/js/sims/pasaulis.js` ir `pasaulio-pazinimas/47-asmens-higiena.json` (#967); garso įrašai **9340 → 9430** (+90 mp3; `manifest.json` 4715 raktų); `README.md`, `docs/ARCHITEKTURA.md`, `content/lt/grades.json`, `index.json` 119, `path.json` 119; `research/wiki/curriculum/backlog.json`, `grades/01/index.md`, `grades/README.md`; `agents/log/metodininkas-2026-12-17T0821.md` (#965), `ideator` #963/#964 (`klausimai.md`), `sveikatos-inspektorius` #962. Validatorius `--grade 1 --strict` → 0 klaidų, 0 įspėjimų; `check_registry.py --grade 1` kryptys 9 · index 119 · failai 119 · užduotys 531 · sim 119 · path 119 · našlaičiai 0 · PROBLEMŲ 0; `check_docs_facts.py` 0/0.
│ +- **Failai:** `scripts/known_path_order.json`, `scripts/known_task_identity.json`, šis įrašas. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau (`2026-12-14-publikavimo-agentas-sekos-iterpimo-pedsakas.json` jau įgyvendintas anksčiau — įrankis pats rodo įterpimo pėdsaką).
│
│  ## 2026-12-17 (06:27) — Publikavimo patikra #961: sutampa 118/118 · gyva svetainė = `bce9c2e5` = HEAD · neišstumta 0
│
│ agents/state.json
│ @@ -105,6 +105,32 @@
│        "description": "Tiria naujus metodus ir tyrimus, papildo research/wiki/",
│        "cadence": "pirmadieniais"
│      }
│ +  },
│ +  "last_publish_check_968": {
│ +    "date": "2026-12-17T12:04:00+02:00",
│ +    "run_id": 968,
│ +    "role": "publikavimo-agentas",
│ +    "head_sha": "d5c09e3f",
│ +    "main_sha": "d5c09e3f",
│ +    "unpushed_commits": 0,
│ +    "modules_local": 119,
│ +    "modules_live": 119,
│ +    "first_check": "rc 1 — repo 119 / paskelbta 119, bet path_unpinned 1 (04-saugu-nesaugu, 118/119) ir task_identity_unpinned 1 (118/119); publikavimo defekto nebuvo",
│ +    "fixed": "scripts/known_path_order.json (--accept-order --apply --run-id 968; 118→119 ID, įterpimas 59 vieta iš 119 prieš 15-laikas); scripts/known_task_identity.json (--accept --apply --run-id 968; 119/119 modulių)",
│ +    "verdict": "ištaisyta",
│ +    "check_published": "rc 0: repo 119 / paskelbta 119; garsas 9430/9430 pasiekiami ir = Content-Length; vardo maišas 9430/9430; rėmas 9573; kodo ?v= 3/3; JS importai 25/25; versija d5c09e3f; seka 119/119 užfiksuota; užduočių tapatybė 119/119",
│ +    "http_codes": {
│ +      "dorinis-ugdymas/04-saugu-nesaugu.json": "200 (7040 B = repo)",
│ +      "pasaulio-pazinimas/47-asmens-higiena.json": "200 (8159 B, sha256 44b1b06a… = repo)",
│ +      "matematika/04-skaiciu-tiese.json": "200 (4984 B = repo)",
│ +      "pasaulio-pazinimas/99-nera.json": "404 (neigiama kontrolė)"
│ +    },
│ +    "pages_yml": "5/5 success: 50020024347 (d5c09e3f), 49999341579 (e95df910), 49994784707 (47793040), 49986618337 (bc8968b7), 49983296273 (87d814d6)",
│ +    "since_previous": "moduliai 118→119 (naujas dorinis-ugdymas/04-saugu-nesaugu, #966); garsas 9340→9430; užduotys 527→531; dorinis.js +307; pasaulis.js ir 47-asmens-higiena (#967)",
│ +    "gates": "validate_content --grade 1 --strict 0/0 rc 0; check_registry --grade 1 119/531/119/119 našlaičiai 0 PROBLEMŲ 0; check_docs_facts 0/0 rc 0",
│ +    "decision": "ištaisyta",
│ +    "changelog": "research/wiki/changelog.md — 2026-12-17 (12:04)",
│ +    "touched": "scripts/known_path_order.json; scripts/known_task_identity.json; research/wiki/changelog.md; agents/state.json"
│    },
│    "last_publish_check_937": {
│      "date": "2026-12-16T06:31:00",
**Sprendimas: `ištaisyta`** (failai: `scripts/known_path_order.json`, `scripts/known_task_identity.json`, `research/wiki/changelog.md`). Turinyje / svetainėje publikavimo defekto nebuvo — repo 119 / paskelbta 119.

`check_published.py`:
- Pirmas bėgimas: **rc 1** — repo **119** / paskelbta **119** (`grade-01`: repo 119, gyvai 119), garsas 9430/9430 pasiekiami ir 9430/9430 = Content-Length, bet dvi aprėpties spragos: `path_unpinned` 1 ID (`04-saugu-nesaugu`, 118/119) ir `task_identity_unpinned` 1 modulis (118/119) — naujas modulis `dorinis-ugdymas/04-saugu-nesaugu` (#966) dar neturėjo nei maršruto etalono, nei užduočių tapatybės.
- Taisymas: `--accept-order` sausai → „būtų užfiksuota 1 ID (118 → 119): 04-saugu-nesaugu“, tada `--accept-order --apply --run-id 968` (įterpimas **59 vieta iš 119**, prieš `15-laikas`; senų 118 ID santykinė tvarka nepakito) ir `check_task_identity.py --accept --apply --run-id 968` (119/119 modulių).
- Pakartotinis bėgimas: **rc 0** — „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9430/9430 = baitai ir tekstas, garso dydžiai 9430/9430 = Content-Length, užduočių tapatybė 119/119 modulių užfiksuota, rėmas 9573 publikuojami failai, versija d5c09e3f, kodo nuorodos su `?v=`: 3/3, JS importai: 25/25)“. Įterpimo pėdsakas lieka matomas („lyginta su 484f346f“).
- Neišstumta **0**: `HEAD` = `origin/main` = `d5c09e3f`; gyvas `index.html` `?v=d5c09e3f`; gyvas `index.json` 200, 40 973 B, sha256 = repo; `pages.yml` prie HEAD — success (5/5 bėgimų success).

HTTP:
- `dorinis-ugdymas/04-saugu-nesaugu.json` — **200** (7 040 B = repo)
- `pasaulio-pazinimas/47-asmens-higiena.json` — **200** (8 159 B, sha256 `44b1b06a…` = repo)
- `matematika/04-skaiciu-tiese.json` — **200** (4 984 B = repo)
- neigiama kontrolė `pasaulio-pazinimas/99-nera.json` — **404**

Nuo #961: moduliai 118 → 119 (+`dorinis.js` 307 eil.), garso įrašai 9340 → 9430, užduotys 527 → 531. `validate_content.py --grade 1 --strict` 0/0; `check_registry.py --grade 1` PROBLEMŲ 0; `check_docs_facts.py` 0/0. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` neliesti; jokio `git push`. `ĮGYVENDINTA:` eilutės nėra — šio vaidmens failo tikslo atviro pasiūlymo neįgyvendinau. Įrašas — `research/wiki/changelog.md` (2026-12-17 12:04) ir `agents/state.json` → `last_publish_check_968`.

## klaidos

```
session_id: local-cdc44856412d2c0b5cde47e8ad9647545b4c01822a32f9398e03693d01c3b0aa
```
