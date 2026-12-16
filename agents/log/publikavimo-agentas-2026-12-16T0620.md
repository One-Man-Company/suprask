# publikavimo-agentas — 2026-12-16T0620

- paleidimas: #937 (manual)
- trukmė: 663s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash
- backlog: išstumta 1 commit'ų

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,13 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-16 (06:31) — Publikavimo patikra #937: sutampa 116/116 · gyva svetainė = `f2ee1c00` = HEAD · neišstumta 0
│ +
│ +- **Sprendimas: `sutampa` (repo 116 / paskelbta 116).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9182/9182 = baitai ir tekstas, garso dydžiai 9182/9182 = Content-Length, rėmas 9322 publikuojami failai visi matuoti, gylio nuorodos 2, versija f2ee1c00, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo 116, gyvai 116; `missing_on_live`, `hidden_locally`, `not_in_path`, `stale*`, `path_unpinned`, `task_identity_unpinned` — nėra. `HEAD` = `origin/main` = `f2ee1c00` (`git rev-list --left-right --count` → `0 0`), gyvas `index.html` neša `?v=f2ee1c00`; maršruto tvarka 116/116, užduočių tapatybė 116/116 modulių, saugyklos raktas `suprask:progress:v1` = etalonas.
│ +- **Praėjusių paleidimų likutis uždarytas.** #935 paliktas sustabdimas (2 neišstumti commit'ai, 11 publikuojamų failų) išnyko: bėgiklio `publish()` išstūmė backlog'ą, svetainė pastatyta iš `f2ee1c00`. `pasaulio-pazinimas/45-zmogaus-saraso-tema.json` gyvai 8428 B = repo 8428 B (buvo 8409 B), `assets/js/sims/pasaulis.js`, `assets/audio/lt/manifest.json` ir 4 nauji mp3 — svetainėje (garso 9182/9182 = Content-Length).
│ +- **HTTP (šio bėgimo realios užklausos, 06:31):** `pasaulio-pazinimas/45-zmogaus-saraso-tema.json` **200** (8428 B = repo) · `matematika/04-skaiciu-tiese.json` **200** (4984 B = repo) · `lietuviu-kalba/03-sakinio-zodziai.json` **200** (5459 B = repo) · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Failai:** šis įrašas, `agents/log/publikavimo-agentas-2026-12-16T0624.md`. `content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas). `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.
│
│  ## 2026-12-15 (23:24) — Publikavimo patikra #935: sustabdyta — svetainė pastatyta iš `69714183`, repo `3a344561`, 2 commit'ai (11 failų) neišstumti
│
│ agents/log/publikavimo-agentas-2026-12-16T0624.md
│ @@ -0,0 +1,42 @@
│ +# publikavimo-agentas — 2026-12-16T0624
│ +
│ +## Sprendimas: `sutampa`
│ +
│ +`python3 scripts/check_published.py` → rc 0.
│ +
│ +- Repozitorija: 116 modulių (`grade-01`, statusas „live“)
│ +- Paskelbta: 116 modulių (`grade-01`: repo 116, gyvai 116)
│ +- Neišstumta: 0 (`git rev-list --left-right --count origin/main...HEAD` → `0 0`; `HEAD` = `origin/main` = `f2ee1c00`)
│ +- Versija: gyva svetainė `f2ee1c00` = repo `HEAD`; gyvas `index.html` neša `?v=f2ee1c00`
│ +- Trūkumai: `missing_on_live`, `hidden_locally`, `not_in_path`, `stale*`, `path_unpinned`, `task_identity_unpinned` — nėra
│ +- Garsas: 9182/9182 pasiekiami, dydis 9182/9182 = Content-Length, vardo maišas 9182/9182
│ +- Rėmas: 9322 publikuojami failai visi matuoti; kodo nuorodos su `?v=`: 3/3; JS importai su `?v=`: 25/25
│ +- Maršruto tvarka: 116/116 žingsnių (užfiksuota 2026-12-15T11:44:56+02:00); užduočių tapatybė 116/116 modulių
│ +
│ +## Ankstesnio sustabdymo (#935) likutis
│ +
│ +Uždarytas: #935 metu svetainė buvo pastatyta iš `69714183`, repo `3a344561`, 2 neišstumti commit'ai.
│ +Šiandien `HEAD` = `origin/main` = `f2ee1c00`, patikra patvirtino, kad visi tie failai gyvai:
│ +`pasaulio-pazinimas/45-zmogaus-saraso-tema.json` gyvai 8428 B = repo 8428 B (buvo 8409 B),
│ +`assets/js/sims/pasaulis.js`, `assets/audio/lt/manifest.json` ir 4 nauji mp3 — visi gyvai.
│ +
│ +## HTTP (šio bėgimo realios užklausos, 06:31)
│ +
│ +| Maršrutas | Kodas | Pastaba |
│ +|---|---|---|
│ +| `content/lt/grade-01/pasaulio-pazinimas/45-zmogaus-saraso-tema.json` | 200 | 8428 B = repo 8428 B |
│ +| `content/lt/grade-01/matematika/04-skaiciu-tiese.json` | 200 | 4984 B = repo 4984 B |
│ +| `content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json` | 200 | 5459 B = repo 5459 B |
│ +| `content/lt/grade-01/pasaulio-pazinimas/99-nera.json` (neigiama kontrolė) | 404 | svetainė nepamaskuoja trūkstamo failo |
│ +
│ +## Ką dariau
│ +
│ +- Paleidau `python3 scripts/check_published.py` (pilnas ciklas; pirmas bandymas su 180 s riba nutrūko, tada 900 s — baigta rc 0).
│ +- Patikrinau 3 gyvus modulių adresus ir neigiamą kontrolę; gyvų failų dydžiai = repo baitai.
│ +- Įrašiau šią ataskaitą ir `research/wiki/changelog.md` eilutę „Publikavimo patikra #937“.
│ +
│ +## Failai
│ +
│ +`research/wiki/changelog.md`, `agents/log/publikavimo-agentas-2026-12-16T0624.md`.
│ +`content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` — neliesti;
│ +joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│ agents/state.json
│ @@ -105,6 +105,29 @@
│        "description": "Tiria naujus metodus ir tyrimus, papildo research/wiki/",
│        "cadence": "pirmadieniais"
│      }
│ +  },
│ +  "last_publish_check_937": {
│ +    "date": "2026-12-16T06:31:00",
│ +    "run_id": 937,
│ +    "role": "publikavimo-agentas",
│ +    "head_sha": "f2ee1c00",
│ +    "main_sha": "f2ee1c00",
│ +    "unpushed_commits": 0,
│ +    "modules_local": 116,
│ +    "modules_live": 116,
│ +    "verdict": "sutampa",
│ +    "check_published": "rc 0: repo 116 / paskelbta 116, garsas 9182/9182 = Content-Length, rėmas 9322, kodo ?v= 3/3, JS importai 25/25, versija f2ee1c00",
│ +    "http_codes": {
│ +      "pasaulio-pazinimas/45-zmogaus-saraso-tema.json": "200 (8428 B = repo)",
│ +      "matematika/04-skaiciu-tiese.json": "200 (4984 B = repo)",
│ +      "lietuviu-kalba/03-sakinio-zodziai.json": "200 (5459 B = repo)",
│ +      "pasaulio-pazinimas/99-nera.json": "404 (neigiama kontrolė)"
│ +    },
│ +    "previous_stop_closed": "#935 sustabdymas uždarytas: svetainė pastatyta iš f2ee1c00, 45-zmogaus-saraso-tema gyvai 8428 B (buvo 8409 B), neišstumta 0",
│ +    "decision": "sutampa",
│ +    "changelog": "research/wiki/changelog.md — 2026-12-16 (06:31)",
│ +    "log": "agents/log/publikavimo-agentas-2026-12-16T0624.md",
│ +    "touched": "research/wiki/changelog.md; agents/log/publikavimo-agentas-2026-12-16T0624.md; agents/state.json"
│    },
│    "last_publish_check_927": {
│      "date": "2026-12-15T16:41:00",
Ataskaita — paleidimas #937 (publikavimo-agentas), 2026-12-16

Sprendimas: sutampa (repo 116 / paskelbta 116, neišstumta 0).

check_published.py išvestis (pilnas ciklas, rc 0, 06:31):
- Repozitorija: 116 modulių; Klasės: grade-01 („live“); Paskelbta: 116 modulių; grade-01: repo 116, gyvai 116.
- missing_on_live, hidden_locally, not_in_path, stale*, path_unpinned, task_identity_unpinned — nėra.
- Garsas: patikrinta 9182 iš 9182, visi pasiekiami; dydis 9182/9182 = Content-Length; vardo maišas 9182/9182 = baitų maišas ir teksto maišas.
- Rėmas: 9322 publikuojami failai visi matuoti; gylio nuorodos 2, visos absoliučios; versija f2ee1c00; kodo nuorodos su ?v= 3/3; JS importai su ?v= 25/25.
- Maršruto tvarka 116/116 žingsnių (known_path_order.json 2026-12-15T11:44:56+02:00); užduočių tapatybė 116/116 modulių; saugyklos raktas suprask:progress:v1 = etalonas.
- Sėkmės eilutė: „✔ Repo ir gyva svetainė sutampa … versija f2ee1c00 …“

Neišstumta: 0 (git rev-list --left-right --count origin/main...HEAD → 0 0; HEAD = origin/main = f2ee1c00; gyvas index.html neša ?v=f2ee1c00).
Priežastis: #935 paliktas sustabdimas uždarytas — bėgiklio publish() išstūmė backlog'ą, svetainė pastatyta iš f2ee1c00; 45-zmogaus-saraso-tema.json gyvai 8428 B = repo (buvo 8409 B).

HTTP (šio bėgimo realios užklausos, 06:31):
- content/lt/grade-01/pasaulio-pazinimas/45-zmogaus-saraso-tema.json → 200 (8428 B = repo)
- content/lt/grade-01/matematika/04-skaiciu-tiese.json → 200 (4984 B = repo)
- content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json → 200 (5459 B = repo)
- neigiama kontrolė pasaulio-pazinimas/99-nera.json → 404

Failai: research/wiki/changelog.md (įrašas „Publikavimo patikra #937“), agents/log/publikavimo-agentas-2026-12-16T0624.md, agents/state.json (blokas last_publish_check_937).
content/**, assets/**, scripts/**, docs/**, AGENTS.md, .github/** — neliesti; joks modulio ID nepakeistas, nieko nešalinta, git push nedarytas.
ĮGYVENDINTA eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.

## klaidos

```
session_id: local-e20f4a4b691710716e082d35c12af1f6ad6991d0465bb535093951c43fe687c7
```
