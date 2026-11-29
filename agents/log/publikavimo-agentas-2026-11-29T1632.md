# Publikavimo agentas #632 — 2026-11-29 (kanoninė ataskaita)

## Sprendimas

**`sutampa`** — repo ir gyva svetainė sutampa visose srityse. Publikuoti nereikėjo nieko, prarastų ID ar modulių nėra.

Papildomai **ištaisyti** du mano vaidmens failų defektai: vienas matavimo (`scripts/check_published.py`), vienas publikavimo žymėjimo (`.github/workflows/pages.yml`). Abu latentiniai šiandien, abu realūs vaikui pirmą kartą panaudojus trūkstamą importo formą.

## `check_published.py` išvestis

```
Repozitorija: 94 moduliai
Klasės:       grade-01 (statusas „live“ iš content/lt/grades.json)
Paskelbta:    94 moduliai
  · grade-01: repo 94, gyvai 94
Pervadinti ID, priimta ir užregistruota (1):
  - grade-01 03-sakinio-tvarka → 03-sakinio-zodziai (žyma perkeliama — index.json
    „03-sakinio-zodziai“ turi renamed_from, progress.js migruoja)
Garsas: patikrinta 2922 iš 2922 (visi) — visi pasiekiami
  dydis: 2922 iš 2922 — visi tokio pat dydžio (diskas = Content-Length)
Garso vardai: 2922 iš 2922 — vardo maišas = baitų maišas IR priekis = teksto maišas
✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai,
  svetainės kodas 19 failų, garso vardai 2922/2922 = baitai ir tekstas, garso dydžiai
  2922/2922 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 94/94 žingsnių,
  lyginta su grade-01 scripts/known_path_order.json (2026-11-29T11:30:00+02:00)),
  rėmas 3040 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos
  absoliučios, versija 39d57262, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 24/24).
```

`verdict: {"ok": true, "reasons": [], "label": "sutampa"}` · rc 0 · 116 s

**Neišstumta commit'ų: 0** (`git rev-list --left-right --count origin/main...HEAD` → `0 0`). `missing_on_live` 0 · `hidden_locally` 0 · `not_in_path` 0 · `orphan_files` 0 · `missing_in_repo` 0 · `live_missing` 0 · `stale` 0 · `stale_unknown` 0 · `stale_unmeasured` 0 · `path_unpinned` 0 · `deploy_pending false` · `cdn_stale_count` 0 · `retried_requests` 0.

## HTTP kodai (gyvi adresai)

```
content/lt/grade-01/technologijos/11-ikraunama-ar-vienkartine.json  200  (9 002 B)
content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json          200
content/lt/grade-01/daile/01-spalva-ir-nuotaika.json                200  (7 169 B)
content/lt/grade-01/index.json                                      200  (32 641 B)
content/lt/grade-01/matematika/99-nera.json                         404  (neigiama kontrolė)
index.html 200 · 404.html 200
```

## Nepriklausomai patikrinta, ne vien įrankio sakiniu

- **98/98 baitais lygūs** (`sha256`, ne dydis): visi 94 modulių failai iš `index.json` + `index.json` + `path.json` + `grades.json` + garso `manifest.json`.
- **17/17** `assets/js|css` failų, nuėmus `?v=<sha8>`, identiški repo (app.js, registry.js, progress.js, speech.js, 10 × sims, main.css).
- **80/80 mp3** (40 atsitiktinių manifesto raktų × n/s) baitais lygūs; 12/12 dekodavosi `ffprobe` (22 050 Hz).
- **Chromium, 360 ir 1440 px, gyvas adresas:** 94/94 modulių maršrutai — 0 `pageerror`, 0 nepavykusių užklausų, horizontali slinktis 0, užduotys 4–5, sim mazgai ≥ 2, sim scenos 5–176 mazgų, 1–17 valdiklių. 9 krypčių puslapiai: ID tvarka = `path.json`, žingsnių numeriai = `path.json` pozicijos.
- **„Kitas žingsnis“ grandinė** 8/8 (įskaitant #66→#67→#68 per naują modulį ir abu galus); 94/94 `.card.mod-row` klasės puslapyje.
- **404 puslapis** 6 skirtinguose gyliuose — lietuviškas („Čia nieko nėra“), stilingas (`rgb(253,248,239)`, `main.css?v=39d57262`), grįžimas į `/suprask/`, 0 klaidų.
- **Brave skydų režimas** (`localStorage` → `SecurityError`) 360 ir 1440 px — 0 `pageerror`, klasė ir modulis veikia, grįžtamasis ryšys rodomas.
- **Pervadinimas:** senas `03-sakinio-tvarka` → „Kas? Ką veikia?“, išgalvotas ID → „Nerasta“. `localStorage` migracija patvirtinta: senas raktas `03-sakinio-tvarka` su `solved [0,1,2,3]` → po klasės puslapio lieka TIK `03-sakinio-zodziai`, skaičius „1 iš 94“; naujas vaikas su 4 išspręstomis užduotimis → „1 iš 94“.
- **Naujo modulio simuliacija:** 5 valdikliai, visi 22 mp3 užklausimai 200, 0 klaidų.

## Kas pakeista (5 failai)

1. **`scripts/check_published.py`** — defektas mano pačiame įrankyje (LL-259). Sėkmės eilutė „kodo nuorodos su `?v=`: 3/3“ buvo **teisinga apie 3 HTML atributus**, bet naršyklė tame pačiame puslapyje įkelia dar **24** `assets/js/*.js` → kito `.js` importus, kuriems `pages.yml` taip pat deda žymę — ir nė vieno jų niekas nematavo. Dabar `js_import_stamps()` / `js_import_versions_all()` matuoja visas penkias importo formas gyvuose failuose; `strip_js_comments()` atskiria kodą nuo komentarų (be jo komentaras `// imported from "./old.js"` darytų vartą klaidingai raudoną — o toks vartas moko jį apeiti). `report()` rašo `js_import_refs`/`stamped`/`unstamped`/`measured`, `verdict()` turi dvi naujas priežastis, sėkmės eilutė — „JS importai su `?v=`: 24/24“.
2. **`.github/workflows/pages.yml`** — žymės `sed` raštas ir jo `leftover` vartas dengė **skirtingas** formų aibes. Matuota su **tikra** workflow eilute: `import "./bare.js"` ir `import './bare2.js'` (šalutinio poveikio) krisdavo pro **abu** — publikavimas likdavo žalias, o vaikas tam failui iki ~10 min. gaudavo seną kopiją; `import{A} from"./nospace.js"` (be tarpų) krisdavo pro `sed`. Naujas raštas ima kabutėse esantį kelią po `import`/`from`/`import(`, vartas — tą pačią šeimą. Idempotentiškas (antras bėgimas žymės nedubliuoja); komentarų neliečia.
3. **`scripts/probe_js_import_stamps.py`** (naujas) — 19 lūkščių, **24 patikros**, be tinklo, < 1 s. **Neigiama kontrolė** su `git show HEAD:scripts/check_published.py` → **2/24**; zondas nepasiklysta išimtimi, o įvardija kiekvieną lūkštį.
4. **`research/wiki/guidelines/pamokos.md`** — LL-259 „Žymė, kuri dedama vienai importo formai, o tikrinama kita“.
5. **`research/wiki/changelog.md`** — įrašas su skaičiais.

## Vartai

`validate_content --grade 1 --strict` 0/0 · `check_registry` 94/418/94/94, našlaičiai 0, PROBLEMŲ 0 · `check_docs_facts` 0 klaidų · `check_language --grade 1 --strict` 0/0 · `check_refs` 26/26 · `check_ui` 0/0 · `check_lessons` 259 įrašai · `check_agents` rc 0 · `check_navigation` 97 perėjimai 0 · `check_view` gyvai 3/3 · `check_audio` 1 461 tekstas / 2 922 įrašai · visi **49** `probe_*.py` rc 0 · `--path-order` rc 0 · `--scope` rc 0 · tikras `pages.yml` surinkimo + žymėjimo žingsnis laikiname `_site`: 24/24 importai, 3 HTML nuorodos, `leftover` tuščias, rc 0.

## Neliesta

`content/**`, `assets/**`, `docs/**`, `AGENTS.md`, modulio ID, `index.json`/`path.json`, garsas, kitų vaidmenų failai. Vertės: moduliai 94, simuliacijos 94, užduotys 418, garsas 2 922 — nepakito. Jokio `git push` nedaryta (bėgiklio darbas).

## Neišmatuota / atvira

- 200 % teksto padidėjimas (`check_view --text-scale`) ir `check_view` visai klasei (188 patikros) nešio paleidimo biudžete nepakako — geometrijos su padidintu tekstu neteigiu.
- Siūlau atskiru paleidimu: `check_refs.py` jau skaito importo formas, o dabar jas skaito ir `check_published.py` — bet abiejų formų aibės gali vėl išsiskirti; verta vieno šaltinio (bendros konstantos) ir zondo, kuris lygina.
- `pages.yml` `files:` filtras (`validate.yml` `paths`) neapima `.github/workflows/*` pakeitimų turinio patikros — CI paleidžia `validate` per `.github/**`, tad tai veikia; neprieštarauju, tik užfiksuoju.
