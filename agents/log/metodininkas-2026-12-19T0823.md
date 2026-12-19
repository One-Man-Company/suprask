# metodininkas — 2026-12-19T0823

- paleidimas: #1007 (manual)
- trukmė: 1222s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/wiki/foundations/maisymas-ir-nauja-spalva.md
│ @@ -0,0 +1,56 @@
│ +---
│ +title: "Maišymas ir nauja spalva: spalva kaip medžiagos savybė, kurią galima pakeisti"
│ +tipas: fundamentai
│ +temos: [dailė, spalva, maišymas, modeliai, pradinė mokykla]
│ +amzius: "6-7"
│ +atnaujinta: 2026-12-19
│ +saltiniai: 4
│ +---
│ +
│ +# Maišymas ir nauja spalva: spalva kaip medžiagos savybė, kurią galima pakeisti
│ +
│ +## Pagrindinė idėja
│ +
│ +Vaiko akimis spalva iš pradžių yra **daikto savybė**: lapas yra žalias, saulė geltona, dangus mėlynas. Iš tos patirties kyla nuostata, kad žalia, oranžinė ir violetinė yra atskiri dažai, kuriuos reikia turėti, o ne rezultatai, kuriuos gali pagaminti pats. Maišymas šią nuostatą keičia: du turimi dažai tampa vienu nauju dažu, o jo spalva yra ne „trečias daiktas iš lentynos“, o tų dviejų dažų pasekmė. Tyrimuose šis poslinkis aprašytas kaip judėjimas nuo spalvos kaip **nekintančios daikto savybės** prie spalvos kaip **medžiagos savybės, kurią galima pakeisti maišant** (Gallegos-Cázares ir kt., 2014).
│ +
│ +6–7 metų vaikui vieno spalvų rato schema arba dviejų paveikslėlių pora nepakanka. Ratas pateikia gatavus atsakymus (geltona + mėlyna = žalia) kaip taisyklę, kurią galima įsiminti, o dviejų paveikslėlių pora neįrodo, kad antras dažas atsirado **iš pirmųjų dviejų**. Modelis turi parodyti patį kitimą: tuos pačius tris dažus, du bakstelėjimus, susiliejusius į vieną lėkštės dažą ir tą patį rezultatą, grįžus prie tos pačios poros.
│ +
│ +## Ką rodo tyrimai
│ +
│ +**Spalvos samprata keičiasi nuo savybės iki proceso.** Gallegos-Cázares, Flores-Camacho, Calderón-Canales, Perrusquía-Máximo ir García-Rivera (2014) tyrinėjo nahuatlių kalbos bendruomenių vaikų idėjas apie spalvas ir jų maišymą. Iš atsakymų jie sudarė du modelius: 1 modelis — spalvos yra nekintančios esybės ir daiktų savybės; 2 modelis — spalva yra medžiagos ar daikto savybė, kurią galima pakeisti maišant. Tai ne amžiaus pakopa, o paaiškinimų struktūra: vaikas gali pereiti nuo vieno modelio prie kito, kai turi progą pamatyti patį maišymo veiksmą ir jo padarinį.
│ +
│ +**Prieš mokymą vaikai rezultatą aiškina „stipresniu“ dažu ar šalimais esančiais daiktais.** Gallegos-Cázares, Flores-Camacho ir Calderón-Canales (2009) aprašė ikimokyklinio amžiaus vaikų paaiškinimus apie spalvų maišymą prieš ir po mokymo sekos (EduCienPre). Tarp vaikų paaiškinimų buvo tokių, kuriuose rezultato spalva priskiriama šalia esantiems objektams arba tam, kad **maišant lieka stipriausias dažas**. Po mokymo sekos vaikai dažniau įvardijo patį maišymo veiksmą kaip pastebėto spalvos pokyčio priežastį. Tyrimo aplinkybės: 254 vaikai dalyvavo šešių mėnesių intervencijoje; spalvų temai buvo skirti penki užsiėmimai, o spalvų temai buvo kalbinti 24 vaikai (12 mergaičių ir 12 berniukų). Praktinė išvada platformai: svarbu ne tik pasakyti rezultatą, bet leisti vaikui **pačiam pakeisti spalvą ir susieti veiksmą su pasekme**.
│ +
│ +**5–6 metų vaikai su maišymu jau susiduria, bet antrines spalvas painioja dažniau.** Melniczuk, Nguyen, Tran ir Glonner (2025) su 5–6 metų vaikais bandė interaktyvias, rankomis valdomas priemones spalvų teorijai. 36 vaikų tyrimuose 55,6 % vaikų maišymo dar nepažinojo, o klysdami jie dažniau klydo maišydami **antrines** spalvas negu pirminius dažus. Autorės išskiria tiesioginio, kūnu patiriamo manipuliavimo naudą: vaikui lengviau, kai dažus galima paimti ir sujungti, o ne tik perskaityti lentelę. Ekrane rankų jutimo nėra, todėl modelis turi kompensuoti tuo, ką gali: vienu tiesioginiu bakstelėjimu paimti du dažus ir iškart pamatyti jų rezultatą; tikras dažų maišymas lieka mokytojo veiklai.
│ +
│ +**Programa maišymą numato 1–2 klasei.** NŠA (2024) rekomendacijose dailės tarpdalykinėje temoje „Saugus elgesys“ sakoma: 1–2 klasės mokiniai „mokosi saugiai tapyti guašu ir akvarele, maišyti įvairias spalvas tarpusavyje, uždėti baltą dažą ant tamsių spalvų (guaše) ir lieti šlapias akvareles, išgauti ryškesnius ir švelnesnius spalvų perėjimus, išgauti naujų spalvų“ (`sources/pradinio-bp-rekomendacijos-2024.txt:10732–10734`). 1–2 kl. reikšminiai žodžiai mini „spalvos … ir atspalviai“ ir „Tapyba: paveikslas, akvarelė, guašas, … spalvos ir atspalviai, …, paletė“ (`:13576`, `:13583`).
│ +
│ +## Ką tai reiškia SUPRASK platformai
│ +
│ +1. **Trys dažai ir trys poros, ne spalvų ratas.** Trys dažai (geltoni, raudoni, mėlyni) yra mažiausias rinkinys, iš kurio gaunamos visos trys naujos spalvos. Vaikas renkasi **porą**, o ne atskirą spalvą; poros tvarka nieko nekeičia, o kiekviena pora turi vieną rezultatą. Jokių „pirminių“ ir „antrinių“ terminų 1 klasėje: tik dažų ir spalvų vardai.
│ +2. **Spėjimas prieš maišymą ir jo palyginimas.** Vaikas, padėjęs du dažus į lėkštę, pirma pasako, kokia spalva išeis, ir tik tada spaudžia „Maišyti“. Tai užfiksuoja vaiko nuostatą (pvz., „liks geltona“ arba „bus oranžinė“) prieš jam pamatant rezultatą, todėl palyginimas gali ją parodyti, o ne vien pateikti teisingą atsakymą. Spėjimas užrakinamas iš karto pasirinkus, kad jo nebūtų galima pataisyti mačius rezultatą (LL-331).
│ +3. **Tas pats maišymas yra kontrolinis bandymas.** Grįžus prie jau matytos poros, gaunama lygiai ta pati spalva; ta pati pora patepta atvirkštine tvarka duoda tą patį rezultatą. Būtent taip paneigiama nuostata „vienas dažas nugali“ ir „svarbu, kuris pirmiau“.
│ +4. **Rezultatas išvedamas iš konfigūracijos, ne iš kodo.** Spėjimo mygtukai ir rezultato žodis imami iš tų pačių `mixes[]` įrašų; jei porų trūksta arba rezultatas sutampa su vienu iš dažų, komponentas rašo `console.error` ir rodo pranešimą apie nesuderintą modelį, o ne vaikui klaidingą būseną (LL-33).
│ +5. **Vienas kintamasis — dažų pora.** Lėkštė, dažų dėžutės vieta, dažų kiekis ir figūros dydis nekinta. Baltas dažas modelyje nevaizduojamas: tai antra taisyklė (pašviesinimas, ne naujos spalvos gavimas), todėl jis lieka praplėtimo užduotyje ir mokytojo veikloje. Taip pat neįvedami kiekiai — modelis maišo po lygiai ir nesako, kad „daugiau geltono“ duoda kitokį atspalvį.
│ 

… PRALEISTA 13874 SIMBOLIŲ IŠ 31874 (įrankių išklotinės) — visa ataskaita: agents/work/metodininkas/01007/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

ixes[].result` ir `mixes[].label` („Žalia“, „Oranžinė“, „Violetinė“), todėl spėjimo žymė ir rezultato žymė negali išsiskirti (LL-33). Kol spėjimas nepasirinktas, „Maišyti“ yra ne `disabled`, o `aria-disabled="true"`; paspaudus sakoma `locked` („Pirma spėk, tada maišyk.“) ir fokusas perkeliamas į pirmą spėjimo mygtuką (LL-04, LL-32). Pasirinkus spėjimą, spėjimo mygtukai **iš karto užrakinami** (`aria-disabled="true"`, `aria-pressed="true"`); paspaudus bet kurį kitą, `api.note` sako `guessLocked` („Spėjimas jau užrakinytas.“) ir būsena nesikeičia — taip spėjimo negalima pataisyti mačius rezultatą (LL-331). „Maišyti“ tampa aktyvus. Paspaudus „Maišyti“, `api.readout` sako:
│ +
│ +- teisingas spėjimas → `guessRight_<result>`: „Taip ir yra: geltoni ir mėlyni dažai duoda žalią.“
│ +- neteisingas spėjimas → `guessWrong_<guessed>_<result>`: „Tu sakei oranžinė. O geltoni ir mėlyni dažai duoda žalią.“
│ +
│ +Nė vienas spėjimas nevadinamas klaida, netrinamas ir nedraudžiama bandyti dar kartą; „Iš naujo“ išvalo spėjimą ir grąžina pradžią. Porą galima kartoti; tada spėjama iš naujo, o rezultatas vėl tas pats `hex` ir tas pats `symbol_*` sakinys, `api.note` sako `sameMix`. Pora atvirkštine tvarka (mėlyni tada geltoni) suskaičiuojama kaip ta pati pora.
│ +
│ +**Simuliacijos specifikacija.** Komponentas `du-dazai-nauja-spalva`, failas `assets/js/sims/daile.js` (tas pats failas kaip M-06, M-18, M-21, M-26; ten jau importuojamas `art.js`). Registracija `SIMS` bloke eilute `"du-dazai-nauja-spalva": duDazaiNaujaSpalva,`. `config`:
│ +
│ +```json
│ +{
│ +  "paints": [
│ +    { "id": "geltonas", "label": "Geltoni dažai", "hex": "#f2c33c" },
│ +    { "id": "raudonas", "label": "Raudoni dažai", "hex": "#d9534f" },
│ +    { "id": "melynas", "label": "Mėlyni dažai", "hex": "#4a7fbf" }
│ +  ],
│ +  "mixes": [
│ +    { "pair": ["geltonas", "melynas"], "result": "zalia", "label": "Žalia", "hex": "#57a05a" },
│ +    { "pair": ["raudonas", "geltonas"], "result": "oranzine", "label": "Oranžinė", "hex": "#e68a2e" },
│ +    { "pair": ["raudonas", "melynas"], "result": "violetine", "label": "Violetinė", "hex": "#8a5cb8" }
│ +  ],
│ +  "sentences": {
│ +    "start": "Pasirink du skirtingus dažus.",
│ +    "startNote": "Bakstelėk vieną dažą, paskui kitą.",
│ +    "pickSecond": "Pasirink antrą dažą.",
│ +    "pickSecondNote": "Du dažai dar nesumaišyti.",
│ +    "samePaint": "Šis dažas jau pasirinktas. Pasirink kitą.",
│ +    "guessPrompt": "Pirma spėk, kokia spalva išeis.",
│ +    "guessNote": "Spėk prieš maišydamas. Spalva dar nesumaišyta.",
│ +    "locked": "Pirma spėk, tada maišyk.",
│ +    "guessDone": "Spėjimas įrašytas. Dabar spausk „Maišyti“.",
│ +    "guessDoneNote": "Tavo spėjimas užrakinytas.",
│ +    "guessLocked": "Spėjimas jau užrakinytas.",
│ +    "result_zalia": "Geltoni ir mėlyni dažai duoda žalią.",
│ +    "note_zalia": "Žalia gaunama iš geltonų ir mėlynų dažų.",
│ +    "result_oranzine": "Raudoni ir geltoni dažai duoda oranžinę.",
│ +    "note_oranzine": "Oranžinė gaunama iš raudonų ir geltonų dažų.",
│ +    "result_violetine": "Raudoni ir mėlyni dažai duoda violetinę.",
│ +    "note_violetine": "Violetinė gaunama iš raudonų ir mėlynų dažų.",
│ +    "guessRight_zalia": "Taip ir yra: geltoni ir mėlyni dažai duoda žalią.",
│ +    "guessWrong_oranzine_zalia": "Tu sakei oranžinė. O geltoni ir mėlyni dažai duoda žalią.",
│ +    "guessWrong_violetine_zalia": "Tu sakei violetinė. O geltoni ir mėlyni dažai duoda žalią.",
│ +    "guessRight_oranzine": "Taip ir yra: raudoni ir geltoni dažai duoda oranžinę.",
│ +    "guessWrong_zalia_oranzine": "Tu sakei žalia. O raudoni ir geltoni dažai duoda oranžinę.",
│ +    "guessWrong_violetine_oranzine": "Tu sakei violetinė. O raudoni ir geltoni dažai duoda oranžinę.",
│ … omitted 80 diff line(s) across 1 additional file(s)/section(s)
│ research/wiki/grades/01/metodai.md
│ @@ -3,7 +3,7 @@
│  tipas: metodai
│  klase: 1
│  amzius: "6–7"
│ -atnaujinta: 2026-12-18
│ +atnaujinta: 2026-12-19
│  ---
│
│  # 1 klasės metodai
│ agents/proposals/2026-12-19-metodininkas-du-dazai.json
│ @@ -0,0 +1,23 @@
│ +{
│ +  "role": "metodininkas",
│ +  "run_id": 1007,
│ +  "created": "2026-12-19T08:42:00+02:00",
│ +  "type": "metodas",
│ +  "title": "M-27 — Du dažai gimdo naują spalvą: trys poros iš trijų dažų",
│ +  "body": "1 klasės dailės programoje 1–2 klasei tiesiogiai numatyta maišyti spalvas, uždėti baltą dažą ant tamsių spalvų ir išgauti naujų spalvų (`sources:10732–10734`), bet iki šiol nė vienas dailės modulis (01–07) nemoko maišymo: numeris 08 laisvas. Siūlau M-27: vaikas paletėje turi tik tris dažus — geltonus, raudonus ir mėlynus —, baksteli du skirtingus dažus, lėkštėje mato du atskirus taškus, pirma spėja spalvą, tada spaudžia „Maišyti“ ir palygina spėjimą su rezultatu; geltoni + mėlyni duoda žalią, raudoni + geltoni — oranžinę, raudoni + mėlyni — violetinę. Tas pats maišymas visada duoda tą pačią spalvą, poros tvarka nevertinga, o iš tų pačių trijų dažų gaunamos visos trys naujos spalvos. Privalomas spėjimas užrakinamas iš karto pasirinkus (LL-331), o pamačius visas tris poras pasirodo taisyklės kortelė „Du dažai gimdo naują spalvą.“ / „Tas pats maišymas visada duoda tą pačią spalvą.“ Baltas dažas lieka praplėtimo užduotyje ir mokytojo veikloje, kad simuliacijoje liktų vienas kintamasis; visa specifikacija su 40 `sentences` raktų, 12 būsenų, 360 px geometrija, 4 užduotimis ir 7 modelio ribomis yra `research/wiki/grades/01/metodai.md` M-27 ir `research/wiki/foundations/maisymas-ir-nauja-spalva.md`.",
│ +  "target": "content/lt/grade-01/daile/08-du-dazai-gimdo-nauja-spalva.json",
│ +  "priority": "high",
│ +  "status": "new",
│ +  "evidence": [
│ +    "agents/proposals/2026-12-19-ideator-du-dazai-gimdo-nauja-spalva.json — ideatoriaus #1006 temos pasiūlymas (#141604); target `content/lt/grade-01/daile/08-du-dazai-gimdo-nauja-spalva.json`; `content/lt/grade-01/daile/` yra 01–07, 08 laisvas, `content/lt/grade-01/index.json` dailės kryptis turi 7 modulius, `content/lt/grade-01/path.json` — 121 įrašą (patikrinta 2026-12-19).",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:10732–10734 — NŠA (2024), dailė, tarpdalykinė tema 14.4 „Saugus elgesys“: 1–2 klasė „Mokosi saugiai tapyti guašu ir akvarele, maišyti įvairias spalvas tarpusavyje, uždėti baltą dažą ant tamsių spalvų (guaše) ir lieti šlapias akvareles, išgauti ryškesnius ir švelnesnius spalvų perėjimus, išgauti naujų spalvų (1-2 klasė)“.",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:13576 ir :13583 — 1–2 kl. reikšminiai žodžiai: „spalvos (gryna, šilta, šalta, balta, juoda, pilka…) ir atspalviai“; „Tapyba: paveikslas, akvarelė, guašas… spalvos ir atspalviai, monotipija, molbertas, teptukai, paletė“.",
│ +    "research/wiki/grades/01/metodai.md — M-27 (šis paleidimas, 2849 eilutė): seka, 12 simuliacijos būsenų, konfigūracija su 40 `sentences` raktų, 360 px geometrija, 4 užduotys, 7 modelio ribos, patikra; frontmatter `atnaujinta: 2026-12-19`.",
│ +    "research/wiki/foundations/maisymas-ir-nauja-spalva.md — naujas foundations įrašas (šis paleidimas) ir nuoroda `research/wiki/foundations/README.md`.",
│ +    "Gallegos-Cázares, L., Flores-Camacho, F., Calderón-Canales, E., Perrusquía-Máximo, E., & García-Rivera, B. E. (2014). Children's Models about Colours in Nahuatl-Speaking Communities. Research in Science Education, 44, 699–725. https://doi.org/10.1007/s11165-014-9399-9 — 1 modelis (spalva kaip nekintanti daikto savybė) → 2 modelis (spalva kaip medžiagos savybė, keičiama maišant).",
│ +    "Gallegos-Cázares, L., Flores-Camacho, F., & Calderón-Canales, E. (2009). Preschool science learning: The construction of representations and explanations about color, shadows, light and images. Review of Science, Mathematics and ICT Education, 3(1), 49–73. https://doi.org/10.26220/rev.121 — EduCienPre: 254 vaikai, spalvų temai 24 kalti vaikai; prieš mokymą rezultatas aiškinamas šalia esančiais daiktais arba „stipriausiu“ dažu, po mokymo dažniau įvardijamas maišymo veiksmas.",
│ +    "Melniczuk, A., Nguyen, H.-A., Tran, P. T., & Glonner, A. J. (2025). Investigating Embodied Collaborative Manipulations to Enhance Young Children's Learning of Color Theory. IDC '25, 636–657. https://doi.org/10.1145/3713043.3728837 — 5–6 m. vaikai, 36 vaikų tyrimai, 55,6 % maišymo nepažinojo, daugiau klaidų su antrinėmis spalvomis; rankomis valdomos priemonės palaikė įsitraukimą ir refleksiją.",
│ +    "Modulio juodraštis (laikinai įrašytas, po patikros ištrintas): `validate_content.check_module` → 1 laukiama klaida („simuliacija „du-dazai-nauja-spalva“ neegzistuoja registre“), 0 įspėjimų; `check_language.check_module` → 0 radinių; ilgiausias vaikui rodomas atskiras sakinys — 10 žodžių; atsakymų indeksai [1, 2, 0, 2]; `hint_leaks_option` → 0 visose 4 užduotyse; `svietimas_step_problems` → 0; teksto kiekis 56 žodžiai (1 kl. riba 60); `title` 34, `subtitle` 56, `big_idea` 100 simboliai.",
│ +    "Repozitorijos vartai po darbo (tikra išvestis, 2026-12-19): `validate_content.py --grade 1 --strict` → 0 klaidų, 0 įspėjimų, rc 0; `check_language.py --grade 1 --strict` → 121 modulis, 0 klaidų, 0 įspėjimų, 75 pastabos, rc 0; `check_docs_facts.py` → 0/0, sutampa su failais; `check_agents.py` → 15 vaidmenų, 0 klaidų (2 seni įspėjimai), rc 0; `check_refs.py` → visos 27 nuorodos gyvos, rc 0; `check_art.py` → 10 sim failų naudoja art.js, legacy 1, rc 0; `check_ui.py` → 0/0, rc 0; `check_lessons.py` → 338 įrašai, rc 0."
│ +  ]
│ +}
M-27 „Du dažai gimdo naują spalvą“ paruoštas pagal ideatoriaus pasiūlymą #141604; tikslo failas dar nesukurtas (tai kūrėjo darbas), todėl `ĮGYVENDINTA` nerašau.

Sukurta / pakeista:
- agents/proposals/2026-12-19-metodininkas-du-dazai.json (metodas, target `content/lt/grade-01/daile/08-du-dazai-gimdo-nauja-spalva.json`)
- research/wiki/grades/01/metodai.md — M-27 (152 eilutės; atnaujinta data 2026-12-19)
- research/wiki/foundations/maisymas-ir-nauja-spalva.md (naujas įrašas, 4 šaltiniai su DOI)
- research/wiki/foundations/README.md (nuoroda į naują įrašą)

Metodo esmė: paletėje trys dažai (geltoni, raudoni, mėlyni), vaikas baksteli du skirtingus dažus, lėkštėje mato du atskirus taškus, pirma spėja, tada spaudžia „Maišyti“ ir palygina spėjimą su rezultatu: geltoni + mėlyni → žalia, raudoni + geltoni → oranžinė, raudoni + mėlyni → violetinė. Pora nevertinga, tas pats maišymas visada duoda tą pačią spalvą; spėjimas užrakinamas iš karto pasirinkus (LL-331). Pamačius visas tris poras atsiranda taisyklės kortelė. Baltas dažas lieka 4 praplėtimo užduotyje ir mokytojo veikloje, kad simuliacijoje būtų vienas kintamasis. Pateikta 12 būsenų, config su 40 `sentences` raktų, 360 px geometrija, 4 užduotys (viena optional), 7 modelio ribos ir 5 klaidingos nuostatos. Šaltiniai: NŠA 2024 (sources:10732–10734, :13576, :13583), Gallegos-Cázares ir kt. 2014 (DOI 10.1007/s11165-014-9399-9), Gallegos-Cázares ir kt. 2009 (DOI 10.26220/rev.121), Melniczuk ir kt. 2025 (DOI 10.1145/3713043.3728837).

Patikra (tikra išvestis):
- modulio juodraštis (laikinai įrašytas, po patikros ištrintas): validate_content.check_module → 1 laukiama klaida („simuliacija „du-dazai-nauja-spalva“ neegzistuoja registre“), 0 įspėjimų; check_language.check_module → 0 radinių; ilgiausias vaikui rodomas atskiras sakinys 10 žodžių; atsakymų indeksai [1, 2, 0, 2]; hint_leaks_option → 0 visose 4 užduotyse; svietimas_step_problems → 0; teksto kiekis 56 žodžiai (1 kl. riba 60)
- validate_content.py --grade 1 --strict → 0 klaidų, 0 įspėjimų, rc 0
- check_language.py --grade 1 --strict → 121 modulis, 0 klaidų, 0 įspėjimų, 75 pastabos, rc 0
- check_docs_facts.py → 0/0; check_agents.py → 15 vaidmenų, 0 klaidų (2 seni įspėjimai); check_refs.py → 27 nuorodos gyvos; check_art.py → 10 sim failų naudoja art.js, legacy 1; check_ui.py → 0/0; check_lessons.py → 338 įrašai

Naujos pamokos nepridėjau — šiame darbe vaiko matomo defekto nerasta.

Neliesta: content/**, assets/**, docs/**, AGENTS.md, scripts/** (dailės modulio kūrimas ir simuliacijos registravimas — kūrėjo / simuliacijų inžinieriaus darbas).

## klaidos

```
session_id: local-5c1ffe6d26c30514f83f739ca84ff3df87352072198497cc00d0bd232ff67f7c
```
