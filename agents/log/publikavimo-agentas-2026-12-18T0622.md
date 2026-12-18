# publikavimo-agentas — 2026-12-18T0622

- paleidimas: #983 (manual)
- trukmė: 522s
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
│ +## 2026-12-18 (06:29) — Publikavimo patikra #983: sutampa 119/119 · gyva svetainė = `9b8af756` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 119 / paskelbta 119).** `python3 scripts/check_published.py` (pilnas ciklas) → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9430/9430 = baitai ir tekstas, garso dydžiai 9430/9430 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 119/119 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-17T11:55:40+02:00)), užduočių tapatybė 119/119 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9573 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija 9b8af756, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“; eilutė „Deploy pasivijo per 10 s — baitai lyginti su HEAD (9b8af756)“; `grade-01`: repo 119, gyvai 119; `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped` — nėra; versija viena reikšmė (`9b8af756`, ne mišri). **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `9b8af756`. Įterpimo pėdsakas (`04-saugu-nesaugu`, 59 vieta iš 119, prieš `15-laikas`) ir pervadinimas `03-sakinio-tvarka → 03-sakinio-zodziai` — jau užfiksuoti anksčiau (#968), ne klaidos.
│ +- **HTTP (šio bėgimo realios užklausos, 06:29):** `dorinis-ugdymas/04-saugu-nesaugu.json` **200** (7 114 B, sha256 `283327af…` = repo) · `lietuviu-kalba/10-garsine-sandara.json` **200** (10 791 B, sha256 `7aba611a…` = repo) · `lietuviu-kalba/12-zinute-skaitytojui.json` **200** (9 412 B, sha256 `283d2cfb…` = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**. Gyvas `content/lt/grade-01/index.json` **200** (40 973 B, sha256 `72b21d05…` = repo baitai, 119 modulių / 9 kryptys = repo).
│ +- **Deploymentas:** `pages.yml` prie HEAD `9b8af756` (`50224180179`) — **success**, 2026-12-18T04:23:57Z; prieš jį `50159280085` (`1ec7b40f`), `50139594987` (`94b9441c`), `50138024920` (`2672066d`), `50136696747` (`9f1963f1`) — visi **success** (5/5).
│ +- **Nuo praėjusios publikavimo patikros (#981, 2026-12-17 23:14, 119 modulių):** moduliai **119 → 119** (nepakito), užduotys 531, garso įrašai 9430; vienintelis naujas commit tarp `94b9441c` ir HEAD — `1ec7b40f` (#981 changelog įrašas + log) ir `9b8af756` (sistemos likutis: 2 tikrintojo log failai, `agents/log/tikrintojas-2026-12-18T0551.md`, `...0552.md`) — abu nepublikuojami; `content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` nepakitę.
│ +- **Vartai:** `python3 scripts/validate_content.py --grade 1 --strict` → 0 klaidų / 0 įspėjimų (rc 0); `python3 scripts/check_registry.py --grade 1` → kryptys 9 · index 119 · failai 119 · užduotys 531 (optional 119) · sim 119 · path 119 · našlaičiai 0 · PROBLEMŲ 0 (rc 0).
│ +- **Failai:** šis įrašas, `agents/state.json` (`last_publish_check_983`, gitignored). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-17 (23:14) — Publikavimo patikra #981: sutampa 119/119 · gyva svetainė = `94b9441c` = HEAD · neišstumta 0
│
│ agents/state.json
│ @@ -105,6 +105,31 @@
│        "description": "Tiria naujus metodus ir tyrimus, papildo research/wiki/",
│        "cadence": "pirmadieniais"
│      }
│ +  },
│ +  "last_publish_check_983": {
│ +    "date": "2026-12-18T06:29:00+02:00",
│ +    "run_id": 983,
│ +    "role": "publikavimo-agentas",
│ +    "head_sha": "9b8af756",
│ +    "main_sha": "9b8af756",
│ +    "unpushed_commits": 0,
│ +    "modules_local": 119,
│ +    "modules_live": 119,
│ +    "verdict": "sutampa",
│ +    "check_published": "rc 0 (pilnas ciklas): repo 119 / paskelbta 119; deploy pasivijo per 10 s; garsas 9430/9430 pasiekiami ir 9430/9430 = Content-Length; vardo maišas 9430/9430; rėmas 9573; kodo ?v= 3/3; JS importai 25/25; versija 9b8af756 (viena reikšmė); seka 119/119 užfiksuota (known_path_order.json 2026-12-17T11:55:40+02:00); užduočių tapatybė 119/119; missing_on_live 0, hidden_locally 0, not_in_path 0, path_unpinned 0, task_identity_unpinned 0, shell_version_unstamped 0",
│ +    "http_codes": {
│ +      "dorinis-ugdymas/04-saugu-nesaugu.json": "200 (7114 B, sha256 283327af… = repo)",
│ +      "lietuviu-kalba/10-garsine-sandara.json": "200 (10791 B, sha256 7aba611a… = repo)",
│ +      "lietuviu-kalba/12-zinute-skaitytojui.json": "200 (9412 B, sha256 283d2cfb… = repo)",
│ +      "pasaulio-pazinimas/99-nera.json": "404 (neigiama kontrolė)",
│ +      "content/lt/grade-01/index.json": "200 (40973 B, sha256 72b21d05… = repo; 119 modulių / 9 kryptys)"
│ +    },
│ +    "pages_yml": "5/5 success: 50224180179 (9b8af756), 50159280085 (1ec7b40f), 50139594987 (94b9441c), 50138024920 (2672066d), 50136696747 (9f1963f1)",
│ +    "since_previous": "moduliai 119→119; nuo #981 tik 1ec7b40f (changelog įrašas) ir 9b8af756 (tikrintojo log 2 failai); content/assets/scripts/docs/AGENTS.md/.github neliesti",
│ +    "gates": "validate_content --grade 1 --strict 0/0 rc 0; check_registry --grade 1 kryptys 9 · index 119 · failai 119 · užduotys 531 (optional 119) · sim 119 · path 119 · našlaičiai 0 · PROBLEMŲ 0",
│ +    "decision": "sutampa",
│ +    "changelog": "research/wiki/changelog.md — 2026-12-18 (06:29)",
│ +    "touched": "research/wiki/changelog.md; agents/state.json (gitignored)"
│    },
│    "last_publish_check_974": {
│      "date": "2026-12-17T19:42:00+02:00",
Patvirtinta: fono procesas baigėsi (rc 0) — jo išvestis jau perskaityta ir įtraukta į ataskaitą bei changelog įrašą. Papildomų veiksmų nereikia.

## klaidos

```
session_id: local-f40c3a72b1cf071211beb183d3904974dc214af2030e5850a04e8017ec7ac177
```
