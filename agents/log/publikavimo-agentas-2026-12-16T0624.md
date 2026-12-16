# publikavimo-agentas — 2026-12-16T0624

## Sprendimas: `sutampa`

`python3 scripts/check_published.py` → rc 0.

- Repozitorija: 116 modulių (`grade-01`, statusas „live“)
- Paskelbta: 116 modulių (`grade-01`: repo 116, gyvai 116)
- Neišstumta: 0 (`git rev-list --left-right --count origin/main...HEAD` → `0 0`; `HEAD` = `origin/main` = `f2ee1c00`)
- Versija: gyva svetainė `f2ee1c00` = repo `HEAD`; gyvas `index.html` neša `?v=f2ee1c00`
- Trūkumai: `missing_on_live`, `hidden_locally`, `not_in_path`, `stale*`, `path_unpinned`, `task_identity_unpinned` — nėra
- Garsas: 9182/9182 pasiekiami, dydis 9182/9182 = Content-Length, vardo maišas 9182/9182
- Rėmas: 9322 publikuojami failai visi matuoti; kodo nuorodos su `?v=`: 3/3; JS importai su `?v=`: 25/25
- Maršruto tvarka: 116/116 žingsnių (užfiksuota 2026-12-15T11:44:56+02:00); užduočių tapatybė 116/116 modulių

## Ankstesnio sustabdymo (#935) likutis

Uždarytas: #935 metu svetainė buvo pastatyta iš `69714183`, repo `3a344561`, 2 neišstumti commit'ai.
Šiandien `HEAD` = `origin/main` = `f2ee1c00`, patikra patvirtino, kad visi tie failai gyvai:
`pasaulio-pazinimas/45-zmogaus-saraso-tema.json` gyvai 8428 B = repo 8428 B (buvo 8409 B),
`assets/js/sims/pasaulis.js`, `assets/audio/lt/manifest.json` ir 4 nauji mp3 — visi gyvai.

## HTTP (šio bėgimo realios užklausos, 06:31)

| Maršrutas | Kodas | Pastaba |
|---|---|---|
| `content/lt/grade-01/pasaulio-pazinimas/45-zmogaus-saraso-tema.json` | 200 | 8428 B = repo 8428 B |
| `content/lt/grade-01/matematika/04-skaiciu-tiese.json` | 200 | 4984 B = repo 4984 B |
| `content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json` | 200 | 5459 B = repo 5459 B |
| `content/lt/grade-01/pasaulio-pazinimas/99-nera.json` (neigiama kontrolė) | 404 | svetainė nepamaskuoja trūkstamo failo |

## Ką dariau

- Paleidau `python3 scripts/check_published.py` (pilnas ciklas; pirmas bandymas su 180 s riba nutrūko, tada 900 s — baigta rc 0).
- Patikrinau 3 gyvus modulių adresus ir neigiamą kontrolę; gyvų failų dydžiai = repo baitai.
- Įrašiau šią ataskaitą ir `research/wiki/changelog.md` eilutę „Publikavimo patikra #937“.

## Failai

`research/wiki/changelog.md`, `agents/log/publikavimo-agentas-2026-12-16T0624.md`.
`content/**`, `assets/**`, `scripts/**`, `docs/**`, `AGENTS.md`, `.github/**` — neliesti;
joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
