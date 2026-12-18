# publikavimo-agentas — 2026-12-18T1140

- paleidimas: #989 (manual)
- trukmė: 859s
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
│ +## 2026-12-18 (11:54) — Publikavimo patikra #989: **ištaisyta** — 120/120 sutampa; naujas `07-skulptura-turi-daug-pusiu` nebuvo maršruto sekoje ir užduočių tapatybėje (užfiksuota #989)
│ +
│ +- **Sprendimas: `ištaisyta` (repo 120 / paskelbta 120).** Pirmas `python3 scripts/check_published.py` bėgimas → **rc 1**: „1 modulio užduočių tapatybė neužfiksuota (119/120 užfiksuota, pvz. grade-01/07-skulptura-turi-daug-pusiu)“ ir „1 modulių tvarka neužfiksuota (jų perstatymas nematomas, iš 120 žingsnių)“; `path_unpinned = ["07-skulptura-turi-daug-pusiu"]`, `task_identity_unpinned = ["grade-01/07-skulptura-turi-daug-pusiu"]`; `missing_on_live`, `hidden_locally`, `not_in_path` — nėra. Taisyta pagal vaidmens 4a žingsnį: `python3 scripts/check_published.py --accept-order --run-id 989` (sausa eiga: 119 → 120, 1 ID) → `--accept-order --apply --run-id 989`; `python3 scripts/check_task_identity.py --accept --run-id 989` (sausa eiga) → `--accept --apply --run-id 989` (grade-01 120, run #989). Po to antras **pilnas** `check_published.py` → **rc 0**, `verdict.ok = true`, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9530/9530 = baitai ir tekstas, garso dydžiai 9530/9530 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 120/120 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-18T11:49:04+02:00)), užduočių tapatybė 120/120 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9573 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, versija ba61b238, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“; `deploy_waited 0`; versija viena reikšmė (`ba61b238`, ne mišri); `shell_version_unstamped 0`, `js_import_unstamped 0`. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `ba61b238`. Pervadintas ID (1) — `03-sakinio-tvarka → 03-sakinio-zodziai`, migracija P1–P8 įvykdyta (anksčiau užregistruota), ne klaida.
│ +- **Įterpimo pėdsakas užfiksuotas matomai:** `07-skulptura-turi-daug-pusiu` yra 115 vieta iš 120 (prieš `17-arbatos-deme`) — įterpta į maršruto vidurį (prie temos kaimyno), tad po jo einantiems moduliams pasislinko „kitas žingsnis“ ir eilės numeriai. Įrankis patvirtino, kad jau užfiksuotų ID santykinė tvarka nepakito; `path_reordered 0`, `path_differs 0`. `git diff` rodo `scripts/known_path_order.json` (119 → 120, `accepted_at 2026-12-18T11:49:04+02:00`, note su #989) ir `scripts/known_task_identity.json` (grade-01 120, run #989).
│ +- **HTTP (šio bėgimo realios užklausos, 11:51):** `daile/07-skulptura-turi-daug-pusiu.json` **200** (7 988 B, sha256 `54f55191…` = repo) · `lietuviu-kalba/01-garsas-ir-raide.json` **200** (5 319 B, sha256 `e6dd0eb9…` = repo) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B, sha256 `959c9478…` = repo) · **neigiama kontrolė** `daile/99-nera.json` **404**.
│ +- **Deploymentas:** `pages.yml` prie HEAD `ba61b238` (`50267203379`) — **success**, 2026-12-18T09:32:48Z; prieš jį `50247579898` (`c3a4ef68`), `50243650377` (`8ee7da01`), `50234895958` (`219d2ef9`), `50230905849` (`357da6e9`) — visi **success** (5/5).
│ +- **Nuo praėjusios publikavimo patikros (#983, 2026-12-18 06:29, 119 modulių):** moduliai **119 → 120** (naujas `daile/07-skulptura-turi-daug-pusiu.json` per #987 ir simuliacija `assets/js/sims/daile.js` per #988), užduotys 531 → 535, garso įrašai 9430 → 9530; `pages.yml` 5/5 success.
│ +- **Vartai:** `python3 scripts/validate_content.py --grade 1 --strict` → 0 klaidų / 0 įspėjimų (rc 0); `python3 scripts/check_registry.py --grade 1` → kryptys 9 · index 120 · failai 120 · užduotys 535 (optional 120) · sim 120 · path 120 · našlaičiai 0 · PROBLEMŲ 0 (rc 0).
│ +- **Failai:** `scripts/known_path_order.json`, `scripts/known_task_identity.json`, šis įrašas, `agents/state.json` (`last_publish_check_989`, gitignored). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-18 (06:29) — Publikavimo patikra #983: sutampa 119/119 · gyva svetainė = `9b8af756` = HEAD · neišstumta 0
│
Abu foniniai `check_published.py` bėgimai jau perskaityti ir įtraukti į #989 ataskaitą bei changelog įrašą: pirmas rc 1 (du neužfiksuoti naujo modulio įrašai), antras po užfiksavimo — rc 0, 120/120 sutampa. Papildomų veiksmų nereikia.

## klaidos

```
session_id: local-077e828615a05516166da1ddf0cc2da4907ec7b35d1759b465a9167c942aafc6
```
