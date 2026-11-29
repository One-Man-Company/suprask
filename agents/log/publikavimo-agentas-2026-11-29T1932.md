# publikavimo-agentas — 2026-11-29T1932

- paleidimas: #635 (manual)
- trukmė: 3164s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/measure_import_forms.py
│ @@ -0,0 +1,75 @@
│ +#!/usr/bin/env python3
│ +"""Matuoja: ar trys vartai (check_refs, check_published, pages.yml) mato tas
│ +pačias importo formas? Kiekviena forma su TIKSLU, kurio nėra (nope.js)."""
│ +import pathlib, re, subprocess, sys, tempfile
│ +
│ +ROOT = pathlib.Path("/home/zoltanas/workspace/suprask")
│ +sys.path.insert(0, str(ROOT / "scripts"))
│ +import check_refs as cr
│ +import check_published as cp
│ +
│ +FORMS = [
│ +    ("from tarpas",            'import { a } from "./nope.js";'),
│ +    ("viengubos",              "import { a } from './nope.js';"),
│ +    ("be tarpu prie from",     'import{a} from"./nope.js";'),
│ +    ("be tarpu, viengubos",    "import{a} from'./nope.js';"),
│ +    ("salutinis poveikis",     'import "./nope.js";'),
│ +    ("salutinis viengubos",    "import './nope.js';"),
│ +    ("dinaminis",              'import("./nope.js");'),
│ +    ("dinaminis tarpas",       'import ("./nope.js");'),
│ +    ("export from",            'export * from "./nope.js";'),
│ +    ("export be tarpu",        'export*from"./nope.js";'),
│ +    ("export skliaustai",      'export{a}from"./nope.js";'),
│ +    ("persikeline ",           'import { a } from\n  "./nope.js";'),
│ +    ("sablonas (backtick)",    'import `./nope.js`;'),
│ +    ("dinaminis backtick",     'import(`./nope.js`);'),
│ +    ("komentaras",             '// import { a } from "./nope.js";'),
│ +    ("blokinis komentaras",    '/* import "./nope.js" */'),
│ +]
│ +
│ +WF = (ROOT / ".github/workflows/pages.yml").read_text(encoding="utf-8")
│ +lines = WF.splitlines()
│ +stamp_cmd = ""
│ +for i, line in enumerate(lines):
│ +    if "find _site/assets/js" in line:
│ +        parts = [line.strip().rstrip("\\").strip()]
│ +        j = i + 1
│ +        while j < len(lines) and lines[j].strip().startswith('"'):
│ +            parts.append(lines[j].strip().rstrip("\\").strip())
│ +            j += 1
│ +        stamp_cmd = " ".join(parts)
│ +        break
│ +leftover_cmd = ""
│ +for line in lines:
│ +    if line.strip().startswith("leftover=$(grep"):
│ +        leftover_cmd = line.strip()
│ +        break
│ +
│ +print(f"{'forma':24} {'check_refs mato':>16} {'cp JS_IMPORT':>13} {'sed žymi':>9} {'leftover randa':>15}")
│ +print("-" * 84)
│ +for name, src in FORMS:
│ +    # 1. check_refs: ar forma duoda nuorodą, kuri tikrinama
│ +    with tempfile.TemporaryDirectory() as tmp:
│ +        t = pathlib.Path(tmp)
│ +        (t / "assets" / "js").mkdir(parents=True)
│ +        (t / "index.html").write_text("<html></html>", encoding="utf-8")
│ +        (t / "assets/js/x.js").write_text(src + "\n", encoding="utf-8")
│ +        missing, checked, _ = cr.scan(t)
│ +        cr_sees = bool(missing)
│ +    # 2. check_published
│ +    got = cp.js_import_stamps(src)
│ +    cp_sees = got["total"] - len(got["stamped"])
│ +    # 3. tikras pages.yml sed + leftover
│ +    with tempfile.TemporaryDirectory() as tmp:
│ +        t = pathlib.Path(tmp)
│ +        jsdir = t / "_site" / "assets" / "js"
│ +        jsdir.mkdir(parents=True)
│ +        js = jsdir / "e.js"
│ +        js.write_text(src + "\n", encoding="utf-8")
│ +        subprocess.run(["bash", "-c", f"SHA=cdd8c73e; {stamp_cmd}"], cwd=tmp,
│ +                       capture_output=True, text=True, check=False)
│ +        stamped = "?v=cdd8c73e" in js.read_text(encoding="utf-8")
│ +        proc = subprocess.run(["bash", "-c", leftover_cmd], cwd=tmp,
│ +                              capture_output=True, text=True, check=False)
│ +        leftover = bool(proc.stdout.strip())
│ +    print(f"{name:24} {str(cr_sees):>16} {str(cp_sees):>13} {str(stamped):>9} {str(leftover):>15}")
│ scripts/js_imports.py
│ @@ -0,0 +1,295 @@
│ +#!/usr/bin/env python3
│ +"""Vienas šaltinis tam, kas yra **santykinis JS importas**.
│ +
│ +Kodėl šis failas egzistuoja
│ +---------------------------
│ +2026-11-29 (#635) išmatuota: trys vietos, kurios sprendžia „ar čia importas“,
│ +atpažino **skirtingas** formas. Zondas `probe_js_import_forms.py`, 16 formų:
│ +
│ +  forma                     check_refs   check_published   pages.yml sed   leftover
│ +  `import{a} from"./x.js"`     NE           TAIP              TAIP          ne
│ +  `export*from"./x.js"`        NE           TAIP              TAIP          ne
│ +  `export{a}from"./x.js"`      NE           TAIP              TAIP          ne
│ +  `import {a} from\\n "./x.js"` TAIP        TAIP              NE            ne
│ +  ``import(`./x.js`)``         NE           NE                NE            ne
│ +
│ +Pasekmės vaikui, o ne estetikai:
│ +  · `check_refs.py` egzistuoja tam, kad importas į **nieką** būtų raudonas
│ +    (LL-167: baltas puslapis). Be tarpų parašyti trys variantai (`import{a}
│ +    from"…"`, `export*from"…"`, `export{a}from"…"`) yra galiojantis JS, tad
│ +    naršyklė juos įkelia, o patikra jų nelygino **su niekuo** — trūkstamas
│ +    failas tiesiog nepatekdavo į sąrašą, o deploy likdavo žalias.
│ +  · `check_published.py` skelbė „JS importai su `?v=`: 24/24“, o šabloninis
│ +    importas (``import(`./x.js`)``) į tą vardiklį nepatekdavo — tyli riba
│ +    (LL-37), t. y. teiginys apie svetainę, kurio vardiklis nukirptas.
│ +  · `pages.yml` `sed` nepažymėjo daugiaeilės formos (`from` eilutės gale,
│ +    kabutė kitoje). Deploy praeidavo žalias:žymės nėra, o `leftover` vartas
│ +    jos nemato — vaikas tam failui iki ~10 min. gauna seną kopiją iš GitHub
│ +    Pages tarpinės atminties (LL-233/LL-259 ta pati šeima).
│ +
│ +Taisyklė iš LL-259 pamokos: žymėjimas ir vartas turi matyti **tą pačią**
│ +formų aibę. Šiandien tai reiškia, kad aibė turi būti viena — čia. Du
│ +kopijavimai (`sed` raštas + `grep` raštas + du Python raštai) išsiskyrė
│ +tris kartus per dvi savaites; ketvirtas išsiskyrimas būtų tik laiko klausimas.
│ +
│ +Ką failas daro
│ +--------------
│ +  · `mask_comments()` — komentarus pakeičia tarpais (ilgis išlieka), tad
│ +    radiniai nejuda ir žymė dedama į **tikrą** importą, o ne į 

… PRALEISTA 83594 SIMBOLIŲ IŠ 101594 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00635/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

d žymė neatsirasdavo nė vienam;
│ +          #   komentaras `// imported from "./old.js"` — `sed` jį **pažymėdavo**
│ +          #     taip, lyg tai būtų kodas.
│ +          # `--stamp` yra ir žymėjimas, ir vartas: jei liko nepažymėtas
│ +          # importas arba yra šabloninis (``${…}``), kurio `?v=` neįmanoma
│ +          # pridėti, jis kerta rc 1. Todėl atskiras `leftover` `grep` pašalintas
│ +          # — du slenksčiai tame pačiame žingsnyje galėjo pasakyti du skirtingus
│ +          # dalykus (LL-261).
│            python3 scripts/js_imports.py --stamp _site/assets/js --sha "$SHA"
│            # Kodo nuorodos, sudarytos SCENARIJUMI, o ne atributu. `404.html`
│            # rašo `css.href = root + "assets/css/main.css"` — dviejų kietai
│ research/wiki/changelog.md
│ @@ -9,7 +9,7 @@
│  - **Bet vartai sau melavo (LL-261).** Praėjusio paleidimo ataskaitoje liko atviras klausimas „`check_refs.py` ir `check_published.py` jau skaito importo formas — verta vieno šaltinio ir zondo, kuris lygina“. Išmatavau: trys vietos (check_refs, check_published, `pages.yml` `sed` + `leftover` `grep`) sprendė „ar čia importas“ ir **šešiose iš 16 formų** atsakė skirtingai. `import{a}from"./x.js"`, `export*from"./x.js"` ir `export{a}from"./x.js"` — `check_refs.py` nematė, nors tai galiojantis JS; daugiaeilę formą (`from` eilutės gale, kabutė kitoje) nematė nė vienas žymėjimas; `import(`./x.js`)` nepateko į vardiklį, tad „24/24“ buvo teiginys su nukirptu vardikliu; o `sed` **pažymėdavo komentarą** (`// imported from "./old.js"` → `./old.js?v=cdd8c73e`).
│  - **`scripts/js_imports.py`** (naujas, 300 eil.) — vienas šaltinis: `mask_comments()` (komentarai tarpais, **ilgis nekinta**, tad pozicijos galioja originalui), `find_imports()` (visos formos su pozicijomis ir žyme), `scan()` (žymėta / ne / `unmeasured`), `stamp_text()` + `stamp_tree()` (idempotentiškas žymėjimas, rc 1 jei liko nepažymėtas arba yra šabloninis `${…}` importas, rc 2 jei `--sha` ne hex), CLI `--stamp KATALOGAS --sha SHA` ir `--list FAILAS`. `check_refs.py`, `check_published.py` ir `pages.yml` dabar **importuoja jį**, o ne kartoja raštą.
│  - **`.github/workflows/pages.yml`** — `sed` raštas ir `leftover` `grep` pakeisti vienu kvietimu `python3 scripts/js_imports.py --stamp _site/assets/js --sha "$SHA"`. Žymėjimas ir vartas dabar yra **tas pats kvietimas**, tad išsiskirti negali: jei liko nepažymėtas importas, tas pats žingsnis kerta rc 1.
│ -- **`scripts/probe_js_import_forms.py`** (naujas) — **41 lūkštis**, be tinklo, < 2 s: 15 formų atskirai, 2 šabloniniai (įvardijami, ne išmetami), komentaro nepažymėjimas, idempotencija, tikra `pages.yml` komanda laikiname `_site`, tuščias katalogas → rc 1, netinkamas `--sha` → rc 2, `check_refs.py` ↔ `js_imports.py` 6/6 su **atskiru taikiniu kiekvienai formai**, 34–36 — šabloninis importas gyvame kataloge → `verdict()` raudonas ir įvardytas, o `js_import_versions_all()` atskiria žymėtą nuo neišmatuoto. **Neigiama kontrolė** su `git archive HEAD` → **34/41** (krenta 0b, 0c, 24, 25, 29, 30, 35; senas `check_refs.py` matė 3/6 formų).
│ +- **`scripts/probe_js_import_forms.py`** (naujas) — **41 lūkštis**, be tinklo, < 2 s: 15 formų atskirai, 2 šabloniniai (įvardijami, ne išmetami), komentaro nepažymėjimas, idempotencija, tikra `pages.yml` komanda laikiname `_site`, tuščias katalogas → rc 1, netinkamas `--sha` → rc 2, `check_refs.py` ↔ `js_imports.py` 6/6 su **atskiru taikiniu kiekvienai formai**, 34–36 — šabloninis importas gyvame kataloge → `verdict()` raudonas ir įvardytas, o `js_import_versions_all()` atskiria žymėtą nuo neišmatuoto. **Neigiama kontrolė** su `git archive HEAD` → **37/41** (krenta 0b, 0c, 24, 25; senas `check_refs.py` matė 3/6 formų).
│  - **Du seni zondai atnaujinti**, nes jų fixtūros rėmėsi senąja elgsena: `probe_js_import_stamps.py` 18–19 (dabar tikrina `--stamp`, o ne `sed` eilutę) ir `probe_shell_version.py` (veidrodyje reikia `scripts/`, kitaip rc 2 — zondas matuotų savo katalogo trūkumą, ne workflow elgseną), `probe_refs.py` K6/K6a (literalus šabloninis importas **tikrinamas**, o `${…}` — įvardijamas skaičiumi).
│  - **End-to-end:** tikras surinkimas + `--stamp` laikiname `_site`: **24/24** importai pažymėti, 12 failų pakeisti, **0 komentarų su žyme**, `check_refs.py --root _site` rc 0, nepažymėtų importų 0.
│  - **`guidelines/pamokos.md`** — LL-261 „Trys vartai, trys skirtingos „importo“ reikšmės“. `check_lessons.py` → **261 įrašas**, visi su 4 laukais.
│ scripts/check_published.py
│ @@ -2547,16 +2547,6 @@
│      return {"stamped": got["stamped"], "unstamped": got["unstamped"],
│              "versions": got["versions"], "total": got["total"],
│              "unmeasured": got["unmeasured"]}
│ -
│ -
│ -def strip_js_comments(source: str) -> str:
│ -    """`js_imports.mask_comments()` — komentarai tarpais, ilgis nekinta.
│ -
│ -    Skirtumas nuo ankstesnės versijos, kuri komentarus **šalino**: pašalinus
│ -    pozicijos pasistumia, tad pagal radinio poziciją `?v=` atsidurtų kitame
│ -    importe, o eilučių numeriai pranešimuose — ne toje eilutėje (LL-21).
│ -    """
│ -    return js_imports.mask_comments(source)
│
│
│  def js_import_versions_all() -> dict:
│ agents/log/publikavimo-agentas-2026-11-29T1940.md
│ @@ -0,0 +1,110 @@
│ +# Publikavimo agentas — paleidimas #635 (2026-11-29)
│ +
│ +## `check_published.py` išvestis
│ +
│ +```
│ +Repozitorija: 94 moduliai
│ +Klasės:       grade-01 (statusas „live“ iš content/lt/grades.json)
│ +Paskelbta:    94 moduliai
│ +  · grade-01: repo 94, gyvai 94
│ +Pervadinti ID, priimta ir užregistruota (1):
│ +  - grade-01 03-sakinio-tvarka → 03-sakinio-zodziai (alias_ok true)
│ +Garsas: patikrinta 2922 iš 2922 (visi) — visi pasiekiami
│ +  dydis: 2922 iš 2922 — visi tokio pat dydžio (diskas = Content-Length)
│ +Garso vardai: 2922 iš 2922 — vardo maišas = baitų maišas IR priekis = teksto maišas
│ +✔ Repo ir gyva svetainė sutampa (... versija e85da500, kodo nuorodos su `?v=`: 3/3,
│ +  JS importai su `?v=`: 24/24).  rc 0, 1 min 31 s
│ +```
│ +
│ +Repo **94** / paskelbta **94** / neišstumtų commit'ų **0** (`unpushed_commits` 0, `behind_commits` 0).
│ +`missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `stale*`,
│ +`aux_*`, `shell_stale|gone|unreachable`, `depth_relative`, `palette_mismatch` — visi `[]`.
│ +`vanished_ids` 1 — priimtas pervadinimas, ne dingimas.
│ +`shell_version_values` **vienas** (`e85da500`) — svetainė ne mišri, `deploy_pending` false.
│ +
│ +## 3 gyvi adresai
│ +
│ +| modulis | HTTP |
│ +|---|---|
│ +| `content/lt/grade-01/matematika/04-skaiciu-tiese.json` | **200** |
│ +| `content/lt/grade-01/lietuviu-kalba/01-garsas-ir-raide.json` | **200** |
│ +| `content/lt/grade-01/pasaulio-pazinimas/16-vandens-busenos.json` | **200** |
│ +
│ +## Sprendimas: **sutampa**
│ +
│ +Repo ir gyva svetainė sutampa visose matuojamose srityse (ID 94/94, seka 94/94,
│ +baitai, 19 kodo failų, 2 922 garso įrašų baitai ir dydžiai, 24/24 importų žymės).
│ +Gyvo turinio taisyti nereikėjo ir nieko nešalinta.
│ +
│ +## Ką šiame paleidime pakeičiau (ne turinys — vartai)
│ +
│ +Raktinis dalykas ne „ar sutampa“, o **kuo teiginiu „sutampa“ galima tikėti**.
│ +Praėjusio paleidimo ataskaitoje likau atvirą klausimą: `check_refs.py` ir
│ +`check_published.py` jau skaito importo formas, bet jų aibės gali išsiskirti.
│ +Išmatavau — išsiskiria.
│ +
│ +**Matavimas (`probe_js_import_forms.py`, 16 formų × trys vartai):**
│ +
│ +| forma | check_refs | check_published | pages.yml sed | leftover grep |
│ +|---|---|---|---|---|
│ +| `import{a}from"./x.js"` | **ne** | taip | taip | ne |
│ +| `export*from"./x.js"` | **ne** | taip | taip | ne |
│ +| `export{a}from"./x.js"` | **ne** | taip | taip | ne |
│ +| `import { a } from\n "./x.js"` | taip | taip | **ne** | ne |
│ +| ``import(`./x.js`)`` | ne | ne | ne | ne |
│ +| komentaras `// … from "./x.js"` | taip | ne | **taip (žymi!)** | ne |
│ +
│ +Vaikui tai reiškia: (1) importas į nieką be tarpų forma likdavo nežymimas →
│ +baltas puslapis; (2) `?v=` vardiklis „24/24“ buvo nukirptas; (3) komentare
│ +atsirasdavo `?v=`, o daugiaeilė forma likdavo be jo.
│ +
│ +**Taisymas:**
│ +1. `scripts/js_imports.py` (naujas) — vienas šaltinis: kas yra importas, kaip
│ +   jį pažymėti, kaip išmatuoti. `mask_comments()` komentarus keičia **tarpais**
│ +   (ilgis nekinta), tad pozicijos galioja originalui.
│ +2. `scripts/check_refs.py` — savo `STATIC_REF`/`DYNAMIC_REF` pakeitė
│ +   `js_imports.find_imports()`.
│ +3. `scripts/check_published.py` — `JS_IMPORT`/`js_import_stamps()` deklaruoja
│ +   per `js_imports.scan()`; pridėtas `js_import_unmeasured` (šabloniniai
│ +   importai) ir verdict priežastis, tad vardiklis nebėra tyli riba (LL-37).
│ +4. `.github/workflows/pages.yml` — `sed` žymėjimas **ir** `leftover` `grep`
│ +   pakeisti vienu kvietimu `python3 scripts/js_imports.py --stamp`. Žymėjimas
│ +   ir vartas dabar yra tas pats kvietimas.
│ +5. `scripts/probe_js_import_forms.py` (naujas) — **41 lūkštis**, be tinklo.
│ +   **Neigiama kontrolė** `git archive HEAD` → **37/41**; senas `check_refs.py`
│ +   matė 3/6 formų.
│ +6. `research/wiki/guidelines/pamokos.md` — LL-261. `changelog.md` — įrašas.
│ +
│ +**End-to-end:** tikras `pages.yml` surinkimas + žymėjimas laikiname `_site`:
│ … omitted 32 diff line(s) across 1 additional file(s)/section(s)
Sprendimas: **sutampa**. Failų pakeista, nieko nešalinta.

## `check_published.py` (rc 0, 1 min 31 s)

```
Repozitorija: 94 moduliai
Paskelbta:    94 moduliai   · grade-01: repo 94, gyvai 94
Garsas: 2922 iš 2922 — visi pasiekiami; dydis 2922/2922 = Content-Length
Garso vardai: 2922/2922 — baitai IR tekstas
✔ Repo ir gyva svetainė sutampa (versija e85da500, kodo nuorodos `?v=`: 3/3,
  JS importai `?v=`: 24/24)
```

`missing_on_live`, `hidden_locally`, `not_in_path`, `path_unpinned`, `stale*`, `aux_*`, `shell_stale|gone|unreachable`, `depth_relative`, `palette_mismatch` — visi `[]`; neišstumtų commit'ų 0; `shell_version_values` vienas (svetainė ne mišri); `vanished_ids` 1 — priimtas pervadinimas. **97/94 nieko nedingo.**

## 3 HTTP kodai
`matematika/04-skaiciu-tiese` **200** · `lietuviu-kalba/01-garsas-ir-raide` **200** · `pasaulio-pazinimas/16-vandens-busenos` **200**

## Ką dariau, kad „sutampa" būtų tikras teiginys

Praėjusio paleidimo atviras klausimas buvo „dviejų įrankių formų aibės gali išsiskirti". Išmatavau — išsiskiria **6 iš 16 formų**. Vaikui: `import{a}from"./x.js"` (galiojantis JS) nebuvo tikrinamas, tad importas į nieką likdavo žalias (baltas puslapis); daugiaeilė forma likdavo be `?v=` (sena kopija iki 10 min.); `sed` **žymėdavo komentarą**.

- `scripts/js_imports.py` (naujas) — vienas šaltinis: `mask_comments()` komentarus keičia tarpais (ilgis nekinta, tad pozicijos galioja originalui), `find_imports()`, `scan()`, `stamp_text/tree()`, CLI `--stamp`.
- `check_refs.py`, `check_published.py`, `pages.yml` — savo raštų kopijas pakeitė šiuo moduliu. `sed` + `leftover grep` → vienas `--stamp` kvietimas, kuris **ir žymi, ir kerta rc 1**.
- `probe_js_import_forms.py` (naujas) — 41/41, be tinklo; neigiama kontrolė `git archive HEAD` → 37/41, senas `check_refs` matė 3/6.
- Tikras surinkimas laikiname `_site`: **24/24** importai, **0 komentarų su žyme**, `check_refs --root _site` rc 0.
- LL-261 + changelog įrašas.

Radau ir ištaisiau tris savo klaidas: `report()` fallback be `unmeasured` (KeyError — pagavo `probe_lost_grades`), dvigubą funkcijos deklaraciją, ir zondo fixtūrą, kuri slėpė formų skaičių.

## Vartai
validate 0/0 · registry 94/418/94/94 našlaičiai 0 · docs_facts 0 · language 0/0 · refs 26/26 · ui 0/0 · lessons 261 · agents rc 0 · navigation 97/0 · path-order/scope/backlog rc 0 · **visi 50 probe** rc 0.

Neliesta: `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, joks modulio ID, `index.json`/`path.json`, garsas. Skaičiai 94/94/418/2922 nepakito. Jokio `git push`.

Ataskaita: `/home/zoltanas/workspace/suprask/agents/log/publikavimo-agentas-2026-11-29T1940.md`. Neišmatuota: 200 % teksto geometrija (assets neliesta) ir `.mts/.jsx/.ts` importai, kurių repo neturi.

## klaidos

```
session_id: local-85a549404bc9f6a8f21496c347cafd4998345bbca300df2b5dbba5c4e20898b9
```
