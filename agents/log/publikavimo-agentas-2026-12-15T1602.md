# publikavimo-agentas — 2026-12-15T1602

- paleidimas: #926 (manual)
- trukmė: 739s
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
│ +## 2026-12-15 (16:14) — Publikavimo patikra #926: sutampa 116/116 · gyva svetainė = `ed94c3bf` = HEAD, 3 commit'ai išstumti, garso 9182/9182
│ +
│ +- **Sprendimas: `sutampa` (repo 116 / paskelbta 116).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9182/9182 = baitai ir tekstas, garso dydžiai 9182/9182 = Content-Length, rėmas 9322 publikuojami failai visi matuoti, gylio nuorodos 2, versija ed94c3bf, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo 116, gyvai 116; `missing_on_live`, `hidden_locally`, `not_in_path`, `stale*`, `path_unpinned`, `task_identity_unpinned` — nėra. **Neišstumta 0** (`git rev-list origin/main..HEAD` tuščias); `HEAD` = `origin/main` = `ed94c3bf`, gyvas `index.html` neša `?v=ed94c3bf`. #921 lauktas blokatorius (3 commit'ai / 70 publikuojamų failų, tarp jų `43-dvizenklis-plius-vienazenklis`) pašalintas — svetainė pastatyta iš to paties commit'o.
│ +- **HTTP (šio bėgimo realios užklausos, 16:12):** `matematika/43-dvizenklis-plius-vienazenklis.json` **200** · `lietuviu-kalba/03-sakinio-zodziai.json` **200** · `pasaulio-pazinimas/46-oru-reiskiniai.json` **200** · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Failai:** šis įrašas. `content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau (#112684 lieka `agents/run.py` savininkui).
│
│  ## 2026-12-15 (12:06) — Publikavimo patikra #921: seka ir užduočių tapatybė užfiksavo 116-ąjį modulį (115 → 116) · svetainė dar 115, nes 3 commit'ai neišstumti
│
Sprendimas: `sutampa`.

`python3 scripts/check_published.py` (pilnas režimas, rc 0): repo 116 moduliai / paskelbta 116, garsas 9182/9182 pasiekiami ir dydžiai 9182/9182 = Content-Length, svetainės kodas 19 failų, kodo nuorodos su `?v=` 3/3, JS importai 25/25, versija `ed94c3bf` = HEAD = `origin/main`, neišstumta 0 commit'ų, `missing_on_live` / `hidden_locally` / `not_in_path` / `path_unpinned` / `task_identity_unpinned` tušti. Aprėptis 9322 publikuojami failai, gylio nuorodos 2.

HTTP (šio bėgimo realios užklausos):
- `content/lt/grade-01/matematika/43-dvizenklis-plius-vienazenklis.json` → 200
- `content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json` → 200
- `content/lt/grade-01/pasaulio-pazinimas/46-oru-reiskiniai.json` → 200
- neigiama kontrolė `pasaulio-pazinimas/99-nera.json` → 404

Pakeistas failas: `research/wiki/changelog.md` (įrašas „Publikavimo patikra #926“). Kiti katalogai neliesti, modulio ID nekeisti, `git push` nedarytas. #921 lauktas 3 commit'ų backlog'as jau išstumtas — `43-dvizenklis-plius-vienazenklis` gyvas.

`ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau (#112684 lieka `agents/run.py` savininkui).

## klaidos

```
session_id: local-1176e2ff89462e2c5b6d38b8d9c8cd29e1c35245dea4935f1205fa70f6cf71bd
```
