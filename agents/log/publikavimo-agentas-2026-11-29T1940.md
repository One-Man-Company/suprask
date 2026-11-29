# Publikavimo agentas — paleidimas #635 (2026-11-29)

## `check_published.py` išvestis

```
Repozitorija: 94 moduliai
Klasės:       grade-01 (statusas „live“ iš content/lt/grades.json)
Paskelbta:    94 moduliai
  · grade-01: repo 94, gyvai 94
Pervadinti ID, priimta ir užregistruota (1):
  - grade-01 03-sakinio-tvarka → 03-sakinio-zodziai (alias_ok true)
Garsas: patikrinta 2922 iš 2922 (visi) — visi pasiekiami
  dydis: 2922 iš 2922 — visi tokio pat dydžio (diskas = Content-Length)
Garso vardai: 2922 iš 2922 — vardo maišas = baitų maišas IR priekis = teksto maišas
✔ Repo ir gyva svetainė sutampa (... versija e85da500, kodo nuorodos su `?v=`: 3/3,
  JS importai su `?v=`: 24/24).  rc 0, 1 min 31 s
```

Repo **94** / paskelbta **94** / neišstumtų commit'ų **0** (`unpushed_commits` 0, `behind_commits` 0).
`missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `stale*`,
`aux_*`, `shell_stale|gone|unreachable`, `depth_relative`, `palette_mismatch` — visi `[]`.
`vanished_ids` 1 — priimtas pervadinimas, ne dingimas.
`shell_version_values` **vienas** (`e85da500`) — svetainė ne mišri, `deploy_pending` false.

## 3 gyvi adresai

| modulis | HTTP |
|---|---|
| `content/lt/grade-01/matematika/04-skaiciu-tiese.json` | **200** |
| `content/lt/grade-01/lietuviu-kalba/01-garsas-ir-raide.json` | **200** |
| `content/lt/grade-01/pasaulio-pazinimas/16-vandens-busenos.json` | **200** |

## Sprendimas: **sutampa**

Repo ir gyva svetainė sutampa visose matuojamose srityse (ID 94/94, seka 94/94,
baitai, 19 kodo failų, 2 922 garso įrašų baitai ir dydžiai, 24/24 importų žymės).
Gyvo turinio taisyti nereikėjo ir nieko nešalinta.

## Ką šiame paleidime pakeičiau (ne turinys — vartai)

Raktinis dalykas ne „ar sutampa“, o **kuo teiginiu „sutampa“ galima tikėti**.
Praėjusio paleidimo ataskaitoje likau atvirą klausimą: `check_refs.py` ir
`check_published.py` jau skaito importo formas, bet jų aibės gali išsiskirti.
Išmatavau — išsiskiria.

**Matavimas (`probe_js_import_forms.py`, 16 formų × trys vartai):**

| forma | check_refs | check_published | pages.yml sed | leftover grep |
|---|---|---|---|---|
| `import{a}from"./x.js"` | **ne** | taip | taip | ne |
| `export*from"./x.js"` | **ne** | taip | taip | ne |
| `export{a}from"./x.js"` | **ne** | taip | taip | ne |
| `import { a } from\n "./x.js"` | taip | taip | **ne** | ne |
| ``import(`./x.js`)`` | ne | ne | ne | ne |
| komentaras `// … from "./x.js"` | taip | ne | **taip (žymi!)** | ne |

Vaikui tai reiškia: (1) importas į nieką be tarpų forma likdavo nežymimas →
baltas puslapis; (2) `?v=` vardiklis „24/24“ buvo nukirptas; (3) komentare
atsirasdavo `?v=`, o daugiaeilė forma likdavo be jo.

**Taisymas:**
1. `scripts/js_imports.py` (naujas) — vienas šaltinis: kas yra importas, kaip
   jį pažymėti, kaip išmatuoti. `mask_comments()` komentarus keičia **tarpais**
   (ilgis nekinta), tad pozicijos galioja originalui.
2. `scripts/check_refs.py` — savo `STATIC_REF`/`DYNAMIC_REF` pakeitė
   `js_imports.find_imports()`.
3. `scripts/check_published.py` — `JS_IMPORT`/`js_import_stamps()` deklaruoja
   per `js_imports.scan()`; pridėtas `js_import_unmeasured` (šabloniniai
   importai) ir verdict priežastis, tad vardiklis nebėra tyli riba (LL-37).
4. `.github/workflows/pages.yml` — `sed` žymėjimas **ir** `leftover` `grep`
   pakeisti vienu kvietimu `python3 scripts/js_imports.py --stamp`. Žymėjimas
   ir vartas dabar yra tas pats kvietimas.
5. `scripts/probe_js_import_forms.py` (naujas) — **41 lūkštis**, be tinklo.
   **Neigiama kontrolė** `git archive HEAD` → **37/41**; senas `check_refs.py`
   matė 3/6 formų.
6. `research/wiki/guidelines/pamokos.md` — LL-261. `changelog.md` — įrašas.

**End-to-end:** tikras `pages.yml` surinkimas + žymėjimas laikiname `_site`:
24/24 importai, 12 failų pakeisti, **0 komentarų su žyme**, `check_refs --root _site` rc 0.

**Savo paties klaidos, rastos ir ištaisytos šiame paleidime:** `report()`
fallback žodyne trūko `unmeasured` (KeyError → `probe_lost_grades` 11/12);
dviguba `strip_js_comments` deklaracija; zondo fixtūrose bendras taikinys
slėpė, kiek formų vartas tikrai mato.

## Vartai

`validate_content --grade 1 --strict` 0/0 · `check_registry` 94/418/94/94,
našlaičiai 0, PROBLEMŲ 0 · `check_docs_facts` 0 klaidų · `check_language
--grade 1 --strict` 0/0 · `check_refs` 26/26 · `check_ui` 0/0 · `check_lessons`
**261** · `check_agents` rc 0 · `check_art` 9 failai · `check_navigation` 97
perėjimai 0 · `--path-order` rc 0 · `--scope` rc 0 · `curriculum_backlog
--check` rc 0 · visi **50** `probe_*.py` rc 0 (naujas: `probe_js_import_forms`
41/41).

## Neliesta

`content/**`, `assets/**`, `docs/**`, `AGENTS.md`, modulio ID,
`index.json`/`path.json`, garsas, kitų vaidmenų failai.
Skaičiai: moduliai 94, simuliacijos 94, užduotys 418, garsas 2 922 — nepakito.
Jokio `git push` (bėgiklio darbas).

## Neišmatuota / atvira

- `js_import_forms.py` `SPECIFIER` neima `.mts/.jsx/.ts` — repo jų neturi
  (`grep` 0); jei atsiras, zondas 31 kris, o ne praeis tyliai.
- 200 % teksto didinimas ir `check_view` visai klasei šiame biudžete
  nepaleisti — geometrijos neteigiu, nes `assets/**` neliesta.
- `.venv` (Playwright) yra ne CI aplinkoje; `check_navigation` CI neturi
  šio vartų (ne mano failas) — fiksuoju, netaisau.
