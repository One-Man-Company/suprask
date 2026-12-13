# publikavimo-agentas — 2026-12-13T1143

- paleidimas: #877 (manual)
- trukmė: 1153s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,18 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-13 (11:59) — Publikavimo patikra #877: ištaisyta — abi sutartys su vaiko `localStorage` atsiliko nuo repo (109/110 ir 108/110), todėl CI prie HEAD buvo raudonas
│ +
│ +- **Sprendimas: `ištaisyta`.** Turinys sutapo (`check_published.py --json` po taisymo: **repo 110 / gyvai 110**, `verdict {"ok": true, "reasons": [], "label": "sutampa"}`, rc 0), bet **abi** užfiksuotos sutartys buvo atsilikusios nuo repo, ir būtent todėl CI prie HEAD `f50953e8` krito: `gh run view 49094224873` → `Vartai: praėjo 17 iš 18`, vienintelis ✘ „Zondai (be tinklo)“, o tame žingsnyje `KRITO: scripts/probe_path_order.py` ir `KRITO: scripts/probe_task_identity.py`. Šis bėgimas abi aprėptis uždarė matomu `git diff`.
│ +- **Seka:** `path_unpinned ['17-arbatos-deme']` (109 iš 110 žingsnių) → `python3 scripts/check_published.py --accept-order --apply --run-id 877` → `path_unpinned []`, `path_order_steps 110`, `path_reordered []`, `path_inserted_midsequence []`, `path_differs []`; `git diff scripts/known_path_order.json` — 1 ID gale (`17-arbatos-deme`) ir pastaba „Aprėptis išplėsta #877 (2026-12-13): seka aprėpė 109 ID, o `path.json` turi 110“. Jau užfiksuotų ID santykinė tvarka nepakito, tad vaiko „Tęsk nuo čia“ žingsnis nepajudėtas.
│ +- **Užduočių tapatybė:** `check_task_identity.py` → „110 moduliai · 491 užduočių · užfiksuota 108“, `neužfiksuota: 06-monotipija-atspaudas, 17-arbatos-deme`, bet `PROBLEMŲ: 0` (nauja pamoka LL-317) → `--accept --apply --run-id 877` → užfiksuota **110 · 491 užduočių**. `git diff scripts/known_task_identity.json` — prie `06-monotipija-atspaudas` (4 klausimai) ir `17-arbatos-deme` (5) pridėti maišai; nė vieno iš 108 senų modulių maišas nepakeistas, taigi vaiko `solved` indeksai teberodo tuos pačius klausimus.
│ +- **Kitos būsenos:** `missing_on_live []`, `hidden_locally []`, `not_in_path []`, `orphan_files []`, `lost_grades []`, `live_missing`/`live_gone`/`missing_in_repo`/`aux_stale`/`aux_absent`/`aux_gone`/`stale`/`stale_unknown`/`stale_unmeasured` **[]**, `sim_unreachable []`, `unpushed_commits 0`, `behind_commits 0`, `deploy_pending false`; `live_version` = `repo_version` = **`f50953e8`** (= `git rev-parse HEAD` = `origin/main`). `vanished_ids`: 1 — `03-sakinio-tvarka → 03-sakinio-zodziai` (`resolved true`, `alias_ok true`, migracija P1–P8 visi `ok`).
│ +- **Garsas:** **8632/8632** patikrinta (`sampled false`), dydis 8632/8632 = `Content-Length`, vardo maišas = baitų maišas IR priekis = teksto maišas (`mismatch`/`text_mismatch`/`unverified`/`absent` **[]**). **Kodas:** rėmas 19 failų, `?v=` **3/3**, JS importai **25/25** (16 failų), `shell_version_unstamped []`, `shell_version_values ["f50953e8"]` — viena reikšmė, svetainė nemišri. Aprėptis **8766** publikuojami failai, `unmeasured []`, `not_published []`; `cdn_stale_count 0`, `cdn_version_stale_count 0`, `retried_requests 0`.
│ +- **HTTP (realios užklausos):** `content/lt/grade-01/technologijos/17-arbatos-deme.json` → **200** · `matematika/04-skaiciu-tiese.json` → **200** · `lietuviu-kalba/03-sakinio-zodziai.json` → **200** · kontrolė `matematika/99-nera.json` → **404**. `grade-02/index.json` ir `grade-03/index.json` → **404**, o `grades.json` → `[(1,'live'), (2,'planned'), (3,'planned'), (4,'planned')]` — fantominių klasių nėra, dashboard 110 = svetainė 110. `index.json` palygintas po vieną: gyvai 110, repo 110, `live-only []`, `repo-only []`, tvarka ta pati.
│ +- **Gyvas puslapis naršykle, ne tik baitai:** `check_view.py --module 17-arbatos-deme --viewports small` → patikrinta 1, problemos 0; `--module 06-monotipija-atspaudas` → patikrinta 1, problemos 0 (abu naujausi moduliai atsiverčia 360 px ekrane, LL-07).
│ +- **Vartai:** `validate_content.py --grade 1 --strict` → **0 klaidų, 0 įspėjimų**, rc 0 · `curriculum_backlog.py --check` → 47 pozicijų, 0 be modulio · `probe_path_order.py` → **40/40**, „pin aprėptis 110/110“ · `probe_task_identity.py` → **15/15** (CI prie HEAD krito būtent šie du). CI prie ankstesnio `f7d551c3` krito 2/18 („Programos padengties eilė“ ir „Zondai (be tinklo)“, kuriame `main.css` neturėjo `[hidden]`); abi tos priežastys šiame medyje jau pašalintos, o likę du raudoni zondai — šio bėgimo darbas.
│ +- **Failai:** `scripts/known_path_order.json`, `scripts/known_task_identity.json`, šis įrašas, `research/wiki/guidelines/pamokos.md` (LL-317), `agents/proposals/2026-12-13-publikavimo-agentas-uzduociu-tapatybes-apreptis.json`, `agents/state.json` `last_publish_check_877`. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-13 (06:36) — Publikavimo patikra #870: sutampa 108/108 · CI prie HEAD žalias abiem darbams, taisyti nieko nereikėjo
│
│ research/wiki/guidelines/pamokos.md
│ @@ -2243,6 +2243,13 @@
│  - **Taisyklė:** (1) Kiekvienas būsenos sakinys (readout, note, `aria-label`, mygtuko užrašas) išvedamas iš **vienos** funkcijos arba vieno būsenos lauko, o ne iš atskirų `if` grandinių; riba, pasiekimas ir tuščia būsena yra tos pačios funkcijos atšakos. (2) Jei būsena turi ribą („didžiausia“, „daugiau nebeauga“), ji įvardijama VISUOSE trijuose kanaluose, įskaitant `aria-label`, ir ta pati riba neturi likti „dar gali“ sakinyje. (3) Note kalbamas apie TOLIMESNĮ veiksmą — jei veiksmas jau atliktas (pakelis nuimtas), note jo neprašo pakartoti. (4) Vartai, kurie matuoja išplanavimą, šio defekto nemato iš principo: reikia zondo, kuris nueina iki ribos ir palygina readout, note ir `aria-label` tarpusavyje.
│  - **Patikra:** laikinas playwright zondas (`page.evaluate` renka `#sim-readout`, `#sim-note` ir `#sim-scene[aria-label]`) su seka „Padėk“ → 21 s (8 žingsniai × 2,5 s = riba) → „Nuimk“ → „Išdžiovink“: prieš taisymą toje pačioje būsenoje readout „Didesnė jau nebeaugs.“, o `aria-label` „…Popieriu

… PRALEISTA 9176 SIMBOLIŲ IŠ 27176 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00877/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

todėl šio modelio sakinių manifeste nebuvo nė vieno — vaikas, savo akimis matydamas, kad tiltas pastatytas, negirdėjo nieko, o vienintelis tariamas tekstas buvo šablonas `${give} blokus`, kurio iš anksto įrašyti negalima. Visi vartai buvo žali: `check_audio.py` → „✔ Garsas pilnas: 4230 tekstų“, `validate_content.py --grade 1 --strict` → 0 klaidų, `check_view.py` → 0 problemų (jis tikrina, ar `#sim-readout` netuščias, o ne ar jis tariamas).
│ research/wiki/guidelines/pamokos.md
│ @@ -2249,3 +2249,10 @@
│  - **Priežastis:** vartai matuoja **tai, ką randa**, o ne tai, ko trūksta. Tuščias `sim.config` nėra klaida nė vienam įrankiui: `walk_strings()` neturi ko rinkti, `validate_content.py` `sim` lauką laiko neprivalomu, o `check_audio.py` „pilnumą“ skaičiuoja iš surinktų tekstų aibės, kuri tuščiam config'ui tiesiog mažesnė. Tai LL-37 (tyli riba) atvirkštinė pusė: ten sąrašas buvo nukertamas, čia sąrašas niekada nebuvo sudarytas, o rezultatas abiem atvejais pranešamas kaip pilnas. Sunkiau pastebėti todėl, kad simuliacija *veikia* — modelis teisingas, tik tyliai; defektas krenta tik tam, kas mokosi iš garso (1 klasėje tai normalu, o gairių 5 skyrius reikalauja „garsas + vaizdas“).
│  - **Taisyklė:** (1) Simuliacija be nė vieno `sim.config.sentences` įrašo laikoma nebaigta: jei modelis ką nors sako, tas sakinys yra modulio JSON'e, ne kode (LL-34, LL-42). (2) Skaičiai ir toliau lieka kode (LL-21), bet prozos sakinyje skaičiaus nerašome — jį rodo `readout` ir HTML eilutės, o tariamas sakinys formuluojamas be skaičiaus, kad modelio konstantos pakeitimas nepadarytų teksto netiesa. (3) Garso vartai turi matuoti ir **kiekį**: simuliacija, kuri neturi nė vieno tariamo config sakinio, yra atskira eilutė ataskaitoje, o ne tyla tarp „✔ Garsas pilnas“ eilučių. (4) Dinaminio teksto (`${…}`) `api.speak` nepatenka į manifestą iš principo — tokiam tekstui `readout` (ekranas) ir `api.speak` (vienas manifestinis raktas) yra du kanalai, o ne vienas suklijuotas sakinys (LL-314).
│  - **Patikra:** iki taisymo: `python3 - <<'PY'` su manifestu → nė vienas to modulio sakinys manifeste `False`; `check_audio.py` → 4230 tekstų, 0 klaidų (defektas nematomas). Po taisymo: modulio `sim.config.sentences` 7 įrašai, visi su `n` ir `s` failais (`True` kiekvienam), `check_audio.py` → **4316 tekstų, 8632 įrašų, visi iš Piper balso**, `check_docs_facts.py` → 0 klaidų (README skaičiai atnaujinti); 360 px zondas: `svg text=0`, `html min=15.2 px` (anksčiau toje pačioje scenoje 8,6–10 px), `plotis=360` be slinkties.
│ +
│ +## LL-317 — Dvi sutartys su vaiko atmintimi, o įrankis rodo vieną: antroji bazė sena, o vartai sako „0 problemų“
│ +
│ +- **Simptomas:** 2026-12-13 (#877) CI prie HEAD `f50953e8` baigėsi `Vartai: praėjo 17 iš 18`; vienintelis ✘ buvo „Zondai (be tinklo)“, o jame — **du** kritę zondai: `KRITO: scripts/probe_path_order.py` ir `KRITO: scripts/probe_task_identity.py`. Publikavimo įrankis `check_published.py` įvardijo tik pirmąjį („SEKOS TVARKA NEAPIMA 1 MODULIŲ … `17-arbatos-deme`“), o apie antrąją bazę neturėjo ką pasakyti: jo išvestyje yra `task_identity_changed`/`task_identity_checked`/`task_identity_note`, o `unpinned` sąrašas numetamas (`scripts/check_published.py:3388–3393`). Tuo pačiu metu `check_task_identity.py` rašė `PROBLEMŲ: 0` su eilute „110 moduliai · 491 užduočių · užfiksuota 108“: skaičiai teisingi, o nuosprendis skaitomas kaip „nieko daryti nereikia“.
│ +- **Priežastis:** platforma turi **dvi** sutartis su vaiko `localStorage` — modulio ID ir jo vietą sekoje (`scripts/known_path_order.json`) ir kiekvieno modulio klausimų sąrašą (`scripts/known_task_identity.json`). Abi fiksuojamos rankiniu, `git diff` matomu veiksmu ir abi auga tik tada, kai kas nors jų aprėptį uždaro. Publikavimo vaidmens procedūra ir jo įrankis matavo tik pirmąją, o antroji atsilieka tyliai, nes naujas modulis neturi su kuo lygintis: jis nėra „pasikeitęs“ (0 problemų yra teisingas atsakymas į klausimą „ar kas nors pasikeitė“), bet nėra ir padengtas. Tai LL-37 šeima (sąrašas trumpesnis už visumą, o rezultatas pranešamas kaip pilnas), tik pjūvis kitas — trūksta ne eilutės išvestyje, o viso antrojo dydžio.
│ +- **Taisyklė:** (1) Kiekviena užfiksuota bazė, nuo kurios priklauso tai, ką vaikas mato (ID, seka, klausimų tvarka), publikavimo bėgime rodoma su **vardikliu** (užfiksuota 110/110), o ne tik su skirtumu. (2) Aprėpties uždarymas yra to paties bėgimo dalis, kai vardiklis mažesnis, ir visada su `--run-id`, kad `git diff` pasakytų, kas ir kada, o ne „kažkada“. (3) Vienos sutarties žalia būsena nieko nesako apie antrą: jei įrankis matuoja vieną, antrą reikia paleisti atskirai (`check_task_identity.py`) ir palyginti `užfiksuota` su repo modulių skaičiumi. (4) Naujo modulio priėmimas turi būti saugus, ir tai patikrinama `diff`'u, o ne pasitikėjimu įrankiu: maišas rašomas tik tam moduliui, esami klausimai nekeičiami.
│ +- **Patikra:** `python3 scripts/check_task_identity.py` → „110 moduliai · 491 užduočių · užfiksuota 110“; `python3 scripts/probe_task_identity.py` → **15/15**; `python3 scripts/probe_path_order.py` → **40/40** su „pin aprėptis 110/110“; `git diff scripts/known_task_identity.json` → tik `06-monotipija-atspaudas` (4 klausimai) ir `17-arbatos-deme` (5), nė vieno iš 108 senų modulių maišo pakeitimo; `python3 scripts/check_published.py --json` → `path_unpinned []`, `task_identity_changed []`, `verdict.label "sutampa"`.
│ agents/proposals/2026-12-13-publikavimo-agentas-uzduociu-tapatybes-apreptis.json
│ @@ -0,0 +1,18 @@
│ +{
│ +  "role": "publikavimo-agentas",
│ +  "run_id": 877,
│ +  "created": "2026-12-13T12:03:00+02:00",
│ +  "type": "struktura",
│ +  "title": "Publikavimo įrankis matuoja vieną sutartį su vaiko atmintimi, o jų dvi: užduočių tapatybės `unpinned` sąrašas numetamas",
│ +  "body": "`check_published.py` yra vienintelis įrankis, kuriuo publikavimo bėgimas sprendžia, ar sutartys su vaiko `localStorage` nepajudėtos, bet jis matuoja tik vieną iš dviejų. Sekos aprėptis rodoma sąrašu ir yra savarankiška priežastis (`path_unpinned`, rc 1), o užduočių tapatybės aprėptis numetama: `task_identity()` (`scripts/check_published.py:3388–3393`) iš `check_task_identity.report()` perima tik `changed`, o `unpinned` ignoruoja, todėl JSON'e nėra jokio dydžio, kuris pasakytų „2 moduliai neužfiksuoti“. Matuota #877: `check_task_identity.py` skelbė „110 moduliai · 491 užduočių · užfiksuota 108“ ir įvardijo `06-monotipija-atspaudas` bei `17-arbatos-deme`, o `check_published.py` apie tai nepasakė nieko — jo sprendimas buvo „nepublikuota — 1 modulių tvarka neužfiksuota“ vien apie seką. Pasekmė ne teorinė: CI prie HEAD `f50953e8` krito 17/18, o „Zondai (be tinklo)“ žingsnyje krito būtent `probe_path_order.py` ir `probe_task_identity.py` — t. y. abi sutartys, bet įrankis įvardijo vieną. Siūloma: grąžinti `task_identity_unpinned` (moduliai ir vardiklis `užfiksuota 108/110`) į `check_published.py` išvestį ir JSON, o publikavimo režime — eilutę su komanda `python3 scripts/check_task_identity.py --accept --apply --run-id <nr.>`; tai ta pati forma, kuri jau veikia `--accept-order` atveju (`--run-id` rašomas visada, kad `git diff` turėtų provenienciją).",
│ +  "target": "scripts/check_published.py",
│ +  "priority": "normal",
│ +  "status": "new",
│ +  "evidence": [
│ +    "scripts/check_published.py:3388–3393 — task_identity() perima tik report['changed'], o report['unpinned'] numetamas",
│ +    "python3 scripts/check_task_identity.py → „110 moduliai · 491 užduočių · užfiksuota 108“ + „neužfiksuota: grade-01/06-monotipija-atspaudas, grade-01/17-arbatos-deme“, PROBLEMŲ 0",
│ +    "python3 scripts/check_published.py --json (#877, prieš taisymą) → path_unpinned ['17-arbatos-deme'], o task_identity_* raktai: changed [], checked true, note \"\" — jokio neužfiksuotų modulių sąrašo",
│ +    "gh run view 49094224873 --log → KRITO: scripts/probe_path_order.py ir KRITO: scripts/probe_task_identity.py; Vartai: praėjo 17 iš 18",
│ +    "research/wiki/guidelines/pamokos.md LL-317 — pamoka, išrašyta iš šio defekto"
│ +  ]
│ +}
PUBLIKAVIMO PATIKRA #877 — SPRENDIMAS: IŠTAISYTA

1) check_published.py (pilnas režimas su baitais ir visu garsu, rc 0)

     Repozitorija 110 / Paskelbta 110   (grade-01: repo 110, gyvai 110)
     verdict {"ok": true, "reasons": [], "label": "sutampa"}   (po taisymo)
     neišstumta: unpushed_commits 0 · behind_commits 0 · deploy_pending false
     versija: live_version = repo_version = f50953e8 (= git HEAD = origin/main)
     missing_on_live [] · hidden_locally [] · not_in_path [] · orphan_files [] · lost_grades []
     live_missing/live_gone/missing_in_repo/stale* [] · sim_unreachable []
     garsas: 8632/8632 pasiekiami (sampled false), dydis 8632/8632 = Content-Length,
             vardo maišas = baitų maišas = teksto maišas (visi mismatch [] )
     kodas: 19 failų · ?v= 3/3 · JS importai 25/25 (16 failų) · shell_version_unstamped []
             · shell_version_values ["f50953e8"] (viena reikšmė — svetainė nemišri)
     aprėptis: 8766 publikuojami failai, unmeasured [] · not_published []
     pervadinimai: 1 — 03-sakinio-tvarka → 03-sakinio-zodziai (resolved, alias_ok, migracija P1–P8 ok)

2) HTTP (realios užklausos)

     200  content/lt/grade-01/technologijos/17-arbatos-deme.json
     200  content/lt/grade-01/matematika/04-skaiciu-tiese.json
     200  content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json
     404  kontrolė matematika/99-nera.json
     404  grade-02/index.json · grade-03/index.json (grades.json: 1 live, 2–12 planned — fantominių klasių nėra)
     gyvas index.json palygintas su repo po vieną: 110 = 110, live-only [], repo-only [], tvarka ta pati
     naršyklė gyvame puslapyje: check_view.py --module 17-arbatos-deme ir 06-monotipija-atspaudas, 360 px
       → patikrinta 1, problemos 0 (abiems)

3) KĄ PAKEIČIAU (failai, ne ataskaita)

   · scripts/known_path_order.json — path_unpinned ['17-arbatos-deme'] (109/110) uždaryta:
     `--accept-order --apply --run-id 877`; dabar 110 žingsnių, reordered/inserted_midsequence/differs [].
   · scripts/known_task_identity.json — antroji sutartis su vaiko localStorage buvo 108/110
     (neužfiksuoti 06-monotipija-atspaudas, 17-arbatos-deme), nors įrankis skelbė „PROBLEMŲ: 0“:
     `--accept --apply --run-id 877`; dabar užfiksuota 110 · 491 užduotis. Diff'e — tik 2 naujų
     modulių maišai; nė vieno iš 108 senų modulių klausimas nepakeistas, tad vaiko `solved`
     indeksai teberodo tuos pačius klausimus.
   · research/wiki/changelog.md — įrašas su visais išmatuotais skaičiais.
   · research/wiki/guidelines/pamokos.md — nauja pamoka LL-317 (dvi sutartys, o įrankis rodo vieną).
   · agents/proposals/2026-12-13-publikavimo-agentas-uzduociu-tapatybes-apreptis.json — siūlymas,
     kad check_published.py grąžintų task_identity_unpinned su vardikliu (dabar jis numetamas).
   · agents/state.json `last_publish_check_877` (gitignore'intas).

   Neliesta: content/, assets/, docs/, AGENTS.md, .github/, agents/run.py. Joks ID nepernumeruotas,
   nieko nešalinta, jokio git push.

4) KODĖL TAI NE KOSMETIKA

   CI prie HEAD f50953e8 baigėsi „Vartai: praėjo 17 iš 18“; žingsnyje „Zondai (be tinklo)“ krito
   būtent probe_path_order.py ir probe_task_identity.py — abi šio bėgimo uždarytos aprėptys.
   Po taisymo vietoje: probe_path_order 40/40 (pin aprėptis 110/110) · probe_task_identity 15/15 ·
   check_task_identity „110 moduliai · 491 užduočių · užfiksuota 110 · PROBLEMŲ 0“ ·
   validate_content --grade 1 --strict 0/0 · check_docs_facts 0/0 · curriculum_backlog --check
   47 pozicijų, 0 be modulio. Prie ankstesnio f7d551c3 kritę vartai („Programos padengties eilė“,
   main.css [hidden]) šiame medyje jau žali — likusias dvi raudonas priežastis pašalino šis bėgimas,
   tad sekantis CI turi būti 18/18 (to kol kas neišmatavau — bėgiklis stums commit'ą).

5) PASIŪLYMAI

   #98558 (naujas, normal) — check_published.py turi grąžinti task_identity_unpinned (moduliai +
   vardiklis), kaip jau daro path_unpinned; matuota #877: įrankis įvardijo vieną sutartį, o CI krito
   dėl dviejų.

## klaidos

```
session_id: local-06ed45ad48ec65a73478b2386ab5989267dce79188dc8b3097942dba63354d7b
```
