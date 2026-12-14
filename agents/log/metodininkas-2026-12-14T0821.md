# metodininkas — 2026-12-14T0821

- paleidimas: #891 (manual)
- trukmė: 1416s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ content/lt/grade-01/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json
│ @@ -0,0 +1,129 @@
│ +{
│ +  "id": "44-augalas-naudingas-ne-tik-maistu",
│ +  "grade": 1,
│ +  "strand": "pasaulio-pazinimas",
│ +  "title": "Trys ąžuolo naudos, vienas kamienas",
│ +  "subtitle": "Nupjovus kamieną dingsta ir gilės, ir šešėlis",
│ +  "minutes": 9,
│ +  "outcomes": [
│ +    "Įvardiju tris ąžuolo naudas: giles, šešėlį ir lentas.",
│ +    "Paaiškinu, kodėl nupjovus kamieną nelieka gilių ir šešėlio.",
│ +    "Pasakau, kuri nauda sugrįžta po metų, o kuri ne."
│ +  ],
│ +  "concept": {
│ +    "title": "Nauda turi vieną šaltinį",
│ +    "big_idea": "Visos trys naudos turi vieną šaltinį — stovintį ąžuolą. Gilės sugrįžta, šešėlis lieka. Kamienas duoda lentas tik vieną kartą.",
│ +    "steps": [
│ +      "Pažiūrėk, ką ąžuolas duoda dabar: giles, šešėlį ir kamieną.",
│ +      "Pasirink vieną naudą. Pažiūrėk, ar ąžuolas liko stovėti.",
│ +      "Spausk „Po metų“. Pažiūrėk, kas sugrįžo, o kas liko.",
│ +      "Nupjauk kamieną ir palygink: kas dingo kartu su juo?"
│ +    ],
│ +    "example": "Senelis nupjovė ąžuolą lentoms. Šešėlio kieme nebeliko."
│ +  },
│ +  "sim": {
│ +    "component": "medzio-naudos",
│ +    "config": {
│ +      "benefits": [
│ +        { "id": "giles", "label": "Gilės", "fate": "grizta" },
│ +        { "id": "seselis", "label": "Šešėlis", "fate": "lieka" },
│ +        { "id": "kamienas", "label": "Kamienas", "fate": "nebuna" }
│ +      ],
│ +      "sentences": {
│ +        "start": "Ką imsi iš ąžuolo? Pasirink vieną naudą.",
│ +        "giles": "Paėmei gilių. Ąžuolas stovi toliau.",
│ +        "gilesNote": "Gilės buvo vainike. Kamienas liko.",
│ +        "seselis": "Sėdi šešėlyje. Šešėlio išsinešti negalima.",
│ +        "seselisNote": "Šešėlis lieka, kol ąžuolas stovi.",
│ +        "kamienas": "Nupjovei kamieną. Liko kelmas ir lentos.",
│ +        "kamienasNote": "Iš kelmo gali ataugti ūgliai, bet kamieno nebebus.",
│ +        "guess": "Pirma spėk: ar liks šešėlis?",
│ +        "guessKeep": "Liks šešėlis",
│ +        "guessGone": "Dings ir šešėlis",
│ +        "guessRight": "Taip ir yra: šešėlio neliko.",
│ +        "guessWrong": "Tu sakei, kad šešėlis liks. O jis dingo.",
│ +        "locked": "Ąžuolo nebėra. Spausk „Iš naujo“.",
│ +        "yearGiles": "Po metų: vėl gilės.",
│ +        "yearSeselis": "Po metų: šešėlis tebėra.",
│ +        "yearKamienas": "Po metų: lentos liko, medžio nebėra.",
│ +        "rowGiles": "Gilės: paėmei. Po metų: vėl yra.",
│ +        "rowSeselis": "Šešėlis: lieka vietoje. Po metų: tebėra.",
│ +        "rowKamienas": "Kamienas: nupjautas. Po metų: medžio nebėra.",
│ +        "done": "Trys naudos, vienas šaltinis: stovintis ąžuolas.",
│ +        "again": "Pradedam iš naujo."
│ +      }
│ +    }
│ +  },
│ +  "tasks": [
│ +    {
│ +      "q": "Paėmei giles. Kas bus su ąžuolu?",
│ +      "options": [
│ +        "Jis nustos augti",
│ +        "Jis augs toliau",
│ +        "Jis virs lenta"
│ +      ],
│ +      "answer": 1,
│ +      "hint": "Pažiūrėk, ar kamienas liko stovėti.",
│ +      "why": "Gilės nukrenta, o medis auga toliau."
│ +    },
│ +    {
│ +      "q": "Nupjovei kamieną. Kurios naudos liko?",
│ +      "options": [
│ +        "Šešėlis",
│ +        "Gilės",
│ +        "Nė viena"
│ +      ],
│ +      "answer": 2,
│ +      "hint": "Šešėlis krinta nuo to, kas stovi virš tavęs.",
│ +      "why": "Nupjovus kamieną nelieka vainiko, todėl nelieka ir šešėlio."
│ … omitted 51 diff line(s) across 1 additional file(s)/section(s)
│ content/lt/grade-01/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json
│ @@ -58,9 +58,9 @@
│      {
│        "q": "Paėmei giles. Kas bus su ąžuolu?",
│        "options": [
│ -        "Jis nustos augti",
│ -        "Jis augs toliau",
│ -        "Jis virs lenta"
│ +        "Ąžuolas nustos augti",
│ +        "Ąžuolas augs toliau",
│ +        "Ąžuolas virs lenta"
│        ],
│        "answer": 1,
│        "hint": "Pažiūrėk, ar kamienas liko stovėti.",
│ content/lt/grade-01/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json
│ @@ -80,9 +80,9 @@
│      {
│        "q": "Sode obelis. Nusiskinai obuolius. Kas bus su obelimi?",
│        "options": [
│ -        "Jis augs toliau ir obuolių bus vėl",
│ -        "Jis nebeaugs, nes obuoliai paimti",
│ -        "Jis virs lenta"
│ +        "Obelis augs toliau ir obuolių bus vėl",
│ +        "Obelis nebeaugs, nes obuoliai paimti",
│ +        "Obelis virs lenta"
│        ],
│        "answer": 0,
│        "hint": "Ar obuolys yra tas pats, kas kamienas?",
│ research/wiki/grades/01/metodai.md
│ @@ -2226,6 +2226,124 @@
│
│  **Šaltiniai.** NŠA (2024). *Pradinio ugdymo bendrųjų programų įgyvendinimo rekomendacijos*, dailė: 1–2 kl. reikšminiai žodžiai (`sources/pradinio-bp-rekomendacijos-2024.txt:13581`, `:13584`), pasiekimai A2 ir B1 (`:2701–2706`), 3–4 kl. „kartono atspaudai“ (`:13639`), pažinimo veikla „Palik ant sniego savo bato atspaudą“ (`:9196`). Uehara, I. (2013). Left-Right and Up-Down Mirror Image Confusion in 4-, 5- and 6-Year-Olds. *Psychology, 4*(10), 736–740. https://doi.org/10.4236/psych.2013.410104 · Clements, D. H., & Sarama, J. (2017/2019). *Learning and Teaching with Learning Trajectories* — Spatial Visualization: Beginning Slider, Flipper, Turner (vaikas žino, kad formą reikia apversti, bet apverčia ne ta kryptimi): https://www.learningtrajectories.org/math/spatial-visualization-and-imagery/slider-flipper-turner
│
│ +### M-22 — Ąžuolas: trys naudos, vienas kamienas
│ +
│ +**Data:** 2026-12-14 · **Tema:** `agents/proposals/2026-12-14-ideator-augalas-naudingas-ne-tik-maistu.json` (#102848) · **Tikslas:** `content/lt/grade-01/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json` · **Šaltinis:** `research/wiki/foundations/nauda-ir-saltinis.md`
│ +
│ +**Viena didelė idėja.** Trys ąžuolo naudos turi **vieną šaltinį** — stovintį medį. Bet jos baigiasi ne vienodai: gilių galima paimti ir po metų jų vėl bus, šešėlio paimti negalima (jis lieka, kol medis stovi), o kamienas lent

… PRALEISTA 48318 SIMBOLIŲ IŠ 66318 (įrankių išklotinės) — visa ataskaita: agents/work/metodininkas/00891/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

d
│ @@ -2252,7 +2252,7 @@
│  4. **Simbolis.** Po scena pildosi trijų eilučių lentelė („Gilės: paėmei. Po metų: vėl yra.“). Vaikas perskaito, ką padarė, ir ką gavo. Tikslas: veiksmą ir pasekmę įvardyti atskirai, kaip M-21 atstumą ir atspaudą.
│  5. **Perkėlimas.** Tos pačios taisyklės trys situacijos be modelio: obelis (obuoliai grįžta), parkas su suoliuku vietoj ąžuolo (negrįžta niekas), miško kirtimas (dingsta visos naudos iš karto). Tikslas: atskirti „vaisius“ nuo „kamieno“ ten, kur modelio nebėra.
│
│ -**Privalomas spėjimo žingsnis ir jo palyginimas.** Spėjimas pririštas prie vieno veiksmo, o ne prie viso modelio pradžios: **prieš pjaunant** `api.readout` klausia „Pirma spėk: ar liks šešėlis?“ ir rodo du lygiaverčius mygtukus („Liks šešėlis“ / „Dings ir šešėlis“). Kol spėjimas nepasirinktas, pjovimas neįvyksta **bet nėra tylus**: paspaudus sakoma „Pirma spėk, tada pjauk.“, o fokusas perkeliamas į spėjimo mygtukus (LL-04). Spėjimas palyginamas **vieną kartą**, iškart po kirtimo, ir abiem atvejais pasakoma, kas atsitiko: „Taip ir yra: šešėlio neliko.“ arba „Tu sakei, kad šešėlis liks. O jis dingo.“ Spėjimas niekada nevadinamas klaida ir neištrinamas (LL-15, T5.1). Be jo modelis virstų spaudymu bandymų būdu — tas pats pavojus kaip M-01–M-21 (`foundations/sujungti-dydziai.md`).
│ +**Privalomas spėjimo žingsnis ir jo palyginimas.** Spėjimas pririštas prie vieno veiksmo, o ne prie viso modelio pradžios: **prieš pjaunant** `api.readout` klausia „Pirma spėk: ar liks šešėlis?“ ir rodo du lygiaverčius mygtukus („Liks šešėlis“ / „Dings ir šešėlis“). Kol spėjimas nepasirinktas, pjovimas neįvyksta **bet nėra tylus**: `api.note` pasako „Spėk, tada pjauk.“, o fokusas perkeliamas į spėjimo mygtukus (LL-04). Spėjimas palyginamas **vieną kartą**, iškart po kirtimo, ir abiem atvejais pasakoma, kas atsitiko: „Taip ir yra: šešėlio neliko.“ arba „Tu sakei, kad šešėlis liks. O jis dingo.“ Spėjimas niekada nevadinamas klaida ir neištrinamas (LL-15, T5.1). Be jo modelis virstų spaudymu bandymų būdu — tas pats pavojus kaip M-01–M-21 (`foundations/sujungti-dydziai.md`).
│
│  **Simuliacijos specifikacija.** Komponentas `medzio-naudos`, failas `assets/js/sims/pasaulis.js` (ten jau importuojamas `art.js`; registracija `SIMS` bloke eilute `"medzio-naudos": medzioNaudos,`). Scena surenkama iš `art.js` dalių: `art.soil(0, 214, 328, 46)` žemei, `art.tree(112, 214, 1.5, "vasara")` ąžuolui, `art.seed(…, 0.55)` gilėms, `art.kid(150, 214, 0.75)` vaikui šešėlyje. Dvi vietos, kurias reikia apibrėžti iš anksto: **`art.plank(x, y, w, h)` — nauja `art.js` dalis** (`P.wood` užpildas, 2 px `P.woodDark` kraštas), nes `art.block` yra kvadratinis ir lentos iš jo neiseina; **šešėlio elipsė piešiama pačiame komponente** (ne `art.js`), nes tai ne augalo dalis, o standartas draudžia elipsę tik lapui. `config`:
│
│ research/wiki/grades/01/metodai.md
│ @@ -2315,7 +2315,7 @@
│  - **Be laikmačių.** Nė vieno `setInterval`/`setTimeout`; laikas keičiamas tik mygtuku. `mount()` grąžina valymo funkciją, kuri nuima klausytuvus.
│  - **Klausimas „Po metų“ gali būti paspaustas tik po veiksmo** ir tik vieną kartą vienam bandymui: antras spaudimas nieko nekeičia ir nesako naujo sakinio (LL-14 — gyvas tekstas neperrašomas kiekvieną kadrą).
│  - **Spalva nėra vienintelis informacijos nešėjas:** kiekviena nauda turi pavadinimą mygtuke ir žodį lentelėje, o gamtos maršrute gilės, šešėlis ir lentos skiriasi forma.
│ -- **Visi ekrano tekstai — iš `config.sentences`, o ne iš kodo** (LL-42): tada `scripts/generate_audio.py` juos mato ir balsas sutampa su tuo, ką vaikas skaito. `api.note` garsiai nesakomas (mažas manifestas), todėl tas pats turinys netariamas du kartus.
│ +- **Visi įvardijantys tekstai — iš `config.sentences`, o ne iš kodo** (LL-42): tada `scripts/generate_audio.py` juos mato ir balsas sutampa su tuo, ką vaikas skaito. Mygtukų užrašai („Po metų“, „Iš naujo“) yra sąsajos dalis, kaip kituose modeliuose, ir garsiai netariami; `api.note` taip pat garsiai nesakomas (mažas manifestas), todėl tas pats turinys netariamas du kartus.
│
│  **Ką inžinierius turi patikrinti skaičiuotuvu, o ne akimis.** (1) Medis `art.tree(112, 214, 1.5, "vasara")`: kamieno x ruožas 100,0–122,5 px, kamieno viršus y = 142; vainiko rutuliai (88;127) r 22,5, (136;124) r 24, (112;100) r 27, (76;148) r 15, (148;145) r 15, (103;109) r 10,5 — vainikas telpa x 61–163, y 73–163. (2) Gilės `art.seed(…, 0.55)` — rx 6,05, ry 4,4; trys vietos (90;146), (136;146), (148;156) yra vainiko rutuliuose ir neliečia kamieno (x 100–122,5). (3) Šešėlio elipsė `cx 112, cy 216, rx 62, ry 11` telpa x 50–174, t. y. po vainiku, ir neliečia dešiniojo trečdalio, kuriame rodomos lentos. (4) Po kirtimo: kelmas `art.plank(100, 192, 22, 22)`, lentos `art.plank(196, 204, 110, 9)` ir `art.plank(200, 191, 96, 9)` → dešinysis lentos galas 306 px, telpa į 328. (5) Mygtukai: trys naudos 3 × 96 + 2 × 8 = 304 px iš 328; spėjimo pora 2 × 156 + 8 = 320 px; visi ≥ 48 px aukščio. (6) `config.sentences` — 29 raktai, kiekvienas sakinys ≤ 10 žodžių; garso įrašai generuojami abiem variantais (`n`, `s`), t. y. 58 mp3.
│
│ research/wiki/grades/01/metodai.md
│ @@ -2252,7 +2252,7 @@
│  4. **Simbolis.** Po scena pildosi trijų eilučių lentelė („Gilės: paėmei. Po metų: vėl yra.“). Vaikas perskaito, ką padarė, ir ką gavo. Tikslas: veiksmą ir pasekmę įvardyti atskirai, kaip M-21 atstumą ir atspaudą.
│  5. **Perkėlimas.** Tos pačios taisyklės trys situacijos be modelio: obelis (obuoliai grįžta), parkas su suoliuku vietoj ąžuolo (negrįžta niekas), miško kirtimas (dingsta visos naudos iš karto). Tikslas: atskirti „vaisius“ nuo „kamieno“ ten, kur modelio nebėra.
│
│ -**Privalomas spėjimo žingsnis ir jo palyginimas.** Spėjimas pririštas prie vieno veiksmo, o ne prie viso modelio pradžios: **prieš pjaunant** `api.readout` klausia „Pirma spėk: ar liks šešėlis?“ ir rodo du lygiaverčius mygtukus („Liks šešėlis“ / „Dings ir šešėlis“). Kol spėjimas nepasirinktas, pjovimas neįvyksta **bet nėra tylus**: `api.note` pasako „Spėk, tada pjauk.“, o fokusas perkeliamas į spėjimo mygtukus (LL-04). Spėjimas palyginamas **vieną kartą**, iškart po kirtimo, ir abiem atvejais pasakoma, kas atsitiko: „Taip ir yra: šešėlio neliko.“ arba „Tu sakei, kad šešėlis liks. O jis dingo.“ Spėjimas niekada nevadinamas klaida ir neištrinamas (LL-15, T5.1). Be jo modelis virstų spaudymu bandymų būdu — tas pats pavojus kaip M-01–M-21 (`foundations/sujungti-dydziai.md`).
│ +**Privalomas spėjimo žingsnis ir jo palyginimas.** Spėjimas pririštas prie vieno veiksmo, o ne prie viso modelio pradžios: **prieš pjaunant** `api.readout` klausia „Pirma spėk: ar liks šešėlis?“ ir rodo du lygiaverčius mygtukus („Liks šešėlis“ / „Dings ir šešėlis“). Kol spėjimas nepasirinktas, pjovimas neįvyksta **bet nėra tylus**: `api.note` pasako „Spėk, tada pjauk.“, o fokusas perkeliamas į spėjimo mygtukus (LL-04). Spėjimas palyginamas **vieną kartą**, iškart po kirtimo: pasirinkus spėjimą kamienas nupjaunamas **tuoj pat** (antro spaudimo nereikia), `api.readout` tada sako `kamienas` („Nupjovei kamieną. Liko kelmas ir lentos.“), o `api.note` — `guessRight` arba `guessWrong` („Taip ir yra: šešėlio neliko.“ / „Tu sakei, kad šešėlis liks. O jis dingo.“). Spėjimas niekada nevadinamas klaida ir neištrinamas (LL-15, T5.1). Be jo modelis virstų spaudymu bandymų būdu — tas pats pavojus kaip M-01–M-21 (`foundations/sujungti-dydziai.md`).
│
│  **Simuliacijos specifikacija.** Komponentas `medzio-naudos`, failas `assets/js/sims/pasaulis.js` (ten jau importuojamas `art.js`; registracija `SIMS` bloke eilute `"medzio-naudos": medzioNaudos,`). Scena surenkama iš `art.js` dalių: `art.soil(0, 214, 328, 46)` žemei, `art.tree(112, 214, 1.5, "vasara")` ąžuolui, `art.seed(…, 0.55)` gilėms, `art.kid(150, 214, 0.75)` vaikui šešėlyje. Dvi vietos, kurias reikia apibrėžti iš anksto: **`art.plank(x, y, w, h)` — nauja `art.js` dalis** (`P.wood` užpildas, 2 px `P.woodDark` kraštas), nes `art.block` yra kvadratinis ir lentos iš jo neiseina; **šešėlio elipsė piešiama pačiame komponente** (ne `art.js`), nes tai ne augalo dalis, o standartas draudžia elipsę tik lapui. `config`:
│
│ research/wiki/grades/01/metodai.md
│ @@ -2306,7 +2306,7 @@
│  | visos trys eilutės | trys lentelės eilutės po scena | „Trys naudos, vienas šaltinis: stovintis ąžuolas.“ | „Kiekviena nauda baigėsi savaip.“ |
│  | „Iš naujo“ | pradžia, lentelė tuščia, spėjimas išvalytas | pradžios klausimas | „Pažanga liko.“ |
│
│ -Septynios savybės, kurių negalima praleisti:
│ +Aštuonios savybės, kurių negalima praleisti:
│
│  - **Vienas kintamasis:** `taken` ∈ {`giles`, `seselis`, `kamienas`, `null`}. Medis, vieta, gilės skaičius ir lentų skaičius nekeičiami nė karto; „Po metų“ yra **to paties bandymo žingsnis**, o ne antras kintamasis.
│  - **Likimai išvedami iš `config.benefits[].fate`, o ne įrašyti komponente.** `stateAfterYear(id)` grąžina `{canopy, acorns, shade, planks}`, o komponentas patikrina: `grizta` → `acorns`, `lieka` → `shade`, `nebuna` → `!canopy`. Nesutapus — `console.error`, o ne klaidinga būsena (LL-33, LL-21; ta pati taisyklė kaip M-07 `kiekis = board.px / unit.px` ir M-19 `pairTogether(id)`).
Darbas įrašytas. Penki failai:

  research/wiki/grades/01/metodai.md — naujas skyrius M-22 (135 eilutės)
  research/wiki/foundations/nauda-ir-saltinis.md — naujas foundations įrašas
  research/wiki/foundations/README.md — viena eilutė indekse
  research/wiki/guidelines/klausimai.md — eilės radinys su matavimu
  agents/proposals/2026-12-14-metodininkas-augalo-nauda.json — `type: metodas`,
  target content/lt/grade-01/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json

Metodas: vienas ąžuolas, trys naudos (gilės, šešėlis, kamienas), vienas kintamasis —
kurią naudą vaikas ima. Trys skirtingi likimai, ne dvejetainė taisyklė: gilės grįžta,
šešėlio paimti negalima (lieka, kol medis stovi), kamienas lentas duoda vieną kartą ir
kartu atima abi kitas. Spėjimas pririštas prie kirtimo veiksmo (du mygtukai, palyginamas
vieną kartą), pažanga — tik su trimis lentelės eilutėmis.

Trys sprendimai, kurių ideatorius nesiūlė:
  1. Ideatoriaus ketvirtos naudos (lapai → žemė) atsisakyta: 35-gamtos-istekliai jau moko
     trūnijimo (ta pati mechanika), o lapų nauda žmogui reikalautų antro žingsnio.
  2. Trys likimai, o ne „atsinaujina / ne“ — kitaip šešėlį reikėtų vadinti
     atsinaujinančiu, o tai netiesa.
  3. Modelio riba pasakyta vaikui, ne tik mokytojui: iš kelmo gali ataugti ūgliai
     (atžalynas), todėl scena sako „medžio nebėra“, o ne „kelmas negyvas“.

Patikra (tikra išvestis):
  modulio juodraštis (laikinai įrašytas, po to ištrintas):
    validate_content.check_module → 1 laukiama klaida („simuliacija „medzio-naudos“
      neegzistuoja registre“), 0 įspėjimų
    check_language.check_module   → 0 radinių
    perskaičiavimas: 66 vaikui rodomi tekstai / 86 sakiniai, ilgiausias 9 žodžiai
  validate_content.py --grade 1 --strict → 0/0
  check_docs_facts.py → 0 klaidų („Sutampa su failais“)
  check_lessons.py → 320 įrašų, check_agents.py → 15 vaidmenų (1 senas įspėjimas)
  check_language.py --grade 1 --strict → 0 klaidų, check_refs.py → visos nuorodos gyvos
  Geometrija skaičiuota, ne iš galvos: kamienas x 100,0–122,5, viršus y 142; vainikas
  x 61–163 / y 73–163; lentos baigiasi 306 px iš 328; trys mygtukai 304 px; 29 config
  raktai → 58 mp3.

„ĮGYVENDINTA“ nerašau: #102848 liko eilėje. Modulio JSON ir komponento `medzio-naudos`
(bei naujos `art.plank` dalies) nerašo metodininkas — tai kūrėjo žingsnis; metodas duotas
taip, kad papildomų klausimų nebereikėtų.

Radinys, užrašytas klausimai.md, nes jis liečia ne mane vieną: tarp `tema`/`new` pasiūlymų
91 iš 93 rodo į failą, kuris jau yra, o 33 iš jų yra `high`. Vaidmens taisyklė „high,
paskui seniausias“ būtų vedusi į 14-pinigai (pastatytas lapkritį), todėl ėmiau vienintelį
pasiūlymą, kurio tikslo failo dar nėra. Antra: `backlog-d-elektronika` rodo į
`technologijos/04-elektronika.json`, kurio nėra (tema pastatyta kaip 07) — pasenęs numeris.

Neliesta: content/**, assets/**, docs/**, AGENTS.md, scripts/**.

## klaidos

```
session_id: local-379253abd98c71fe6932b0176c08fba49ed5e2d13e2d585352fc03c7b21921c5
```
