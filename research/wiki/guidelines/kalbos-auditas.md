# Kalbos auditas — 1 klasė (31 modulis)

- **Data:** 2026-11-08
- **Paleidimas:** #137 (kalbu-redaktorius, auditinis paleidimas — nieko neperrašyta)
- **Apimtis:** visi 31 `content/lt/grade-01/*/*.json` moduliai, vaikui rodomi laukai: `title`, `subtitle`, `outcomes`, `concept.*`, `reflect`, `tasks[].q/options/hint/why`, `sim.config` tekstai. `teacher.*` — ne (suaugusiojo tekstas).
- **Snapshotas:** HEAD `0504a80` (#136). Per auditują kitas agentas pervadino `21-erdvines-figuras.json` → `21-erdvines-figuros.json`; visi cituoti radiniai patikrinti iš naujo `grep`'ais jau po to commit'o (LL-36).
- **Kaip vertinta:** iš 6–7 m. vaiko, kuris skaito lėtai, pusės. Sakinio ilgis matuojamas **ištariamai** (skaitmuo = 1 žodis, pvz. „14:00" tariama „keturiolika valandų"); įrankio (`check_language.py`) matavimas pateikiamas lygiai, kur skiriasi.

## Įrankio akumos (svarbu, kol skaitote lentelę)

`scripts/check_language.py` tikrina `title`, `subtitle`, `concept.*`, `reflect`, `sim.config`, `tasks[].q/options/hint/why`. **Jis visai netikrina `outcomes`** — o ten rasta 8 per ilgi (>10 ž.) sakiniai ir 3 žodžiai >13 raidžių. Be to:

1. Skaitmenys ne skaičiuojami žodžiais (`WORD_RE` tik raidės) — 11 atvejų ištariamai >10 žodžių, įrankžiui rodant ≤10.
2. Dviprasmiškumo taisyklės („arba", „nebūtinai") taikomos tik `tasks` laukams, ne `concept.steps`.
3. Veiksmažodžio formos ir nežodžiai (`aprasojęs`, `Pakėlei`) — jokie įrankis nepažįsta; reikia žmogaus akių arba žodyno pagrindo.

Dabartinė `check_language.py --grade 1` būsena: 0 klaidų, 4 įspėjimai (ilgi žodžiai), 22 pastabos (įvardis pradžioje). `validate_content.py --grade 1`: 0/0.

## Lentelė (41 radinys)

Sunkumas: **rimta** = vaikas supranta klaidingai ar nebegali skaityti; **vidutinė** = supranta, bet lėtas skaitytojas stoja; **smulki** = stilius/vieningumas. † — įrankis jau žymi (warn).

| # | Modulis | Laukas | Problema | Siūloma formuluotė | Sunkumas |
|---|---|---|---|---|---|
| 1 | 10-gyvunu-grupes | tasks[2].hint (eil. 58) | Užuomina nukreipia nuo atsakymo: „bet ne apie jos turinį" — o atsakymas „plunksnos" būtent ir yra pagalvės turinys; vaikas gauna priešingą nuorodą | „Pagalvok, kuo dengtas paukštis — ne kailis, ne žvynai." | rimta · **užtaisyta #144** |
| 2 | 16-vandens-busenos | concept.example (eil. 22) | „būna aprasojęs" — tokio žodžio nėra (norėta „užparęs"); vaikas negali suprasti | „Ryte vonios veidrodis būna užparęs." | rimta |
| 3 | 16-vandens-busenos | tasks[2].q (eil. 54) | „aprasojo" — taip pat nežodis | „Ryte vonios veidrodis užparojo. Kas jame?" | rimta |
| 4 | 01-garso-aukstis (muzika) | tasks[0].q (eil. 48) | „Pakėlei … nelietei" — neegzistuoja šios formos (2 asm.: pakėlai, nepalietei) | „Pakėlai aukštį, o garsumo ratuko nepalietei. Kas pasikeitė?" | rimta |
| 5 | 22-sudetis-per-desimti | concept.example (eil. 21) | „Du įdedi į pilną dešimtuką" — „du" skaitomas kaip skaičius arba kaip liepiamasis? Sakinys nelogiškas | „Dvi dėmes įdėk į pilną dešimtuką. Trys lieka." | rimta |
| 6 | 21-erdvines-figuros | outcomes[0] | 15 žodžių viename sakinyje; įrankis outcomes netikrina | „Skiriu kūną nuo jo vaizdo. Kūgis iš priekio atrodo kitaip nei iš viršaus." | rimta |
| 7 | 16-vandens-busenos | subtitle (eil. 6), outcomes[0] (eil. 9) | „neprapuola" — ne bendrinė forma, 2 vietose | subtitle: „Vanduo neišnyksta — jis keičia savo formą"; outcomes: „…vanduo neišnyksta, o būna ore kaip garas." | vidutinė |
| 8 | 16-vandens-busenos | concept.steps[3] (eil. 20) | „nubyra" — retas, neaiškus žodis | „Lašai nubėga atgal į puodą." | vidutinė |
| 9 | 04-skaiciu-tiese | outcomes[0] | 12 žodžių + „skaičių skaičių tiesėje" — netvarkinga | „Rodau skaičius skaičių tiesėje. Judu ja į dešinę arba į kairę." | vidutinė |
| 10 | 04-skaiciu-tiese | outcomes[1] | 11 žodžių | „Paaiškinu, kad pridėti — judėti į dešinę, o atimti — į kairę." | vidutinė |
| 11 | 19-simto-skaiciu-lentele | outcomes[1] | 11 žodžių | „Paaiškinu, kodėl po 19 žemiau stovi 29, o ne 20." | vidutinė |
| 12 | 22-sudetis-per-desimti | outcomes[0] | 11 žodžių | „Sudedu per dešimtį. Pirma papildau dešimtuką, paskui pridedu likusį." | vidutinė |
| 13 | 22-sudetis-per-desimti | outcomes[1] | 12 ištariamų žodžių (skaičiai) | „Paaiškinu, kodėl 8 + 5 patogu skaičiuoti per dešimtuką." | vidutinė |
| 14 | 17-judejimas | outcomes[1] | 11 žodžių | „Paaiškinu, kodėl rutuliai atrieda beveik kartu, nors sveria skirtingai." | vidutinė |
| 15 | 13-akmenelis-popierius | outcomes[2] | 11 žodžių | „Nustoju tikėti „karšta ranka". Rezultatas artėja prie trečdalio." | vidutinė |
| 16 | 13-akmenelis-popierius | concept.title, concept.example † | „Atsitiktinumas" (14 raidžių) — sąvoka būtina moduliui, tai terminas, ne stiliaus klaida | Terminą palikti; įrankio warn priimtinas. Jei trumpinama — tik aplinkiniai sakiniai | vidutinė |
| 17 | 07-desningumai | outcomes[0] (eil. 9) | „pasikartojančią" (15 raidžių); įrankis outcomes netikrina | „Pastebiu kartojančią seką, ją tęsiu ir randu trūkstamą narį." | vidutinė |
| 18 | 07-desningumai | concept.steps[2] (eil. 19), tasks[2].hint (eil. 146) | „prognozė" — sunkus žodis 1 klasei; `big_idea` ir užduotys kitur naudoja „numatyti" | „Tai jau numatymas, o ne spėjimas." / hint: „Pagalvok apie numatymą." | vidutinė |
| 19 | 01-garso-aukstis | concept.steps[2] (eil. 19) | „nebūtinai" — modalus neigimas, uždraustas 1 klasei (vaidmens taisyklė); tikrintuvas concept steps netikrina dviprasmiškumo | „Aukštas garsas gali būti tylus. Tylus garsas gali būti labai aukštas." | vidutinė |
| 20 | 12-bendradarbiavimo-tiltas | outcomes[0] (eil. 9) | „bendradarbiavimas" (17 raidžių) + „pasilikimas sau" — abstraktu 6–7 m. vaikui | „Paaiškinu, kodėl draugo pagalba eina toliau nei vienam." | vidutinė |
| 21 | 12-bendradarbiavimo-tiltas | title (eil. 5) † | „Bendradarbiavimo" (17 raidžių); keičiant reikia `index.json` title | Kūrėjo/dizainerio sprendimas: „Tiltas per upę" (3 ž.) | vidutinė |
| 22 | 04-kaip-zmones-sveikinasi | outcomes[0] (eil. 9) | „nesudėtingą kalbos vartojimo tyrimą" — vertinys iš suaugusių kalbos | „Stebiu, kaip žmonės sveikinasi, ir rašau, ką pastebėjau." | vidutinė |
| 23 | 02-medziagu-bandymas | tasks[1].q (eil. 55), tasks[3].q (eil. 77) | „…įmesti į vandenį" — dalyvis be pagalbinio veiksmažodžio; lėtas skaitytojas stoja | „Metalinį šaukštą ir medinę mentelę įmeta į vandenį. Kuri nusileis į dugną?" / „Mažą akmenuką ir didelį medinį rąstą įmeta į vandenį. Kas plauks?" | vidutinė |
| 24 | 09-augalo-gyvenimas | tasks[2].hint (eil. 59) | „kai pasėji" — neteisinga forma (2 asm.: pasėjai) | „Kas atsitinka pirmiausia, kai pasėjai?" | vidutinė |
| 25 | 11-saziningas-dalijimasis | tasks[1].opt[0] (eil. 42) | „tu dalijai" — neteisinga forma (refleksyvinė „dalijaisi" arba „padalinai") | „Sąžininga, nes tu padalinai." | vidutinė |
| 26 | 11-saziningas-dalijimasis | tasks[1].hint (eil. 47) | „jaustumeisi" — neegzistuoja tokia forma (1 dgs. sąlyginė: jaustumės) | „Kaip jaustumės, jei tau liktų 2?" | vidutinė |
| 27 | 01-garsas-ir-raide | tasks[1].opt[0] (eil. 111 → 122) | „Niekou" — rašyba (niekuo) | „Niekuo — tai tas pats." | vidutinė · **užtaisyta #362** |
| 28 | 23-piktograma-ir-stulpelis | tasks[2].q (eil. 59) | „Už mėlyną spalvą gavo 6 balsus" — trūksta veikėjo; lėtas skaitytojas neranda, kas gavo | „Už mėlyną spalvą buvo 6 balsai." | vidutinė |
| 29 | 18-taskas-tiese-spindulys-atkarpa | tasks[3].opt[1] (eil. 76) | „Taip, bet tik pusiau" — be prasmės šioje situacijoje (taškas negali dalinti pusiau) | „Taip, jei jis būtų ant tiesės." | vidutinė |
| 30 | 13-akmenelis-popierius | outcomes[0], outcomes[2] | 10 žodžių, bet 3 sunkūs žodžiai eilutėje (variantai lygūs, laimėjimas, atsitiktinumas) | „Paaiškinu, kodėl laimėjimas priklauso nuo atsitiktinumo." (8 ž.) | vidutinė |
| 31 | 21-erdvines-figuros | tasks[3].hint (eil. 90) | „Ar kuri n os pusė plokščia?" — netvarkinga konstrukcija | „Ar nors viena pusė plokščia?" | smulki |
| 32 | 21-erdvines-figuros | tasks[3].q → why (eil. 83, 91) | Sinonimas perpėtas be paaiškinimo: q „kamuolys", why „rutulys" | why: „Rutulys (kamuolys) apvalus iš visų pusių, o lėkštė plokščia." | smulki |
| 33 | 18-taskas-tiese-spindulys-atkarpa | tasks[2].q (eil. 62) | „nematome" — asmuo nesutampa su kitomis užduotimis (visur 2 asm.) | „Kodėl nubrėžtos tiesės galas nematomas?" | smulki |
| 34 | 18-taskas-tiese-spindulys-atkarpa | concept.example (eil. 22) | „ten, kur pakeli pieštuką" — kančiozna | „…ten, kur baigiasi piešimas." | smulki |
| 35 | 06-figuros | concept.example (eil. 21) | Trūksta kablelio po dalyvio | „Plytelę pasukus, ji lieka tokia pati." | smulki |
| 36 | 08-metu-laikai | tasks[2].why (eil. 60) | „migrantai" — spaudos žodis, ne vaikietiškas | „Žiemą skrendantys paukščiai rudenį išskrenda." | smulki |
| 37 | 08-metu-laikai | reflect (eil. 86) † | „mėgstamiausias" (14 raidžių), superlatyvas | „Kurį metų laiką tu myli daugiausia?" | smulki |
| 38 | 17-kryptys-ir-vieta | concept.steps[3] (eil. 20) | „Tikram žmogui" — šnekatinė forma | „Su tikru žmogiu kairę randi kitaip." | smulki |
| 39 | 14-pinigai | tasks[1].q (eil. 58), tasks[3].q (eil. 80), tasks[0].why (eil. 55) | „rinkinys" — abstraktesnis nei modulyje kitur vartojami „pinigai" (4 vietos) | „Kuris būdas sumokės tiksliai?" / „Kuriame būde mažiausiai pinigų?" / „…tad pinigai verti 3 eurų." | smulki |
| 40 | 20-laikas-12-ir-24-val | tasks[3].hint | „ką — po pietų" — elipsė su brūkšniu kančiozna | „Pagalvok, ką 2:00 reiškia naktį ir ką reiškia po pietų." | smulki |
| 41 | 01-garsas-ir-raide | outcomes[2] (eil. 11) | „prasidedančius" (14 raidžių); įrankis outcomes netikrina | „Randu kelis žodžius su ta pačia pirmąja raide." | smulki |

## Pasikartojantys modeliai

1. **`outcomes` — įrankio akloji dėmė.** 8 sakiniai >10 žodžių, 3 žodžiai >13 raidžių, sunkūs žodžiai — visi liko nematimi, nes `check_language.py` lauko visai neskaito (LL-52).
2. **Neegzistuojančios veiksmažodžio formos** (5 atvejai, 4 moduliai): „Pakėlei/nelietei", „pasėji", „tu dalijai", „jaustumeisi", „Niekou". Validatorius (diakritika, žodžiai) ir `check_language.py` (ilgis) juos nepagaužia — tik žmogaus akys arba žodyno pagrindas.
3. **Nežodis sakinio vietoje:** „aprasojęs / aprasojo" (16-vandens-busenos, 2 vietos) — norėta „užparęs / užparojo".
4. **Sunkus žodis ten, kur modulis turi kasdienį sinonimą:** „nebūtinai" (→ „gali būti tylus"), „prognozė" (→ „numatymas", kaip `big_idea`), „bendradarbiavimas" (→ „kartu"), „migrantai" (→ „žiemą skrendantys paukščiai"), „rinkinys" (→ „būdas / pinigai").
5. **Skaičių infliacija:** įrankis ne skaito skaitmenų žodžiais; 11 atvejų ištariamai >10 žodžių, kai įrankis rodo ≤10 (daugiausia `20-laikas-12-ir-24-val`, `13-akmenelis-popierius`). Smulki, bet lėtai skaitantis vaikas skaičius taria. Pastaba: santrumpos taškas („2 val.") daro sakinį dviem įrankio matuose — LL-35 šeima.
6. **Asmens nesutapimas:** klausime „…nematome?" (18-taskas) tarp 2 asm. liepiamųjų; „Jo nematome" (16-vandens steps) — priimtina bendrinė pastaboja, palikta.
7. **Dalyvis be pagalbinio veiksmažodžio:** „…įmesti į vandenį" (02-medziagu-bandymas, 2 užduotys).
8. **Hint'as, kuris nukreipia ne į klaidą, o į priešingybę** (10-gyvunu-grupes) — LL-22 šeima, atvirkščia kryptimi (LL-53).
9. **Tikrintuvo 22 „neaiški nuoroda pradžioje" info** — peržiūrėta vienu metu: visų įvardžių (tas/jis/jie/ja) ateityje aiškus, keičiama nieko. Info lygis tinkamas.

## 5 prasčiausių modulių (taisyti pirmiausia)

1. **16-vandens-busenos** — 2 nežodžiai („aprasojęs", „aprasojo") + „neprapuola" ×2 + „nubyra". Vaikas stoja ties kiekvienu trečiu sakiniu.
2. **22-sudetis-per-desimti** — nelogiškas pavyzdys („Du įdedi") + 2 per ilgi outcome sakiniai.
3. **13-akmenelis-popierius** — abstrakčiausias 1 klasės turinys: „atsitiktinumas" outcomes/title/example, 11–12 žodžių outcome sakiniai (2 † įrankio žinomi).
4. **01-garso-aukstis** — neegzistuojančios veiksmažodžio formos pačioje pirmaj užduotyje + „nebūtinai" concept žingsnyje.
5. **10-gyvunu-grupes** — tik vienas radinys, bet jis rimtas: hint'as menkina (rodo nuo „plunksnų", kurios yra atsakymas). **Užtaisyta #144** (hint'as perrašytas).

Šeštas lauka eilės: **21-erdvines-figuros** (15 žodžių outcome + 2 smulkūs).

## Ko auditas NElipęs

- `teacher.*`, `sources`, `svietimas1` — ne vaikui skaitomi.
- Terminologija, kuri yra pačia modulio sąvoka („atsitiktinumas", „kūnas/rutulys", „spindulys/atkarpa", „dešimtukas") — nepakeista; pastatyta tik ten, kur sąvoka turi kasdienį sinonimą.
- „kupiūra" vs „banknotas" (14-pinigai) — jau atviras pasiūlymas #4802, nekartojamas.
- Pedagoginiai ginčai (06-figuros, 15-laikas/20-laikas programos atitiktis) — metodininko/programos-derintojo sritis.

## Taisymo būsena (paleidimas #143, 2026-11-08T09:43)

- **#6, #31, #32 (21-erdvines-figuros)** — pataisyta commit'e 7db8a6d („darbinės kopijos likutis", surastas prieš šį paleidimą; autorystė — nutrūkęs kalbu-redaktoriaus paleidimas, šis paleidimas tik patvirtino grep'u): outcomes[0] suskaidytas į 5 + 8 žodžių, tasks[3].hint → „Ar nors viena pusė plokščia?", tasks[3].why → „Rutulys (kamuolys) …".
- **Naujas radinys (#143), pataisyta:** tasks[0].hint „kokia forma kūgis remiasi į stalą" — „remtis į" vaizduoja atremtą kūną, o kūgis stovi ant pagrindo → „Pažiūrėk, ką kūnis turi apačioje." (pamoka LL-56).
- **Likę atviri:** `outcomes` laukas įrankiui vis dar nepatikrintas (LL-52); „Gretasienis" (sim mygtukas + sim.config 3 sakiniai) vs „stačiakampis gretasienis" (outcomes[1], teacher, programa) — pasiūlymas agents/proposals/2026-11-08-kalbu-redaktorius-gretasienis-pavadinimas.json.

## Taisymo būsena (paleidimas #147, 2026-11-08T10:00)

- **Nauji radiniai (ne buvusioje 41 radinių lentelėje), visi `21-erdvines-figuros`, pataisyta:**
  1. `concept.steps[0]` — „Pasirink kūną ir žvilgsnį." → „Pasirink kūną." (abstraktus „žvilgsnis"; sim mygtukai sako konkrečiai: „Iš priekio / Iš viršaus / Nuo šono").
  2. `concept.steps[2]` — „Pakeisk žvilgsnį." → „Žiūrėk iš kitos pusės." (ta pati priežastis; sim promptas jau vartoja „žiūri").
  3. `tasks[1].hint` — „su kauliuku" → „su kubu" (priekinė nuoroda: „kauliukas" pirmą kartą pasirodo tik `tasks[2].q`).
  4. `tasks[2].hint` — „į kauliuką simuliacijoje" → „į kubą simuliacijoje" (simuliacijoje kauliuko nėra — `geometrija.js BODIES`; pamoka LL-57).
  5. `tasks[3].options[0]` — „Kamuolys didesnis" → „Kamuolys plokščias" (nesusietas kiekis: dydis be atskaitos, gyvenime gali būti teisingas — LL-18; naujas variantas visada klaidingas ir tikrina módulio branduolio painiavą plokščiu/apvaliu).
- **Įrankio akluumė:** visi 5 radiniai liko nematomi `check_language.py` (hint'o kryptis, varianto prasmė, žingsnių abstraktumas — LL-52/LL-53 šeima); modulis įrankyje 0 įrašų ir prieš, ir po.
- **Likę atviri:** `geometrija.js:112` kieta sim pastaba „Pasirink kūną ir žvilgsnį" nesutampa su konkrečiais žingsniais — pasiūlymas `agents/proposals/2026-11-08-kalbu-redaktorius-sim-uzrasas-zvilgsnis.json`; „Gretasienis" (#143 pasiūlymas) vis dar atviras.

## Taisymo būsena (paleidimas #144, 2026-11-08T09:45)

- **#1 (10-gyvunu-grupes)** — pataisyta: tasks[2].hint „Pagalvok apie pagalvę, bet ne apie jos turinį." → „Pagalvok, kuo dengtas paukštis — ne kailis, ne žvynai." (LL-53; senasis hint'as nukreipė nuo atsakymo „Plunksnos", nes pagalvės turinys būtent plunksnos). Patikrinta: DOM zondas (klaidžiant „Žvynai", `.task-feedback` rodo naują tekstą), `check_view.py` 4 plotai (0 problemų, minTaskFont nepakito), `validate_content.py` 0/0. `check_language.py` modulio įrašas nepakito (0/0/1) — įrankis nemato hint'o krypties; tai LL-53 riba, ne atsitraukimas. Redakcija pateko bėgiklio commit'e d0e319d (likučio commit'as; autorystės pastatas — #4998/#5190 atviri).
- **Likę atviri:** kitų modulių radiniai (žr. lentelę); `outcomes` vartai (LL-52) — atviras pasiūlymas (#143).

## Taisymo būsena (paleidimas #148, 2026-11-08T10:17)

- **10-gyvunu-grupes — pakartotinė fresh-eyes peržiūra** (auditas #137 šiam moduliui rado tik #1, užtaisyta #144; šį kartą žiūrima iš naujo). Vienintelis likęs radinys: tasks[3].hint „Paukštį atpažįstame ne pagal skrydį." — 1-asis asmuo daugiskaita vaikui, skaitančiam vienam, ir vienintelis 1-asmens formulys modulyje (kiti hint'ai: 2-asis „Pagalvok…" arba 3-asis klausimas). → „Ne visi paukščiai skraido." (5 žodžiai; tą pačią pagalbą — skrydis nėra požymis; atsakymo „Pingvinas" ir požymių plunksnos/kiaušiniai neatskleidžia). Nauja pamoka LL-60.
- **Skaičiai:** `check_language.py` (modulis): 0 klaida / 0 įspėjimas / 1 info ir prieš, ir po („Jos" — aiški antecedentė iš klausimo; auditas #137 paliko). warn 0→0 (modulis buvo švarus po #144; šio radinio tipas įrankiui nematomas — ta pati situacija kaip LL-53). `validate_content.py` 0/0. `check_view.py` desktop/tablet/phone: 0 problemų, overflow 0, smallCount 0, minTaskFont 21.44/21.44/19.14, tasks 4/4, simVisibleControls 13. DOM zondas: klaidingas „Varnas" → `.task-feedback` = naujas hint'as; seno teksto puslapyje nebeliko; 0 console/page klaidų.
- **Įrankio akluumė:** hint'as asmenimis (kaip ir hint'o kryptis, LL-53) lieka nematomas `check_language.py` — LL-52/LL-53 šeima.

## Taisymo būsena (paleidimas #149, 2026-11-08T10:36)

- **#2, #3 (rimti) — užtaisyta:** `concept.example` „būna aprasojęs" → „būna užparęs"; `tasks[2].q` „aprasojo" → „užparojo".
- **#7 (vidutinė) — užtaisyta:** subtitle „Vanduo neprapuola — jis keičia savo formą" → „Vanduo neišnyksta — jis keičia savo formą"; `outcomes[0]` „…neprapuola, o būna ore kaip garas." → „…neišnyksta, o būna ore kaip garas." Subtitle sinchronizuota `content/lt/grade-01/index.json:53` (metaduomenų kopija — LL-05/LL-21 šeima; be sinchronizacijos modulio kortelėje liktų nežodis).
- **#8 (vidutinė) — užtaisyta:** `concept.steps[3]` „Lašai nubyra atgal į puodą." → „Lašai nubėga atgal į puodą."
- **Naujas radinys (šio paleidimo fresh eyes), užtaisyta:** `concept.big_idea` antrame sakinyje buvo du dalyviniai konstrukcijai — „Šildomas jis kyla į orą, o vėsdamas vėl tampa lašais." 6–7 m. vaikui neperskaitomos (run užduoties kategorija „vertiniai"). → „Kai pakaiti, kyla į orą, o kai atvėsta, tampa lašais." (10 žodžių, be dalyvių; prasmė nepakito — abi būsenų kaitos pusės; big_idea riba 1–2 sakiniai išlaikyta).
- **Skaičiai:** `check_language.py` (modulis): 0 klaida / 0 įspėjimas / 1 info → **0/0/1** (info — `tasks[0].why` „Jis ne dingo, tik pakeitė formą.", antecedentė aiški; audit modelis #9 paliko). Įspėjimų 0→0 dėl to, kad visi 5 radiniai buvo įrankio akluose (nežodžiai „aprasojęs/aprasojo", „neprapuola", retas „nubyra", dalyviniai konstrukcijai — LL-52 šeima); žmogaus akių radiniai **5 → 0**. Klasė: 0 klaida, 4 įspėjimai (kiti moduliai, buvo ir prieš darbą), 21 info. `validate_content.py --grade 1` ir be parametrų → 0/0. `check_audio.py` → 463 tekstai × 2 įrašai (Piper), exit 0.
- **`check_view.py`** (local server, Brave skydų blokada `BRAVE_INIT`, desktop/tablet/phone): **prieš = po** — `checked` 3, `problems` [], `notes` [], exit 0; `overflow` 0/0/0, `smallCount` 0, `tasksVisible` 4/4, `clipped` [], `simVisibleControls` 4, `loading`/`fatal` false, console/page errors 0; `minTaskFont` 21.44 / 21.44 / 19.14 px (tekstai trumpesni, geometrija nepakito).
- **DOM zondas** (`probe149_dom.py`, scratch, Chromium 1440 px, `.venv` Playwright, `google-chrome`, Brave skydų blokada): RESULT OK — 7 nauji teiginiai matomi (`subtitle`, `big_idea` ×2, `outcomes[0]` — jie yra suglaustame `<details>` „Ką suprasi", `app.js:392–394`, todėl zonde imamas `textContent`, ne `innerText`; `concept.example`, `concept.steps[3]`, `tasks[2].q`), 5 seni neberendinami (`neprapuola`, `aprasoj`, `nubyra`, `Šildomas`, `vėsdamas`), sim readout gyvas („Vandens lygis 5 iš 5 · dangtis nuimtas"), 4 užduotys, 3 outcomes, 0 console/page klaidų.
- **Likę atviri:** `sim.config.words` negyvas (niekur neskaitomas) → pasiūlymas `2026-11-08-kalbu-redaktorius-sim-config-zodziai-mirus.json` (LL-61); sim pastabos „virs" → pasiūlymas `2026-11-08-kalbu-redaktorius-sim-virs-lašais.json`; `steps[1]` „Jo nematome" palikta (audit modelis #6 — priimtina bendrinė pastaboja); `check_language.py` nežodžių/dalyvių nemata — įrankio riba, atviras #5827 (`outcomes` vartai) ir LL-52/LL-53 šeima.


## 2026-11-17 — lietuvių kalbos modulių auditas (5 moduliai)

Naujas auditas: `research/wiki/guidelines/lietuviu-kalba-auditas-2026-11-17.md`.

Rasta **5 rimti, 5 vidutiniai, 4 smulkūs** radiniai. Visi 5 moduliai praeina `validate_content.py` ir `check_view.py`, bet turi turinio ir pedagoginių defektų. Visi pateikti `agents/proposals/2026-11-17-kalbu-redaktorius-*.json`:

- 01-garsas-ir-raide: užduotis be paveikslėlio (R1); neįmanomas pabaigos klausimas (R2); „Niekou“ (V1).
- 02-skiemenu-jungimas: „mokykla“ skaidoma mo-kyk-la, o turi būti mo-ky-kla (R3).
- 04-kaip-zmones-sveikinasi: simuliacija pati padaro išvadą „Visi…“ po vieno žmogaus (R4/R5) — užtaisyta #352; garso įrašas taria veiksmą (V4) — užtaisyta #363.
- 05-plakatas-ir-informacija: pusė neteisingų pasirinkimų neturi savo paaiškinimo (V5).

## Taisymo būsena (paleidimas #508, 2026-11-24T13:30)

Modulis: **21-erdvines-figuros** (1 kl., matematika). Audito #137 radiniai #6, #31, #32 ir #143/#147 radiniai jau buvo uždaryti anksčiau; šį kartą peržiūra daryta iš naujo, nuo vaiko, kuris skaito lėtai ir vartoja 200 % teksto.

**Pakeista (13 vietų, visos — formuluotė; `answer` indeksai, `concept`, `teacher`, `sources`, sim JSON raktai nepaliesti):**

| Laukas | Prieš | Po | Priežastis |
|---|---|---|---|
| outcomes[1] | „Įvardiju kubą, rutulį…“ | „Vardinu kubą, rutulį…“ | „Įvardiju“ — suaugusiojo terminas, 6–7 m. vaikui neverčiamas žodis |
| concept.steps[0] | „…iš viršaus **ar** nuo šono.“ | „…iš viršaus **arba** nuo šono.“ | „ar“ yra klausiamasis: nurodymas skaitomas kaip klausimas |
| concept.steps[1] | „Spėk, kokią formą matai, **ir** spausk **jos** mygtuką.“ | „Spėk, kokią formą matai. Tada spausk **tos formos** mygtuką.“ | dvi instrukcijos viename sakinyje + įvardis be daikto |
| sim.intro | „Pasirink kūną **ir** spėk… Tada rinkis: … **ar** nuo šono.“ | „Pasirink kūną. Spėk… Tada rinkis: … **arba** nuo šono.“ | ta pati priežastis; tekstas rodomas virš modelio, skaitomas pirmas |
| labels.viewsHeading | „Iš kur žiūrėsi? Mygtuke…“ | „Pasirink, iš kur žiūrėsi. Mygtuke…“ | užrašas virš mygtukų buvo klausimas, o ne nurodymas |
| notes.lookRight | „…į paveikslą **dešinėje**.“ | „…į **antrą** paveikslą.“ | prie 200 % teksto figūros sukrenta viena po kita — žodis apie vietą tampa neteisingas (nauja pamoka LL-178) |
| notes.allSides | „Apžiūrėjai **jį**…“ | „Apžiūrėjai **kūną**…“ | įvardis sakinio pradžioje be daikto toje pačioje eilutėje |
| bodies.kugis | „Kūgio **pagrindas** apvalus…“ | „Kūgio **apačia** apvali…“ | modulyje tas pats daiktas vadintas dviem žodžiais: užuomina sakė „apačia“, modelis — „pagrindas“ |
| tasks[0].why | „Kūgio **pagrindas** apvalus…“ | „Kūgio **apačia** apvali…“ | ta pati priežastis (atsakymas nepakeistas) |
| tasks[4].why | „…o jo **pagrindas** apvalus.“ | „…o jo **apačia** apvali.“ | ta pati priežastis |
| tasks[1].q | „…stačiakampį, iš viršaus **—** apskritimą. **Kas tai per kūnas?**“ | „…stačiakampį. Iš viršaus matai apskritimą. **Kuris tai kūnas?**“ | brūkšninė elipsė 1 klasei + tas pats klausimas modulyje jau buvo „Kuris tai kūnas?“ (tasks[4]) |
| tasks[1].hint | „…Pažiūrėk į **dėžutę** iš viršaus.“ | „…Pažiūrėk į **kubą** simuliacijoje.“ | „dėžutė“ modelyje neegzistuoja — vaikas jos ieško ir neranda (ta pati šeima kaip #147 radinys „kauliukas“) |
| reflect | „…iš **kiekvienos** pusės… Kaip **jis** atrodo…“ | „…iš **skirtingų** pusių… Kaip **tas daiktas** atrodo…“ | „kiekviena pusė“ kūne nesuskaičiuojama; įvardis vietoj daikto |

**Skaičiai.** `check_language.py --grade 1`: klaidos 0 → 0, įspėjimai 0 → 0, pastabos 53 → 53 (modulyje 0 įrašų ir prieš, ir po — visi 13 radinių buvo žmogaus akių lauke: klausiamasis „ar“, įvardis, sąvokos dubliavimas, varianto objektas modelyje, pozicinis žodis; LL-52/LL-53 šeima). Žmogaus akių radiniai: **13 → 0**. `validate_content.py --grade 1`: 0 klaidų, 0 įspėjimų. `check_audio.py`: 1112 tekstų / 2224 įrašų — nepakito, nes nė vienas pakeistas raktas (`outcomes`, `concept`, `tasks`, `reflect`, `sim.config.intro/labels/notes/bodies`) nėra tariamas; `sim.config.sentences` sąmoningai neliestas, nes tie sakiniai turi mp3 įrašus.

**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972):** prieš ir po vienodai — 1440: `overflow` 0, `smallCount` 0, `minTaskFont` 21,44, `tasksVisible` 5/5; 1024: 0 / 0 / 21,44 / 5/5; 390: 0 / 0 / 19,14 / 5/5; `clipped []`, `loading`/`fatal` false, konsolės klaidų 0, `problems []`.

**DOM zondai:** `probe508_dom2.py` (390 px, `localStorage`/`crypto`/`speechSynthesis` užblokuoti) — sim pastaba po neteisingo spėjimo „Kūgio apačia apvali, o viršus smailas. Pažiūrėk į antrą paveikslą.“; užduočių užuominos („Pažiūrėk, kokia kūgio apačia.“, „…Pažiūrėk į kubą simuliacijoje.“) ir naujas 2-os užduoties klausimas rodomi; `readout` po trijų vaizdų „Ritinys nuo šono: matai stačiakampį. Apžiūrėjai kūną iš trijų pusių.“; tikslo pastaba („Trys vaizdai, vienas kūnas.“) atsiranda tik trečią kartą — tame pačiame `checkGoal()` kelyje, kuris kviečia `api.progress`, tad pažanga žymima pabaigoje, ne po pirmo vaizdo; `localStorage` zonde užblokuotas, todėl žymos įrašo tiesiogiai nematuota; konsolės klaidų 0.

**Palikta sąmoningai:** `title` („Erdvinės figūros“) ir `subtitle` (indekso kopija — LL-05/LL-21, keitimas reikalautų `index.json` sinchronizacijos, o tekstas suprantamas); `sim.config.sentences[*]` (17 sakinių turi garso įrašus — keitimas paliktų vaiką be balso iki pergeneravimo; „Pradedam iš naujo.“ ir „Jis visą laiką buvo tas pats.“ lieka); `bodies.gretasienis` ir `sentences.gretasienis-*` (trumpasis „gretasienis“ vietoj „stačiakampis gretasienis“ — atviras #143 pasiūlymas, ne kalbos redaktoriaus sprendimas); `concept.big_idea` (4 trumpi sakiniai vietoj standarto „1–2“ — 1 klasei trumpesni sakiniai sąmoningesni už ilgesnį su jungtukais; validatoriuje nepažeidžia); `tasks[3].options` („Kamuolys plokščias“ / „Kamuolys apvalus iš visų pusių“ / „Lėkštė neturi krašto“ — skiriasi prasme, `answer` indeksas neliestas).

**Nauji pasiūlymai:** `agents/proposals/2026-11-24-kalbu-redaktorius-ar-vieto-arba.json` (check_language nemato klausiamojo „ar“ instrukcijoje) ir `agents/proposals/2026-11-24-kalbu-redaktorius-sim-seen-etikete-12px.json` (`.ef-seen` 12,8 px — sim teksto minimumo vartai neegzistuoja, #44331). Nauja pamoka: LL-178 (nurodymas pagal vietą ekrane, o ne pagal daiktą).

## Taisymo būsena (paleidimas #509, 2026-11-24)

Modulis `10-gyvunu-grupes`. `check_language.py` modulyje rodė **0 įrašų ir prieš, ir po** — visi radiniai buvo žmogaus akių lauke (LL-52/LL-53 šeima: sakinio tiesa, ne jo ilgis). Šįkart pagrindinis klausimas buvo ne „ar sakinys per ilgas“, o „ar jis teisingas visiems šešiems modelio gyvūnams“ (nauja pamoka LL-179).

| Vieta | Prieš | Po | Priežastis |
|---|---|---|---|
| `subtitle` (+ `index.json`) | „…tai **pasako** maistas, o ne vieta“ | „…tai **parodo** maistas, o ne vieta“ | „pasakyti“ nenaudojama negyvam daiktui; „parodo“ sutampa su `sim.config.sentences.rule` |
| `concept.big_idea` | „…maistą **ir pastogę** gauna… Laukinis **susiranda pats**. Todėl grupę **pasako ne vieta, o tai, kas gyvūnu rūpinasi**.“ | „…**maisto** gauna… Laukinis **maisto** susiranda pats. Todėl grupę **parodo maistas, o ne vieta**.“ | pastogė — kriterijus, kurį paneigia gandras ant tvarto stogo; „tai, kas rūpinasi“ — abstrakti šalutinė 6–7 m. vaikui |
| `concept.steps[2]` | „…ir **palygink, kas lieka, o kas išeina**“ | „…ir **pažiūrėk, kas pasikeitė**“ | palyginimas be kriterijaus; dvejetainis rėmas netinka ežiui (įminga) ir lapei (ateina arčiau) |
| `tasks[1].q` | „Karvė gyvena tvarte, **o gandras ant tvarto stogo**.“ | „Karvė gyvena tvarte. Gandras gyvena ant tvarto stogo.“ | elipsė be veiksmažodžio — lėtas skaitytojas sustoja (ta pati šeima kaip #auditas 23/47) |
| `tasks[1].options[2]` | „Abu, nes jie gyvena **viename kieme**“ | „Abu, nes jie gyvena **prie to paties tvarto**“ | variante atsirado žodis, kurio sąlygoje nėra (kiemas); klaidinga nuoroda į kitą vietą |
| `tasks[2].q` | „**Kodėl katinas yra naminis gyvūnas?**“ | „**Ar katinas naminis, ar laukinis? Kodėl?**“ | sąlyga teigė atsakymą, o variantas „Laukinis, nes gyvena lauke“ į tokį klausimą neatsako |
| `tasks[2].hint` | „**Kodėl žmogus pila jam pieno?**“ | „**Pagalvok, kas katinui duoda maisto.**“ | užuomina klausė apie žmogaus motyvą (vaikas atsakytų „nes nori pieno“), o ne apie kriterijų |
| `tasks[3].q` | „…į kiemą **pažiūrėti vištų**“ | „…į kiemą **pas vištas**“ | netaisyklingas kilmininkas po „pažiūrėti“ |
| `tasks[3].options[2]` | „Taip, nes ji **ieško maisto kieme**“ | „Taip, nes ji **moka gaudyti vištas**“ | 0 ir 2 variantai buvo beveik ta pati mintis (vieta) — dabar skiriasi ašis: įgūdis ≠ žmogaus priežiūra |
| `tasks[3].hint` | „Kas jai **duoda maisto**?“ | „Kas ją **šeria**?“ | naujas variantas atėmė „maistas“ iš klaidingų variantų, tad užuomina ėmė to žodžio neišduoti (LL-22 vartai; validatorius tai pagavo) |
| `tasks[4].options[1]` | „Lieka tvarte ir **lesa šieną su karve**“ | „**Žmogus atneša jam maisto į tvartą**“ | gandras šieno neėda — variantas buvo juokingas, ne klaidingas dėl grupės; naujas tikrina branduolį (maitina žmogus ⇒ naminis?) |
| `tasks[4].why` | „**Karvei šieną duoda žmogus.**“ | „**Karvė lieka, nes jai šieną duoda žmogus.**“ | kontrastas su gandru buvo tik numanomas |
| `tasks[5].q` | „Šuo gyveno **prieglaudoje**. Ten juo rūpinosi…“ | „Šuo gyveno prieglaudoje. **Prieglauda — tai namai, kur šunys laukia šeimos.** Juo rūpinosi…“ | „prieglauda“ 6–7 m. vaikui neaiškus žodis, o nuo jo supratimo priklauso visa užduotis |
| `tasks[5].hint` | „…**Kas visai kitaip?**“ | „…**Ar jis ten buvo laukinis?**“ | nebaigtas klausimas („kas kitaip?“) → klausimas, kuris tikrina kriterijų, o ne įvardija variantą |
| `sim.config.sentences.winter` | „Žiema. Pažiūrėk, **kas lieka, o kas išeina**.“ | „Žiema. Pažiūrėk, **kas pasikeitė**.“ | tas pats dvejetainis rėmas (garso įrašas pergeneruotas) |
| `sim.config.sentences.winterNote` | „**Vieta pasikeitė**, o grupė liko ta pati.“ | „**Atėjo žiema**, o grupė liko ta pati.“ | vietą keičia 2 gyvūnai iš 6; teiginys prieštaravo tam, ką vaikas ką tik matė sąraše (garso įrašas pergeneruotas) |

**Skaičiai.** `check_language.py --grade 1`: klaidos 0 → 0, įspėjimai 0 → 0, pastabos 53 → 53; modulyje 0 įrašų prieš ir po. Žmogaus akių radiniai: **16 → 0** (14 modulio laukuose + 2 `sim.config` sakiniai; `subtitle` pakeistas ir `index.json`, kad metaduomenys nelūžtų — LL-05). `validate_content.py` (be parametrų ir `--grade 1`): 0 klaidų, 0 įspėjimų. `check_audio.py`: 1112 tekstų / 2224 įrašų — skaičiai nepakito (2 sakiniai pakeisti, 2 nauji įrašai × n/s, 4 mp3 pergeneruoti `.venv/bin/python scripts/generate_audio.py`, 4 našlaičiai pašalinti `--prune`), visi 2224 mp3 naudojami.

**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 10-gyvunu-grupes`):** prieš ir po vienodai —
| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | loading/fatal | problems |
|---|---|---|---|---|---|---|---|
| 1440 | 0 | 0 | 21,44 px | 5/5 | [] | false | [] |
| 1024 | 0 | 0 | 21,44 px | 5/5 | [] | false | [] |
| 390 | 0 | 0 | 19,14 px | 5/5 | [] | false | [] |

**DOM zondas** (`probe_gg.py`, 390 px, brauzerio blokai visiems ne vietiniams URL): 5 užduotys su naujais tekstais; sim: 6 kortelės su vieta, abi dėžės, užrakintas „Žiema“ pasako „Pirma sudėk visus gyvūnus. Tada „Žiema“ parodys, kas pasikeis.“ (LL-04), teisingai sudėjus — „Visi gyvūnai savo vietose. Grupę parodo maistas, o ne vieta.“, tada „Žiema“ atrakina ir rodo „Atėjo žiema, o grupė liko ta pati. Karvė vis dar naminė, o gandras — laukinis.“; konsolės klaidų 0.

**Palikta sąmoningai:** `title` „Kas gyvena tvarte?“ (kabliukas; keitimas reikalautų `index.json` ir viso maršruto antraščių); `sim.config.sentences.wrong` „Pažiūrėk ne į vietą, o į tai, kas duoda maistą.“ (kontrastinis neiginys, ne dvigubas; 8 žodžiai; perrašymas būtų stilius, ne defektas); `concept.example` „ūkininkas“ (9 raidės, konkretus ir pažįstamas žodis, ne vertinys); `teacher.*` (suaugusiojo tekstas — pastogės kriterijaus pataisa perduota pasiūlymu); `svietimas1` (ne vaikui skaitoma, o jo 1 žingsnis jau atitinka naują `big_idea`); `tasks[1]`, `tasks[3]`, `tasks[5]` `answer` indeksai ir variantų tvarka — neliesti nė viename.

**Nauji pasiūlymai:** `2026-11-24-kalbu-redaktorius-sim-kieti-tekstai-12px.json` (sim tekstas 12,8 px + 4 sakiniai kode, kurių nemato nei kalbos, nei garso vartai) ir `2026-11-24-kalbu-redaktorius-teacher-pastoges-kriterijus.json` (teacher.goal tebemoko pastogės kriterijaus). Nauja pamoka: LL-179 (kriterijus, kurį paneigia pats modelis).

## Taisymo būsena (paleidimas #510, 2026-11-24T14:27)

Modulis **01-garso-aukstis** (1 kl., muzika). Audito #137 radiniai #4 ir #19 jau buvo uždaryti anksčiau, todėl šį kartą modulis skaitytas iš naujo, nuo 6–7 m. vaiko, kuris klausosi ir skaito lėtai. `check_language.py` modulyje rodė **0 įrašų ir prieš, ir po** (visi radiniai — žmogaus akių lauke: varianto objektas, užuominos kryptis, sakinio elipsė, nesusietas laipsnis).

| Laukas | Prieš | Po | Priežastis |
|---|---|---|---|
| `outcomes[0]` | „Skiriu aukštą garsą nuo **garsaus** ir paaiškinu skirtumą.“ | „Skiriu, kada garsas aukštas, o kada garsus. Paaiškinu skirtumą.“ | „skirti … nuo garsaus“ be daiktavardžio — vaikas ieško, nuo ko skirti (LL-01 šeima) |
| `concept.steps[0]` | „Paklausyk žemo garso, **paskui aukšto**. **Garsumą palik tokį pat.**“ | „Paklausyk žemo garso. Paskui paklausyk aukšto. Garsumo nekeisk.“ | elipsė be veiksmažodžio + sakinys pradedamas galininku; dvi instrukcijos viename sakinyje |
| `concept.steps[2]` | „Aukštas garsas gali būti tylus. **Tylus garsas gali būti labai aukštas.**“ | „Aukštas garsas gali būti tylus. Žemas garsas gali būti garsus.“ | antras sakinys — tos pačios minties veidrodis (simetriška), o „labai aukštas“ — laipsnis be atskaitos; naujas sakinys duoda kitą įstrižainę, kurią vaikas gali patikrinti simuliacijoje |
| `tasks[1].hint` | „**Paklausyk**, kas keičiasi, kai nata lieka ta pati.“ | „Pagalvok, ar garsiau dainuodamas vaikas dainuoja aukščiau.“ | užduotyje nėra garso: „paklausyk“ yra neįvykdomas nurodymas (ta pati šeima kaip hint'as apie simuliacijoje neegzistuojantį daiktą); nauja užuomina nukreipia į klaidingą nuostatą „garsiau = aukščiau“ |
| `tasks[2].options` | „Pirmas“ / „Antras“ / „Abu vienodai“ | „Mažo šuniuko“ / „Didelio šuns“ / „Abiejų vienodai“ | variantas nurodė sakinio eilę, ne daiktą; užduotis pati numeruojama („3.“), tad „Pirmas“ dubliuoja numerį (nauja pamoka LL-180) |
| `tasks[2].hint` | „Aukštis ir garsumas — ne tas pats dalykas.“ | „Šuniukas loja tyliai. Ar tyliai reiškia žemai?“ | buvusi formuluotė — apibrėžimas, ne nuoroda į konkrečią vaiko klaidą; naujoji klausia būtent to, ką vaikas supainiojo |
| `tasks[2].why` | „**Antras** loja žemai, nors ir garsiai.“ | „Didelis šuo loja žemai, nors ir garsiai.“ | `why` liko su eilės žodžiu, kurio variantuose nebeliko |
| `tasks[3].hint` | „Palygink, kaip skamba mažas ir didelis **daiktas**.“ | „Palygink, kaip skamba mažas ir didelis **varpas**.“ | užduotis apie varpus, o užuomina kalbėjo apie „daiktą“ — vaikas ieškojo kito objekto |
| `reflect` | „**Kuris buvo aukštesnis, o kuris garsesnis?** Papasakok.“ | „Pasakyk, kuris buvo aukštesnis. Ar aukštesnis garsas buvo ir garsesnis?“ | senasis klausimas neatsakomas, kai vaiko prisiminti garsai skiriasi tik viena savybe (arba abi savybės keičiasi kartu); naujasis visada atsakomas ir tikrina nepriklausomumą |

**Skaičiai.** `check_language.py --grade 1`: klaidos 0 → 0, įspėjimai 0 → 0, pastabos 53 → 53 (modulyje 0 įrašų ir prieš, ir po — LL-52/LL-53 šeima: sakinio sandara ir varianto objektas, ne jo ilgis). Žmogaus akių radiniai: **9 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): 0 klaidų, 0 įspėjimų. `check_audio.py`: 1112 tekstų / 2224 įrašų — nepakito, nes nė vienas pakeistas raktas (`outcomes`, `concept.steps`, `tasks`, `reflect`) netariamas; `sim.config` (vienintelis tariamas šiame modulyje) neliestas.

**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 01-garso-aukstis`):** prieš ir po vienodai —

| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | loading/fatal | problems |
|---|---|---|---|---|---|---|---|
| 1440 | 0 | 0 | 21,44 px | 4/4 | [] | false | [] |
| 1024 | 0 | 0 | 21,44 px | 4/4 | [] | false | [] |
| 390 | 0 | 0 | 19,14 px | 4/4 | [] | false | [] |

`simFonts.min` = 13,1 px visuose trijuose plotuose, bet tai **ne šio modulio defektas**: garsumo skalės etiketės („tyliai“, „vidutiniškai“, „garsiai“) naudoja platformos žetoną `--fs-xs` (`muzika.js:51`, `font-size:.82rem`), t. y. mažiausią leistiną žetoną, o ne savavališką trupmeną. Sim teksto minimumo standarte dar nėra (#44331), tad tai lieka pastaba, ne vartai — atskiro pasiūlymo nekartoju.

**DOM zondas** (`probe510.py`, 390 px, `localStorage`/`crypto.subtle`/`speechSynthesis` užblokuoti): matomi 7 nauji tekstai (outcomes[0], steps[0], steps[2], trys varianto etiketės, reflect klausimas), senų tekstų puslapyje nebeliko (`Pirmas`, `Antras`, „labai aukštas“, „didelis daiktas“, „Paklausyk, kas keičiasi“ — 0 atitikimų); 2 užduotis po klaidingo „Aukštis“ rodo „Pagalvok, ar garsiau dainuodamas vaikas dainuoja aukščiau.“, po teisingo „Garsumas“ — „Teisingai! Toje pačioje natoje keičiasi tik garsumas.“; 3 užduotis po klaidingo „Mažo šuniuko“ rodo „Šuniukas loja tyliai. Ar tyliai reiškia žemai?“, po teisingo — „Teisingai! Didelis šuo loja žemai, nors ir garsiai.“; 4 užduotis po klaidingo varianto — „Palygink, kaip skamba mažas ir didelis varpas.“; simuliacija gyva („Garsas vidutinis, skamba vidutiniškai.“ → aukštis aukštyn → „Garsas aukštas…“ → garsumas žemyn → „…skamba tyliai.“ → „Keitei aukštį ir garsumą atskirai: tai dvi skirtingos savybės.“), konsolės klaidų 0.

**Audito klaida, kurią reikia žinoti.** Šio audito lentelės radinys **#4** skelbė, kad „Pakėlei … nelietei“ yra neegzistuojančios formos ir siūlė „pakėlai, nepalietei“. Tai netiesa: *kelti* būtasis laikas — „kėliau, **kėlei**, kėlė“, *liesti* — „liečiau, **lietei**, lietė“, tad „pakėlei“ ir „lietei“ yra taisyklingos 2-ojo asmens formos, o „pakėlai“ būtų klaida. Modulis vis tiek buvo perrašytas #151 (dabar „Aukštį pakėlei, o garsumo nekeitei.“), bet klaidinga audito eilutė ateityje gali paskatinti „taisyti“ taisyklingą tekstą — todėl ji žymima čia, o ne trinama iš istorijos.

**Palikta sąmoningai:** `title` („Aukštas garsas ne visada garsus“) ir `subtitle` (indekso kopija — LL-05/LL-21, keitimas reikalautų `index.json` sinchronizacijos, o tekstas suprantamas); `concept.big_idea` (3 trumpi sakiniai vietoj standarto „1–2“ — 1 klasei trumpesni sakiniai sąmoningesni; validatoriuje nepažeidžia); `concept.title` „Dvi atskiros savybės“ (sąvokos pavadinimas, ne sakinys); `tasks[1].q` „Pirma garsiai, paskui tyliai.“ (veiksmažodžio elipsė po to paties veikėjo — prasmė vienareikšmė, o „nata“ vartojama ir seseriniame `03-klausymasis`); `sim.config` (tariamos etiketės „Žemas garsas“… ir `short` „žemas/vidutinis/aukštas“ sutampa su simuliacijos kopėčiomis ir juosta — keitimas paliktų vaiką be balso iki pergeneravimo); `teacher.*` ir `sources` (suaugusiojo tekstas ir šaltiniai — ne vaiko laukas); visi `answer` indeksai (1, 2, 1, 0) ir teisingi variantai — nepaliesti nė viename.

**Naujas pasiūlymas:** `agents/proposals/2026-11-24-kalbu-redaktorius-eiles-tvarka-variantuose.json` (vartai, kurie mato variantą-eilės žodį be daikto). Nauja pamoka: LL-180.

## Taisymo būsena (paleidimas #512, 2026-11-24T14:55)

Modulis **22-sudetis-per-desimti** (1 kl., matematika; audito #137 5-oji vieta sąraše). `check_language.py` modulyje rodė **0 įrašų ir prieš, ir po** — visi radiniai buvo žmogaus akių lauke: neapibrėžtas sąvokos referentas, trūkstantis objektas, brūkšninė elipsė, dvitaškis vietoj veiksmažodžio.

| Laukas | Prieš | Po | Priežastis |
|---|---|---|---|
| `outcomes[1]` | „Paaiškinu, kodėl 8 + 5 **patogu skaičiuoti** per dešimtį.“ | „Paaiškinu, kodėl 8 + 5 **skaičiuoju** per dešimtį.“ | audito #13: 12 ištariamų žodžių; „patogu“ yra vertinimas, o rezultatas prasideda „Paaiškinu, kodėl…“, tad sakinys liko trumpesnis ir veiksmažodinis |
| `concept.big_idea` | „Pirma paimk **tiek**, kiek trūksta iki dešimties.“ | „Pirma paimk **tiek dėmių**, kiek trūksta iki dešimties.“ | „paimk tiek“ be daikto — vaikas ieško, ko imti (LL-01 šeima) |
| `concept.steps[0]` | „Pirmas skaičius jau **dešimtuke**. Suskaičiuok tuščius langelius.“ | „**Dešimtukas turi dešimt langelių.** Pirmas skaičius jau **jame**. Suskaičiuok tuščius langelius.“ | sąvoka niekur neapibrėžta, o tas pats žodis modulyje reiškė ir skaičių 10, ir langelių rėmelį; „dešimtuke yra 8 dėmės“ skambėjo kaip prieštaravimas (nauja pamoka LL-181) |
| `concept.steps[1]` | „Dešimtukas prisipildo **— tai dešimt**.“ | „**Pilname dešimtuke yra dešimt dėmių.**“ | brūkšninė elipsė be veiksmažodžio; naujasis sakinys tą pačią mintį pasako konkrečiai ir tikrinamai modelyje |
| `concept.steps[3]` | „**Kaskart trūksta kito skaičiaus.**“ | „**Kartais trūksta trijų dėmių, kartais vienos.**“ | kiekio neįvardijo niekas: „kito skaičiaus“ nepasako, kiek; konkretūs skaičiai sutampa su 7 + 5 ir 9 + 6 tame pačiame žingsnyje |
| `concept.example` | „Paimk 2 obuolius ir įdėk į krepšį **— bus dešimt**. Liko 3 obuoliai. Viso 13.“ | „**Iš tų penkių** įdėk 2 obuolius į krepšį. **Krepšyje** bus dešimt obuolių. Liko 3 obuoliai. Viso 13 obuolių.“ | audito #5 radinio likutis: nepasakyta, iš kur imti 2 ir ko liko 3 (vaikas mato du skaičių šaltinius); brūkšninė elipsė |
| `tasks[0].q` | „Dešimtuke yra 8 dėmės.“ | „Dešimtuke **jau** yra 8 dėmės.“ | be apibrėžimo sakinys prieštaravo pats sau (dešimtyje aštuonių nėra); kartu su `steps[0]` dabar skaitomas kaip „rėmelyje jau 8, kiek dar trūksta“ |
| `tasks[0].why` | „8 + 2 = 10, todėl **dešimtukui** trūksta dviejų dėmių.“ | „8 + 2 = 10, todėl **dar trūksta** dviejų dėmių.“ | trūksta ne daiktui, o iki skaičiaus; naudininkas klaidino |
| `tasks[1].options[2]` | „Prie dešimties pridėti 5 ir gauti 15“ | „Gauti dešimt, paskui pridėti visus 5“ | klaidingas variantas rėmėsi dešimčia, kurios toje vietoje dar nėra; naujasis tiksliai nusako klaidą (pridedamas visas antras dėmuo), o ne kitą veiksmą |
| `tasks[1].why` | „Iš penkių paimk 2, gausi dešimt, o likusius 3 pridėk: 13.“ | „Iš penkių paimk 2, gausi dešimt. Paskui pridėk likusius 3 ir gausi 13.“ | 10 ištariamų žodžių viename sakinyje su dvitaškiu — lėtas skaitytojas stoja ties dvitaškiu; mintis ta pati |
| `tasks[2].q` | „…6 mėlyni **rutuliai**“ | „…6 mėlyni **kamuoliai**“ | tame pačiame modulyje tas pats daiktas buvo vadinamas dviem vardais (5 užduotis — „kamuoliai“); vaikas ieškojo, ar čia tas pats |
| `tasks[4].q` | „Įdėjo dar 7. Kiek kamuolių **dabar**?“ | „Įdėjo dar 7 **kamuolius**. Kiek kamuolių dabar **dėžėje**?“ | objektas neįvardytas („7“ ko?), o „dabar“ nepasako, kur skaičiuoti |
| `tasks[4].hint` | „Papildyk 16 iki 20 taip, **kaip pildei** dešimtuką.“ | „**Kiek trūksta nuo 16 iki 20?**“ | eigos būtasis „pildei“ + nurodymas „kaip“, kurio vaikas negali atlikti (jau praeityje); naujasis klausia to paties pirmo žingsnio ir neįvardija atsakymo |
| `tasks[4].why` | „16 + 4 = 20, o likusius 3 pridėk: 23.“ | „16 + 4 = 20, o likusius 3 pridėk **ir gausi** 23.“ | dvitaškis vietoj veiksmažodžio, 10 ištariamų žodžių |
| `reflect` | „Pagalvok, kaip skaičiuoji 8 + 5. **Kurį skaičių tau lengviausia papildyti iki dešimties?**“ | „**Kuris kelias tau patogesnis: po vieną ar per dešimtį? Kodėl?**“ | antrasis klausimas neturėjo vieno atsakymo (papildomas visada tas pats pirmas skaičius); naujasis prašo palyginti abu modulio kelius |

**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **53 → 53**; modulyje **0 įrašų prieš ir po** (LL-52/LL-53 šeima: sakinio sandara, referentas, ne jo ilgis). Žmogaus akių radiniai: **15 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų**. `check_audio.py`: **1112 tekstų / 2224 įrašų — nepakito** (nė vienas pakeistas laukas netariamas; `sim.config` neliestas). Kiti CI vartai: `check_registry`, `check_published --path-order`, `check_refs`, `check_docs_facts`, `curriculum_backlog --check`, `check_agents`, `check_art`, `check_lessons` (180 pamokų) — 0 problemų, `check_language --strict` — ✔.

**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 22-sudetis-per-desimti`):** prieš ir po vienodai —

| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | simFont min | loading/fatal | problems |
|---|---|---|---|---|---|---|---|---|
| 1440 | 0 | 0 | 21,44 px | 5/5 | [] | 15,2 px | false | [] |
| 1024 | 0 | 0 | 21,44 px | 5/5 | [] | 15,2 px | false | [] |
| 390 | 0 | 0 | 19,14 px | 5/5 | [] | 15,2 px | false | [] |
| 360 | 0 | 0 | 18,96 px | 5/5 | [] | 15,2 px | false | [] |

**DOM zondas** (`probe512.py`, 390 px, `localStorage`/`crypto.subtle`/`speechSynthesis` užblokuoti, ne vietiniai URL nutraukti): 11 naujų tekstų matomi (outcomes[1], big_idea 2 sakinys, steps[0] abu sakiniai su apibrėžimu, steps[1], steps[3], example, 1 užduoties klausimas, 2 užduoties trečias variantas, 3 užduoties klausimas su „kamuoliai“, 5 užduoties klausimas, reflect); senų tekstų puslapyje **0** (`Pirmas skaičius jau dešimtuke. Suskaičiuok…`, „Dešimtukas prisipildo — tai dešimt“, „Kaskart trūksta kito skaičiaus“, „Paimk 2 obuolius ir įdėk…“, „Prie dešimties pridėti 5 ir gauti 15“, „rutuliai“, „kaip pildei dešimtuką“, „Pagalvok, kaip skaičiuoji 8 + 5“). Grįžtamasis ryšys: 1 užduotis po „3“ → „Suskaičiuok tuščius langelius dešimtuke.“, po „2“ → „Teisingai! 8 + 2 = 10, todėl dar trūksta dviejų dėmių.“; 2 užduotis po klaidingo varianto → „Ar visus penkis reikia dėti į dešimtuką?“, po teisingo → „…Paskui pridėk likusius 3 ir gausi 13.“; 5 užduotis po „22“ → „Kiek trūksta nuo 16 iki 20?“, po „23“ → „Teisingai! 16 + 4 = 20, o likusius 3 pridėk ir gausi 23.“ Simuliacija gyva: 9 + 5, spėjimas 1 → „Į dešimtuką nuėjo 1 dėmė. Ant stalo liko 4. Tavo spėjimas sutapo: 1.“, readout „Dešimt ir dar 4. Viso 14.“, lygybė „9 + 1 = 10, paskui 10 + 4 = 14.“, antras paspaudimas → „Dešimtukas jau pilnas. Ant stalo liko 4.“ Konsolės klaidų **0**.

**Palikta sąmoningai:** `title` („Sudėtis per dešimtį“) ir `subtitle` („Pirma papildyk dešimtuką, paskui pridėk, kas liko“ — indekso kopija, LL-05/LL-21; keitimas reikalautų `index.json` sinchronizacijos, o „papildyk dešimtuką“ sutampa su sim mygtuku ir po `steps[0]` apibrėžimo yra vienareikšmis); `sim.config.sentences` (visi 13 sakinių turi garso įrašus; `pradek` atitinka sim antraštę, o keitimas paliktų vaiką be balso iki pergeneravimo — dublikato klausimas perduotas pasiūlymu); `concept.steps[2]` „Prie dešimties pridėk dėmes, kurios liko ant stalo.“ (7 žodžiai, „kurios“ rodo į dėmes tame pačiame sakinyje); `tasks[1].hint` „Ar visus penkis reikia dėti į dešimtuką?“ (klausimas apie rėmelį, kuris dabar apibrėžtas; atsakymo neišduoda); `tasks[3]` klausimas ir `why` (7 + 5 kelias jau teisingas, „dešimtukas prisipildo“ — modelio žodis); `outcomes[0]` „Pirma papildau dešimtuką, paskui pridedu likusį.“ (sutampa su sim mygtuku, sąvoka apibrėžta `steps[0]`); `teacher.*`, `sources`, `svietimas1` (suaugusiojo tekstas ir šaltiniai — ne vaiko laukas); visi `answer` indeksai (0, 1, 1, 2, 1) ir teisingi variantai — nepaliesti nė viename.

**Naujas pasiūlymas:** `agents/proposals/2026-11-24-kalbu-redaktorius-sim-antraste-dublikatas.json` (ta pati sim antraštė įrašyta ir `matematika.js:2940`, ir `sim.config.sentences.pradek` — tekstai jau išsiskyrė, o kodo sakinio nemato nei kalbos, nei garso vartai). Nauja pamoka: **LL-181** (terminas, kuris reiškia ir daiktą, ir skaičių).

## Taisymo būsena (paleidimas #582, 2026-11-27)

Modulis **10-gyvunu-grupes** (1 kl., pasaulio pažinimas). Šį kartą peržiūra daryta nuo vaiko, kuris skaito lėtai ir viską skaito **vienu sakiniu po kito, be konteksto**: sim dėžutės etiketė skaitoma atskirai, pranešimas ekrane — atskirai nuo to, ką jis ką tik palietė. `check_language.py` modulyje rodė **0 įrašų ir prieš, ir po** — visi radiniai buvo žmogaus akių lauke (beveik tapačios reikšmės variantai, brūkšninė elipsė, retas žodis, sąlygoje nepaminėtas daiktas).

| Laukas | Prieš | Po | Priežastis |
|---|---|---|---|
| `outcomes[0]` | „Skiriu naminius **ir laukinius pagal** tai, kas duoda maistą.“ | „Skiriu naminius gyvūnus **nuo** laukinių. Žiūriu, kas duoda maistą.“ | „skirti X ir Y“ be „nuo“ — 6–7 m. vaikas negali pasakyti, ar skiria du dalykus, ar priskiria abu; 12 žodžių |
| `outcomes[2]` | „Pasakau, **ko augintiniui reikia** iš žmogaus.“ | „Pasakau, **ką naminis gyvūnas gauna** iš žmogaus.“ | „augintinis“ — modulyje nevartojama sąvoka (modulis skiria naminį nuo laukinio), o „ko reikia“ nepasako, ko klausiama (maisto? pastogės? — pastogė modulyje atmetama) |
| `concept.steps[0]` | „Pasirink gyvūną **ir** pažiūrėk, kur jis gyvena.“ | „Pasirink gyvūną. Pažiūrėk, kur jis gyvena.“ | dvi instrukcijos viename sakinyje |
| `concept.steps[1]` | „…kas jam duoda maistą: žmogus **ar jis pats**.“ | „…žmogus **ar pats gyvūnas**.“ | „jis“ po „žmogus“ rodo į žmogų — sakinys skaitomas „žmogus ar žmogus pats“; tai pati modulio ašis, tad dviprasmybė brangiausia |
| `sim.config.bins[laukinis].label` | „Maistą susiranda **pats**“ | „Maistą susiranda **pats gyvūnas**“ | dėžutės etiketė yra **kriterijus**, o jis rodomas atskirai, be kortelės virš jo — „pats“ neturi į ką rodyti (nauja pamoka LL-224) |
| `sim.config.animals[0].trait` | „žmogus atneša šieno ir ją melžia“ | „žmogus **jai** atneša šieno ir ją melžia“ | „atneša“ be naudininko: kas atneša ir kam — vaikas turi atspėti iš žodžio tvarkos |
| `sim.config.animals[5].winter` | „**Įminga** ir miega iki pavasario.“ | „Miega visą žiemą po lapais.“ | „įmigti“ — retas, tarmiškas veiksmažodis; sim sąraše jis vienintelis toks, o vaikas jį skaito kaip nežinomą žodį |
| `sim.config.sentences.wrongBin` | „Ne šitaip. Gyvūnas dar **lentelėje**.“ | „Ne šitaip. **Pagalvok, kas šiam gyvūnui duoda maistą.**“ | „lentelės“ modelyje nėra: yra kortelių juosta ir dvi dėžės, o nė viena etiketė to žodžio nesako — vaikas ieško lentelės (LL-166 šeima, bet ne užduotyje, o sim sakinyje) |
| `sim.config.sentences.hintWaiting` | „**Paaiškės**, kai visi gyvūnai bus savo vietose.“ | „**Kas pasikeis, pamatysi**, kai visi gyvūnai bus savo vietose.“ | „paaiškės“ be to, kam — veiksmas be veikėjo; vaikas nežino, kas paaiškės |
| `sim.config.sentences.winterNote` | „…Karvė vis dar naminė, o gandras **— laukinis**.“ | „…Karvė vis dar naminė. **Gandras vis dar laukinis.**“ | brūkšninė elipsė 1 klasei (ta pati šeima kaip audito #23/#47) |
| `tasks[1].options[0]` | „Gandras, nes jis gyvena **ant tvarto**“ | „…gyvena **ant tvarto stogo**“ | sąlyga sako „ant tvarto stogo“, o variantas nukirto žodį — lėtas skaitytojas lygina ne tuos pačius dalykus |
| `tasks[2].q` | „Žmogus katiną maitina ir juo rūpinasi. Ar katinas naminis, ar laukinis?“ | „**Katinas miega kieme.** Žmogus jį maitina ir juo rūpinasi. Ar katinas naminis, ar laukinis? Kodėl?“ | klaidingas variantas „gyvena **lauke**“ rėmėsi vieta, kurios sąlygoje nebuvo (LL-146); be to klausimas ėjo „kodėl?“, o sakinys jo neturėjo |
| `tasks[2].options[0]` | „Laukinis, nes gyvena **lauke**“ | „Laukinis, nes **jis miega kieme**“ | ta pati priežastis: varianto žodis turi būti sąlygoje (o sąlyga dabar sako „kieme“) |
| `tasks[2].why` | „…nors miega **lauke**“ | „…nors miega **kieme**“ | `why` liko su žodžiu, kurio sąlygoje nebėra |
| `tasks[3].options[1]` | „Ne, **ji** pati susiranda maistą“ | „Ne, **nes** ji pati susiranda maistą“ | kiti du variantai prasideda „Taip, nes…“: trečiasis be „nes“ skaitomas kaip faktas, o ne kaip priežastis |
| `tasks[4].q` | „Kur gandras **randa** maistą?“ | „**Kaip** gandras **susiranda** maistą?“ | variantai atsako „skrenda…“, „žmogus atneša…“, „miega…“ — du iš trijų neatsako į „kur“; „kaip“ apima visus tris |
| `tasks[4].options[2]` | „**Įminga** ir miega iki pavasario“ | „**Lieka lizde ir miega** visą žiemą“ | retas žodis + variantas buvo **nurašytas nuo ežio eilutės tame pačiame sąraše** (ežys tikrai įminga, gandras — ne), tad vaikas galėjo jį rinkti kaip „tą, kurį mačiau“ |
| `tasks[5].q` | „…Paskui jį **paėmė** viena šeima.“ | „…Paskui jį **į savo namus** paėmė viena šeima.“ | „paėmė“ be vietos: paėmė į rankas? į namus? — o klausimas būtent apie namus |
| `tasks[5].options[2]` | „Dabar jis turi savo namus ir vieną **šeimininką**“ | „Dabar jis **gyvena savo namuose su viena šeima**“ | „šeimininkas“ — modulyje nevartojamas žodis, o sąlyga sako „šeima“; du pavadinimai tam pačiam reiškiniui |
| `tasks[5].why` | „…Dabar jis turi savo namus ir **vieną šeimininką**.“ | „…Dabar jis gyvena savo namuose su viena šeima.“ | sinchronizuota su variantu; be to antras sakinys dabar pasako, kas pasikeitė, o ne kartoja variantą |

**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **58 → 58**; modulyje **0 įrašų ir prieš, ir po** (LL-52/LL-53 šeima: referentas, sąlygoje nepaminėtas daiktas, retas žodis — ne sakinio ilgis). Žmogaus akių radiniai: **20 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų**. `check_audio.py`: **1275 tekstų / 2550 įrašų — nepakito**; pakeisti 4 tariami sakiniai (`bins[laukinis].label`, `wrongBin`, `hintWaiting`, `winterNote`) → 4 nauji įrašai × 2 tempus, 4 seni pašalinti (`--prune`), visi 2550 mp3 naudojami. Kiti CI vartai: `check_registry`, `check_published --path-order`, `check_refs`, `check_docs_facts`, `curriculum_backlog --check`, `check_agents`, `check_art`, `check_lessons` (223), `check_language --strict` — 0.

**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 10-gyvunu-grupes`):** prieš ir po vienodai —

| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | simFont min | loading/fatal | problems |
|---|---|---|---|---|---|---|---|---|
| 1440 | 0 | 0 | 21,44 px | 5/5 | [] | 14,7 px | false | [] |
| 1024 | 0 | 0 | 21,44 px | 5/5 | [] | 14,7 px | false | [] |
| 390 | 0 | 0 | 19,14 px | 5/5 | [] | 14,7 px | false | [] |
| 360 | 0 | 0 | 18,96 px | 5/5 | [] | 14,7 px | false | [] |

Papildomai `--text-scale 32` (200 % teksto) @390 ir @360: `overflow` 0, `scale_applied` true, `problems: []` — ilgesnė dėžutės etiketė „Maistą susiranda pats gyvūnas“ telpa ir dvigubame tekste.

**DOM zondas** (`probe582_gg.py`, 390 px, `localStorage`/`crypto.subtle`/`speechSynthesis` užblokuoti, ne vietiniai URL nutraukti): 36/36 lūkesčių žali — 12 naujų tekstų matomi, 13 senų puslapyje **0**; klaidinga dėžė atsako „Ne šitaip. Pagalvok, kas šiam gyvūnui duoda maistą. Liko 6.“; po teisingos — „Karvė: žmogus jai atneša šieno ir ją melžia.“; sudėjus visus — „Visi gyvūnai savo vietose.“; „Žiema“ rodo 6 eilutes su „Ežys — Miega visą žiemą po lapais.“ ir pastabą „Karvė vis dar naminė. Gandras vis dar laukinis.“; 2 ir 4 užduočių užuominos rodomos, 5 užduoties `why` — „Dabar jis gyvena savo namuose su viena šeima.“; konsolės klaidų **0**.

**Palikta sąmoningai:** `title` „Kas gyvena tvarte?“ ir `subtitle` (indekso kopija — LL-05/LL-21; keitimas reikalautų `index.json` sinchronizacijos, o sakinys po #509 jau tikslus); `concept.big_idea` (3 trumpi sakiniai, kriterijus „maistas, o ne vieta“ — sutampa su `sentences.rule`); `concept.example` (karvė / gandras — tie patys du gyvūnai kaip 1 užduotyje, prasmė tiksli); `sentences.start/ask/pickFirst/wrong/lock/done/rule/winter/summer/winterTitle` (tariami, sakiniai trumpi ir vienareikšmiai; „Pažiūrėk ne į vietą, o į tai, kas duoda maistą“ — kontrastinis, ne dvigubas neiginys, 9 žodžiai); `teacher.*`, `sources`, `svietimas1` (suaugusiojo tekstas ir šaltiniai, ne vaiko laukas); visi `answer` indeksai (1, 2, 1, 0, 2) ir variantų tvarka — nepaliesti nė viename.

**Nauji pasiūlymai:** `2026-11-27-kalbu-redaktorius-gyvunu-lauku-garsas.json` (18 rodomų `place`/`trait`/`winter` tekstų neturi nė vieno garso įrašo — `generate_audio.collect()` renka tik `word/syllables/words/sentences/label`) ir `2026-11-27-kalbu-redaktorius-sim-lentele.json` (sim sakinys įvardijo ekrano sritį, kurios modelyje nėra ir kuri neturi vardo). Nauja pamoka: **LL-224**.

## Taisymo būsena (paleidimas #585, 2026-11-27)

Modulis **19-simto-skaiciu-lentele** (1 kl., matematika). Šį kartą žiūrėta ne tik į sakinio ilgį, bet į **tai, ką vaikas palygina**: visi penki klausimai prašo palyginti du lentelės langelius, tad kiekvienas tekstas, kuris tuos langelius vadina skirtingai, vaiką klaidina labiau nei ilgas sakinys.

| Laukas | Prieš | Po | Priežastis |
|---|---|---|---|
| `title` | „Šimto lentelė: žemyn **reiškia dešimt**“ | „Šimto lentelė: žemyn **— dešimčia daugiau**“ | „reiškia“ — vertinys; 1 klasei dešimt yra **eilutė**, o ne reikšmė. Formuluotė dabar skaitoma kaip veiksmas |
| `subtitle` | „Į dešinę skaičius **padidėja** vienu, o žemyn **padidėja** dešimčia“ | „**Dešinėn** skaičius **didėja** vienu, **žemyn — dešimčia**“ | tas pats veiksmažodis du kartus sakinyje (įrankio „kartojasi žodis“ slenkstis 4 raidės jo nepagavo, nes žodžiai ilgesni), o „į dešinę“ ir „žemyn“ — du skirtingi krypties pavadinimai mygtukams „Dešinėn“ / „Žemyn“ |
| `outcomes[0]` | „Skaitau šimto lentelę. Į dešinę skaičius padidėja vienu, o žemyn padidėja dešimčia.“ (12 ž.) | „Skaitau skaičius šimto lentelėje.“ (5 ž.) | 12 žodžių > 10 (standartas §6) ir dvi instrukcijos viename rezultate; krypties taisyklė kartojo `subtitle`, ne rezultatą |
| `outcomes[1]` | „Paaiškinu, kodėl **žemiau** 19 stovi 29, o ne 20.“ | „Paaiškinu, kodėl **lentelėje** žemiau 19 stovi 29, o ne 20.“ | „žemiau“ be daikto — žemiau ko? Kambaryje, lentynoje? Modulis apie lentelę, tad daiktas įvardijamas |
| `concept.big_idea` | „…skaičiai sustatyti **dešimtukais**“ | „…skaičiai sustatyti **eilutėmis po dešimt**“ | „dešimtukas“ šiame modulyje yra 10 langelių grupė (`05-desimtukas`), o čia kalbama apie **eilutę**; du pavadinimai tam pačiam dalykui |
| `concept.steps[0]` | „Rask 19. **Jis** stovi antroje eilutėje, devintas.“ | „Rask 19. Antroje eilutėje **jis** devintas iš kairės.“ | sakinys prasidėjo įvardžiu, kurio antecedentė — ankstesnio sakinio „19“; be to „devintas“ be krypties: devintas iš kairės ar iš dešinės? |
| `concept.steps[2]` | „Palygink 19 ir 29. Pabaiga ta pati, o dešimtis kita.“ | „Palygink 19 ir 29. **Abu baigiasi 9**, o dešimtis kita.“ | „pabaiga“ — autoriaus žodis; vaikas skaito **skaitmenis**. Dabar sakinys pasako, ką tikrinti |
| `concept.steps[3]` | „…yra 20**:** ten skaičius didėja vienu.“ | „…yra 20**. Ten** skaičius didėja vienu.“ | dvitaškis jungė dvi mintis į vieną sakinį; 1 klasei du trumpi sakiniai skaitomi lengviau |
| `sim.config.sentences.spejimas` | „**Spėjimas įrašytas.** Dabar spausk Žemyn.“ | „**Spėjai.** Dabar spausk Žemyn.“ | „spėjimas įrašytas“ — neveikiamasis vertinys; vaikas ką tik pats paspaudė, tad veikėjas yra jis |
| `sim.config.sentences.baigta` | „Dešinėn keičiasi pabaiga, žemyn keičiasi dešimtis.“ | „Dešinėn keičiasi pabaiga**. Žemyn** keičiasi dešimtis.“ | ta pati dvitaškio/brukšnio problema: du veiksmai, vienas sakinys |
| `tasks[0].q` | „Simuliacijoje **nuo 19 eini** vienu langeliu žemyn. Kuris skaičius **pažymėtas**?“ | „Simuliacijoje **nuo 19 nueik** vienu langeliu žemyn. Kuris skaičius **bus pažymėtas**?“ | esamasis laikas „eini“ skamba kaip aprašymas, o ne kaip užduotis; „pažymėtas“ (būtasis) rodo į tai, kas jau įvyko, o vaikas dar nepajudėjo |
| `tasks[0].hint` | „Žemyn reiškia **kitą eilutę, o ne kitą skaičių iš eilės**.“ | „Žemyn — **kita eilutė, o ne sekantis skaičius**.“ | 10 žodžių, o užuomina turi būti trumpa; „skaičius iš eilės“ — netaisyklinga konstrukcija |
| `tasks[1].hint` | „Skaičiuok **dešimtukais**, o ne po vieną.“ | „Skaičiuok **dešimtimis**, o ne po vieną.“ | „dešimtukais“ čia reiškia „grupėmis po dešimt“ — teisinga forma „dešimtimis“ (kaip `34-dvizenklis-plius-dvizenklis`: „dešimtys sudedamos su dešimtimis“) |
| `tasks[2].why` | „72 + 1 = 73**:** pasikeičia tik pabaiga.“ | „72 + 1 = 73**. Pasikeičia** tik pabaiga.“ | dvitaškis 1 klasei — du sakiniai skaitomi aiškiau |
| `tasks[3].hint` | „Vienas langelis žemyn **reiškia dešimt**. **Suskaičiuok** tris dešimtis.“ | „Vienas langelis žemyn **prideda dešimt**. **Skaičiuok** tris dešimtis.“ | „reiškia dešimt“ — ta pati vertinio šeima kaip `title`; „suskaičiuok“ (11 raidžių) keičiamas kasdieniu „skaičiuok“ |
| `tasks[4].q` | „Eik nuo 87 du **žingsnius** kairėn ir vieną žemyn.“ | „Eik nuo 87 du **langelius** kairėn ir vieną žemyn.“ | tame pačiame sakinyje „žingsnius“ ir „langelį“ — du matai tam pačiam judesiui; modelis juda **langeliais** |
| `reflect` | „Pagalvok, kodėl **žemiau** 19 yra 29.“ | „Pagalvok, kodėl **lentelėje** žemiau 19 yra 29.“ | ta pati priežastis kaip `outcomes[1]`: „žemiau“ be daikto |

**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **58 → 58**; modulyje **0 įrašų ir prieš, ir po** (LL-52/LL-53 šeima: vertinys, tas pats veiksmažodis du kartus, žodis be daikto — ne sakinio ilgis). Žmogaus akių radiniai: **17 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų**. `check_audio.py`: **1275 tekstų / 2550 įrašų**; 2 pakeisti tariami sakiniai (`spejimas`, `baigta`) → 2 nauji įrašai × 2 tempus, 2 seni pašalinti (`--prune`), visi 2550 mp3 naudojami. `blokas` sąmoningai grąžintas į seną tekstą („Toliau lentelėje nieko nėra.“ — 5 ž., vienareikšmis). Simuliacijos kodo šablone pakeistas ir neskambantis įvadinis sakinys `#shl-lead` („Judėk rodyklėmis“ → „Pirma spėk, paskui judėk“), nes iki spėjimo rodyklių mygtukai scenoje **nerodomi**, o sakinys liepė atlikti veiksmą, kurio tuo metu nėra (LL-205 šeima).

**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 19-simto-skaiciu-lentele`), prieš = po:**

| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | simFont min | loading/fatal | problems |
|---|---|---|---|---|---|---|---|---|
| 1440 | 0 | 0 | 21,44 px | 5/5 | [] | 13,4 px | false | [] |
| 1024 | 0 | 0 | 21,44 px | 5/5 | [] | 13,4 px | false | [] |
| 390 | 0 | 0 | 19,14 px | 5/5 | [] | 10,5 px | false | [] |
| 360 | 0 | 0 | 18,96 px | 5/5 | [] | 9,7 px | false | [] |

Papildomai `--viewports small,tiny` @360 ir @320: `overflow` 0, `smallCount` 0, `minTaskFont` 18,96 / 18,72. `--text-scale 200` @390 ir @360: `overflow` 0, `scale_applied` true, `scaled_problems: []`.

**DOM zondas** (`scratch/probe585_shl.py`, 390/360/1440 px, `localStorage`/`crypto.subtle`/`speechSynthesis` užblokuoti): spėjimas „29“ → „Tavo spėjimas: 29. Sutapo.“, pastaba „Spėjai. Dabar spausk Žemyn.“, žemyn → „19 → 29. Pabaiga ta pati (9), dešimtis kita (1 → 2). Spėjai 29. Tai sutapo.“, po keturių krypčių — „…Dešinėn keičiasi pabaiga. Žemyn keičiasi dešimtis.“; 4 garso įrašai groja; konsolės klaidų **0**.

**Palikta sąmoningai:** `concept.example` (plakatas, tas pats 19 → 29 → 20 kaip 1 užduotyje — pavyzdys turi kartoti modelį); `concept.title` „Lentelė, o ne sąrašas“ (kontrastinis, 1 klasei suprantamas, kartoja `big_idea`); `tasks[0..4].why` skaičių užrašai („19 + 10 = 29“ — modelio kalba, ne ilga proza); `tasks[4].hint` („Judant kairėn keičiasi pabaiga, judant žemyn keičiasi dešimtis“ — 8 ž., abi kryptys įvardytos); `sim.config.sentences.spek/is-naujo` ir `blokas` (trumpi, vienareikšmiai); `teacher.*`, `sources`, `svietimas1` (suaugusiojo laukai); **visi `answer` indeksai (1, 2, 0, 2, 0) ir variantų tvarka — nepaliesti nė viename**. `title` keitimas atliktas tik po to, kai patikrinta, kad jis nesutampa su `index.json` (LL-05) ir su `research/wiki/grades/01/index.md`.

**Nauji pasiūlymai:** `2026-11-27-kalbu-redaktorius-wiki-vardas-nelyginamas.json` (wiki krypties lentelė lygina tik pirmą pavadinimo žodį, todėl `title` pakeitimas lieka nelyginamas — neigiamas zondas rc 0). Nauja pamoka: **LL-227**.

## Taisymo būsena (paleidimas #990, 2026-12-18)

Modulis **13-akmenelis-popierius** (1 kl., žaidimų teorija). Audito #137 radiniai (#15, #16, #30) anksčiau jau buvo pakeisti iki šio paleidimo (dabartiniai `outcomes` trumpi, `subtitle` — „Kodėl negalima tiksliai numatyti“), tad modulis skaitytas iš naujo, nuo 6–7 m. vaiko. `check_language.py` modulyje rodė **0 įrašų ir prieš, ir po** — visi radiniai buvo žmogaus akių lauke (brūkšninė elipsė, elipsė be veiksmažodžio, užuominos kryptis, dviejų klaidingų variantų tapačios reikšmės, klaidingas veiksmo žodis).

| Laukas | Prieš | Po | Priežastis |
|---|---|---|---|
| `outcomes[2]` | „Paaiškinu, kodėl **ėjimo iš anksto žinoti negalima**.“ | „Paaiškinu, kodėl negalima žinoti **draugo ėjimo**.“ | neįvardytas daiktas ir nukeltas „iš anksto“; kas čia „ėjimas“ ir kieno jis žinomas — neišku iš eilutės |
| `concept.big_idea` | „Žaidime **trys ėjimai**. **Nė vienas nėra stipresnis: kiekvienas nugali vieną ir pralaimi kitam.**“ | „Žaidime **yra** trys ėjimai. **Nė vienas ėjimas** nėra stipresnis. **Kiekvienas nugali vieną ėjimą ir pralaimi kitam ėjimui.**“ | telegraminis „trys ėjimai“ be veiksmažodžio + „vieną“ be daiktavardžio (LL-01 šeima); dvitaškis jungė dvi mintis į vieną 10 ž. sakinį |
| `concept.steps[1]` | „Kiekvienas ėjimas nugali vieną ir pralaimi kitam.“ | „Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.“ | „vieną“ be daikto; nauji trys sakiniai — tas pats ratas, kurį vaikas mato simuliacijos pastaboje (`DUEL`), kiekvienas 3 ž. |
| `concept.steps[2]` | „Po kiekvieno ėjimo **pažymėk**, kas laimėjo.“ | „Po kiekvieno ėjimo **pažiūrėk**, kas laimėjo.“ | simuliacija rezultatus įrašo pati — vaikas nieko nežymi; nurodymas veikė neįvykdomą veiksmą |
| `concept.steps[3]` | „**Po daug ėjimų** palygink, **kiek buvo kiekvieno rezultato**.“ | „**Po kelių ėjimų** palygink, **kuri juosta ilgiausia**.“ | „daug“ be kiekio (LL-01 šeima), „kiekvieno rezultato“ abstraktu; simuliacijoje lyginamos juostos (jos vadinamos `juosta`) |
| `concept.example` | „Tu parodei akmenėlį, draugas — žirkles. … **Kitą kartą gali būti atvirkščiai.**“ | „Tu parodei akmenėlį, **o draugas parodė** žirkles. … **Kitą kartą draugas gali nugalėti.**“ | brūkšninė elipsė vietoj veiksmažodžio; „atvirkščiai“ abstraktu, o veikėjas neįvardytas |
| `tasks[0].q` | „**Laimėjai 4, pralaimėjai 2, lygiosios 3.** Kiek ėjimų buvo?“ | „Tu laimėjai 4 **kartus**, o pralaimėjai 2 **kartus**. **Lygiųjų buvo 3.** **Kiek iš viso ėjimų?**“ | mišri asmens forma („laimėjai“ + „lygiosios 3“ be veiksmažodžio) ir kiekis be daikto („laimėjai 4“ ko?); „iš viso“ sutampa su sim įskaitos eilute |
| `tasks[0].hint` | „Sudėk tris skaičius: **laimėjimus, pralaimėjimus ir lygiąsias**.“ | „Sudėk tris skaičius.“ | po „skaičius“ išvardyti daiktavardžius netaisyklinga; užduotyje tik trys skaičiai, tad užuomina trumpesnė ir vienareikšmė |
| `tasks[0].why` | „4 + 2 + 3 = 9, **todėl** ėjimų buvo devyni.“ | „4 + 2 + 3 = 9. **Iš viso buvo devyni ėjimai.**“ | vienas sakinys su skaičiavimu ir išvada (ištariamai 11 ž.); du trumpi sakiniai |
| `tasks[1].hint` | „Iš devynių atimk laimėjimus, **paskui** pralaimėjimus.“ | „Iš devynių atimk laimėjimus **ir** pralaimėjimus.“ | trupinta elipsė be antro veiksmažodžio; „ir“ apima abu atėmimus |
| `tasks[1].why` | „9 − 4 − 2 = 3, **todėl** lygiosios buvo trys.“ | „9 − 4 − 2 = 3. **Lygiosios buvo trys.**“ | ta pati skaičiavimo + išvados sakinio šeima |
| `tasks[2].q` | „**Laimėjimų 4, pralaimėjimų 2, lygiųjų 3.** Kuri juosta ilgiausia?“ | „**Buvo 4 laimėjimai, 2 pralaimėjimai ir 3 lygiosios.** Kuri juosta ilgiausia?“ | trys kilmininko vardai be veiksmažodžio — lėtas skaitytojas sustoja (auditas #23/#47 šeima) |
| `tasks[2].options` | „Pralaimėjimų“ / „Lygiųjų“ / „Laimėjimų“ | „Pralaimėjimų **juosta**“ / „Lygiųjų **juosta**“ / „Laimėjimų **juosta**“ | variantai neatsakė į klausimą „Kuri **juosta**?“ — buvo tik kilmininkai (klausimo žodis „juosta“ neturėjo atitikmens); tvarka ir `answer` nepakeisti |
| `tasks[2].why` | „**Keturi yra daugiausia**, todėl ilgiausia laimėjimų juosta.“ | „**Iš 4, 2 ir 3 daugiausia yra 4.** Todėl ilgiausia laimėjimų juosta.“ | „keturi yra daugiausia“ be palyginamųjų skaičių; naujasis sakinys parodo, su kuo lyginta |
| `tasks[3].options[0]` | „Taip, jei gerai **pažiūriu**“ | „Taip, jei gerai **pažįstu draugą**“ | „pažiūriu“ neturi į ką žiūrėti (draugo ėjimas dar neparodytas); naujasis variantas — tikra mokinio klaida („pažįstu“ ⇒ „numatau“) |
| `tasks[3].hint` | „Pagalvok, ar **jis** žino, ką parodysi tu.“ | „Pagalvok, ar **draugas** žino, ką parodysi.“ | įvardis „jis“ ir kirčiuotas „tu“ — vaikas turi atspėti, kas „jis“; dabar tas pats daiktas kaip klausime |
| `tasks[3].why` | „Draugas kiekvieną ėjimą renkasi iš naujo. Todėl **visų laimėjimų žinoti negalima**.“ | „Draugas kiekvieną ėjimą renkasi iš naujo. Todėl **nežinai, kas laimės**.“ | „visų laimėjimų žinoti negalima“ — neįvardytas kiekis be nuorodos; išvada dabar atsako į patį klausimą |
| `tasks[4].q` | „Žaidei devynis ėjimus. Ar galėjo būti **nulis lygiųjų**?“ | „Žaidei devynis ėjimus. Ar galėjo būti, **kad lygiųjų nebuvo**?“ | „nulis lygiųjų“ — suaugusiojo konstrukcija; 6–7 m. vaikui įprastesnis „kad … nebuvo“ |
| `tasks[4].options` | „Galėjo, **taip nutinka**“ / „Ne, **taip nebūna**“ / „Ne, lygiosios būna **visada**“ | „Galėjo, lygiųjų gali nebūti.“ / „Ne, lygiosios būna **bent kartą**.“ / „Ne, lygiosios būna **kiekvieną kartą**.“ | du klaidingi variantai („taip nebūna“ ir „būna visada“) teigė tą patį, kad lygiosios neišvengiamos — dabar skiriasi kiekis (bent kartą vs kiekvieną kartą); 0 ir 1 indeksai nepakeisti |
| `tasks[4].hint` | „Prisimink, **jog** abu galite parodyti skirtingus ėjimus.“ | „Prisimink, **kad** abu galite parodyti skirtingus ėjimus.“ | „jog“ — raštinė forma 6–7 m. vaikui; prasmė ta pati |
| `tasks[4].why` | „Jei **niekada neparodėte** to paties ėjimo, lygiųjų nebūna.“ | „Jei **visada abu parodėte skirtingus** ėjimus, lygiųjų nebuvo.“ | teiginys su „niekada“ ir neiginiu sunkiai perskaitomas; teigiama forma sako tą patį ir sutampa su sąlyga (devyni ėjimai, kai niekas nesutapo) |

**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **75 → 75**; modulyje **0 įrašų ir prieš, ir po** (LL-52/LL-53 šeima: sakinio sandara, referentas, varianto objektas). Žmogaus akių radiniai: **21 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų**. `check_audio.py`: **4765 tekstų / 9530 įrašų**; 19 pakeistų tariamų tekstų (klausimai, variantai, užuominos, `why` su „Teisingai!“) → 38 nauji įrašai × 2 tempus (Piper `lt_LT-reginute1`), 38 seni našlaičiai pašalinti (`--prune`), visi 9530 mp3 naudojami, ffprobe patikrinti 9530 įrašai.

**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 13-akmenelis-popierius`), prieš = po:**

| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | simFont min | loading/fatal | problems |
|---|---|---|---|---|---|---|---|---|
| 1440 | 0 | 0 | 21,44 px | 5/5 | [] | 14,4 px | false | [] |
| 1024 | 0 | 0 | 21,44 px | 5/5 | [] | 14,4 px | false | [] |
| 390 | 0 | 0 | 19,14 px | 5/5 | [] | 14,4 px | false | [] |

Papildomai `--text-scale 200` @390: `overflow` 0, `scaled_problems: []`, `scaled_unapplied: []` (pasirinkimų eilutės lūžta į 2 eilutes, 3 žodžiai — tai `scaled_broken_words` informacija, ne vartų klaida).

**DOM zondas** (`scratch/probe990.py`, 390 px, `localStorage`/`crypto.subtle`/`speechSynthesis` užblokuoti, ne vietiniai URL nutraukti): 17 naujų tekstų matomi iškart, senų tekstų puslapyje **0**; 1 užduoties klaidingas „6“ → „Sudėk tris skaičius.“, teisingas „9“ → „Teisingai! 4 + 2 + 3 = 9. Iš viso buvo devyni ėjimai.“; 2 → „Teisingai! 9 − 4 − 2 = 3. Lygiosios buvo trys.“; 3 → „Teisingai! Iš 4, 2 ir 3 daugiausia yra 4. Todėl ilgiausia laimėjimų juosta.“; 4 → „Teisingai! Draugas kiekvieną ėjimą renkasi iš naujo. Todėl nežinai, kas laimės.“; 5 klaidingas „kiekvieną kartą“ → „Prisimink, kad abu galite parodyti skirtingus ėjimus.“, teisingas → „Teisingai! Jei visada abu parodėte skirtingus ėjimus, lygiųjų nebuvo.“; sim gyva (readout „Laimėjimai 0, pralaimėjimai 0, lygiosios 0. Ėjimų 0.“); konsolės klaidų **0**.

**Palikta sąmoningai:** `title` („Akmenėlis, žirklės, popierius“) ir `subtitle` („Kodėl negalima tiksliai numatyti“ — indekso kopija, LL-05/LL-21, keitimas reikalautų `index.json` sinchronizacijos, o sakinys trumpas ir teisingas); `concept.title` „Skaičiuok, o ne spėk“ (kontrastinis, 4 ž., sutampa su sim esme); `concept.steps[0]` („akmenėlį, žirkles ar popierių“ — „ar“ vartojamas išvardijimui, ne dviprasmiui pasirinkimui; vienas ėjimas renkamas iš trijų); `concept.steps[2]` ir `steps[3]` po pataisymo trumpi ir sutampa su sim (juostos, 9 ėjimų tikslas); `outcomes[0..1]` (5 ž., „lygiąsias“ ir „pralaimėjimus“ — modulio sąvokos, 13 raidžių leistina); `tasks[1].q` (9 ėjimai, 4 laimėjimai, 2 pralaimėjimai — 9 ištariami žodžiai, vienareikšmis); `tasks[2].q` „Kuri juosta ilgiausia?“ (juosta yra sim piešiama juosta ir sim pastaba sako „juosta ilgiausia“); `tasks[2].options` pilni „X juosta“ (nors „Pralaimėjimų juosta“ turi „Laimėjimų juosta“ požodį, jos skiriasi prasme ir žodžio pradžia — kitokia formuluotė pakeistų klausimo objektą); `tasks[4].optional` ir visi `answer` indeksai (1, 0, 2, 1, 0) bei variantų tvarka — nepaliesti nė viename; `reflect` („Sužaisk su draugu dešimt ėjimų. Kurio rezultato buvo daugiausia?“ — 8 ž., aišku); `sim` (component `akmenelis-popierius`, config tuščias — sim kodo neliesta); `teacher.*`, `sources`, `svietimas1` (suaugusiojo tekstas ir šaltiniai — ne vaiko laukas); `svietimas1[0]` „nė vienas ėjimas nestipresnis“ palikta (ne vaiko laukas).

**Naujų pasiūlymų ar pamokų šį paleidimą neteikta.**

## Taisymo būsena (paleidimas #991, 2026-12-18)

Modulis **07-desningumai** (1 kl., matematika). Audito #137 radiniai #17 („pasikartojančią“ → trumpesnis sakinys) ir #18 („prognozė“ → „numatymas“) jau buvo pataisyti iki šio paleidimo, tad modulis skaitytas iš naujo. `check_language.py` modulyje rodė **0 įrašų ir prieš, ir po** — visi radiniai buvo žmogaus akių lauke (sakinio sandara, abstraktus „elementas“, klaidingai supanti klausimo forma, užuominos kryptis).

| Laukas | Prieš | Po | Priežastis |
|---|---|---|---|
| `concept.big_idea` | „Dėsningumas **— tai** tvarka, kuri kartojasi.“ | „Dėsningumas **yra** tvarka, kuri kartojasi.“ | brūkšninė sąvoka 1 klasei; veiksmažodinis sakinys skaitomas tiesiau |
| `concept.steps[1]` | „Taisyklė: **du skirtingi elementai** kartojasi iš eilės.“ | „Taisyklė: **raudonas ir mėlynas** kartojasi iš eilės.“ | „elementai“ — abstraktus terminas; taisyklė nesiejama su ankstesniame žingsnyje matoma seka |
| `concept.steps[3]` | „Kartais **vieno elemento** trūksta viduryje.“ | „Kartais viduryje trūksta **vienos figūros**.“ | tas pats „elementas“; modelyje ir užduotyse vartojama „figūra“ |
| `sim.config.tasks[0..4].prompt` | „Kas eina toliau?“ (4 vietos), „Kas ten stovi?“ | „**Kuri figūra** eina toliau?“, „Kas stovi **tuščioje vietoje**?“ | „kas“ nepasako, kad atsakymas yra figūra; „ten“ neturi daikto, o 5-oji trūkstama vieta — ne viduryje, o penkta iš šešių |
| `tasks[0].q` | „Seka: 1, 2, 1, 2, 1, … **Kas toliau?**“ | „… **Kuris skaičius** eina toliau?“ | klausimas be klausiamojo žodžio, kuris atitiktų skaičių variantus |
| `tasks[0].why` | „Kartojasi pora 1, 2 **—** todėl po 1 eina 2.“ | „Kartojasi pora 1 **ir** 2. Todėl po 1 eina 2.“ | brūkšninė elipsė; du trumpi sakiniai |
| `tasks[1].q` | „Seka: 🔺🔺🔻 🔺🔺🔻 … Kas bus **po dviejų vienodų trikampių**?“ | „Seka: 🔺🔺🔻 🔺🔺 … **Kuri figūra eina toliau?**“ | rodyta pilnų dviejų grupių seka su „…“, o klausta apie vidinę grupės vietą: vaikas, laukdamas kito elemento po paskutinio 🔻, rinktų 🔺, nors klausimas nurodė 🔻 (atsakymas nepakeistas — 🔻, indeksas 1) |
| `tasks[1].hint` | „Rask taisyklę: **kiek aukštyn, kiek žemyn?**“ | „**Suskaičiuok, kiek trikampių rodo aukštyn.**“ | krypties prieveiksmiai be veiksmažodžio „rodo“; 6–7 m. vaikas nepasako, kas „aukštyn“ |
| `tasks[1].why` | „Taisyklė **„du aukštyn, vienas žemyn“**.“ | „Du trikampiai rodo aukštyn, vienas žemyn.“ | pilnas veiksmažodinis sakinys vietoj elipsės ir kabliukų |
| `tasks[2].hint` | „Pagalvok, kam tau **pačiam** praverčia tvarka.“ | „Pagalvok, **kur** tau praverčia tvarka.“ | „kam“ ir „pačiam“ apsunkina klausimą; 5 žodžiai |
| `tasks[3].hint` | „Pažiūrėk į antrą grupę. **Kiek elementų joje yra?**“ | „**Palygink abi grupes.**“ | klausimas apie elementų skaičių (3) atsakymo neišduoda, bet ir nenukreipia į veiksmą; „elementų“ — abstraktus žodis |
| `tasks[3].why` | „Grupėje trys **elementai**: du apskritimai ir viena žvaigždė.“ | „Grupėje trys **figūros**: du apskritimai ir viena žvaigždė.“ | tas pats „elementas“ → „figūra“ |
| `reflect` | „Ar **jis** supras taisyklę?“ | „Ar **draugas** supras taisyklę?“ | įvardis sakinio pradžioje; draugas įvardytas prieš tai esančiame sakinyje, bet vaikui aiškiau tiesiogiai |

**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **75 → 75**; modulyje **0 įrašų ir prieš, ir po** (LL-52/LL-53 šeima: sakinio sandara, abstraktus žodis, klausimo kryptis). Žmogaus akių radiniai: **17 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų**. `check_audio.py`: **4765 tekstų / 9530 įrašų**; pakeisti 8 tariami tekstai (`tasks[0].q`, `tasks[0].why`, `tasks[1].q`, `tasks[1].hint`, `tasks[1].why`, `tasks[2].hint`, `tasks[3].hint`, `tasks[3].why` su „Teisingai!“) → 16 naujų įrašų × 2 tempus (Piper `lt_LT-reginute1`), 16 senų pašalinti (`--prune`), visi 9530 mp3 naudojami.

**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 07-desningumai`), prieš = po:**

| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | simFont min | loading/fatal | problems |
|---|---|---|---|---|---|---|---|---|
| 1440 | 0 | 0 | 21,44 px | 4/4 | [] | 15,2 px | false | [] |
| 1024 | 0 | 0 | 21,44 px | 4/4 | [] | 15,2 px | false | [] |
| 390 | 0 | 0 | 19,14 px | 4/4 | [] | 15,2 px | false | [] |

**DOM zondas** (`probe991.py`, 390 px, `localStorage`/`crypto.subtle`/`speechSynthesis` užblokuoti): 6 nauji tekstai matomi iškart (big_idea, steps[1], steps[3], sim prompt „Kuri figūra eina toliau?“, 1 užduoties klausimas, reflect), senų tekstų puslapyje **0**; likę 6 nauji tekstai (užuominos ir `why`) rodomi tik po atsakymo — jie patvirtinti `validate_content.py` ir `check_audio.py`; konsolės klaidų **0**.

**Palikta sąmoningai:** `title` („Dėsningumai“) ir `subtitle` („Seka, kurią gali numatyti“ — indekso kopija, LL-05/LL-21, trumpi ir tikslūs); `concept.title` („Taisyklė, kuri kartojasi“); `concept.example` („du geltoni, vienas žalias“ — sutampa su matoma emoji seka, „po dviejų geltonų“ kontekste vienareikšmis); `concept.steps[0]` ir `steps[2]` (raudonas/mėlynas seka ir „numatymas, o ne spėjimas“ — sutampa su `big_idea` ir sim); `outcomes[0..2]` (9, 5, 5 ž. — audito #17 jau pataisytas, „ko trūksta“ aišku tame pačiame sakinyje); `tasks[0].hint` („Suskaičiuok, kiek skaičių kartojasi vienoje grupėje.“ — 8 ž., tikrina grupės dydį); `tasks[2].q/options/why` („nukopijuoti“ — klaidingas variantas, prasmė aiški; „numatyti“ atsakyme); `tasks[3].q/options` („tuščiame langelyje“ — ▢ vaikas mato kaip tuščią langelį; variantai 🔵/⭐/⬛); `sim.config.palette` vardai ir `sim.config.tasks[].seq/options/answer` — neliesti; sim kodas (`matematika.js:626–895`) — neliestas, nes simuliacijos logika priklauso simuliacijų inžinieriui; `teacher.*`, `sources`, `svietimas1` (suaugusiojo tekstas ir šaltiniai); visi `answer` indeksai (0, 1, 2, 1) ir variantų tvarka — nepaliesti nė viename.

**Naujų pasiūlymų ar pamokų šį paleidimą neteikta.**

## Taisymo būsena (paleidimas #993, 2026-12-18)

Modulis **12-bendradarbiavimo-tiltas** (1 kl., žaidimų teorija). Audito #137 radiniai #20 („bendradarbiavimas“ `outcomes[0]`) ir #21 (`title`) jau buvo uždaryti anksčiau (`outcomes[0]` perrašytas, o `title` paliktas kaip indekso kopija — LL-05/LL-21), tad modulis skaitytas iš naujo, nuo 6–7 m. vaiko, kuris skaito lėtai ir viską skaito po vieną sakinį. `check_language.py` modulyje rodė **0 įrašų ir prieš, ir po** — visi radiniai buvo žmogaus akių lauke (skaičiai be daikto, nežodis, netaisyklingas linksnis, sąlygoje neįvardytas veikėjas, pranešimas, kuris galioja tik vienai būsenai).

| Laukas | Prieš | Po | Priežastis |
|---|---|---|---|
| `subtitle` (+ `index.json`) | „Kai vienas negali, o dviese **—** gali“ | „Kai vienas negali, o dviese gali“ | brūkšninė elipsė 1 klasei; sinchronizuota `index.json` (LL-05) |
| `outcomes[0]` | „…dirbti kartu yra **naudingiau** nei vienam.“ | „…dirbti kartu **geriau** nei vienam.“ | „naudingiau“ — sunkesnis žodis nei kasdienis „geriau“; prasmė ta pati |
| `outcomes[1]` | „Pastebiu, kad kai kurie **tikslai nepasiekiami** vienam.“ | „Pastebiu, kad **ne viską galiu padaryti vienas**.“ | „tikslai nepasiekiami“ — abstrakti neveikiamoji forma; naujasis sakinys — tai, ką vaikas patiria pats |
| `outcomes[2]` | „Susitariu dėl sąžiningo **indėlio**.“ | „Susitariu su draugu, **kad dalytumės sąžiningai**.“ | „indėlis“ — suaugusiojo žodis; sutampa su moduliu `11-saziningas-dalijimas` |
| `concept.big_idea` | „…Draugas turi keturis, o vienas **jo** nepastatysi. Duok du savo blokus…“ | „…**Tu turi keturis blokus, draugas turi keturis blokus.** Vienas tiltą nepastatysi, todėl duok du savo blokus…“ | „jo“ be daikto ir nepasakyta, kiek blokų turi vaikas; dabar abu kiekiai įvardyti su daiktavardžiu |
| `concept.steps[0]` | „**Tikslas:** pastatyti tiltą. Reikia 6 blokų.“ | „Reikia pastatyti tiltą. **Tiltui reikia 6 blokų**.“ | „Tikslas“ — abstraktus žodis; elipsė be veiksmažodžio |
| `concept.steps[1]` | „Tu turi **4**, draugas turi **4**. Vienas nepastatysi **—** trūksta **2**.“ | „Tu turi **4 blokus**, draugas turi **4 blokus**. Vienas tiltą nepastatysi. Trūksta **2 blokų**.“ | skaičiai be daikto + brūkšninė elipsė; „vienas“ be veiksmažodžio objekto |
| `concept.steps[2]` | „Kai duodi **2**, draugas duoda **4 —** **bendrai 6**.…“ | „Kai duodi **2 blokus**, draugas duoda savo 4. **Iš viso 6 blokai**.…“ | „bendrai 6“ — nevaikietiškas prieveiksmis ir skaičius be daikto; sutampa su sim `Iš viso` |
| `concept.steps[3]` | „Duoti 4 irgi galima. Tiltas **stovės**, o 2 blokai **liks** tau.“ | „**Galima duoti ir 4 blokus**. Tiltas **pastatytas**, o 2 blokai **lieka** tau.“ | ateities laikas rodė kitą būseną, o sim rodo dabartį („Tiltas pastatytas“); daiktavardis prie skaičiaus |
| `concept.example` | „…tiltas nebaigtas ir **įstrigote** abu. Kai pasidalini, laimi abu **—** nors vienas **jų** atidavė daugiau.“ | „…tiltas nebaigtas. **Tada abu negalite pereiti**. Kai pasidalini, laimi abu, nors vienas **atiduoda** daugiau blokų.“ | „įstrigote“ retas žodis, „jų“ neaišku, brūkšninė elipsė; esamasis laikas kaip taisyklė |
| `sim.config.sentences.maziau` | „**Mažiau negu nulį blokų duoti negalima.**“ | „**Mažiausiai gali būti nulis blokų.**“ | dvigubas neigiamas variantas su „negu“ ir „negalima“; sutampa su `notes.maziau` (garso įrašas pergeneruotas) |
| `sim.config.notes.mazai` | „**Jei pasiliksi visus blokus sau**, tiltas liks nepastatytas.“ | „**Blokų nepakako. Tiltas nepastatytas.**“ | sąlyginis sakinys buvo rodomas ir tada, kai vaikas davė 1 bloką (ne visus pasiliko) — pranešimas kalba apie kitą būseną (LL-33 šeima) |
| `tasks[0].q` | „…Tu turi **4**, draugas **4**. Kiek mažiausiai blokų **turi duoti**, kad…“ | „…Tu turi **4 blokus**, draugas turi **4 blokus**. Kiek mažiausiai blokų **duosi**, kad…“ | skaičiai be daikto; neįvardytas, kas turi duoti (klausiama vaiko) |
| `tasks[0].hint` | „Suskaičiuok, kiek blokų ant tilto **jau bus su draugo blokais**. Kiek vietų liks tuščių?“ | „Suskaičiuok, kiek blokų ant tilto **duoda draugas**. Kiek vietų lieka tuščių?“ | netaisyklinga „ant tilto bus su draugo blokais“; esamasis laikas |
| `tasks[0].why` | „**Keturi** irgi pastatytų tiltą, bet užtenka **dviejų:** 2 + 4 = 6.“ | „**Keturi blokai** irgi pastatytų tiltą. Bet užtenka **dviejų blokų**. 2 + 4 = 6.“ | skaičius be daikto; dvitaškis vietoj sakinio |
| `tasks[1].options[1]` | „Niekas **neperžengia upės**“ | „Niekas **nepereina per upę**“ | netaisyklingas linksnis su „peržengti“ (peržengti *ribą/slenkstį*); sim vartoja „pereina/Perėjo“ |
| `tasks[1].hint` | „Simuliacijoje **išbandyk 0 blokų**.“ | „Simuliacijoje **pamėgink duoti 0 blokų**.“ | „išbandyk 0 blokų“ be veiksmo, kurį bandyti; dabar pasakyta, ką daryti su blokais |
| `tasks[1].why` | „Be bendro tilto **perėti** negali niekas.“ | „Be tilto **pereiti negalima**.“ | nežodis „perėti“ (yra *pereiti*); dviguba neigybė „be… negali niekas“ |
| `tasks[2].q` | „Kodėl šiame žaidime **„laimi abu“**?“ | „Kodėl šiame žaidime **laimi abu**?“ | kabliukai nereikalingi — tai ne svetima frazė; klausimas tas pats |
| `tasks[2].options` | „Nes **blokų daug**“ / „Nes **kas nors** atidavė daugiau“ / „Nes **tikslas pasiekiamas** tik kartu“ | „Nes **blokų yra daug**“ / „Nes **vienas duoda** daugiau blokų“ / „Nes **tiltą pastatyti galima** tik kartu“ | elipsė be veiksmažodžio, „kas nors“ neįvardytas, neveikiamoji forma ir „tikslas“; `answer` 2 ir tvarka nepakeisti |
| `tasks[2].hint` | „Ar **galėjo laimėti tik vienas**, jei tiltas bendras?“ | „**Ar vienas laimi be draugo?**“ | trumpesnė (5 ž.), nepasikartoja teisingo varianto žodžio (LL-22) |
| `tasks[2].why` | „Tikslas bendras, todėl **laimėjimas negali būti vieno**.“ | „**Tiltą pastatyti galima tik kartu. Todėl laimi abu.**“ | „laimėjimas“ ir „vieno“ be daikto; naujasis atsako į patį klausimą |
| `tasks[3].q` | „…Tu duodi **1**, draugas **4**. Kas nutinka?“ | „…Tu duodi **1 bloką**, o draugas **duoda 4 blokus**. Kas nutinka?“ | skaičiai be daikto, elipsė be veiksmažodžio (auditas #23/#47 šeima) |
| `tasks[3].hint` | „Sudėk **1 ir 4**. Kiek dar reikia iki 6?“ | „**Kiek blokų turite abu?** Kiek dar reikia iki 6?“ | skaičiai be daikto; naujoji forma vartoja „turite“ ir nepasikartoja varianto žodžio „trūksta“ (LL-22) |
| `tasks[3].why` | „1 + 4 = 5, **todėl** trūksta vieno bloko.“ | „1 + 4 = 5. **Todėl** trūksta vieno bloko.“ | skaičiavimas ir išvada — du trumpi sakiniai, kaip kitur modulyje |
| `reflect` | „Kada tau padėjo draugas, o kada padėjai **tu**? Papasakok **vieną atvejį**.“ | „Kada tau padėjo draugas? Kada **tu padėjai draugui**? Papasakok, **kaip buvo**.“ | dvi klausimo dalys viename sakinyje + formalus „atvejis“; dabar klausiama abiejų krypčių atskirai |

**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **75 → 75**; modulyje **0 įrašų ir prieš, ir po** (LL-52/LL-53 šeima: skaičius be daikto, nežodis, linksnis, pranešimo būsena — ne sakinio ilgis). Žmogaus akių radiniai: **26 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų**. `check_audio.py`: **4765 tekstų / 9530 įrašų**; 16 pakeistų tariamų tekstų (15 užduočių klausimų/variantų/užuominų/`why` ir `sentences.maziau`) → 32 nauji įrašai × 2 tempus (Piper `lt_LT-reginute1`), 32 seni našlaičiai pašalinti (`--prune`), visi 9530 mp3 naudojami, ffprobe patikrinti 9530 įrašai.

**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 12-bendradarbiavimo-tiltas`), prieš = po (prieš — HEAD kopija 127.0.0.1:8973):**

| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | simFont min | loading/fatal | problems |
|---|---|---|---|---|---|---|---|---|
| 1440 | 0 | 0 | 21,44 px | 4/4 | [] | 15,2 px | false | [] |
| 1024 | 0 | 0 | 21,44 px | 4/4 | [] | 15,2 px | false | [] |
| 390 | 0 | 0 | 19,14 px | 4/4 | [] | 15,2 px | false | [] |

**DOM zondas** (`scratch/probe993.py`, 390 px, `localStorage`/`crypto.subtle`/`speechSynthesis` užblokuoti, ne vietiniai URL nutraukti): 12 naujų tekstų matomi iškart, 11 senų tekstų puslapyje **0**; 1 užduotis po klaidingo „4“ → „Suskaičiuok, kiek blokų ant tilto duoda draugas. Kiek vietų lieka tuščių?“, po teisingo „2“ → „Teisingai! Keturi blokai irgi pastatytų tiltą. Bet užtenka dviejų blokų. 2 + 4 = 6.“; 2 užduotis po klaidingo „Tu pereini vienas“ → „Simuliacijoje pamėgink duoti 0 blokų.“, po teisingo „Niekas nepereina per upę“ → „Teisingai! Be tilto pereiti negalima.“; konsolės klaidų **0**.

**Palikta sąmoningai:** `title` („Tiltas: kai dirbame kartu“) ir `subtitle` tik be brūkšnio (indekso kopija — LL-05/LL-21; keisti pavadinimo nereikėjo, jis trumpas ir tikslus); `concept.title` „Kartu galima tai, kas neįmanoma vienam“ (sąvokos pavadinimas, 9 raidžių žodis, kartoja `big_idea`); `sim.config.sentences` (`pradzia`, `mazai`, `pastatyta`, `kartu`, `is-naujo`, `riba` — trumpi ir vienareikšmiai, „Pradedam“ — platformos konvencija kituose 1 kl. technologijų moduliuose; keitimas be reikalo generuotų garsą); `sim.config.labels` (mygtukų užrašai trumpi, atitinka sim); `sim.config.notes` (`pradzia`, `pastatyta`, `abu`, `is-naujo`, `riba`, `maziau` — sakiniai tikslūs; `abu` „atvejus“ paliktas, nes atitinka sim būsenas ir neprieštarauja); `sim` kodas (`zaidimai.js:240–560` — simuliacijos logika priklauso simuliacijų inžinieriui; `readout` šablonas „Tu turi 4, draugas 4“ yra kode, ne modulio JSON); `teacher.*`, `sources`, `svietimas1` (suaugusiojo tekstas ir šaltiniai); `tasks[0].options` ir visi `answer` indeksai (0, 1, 2, 0) bei variantų tvarka — nepaliesti nė viename; `tasks[3].optional` paliktas.

**Naujų pasiūlymų ar pamokų šį paleidimą neteikta.**

## Taisymo būsena (paleidimas #995, 2026-12-18)

Modulis **04-kaip-zmones-sveikinasi** (1 kl., lietuvių kalba). Audito #137 radinys #22 („nesudėtingą kalbos vartojimo tyrimą“) iki šio paleidimo tebebuvo vietoje; 2026-11-17 audito radiniai R4/R5 ir V4 jau uždaryti (#352, #363). Modulis skaitytas iš naujo, nuo 6–7 m. vaiko, kuris skaito lėtai ir kiekvieną kortelę skaito atskirai. `check_language.py` modulyje rodė **0 įrašų ir prieš, ir po** — visi radiniai buvo žmogaus akių lauke (vertinys ir abstrakti forma `outcomes`, daugiareikšmis dalyvis „sutikti“, klausimas, neatitinkantis variantų, pamojo/mostelėjo dvejopas pavadinimas, užuominos kryptis ir žodis iš teisingo varianto, praplėtimo užduotyje kitas veiksmas negu `why`).

| Laukas | Prieš | Po | Priežastis |
|---|---|---|---|
| `subtitle` (+ `index.json`) | „Iš vieno karto negalime spręsti apie visus“ | „Vienas žmogus dar nepasako apie visus“ | „iš vieno karto“ ir „spręsti apie visus“ — suaugusiojo konstrukcija, trūksta daikto (`apie visus ką?`); sinchronizuota `index.json` (LL-05) |
| `outcomes[0]` | „Atlieku nesudėtingą kalbos vartojimo tyrimą: stebiu, kaip sveikinasi žmonės.“ | „Stebiu, kaip žmonės sveikinasi, ir skaičiuoju.“ | audito #22: suaugusiojo vertinys „nesudėtingą kalbos vartojimo tyrimą“; naujasis sako, ką vaikas daro |
| `outcomes[1]` | „Grupuoju pastebėjimus pagal sveikinimosi būdą.“ | „Skirstau žmones į grupes pagal tai, kaip jie sveikinasi.“ | „grupuoju pastebėjimus“ — abstraktu; simuliacija skirsto žmones, o „jie“ rodo į tuos pačius žmones |
| `outcomes[2]` | „Sakau išvadą, kuri remiasi visais pastebėjimais, ne vienu.“ | „Sakau išvadą iš visų pastebėjimų, ne iš vieno.“ | „remiasi“ — abstraktus veiksmažodis, „ne vienu“ — elipsė be daikto |
| `concept.big_idea` | „Vienas sutiktas žmogus nepasako… Išvadą darome iš visų pastebėjimų.“ | „Vienas žmogus nepasako, kaip sveikinasi visi. Išvadai reikia visų pastebėjimų.“ | dalyvis „sutiktas“ ir 1-oji daugiskaita „darome“ (T5.4 — 2-asis asmuo); mintis ta pati |
| `concept.steps[1]` | „Stebėk ir skaičiuok. Kiekvieną žmogų priskirk vienai grupei.“ | „Stebėk žmones. Skaičiuok. Kiekvieną žmogų dėk į vieną grupę.“ | dvi instrukcijos viename sakinyje + formalus „priskirk“; „dėk“ — kasdienis žodis |
| `concept.steps[2]` | „Išvadą sakyk po daug pastebėjimų, ne po pirmo.“ | „Išvadą sakyk, kai pamatysi kelis žmones.“ | „po daug pastebėjimų“ — netaisyklinga, „ne po pirmo“ — elipsė; 7 ž. |
| `concept.example` | „…Iškart sakai: „visi sveikinasi žodžiu“. Bet antras žmogus gali parodyti kitaip.“ | „…Iškart sakai, kad visi sveikinasi žodžiu. Bet kitas žmogus gali mostelėti.“ | dvitaškis ir kabliukai vietoj sakinio; „parodyti kitaip“ nepasako veiksmo, o „mostelėti“ yra sim kortelė |
| `sim.config.groups[].seen/most` | „Visi sutikti žmonės sveikinasi žodžiu.“ / „Daugiausia sutiktų žmonių…“ (visos 3 grupės) | „Visi žmonės, kuriuos sutikai, sveikinasi žodžiu.“ / „Daugiausia žmonių, kuriuos sutikai…“ | „sutikti žmonės“ skaitomas arba „pamatyti“, arba „pritarę“ (nauja pamoka LL-336); šalutinis pažyminys palieka veiksmažodį su asmeniu |
| `tasks[0].q` | „…Kaip pasakytum išvadą?“ | „…Kokia tavo išvada?“ | klausimas atitinka variantų formą („Visi…“ / „Daugiausia…“) ir sim „Tavo pasirinkimas“ |
| `tasks[0].hint` | „Skaičiuok visus tris žmones, ne tik pirmą.“ | „Pagalvok, ar du yra visi trys.“ | sena nukreipė skaičiuoti, bet skaičius jau pasakytas sąlygoje; naujoji taikosi į klaidą „du = visi“ |
| `tasks[0].why` | „Du žodžiu, vienas linktelėjo, todėl išvadoje — „daugiausia“.“ | „Du pasakė „labas“, o vienas linktelėjo. Todėl daugiausia sveikinasi žodžiu.“ | elipsė „du žodžiu“, brūkšninė elipsė ir kabliukai; du trumpi sakiniai |
| `tasks[1].q` | „…kaip sveikinasi kiti?“ | „…kaip sveikinasi kiti žmonės?“ | „kiti“ be daikto |
| `tasks[1].hint` | „Kiek kartų matei tą patį sveikinimą? Vieno karto mažai.“ | „Kiek žmonių jau matei? Vieno žmogaus neužtenka.“ | „vieno karto mažai“ — nevaikietiška; „matai“ sąlygoje, „matei“ praeityje |
| `tasks[1].why` | „Išvada apie kitus remiasi visais pastebėjimais, ne vienu.“ | „Išvadą apie kitus sakyk iš visų pastebėjimų.“ | tas pats „remiasi“ ir elipsė; aiškiai pasakytas veiksmas |
| `tasks[2].q` | „…vienas pamojo ranka, vienas linktelėjo. Ar visi sveikinosi taip pat?“ | „…vienas mostelėjo, vienas linktelėjo. Kokia išvada?“ | „Ar visi…?“ neatitiko teisingo varianto „Daugiausia…“; „pamojo ranka“ ir varianto „mostelėjo“ — du pavadinimai tam pačiam veiksmui |
| `tasks[2].hint` | „Kuris sveikinimosi būdas kartojosi dažniausiai?“ | „Kiek žmonių sveikinasi žodžiu, o kiek kitaip?“ | abstraktus „sveikinimosi būdas“ ir „kartojosi dažniausiai“; naujoji prašo palyginti skaičius |
| `tasks[2].why` | „Trys iš penkių sveikinasi žodžiu, todėl „daugiausia“.“ | „Trys iš penkių pasakė „labas“. Todėl daugiausia sveikinasi žodžiu.“ | kabliukai ir elipsė; sakinys atsako į „Kokia išvada?“ |
| `tasks[3].q` | „…kad mėgsta mėlyną.“ | „…kad mėgsta mėlyną spalvą.“ | daiktavardis prie būdvardžio |
| `tasks[3].options[0]` | „Klausti dar draugų ir skaičiuoti atsakymus.“ | „Klausti kitų draugų ir skaičiuoti.“ | „atsakymus“ — perteklinis daiktavardis, „dar“ — laiko prieveiksmis, o klausiama apie kitus žmones |
| `tasks[3].options[1]` | „Sakyti, kad visi mėgsta mėlyną.“ | „Sakyti, kad visi mėgsta mėlyną spalvą.“ | tas pats daiktavardis kaip klausime |
| `tasks[3].hint` | „Vienas balsas dar nepasako apie klasę. Kiek balsų reikia?“ | „Vieno draugo atsakymas dar nepasako apie visus. Kiek draugų reikia paklausti?“ | „balsas“ — ne vaiko žodis, o „apie klasę“ nebuvo pasakyta užduotyje („visi“) |
| `tasks[3].why` | „Jei nori sužinoti, stebėk kelis kartus, o ne vieną.“ | „Kad sužinotum, ką mėgsta visi, klausk kitų draugų.“ | sena kalbėjo apie „stebėjimą“ ir „kartus“, o užduotis — klausti draugų |
| `reflect` | „Kaip šiandien pasisveikinai su pirmu sutiktu žmogumi? O kaip sveikinasi tavo šeimos nariai?“ | „Su kuo šiandien pasisveikinai pirmiausia? Kaip sveikinasi tavo šeimos nariai?“ | dalyvis „sutiktu žmogumi“; du klausimai atskirti į du sakinius |

**Skaičiai.** `check_language.py --grade 1`: klaidos **0 → 0**, įspėjimai **0 → 0**, pastabos **75 → 75**; modulyje **0 įrašų ir prieš, ir po** (LL-52/LL-53 šeima: vertinys, daugiareikšmis dalyvis, klausimo ir variantų forma). Žmogaus akių radiniai: **24 → 0**. `validate_content.py` (be parametrų ir `--grade 1`): **0 klaidų, 0 įspėjimų** (tarpinė versija su žodžiu „pastebėti“ užuominoje gavo 1 įspėjimą LL-22 — užuomina perrašyta „matau“ forma). `check_audio.py`: **4765 tekstų / 9530 įrašų**; pakeisti 14 tariamų tekstų (4 klausimai, 4 užuominos, 4 `why` su „Teisingai!“, 2 variantai) → 28 nauji įrašai × 2 tempus (Piper `lt_LT-reginute1`), 28 seni našlaičiai pašalinti (`--prune`), visi 9530 mp3 naudojami.

**`check_view.py` (Brave skydų imitacija, 127.0.0.1:8972, `--module 04-kaip-zmones-sveikinasi`), prieš = po:**

| Plotis | overflow | smallCount | minTaskFont | tasksVisible | clipped | simFont min | loading/fatal | problems |
|---|---|---|---|---|---|---|---|---|
| 1440 | 0 | 0 | 21,44 px | 4/4 | [] | 15,2 px | false | [] |
| 1024 | 0 | 0 | 21,44 px | 4/4 | [] | 15,2 px | false | [] |
| 390 | 0 | 0 | 19,14 px | 4/4 | [] | 15,2 px | false | [] |

Papildomai `small` (360 px): `overflow` 0, `smallCount` 0, `minTaskFont` 18,96 px, `tasksVisible` 4/4, `clipped []`; `--text-scale 200` @390: `scaled_problems []`, `scaled_unapplied []` (12 dviejų eilučių variantų žodžių yra informacija); atskiras zondas 200 % tekstu @390 ir @360 po 2 paspaudimų: `scrollWidth = innerWidth`, visi sim pasirinkimų mygtukai telpa (`scrollWidth ≤ clientWidth`).

**DOM zondas** (`scratch/probe995.py`, 390 px, `localStorage`/`crypto.subtle`/`speechSynthesis` užblokuoti, ne vietiniai URL nutraukti): 15 naujų tekstų matomi iškart, 20 senų tekstų puslapyje **0**; 1 užduotis po klaidingo „Visi sveikinasi žodžiu.“ → „Pagalvok, ar du yra visi trys.“, po teisingo → „Teisingai! Du pasakė „labas“, o vienas linktelėjo. Todėl daugiausia sveikinasi žodžiu.“; 2 → „Teisingai! Išvadą apie kitus sakyk iš visų pastebėjimų.“; 3 po klaidingo → „Kiek žmonių sveikinasi žodžiu, o kiek kitaip?“; 4 po klaidingo → „Vieno draugo atsakymas dar nepasako apie visus. Kiek draugų reikia paklausti?“, po teisingo → „Teisingai! Kad sužinotum, ką mėgsta visi, klausk kitų draugų.“; sim po pirmo žmogaus rodo variantus „Visi žmonės, kuriuos sutikai, linkteli.“, „Daugiausia žmonių, kuriuos sutikai, linkteli.“, „Visi žmonės prie mokyklos linkteli.“; konsolės klaidų **0**.

**Palikta sąmoningai:** `title` („Kaip žmonės sveikinasi“ — trumpas ir tikslus); `concept.title` „Išvada iš visų pastebėjimų“; `concept.steps[0]` „Sugalvok klausimą: kaip žmonės sveikinasi prie mokyklos?“ (7 ž., vienas nurodymas su pavyzdžiu); `sim.config.question`, `groups[].label/all`, `tie`, `quiet`, `people[].label/say` (trumpi ir vienareikšmiai; „sutikti“ nebeliko tik `seen/most`, nes tik jie sudaro kriterijaus sakinius); `tasks[0].options`, `tasks[1].options`, `tasks[2].options`, `tasks[3].options[2]` (variantai skiriasi prasme; `answer` indeksai 2, 1, 1, 0 ir tvarka nepaliesti); `teacher.*`, `sources`, `svietimas1` (suaugusiojo tekstas ir šaltiniai); sim kodas (`assets/js/sims/calba.js` — simuliacijų inžinieriaus sritis; `rightText`/`wrongText` „sutikti žmonės“ perduoti pasiūlymu).

**Nauji pasiūlymai:** `2026-12-18-kalbu-redaktorius-sutikti-zmones-sim-kode.json` (`calba.js:762,770` vis dar vartoja „sutikti žmonės“, kai modulio JSON jau perrašytas į „žmonės, kuriuos sutikai“). Nauja pamoka: **LL-336** („sutikti“ — ir pamatyti, ir pritarti vienoje formoje).

