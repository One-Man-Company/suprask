# publikavimo-agentas — 2026-12-16T1933

- paleidimas: #950 (manual)
- trukmė: 559s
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
│ +## 2026-12-16 (19:42) — Publikavimo patikra #950: sutampa 117/117 · gyva svetainė = `70e7961c` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 117 / paskelbta 117).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9256/9256 = baitai ir tekstas, garso dydžiai 9256/9256 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 117/117 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-16T12:12:18+02:00)), užduočių tapatybė 117/117 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9397 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija 70e7961c, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo 117, gyvai 117; `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped`, `shell_version_values` — nėra. **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `70e7961c`; gyvas `index.html` neša `?v=70e7961c`; gyvas `content/lt/grade-01/index.json` **200** (40 335 B, sha256 `b8509135…` = repo baitai). Įterpimo įrašas (44-nulis-yra-skaicius, 102 vieta iš 117) — užfiksuotas #946, šiandien ne klaida.
│ +- **HTTP (šio bėgimo realios užklausos, 19:42):** `matematika/44-nulis-yra-skaicius.json` **200** (8 919 B, sha256 `76e5d1cb…` = repo) · `pasaulio-pazinimas/48-nusiraminimo-budai.json` **200** (10 126 B, sha256 `6698ace6…` = repo) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B, sha256 `959c9478…` = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Deploymentas:** `pages.yml` prie HEAD (`49823282678`, „[leidejas] #949: research/wiki/changelog.md“) — **success** (1m0s); prieš tai `#948` (`49817100919`) ir `#947` (`49795569400`) taip pat **success** (3/3).
│ +- **Failai:** šis įrašas. `content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-16 (16:37) — Leidėjo patikra #949: sutampa 117/117 · gyva svetainė = `f9280a22` = HEAD · neišstumta 0
│
Sprendimas: **sutampa**.

check_published.py (#950, rc 0):
- Repo 117 modulių / paskelbta 117 (`grade-01`: repo 117, gyvai 117)
- Pervadinti ID: 1 (03-sakinio-tvarka → 03-sakinio-zodziai) — išspręstas
- Įterpimo įrašas (44-nulis-yra-skaicius, 102 vieta iš 117) — užfiksuotas #946, ne klaida
- Garsas 9256/9256 (vardai = baitai ir tekstas, dydžiai = Content-Length); rėmas 9397 failai; kodo nuorodos `?v=` 3/3; JS importai 25/25; versija 70e7961c
- Maršruto tvarka 117/117, užduočių tapatybė 117/117
- missing_on_live, hidden_locally, not_in_path, path_unpinned, task_identity_unpinned, shell_version_unstamped, shell_version_values — nėra
- Neišstumta 0 commit'ų (`origin/main...HEAD` → 0 0); HEAD = origin/main = 70e7961c; gyvas index.html `?v=70e7961c`; gyvas index.json 200, 40335 B, sha256 = repo
- pages.yml: prie HEAD (#949) success; 3/3 paskutiniai successful

HTTP (realios užklausos 19:42, baitai palyginti su repo):
- content/lt/grade-01/matematika/44-nulis-yra-skaicius.json → 200 (8919 B, sha256 76e5d1cb = repo)
- content/lt/grade-01/pasaulio-pazinimas/48-nusiraminimo-budai.json → 200 (10126 B, sha256 6698ace6 = repo)
- content/lt/grade-01/matematika/04-skaiciu-tiese.json → 200 (4984 B, sha256 959c9478 = repo)
- neigiama kontrolėpla content/lt/grade-01/pasaulio-pazinimas/99-nera.json → 404

Failas: research/wiki/changelog.md — įrašas „Publikavimo patikra #950: sutampa 117/117 …“ (7 eilutės). Kiti failai neliesti, jokio git push. `ĮGYodeline` nėra.

`ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas (`research/wiki/changelog.md`), nematau.

## klaidos

```
session_id: local-c29e343116c6a1d9aed235b8f8e189dbd065b28f60c933531d671972e38a5495
```
