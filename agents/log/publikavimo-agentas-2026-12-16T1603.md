# publikavimo-agentas — 2026-12-16T1603

- paleidimas: #948 (manual)
- trukmė: 678s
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
│ +## 2026-12-16 (16:15) — Publikavimo patikra #948: sutampa 117/117 · gyva svetainė = `bc630ac2` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 117 / paskelbta 117).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9256/9256 = baitai ir tekstas, garso dydžiai 9256/9256 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 117/117 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-16T12:12:18+02:00)), užduočių tapatybė 117/117 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9397 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija bc630ac2, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo 117, gyvai 117; `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped`, `shell_version_values` — nėra. Garsas: 9256 iš 9256 — visi pasiekiami ir tokio pat dydžio (diskas = Content-Length). **Neišstumta 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`); `HEAD` = `origin/main` = `bc630ac2`; gyvas `index.html` neša `?v=bc630ac2`.
│ +- **Praėjusio paleidimo (#946) likutis uždarytas.** Tada paliktas 6 commit'ų backlog'as (80 publikuojamų failų) bėgiklio `_publish()` išstūmė: 117-asis modulis `matematika/44-nulis-yra-skaicius.json` gyvai **200** (8919 B, sha256 `76e5d1cb…` = repo) ir `pasaulio-pazinimas/48-nusiraminimo-budai.json` gyvai **200** (10126 B, sha256 `6698ace6…` = repo); garso įrašų 9182 → 9256. Įterpimo įrašas (44-nulis-yra-skaicius, 102 vieta iš 117) — jau užfiksuotas #946, šiandien ne klaida.
│ +- **HTTP (šio bėgimo realios užklausos, 16:10):** `matematika/44-nulis-yra-skaicius.json` **200** (8919 B = repo) · `pasaulio-pazinimas/48-nusiraminimo-budai.json` **200** (10126 B = repo) · `matematika/04-skaiciu-tiese.json` **200** (4984 B = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Failai:** šis įrašas. `content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-16 (12:15) — Publikavimo patikra #946: **ištaisyta** — 6 commit'ai (80 publikuojamų failų) buvo užblokuoti `check_audio.py` ffprobe vartų; vartai taisyti, naujas 117-asis modulis `44-nulis-yra-skaicius`
│
check_published.py (#948, pilnas bėgimas 16:08–16:14, rc 0):

Repo 117 modulių / paskelbta 117 (`grade-01`: repo 117, gyvai 117). Neišstumta 0 commit'ų (`origin/main...HEAD` → 0 0); HEAD = origin/main = bc630ac2; gyvas index.html neša `?v=bc630ac2`. Sėkmės eilutė: ID ir seka sutampa, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9256/9256 = baitai ir tekstas, garso dydžiai 9256/9256 = Content-Length, rėmas 9397 publikuojami failai visi matuoti, kodo nuorodos su `?v=` 3/3, JS importai 25/25, versija bc630ac2; maršruto tvarka 117/117, užduočių tapatybė 117/117. `missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `task_identity_unpinned`, `shell_version_unstamped`, `shell_version_values` — nėra.

HTTP (realios užklausos 16:10, baitai palyginti su repo):
- content/lt/grade-01/matematika/44-nulis-yra-skaicius.json → 200 (8919 B, sha256 76e5d1cb… = repo)
- content/lt/grade-01/pasaulio-pazinimas/48-nusiraminimo-budai.json → 200 (10126 B, sha256 6698ace6… = repo)
- content/lt/grade-01/matematika/04-skaiciu-tiese.json → 200 (4984 B, sha256 959c9478… = repo)
- neigiama kontrolė content/lt/grade-01/pasaulio-pazinimas/99-nera.json → 404

Sprendimas: sutampa. Praėjusio paleidimo (#946) 6 commit'ų backlog'as išstumtas, 117-asis modulis ir 74 nauji garso įrašai (9182 → 9256) gyvai.

Failas: research/wiki/changelog.md — įrašas „Publikavimo patikra #948: sutampa 117/117 …“. Kiti failai neliesti, jokio git push. ĮGYVENDINTA eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, nematau.

## klaidos

```
session_id: local-2e6b65072f959663f1c84429eb0f12b24d057fb647784fea96f61bfbd3e03dfa
```
