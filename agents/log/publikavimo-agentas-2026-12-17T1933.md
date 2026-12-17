# publikavimo-agentas — 2026-12-17T1933

- paleidimas: #974 (manual)
- trukmė: 624s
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
│ +## 2026-12-17 (19:42) — Publikavimo patikra #974: sutampa 119/119 · gyva svetainė = `92ee0914` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 119 / paskelbta 119).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9430/9430 = baitai ir tekstas, garso dydžiai 9430/9430 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 119/119 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-17T11:55:40+02:00)), užduočių tapatybė 119/119 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9573 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija 92ee0914, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“; garsas 9430/9430 pasiekiami ir 9430/9430 = Content-Length, vardo maišas 9430/9430. `grade-01`: repo 119, gyvai 119; `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped`, `shell_version_values` — nėra. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `92ee0914`; gyvas `index.html` neša `?v=92ee0914` (viena reikšmė, ne mišri); gyvas `content/lt/grade-01/index.json` **200** (40 973 B, sha256 `72b21d05…` = repo baitai, 119 modulių = repo 119). Įterpimo įrašas (`04-saugu-nesaugu`, 59 vieta iš 119) — užfiksuotas #968, šiandien ne klaida.
│ +- **HTTP (šio bėgimo realios užklausos, 19:39):** `dorinis-ugdymas/04-saugu-nesaugu.json` **200** (7 040 B, sha256 `094e3b43…` = repo) · `lietuviu-kalba/12-zinute-skaitytojui.json` **200** (8 253 B, sha256 `81b8dbe3…` = repo) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B, sha256 `959c9478…` = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Deploymentas:** `pages.yml` prie HEAD (`50079097123`, `92ee0914`) — **success** (2026-12-17T14:43:25Z); prieš jį `#972` (`50073032520`, `0b335cff`), `#971` (`50062255150`, `966adcf8`) ir `#970` (`50050766003`) taip pat **success** (4/4).
│ +- **Nuo praėjusios publikavimo patikros (#972, 2026-12-17 16:13, 119 modulių):** moduliai **119 → 119** (nepakito), užduotys 531, garso įrašai 9430; tarp `0b335cff` ir HEAD `92ee0914` vienintelis commit'as `#973` (leidėjas) — `agents/log/leidejas-2026-12-17T1633.md` (+97) ir `research/wiki/changelog.md` (+9); `content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` nepakitę.
│ +- **Vartai:** `python3 scripts/validate_content.py --grade 1 --strict` → 0 klaidų / 0 įspėjimų (rc 0); `python3 scripts/check_registry.py --grade 1` → kryptys 9 · index 119 · failai 119 · užduotys 531 (optional 119) · sim 119 · path 119 · našlaičiai 0 · PROBLEMŲ 0 (rc 0).
│ +- **Pastebėta, bet ne publikavimo defektas:** `Tikrinti turinį` CI bėgimas prie ankstesnio commit'o `2e1eb5e9` (`50034731588`, 2026-12-17T10:45:38Z) baigėsi `failure` — raudona „Vartų suvestinė“, nors individualūs žingsniai praneša `success` (tas pats `continue-on-error` modelis kaip #959 pastaboje); svetainei nepakenkė (`pages.yml` 4/4 success), šio vaidmens failas ne `.github/workflows/**`.
│ +- **Failai:** šis įrašas, `agents/state.json` (`last_publish_check_974`). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-17 (16:43) — Leidėjo patikra #973: sutampa 119/119 · gyva svetainė = `0b335cff` = HEAD · neišstumta 0
│
│ agents/state.json
│ @@ -105,6 +105,31 @@
│        "description": "Tiria naujus metodus ir tyrimus, papildo research/wiki/",
│        "cadence": "pirmadieniais"
│      }
│ +  },
│ +  "last_publish_check_974": {
│ +    "date": "2026-12-17T19:42:00+02:00",
│ +    "run_id": 974,
│ +    "role": "publikavimo-agentas",
│ +    "head_sha": "92ee0914",
│ +    "main_sha": "92ee0914",
│ +    "unpushed_commits": 0,
│ +    "modules_local": 119,
│ +    "modules_live": 119,
│ +    "verdict": "sutampa",
│ +    "check_published": "rc 0: repo 119 / paskelbta 119; garsas 9430/9430 pasiekiami ir = Content-Length; vardo maišas 9430/9430; rėmas 9573; kodo ?v= 3/3; JS importai 25/25; versija 92ee0914; seka 119/119 užfiksuota (known_path_order.json 2026-12-17T11:55:40+02:00); užduočių tapatybė 119/119; missing_on_live 0, hidden_locally 0, not_in_path 0, path_unpinned 0, task_identity_unpinned 0, shell_version_unstamped 0, shell_version_values 1",
│ +    "http_codes": {
│ +      "dorinis-ugdymas/04-saugu-nesaugu.json": "200 (7040 B, sha256 094e3b43… = repo)",
│ +      "lietuviu-kalba/12-zinute-skaitytojui.json": "200 (8253 B, sha256 81b8dbe3… = repo)",
│ +      "matematika/04-skaiciu-tiese.json": "200 (4984 B, sha256 959c9478… = repo)",
│ +      "pasaulio-pazinimas/99-nera.json": "404 (neigiama kontrolė)",
│ +      "content/lt/grade-01/index.json": "200 (40973 B, sha256 72b21d05… = repo, 119 modulių)"
│ +    },
│ +    "pages_yml": "4/4 success: 50079097123 (92ee0914), 50073032520 (0b335cff), 50062255150 (966adcf8), 50050766003",
│ +    "since_previous": "moduliai 119→119; nuo #972 vienintelis commit 92ee0914 (#973 leidėjas) — agents/log/leidejas-2026-12-17T1633.md, research/wiki/changelog.md; content/assets/scripts/docs/AGENTS.md/.github neliesti",
│ +    "gates": "validate_content --grade 1 --strict 0/0 rc 0; check_registry --grade 1 kryptys 9 · index 119 · failai 119 · užduotys 531 (optional 119) · sim 119 · path 119 · našlaičiai 0 · PROBLEMŲ 0",
│ +    "decision": "sutampa",
│ +    "changelog": "research/wiki/changelog.md — 2026-12-17 (19:42)",
│ +    "touched": "research/wiki/changelog.md; agents/state.json (gitignored)"
│    },
│    "last_publish_check_968": {
│      "date": "2026-12-17T12:04:00+02:00",
Publikuota būsena patvirtinta — viskas sutampa, taisymo nereikėjo.

`check_published.py` (rc 0, pilnas ciklas): repo **119** / paskelbta **119**, neišstumta **0** (`HEAD` = `origin/main` = `92ee0914`). `grade-01`: repo 119, gyvai 119; garsas 9430/9430 = baitai ir Content-Length, vardo maišas 9430/9430; rėmas 9573 failai; kodo `?v=` 3/3, JS importai 25/25; versija `92ee0914`; seka 119/119 (known_path_order.json 2026-12-17T11:55:40), užduočių tapatybė 119/119. Geltonų spragų nėra: `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped`, `shell_version_values` (daugiau nei 1) — 0.

HTTP (šio bėgimo realios užklausos):
- `dorinis-ugdymas/04-saugu-nesaugu.json` — 200 (7 040 B, sha256 = repo)
- `lietuviu-kalba/12-zinute-skaitytojui.json` — 200 (8 253 B, sha256 = repo)
- `matematika/04-skaiciu-tiese.json` — 200 (4 984 B, sha256 = repo)
- neigiama kontrolė `pasaulio-pazinimas/99-nera.json` — 404

Papildomai: gyvas `content/lt/grade-01/index.json` 200 (40 973 B, sha256 `72b21d05…` = repo, 119 modulių); `pages.yml` prie HEAD 4/4 success. Vartai: `validate_content.py --grade 1 --strict` 0/0 rc 0; `check_registry.py --grade 1` 9 kryptys · 119/531/119/119 · našlaičiai 0 · PROBLEMŲ 0. Nuo #972 vienintelis commit `92ee0914` (#973 leidėjas) — tik log ir changelog, turinys/kodas nepakitę.

Sprendimas: **sutampa**. Įrašyta: `research/wiki/changelog.md` (2026-12-17 19:42) ir `agents/state.json` → `last_publish_check_974` (gitignored). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` neliesti; jokio `git push`. `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.

## klaidos

```
session_id: local-3502c10b839c1de37389e00aa9c313884657354096cccad26a105db0004786cd
```
