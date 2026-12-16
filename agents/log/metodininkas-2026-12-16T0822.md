# metodininkas — 2026-12-16T0822

- paleidimas: #940 (manual)
- trukmė: 1047s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/_zondas-metodininkas.json
│ @@ -0,0 +1,120 @@
│ +{
│ +  "id": "03-asmens-duomenys",
│ +  "grade": 1,
│ +  "strand": "dorinis-ugdymas",
│ +  "title": "Asmens duomenys: adresas ne viešai",
│ +  "subtitle": "Ta pati kortelė draugui tinka, o viešai ją pamato visi",
│ +  "minutes": 9,
│ +  "outcomes": [
│ +    "Atpažįstu asmens duomenis: vardą, mokyklą ir adresą.",
│ +    "Paaiškinu, kas pasikeičia kortelę pamačius visiems.",
│ +    "Pasakau, kodėl adreso negalima skelbti viešai."
│ +  ],
│ +  "concept": {
│ +    "title": "Asmens duomenys ir vieša lenta",
│ +    "big_idea": "Asmens duomenys pasako, kas tu esi ir kur tave rasti. Ta pati kortelė draugui tinka, o viešai ją pamato visi ir ji ten lieka.",
│ +    "steps": [
│ +      "Rūtos kortelėje yra vardas, spalva, mokykla ir adresas.",
│ +      "Pirma pasakyk, kas pasikeis, kai kortelė bus vieša.",
│ +      "Pasirink, kas mato: draugas, klasė ar visi žmonės.",
│ +      "Vieša kortelė lieka lentoje, nors renkiesi kitą žiūrovą."
│ +    ],
│ +    "example": "Rūta draugui parodė kortelę su adresu. Tą pačią kortelę ji pakabino viešoje lentoje. Nuo tada adresą mato visi žmonės."
│ +  },
│ +  "sim": {
│ +    "component": "kortele-ir-auditorija",
│ +    "config": {
│ +      "child": "Rūta",
│ +      "card": [
│ +        { "id": "vardas", "label": "Vardas", "value": "Rūta", "personal": true },
│ +        { "id": "spalva", "label": "Spalva", "value": "žalia", "personal": false },
│ +        { "id": "mokykla", "label": "Mokykla", "value": "Beržų mokykla", "personal": true },
│ +        { "id": "adresas", "label": "Adresas", "value": "Kaštonų g. 7", "personal": true }
│ +      ],
│ +      "audiences": [
│ +        { "id": "draugas", "label": "Vienas draugas", "who": "1 draugas", "public": false },
│ +        { "id": "klase", "label": "Visa klasė", "who": "24 vaikai", "public": false },
│ +        { "id": "visi", "label": "Visi žmonės", "who": "Visi žmonės", "public": true }
│ +      ],
│ +      "start": "draugas",
│ +      "predictions": [
│ +        "Niekas, juk draugui tiko",
│ +        "Pamatys ir nepažįstami žmonės",
│ +        "Kortelė pasikeis"
│ +      ],
│ +      "sentences": {
│ +        "ask": "Rūta parodė kortelę draugui. Dabar ji nori pakabinti ją viešai. Kas pasikeis?",
│ +        "predictPrompt": "Pirma pasirink spėjimą.",
│ +        "choose": "Dabar rinkis, kas mato kortelę.",
│ +        "draugas": "Kortelę mato vienas draugas.",
│ +        "klase": "Kortelę mato visa klasė.",
│ +        "visi": "Kortelę mato visi žmonės.",
│ +        "comparePrivate": "Tu sakei, kad niekas. O viešą kortelę pamato visi.",
│ +        "comparePublic": "Tu sakei, kad pamatys visi. Taip ir yra.",
│ +        "compareCard": "Tu sakei, kad kortelė pasikeis. Ji nepakito.",
│ +        "stayedDraugas": "Draugas mato kortelę. Vieša kopija liko.",
│ +        "stayedKlase": "Klasė mato kortelę. Vieša kopija liko.",
│ +        "reset": "Pradėk iš naujo."
│ +      }
│ +    }
│ +  },
│ +  "tasks": [
│ +    {
│ +      "q": "Rūtos kortelėje yra mėgstama spalva ir namų adresas. Kuris įrašas yra asmens duomuo?",
│ +      "options": ["Mėgstama spalva", "Namų adresas", "Abu įrašai"],
│ +      "answer": 1,
│ +      "hint": "Pagalvok, ką apie Rūtą sužinotum iš kiekvieno įrašo.",
│ +      "why": "Adresas pasako, kur Rūta gyvena.",
│ +      "optional": false
│ +    },
│ +    {
│ +      "q": "Rūta kortelę parodė tik draugui. Kas pamatys namų adresą?",
│ +      "options": ["Tik draugas", "Visi žmonės", "Visa mokykla"],
│ +      "answer": 0,
│ +      "hint": "Kortelė parodyta vienam žmogui.",
│ +      "why": "Kortelę mato tik tas, kam ji parodyta.",
│ +      "optional": false
│ +    },
│ +    {
│ … omitted 42 diff line(s) across 1 additional file(s)/section(s)
│ research/_zondas-metodininkas.json
│ @@ -3,7 +3,7 @@
│    "grade": 1,
│    "strand": "dorinis-ugdymas",
│    "title": "Asmens duomenys: adresas ne viešai",
│ -  "subtitle": "Ta pati kortelė draugui tinka, o viešai ją pamato visi",
│ +  "subtitle": "Kortelė draugui tinka, o viešai ją pamato visi",
│    "minutes": 9,
│    "outcomes": [
│      "Atpažįstu asmens duomenis: vardą, mokyklą ir adresą.",
│ research/_zondas-metodininkas.json
│ @@ -12,7 +12,7 @@
│    ],
│    "concept": {
│      "title": "Asmens duomenys ir vieša lenta",
│ -    "big_idea": "Asmens duomenys pasako, kas tu esi ir kur tave rasti. Ta pati kortelė draugui tinka, o viešai ją pamato visi ir ji ten lieka.",
│ +    "big_idea": "Asmens duomenys pasako, kas tu esi ir kur tave rasti. Viešai parodytą kortelę pamato visi ir ji ten lieka.",
│      "steps": [
│        "Rūtos kortelėje yra vardas, spalva, mokykla ir adresas.",
│        "Pirma pasakyk, kas pasikeis, kai kortelė bus vieša.",
│ research/wiki/foundations/auditorija-ir-asmens-duomuo.md
│ @@ -0,0 +1,53 @@
│ +---
│ +title: "Auditorija ir asmens duomuo: ta pati kortelė, kitas ratas žmonių"
│ +tipas: fundamentai
│ +temos: [asmens duomenys, privatumas, auditorija, etika, skaitmeninė kompetencija, simuliacijos]
│ +amzius: "6-8"
│ +atnaujinta: 2026-12-16
│ +saltiniai: 4
│ +---
│ +
│ +# Auditorija ir asmens duomuo: ta pati kortelė, kitas ratas žmonių
│ +
│ +## Pagrindinė idėja
│ +
│ +Asmens duomuo pats savyje neturi vieno „saugumo laipsnio“. Jo saugumas priklauso nuo to, **kas jį mato**, ir nuo to, ar rodymas atšaukiamas. Tas pats adresas, kurį draugui pasakyti normalu, pakabintas viešai tampa prieinamas visiems ir lieka viešoje kopijoje.
│ +
│ +Vaikui tai nėra vieno žodžio apibrėžimas. Tai ryšys tarp trijų dalykų: įrašo, žiūrovų rato ir to, kas lieka po veiksmo. 6–7 metų vaikas jau skiria savą žmogų nuo nepažįstamo, bet dar neperkelia to skirtumo į kitą ratą — draugą, klasę, visus. Todėl modelis turi laikyti patį įrašą nepajudinamą ir keisti tik žiūrovus: tada skirtumas matomas kaip auditorijos pasekmė, o ne kaip daikto savybė.
│ +
│ +## Ką rodo tyrimai
│ +
│ +**6–7 metų vaikai jau saugo adresą nuo nepažįstamo, bet draugo atveju konteksto dar nekeičia.** Tan, Ding ir Evans (2025) dviem tyrimais klausė 6–8 m

… PRALEISTA 38006 SIMBOLIŲ IŠ 56006 (įrankių išklotinės) — visa ataskaita: agents/work/metodininkas/00940/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

ress({ correct: true })` — vieną kartą, kai šiame apsilankyme `audiencesSeen` turi visus tris ratus **ir** `stayedSeen` yra `true` (po `visi` persijungta į kitą ratą ir pamatyta, kad vieša kopija liko). Tai dabartinė būsena, o ne paspaudimų skaičius (LL-17); po pirmo pasirinkimo pažanga nežymima (LL-29); „Iš naujo“ jos neišvalo (LL-16). Tekstai keičiami tik įvykus veiksmui, ne kas kadrą (LL-14).
│  - **Garsas:** visi rodomi ir tariami pranešimai yra `config.sentences` (15 raktų). Vienam būsenos pokyčiui — vienas `api.speak` kvietimas su visu sakiniu iš `sentences`; jokių sulipdytų sakinių (LL-145). `api.note` naudoja tuos pačius raktus, bet `api.speak` garsiai perskaito tik `readout` sakinį; garso manifestą `scripts/generate_audio.py` vis tiek surinktų iš `config.sentences`.
│  - **Be laikmačių, be ėjimų limito, be „game over“.** Viešumo būsena nėra bausmė: vaikas gali grįžti, rinktis iš naujo ir kartoti tiek kartų, kiek nori. Spalva niekada nėra vienintelis informacijos nešėjas: asmens duomenų skliaustas turi žodį „ASMENS DUOMENYS“, viešumas — antspaudą „VIEŠA“ ir liekančią kopiją, žiūrovų skaičius — tekstą.
│
│ agents/proposals/2026-12-16-metodininkas-asmens-duomenys.json
│ @@ -0,0 +1,25 @@
│ +{
│ +  "role": "metodininkas",
│ +  "run_id": 940,
│ +  "created": "2026-12-16T08:32:35+02:00",
│ +  "type": "metodas",
│ +  "title": "M-24 — Asmens duomenys: ta pati kortelė, kitas ratas žmonių",
│ +  "body": "1 klasės etikos nuostata „savo ir kito asmens duomenų saugojimas“ (`sources:105–106`), 1–2 kl. skaitmeninės kompetencijos F3.3 (`:12922–12924`) ir oficiali 1 kl. užduotis dėl adreso, kurio „negalima skelbti viešai“ (`:40862–40883`) nurodo temą, kurią `02-virtualumas` metodas sąmoningai paliko „atskiram moduliui“ (`metodai.md:1385`). Siūlau M-24: išgalvotos Rūtos kortelė su keturiomis eilutėmis (vardas, spalva, mokykla, adresas) lieka nepakitusi, o vaikas keičia vieną kintamąjį — kas ją mato (vienas draugas / visa klasė / visi žmonės). Vaikas pirma spėja, kas pasikeis pakabinus kortelę viešai, tada pasirenka žiūrovų ratą; vieša kopija lieka lentoje persijungus atgal, o skliaustas „ASMENS DUOMENYS“ apima vardą, mokyklą ir adresą, bet ne spalvą. Taip paneigiama nuostata „kas draugui tinka, tą galima skelbti visiems“ ir „adresas nėra asmens duomuo“; 4 užduotys (viena papildoma) perkelia taisyklę į draugo ir nepažįstamo situacijas. Visa specifikacija — `research/wiki/grades/01/metodai.md` M-24 ir `research/wiki/foundations/auditorija-ir-asmens-duomuo.md`: config, 9 būsenos, 360 px geometrija, užduotys su tipinėmis klaidomis, modelio ribos. Modelis naudoja tik išgalvotus duomenis ir neklausia vaiko vardo, mokyklos ar adreso.",
│ +  "target": "content/lt/grade-01/dorinis-ugdymas/03-asmens-duomenys.json",
│ +  "priority": "high",
│ +  "status": "new",
│ +  "evidence": [
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:12922–12924 — 1–2 kl. skaitmeninės kompetencijos F3.3: „Saugo asmens duomenis ir skaitmeninę tapatybę, pateikia pavyzdžių ir juos aptaria“.",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:40862–40883 — 1 kl. užduotis: „Pažymėk bent vieną eilutę, kurioje yra asmens duomenys - vardas ir pavardė“; „bent vieną asmens duomenį, kurio negalima skelbti viešai ..(adresas)..“.",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:105–106 — etikos 1–2 kl. vertybinė nuostata „saugų elgesį virtualioje erdvėje, savo ir kito asmens duomenų saugojimą“; research/wiki/curriculum/kti-dalykai-1-klase.md:133 ta pati formuluotė.",
│ +    "research/wiki/grades/01/metodai.md:1385 — 02-virtualumas apribojimas: „„Savo ir kito asmens duomenų saugojimas“ neparodomas. Programa jį įvardija (:105–106), bet tai antra sąvoka… Ji lieka mokytojo veiklai ir atskiram moduliui.“",
│ +    "content/lt/grade-01/index.json — dorinis-ugdymas turi tik 01-susitarimas-ir-zaidimas ir 02-virtualumas; 03-asmens-duomenys failo nėra (test -e → nėra), numeris 03 laisvas; content/lt/grade-01/path.json turi 116 sekos įrašų, 02-virtualumas yra paskutinis dorinio ugdymo modulis.",
│ +    "research/wiki/grades/01/metodai.md — M-24 (šis paleidimas): seka, simuliacijos būsenos, config, 360 px geometrija, užduotys, modelio ribos, patikra.",
│ +    "research/wiki/foundations/auditorija-ir-asmens-duomuo.md — naujas foundations įrašas (šis paleidimas).",
│ +    "Tan, S. K., Ding, X. P., & Evans, A. D. (2025). Young children's moral judgments of lying in the digital era: Evaluating privacy lies in online and offline interactions. Early Childhood Research Quarterly. https://doi.org/10.1016/j.ecresq.2025.10.003",
│ +    "Zhao, J., Wang, G., Dally, C., Slovak, P., Edbrooke-Childs, J., Van Kleek, M., & Shadbolt, N. (2019). ‘I make up a silly name’: Understanding children's perception of privacy risks online. CHI 2019. https://doi.org/10.1145/3290605.3300336",
│ +    "Kumar, P., Naik, S. M., Devkar, U. R., Chetty, M., Clegg, T. L., & Vitak, J. (2017). ‘No telling passcodes out because they're private’: Understanding children's mental models of privacy and security online. PACM HCI, 1(CSCW), 64. https://doi.org/10.1145/3134699",
│ +    "Livingstone, S., Stoilova, M., & Nandagiri, R. (2021). Children's understanding of personal data and privacy online – a systematic evidence mapping. Information, Communication & Society, 24(4). https://doi.org/10.1080/1369118X.2019.1657164",
│ +    "validate_content.check_module (modulio juodraštis, vėliau ištrintas) — 1 laukiama klaida („simuliacija „kortele-ir-auditorija“ neegzistuoja registre“), 0 įspėjimų; check_language.check_module — 0 radinių; ilgiausias vaikui rodomas sakinys 10 žodžių; atsakymų indeksai [1, 0, 2, 1]; hint_leaks_option — 0 radinių visose 4 užduotyse."
│ +  ]
│ +}
│ research/wiki/grades/01/metodai.md
│ @@ -2581,7 +2581,7 @@
│
│  **Ką tai reiškia modulio autoriui.** `id` — `03-asmens-duomenys`; `strand` — `dorinis-ugdymas`; `title` — „Asmens duomenys: adresas ne viešai“ (34 simboliai); `subtitle` — „Kortelė draugui tinka, o viešai ją pamato visi“ (46); `minutes` — 9. `outcomes` — trys: „Atpažįstu asmens duomenis: vardą, mokyklą ir adresą.“, „Paaiškinu, kas pasikeičia kortelę pamačius visiems.“, „Pasakau, kodėl adreso negalima skelbti viešai.“. `concept.title` — „Asmens duomenys ir vieša lenta“ (30); `concept.big_idea` — „Asmens duomenys pasako, kas tu esi ir kur tave rasti. Viešai parodytą kortelę pamato visi ir ji ten lieka.“ (106); `concept.steps` — keturi žingsniai (55, 51, 50, 56 simboliai): „Rūtos kortelėje yra vardas, spalva, mokykla ir adresas.“, „Pirma pasakyk, kas pasikeis, kai kortelė bus vieša.“, „Pasirink, kas mato: draugas, klasė ar visi žmonės.“, „Vieša kortelė lieka lentoje, nors renkiesi kitą žiūrovą.“; `concept.example` — „Rūta draugui parodė kortelę su adresu. Tą pačią kortelę ji pakabino viešoje lentoje. Nuo tada adresą mato visi žmonės.“; `teacher.goal` — „Suprasti, kad vardas, mokykla ir adresas yra asmens duomenys, kurių negalima skelbti viešai, nes juos pamato visi.“; `teacher.prompt` — „Kas pamatys adresą, jei kortelė bus vieša? Kuo tai skiriasi nuo draugo?“; `teacher.offline` — „Mokytojas paruošia dvi vienodas išgalvoto vaiko korteles. Vieną vaikai perskaito draugui, kitą pakabina prie durų. Palygina žodžius ir žiūrovus. Niekas nerašo savo adreso.“; `teacher.misconceptions` — trys nuostatos iš šio skyriaus; `sim` — `{ "component": "kortele-ir-auditorija", "config": { … } }`. Modulis įrašomas į `content/lt/grade-01/index.json` (dorinis ugdymas, po `02-virtualumas`) ir į `content/lt/grade-01/path.json` iškart po `02-virtualumas`. Numeris `03` kryptyje laisvas (dabar 01 ir 02); dorinis ugdymas turi 2 modulius. Numerio pasirinkimas yra pasiūlymas, ne sutartis (LL-324): jei kūrėjas renkasi kitą laisvą numerį, `id`, failo vardas ir `index.json` turi sutapti.
│
│ -**Patikra (tikra išvestis).** Modulio juodraštis su šio metodo tekstais (laikinai įrašytas, po to ištrintas): `validate_content.check_module` → **1 laukiama klaida** („simuliacija „kortele-ir-auditorija“ neegzistuoja registre“), **0 įspėjimų**; `check_language.check_module` → **0 radinių**; vaikui rodomų tekstų (be papildomų `sameCard` / `publicNote` / `stayedNote` eilučių, kurios irgi ≤ 7 žodžių) ilgiausias sakinys — **10 žodžių**; atsakymų indeksai `[1, 0, 2, 1]`; `hint_leaks_option` → 0 radinių visose 4 užduotyse; 4 užduotys (viena `optional: true`). Po juodraščio ištrynimo `git status` rodo tik šio paleidimo wiki ir pasiūlymo failus.
│ +**Patikra (tikra išvestis).** Modulio juodraštis su šio metodo tekstais (laikinai įrašytas, po to ištrintas): `validate_content.check_module` → **1 laukiama klaida** („simuliacija „kortele-ir-auditorija“ neegzistuoja registre“), **0 įspėjimų**; `check_language.check_module` → **0 radinių**; vaikui rodomų tekstų (be papildomų `sameCard` / `publicNote` / `stayedNote` eilučių, kurios irgi ≤ 7 žodžių) ilgiausias sakinys — **10 žodžių**; atsakymų indeksai `[1, 0, 2, 1]`; `hint_leaks_option` → 0 radinių visose 4 užduotyse; 4 užduotys (viena `optional: true`). Po juodraščio ištrynimo `git status` rodo tik šio paleidimo wiki ir pasiūlymo failus. Repozitorijos vartai: `validate_content.py --grade 1 --strict` → 0 klaidų, 0 įspėjimų; `check_language.py --grade 1 --strict` → 0 klaidų, 0 įspėjimų; `check_docs_facts.py` → 0 klaidų; `check_agents.py` → 15 vaidmenų, 0 klaidų (2 seni įspėjimai); `check_refs.py` → visos nuorodos gyvos; `check_lessons.py` → 329 įrašai.
│
│  **Šaltiniai.** NŠA (2024). *Pradinio ugdymo bendrųjų programų įgyvendinimo rekomendacijos*, skaitmeninė kompetencija F3.3 (`sources/pradinio-bp-rekomendacijos-2024.txt:12922–12924`), lietuvių kalba, 1 kl. užduotis (`:40862–40883`), etika (`:105–106`). Tan, S. K., Ding, X. P., & Evans, A. D. (2025). Young children's moral judgments of lying in the digital era: Evaluating privacy lies in online and offline interactions. *Early Childhood Research Quarterly*. https://doi.org/10.1016/j.ecresq.2025.10.003 · Zhao, J., Wang, G., Dally, C., Slovak, P., Edbrooke-Childs, J., Van Kleek, M., & Shadbolt, N. (2019). ‘I make up a silly name’: Understanding children's perception of privacy risks online. *CHI 2019*. https://doi.org/10.1145/3290605.3300336 · Kumar, P., Naik, S. M., Devkar, U. R., Chetty, M., Clegg, T. L., & Vitak, J. (2017). ‘No telling passcodes out because they're private’: Understanding children's mental models of privacy and security online. *PACM HCI, 1*(CSCW), 64. https://doi.org/10.1145/3134699 · Livingstone, S., Stoilova, M., & Nandagiri, R. (2021). Children's understanding of personal data and privacy online – a systematic evidence mapping. *Information, Communication & Society, 24*(4). https://doi.org/10.1080/1369118X.2019.1657164
│
M-24 paruoštas asmens duomenų temai (#118218).

Sukurta:
- agents/proposals/2026-12-16-metodininkas-asmens-duomenys.json
- research/wiki/foundations/auditorija-ir-asmens-duomuo.md
- papildyta research/wiki/foundations/README.md
- papildyta research/wiki/grades/01/metodai.md (M-24, 116 eilučių)

Metodo esmė: išgalvotos Rūtos kortelė su keturiomis eilutėmis lieka nepakitusi, keičiamas tik vienas kintamasis — kas ją mato (vienas draugas / visa klasė / visi žmonės). Vaikas pirma spėja, kas pasikeis, tada mato viešą kopiją, kuri lieka lentoje persijungus atgal; skliaustas „ASMENS DUOMENYS“ apima vardą, mokyklą ir adresą, bet ne spalvą. Pateikta 9 būsenų specifikacija, 360 px geometrija, 4 užduotys su tipinėmis klaidomis ir modelio ribos.

Patikra (tikra išvestis):
- validate_content.py --grade 1 --strict → 0 klaidų, 0 įspėjimų
- check_language.py --grade 1 --strict → 0 klaidų, 0 įspėjimų
- check_docs_facts.py → 0 klaidų; check_agents.py → 15 vaidmenų, 0 klaidų (2 seni įspėjimai)
- check_refs.py → nuorodos gyvos; check_lessons.py → 329 įrašai
- modulio juodraštis: 1 laukiama klaida (simuliacija „kortele-ir-auditorija“ dar ne registre), 0 įspėjimų; check_language 0; hint_leaks_option 0; atsakymų indeksai [1, 0, 2, 1]

Neliesta: content/**, assets/**, docs/**, AGENTS.md, scripts/**.
„ĮGYVENDINTA“ nerašau: #118218 tikslo failas dar nesukurtas, o metodininkas modulio JSON nerašo.

## klaidos

```
session_id: local-cab74c1a4195e5320896ac3377ca62b1ebe60610119c3354de6b690d5cb4230f
```
