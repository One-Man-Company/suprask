# publikavimo-agentas — 2026-11-30T1932

- paleidimas: #661 (manual)
- trukmė: 929s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/served_at_depth.py
│ @@ -0,0 +1,41 @@
│ +#!/usr/bin/env python3
│ +"""Puslapiai, kuriuos GitHub Pages atiduoda **bet kuriame** adresų gylyje.
│ +
│ +Vienas šaltinis dviem vartams (`scripts/check_published.py` ir
│ +`scripts/check_refs.py`): sąrašas buvo tik pirmajame, o antrasis — vienintelis
│ +įrankis, kuris tikrina, ar nuorodos taikinys apskritai egzistuoja, — liko aklas
│ +šiai taisyklei. Du to paties sąrašo egzemplioriai išsiskirtų taip pat tyliai,
│ +kaip anksčiau išsiskyrė trys importų raštai (`probe_js_import_forms.py`,
│ +LL-260).
│ +
│ +Kas čia įrašyta ir kodėl:
│ +  - `404.html` — GitHub Pages atsakydamas 404 atiduoda **tą patį** failą be
│ +    peradresavimo, tad naršyklė jį renderina to adreso, kurio buvo prašyta,
│ +    gylyje. Adresu `/suprask/content/lt/grade-01/matematika/99-nera.json`
│ +    santykinė `./assets/css/main.css` virsta
│ +    `/suprask/content/lt/grade-01/matematika/assets/css/main.css` → 404, o
│ +    `./` mygtukas veda į dar vieną 404. Matuota gyvai 2026-11-26 (Chromium,
│ +    390 px): 2 iš 3 adresų davė baltą nestiliuotą puslapį.
│ +  - Todėl tokiame puslapyje santykinė nuoroda yra **klaida**, o ne „išspręsta
│ +    failo katalogo atžvilgiu“: failo vieta repo ir adreso gylis, kuriame jis
│ +    atiduodamas, sutampa tik tada, kai puslapis prašomas šaknyje.
│ +"""
│ +
│ +from __future__ import annotations
│ +
│ +# Failai, kuriuos svetainė atiduoda bet kuriame gylyje (repo šaknyje esantys
│ +# HTML puslapiai, kuriuos `pages.yml` įkelia į `_site/`). Sąrašas turi būti
│ +# trumpas ir pagrįstas: į jį įrašytas puslapis, kuris iš tikrųjų atiduodamas
│ +# tik savo kelyje, reikalautų absoliučių nuorodų be priežasties.
│ +SERVED_AT_DEPTH: tuple[str, ...] = ("404.html",)
│ +
│ +# Nuoroda, kuri nuo gylio nepriklauso: `http(s):`/`data:`/`mailto:` schema,
│ +# `//` protokolo atžvilgiu, arba kelias nuo šaknies (`/…`). Bare `/` irgi
│ +# absoliutus — pirmoji `check_published.py` versija reikalavo `/` + ne-`/`
│ +# simbolio ir `href="/"` klaidingai pavadino santykine.
│ +ABSOLUTE_REF = __import__("re").compile(r"^(?:[a-zA-Z][a-zA-Z0-9+.\-]*:|//|/)")
│ +
│ +
│ +def is_served_at_depth(name: str) -> bool:
│ +    """Ar failo vardas (`404.html`) priklauso bet kuriame gylyje atiduodamiems."""
│ +    return name in SERVED_AT_DEPTH
│ scripts/served_at_depth.py
│ @@ -23,6 +23,8 @@
│
│  from __future__ import annotations
│
│ +import re
│ +
│  # Failai, kuriuos svetainė atiduoda bet kuriame gylyje (repo šaknyje esantys
│  # HTML puslapiai, kuriuos `pages.yml` įkelia į `_site/`). Sąrašas turi būti
│  # trumpas ir pagrįstas: į jį įrašytas puslapis, kuris iš tikrųjų atiduodamas
│ scripts/served_at_depth.py
│ @@ -35,7 +35,7 @@
│  # `//` protokolo atžvilgiu, arba kelias nuo šaknies (`/…`). Bare `/` irgi
│  # absoliutus — pirmoji `check_published.py` versija reikalavo `/` + ne-`/`
│  # simbolio ir `href="/"` klaidingai pavadino santykine.
│ -ABSOLUTE_REF = __import__("re").compile(r"^(?:[a-zA-Z][a-zA-Z0-9+.\-]*:|//|/)")
│ +ABSOLUTE_REF = re.compile(r"^(?:[a-zA-Z][a-zA-Z0-9+.\-]*:|//|/)")
│
│
│  def is_served_at_depth(name: str) -> bool:
│ scripts/check_published.py
│ @@ -2337,7 +2337,8 @@
│  # atrodo sveikai, todėl `curl` į `index.html`/`404.html` ir baitų lygybė su
│  # gyva svetaine šio defekto nemato: failas paskelbtas teisingai, bet
│  # **atiduodamas kitame gylyje**, nei jis parašytas.
│ -DEPTH_SERVED = ("404.html",)
│ +DEPTH_SERVED = SERVED_AT_DEPTH
│ +
│  # Nuoroda, kuri prasideda nuo šaknies (`/`, `/suprask/`) arba yra absoliutus
│  # `http(s)`/`data:` — nuo gylio nepriklauso. Viskas kita (santykinis kelias) —
│  # defektas. Bare `/` irgi absoliutus: mano pirmoji versija reikalavo `/` +
│ scripts/check_refs.py
│ @@ -46,6 +46,11 @@
│  sys.path.insert(0, str(HERE))
│
│  import js_imports  # noqa: E402  — vienas šaltinis, kas yra importas (LL-260)
│ +# Tas pats sąrašas, kurį naudoja `check_published.py`: failai, atiduodami bet
│ +# kuriame adresų gylyje. Du egzemplioriai išsiskirtų tyliai (LL-260/LL-38), o
│ +# būtent šis įrankis — vienintelis, kuris tikrina, ar nuorodos taikinys yra.
│ +from served_at_depth import ABSOLUTE_REF as DEPTH_ABSOLUTE_REF  # noqa: E402
│ +from served_at_depth import is_served_at_depth  # noqa: E402
│
│  ROOT = pathlib.Path(__file__).resolve().parent.parent
│
│ scripts/check_published.py
│ @@ -621,6 +621,10 @@
│      sys.path.insert(0, str(HERE))
│
│  import js_imports  # noqa: E402  — vienas šaltinis, kas yra importas (LL-260)
│ +# Sąrašas, kuris anksčiau gyveno tik šiame faile: `scripts/served_at_depth.py`.
│ +# `check_refs.py` turi tą patį sąrašą, nes būtent jis vienintelis tikrina, ar
│ +# nuorodos taikinys yra; du egzemplioriai išsiskyrė tyliai (LL-38).
│ +from served_at_depth import SERVED_AT_DEPTH  # noqa: E402
│
│  ROOT = pathlib.Path(__file__).resolve().parent.parent
│  CONTENT = ROOT / "content" / "lt"
│ scripts/check_refs.py
│ @@ -122,6 +122,13 @@
│          except OSError as exc:
│              report(html, "", f"failo nepavyko perskaityti: {exc}")
│              continue
│ +        # Failas, kuris atiduodamas **bet kuriame** adresų gylyje (`404.html`),
│ +        # renderinamas to adreso atžvilgiu, ne to katalogo, kuriame guli repo.
│ +        # Santykinė nuoroda jame todėl veda į neegzistuojantį kelią, net jei
│ +        # failo katalogo atžvilgiu taikinys yra (LL-210). Iki šios taisyklės
│ +        # `check_refs.py` tokį puslapį laikė sveiku: `./assets/css/main.css`
│ +        # išspręsdavo nuo repo šaknies, kur failas tikrai yra.
│ +        depth_served = is_served_at_depth(html.name)
│          for m in MARKUP_REF.finditer(text):
│              raw = m.group(1)
│              if not is_local(raw):
│ @@ -130,6 +137,16 @@
│              if target is None:
│                  continue
│              checked += 1
│ +            if depth_served and not DEPTH_ABSOLUTE_REF.match(raw.strip()):
│ +                line = text.count("\n", 0, m.start()) + 1
│ +                missing.append(
│ +                    {
│ +                       

… PRALEISTA 6528 SIMBOLIŲ IŠ 24528 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00661/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

   # S3: vienas sąrašas, ne dvi kopijos.
│ +    ok = check_published.DEPTH_SERVED is served_at_depth.SERVED_AT_DEPTH
│ +    print(f"  {'✔' if ok else '✘'} S3: DEPTH_SERVED vienas šaltinis "
│ +          f"({', '.join(served_at_depth.SERVED_AT_DEPTH)})")
│ +    if not ok:
│ +        failures.append("S3")
│ +
│ +    print(f"Zondas refs-gylis: {3 - len(failures)}/3"
│ +          + ("" if not failures else f" — klaida: {', '.join(failures)}"))
│ +    return 1 if failures else 0
│ +
│ +
│ +if __name__ == "__main__":
│ +    raise SystemExit(main())
│ scripts/probe_refs_depth.py
│ @@ -48,7 +48,7 @@
│      )
│      last = (proc.stdout.strip().splitlines() or [""])[-1]
│      ok = proc.returncode == 0 and "5/5" in proc.stdout
│ -    print(f"  {'✔' if ok else '✘'} S1: check_refs --self-test → {last}")
│ +    print(f"{'✔' if ok else '✘'} S1: check_refs --self-test → {last}")
│      if not ok:
│          failures.append("S1")
│
│ scripts/probe_refs_depth.py
│ @@ -56,7 +56,7 @@
│      rel = "404.html"
│      info = check_published.depth_refs(rel)
│      ok = (not info["skipped"] and info["checked"] > 0 and not info["relative"])
│ -    print(f"  {'✔' if ok else '✘'} S2: {rel} — patikrinta {info['checked']} nuorodų, "
│ +    print(f"  {'✔' if ok else '✘'} S2: {rel} — nuorodų iš viso {info['checked']}, "
│            f"santykinės: {len(info['relative'])}")
│      if not ok:
│          failures.append("S2")
│ scripts/check_refs.py
│ @@ -23,6 +23,18 @@
│    4. palieka tik **vietines** nuorodas (ne `http(s):`, ne `data:`, ne `#…`);
│    5. kiekvieną išsprendžia to failo katalogo atžvilgiu ir patikrina, kad failas
│       yra. Trūkstamas — klaida (rc 1), su failu ir eilute.
│ +
│ +Išimtis — failai, kuriuos svetainė atiduoda **bet kuriame** adresų gylyje
│ +(`404.html`). Juos naršyklė renderina to adreso, kurio buvo prašyta, atžvilgiu,
│ +ne repo katalogo: santykinė `./assets/css/main.css` adresu
│ +`/suprask/content/lt/grade-01/matematika/99-nera.json` virsta
│ +`…/matematika/assets/css/main.css` → 404, o vaikas pamato baltą nestiliuotą
│ +puslapį (LL-210, matuota gyvai 2026-11-26). Tokiame puslapyje santykinė nuoroda
│ +yra **klaida**, net jei failo katalogo atžvilgiu taikinys egzistuoja. Sąrašas
│ +sąmoningai ne čia: `scripts/served_at_depth.py`, nes tą patį sąrašą skaito
│ +`check_published.py` — dvi kopijos išsiskirtų tyliai (LL-38). Taisyklės
│ +neigiamos kontrolės: `--self-test` (R1–R5), CI paleidžia per
│ +`scripts/probe_refs_depth.py`.
│
│  Papildomai (įspėjimas, ne klaida): JS failai, kurių nepasiekia jokia nuoroda
│  iš `index.html` — paskelbtas, bet nevykdomas kodas; jis gali slėpti pasenusią
│ scripts/check_refs.py
│ @@ -44,6 +44,7 @@
│      python3 scripts/check_refs.py             # rc 0 — visos nuorodos veda į failą
│      python3 scripts/check_refs.py --json      # ta pati informacija mašinai
│      python3 scripts/check_refs.py --root DIR  # zondas: veidrodis su defektu
│ +    python3 scripts/check_refs.py --self-test # neigiamos kontrolės (R1–R5)
│  """
│
│  from __future__ import annotations
│ scripts/check_published.py
│ @@ -585,6 +585,16 @@
│    pakeitimo. Su `git show HEAD:scripts/check_published.py` zondas grąžina
│    rc 1 („neturi `root_pages`“), su senu `pages.yml` ir nauju įrankiu — 12/14
│    (krenta 4 ir 6: trečias ir ketvirtas puslapis į `_site` nepatenka).
│ +
│ +2026-11-30 (paleidimas #661): `DEPTH_SERVED` perkeltas į `scripts/served_at_depth.py`.
│ +  Sąrašas „failai, atiduodami bet kuriame adresų gylyje“ gyveno tik šiame
│ +  faile, o antras vartas — `scripts/check_refs.py`, vienintelis įrankis, kuris
│ +  tikrina, ar nuorodos taikinys apskritai yra, — tos taisyklės neturėjo:
│ +  `404.html` su `./assets/css/main.css` jis laikė sveiku, nes nuorodą
│ +  išspręsdavo nuo repo šaknies, kur failas tikrai yra. Tai LL-38 šeima (vartas,
│ +  nuslinkęs nuo standarto), todėl sąrašas dabar vienas modulis, o abu įrankiai
│ +  jį importuoja. Įrodymas: `scripts/probe_refs_depth.py` S3 tikrina objektų
│ +  tapatumą — ranka įrašyta antra kopija padarytų jį raudoną.
│
│  Naudojimas:
│      python3 scripts/check_published.py               # žmogui
│ research/wiki/changelog.md
│ @@ -1,6 +1,16 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-11-30 (19:46) — Publikavimo patikra #661: sutampa 103/103; gylio taisyklė pagaliau viename šaltinyje (#56416)
│ +
│ +- **Sprendimas: `sutampa`.** `scripts/check_published.py` numatytuoju režimu → **repo 103 / paskelbta 103**, `missing_on_live 0`, `hidden_locally 0`, `not_in_path 0`, `orphan_files []`, `stale 0`, `stale_unknown 0`, `stale_unmeasured 0`, `aux_stale 0`, `path_differs []`, `path_reordered []`, `path_inserted_midsequence []`, `path_unpinned []`, `unpushed_commits 0`, `behind_commits 0`, `deploy_pending false`, `vanished_ids 1` (`03-sakinio-tvarka` → `03-sakinio-zodziai`, `resolved true`, `alias_ok true`), `live_version = repo_version = e1519769`, `shell_version_unstamped []`, `shell_version_values ["e1519769"]` (viena reikšmė — svetainė nemišri), garsas **3198/3198** (baitai, vardai ir Content-Length), rėmas **3325** publikuojami failai (`unmeasured 0`, `not_published 0`), gylio nuorodos 2 / paletė 6, kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, `verdict ok true`. Viena užklausa pakartota po laikinos klaidos (CDN), `cdn_refreshed 0`, `cdn_stale 0`.
│ +- **HTTP (gyva svetainė):** `content/lt/grade-01/matematika/04-skaiciu-tiese.json` → **200**; `content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json` → **200**; `content/lt/grade-01/pasaulio-pazinimas/41-augalo-dalys.json` → **200**.
│ +- **Įgyvendintas pasiūlymas #56416** (`scripts/check_refs.py` sprendė nuorodą failo vietos, o ne atidavimo adreso atžvilgiu). `404.html` GitHub Pages atiduoda **bet kuriame** neteisingame adrese, tad naršyklė jį renderina to adreso gylyje; santykinė `./assets/css/main.css` ten veda į 404 ir vaikas pamato baltą puslapį (LL-210). `check_published.py` šią taisyklę turėjo nuo #560, o `check_refs.py` — vienintelis įrankis, kuris tikrina, ar nuorodos taikinys apskritai yra, — tokį puslapį laikė sveiku, nes nuorodą išspręsdavo nuo repo šaknies. Dabar: `check_refs.py` tokiam puslapiui santykinę nuorodą žymi **klaida** (failas + eilutė + priežastis), o sąrašas „failai, atiduodami bet kuriame gylyje“ gyvena viename modulyje `scripts/served_at_depth.py`, kurį importuoja abu vartai (LL-38: du egzemplioriai išsiskiria tyliai).
│ +- **Įrodymas, kad taisyklė kerta, o ne egzistuoja:** `python3 scripts/check_refs.py --self-test` → **5/5** (R1 santykinė `404.html` faile → klaida su failu ir eilute; R2 absoliuti tame pačiame faile → žalia; R3 ta pati santykinė `index.html` faile → žalia, taisyklė netaikoma; R4 santykinė į neegzistuojantį failą → klaida, senoji taisyklė nepakito; R5 `href="/"` → žalia). Naujas `scripts/probe_refs_depth.py` (be tinklo, 0,20 s, CI ciklas `probe_*.py` jį paima pats) → **3/3**: S1 savitikra per CLI, S2 realaus repo `404.html` — 2 nuorodos, 0 santykinių, S3 `check_published.DEPTH_SERVED` yra **tas pats objektas** kaip `served_at_depth.SERVED_AT_DEPTH` (ranka įrašyta antra kopija padarytų zondą raudoną). Patikrinta ir surinktame artefakte: `python3 scripts/check_refs.py --root _site` (123 MB veidrodis su `pages.yml` kopijavimo sutartimi) → 27 nuorodos, visos veda į esantį failą, rc 0.
│ +- **Failai:** `scripts/served_at_depth.py` (naujas — vienas sąrašo šaltinis), `scripts/check_refs.py` (gylio taisyklė + `--self-test` + docstring), `scripts/check_published.py` (`DEPTH_SERVED` importuojamas, ne įrašytas ranka; docstring #661 įrašas), `scripts/probe_refs_depth.py` (naujas), šis įrašas. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**` neliesti; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push`.
│ +- **Vartai (tikra išvestis):** `validate_content --grade 1 --strict` 0/0 rc 0 · `check_registry` index 103 / failai 103 / užduotys 458 (optional 103) / sim 103 / path 103, našlaičiai 0, PROBLEMŲ 0 · `check_docs_facts` sutampa · `check_ui` 0/0 · `check_lessons` 277 · `check_art` 10 sim naudoja `art.js` (legacy 1) · `check_language --grade 1 --strict` švaru · `curriculum_backlog --check` 47 pozicijų, 0 be modulio · `check_audio` 1599 tekstų / 3198 įrašų / 3198 naudojami · `check_agents` rc 0 · `check_published --path-order` rc 0 · `check_published --scope` rc 0 · visi `scripts/probe_*.py` rc 0 (naujas `probe_refs_depth` 3/3, `probe_publish_sets` 63/63, `probe_path_order` 40/40, `probe_class_page` 8/8, `probe_refs` 10/10).
│ +- **Ne mano taisymas:** `check_view --sim-font-strict` sritis (32 maršrutai su sim tekstu < 14 px) jau aprašyta atskiruose pasiūlymuose; baitai sutampa, tad publikavimas čia nieko nepakeistų.
│
│  ## 2026-11-30 (16:10) — Publikavimo patikra #659: sutampa 103/103; klasės puslapis išmatuotas gyvai, rastas matavimo imties defektas (LL-277)
│
ĮGYVENDINTA: #56416

SPRENDIMAS: `sutampa` (repo 103 / paskelbta 103). Be to, įgyvendintas eilėje laukęs publikavimo pasiūlymas #56416 — vartas, kuris nuorodą sprendė failo vietos, o ne atidavimo adreso atžvilgiu.

check_published.py (numatytasis režimas, tikra išvestis)
```
Repozitorija: 103 moduliai
Paskelbta:    103 moduliai   (grade-01: repo 103, gyvai 103)
missing_on_live 0 · hidden_locally 0 · not_in_path 0 · orphan_files [] · stale* 0
aux_stale 0 · path_differs [] · path_reordered [] · path_inserted_midsequence []
path_unpinned [] (seka aprėpia 103/103) · unpushed_commits 0 · behind_commits 0
deploy_pending false · live_version = repo_version = e1519769
vanished_ids 1: 03-sakinio-tvarka → 03-sakinio-zodziai (resolved true, alias_ok true)
garsas 3198/3198 (baitai, vardai, Content-Length) · rėmas 3325 failai (unmeasured 0)
shell 19 failų · shell_version_values ["e1519769"] (viena reikšmė — nemišri)
kodo nuorodos su ?v= 3/3 · JS importai 25/25 · gylio nuorodos 2 · paletė 6
verdict ok true
```

HTTP (gyva svetainė)
```
content/lt/grade-01/matematika/04-skaiciu-tiese.json          200
content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json    200
content/lt/grade-01/pasaulio-pazinimas/41-augalo-dalys.json   200
```

Ką padariau (failai, commit 80ed342 — be `git push`)
```
scripts/served_at_depth.py    naujas — vienas „atiduodama bet kuriame gylyje“ sąrašo šaltinis
scripts/check_refs.py         santykinė nuoroda 404.html faile = klaida (failas+eilutė), --self-test 5/5
scripts/check_published.py    DEPTH_SERVED importuojamas, ne ranka įrašytas; docstring #661
scripts/probe_refs_depth.py   naujas zondas (be tinklo, 0,20 s) — 3/3, CI ciklas jį paima pats
research/wiki/changelog.md    #661 įrašas su skaičiais
```

Defektas, kurį tai uždaro: `404.html` atiduodamas bet kuriame neteisingame adrese, tad santykinė `./assets/css/main.css` ten veda į 404 (baltas puslapis, LL-210). `check_published.py` taisyklę turėjo nuo #560, o `check_refs.py` — vienintelis įrankis, kuris tikrina, ar nuorodos taikinys apskritai yra, — tokį puslapį laikė sveiku. Įrodyta ne docstringu: R1 (santykinė → klaida su failu ir eilute), R2 (absoliuti → žalia), R3 (`index.html` su ta pačia santykine → žalia, taisyklė netaikoma), R4 (sena taisyklė nepakito), R5 (`href="/"` → žalia); S3 tikrina, kad `DEPTH_SERVED` yra tas pats objektas, ne antra kopija. Surinktame 123 MB artefakte (`check_refs.py --root _site`) — 27 nuorodos, 0 kliūčių.

Vartai (tikra išvestis): validate_content --grade 1 --strict 0/0 · check_registry 103/458/103/103 našlaičiai 0 PROBLEMŲ 0 · check_docs_facts sutampa · check_ui 0/0 · check_lessons 277 · check_art ok · check_language --strict švaru · curriculum_backlog --check 47/0 · check_audio 3198/3198 · check_agents rc 0 · --path-order rc 0 · --scope rc 0 · visi `scripts/probe_*.py` rc 0.

Neliesta: `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**`; joks modulio ID nepernumeruotas, nieko nešalinta, jokio push. Naujos pamokos nepridėjau — defektas yra esama LL-210, o aklasis vartas yra LL-38 šeima, todėl pamokų failo nekeičiau.

## klaidos

```
session_id: local-9d20c6b58ddfc3a9f593f2f39dc9fa6e4a558da1685fb0d123ed2e4f92c1b7f7
```
