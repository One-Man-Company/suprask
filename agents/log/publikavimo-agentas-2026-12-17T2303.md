# publikavimo-agentas — 2026-12-17T2303

- paleidimas: #981 (manual)
- trukmė: 670s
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
│ +## 2026-12-17 (23:14) — Publikavimo patikra #981: sutampa 119/119 · gyva svetainė = `94b9441c` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 119 / paskelbta 119).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9430/9430 = baitai ir tekstas, garso dydžiai 9430/9430 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 119/119 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-17T11:55:40+02:00)), užduočių tapatybė 119/119 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9573 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija 94b9441c, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `--json`: `verdict.ok = True`, `missing_on_live 0`, `hidden_locally 0`, `not_in_path 0`, `path_unpinned 0`, `task_identity_unpinned 0`, `shell_version_unstamped 0`, `shell_version_values 1` (viena reikšmė, ne mišri), `shell_version_stamped 3/3`, `js_import_stamped 25/25`, `live_version = repo_version = deploy_live_version = 94b9441c`, `path_reordered 0`, `path_inserted_midsequence 0`. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `94b9441c`.
│ +- **HTTP (šio bėgimo realios užklausos, 23:13):** `dorinis-ugdymas/04-saugu-nesaugu.json` **200** (7 114 B, sha256 `283327af…` = repo) · `lietuviu-kalba/10-garsine-sandara.json` **200** (10 791 B, sha256 `7aba611a…` = repo — naujausias #980 redaguotas modulis) · `lietuviu-kalba/12-zinute-skaitytojui.json` **200** (9 412 B, sha256 `283d2cfb…` = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**. Gyvas `content/lt/grade-01/index.json` **200** (40 973 B, sha256 `72b21d05…` = repo baitai, 119 modulių / 9 kryptys = repo 119 / 9).
│ +- **Deploymentas:** `pages.yml` prie HEAD `94b9441c` (`50139594987`) — **success**, 2026-12-17T19:34:01Z; prieš jį `50138024920` (`2672066d`), `50136696747` (`9f1963f1`), `50135330973` (`e75d4b7d`), `50133621023` (`282d01ce`) — visi **success** (5/5).
│ +- **Nuo praėjusios publikavimo patikros (#974, 2026-12-17 19:42, 119 modulių):** moduliai **119 → 119** (nepakito), užduotys 531, garso įrašai 9430 (`manifest.json` atnaujintas #977: 2 mp3 pakeisti 2 naujais — `deprecated-tagged` keitimas, skaičius nesikeitė). Tarp `92ee0914` ir HEAD — 5 kurejo commit'ai (#976 `dorinis.js` + `04-saugu-nesaugu.json` 7 040 → 7 114 B; #977 garso manifestas; #978 `13-pasakojimo-vidurys.json`; #979 `12-zinute-skaitytojui.json`; #980 `10-garsine-sandara.json`) + #975 sistemos-architekto (`docs/KURINIO-STANDARTAS.md`, `scripts/check_view.py`, `scripts/probe_view_broken_word.py`, `agents/system-journal.md`) + #974 changelog įrašas. `index.json` ir `path.json` nejudėjo — seka 119/119, užduočių tapatybė 119/119. Pervadintas ID (1) — `03-sakinio-tvarka → 03-sakinio-zodziai`, jau užregistruotas anksčiau; įterpimo pėdsakas (`04-saugu-nesaugu`, 59 vieta) — užfiksuotas #968.
│ +- **Vartai:** `python3 scripts/validate_content.py --grade 1 --strict` → 0 klaidų / 0 įspėjimų (rc 0); `python3 scripts/check_registry.py --grade 1` → kryptys 9 · index 119 · failai 119 · užduotys 531 (optional 119) · sim 119 · path 119 · našlaičiai 0 · PROBLEMŲ 0 (rc 0).
│ +- **Failai:** šis įrašas, `agents/state.json` (`last_publish_check_981`, gitignored). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-17 (19:42) — Publikavimo patikra #974: sutampa 119/119 · gyva svetainė = `92ee0914` = HEAD · neišstumta 0
│
ATASKAITA — publikavimo-agentas, paleidimas #981 (2026-12-17 23:14, EET)

`python3 scripts/check_published.py` (rc 0, pilnas ciklas):
- Repo: 119 modulių · Klasės: grade-01 («live») · Paskelbta: 119 · `grade-01`: repo 119, gyvai 119
- Neišstumta: 0 commit'ų (`git rev-list --left-right --count origin/main...HEAD` → `0 0`; HEAD = origin/main = `94b9441c`)
- Garsas: 9430/9430 pasiekiami · 9430/9430 dydis = Content-Length · vardo maišas 9430/9430 (= baitai ir tekstas) — prieš tai 1 užklausa kartota po laikinos klaidos
- Rėmas: 9573 publikuojami failai visi matuoti; kodo `?v=` 3/3; JS importai 25/25; versija `94b9441c` (`live_version = repo_version = deploy_live_version`, `shell_version_values` = 1 → ne mišri)
- Seka: 119/119 užfiksuota (`scripts/known_path_order.json`, 2026-12-17T11:55:40+02:00); užduočių tapatybė 119/119; saugyklos raktas `suprask:progress:v1` = etalonas
- Geltonos spragos: `missing_on_live` 0, `hidden_locally` 0, `not_in_path` 0, `path_unpinned` 0, `task_identity_unpinned` 0, `shell_version_unstamped` 0, `shell_version_values` 1, `path_reordered` 0, `path_inserted_midsequence` 0
- `vanished_ids` 1 = jau registruotas pervadinimas `03-sakinio-tvarka → 03-sakinio-zodziai` (ne regresija); įterpimo pėdsakas `04-saugu-nesaugu` (59 vieta iš 119) užfiksuotas #968 — ne klaida

HTTP (šio bėgimo realios užklausos, 23:13):
- `content/lt/grade-01/dorinis-ugdymas/04-saugu-nesaugu.json` — 200 (7 114 B, sha256 `283327af…` = repo)
- `content/lt/grade-01/lietuviu-kalba/10-garsine-sandara.json` — 200 (10 791 B, sha256 `7aba611a…` = repo; #980 naujausias)
- `content/lt/grade-01/lietuviu-kalba/12-zinute-skaitytojui.json` — 200 (9 412 B, sha256 `283d2cfb…` = repo)
- neigiama kontrolė `pasaulio-pazinimas/99-nera.json` — 404
- papildomai `content/lt/grade-01/index.json` — 200 (40 973 B, sha256 `72b21d05…` = repo; 119 modulių / 9 kryptys)

Deploymentas: `pages.yml` prie HEAD `94b9441c` — success (`50139594987`), ir 4 ankstesni — success (5/5).
Vartai: `validate_content.py --grade 1 --strict` → 0 klaidų / 0 įspėjimų (rc 0); `check_registry.py --grade 1` → kryptys 9 · index 119 · failai 119 · užduotys 531 (optional 119) · sim 119 · path 119 · našlaičiai 0 · PROBLEMŲ 0 (rc 0).

Nuo #974: moduliai 119→119; 5 kurejo commit'ai (#976–#980 — redaguoti `dorinis.js`, `04-saugu-nesaugu.json` 7 040→7 114 B, garso manifestas su 2 mp3 pakaitalais, 3 lietuvių kalbos moduliai), #975 sistemos-architekto (`docs/KURINIO-STANDARTAS.md`, `scripts/check_view.py`, `scripts/probe_view_broken_word.py`); `index.json` ir `path.json` nejudėjo.

Sprendimas: sutampa. Įrašyta: `research/wiki/changelog.md` (2026-12-17 23:14 įrašas, 9 eilutės) ir `agents/state.json` → `last_publish_check_981` (gitignored). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` neliesti; jokio `git push`; jokio modulio ID nepakeista, nieko nešalinta. `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.

## klaidos

```
session_id: local-ba37f2dbd62db58eadc9c0cb08ee60d12da1e0cba89a456678003e02c8de3b3b
```
