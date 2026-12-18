# kalbu-redaktorius — 2026-12-18T1314

- paleidimas: #990 (queue)
- trukmė: 2183s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

[atsarginis profilis deepseek41flash]

│ content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json
│ @@ -8,18 +8,18 @@
│    "outcomes": [
│      "Skaičiuoju laimėjimus, pralaimėjimus ir lygiąsias.",
│      "Palyginu, kurio rezultato buvo daugiausia.",
│ -    "Paaiškinu, kodėl ėjimo iš anksto žinoti negalima."
│ +    "Paaiškinu, kodėl negalima žinoti draugo ėjimo."
│    ],
│    "concept": {
│      "title": "Skaičiuok, o ne spėk",
│ -    "big_idea": "Žaidime trys ėjimai. Nė vienas nėra stipresnis: kiekvienas nugali vieną ir pralaimi kitam. Todėl iš anksto nežinai, kas laimės.",
│ +    "big_idea": "Žaidime yra trys ėjimai. Nė vienas ėjimas nėra stipresnis. Kiekvienas nugali vieną ėjimą ir pralaimi kitam ėjimui. Todėl iš anksto nežinai, kas laimės.",
│      "steps": [
│        "Parodyk savo ėjimą: akmenėlį, žirkles ar popierių.",
│ -      "Kiekvienas ėjimas nugali vieną ir pralaimi kitam.",
│ -      "Po kiekvieno ėjimo pažymėk, kas laimėjo.",
│ -      "Po daug ėjimų palygink, kiek buvo kiekvieno rezultato."
│ +      "Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.",
│ +      "Po kiekvieno ėjimo pažiūrėk, kas laimėjo.",
│ +      "Po kelių ėjimų palygink, kuri juosta ilgiausia."
│      ],
│ -    "example": "Tu parodei akmenėlį, draugas — žirkles. Akmenėlis nugalėjo. Kitą kartą gali būti atvirkščiai."
│ +    "example": "Tu parodei akmenėlį, o draugas parodė žirkles. Akmenėlis nugalėjo. Kitą kartą draugas gali nugalėti."
│    },
│    "sim": {
│      "component": "akmenelis-popierius",
│ @@ -27,15 +27,15 @@
│    },
│    "tasks": [
│      {
│ -      "q": "Laimėjai 4, pralaimėjai 2, lygiosios 3. Kiek ėjimų buvo?",
│ +      "q": "Tu laimėjai 4 kartus, o pralaimėjai 2 kartus. Lygiųjų buvo 3. Kiek iš viso ėjimų?",
│        "options": [
│          "6",
│          "9",
│          "12"
│        ],
│        "answer": 1,
│ -      "hint": "Sudėk tris skaičius: laimėjimus, pralaimėjimus ir lygiąsias.",
│ -      "why": "4 + 2 + 3 = 9, todėl ėjimų buvo devyni."
│ +      "hint": "Sudėk tris skaičius.",
│ +      "why": "4 + 2 + 3 = 9. Iš viso buvo devyni ėjimai."
│      },
│      {
│        "q": "Po devynių ėjimų buvo 4 laimėjimai ir 2 pralaimėjimai. Kiek buvo lygiųjų?",
│ @@ -45,41 +45,41 @@
│          "9"
│        ],
│        "answer": 0,
│ -      "hint": "Iš devynių atimk laimėjimus, paskui pralaimėjimus.",
│ -      "why": "9 − 4 − 2 = 3, todėl lygiosios buvo trys."
│ +      "hint": "Iš devynių atimk laimėjimus ir pralaimėjimus.",
│ +      "why": "9 − 4 − 2 = 3. Lygiosios buvo trys."
│      },
│      {
│ -      "q": "Laimėjimų 4, pralaimėjimų 2, lygiųjų 3. Kuri juosta ilgiausia?",
│ +      "q": "Buvo 4 laimėjimai, 2 pralaimėjimai ir 3 lygiosios. Kuri juosta ilgiausia?",
│        "options": [
│ -        "Pralaimėjimų",
│ -        "Lygiųjų",
│ -        "Laimėjimų"
│ +        "Pralaimėjimų juosta",
│ +        "Lygiųjų juosta",
│ +        "Laimėjimų juosta"
│        ],
│        "answer": 2,
│        "hint": "Palygink tris skaičius: 4, 2 ir 3.",
│ -      "why": "Keturi yra daugiausia, todėl ilgiausia laimėjimų juosta."
│ +      "why": "Iš 4, 2 ir 3 daugiausia yra 4. Todėl ilgiausia laimėjimų juosta."
│      },
│      {
│        "q": "Ar žinai iš anksto, ką parodys draugas?",
│        "options": [
│ -        "Taip, jei gerai pažiūriu",
│ +        "Taip, jei gerai pažįstu draugą",
│          "Ne, jis renkasi iš naujo",
│          "Taip, jei žaidžiu greitai"
│        ],
│        "answer": 1,
│ -      "hint": "Pagalvok, ar jis žino, ką parodysi tu.",
│ … omitted 23 diff line(s) across 1 additional file(s)/section(s)
│ profiles/deepseek41flash/cache/scratch/probe990.py
│ @@ -0,0 +1,109 @@
│ +import json, sys
│ +from playwright.sync_api import sync_playwright
│ +
│ +BASE = "http://127.0.0.1:8972/"
│ +URL = BASE + "#/modulis/1/zaidimu-teorija/13-akmenelis-popierius"
│ +
│ +NEW = [
│ +    "Paaiškinu, kodėl negalima žinoti draugo ėjimo.",
│ +    "Nė vienas ėjimas nėra stipresnis.",
│ +    "Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.",
│ +    "Po kiekvieno ėjimo pažiūrėk, kas laimėjo.",
│ +    "Po kelių ėjimų palygink, kuri juosta ilgiausia.",
│ +    "Tu parodei akmenėlį, o draugas parodė žirkles.",
│ +    "Kitą kartą draugas gali nugalėti.",
│ +    "Tu laimėjai 4 kartus, o pralaimėjai 2 kartus. Lygiųjų buvo 3. Kiek iš viso ėjimų?",
│ +    "Sudėk tris skaičius.",
│ +    "Iš viso buvo devyni ėjimai.",
│ +    "Iš devynių atimk laimėjimus ir pralaimėjimus.",
│ +    "Lygiosios buvo trys.",
│ +    "Buvo 4 laimėjimai, 2 pralaimėjimai ir 3 lygiosios. Kuri juosta ilgiausia?",
│ +    "Pralaimėjimų juosta",
│ +    "Lygiųjų juosta",
│ +    "Laimėjimų juosta",
│ +    "Iš 4, 2 ir 3 daugiausia yra 4.",
│ +    "Taip, jei gerai pažįstu draugą",
│ +    "Pagalvok, ar draugas žino, ką parodysi.",
│ +    "Draugas kiekvieną ėjimą renkasi iš naujo. Todėl nežinai, kas laimės.",
│ +    "Žaidei devynis ėjimus. Ar galėjo būti, kad lygiųjų nebuvo?",
│ +    "Galėjo, lygiųjų gali nebūti.",
│ +    "Ne, lygiosios būna bent kartą.",
│ +    "Ne, lygiosios būna kiekvieną kartą.",
│ +    "Prisimink, kad abu galite parodyti skirtingus ėjimus.",
│ +    "Jei visada abu parodėte skirtingus ėjimus, lygiųjų nebuvo.",
│ +]
│ +
│ +OLD = [
│ +    "Laimėjai 4, pralaimėjai 2, lygiosios 3.",
│ +    "draugas — žirkles",
│ +    "Sudėk tris skaičius: laimėjimus",
│ +    "4 + 2 + 3 = 9, todėl",
│ +    "Iš devynių atimk laimėjimus, paskui pralaimėjimus.",
│ +    "9 − 4 − 2 = 3, todėl",
│ +    "Laimėjimų 4, pralaimėjimų 2, lygiųjų 3.",
│ +    "Keturi yra daugiausia",
│ +    "Taip, jei gerai pažiūriu",
│ +    "Pagalvok, ar jis žino",
│ +    "visų laimėjimų žinoti negalima",
│ +    "nulis lygiųjų",
│ +    "Galėjo, taip nutinka",
│ +    "Ne, taip nebūna",
│ +    "Ne, lygiosios būna visada",
│ +    "Prisimink, jog abu",
│ +    "Jei niekada neparodėte",
│ +    "pažymėk, kas laimėjo",
│ +    "Po daug ėjimų",
│ +    "kiekvieno rezultato",
│ +]
│ +
│ +BLOCK = """
│ +(() => {
│ +  const origFetch = window.fetch;
│ +

… PRALEISTA 12065 SIMBOLIŲ IŠ 30065 (įrankių išklotinės) — visa ataskaita: agents/work/kalbu-redaktorius/00990/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

tinė forma 6–7 m. vaikui; prasmė ta pati |
│ +| `tasks[4].why` | „Jei **niekada neparodėte** to paties ėjimo, lygiųjų nebūna.“ | „Jei **visada abu parodėte skirtingus** ėjimus, lygiųjų nebuvo.“ | teiginys su „niekada“ ir neiginiu sunkiai perskaitomas; teigiama forma sako tą patį ir sutampa su sąlyga (devyni ėjimai, kai niekas nesutapo) |
│ +
│ +**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **75 → 75**; modulyje **0 įrašų ir prieš, ir po** (LL-52/LL-53 šeima: sakinio sandara, referentas, varianto objektas). Žmogaus akių radiniai: **21 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų**. `check_audio.py`: **4765 tekstų / 9530 įrašų**; 19 pakeistų tariamų tekstų (klausimai, variantai, užuominos, `why` su „Teisingai!“) → 38 nauji įrašai × 2 tempus (Piper `lt_LT-reginute1`), 38 seni našlaičiai pašalinti (`--prune`), visi 9530 mp3 naudojami, ffprobe patikrinti 9530 įrašai.
│ +
│ +**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 13-akmenelis-popierius`), prieš = po:**
│ +
│ +| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | simFont min | loading/fatal | problems |
│ +|---|---|---|---|---|---|---|---|---|
│ +| 1440 | 0 | 0 | 21,44 px | 5/5 | [] | 14,4 px | false | [] |
│ +| 1024 | 0 | 0 | 21,44 px | 5/5 | [] | 14,4 px | false | [] |
│ +| 390 | 0 | 0 | 19,14 px | 5/5 | [] | 14,4 px | false | [] |
│ +
│ +Papildomai `--text-scale 200` @390: `overflow` 0, `scaled_problems: []`, `scaled_unapplied: []` (pasirinkimų eilutės lūžta į 2 eilutes, 3 žodžiai — tai `scaled_broken_words` informacija, ne vartų klaida).
│ +
│ +**DOM zondas** (`scratch/probe990.py`, 390 px, `localStorage`/`crypto.subtle`/`speechSynthesis` užblokuoti, ne vietiniai URL nutraukti): 17 naujų tekstų matomi iškart, senų tekstų puslapyje **0**; 1 užduoties klaidingas „6“ → „Sudėk tris skaičius.“, teisingas „9“ → „Teisingai! 4 + 2 + 3 = 9. Iš viso buvo devyni ėjimai.“; 2 → „Teisingai! 9 − 4 − 2 = 3. Lygiosios buvo trys.“; 3 → „Teisingai! Iš 4, 2 ir 3 daugiausia yra 4. Todėl ilgiausia laimėjimų juosta.“; 4 → „Teisingai! Draugas kiekvieną ėjimą renkasi iš naujo. Todėl nežinai, kas laimės.“; 5 klaidingas „kiekvieną kartą“ → „Prisimink, kad abu galite parodyti skirtingus ėjimus.“, teisingas → „Teisingai! Jei visada abu parodėte skirtingus ėjimus, lygiųjų nebuvo.“; sim gyva (readout „Laimėjimai 0, pralaimėjimai 0, lygiosios 0. Ėjimų 0.“); konsolės klaidų **0**.
│ +
│ +**Palikta sąmoningai:** `title` („Akmenėlis, žirklės, popierius“) ir `subtitle` („Kodėl negalima tiksliai numatyti“ — indekso kopija, LL-05/LL-21, keitimas reikalautų `index.json` sinchronizacijos, o sakinys trumpas ir teisingas); `concept.title` „Skaičiuok, o ne spėk“ (kontrastinis, 4 ž., sutampa su sim esme); `concept.steps[0]` („akmenėlį, žirkles ar popierių“ — „ar“ vartojamas išvardijimui, ne dviprasmiui pasirinkimui; vienas ėjimas renkamas iš trijų); `concept.steps[2]` ir `steps[3]` po pataisymo trumpi ir sutampa su sim (juostos, 9 ėjimų tikslas); `outcomes[0..1]` (5 ž., „lygiąsias“ ir „pralaimėjimus“ — modulio sąvokos, 13 raidžių leistina); `tasks[1].q` (9 ėjimai, 4 laimėjimai, 2 pralaimėjimai — 9 ištariami žodžiai, vienareikšmis); `tasks[2].q` „Kuri juosta ilgiausia?“ (juosta yra sim piešiama juosta ir sim pastaba sako „juosta ilgiausia“); `tasks[2].options` pilni „X juosta“ (nors „Pralaimėjimų juosta“ turi „Laimėjimų juosta“ požodį, jos skiriasi prasme ir žodžio pradžia — kitokia formuluotė pakeistų klausimo objektą); `tasks[4].optional` ir visi `answer` indeksai (1, 0, 2, 1, 0) bei variantų tvarka — nepaliesti nė viename; `reflect` („Sužaisk su draugu dešimt ėjimų. Kurio rezultato buvo daugiausia?“ — 8 ž., aišku); `sim` (component `akmenelis-popierius`, config tuščias — sim kodo neliesta); `teacher.*`, `sources`, `svietimas1` (suaugusiojo tekstas ir šaltiniai — ne vaiko laukas); `svietimas1[0]` „nė vienas ėjimas nestipresnis“ palikta (ne vaiko laukas).
│ +
│ +**Naujų pasiūlymų ar pamokų šį paleidimą neteikta.** $1
│ +
│ research/wiki/guidelines/kalbos-auditas.md
│ @@ -380,7 +380,7 @@
│
│  ## Taisymo būsena (paleidimas #990, 2026-12-18)
│
│ -Modulis **13-akmenelis-popierius** (1 kl., žaidimų teorija). Audito #137 radiniai (#15, #16, #30) tarpuose jau buvo pakeisti iki šio paleidimo (dabartiniai `outcomes` trumpi, `subtitle` — „Kodėl negalima tiksliai numatyti“), tad modulis skaitytas iš naujo, nuo 6–7 m. vaiko. `check_language.py` modulyje rodė **0 įrašų ir prieš, ir po** — visi radiniai buvo žmogaus akių lauke (brūkšninė elipsė, elipsė be veiksmažodžio, užuominos kryptis, dviejų klaidingų variantų tapačios reikšmės, klaidingas veiksmo žodis).
│ +Modulis **13-akmenelis-popierius** (1 kl., žaidimų teorija). Audito #137 radiniai (#15, #16, #30) anksčiau jau buvo pakeisti iki šio paleidimo (dabartiniai `outcomes` trumpi, `subtitle` — „Kodėl negalima tiksliai numatyti“), tad modulis skaitytas iš naujo, nuo 6–7 m. vaiko. `check_language.py` modulyje rodė **0 įrašų ir prieš, ir po** — visi radiniai buvo žmogaus akių lauke (brūkšninė elipsė, elipsė be veiksmažodžio, užuominos kryptis, dviejų klaidingų variantų tapačios reikšmės, klaidingas veiksmo žodis).
│
│  | Laukas | Prieš | Po | Priežastis |
│  |---|---|---|---|
│ research/wiki/guidelines/kalbos-auditas.md
│ @@ -422,5 +422,5 @@
│
│  **Palikta sąmoningai:** `title` („Akmenėlis, žirklės, popierius“) ir `subtitle` („Kodėl negalima tiksliai numatyti“ — indekso kopija, LL-05/LL-21, keitimas reikalautų `index.json` sinchronizacijos, o sakinys trumpas ir teisingas); `concept.title` „Skaičiuok, o ne spėk“ (kontrastinis, 4 ž., sutampa su sim esme); `concept.steps[0]` („akmenėlį, žirkles ar popierių“ — „ar“ vartojamas išvardijimui, ne dviprasmiui pasirinkimui; vienas ėjimas renkamas iš trijų); `concept.steps[2]` ir `steps[3]` po pataisymo trumpi ir sutampa su sim (juostos, 9 ėjimų tikslas); `outcomes[0..1]` (5 ž., „lygiąsias“ ir „pralaimėjimus“ — modulio sąvokos, 13 raidžių leistina); `tasks[1].q` (9 ėjimai, 4 laimėjimai, 2 pralaimėjimai — 9 ištariami žodžiai, vienareikšmis); `tasks[2].q` „Kuri juosta ilgiausia?“ (juosta yra sim piešiama juosta ir sim pastaba sako „juosta ilgiausia“); `tasks[2].options` pilni „X juosta“ (nors „Pralaimėjimų juosta“ turi „Laimėjimų juosta“ požodį, jos skiriasi prasme ir žodžio pradžia — kitokia formuluotė pakeistų klausimo objektą); `tasks[4].optional` ir visi `answer` indeksai (1, 0, 2, 1, 0) bei variantų tvarka — nepaliesti nė viename; `reflect` („Sužaisk su draugu dešimt ėjimų. Kurio rezultato buvo daugiausia?“ — 8 ž., aišku); `sim` (component `akmenelis-popierius`, config tuščias — sim kodo neliesta); `teacher.*`, `sources`, `svietimas1` (suaugusiojo tekstas ir šaltiniai — ne vaiko laukas); `svietimas1[0]` „nė vienas ėjimas nestipresnis“ palikta (ne vaiko laukas).
│
│ -**Naujų pasiūlymų ar pamokų šį paleidimą neteikta.** $1
│ -
│ +**Naujų pasiūlymų ar pamokų šį paleidimą neteikta.**
│ +
Modulis: 13-akmenelis-popierius (content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json)

Pakeista 21 lauko (visi — formuluotė; `answer` indeksai 1, 0, 2, 1, 0 ir variantų tvarka nepaliesti, sim kodas neliestas):

| Laukas | Prieš | Po |
|---|---|---|
| outcomes[2] | „Paaiškinu, kodėl ėjimo iš anksto žinoti negalima.“ | „Paaiškinu, kodėl negalima žinoti draugo ėjimo.“ |
| concept.big_idea | „Žaidime trys ėjimai. Nė vienas nėra stipresnis: kiekvienas nugali vieną ir pralaimi kitam. …“ | „Žaidime yra trys ėjimai. Nė vienas ėjimas nėra stipresnis. Kiekvienas nugali vieną ėjimą ir pralaimi kitam ėjimui. …“ |
| concept.steps[1] | „Kiekvienas ėjimas nugali vieną ir pralaimi kitam.“ | „Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.“ |
| concept.steps[2] | „…pažymėk, kas laimėjo.“ | „…pažiūrėk, kas laimėjo.“ |
| concept.steps[3] | „Po daug ėjimų palygink, kiek buvo kiekvieno rezultato.“ | „Po kelių ėjimų palygink, kuri juosta ilgiausia.“ |
| concept.example | „…draugas — žirkles. … Kitą kartą gali būti atvirkščiai.“ | „…o draugas parodė žirkles. … Kitą kartą draugas gali nugalėti.“ |
| tasks[0].q | „Laimėjai 4, pralaimėjai 2, lygiosios 3. Kiek ėjimų buvo?“ | „Tu laimėjai 4 kartus, o pralaimėjai 2 kartus. Lygiųjų buvo 3. Kiek iš viso ėjimų?“ |
| tasks[0].hint | „Sudėk tris skaičius: laimėjimus, pralaimėjimus ir lygiąsias.“ | „Sudėk tris skaičius.“ |
| tasks[0].why | „4 + 2 + 3 = 9, todėl ėjimų buvo devyni.“ | „4 + 2 + 3 = 9. Iš viso buvo devyni ėjimai.“ |
| tasks[1].hint | „Iš devynių atimk laimėjimus, paskui pralaimėjimus.“ | „Iš devynių atimk laimėjimus ir pralaimėjimus.“ |
| tasks[1].why | „9 − 4 − 2 = 3, todėl lygiosios buvo trys.“ | „9 − 4 − 2 = 3. Lygiosios buvo trys.“ |
| tasks[2].q | „Laimėjimų 4, pralaimėjimų 2, lygiųjų 3. Kuri juosta ilgiausia?“ | „Buvo 4 laimėjimai, 2 pralaimėjimai ir 3 lygiosios. Kuri juosta ilgiausia?“ |
| tasks[2].options | „Pralaimėjimų“ / „Lygiųjų“ / „Laimėjimų“ | „Pralaimėjimų juosta“ / „Lygiųjų juosta“ / „Laimėjimų juosta“ |
| tasks[2].why | „Keturi yra daugiausia, todėl ilgiausia laimėjimų juosta.“ | „Iš 4, 2 ir 3 daugiausia yra 4. Todėl ilgiausia laimėjimų juosta.“ |
| tasks[3].options[0] | „Taip, jei gerai pažiūriu“ | „Taip, jei gerai pažįstu draugą“ |
| tasks[3].hint | „Pagalvok, ar jis žino, ką parodysi tu.“ | „Pagalvok, ar draugas žino, ką parodysi.“ |
| tasks[3].why | „…Todėl visų laimėjimų žinoti negalima.“ | „…Todėl nežinai, kas laimės.“ |
| tasks[4].q | „Žaidei devynis ėjimus. Ar galėjo būti nulis lygiųjų?“ | „Žaidei devynis ėjimus. Ar galėjo būti, kad lygiųjų nebuvo?“ |
| tasks[4].options | „Galėjo, taip nutinka“ / „Ne, taip nebūna“ / „Ne, lygiosios būna visada“ | „Galėjo, lygiųjų gali nebūti.“ / „Ne, lygiosios būna bent kartą.“ / „Ne, lygiosios būna kiekvieną kartą.“ |
| tasks[4].hint | „Prisimink, jog abu galite parodyti skirtingus ėjimus.“ | „Prisimink, kad abu galite parodyti skirtingus ėjimus.“ |
| tasks[4].why | „Jei niekada neparodėte to paties ėjimo, lygiųjų nebūna.“ | „Jei visada abu parodėte skirtingus ėjimus, lygiųjų nebuvo.“ |

Skaičiai:
- check_language.py --grade 1: klaidos 0→0, įspėjimai 0→0, pastabos 75→75; modulyje 0 įrašų ir prieš, ir po. Žmogaus akių radiniai: 21→0.
- validate_content.py (be parametrų ir --grade 1): 0 klaidų, 0 įspėjimų.
- check_audio.py: 4765 tekstų / 9530 įrašų; 19 pakeistų tariamų tekstų → 38 nauji mp3 (Piper, 2 tempai), 38 seni pašalinti (--prune), visi 9530 mp3 naudojami.
- check_view.py (127.0.0.1:8972, --module 13-akmenelis-popierius, Brave skydų imitacija), prieš = po:
  1440: overflow 0, smallCount 0, minTaskFont 21,44 px, tasksVisible 5/5, clipped [], loading/fatal false, problems []
  1024: overflow 0, smallCount 0, minTaskFont 21,44 px, tasksVisible 5/5, clipped [], loading/fatal false, problems []
  390: overflow 0, smallCount 0, minTaskFont 19,14 px, tasksVisible 5/5, clipped [], loading/fatal false, problems []
  simFont min 14,4 px; papildomai --text-scale 200 @390: overflow 0, scaled_problems [].
- DOM zondas (390 px, išorinės URL nutrauktos, localStorage/crypto/speechSynthesis užblokuoti): 17 naujų tekstų matomi iškart, senų tekstų 0; klaidingi variantai rodo naujas užuominas, teisingi — naujus „Teisingai! …“ paaiškinimus; konsolės klaidų 0.

Palikta sąmoningai: title/subtitle (indekso kopija, LL-05/LL-21, trumpi ir tikslūs); concept.title „Skaičiuok, o ne spėk“ (kontrastinis); steps[0] „akmenėlį, žirkles ar popierių“ („ar“ vartojamas išvardijimui, ne dviprasmiui pasirinkimui); outcomes[0..1]; tasks[1].q; tasks[2].q ir pilni variantai „X juosta“ (nors „Pralaimėjimų juosta“ turi „Laimėjimų juosta“ požodį, prasmė ir žodžio pradžia skiriasi — kitokia formuluotė keistų klausimo objektą); tasks[4].optional; reflect; teacher.*, sources, svietimas1; sim kodas; visi answer indeksai.

Pridėtas kalbos audito įrašas research/wiki/guidelines/kalbos-auditas.md (skyrius „Taisymo būsena (paleidimas #990, 2026-12-18)“). Naujų pasiūlymų ar pamokų neteikta. Pakeisti failai: module JSON, assets/audio/lt/manifest.json + 38 nauji / 38 pašalinti mp3, kalbos-auditas.md.

## klaidos

```
session_id: local-703e92a741564677d5bd0b431dd64a7cf6ee25dea9e61291bf096c9d4a6535ca
```
