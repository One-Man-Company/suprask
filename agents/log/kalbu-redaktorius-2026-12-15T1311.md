# kalbu-redaktorius — 2026-12-15T1311

- paleidimas: #923 (queue)
- trukmė: 1469s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

[atsarginis profilis deepseek41flash]

│ content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json
│ @@ -8,7 +8,7 @@
│    "outcomes": [
│      "Skaičiuoju laimėjimus, pralaimėjimus ir lygiąsias.",
│      "Palyginu, kurio rezultato buvo daugiausia.",
│ -    "Paaiškinu, kodėl ėjimo iš anksto žinoti negalima."
│ +    "Paaiškinu, kodėl negalima iš anksto žinoti draugo ėjimo."
│    ],
│    "concept": {
│      "title": "Skaičiuok, o ne spėk",
│ content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json
│ @@ -12,14 +12,14 @@
│    ],
│    "concept": {
│      "title": "Skaičiuok, o ne spėk",
│ -    "big_idea": "Žaidime trys ėjimai. Nė vienas nėra stipresnis: kiekvienas nugali vieną ir pralaimi kitam. Todėl iš anksto nežinai, kas laimės.",
│ +    "big_idea": "Žaidime trys ženklai: akmenėlis, žirklės ir popierius. Nė vienas nėra stipresnis, nes kiekvienas nugali vieną ir pralaimi kitam. Todėl iš anksto nežinai, kas laimės.",
│      "steps": [
│ -      "Parodyk savo ėjimą: akmenėlį, žirkles ar popierių.",
│ -      "Kiekvienas ėjimas nugali vieną ir pralaimi kitam.",
│ -      "Po kiekvieno ėjimo pažymėk, kas laimėjo.",
│ -      "Po daug ėjimų palygink, kiek buvo kiekvieno rezultato."
│ +      "Parodyk ženklą: akmenėlį, žirkles arba popierių.",
│ +      "Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.",
│ +      "Po kiekvieno ėjimo pažiūrėk, kas laimėjo.",
│ +      "Po devynių ėjimų palygink tris juostas."
│      ],
│ -    "example": "Tu parodei akmenėlį, draugas — žirkles. Akmenėlis nugalėjo. Kitą kartą gali būti atvirkščiai."
│ +    "example": "Tu parodei akmenėlį. Draugas parodė žirkles. Akmenėlis nugalėjo. Kitą kartą gali laimėti draugas."
│    },
│    "sim": {
│      "component": "akmenelis-popierius",
│ content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json
│ @@ -27,7 +27,7 @@
│    },
│    "tasks": [
│      {
│ -      "q": "Laimėjai 4, pralaimėjai 2, lygiosios 3. Kiek ėjimų buvo?",
│ +      "q": "Buvo 4 laimėjimai, 2 pralaimėjimai ir 3 lygiosios. Kiek ėjimų buvo?",
│        "options": [
│          "6",
│          "9",
│ content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json
│ @@ -45,7 +45,7 @@
│          "9"
│        ],
│        "answer": 0,
│ -      "hint": "Iš devynių atimk laimėjimus, paskui pralaimėjimus.",
│ +      "hint": "Iš devynių atimk 4 laimėjimus. Paskui atimk 2 pralaimėjimus.",
│        "why": "9 − 4 − 2 = 3, todėl lygiosios buvo trys."
│      },
│      {
│ content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json
│ @@ -49,7 +49,7 @@
│        "why": "9 − 4 − 2 = 3, todėl lygiosios buvo trys."
│      },
│      {
│ -      "q": "Laimėjimų 4, pralaimėjimų 2, lygiųjų 3. Kuri juosta ilgiausia?",
│ +      "q": "Buvo 4 laimėjimai, 2 pralaimėjimai ir 3 lygiosios. Kuri juosta ilgiausia?",
│        "options": [
│          "Pralaimėjimų",
│          "Lygiųjų",
│ content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json
│ @@ -57,7 +57,7 @@
│        ],
│        "answer": 2,
│        "hint": "Palygink tris skaičius: 4, 2 ir 3.",
│ -      "why": "Keturi yra daugiausia, todėl ilgiausia laimėjimų juosta."
│ +      "why": "Laimėjimų buvo 4, daugiausia, todėl jų juosta ilgiausia."
│      },
│      {
│        "q": "Ar žinai iš anksto, ką parodys draugas?",
│ content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json
│ @@ -67,8 +67,8 @@
│          "Taip, jei žaidžiu greitai"
│        ],
│        "answer": 1,
│ -      "hint": "Pagalvok, ar jis žino, ką parodysi tu.",
│ -      "why": "Draugas kiekvieną ėjimą renkasi iš naujo. Todėl visų laimėjimų žinoti negalima."
│ +      "hint": "Pagalvok, ar draugas iš anksto pasako savo ženklą.",
│ +      "why": "Draugas kiekvieną kartą renkasi iš naujo. Todėl jo ženklo iš anksto žinoti negalima."
│      },
│      {
│        "q": "Žaidei devynis ėjimus. Ar galėjo būti nulis lygiųjų?",
│ content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json
│ @@ -78,8 +78,8 @@
│          "Ne, lygiosios būna visada"
│        ],
│        "answer": 0,
│ -      "hint": "Prisimink, jog abu galite parodyti skirtingus ėjimus.",
│ -      "why": "Jei niekada neparodėte to paties ėjimo, lygiųjų nebūna.",
│ +      "hint": "Prisimink, kad abu galite parodyti skirtingus ženklus.",
│ +      "why": "Jei rodėte skirtingus ženklus, lygiųjų nebuvo.",
│        "optional": true
│      }
│    ],
│ content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json
│ @@ -12,7 +12,7 @@
│    ],
│    "concept": {
│      "title": "Skaičiuok, o ne spėk",
│ -    "big_idea": "Žaidime trys ženklai: akmenėlis, žirklės ir popierius. Nė vienas nėra stipresnis, nes kiekvienas nugali vieną ir pralaimi kitam. Todėl iš anksto nežinai, kas laimės.",
│ +    "big_idea": "Žaidime trys ženklai: akmenėlis, žirklės ir popierius. Nė vienas nėra stipresnis. Kiekvienas nugali vieną ir pralaimi kitam. Todėl iš anksto nežinai, kas laimės.",
│      "steps": [
│        "Parodyk ženklą: akmenėlį, žirkles arba popierių.",
│        "Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.",
│ profiles/deepseek41flash/cache/scratch/probe923.py
│ @@ -0,0 +1,55 @@
│ +from playwright.sync_api import sync_playwright
│ +
│ +NEW = [
│ +    "Paaiškinu, kodėl negalima iš anksto žinoti draugo ėjimo.",
│ +    "Žaidime trys ženklai: akmenėlis, žirklės ir popierius.",
│ +    "Parodyk ženklą: akmenėlį, žirkles arba popierių.",
│ +    "Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.",
│ +    "Po kiekvieno ėjimo pažiūrėk, kas laimėjo.",
│ +    "Po devynių ėjimų palygink tris juostas.",
│ +    "Buvo 4 laimėjimai, 2 pralaimėjimai ir 3 lygiosios. Kiek ėjimų buvo?",
│ +    "Iš devynių atimk 4 laimėjimus. Paskui atimk 2 pralaimėjimus.",
│ +    "Buvo 4 laimėjimai, 2 pralaimėjimai ir 3 lygiosios. Kuri juosta ilgiausia?",
│ +    "Pagalvok, ar draugas iš anksto pasako savo ženklą.",
│ +    "Prisimink, kad abu galite parodyti skirtingus ženklus.",
│ +]
│ +OLD = [
│ +    "Laimėjai 4, pralaimėjai 2, lygiosios 3.",
│ +    "Laimėjimų 4, p

… PRALEISTA 10658 SIMBOLIŲ IŠ 28658 (įrankių išklotinės) — visa ataskaita: agents/work/kalbu-redaktorius/00923/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

sta.“ | „Laimėjimų buvo 4, daugiausia, todėl jų juosta ilgiausia.“ | „Keturi“ be daikto — vaikas ieško, ko keturi |
│ +| `tasks[3].hint` | „Pagalvok, ar jis žino, ką parodysi tu.“ | „Pagalvok, ar draugas iš anksto pasako savo ženklą.“ | užuomina klausė apie atvirkščią pusę, ne apie tai, ar tu gali žinoti jo ženklą |
│ +| `tasks[3].why` | „Draugas kiekvieną ėjimą renkasi iš naujo. Todėl visų laimėjimų žinoti negalima.“ | „Draugas kiekvieną kartą renkasi iš naujo. Todėl jo ženklo iš anksto žinoti negalima.“ | `why` atsakė apie „visų laimėjimų“ žinojimą, o klausimas — apie kito ėjimą |
│ +| `tasks[4].hint` | „Prisimink, jog abu galite parodyti skirtingus ėjimus.“ | „Prisimink, kad abu galite parodyti skirtingus ženklus.“ | „jog“ → kasdienis „kad“; „ėjimus“ → „ženklus“ (kaip `steps[0]`) |
│ +| `tasks[4].why` | „Jei niekada neparodėte to paties ėjimo, lygiųjų nebūna.“ | „Jei rodėte skirtingus ženklus, lygiųjų nebuvo.“ | „niekada neparodėte“ neigiamasis sakinys; „to paties“ → „skirtingus“ tiesiau |
│ +
│ +**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **75 → 75**; modulyje **0 įrašų ir prieš, ir po** (LL-52/LL-53 šeima: teksto prasmė ir termino dublikatas, ne sakinio ilgis). Žmogaus akių radiniai: **15 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų**. `check_audio.py`: pakeisti 4 užduočių klausimai ir 4 hint/why tekstai → 8 nauji tekstai × 2 tempus (16 mp3), 16 senų pašalinta (`--prune`), iš viso **4591 tekstas / 9182 įrašai**, visi iš Piper balso ir visi naudojami.
│ +
│ +**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 13-akmenelis-popierius`), prieš = po:**
│ +
│ +| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | simFont min | loading/fatal | problems |
│ +|---|---|---|---|---|---|---|---|---|
│ +| 1440 | 0 | 0 | 21,44 px | 5/5 | [] | 14,4 px | false | [] |
│ +| 1024 | 0 | 0 | 21,44 px | 5/5 | [] | 14,4 px | false | [] |
│ +| 390 | 0 | 0 | 19,14 px | 5/5 | [] | 14,4 px | false | [] |
│ +
│ +**DOM zondas** (`scratch/probe923.py`, 390 px): 5/5 užduočių užuominos rodo naujus tekstus, 4 užduoties `why` — „Teisingai! Draugas kiekvieną kartą renkasi iš naujo. Todėl jo ženklo iš anksto žinoti negalima.“; sim po 3 ėjimų — `readout` „Laimėjimai 0, pralaimėjimai 1, lygiosios 2. Ėjimų 3.“, pastaba „Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.“; senų formuluočių puslapyje nebeliko; konsolės klaidų **0**.
│ +
│ +**Palikta sąmoningai:** `title` „Akmenėlis, žirklės, popierius“ ir `subtitle` „Kodėl negalima tiksliai numatyti“ (indekso kopija — LL-05/LL-21; tekstas trumpas ir tikslus); `concept.title` „Skaičiuok, o ne spėk“ (sąvokos antraštė, kontrastas tinka); `tasks[0].hint` „Sudėk tris skaičius: laimėjimus, pralaimėjimus ir lygiasias.“ (7 ž., vardija tris dydžius); `tasks[0..2].why` skaičių užrašai („4 + 2 + 3 = 9…“ — modelio kalba); `tasks[3].options[1]` „Ne, jis renkasi iš naujo“ (`jis` = klausimo „draugas“, aišku); `tasks[3].q`, `tasks[4].q` ir visi variantai (trumpi, skiriasi prasme); `reflect` (du trumpi klausiamieji sakiniai, atsakoma žodžiu); `teacher.*`, `sources`, `svietimas1` (suaugusiojo ir šaltinių laukai — pagal ribas neliesti; `teacher.*` tebevartoja „ėjimą“ ženklo prasme, tai atskiras praplėtimas); `sim.config` tuščias, sim kodo neliesta; **visi `answer` indeksai (1, 0, 2, 1, 0) ir variantų tvarka — nepaliesti nė viename**. Naujų pasiūlymų neteikta — simuliacijos ir architektūros prieštaravimų nerasta.
│ research/wiki/guidelines/kalbos-auditas.md
│ @@ -402,7 +402,7 @@
│  | `tasks[4].hint` | „Prisimink, jog abu galite parodyti skirtingus ėjimus.“ | „Prisimink, kad abu galite parodyti skirtingus ženklus.“ | „jog“ → kasdienis „kad“; „ėjimus“ → „ženklus“ (kaip `steps[0]`) |
│  | `tasks[4].why` | „Jei niekada neparodėte to paties ėjimo, lygiųjų nebūna.“ | „Jei rodėte skirtingus ženklus, lygiųjų nebuvo.“ | „niekada neparodėte“ neigiamasis sakinys; „to paties“ → „skirtingus“ tiesiau |
│
│ -**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **75 → 75**; modulyje **0 įrašų ir prieš, ir po** (LL-52/LL-53 šeima: teksto prasmė ir termino dublikatas, ne sakinio ilgis). Žmogaus akių radiniai: **15 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų**. `check_audio.py`: pakeisti 4 užduočių klausimai ir 4 hint/why tekstai → 8 nauji tekstai × 2 tempus (16 mp3), 16 senų pašalinta (`--prune`), iš viso **4591 tekstas / 9182 įrašai**, visi iš Piper balso ir visi naudojami.
│ +**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **75 → 75**; modulyje **0 įrašų ir prieš, ir po** (LL-52/LL-53 šeima: teksto prasmė ir termino dublikatas, ne sakinio ilgis). Žmogaus akių radiniai: **15 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų**. `check_audio.py`: pakeisti 2 užduočių klausimai, 3 užuominos ir 3 `why` tekstai → 8 nauji tekstai × 2 tempus (16 mp3), 16 senų pašalinta (`--prune`), iš viso **4591 tekstas / 9182 įrašai**, visi iš Piper balso ir visi naudojami.
│
│  **`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 13-akmenelis-popierius`), prieš = po:**
│
│ research/wiki/guidelines/kalbos-auditas.md
│ @@ -414,4 +414,4 @@
│
│  **DOM zondas** (`scratch/probe923.py`, 390 px): 5/5 užduočių užuominos rodo naujus tekstus, 4 užduoties `why` — „Teisingai! Draugas kiekvieną kartą renkasi iš naujo. Todėl jo ženklo iš anksto žinoti negalima.“; sim po 3 ėjimų — `readout` „Laimėjimai 0, pralaimėjimai 1, lygiosios 2. Ėjimų 3.“, pastaba „Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.“; senų formuluočių puslapyje nebeliko; konsolės klaidų **0**.
│
│ -**Palikta sąmoningai:** `title` „Akmenėlis, žirklės, popierius“ ir `subtitle` „Kodėl negalima tiksliai numatyti“ (indekso kopija — LL-05/LL-21; tekstas trumpas ir tikslus); `concept.title` „Skaičiuok, o ne spėk“ (sąvokos antraštė, kontrastas tinka); `tasks[0].hint` „Sudėk tris skaičius: laimėjimus, pralaimėjimus ir lygiasias.“ (7 ž., vardija tris dydžius); `tasks[0..2].why` skaičių užrašai („4 + 2 + 3 = 9…“ — modelio kalba); `tasks[3].options[1]` „Ne, jis renkasi iš naujo“ (`jis` = klausimo „draugas“, aišku); `tasks[3].q`, `tasks[4].q` ir visi variantai (trumpi, skiriasi prasme); `reflect` (du trumpi klausiamieji sakiniai, atsakoma žodžiu); `teacher.*`, `sources`, `svietimas1` (suaugusiojo ir šaltinių laukai — pagal ribas neliesti; `teacher.*` tebevartoja „ėjimą“ ženklo prasme, tai atskiras praplėtimas); `sim.config` tuščias, sim kodo neliesta; **visi `answer` indeksai (1, 0, 2, 1, 0) ir variantų tvarka — nepaliesti nė viename**. Naujų pasiūlymų neteikta — simuliacijos ir architektūros prieštaravimų nerasta.
│ +**Palikta sąmoningai:** `title` „Akmenėlis, žirklės, popierius“ ir `subtitle` „Kodėl negalima tiksliai numatyti“ (indekso kopija — LL-05/LL-21; tekstas trumpas ir tikslus); `concept.title` „Skaičiuok, o ne spėk“ (sąvokos antraštė, kontrastas tinka); `tasks[0].hint` „Sudėk tris skaičius: laimėjimus, pralaimėjimus ir lygiąsias.“ (7 ž., vardija tris dydžius); `tasks[0..2].why` skaičių užrašai („4 + 2 + 3 = 9…“ — modelio kalba); `tasks[3].options[1]` „Ne, jis renkasi iš naujo“ (`jis` = klausimo „draugas“, aišku); `tasks[3].q`, `tasks[4].q` ir visi variantai (trumpi, skiriasi prasme); `reflect` (du trumpi klausiamieji sakiniai, atsakoma žodžiu); `teacher.*`, `sources`, `svietimas1` (suaugusiojo ir šaltinių laukai — pagal ribas neliesti; `teacher.*` tebevartoja „ėjimą“ ženklo prasme, tai atskiras praplėtimas); `sim.config` tuščias, sim kodo neliesta; **visi `answer` indeksai (1, 0, 2, 1, 0) ir variantų tvarka — nepaliesti nė viename**. Naujų pasiūlymų neteikta — simuliacijos ir architektūros prieštaravimų nerasta.
Modulis **13-akmenelis-popierius** (1 kl., žaidimų teorija) pataisytas. Pagrindinis radinys — tas pats žodis „ėjimas“ reiškė ir ženklą (akmenėlis/žirklės/popierius), ir raundą: `big_idea` sakė „Žaidime trys ėjimai“, o 1 užduotis klausia „Kiek ėjimų buvo?“ (9). Vaikas galėjo skaityti 3. Ženklai pervadinti į „ženklus“ (sutampa su sim taisykle „Akmenėlis nugali žirkles…“), o „ėjimas“ paliktas raundui (sutampa su sim readout „Ėjimų N“).

Pakeitimai (prieš → po):
1. outcomes[2]: „Paaiškinu, kodėl ėjimo iš anksto žinoti negalima.“ → „Paaiškinu, kodėl negalima iš anksto žinoti draugo ėjimo.“
2. concept.big_idea: „Žaidime trys ėjimai. …“ → „Žaidime trys ženklai: akmenėlis, žirklės ir popierius. …“
3. concept.steps[0]: „Parodyk savo ėjimą: akmenėlį, žirkles ar popierių.“ → „Parodyk ženklą: akmenėlį, žirkles arba popierių.“
4. concept.steps[1]: „Kiekvienas ėjimas nugali vieną ir pralaimi kitam.“ → „Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.“
5. concept.steps[2]: „Po kiekvieno ėjimo pažymėk, kas laimėjo.“ → „Po kiekvieno ėjimo pažiūrėk, kas laimėjo.“ (sim nieko pažymėti nereikia)
6. concept.steps[3]: „Po daug ėjimų palygink, kiek buvo kiekvieno rezultato.“ → „Po devynių ėjimų palygink tris juostas.“
7. concept.example: „Tu parodei akmenėlį, draugas — žirkles. … Kitą kartą gali būti atvirkščiai.“ → „Tu parodei akmenėlį. Draugas parodė žirkles. … Kitą kartą gali laimėti draugas.“
8. tasks[0].q: „Laimėjai 4, pralaimėjai 2, lygiosios 3. Kiek ėjimų buvo?“ → „Buvo 4 laimėjimai, 2 pralaimėjimai ir 3 lygiosios. Kiek ėjimų buvo?“
9. tasks[1].hint: „Iš devynių atimk laimėjimus, paskui pralaimėjimus.“ → „Iš devynių atimk 4 laimėjimus. Paskui atimk 2 pralaimėjimus.“
10. tasks[2].q: „Laimėjimų 4, pralaimėjimų 2, lygiųjų 3. Kuri juosta ilgiausia?“ → „Buvo 4 laimėjimai, 2 pralaimėjimai ir 3 lygiosios. Kuri juosta ilgiausia?“
11. tasks[2].why: „Keturi yra daugiausia, todėl ilgiausia laimėjimų juosta.“ → „Laimėjimų buvo 4, daugiausia, todėl jų juosta ilgiausia.“
12. tasks[3].hint: „Pagalvok, ar jis žino, ką parodysi tu.“ → „Pagalvok, ar draugas iš anksto pasako savo ženklą.“
13. tasks[3].why: „Draugas kiekvieną ėjimą renkasi iš naujo. Todėl visų laimėjimų žinoti negalima.“ → „Draugas kiekvieną kartą renkasi iš naujo. Todėl jo ženklo iš anksto žinoti negalima.“
14. tasks[4].hint: „Prisimink, jog abu galite parodyti skirtingus ėjimus.“ → „Prisimink, kad abu galite parodyti skirtingus ženklus.“
15. tasks[4].why: „Jei niekada neparodėte to paties ėjimo, lygiųjų nebūna.“ → „Jei rodėte skirtingus ženklus, lygiųjų nebuvo.“

Patikra:
- check_language.py --grade 1: klaidos 0→0, įspėjimai 0→0, pastabos 75→75; modulyje 0 įrašų ir prieš, ir po (visus radinius matė tik žmogaus akys). Žmogaus akių radiniai: 15→0.
- validate_content.py (be parametrų ir --grade 1): 0 klaidų, 0 įspėjimų.
- check_audio.py: 8 nauji užduočių tekstai → 16 mp3 pergeneruota Piper, 16 senų pašalinta; 4591 tekstas / 9182 įrašai, visi naudojami.
- check_view.py (Brave skydų imitacija, 127.0.0.1:8972), prieš = po: desktop 1440 / tablet 1024 / phone 390 — overflow 0, smallCount 0, minTaskFont 21,44 / 21,44 / 19,14 px, tasksVisible 5/5, clipped [], simFont min 14,4 px, loading/fatal false, problems []. DOM zondas: 5/5 užuominos rodo naują tekstą, sim readout „…Ėjimų 3.“, konsolės klaidų 0.

Palikta sąmoningai: title ir subtitle (indekso kopija — LL-05/LL-21, tekstas trumpas ir tikslus); concept.title „Skaičiuok, o ne spėk“; tasks[0].hint „Sudėk tris skaičius…“; tasks[0..2].why skaičių užrašai; tasks[3].options[1] „Ne, jis renkasi iš naujo“ („jis“ = klausimo „draugas“); tasks[3].q, tasks[4].q ir visi variantai; reflect; teacher.*, sources, svietimas1 (suaugusiojo/šaltinių laukai; teacher.* tebevartoja „ėjimą“ ženklo prasme, bet pagal ribas neliestas); sim.config tuščias ir sim kodo neliesta; visi answer indeksai (1, 0, 2, 1, 0) ir variantų tvarka nepaliesti.

Pakeisti failai: content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json, assets/audio/lt/manifest.json + 16 mp3 pridėta / 16 pašalinta, research/wiki/guidelines/kalbos-auditas.md (naujas skyrius). Naujų pasiūlymų ar pamokų neteikta — simuliacijos/architektūros prieštaravimų nerasta.

## klaidos

```
session_id: local-5fc6822797093862cf7609163da5d26a59afc9a935e1498996dfc55dcb087a92
```
