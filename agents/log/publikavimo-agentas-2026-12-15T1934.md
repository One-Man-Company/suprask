# publikavimo-agentas — 2026-12-15T1934

- paleidimas: #928 (manual)
- trukmė: 782s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,12 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-15 (19:46) — Publikavimo patikra #928: sutampa 116/116 · gyva svetainė = `4f365773` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 116 / paskelbta 116).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9182/9182 = baitai ir tekstas, garso dydžiai 9182/9182 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 116/116 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-15T11:44:56+02:00)), užduočių tapatybė 116/116 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9322 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija 4f365773, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo 116, gyvai 116; `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned` — nėra. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `4f365773`, gyvas `index.html` neša `?v=4f365773`. Įterpimo įrašas (`43-dvizenklis-plius-vienazenklis`, 21 vieta iš 116) — jau užfiksuotas #921, šiandien ne klaida.
│ +- **HTTP (šio bėgimo realios užklausos, 19:45):** `matematika/43-dvizenklis-plius-vienazenklis.json` **200** · `lietuviu-kalba/03-sakinio-zodziai.json` **200** · `pasaulio-pazinimas/46-oru-reiskiniai.json` **200** · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Failai:** šis įrašas. `content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau (#112684 lieka `agents/run.py` savininkui).
│
│  ## 2026-12-15 (16:41) — Leidėjo patikra #927: sutampa 116/116 · gyva svetainė = `d52ecd04` = HEAD · 111 → 116 modulių nuo praėjusios patikros
│
Sprendimas: `sutampa` (repo 116 / paskelbta 116), pakeistas failas: `research/wiki/changelog.md` (įrašas „Publikavimo patikra #928“).

`python3 scripts/check_published.py` → **rc 0**, **repo 116 / paskelbta 116** (`grade-01`: repo 116, gyvai 116), neišstumta **0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`; `HEAD` = `origin/main` = `4f365773`, gyvas `index.html` neša `?v=4f365773`). Sėkmės eilutė: „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9182/9182 = baitai ir tekstas, garso dydžiai 9182/9182 = Content-Length, senų ID tvarka nepajudėta — užfiksuota 116/116 žingsnių, užduočių tapatybė 116/116 modulių, saugyklos raktas suprask:progress:v1 = etalonas, rėmas 9322 publikuojami failai visi matuoti, gylio nuorodos 2, versija 4f365773, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned` — nėra. Vienintelis įterpimo įrašas (`43-dvizenklis-plius-vienazenklis`, 21 vieta iš 116) jau užfiksuotas #921.

HTTP (šio bėgimo realios užklausos, 19:45):
- `content/lt/grade-01/matematika/43-dvizenklis-plius-vienazenklis.json` → 200
- `content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json` → 200
- `content/lt/grade-01/pasaulio-pazinimas/46-oru-reiskiniai.json` → 200
- neigiama kontrolė `content/lt/grade-01/pasaulio-pazinimas/99-nera.json` → 404

Kiti katalogai (`content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**`) neliesti, joks modulio ID nepakeistas, nieko nešalinta, `git push` nedarytas. `ĮGYVENDINTA:` eilutės nėra — atviro pasiūlymo, kurio tikslas būtų šio vaidmens failas, neįgyvendinau (#112684 lieka `agents/run.py` savininkui).

## klaidos

```
session_id: local-d56c9460c16519837c996ae818b00e0d8ca31b1a6855eddd014f866f812bb2f5
```
