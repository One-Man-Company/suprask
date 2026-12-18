# metodininkas — 2026-12-18T0823

- paleidimas: #986 (manual)
- trukmė: 1811s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ content/lt/grade-01/daile/07-skulptura-turi-daug-pusiu.json
│ @@ -0,0 +1,141 @@
│ +{
│ +  "id": "07-skulptura-turi-daug-pusiu",
│ +  "grade": 1,
│ +  "strand": "daile",
│ +  "title": "Skulptūrą apžiūri iš visų pusių",
│ +  "subtitle": "Tą pačią molio katę pasukus atsiranda kita pusė",
│ +  "minutes": 9,
│ +  "outcomes": [
│ +    "Pasuku skulptūrą ir pasakau, ką matau iš trijų pusių.",
│ +    "Suskaičiuoju, kiek akių matyti iš kiekvienos pusės.",
│ +    "Paaiškinu, kodėl pasukus paveikslą vaizdas nesikeičia."
│ +  ],
│ +  "concept": {
│ +    "title": "Skulptūra turi kelias puses",
│ +    "big_idea": "Skulptūra yra erdvinis daiktas. Pasukus tą pačią molio katę matai kitą pusę. Iš priekio matyti tik dalis jos.",
│ +    "steps": [
│ +      "Pirma spėk, kiek akių matysi iš šono.",
│ +      "Pasuk katę: priekis, šonas, nugara.",
│ +      "Kiekvienoje pusėje perskaityk, kas matyti, o kas paslėpta.",
│ +      "Palygink: ta pati katė, o matoma kita pusė."
│ +    ],
│ +    "example": "Molio katė stovi ant sukamo padėklo. Pasukus ją šonu, vietoj veido matyti viena akis ir uodega."
│ +  },
│ +  "sim": {
│ +    "component": "skulptura-is-pusiu",
│ +    "config": {
│ +      "start": "priekis",
│ +      "objectLabel": "Ta pati molio katė",
│ +      "views": [
│ +        {
│ +          "id": "priekis",
│ +          "label": "Priekis",
│ +          "eyes": 2,
│ +          "ears": 2,
│ +          "tail": false,
│ +          "words": ["Veidas", "Dvi akys", "Ūsai"]
│ +        },
│ +        {
│ +          "id": "sonas",
│ +          "label": "Šonas",
│ +          "eyes": 1,
│ +          "ears": 1,
│ +          "tail": true,
│ +          "words": ["Viena akis", "Viena ausis", "Uodega"]
│ +        },
│ +        {
│ +          "id": "nugara",
│ +          "label": "Nugara",
│ +          "eyes": 0,
│ +          "ears": 2,
│ +          "tail": true,
│ +          "words": ["Nugara", "Dvi ausys", "Uodega"]
│ +        }
│ +      ],
│ +      "predictions": [
│ +        { "id": "dvi", "label": "Dvi akys", "eyes": 2 },
│ +        { "id": "viena", "label": "Viena akis", "eyes": 1 },
│ +        { "id": "nulis", "label": "Nė viena akis", "eyes": 0 }
│ +      ],
│ +      "sentences": {
│ +        "guess": "Pirma spėk: iš šono kiek akių matysi?",
│ +        "locked": "Pirma pasirink spėjimą.",
│ +        "ready": "Dabar pasuk katę į kitą pusę.",
│ +        "priekis": "Priekis. Matyti veidas ir dvi akys.",
│ +        "sonas": "Šonas. Matyti viena akis ir uodega.",
│ +        "nugara": "Nugara. Veido nesimato, matyti uodega.",
│ +        "guessRight": "Taip ir yra: iš šono matyti viena akis.",
│ +        "guessWrongTwo": "Tu sakei: dvi akys. O iš šono matyti viena.",
│ +        "guessWrongNone": "Tu sakei, kad akies nesimatys. O matyti viena.",
│ +        "noteFront": "Veidas matomas iš priekio. Uodega paslėpta už kūno.",
│ +        "noteSide": "Kita akis paslėpta už galvos.",
│ +        "noteBack": "Priekyje veidas, nugaroje uodega. Molio katė ta pati.",
│ +        "sameCat": "Katė ta pati. Pasukai ją, o ne pakeitei.",
│ +        "ruleOne": "Ta pati katė.",
│ +        "ruleTwo": "Pasukus matyti kita pusė.",
│ +        "reset": "Katė vėl stovi iš priekio. Pradėk iš naujo.",
│ +        "buttonReset": "Iš naujo"
│ +      }
│ … omitted 63 diff line(s) across 1 additional file(s)/section(s)
│ content/lt/grade-01/daile/07-skulptura-turi-daug-pusiu.json
│ @@ -130,7 +130,8 @@
│      "Ten pat, 1 kl. veiklų pavyzdys „Dekoruotos ir erdvinės raidės“: „Lipdo iš molio ir plastilino“ (:2638); veikla „iš plastilino lipdo erdvines raides, jas palygina, kuo skiriasi“ (:2679–2680).",
│      "Ten pat, dailės pasiekimai 1–2 klasei: A2 „Taiko pasiūlytas dailės technikas…“ (:2701–2703); B1 „Trumpai paaiškina išmoktas dailės sąvokas…“ (:2706–2708); B3 „Atidžiai stebi dailės kūrinius…“ (:2709–2711).",
│      "Frick, A., Möhring, W., & Newcombe, N. S. (2014). Picturing perspectives: development of perspective-taking abilities in 4- to 8-year-olds. Frontiers in Psychology, 5, 386. https://doi.org/10.3389/fpsyg.2014.00386",
│ -    "Flavell, J. H., Everett, B. A., Croft, K., & Flavell, E. R. (1981). Young children's knowledge about visual perception: Further evidence for the Level 1–Level 2 distinction. Developmental Psychology, 17(1), 99–103. https://doi.org/10.1037/0012-1649.17.1.99"
│ +    "Borke, H. (1975). Piaget's mountains revisited: Changes in the egocentric landscape. Developmental Psychology, 11(2), 240–243. https://doi.org/10.1037/h0076459",
│ +    "Roberts, R. J., & Aman, C. J. (1993). Developmental differences in giving directions: Spatial frames of reference and mental rotation. Child Development, 64(4), 1258–1270. https://doi.org/10.2307/1131338"
│    ],
│    "svietimas1": [
│      "1 žingsnis — mažiau temų, daugiau gylio: viena sąvoka (skulptūra turi kelias puses), o ne dailės rūšių apžvalga.",
│ content/lt/grade-01/daile/07-skulptura-turi-daug-pusiu.json
│ @@ -97,7 +97,7 @@
│        "q": "Paveikslas su žuvele kabo ant sienos. Paslink į šoną. Ką pamatysi?",
│        "options": ["Žuvį iš nugaros", "Tą patį žuvies vaizdą", "Tuščią popierių"],
│        "answer": 1,
│ -      "hint": "Pagalvok, ar nupiešta žuvis turi nugarą.",
│ +      "hint": "Pagalvok, ar nupieštas daiktas turi nugarą.",
│        "why": "Paveikslas turi vieną vaizdą, jis nesikeičia."
│      },
│      {
│ research/wiki/foundations/skulptura-ir-ziurovo-kampas.md
│ @@ -0,0 +1,59 @@
│ +---
│ +title: "Skulptūra ir žiūrovo kampas: kas matoma iš čia, o kas paslėpta"
│ +tipas: fundamentai
│ +temos: [dailė, skulptūra, erdvė, žiūrovo kampas, perspektyva, simuliacijos]
│ +amzius: "6-8"
│ +atnaujinta: 2026-12-18
│ +saltiniai: 7
│ +---
│ +
│ +# Skulptūra ir žiūrovo kampas: kas matoma iš čia, o kas paslėpta
│ +
│ +## Pagrindinė idėja
│ +
│ +Skulptūra yra erdvinis daiktas: ji turi priekį, šonus ir nugarą, todėl vienu metu matoma tik dalis jos. Paveikslas turi vieną vaizdą: nuo žiūrėjimo kampo jis nesikeičia. 6–7 metų vaikui tas skirtumas ne akivaizdus, nes jis mato vieną kadrą ir linkęs

… PRALEISTA 57957 SIMBOLIŲ IŠ 75957 (įrankių išklotinės) — visa ataskaita: agents/work/metodininkas/00986/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

635–643. https://doi.org/10.1037/0012-1649.28.4.635",
│      "Roberts, R. J., & Aman, C. J. (1993). Developmental differences in giving directions: Spatial frames of reference and mental rotation. Child Development, 64(4), 1258–1270. https://doi.org/10.2307/1131338",
│ -    "validate_content.check_module (modulio juodraštis, vėliau ištrintas) — 1 laukiama klaida („simuliacija „skulptura-is-pusiu“ neegzistuoja registre“), 0 įspėjimų; check_language.check_module — 0 radinių; ilgiausias vaikui rodomas sakinys 10 žodžių; atsakymų indeksai [1, 0, 1, 2]; hint_leaks_option — 0 radinių visose 4 užduotyse; svietimas_step_problems — 0; teksto kiekis 54 žodžiai (1 kl. riba 60)."
│ +    "validate_content.check_module (modulio juodraštis, vėliau ištrintas) — 1 laukiama klaida („simuliacija „skulptura-is-pusiu“ neegzistuoja registre“), 0 įspėjimų; check_language.check_module — 0 radinių; ilgiausias vaikui rodomas sakinys 10 žodžių; atsakymų indeksai [1, 0, 1, 2]; hint_leaks_option — 0 radinių visose 4 užduotyse; svietimas_step_problems — 0; teksto kiekis 54 žodžiai (1 kl. riba 60).",
│ +    "research/wiki/guidelines/pamokos.md:2372–2379 — naujas LL-334: validatorius draudžiamų UI žodžių ieško visame JSON, įskaitant `sources`; todėl Flavell šaltinio antraštė su žodžiu „Level“ modulyje duoda anglicizmo klaidą. check_lessons.py → 334 įrašai."
│    ]
│  }
│ research/wiki/grades/01/metodai.md
│ @@ -2842,7 +2842,7 @@
│
│  **Ką tai reiškia modulio autoriui.** `id` — `07-skulptura-turi-daug-pusiu`; `strand` — `daile`; `title` — „Skulptūrą apžiūri iš visų pusių“ (31 simbolis); `subtitle` — „Tą pačią molio katę pasukus atsiranda kita pusė“ (47); `minutes` — 9. `outcomes` — trys: „Pasuku skulptūrą ir pasakau, ką matau iš trijų pusių.“, „Suskaičiuoju, kiek akių matyti iš kiekvienos pusės.“, „Paaiškinu, kodėl pasukus paveikslą vaizdas nesikeičia.“. `concept.title` — „Skulptūra turi kelias puses“ (26); `concept.big_idea` — „Skulptūra yra erdvinis daiktas. Pasukus tą pačią molio katę matai kitą pusę. Iš priekio matyti tik dalis jos.“ (109); `concept.steps` — keturi žingsniai iš šios sekos (37, 35, 58, 43 simboliai); `concept.example` — „Molio katė stovi ant sukamo padėklo. Pasukus ją šonu, vietoj veido matyti viena akis ir uodega.“; `teacher.goal`, `teacher.prompt`, `teacher.offline`, `teacher.misconceptions` — keturios nuostatos iš šio skyriaus; `reflect` — „Kuo molio katė iš priekio skiriasi nuo jos iš nugaros?“; `sim` — `{ "component": "skulptura-is-pusiu", "config": { … } }`. Modulis įrašomas į `content/lt/grade-01/index.json` (dailė, po `06-monotipija-atspaudas`) ir į `content/lt/grade-01/path.json` po `06-monotipija-atspaudas`. Numeris `07` kryptyje laisvas (dailėje yra 01–06); dailėje šiandien 6 moduliai. Numerio pasirinkimas yra pasiūlymas, ne sutartis (LL-324): jei kūrėjas renkasi kitą laisvą numerį, `id`, failo vardas ir `index.json` turi sutapti, o šio metodo `target` tada atnaujinamas.
│
│ -**Patikra (tikra išvestis).** Modulio juodraštis su šio metodo tekstais (laikinai įrašytas, po patikros ištrintas): `validate_content.check_module` → **1 laukiama klaida** („simuliacija „skulptura-is-pusiu“ neegzistuoja registre“), **0 įspėjimų**; `check_language.check_module` → **0 radinių**; vaikui rodomų tekstų ilgiausias sakinys — **10 žodžių** (du sakiniai, abu 10); atsakymų indeksai `[1, 0, 1, 2]`; `hint_leaks_option` → 0 radinių visose 4 užduotyse; `svietimas_step_problems` → 0; teksto kiekis (`subtitle` + `concept.steps` + `concept.big_idea`) — **54 žodžiai** (1 kl. riba 60); `title` 31, `subtitle` 47, `big_idea` 109 simboliai. **Atkreipkite dėmesį:** oficiali Flavell ir kt. (1981) šaltinio antraštė turi žodį „Level“ („Further evidence for the Level 1–Level 2 distinction“), o `validate_content.py` draudžiamų UI žodžių paiešką taiko **visam** JSON (įskaitant `sources`), todėl toks šaltinio įrašas modulyje duoda klaidą „vartotojo sąsajoje rastas anglicizmas „level““. Todėl modulio `sources` sąraše Flavell šaltinio nėra (pilna citata yra šiame metode ir `foundations/skulptura-ir-ziurovo-kampas.md`), o modulio `sources` cituoja NŠA, Frick, Borke ir Roberts. Po juodraščio ištrynimo `git status` rodo tik šio paleidimo wiki ir pasiūlymo failus.
│ +**Patikra (tikra išvestis).** Modulio juodraštis su šio metodo tekstais (laikinai įrašytas, po patikros ištrintas): `validate_content.check_module` → **1 laukiama klaida** („simuliacija „skulptura-is-pusiu“ neegzistuoja registre“), **0 įspėjimų**; `check_language.check_module` → **0 radinių**; vaikui rodomų tekstų ilgiausias sakinys — **10 žodžių** (du sakiniai, abu 10); atsakymų indeksai `[1, 0, 1, 2]`; `hint_leaks_option` → 0 radinių visose 4 užduotyse; `svietimas_step_problems` → 0; teksto kiekis (`subtitle` + `concept.steps` + `concept.big_idea`) — **54 žodžiai** (1 kl. riba 60); `title` 31, `subtitle` 47, `big_idea` 109 simboliai. **Atkreipkite dėmesį:** oficiali Flavell ir kt. (1981) šaltinio antraštė turi žodį „Level“ („Further evidence for the Level 1–Level 2 distinction“), o `validate_content.py` draudžiamų UI žodžių paiešką taiko **visam** JSON (įskaitant `sources`), todėl toks šaltinio įrašas modulyje duoda klaidą „vartotojo sąsajoje rastas anglicizmas „level““. Todėl modulio `sources` sąraše Flavell šaltinio nėra (pilna citata yra šiame metode ir `foundations/skulptura-ir-ziurovo-kampas.md`), o modulio `sources` cituoja NŠA, Frick, Borke ir Roberts. Po juodraščio ištrynimo `git status` rodo tik šio paleidimo wiki ir pasiūlymo failus. Repozitorijos vartai po darbo: `validate_content.py --grade 1 --strict` → 0 klaidų, 0 įspėjimų, rc 0; `check_language.py --grade 1 --strict` → 0 klaidų, 0 įspėjimų (75 pastabos), rc 0; `check_docs_facts.py` → 0 klaidų, 0 įspėjimų; `check_agents.py` → 15 vaidmenų, 0 klaidų (2 seni įspėjimai), rc 0; `check_refs.py` → visos nuorodos gyvos; `check_lessons.py` → 334 įrašai, visi su 4 laukais (naujas LL-334 apie validatoriaus anglicizmų paiešką `sources` lauke); `check_art.py` → 10 simuliacijų failų naudoja `art.js`, legacy 1; `check_ui.py` → 0 klaidų, 0 įspėjimų.
│
│  **Šaltiniai.** NŠA (2024). *Pradinio ugdymo bendrųjų programų įgyvendinimo rekomendacijos*, dailė, 1 kl. veiklos pavyzdys „Dekoruotos ir erdvinės raidės“ (`sources/pradinio-bp-rekomendacijos-2024.txt:2638`, `:2679–2680`), pasiekimai A2, B1, B3 (`:2701–2711`), reikšminiai žodžiai (`:13565`, `:13579`, `:13585`). Frick, A., Möhring, W., & Newcombe, N. S. (2014). Picturing perspectives: development of perspective-taking abilities in 4- to 8-year-olds. *Frontiers in Psychology, 5*, 386. https://doi.org/10.3389/fpsyg.2014.00386 · Flavell, J. H., Everett, B. A., Croft, K., & Flavell, E. R. (1981). Young children's knowledge about visual perception: Further evidence for the Level 1–Level 2 distinction. *Developmental Psychology, 17*(1), 99–103. https://doi.org/10.1037/0012-1649.17.1.99 · Masangkay, Z. S., McCluskey, K. A., McIntyre, C. W., Sims-Knight, J., Vaughn, B. E., & Flavell, J. H. (1974). The early development of inferences about the visual percepts of others. *Child Development, 45*(2), 357–366. https://doi.org/10.2307/1127956 · Borke, H. (1975). Piaget's mountains revisited: Changes in the egocentric landscape. *Developmental Psychology, 11*(2), 240–243. https://doi.org/10.1037/h0076459 · Newcombe, N., & Huttenlocher, J. (1992). Children's early ability to solve perspective-taking problems. *Developmental Psychology, 28*(4), 635–643. https://doi.org/10.1037/0012-1649.28.4.635 · Roberts, R. J., & Aman, C. J. (1993). Developmental differences in giving directions: Spatial frames of reference and mental rotation. *Child Development, 64*(4), 1258–1270. https://doi.org/10.2307/1131338
│
│ agents/proposals/2026-12-18-metodininkas-skulptura.json
│ @@ -25,6 +25,6 @@
│      "Newcombe, N., & Huttenlocher, J. (1992). Children's early ability to solve perspective-taking problems. Developmental Psychology, 28(4), 635–643. https://doi.org/10.1037/0012-1649.28.4.635",
│      "Roberts, R. J., & Aman, C. J. (1993). Developmental differences in giving directions: Spatial frames of reference and mental rotation. Child Development, 64(4), 1258–1270. https://doi.org/10.2307/1131338",
│      "validate_content.check_module (modulio juodraštis, vėliau ištrintas) — 1 laukiama klaida („simuliacija „skulptura-is-pusiu“ neegzistuoja registre“), 0 įspėjimų; check_language.check_module — 0 radinių; ilgiausias vaikui rodomas sakinys 10 žodžių; atsakymų indeksai [1, 0, 1, 2]; hint_leaks_option — 0 radinių visose 4 užduotyse; svietimas_step_problems — 0; teksto kiekis 54 žodžiai (1 kl. riba 60).",
│ -    "research/wiki/guidelines/pamokos.md:2372–2379 — naujas LL-334: validatorius draudžiamų UI žodžių ieško visame JSON, įskaitant `sources`; todėl Flavell šaltinio antraštė su žodžiu „Level“ modulyje duoda anglicizmo klaidą. check_lessons.py → 334 įrašai."
│ +    "research/wiki/guidelines/pamokos.md:2373–2379 — naujas LL-334: validatorius draudžiamų UI žodžių ieško visame JSON, įskaitant `sources`; todėl Flavell šaltinio antraštė su žodžiu „Level“ modulyje duoda anglicizmo klaidą. check_lessons.py → 334 įrašai."
│    ]
│  }
M-26 paruoštas 1 klasės dailės temai „Skulptūrą apžiūri iš visų pusių“ (#118550).

Sukurta / pakeista:
- agents/proposals/2026-12-18-metodininkas-skulptura.json (metodas, target content/lt/grade-01/daile/07-skulptura-turi-daug-pusiu.json)
- research/wiki/grades/01/metodai.md (M-26, 128 eilutės; atnaujinta data 2026-12-18)
- research/wiki/foundations/skulptura-ir-ziurovo-kampas.md (naujas įrašas, 7 šaltiniai su DOI)
- research/wiki/foundations/README.md (nuoroda)
- research/wiki/guidelines/pamokos.md (LL-334)

Metodo esmė: ta pati molio katė ant sukamo padėklo, keičiamas vienas kintamasis — rodoma pusė (Priekis / Šonas / Nugara). Priekis: veidas, dvi akys, ūsai, uodegos nesimato; šonas: viena akis, viena ausis, uodega; nugara: nė vienos akies, dvi ausys, uodega. Prieš pirmąjį pasukimą privalomas spėjimas „kiek akių matyti iš šono“, o pirmą kartą pasirinkus šoną jis palyginamas su rezultatu; po palyginimo spėjimas užrakinamas (LL-331). Pamacius visas tris puses, atsiranda taisyklės kortelė „Ta pati katė.“ / „Pasukus matyti kita pusė.“. Paveikslas su žuvele naudojamas tik 3–4 perkėlimo užduotyse, kad modelyje liktų vienas objektas ir vienas kintamasis. Pateikta 8 būsenos, config su 20 sentences raktų, 360 px geometrija, 4 užduotys (viena optional), 7 modelio ribos ir 5 klaidingos nuostatos. Šaltiniai: NŠA dailė (sources:13565, :13579, :13585, :2638, :2679–2680, :2701–2711), Frick, Möhring & Newcombe 2014 (DOI 10.3389/fpsyg.2014.00386), Flavell ir kt. 1981, Masangkay ir kt. 1974, Borke 1975, Newcombe & Huttenlocher 1992, Roberts & Aman 1993.

Patikra (tikra išvestis):
- modulio juodraštis (laikinai įrašytas, po patikros ištrintas): validate_content.check_module → 1 laukiama klaida („simuliacija „skulptura-is-pusiu“ neegzistuoja registre“), 0 įspėjimų; check_language.check_module → 0 radinių; ilgiausias vaikui rodomas sakinys 10 žodžių; atsakymų indeksai [1, 0, 1, 2]; hint_leaks_option → 0 visose 4 užduotyse; svietimas_step_problems → 0; teksto kiekis 54 žodžiai (1 kl. riba 60)
- validate_content.py --grade 1 --strict → 0 klaidų, 0 įspėjimų
- check_language.py --grade 1 --strict → 0 klaidų, 0 įspėjimų (75 pastabos)
- check_docs_facts.py → 0/0; check_agents.py → 15 vaidmenų, 0 klaidų (2 seni įspėjimai); check_refs.py → nuorodos gyvos; check_art.py → 10 sim failų naudoja art.js, legacy 1; check_ui.py → 0/0; check_lessons.py → 334 įrašai

Nauja pamoka: LL-334 — oficialus mokslinis šaltinis (Flavell 1981 antraštė su žodžiu „Level“) užblokuoja modulį, nes validate_content.py anglicizmų paiešką taiko visam JSON, įskaitant `sources`; patikrinta su juodraščiu: su citata 2 klaidos (sim registras + anglicizmas „level“), be jos 1 laukiama klaida ir 0 įspėjimų.

Neliesta: content/**, assets/**, docs/**, AGENTS.md, scripts/** (dailės modulis neįrašytas — tai kūrėjo darbas). „ĮGYVENDINTA“ nerašau: #118550 tikslo failas content/lt/grade-01/daile/07-skulptura-turi-daug-pusiu.json nesukurtas.

## klaidos

```
session_id: local-53b298eca3d770fc7e09792847c6536b5632526b1a8fce6076bc926027fb69e2
```
