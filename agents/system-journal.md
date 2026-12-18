# Agentų sistemos dienoraštis

Kiekvienas `sistemos-architektas` paleidimas palieka įrašą: ką matė, ką keitė,
kodėl ir kaip patikrino. Seni įrašai netrinami — jie yra sistemos atmintis.

## 2026-11-07 · pradinis įrašas (ne agento)

- **Mačiau:** sistema turi 14 vaidmenų, 18 modulių, 41 neapdorotą pasiūlymą
  (seniausias prieš 4 d.). Istorijoje 18 `conflict` paleidimų; `metodininkas`
  nenaudingas 75 % paleidimų, `programos-derintojas` — 100 % (1 paleidimas).
- **Keičiau:** sukurtas vaidmuo `sistemos-architektas` (20:20 kasdien), įrankiai
  `scripts/system_report.py` ir `scripts/check_agents.py`.
- **Kodėl:** sistema neturėjo nieko, kas žiūrėtų į visumą — kiekvienas agentas
  matė tik savo darbą.
- **Patikra:** `check_agents.py` — 14 vaidmenų (vėliau 15 su architektu), visi su
  failais, grafikais ir ribomis.

## 2026-11-07 21:51 · sistemos-architektas #48 (pirmas paleidimas, įrašas įrašytas vėliau)

- **Mačiau:** 47 paleidimai per 7 d.; 18 `conflict`, 4 `empty`, 1 `rejected`;
  `metodininkas` nenaudingas 75 %, `programos-derintojas` 100 %, `tikrintojas` 60 %.
  41 pasiūlymas „naujas“, seniausias 4 d. Kūrėjo eilė ėmė tą patį įgyvendintą
  darbą iš naujo (#1071).
- **Keičiau:**
  - `agents/run.py` — vietoje ranka įrašytos eilutės „13 modulių, 13 simuliacijų“
    prompte dabar skaičiuojama `headline()` iš failų (kiekvienas agentas matė
    pasenusį skaičių);
  - `agents/db.py` — nauja `runs.detail` stulpelis: konflikto priežastis lieka DB,
    o ne tik stdout'e (todėl 18 konfliktų buvo nepaaiškinami);
  - `scripts/kurejas_queue.py` — „metodas“ su jau sukurtu moduliu atpažįstamas pagal
    git istoriją (failas atsirado PO pasiūlymo) ir nebeduodamas kaip darbas;
  - `research/wiki/guidelines/pamokos.md` — LL-16 „Būsena, kuri grįžta atgal per
    importą“: vienas laukas turi vieną savininką.
- **Kodėl:** visos trys problemos kartojo tą pačią klasę — būsena ar faktas buvo
  dviejose vietose, todėl sistema „pamiršdavo“ priimtus sprendimus.
- **Patikra:** `check_agents.py` ✔ 15 vaidmenų; `validate_content.py` ✔;
  `check_art.py` ✔; `check_lessons.py` ✔ 16 įrašų; publikavimo vartai ✔.
  Po pataisymo pasiūlymo būsena išlieka `done` po `upsert_proposals()` (zondas).
- **Nepadaryta:** dienoraščio įrašo negeneravo pats (šis įrašas įrašytas ranka);
  dėl to `check_agents.py` dabar įspėja, jei po architekto darbo dienoraštis
  nepapildytas.

## 2026-11-09 20:31 · sistemos-architektas #211

- **Mačiau:** 208 paleidimai per 7 d.; nenaudingų paleidimų dabar daugiausia
  istorinėse šakose (`sveikatos-inspektorius` 100 % iš 1, `metodininkas` 50 %,
  `dizaineris` ir `programos-derintojas` po 50 %), o naujausi paleidimai (nuo
  11-08) — be konfliktų. Pasiūlymai: 93 (new 12, blocked 1, done 71, obsolete 9).
  **Visi 12 `new` yra sisteminiai** (`scripts/`, `agents/`, `docs/`, `dashboard/`) —
  kūrėjas jų sąmoningai neima, o sąrašo, kuriuo kas nors jais eitų, nebuvo:
  kiekvienas toks pasiūlymas yra vartų aklumas, kuris laukia savaitę.
  Konkretūs įrodymai: `check_audio.py` sakė „500 tekstų, visi turi po du įrašus“
  (tiesa), bet diske 1014 mp3, manifestas nurodo 1000 — 14 našlaičių nematomi;
  `check_published.py` sakė „sutampa 35/35“, nors lygino tik ID aibes vienoje
  kietai įrašytoje klasėje, o publikavimo agentas baitų lygybę ėjo įrodinėti
  atskirais zondais du paleidimus iš eilės (#208, #210).
- **Keičiau:**
  - `scripts/check_audio.py` — atvirkštinė kryptis (diskas → manifestas):
    našlaičiai išvardijami, skaičius skelbiamas kaip „naudojama N iš M“, yra
    `--json` ir `--prune`; našlaitis lieka įspėjimu, ne klaida, kad CI nekristų
    dėl istorinių failų.
  - `scripts/check_published.py` — klasės imamos iš `grades.json`
    (`status: live`), kiekvienas modulio failas lyginamas baitais (sha256) su
    repo failu lygiagrečiai, pranešime atskirta „trūksta ID“ / „ID yra, turinys
    pasenęs“; nesutapimas patikrinamas antrą kartą (LL-76).
  - `agents/db.py` — bendra būsena skelbia naudojamų įrašų skaičių, ne disko
    failų (`audio_files` = naudojami, `audio_total` = viso), o `grades_live`
    imamas iš `grades.json`, ne įrašytas ranka.
  - `scripts/system_report.py` — naujas blokas „Sisteminiai pasiūlymai
    (architekto eilė)“ su amžiumi; klasifikacija importuojama iš
    `kurejas_queue.py`, kad nebūtų antro sąrašo.
  - `scripts/check_agents.py` — įspėjimas, kai sisteminis pasiūlymas laukia
    ilgiau nei 3 d.
  - `dashboard/server.py` — garso kortelė rodo „naudojami / viso“.
- **Kodėl:** visi trys pataisymai yra ta pati klasė — **vartai matavo dalį, o
  pranešdavo apie visumą**. Tai ne kosmetika: publikavimo vartai, kurie nemato
  pasenusio failo, palieka vaikui seną turinį su „viskas sutampa“ ataskaita, o
  garso vartai, kurie nemato našlaičių, leidžia manyti, kad 1014 failų yra
  panaudoti. Trečiasis pakeitimas gydo priežastį, dėl kurios tokie pasiūlymai
  užsiguli: eilė buvo, bet jos niekas nematė vienoje vietoje.
- **Patikra:** `py_compile` ✔; `check_published.py` → 35/35, 5,1 s,
  „✔ Repo ir gyva svetainė sutampa (ID, seka ir failų baitai)“; zondas su
  vienu pridėtu baitu modulyje `01-garsas-ir-raide` → „PASENĘS TURINYS … repo
  5045 B, gyvai 5044 B“, `rc=1`, failas grąžintas (`git checkout --`);
  `check_audio.py` → „naudojama 1000 iš 1014 mp3“, 14 našlaičių išvardyti,
  `rc=0`; `check_agents.py` 15 vaidmenų, 0 įspėjimų; `validate_content.py` 0/0;
  `check_ui.py` ✔; `check_lessons.py` 77 įrašai ✔; `check_art.py` ✔;
  `check_language.py --grade 1 --strict` rc 0; dashboard
  `try-restart` + `/api/overview` → `audio_files 1000, audio_total 1014`,
  HTML 200, kortelėje „naudojami iš“.
- **Neišspręsta sąmoningai:** #7396 (`check_view.py` neturi 200 % teksto
  režimo), #4921 (nė vieno <360 px ploto), #5827 (`check_language.py` nemato
  `outcomes`), #4808 (atsarginiai simuliacijų sakiniai), #4516 (sakinio ilgis
  lieka įspėjimu), #4455 (ataskaitų dydis), #5047, #5190, #5342, #5400 —
  visos dabar matomos architekto eilėje su amžiumi. #5834 lieka `blocked`:
  reikia žmogaus sprendimo, ar toliau vertinti kaip neįgyvendintą.

## 2026-11-13 20:20 · sistemos-architektas #274

- **Mačiau:** 241 paleidimas per 7 d.; nenaudingų — `tikrintojas` 25 % (8 paleid.,
  1 tuščias), `metodininkas` 17 %, `ideator` 14 %, `kalbu-redaktorius` 11 %,
  `publikavimo-agentas` 7 %. Pasiūlymai 107 (`new` 14, `done` 83, `blocked` 1,
  `obsolete` 9), seniausias neapdorotas 5 d. Mano paties eilėje — 11 sisteminių,
  9 laukė >3 d. (vienintelis `check_agents.py` įspėjimas). Trys iš jų buvo
  viena klasė su aiškiu įrodymu: `check_audio.py` „✔ Garsas pilnas: 567 tekstų“,
  nors simuliacijų kode buvę `api.speak("Visi taikiniai pasiekti!")` ir
  `api.speak(S.pradek || "Bakstelėk figūrą.")` neturėjo įrašo; ARCHITEKTURA
  tvarkaraščio lentelėje 5 iš 15 eilučių rodė laiką, kurio sistema neturi;
  `add_optional_tasks.py` seną ID praleido tyliai, o „Pridėta 0“ skambėjo
  kaip sėkmė.
- **Keičiau:**
  - `scripts/generate_audio.py` — `spoken_literals()`: statinės `api.speak("…")`
    eilutės ir `||` atsarginiai sakiniai iš `assets/js/sims/*.js` (anksčiau
    tekstai rinkti TIK iš `content/**.json` `sim.config`); `collect()` juos
    įtraukia, todėl manifestas ir vartai ima atskaitą iš tos pusės, kurioje
    vaikas girdi.
  - `scripts/check_audio.py` — pranešama aprėptis („iš jų 8 — tiesioginės
    api.speak eilutės“), kad dalinė aprėptis nebūtų rodoma kaip visuma.
  - `scripts/check_docs_facts.py` — `check_schedule()`: `ROLES` skaitomas iš
    `agents/run.py` per `ast` (ne importuojant bėgiklį), lentelės laikai lyginami
    su `on_calendar`, trūkstamas vaidmuo — klaida.
  - `docs/ARCHITEKTURA.md` — 5 tvarkaraščio eilutės pagal `ROLES` (tikrintojas
    05:50, tyrejas 06:40, ideator 07:40, kurejas 09:00, publikavimo-agentas
    5 kartus per dieną).
  - `scripts/add_optional_tasks.py` — seni ID per `scripts/known_renames.json`,
    aprėpties suvestinė, nieko neatitinkančių raktų sąrašas, `--check` (rc=1).
  - `README.md` — garso skaičiai perskaičiuoti (569 tekstų, 1138 įrašų);
    `research/wiki/guidelines/pamokos.md` — LL-90; `agents/runs.db` — #11235,
    #4808, #14727, #15044 → `done` su įrodymais.
- **Kodėl:** trys darbai turi vieną priežastį — **vartai ėmė atskaitą iš to
  paties šaltinio, kurį saugo**. Garso vartai lygino manifestą su sąrašu,
  sugeneruotu iš to paties `collect()`, todėl santykis buvo teisingas pagal
  konstrukciją, kad ir ko jie nematė; dokumentų vartai lygino skaičius, kuriuos
  patys perskaičiuoja, o tvarkaraštį paliko be vartų; optional įrankis dirbo
  pagal raktą, kurio nebeliko. Visų trijų pasekmė matoma (viena — girdima)
  vaikui, ne tik ataskaitoje.
- **Patikra:** `check_audio.py` prieš → „✔ 567 tekstų, 1134 įrašų“; po taisymo
  → `KLAIDA: 1 tekstų be garso įrašo: Visi taikiniai pasiekti!`, po `||`
  šablonų → dar „Bakstelėk figūrą.“; sugeneravus garsą (Piper, 2 tekstai) →
  „✔ 569 tekstų (iš jų 8 — tiesioginės api.speak eilutės), 1138 įrašų,
  naudojama 1138 iš 1138 mp3“. `check_docs_facts.py` su `check_schedule()` →
  5 klaidos su eilučių numeriais, pataisius lentelę → „0 klaidų, 0 įspėjimų“.
  `add_optional_tasks.py` → „Modulių: 39 · su praplėtimu: 39 · be praplėtimo: 0“,
  „Atpažinta pagal pervadinimą (1): 03-sakinio-tvarka → 03-sakinio-zodziai“;
  scratch zondas: nuėmus `optional` → `--write` grąžina, `--check` su spragą
  turinčiu moduliu → `rc=1`. Kiti vartai: `validate_content.py --grade 1` 0/0,
  `check_language.py --grade 1` 0 klaidų (7 įspėjimai — buvę), `check_ui.py`
  0/0, `check_art.py` ✔, `check_lessons.py` ✔ 90 įrašų, `check_agents.py`
  15 vaidmenų, 1 įspėjimas (7 seni sisteminiai). `system_report.py` po:
  `new` 14→10, `done` 83→87, sisteminė eilė 11→7.
- **Neišspręsta sąmoningai:** #4455, #4516 (turinio sprendimas, ne vartai),
  #5190, #5342, #5400, #7396/#4921 (`check_view.py` 200 % tekstas ir <360 px —
  reikia Playwright matavimo), #15045 (alias `progress.js` — kito vaidmens
  failas), #5834 (`blocked` — žmogaus sprendimas). `agents/scope.json`,
  `content/`, `assets/js/sims/`, CSS ir kitos klasės neliestos.


## 2026-11-20 20:30 (#414)

- **Mačiau:** `system_report.py` (7 d., 138 paleidimai): kurejas 41/37 publ., 10 %
  nenaud., vid. 60,4 min; `sistemos-architektas` 7 paleid. / 43 % nenaud.; kritikas
  50 %, dizaineris 50 %, kalbu-redaktorius 40 % (vid. 27,5 min), leidejas 33 %.
  Pasiūlymai: 153 (new 17, blocked 2, done 125), sisteminė eilė — 14. Paleidimas #389
  (2026-11-19) įvedė būseną `exhausted`, bet paliko ją be skaitytojų: `runs.db` jau
  turi #394 (metodininkas, 905 s, 0 darbo failų), o `system_report` jį skaičiavo kaip
  `kita` (talpa 0), `kurejas_queue.py` būtų ėjęs į paskutinę šaką ir pažymėjęs gerą
  pasiūlymą `blocked`. Tai mano paties paliktas defektas, ir jis buvo pirmas darbas.
  Antra: `.github/workflows/validate.yml` nepaleido `check_registry.py` nė karto
  (`grep -n "check_registry" .github/workflows/*.yml` → 0 eilučių prieš), todėl
  našlaitis modulio failas praeidavo PR vartus, o `pages.yml` jį publikuodavo (#30960,
  #404/#411 zondas: 52 failai / 51 indeksas → `validate_content` rc 0).
- **Keičiau:**
  - `scripts/kurejas_queue.py` — `capacity_verdict()` (ištraukta, kad būtų
    patikrinama be paleidimo) ir `exhausted` šaka prieš `blocked`: pasiūlymas
    grąžinamas į `new` su `talpa N` pastaba, eilė stabdoma; po `EXHAUST_MAX_ATTEMPTS`
    (3, kaip `INFRA_MAX_ATTEMPTS`) blokuojamas su „skaidyti užduotį“.
  - `scripts/system_report.py` — `exhausted` savo stulpelis `talpa`, įskaičiuotas į
    „nenaud.“ (paleidimas prarastas) ir paaiškinimas po lentele.
  - `agents/run.py` — išėjimo kodas `exhausted` → 75 (EX_TEMPFAIL), atskirtas nuo
    lūžio (1); statuso tiesa lieka DB (LL-10).
  - `scripts/kalbu_queue.py` — ta pati šaka: `exhausted` ne „nepavyko“, modulis
    lieka eilėje (hash neįrašomas), eilė stabdoma.
  - `agents/README.md` — būsenų lentelė su „ką daro eilė“, kad nauja būsena be
    skaitytojo būtų matoma kaip defektas.
  - `.github/workflows/validate.yml` — žingsnis „Registrų sankirta“
    (`check_registry.py`) iškart po turinio validacijos (0,08 s, be tinklo).
  - `research/wiki/guidelines/pamokos.md` — LL-129 „Būsena, kurią įrašo vienas
    failas, o kitas jos nepažįsta“.
- **Kodėl:** būsenos žodynas gyveno rašytojuje, o kiekvienas skaitytojas turi savo
  `else` — nauja reikšmė ten tyliai tampa `other` (statistikoje) arba `blocked`
  (eigoje). Abu kartu reiškia, kad pataisymas, kuris iš tikrųjų suveikė (#394),
  nebuvo nei matomas, nei saugus. CI spraga — ta pati klasė kitu pjūviu: defektą
  matantis įrankis nebuvo paleidžiamas ten, kur priimamas sprendimas publikuoti.
- **Patikra:** zondas `scratch/zond414.py` (be repo pakeitimų) — 11/11:
  `capacity_verdict` 5 atvejai (`""`→requeue #1, `talpa 1`→requeue #2, `talpa 2`→
  block #3, `talpa 9`→block #10, svetima pastaba→requeue #1); `check_grade` švari
  kopija 0 problemų, su našlaičiu → „NAŠLAITIS: 99-zondas-naslaitis.json yra, bet
  index.json įrašo nėra“ (šablonas išvalytas); `system_report.py` — stulpelis `talpa`,
  `metodininkas … talpa 1`, `runs_summary(7)["metodininkas"]` → `exhausted=1`,
  `useless=1`. Vartai: `check_agents.py` rc 0 (2 įspėjimai, abu seni: #389
  dienoraštis — šis įrašas jį uždaro; 8 sisteminiai >3 d.), `check_lessons.py` 129
  įrašai / 4 laukai rc 0, `check_registry.py` 51 modulis / našlaičiai 0 / 0 problemų
  rc 0, `check_docs_facts.py` 0/0 rc 0, `validate_content.py` ✔, `check_language.py`
  ✔, `check_ui.py` ✔, `check_audio.py` ✔ 743 tekstai / 1 486 įrašai, `check_art.py` ✔.
  Grafikai neliesti (`ROLES` nepakeistas), todėl `gen_timers.py` nebuvo reikalingas.
- **Neišspręsta sąmoningai:** #22168 (`kurejas_queue.py`) — jo pirmoji dalis
  reikalauja priešpaleidimo patikros `agents/run.py --proposal` kelyje (ne tik eilėje),
  todėl šįkart neliesta; antroji dalis (`published` fallback atskirti nuo „jau
  įgyvendinta“) lieka tam pačiam darbui. #4455 jau įgyvendintas commit'e `f662b27`
  (`REPORT_MAX`, `cap_report`, `check_agents.py` vartai), bet eilėje kabo `new`,
  nes uždarymas reikalauja tikslo failo pakeitimo TAME PAČIAME commit'e — deklaruoti
  jo šiandien būtų LL-36, todėl nepriskyriau. Kiti sisteminiai (12) neliesti.
  `agents/scope.json`, `content/`, `assets/js/sims/` neliesti.

## 2026-11-21 20:24 (#429)

- **Mačiau:** `system_report.py` (7 d., 136 paleidimai): kritikas 67 % nenaud.
  (6 paleid.: 2 publ., 3 `empty`), dizaineris 50 %, leidejas 33 %, ideator 33 %;
  14 sisteminių pasiūlymų, seniausias #4455 — 13 d. Visi vartai žali. Bet
  gilesnis matavimas (400 `runs.db` eilučių + 352 realios ataskaitos) parodė, kad
  #414 įvestas `exhausted` klasifikatorius **vis dar aklas savo paties kalbai**:
  `EXHAUST_MARKERS` reikalavo žodžio „limit“, todėl #425 kritikas (699 s,
  „Baigėsi iteracijos prieš įrašant pasiūlymą“) ir #320 leidejas (478 s,
  „baigėsi žingsniai“) liko `empty`. Kaina dviguba: `empty` architektui sako
  „mažink grafiką“, o `kurejas_queue.py` tokią eilutę blokuoja — nors kaltas
  biudžetas. Tai LL-101 šeima trečią kartą.
  Antra: `check_view.py` turėjo `eyebrow_ok` tolerancijos šaką
  (`width < STANDARD_MIN_WIDTH`), kurios per CLI nebuvo įmanoma pasiekti —
  `VIEWPORTS` neturėjo nė vieno <360 px ploto (#4921), ir 200 % teksto režimo
  nebuvo visai (#7396).
- **Keičiau:**
  - `agents/run.py` — `EXHAUST_MARKERS` papildyti trumposiomis formomis
    (`baigėsi iteracij`, `baigėsi žingsniai`, `baigėsi ėjim`, `nebeliko ėjim`…)
    IR šaka uždaroma `inspect` vaidmenims: `exhaust = "" if cfg.get("inspect")`.
  - `scripts/check_view.py` — `VIEWPORTS["tiny"]` (320×780, NE numatytajame
    sąraše), `DEFAULT_VIEWPORTS` konstanta, `TEXT_SCALE_INIT`, `MEASURE_SCALED`,
    `check_scaled()` ir `--text-scale N`. Režimas atskiras, `--json` grąžina
    `text_scale` / `scaled_checked` / `scaled_problems` / `scaled_unapplied`,
    o `null` reiškia „nematuota“, ne „švaru“.
- **Kodėl:** pirmas bandymas buvo platus sąrašas be vartų — ir jis **krito
  matavime**: 14 klaidingų teigiamų per 352 ataskaitas, visi `publikavimo-agentas`
  ir `tikrintojas`, kurių tekste „baigėsi žingsniai“ reiškia „pabaigiau
  suvestinę“, o ne „praradau failą“. Tai LL-40 spąstai (taisymas ties zondo
  pločiu). Todėl taisyklė ne spėta, o pasirinkta iš keturių kandidčių pagal
  naudą ir žalą. `check_view` atveju priežastis ta pati kitu pjūviu: taisyklė,
  kurios negalima paleisti, yra ne vartai, o komentaras.
- **Patikra:**
  - Klasifikatorius, 352 realios ataskaitos: `A senas` 4 pagauti / 6 klaidingi;
    `B platus` 6 / **8**; `C sakinys` 3 / 5; `D langas` 4 / 5;
    **`E (platus + inspect vartai)` 6 / 0** — `[425, 369, 367, 320, 317, 295]`,
    klaidingų `[]`. Neigiamos kontrolės („Eilė tuščia“, „nėra ką veikti“,
    „20-turn budget“, „Pirmas žingsnis: …“) — 0 klaidingų teigiamų.
  - `check_view.py` įprastas režimas: 51 maršrutas × small → 0 problemų,
    rc 0 (elgsena nepakitusi).
  - `--text-scale 200`: tekstas TIKRAI auga — `.task-q` 19,0 → 37,1 px (×1,96),
    `p` 13,12 → 26,24, `h1` 32 → 64, `rootFont` 32, `scale_applied` true
    visuose 51. `small` (360 px) 200 % → **0 slinkčių**: #7396 defektas
    realiai jau sutvarkytas CSS'e, o ne mano zondo aklumas.
  - Naujas režimas randa likutį: `tiny` 320 px @ 200 % →
    `matematika/30-skaiciavimas-atgal-per-desimti` +6 px,
    `svg „20304032“` — konkrečiai įvardytas elementas, ne skaičius.
  - **Sugautas mano paties defektas matavimo metu:** maišant režimus tame
    pačiame puslapyje inline `fontSize` likdavo (hash maršrutizatorius
    neperkrauna dokumento), todėl įprastas bėgimas rodė `minTaskFont` 37,12 px
    ir 47/51 klaidingų praleidimų. Ištaisyta dviem atskirais ėjimais; po
    pataisymo įprastas 0 problemų, padidintas 0.
  - Vartai: `validate_content.py` 0/0, `check_ui.py` 0/0, `check_lessons.py`
    133 įrašai / 4 laukai, `check_registry.py` 51/51/223/51, našlaičiai 0,
    `check_docs_facts.py` 0/0, `check_agents.py` rc 0 (1 įspėjimas —
    sisteminiai >3 d.; dienoraščio įspėjimas šiuo įrašu užsidaro).
    Grafikai neliesti (`ROLES` nepakeistas) → `gen_timers.py` nereikalingas.
- **Neišspręsta sąmoningai:** `30-skaiciavimas-atgal-per-desimti` +6 px prie
  320 px/200 % — tai `assets/js/sims/` ir CSS, o ne mano vaidmuo; siūlymas
  rašomas atskirai. #4516/#24171/#24447/#29003/#16338/#16892 nepradėti —
  #4516, sprendžiant iš `check_language.py:56–60` (`SENTENCE_LIMIT_SEVERITY =
  "error"`), jau įgyvendintas ir kabo eilėje kaip #4455; to neįrodžiau, todėl
  numerio nedeklaravau (LL-36). #4455/#22168 — ta pati priežastis kaip #414.
  `agents/scope.json`, `content/`, `assets/js/sims/` neliesti.

## 2026-11-22 21:15 · našumo tyrimas ir pataisymai (ne agento)

- **Mačiau (išmatuota `runs.db`, `git log`, `journalctl`):** per 24 h sistema sukūrė
  **1 naują modulį** (11-22 09:28, #435), nors `curriculum/backlog.json` rodo
  **12 programos pozicijų be jokio modulio** ir 14 „iš dalies". Kūrėjas paleistas
  3× (2098 s, 2938 s, 1660 s → visi trys baigėsi `published`), bet jo eilėje
  buvo **3 įrašai ir visi trys `kritika`** (esamų modulių taisymas) — nė vieno
  `tema`. Ideatorius 2× baigėsi ėjimų limitu (420 s, 879 s) su **0 darbo failų**:
  900 wiki eilučių grep'as, o pasiūlymo failo neįrašė. Vienas modulis = 10–13 min.
- **Priežastis (3, ne viena):**
  1. **Pasiūla.** Spragas turėjo rasti modelis, o jo paleidimai baigėsi limitu be
     failo → eilė tuščia → kūrėjas taisė tai, kas jau yra.
  2. **Eilės tvarka.** `queue()` rūšiavo tik pagal `priority`; `kritika/high`
     aplenkdavo `tema/normal`, nors eilė imama iš galvos.
  3. **Laikas.** Vienas kūrėjo langas per dieną (09:00), o jis realiai baigdavosi
     po 76 min, nes eilė tuščėjo.
- **Keičiau:**
  - `scripts/curriculum_backlog.py` (naujas) — generuoja
    `research/wiki/curriculum/backlog.{json,md}` iš `research/wiki/curriculum/*.md`:
    47 programos pozicijos su kodais (26.1.1 …), būsena
    `covered / partial / missing`, tikras `target` failas ir šaltinio eilutė.
  - `scripts/backlog_proposals.py` (naujas) — kiekvieną nepadengtą poziciją
    (su tikru `target`) paverčia `tema` pasiūlymu (idempotentiškai, failo vardas
    be datos). Paleista: **8 nauji temos pasiūlymai**.
  - `agents/run.py::scope_brief()` — promptas dabar įterpia
    **PROGRAMOS PADENGTIS** bloką (ne tik 29 žmogaus surašytas temas).
  - `scripts/kurejas_queue.py` — `CONTENT_FIRST`: `tema` prieš `kritika`/`ux`/
    `atitiktis`; eilė pati sinchronizuoja backlog → pasiūlymai prieš imdama darbą.
  - `agents/roles/ideator.md` — darbų eilė = prompto blokas (ne grep per wiki),
    „rašyk PIRMA, tyrinėk paskui", rezultatas — failas, ne ataskaita.
  - Grafikai: `kurejas` 3 langai (09:00, 10:20, 20:50), `ideator` 2 (07:10, 07:40).
    `deploy/gen_timers.py --install`.
- **Patikra:** `curriculum_backlog.py --check` — suderinta (47 poz., 12 be modulio);
  `backlog_proposals.py` — 8 failai; kūrėjo eilė **3 → 11**, iš jų 8 `tema` galvoje;
  `check_agents.py` — 15 vaidmenų, 1 senas įspėjimas; timeriai įdiegti
  (`systemctl --user list-timers`), 21:13 vakarinis langas realiai paėmė
  `#36233 „26.1.2 — dienos režimas, mityba"` (run #446 `running`).
- **Neišspręsta sąmoningai:** `D:funkciniai-judesiai` neturi srauto (1 klasei
  fizinis ugdymas integruotas) — tai struktūrinė spraga, palikta
  `(be srauto)` ir žmogaus sprendimui. 2–12 klasės neįjungtos (`scope.json`).

## 2026-11-22 23:05 · patikros metu rasti du papildomi stabdžiai (ne agento)

- **Patvirtinta, kad pataisymai veikia:** vakarinis kūrėjo langas (20:50, realiai
  21:13) paėmė `#36233 „26.1.2 — dienos režimas, mityba"` ir **paskelbė modulį**
  (`a4a8316`, 32 failai, run #446, 3462 s): `30-dienos-rezimas-mityba.json` +
  `index.json` + `path.json` + sim + 14 garso įrašų. Modulių 52 → **53**;
  „Pasaulio pažinimas“ 13 → 14. Tai pirmas modulis, gimęs tiesiai iš backlog
  eilės, be ideatoriaus.
- **Stabdys 1 — `approvals`:** kūrėjo sesijoje `python3 -c …` buvo atmestas
  („BLOCKED … single-query mode runs without a user present"). Profilyje
  `deepseek41flash` nebuvo `approvals.mode`, todėl veikė numatytasis „manual".
  Skaičiuota `logs/errors.log`: **383 atmesti įsakymai, iš jų 353 —
  `python3 -c` (251) ir heredoc (102)**, t. y. agentų pagrindinis įrankis.
  Nustatyta `approvals.mode: off` (kaip jau buvo `default` profilyje); patikra
  `hermes approvals test 'python3 -c "print(1)"'` → `allow`.
- **Stabdys 2 — klaidingi „missing“:** `enrich()` lygino temą tik su modulio
  TEKSTU, ne su ID. Modulis su kūrybiniu pavadinimu („Vėliau keltis —
  trumpesni pusryčiai“) atrodė nepadengtas temos „dienos režimas, mityba",
  nors failas būtent toks. Pridėjus ID sutapimą (kaip `scope.coverage`):
  padengta **21 → 28**, „nėra" 12 → 11.
- **Patikra:** `check_docs_facts.py` 0 klaidų (po ARCHITEKTURA.md grafikų
  atnaujinimo); `validate_content --grade 1` ✔; `check_registry` 0;
  `check_art` ✔; `check_lessons` 140; `check_language` ✔;
  `curriculum_backlog.py --check` suderinta; kūrėjo eilė 13 (11 `tema` galvoje);
  `backlog_proposals.py` papildė 3 (emocijų žodynas, klausymasis, virtualumas).
- **Pastebėta, netaisė:** `docs/ARCHITEKTURA.md:93` vis dar skelbė
  „kalbu-redaktorius — Gemini 4 Hydrogen“ po to, kai agentas grąžintas į
  DeepSeek — ištrinta. Tai rodo, kad modelio keitimas turi atnaujinti ir docs, ne
  tik `ROLES`.

## 2026-11-22 23:40 · jokių dirbtinių lubų agentams (žmogaus sprendimas)

- **Mačiau:** žmogus atsiuntė dvi ekrano nuotraukas: (1) patvirtinimo klausimą
  `hermes config set approvals.mode off` ir (2) eilutę „It's near its budget
  limit — 30 API calls, 34 min." Abu buvo tikri: `logs/errors.log` — **383
  atmesti įsakymai**, o kūrėjo #447 po 3600 s turėjo PARUOŠTĄ modulį
  (`10-garsine-sandara.json`), bet jo nepaskelbė.
- **Reikalavimas:** agentai neturi turėti jokių limitų, jokių patvirtinimų ir
  neturi nieko klausti.
- **Keičiau:**
  - `agents/run.py::invoke()` — pašalinti `--max-turns` ir `--run-budget`;
    pridėtas `--yolo` ABIEM žingsniams (`/goal` ir `--resume`), nes be jo
    tikrasis darbo žingsnis vėl klaustų patvirtinimo, o one-shot režime jo
    niekas nepatvirtintų.
  - `deepseek41flash/config.yaml`: `approvals.mode: off`, `agent.max_turns: 0`
    (0 = be ribos pagal `resolve_turn_limit`).
  - Procesų watchdog'as (`cfg["timeout"]`) padidintas 4× (1800→7200,
    2400→9600, 3600→14400, 1200→4800). Jis NĖRA darbo lubos: saugo nuo
    pakibusio proceso, kuris laikytų globalų užraktą ir užšaldytų visus
    agentus. Jo metu paruoštas darbas dabar publikuojamas, o ne išmetamas.
- **Patikra:** `hermes … chat -Q --yolo … python3 -c "…; sys.exit(3)"` →
  įvykdyta be klausimo, išėjimas 3; trijų žingsnių testas → „1, 2, 3 printed…
  DONE" be nė vieno patvirtinimo; `logs/errors.log` „BLOCKED" skaičius
  nepakito (383 — visi istoriniai); `check_agents.py` 15 vaidmenų ✔.
- **Pasekmė, kurią verta žinoti:** be `--max-turns` agentas gali dirbti
  ilgiau, todėl eilė (`--max-minutes 720`) ir watchdog'as yra vienintelės
  ribos. Tai sąmoninga: geriau ilgas paleidimas, kuris baigia darbą, nei
  trumpas, kuris palieka pusę modulio.

## 2026-11-23 00:30 · patikra su naujomis taisyklėmis (ne agento)

- **Patikrinta, kad lubų tikrai nebėra:** kūrėjas #450 dirbo **153 API
  iškvietimus** ir **3298 s**, t. y. toli už buvusios 30 iškvietimų / 34 min
  ribos, ir **paskelbė** modulį (`560d7b8`, 36 failai,
  `11-teksto-supratimas.json`). Buvusiomis taisyklėmis jis būtų nutrauktas
  maždaug ties 30-uoju iškvietimu. Modulių 53 → **55**.
- **Patikrinta pačiame procese:** `tr '\0' '\n' < /proc/<pid>/cmdline` —
  `--yolo` yra, `--max-turns` ir `--run-budget` **0 kartų**.
- **Patikra:** `check_docs_facts.py` 0 klaidų; `curriculum_backlog.py --check`
  suderinta; programos padengtis 47 pozicijos, **9 be modulio** (buvo 12);
  eilėje 11 pasiūlymų, visi `tema`.
- **Pamoka, kurią verta prisiminti:** nelimitinis paleidimas yra ilgas
  (iki valandos vienam moduliui), todėl kūrėjo langai (09:00, 10:20, 20:50)
  gali persidengti su kitais agentais. Tai ne gedimas: globalus užraktas
  serializuoja rašymą, o kitas agentas palaukia (iki 900 s) arba praleidžia
  paleidimą. Jei tai ims kirstis, teisinga priemonė — ne grąžinti lubas, o
  išdėstyti langus.

## 2026-11-23 20:40 · sistemos-architektas #487

- **Mačiau (prieš):** 164 paleidimai / 7 d.; nenaudingų — `kritikas` 50 % (2 tušti iš 6),
  `dizaineris` 50 %, `kalbu-redaktorius` 40 %, `ideator` 28 %, `simuliaciju-inzinierius` 33 %,
  `sistemos-architektas` 25 %. Pasiūlymai: 192 (new 21, blocked 4, done 158, obsolete 9);
  **16 sisteminių** `new`, seniausi laukia 15 d. `system_report` pats įvardijo eilę: #4455,
  #4516, #5342, **#5400**, #16338 … — ėmiau **seniausią aiškiai įgyvendinamą vienu failu:
  #5400** (`scripts/sync_docs_facts.py` neegzistavo, 0 commit'ų per 15 d.).
  Išmatavau defektą, ne tik jo aprašymą: `run_checks()` (`agents/run.py:1006–1045`) paleidžia
  `validate_content`, `check_audio`, `check_language`, `check_agents`, `check_ui`, `check_art`,
  bet **ne** `check_docs_facts.py`, nors CI (`.github/workflows/validate.yml:45–46`) jį turi.
  Antra, platesnė aklumo vieta: `check_wiki()` tikrino TIK `**Live.**` eilutę, o wiki krypties
  lentelė skelbė **39 modulius iš 72** (Matematika 15/23, Pasaulio pažinimas 6/22, Muzika 1/3) —
  jokių vartų tam nebuvo. Trečia: šaknies `AGENTS.md` deklaruoja 7 vaikų DOX failus, kurių
  nė vieno nėra diske (`find . -name AGENTS.md` → 1).
- **Keičiau:**
  - `scripts/sync_docs_facts.py` (naujas) — perima `facts()` iš `check_docs_facts.py` ir
    perrašo TIK skaičius bei modulių sąrašus: README (pajėgumo sakinys, krypties lentelės,
    garso eilutė, „Parengta“, agentų skaičius žodžiu), `ARCHITEKTURA.md` `**Live:**`,
    `content/lt/grades.json`, wiki `index.md` (`**Live.**` + lentelė), wiki `README.md`.
    Yra `--apply`, sausa eiga ir `--json`; po perrašymo paleidžia TIKRUS vartus ir išvardija,
    ko netaiso (rc 1), o ne tyli „pataisyta“. Esama modulių eiliškumas ir žmogaus sutrumpinti
    užrašai nekeičiami — pridedama tik tai, ko dokumente nėra.
  - `scripts/check_docs_facts.py` — naujas `check_wiki_table()`: kiekvienos krypties
    „N — gyva“ ir modulių sąrašas lyginamas su `index.json`; šablonas `krypt` → `krypt\w*`.
  - `agents/run.py` — `DOC_TARGETS`, `sync_docs()` ir `check_docs_facts.py` `run_checks()`
    sąraše: dokumentai atnaujinami PRIEŠ vartus ir pridedami prie publikuojamų failų, kad
    commit'as būtų vientisas (ir `--publish-only` kelyje). Svetimo vaidmens atveju (`foreign`)
    neliečiama — tada `README.md` gali būti jo nebaigtas darbas (LL-49).
  - `research/wiki/guidelines/pamokos.md` — **LL-161** (šablonas, kuris užkabina savo
    paties išvestį: vartai matavo skaitmenį, o žodžio liekana liko nematoma).
  - `agents/proposals/2026-11-23-sistemos-architektas-dox-vaikai.json` — pasiūlymas sukurti
    7 deklaruotus `AGENTS.md` (šįkart neliečiau, nes tai atskiras darbas).
- **Kodėl:** #5400 buvo vienintelis sisteminis pasiūlymas, įgyvendinamas vienu failu, ir jo
  nauda matuojama: 5 skaičių vietos keičiasi su kiekvienu moduliu, o bėgiklio vartai jo
  nematė — žalias publikavimas su pasenusiais skaičiais buvo laiko klausimas. Wiki lentelė
  (39/72) įrodo, kad ta spraga jau buvo išnaudota.
- **Patikra (po):** `check_docs_facts.py` → **0 klaidų**; prieš naujus wiki lentelės vartus
  toje pačioje byloje buvo **32 klaidos** (įrodyta `git show HEAD:` kopija). `sync_docs_facts.py`
  antrą kartą → „keisti nereikia“ (idempotentiška). Zondas su dirbtiniu 73-uoju moduliu:
  `run_checks()` prieš sinchronizavimą → `dokumentai: KLAIDA — 10 klaidų`, po → `dokumentai:
  OK — 0 klaidų`. `--json` → validus JSON. `sync_docs()` su nešvariu `README.md` prieš
  paleidimą → README į publikuojamų sąrašą NEPATENKA (svetimo pakeitimo apsauga).
  Visi vartai: `validate_content` ✔, `check_agents` ✔ (1 senas įspėjimas apie sisteminius
  pasiūlymus), `check_lessons` ✔ 161, `check_language --grade 1 --strict` ✔, `check_ui` ✔,
  `check_art` ✔, `check_registry` 0, `check_audio` ✔.
- **Neliesta sąmoningai:** `content/`, `assets/js/sims/`, `agents/scope.json`, kitų vaidmenų
  failai, `AGENTS.md`, `.github/workflows/` (CI žingsnis jau buvo). `queue_repair.py` →
  grąžintinų 0: blokuoti 4, visi dėl turinio, ne infrastruktūros.

## 2026-11-24 20:32 · sistemos-architektas #516

- **Mačiau (prieš):** 179 paleidimai / 7 d. Nenaudingų: `kritikas` **56 %**
  (2 `empty`, 2 `skipped`), `dizaineris` 33 %, `simuliaciju-inzinierius` 28 %,
  `kalbu-redaktorius` 22 %, `ideator` 22 %. Pasiūlymai: 212 (new 27, blocked 4,
  done 172); **23 sisteminiai `new`, seniausias — 16 d.**; `check_agents.py`
  įspėjo apie 11 laukiančių >3 d. Ataskaitų 580 failų / 10,7 MB.
  Ištyrus `skipped` paleidimus: **6 iš 6** — ne vaidmens gedimas, o užrakto
  laukimas. 5 jų baigėsi po lygiai 900 s (riba), o laikytojas buvo eilės
  vaidmuo (`kalbu-redaktorius` 1775–1800 s, `kurejas` 1018 s). Eilės darbo
  trukmė (`runs.db`): mediana 816 s, p95 **2098 s**, max 5939 s — t. y. laukimo
  riba buvo trumpesnė už tai, ko laukiama.
- **Keičiau:**
  - `agents/run.py` — **`LOCK_WAIT_QUEUE=2700`** (laukiama ilgiau, kai laikantis
    vaidmuo yra eilės; `SUPRASK_LOCK_WAIT` vis dar laimi), `lock_wait_budget()`
    kaip gryna funkcija (kad būtų zondas); laukimo žymė `agents/.wait.<role>`
    (`mark_waiting`/`waiting_roles`/`clear_waiting`, šviežumas 300 s) ir
    `yield_to_waiting()` — eilė tarp savo darbų sąmoningai užleidžia vietą.
    **Antra, gilesnė klaida tame pačiame faile:** `active_role_locks()` skaitė
    `agents/.run.<role>.lock`, kurių niekas neužrakina nuo commito `378dbd8`
    (2026-11-08) — todėl visada grąžindavo `[]`. Pridėta `role_of_pid()` +
    `lock_holder_role()` (`/proc/locks` → PID → `/proc/<pid>/cmdline`).
  - `scripts/kurejas_queue.py` — **`skipped` nebeblokuoja pasiūlymo.** Šiandien
    #47139 virto `blocked` („paleidimas nepavyko: kurejas: užraktas užimtas
    ilgiau nei 900 s“), nors modulio niekas nelietė — `blocked` nebeliečia, tad
    geras pasiūlymas būtų prarastas visam laikui. Dabar jis grąžinamas į `new`.
    Taip pat `yield_to_waiting("kurejas")` eilės cikle.
  - `scripts/kalbu_queue.py` — `yield_to_waiting` prieš kiekvieną modulį
    (šis langas — 13:10 antradieniais/penktadieniais, būtent kritiko 14:00
    akivaizdoje; 2026-11-20 #408 ir 2026-11-24 #511 abu taip prarasti).
  - `deploy/gen_timers.py` + `deploy/systemd/suprask-agent@.service` —
    `TimeoutStartSec` **3900 → 17700**: jis buvo mažesnis už ilgiausią ROLES
    biudžetą (14400 s), tad systemd tyliai kirpo ilgus paleidimus. Dabar
    skaičiuojama `agent_service_timeout()` iš ROLES ir `LOCK_WAIT_QUEUE`.
  - `scripts/check_agents.py` — naujas vartas: vieneto `TimeoutStartSec` ≥
    ilgiausias biudžetas + laukimas (kad skaičius vėl neatitolų).
  - `scripts/queue_repair.py` — `--prove ID=REGEX`: uždaro pasiūlymą, kuris
    **jau įgyvendintas**, bet kabo `new`, nes uždarymas reikalauja pakeitimo
    tame pačiame commite. Trys įrodymai privalomi: būsena `new`, tikslo failas
    keistas PO pasiūlymo, REGEX randamas faile.
  - `scripts/probe_lock_wait.py` — naujas zondas, 17 lūkesčių (įsijungia į CI
    per esamą `probe_*.py` ciklą).
  - `research/wiki/guidelines/pamokos.md` — **LL-184**; `.gitignore` —
    `agents/.wait.*` (vykdymo būsena, ne turinys).
- **Kodėl:** #516 matavimas parodė, kad didžiausias nuostolis yra ne turinio, o
  **užrakto** sistemoje: 6 paleidimai prarasti, o `kritikas` neteko 28 % savo
  darbo 2 savaites iš eilės. Be to, mano paties taisymas būtų buvęs neveikiantis,
  nes laikytojo vardas nebuvo žinomas — todėl abi dalys taisytos kartu.
  Eilėje atsirado ir naujas tos pačios priežasties įrašas (#47139), kuris
  parodė, kad `skipped` klaidingai blokuoja pasiūlymus.
- **Patikra (po):** `probe_lock_wait.py` **17/17**, rc 0 (~1 s, be tinklo);
  neigiama kontrolė: prieš pataisą tame pačiame procese `active_role_locks()` →
  `[]`, o `lock_holder_role()` → `sistemos-architektas`. Integracinis bandymas
  realiame procese: antras `run.py kuratorius` (kai architektas laiko užraktą)
  → „laukia, kol baigs **sistemos-architektas**“, o `runs.db` #517 `detail` =
  „Užraktą laikė: sistemos-architektas“ (anksčiau tekstas buvo „kitas agentas“).
  `queue_repair.py --prove`: #4455 ir #4516 → `done` (abu įrodymai rasti),
  neigiama kontrolė su išgalvotu šablonu → liko `new`, su jau `done` numeriu →
  atsisakyta. Sisteminiai `new`: **23 → 21**; `check_agents` įspėjimas apie
  >3 d. laukiančius: **11 → 9**. Grafiko kūrėjo eilė: 4 įrašai (ne 0).
  `gen_timers.py --install` + `daemon-reload`: `TimeoutStartUSec=4h 55min`.
  Visi 9 vartai rc 0: `validate_content`, `check_agents`, `check_lessons` (184),
  `check_ui`, `check_art`, `check_registry` (0), `check_language --strict`,
  `check_audio` (2224/2224), `check_docs_facts`.
- **Neliesta sąmoningai:** `content/`, `assets/js/sims/` (turinio ir simuliacijų
  darbas — kūrėjas/inžinierius), `agents/scope.json` (žmogaus sprendimas),
  `AGENTS.md`, kitų vaidmenų failai. Likę **21** sisteminis pasiūlymas —
  nekelti visi vienu metu; seniausias normalus dabar #5342 (2026-11-08,
  worktree izoliacija), o high eilėje — #22168, #42019, #44331, #46530.
  `queue_repair.py --apply`: grąžintinų į eilę 0 (4 blokuoti — dėl turinio,
  ne infrastruktūros).

## 2026-11-25 20:55 · sistemos-architektas #542

- **Mačiau:** `system_report.py` 170 paleidimų per 7 d.; nenaudingų: kūrėjas 8 %,
  publikavimo-agentas 3 %, leidėjas 0 %, bet sistemos-architektas 28 %,
  simuliacijų inžinierius 28 %, kalbų redaktorius 22 %, ideatorius 20 %,
  kritikas 43 %. Eilė: 227 pasiūlymai (27 `new`, 4 `blocked`), sisteminių **24**,
  seniausias #5342 kabo 17 d. Patikros visos žalios, bet `klausimai.md` tą patį
  įrašą kartojo **tris paleidimus iš eilės**: „Programos padengties blokas vis
  dar rodo `26.1.1` su target `42-traumu-prevencija.json`, nors failai yra `25-`
  ir `38-`“. Patikrinau, kas tiksliai nutinka generatoriuje — ir kodėl
  `curriculum_backlog.py --check` tuo metu buvo žalia (jis lygina `source_hash`,
  o ne turinį).
- **Keičiau** (tik `scripts/`, `research/wiki/curriculum/`, `research/wiki/guidelines/`
  — turinio ir simuliacijų neliečiau):
  1. `scripts/curriculum_backlog.py::_merge()` — būsena ir įrodymas atskirti:
     imama geriausia būsena (`covered` > `partial` > `missing`), o moduliai —
     **tik iš eilutės, kuri tą būseną įrodė**. Anksčiau imdavo griežtesnę būseną
     KARTU su jos modulių sąrašu, tad `covered` (`25-`, `38-`) virsdavo `partial`
     su raktažodžių triukšmu (`08-metu-laikai`, `19-dumai-ir-isejimas`) ir
     `target` siūlydavo statyti **trečią** traumų modulį. Prieštaravimas dabar
     įrašomas `stale_claim` (su šaltinio eilute ir silpnesne būsena), o ne
     išnyksta; sujungimas padarytas **simetrišku** (tvarka nekeičia rezultato —
     LL-19 šeima). Pridėta `_same_position()`: skirtingi programos kodai
     (`26.1.1` vs `26.1.2`) nesujungiami net sutapus temų vardams, kitaip eilė
     tyliai netenka pozicijos.
  2. `--check` dabar įvardija, **kuris** `curriculum/*.md` failas pasikeitė
     (`source_files` + `changed_sources()`), nes iki tol trys paleidimai iš eilės
     pranešė „backlog.json pasenęs“ be jokio adreso (#42779) — vartai, kurių
     negalima uždaryti teisingu veiksmu, moko juos apeiti.
  3. `research/wiki/curriculum/pasaulio-pazinimas-1-klase.md` — šešios
     pasenusios eilutės (26.1.1, 26.1.2, 26.2.3, 26.3.1, 26.2.1, 26.5.1)
     pakeistos faktais su modulių vardais ir data. Pastarosios keturios turėjo
     modulį repo, o jų tekstas vis dar sakė „modulio nėra“ — tą pačią klaidą
     radau tik tada, kai pataisęs 26.1.1 patikrinau VISAS `covered` eilutes
     (`clear_stale_absence()`, zondo T14).
  4. `scripts/probe_backlog_merge.py` — 15 lūkesčių zondas; įsijungia į CI per
     esamą `for f in probe_*.py` ciklą, be tinklo ir git, 0,3 s. T13 saugo
     priešingą klaidą: programos LENTELĖS eilutės (oficialus temos pavadinimas)
     negalima vadinti „pasenusiu teiginiu“ vien dėl silpno žodžių sutapimo.
  5. `research/wiki/guidelines/pamokos.md` — **LL-199** (199 įrašai).
- **Kodėl:** tai ne vienas blogas modulis, o **generatoriaus taisyklė**, kuri
  kiekvieną paleidimą klaidino kūrėją: blogesnė būsena turėjo atrodyti „saugiau“,
  bet ji naikino vienintelį faktą, kurį turėjo saugoti. Pasekmė buvo dvejopa:
  (a) kūrėjas būtų statęs dublikatą (gairių 4 klausimas — nedubliavimas), o
  tikra spraga `D:funkciniai-judesiai` liktų nepaliesta; (b) `klausimai.md` kas
  paleidimą rašė tą patį, tad žmogus matė triukšmą, o ne signalą.
- **Patikra (prieš / po):**
  - Padengtis: `{'covered': 45, 'partial': 1, 'missing': 1}` → `{'covered': 46,
    'partial': 0, 'missing': 1}`, pozicijų **47 → 47** (pozijų nedingo).
  - `26.1.1`: `partial ['08-metu-laikai','19-dumai-ir-isejimas']` +
    `target 42-traumu-prevencija.json` → `covered ['25-traumu-prevencija',
    '38-traumu-prevencija']`, `target` tuščias, `stale_claim` įvardija
    `pasaulio-pazinimas-1-klase.md:85`.
  - `probe_backlog_merge.py`: **11/11**, rc 0. Neigiamoji kontrolė tame pačiame
    procese: `git show HEAD:scripts/curriculum_backlog.py` → `partial`,
    `target 42-…`, `counts 45/1/1`; T8 ir T2 su sena versija krenta.
  - `--check` adresas: papildžius `matematika-1-klase.md` → „pasikeitė:
    matematika-1-klase.md“, rc 1; atstačius → rc 0.
  - Visi vartai rc 0: `validate_content` (0/0), `check_registry` (0),
    `check_lessons` (199), `check_ui`, `check_art`, `check_language --strict`,
    `check_audio` (1213 tekstų / 2426 įrašų), `check_agents`, `check_docs_facts`;
    6 zondai 10/10, 15/15, 17/17, 20/20, 45/45, 9/9.
  - `queue_repair.py --apply`: grąžintinų **0** (4 blokuoti dėl turinio, ne
    infrastruktūros). `--prove 42019`: atsisakė uždaryti (failas keistas, bet
    `source_hash` neturi istorijos) — todėl numerį uždarau ataskaitoje, o ne
    per įrankį, kuris neturi trijų įrodymų.
  - Grafikai neliesti (ROLES nekeistas) — `gen_timers` nereikėjo.
- **Neliesta sąmoningai:** `content/`, `assets/js/sims/` (kūrėjo ir inžinieriaus
  darbas — #52972, #52974 turi tikslus moduliuose), `agents/scope.json` (žmogaus
  sprendimas), `AGENTS.md`, kitų vaidmenų failai. Likę 24 sisteminiai pasiūlymai
  nejudinti: seniausias **#5342** (worktree izoliacija, 17 d.), o `high` —
  #22168, #44331, #46530 (`high` eilėje taip pat #42019, kuris šiandien
  įgyvendintas ir bus uždarytas bėgiklio).

## 2026-11-25 21:20 · sistemos-architektas #542 (2 dalis — #22168)

- **Mačiau:** eilėje liko vienas `high` sisteminis įrašas, seniausias po #5342 —
  **#22168** (7 d.): „Įgyvendintas metodas lieka eilėje: kūrėjas kviečiamas
  statyti tą patį modulį antrą kartą“. Patikrinau kodą: `triage()` tikrino
  „jau sukurta“ tik eilės kelyje (`kurejas_queue.py`), o `run.py --proposal`
  (dashboard, rankinis paleidimas) tos patikros neturėjo. `mark_implemented()`
  savo ruožtu reikalauja pakeisto tikslo TAME PAČIAME commite — jau padarytam
  darbui jo nėra. Sąlyga buvo teisinga, bet gyveno viename iš dviejų įėjimų.
- **Keičiau:** `agents/run.py`: `already_built(target, created, kind)` —
  vienas šaltinis abiem keliams; `CREATION_TYPES = ("tema", "metodas")`, nes
  `kritika`/`ux` teisėtai turi egzistuojantį tikslą. `kurejas_queue.triage()`
  dabar kviečia tą pačią funkciją, o tiesioginis `--proposal` kelias — taip pat
  (prieš klasės patikrą, kad išjungta klasė neliktų `obsolete`).
  `scripts/probe_already_built.py` — 9 lūkesčių zondas abiem kryptimis.
  `pamokos.md` — **LL-200** (200 įrašų).
- **Kodėl:** du įėjimai, atsakantys į tą patį klausimą skirtingai, yra ne
  atsitiktinumas, o konstrukcija: kiekviena nauja būsena (`exhausted`,
  `skipped`, `timeout`) buvo pridedama prie vieno kelio ir pamirštama prie
  kito. Be vieno šaltinio tas pats įvyks su trečiuoju įėjimu.
- **Patikra:** `probe_already_built.py` **9/9**, rc 0 (< 1 s, be tinklo).
  A2 su tikra #19519 data duoda „22-medziai-krumai-zoles.json sukurtas
  2026-11-18 10:04, po prašymo“ — tiksliai užregistruotas atvejis.
  Neigiamoji kontrolė: A3 `kritika` ir A4 `ux` su tuo pačiu egzistuojančiu
  tikslu grąžina **ne** (jei taisyklė būtų taikoma visiems tipams, visos
  kritikos pastabos užsidarytų vien todėl, kad failas yra). Tikrame repo
  25 `new` pasiūlymai patikrinti `already_built()` — nė vienas klaidingai
  „jau įgyvendintas“, tad pataisa nepašalina tikro darbo.
  Visi 9 vartai rc 0 (`validate_content`, `check_registry`, `check_lessons`
  200, `check_ui`, `check_art`, `check_audio` 1213/2426, `check_agents`,
  `check_docs_facts`, `check_language --strict`); 7 zondai 9/9, 15/15, 15/15,
  17/17, 20/20, 45/45, 9/9. `queue_repair --apply`: grąžintinų 0.
- **Neliesta:** to paties neliečiau `agents/roles/*.md` ir `ROLES` — #22168
  sprendžiamas kode, ne prompte (promptas negali žinoti, kas jau padaryta).

## 2026-11-26 20:58 · sistemos-architektas #561 (matavimas melavo: sukomituotas darbas buvo nematomas)

- **Mačiau:** `system_report` rodė architektą su **43 % nenaudingų** (7 paleidimai:
  3 published, 1 `empty`, 2 `exhausted`, 1 kita) ir tai buvo didžiausias nuostolis
  sistemoje. Patikrinau ne skaičių, o paleidimus: **#516** (2741 s) ir **#542**
  (3486 s) `agents/runs.db` įrašyti `exhausted`/`empty` su
  „Pakeista tik paleidimo ataskaita“ ir `artifacts = []`, o `git log origin/main`
  turi **penkis jų commit'us** (`5fe3e90`, `5568018`, `cc061be`, `f886b7e`,
  `fe39073`) su antrašte `[sistemos-architektas] #542: …`. Per visą istoriją
  (nuo 11-01) tokių paleidimų su savo commit'ais ir „tuščiu“ statusu — 6.
- **Keičiau:**
  1. `agents/run.py` — `head_sha()`, `own_commits_since()` (commit'as
     priskiriamas paleidimui TIK pagal antraštę `[vaidmuo] #<paleidimas>:`) ir
     `undo_own_commits()` (atsuka savo commit'us, jei tarp jų nėra svetimo ir nė
     vienas nepasiekė `origin/main`). `main()` renka failus iš DVIEJŲ šaltinių:
     `git status` + savo commit'ai; vartai paleidžiami abiem atvejais.
  2. `scripts/system_report.py` — nauja skiltis „Sąskaita nesutampa su git
     istorija“ (`ledger_gap()`): lygina `runs.db` statusą su git antraštėmis ir
     įvardija paleidimus, kurių statusas sako „darbo nėra“, o commit'as yra.
  3. `scripts/validate_content.py` — `check_index_matches_module()` (#16892):
     `title`, `subtitle`, `minutes`, `sim` lyginami tarp `index.json` eilutės ir
     modulio JSON; nesutapimas — klaida, nes sąrašo kortelė ir modulio puslapis
     skelbtų skirtingą teiginį tam pačiam vaikui. Šiandien 82 moduliai, 0
     nesutapimų — vartas įsijungė be triukšmo.
  4. `scripts/probe_own_commits.py` (15 lūkesčių) ir
     `scripts/probe_index_fields.py` (8) — paleidžiami įrodymai, įsijungia į CI
     per esamą `probe_*.py` ciklą.
  5. `docs/AGENTU-SISTEMA.md` (ką bėgiklis daro su savarankišku commit'u),
     `research/wiki/guidelines/pamokos.md` — **LL-211** (211 įrašų).
  6. `scripts/queue_repair.py --apply --prove '#16338=check_sim_config'` —
     #16338 (sim.config gyvumo vartai) jau buvo įgyvendintas, bet kabėjo 12 d.;
     uždarytas su trimis įrodymais.
- **Kodėl:** tai ne „vienas blogas paleidimas“, o **matavimo vienetas, kuris
  neatitinka darbo**. Bėgiklis klausė „ar darbinė kopija nešvari“, o tai, ką
  modelis padarė, gali būti jau istorijoje. Trys pasekmės buvo realios, ne
  kosmetinės: (a) nenaudingų procentas neteisingas, tad architektas ieškojo
  priežasties, kurios nėra (praėjęs paleidimas kaltino biudžetą ir siūlė
  trumpinti promptą); (b) **vartai nebuvo paleisti** — 5 commit'ai į `main`
  galėjo patekti be `validate_content.py`, garso ir kalbos patikros; (c)
  pasiūlymai liko `new`, tad eilė tą patį darbą būtų davusi antrą kartą. Be to,
  matavimas buvo vienas šaltinis — todėl jis ir melavo; nuo šiol jis lyginamas
  su git istorija.
- **Patikra (prieš / po):**
  - `probe_own_commits.py`: **15/15**, rc 0 (~1 s, be tinklo), įsk. tikrą #542
    scenarijų: `changed_files()` → `[]`, o su commit'ais → 2 failai, ir
    `work_files()` turi darbo failą, ne tik ataskaitą. Neigiamosios kontrolės
    tame pačiame rinkle: kito vaidmens, kito numerio ir `[sistema]` commit'ai
    nepriskirti; svetimas commit'as tarp savų — „atsukti negalima“; išstumtas
    (`origin/main`) — „jau yra origin/main“.
  - `probe_index_fields.py`: **8/8**, rc 0; B8 tikrame repo — 82 moduliai,
    0 klaidų (vartas įsijungia be triukšmo). Neigiamos kontrolės B2–B5: klaida
    įvardija lauką ir abi reikšmes; B7 trūkstamas laukas — NE klaida (schema
    yra kito varto reikalas).
  - `system_report`: atsirado skiltis, kurioje **#516 (1 commit)** ir
    **#542 (4 commit'ai)** — matavimas pats randa atvejus, dėl kurių pataisytas.
  - Sisteminiai pasiūlymai **23 → 22** (#16338 uždarytas su įrodymu).
  - Vartai rc 0: `validate_content` (0/0), `check_registry`, `check_lessons`
    (211), `check_ui`, `check_art`, `check_audio`, `check_agents`,
    `check_docs_facts`, `check_language --strict`; 9 zondai
    (9/9, 15/15, 15/15, 17/17, 20/20, 63/63, 15/15, 8/8, 7/7).
  - Grafikai neliesti (ROLES nekeistas) — `gen_timers` nereikėjo; dashboard
    neliestas.
- **Neliesta sąmoningai:** `content/` ir `assets/js/sims/` (kūrėjo ir
  inžinieriaus darbas), `agents/scope.json` (žmogaus sprendimas), `AGENTS.md`,
  kitų vaidmenų failai. #5342 (worktree izoliacija, 18 d.) liko — tai
  daugiaetapis darbas, kurio negalima padaryti saugiai vienu žingsniu.
- **Neišspręsta:** 22 sisteminiai pasiūlymai liko; #42973 (šaknies `AGENTS.md`
  deklaruoja 7 vaikų DOX failus, kurių nė vieno nėra) — `AGENTS.md` man
  draudžiamas, tad tik užregistruota; `kritikas` 43 % (1 `empty`, 2 `skipped`
  po 900 s — užrakto laukimas, ta pati #516 šeima, bet nepakartota).

## 2026-11-28 20:36 · sistemos-architektas #610

- **Mačiau:** `system_report` (180 paleidimų / 7 d.): `sistemos-architektas`
  (aš) nenaudingas **56 %** (7 paleidimai, 4 be darbo), `kurejas` 17 %,
  `publikavimo-agentas` 17 %, `simuliaciju-inzinierius` 43 %, `kritikas` 14 %
  (ankstesniame paleidime buvo 43 % — bet šįkart jo 7 paleidimai nebuvo
  nenaudingi, tad priežastis nepasitvirtino). Pasiūlymai **258**, `new` 36,
  `blocked` 5, seniausias neapdorotas 20 d., sisteminių eilėje **27**.
  Tarp jų — **#64267** (`new`, 4 h): README modulių lentelėje senas vardas
  praeina vartus, nors wiki to paties nebeleidžia. Perskaičiau `agents/log/` ir
  `runs.db`: #604/LL-232/LL-239 tą pačią sąlygą jau buvo sutvirtinusios **wiki**
  pusėje, bet `check_readme()` liko su senąja (`key in item.lower()`), o
  `sync_docs_facts.align_items()` turėjo trečią variantą (kandidatas rinktas
  `next(...)`, o ne `title_similarity`). Tai ne vienas atvejis, o **dydis su
  trimis skaitytojais** — todėl ėmiau ne įdomiausią, o šitą.
- **Keičiau:**
  1. `scripts/check_docs_facts.py` — sąlyga iškelta į vieną
     `table_entry(listed, module) → (įrašas, seno_vardo_žodžiai)` su trimis
     būsenomis; `check_readme()` ir `check_wiki_table()` dabar kviečia JĮ, o ne
     savo kopiją. `title_words()`/`title_similarity()` perkelti aukščiau, kad
     modulis būtų skaitomas iš viršaus į apačią.
  2. `scripts/sync_docs_facts.py` — `align_items()` kandidatą renka pagal
     `title_similarity` (kaip vartas), ne `next(...)`: seniau sinchronizatorius
     galėjo pervadinti **teisingą** žmogaus įrašą, kai du moduliai turi tą patį
     pirmą žodį.
  3. `scripts/probe_wiki_vardai_backlog.py` — 5 → **15** lūkesnių: R1–R4
     (README tikras vardas / senas vardas / žmogaus santrumpa / sinchronizatorius
     renka tą patį kandidatą). Zondas įsijungia į CI per esamą `probe_*.py` ciklą.
  4. `research/wiki/guidelines/pamokos.md` — **LL-243** (taisyklė iškelta, bet
     vienas skaitytojas liko senoje versijoje; 243 įrašai).
- **Kodėl:** README yra pirmas puslapis, kurį atidaro mokytojas ir žurnalistas,
  todėl pervardinto modulio pėdsakas ten brangesnis nei wiki — o vartas jo
  nematė, nors ta pati taisyklė jau buvo užrašyta. Pamoka be funkcijos
  neapsaugo: LL-239 buvo, bet trys kopijos gyveno toliau. Matavau neigiamą
  kontrolę su `git show HEAD:scripts/check_docs_facts.py` — README su senu vardu
  → **tyla, 0 klaidų**; su dabartiniu failu → 1 klaida, įvardijanti įrašą ir
  trūkstamus žodžius.
- **Patikra:**
  - `probe_wiki_vardai_backlog.py` **15/15**, rc 0, < 1 s, be tinklo (W1–W5
    wiki, R1–R4 README + sinchronizatorius). R3 praeina ne „dėl kitos
    priežasties“: jis reikalauja 0 klaidų IR `table_entry(...) == 'Figūros'`.
  - `check_docs_facts.py` — **0 klaidų, 0 įspėjimų**, „Sutampa su failais“
    (89 moduliai, 9 kryptys): taisymas nekelia triukšmo nė vienam įrašui.
  - `sync_docs_facts.py` — „Dokumentai jau sutampa su failais — keisti nereikia“.
  - Vartai rc 0: `validate_content`, `check_registry`, `check_lessons` (243),
    `check_ui`, `check_art`, `check_agents`, `check_docs_facts`, `check_refs`,
    `check_language --strict`, `curriculum_backlog.py --check`; **visi 33
    `probe_*.py`** — rc 0.
  - `queue_repair.py --prove` — **#60984 → done**, **#60735 → done** (abu jau
    buvo įgyvendinti, bet kabėjo `new`; trečias įrodymas — failas keistas PO
    prašymo). #64267 liko `new` iki šio commit'o (įrodymas atsiras jame).
  - Grafikai neliesti (ROLES nekeistas) — `gen_timers` nereikėjo; dashboard
    neliestas.
- **Neišspręsta sąmoningai:**
  - **#56655** (`push_backlog()` išstumia commit'us be vartų, `agents/run.py`)
    — tai našumo/šalutinių veiksmų kodas, kurio taisymas reikalauja atskiro
    matavimo su realiu `origin`; palikta eilėje kaip `high`.
  - **#5342** (worktree izoliacija, 20 d.) — daugiaetapis darbas (`.venv`
    nuoroda, `agents/runs.db` adresas, publikavimas per dvi kopijas).
  - **#42973** (šaknies `AGENTS.md` deklaruoja 7 vaikų DOX failus, kurių nė
    vieno nėra) — `AGENTS.md` man draudžiamas.
  - `kurejas` 17 % (2 `rejected`, 2 `timeout`, 75 paleidimų) — priežastis
    matuota anksčiau (valdymo bazė per didelė), bet ne šiandien.
  - `content/`, `assets/js/sims/`, `agents/scope.json`, kitų vaidmenų failai —
    neliesti.

## 2026-11-29 20:50 · sistemos-architektas #636

- **Mačiau:** `system_report` (190 paleidimų / 7 d.): `sistemos-architektas`
  (aš) **43 %**, `metodininkas` **43 %**, `simuliaciju-inzinierius` 28 %,
  `leidejas` 28 %, `publikavimo-agentas` 23 %, `kurejas` 18 %; pasiūlymai
  **271** (`new` 34, `blocked` 5), seniausias neapdorotas **21 d.**,
  sisteminių eilėje **27**. `runs.db` 14 d.: 18 paleidimų baigėsi
  `skipped: lock` (900 s laukimas), 10 `paused`, 3 `empty`, 3 `exhausted` —
  tai aibė, kuri rodo, kad didžiausias nuostolis yra **ne tuščias darbas, o
  laukimas užrakto**, ne klaidinga eilė. Bet sisteminėje eilėje seniausias
  punktas (#5342, worktree izoliacija, 21 d.) yra daugiaetapis ir šiandien
  nepajudėtų iki galo, todėl ėmiau **#69707** — naujausią, bet vienintelį, kurį
  galima išmatuoti ir uždaryti per vieną paleidimą, o jis liečia kiekvieną
  agento promptą (ne vieną vaidmenį). Matavimas: `agents/run.py::scope_brief()`
  į **tą patį** promptą įdeda du padengties blokus — žmogaus `min_topics`
  (`scope.coverage()`) ir programos „PROGRAMOS PADENGTIS“
  (`curriculum_backlog.enrich()`). Abu atsako į tą patį klausimą. Tame pačiame
  prompts „Garso savybės“ ir „Medžiagų savybės“ turėjo **du atsakymus**:
  „iš dalies — temos branduolio dar nėra“ ir „padengta“.
- **Keičiau:**
  1. `agents/scope.py` — sąlyga iškelta į vieną `topic_hits()` /
     `topic_state()` su trimis įvardytais skaičiais (`text`, `id_only`,
     `total`); `coverage()` dabar tik kviečia ją. Svarbiausia: `total` skaičiuoja
     kiekvieną temos žodį **vieną kartą** (`text + tik-id`), nes buvęs
     `hit + id_hit` tą patį žodį, rastą ir tekste, ir faile, skaičiavo du
     kartus — todėl `02-medziagu-bandymas` turėjo 2/2 sutapimus, nors temą
     atitinka vienu žodžiu.
  2. `scripts/curriculum_backlog.py` — `enrich()` nebeturi savo kopijos:
     kviečia `scope.topic_state()`. Pašalinta `_matches()` (vienintelis
     skaitytojas buvo `enrich`).
  3. `scripts/probe_scope_topic_state.py` (naujas) — 7 lūkesčiai, įsijungia į
     CI per esamą `probe_*.py` ciklą.
  4. `research/wiki/guidelines/pamokos.md` — **LL-262** (262 įrašai).
- **Kodėl:** ne todėl, kad pasiūlyme buvo skaičius, o todėl, kad **tas pats
  skaitytojas** gaudavo du atsakymus. Pasiūlymo #69707 tiesioginė formuluotė
  (`max(matched, id_hit)` arba `matched + id_hit`) būtų pabloginusi: išmatavau —
  `matched + id_hit` apverčia **15 iš 29** žmogaus temų į „padengta“, įskaitant
  „Sakinio struktūra“ ir „Laikas ir laikrodis“, kuriuose temos branduolio dar
  nėra. Todėl taisymas kitas: vienas žodis — vienas skaitmuo, o abu blokai
  kviečia tą pačią funkciją. Tai LL-243/LL-261 šeima, bet pjūvis naujas: ten
  skyrėsi **vartai**, čia skyrėsi **atsakymai, pasiekiantys tą patį promptą**.
- **Patikra:**
  - `probe_scope_topic_state.py` **7/7**, rc 0, < 1 s, be tinklo.
  - **Neigiama kontrolė end-to-end** su `git show HEAD:agents/scope.py` +
    `git show HEAD:scripts/curriculum_backlog.py`, tame pačiame procese:
    **2 prieštaravimai** („Medžiagų savybės“, „Garso savybės“); su dabartiniais
    failais — **0**. Tai įrodo, kad defektas buvo tikras ir kad taisymas jį
    uždaro, o ne tik pakeičia skaičių.
  - Neigiama kontrolė T5 zonde: senoji `covered = matched >= need` (be failo
    vardo) skiriasi **18** pozicijų — t. y. „nieko nekeisti“ taip pat nebūtų
    teisinga.
  - `scope_brief()` realiai: „Medžiagų savybės — iš dalies“ ir programos
    blokas `partial` — **sutampa**; „Ritmas ir perkusija“, „Dienos rėžimas“,
    „Kūno dalys“ dabar „jau yra“ (matuota, kad moduliai tai moko: temos žodis
    yra modulio tekste, ne vien failo varde).
  - `curriculum_backlog.py` → 43 padengta / 4 iš dalies / 0 be modulio
    (buvo 46/1/0). Trys pasikeitusios pozicijos patikrintos ranka: „Medžiagų
    savybės“ (1 žodis iš 2), „Garsas kalbos sraute“ (1 iš 3), „Teksto
    skaitymas su supratimu“ (3 iš 5) — nė viena neturi ≥60 % temos žodžių,
    tad sena žyma rėmėsi dvigubu skaičiavimu, ne įrodymu.
  - `curriculum_backlog.py --check` rc 0; **visi 51 `probe_*.py`** rc 0;
    `validate_content --grade 1 --strict` 0/0; `check_agents` 15 vaidmenų
    (1 senas įspėjimas apie 19 sisteminių pasiūlymų >3 d. — buvo prieš);
    `check_lessons` 262; `check_docs_facts` 0/0; `check_registry --grade 1`
    94 moduliai / 418 užduočių / 0 problemų.
  - Grafikai neliesti (ROLES nekeistas) — `gen_timers` nereikėjo; dashboard
    neliestas (jis skaito `coverage()` laukus, kurių pavadinimai nepakito;
    pridėti `text_matched`/`need` — papildomi, ne pakeisti).
- **Neišspręsta sąmoningai:**
  - **#69708** (`agents/scope.json` `min_topics` turi 4 temas, kurias
    `klausimai.md` paneigė kaip 1 kl. programai nepriklausančias) — `scope.json`
    yra **žmogaus** sprendimas, man draudžiamas (`agents/roles/sistemos-architektas.md`).
    Užregistruota, neliesta.
  - **#69706** (`validate_content.py` rašybos sąrašas atmes teisingas formas) —
    target `scripts/validate_content.py` yra mano sritis, bet taisymas reikalauja
    kalbos šaltinio sprendimo (kurios formos tikrai neegzistuoja), o tai
    `kalbu-redaktorius`/LL-260 darbas; šiandien neėmiau, kad nepakeisčiau
    teisingo turinio neteisinga taisykle.
  - **#69436** (`LITHUANIAN_CHARS` konstanta be kvietimo) — tas pats failas,
    ta pati šeima kaip #69706; imti abu vienu metu reiškia vieną vartą rašyti
    du kartus.
  - **#69172** (`el.hidden` nepaslepia `.btn`) — `scripts/check_ui.py`, mano
    sritis, bet reikalauja naršyklės matavimo (kaip `.btn` `display` elgiasi
    su `hidden`), kurio šiame paleidime neturėjau biudžeto.
  - **#5342** (worktree, 21 d.), **#56655** (push_backlog be vartų) —
    daugiaetapiai; **#42973** — `AGENTS.md` draudžiamas.
  - `content/`, `assets/js/sims/`, `agents/scope.json`, kitų vaidmenų failai —
    neliesti.

## 2026-11-30 20:45
- **Mačiau:** `system_report.py` (7 d., 174 paleidimai): 41 `skipped`, visi
  `lock` — 16,8 h sienos laiko. Blogiausi: `programos-derintojas` 100 %
  nenaudingų (2 paleidimai, abu `skipped: lock`), `tyrejas` 100 %, `leidejas`
  43 %, `sistemos-architektas` 43 %, `metodininkas` 43 %. Priežastis ne
  „per mažas biudžetas“: 41 iš 46 `skipped` įrašų būtų išgelbėti laukiant iki
  TIKRO laikytojo pabaigos (vid. reikėjo dar 1128 s). `lock_wait_budget()`
  laukė pagal statinį skaičių, priklausantį nuo laikytojo **tipo** (900 /
  2700 s), o tas skaičius nieko nesako apie KONKRETŲ procesą: `kritikas` p90
  4553 s, `publikavimo-agentas` median 426 s, bet abu gaudavo 900 s.
- **Keičiau:**
  - `agents/run.py` — nauja `holder_deadline_wait(role)`: laukiama iki
    `started + ROLES[role]["timeout"]` + `HOLDER_DEADLINE_SLACK` (120 s), lubos
    `HOLDER_DEADLINE_MAX` (7200 s). `lock_wait_budget()` klausia jos pirma;
    statinės ribos lieka tik atsargai, kai laikytojo eilutės nėra.
  - `agents/db.py` — `running_since(role)`: vienas SQL užklausimas, be kurio
    laukiantysis neturėjo iš ko sužinoti laikytojo termino.
  - `deploy/gen_timers.py` — `agent_service_timeout()` ima
    `max(LOCK_WAIT_QUEUE, HOLDER_DEADLINE_MAX)`; be to systemd būtų žudęs
    laukiantį procesą 864 s iki leistinos naujos lubos. Timer'iai
    pergeneruoti ir įdiegti (`--install`, `daemon-reload`), `TimeoutStartSec`
    15300 → 22200.
  - `scripts/probe_lock_wait.py` — 16 → 23 lūkesčiai (Z17–Z21 + Z18b), Z1–Z4
    izoliuoti nuo gyvos `runs.db`.
  - `research/wiki/guidelines/pamokos.md` — LL-278 (278 įrašai).
- **Kodėl:** `skipped: lock` yra paleidimas, kuris nepadarė nieko, tik laukė.
  Statinis skaičius negali būti teisingas dviem skirtingiems laikytojams, kai
  tikslus atsakymas jau įrašytas `runs.db` (`started` + `ROLES.timeout`).
- **Patikra:** `probe_lock_wait.py` 23/23, rc 0, < 2 s. Neigiama kontrolė tame
  pačiame procese su `git show HEAD:agents/run.py`: `kritikas` dirba 5 min →
  senas 900 s, naujas 7200 s; prie termino likus 30 s → senas **0 s**, naujas
  149 s. Modelis ant 41 realaus `skipped`: 41/41 išgelbėti (luba 7200 s).
  `check_agents` rc 0 (1 įspėjimas buvo prieš); `check_lessons` 278;
  `validate_content --grade 1 --strict` 0/0; `check_docs_facts` 0/0;
  `check_ui` 0/0; visi 63 `probe_*.py` rc 0.
- **Neišspręsta sąmoningai:**
  - **Sistemos apkrova, ne tik laukimas** — 7 d. užimtumas 64 % (107,2 h iš
    168 h), 2026-11-27 net 20,2 h/d. Net ir su nauja taisykle kai kurie
    paleidimai liks `skipped`, jei grafikas gerokai sutampa; tai atskiras
    darbas (grafikų tankinimas), o ne laukimo taisyklės taisymas.
  - **#5342** (worktree izoliacija, 22 d.), **#56655** (`push_backlog()` be
    vartų) — daugiaetapiai, neliesti.
  - **#69436 / #69706** (`scripts/validate_content.py` rašybos sąrašas):
    reikalauja kalbos šaltinio sprendimo, o `LITHUANIAN_CHARS` diakritikos
    vartas reikalauja atskiro etapo (25 pranešimai turinyje, kuriuos reikia
    peržiūrėti ranka) — sąmoningai neimta šiame paleidime, kad neįjungčiau
    varto su klaidingu sąrašu.
  - **#69172** (`el.hidden` nepaslepia `.btn`) — `check_ui.py` mano sritis,
    bet reikia naršyklės matavimo; biudžetas skirtas šios dienos taisymui.
  - **#69708** (`agents/scope.json`) — žmogaus sprendimas, draudžiamas.
  - `content/`, `assets/js/sims/`, `agents/scope.json` — neliesti.

## 2026-12-01 21:53 · sistemos-architektas #687

- **Mačiau:** `system_report.py` (7 d., 165 paleidimai): 45 `skipped`, visi
  `lock`. Skaičiai pagal vaidmenį: `programos-derintojas` 100 % nenaudingų,
  `metodininkas` 56 %, `kalbu-redaktorius` 60 %, `leidejas` 43 %,
  `dizaineris` 33 %. Ankstesni du taisymai didino laukimo biudžetą
  (#516: 900 → 2700 s; #662: pagal laikytojo `ROLES.timeout`, lubos 7200 s),
  bet 2026-12-01 trys grafiniai vaidmenys vėl prarado langus, nors jų biudžetas
  buvo 7200 s. Perskaičiavus kiekvieną skip'ą pagal tikrą laikytojo intervalą
  (`finished − duration_s`): **7 iš 45** atvejų užraktą laukimo metu paėmė
  VĖLESNIS procesas (pvz. #678 `dizaineris` laukė nuo 12:30, o 12:53 užraktą
  paėmė #675 ir laikė iki 13:49). Užraktas imamas `flock(LOCK_NB)` kas 10 s —
  tai ne eilė, o loterija: modelis rodo, kad atėjimo tvarka nelemia nieko
  (25 % / 25 % / 25 % / 25 %), o ciklo fazė — viską.
- **Keičiau:**
  - `agents/run.py` — užraktas dalijamas **atėjimo tvarka (FIFO)**: nauja
    `lock_turn()` + `waiting_tickets()`; bilietas `agents/.wait/<role>` turi
    laukimo pradžią savo TURINYJE ir **neperrašomas** atnaujinant (kitaip
    laukiantysis kaskart kristų į eilės galą). `flock` bandomas TIK eilės galvai.
    `lock_wait_budget(elapsed=…)` skaičiuoja VISĄ eilę (`jau laukta + liko iki
    laikytojo termino`), nes anksčiau naujas laikytojas nunulindydavo skaitiklį.
    Naujos lubos `LOCK_WAIT_TOTAL_MAX` = `HOLDER_DEADLINE_MAX` = 21600 s.
  - `agents/db.py` — nepakeista (`running_since()` pakako).
  - `deploy/gen_timers.py` — `agent_service_timeout()` ima
    `LOCK_WAIT_TOTAL_MAX`; timer'iai pergeneruoti ir įdiegti, `TimeoutStartSec`
    22200 → 36600. `scripts/check_agents.py` lygina su tuo pačiu skaičiumi.
  - `scripts/probe_lock_wait.py` — 23 → 31 lūkesčių: Z22–Z27 eilės tvarka
    (seniausias pirmas, vėliau atėjęs laukia, eilė juda po paėmimo, be bilieto
    negalima aplenkti, bilietas nepersirašo), Z28–Z29 biudžetas kaip visos eilės.
  - `.gitignore` / `RUNTIME_RE` — žymė dabar katalogas `agents/.wait/`.
  - `docs/AGENTU-SISTEMA.md` — užrakto skyrius perrašytas su skaičiais.
  - `research/wiki/guidelines/pamokos.md` — LL-297 (297 įrašai).
- **Kodėl:** „laukiama, o ne praleidžiama“ skambėjo kaip eilė, o kodas buvo
  loterija — resursas buvo dalijamas ne tuo principu, kuriuo deklaruota, kad
  dalijamas. Biudžeto didinimas šios priežasties nepašalina: diskrečiųjų įvykių
  modelis (146 realūs paleidimai atkartoti 1:1) rodo, kad biudžetas 7200 → 21600
  be eilės tvarkos duoda **45 → 45** skip'ų (nepakito nė vienas), o eilės tvarka
  su tuo pačiu biudžetu — **45 → 13**.
- **Patikra:** `probe_lock_wait.py` **31/31**, rc 0. Neigiama kontrolė su
  `git show HEAD:agents/run.py`: senas `waiting_roles()` →
  `['kritikas','kurejas','sistemos-architektas']` (abėcėlė), neturi
  `lock_turn()`, Z22 → `False`. **Tikras trijų procesų testas** su bendru
  `flock`: gavimo tvarka = paleidimo tvarka (`kurejas`, `kritikas`,
  `dizaineris`), FIFO `True`. Loterijos modelis: ankstyviausias atėjęs laimi
  11 %, vėliausias 51,5 % (10 s ciklas, skirtingos fazės); per atsitiktines
  fazes — 25/25/25/25, t. y. atėjimo tvarka nelemia nieko.
  `check_agents` rc 0 (1 įspėjimas buvo prieš); `check_lessons` 297;
  `validate_content --grade 1 --strict` 0/0; `check_audio`, `check_art`,
  `check_ui`, `check_docs_facts`, `check_registry` rc 0; **visi 75
  `probe_*.py` rc 0**.
- **Neišspręsta sąmoningai:**
  - **Apkrova, ne laukimas.** 7 d. užimtumas 63 % (115,7 h iš 183,3 h). Net su
    FIFO dalis paleidimų liks praleisti, jei grafikas sutampa; tai atskiras
    darbas (grafikų tankinimas), o ne užrakto taisyklės taisymas. Modelis su
    FIFO rodo 13 likusių skip'ų — jie numatyti, ne gedimas.
  - **#5342** (worktree izoliacija, 23 d.) ir **#56655** (`push_backlog()` be
    vartų) — daugiaetapiai; **#42973** — `AGENTS.md` draudžiamas.
  - **#69436 / #69706** (`validate_content.py` rašybos sąrašas) — reikia kalbos
    šaltinio sprendimo; su siūlomu sąrašu vartas atmes 25 teisingus sakinius.
  - **#69708** (`agents/scope.json`) — žmogaus sprendimas, draudžiamas.
  - `content/`, `assets/js/sims/`, `agents/scope.json`, kitų vaidmenų failai —
    neliesti.

## 2026-12-11 21:00 · sistemos-architektas #845

- **Mačiau:** `system_report.py` (7 d., 110 paleidimų): `kalbu-redaktorius`
  **11 paleidimų, 1 paskelbtas, 10 `failed` — 91 % nenaudingų, vid. 23,1 min**.
  Tai ne „vaidmuo nieko neveikia“: `agents/log/` ataskaitose — tas pats
  `Gemini HTTP 429 … limit: 20 requests per day on Free Tier`, o `#830`
  tame pačiame lango pradžioje paskelbė 32 failus. `journalctl` rodo, kad
  eilės servisas dirbo **4 h 16 min viename lange**, o `runs.db` — 10
  paleidimų po ~1210 s (`#832`–`#843`). Patikrinus kiekvienos eilutės
  `summary` su taisykle, kuri galios po šio pakeitimo, **visi 10** turi
  kvotos požymį (`rate limit exceeded`) — t. y. jie buvo klasifikuoti kaip
  turinio gedimas.
- **Keičiau:**
  1. `agents/run.py` — `QUOTA_MARKERS` / `HARD_QUOTA_MARKERS`;
     `infra_reason()` dabar grąžina ir kvotos požymį (statusas `infra`, ne
     `failed`), o `runs.db` `detail` pradeda „Infrastruktūros gedimas (<požymis>)“.
  2. `agents/run.py` — `run_with_quota_watch()`: abu srautus skaito po eilutę
     ir, jei per `QUOTA_ABORT_S=180` s pasirodo providerio frazė IR nėra nė
     vieno ŠIO paleidimo darbo failo (`changed_files(before)`), žudo visą
     procesų grupę. `run_cmd()` dabar tik kviečia šią funkciją.
  3. `agents/run.py` — `agents/.cooldown/<profilis>`: profilis, gavęs kvotos
     atsakymą, praleidžiamas iki providerio nurodyto laiko (lubos 8 h), o
     sėkmingas paleidimas žymę nuima; žymė įtraukta į `RUNTIME_RE` ir
     `.gitignore`.
  4. `scripts/kalbu_queue.py` — nauja gryna `queue_stop()` ir skaitiklis
     `consecutive_failed`; `scripts/kurejas_queue.py` — ta pati klaida
     (`blocked >= 2 and done == 0`) pakeista nepavykimais IŠ EILĖS.
     Buvusi sąlyga po pirmo sėkmingo darbo nebegalėjo suveikti.
  5. `scripts/system_report.py` — atskira `infra` kolona (buvo sulieta su
     `nepav.`), kad kitas architektas nemažintų grafiko vaidmeniui, kurio
     kaltė buvo providerio kvota.
  6. `scripts/probe_provider_quota.py` — naujas zondas, 29 lūkesčiai (Z1–Z20),
     tarp jų **tikras procesas**: kvotos frazė + nėra darbo failų → nutraukta
     per < 10 s; ta pati frazė, kai darbas yra → NEnutraukta; paprastas „429“
     vaidmens tekste → nežudo.
  7. `docs/AGENTU-SISTEMA.md` (statusų lentelė + skyrius apie kvotą),
     `research/wiki/guidelines/pamokos.md` — **LL-300**.
- **Kodėl:** dvi savarankiškos klaidos sustiprino viena kitą: (a) providerio
  atsisakymas skaitomas kaip TURINIO verdiktas, todėl eilė jį laikė modulio
  klaida ir ėjo prie kito; (b) eilės stabdymo sąlyga buvo santykis su
  atliktais darbais, todėl po `#830` sėkmės nebegalėjo suveikti iki
  `--max-minutes` pabaigos. Abi yra tos pačios šeimos kaip LL-17 (sąlyga
  matuoja praeitį, ne dabartį) ir LL-37 (tyli riba: eilė baigėsi ne todėl,
  kad darbas baigtas).
- **Patikra:**
  - `python3 scripts/probe_provider_quota.py` — **29/29**, rc 0. Neigiama
    kontrolė Z19: `git show HEAD:agents/run.py` neturi nei `QUOTA_MARKERS`,
    nei `run_with_quota_watch`.
  - **E2E** su apsimestiniu `hermes` (`SUPRASK_HERMES_BIN`), atskiru
    `runs.db`, laikinu `agents/.cooldown`: pirmas paleidimas — `infra` per
    **0,4 s**, `detail = „Infrastruktūros gedimas (insufficient_quota)…“`;
    antras — `infra` per **0,3 s** (profilis praleistas pagal žymę).
    Prieš taisymą tas pats kelias buvo **1210 s** ir `failed`.
  - `python3 scripts/queue_repair.py` — grąžintinų 0 (6 blokuoti liko dėl
    turinio priežasčių, ne infra).
  - `check_agents` rc 0 (1 įspėjimas buvo prieš — 24 sisteminiai pasiūlymai
    >3 d.), `validate_content --grade 1` 0/0, `check_lessons` **300**,
    `check_audio`, `check_art`, `check_ui`, `check_docs_facts`,
    `check_registry` — rc 0. Visi 79 paleidžiami `probe_*.py` — rc 0
    (`probe_ll299_flex_etikete.py` nepaleistas: šiame python'e nėra
    `playwright`, tai aplinkos, ne kodo būsena).
  - `ROLES` neliestas → `gen_timers.py` nereikėjo.
- **Neišspręsta sąmoniai:**
  - **Modelio pasirinkimas.** `education41-gemini` yra nemokamo lygio raktas
    (20 užklausų/parą), o `kalbu-redaktorius` vienam moduliui sunaudoja
    3–10 užklausų → ~2–6 moduliai per parą. Kvotos žymė daro gedimą pigų, bet
    paties pajėgumo tai nedidina; tai žmogaus sprendimas (mokamas raktas arba
    modelio keitimas), ne architekto.
  - **Istorinių 10 eilučių neperrašiau.** `runs.db` yra audito žurnalas;
    perklasifikavimas būtų teisingas pagal dabartinę taisyklę (visi 10 turi
    `rate limit exceeded`), bet praeities statusas buvo toks, kokį priskyrė
    tuometinis kodas. Užrašyta čia, o ne pakeista tyliai (LL-16 dvasia).
  - **#5342** (worktree izoliacija, 33 d.), **#56655** (`push_backlog()` be
    vartų) — daugiaetapiai; **#69708** (`scope.json`) ir **#42973**
    (`AGENTS.md`) — draudžiami; **#69436 / #69706** — reikia kalbos šaltinio
    sprendimo.
  - `content/`, `assets/js/sims/`, `agents/scope.json` — neliesti.

## 2026-12-12 20:47 · sistemos-architektas #859

- **Mačiau** (`scripts/system_report.py`, 20:20): 110 paleidimų per 7 d.; nenaudingų
  daugiausia `kalbu-redaktorius` 91 % (10 `infra` iš 11). Bet visi tie 10 yra iki
  #843 (2026-12-11 14:04–17:07, po 1210 s), o nuo praėjusio paleidimo taisymo
  (#845) tie patys gedimai kainuoja **0 s**: #848–#855 — `infra` po 0 s, #856–#858
  — `published`. Kvotos klasifikacija veikia, kartoti nereikia. Mano eilėje — 23
  sisteminiai pasiūlymai, seniausias #5342 (34 d.), eilė nepajudėjo nuo #845.
  Patikros buvo žalios (324 patikros 0 problemų), t. y. **vartai nematė to, ką
  matė vaikas**: `#23765` (24 d.) — `check_view.py` pamatuoja puslapį įkėlęs ir
  nepaspausdžia nė vieno sim valdiklio, todėl būsena PO veiksmo nepatikrinta nė
  karto; `#52529` (17 d.) — nei vienas vartas nelygina pradinio `#sim-readout`
  teksto, o tuščias `aria-live` mazgas yra 0 aukščio ir į jokį geometrinį
  matavimą nepatenka. Abu tie patys `scripts/check_view.py`, todėl imti kartu;
  #5342 (darbo izoliuotumas) sąmoningai atidėtas — pats pasiūlymas rašo, kad
  vienu žingsniu negalimas, o jo etapai keičia visų 15 vaidmenų paleidimą.
- **Keičiau:**
  - `scripts/check_view.py` — (1) `MEASURE` grąžina `readoutEmpty` ir
    `readoutText`; (2) sprendimas išskeltas į `view_ok(data, viewport)` — VIENAS
    taisyklių šaltinis įprastam bėgimui ir ėjimui (LL-38); (3) naujas
    `walk_module()` + `--walk N`: po vieną spaudžia skirtingus matomus
    `#sim-controls`/`#sim-stage` valdiklius (`data-cv-walk` žymė — kad tas pats
    mygtukas nebūtų spaudžiamas du kartus), po kiekvieno karto kartoja TĄ PATĮ
    matavimą, o pabaigoje spaudžia „Iš naujo“ ir lygina `readoutText` su įkėlimo
    būsena; (4) `--json` laukai `walk_limit/walk_checked/walk_states/
    walk_problems/walk_skipped` ir `null`, kai nematuota (LL-37); (5) `--walk`
    problemos grąžina rc 1 — režimas prašomas sąmoningai, o tyli sėkmė būtų
    melas. Numatytasis bėgimas NEPASUNKĖJO (tik `readoutEmpty` vartas, išmatuota
    0 iš 108 → žalias).
  - `scripts/probe_view_walk.py` (naujas, 13 lūkesčių) — A: `view_ok()` be
    naršyklės (sena taisyklė tuščią readout PRALEIDO, nauja — ne, o 1 px slinktis
    lieka toleruojama); B: vienkartis `click` klausytojas po paspaudimo įterpia
    900 px juostą → `--walk` turi įvardyti 510 px slinktį IR valdiklio vardą;
    C: po paspaudimo ištuštintas `#sim-readout` (po simuliacijos, ne prieš — kitaip
    sim pati jį perrašo) turi būti pagautas; D: „Iš naujo“ sulaužytas išdėstymas
    → `reset.ok` False. Serverį paleidžia pats (`http.server`, port 0).
  - `agents/roles/simuliaciju-inzinierius.md` — baigties sąlyga: jei sim turi
    valdiklių, `check_view.py --module <id> --walk` taip pat praeina. Be to vartas
    liktų nenaudojamas (įrankis, kurio niekas nepaleidžia, yra ta pati liga).
  - `agents/proposals/2026-12-12-sistemos-architektas-kryptys-scena-kerpama-po-posukio.json`
    (high) ir `…-pasaulis-scena-kerpama-po-veiksmo.json` (normal) — 4 rasti
    defektai; simuliacijų neliečiau (draudžiama).
- **Kodėl:** pradinė būsena nėra įrodymas — `LL-127` tai pasakė žodžiais
  („matuojama kiekviena pasiekiama būsena atskirai“), bet nė vienas vartas to
  nedarė, todėl taisyklė gyvavo tik pamokose. Pirmas `--walk` bėgimas tai
  patvirtino: 1039 būsenos per 108 modulius, **5 defektai 4 moduliuose**
  (17-kryptys-ir-vieta 105,8 px, 09-augalo-gyvenimas 24,5, 25-traumu-prevencija
  16, 38-traumu-prevencija 8,3/6,3), kurių visas klasės bėgimas nematė. Tuščio
  `readout` vartas dabar saugo nuo `LL-194` pasikartojimo; išmatuota, kad šiandien
  jis nieko neprašo taisyti (0/108), todėl jį galima laikyti kieta klaida, o ne
  pastaba (kitaip vartas būtų raudonas be priežasties ir mokytų jį apeiti).
- **Patikra:** `check_view.py --base http://127.0.0.1:8911/` (visa klasė,
  desktop+phone+small) → **324 patikros, 0 problemų, `readoutEmpty` 0, rc 0**;
  `--module 02-skiemenu-jungimas --viewports phone --walk 2 --json` → 2 būsenos
  ok, `reset.readoutMatchesInitial` true; `--walk 8` po modulį: 17-kryptys
  105,8 px, 09-augalo 24,5 px, 25-traumu 16 px, 38-traumu 8,3/6,3 px,
  18-taskas-tiese-spindulys-atkarpa — 0 (sąmoninga `check_svg_fit` išimtis
  „tiesė išeina už lapo krašto“, tad išimtys lieka galioti ir ėjime);
  `probe_view_walk.py` **13/13** rc 0; `system_report.py` (po) — žr. žemiau;
  `check_agents.py` rc 0 (1 įspėjimas, buvo prieš: 23 sisteminiai);
  `validate_content.py --grade 1 --strict` 0/0; `check_lessons.py` 304;
  `check_language.py --grade 1 --strict` 0 klaidų; `check_ui.py` 0/0;
  `check_art.py` ✔; `check_docs_facts.py` 0/0; `check_registry.py --grade 1`
  PROBLEMŲ 0; `queue_repair.py` — grąžintinų 0 (klasifikatoriaus neliečiau).
  `ROLES` neliestas → `deploy/gen_timers.py` nereikėjo.
- **Neišspręsta sąmoningai:**
  - **#5342** (worktree izoliacija, 34 d.) — seniausias, bet pats pasiūlymas
    aprašo tris etapus (`changed_files()` iš kitos kopijos, publikavimas per
    `git_lock()`, `RoleWatch` nuėmimas), kurių vidurys keičia visų vaidmenų
    paleidimą; vienu paleidimu tai būtų aklas 15 vaidmenų perrašymas. Imta du
    `check_view.py` darbus, kad eilė judėtų įrodomai, o ne iš dalies.
  - **4 defektai po veiksmo** (žr. pasiūlymus) — `assets/js/sims/` architektui
    draudžiami; taiso savininkas.
  - **#69708** (`scope.json`) ir **#42973** (`AGENTS.md`) — draudžiami žmogaus;
    **#69436 / #69706** — reikia kalbos šaltinio sprendimo; **#49670/#55248**
    (kieto šablono ir scenos daikto vartai) ir **#60487** (18 tekstų be garso) —
    atskiri darbai, ne šio paleidimo pjūvis.
  - `content/`, `assets/js/sims/`, `agents/scope.json` — neliesti.

## 2026-12-14 20:47 · sistemos-architektas #903

- **Mačiau** (`scripts/system_report.py`, 20:26 → 20:42): 125 paleidimai per 7 d.
  Nenaudingų daugiausia `kalbu-redaktorius` 91 % (10 `infra` iš 11 — Gemini free
  tier, buvo ir prieš), `publikavimo-agentas` 37 % (3 `failed` + 4 `infra`),
  `ideator` 50 %. Mano eilėje — 25 sisteminiai pasiūlymai, eilė: `new` 29,
  `blocked` 8, `done` 269, seniausias #5342 (36 d.). Du matavimai, kurių iki šiol
  niekas nedarė: (1) `agents/runs.db` `summary` yra **įrankių išklotinė**, ne
  agento išvada — 60/60 paskutinių `published` paleidimų suvestinė prasideda
  `│`, o per 60 realių `agents/work/*/*/ataskaita-visa.md` pirmi 4000 simb. yra
  vien išklotinė 60/60, paskutiniai 4000 — proza 40/60; (2) `declared_proposals()`
  skaitė TIK modelio išvedimą, todėl #95555 įgyvendintas paleidime #869
  (`agents/log/tikrintojas-2026-12-13T0604.md:3`) kabėjo `new` — tai `#100080`
  priežastis, o ne simptomas.
- **Keičiau:**
  - `agents/run.py` — (1) `declared_proposals()` priima sąrašą tekstų;
    (2) naujas `declaration_texts()`: deklaracijos ieškoma modelio išvedime,
    šiame paleidime pakeistuose `agents/log/*.md` ir
    `agents/work/<vaidmuo>/<paleidimas>/ataskaita-visa.md`; (3) naujas
    `undeclared_targets()` — pakeistas `new` pasiūlymo tikslas be deklaracijos
    dabar pasakomas `runs.detail` (anksčiau tyla, #100080 2 dalis);
    (4) naujas `answer_tail()` — `runs.summary` ima pabaigą (agento išvadą), ne
    pradžią (įrankių išklotinę, #100080 3 dalis).
  - `scripts/check_agents.py` — eilė matuojama VISŲ `new` įrašų: nauja eilutė
    `Eilė: N new · seniausias #id (X d., prioritetas)` (ir `--json` laukas
    `queue`), įspėjime kiekvienas įrašas su amžiumi ir prioritetu, atskiras
    įspėjimas „tikslas dar nesukurtas: N įrašų“ (#100081). Šiandien tai parodė
    #55248 → `scripts/check_scene_text.py` ir #42973 → `scripts/AGENTS.md`:
    tokių `mark_implemented()` neuždarytų net gerai įgyvendinus (LL-319).
  - `scripts/probe_deklaracijos_saltiniai.py` (naujas) — 11 tikrų lūkesčių,
    įskaitant tikrą #95555 atvejį (D1) ir neigiamą kontrolę (D2).
  - `agents/runs.db` — `queue_repair.py --prove '95555=browser_sandbox' --apply`
    uždarė #95555 (`done`): šablonas rastas, failas keistas po prašymo.
- **Kodėl:** eilės įrašas negali užsidaryti todėl, kad įrankis įrodymo ieško ne
  ten, kur vaidmens failas liepia jį rašyti; ir negali likti nematomas todėl, kad
  darbas padarytas be deklaracijos. Abu — `#100080` dalys (1–3) ir `#100081`.
  Po šito `check_agents.py` eilutė turi vardiklį ir amžių, o `detail` — liudytoją.
- **Patikra:** `validate_content.py --grade 1 --strict` 0/0 rc 0;
  `check_lessons.py` 325 įrašai; `check_docs_facts.py` 0/0; `check_ui.py` 0/0;
  `check_agents.py` rc 0 (įspėjimų 2 — antrasis naujas ir pirmą kartą parodo
  #55248/#42973, tai varto tikslas, ne regresija); `probe_deklaracijos_saltiniai.py`
  **11/11** rc 0; `probe_already_built.py` 9/9; `probe_lock_wait.py` 31/31;
  `probe_own_commits.py` 15/15; `probe_provider_quota.py` 29/29;
  `py_compile` OK; `queue_repair.py` — grąžintinų į eilę 0, uždarytas 1 (#95555);
  `system_report.py` po: `new` 29 → 28, `done` 269 → 270.
  `ROLES` neliestas → `deploy/gen_timers.py` nereikėjo; dashboard neliestas.
- **Neišspręsta sąmoningai:**
  - **#5342** (worktree izoliacija, 36 d., seniausias) — pats pasiūlymas rašo,
    kad vienu žingsniu negalimas (`.venv` ir `assets/audio` worktree neturi,
    `before` nuotrauka ir publikavimas keičiasi visiems 15 vaidmenų). Imta du
    įrodomai matuojamus darbus, kad eilė judėtų; aklas perrašymas būtų blogesnis
    už nepajudėjusią eilę.
  - **#24171** (netaisyklingų formų sąrašas `check_language.py`) — patikrinau
    prieš imdamas: trys jo „netaisyklingos“ formos („tu dalijai“,
    „jaustumeisi“, „nelietei“) yra **taisyklingos** lietuvių kalbos formos, o
    #69706 tą pačią šeimą jau įvardijo kaip klaidingą testą. Sąrašas atmestų
    teisingus sakinius ir padaugintų raudonų vartų; neimta (LL-36 atvirkščia
    kryptis).
  - **#69708** (`agents/scope.json`) ir **#42973** (`AGENTS.md`) — žmogaus
    sprendimas; `content/`, `assets/js/sims/`, `docs/` — neliesti.
  - `runs.summary` seni įrašai liko su išklotine — atgal nieko neperrašiau
    (istorija yra audito pėdsakas).

## 2026-12-15 20:36 · sistemos-architektas #929

- **Mačiau** (`scripts/system_report.py`, 20:20 → 20:36): 138 paleidimų per
  7 d. (po — 137, vienas istorinis iškrito iš lango), mano eilėje 24 sisteminiai,
  `new` 29, `blocked` 9, `done` 281, seniausias #5342 (37 d.). Trys matuoti
  dalykai: (1) `probe_backlog_merge.py` buvo **14/15 raudonas** — T9 tikėjosi
  47 pozicijų, o generatorius davė 51 su 4 išgalvotais `target` ir pervadintais
  26.4.1/26.1.2; CI vartas „Programos padengties eilė“ buvo žalias, nes
  `--check` lygina failą su tuo pačiu klaidingu skaitytuvu (LL-326);
  (2) `validate_content.py` netikrino `sim.config.words[].syllables` (LL-108)
  ir `questions[].zone`/`miss` dangos (LL-117); (3) KURINIO-STANDARTAS §4
  neaprašė `label`/`say` atskyrimo — taisyklė gyveno tik simuliacijos kode
  (LL-116). Eilės seniausias imamas buvo #24307,
  #24447, #29003, o raudonas zondas vedė prie #106266 / #107536.
- **Keičiau:**
  - `docs/KURINIO-STANDARTAS.md` — §4 papildyta pastraipa apie regimąjį
    (`label`) ir girdimąjį (`say`) kanalus, tuščią `say: ""` kaip sąmoningą tylą
    ir paaiškinimą vaikui; §8 išvardyti nauji validatoriaus patikrinimai
    (#24307).
  - `scripts/validate_content.py` — `check_sim_words()`:
    skiemenų junginys be tarpų turi sutapti su `word` (didžiųjų raidžių
    skirtumas neturi kilti klaidos), kiekvienas skiemuo turi būti su balsiu;
    `check_zone_miss()`: klausimas su `zone` turi turėti `miss` įrašą kiekvienai
    `zones[] - {zone}` daliai, o `zone` ir `miss` raktai turi egzistuoti
    `zones[]` sąraše. Abu kviečiami `check_sim_config()` prieš ieškant
    komponento kūno (#24447, #29003).
  - `scripts/curriculum_backlog.py` — `_code_rows()` skaito tik §2.2 skyrių,
    `_gaps()` režimą užbaigia ties bet kuria `##`/`###` antrašte, `build()`
    pirmiausia ima §2.2 koduotas eilutes ir atmeta komentarų eilutes su §2.2
    neturinčiu kodu, o `_asserts_absence()`/`_merge()` nebevadina §2.6
    teigiamų komentarų „pasenusiais“ teiginiais;
    pergeneruoti `research/wiki/curriculum/backlog.{json,md}` → 47 pozicijos,
    46/1/0, vardai atstatyti (26.4.1 „Judėjimas“, 26.1.1 „Saugus elgesys“)
    (#106266).
  - `scripts/backlog_proposals.py` — `_is_program_position()` atmeta eilutes su
    `section = "Ko platformoje nėra"`, tuščiu `sritis` arba `outcome` pradedamu
    „programoje … nėra“; `_target_number_problem()` atmeta jau esantį failą ar
    pasislinkusį numerį; praleidimai pranešami eilute „! praleista: …“ (#107536).
  - `scripts/probe_sim_config_gates.py`
    (naujas, 13 lūkesnių) ir `scripts/probe_backlog_plan_gate.py` (naujas, 6)
    su teigiamomis ir neigiamomis kontrolėmis.
- **Kodėl:** visos trys šeimos turi tą pačią ligą — taisyklė gyvavo žodžiais
  arba viename kode, o vartai jos nematė arba lygino ne tą tekstą. Žodyno
  invariantas ir zone/miss danga buvo pamokose, bet ne validatoriuje;
  backlog skaitytuvas tą patį markdowną skaitė kaip duomenis ir komentarus;
  eilė nepriėmė eilutės be programos kodo ir jos `target` numerio netikrino.
  Neimta tai, kas reikalauja žmogaus sprendimo ar kelių etapų.
- **Patikra:** `validate_content.py --strict` 0/0 rc 0;
  `probe_sim_config_gates.py` **13/13**; `curriculum_backlog.py --check`
  47 pozicijos, 0 be modulio; `probe_backlog_merge.py` **15/15** (buvo 14/15);
  `probe_backlog_plan_gate.py` **6/6**; `probe_wiki_vardai_backlog.py`
  **15/15**; `probe_backlog_gate.py` praėjo; `probe_field_limits.py` 10/10;
  `probe_palette_gate.py` 7/7; `probe_scope_topic_state.py` 8/8. Neigiama
  kontrolė laikinoje kopijoje: į §2.6 įtraukus `| 26.9.9 …`, lieka 47
  pozicijos, 26.4.1 — „Judėjimas“, 26.1.1 — „Saugus elgesys“.
  `check_agents.py` rc 0 (įspėjimų 2 — tie patys kaip prieš: sisteminiai >3 d.
  ir #55248/#42973 tikslas dar nesukurtas); `check_lessons.py` 329;
  `check_docs_facts.py` 0/0; `check_ui.py` 0/0; `check_art.py` ✔;
  `check_language.py --grade 1 --strict` 0/0; `check_registry.py --grade 1`
  0 problemų; `py_compile` OK. `ROLES` neliestas → `deploy/gen_timers.py`
  nereikėjo; dashboard neliestas.
- **Neišspręsta sąmoningai:**
  - **#5342** (worktree izoliacija, 37 d.) — pats pasiūlymas rašo, kad vienu
    žingsniu negalimas; imta matuojami darbai, o ne aklas 15 vaidmenų
    perrašymas.
  - **#24171** (netaisyklingų formų sąrašas) — patikrinta: trys jo formos yra
    taisyklingos (kaip #69706 įvardijo tą pačią šeimą); sąrašas atmestų
    teisingus sakinius.
  - **#69708** (`scope.json`) ir **#42973** (`AGENTS.md`) — žmogaus sprendimas;
    **#112684** (`push_backlog()` pėdsakas) — atskiras pjūvis, palikta eilėje;
    **#69436/#69706** — reikia kalbos šaltinio sprendimo.
  - `content/`, `assets/js/sims/`, `agents/scope.json`, šaknies `AGENTS.md` —
    neliesti.


## 2026-12-16 20:34

- **Mačiau:** `system_report.py` (prieš): 146 paleidimai / 7 d., kurejas 34 (7 rejected, 24 %), kalbu-redaktorius 13 (10 failed, 92 %), simuliaciju-inzinierius 6 (2 rejected, 67 %); pasiūlymai 340 — new 27, blocked 15, done 288; sisteminių pasiūlymų eilė 20, seniausias #106266 (2 d.) ir #107536 (1 d.), nors abu jau įgyvendinti commite 82631e7e (paleidimas #929). `runs.db`: 941–945 atmesti dėl garso vartų — priežastis žinoma ir jau sutvarkyta #946 (ffprobe ne ieškomas PATH, LL-175).
- **Keičiau:**
  - `agents/run.py` — `declared_proposals()` nebesąmoninga riba `[:3]`; grąžina visus eilutėse `ĮGYVENDINTA:` rastus numerius. Priežastis: #929 log'e buvo `ĮGYVENDINTA: #24307, #24447, #29003, #106266, #107536`, bet funkcija nukirto sąrašą iki trijų, todėl #106266 ir #107536 liko `new`, nors jų tikslų failai tame pačiame commite pakeisti. Patvirtintas realus kvietimas (`declaration_texts` + `declared_proposals` grąžino tik 3 iš 5).
  - `scripts/probe_deklaracijos_saltiniai.py` — trys nauji lūkesniai: D11 penki numeriai iš eilės, D12 keliomis eilėmis, D13 neigiama kontrolė (numeris ne deklaracijos eilutėje neimamas).
  - `agents/runs.db` (per `scripts/queue_repair.py --apply --prove ...`) — #106266 ir #107536 uždaryti kaip `done` su įrodymais (`_code_rows` / `_is_program_position`), nes jau buvo įgyvendinti kitame commite.
- **Kodėl:** tai LL-37 šeima (tyli riba) priešingame gale: riba numeta įgyvendintų pasiūlymų numerius, o eilė jų neatlaisvina; tikėtinas rezultatas — tas pats darbas duotas dar kartą ir `check_agents.py` įspėjimas apie sisteminius pasiūlymus nedingsta.
- **Patikra:** `probe_deklaracijos_saltiniai.py` **14/14** rc 0; neigiama kontrolė — sena funkcija tam pačiam log'ui grąžino `[24307, 24447, 29003]`; `queue_repair.py --prove ... --apply` → 2/2 įrodyta, DB `#106266/#107536` `done`; `py_compile` OK; `check_agents.py` rc 0 (įspėjimų 2: sisteminiai >3 d. 18 ir #118881/#55248/#42973 tikslas); `system_report.py` po: proposai 340 — done 290, new 25, sisteminių eilė **20 → 18**. `validate_content.py`, `check_audio.py`, `check_art.py`, `check_lessons.py` (331), `check_ui.py`, `check_agents.py` — visi ✔. `ROLES` neliestas, `gen_timers.py` nereikėjo.
- **Neišspręsta sąmoningai:** likusi sisteminių pasiūlymų eilė (18): #5342 (worktree izoliacija — daugiapakopis), #24171 / #69706 (kalbos formų šaltinis), #42973 / #69708 (žmogaus sprendimas), #55247/#60488/#44331 (standarto teksto pataisos), #55248/#43545/#45721/#47553/#69436/#60487/#49670/#38781/#41652/#47138 — atskiri pjūviai. `content/`, `assets/`, `agents/scope.json`, šaknies `AGENTS.md` neliesti; `check_agents` įspėjimas dėl #118881/#55248/#42973 (tikslas dar nesukurtas) paliktas.


## 2026-12-17 20:33

- **Mačiau:** `system_report.py` (prieš): 154 paleidimai / 7 d.; kalbu-redaktorius 13 paleidimų, 10 failed (92 % nenaudinga); pasiūlymai 347 — done 297, new 24, blocked 16, obsolete 10; sisteminių pasiūlymų eilė 19, seniausias #5342 (39 d., worktree izoliacija — daugiapakopis), po jo #24171 (kalbos formų sąrašas, prieštarauja #69706) ir #38781 (24 d., `check_view --text-scale` nemato žodžio, perlaužto viduryje). Matuota 06-drabuziu-prieziura 200 % režime: slinktis 0, bet `.choice` mygtukuose 12 žodžių perlaužta į 2 eilutes („Suknelė“, „išskalbs“, „atspalvį“).
- **Keičiau:**
  - `scripts/check_view.py` — `MEASURE_SCALED` dabar kiekvienam matomam valdiklio (`button`, `label`, `a`, `[role="button"]`) kiekvienam žodžiui daro `Range` ir skaičiuoja eilutes pagal `getClientRects()` viršūnes; grąžina `brokenWordCount` ir `brokenWords` (selektorius, žodis, eilučių skaičius, tekstas). `check_scaled()` palieka `ok` tokį patį (diagnostika, ne vartas); `--json` gauna `scaled_broken_words`, tekstinė ataskaita — atskirą `·` pastabą.
  - `scripts/probe_view_broken_word.py` (naujas) — 13 lūkesnių: siauras mygtukas laužo žodį, platus — ne, `aria-hidden` ir ne valdiklis neimami, tikrame modulyje `brokenWordCount` egzistuoja ir įpuršktas defektas pagautas, o slinkties signalas jo nemato; neigiama kontrolė — senos formos rezultate naujo lauko nėra.
  - `docs/KURINIO-STANDARTAS.md` §8 — aprašytas `scaled_broken_words` diagnostinis laukas ir `Range.getClientRects()` matavimas.
- **Kodėl:** tai ta pati aklumo šeima kaip LL-55 / #38781: matuoklis matė `documentElement.scrollWidth`, o `min-width:0` + `overflow-wrap:anywhere` pašalina slinktį ir tuo pačiu sulaužo žodį, todėl mįslė „0 problemų“ būdavo melas. Nors tai diagnostika, ne vartas, — kitaip žodžio lūžimas lieka nematomas net ir `--text-scale` režime, kuris būtent tam ir skirtas.
- **Patikra:** `scripts/probe_view_broken_word.py` **13/13** rc 0; `check_view.py --base <vietinis> --module 06-drabuziu-prieziura --viewports small --text-scale 200 --json` rc 0, `scaled_broken_words` grąžino 1 įrašą (`count` 12, `button.choice`, „Suknelė“); `py_compile` OK; `check_agents.py` rc 0 (įspėjimų 2: sisteminiai >3 d. 18 ir #55248/#42973 tikslas dar nesukurtas); `check_lessons.py` 333; `check_docs_facts.py` 0/0; `system_report.py` po: 154 paleidimai, pasiūlymai 347 — done 297 / new 24 / blocked 16, sisteminių eilė 19, visos šešios patikros ✔ (agentai su tuo pačiu įspėjimu). `ROLES` neliestas → `gen_timers.py` nereikėjo; dashboard neliestas.
- **Neišspręsta sąmoningai:** #5342 (worktree izoliacija po 39 d.) — daugiapakopis (`.venv` ir `assets/audio` worktree neturi, keičiasi visų 15 vaidmenų paleidimas ir publikavimas), aklas perrašymas būtų blogesnis už eilės laukimą; #24171 — jo siūlomas sąrašas atmeta taisyklingas formas (#69706 tai įrodė), todėl neimtas; #69708 (`scope.json`) ir #42973 (`AGENTS.md`) — žmogaus sprendimas; #69436/#69706 — reikia lietuvių kalbos formų šaltinio sprendimo; #44331/#55247/#60488/#128894 — dokumentų normos, reikia turinio savininko patvirtinimo; likę vartų pjūviai (#41652, #43545, #45721, #47138, #47553, #49670, #60487) — atskiri darbai. Ataskaitoje matuota, bet neliesta: kalbu-redaktorius 92 % failed (13 paleidimų, 10 failed) — providerio žlugimai, ne vaidmens klaida; `.choice` žodžių lūžimas 200 % režime (12 `06-drabuziu-prieziura`, tikėtina, ir kituose moduliuose) — turinio/CSS sritis, ne architekto; `content/`, `assets/js/sims/`, `agents/scope.json`, šaknies `AGENTS.md` neliesti.

## 2026-12-18 20:32

- **Mačiau:** `system_report.py` (prieš): 153 paleidimai / 7 d.; pasiūlymai 352 — new 22, done 304, blocked 16, obsolete 10; sisteminių pasiūlymų eilė 20, seniausias #5342 (40 d., worktree izoliacija — daugiapakopis), po jo #24171 (kalbos formų sąrašas, prieštarauja #69706), #41652 (25 d.), #42973 (24 d.). Patikrinus DB: `#41652` (`2026-11-23-publikavimo-agentas-path-tvarka.json`) dar `new`, nors jo failas jau nuo 2026-11-23 (#484) turi `"status": "done"` ir evidence „ĮGYVENDINTA paleidime #484“, o `scripts/check_published.py` turi `path_reordered`/`path_inserted_midsequence`/`path_order_checked`. Priežastis: `agents/db.py::upsert_proposals()` `ON CONFLICT` metu `status` apskritai neatnaujindavo, nors `agents/README.md` žadėjo, kad aiškiai faile įrašyta `done`/`blocked`/`obsolete` būsena persiduoda į DB. Taip pat `agents/README.md:67` ir `docs/AGENTU-SISTEMA.md:3,85` klaidingai aprašė po vieną kiekvieno vaidmens užraktą (`.run.<vaidmuo>.lock`), nors `run.py` laiko bendrą `.run.lock` su FIFO laukimu, ir skelbė dvylika vaidmenų, kai `agents/roles/` turi 15 (#136404, #136405).
- **Keičiau:**
  - `agents/db.py` — `upsert_proposals()` dabar taiko failo būseną TIK kryptingai: DB `new` + failas `done`/`obsolete`/`blocked` → būsena pakeičiama ir `note` užpildomas (jei tuščias), bet terminali DB būsena niekada neatidaroma šabloniniu `"new"` iš failo. Tai atkuria README sutartį ir užkerta kelią #41652 šeimai (LL-337).
  - `scripts/probe_proposal_file_status.py` (naujas) — 11 lūkesčių laikinoje DB: S1 `new`; S2 `new → done` + `note`; S3 failas vėl `new` — DB lieka `done`; S4 DB `blocked` + failas `done` — lieka `blocked` ir `note`; S5 `obsolete`; S6 `title`; S7 blogas JSON neįrašytas.
  - `agents/runs.db` — `python3 scripts/queue_repair.py --prove "41652=path_reordered" --apply` → `#41652 → done` su note „įrodyta, kad jau yra: scripts/check_published.py (path_reordered) — darbas padarytas kitame commite“.
  - `agents/README.md:67` — užraktų aprašymas pakeistas bendru `.run.lock` + FIFO eile (`agents/.wait/`) ir atskiru `.git.lock` (atitinka `run.py` ir `docs/AGENTU-SISTEMA.md`); kūrėjo eilė dirba po vieną pasiūlymą atskirame paleidime.
  - `docs/AGENTU-SISTEMA.md` — „Dvylika vaidmenų“ → „Penkiolika vaidmenų“; kūrėjo „savo užrakto“ sakinys pakeistas eilės režimo + FIFO tiesa; `.run.<vaidmuo>.lock` įvardytas istoriniu likučiu.
  - `research/wiki/guidelines/pamokos.md` — LL-337 (dokumentuota failo būsenos sutartis, kurios `upsert` nevykdė).
- **Kodėl:** tai ta pati LL-21 / LL-37 / LL-101 šeima — dokumentuota sutartis gyvavo žodžiais, o kodas jos nevykdė, todėl jau įgyvendintas darbas 25 dienas liko `new` eilėje, `system_report.py` rodė jį tarp sisteminių, o `check_agents.py` skaičiavo įspėjimą. Dokumentai apie užraktus ir vaidmenų skaičių prieštaravo `run.py` ir `agents/roles/` (kritikos #136404/#136405); sutvarkyti kartu, nes tai ta pati „dokumentas ≠ kodas“ klasė.
- **Patikra:** `scripts/probe_proposal_file_status.py` **11/11** rc 0; `queue_repair.py --prove ... --apply` → `#41652 → done`; `db.upsert_proposals()` per visus failus → `new` 22 → 21, `done` 305, pakeitimų 0; `py_compile` OK; `check_agents.py` rc 0 (įspėjimai 2: sisteminiai >3 d. 16 ir #55248/#42973 tikslas dar nesukurtas); `check_lessons.py` 337; `check_docs_facts.py` 0/0; `validate_content.py --grade 1` 0/0; `check_ui.py` ✔; `system_report.py` po: 153 paleidimai / 7 d., pasiūlymai 352 — done 305, new 21, blocked 16, obsolete 10, sisteminių eilė **20 → 19** (po deklaracijų #136404/#136405 uždarymo liks 19 new / 17 sisteminių). `ROLES` neliestas → `gen_timers.py` nereikėjo; dashboard neliestas.
- **Neišspręsta sąmoningai:** **#5342** (worktree izoliacija, 40 d.) — daugiapakopis (`.venv` ir `assets/audio` worktree neturi, keičiasi visų 15 vaidmenų paleidimas ir publikavimas), aklas perrašymas blogesnis už eilės laukimą; **#24171** — siūlomas sąrašas atmeta taisyklingas formas (#69706); **#42973** — reikia sukurti 7 vaikų `AGENTS.md` failus, atskiras Dox pjūvis (pretendavo tik `scripts/AGENTS.md`); **#69708** (`scope.json`) — žmogaus sprendimas; **#69436/#69706** — lietuvių kalbos formų šaltinio sprendimas; **#44331/#55247/#60488/#128894** — dokumentų normos; likę vartų pjūviai (#43545, #45721, #47138, #47553, #49670, #60487, #55248) — atskiri darbai. `content/`, `assets/js/sims/`, `agents/scope.json`, šaknies `AGENTS.md` neliesti.
