# Klausimai, į kuriuos dar neturime atsakymo

Šis sąrašas — ne idėjų dėžė, o **darbų eilė tyrėjui**. Klausimas įrašomas tik tada, kai jo trūkumas jau trukdė priimti sprendimą. Atsakius — klausimas perkeliamas į atitinkamą `foundations/` ar `curriculum/` įrašą ir išbraukiamas.

## Amžiaus tinkamumas

- [ ] **Kiek interaktyvių elementų 6–7 metų vaikas gali valdyti vienu metu?** Reikia tyrimų apie vaikų darbinę atmintį ir UI sudėtingumą (ne suaugusiųjų standartus).
- [ ] **Ar garsas visada padeda, ar 1 klasėje gali trukdyti?** Naršyklės balso tempas ir kokybė skiriasi; reikia duomenų apie naudą pradedantiesiems skaitytojams.
- [ ] **Kiek laiko 6–7 metų vaikas išlaiko dėmesį viename modelyje?** Dabartinė prielaida 8–12 min. — ar pagrįsta?

## Sąveikos dizainas

- [ ] **Ar tempimas (drag) ar bakstelėjimas (tap) geriau 1–2 klasei?** Šiuo metu visur naudojamas bakstelėjimas — ar tai riboja?
- [ ] **Kiek klaidų toleruoti prieš parodant sprendimą?** Dabartinė tvarka: užuomina → modelio žingsnis → niekada neparodome atsakymo. Ar tai neper daug?
- [ ] **Keturios garso savybės (trukmė, aukštumas, garsumas, tembras) — vienas modulis ar keturi?** Gairės draudžia daugiau nei vieną naują sąvoką, o padalijus gaunasi keturi beveik identiški moduliai. Kol neatsakyta, garso savybių tema lieka ne kuriama (ideator, paleidimas #2). Paleidimas #128 pasiūlė trečią variantą — vienas modulis apie vieną ašį, aukštumą, su dokumentuota painiava „aukštas = garsus“ (`agents/proposals/2026-11-08-ideator-garso-aukstis.json`); klausimas lieka atviras, kol metodininkas ar žmogus nepatvirtina tokios aprėpties.
- [x] **Kaip ekrane perteikti masę, kai programa prašo ją „pajausti“?** 1 kl. matematikos programa („Masė“, `matematika-1-klase.md:139`) sako „mokomasi **pajausti**, kokių daiktų masę tinka/netinka apibūdinti kilogramu“. Ekranas negali duoti svorio pojūčio, o „spėti ir tikrinti“ be jo virsta spėlionėmis apie paveikslėlius. Kol neatsakyta, masės modulis ne kuriamas (ideator, paleidimas #4).
  **Atsakyta 2026-11-16 (ideator #312).** „Pajausti“ nereiškia rankos pojūčio ekrane: tas pats programos dokumentas `sources/pradinio-bp-rekomendacijos-2024.txt:1010–1014` „mato jausmą“ apibūdina kaip gebėjimą žinoti, kokiais vienetais apibūdinami aplinkos dydžiai ir kokie prietaisai tam naudojami, o metodą — „spėti ir tikrinti“: įvertinti „iš akies“, tada išmatuoti prietaisu ir aptarti rezultatą. Masės tema `:33783–33784` tą patį kartoja: kilogramas, tinkamumas vienetui, prietaisai. Todėl modeliui užtenka trijų dalių — vienodų matmenų, bet skirtingo turinio daiktų, svarstyklių su svarsčiu ir spėjimo prieš matavimą; rankos pojūtis lieka veiklai be ekrano (T8.3, teacher.offline). Gramai, tonos ir vienetų sąryšiai lieka 2 klasei (`:1015–1017`). Pasiūlymas: `agents/proposals/2026-11-16-ideator-mase-ir-kilogramas.json`.

## Technologijos (1 klasė)

- [ ] **Kaip 1 klasėje parodyti elektros grandinę, nepavaizdavus elektros kaip matomos medžiagos?** 23.4 sritis prašo jungiklio ir srovės, bet tyrimai rodo, kad maži vaikai elektrą linkę įsivaizduoti kaip daiktą, kurį galima pamatyti ir paimti (Cooke ir Howard, 2014). Kol neatsakyta, judančio „srauto“ animacijos nededame — lieka lemputė kaip vienintelis grįžtamasis ryšys (ideator, paleidimas #12).
- [ ] **Ar medžiagų tinkamumą 1 klasėje galima grįsti plaukimu, kai 23.3 prašo savybių (kieta, minkšta, plastiška, blizgi), o ne tankio?** Programa prašo nustatyti tinkamumą darbui, o tyrimai rodo, kad 6–8 m. vaikas plaukimą aiškina svoriu ir tankio sąvokos dar neturi (Piaget). Kol neatsakyta, modelis lieka ties „numatyk → nuleisk → rinkis“, be „kodėl“ (ideator, paleidimas #12).

## Pasaulio pažinimas (1 klasė)

- [x] **Ar augalų grupių moduliui (medžiai / krūmai / žolės) būtina vietinė realių nuotraukų biblioteka?** `pasaulio-pazinimas-1-klase.md:140` prašo atpažinti rūšis „su realiomis nuotraukomis“, o platforma neturi nei vieno nuotraukų rinkinio ir negali kviesti išorinių resursų (AGENTS.md taisyklė 3). Kol neatsakyta, grupavimo modulis ne kuriamas: pieštos iliustracijos parodytų požymį (vienas kamienas / keli stiebai / žolinis stiebas), bet ne rūšį, o būtent rūšies atpažinimo programa prašo. Klaidinga nuostata, kurią modelis griautų („krūmas — mažas medis“), lieka nefiksuota (ideator, paleidimas #16).
  **Atsakyta 2026-11-16 (ideator #312).** 26.2.3 (`sources/pradinio-bp-rekomendacijos-2024.txt:35165–35166`) turi du gebėjimus: (1) „skirti medžius, krūmus ir žoles“ ir (2) „atpažinti artimiausius aplinkos medžius (klevą, ąžuolą, beržą, eglę, pušį ir 3–4 kitus)“; nuotraukų reikia **antram**, o pirmas yra požymio klausimas (kamienas, stiebai, žolinis stiebas) ir jį galima modeliuoti pieštais augalais. Todėl siūlomas modulis sąmoningai nevartoja rūšių vardų, o antras gebėjimas lieka tam, kam jį skyrė ir pati programa — tiriamajai veiklai ir ekskursijai į mokyklos kiemą, parką ar mišką (`:17641`, „Tyrimas „Medžių lapų tyrimas““ `:17643`), su tikrais lapais (T8.3). Modulio `teacher.goal` ir `teacher.offline` privalo tą ribą pasakyti žodžiais, o modulio užduotys negali prašyti įvardyti rūšies. Pasiūlymas: `agents/proposals/2026-11-16-ideator-medziai-krumai-zoles.json`.

## Gyvenimo įgūdžiai (1 klasė)

- [x] **Ar emocijų atpažinimą galima parodyti modeliu, o ne paveikslėliu, ir neklausiant vaiko apie savo jausmus?** Paleidimas #2 atmetė formą „situacija → viena teisinga emocija“, nes ji pati kuria klaidingą nuostatą, o jausmo priskyrimas sau liečia asmens duomenis (`agents/log/ideator-2026-11-03T1655.md:116–117`). Neeilinis variantas, kurio dar nevertinome: tas pats įvykis dviem skirtingiems vaikams (vienas mėgsta šunis, kitas bijo) — modelis rodytų, kad įvykis jausmo neapsprendžia, ir nė vienas atsakymas nebūtų „neteisingas“. Abejonė ta pati, dėl kurios tema laikoma neatidaryta: gerai nupieštas paveikslėlis su abiem vaikais parodo tą patį, tad gairių 2 klausimas (interaktyvumo nauda) lieka neatsakytas, o be jo projekto „labai aukšta“ reitingas (`kti-dalykai-1-klase.md:150`) nepakanka. Kol neatsakyta, emocijų modulis ne kuriamas (ideator, paleidimas #128).
  **Atsakyta 2026-11-08 (metodininkas #133).** Paveikslėlis parodo **vieną** būseną, todėl iš jo negalima pasakyti, kas padarė skirtumą: dovana ar noras. Noras yra nematomas, tad jo negalima nei parodyti, nei pakeisti — modelis laiko įvykį tą patį ir keičia tik norą, o antras veikėjas (nekintantis noras) parodo, kad veidai kinta ne kartą su įvykiu (kontrolinė pora). Be to, modelis reikalauja spėjimo prieš veiksmą, ko paveikslėlis nereikalauja. Forma „situacija → viena teisinga emocija“ atsisakyta: modelyje du vaikai prie tos pačios dovanos jaučiasi priešingai ir abu teisūs, o vaiko apie jo paties jausmus niekas neklausia (užduotys apie veikėją, refleksija — apie veiksmą). Metodas: `grades/01/metodai.md#M-05`, pagrindas: [[../foundations/jausmas-ir-noras|jausmas-ir-noras]] (Pons ir kt., 2004; Rieffe ir kt., 2005; Widen ir Russell, 2008; Saarni, 1979; Harris ir kt., 1986).

## Žaidimų teorija

- [ ] **Ar „sąžiningumo“ sąvoka 6–7 metų vaikui suprantama be skaičių?** Kokia kalba tai paaiškinti?
- [ ] **Ar varžybos (laimėjau/pralaimėjau) kenkia bendradarbiavimo tikslui?** Reikia šaltinių apie kooperatyvinius žaidimus ir varžybų poveikį.

## Vertinimas

- [ ] **Kaip išmatuoti supratimą, o ne įsiminimą, 3–4 užduotyse?** Kokie užduočių tipai rodo transferą?
- [ ] **Ar savęs vertinimas 1 klasėje realus, ar tai tik suaugusiojo projektas?**

## Platforma

- [ ] **Kodėl pasiūlymų būsena grįžta į „new“ ir kodėl kūrėjas tą patį darbą daro kelis kartus?** 2026-11-07 `agents/runs.db`: 37 pasiūlymai `new`, 8 `done`; #1, #19, #137 ir #153 turi tą pačią pastabą „atblokuota: /goal one-shot neįvykdė darbo“, nors jų tikslai jau įgyvendinti (`content/lt/grade-01/matematika/15-laikas.json`, `16-lygybe-svarstykles.json`). `agents/db.py` `upsert_proposals()` būsenos sąmoningai neperrašo, `kurejas_queue.py` triage turi taisyklę „tema + egzistuojantis tikslas = obsolete“ — vadinasi, būseną atgal grąžina kitas procesas, ne šie du. Kol neatsakyta, eilė kūrėjui vėl duoda jau padarytą darbą (kurejas, paleidimas #88).
- [ ] **Ar pažangos rodymas vaikui motyvuoją, ar kuria spaudimą?** Šiuo metu rodoma tik „atlikta / ne".
- [ ] **Kokia minimali techninė aplinka mokyklose?** Kokie įrenginiai ir naršyklės realiai naudojami 1–4 klasėse?

## Temos, kurių nepasiūlėme (ideator, 2026-11-09)

- [x] **Ar ilgio matavimas priklauso 1 klasei?** Matematikos programoje 1 klasei ilgis neįvardytas (`matematika-1-klase.md:141`), 2 klasei — cm ir mm, o technologijų 23.3.2 sąsaja 1–2 klasei sako „objekto ilgį galima išreikšti ilgio vienetų skaičiumi“ (`pradinio-bp-rekomendacijos-2024.txt:9755–9762`). Kol neatsakyta, modulio nekūriau: jei ilgis 1 klasei priklauso, modelis turėtų būti „tas pats ilgis, skirtingas vienetas — skirtingas skaičius“, o ne liniuotės skalė (LL-23). Sprendimas — programos derintojo ar metodininko.

  **Atsakyta 2026-11-13 (metodininkas #259).** Taip, priklauso. 1 klasės matematikos ilgalaikiame plane yra eilutė **„Ilgis 5“** ir integruota veikla „Kokio ilgio mano kuprinėje esantys daiktai?“ (`sources/pradinio-bp-rekomendacijos-2024.txt:17300–17301`, veiklos tikslas `:17325–17326`), todėl `matematika-1-klase.md:141` („1 klasėje dokumente nenurodytas“) yra netiksli ir taisytina tyrėjo darbe. Modelis pasirinktas būtent toks, kokio klausimas prašė: **tas pats daiktas, skirtingas vienetas — skirtingas skaičius**, be liniuotės skalės ir be cm (LL-23; standartiniai vienetai lieka 2 klasei pagal `:1015–1017`). Modulis `25-ilgis-ir-vienetas` sukurtas 2026-11-10 (paleidimas #218), simuliacija `ilgis-ir-vienetas` (sąvaržėlė 40 px → 6, trintukas 60 → 4, pieštukas 120 → 2, lenta nepakinta), metodas `grades/01/metodai.md#M-07`, pagrindas [[../foundations/vienetas-ir-skaicius|vienetas-ir-skaicius]].
- [x] **Ar pilietiškumą (bendruomenes) galima modeliuoti 1 klasei?** Programa 1 kl. numato „atpažinti skirtingas bendruomenes, religijas, aplinkas… tolerancijos kitybei“ ir metodą — situacinę diskusiją bei refleksiją (`pasaulio-pazinimas-1-klase.md:45`). Modelis linkęs virsti rūšiavimo ar paveikslėlio užduotimi (gairių 2 klausimas), o bendruomenės vaidmenų modelis dubliuotų dorinio ugdymo „susitarimą“ (`agents/proposals/2026-11-08-ideator-dorinis-susitarimas.json`). Trūksta klaidingos nuostatos, kurią parodytų pasekmė, o ne paaiškinimas.

  **Atsakyta 2026-11-23 (kurejas #452).** Taip, modeliuoti galima, ir klaidinga nuostata rasta: **„bendruomenė — tai tik tie, kurie tokie patys kaip aš“**. Modelis `bendruomenes` (modulis `34-bendruomenes`) turi vieną kintamąjį — pasirinktą bendruomenę — ir du matomas pasekmes: tas pats žmogus (Emilis) pažymimas keliose bendruomenėse, o vienoje būna skirtingų žmonių (mokytoja ir vaikai, Ajus, kurio šeimoje namuose kalbama kita kalba). Tai ne rūšiavimas ir ne paveikslėlis: vaikas keičia pasirinkimą ir mato, kas keičiasi. Dorinio ugdymo „susitarimo“ modelis neliečiamas — čia klausiama, **kas priklauso būriui**, o ne kaip susitarti. Pagrindas: `sources/pradinio-bp-rekomendacijos-2024.txt:7060–7066` (1 kl. — „vaikas suprastų bendruomenių skirtingumus“); tolerancijos formuluotė tame pačiame šaltinyje priskirta 2 kl., todėl modulyje ji imama tik kaip atpažinimas per konkretų pavyzdį, be religijų lyginimo.

## Temos, kurių nepasiūlėme (ideator, 2026-11-13 / 2026-11-14)

Pirmoji dalis — #258 parengti, bet neįrašyti atmetimai (pasiūlymo failas nebuvo sukurtas, todėl sprendimai būtų pamesti); antroji — #278 patikra.

- **Orų reiškiniai** — 1 kl. gamtos mokslų plane (26.1.1–26.5.1, `pradinio-bp-rekomendacijos-2024.txt:17616–17670`) tokios temos nėra; saugus elgesys žaibuojant, pučiant stipriam vėjui, esant plikledžiui — 2 kl. 27.1.1 (`:17679–17687`), o orų prognozė dokumente tepasirodo kaip lentelės pavyzdys vyresnėms klasėms.
- **Asmens higiena** — 1 kl. plane nėra; higienos plakatas „Asmens higienos taisyklių sudarymas“ yra 3 kl. 28.1.2 (`:8811–8818`).
- **Dienos rėžimas** — programa remia (`:1515–1530`, 26.1.2 „taikyti praktinį darbą parengiant savo poilsio ir mokymosi režimą“), bet gairių 2 klausimas krenta: vienintelis garbingas modelis būtų 24 val. „biudžetas“, kuris kartoja `14-pinigai` modelį, o vaiko pačio dienos aprašymas liečia asmens duomenis. Klausimas atviras.
- **Veiksmų algoritmas (JEI–TAI)** — šaltinis prieštaringas: 1–2 kl. pasiekimų lentelė mini pasirinkimo komandą (`:12279–12291`), o `:962–963` sako, kad su jei–tai mokiniai susipažįsta **2 klasėje** (LL-23).
- **Šeima ir giminės** — modelis silpnas, o klausimai apie šeimą liečia asmens duomenis.
- **Emocijos ir jausmai** — padengta `01-dovana-ir-noras` (M-05); dashboard'o žyma „DAR NĖRA“ pasenusi.
- **Nusiraminimo būdai** — nėra programos temos ir nėra klaidingos nuostatos su matoma pasekme: kvėpavimo tempas yra tempomatis, ne modelis.
- **Skiemuo / skiemenavimas** — nėra 1–2 kl. lietuvių kalbos pasiekimo (`lietuviu-kalba-1-klase.md:35`), tai jau fiksuoja #12694.
- **Augalo dalys** — 1 kl. programa prašo tik **atpažinti** dalis („šaknys, stiebas / kamienas, lapai, žiedas, vaisius, sėkla“, `:22766`, `:12437–12438`), o **dalių funkcijos** priskirtos 2 klasei: „27.2.1. Augalai. Nagrinėjamos pagrindinių augalo dalių funkcijos“ (`:35167`). Modelis „nuimk dalį ir pamatyk, kam ji buvo“ būtų 2 klasės sąvoka (LL-23), o etikečių klijavimas neatitinka gairių 2 klausimo → modulio nekuriu.
- **Energija (26.5.1)** — 1 kl. plane tik demonstracinis bandymas, pasakojimas ir minčių žemėlapis „Mechaninių ir elektrinių daiktų panašumai ir skirtumai“ (`:17665–17670`); sąvoka 6–7 m. vaikui abstrakti, o pats planas interaktyvumo nereikalauja → gairių 2 klausimas krenta.

  **Atsakyta 2026-11-23 (kurejas #478).** Taip, modelis įmanomas, jei sąvoka susiaurinama iki **„kiekvienas turi savo šaltinį“**, o ne „energija apskritai“. Klaidinga nuostata rasta: **„energijos reikia tik tiems, kas juda“** (ir jos atmaina „energija — tai elektra iš kištuko“). Modelis `energijos-saltiniai` (modulis `37-energijos-reikia-visiems`) turi vieną veiksmą — „Atimk energiją“ visiems trims iš karto — ir tris matomas pasekmes: augalas palinksta ir nebeauga, vaiko kamuolys nukrenta ant žemės, mašinėlė sustoja. Augalas vietoje nejudėjo, o vis tiek sustojo; būtent tai, o ne paaiškinimas, paneigia nuostatą. Šaltiniai grąžinami po vieną (saulė, maistas, baterija), todėl kiekvienas dalyvis atgyja savo šaltinio dėka. Abstrakcijos išvengta trimis ribomis: nėra energijos rūšių sąrašo, nėra „mechaninis / elektrinis“ klasifikacijos (grandinė lieka `01-elektros-grandine`) ir nėra augalo sąlygų modelio — `09-augalo-gyvenimas` jau rodo šviesą→augimą, todėl čia augalas imamas tik kaip trečias liudytojas, kad energijos reikia ir tam, kas nejuda. Pagrindas: `sources/pradinio-bp-rekomendacijos-2024.txt:17665–17670` (26.5.1, 2 val., demonstracinis bandymas ir mechaninių/elektrinių daiktų palyginimas).
- **Žmonių įvairovė (26.2.1)** — planas numato atvejo analizę ir kūrybinę užduotį „Atspėk, kurį draugą apibūdinau“ (`:17632–17635`): tai pokalbio metodas, o draugų apibūdinimas liečia asmens duomenis.
- **Gyvūnai / augintinis (26.2.2)** — „Kaip rūpinuosi savo augintiniu“ modelis kartotų `09-augalo-gyvenimas` ir `20-kas-gyvas` mechaniką (viena sąlyga → pasekmė, kontrolinis objektas) → gairių 5 klausimas krenta.
- **Saugaus eismo taisyklės** — 1 kl. plane (26.1.1–26.5.1) nėra; eilutė „Nagrinėjami kelio ženklai; gatvėje“ (`:8157`) yra vyresnių klasių integracijos lentelėje (prieš ją — partizanų istorija, KMI, kalorijos), o šviesoforo pavyzdys `:22801` iliustruoja pasirinkimo komandą, ne saugų eismą. Dashboard'o žyma „iš dalies“ klaidinanti.
- **Trūkstamas dėsningumų narys** — nereikia naujo modulio: `07-desningumai` jau turi trūkstamą narį grupės viduryje (sim 5-a užduotis, 4-a užduotis). Pastaba `matematika-1-klase.md:103–104` apie „platformoje dar nepanaudotą“ elementą nebegalioja.

### Klausimai tyrėjui (iš tos pačios patikros)

- [ ] **Ar sėklų išbarstymas priklauso 1 klasei?** 1–2 kl. bendrame stulpelyje ciklas baigiamas „vaisių brandinimu ir sėklų išbarstymu“ (`:12437–12439`), o 1 kl. plane (26.2.3, `:17641–17644`) teliko „Nuo sėklos iki sėklos“. Kol neatsakyta, ciklo modulio nekuriu: `09-augalo-gyvenimas` jau duoda seką iki žiedo.
- [ ] **`pasaulio-pazinimas-1-klase.md:82–88` lentelėje trūksta 26.2.1, 26.2.2, 26.2.4, 26.3.1 ir 26.5.1**, nors 1 kl. plane jie yra (`:17626–17670`). Dėl to dashboard'o žymos rodo temas, kurių 1 kl. programoje nėra (orai, saugus eismas), o tikras spragas (žmonių įvairovė, ištekliai, energija) slepia.

## Temos, kurių nepasiūlėme (ideator, 2026-11-16)

- **Muzikos tembras ir trukmė** — jau atviras klausimas apie keturias garso savybes (`klausimai.md:15`); atskiras modulis dubliuotų `01-garso-aukstis` ir `02-ritmas-ir-perkusija`, o be to klausimo sprendimo jo kurti negalima.
- **Drabužių ir avalynės priežiūra (23.3)** — programa temą numato (`research/wiki/curriculum/1-klases-temų-žemėlapis.md:76`), bet vienintelis garbingas modelis yra seka „išskalbk → išdžiovink → išlygink“, kuri kartoja `24-komandu-seka` mechaniką, o klaidingos nuostatos su matoma pasekme neturi (gairių 3 klausimas krenta).
- **Virtualumo etika** — 1 kl. etikos tema numato draugiško elgesio internete taisykles; tai taisyklių sąrašas, kurį geriau pasako mokytojas, o modelis virstų „pasirink, kas draugiška“ testu be pasekmės.
- **Skaičius ir skaitmuo** — šiame sąraše buvo atmesta 2026-11-15 („dubliuoja 19-simto-skaiciu-lentele“), bet patikrinus modulius tai netiesa: `19` moko lentelės krypčių, `05-desimtukas` — dešimtuko sandaros, o skaitmens vietos niekas nestato. Programa skaičiaus ir skaitmens sąvokas įvardija tiesiogiai (`sources/pradinio-bp-rekomendacijos-2024.txt:33739–33740`), todėl 2026-11-16 ji **pasiūlyta**: `agents/proposals/2026-11-16-ideator-skacius-ir-skaitmuo.json`.

## Temos, kurių nepasiūlėme (ideator, 2026-11-18)

**Pasiūlyta:** garsų trukmė / garsų skyrimas (`agents/proposals/2026-11-18-ideator-garso-trukme.json`, D.1.3.1) ir popieriaus lankstymas su karpiniais (`agents/proposals/2026-11-18-ideator-lankstymas-ir-karpiniai.json`, 23.3.1).

- **Dailė „Dekoruotos ir erdvinės raidės“** — oficialus 1 kl. pavyzdys (`:2635–2712`) platformoje nepanaudotas, bet abu garbingi modeliai krenta: erdvės ir plokštumos skyrimas kartotų `21-erdvines-figuros` (tas pats daiktas iš skirtingų pusių), o „ta pati raidė kitoje medžiagoje“ — `01-spalva-ir-nuotaika` („ta pati forma, kita spalva“). Gairių 5 klausimas.
- **Veikėjas (B.2.1.1)** — planuota forma „veikėjo kortelė: kas jis, ką daro, kaip jaučiasi“ (`1-klases-temų-žemėlapis.md:31`) yra žymėjimas, ne modelis: gerai nupieštas paveikslėlis duoda tą patį, o „kaip jaučiasi“ jau sprendžia `01-dovana-ir-noras`. Gairių 2 klausimas.
- **Naminiai ir laukiniai gyvūnai (26.2.2)** — spraga tikra (`pasaulio-pazinimas-1-klase.md:173`), bet tą patį modulį jau ima `agents/proposals/2026-11-16-programos-derintojas-gyvunu-grupes-4-klase.json` (#19997); antro pasiūlymo tam pačiam tikslui nerašau.
- **Muzikos trukmė ir tembras** — blokuoja atviras klausimas `:15` (kiek modulių garso savybėms).
- **Orų reiškiniai, asmens higiena, saugus eismas** — 1 kl. plane jų nėra (`:61–:62`, `:73`); **energija (26.5.1)** — atmesta `:70`; **bendruomenės** — atviras klausimas `:55`.

**Ankstesnis atmetimas panaikintas vienai daliai.** `agents/state.json` `last_ideator_work.rejected` (#179, 2026-11-09) atmetė popieriaus lankstymą dviem argumentais: „modeliuojama ašis dubliuoja `24-komandu-seka`“ ir „simetrija — 2 kl. tema“. Pirmasis netiesa (24 moko komandų tinklelyje, lankstymas neturi nei tinklelio, nei ėjimų), antrasis teisingas ir šiandienos pasiūlyme įvykdytas: ašies ir veidrodžio modulyje nėra, kriterijus — sluoksnių ir skylių skaičius. Todėl tema siūloma iš naujo kitu modeliu, o ne kartojama sena formuluotė.

**Dashboard'o žymos, kurios klaidingos:** „Gyvoji gamta“, „Emocijos ir jausmai“ (padengta `01-dovana-ir-noras`, `:66`), „Kūno dalys“ (26.1.2 dalis `18-kuprine-ir-kuno-dalys`), „Medžiagų savybės“ (`02-medziagu-bandymas`), „Skaičiai iki dvidešimties“ (programa 1 kl. — iki 100, `matematika-1-klase.md:17`).

## Temos, kurių nepasiūlėme (ideator, 2026-11-19)

**Pasiūlyta:** žodinis uždavinys — klausimas, o ne skaičiai, pasako veiksmą (`agents/proposals/2026-11-19-ideator-uzdavinio-klausimas.json`, `:765–780`, `:33520–33522`); atimtis peržengiant dešimtį (`agents/proposals/2026-11-19-ideator-atimtis-per-desimti.json`, `:692–699`, `:33520–33521`); gamtos išteklių tausojimas — „išmestas daiktas nedingsta“ (`agents/proposals/2026-11-19-ideator-ismestas-daiktas-nedingsta.json`, 26.3.1, `:8452–8463`, `:17649–17656`).

- **Spalvų maišymas (dailė)** — programa jį įvardija pažodžiui („maišyti dažų spalvas ir išgauti naujų spalvų“), bet oficialiame pavyzdyje tai **2 klasė** (`:2820–2827`, „4 pavyzdys. 2 klasė“). 1 klasei tai būtų LL-23 (modelio kriterijus — vyresnės klasės sąvoka). Dashboard'o žyma „Pirminės spalvos — iš dalies“ klaidina: 1 kl. spalva lieka nuotaikos ir raiškos klausimas (`01-spalva-ir-nuotaika`), o maišymas — 2 kl.
- **Drabužių sezoniškumas (23.2.1)** — programa prašo remtis pluoštų „fizinėmis (laidumas orui, šilumai…) savybėmis“ (`:9433–9443`), o temperatūra 1 klasei nepriskirta (2 kl. ir vėliau, `matematika-1-klase.md:142`). Vienintelis garbingas modelis būtų termometras po sluoksniu → LL-23; be jo lieka rūšiavimas pagal paveikslėlį (gairių 2 klausimas).
- **Mityba / „Sveiko maisto užkandžių dėžutė“ (26.1.2, 23.1)** — grupavimas (augaliniai/gyvuliniai, perdirbti/natūralūs) yra žymėjimas, o pasekmės modelio nėra; „natūralus = sveikas“ modelis virstų moralizavimu, kurį draudžia T5.1.
- **Trintis (26.4.1)** — 1 kl. plane veikla įvardyta („sunkio, tamprumo, trinties jėgų tyrinėjimas“, `:17830–17832`), bet tai 4 kl. plano eilutė (29.3.1), o 1 kl. `17-judejimas` jau sprendžia „kas lemia greitį/atstumą“ vieno kintamojo modeliu → gairių 5 klausimas.

**Patikra, kad pasiūlytų temų dar nėra** (`content/lt/grade-01/index.json`): matematikoje 18 modulių (04–07, 14–27), nė vieno apie žodinį uždavinį (grep „uždavin“ → 0 susijusių atvejų) ir nė vieno apie atimtį per dešimtį (`22-sudetis-per-desimti` — tik sudėtis; `04` užduotys 8+2, 15−4 neperžengia dešimties); pasaulio pažinime 10 modulių, grep „išmes|išmest|šiukšl|sąvart“ → 0 atvejų.

---

*Įrašyta: 2026-11-03. Šaltinis: sprendimai, kurių negalėjome pagrįsti esama baze.*

## Du įrašai apie tą pačią teksto supratimo poziciją (2026-11-22, #450)

`research/wiki/curriculum/backlog.json` turi **dvi** eilutes, nusakančias tą patį dalyką: `A:teksto-supratimas` („Teksto supratimas“, B.1.2, target `11-teksto-supratimas.json`) ir `gap:teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p` (target `11-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p.json`). Abi buvo `missing`/`partial`, abi rodo į tą pačią programos poziciją ir tą patį supratimo klausimą, o `11-` numerį naudoja abi. Modulis `11-teksto-supratimas` sukurtas pagal `A:teksto-supratimas` target'ą; `gap:` eilutė po pergeneravimo automatiškai tapo `covered`, nes jos žodžių kamienai sutapo su nauju moduliu. **Klausimas kuratoriui:** ar `gap:` eilutę reikia šalinti iš `research/wiki/curriculum/lietuviu-kalba-1-klase.md:145`, ar ji turėtų rodyti į būsimą atskirą modulį su kitu failo numeriu? Kol neatsakyta, naujo modulio su `11-teksto-skaitymas-...` kurti nereikia — jis dubliuotų esamą.

## Temos, kurių nepasiūlėme (ideator, 2026-11-23)

**Pasiūlyta trys:** „Aš ir mano šeima“ — giminystė kaip ryšys, ne amžius (`agents/proposals/2026-11-23-ideator-mociute-yra-rysys.json`, C.1.2); trūkstamas dėmuo su keliais sprendiniais — `▢ + ▢ = 18` (`agents/proposals/2026-11-23-ideator-keli-teisingi-atsakymai.json`, B:trukstamas-demuo); elektronikos valdiklio skirtumas — mygtukas vs jungiklis (`agents/proposals/2026-11-23-ideator-mygtukas-ir-jungiklis.json`, 23.4.1).

Atmesta šiame paleidime:

- **Orų reiškiniai, asmens higiena, dienos režimas, nusiraminimo būdai** — jau atsakyta `:63–:65`, `:69`; 1 kl. plane jų nėra.
- **Žmonių įvairovė (26.2.1)** — atvejo analizė ir „Atspėk, kurį draugą apibūdinau“ (`:8411–8412`, `:17632–17635`) lieka pokalbio metodu, o draugų apibūdinimas liečia asmens duomenis (`:73`).
- **Energija (26.5.1)** — `:72`; 1 kl. plane tik demonstracinis bandymas, gairių 2 klausimas krenta.
- **Gamtos ištekliai (26.3.1, target 35)** — programos veikla „Kaip tausoti daiktus klasėje?“ (`:8458–:8462`) yra klasės taisyklių aptarimas; modelį jau duoda `21-kas-sukure-dailka` ir `23-ismestas-daiktas-nedingsta`, trečias modulis kartotų tą pačią pasekmę (gairių 5 klausimas).
- **Bendri gyvų organizmų požymiai (26.2.4, target 39)** — `20-kas-gyvas` jau sprendžia „gyvybę rodo pokytis, ne judėjimas“, o oficiali veikla „Ar vazoninė gėlė kvėpuoja?“ (`:8445–8448`) reikalauja matuoti kvėpavimą, ko 1 klasės modelis sąžiningai parodyti negali (LL-23 šeima).
- **Veikėjas / B.2.1.1** ir **piešinys linija-taškas-dėmė** — atitinkamai `:95` ir potencialus dubliavimas su `21-erdvines-figuros`; laisvo teksto lauko nėra.
- **Fizinis ugdymas (funkciniai judesiai)** — backlog eilutė turi `(be srauto)`, nes platforma neturi fizinio ugdymo krypties: programos tekstas (`research/wiki/curriculum/kti-dalykai-1-klase.md:75–83`) prašo „susipažinti su mokinių turimais ir trūkstamais judėjimo gebėjimais“ ir „abi kūno pusės dirbtų tolygiai“, o tai individualios ūgties stebėjimas, ne modelis. Pagal taisyklę tai struktūrinė spraga (reikia sprendimo dėl naujos krypties ir vertinimo be palyginimo), o ne modulis.

**Dvi struktūrinės pastabos, kurias reikia sutvarkyti prieš generuojant eilę iš naujo:**

1. **`26.1.1` rodoma `partial`, nors modulis yra.** `content/lt/grade-01/pasaulio-pazinimas/25-traumu-prevencija.json` sukurtas ir atitinka M-13. Patikrinta paleidžiant `curriculum_backlog.build(1)` tiesiai: eilutė „traumų prevencija“ (iš spragų lentelės) išeina `covered`, modules `['25-traumu-prevencija']`, o eilutė „Saugus elgesys“ (tą patį kodą turinti žemėlapio eilutė) — `partial` su `['08-metu-laikai','19-dumai-ir-isejimas']`. Po sujungimo pagal kodą `_merge()` ima **griežtesnę** būseną kartu su jos modulių sąrašu (`order = missing 0, partial 1, covered 2`), todėl `covered` eilutės įrodymas (modulis 25) išmetamas, o target lieka `38-traumu-prevencija.json`. Vartai `--check` to nemato (jis lygina tik `source_hash`). Kol nepataisyta, kūrėjas gali pastatyti antrą traumų modulį tam pačiam pasiekimui.
2. **D:elektronika turi du skirtingus target numerius.** `backlog.json` sako `technologijos/07-elektronika.json`, o `agents/proposals/backlog-d-elektronika-elektronika.json` (run_id 0) — `technologijos/04-elektronika.json`. Abu failai neegzistuoja, o esamas `01-elektros-grandine` jau dengia 23.4.1 grandinės branduolį. Reikia vieno sprendimo: ar 23.4.1 laikoma padengta (tada eilutė taisytina), ar kuriamas antras modulis (tada target vienas).

## Išspręsta: drabužių priežiūros modelis (2026-11-23, #454)

2026-11-16 įrašas aukščiau teigė, kad drabužių ir avalynės priežiūrai „vienintelis garbingas modelis yra seka išskalbk → išdžiovink → išlygink“, todėl temos kurti negalima (gairių 3 klausimas krenta). Tai nebuvo teisinga: modelis gali būti ne seka, o **rūšiavimas prieš skalbimą** su matoma pasekme. Sukurtas modulis `content/lt/grade-01/technologijos/06-drabuziu-prieziura.json` (sim „drabuziu-prieziura“): vaikas skirsto baltus ir spalvotus drabužius į dvi pintines, spaudžia „Skalbti“ ir mato, kad balti marškiniai bendrame skalbyne parausta, o purvo dėmės dingo abiem atvejais. Klaidinga nuostata „mašina viską išskalbia, todėl spalva nesvarbi“ turi tiesioginį įrodymą ekrane (LL-143). Avalynė palikta atskirai temai: 23.2.2 programos sakinyje „Praktiškai išbandomi avalynės sutvarkymo būdai“ (`sources/pradinio-bp-rekomendacijos-2024.txt:40061`) — kitas modulis, ne šio modelio išvada.

## Kryptis, kurios nėra backlog'e: lietuvių kalbos C sritis (2026-11-23, #467)

Paleidime #467 programos eilė 1 klasei buvo tuščia: likusios devynios `backlog.json` pozicijos jau turi sprendimą — 26.1.1 yra modulyje `25-traumu-prevencija` (eilės `_merge()` klaida, žr. aukščiau), 26.2.1 (`:73`), 26.5.1 (`:72`) ir 26.3.1 (`:132`) atmestos su priežastimis, 26.2.4 atmesta 2026-11-23 įraše (kvėpavimo modelio 1 kl. negalima parodyti sąžiningai), o `B:trukstamas-demuo`, `C:as-ir-mano-seima` ir `D:elektronika` pasiūlymai (2026-11-23, #466) tebeeilėje. Todėl imta sritis, kurios nėra nė viename backlog'e, bet kurią pati curriculum wiki vadina didžiausia dalyko spraga: **lietuvių kalbos C (rašymas ir teksto kūrimas) neturi nė vieno modulio** (`lietuviu-kalba-1-klase.md:142`, ten pat prašyta atskiro ideatoriaus pasiūlymo su patikrintu 1–2 kl. C kodu).

Pasiūlyti du moduliai su patikrintais kodais:

1. `agents/proposals/2026-11-23-ideator-zinute-skaitytojui.json` → `content/lt/grade-01/lietuviu-kalba/12-zinute-skaitytojui.json` (C.1.2.1, `:33185`). Modelis: žinutė „Ateik!“ ir skaitytojas, kuris elgiasi tik pagal užrašytas korteles. Nuostata „skaitytojas jau žino, ką turiu galvoje“; pagrindas — Glucksberg, Krauss & Weisberg (1966), per mažai informatyvios vaikų žinutės.
2. `agents/proposals/2026-11-23-ideator-pasakojimo-vidurys.json` → `content/lt/grade-01/lietuviu-kalba/13-pasakojimo-vidurys.json` (C.2.1.1, `:33153–33155`). Modelis: trys įvykio kadrai, išėmus vidurinį močiutė telefonu negali perpasakoti. Nuostata „vidurys savaime aiškus“.

Abiem atvejais sąmoningai nenaudojamas laisvo teksto laukas (platformoje jo nėra): kortelės yra vientisi žodžiai su garsu, o tai atitinka C.1.2.1 formuluotę „naudodamasis pagalba arba pavyzdžiu“. Programos pavyzdys „Kokias žinutes siunčiame telefonu?“ yra 2 klasės (`:477–478`), todėl 1 klasei imamas tik informacijos branduolys (kam, kada, kur), o pasirašymas ir skyryba lieka veiklai be ekrano. Pasakojimo modulis taip pat nereikalauja pradžios ir pabaigos, nes pats C.2.1.1 lygis sako „pradžia ir pabaiga sunkiai įžvelgiamos“ — trijų dalių karkasas yra C.2.1.2 (patenkinamas, `:33119–33121`).

Atmesta tame pačiame paleidime (visos priežastys jau buvo aukščiau, kartoji nebuvo): orų reiškiniai (`:63`), asmens higiena (`:64`), saugus eismas (`:75`), gamtos ištekliai 26.3.1 (`:132`), augalo dalys (`:71`), 26.2.4 kvėpavimas (modelis negali sąžiningai parodyti kvėpavimo 1 kl.), energija (26.5.1) ir žmonių įvairovė (26.2.1).

## Išspręsta: 26.2.4 „Bendri gyvų organizmų požymiai“ (2026-11-23, #479)

Ankstesnis įrašas (aukščiau) atmetė 26.2.4 todėl, kad „oficiali veikla ‚Ar vazoninė gėlė kvėpuoja?‘ reikalauja matuoti kvėpavimą, ko 1 klasės modelis sąžiningai parodyti negali“. Tai teisinga tik tada, jei modelis turi **įrodyti** kvėpavimą. Šiandien sukurtas modulis `content/lt/grade-01/pasaulio-pazinimas/39-bendri-gyvu-organizmu-pozymiai.json` (sim `gyvybes-zenklai`, `assets/js/sims/pasaulis.js`) to nedaro ir vis tiek atsako į programos reikalavimą:

- **Viena didelė idėja** — visi gyvi organizmai turi tuos pačius **penkis** programos sąrašo ženklus (`juda, kvėpuoja, auga, maitinasi, dauginasi`, `:12629–12632`), o mašina — ne. Ne „kas yra gyvybė“, o „ar ženklai tie patys“.
- **Kvėpavimas rodomas kaip požymis, ne kaip matavimas.** Scenoje prie lapo atsiranda oro kreivės, o sakinys sako tiesą, kurią galima patikrinti stikline: „Lape yra oro.“ Mokytojo veikla tai patikrina šiltu vandeniu (burbuliukai iš lapo). Modelis niekur neteigia, kad matuoja dujų mainus; anglies dioksido sąvoka 1 klasėje nesakoma ir tai įrašyta `teacher.misconceptions`.
- **Judėjimas neliečiamas iš naujo.** `20-kas-gyvas` jau sprendžia „pokytis, o ne judėjimas“, todėl naujasis modulis judėjimą ima kaip vieną iš penkių ženklų: robotas jį turi (1/5), gėlė — lėtai (lapai pasisuka į šviesą, 5/5). Tai ne prieštaravimas `20-kas-gyvas`, o to paties sąrašo panaudojimas kitam klausimui.
- **Klaidinga nuostata, kurią modelis parodo:** „gėlė nekvėpuoja ir nevalgo, nes neturi burnos“ — gėlė surenka penkis ženklus tame pačiame kadre, kur robotas surenka vieną.

## Skaičių nesutarimas tarp `backlog.json` ir failų (2026-11-23, #479)

Paleidimo prompte esantis „PROGRAMOS PADENGTIS“ blokas teigia „Modulių dabar 69“ ir siūlo target numerius `41-gamtos-istekliai…`, `42-energijos…`, `43-traumu…`, `44-bendri-gyvu…`, o repo failai yra `35-gamtos-istekliai-tarsa-tausojimas.json`, `37-energijos-reikia-visiems.json`, `38-traumu-prevencija.json`; modulių 1 klasėje — 72 (po šio darbo). Pasiūlymo `backlog-26-2-4-…json` target `39-bendri-gyvu-organizmu-pozymiai.json` su failų numeriais sutapo, todėl imtas jis. Skaičių neatitikimas yra generavimo eilės (`curriculum_backlog`) problema, o ne turinio: `check_docs_facts.py` ir `check_registry.py` rodo 72/72, tad viešas skaičius teisingas. Eilės generavimą reikia atnaujinti prieš kitą kūrėjo paleidimą, kitaip jis vėl siūlys failus, kurie jau egzistuoja su kitu numeriu.

Tas pats įrašas liečia ir 26.2.4 padengtį: `backlog.json` iki šiol rodo `partial` su moduliais `['20-kas-gyvas']`, nors dabar tą programos poziciją dengia du moduliai — `20-kas-gyvas` (pokytis, o ne judėjimas) ir `39-bendri-gyvu-organizmu-pozymiai` (penki bendri ženklai). Kol `curriculum_backlog` nepergeneruotas, eilė gali vėl pasiūlyti tą pačią temą; tai programos-derintojo darbas, ne turinio taisymas.

## Maršruto tvarkos keitimas kūrimo commit'e (2026-11-23, #484)

#481 (`kurejas`) perkėlė esamą modulį `07-elektronika` iš 70 į 48 `path.json` poziciją (prie `01-elektros-grandine`). Perkėlimas buvo sąmoningas (`agents/log/kurejas-2026-11-23T1159.md:361`), bet atliktas **kūrimo** commit'e, kuriame nebuvo nė vieno maršruto pakeitimui skirto žingsnio, ir praėjo visus vartus, nes `check_published.py` tuo metu matavo tik aibių sutapimą.

Klausimai, į kuriuos šis vaidmuo neatsako pats:
1. **Kas turi teisę keisti esamų modulių tvarką?** AGENTS.md sako „esama tvarka nesikeistų“, o `ARCHITEKTURA.md` „Struktūros kaita“ leidžia `dizaineris` keisti tvarką (ne daugiau 2 pakeitimų per paleidimą). Ar kūrėjas, įterpdamas modulį į temos kaimynystę, tuo pačiu gali perkelti jau esamą modulį, ar tai turi būti atskiras `path.json` pakeitimas su savo pagrindimu?
2. **Ar `scripts/known_path_order.json` turi būti dokumentuotas kaip sutartis?** Šiandien jis elgiasi kaip `known_renames.json` (įrankio duomenys), bet nuo jo priklauso, ar vaiko „Tęsk nuo čia“ nešokinėja. Ar įrašyti jį į `docs/KURINIO-STANDARTAS.md` §7 (prie `renamed_from`), ar palikti `scripts/` lygmenyje?
3. **Ar priimti #481 perkėlimą, ar grąžinti?** Šiandien tvarka užfiksuota tokia, kokia gyvai (`scripts/known_path_order.json`, 72 ID, `accepted_at` 2026-11-23), nes atšaukimas vėl pajudintų tą patį žingsnį. Jei pedagoginis sprendimas laikomas klaida, jis keičiamas sąmoningu `path.json` + `known_path_order.json` pakeitimu, o ne tyliai.

## Programos eilė tuščia, bet `backlog.json` melagingai rodo `covered` (2026-11-24, #496)

Paleidime #496 „PROGRAMOS PADENGTIS“ blokas 1 klasei rodė 45 padengtas, 1 dalinę (26.1.1) ir 1 be modulio (D:funkciniai-judesiai). Abi likusios eilutės jau turi atsakymą: 26.1.1 turi du modulius `25-traumu-prevencija` ir `38-traumu-prevencija` (eilės `_merge()` klaida, žr. aukščiau), o funkciniai judesiai neturi krypties (`:137`). Todėl imta sritis, kurią pati curriculum wiki įvardija kaip neuždengtą.

**Rastas eilės defektas, svarbus programos-derintojui.** `research/wiki/curriculum/backlog.json` eilutė `A:veikejas` (tema „Veikėjas“, pasiekimas B.2.1.1) turi `status: covered` ir `modules: ['01-dovana-ir-noras', '17-kryptys-ir-vieta']`. Abi vietos neteisingos: `01-dovana-ir-noras` yra gyvenimo įgūdžių modulis apie norą ir jausmą, `17-kryptys-ir-vieta` — matematikos modulis apie kairę/dešinę, o veikėjas ten tepaminėtas kaip figūrėlė. Tai ne padengtis, o raktažodžio „veikėjas“ sugavimas. `lietuviu-kalba-1-klase.md:144` tą pačią spragą vadina atvira: „B.2 … nė vieno modulio“. Kol eilė nepergeneruota, kūrėjas šios temos iš eilės negaus, nors ji yra paskutinė neuždengta lietuvių kalbos sritis. Tai programos-derintojo darbas, ne turinio.

## Temos, kurių nepasiūlėme (ideator, 2026-11-24, #496)

**Pasiūlyta:** šlapių batų džiovinimas (`agents/proposals/2026-11-24-ideator-avalynes-dziovinimas.json`, 23.2.2, `:40061`) ir veikėjo apibūdinimas pagal tekstą (`agents/proposals/2026-11-24-ideator-veikejas-pagal-teksta.json`, B.2.1.1, `:32536–32545`).

- **Maisto laikymo temperatūra (23.1.1)** — programa ją įvardija („pavojus maisto produktams … kintančiame temperatūrų režime (šaldiklyje, šaldytuve, kambario temperatūroje, karštyje)“, `:9545–9558`), bet temperatūra kaip dydis 1 klasei nepriskirta (2 kl. ir vėliau, `matematika-1-klase.md:142`), o garbingas modelis be jos lieka „kur pastatyti puodą“ — žymėjimas be pasekmės (gairių 2 klausimas). Ankstesnį atmetimą (`:112`) tai patvirtina kitu kampu: grupavimas ir „natūralu = sveika“ jau atmesti kaip moralizavimas (T5.1).
- **Funkciniai judesiai (D:funkciniai-judesiai, vienintelė `missing` eilutė)** — `(be srauto)`: platforma neturi fizinio ugdymo krypties, o programa prašo „susipažinti su mokinių turimais ir trūkstamais judėjimo gebėjimais“ — individualios ūgties stebėjimas be kameros ir be palyginimo. Tai struktūrinis sprendimas (nauja kryptis + vertinimas be palyginimo), jau užrašytas `:137`; modulio netinkamoje vietoje nekūriau.
- **Muzikos garsumas ir tembras** — blokuoja atviras klausimas `:15` (kiek modulių keturioms garso savybėms). Nekartojau.
- **Spalvų maišymas, erdvinės raidės (dailė)** — abu atsakyti `:96` ir `:110`; naujo modelio, kuris nepakartotų `01-spalva-ir-nuotaika` ar `21-erdvines-figuros`, neradau.
- **Orų reiškiniai, asmens higiena, saugus eismas, dienos režimas, nusiraminimo būdai** — atsakyti `:63–:65`, `:69`, `:77`; 1 kl. plane jų nėra arba modelis neįmanomas be asmens duomenų.
- **Tekstilės furnitūra (23.2.3)** — programa ją numato, bet modelis „kuri užsegimo priemonė kur“ yra rūšiavimas pagal paveikslą; klaidingos nuostatos su matoma pasekme neradau (gairių 3 klausimas).

## Temos, kurių nepasiūlėme (ideator, 2026-11-24, #497)

**Pasiūlyta:** augalo dalių atpažinimas kaip vieta augale, o ne kaip išvaizda (`agents/proposals/2026-11-24-ideator-augalo-dalys.json`, 26.2.3, `:39581–39582`) ir austo bei megzto audinio struktūra (`agents/proposals/2026-11-24-ideator-austinis-ir-megztas-audinys.json`, 23.2.1, `:9444`, `:6217–6243`).

- **Ritminis pritarimas / ostinatas (muzika, aranžavimas)** — programa 1–2 klasei jį įvardija tiesiogiai („paprasto ritminio pritarimo (pulso ar paprasto ritminio ostinato) pritaikymas dainai“, `:13844`; taip pat `:3559`), bet gairių 5 klausimas krenta: `03-klausymasis` jau turi rezultatą „Pasakau, kuris balsas veda melodiją, o kuris pritaria“, o `02-ritmas-ir-perkusija` simuliacija groja du sluoksnius kartu („Klausyk abiejų sluoksnių kartu. Pulsas žemai, plojimai aukštai“). Trečias dviejų sluoksnių modelis būtų „daugiau to paties“.
- **Sekos kūrimas pagal savo taisyklę (matematika)** — programa prašo „sudaryti seką pagal nurodytą taisyklę, sukurti savo“ (`matematika-1-klase.md:90`), bet tai jau yra: `07-desningumai` trečias rezultatas — „Sugalvoju savo seką ir ją užrašau“.
- **26.1.1 traumų prevencija (vienintelė `partial` eilutė)** — poziciją jau dengia du moduliai `25-traumu-prevencija` ir `38-traumu-prevencija`; trečias dubliuotų. Tai eilės `_merge()` klaida, o ne turinio spraga.
- **D: funkciniai judesiai (vienintelė `missing` eilutė)** — `(be srauto)`, jau užrašyta `:137`: platforma neturi fizinio ugdymo krypties, o programa prašo individualios ūgties be palyginimo.
- **Trintis / „kas priverčia daiktą judėti“ (26.4.1)** — 1 kl. plane minima kaip „sunkio, tamprumo, trinties jėgų tyrinėjimas“, bet tai 4 kl. eilutė (29.3.1) → LL-23; be to, `17-judejimas` jau sprendžia greitį vieno kintamojo modeliu.
- **Dailė** (platformoje vienas modulis) — spalvų maišymas, erdvinės raidės ir simetrija jau atsakyti `:96` ir `:110`; simetrija papildomai yra 2 kl. ir dubliuotų `03-lankstymas-ir-karpiniai`. Naujo modelio su matoma pasekme, kuris nepakartotų `01-spalva-ir-nuotaika`, neradau — tai atviras klausimas dailės krypčiai, ne modulio trūkumas.
- **Maisto laikymas, drabužių sezonas, orai, asmens higiena, saugus eismas** — atsakyti `:60–:75`; 1 kl. plane jų nėra (higiena — 3 kl. 28.1.2, orai — 2 kl. 27.1.1).

**Rasti neatitikimai, kuriuos turi pataisyti tyrėjas / programos derintojas:**

1. `:63–:65` sako, kad dienos režimas atmestas („vienintelis garbingas modelis būtų 24 val. biudžetas“), bet platformoje yra `content/lt/grade-01/pasaulio-pazinimas/30-dienos-rezimas-mityba.json`. Žyma pasenusi — kitas paleidimas neturi šios temos atmesti iš naujo.
2. `pasaulio-pazinimas-1-klase.md` §2.6 (2026-11-16) teigia „26.2.3 medžiai, krūmai, žolės — modulio nėra“, nors `22-medziai-krumai-zoles.json` sukurtas, o §2.5 tikrina tik 8 modulius (dabar jų 22). Ta pati lentelė teigia „26.1.1 traumų — temos nėra“, nors yra du moduliai.
3. Prompt'o „KLASIŲ APIMTIS“ sąrašas mini „Dienos rėžimas — DAR NĖRA“ ir „Orų reiškiniai — DAR NĖRA“. Pirmas neteisingas (`30-dienos-rezimas-mityba`), antras teisingas kaip modulis, bet 1 kl. programoje orų temos nėra (`:63`). Sąrašas generuojamas ne iš `backlog.json`, todėl jo „DAR NĖRA“ žymos negali būti vienintelis darbo šaltinis.

## `backlog.json` eilutė `covered`, nors padengta tik pusė temos (2026-11-24, #498)

`research/wiki/curriculum/backlog.json` eilutė `D:drabuziu-prieziura` turi `status: covered` ir `modules: ["06-drabuziu-prieziura"]`, o jos `outcome` yra „1 klasė. Drabužių, avalynės priežiūra“, `interactivity` — „Sekos pratimas: kaip prižiūri avalynę“. Tai netiesa: modulis `06-drabuziu-prieziura` moko tik drabužių (balti skalbsis atskirai), o avalynę pats atsisako: `:98` sources — „— avalynė paliekama atskiram moduliui, kad modulyje liktų viena idėja“, `:85` `teacher.goal` — „Avalynės priežiūra (batų valymas ir džiovinimas) sąmoningai neįtraukta — tai atskiras modulis“. `grep -rin "avalyn" content/lt/grade-01/` randa **3** eilutes, ir visos trys yra to paties modulio tekstuose; programos 9 skyriaus C3 (`sources/pradinio-bp-rekomendacijos-2024.txt:40061`) avalynę įvardija atskiru sakiniu, o 23.2.2 (`:9458–9468`) — atskiru punktu.

**Kodėl tai svarbu.** „PROGRAMOS PADENGTIS“ blokas generuojamas iš šio failo ir yra eilė, iš kurios kūrėjas ima darbą. Eilutė, pažymėta `covered`, į eilę negrįš, todėl avalynės temos negali uždaryti nė vienas turinio vaidmuo — spraga tampa nematoma, o ne uždaryta. Tai ta pati šeima kaip `:193` (eilutė `A:veikejas` pažymėta `covered` pagal raktažodį, nors B.2.1.1 neturi modulio), bet pjūvis kitas: ten modulis netinkamas, čia modulis tinkamas, tik **vienai iš dviejų temos dalių**.

**Ką siūlome programos derintojui:** (1) skaidyti tokią eilutę į dvi (`D:drabuziu-prieziura` ir `D:avalynes-prieziura`, po atskirą `outcome` ir `interactivity`) arba (2) palikti vieną eilutę ir įrašyti lauką `parts: ["drabužiai", "avalynė"]` su `modules` susiejimu, kad padengtis būtų skaičiuojama **daliai**, o ne eilutei. Kol to nėra, rankinė taisyklė: jei `outcome` mini du daiktus su „ir“ / kableliu, o `modules` yra vienas, eilutė tikrinama žmogaus.

Šiame paleidime eilutės neliečiau (tai ne metodininko failas) — tema tik užrašyta ir su ja susijęs metodas M-16 `/research/wiki/grades/01/metodai.md` (tikslas `content/lt/grade-01/technologijos/08-avalynes-dziovinimas.json`).

## Išspręsta: B.2.1.1 turi modulį (2026-11-24, #500)

`content/lt/grade-01/lietuviu-kalba/14-veikejas-pagal-teksta.json` uždaro `:144` įvardytą spragą. Modelis: paveikslėlis (vaikas, katė, krepšys) lieka **tas pats** visuose trijuose sakiniuose, keičiasi tik sakinys — „pasidalijo“ duoda dosnumą, „paslėpė“ — gobšumą, „neša vandens“ — rūpestingumą. Tai atsako į ankstesnį atmetimą (`:97`): ten paveikslėlis buvo atsakymo šaltinis, čia jis yra kontrolinis dydis. `03-sakinio-zodziai` neliečiamas — jis randa, kas veikia, o naujasis modulis sprendžia, koks veikėjas.

**Programos derintojui:** `backlog.json` eilutė `A:veikejas` vis dar rodo `modules: ['01-dovana-ir-noras', '17-kryptys-ir-vieta']`. Abu neteisingi (žr. `:189`). Taisyklingas susiejimas — `14-veikejas-pagal-teksta`; jei eilutė nepergeneruota, kūrėjas vėl gaus temą kaip `covered`, o `lietuviu-kalba-1-klase.md:144` tebeteigs, kad modulio nėra.

**Matuoklio pastaba (ne turinio defektas).** Rašant ketvirtą užduotį paaiškėjo, kad `check_language.py` sakinio skaidymas (`re.split(r"(?<=[.!?])\s+")`) nematė ribos, kai kabutėse esantis sakinys baigiasi `.“` ir po jo eina tarpas: `„Padavė kamuolį draugui.“ Antras: …` buvo suskaičiuotas kaip vienas 12 žodžių sakinys. Turinys perrašytas taip, kad kiekvienas sakinys baigtųsi skyrybos ženklu be kabutės, bet pats skaidytuvas vertas pataisos — kitaip autorius, rašantis trumpus sakinius kabutėse, gauna klaidingą „per ilgo sakinio“ klaidą ir taiso ne tą dalyką (LL-35 šeima).

## Ideator, 2026-11-25 (#527): trys pasiūlymai ir trys eilės defektai

**Pasiūlyta:** loginės operacijos NE/IR/ARBA su dviem jungikliais ir viena lempa (`2026-11-25-ideator-logines-operacijos-ir-arba.json`, B2.3, `sources:12284` — eilutė stovi 1–2 kl. stulpelyje), maisto laikymo vieta ir laikas (`2026-11-25-ideator-maisto-laikymas.json`, 23.1.1, `sources:9544–9560`) ir raidės forma iš dalių (`2026-11-25-ideator-erdvines-raides.json`, dailės 1 kl. ciklas, `sources:2635`).

**Kodėl dvi iš jų siūlomos iš naujo** (abi jau atmestos — `:195`, `:198`, `:211`) — pasikeitė modelis, ne formuluotė. Maisto laikymo atmetimas rėmėsi tuo, kad be termometro lieka žymėjimas; naujasis modelis termometro nenaudoja, o lygina **tą patį laiką** skirtingose vietose (šaldiklis, šaldytuvas, stalas, palangė), todėl pasekmė matoma be skaičių. Dailės raidės atmetimas rėmėsi dviem kitais modeliais (erdvė/plokštuma ir „ta pati raidė kitoje medžiagoje“); naujasis keičia ne spalvą ir ne medžiagą, o **dalis** — įdėjus kilpą P virsta R, o papuošimas raidės nekeičia.

**Atmesta šiame paleidime (nekartokite be naujo modelio):**

- **Laiko kryptis „vakar / šiandien / rytoj“** — 1–2 kl. ilgalaikio plano pavyzdys ją įvardija (`sources:22941`: „laiko kaitos sąvokas: vakar, šiandien, rytoj; praeityje, dabar, ateityje“), bet `matematika-1-klase.md:150` tą pačią „parą“ priskiria „2 klasei ir vėliau“. Kol tyrėjas neišsprendė, kuri eilutė galioja 1 klasei, modulio nekūriau (LL-23 rizika). Tai atviras klausimas tyrėjui.
- **Melodinis instrumentas (dūdelė, skylutė keičia aukštį)** — programa grojimą nuo 1 kl. rekomenduoja (`kti-dalykai-1-klase.md:35`), bet modelio branduolys būtų tas pats „aukštis ≠ garsumas“, kurį jau sprendžia `01-garso-aukstis` → gairių 5 klausimas.
- **Sekos trūkstamas narys grupės viduryje** — `07-desningumai` ketvirta užduotis jau prašo užpildyti tuščią langelį sekos viduryje, todėl atskiro modulio nereikia.
- **Maisto grupavimas (augaliniai/gyvuliniai, perdirbti/natūralūs)** — liko prie ankstesnio atmetimo (`:199`): tai žymėjimas, o „natūralu = sveika“ moralizuoja (T5.1).
- **Orų, asmens higienos, saugaus eismo, nusiraminimo būdų, dienos režimo** — jau atsakyta (`:60–:77`); šiame paleidime nekartota.

**Eilės defektai, kuriuos turi pataisyti programos derintojas / tyrėjas:**

1. `research/wiki/curriculum/backlog.md:61` eilutė `gap:teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p` sako „nė vienas modulis nepateikia kelių sakinių teksto“, bet `content/lt/grade-01/lietuviu-kalba/11-teksto-supratimas.json` `sim.config` turi penkių sakinių tekstą („Rytas prie mokyklos“, `sentences` ilgis 5) ir penkis klausimus su kiekvieno sakinio paaiškinimu. Žyma pasenusi — eilutė turi būti uždaryta.
2. `backlog.md:55` eilutė „Erdvinės raidės“ (`D:erdvines-raides`) pažymėta `covered`, nors nė viename dailės ar technologijų modulyje raidės forma nemodeliuojama: `grep -rn "raid" content/lt/grade-01/{daile,technologijos}/` → 0, o vienintelis „raidės formos“ paminėjimas (`assets/js/sims/calba.js:1551`) yra garsų trukmės simuliacijos sakinys. Tai ta pati šeima kaip `:193` ir `:220`: eilutė uždaryta be modulio, todėl spraga eilėje nematoma. Kai atsiras `02-erdvines-raides`, susiejimas turi būti įrašytas į eilutę, kitaip dailė liks „padengta“ su vienu moduliu apie spalvą.
3. `matematika-1-klase.md:103` teiginys „privalomas, bet platformoje dar nepanaudotas elementas — rasti trūkstamus narius“ nebegalioja: `07-desningumai` ketvirta užduotis („Seka: 🔵🔵▢ 🔵🔵⭐ … Kas turi stovėti tuščiame langelyje?“) prašo būtent to.

## Ideator, 2026-11-25 (#528): dvi temos, programa be eilės

**Pasiūlyta:** dailės kūrybos įrankiai — tas pats piešinys pieštuku, flomasteriu ir kreidele (`agents/proposals/2026-11-25-ideator-piesimo-priemones.json`, target `content/lt/grade-01/daile/03-piesimo-priemones.json`, A2, `sources:2655–2661`, `:2669–2671`) ir nežinomo žodžio strategija — paveikslėlis padeda ne visada (`agents/proposals/2026-11-25-ideator-nezinomas-zodis.json`, target `content/lt/grade-01/lietuviu-kalba/15-nezinomas-zodis.json`, `sources:233–234`, B.3.1 `:7610`).

Eilė šiame paleidime buvo tuščia: vienintelė `partial` eilutė (26.1.1) turi du modulius (`25-traumu-prevencija`, `38-traumu-prevencija`), o vienintelė `missing` (D:funkciniai-judesiai) neturi krypties (`:137`). Todėl imtos dvi sritys, kuriose programos tekstas įvardija gebėjimą, o modulio nėra: dailė turi vieną modulį visam dalykui, o nežinomo žodžio strategija yra vienintelė skaitymo dalies eilutė, kurią programa įvardija tiesiogiai ir kurios nekartoja nė vienas modulis.

**Atmesta šiame paleidime (nekartokite be naujo modelio):**

- **Elemento (baterijos) kryptis žibintuvėlyje (23.4.1).** 1–2 kl. eilutė tik įvardija „nuolatinės elektros srovės šaltinius: elementas, elementų baterija, akumuliatorius“ (`:9789–9791`), o *jungimas* („Jungiama elementų baterija“) yra **24.4.3 — 3–4 kl.** (`:10141`). Modelis „įdėk atvirkščiai ir neveiks“ keltų LL-23 (modelio kriterijus — vyresnės klasės sąvoka), todėl 1 klasei nekurtas.
- **„Klausk taip, kad tekstas atsakytų“ (klausimo kėlimas tekstui).** Šaltinis tai remia („patys užduoda klausimus, susijusius su tekstu“, `:236–237`), bet mechanika būtų ta pati kaip `11-teksto-supratimas`: ten klausimas jau ieško sakinio, o čia sakinys ieškotų klausimo — skirtųsi tik kryptis (gairių 5 klausimas).
- **Muzikos temos** (garsumas, tembras, dainos forma, ostinatas) — blokuoja atviras klausimas `:15` (kiek modulių keturioms garso savybėms); ostinatas papildomai kartotų `02-ritmas-ir-perkusija`, kuri jau groja du sluoksnius (pulsą ir plojimus) kartu.
- **Skaičių palyginimas / dėmenų tvarka (matematika).** `16-lygybe-svarstykles` jau rodo, kad 5 + 3 ir 8 yra tas pats kiekis, o 1 kl. programos eilutėse (`:33520–:33740`) palyginimas kaip atskira tema neįvardytas — trūksta įrodymo, ne modelio.
- **Maisto laikymas, erdvinės raidės, loginės operacijos** — jau eilėje (`#50536`, `#50534`, `#50535`); šiame paleidime nekartota.

**Rasti eilės ir wiki defektai (ne turinio taisymai):**

1. `research/wiki/curriculum/lietuviu-kalba-1-klase.md:143` teigia „D.1.3.1 tikrąja prasme (balsiai ≠ priebalsiai be terminų) — nė vieno modulio“. Netiesa: `content/lt/grade-01/lietuviu-kalba/07-balsiai-ir-priebalsiai.json` rezultatai — „Skiriu garsus pagal tai, ar kelyje yra kliūtis“ ir „Paaiškinu, kad garso ilgis nepasako, ar kelyje yra kliūtis“ (sim `oro-kelias`). Būtent tai yra D.1.3.1 branduolys be terminų. Eilutė pasenusi ir gali nusiųsti kūrėją statyti dublikato.
2. `:144` teiginys „B.2 … nė vieno modulio“ taip pat pasenęs: `14-veikejas-pagal-teksta` sukurtas (#500, žr. `:230`). Kol eilutė nepataisyta, kūrėjas gali gauti tą pačią temą antrą kartą.
3. `backlog.md:55` (erdvinės raidės) ir `backlog.md:61` (teksto supratimas) — jau užrašyti `:254–:255`, bet eilutės vis dar sako „covered, modulio nėra“ / „nė vienas modulis nepateikia kelių sakinių teksto“. Šiame paleidime patikrinta dar kartą: `11-teksto-supratimas` `sim.config` turi 5 sakinius ir 5 klausimus, o dailėje raidės formos nemodeliuoja nė vienas modulis.
4. Programos padengties blokas vis dar rodo `26.1.1` su target `42-traumu-prevencija.json`, nors failai yra `25-` ir `38-`. Tai ta pati `_merge()` klaida, aprašyta `:141`; naujo modulio tam kurti negalima.

**Patikra, kad pasiūlytų temų nėra** (`content/lt/grade-01/index.json`): dailė — 1 modulis (`01-spalva-ir-nuotaika`), numeris `03` laisvas; `grep -rn "pieštuk\|flomaster\|kreidel" content/lt/grade-01/daile/` randa **2** eilutes, abi tame pačiame `01-spalva-ir-nuotaika.json` (4-a užduotis apie piešinį be spalvų ir `teacher.offline` veikla), nė viena nemodeliuoja linijos storio. Lietuvių kalba — 12 modulių, numeris `15` laisvas; `grep -rn "nežinom" content/lt/grade-01/` randa **2** eilutes, abi `gyvenimo-igudziai/02-emociju-zodynas.json` (`silent` tekstas ir užduoties paaiškinimas apie nežinojimą), o lietuvių kalbos moduliuose — 0.

## Metodininkas, 2026-11-25 (#529): B2.3 loginės operacijos neturi pozicijos programos eilėje

`research/wiki/curriculum/backlog.json` turi 47 pozicijas, ir nė viena iš jų neapima B2.3 antros dalies — „skiria logines operacijas: NE, IR, ARBA“ (`sources/pradinio-bp-rekomendacijos-2024.txt:12284`, 1–2 klasių stulpelis `:12278`; 1–2 kl. metų plano tema `:22786–22792`; `research/wiki/curriculum/kti-dalykai-1-klase.md:115`). Patikra: `grep -o "operacij[a-z]*" research/wiki/curriculum/backlog.json` → **0** atitikmenų, `grep -rin "logines operacij\|loginių operacij" content/lt/grade-01/` → **0**.

Pasekmė: modulis gali atsirasti tik iš ideatoriaus pasiūlymo (šįkart #50535), o padengties skaičiuoklė jo niekada neprašys ir po įrašymo neužskaitys — eilė liks „45 padengta, 1 iš dalies, 1 be modulio“ nepriklausomai nuo to, ar modulis yra. Tai ne metodininko failas, todėl nieko nekeitė: sprendimas priklauso programos derintojui (`scripts/curriculum_backlog.py` šaltinis — `research/wiki/curriculum/*.md`, o ne `backlog.json` ranka).

**Ką reikia padaryti (programos derintojui):** įtraukti poziciją iš `kti-dalykai-1-klase.md:115` (informacijos kompetencija B2.3, integruojama per matematikos „Modeliai ir sąryšiai“) su `strand: "matematika"`, `modules: []` iki modulio įrašymo ir `modules: ["35-logines-operacijos-ir-arba-ne"]` po jo, tada paleisti `python3 scripts/curriculum_backlog.py --check`. Kol to nėra, siūloma modulio nepernumeruoti pagal eilę (numeris `35-` laisvas matematikoje).

**Antra pastaba tam pačiam derintojui.** Padengties blokas vis dar rodo `26.1.1` su `target: content/lt/grade-01/pasaulio-pazinimas/42-traumu-prevencija.json`, nors repo yra `25-traumu-prevencija` ir `38-traumu-prevencija` (ta pati `_merge()` klaida, aprašyta aukščiau ir ideatoriaus #528 įraše). Ji kartojasi ne pirmą paleidimą, todėl modulio kurti pagal šį `target` negalima — tikrinti `ls content/lt/grade-01/pasaulio-pazinimas/ | grep traumu`.

## Kūrėjas, 2026-11-25 (#532): #50534 įgyvendintas, bet vartai atmetė teisingą klausimą

**Padaryta.** `content/lt/grade-01/daile/02-erdvines-raides.json` — „Dailė: raidė iš dalių“, sim `raide-is-daliu` (`assets/js/sims/daile.js`). Modelis: trys dalys (lazdelė, kilpa, kojelė) su fiksuotomis vietomis, raidė skaičiuojama TIK iš dalių rinkinio (lazdelė → I, +kilpa → P, +kojelė → R), o puošyba (taškeliai, spiralė) piešiama atskiru sluoksniu ir skaitytojo kortelės nekeičia. Šios kombinacijos kortelėje skaitomos „dar ne raidė“ — modelis turi ir prieštaraujančių pavyzdžių (LL-28).

**Sąmoningas nukrypimas nuo pasiūlymo:** pasiūlyme buvo „tiesė, lenkta, ratas ir kilpa“. Rato (apskritimo) atsisakyta, nes jis tame pačiame lauke su lazdele duoda dviprasmišką formą (b/d/p/q priklausomai nuo padėties), o tai jau kita tema (raidžių b/d skyrimas) ir keltų LL-18. Raidė O lieka atskiram moduliui apie apvalias raides.

**Vartų defektas (LL-22 šeima, bet kita priežastis).** `scripts/check_language.py:266–269` klausimo „aiškumą“ tikrina baltuoju sąrašu (`kiek|kur|kaip|kodėl|kuo|kada|kas|ar|įdėk|…`). Sąraše nėra `koks/kokia/kuris` šaknų, nors `kur\w*` pagaudavo tik „kuri/kuris“ atvejus, o „kokia“ — ne. Todėl teisingai suformuluotas klausimas „Raidė papuošta taškeliais ir spirale. **Kokia** raidė skaitoma?“ gavo įspėjimą „neaiškus klausimas — nėra klausiamojo/veiksmo žodžio“, o `--strict` jį paverčia publikavimo kliūtimi. Turinys buvo perrašytas į „Kuri raidė dabar skaitoma?“, bet vartas turi būti taisomas, ne apeinamas: į baltąjį sąrašą reikia įtraukti `kok\w*` (ir `kur\w*` jau yra). Kitaip tas pats įspėjimas grįš kiekvienam moduliui, kuris klausia „kokia spalva / kokia forma“.

**Pasenusi wiki eilutė.** `research/wiki/curriculum/backlog.md:55` (erdvinės raidės) sako „covered, modulio nėra“. Dabar modulis yra, o eilutė vis dar tvirtina priešingai — tą pačią eilutę ideatorius buvo pažymėjęs #528 (`:254–:255`). Kol eilutė nepataisyta, padengties skaičiuoklė apie šią temą nieko nepasako.

## Ideator, 2026-11-26 (#549): dvi temos iš dailės ir matematikos reikšminių žodžių

**Pasiūlyta:**
1. `agents/proposals/2026-11-26-ideator-deme-ir-fonas.json` → `content/lt/grade-01/daile/04-deme-ir-fonas.json`. Ta pati dėmė ant trijų fonų: dėmė matoma tik tiek, kiek skiriasi nuo fono. Nuostata „dėmė matoma dėl savo spalvos“. Evidence: `sources:13558` (dailės „Reikšminiai žodžiai. 1-2 klasės“), `:13571` (dėmė), `:13576` (fonas).
2. `agents/proposals/2026-11-26-ideator-grupavimas-pagal-pozymi.json` → `content/lt/grade-01/matematika/36-grupavimas-pagal-pozymi.json`. Ta pati krūva, trys požymiai (forma / spalva / dydis): grupė priklauso nuo klausimo, ne nuo daikto. Nuostata „daiktas priklauso vienai grupei“. Evidence: A2.1 slenkstinis 1–2 kl. lygis `sources:33537–33544` (`:33492` — blokas „1–2 klasės“).

**Atmesta šiame paleidime (nekartokite be naujo modelio):**

- **Muzikos kvėpavimas („gėlės žiedo uostymas, žvakės pūtimas“, `sources:3369–3373`, 1–2 kl. blokas `:3361`).** Programos eilutė reali ir 1 klasei priklauso, bet garbingo modelio nėra: ekranas gali parodyti tik liepsnos reakciją į oro srovę, o pati žaidimo prasmė yra vaiko kūno pojūtis (ilgas tolygus iškvėpimas), kurio bakstelėjimas nepakeičia. Tai ta pati šeima kaip `:69` („kvėpavimo tempas yra tempomatis, ne modelis“). Jei kas nors imsis, turi pateikti pasekmę, kuri būtų **ne** liepsnos animacija.
- **26.4.1 „daiktai juda skirtingai (tiesiai, lanku)“** (`sources:1560–1563` — oficiali 1 kl. tyrimo eiga su ritiniu, rutuliu ir kiaušinio formos daiktu). Tai reali sprąga (`17-judejimas` sprendžia tik greitį ir plokštumos aukštį), bet modelio scena būtų ta pati nuožulnioji plokštuma, o kintamasis — daikto forma. Kol nėra kito sprendimo, siūlyti trečią tos pačios scenos modulį reiškia gairių 5 klausimo riziką. Sprendimas — metodo autoriaus, ne ideatoriaus.
- **Sakinio pabaigos ženklas („.“ ir „?“).** Programoje tai **3–4 klasės** rašymo lygis (`sources:33481–33483`, blokas „3–4 KLASĖS RAŠYMO PASIEKIMUS ILIUSTRUOJANTYS PAVYZDŽIAI“ `:32980`), ne 1–2 kl. → LL-23.

**Patikra, kad temų nėra** (`content/lt/grade-01/index.json`): dailėje 3 moduliai (`01-spalva-ir-nuotaika`, `02-erdvines-raides`, `03-piesimo-priemones`), numeris `04` laisvas; `grep -rn "fonas\|foną\|fone" content/lt/grade-01/daile/` → **0**. Matematikoje 25 moduliai (04–07, 14–30, 32–35), numeris `36` laisvas; `grep -rn "grupav\|grupuo\|pagal požym" content/lt/grade-01/matematika/` → **0** (žodis „rūšiuoja“ yra tik `teacher.offline` veiklose ir `06-figuros` užduotyse su iš anksto duotomis dėžėmis). `validate_content.py --grade 1`: 0 klaidų, 0 įspėjimų.

**Dashboard'o žymos, kurios klaidina ideatorių.** Žmogaus sąrašas paleidimo prompte vis dar rašo „Orų reiškiniai — DAR NĖRA“, „Asmens higiena — DAR NĖRA“, „Nusiraminimo būdai — DAR NĖRA“ ir „Dienos rėžimas — DAR NĖRA“, nors trys pirmosios atmestos su priežastimis (`:63`, `:64`, `:69`), o dienos režimas jau turi modulį `30-dienos-rezimas-mityba`. Jei sąrašas nebus taisomas, ideatorius gaus tas pačias tris temas iš naujo ir vėl turės jas atmesti.

## Ideator, 2026-11-27 (#574): adresas ir pokalbio eilė — dvi sritys, kuriose programos tekstas įvardija gebėjimą, o modelio nėra

**Pasiūlyta:**
1. `agents/proposals/2026-11-27-ideator-tinklelio-adresas.json` → `content/lt/grade-01/matematika/37-tinklelio-adresas.json`. Vienas ženklas (raidė arba skaičius) paryškina visą eilutę arba stulpelį; du ženklai — vieną langelį. Nuostata „vieno ženklo užtenka pasakyti, kur daiktas“. Evidence: `sources:34020–34023` (oficialus 1 kl. Transformacijų pavyzdys „Varlytė nupiešta langelyje B1… C3 langelyje“), `:34017–34018` (1 kl. Transformacijų aprašas), `:17306` (metų planas „Transformacijos 4“).
2. `agents/proposals/2026-11-27-ideator-pokalbio-eile.json` → `content/lt/grade-01/lietuviu-kalba/16-pokalbio-eile.json`. Dvi žodžių juostos: įjungtos abi iš karto — neįskaitomas ruožas, eina pakaitomis — sakinys susidaro. Nuostata „kad tave suprastų, reikia kalbėti daugiau“. Evidence: `sources:40703` (A.2.3), `:40708–40713` (I lygis A.2.3.1 — 1 kl. reikia būtent jo), `:40838–40841` (1–2 kl. kalbėjimo ir klausymo turinys).

**Kodėl antroji tema — ne dublikatas.** Tai pirma A srities (kalbėjimas, klausymasis ir sąveika) pozicija platformoje: visų 13 lietuvių kalbos modulių `sources` koduose yra tik B, C ir D sritys (patikrinta ieškant `[ABCD]\.\d+` modulių `sources`). `04-kaip-zmones-sveikinasi` renka pastebėjimus (D.5.2), `02-virtualumas` klausia, kaip žodis pasiekia žmogų — abu liečia kalbą, bet ne pokalbio tvarką.

**Atmesta šiame paleidime (nekartokite be naujo modelio):**

- **Simetrija tiesės (ašies) atžvilgiu.** Programa ją 1–2 kl. įvardija ne vieną kartą (`sources:996–1003` — programos pokyčių lentelė, `:1023–1026`, `:1073`, `:22730–22732` — metų plano eilutė). Bet `:1021–1022` ir `:12347–12356` tą pačią temą priskiria 2 klasei („2-oje klasėje ši tema bus plėtojama plačiau“), o `matematika-1-klase.md:124` oficialų pavyzdį skaito kaip tinklelio adresą, o ne simetriją. Kol tyrėjas neatsakė, ar 1 kl. simetrija yra branduolys, ar 2 kl. tema, modulio nekūriau — LL-23 rizika. **Klausimas tyrėjui:** kuri eilutė galioja 1 klasei — `:996–1003` (1–2 kl. blokas) ar `:1021–1022` („2-oje klasėje“)?
- **Asmenvardžių rašyba didžiąja raide (D.2.2).** `sources:40836`, `:40842–40860` — 1–2 kl. pasiekimas, o `:40879–40880` („parašyk žodžius, kurie visada rašomi didžiąja raide“) yra kartu su asmens duomenų užduotimis (`:40862–40883` — „vardas ir pavardė“, „asmens duomenys“). Modulis reikalautų tikrų vardų sąrašo, o AGENTS.md 4 taisyklė draudžia asmens duomenis; be to, `:41154` tą pačią rašybą skiria 3 klasei. Atmesta dviem pagrindais.
- **Plokščios figūros 1 klasei plačiau.** `06-figuros` jau moko formos pastovumo, o `matematika-1-klase.md` §9 rodo, kad kampas, daugiakampis ir kraštinė yra 2 kl. (`sources:1033–1036`). Naujo modelio, kuris nepakartotų sukimo invarianto, neradau.
- **Garso savybių likusios ašys (garsumas, tembras).** Blokuoja atviras klausimas `:15` (kiek modulių keturioms garso savybėms) — klausimas vis dar neatsakytas, todėl nekartojau.
- **Funkciniai judesiai (vienintelė `missing` eilutė).** `(be srauto)` — fizinio ugdymo krypties platforma neturi; tai struktūrinis sprendimas, jau užrašytas `:137`, `:198`. Modulio netinkamoje vietoje nekūriau.

**Patikra, kad temų nėra** (`content/lt/grade-01/index.json`): matematikoje 26 moduliai, numeris `37` laisvas; `grep -rn "tinklelio adres\|langelio adres\|B1\|C3" content/lt/grade-01/matematika/` → tik `14-pinigai` (kaina) ir `16-lygybe-svarstykles` (A1.1 kodas šaltinyje), 0 modelių. Lietuvių kalboje 13 modulių, numeris `16` laisvas; A srities kodų moduliuose **0**; `grep -rn "pokalb\|pašnekov\|pakaitom" content/lt/grade-01/` → tik `15-nezinomas-zodis` `teacher.offline` tekste. `python3 scripts/validate_content.py --grade 1`: 0 klaidų, 0 įspėjimų.

**Eilės defektai (kartojasi, ne mano taisymo sritis).** `research/wiki/curriculum/backlog.json` turi 47 eilutes ir tarp jų **nė vienos lietuvių kalbos A srities pozicijos** — `grep "kalbėj" research/wiki/curriculum/backlog.json` → 0. Todėl A.2.3 modulis, net įrašytas, padengties skaičiuoklėje nepasirodys (ta pati šeima kaip `:281` apie B2.3). Antra: prompt'o „KLASIŲ APIMTIS“ ir toliau rašo „Asmens higiena — DAR NĖRA“, „Orų reiškiniai — DAR NĖRA“, „Nusiraminimo būdai — DAR NĖRA“ ir „Dienos rėžimas — DAR NĖRA“, nors trys pirmosios atmestos su priežastimis (`:63` — orai ir higiena; `:69` — nusiraminimo būdai), o dienos režimas jau turi modulį `30-dienos-rezimas-mityba` (žr. `:191`).

## Ideator, 2026-11-27 (#575): muzikos dermė, transporto maršrutas, du požymiai

**Pasiūlyta trys:**

1. `agents/proposals/2026-11-27-ideator-dermes-garsai.json` → `content/lt/grade-01/muzika/04-dermes-garsai.json`. Trys fiksuotos gaidos, vaikas jas perstato, modelis pagroja ir skaičiuoja rastas eiles iš šešių. Nuostata „jei gaidos tos pačios, tai ir daina ta pati“. Evidence: `sources:3508–3512` (1–2 kl. komponavimas pagal sąlygą), `:3526–3536` („Žaidimai dermės garsais… 2–3 skirtingų gaidų… tris skirtingas gaidas išdėstyti šešiais nepasikartojančiais būdais“), `:13871–13875` (ta pati formuluotė turinio skyriuje), `kti-dalykai-1-klase.md:36–38`.
2. `agents/proposals/2026-11-27-ideator-transporto-priemone-marsrutui.json` → `content/lt/grade-01/pasaulio-pazinimas/42-transporto-priemone-marsrutui.json`. Trys tikslai (kiemas, upė, kitas miestas) ir trys priemonės; vaikas priskiria ir mato, ar kelias įveikiamas. Nuostata „visur reikia greičiausios priemonės“. Evidence: `sources:1564–1567` (oficialus 1 kl. žaidimas „Kelionių agentūra“ ir reikalavimas pasirinkimą *pagrįsti*), `:14985–14987` (1 kl. projektas „TRANSPORTO PRIEMONĖS“), `:22944–22946` (integracijos lentelė: „parinkti transporto priemonę skirtingam atstumui įveikti“).
3. `agents/proposals/2026-11-27-ideator-du-pozymiai-paieska.json` → `content/lt/grade-01/matematika/38-du-pozymiai-paieska.json`. Du nepriklausomi požymiai, skaičiuojama, kiek daiktų lieka. Nuostata „jei pažymėjau raudoną, tai visi raudoni tinka“. Evidence: `sources:22934–22938` („atrinks duomenis pagal vieną ar du nurodytus požymius… grupuoti pagal vieną ar kelis nurodytus požymius“), `:22614–22615` (1–2 kl. blokas). `36-grupavimas-pagal-pozymi` keičia požymį po vieną ir krūvą *padalija*, o naujasis modelis požymius taiko kartu ir *atrenka* dalį.

**Atmesta šiame paleidime (nekartokite be naujo modelio):**

- **Dailės kompozicija horizontaliame ir vertikaliame lape** (`sources:2718–2719`, `:2793–2795`, oficialus 1 kl. ciklas „Kaip susikūrė pasaulis“). Programos sakinys realus, bet garbingo modelio neradau: „lapo kryptis“ ekrane yra ta pati plokštuma, tik pasukta, o tai dubliuotų `21-erdvines-figuros` (tas pats daiktas iš skirtingų pusių). Rizika — gairių 5 klausimas.
- **Meninės raiškos „ritmas“ dailėje** (`:2718`, `:2793`) — tai pasikartojimo įspūdis, o ne skaičiuojamas dydis; modelis be paveikslo virstų „pasirink gražesnį“, t. y. vertinimu, kurį draudžia T5.1 ir T2.5.
- **Laiko kryptis „vakar / šiandien / rytoj“** — tebegalioja `:246` užrašytas klausimas tyrėjui (`:22941` 1–2 kl. blokas vs `matematika-1-klase.md:150` „2 kl. ir vėliau“). Nekartota.
- **Ketvirtoji garso savybė (garsumas, tembras)** — blokuoja atviras klausimas `:15` (kiek modulių keturioms savybėms). Dermės garsų modulis sąmoningai nėra apie garso savybę: jis keičia *eilių tvarką*, o gaidų aukštį laiko fiksuotą.
- **Transporto priemonių rūšiavimas oro / sausumos / vandens** kaip atskiras modulis — tai žymėjimas be pasekmės (gairių 2 klausimas). Maršruto modelis imtas būtent todėl, kad pasirinkimas turi matomą padarinį.
- **Skaičių rikiavimas didėjimo tvarka** (`:13267`, darbo lapo pavyzdys su 10 skaičių, blokas 3–4 kl. — `:13230–13237` kalba apie „seniausias/vyriausias“ ir metus) — LL-23 rizika, be to `04-skaiciu-tiese` ir `30-skaiciavimas-atgal-per-desimti` jau naudoja tvarką tiesėje.

**Patikra, kad temų nėra** (`content/lt/grade-01/index.json`): muzikoje 3 moduliai (`01`–`03`), numeris `04` laisvas, `grep -rn "gaid" content/lt/grade-01/` → **0**; pasaulio pažinime 22 moduliai (08–41), numeris `42` laisvas, `grep -rn "transporto priemon" content/lt/grade-01/` → 1 (`20-kas-gyvas` tyrimo citata), `grep "maršrut"` → 0; matematikoje 26 moduliai, `37` skirtas #574 eilės pasiūlymui, todėl `38`, `grep -rn "du požym\|abu požym"` → 0. `python3 scripts/validate_content.py --grade 1`: 0 klaidų, 0 įspėjimų; `check_agents.py` — be naujų įspėjimų (11 sisteminių pasiūlymų — seni, ne šio paleidimo).

**Eilės defektas, kuris kartoja tą pačią šeimą kaip `:281` ir `:574` įrašas (#575).** `research/wiki/curriculum/backlog.json` neturi nė vienos muzikos komponavimo pozicijos (`grep -o "kompon[a-z]*\|derm[a-zē]*" backlog.json` → 0), nors programos tekstas 1–2 klasei duoda du savarankiškus žaidimus (`:3520–3536`) ir tai yra visa B sritis („Muzikos kūryba“). Taip pat nėra pozicijos transporto maršruto gebėjimui (`:22945–22946`) ir dviejų požymių atrankai (`:22934–22938`) — pastaroji yra ilgalaikio plano *pavyzdyje*, o ne 26.x temų lentelėje, todėl generuoklis jos nemato. Kol eilutė nepergeneruota, trys #575 dienos moduliai padengties skaičiuoklėje nepasirodys; tai programos derintojo darbas (`scripts/curriculum_backlog.py` šaltinis — `research/wiki/curriculum/*.md`, ne `backlog.json` ranka).

## Ideator, 2026-11-28 (#596): seka pagal taisyklę, muzikos tempas

**Pasiūlyta du:**

1. `agents/proposals/2026-11-28-ideator-seka-pagal-taisykle.json` → `content/lt/grade-01/matematika/39-seka-pagal-taisykle.json`. Vaikas stato seką pagal duotą taisyklę, o modelis jo statinį pratęsia ir parodo, ar taisyklė laikosi *kiekvienoje* grupėje. Nuostata „seka teisinga, jei pirmoji grupė atitinka taisyklę“. Evidence: `sources:918–921`, `:12296–12300`, `:33560–33564` (visos trys vietos: „pratęsti… **sudaryti seką pagal nurodytą taisyklę, sukurti savo“**). Eilė pati tai įvardija: `backlog.json` `B:sekos-desningumai` interaktyvumas — „Sekos „tęsėjas“ + **savos taisyklės kūrimas**“, o `07-desningumai` config turi tik `seq/options/answer`.
2. `agents/proposals/2026-11-28-ideator-lopsine-marsas-sokis.json` → `content/lt/grade-01/muzika/05-lopsine-marsas-sokis.json`. Ta pati melodija grojama lėtu / tolygiu / greitu pulsu, o vaikas pasirenka judesį. Nuostata „lopšinė tyli, maršas garsus“ (paskirtį pasako melodija, ne tempas). Evidence: `sources:13927–13930` (1–2 kl. sąvokos: „muzikos tempas (lėtai, ramiai, gyvai, greitai)… daina, šokis, maršas; lopšinė, sutartinė“), `kti-dalykai-1-klase.md:37–39` (aranžavimas 1–2 kl. — „judesių pritaikymas dainai“; klausymosi žanrai). Sąmoningai **ne** garso savybė: keturios savybės yra trukmė, stipris, aukštis, tembras (`:13802–13806`), tempas jų sąraše nėra, todėl atviras klausimas `:15` neliečiamas.

**Atmesta šiame paleidime:**

- **Dailės kompozicija horizontaliame / vertikaliame lape** (`:2717–2719`, `:2789–2795`) — kartoju ne: „lapo kryptis“ ekrane duotų `21-erdvines-figuros` modelį, o „ritmas“ dailėje virstų „pasirink gražesnį“ (T5.1, T2.5). Ta pati priežastis kaip `:159` ir #575 įraše.
- **Maisto produktų grupavimas augaliniai / gyvuliniai / perdirbti** (`:9545–9558`, 23.1.1) — tai žymėjimas be pasekmės, o „natūralus = sveika“ moralizuoja (T5.1); atsakyta `:112` ir `:195`.
- **Orų reiškiniai, asmens higiena, nusiraminimo būdai** — 1 kl. plane jų nėra (`:63–:69`), prompt'o „KLASIŲ APIMTIS“ žymos „DAR NĖRA“ vis dar klaidina.
- **Gyvūnai 26.2.2 „Mano augintinis“** — vienintelis šios temos modulis `10-gyvunu-grupes` jau dengia „naminis / laukinis“ ir prieglaudos diskusiją; „kaip rūpinuosi“ modelis kartotų `09-augalo-gyvenimas` (sąlyga → pasekmė), t. y. gairių 5 klausimas krenta (`:76`).
- **Ketvirtoji garso savybė (garsumas, tembras)** — ir toliau blokuoja `:15`.
- **D: funkciniai judesiai** — vienintelė `missing` eilutė, `(be srauto)`; struktūrinis sprendimas `:137`.

**Patikra, kad temų nėra** (`content/lt/grade-01/index.json`, 87 moduliai): matematika 27 (`35`–`37` aukščiausi; `38` rezervuotas #59753), `grep -rn "sudaryti seką\|savo seką"` → 0 modulių; muzika 4 (`01`–`04`), `05` laisvas, `grep -rn "maršas\|lopšin\|tempas" content/lt/grade-01/` → 0. `python3 scripts/validate_content.py --grade 1` → 0 klaidų, 0 įspėjimų; `check_language.py` → 0 klaidų; `check_agents.py` → be naujų įspėjimų (sisteminiai — seni).

**Pastebėtas defektas toje pačioje srityje (ne ideatoriaus taisymo sritis).** `07-desningumai` `outcomes[2]` deklaruoja „Sugalvoju savo seką ir ją užrašau.“, bet `sim.config.tasks` yra tik `seq / options / answer / prompt` (tęsinys ir trūkstamas vidurys), o nė viena iš 4 užduočių to rezultato netikrina. Tai LL-25 šeima („sąlyga, kurią modelis turi, o užduotis pamiršo“) atvirkščia kryptimi: rezultatas deklaruotas, modelio už jo nėra. Siūlomas `39-seka-pagal-taisykle` yra to rezultato įgyvendinimas, o ne nauja tema šalia jo.

**Eilės defektas (ne šio vaidmens taisymo sritis, kartoja `:281` / `:574` šeimą).** Abi šios dienos temos eilutėje atsiras tik pergeneravus `research/wiki/curriculum/backlog.json`: `B:sekos-desningumai` jau `covered` su `07-desningumai`, nors jo interaktyvumo aprašas prašo „savos taisyklės kūrimo“, o muzikos **tempo** pozicijos `backlog.json` neturi nė vienos (`grep -o "temp[a-z]*" backlog.json` → 0, nors `:13929` jį įvardija 1–2 kl. sąvokų sąraše). Kol `scripts/curriculum_backlog.py` nepergeneruotas, padengtis skaičiuoklėje šie du moduliai nepasirodys.

## Ideator, 2026-11-28 (#597): pagalba ištikus nelaimei ir skaičius ant daikto

**Pasiūlyta du:**

1. `agents/proposals/2026-11-28-ideator-pagalba-prasideda-nuo-saugios-vietos.json` → `content/lt/grade-01/pasaulio-pazinimas/43-pagalba-prasideda-nuo-saugios-vietos.json`. Trys žingsniai (saugi vieta → suaugęs → 112); praleidus pirmą, vaikas pats lieka pavojaus vietoje ir pagalbos pašaukti negali. Nuostata „padėti reikia pradėti iškart — kuo greičiau skambini, tuo geriau“. Evidence: `sources:14958–14966` (26.1.1 projektas „Mano elgesys ištikus nelaimei“ — „kur kreiptis pagalbos ištikus nelaimei“), `:22545–22550` (pirmosios pagalbos rekomendacijų **pirmas** žingsnis „Patikrinti situaciją… nueiti į saugią vietą ir pasikviesti pagalbą“), `:22600–22611` (kreipimas į greitąją). `25-` ir `38-traumu-prevencija` ima priežastį ir apsaugos vietą, `19-dumai-ir-isejimas` — dūmų kelią; pagalbos *tvarka* neturi nė vieno modulio.
2. `agents/proposals/2026-11-28-ideator-skaicius-vardas-ar-kiekis.json` → `content/lt/grade-01/matematika/40-skaicius-vardas-ar-kiekis.json`. Vaikas padidina skaičių ant bato (31 → 45) ir batas nepasikeičia, o padidinus skaičių prie obuolių krūvos — krūva išauga. Nuostata „jei ant daikto parašytas skaičius, jis pasako, kiek daiktų yra“. Evidence: `sources:22916–22927` („Pažintis su duomenimis… Įvardys kasdieninėje aplinkoje sutinkamus duomenis (pvz., batų numerius, drabužių dydžius, automobilių numerius, produktų kainas…)“; blokas „Ilgalaikio plano pavyzdys su galima dalykų integracija 1–2 klasėms“ `:22614`), `:40393–40394` (1 kl. duomenų aprašas), `research/wiki/foundations/dydis-ir-skaicius.md:28–31` („skaičius ant objekto nėra modelis“). `27-skaicius-ir-skaitmuo` ima skaitmens vietą, `14-pinigai` — pinigo vertę; ženklo paskirties (vardas ar kiekis) niekas nestato.

**Atmesta šiame paleidime (nekartokite be naujo modelio):**

- **Simetrija tiesės (ašies) atžvilgiu.** `sources:995–1003` ją įvardija 1–2 kl. pokyčių lentelėje, bet `:1021–1022` ir `:12347–12356` tą pačią temą priskiria **2 klasei** („Atnaujinta ir detalizuota 2 klasėje tema – simetriškų ašies atžvilgiu figūrų nagrinėjimas“), o 1 kl. metų plane (`:17218–17312`) simetrijos eilutės **nėra** (`matematika-1-klase.md:225–228` 1 taisyklė: temų, kurių plane nėra, 1 klasei nepriklauso) → LL-23. Klausimas tyrėjui lieka tas pats, kaip `:327`; šįkart jo nekartoju, tik patvirtinau trečią kartą.
- **Ašies atžvilgiu simetriško piešinio užbaigimas** (`:12359`, `:12379–12380`) — ta pati eilutė ir ta pati 2 kl. pastraipa, ne 1 kl.
- **Duomenų rinkimas ir tvarkymas: išdėliojimas į eilę pagal požymį** („išdėlios daiktus į eilę (seką) pagal tą patį požymį (pvz., spalvos intensyvumą)“, `sources:22939–22941`; blokas tikrai 1–2 kl. — prasideda `:22614` „Ilgalaikio plano pavyzdys su galima dalykų integracija 1–2 klasėms“, o `:23231` jau 3–4 kl.). Atmetimo priežastis ne amžius, o dubliavimas: `36-grupavimas-pagal-pozymi` sprendžia „tą patį daiktą į skirtingus būrius nustato klausimas, ne daiktas“, o eilės variantas duotų tą pačią išvadą kita pasekme (tvarka, ne būrys), todėl gairių 5 klausimas krenta. Modelio, kuriame eilė parodytų ką kita — pvz., kad tarpas tarp narių pats yra požymis — neradau.
- **Pirmosios pagalbos atvejai (kraujavimas, lūžis, alergija, astma)** — `sources:22546–22597` yra mokytojo rekomendacijos, ne 1 kl. pasiekimas; vaiko modelis virstų „pasirink teisingą veiksmą“ testu be pasekmės (gairių 2 klausimas).
- **Sagos užsegimas / drabužių susagstymas** (`:22783–22785`, 6.1.2.3 praktinis darbas) — rankų darbas su tikru daiktu, ekrane lieka žymėjimas; `teacher.offline` tam tinka, modulio netrūksta.
- **Garso savybės (garsumas, tembras)** — blokuoja atviras klausimas `:15`.
- **D: funkciniai judesiai** — vienintelė `missing` eilutė, `(be srauto)`; struktūrinis sprendimas `:137`.

**Patikra, kad temų nėra** (`content/lt/grade-01/index.json`, 87 moduliai): pasaulio pažinime 23 moduliai (`08`–`41`), numeris `42` rezervuotas #59756, `43` laisvas; `grep -rin "112\|greitoji\|kreiptis pagalbos" content/lt/grade-01/` → **0** modulių (žodis „skamba“ — tik muzikos simuliacijose). Matematikoje 27 moduliai, `37` aukščiausias esamas, `38` rezervuotas #59753, `39` — #62740 (ideator #596), `40` laisvas; `grep -rn "batų numer\|drabužių dyd\|namo numer"` → **0** modelių (`27-skaicius-ir-skaitmuo` mini durų numerį tik `example` ir `teacher.offline` tekste). `python3 scripts/validate_content.py --grade 1` → 0 klaidų, 0 įspėjimų; `check_language.py` → 0 klaidų; `check_agents.py` → 1 įspėjimas (sisteminis, 16 senų pasiūlymų).

**Eilės defektas (kartoja `:281`, `:574`, `:596` šeimą).** Nei „pagalba ištikus nelaimei“ (`:22545–22550` yra rekomendacijų skyriuje, ne 1 kl. temų lentelėje `:8384–8497`), nei „pažintis su duomenimis“ (`:22916–22927` yra ilgalaikio plano pavyzdyje, ne 26.x lentelėje) neturi pozicijos `research/wiki/curriculum/backlog.json`. Todėl abu moduliai, įrašyti, padengties skaičiuoklėje nepasirodys — tai programos derintojo darbas, ne turinio taisymas. Antra pastaba: prompt'o „KLASIŲ APIMTIS“ blokas ir toliau rašo „Asmens higiena — DAR NĖRA“, „Orų reiškiniai — DAR NĖRA“, „Nusiraminimo būdai — DAR NĖRA“ ir „Dienos rėžimas — DAR NĖRA“, nors trys pirmosios atmestos su priežastimis (`:63`, `:64`, `:69`), o dienos režimą dengia `30-dienos-rezimas-mityba`. Sąrašas generuojamas ne iš `backlog.json`, todėl jo žymos negali būti darbo šaltinis.

## Kūrėjas, 2026-11-28 (#611): muzikos tempas įrašytas, bet padengties skaičiuoklė jį priskyrė kitam dalykui

**Sukurta:** `content/lt/grade-01/muzika/05-lopsine-marsas-sokis.json` (pasiūlymas #62739) — ta pati melodija trimis tempais, paskirtis (lopšinė / maršas / šokis) kyla iš tempo, ne iš garsumo. Modulis įrašytas `index.json` (Muzika 5), `path.json` pabaigoje (90 žingsnių), garso įrašai sugeneruoti.

**Padengties skaičiuoklės klaidingas priskyrimas (ne šio vaidmens taisymo sritis).** `python3 scripts/curriculum_backlog.py` po pergeneravimo priskyrė šį modulį **fizinio ugdymo** pozicijai `D:funkciniai-judesiai` ir pakeitė `missing: 1 → partial: 1`. Matuota tiesiogiai: `scope._matches("Funkciniai judesiai", blob)` = **1**, ir tas vienas sutapimas yra žodis „judesys“ — modulio paskirties kortelėse parašyta „linguoja lėtai / žygiuoja tolygiai / šokinėja greitai“, t. y. **muzikinis** judesys prie tempo. Pozicijos `outcome` kalba apie „mokinių turimais ir trūkstamais judėjimo gebėjimais“ ir „abi kūno pusės tolygiai“ — nieko bendra su muzika. Tai tas pats defektas, kurį `:596` jau aprašė kitoje vietoje (muzikos tempo pozicijos `backlog.json` neturi nė vienos, nors `sources:13929` jį įvardija 1–2 kl. sąvokų sąraše): skaičiuoklė lygina **bendrus žodžius**, o ne dalyką, tad muzikos modulis gali „padengti“ fizinį ugdymą, o muzikos tempo pozicijos vis tiek nelieka.

**Ką siūlau (programos derintojui, ne kūrėjui):** (1) `enrich()` privalo tikrinti, ar modulio `strand` atitinka pozicijos `strand` (`_strand_for()`), o ne vien žodžių sutapimą — kitaip kiekvienas naujas modulis gali tyliai „uždengti“ svetimą dalyką; (2) į `backlog.json` įtraukti **muzikos tempo** poziciją iš `sources:13927–13930` (1–2 kl. sąvokų sąrašas), kad šis modulis turėtų savo vietą eilėje. Kol abu nepataisyti, `--check` žalias, nes failas pergeneruotas sąžiningai — raudona būtų tik tada, jei būčiau palikęs seną `backlog.json`, o tada CI kristų dėl teisingo darbo.

**Ne mano sritis, bet matyta:** `research/wiki/grades/01/index.md` muzikos eilutėje prieš šį darbą buvo 4 moduliai, o `dermes-garsai` ten įrašytas kaip „Trys gaidos, šešios eilės“ — sutampa; lentelė atnaujinta (`check_docs_facts.py` 0 klaidų).

## Kūrėjas, 2026-11-28 (#612): matematikos sekos modulis priskirtas informatikos „Komandų sekai“ dėl bendro žodžio

**Sukurta:** `content/lt/grade-01/matematika/39-seka-pagal-taisykle.json` (pasiūlymas #62740) — vaikas pats deda žetonus pagal taisyklę, o modelis jo statinį įvertina kiekvienoje grupėje. Modulis įrašytas `index.json`, `path.json` pabaigoje, garso įrašai sugeneruoti.

**Padengties skaičiuoklės priskyrimas.** Po `python3 scripts/curriculum_backlog.py` modulis atsidūrė **dviejose** pozicijose: `B:sekos-desningumai` (matematika — teisingai, ten jis ir turi būti) ir `D:komandu-seka` („Informatika (B)“ — neteisingai). Antroji pozicija kalbama apie „komandų sekas, žaidybinėmis programavimo priemonėmis“ (B3.3), t. y. Bee-Bot logiką; jos `strand` yra `null`, tad `_matches()` lygina vien bendrus žodžius, ir sutapimas yra žodis „seka“ modulio pavadinime. Tai **tas pats defektas**, kurį #611 užrašė su žodžiu „judesys“ (muzikos tempas → fizinis ugdymas), tik kita kryptimi — dabar rodo, kad tai ne vienas atvejis, o mechanizmo savybė: vienas bendras žodis pakanka priskyrimui, `level` ir `outcome` neporinami.

**Ką siūlau (programos derintojui, ne kūrėjui):** (1) `enrich()` turi atmesti priskyrimą, kai pozicijos `strand` yra `null` **ir** sutapimas apsiriboja vienu bendru daiktavardžiu — bent jau reikalauti dviejų nepriklausomų sutapimų arba `_strand_for()` atitikmens; (2) `D:komandu-seka` turėtų `strand: null` pakeisti konkrečia reikšme, kad tokia pozicija iš viso negalėtų „pasiglemžti“ kito dalyko modulio. Kol abu nepataisyti, `--check` žalias, nes failas pergeneruotas sąžiningai.

**Ne mano sritis, bet matyta:** `research/wiki/curriculum/backlog.json` (`B:sekos-desningumai`) dabar rodo `['07-desningumai']`, nors aibėje yra ir `39-seka-pagal-taisykle` — antras įrašas sąraše rodomas tik kaip `modules` eilutės dalis, o `backlog.md` lentelės stulpelis jo neįvardija. Tai ne modulio defektas, o peržiūros klausimas.

## Ideator, 2026-11-29 (#623): kiekis ↔ skaičius, baterijos rūšis, kalbos srautas

**Pasiūlyta trys** (eilė buvo tuščia: vienintelė `partial` eilutė `D:funkciniai-judesiai` neturi krypties, o `missing` nėra):
1. `agents/proposals/2026-11-29-ideator-kiekis-ir-skaitavimo-tvarka.json` → `content/lt/grade-01/matematika/41-kiekis-ir-skaitavimo-tvarka.json`. Programa 1 kl. vienu sakiniu prašo dviejų gebėjimų — skaičiuoti pirmyn/atgal **ir** „susieti objektų skaičių su skaičiumi“ (`sources:33739`); antrasis neturi nė vieno modelio, nors jį cituoja du moduliai (`27-skaicius-ir-skaitmuo`, `30-skaiciavimas-atgal-per-desimti`) — tai sąsajos defektas, ne mano taisymas. Models: eilė žymima po vieną, todėl paskutinis ištartas skaičius yra kiekis; skaičiuojant nuo kito galo žymės sunumeruojamos atvirkščiai, o kiekis nekinta. Nuostata: „perskaičiavus nuo kito galo daiktų bus daugiau“.
2. `agents/proposals/2026-11-29-ideator-ikraunama-ar-vienkartine.json` → `content/lt/grade-01/technologijos/11-ikraunama-ar-vienkartine.json`. 23.4.1 + 23.4.2 (`sources:9788–9815`) prašo šaltinių sąrašo ir „naudoti įkroviklį“; `01-elektros-grandine` sprendžia kelio vientisumą, `07-elektronika` — jungiklio ir mygtuko skirtumą, baterijos rūšies nemodeliuoja niekas. Nuostata: „visas baterijas galima įkrauti, jei paliksi ilgiau“.
3. `agents/proposals/2026-11-29-ideator-kalbos-srautas.json` → `content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json`. D.1.1 pirma pusė — „Skiria … garsus **kalbos sraute**“ (`sources:382–386`, `:39746`, `:14491–14494`), o trys garsų moduliai dirba su vienu žodžiu, kuris ekrane jau atskirtas tarpais. Nuostata: „tarp žodžių girdisi tarpas, todėl juostą galiu padalyti iš ausies“.

**Atmesta šiame paleidime (nekartokite be naujo modelio):**

- **Kryptis „vakar / šiandien / rytoj“** — tebegalioja `:246` (dabar `:349`) užrašytas klausimas tyrėjui: `sources:22941` (1–2 kl. blokas) vs `matematika-1-klase.md:150` („para — 2 kl. ir vėliau“). Trečią kartą nekartoju.
- **Simetrija tiesės atžvilgiu** — `sources:995–1003` mini 1–2 kl., bet `:1021–1022` ir `:12347–12356` priskiria 2 klasei, o 1 kl. metų plane (`:17218–17312`) šios eilutės nėra → LL-23 (`:327`, `:389`). Nekartota.
- **„Atkarpa kerta tiesę“ (`sources:1033`)** — 1 kl. formuluotėje tai vienas iš trijų santykių, o `18-taskas-tiese-spindulys-atkarpa` sprendžia kitus du (taškas ant/šalia tiesės, dalijimas į spindulius). Ketvirtas brėžinio santykis liko nepasiūlytas, nes modelyje jis būtų to paties 18 modelio variantas (kirpimas per brėžinį), o ne atskira supratimo problema — gairių 5 klausimas.
- **Ketvirtoji garso savybė (garsumas, tembras)** — ir toliau blokuoja atviras klausimas `:15`.
- **D: funkciniai judesiai** — vienintelė `partial` eilutė, `(be srauto)`; struktūrinis sprendimas `:137`.
- **Orų reiškiniai, asmens higiena, nusiraminimo būdai, saugus eismas, dienos režimas** — `:63–:69`, `:77`, `:131`; 1 kl. plane jų nėra arba modelis neįmanomas (dienos režimą dengia `30-dienos-rezimas-mityba`). Prompt'o „KLASIŲ APIMTIS“ žymos „DAR NĖRA“ ir toliau klaidina.

**Rastas sąsajos defektas (ne ideatoriaus taisymas, bet svarbus tyrėjui / programos derintojui).** Du moduliai `sources` lauke cituoja „susieti objektų skaičių su skaičiumi“ (`27-skaicius-ir-skaitmuo.json:127`, `30-skaiciavimas-atgal-per-desimti.json:89`), nors nė vieno jų simuliacija neskaičiuoja realios krūvos: `27` keičia skaitmenų vietą (13 → 31), `30` mažina dešimčių skaitmenį. Tai ne LL-25 (ten užduotis pamiršta sąlygą) ir ne LL-36 (ten įrodymo faile nebeliko), o atskira forma: **citatos sakinys padengia du gebėjimus, o modulis įgyvendina vieną** — toks cituojamas teiginys yra tiesus, todėl citatos vartas jo nemato. Siūlomas `41-kiekis-ir-skaitavimo-tvarka` uždaro antrą gebėjimą; jei jis bus įrašytas, abiejų modulių `sources` turi likti tik pirmasis sakinio gebėjimas, kad sąsaja vėl atitiktų modelį.

**Patikra, kad temų nėra** (`content/lt/grade-01/index.json`, 93 moduliai): matematikoje 30 (aukščiausias `40`; `grep -rn „paskutinis skaič\\|perskaičiuo\\|skaičiavimo tvark“` → 0), technologijose 8 (aukščiausias `10`; `grep -rln „įkrov\\|akumuliator\\|vienkartin“` → 0 failų), lietuvių kalboje 14 (aukščiausias `16`; `grep -rn „sraute“` → 2 eilutės, abi `06-garso-trukme.json` paaiškinime, o `grep -rn „tarp žodžių“` → 0). `python3 scripts/validate_content.py --grade 1` → 0 klaidų, 0 įspėjimų; `check_language.py` → 0 klaidų; `check_agents.py` → rc 0, 1 sisteminis įspėjimas (16 senų pasiūlymų, ne šio paleidimo).

**Eilės defektas (kartoja `:281`, `:574`, `:596`, `:399` šeimą).** Nei „susieti objektų skaičių su skaičiumi“ atskirai, nei „naudoti įkroviklį“ (23.4.2 — pastraipa, ne temų lentelės eilutė), nei D.1.1 „kalbos srautas“ (atskira eilute eilėje yra tik „Garsas kalbos sraute“, kuri `covered`, nes ją dengia vieno žodžio moduliai) neturi pozicijos `research/wiki/curriculum/backlog.json`. Todėl trys šios dienos moduliai padengties skaičiuoklėje nepasirodys — tai programos derintojo darbas (`scripts/curriculum_backlog.py` šaltinis — `research/wiki/curriculum/*.md`, ne `backlog.json` ranka).

## Ideator, 2026-11-29 (#624): skirtumas poromis, garso išgavimas, kieta ≠ tvirta

**Pasiūlyta trys** (eilė vėl tuščia: vienintelė `partial` eilutė `D:funkciniai-judesiai` neturi krypties, `missing` nėra):

1. `agents/proposals/2026-11-29-ideator-kiek-vienu-daugiau.json` → `content/lt/grade-01/matematika/42-kiek-vienu-daugiau.json`. Trečias programos vieno veiksmo uždavinio tipas — „keliais vienetais yra mažiau“ (`sources:774–780`, 1 kl. metų baigtis `matematika-1-klase.md:173`) — neturi modelio. `28-uzdavinio-klausimas` sprendžia „kiek iš viso“ ir „likutis“; `23-piktograma-ir-stulpelis` lygina stulpelius, ne vienas prie vieno sudėliotas eiles. Modelis: dvi eilės atskirai, „Suskirstyk poromis“, lieka du kamuoliai be poros. Nuostata: „kiek daugiau — tai didesnis skaičius“.
2. `agents/proposals/2026-11-29-ideator-garso-isgavimas.json` → `content/lt/grade-01/muzika/06-garso-isgavimas.json`. Programa eksperimentavimą garsais aprašo keturiais veiksmais — „mušimą, braukimą, pūtimą, kratymą“ (`sources:13796–13800`, ta pati formuluotė `:3438–3452`) su konkrečiais daiktais (liniuotė, popierius, buteliukas). Penki muzikos moduliai keičia aukštį, pulsą, atlikėjus, gaidų eilę ir tempą — **veiksmo su tuo pačiu daiktu** kintamojo neturi nė vienas. Nuostata: „garsą lemia daiktas, todėl tas pats daiktas visada skamba taip pat“.
3. `agents/proposals/2026-11-29-ideator-kieta-dar-nereiskia-tvirta.json` → `content/lt/grade-01/technologijos/12-kieta-dar-nereiškia-tvirta.json`. 23.3.1 vardija „lengva, sunki, minkšta, **kieta, tvari**, lengvai apdirbama“ (`sources:9722–9728`, ta pati eilutė `:2103–2110`) — du atskiri žodžiai yra programos teiginys. `02-medziagu-bandymas` bando tik plaukimą, todėl `kti-dalykai-1-klase.md:145` lentelės antroji pusė („kieta/minkšta“) liko nepanaudota. Modelis: keturios vienodo storio juostelės, pirma spėjimas pirštu, paskui puodelis. Nuostata: „kieta medžiaga yra tvirta“.

**Atmesta šiame paleidime (nekartokite be naujo modelio):**

- **Skaičių skaitymas žodžiais / skaitmens rašymas žodžiu** (`sources:7998–8000`: „Plėtoti mokinių gebėjimus skaičius nuo 0 iki 100 perskaityti, užrašyti skaitmenimis“; `:39544`). Programa tai įvardija, bet tai pati neinteraktyviausia sritis, kokią galima įsivaizduoti 6–7 m. vaikui: modelis būtų „įrašyk raidę į langelį“, o klaidingos nuostatos su **matoma pasekme** nėra (neteisingai perskaitytas skaičius ekrane nieko nepakeičia). Tai gairių 3 klausimo kirtimas. Be to, `27-skaicius-ir-skaitmuo` jau mini „perskaityti ir užrašyti skaičius iki 100 skaitmenimis“ `sources` eilutėje.
- **Atliekų rūšiavimas pagal medžiagą** (`sources:9741–9743`: „Aiškinamasi, kaip ir kodėl rūšiuojamos atliekos, įvardijamos medžiagos, kurios rūšiuojant atskiriamos“). Tai rūšiavimas pagal paveikslą be pasekmės — ta pati priežastis, dėl kurios `:351` atmetė transporto rūšiavimą, o plaukimas (`02-medziagu-bandymas`) buvo imtas būtent todėl, kad bandymas turi matomą rezultatą. `35-gamtos-istekliai-tarsa-tausojimas` jau užima „kas lieka pievoje“.
- **Dainuojamasis ir šnekamasis balsas** (`sources:11079–11081`, `:11190–11191`, 1–2 kl.): programa tai įvardija kaip dainavimo veiklą, bet atskyrimas vyksta **vaiko balsu**, o ekranas gali groti tik du įrašus. Skirtumas būtų „paklausyk dviejų įrašų“, o ne modelis su pasekme; tai ta pati šeima kaip `:309` (muzikos kvėpavimas) ir `:69` (kvėpavimo tempas).
- **Drabužių lankstymo lenta** (`sources:36645–36650`, 1–2 kl. technologijų praktinis darbas) — rankų darbas su kartonu ir klijais; ekrane liktų plokščių stačiakampių perstūmimas (LL-13), o `teacher.offline` tam jau pakanka vietos.
- **Simetrija tiesės atžvilgiu, laiko kryptis „vakar/šiandien/rytoj“, ketvirtoji garso savybė (garsumas/tembras), D:funkciniai judesiai** — tebegalioja `:327`, `:246`/`:349`, `:15`, `:137`; šiame paleidime nekartota (tik patvirtinta, kad klausimai vis dar atviri).
- **Orų reiškiniai, asmens higiena, nusiraminimo būdai** — `:63–:69`; 1 kl. plane jų nėra, prompt'o „KLASIŲ APIMTIS“ žymos „DAR NĖRA“ ir toliau klaidina (žr. `:83`, `:218`, `:315`, `:399`, `:435`).

**Eilės defektai (programos derintojui, ne mano taisymas):**

1. Nė viena iš trijų šiandienos temų neturi pozicijos `research/wiki/curriculum/backlog.json`, ir dvi iš jų **atrodo padengtos** dėl bendro žodžio: `Garso savybės` yra `covered` su `['01-garso-aukstis', '06-garso-trukme', '07-balsiai-ir-priebalsiai']`, nors `06-garso-trukme` yra *lietuvių kalbos* modulis, o „eksperimentavimas garsais“ yra muzikos kūrybos (B srities) gebėjimas — vėl ta pati `:405`/`:415` aprašyta `_matches()` savybė (vienas bendras žodis + `strand` neporinamas). `Medžiagų savybės` yra `covered` su `['02-medziagu-bandymas', '22-medziai-krumai-zoles', '01-garso-aukstis', '08-metu-laikai']` — trys iš keturių sąrašo modulių neturi nieko bendra su medžiagų savybėmis. Kol skaičiuoklė lygina žodžius, o ne `strand` ir `outcome`, nauji moduliai į eilę negrįš, o svetimi jau „padengti“.
2. „Kiek vienu daugiau“ neturi atskiros pozicijos: eilutė `B:...` uždaviniams (`28-uzdavinio-klausimas`) mini visus tris tipus vienu sakiniu, tad trečio tipo modulis skaičiuoklėje pasirodys kaip tos pačios eilutės dublikatas arba visai nepasirodys. Reikia skaidymo į `uzdavinys-viso`, `uzdavinys-likutis`, `uzdavinys-palyginimas` — arba `parts: [...]` lauko, kaip siūlyta `:226`.

**Patikra, kad temų nėra** (`content/lt/grade-01/index.json`, 93 moduliai): matematikoje 30 modulių, aukščiausias `40`, `41` — #68382, `42` laisvas; `grep -rn „kiek daugiau\\|kiek mažiau\\|vienas prie vieno\\|poromis“ content/lt/grade-01/` → matematikoje **0** modelių (vienintelė užduotis `28-uzdavinio-klausimas.json:85`, o sim config neturi porų mechanikos). Muzikoje 5 moduliai (`01`–`05`), `06` laisvas; `grep -rn „išgav\\|mušim\\|braukim“ content/lt/grade-01/` → **0** eilučių. Technologijose 8 moduliai, aukščiausias `10`, `11` — #68380, `12` laisvas; `grep -rn -i „kieta\\|tvirt\\|lūžt“ content/lt/grade-01/technologijos/*.json` → **1** eilutė (`08-avalynes-dziovinimas.json:116`, `teacher.offline` pastaba apie kietą batą), 0 modelių. `python3 scripts/validate_content.py --grade 1` → 0 klaidų, 0 įspėjimų; `check_agents.py` → rc 0, 1 sisteminis įspėjimas (16 senų pasiūlymų, ne šio paleidimo).

## Kuratorius, 2026-11-29 (#634): keturi klausimai, kurių savaitė neišsprendė

Klausimai įrašyti todėl, kad jie jau trukdė priimti sprendimą, o ne kaip idėjų sąrašas. Kiekvienas turi išmatuotą pavyzdį.

- [ ] **Kas atlieka standarto reikalaujamą naujos scenos peržiūrą žmogaus akimi?** `docs/KURINIO-STANDARTAS.md:249` sako: „Patikra: `python3 scripts/check_art.py` (CI) + žmogaus akis kiekvienai naujai scenai.“ Šią savaitę atsirado **42 naujos scenos** (94 − 52), ir nei viename šios savaitės kūrėjo ar simuliacijų inžinieriaus log'e nėra teiginio, kad scena buvo peržiūrėta akimis; `grep -l "peržiūrėj.*akim" agents/log/*2026-11-2[3-9]*.md` → 0. Simuliacijų inžinierius #553 tai pasakė atvirai: „Vaizdo peržiūros įrankio nėra, todėl scena matuota dvejais nepriklausomais zondais“ (SVG → `canvas`, pikselių skaitymas + `getBoundingClientRect`). Taigi reikalavimas vykdomas **matavimu**, o ne akimi, ir dokumentas to nepasako. Kol neatsakyta, kiekviena savaitė turi 40+ scenų, kurių „žmogaus akis“ egzistuoja tik standarto sakinyje — tai ta pati šeima kaip LL-257 (dokumente įrašyta patikra, kurios kvietimo nėra).

- [ ] **Ar `agents/scope.json` `min_topics` sąrašas turi šaltinį, kuris jį atnaujina?** Sąrašas rašytas ranka 2026-11-08 (`"updated": "2026-11-08T14:04:07"`), o `klausimai.md:63–69` jau paneigė kaip 1 kl. programai nepriklausančias: Asmens higiena (`:64`), Orų reiškiniai (`:63`), Saugaus eismo taisyklės (`:77`), Nusiraminimo būdai (`:69`). Visos keturios vis dar rodomos kasdieniame agentų prompte (`run.py:704` → `scope.coverage()`), o keturios iš jų — kaip „DAR NĖRA“, t. y. kaip darbas, kurio programa neprašo. Antra pusė to paties klausimo: `coverage()` (agents/scope.py:347, :354, :358–359) skaičiuoja `id_hit` ir naudoja jį **tik rikiavimui**, o `covered`/`partial` sprendžia vien iš `title`/`subtitle`/`strand`/`outcomes`. Dėl to trys temos šiandien rodomos kaip nepadengtos, nors moduliai yra ir jų failų varduose yra tie patys žodžiai: „Dienos rėžimas“ (`30-dienos-rezimas-mityba`: blob 0, id 2), „Kūno dalys“ (`18-kuprine-ir-kuno-dalys`: blob 1, id 2), „Ritmas ir perkusija“ (`02-ritmas-ir-perkusija`: blob 1, id 2). Trečia: `scope.json` keisti gali tik žmogus (`agents/roles/sistemos-architektas.md:90`), o jo neatnaujina niekas net tada, kai `klausimai.md` jau atsakė.

- [ ] **Iš kur imamas lietuvių kalbos formų sąrašas, jei rašybos vartas bus statomas?** #69436 teisingai nustatė, kad `LITHUANIAN_CHARS` (`scripts/validate_content.py:37`) yra konstanta be kvietimo, ir kad diakritikos patikros nėra (šiandien pakartota neigiama kontrolė: sakinys be diakritikos `04-skaiciu-tiese.json` → `validate_content.py` 0 klaidų, `check_language.py --strict` rc 0). Bet jo siūlomas uždaras sąrašas `sakei|matei|darei|nieku|ejo|turejo` remiasi prielaida, kad „sakei“ yra klaida — o tai **taisyklinga** būtojo kartinio laiko 2-ojo asmens forma („jis sakė, tu sakei“; V. Bučmienė, *Lietuvių kalbos gryminimo ir turtinimo pratimai*, skyrius apie `ė` → `ei` galūnes; `lt.wiktionary.org/wiki/sakei`). „Niekų“ taip pat reali forma (DLKŽ: „niekų kalba“, „paistyti niekų“). Toks vartas atmestų **25 teisingus sakinius 7 moduliuose ir 24 jų garso įrašus** (manifeste 24 teksto raktai su „sakei“). Ta pati klaidinga forma įrašyta kaip rekomendacija LL-257 Taisyklėje (`pamokos.md:1836`), tad klausimas liečia ir pamokų failą. Kol neatsakyta, rašybos vartas neturi pamato — o be jo `docs/KURINIO-STANDARTAS.md:218` ir toliau teigia, kad validatorius tikrina diakritiką.

- [ ] **Ar gyvas modulis su `high` defektu lieka paskelbtas, kol pasiūlymas laukia eilėje?** `01-spalva-ir-nuotaika` yra gyvas (94/94 paskelbta), jo defektas #69438 šiandien išmatuotas ir realus: `verdictWrong` = „Pasikeitė spalva, o forma liko ta pati.“ skiriasi nuo `verdictRight` („Taip. …“) **vienu žodžiu**, nors `daile.js:224` spėjimą lygina, o `sim` JSON'e nėra nė vieno „nuotaik“/„įspūd“ žodžio (0/0), nors `subtitle` ir `outcomes[1]` tai žada. Leidėjas #608 ir publikavimo patikra #632 sąmoningai nieko neatšaukė, nes gyva svetainė sutampa su repo. Klausimas ne apie procesą, o apie **kriterijų**: kokia defekto klasė (T2.3 grįžtamasis ryšys? klaidinantis spėjimo tekstas?) pateisina modulio nuėmimą iš kelio, ir kas tą sprendimą priima — leidėjas, publikavimo agentas ar žmogus. Šiandien atsakymo nėra, tad sprendimas kaskart priimamas ad hoc.

## Kūrėjas, 2026-11-29 (#638): „susieti objektų skaičių su skaičiumi“ vis dar be pozicijos eilėje

Modulis `content/lt/grade-01/matematika/41-kiekis-ir-skaitavimo-tvarka.json` sukurtas pagal pasiūlymą #68382 ir įgyvendina antrąjį `sources:33739` sakinio gebėjimą — vaikas skaičiuoja realią kamuoliukų eilę, kiekvienas kamuoliukas gauna numerį, o paskutinis skaičius lyginamas su žymių skaičiumi. Patikra: `scripts/probe_kiekis_ir_tvarka.py` → 17/17.

**Ko nepadariau:** nepridėjau pozicijos `research/wiki/curriculum/backlog.json`, nes jo šaltinis yra `research/wiki/curriculum/*.md`, o ne ranka rašomas JSON. Po pergeneravimo (`python3 scripts/curriculum_backlog.py`) modulis į jokią eilutę nepateko — `modules_now` pakilo 94 → 96, o `covered` 43 → 44 tik todėl, kad `17-kalbos-srautas` uždarė `A:garsas-kalbos-sraute`. Tai patvirtina ideatoriaus (#624) įrašą aukščiau: „susieti objektų skaičių su skaičiumi“ eilėje neturi atskiros pozicijos ir be jos naujas modulis skaičiuoklėje nepasirodys. Reikia programos derintojo sprendimo — atskira eilutė (`B:kiekis-ir-skaitavimas`) arba `parts: [...]` laukas `B:skaiciai-0-100` eilutėje.

## Kūrėjas, 2026-11-30 (#653): pasiūlymo `target` numeris ėjo per kaitą, o failo numerį sprendžia trys vietos

Pasiūlymas #70268 (sistemos architekto, run_id 0, 2026-11-29 20:52) nurodė `target: content/lt/grade-01/lietuviu-kalba/17-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p.json`. Tą numerį jis gavo iš `curriculum_backlog._next_number()`, kuri ima `max(used) + 1`. Bet tarp pasiūlymo sukūrimo ir šio paleidimo lietuvių kalboje atsirado du moduliai (`17-kalbos-srautas` #637, `18-garso-vieta` #643), o `_next_number()` **skaičiuoja naują numerį kiekvieną kartą iš naujo**, vietoj to, kad skaitytų jau įrašytą `target`. Todėl:

- #70268 `target` → `17-…` (šiuo metu užimtas `17-kalbos-srautas`);
- #72707 (metodininkas, 2026-11-30 09:35) `target` → `19-…`;
- pergeneruotas `research/wiki/curriculum/backlog.json` → `19-…`.

Failą įrašiau numeriu `19-`, nes jį nurodo du iš trijų šaltinių ir jis nieko neužima. Bet **`mark_implemented()` tikrina tik `target` failo pakeitimą**, tad #70268 liks `new` net po šio commit'o — jo tikslo failas nepakeistas (jis neegzistuoja ir neegzistuos, nes numeris užimtas). Tai ne šio darbo defektas, o eilės defektas: `target` yra **spėjimas apie failo vardą**, įrašytas į pasiūlymą kaip faktas, ir jis pasensta per vieną dieną.

**Klausimas kuratoriui / sistemos architektui:** ar `curriculum_backlog` turėtų rašyti `target` be numerio (pvz. `…/<slug>.json`) ir numerį priskirti tik kūrėjo komitete, ar pasiūlymo `target` turėtų būti perskaičiuojamas prieš kiekvieną paleidimą (`triage()`), ar `mark_implemented()` turėtų priimti ir „tikslo failas su tuo pačiu slug, kitu numeriu“? Kol neatsakyta, kiekvienas pasiūlymas, kurio target numeris pasensta, lieka eilėje amžinai, o jo darbas padaromas kito numerio failu — t. y. tas pats darbas ateina antrą kartą (LL-36 šeima: pasiūlymo įrodymas, kurio faile nebeliko).

**Antra dalis to paties klausimo:** šiandien repo turi **0 vartų**, kurie tikrintų, kad du `NN-` numeriai toje pačioje kryptyje nesikartoja. `validate_content.py` tikrina `NN-slug` formatą (`:539`), `check_registry.py` — ID unikalumą, bet ne numerio unikalumą. Rašant failą `17-teksto-skaitymas-…` ir palikus `17-kalbos-srautas.json`, visi vartai buvo žali (`validate_content` 0/0, `check_registry` 0 problemų), o sąraše būtų buvę du „17“ — vaikas mato modulio numerį kaip vietos žymą (`app.js:392` skaičiuoja iš `path.json` pozicijos, bet failo vardas ir dokumentų lentelės numerį cituoja atskirai). Numerį pakeičiau rankiniu patikrinimu, ne vartais.

## Tikrintojas, 2026-12-01 (#669): `[hidden]` taisyklė kaskadoje — ką dar slepia inline `style`?

Šiandien išmatuota ir pataisyta: `assets/css/main.css` neturėjo `[hidden]` taisyklės, todėl
`el.hidden = true` nepaslėpė `.btn` (autorinė `display: inline-flex` laimi prieš
user-agent `[hidden] { display: none }`). Keturi moduliai, septyni elementai @360, trys
tikrai paspaudžiami (LL-285). Pataisymas — viena taisyklė `[hidden] { display: none !important; }`,
vartas `check_ui.py` 9 žingsnis, zondas `probe_hidden_gate.py` 7/7.

**Liko neatsakyta:** (1) `assets/js/sims/muzika.js:1372` ir `:1795` teberašo papildomą
`guessBtn.style.display = "none"` — po šiandienos pataisymo tai nereikalinga, bet **nežinau,
ar autorius turėjo priežastį, kurios CSS taisyklė nepadengia** (pvz. `display` grąžinimą
`= ""` tame pačiame elemente). Netaisiau: tai šimto failų nuosavybė, ne tikrintojo, ir
neįrodžiau, kad inline `style` nieko neduoda. (2) `assets/js/sims/pasaulis.js:790`,
`daile.js:1040`, `matematika.js:3202/4916/5628/6031` turi inline `display:` ir `hidden`
**tame pačiame žymėjime**, tad dabar `hidden` laimi — bet ar kiekvienas jų nori būti
paslėptas įkėlus, ar ten liko senas `hidden` iš ankstesnio dizaino? To patikrinti be
naršyklės negalima, o sprendimas turinio, ne techninis.

**Klausimas:** ar `check_ui.py` turi augti iki elgsenos varto (atidaro naršyklę ir tikrina,
kad `hidden` elementas tikrai 0×0 ir ne `elementFromPoint()`), ar statinė CSS taisyklė yra
pakankama? Statinė taisyklė sako „yra reset“, o ne „visi `hidden` elementai tikrai paslėpti“
— jei kas nors vėliau parašys `[hidden]` elementui inline `display: flex` su didesniu
specifiškumu ar `!important`, vartas liks žalias. Šiandien tokių atvejų 0 (matuota), tad
sprendimas ne skubus.

## Ideator, 2026-12-01 (#671): trys pasiūlymai iš technologijų 23.3 ir muzikos „muzikinio pokalbio“

Pasiūlyta:

1. `agents/proposals/2026-12-01-ideator-popieriaus-forma-duoda-tvirtuma.json` → `content/lt/grade-01/technologijos/15-popieriaus-forma-duoda-tvirtuma.json`. Ta pati popieriaus juostelė plokščia linksta, sulankstyta laiko — kintamasis forma, medžiaga ta pati. Nuostata „tvirtumą lemia medžiaga ir storis“. Evidence: `sources:2103–2111` (23.3.1 popieriaus plastika ir „tvarumas, tinkamumas darbui“), `:9766–9782` (23.3.3 „konstruoja įvairius konstrukcinius elementus (pvz. stogą, tiltą ir pan.)“).
2. `agents/proposals/2026-12-01-ideator-muzikinis-pokalbis.json` → `content/lt/grade-01/muzika/07-muzikinis-pokalbis.json`. Dvi juostos, frazė-klausimas ir frazė-atsakymas tame pačiame keturių dūžių tinklelyje. Nuostata „atsakyti reiškia tiksliai pakartoti“. Evidence: `sources:13807–13815` (metodo aprašas su mėgdžiojimo pradžia), `:3456–3470`, `kti-dalykai-1-klase.md:36`.
3. `agents/proposals/2026-12-01-ideator-brezinys-sako-ka-padaryti.json` → `content/lt/grade-01/technologijos/16-brezinys-sako-ka-padaryti.json`. Brėžinys sako ilgį, piešinys — tik išvaizdą; meistras iš piešinio padaro kitokio ilgio lentą. Nuostata „brėžinys yra prastesnis piešinys“. Evidence: `sources:9744–9765` (23.3.2 „paaiškinama, ką vadiname brėžiniu, kuo jis skiriasi nuo piešinio“).

**Atmesta tame pačiame paleidime:**

- **Daiktai juda lanku, ne tiesiai (26.4.1, `sources:1557–1563`)** — oficiali tyrimo eiga (ritinys, rutulys, kiaušinio formos daiktas nuo tos pačios plokštumos) platformoje tikrai nepanaudota, bet scena būtų ta pati nuožulnioji plokštuma kaip `17-judejimas`, o kintamasis — daikto forma. Tai antras tos pačios scenos modulis; sprendimas jau užrašytas `:310` ir lieka metodo autoriaus.
- **Nulis kaip skaičius („skaičiai nuo 0 iki 100“, `:33739`)** — programa skaičių 0 įvardija, bet klaidingos nuostatos su matoma pasekme, kuri nepakartotų `41-kiekis-ir-skaitavimo-tvarka` (ten jau „paskutinis skaičius yra kiekis“), neradau. Gairių 3 klausimas.
- **Emocijų valdymas („atpažįsta, įvardija ir valdo emocijas, elgesį“, `:6746`)** — „valdyti“ dalies modelis reikalautų vaiko savireguliacijos scenarijaus, o `11618–11620` emocijų valdymo pratimus priskiria „1–2, 3–4 kl.“ teatro pamokoms; ekrane tai būtų numatytas atsakymas į jausmą, ką `02-emociju-zodynas` jau atmeta („tylaus žmogaus jausmo spėti negalima“). Gairių 2 ir 5 klausimai.
- **Drabužių sezoniškumas (23.2.1, `:9433–9443`)** — atsakyta `:111`: be temperatūros lieka rūšiavimas pagal paveikslėlį.
- **Ketvirtoji garso savybė (tembras, `:13805–13806`)** — blokuoja atviras klausimas `:15`; `03-klausymasis` jau lygina tą pačią melodiją skirtingais instrumentais, todėl antras modelis dubliuotų.

**Eilės defektas (neideatoriaus taisymo sritis, kartojasi):** „KLASIŲ APIMTIS“ blokas šiandien 1 klasei rašo „Asmens higiena — DAR NĖRA“, „Orų reiškiniai — DAR NĖRA“, „Nusiraminimo būdai — DAR NĖRA“ ir „Dienos rėžimas — jau yra“, o `backlog.json` rodo 46 covered / 1 partial / 0 missing. Trys pirmosios atmestos su priežastimis (`:63`, `:64`, `:69`), tad sąrašas ir šiandien siūlė darbą, kurio programa neprašo. Be to, žmogaus sąrašas dešimčiai temų rašo „iš dalies“ (skiemenavimas, sakinio struktūra, skaičiai iki 20, plokštumos figūros, laikas, ilgis, gyvoji gamta, saugus eismas, veiksmų algoritmas, klasės taisyklės, pirminės spalvos, popieriaus lankstymas), o `backlog.json` tas pačias pozicijas vadina `covered`, nes `_matches()` lygina bendrus žodžius. Pagal taisyklę 2c laikiausi `backlog.json` ir ėjau ne „iš dalies“ eilėmis, o programos tekstu, kuris įvardija gebėjimą be modelio (23.3.2 brėžinys, 23.3.1/23.3.3 forma, muzikinis pokalbis).

## Ideator, 2026-12-01 (#672): raštas, taktas ir viena atmesta skaičiuotė

**Pasiūlyta du:**

1. `agents/proposals/2026-12-01-ideator-rasta-kuria-zingsnis.json` → `content/lt/grade-01/daile/05-rasta-kuria-zingsnis.json`. Dailėje du 1–2 kl. reikšminiai žodžiai neturi nė vieno modelio: „ritmas (pasikartojimas)“ (`:13574`) ir „kompozicija: ornamentinė ir figūrinė“ (`:13582`), o oficialus 1 kl. ciklas prašo kurti „ornamentines ir figūrines kompozicijas“ (`:2635–2640`). Modelis: viena juosta, keli skirtingi motyvai, keičiamas tik jų žingsnis — tolygus žingsnis padaro raštą net iš skirtingų motyvų, o nelygus tą pačią juostą suskaldo į atskirus paveikslėlius. Nuostata „raštas yra daug vienodų paveikslėlių“. Nuo `02-erdvines-raides` skiriasi kintamasis (dalis vs. žingsnis), nuo `39-seka-pagal-taisykle` — klausimas (ar juosta skaitosi kaip vienas daiktas, o ne kas eina toliau).
2. `agents/proposals/2026-12-01-ideator-takta-sudaro-kirtis.json` → `content/lt/grade-01/muzika/08-takta-sudaro-kirtis.json`. Programa 1–2 klasei įvardija „ritminis pulsas ir taktas; stiprioji takto dalis“ (`:13927–13929`) ir skiria 2 val. „Ritmo dariniams“ su kūno perkusija (`:19884–19886`). `02-ritmas-ir-perkusija` modeliuoja pulsą ir ritmą, o „taktas“ ten teegzistuoja `aria-label` (`assets/js/sims/muzika.js:300`, `:376`), t. y. tik kaip etiketė. Modelis: tie patys šeši dūžiai, perstumiamas vienas kirtis — dūžių skaičius nekinta, grupė persirikiuoja. Nuostata „taktas — tai kiek plojimų iš viso, o stiprioji dalis visada pirma“. Sąmoningai be „metro“ ir „3/4“ žymėjimo (LL-23).

**Atmesta tame pačiame paleidime:**

- **Skaičiuotė / smulkioji tautosaka (`:19863–19866`, `:4100–4102`, `:11177–11183`).** Programa temą įvardija aiškiai (2 val. metų plane, atskira 25.1.1 pozicija), o turinyje `grep -rn -i „skaičiuotė|tautosak|greitakalb“ content/lt/` → **0** eilučių — spraga tikra. Vis dėlto modelio neturiu: vienintelis kintamasis, kurį pavyko suformuluoti (nuo kurio vaiko rate pradedama, kiek vaikų rate), keičia **skaičiavimo rezultatą**, o ne moko muzikos. Tai būtų `41-kiekis-ir-skaitavimo-tvarka` modelis su tautosakos tekstu kaip dekoracija — gairių 2 klausimas (interaktyvumo nauda) ir 5 klausimas (nedubliavimas) krenta. Skaičiuotė kaip **skaitymo su ritmu** pratimas lieka `teacher.offline` lygmenyje, kaip kvėpavimo pratimai `:69`. Jei kas nors suras modelį, kuriame skaičiuotė moko ko nors, ko nepamoko `02-ritmas-ir-perkusija`, tegul siūlo iš naujo — bet ne „tautosaka + skaičiavimas“, nes tai du dalykai viename modulyje (P1).
- **Flanelė / audinio raštas** (`23.2.1`, `:9437–9443`) — tautinio kostiumo ornamentas yra 23.2 srities turinys, bet 1 kl. plane jis eina su pluoštų fizinėmis savybėmis, kurių modeliui reikėtų temperatūros (atsakyta `:111`). Ornamentas be pluošto liktų paveikslėlio rūšiavimas.
- **Asmenvardžių rašyba didžiąja raide (D.2.2, `:40836`, `:40842–40846`).** Trečią kartą patikrinta ir palikta atmesta pagal `:328`: `:41154` tą pačią rašybą skiria 3 klasei, o `:40879–40880` užduotys eina kartu su asmens duomenų rinkimu.
- **„Kas priverčia daiktą judėti“ (`:1557–1558`)** — pirmas programos klausimas, bet `17-judejimas` jau turi jį `teacher.misconceptions[3]` (`:91`, „Rutulys rieda, nes jį kas nors stumia“), o stūmimo modelis būtų ta pati nuožulnioji plokštuma su ranka vietoj plokštumos. Tai jau atsakyta `:310` ir kartojama `:113`, `:210`.
- **Kitos dienos kartojamos pozicijos** — orų reiškiniai, asmens higiena, nusiraminimo būdai, saugus eismas, simetrija ašies atžvilgiu, ketvirtoji garso savybė: atsakytos `:63–:69`, `:77`, `:327`, `:15`; šiandien nekartotos.

**Patikra, kad temų nėra** (`content/lt/grade-01/index.json`, 103 moduliai): dailėje 4 moduliai (`01`–`04`), aukščiausias `04`, tad `05` laisvas; `grep -rn -i „ornament“ content/lt/grade-01/` → 1 eilutė, ir ji yra `02-erdvines-raides.json:133` `sources` citata, ne modelis; `grep -rn -i „ritm“ content/lt/grade-01/daile/` → 1 eilutė (`01-spalva-ir-nuotaika.json:127`, `sources` citata). Muzikoje 6 moduliai (`01`–`06`); `07` rezervuotas #76858 (`07-muzikinis-pokalbis`), todėl siūlau `08` ir pasiūlyme tai užrašiau kaip `numbering_note`; `grep -rn -i „stipri\|kirt“ content/lt/grade-01/muzika/` → 8 eilutės, visos apie **garsumą** („garsumas keičia stiprumą“, `05-lopsine-marsas-sokis.json:129`), ne apie kirčio vietą; `assets/js/sims/muzika.js` turi `BEATS_PER_BAR = 4` (`:234`), bet kirčio mechanizmo neturi (`grep -i „kirt|accent|strong“ assets/js/sims/muzika.js` → 0, išskyrus CSS kintamojo `--accent` eilutes).

**Vartai:** `python3 scripts/validate_content.py --grade 1` → 0 klaidų, 0 įspėjimų; `python3 scripts/check_agents.py` → rc 0, 1 sisteminis įspėjimas (21 senas pasiūlymas >3 d., ne šio paleidimo).

**Eilės defektas (kartojasi, ne mano taisymo sritis).** Prompto „KLASIŲ APIMTIS“ ir šiandien 1 klasei siūlo „Asmens higiena — DAR NĖRA“, „Orų reiškiniai — DAR NĖRA“, „Nusiraminimo būdai — DAR NĖRA“, o `backlog.json` rodo 46 covered / 1 partial / 0 missing. Pagal taisyklę 2c laikiausi `backlog.json` ir ėjau programos tekstu, o ne sąrašo eilėmis. Programos padengtis šiandien buvo tuščia: vienintelė `partial` eilutė `D:funkciniai-judesiai` neturi krypties (`(be srauto)`), o tai struktūrinis sprendimas, ne ideatoriaus darbas. Naujos defekto pamokos nepridėjau — abu pasiūlymai telpa į LL-23 (amžiaus riba) ir LL-34 (sąvoka imta iš modulio, bet liko sim tekste) šeimas, o atmestos skaičiuotės atvejis yra P1/2 klausimo kirtimas, ne naujas techninis defektas.

## Ideator, 2026-12-13 (#871): atspaudas — pirmas dailės grafikos modelis

**Pasiūlyta viena:** `agents/proposals/2026-12-13-ideator-monotipija-atspaudas.json` → `content/lt/grade-01/daile/06-monotipija-atspaudas.json`. Dailės 1–2 kl. reikšminių žodžių blokas (`sources/pradinio-bp-rekomendacijos-2024.txt:13558`) įvardija „Grafika: piešiniai, **atspaudai** ir dailios raidės“ (`:13581`) ir „Tapyba … spalvos ir atspalviai, **monotipija**, molbertas, teptukai, paletė“ (`:13584`), o platformoje nė vienas dailės modulis neperkelia dažų į kitą popierių (`grep -rn -i "atspaud|monotip|spaust" content/lt/grade-01/` → 0). Modelis: tepi dažus į vieną sulenkto lapo pusę, lenki, spaudi, atveri; kintamasis — atstumas iki klostės, pasekmė — dėmė atsiranda kitoje pusėje, o užtepė palei klostę dvi pusės susijungia į vieną formą. Nuostata „perlenktas lapas tik nukopijuoja nupieštą dėmę toje pačioje vietoje“.

- [ ] **Ar veidrodinis atspaudas 1 klasei neprieštarauja platformos pačios nustatytai simetrijos ribai?** `03-lankstymas-ir-karpiniai.json:99` sąmoningai atsisakė simetrijos ir ašies (2 kl. matematikos tema) ir kriterijumi pasirinko sluoksnių bei skylių skaičių. Pasiūlyme taikyta ta pati riba: modulio kriterijus — atstumas iki klostės ir tai, ar formos susijungia, o veidrodinis dvynys lieka stebėjimu ir niekur nevadinamas simetrija. Jei tyrėjas ar metodininkas mano kitaip, modulis keičiamas, o ne aprašomas dviprasmiškai.

**Atmesta šiame paleidime:** likę dailės reikšminiai žodžiai sąmoningai neliesti — „linija (judri ir rami)“ ir „spalvos (linksma, liūdna)“ virstų „pasirink gražesnį“ (T5.1, T2.5); „simetriška kompozicija“ yra ta pati 2 kl. simetrijos eilė (`:327`, `:431`); „ritmas“ dailėje jau atsakytas `05-rasta-kuria-zingsnis`; spalvų maišymas — 2 kl. (`:110`). Kitos šiandienos temos iš atmestųjų sąrašo (orai, asmens higiena, nusiraminimo būdai, saugus eismas, ketvirtoji garso savybė, simetrija, laiko kryptis „vakar/šiandien/rytoj“, D:funkciniai judesiai) netikrintos iš naujo — atsakymai `:63–:77`, `:246`, `:327`, `:15`, `:137`, o `backlog.json` šiandien rodo 46 covered / 1 partial / 0 missing.

**Eilės būsena šiandien:** PROGRAMOS PADENGTIS blokas vienintelę `partial` eilutę `D:funkciniai-judesiai` rodo su `(be srauto)` — tai ta pati struktūrinė spraga, jau užrašyta `:137`, `:196`, `:209`, `:331`. Penktą kartą neperrašau; kol platforma neturi fizinio ugdymo krypties ir sprendimo dėl vertinimo be palyginimo, modulio netinkamoje vietoje kurti negalima. Antra pastaba ta pati: prompt'o „KLASIŲ APIMTIS“ žymos „Asmens higiena / Orų reiškiniai / Nusiraminimo būdai — DAR NĖRA“ yra pasenusios (`:63`, `:64`, `:69`) ir generuojamos ne iš `backlog.json`.

## Ideator, 2026-12-13 (#872): arbatos dėmė kaip laiko modelis

**Pasiūlyta viena:** `agents/proposals/2026-12-13-ideator-arbatos-deme.json` → `content/lt/grade-01/technologijos/17-arbatos-deme.json`. Technologijų 1–2 kl. praktinis darbas „Arbatos galia“ (`sources:2161–2168`; 1 kl. ilgalaikis planas `:17956–17970`) numato atviruko / spalvinio eskizo kūrimą liejant ir (ar) tapant arbata ir „arbatų spalvinių/dažomųjų savybių“ vertinimą. Platformoje tai būtų pirmas modelis, kuriame kintamasis yra **laikas**, o pasekmė — dėmė, kuri plinta dar ir po to, kai pakelis nuimtas. Nuostata: „dėmė bus tokia, kokią palikai“. Nedubliuoja: `04-deme-ir-fonas` keičia foną (kontrastas), `06-monotipija-atspaudas` — atstumą iki klostės.

**Atmesta šiame paleidime (priežastys užrašytos anksčiau, kartojamos tik nuorodos):**

- **Dainuojamasis ir šnekamasis balsas** — `:455` tebegalioja: ekranas neturi dainuojančio balso šaltinio (TTS tik kalba), todėl modelis liktų dviejų įrašų pasirinkimas, o ne pasekmė.
- **26.4.1 „tiesiai, lanku“** — `:534`: ta pati nuožulniosios plokštumos scena kaip `17-judevimas`, kintamasis — daikto forma.
- **Augintinis (26.2.2)** — `:76`, `:370`: kartotų `09-augalo-gyvenimas` mechaniką (sąlyga → pasekmė).
- **Muzikos kvėpavimas** — `:309`: ekrane tai tempomatis, ne modelis.
- **Simetrija, laiko kryptis „vakar/šiandien/rytoj“, ketvirtoji garso savybė, orai, asmens higiena, nusiraminimo būdai** — `:327`, `:349`, `:15`, `:63–:69`.

**Eilės būsena.** `backlog.json` rodo 46 covered / 1 partial / 0 missing, o vienintelė `partial` eilutė `D:funkciniai-judesiai` yra `(be srauto)` (`:137`, `:196`, `:209`, `:331`, `:571`). Todėl šiandien tema imta ne iš eilės, o iš programos teksto: žmogaus sąrašo „iš dalies“ eilutės (`backlog.json` jas vadina `covered`) jau patikrintos ir atsakytos, o likę smulkūs gebėjimai neturi savo pozicijos. Tai reiškia, kad 1 kl. programa praktiškai išeikvota, o ideatoriaus likutis — smulkūs tos pačios temos aspektai, ne naujos temos.

## Kuratorius, 2026-12-13 (#881): keturi klausimai, kurių savaitė neatsakė

Kiekvienas įrašytas todėl, kad jau trukdė priimti sprendimą, ir turi šiame paleidime išmatuotą pavyzdį. Visi keturi klausimai iš 2026-11-29 (#634, `:471–477`) tebėra atviri — jų nekartoju.

- [ ] **Kuris tekstas yra paleidimo deklaracija: ataskaita ar išvedimas?** #95555 („Naujo CI žingsnio „Zondai (naršyklė)“ neišmatuoja nė vienas zondas“, target `scripts/probe_vartu_suvestine.py`) įgyvendintas #869: `agents/log/tikrintojas-2026-12-13T0604.md:3` turi `ĮGYVENDINTA: #95555`, o tame pačiame commite `224d0bf9` yra `scripts/probe_vartu_suvestine.py` (+176/−3). `agents/runs.db` eilutė vis dar `status='new'`, `note` tuščias. Paleidime atkūriau sąlygą: `declared_proposals()` su 0604 failo tekstu grąžina `[95555]`, o `target_paths()` sankirta su commit failais — `{'scripts/probe_vartu_suvestine.py'}`. Skirtumas — kurį tekstą įrankis skaitė: `runs.summary` 869 paleidimui yra įrankių išklotinė (`│ scripts/probe_vartu_suvestine.py`, `│ @@ -70,8 +70,10 @@ …`), bėgiklio parašytame `tikrintojas-2026-12-13T0552.md` žymeklio **0** kartų, o modelio pačio parašytame 0604 — **1**. Tas pats matuojama plačiai: **60 iš 60** paskutinių `published` paleidimų `runs.summary` prasideda `│` eilute, t. y. saugoma suvestinė nėra agento ataskaita. Kol neatsakyta, taisyklė „pirmoje ataskaitos eilutėje“ (LL-302) priklauso nuo to, ar modelis ataskaitą išspausdino, ar įrašė į failą — o tai nėra nei numatyta, nei matuojama.

- [ ] **Ar šakninis `AGENTS.md` „Vaikų DOX indeksas“ yra normatyvinis, ar planas?** Šakninis failas įsako „perskaityk ... visus `AGENTS.md` failus kelyje nuo šaknies iki tavo tikslo“ ir lentelėje išvardija septynis: `content/`, `assets/`, `assets/js/sims/`, `research/`, `agents/`, `docs/`, `scripts/`. Šiandien `test -f <katalogas>/AGENTS.md` visiems septyniems → **0/7 egzistuoja**. Pasiūlymas #42973 (`scripts/AGENTS.md`, normal, 2026-11-23) tebeguli `new`, bet jis kalba apie vieną failą, o trūksta septynių. Kol neatsakyta, kiekvienas paleidimas privalomąja sutartimi laiko dokumentą, kurio nėra, o lentelės trečias stulpelis („ką palieka šiam failui“) aprašo neegzistuojančių failų turinį. Sprendimas turi du kelius — sukurti failus arba lentelę pervadinti į „planuojama“; abu keičia `AGENTS.md`, kurio agentai neliečia.

- [ ] **Kuriam srautui ir kuriems moduliams priskirtas „Pilietiškumo pagrindai“?** Paleidimo blokas „KLASIŲ APIMTIS“ rašo „Privalomi dalykai (9/9 jau turi modulių): … Pilietiškumo pagrindai — jau yra“, bet `grep -ril "pilietišk" content/lt/` → **0 failų**, o `content/lt/grade-01/index.json` srautai yra `lietuviu-kalba, matematika, pasaulio-pazinimas, muzika, zaidimu-teorija, technologijos, gyvenimo-igudziai, dorinis-ugdymas, daile` — nė vienas nevadinamas pilietiškumu. Bendruomenių turinys yra `pasaulio-pazinimas/34-bendruomenes` ir `36-zmoniu-ivairove` (5 failai su „bendruomen“), o `klausimai.md:55` pilietiškumo modelį 1 klasei atmetė. Kol nėra sąrašo „šis dalykas = šie ID“, teiginio „jau yra“ negalima nei patikrinti, nei paneigti — tai ta pati šeima kaip LL-21 (skaičius dokumente, kurio niekas neperskaičiuoja).

- [ ] **Ką veikti, kai 1 kl. padengtis 46 covered / 1 partial / 0 missing?** Vienintelė `partial` pozicija `D:funkciniai-judesiai` neturi srauto (`"strand": null`, `"target": ""`), o jos vienintelis modulis yra `05-lopsine-marsas-sokis` — muzikos modulis (`research/wiki/curriculum/backlog.json`, eilutė `D:funkciniai-judesiai`). Du šios savaitės ideatoriaus paleidimai (#871, #872) rašo, kad temą ėmė ne iš eilės, o iš programos teksto, nes eilė išsemta. Tuo pačiu metu paleidimo blokas 1 klasei vis dar siūlo „Asmens higiena — DAR NĖRA“, „Orų reiškiniai — DAR NĖRA“, „Nusiraminimo būdai — DAR NĖRA“, nors `:63–:69` juos atmetė. Sprendimas, kurio trūksta: (a) gilinti esamas temas, (b) sukurti fizinio ugdymo kryptį (tada `D:funkciniai-judesiai` turėtų `strand`), ar (c) sustabdyti 1 kl. plėtrą ir laukti žmogaus sprendimo dėl 2 klasės. Be jo kiekvienas ideatoriaus paleidimas pradeda nuo to paties klausimo.

## Ideator, 2026-12-14 (#889): šeši kandidatai patikrinti iki šaltinio eilutės — naujos temos nesiūlau

Šiandien naujos temos nereikia, ir tai ne „nieko nepavyko rasti“: šeši kandidatai buvo patikrinti iki tikslios šaltinio eilutės arba iki esamo modulio `sim.config`, ir kiekvienas krito. Sąrašą rašau tam, kad kitas paleidimas tų pačių šešių neperkartotų — visi jie atrodė kaip spragos tol, kol nebuvo perskaityta eilutė ar konfigūracija.

| Kandidatas (atrodė kaip spraga) | Kuo tikrinta | Kodėl netinka |
|---|---|---|
| Plokštumos figūrų kampai ir kraštinės („kiek kampų — tiek kraštinių, nuo to priklauso pavadinimas“) | `sources/pradinio-bp-rekomendacijos-2024.txt:1030–1036` | Tai **2 klasės** turinys ta pačia pastraipa: „2-oje klasėje mokiniai išsiaiškins, ką reiškia tokios sąvokos, kaip uždara laužtė, kampas, daugiakampis…“ („:1033–1035“), o 1 kl. pradedama nuo taško, tiesės, spindulio, atkarpos („:1030–1031“). LL-23; `06-figuros` `teacher.goal` tą patį sako, ir tai ne modulio spėjimas, o šaltinio sakinys. |
| Muzikos pauzė / tyla kaip skaičiuojamas dūžis | `:13928` (1–2 kl. sąvokos: „…pusinė), pauzė; ritmas ir metras…“) + `content/lt/grade-01/muzika/02-ritmas-ir-perkusija.json:27–31, 97–108` | `02-ritmas-ir-perkusija` jau turi kortelę „Tyla“ (`sim.config.cards`) ir praplėtimo užduotį „Vieną taktą palikai tylą. Ar pulsas tyloje dingsta?“ — modelis egzistuoja, trūksta ne temos, o žymos. |
| Ostinato / trumpas pritarimas, kuris kartojasi po kintančia daina | `research/wiki/curriculum/kti-dalykai-1-klase.md:38` (aranžavimas: pulso, ostinato pritaikymas) | Ta pati dviejų sluoksnių mechanika kaip `02-ritmas-ir-perkusija`: fiksuotas sluoksnis + kintantis sluoksnis. Antras modelis su tuo pačiu kintamuoju būtų „daugiau to paties“ (gairių 5 klausimas). |
| Kasdienio veiksmo žingsniai (B1.3 „nurodo juos žingsniais ar komandomis“) | `kti-dalykai-1-klase.md:114`, precedentas `klausimai.md:88` | Ta pati „tvarka svarbi → pasekmė matoma“ mechanika, kurią `klausimai.md:88` jau atmetė drabužių priežiūrai kaip `24-komandu-seka` dublikatą; be to `klausimai.md:66` fiksuoja, kad jei–tai 1 kl. šaltinis prieštaringas. |
| Maisto produktų grupavimas (augaliniai / gyvuliniai, perdirbti / natūralūs) | `:9546–9548` (23.1 srities bendra eilutė), `:18126`, `:18144` (1–2 kl. mitybos planas) | Atmesta `klausimai.md:112` ir tebegalioja: grupavimas yra žymėjimas be pasekmės, o tą pačią plano eilutės antrą dalį (laikymo sąlygos) jau sprendžia `10-maisto-laikymas`. |
| Didžiųjų ir mažųjų raidžių pora (A–a ta pati raidė) | `:522` („Atkreipiamas dėmesys į vardų rašybą, sakinio pradžios ir pabaigos rašybą bei skyrybos ženklus“), `:39746–39752` | Modelis liktų porų atpažinimas be kintamojo (gairių 2 klausimas), o rašybos didžiąja raide klausimas jau priskirtas 3 klasei (`:328`, `:553`); formų atpažinimą dengia `01-garsas-ir-raide` ir `02-erdvines-raides`. |
| Sakinio ženklas keičia klausytojo atsaką (teiginys / klausimas) | `:39795`: „Praktinėje veikloje susipažįstama su sakinių įvairove“ | Vienintelis kandidatas, kuris turi šaltinį ir neturi modelio, bet jis kerta du dalykus: 1–2 kl. slenkstinis C.3.3.1 žada tik „tiesioginius sakinius“ (`:33166`), o „klausiamieji“ atsiranda tik 3–4 kl. lentelėje (`:33204`) — LL-23; be to `12-zinute-skaitytojui` jau nusprendė skyrybą palikti veiklai be ekrano (`lietuviu-kalba-1-klase.md:154`). |

**Ką tai reiškia eilei.** `research/wiki/curriculum/backlog.json` rodo 46 covered / 1 partial / 0 missing, o vienintelė `partial` (`D:funkciniai-judesiai`) yra `(be srauto)` — ta pati struktūrinė spraga, jau užrašyta `:137`, `:196`, `:209`, `:331`, `:571`. Šiandienos matavimas: 46 iš 47 pozicijų turi modulius (`content/lt/grade-01/index.json`, 110 įrašų), o 47-oji (`D:funkciniai-judesiai`) neturi srauto; likę programos sakiniai arba priklauso 2 klasei pagal tą patį dokumentą, arba jau turi modelį kitame modulyje. Todėl eilė netuščia dėl idėjų trūkumo, o dėl sprendimų: atvirų pasiūlymų sąraše šiandien 10 įrašų, ir 5 iš jų yra konkretūs esamo turinio defektai su tikslais failais (`#99164`, `#99163`, `#98559`, `#69706`, `#69436`), o ne naujos temos.

**Ko reikia, kad ideatorius vėl duotų turinio.** Vieno iš trijų `:597` kelių: (a) fizinio ugdymo kryptis (tada `D:funkciniai-judesiai` įgyja `strand` ir modulis tampa įmanomas), (b) žmogaus sprendimas dėl 2 klasės įjungimo, (c) sąmoningas 1 kl. užšaldymas su žyma `research/wiki/curriculum/backlog.md`, kad kasdienis paleidimas nebeieškotų to, ko nėra. Kol jo nėra, kiekvienas paleidimas sunaudoja 15–25 ėjimus tam, kad įrašytų 0–1 pasiūlymą — o tai jau trečias mėnuo iš eilės (`:571`, `:585`, `:597`).

## Ideator, 2026-12-14 (#890): vienas pasiūlymas ir trys atmesti kandidatai

Rasta viena tikrai neuždengta programos sakinio dalis, todėl paleidimas ne tuščias: `agents/proposals/2026-12-14-ideator-augalas-naudingas-ne-tik-maistu.json` → `content/lt/grade-01/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json`. 26.2.3 sakinyje „Aptariama augalų nauda žmonėms“ (`sources:39580–39582`, `:12435–12436`) iki šiol buvo dengiama tik maisto dalimi, o `41-augalo-dalys` savo `teacher.goal` tai įvardija kaip dalį, kurios neima.

Trys kandidatai, kurie atrodė kaip spragos, bet krito — rašau, kad kitas paleidimas jų neperkartotų:

| Kandidatas | Šaltinis | Kodėl netinka |
|---|---|---|
| Dorinis ugdymas D3 „Aš ir ekologija. Ar suprantu, kas yra šiukšlių rūšiavimas?“ — 1 klasei priskirta užduotis, o dorinio ugdymo kryptis turi 2 modulius ir nė vieno ekologijos | `sources:40272–40273` (D3 punktas + „1 klasė. Internete rasti plakatą apie tai, kaip reikia rūšiuoti atliekas“), `sources:31003–31008` (D3.1 „…numesta „maža šiukšlė“ taip pat žalinga ir teršia aplinką“), `research/wiki/curriculum/kti-dalykai-1-klase.md:134` (ekologinė etika) | Trys atskiri pagrindai: (1) rūšiavimas pagal medžiagą yra 4 kl. 29.2.1 — tą patį argumentą jau užrašė `agents/proposals/2026-11-19-ideator-ismestas-daiktas-nedingsta.json` ir `klausimai.md:454`; (2) „maža šiukšlė vis tiek teršia“ yra ta pati augančios krūvos mechanika, kurią turi `23-ismestas-daiktas-nedingsta`, tik mažesniu mastu → gairių 5 klausimas (LL-23 + dubliavimas); (3) D4.1–D4.4 dalis (ekologija plakatuose) jau turi modelį — `05-plakatas-ir-informacija` moko rasti informaciją plakate. |
| Rašymas klaviatūra (1–2 kl. stulpelis) | `sources:12176–12177` „Mokytis rašyti ranka, kompiuterio, telefono klaviatūra“; `research/wiki/curriculum/lietuviu-kalba-1-klase.md:107` „Rašo ranka ir klaviatūra“ | Ekrane tai lieka klavišo paieška: vienintelis matomas rezultatas — ar raidė rasta, t. y. pratimas be pasekmės (gairių 2 klausimas, ta pati šeima kaip `:309`). Klaidingos nuostatos su matoma pasekme neradau; be to C sritis jau turi `12-zinute-skaitytojui`. |
| „Orientuotis rašymo sąsiuvinyje“ / rašytinės raidės | `sources:12158–12161`, `:12176`; `lietuviu-kalba-1-klase.md:108` (žymėta `[PATIKRINTI]`) | Tai rankos darbas su tikru sąsiuviniu — ekvivalentas ekrane būtų raidžių aukščio žymėjimas, o ne modelis; vietą tam turi `teacher.offline`. Stulpelio priskyrimas dokumente taip pat neaiškus (`[PATIKRINTI]`), todėl LL-23 rizika. |

## Metodininkas, 2026-12-14 (#891): eilės `high` rodo į modulius, kurie jau pastatyti

Vaidmens failas sako imti `new` pasiūlymą „prioritetas `high`, paskui seniausias“. Šiandien ta taisyklė veda į aklavietę: tarp `type: "tema"`, `status: "new"` pasiūlymų su `content/` tikslu **91 iš 93** rodo į failą, kuris jau yra, o **33 iš jų yra `high`** — pirmas pagal amžių būtų `2026-11-03-ideator-pinigai.json` → `content/lt/grade-01/matematika/14-pinigai.json`, pastatytas prieš mėnesį. Matuota šiame paleidime: `os.path.exists(target)` visiems `tema`/`new` įrašams.

Pasekmė metodininkui: metodas, parašytas pagal tokį įrašą, būtų **esamo modulio perrašymas**, o ne naujas metodas, ir trys ketvirtadaliai darbo nueitų į jau padarytą dalyką. Todėl šiame paleidime rinkausi kitaip: ėmiau vienintelį `tema` pasiūlymą, kurio **tikslo failo dar nėra** (`2026-12-14-ideator-augalas-naudingas-ne-tik-maistu.json` → `pasaulio-pazinimas/44-…`, patikrinta `test -e`), ir parašiau jam M-22.

Antras radinys, kurio nesprendžiau: `backlog-d-elektronika-elektronika.json` rodo į `technologijos/04-elektronika.json`, kurio nėra, nors elektronikos tema jau pastatyta kaip `07-elektronika` (mygtukas ir jungiklis). Tai ne spraga, o pasenęs numeris backloge — jo savininkas yra `scripts/backlog_proposals.py` / `research/wiki/curriculum/backlog.json`, ne turinio autorius.

Ko trūksta, kad taisyklė veiktų: eilės vartas turi atskirti „pasiūlymas, kurio tikslas dar neegzistuoja“ nuo „pasiūlymas, kurį jau įgyvendino kitas paleidimas, bet statusas liko `new`“. Tai ta pati šeima kaip #100081 (eilė skaičiuoja amžių, o ne įrodymą) ir #100080 (deklaracija ne tame tekste).

## Kūrėjas, 2026-12-14 (#904): „Asmens higiena“ 1 klasei — modulis sukurtas 26.1.2 savirūpos pagrindu, o ne 28.1.2

Eilutė `research/wiki/curriculum/backlog.json` (`gap:asmens-higiena`) yra generatoriaus artefaktas: ji atsirado, kai `curriculum_backlog.py` §2.7 komentarų lentelę perskaitė kaip programos pozicijas (#106266, LL-324). Tai matuojama, ne spėjama: komite (`ed5cd7c4`) dabar guli 51 eilutė (`{'covered': 46, 'partial': 2, 'missing': 3}`, `generated 2026-12-14T20:52:28`), o prieš pergeneravimą (`265f87b9`) buvo 47 eilutės ir `missing: 0`; eilutės `sritis`, `level`, `interactivity`, `svietimas` tušti, o `outcome` lauke ranka parašyta, kad tema yra 3 kl. 28.1.2.

Todėl pirmas šio paleidimo sprendimas buvo **nekurti** modulio: 1 kl. temų lentelėje (`sources/pradinio-bp-rekomendacijos-2024.txt:8384–8497`) ir plane (`:17616–17670`) higienos temos nėra, o kaip tema ji priklauso 3 kl. 28.1.2 (plakatas „Asmens higienos taisyklių sudarymas“ `:8815`, „lankstinuką, kada reikia plautis rankas“ `:1688`). Žmogus šiame paleidime nurodė darbą įgyvendinti, todėl sprendimas pakeistas — bet ne gairių sąskaita: modulis paremtas **kita** 1 kl. pozicija, o 3 kl. turinys liko už ribos.

| Kuo remtasi | Eilutė | Ką tai duoda |
|---|---|---|
| 26.1.2 „Sveikas gyvenimas“ (1 kl.) | `:1516–1527` („Žinios apie sveiką gyvenseną turėtų tapti įpročiu“), planas `:17627–17631` | 1 kl. sveikatos tema, kurios programos sąsaja egzistuoja |
| Tos pačios eilutės integracijos stulpelis | `:8406` — gyvenimo įgūdžių programa „(savirūpa, slauga ir pirmoji pagalba, prevencija)“ | savirūpa = švaros įprotis; tai ne pasiekimo kodas, todėl `sources` tai pasako atvirai |
| Technologijų „Mityba 1-2 klasė“ bendroji dalis | `:2205` — „higieną (švarios rankos, artimiausia aplinka ir kt.) … peraugtų į kasdienius įpročius“ | antra 1–2 kl. vieta, kur higiena įvardyta kaip įprotis |
| 3 kl. 28.1.2 | `:8815`, `:1688` | RIBOS šaltinis: mikrobai, užkratas ir higienos plakatas modulyje **sąmoningai neimti** |

**Kas pastatyta:** `content/lt/grade-01/pasaulio-pazinimas/47-asmens-higiena.json` („Rankos švarios ne tada, kai atrodo“), simuliacija `rankos-ir-muilas` (`assets/js/sims/pasaulis.js`, scenos dalis `art.hands` — `assets/js/sims/art.js`), 4 užduotys (4-a `optional`), `index.json` 112 įrašų, `path.json` papildytas, 82 + 16 garso įrašų. Klaidinga nuostata viena: „rankos švarios, jei atrodo švarios“ (ir jos atmaina „reikia tik daugiau vandens“) — modelis rodo riebalų plėvelę, kuri po vien vandens lieka, o su muilu išyra. Plėvelė tik mažėja (`keep`: 0,85 → 0,73 → 0,5 → 0,07), todėl jokia bandymų tvarka negrąžina „nešvarumo“ atgal (LL-17), o tekstas imamas iš plėvelės ruožo, ne iš paspausto mygtuko (LL-42).

Po modulio ta pati `backlog.json` eilutė tapo `covered` (`47-asmens-higiena`), o visas failas pergeneruotas: 51 pozicija, `covered 47`, `partial 2`, `missing 2` (`orse` ir `nusiraminimo` artefaktai liko).

**Kam liko darbas (ne kūrėjo failai):** `pasaulio-pazinimas-1-klase.md:213` (§2.7) teigia „tik 3 kl. … priskirta vyresnei klasei“ — dabar tai prieštarauja moduliui, nors modulis tą temą ir įvardija kaip 3 kl. Todėl derintojas turi arba patikslinti eilutę (tema kaip tokia — 3 kl.; 1 kl. dengiama savirūpa per 26.1.2), arba pateikti argumentą, kodėl savirūpa 26.1.2 neapima švaros įpročio. Be to lieka #106266 (generatorius) ir #69708 (`agents/scope.json` `min_topics`): iki jų pataisymo kūrėjas turi atsisakyti ir `#106921`, `#106922`, `#106923` — jų `outcome` laukuose ta pati išvada parašyta ranka.

## Kūrėjas, 2026-12-14 (#905): #106921 „Nusiraminimo būdai“ — vienas kūno mechanizmas 26.1.2 pagrindu, o ne būdų sąrašas

Eilė padavė statyti `content/lt/grade-01/pasaulio-pazinimas/48-nusiraminimo-budai.json`. Pirmas sprendimas buvo atsisakyti: eilutė `gap:nusiraminimo-budai` yra generatoriaus artefaktas (#106266, LL-324), o tema kaip tokia — 2 kl. A2.3/A2.4 pasiekimas. Žmogus šiame paleidime nurodė darbą įgyvendinti, todėl sprendimas pakeistas taip, kaip #904: modulis pastatytas **kitos** 1 kl. pozicijos pagrindu, o 2 kl. turinys liko už ribos.

| Tikrinta | Eilutė | Ką parodė |
|---|---|---|
| 2024 m. rekomendacijų užduotis „Aš jaučiu ir tu jauti“ | `sources/pradinio-bp-rekomendacijos-2024.txt:30003` (`Klasė: 2`), `:30004` (tema) | temos namai — **2 klasė** |
| Tos pačios užduoties pasiekimų lygiai | `:30127–30130` — A2.3/A2.4: „žino keletą būdų kaip nusiraminti ir jas tinkamai išreikšti“ | „nusiraminimo būdai“ yra **2 kl. A2.3/A2.4 formuluotė**, ne 1 kl. |
| Visos 1 kl. gyvenimo įgūdžių užduotys | `:30148` (A3 „Saugu-nesaugu“), `:30897`, `:31081`, `:31120`, `:31165`, `:31292` (visos `Klasė: 1`) | nė vienoje nėra nusiraminimo būdų; 1 kl. emocijų darbas — pavojaus atpažinimas ir „ne / stop“ |
| 1 kl. pasaulio pažinimo temų lentelė ir planas | `:8384–8497`, `:17616–17670` | `grep -i "emocij\|jausm\|nusiram"` šiame ruože → **0** (matuota šiame paleidime) |
| Teatro integracijos lentelė | `:11620` — „Emocijų valdymą skatinantys psichofiziniai pratimai 1–2, 3–4 kl.“ | 1–2 kl. vieta egzistuoja, bet tai **teatro pamoka**; platforma teatro krypties neturi, o `backlog` eilutė rodo į pasaulio pažinimą |
| Gyvenimo įgūdžių 1 kl. turinys | `research/wiki/curriculum/kti-dalykai-1-klase.md:88–96` | dalyko turinio dalis dokumente „neparengta“ („Medžiaga rengiama“); yra tik bendroji sritis „atpažįsta, įvardija ir valdo emocijas“, o jos atpažinimo dalį jau dengia `02-emociju-zodynas` |
| Pedagoginė riba | `klausimai.md:69` (2026-11-29): „kvėpavimo tempas yra tempomatis, ne modelis“ | šis modulis tą pastabą atsako: matuojami ne „įtampos“ taškai, o tvinksniai fiksuotame dešimties sekundžių lange, ir vaikas pats mato, kad jų mažiau — todėl modelis yra, o ne rodyklė |

**Kas pastatyta:** `content/lt/grade-01/pasaulio-pazinimas/48-nusiraminimo-budai.json` („Lėtas iškvėpimas lėtina širdį“), simuliacija `letas-iskvepimas` (`assets/js/sims/pasaulis.js`), 4 užduotys (4-a `optional`), `index.json` 113 įrašų, `path.json` papildytas, 102 nauji garso tekstai. Viena didelė idėja: kvėpavimo tempas keičia širdies ritmą, o lėtas iškvėpimas širdį lėtina. Modelis laiko tą patį dešimties sekundžių langą ir keičia tik tempą (120 / 90 / 66 k./min), todėl tvinksniai yra 20, 15 ir 11 — skaičiai telpa į 1 kl. „skaičių iki dvidešimties“ programą. Klaidinga nuostata viena: „greitas kvėpavimas padeda nusiraminti“; spėjimas įrašomas prieš bandymus (`greitai` / `letai`) ir palyginamas tik po trečio, o kiekvieno bandymo pastaba imama iš to bandymo skaičiaus (LL-42). Pažanga žymima tik įveikus visus tris tempus (LL-29).

**Kaip tai patikrinta, ko vartai nemato:** `check_view.py --walk 6` pamato tik bėgančio bandymo išplanavimą (18 būsenų, 0 problemų), bet ne galutinius skaičius — jie priklauso nuo realaus dešimties sekundžių laiko. Todėl matuota atskiru playwright zondingu: po spėjimo „letai“ trys bandymai davė **11, 20, 15**, `simDone` buvo `null` po pirmo ir antro bei `true` tik po trečio, o `prefers-reduced-motion: reduce` atveju pulsas lieka 1.000 ir skaičiavimas nesustoja.

**Eilės artefaktas (matuota, ne spėjama):**

- `research/wiki/curriculum/backlog.json` (`generated 2026-12-14T21:27:44`, `counts {'covered': 47, 'partial': 2, 'missing': 2}`) eilutėje `gap:nusiraminimo-budai` yra `section: "Ko platformoje nėra"`, tušti `sritis`, `level`, `interactivity`, `svietimas`, o `outcome` lauke parašyta „programoje 1 kl. nėra…“; `source` rodo į `pasaulio-pazinimas-1-klase.md:214` — §2.7 eilutę, kuri pati skelbia, kad temos programoje nėra.
- Numeris nesutampa: pasiūlymo tikslas `48-…`, `backlog.json` — `50-…`. Po #904 failas buvo pergeneruotas ir eilutės perskaičiuotos, todėl eilės numeris negali būti laikomas sutartimi (LL-324, LL-326).
- `scripts/kurejas_queue.py:288–292` paleidžia `curriculum_backlog.py` **be sąlygos**, o `scripts/backlog_proposals.py:97–120` bet kurią ne `covered` eilutę su `target` verčia pasiūlymu. Nė vienas netikrina, ar eilutė turi programos kodą (`sritis` netuščias) ir ar `section` nėra „Ko platformoje nėra“. Todėl ši eilutė grįš kas paleidimą, kol bus `missing` (#106266).

**Riba, kuri liko:** kelių būdų sąrašas ir jausmų išreiškimas žodžiais yra 2 kl. A2.3/A2.4 (`:30127–30130`), todėl modulyje jų nėra — jis moko vieno kūno mechanizmo. Atskiras klausimas ateičiai: modulis gyvena `pasaulio-pazinimas` kryptyje, nes jo sąvoka yra kūno ritmas (26.1.2); jei platforma kada nors atidarys teatro/dramos kryptį, šios temos vieta greičiausiai bus ten (`:11620`), o ne pasaulio pažinime.

**Užregistruota:** `agents/proposals/2026-12-14-kurejas-eile-be-programos-kodo.json` — siūloma, kad eilė atmestų eilutes be programos kodo pati, nelaukiant generatoriaus pataisymo: `section` „Ko platformoje nėra“ ir tuščias `sritis` yra pakankami atmetimo požymiai, o `sritis` netuščias turi būti įėjimo sąlyga.

## Orų reiškiniai (1 kl.): eilė padavė tai, ko programa nereikalauja (#906, 2026-12-14)

Eilė padavė statyti `content/lt/grade-01/pasaulio-pazinimas/46-oru-reiskiniai.json` (pasiūlymas #106922, eilutė `gap:oru-reiskiniai`). Situacija ta pati kaip su 48 moduliu (#905): §2.7 lentelė (`pasaulio-pazinimas-1-klase.md:212`) pati skelbia, kad „Orų reiškiniai“ 1 kl. programoje neturi eilutės, o `backlog.json` vis tiek rodo `missing`, nes eilutė turi `section: "Ko platformoje nėra"`, tuščią `sritis` ir `source` į tą pačią §2.7 eilutę. Žmogus šiame paleidime darbą nurodė įgyvendinti, todėl modulis pastatytas **kitos** 1–2 kl. pozicijos pagrindu, o ne „orų“ temos pavadinimu.

| Tikrinta | Eilutė | Ką parodė |
|---|---|---|
| 1 kl. temų sąrašas ir planas | `sources/pradinio-bp-rekomendacijos-2024.txt:8384–8497`, `:17616–17670` | paieška „vėj/liet/debes/orų“ rado tik „minčių lietus“ (brainstorm'as) ir „Lietuvių kalba“ — nė vieno oro reiškinio |
| Gamtamokslinis komunikavimas 1–2 kl. | `:12196–12199` — „Savais žodžiais papasakoti apie artimiausioje aplinkoje pastebėtus … gamtos objektus ir reiškinius, pvz., „Rudens požymiai mokyklos kieme““ | **tikroji modulio programa**: stebėti reiškinį kieme ir jį įvardyti |
| 26.4.1 „Judėjimas“ (1 kl.) | `:1557–1565` — „Kas juos priverčia judėti?“ | antras pagrindas: medį ir lapus judina vėjas, o ne jie patys |
| 2 kl. 27.1.1 | `:17679–17687` — saugus elgesys žaibuojant, pučiant stipriam vėjui, esant plikledžiui | RIBOS šaltinis: saugumo taisyklių modulyje nėra |

**Kas pastatyta:** `content/lt/grade-01/pasaulio-pazinimas/46-oru-reiskiniai.json` („Vėjo nematome, matome jo darbą“), simuliacija `vejo-darbai` (`assets/js/sims/pasaulis.js`), 5 užduotys (5-a `optional`). Viena didelė idėja: vėjo nematome — apie jį sprendžiame iš judesio. Kintamasis vienas (tylu / silpnas / stiprus vėjas), o trys to kiemo objektai atsako skirtingai: medis palinksta, lapai pakyla, akmuo nejuda nė per stipriausią vėją. Būtent akmuo paneigia klaidingą nuostatą „kai pučia vėjas, juda viskas“ (LL-28). Termometro, laipsnių ir orų prognozės modulyje nėra — tai vyresnių klasių turinys (LL-23).

**Kaip patikrinta:** `validate_content.py --strict` 0 klaidų; `check_view.py --module 46-oru-reiskiniai --viewports desktop,phone,small --walk 6` → 0 problemų, `walk_problems []`, 360 px `overflow 0`, mažiausias simuliacijos tekstas 15,1 px, `svgClip []`, `errors []`. Atskiru playwright zondingu: trys būsenos keičia `aria-pressed`, medžio pasukimą (0 / −1,3 / −3,4°) ir vėjo brūkšnius (0 / 2 / 3), o `simDone` įrašomas tik po trečios būsenos, ne po pirmos (LL-29).

**Kas liko ne šio darbo:** §2.7 lentelė (`pasaulio-pazinimas-1-klase.md:206–216`) po šio paleidimo nebegalioja dviem eilutėms („Orų reiškiniai“ ir „Asmens higiena“) — ją turi atnaujinti programos derintojas, o eilė turi atmesti eiles be programos kodo (`agents/proposals/2026-12-14-kurejas-eile-be-programos-kodo.json`, #107536).

## Kūrėjas, 2026-12-14 (#907): #106923 „Žmogaus sąrašo tema“ — modulis pastatytas 26.2.2 pagrindu, o ne lentelės antrašte

Eilė padavė statyti `content/lt/grade-01/pasaulio-pazinimas/45-zmogaus-saraso-tema.json` (pasiūlymas #106923, eilutė `gap:zmogaus-saraso-tema`). Patikra parodė, kad tai ne „tema be programos eilutės“ (#904–#906), o **ne tema**: eilutės `topic` yra §2.7 lentelės antraštės celė, o `outcome` — tos lentelės antrojo stulpelio pavadinimas. Programos dokumente šios temos nėra nė karto. Žmogus šiame paleidime nurodė darbą įgyvendinti, todėl sprendimas pakeistas taip pat, kaip #904 ir #905: modulis pastatytas **kitos** 1 kl. pozicijos pagrindu, o §2.7 eilutė ir jos tema paliktos už turinio ribos.

| Tikrinta (matuota šiame paleidime) | Rezultatas | Ką tai įrodo |
|---|---|---|
| `backlog.json`, eilutė `gap:zmogaus-saraso-tema` | `topic: "Žmogaus sąrašo tema"`, `outcome: "Kur dokumente iš tikrųjų yra"`, `section: "Ko platformoje nėra"`, tušti `sritis`/`level`/`interactivity`/`svietimas` | abu laukai — lentelės tekstas, ne programa |
| `pasaulio-pazinimas-1-klase.md:210` | `\| Žmogaus sąrašo tema \| Kur dokumente iš tikrųjų yra \| Ką tai reiškia \|` — antraštė; duomenų eilutės :212–214 | generatorius antraštę perskaitė kaip poziciją, `outcome` ėmė iš stulpelio pavadinimo |
| Programos dokumentas | `grep -in "žmogaus sąraš" sources/pradinio-bp-rekomendacijos-2024.txt` → **0 eilučių** | tokios temos programoje nėra |
| Eilutės `modules` | `02-emociju-zodynas`, `02-virtualumas`, `10-gyvunu-grupes`, `17-kryptys-ir-vieta`; `02-virtualumas` gyvena `dorinis-ugdymas` | `partial` atsirado iš **tarpkryptinio** fuzzy atitikimo |
| `target` | pasiūlyme `45-…`, `backlog.json` — `49-…` | numeris nėra sutartis (LL-324) |
| 26.2.2 „Gyvūnai“ (1 kl., 2 val.) | `sources/pradinio-bp-rekomendacijos-2024.txt:8419–8426`; planas `:17636–17641` — minčių lietus „Kaip rūpinuosi savo augintiniu“, diskusija „Kodėl augintiniai atsiranda gyvūnų prieglaudose?“ | **tikroji modulio programa**: priežiūros dalis, kurios nė vienas modulis neima |
| 10 „Kas gyvena tvarte?“ | `sources` cituoja 26.2.2, bet modelis — „kas duoda maistą“ (grupė), ne priežiūra | naujas modelis grupavimo nekartoja |
| 1 kl. tarpdalykinė integracija „Augintiniai“ | `:12080–12086` | antra 1 kl. vieta, kur augintinio priežiūra įvardyta |
| Pasiekimo formuluotė | `:8427–8429` — „tyrinėja, įvardija savo ir bendruomenės poreikius ir veikia juos tenkinant“ | modulio tikslas telpa į oficialią formuluotę |

**Kas pastatyta:** `content/lt/grade-01/pasaulio-pazinimas/45-zmogaus-saraso-tema.json` („Vieno pripylimo neužtenka“), simuliacija `dubenelio-vanduo` (`assets/js/sims/pasaulis.js`), 5 užduotys (5-a `optional`), `index.json` 115 įrašų, `path.json` papildytas, 86 nauji garso įrašai (Piper). Viena didelė idėja: dubenėlis telpa du gurkšnius, o per dieną katei reikia trijų — todėl vieno pripylimo neužtenka. Kintamasis vienas (kada vaikas pripila: ryte / per pietus / vakare), o pasekmė skaičiuojama iš modelio: be pripylimo 0 iš 3, su vienu ryte — 2 iš 3, su dviem — 3 iš 3. Klaidinga nuostata viena: „Vandens pripyliau ryte, todėl visai dienai užteks“ — modelis rodo 2 iš 3 ir tai pasako po scena žodžiu, o ne ženklu. Ketvirtas ir penktas klausimai yra perkėlimas (pripylimas kitais metais; tuščias dubenėlis grįžus namo), o ne modelio sakinio kartojimas.

**Kodėl priežiūra, o ne grupelės ar prieglaudos diskusija:** 26.2.2 grupavimą pagal maistą jau daro 10 modulis, o diskusija apie prieglaudas yra pokalbis, ne modelis (gairės 4 sk., 2 klausimas) — ji liko `teacher.misconceptions` ir `teacher.goal`. 3 kl. higienos plakatas (`:8815`) modulyje sąmoningai neimtas.

**Kaip patikrinta (tikra išvestis):** `validate_content.py --strict` 0 klaidų; `check_registry.py --grade 1` index 115 · failai 115 · užduotys 513 · sim 115 · našlaičiai 0 · PROBLEMŲ 0; `check_audio.py` 4557 tekstų / 9114 įrašų, visi yra; `check_art.py` ✔; `check_language.py --grade 1` 0 klaidų; `check_docs_facts.py` 0 klaidų; `check_view.py --module 45-zmogaus-saraso-tema --viewports desktop,phone,small --walk 6` → `problems []`, `walk_states 9`, 360 px `overflow 0`, `svgClip []`, `errors []`, mažiausias scenos tekstas 15,1 px. Atskiru playwright zondingu: 0 / 2 / 3 gurkšniai trijuose bandymuose, `simDone` įrašomas tik po trečio, dubenėlis pilnas antro pripylimo nepakeičia, Enter ant mygtuko veikia ir fokusas lieka (LL-32).

**Kaina ir ribos:** failo numeris ir `id` liko `45-zmogaus-saraso-tema`, nes pasiūlymo `target` yra būtent tas kelias — kitaip #106923 neužsidarytų. Po modulio `backlog` eilutė tapo `covered`, bet **ne todėl, kad tema programoje yra**: ją uždengė to paties vardo failas. Todėl liko:

- **#107215 / §2.7** — derintojas turi perrašyti §2.7 lentelę to paties failo konvencija (`| Tema | Būsena |`, kaip §2.2 ir §2.6); jei skyrius bus taisomas, modulį verta pervadinti į `45-vieno-pripylimo-neuztenka` su `renamed_from`, kad `id` nebeturėtų lentelės antraštės.
- **#107536 / #106266** — eilė turi atmesti eilutes be programos kodo (`sritis` tuščias, `outcome` — lentelės antraštė); šiandien patikra rodo, kad toks įrašas buvo vienintelis su `target` ir tuščiu `sritis`.

## Ideator, 2026-12-15 (#916): šiandien naujos temos nereikia

1 klasėje `content/lt/grade-01/index.json` turi **115 modulių** (9 kryptys), o `research/wiki/curriculum/backlog.json` rodo **51 poziciją: 50 covered / 1 partial / 0 missing**. Vienintelė `partial` eilutė `D:funkciniai-judesiai` turi `strand: null` ir `target: ""` — pagal vaidmens taisyklę (imti tik eilutes, kurių `target` ne „(be srauto)“) ji ne darbas moduliui, o ta pati struktūrinė spraga, jau užrašyta `:137`, `:196`, `:209`, `:331`, `:571`, `:597`. Todėl šiandien naujos temos nereikia ir pasiūlymas nerašytas.

Ką šiandien tikrinau iš naujo (kad nesikartotų tai, kas jau atsakyta):

| Kandidatas | Kur atsakyta | Šiandienos patikra |
|---|---|---|
| Dailės „spalvos ir atspalviai“ (`sources:13576–13584`) | spalvų maišymas = 2 kl. (`:110`, `:198`, `:211`) | `grep -rn -i "atspalv" content/lt/grade-01/daile/` → 1 eilutė, ir ji yra `06-monotipija-atspaudas.json:151` `sources` citata, ne modelis; modelis liktų maišymas (2 kl.) arba gradiento juostelė be kintamojo (gairių 2 klausimas) |
| Dailės kompozicija horizontaliame / vertikaliame lape (`:2717–2719`) | `:347`, `:367` | `grep -rn -i "horizontal\|vertikal" content/lt/grade-01/daile/` → 0 modelių; lapo kryptis lieka ta pati plokštuma kaip `21-erdvines-figuros`, o `05-rasta-kuria-zingsnis.json:142` jau cituoja A3 eilutę su horizontaliu/vertikaliu lapu |
| Ostinato / ritminis pritarimas dainai (`kti-dalykai-1-klase.md:38`, `sources:3553–3560`) | `:607` | ta pati dviejų sluoksnių mechanika kaip `02-ritmas-ir-perkusija` ir `03-klausymasis` (`melodija-ir-pritarimas`) — „daugiau to paties“ |
| 26.4.1 „daiktai juda tiesiai, lanku“ / „Kas juos priverčia judėti?“ (`sources:1557–1565`) | `:310`, `:534`, `:554` | oficiali 1 kl. tyrimo eiga (ritinys, rutulys, kiaušinio formos daiktas) išties neturi modelio, bet scena lieka ta pati nuožulnioji plokštuma kaip `17-judejimas`; sprendimas užrašytas kaip metodo autoriaus |

**Ką tai reiškia.** 1 kl. programa šiandien išsemta: likęs darbas yra ne naujų temų paieška, o sprendimai, kuriuos turi priimti žmogus ar kiti vaidmenys — (a) fizinio ugdymo kryptis, kad `D:funkciniai-judesiai` įgytų `strand`, (b) 2 klasės įjungimas, (c) 1 kl. užšaldymas `research/wiki/curriculum/backlog.md` su žyma, kad kasdienis ideatoriaus paleidimas nebeieškotų to, ko nėra (`:597`). Pakartoju nekurdamas naujo klausimo punkto — klausimas `:597` jau atviras ir laukia žmogaus atsakymo.

## Ideator, 2026-12-15 (#917): „iš dalies“ sąrašas patikrintas po vieną — naujos temos nereikia

Paleidimo promptas kasdien išvardija minimalias temas su žyma „iš dalies“ (žmogaus sąrašas), nors `backlog.json` rodo 50 covered / 1 partial / 0 missing. Kad kitas paleidimas to paties bloko nepraleistų dar kartą, šiandien patikrinau **kiekvieną** minimalaus sąrašo temą (`content/lt/grade-01/index.json`, 115 įrašų): ar yra modulis, kurio **branduolys** yra ta tema, o ne šalutinė citata. Visos jos turi branduolio modulį arba programos eilutės 1 klasei nėra.

| Žmogaus sąrašo tema („iš dalies“) | Branduolio modulis (`content/lt/grade-01/…`) | Verdiktas |
|---|---|---|
| Garsai ir raidės | `lietuviu-kalba/01-garsas-ir-raide`, `10-garsine-sandara` | branduolys yra; sąrašo žymė pasenusi |
| žodžių skiemenavimas | `lietuviu-kalba/02-skiemenu-jungimas` (rezultatai: „Skaitau žodį skiemenimis…“, „Pastebiu, kad žodis gali turėti vieną, du ar tris skiemenis“) | branduolys yra |
| Sakinio struktūra | `lietuviu-kalba/03-sakinio-zodziai` (D.3.3.1 „kas? ką veikia?“) | branduolys yra |
| Skaičiai iki dvidešimties | `matematika/04-skaiciu-tiese`, `05-desimtukas`, `19-simto-skaiciu-lentele` | branduolys yra; programa 1 kl. — iki 100 (`matematika-1-klase.md:17`) |
| Sudėtis ir atimtis | `matematika/22-sudetis-per-desimti`, `29-atimtis-per-desimti`, `33-trukstamas-demuo`, `34-dvizenklis-plius-dvizenklis` | branduolys yra |
| Plokštumos figūros | `matematika/06-figuros`, `18-taskas-tiese-spindulys-atkarpa`, `21-erdvines-figuros` | branduolys yra |
| Pinigai ir monetos | `matematika/14-pinigai` | branduolys yra |
| Laikas ir laikrodis | `matematika/15-laikas`, `20-laikas-12-ir-24-val` | branduolys yra |
| Ilgio matavimas | `matematika/25-ilgis-ir-vienetas` | branduolys yra |
| Gyvoji gamta | `pasaulio-pazinimas/20-kas-gyvas`, `39-bendri-gyvu-organizmu-pozymiai`, `09-augalo-gyvenimas`, `22-medziai-krumai-zoles`, `41-augalo-dalys` | branduolys yra |
| Saugaus eismo taisyklės | — | 1 kl. programoje nėra (`:77`); eilutė iš vyresnių klasių integracijos lentelės |
| Veiksmų algoritmas | `matematika/24-komandu-seka` („Kiekviena komanda pradeda ten, kur baigėsi ankstesnė“) | branduolys yra |
| Klasės ir šeimos taisyklės | `dorinis-ugdymas/01-susitarimas-ir-zaidimas`, `pasaulio-pazinimas/40-as-ir-mano-seima` | branduolys yra |
| Pirminės spalvos | `daile/01-spalva-ir-nuotaika`, `04-deme-ir-fonas` | branduolys yra; spalvų maišymas — 2 kl. (`:110`) |
| Popieriaus lankstymas | `technologijos/03-lankstymas-ir-karpiniai`, `15-popieriaus-forma-duoda-tvirtuma` | branduolys yra (sluoksniai ir forma, ne ašis) |
| Medžiagų savybės | `technologijos/02-medziagu-bandymas`, `12-kieta-dar-nereiskia-tvirta`, `13-minksta-dar-nereiskia-plastiska` | branduolys yra |
| Garso savybės | `muzika/01-garso-aukstis`, `lietuviu-kalba/06-garso-trukme`, `muzika/06-garso-isgavimas` | branduolys yra |
| Ritmas ir perkusija | `muzika/02-ritmas-ir-perkusija` | branduolys yra |

Atmesti kandidatai šiandien (kad nesikartotų): „paltas šildo“ / drabužių sezonas (temperatūra 1 kl. nepriskirta, `:112`); elektros saugumo modulis (rozetė jau `01-elektros-grandine` `teacher.misconceptions` ir `07-elektronika` `teacher.offline`); abėcėlės tvarka (1 kl. pasiekimo kodo nėra, rašyba — 3 kl.); ritmo/tempo žanrai (dubliuoja `05-lopsine-marsas-sokis`).

Todėl šiandien naujos temos nereikia ir pasiūlymo failas nerašytas. Sprendimas, kurio trūksta, nesikeičia: arba fizinio ugdymo kryptis, arba 2 klasės įjungimas, arba 1 kl. užšaldymas (`:597`).

## Metodininkas, 2026-12-15 (#918): 22 ir 29 `teacher.goal` žada daugiau, negu jų `sim.config` rodo

Tikrindamas 22 ir 29 modelius pastebėjau du neatitikimus, kurie liečia ne vieną modulį ir kurių akimis nepamatai. Abu yra to paties tipo: mokytojo blokas ir `svietimas1` nurodo skaičius, kurių vaikas simuliacijoje pamatyti negali.

| Modulis | Ką sako `teacher.goal` / `svietimas1` | Ką rodo `sim.config` | Matuota |
|---|---|---|---|
| `22-sudetis-per-desimti` | „taikyti tai vienaženkliams (8 + 5) ir dviženkliui su vienaženkliu (16 + 7)“; `svietimas1` — „užduotys tikrina strategijos pritaikymą (9 + 6, 16 + 7)“ | `first [7, 8, 9]`, `second [4, 5, 6]`, vienas dešimtukas → didžiausia suma **15**; 16 + 7 egzistuoja tik **penktoje (papildomoje) užduotyje** (`22-sudetis-per-desimti.json:90`), o jos užuomina „Kiek trūksta nuo 16 iki 20?“ remiasi dvidešimtuku, kurio modelis nerodo | `json.load`: max(first) + max(second) = 9 + 6 = 15; `grep` „16 + 7“ → viena eilutė (`:90`) |
| `29-atimtis-per-desimti` | „atlikti 13 − 9, 12 − 8, 14 − 8 ir 16 − 9“ | `whole: 13, ten: 10, take: 9` — vienas fiksuotas atvejis; 12 − 8, 14 − 8 ir 16 − 9 yra **užduotyse** (`:43`, `:50`, `:64`), bet modelis jų neparodo | `json.load` → `{'whole': 13, 'ten': 10, 'take': 9}` |

**Ką tai reiškia.** Antrasis programos atvejis (dviženklis + vienaženklis per dešimtį) platformoje neturėjo modelio, tik dvi užduotis — tai išspręsta metodu M-23 (`research/wiki/grades/01/metodai.md`, `agents/proposals/2026-12-15-metodininkas-dvizenklis-plius-vienazenklis.json`, modulis 43). Bet **22 ir 29 tekstus reikia suderinti su modeliu**: arba `teacher.goal` ir `svietimas1` nebesižada 16 + 7 (tada 22 modelis lieka toks, koks yra, o 16 + 7 siunčiama į 43), arba 22 modelis gauna porą su 16 + 7 — bet tai jau antras dešimtukas, kuris prieštarautų 22 vieno dešimtuko sandarai. Siūliau pirmąjį kelią: **tekstus taisyti, modelio neplėsti**. Pasirinkimas lieka kūrėjui / programos derintojui, todėl čia užrašyta, o ne padaryta.

## Ideator, 2026-12-16 (#938): trys naujos temos iš 1 kl. programos teksto

Eilė tuščia (`backlog.json`: 46 covered / 1 partial / 0 missing; `D:funkciniai-judesiai` turi `target: ""`), todėl temos imtos ne iš eilės, o iš programos vietų, kurių jokia branduolio modulio neturi:

1. `agents/proposals/2026-12-16-ideator-asmens-duomenys.json` → `content/lt/grade-01/dorinis-ugdymas/03-asmens-duomenys.json`. 1–2 kl. skaitmeninė F3.3 „Saugo asmens duomenis ir skaitmeninę tapatybę, pateikia pavyzdžių ir juos aptaria“ (`sources:12923–12924`) + 1–2 kl. užduotis dėl adreso, kurio „negalima skelbti viešai“ (`:40883`); `metodai.md:1385` pats palieka šią poziciją „atskiram moduliui“. Target laisvas, `grep „asmens duomen“ content/lt/grade-01/` → 2 eilutės, abi kitų modulių pastabos.
2. `agents/proposals/2026-12-16-ideator-saugu-nesaugu.json` → `content/lt/grade-01/dorinis-ugdymas/04-saugu-nesaugu.json`. Etikos 1 kl. oficiali užduotis A3 „Saugu-nesaugu“ (`sources:30147–30149`, A3.4 „moka pasakyti „ne“, „stop““ `:30222`); modelis „tas pats miškas, kas su tavimi“ (situacijos 2, 3, 10 — `:30166–30174`). Nuo pasaulio modulių 25/38/43 skiriasi: ten traumos priežastis, apsauga, pagalbos eiga, ne saugumo priklausymas nuo šalia esančio suaugusiojo ir ne atsakymas „ne, stop“.
3. `agents/proposals/2026-12-16-ideator-nulis-yra-skaicius.json` → `content/lt/grade-01/matematika/44-nulis-yra-skaicius.json`. Programos pirma eilutė „Skaičiai nuo 0 iki 100“ (`:33739–33740`); nuostata fiksuota `33-trukstamas-demuo.json:94` („nulis netinka — 0 + 18 atrodo kaip klaida“). Ankstesnis atmetimas (`:535`) įvardijo nuostatos stoką; dabar ji yra modulyje, todėl siūloma kurti nauju modeliu (tuščias krepšys → 0 tiesėje).

**Atmesta šiandien (kad nesikartotų):** ketvirtoji garso savybė (`:15`, `:538`), simetrija (`:327`), laiko kryptis vakar/šiandien/rytoj (`:349`), asmenvardžių rašyba (`:328`, `:553`), orai / higiena / nusiraminimo būdai (`:63–:69`), saugaus eismo taisyklės (`:77`), matematinis nulis be naujo modelio (peržiūrėta — žr. #3), 26.4.1 „tiesiai, lanku“ (`:534`), drabužių sezoniškumas (`:111`), maisto grupavimas (`:112`), dailės kompozicija (`:347`), virtualumo taisyklių sąrašas (`:89`, bet 02-virtualumas sukurtas su modeliu).

**Patikra:** visi trys `target` failai neegzistuoja (`test -e` → 1), `validate_content.py --grade 1` → 0 klaidų, 0 įspėjimų. Struktūrinė `D:funkciniai-judesiai` spraga nekeičiama — ji lieka žmogaus sprendimui (fizinio ugdymo kryptis).

## Ideator, 2026-12-16 (#939): viena nauja tema ir septyni patikrinti kandidatai

**Pasiūlyta viena:** `agents/proposals/2026-12-16-ideator-skulptura-turi-daug-pusiu.json` → `content/lt/grade-01/daile/07-skulptura-turi-daug-pusiu.json`. Dailės 1–2 kl. reikšminiai žodžiai dailės rūšį „skulptūra“ apibūdina kaip erdvinį kūrinį (`sources:13565`, `:13585`), o 1 kl. pavyzdinis ciklas numato lipdymą iš molio ir plastilino (`:2638`, `:2679–:2680`). Platformoje iš šios programos dalies buvo likęs tik `02-erdvines-raides` (dalys vs puošyba), todėl modelis ima kitą to paties pavyzdžio aspektą: tą patį molio daiktą reikia apžiūrėti iš kelių pusių, o paveikslą — ne. Nuostata „skulptūra yra paveikslas su iškiliomis vietomis, užtenka žiūrėti iš priekio“ griuvusi: pasukus atsiranda informacija, kurios paveiksle nėra.

**Kandidatai, kurie atrodė kaip spragos, bet krito** (rašau tam, kad kitas paleidimas neperkartotų to paties darbo):

| Kandidatas | Šaltinis | Kodėl netinka |
|---|---|---|
| Etikos 1 kl. užduotis D2 „Kodėl svarbu rūpintis gyvūnais?“ | `sources:31119–31163` | Modelį jau turi `45-zmogaus-saraso-tema` (dubenėlio vanduo, priežiūros ciklas) ir `39-bendri-gyvu-organizmu-pozymiai`; likusi užduoties dalis „įvardija naudą“ yra pokalbis, o „5 taisyklės“ — sąrašas be kintamojo (gairių 2 klausimas). |
| Etikos 1 kl. užduotis D1 „Kodėl svarbu rūpintis augalais?“ | `sources:31080–31118` | Tą pačią programos poziciją jau dengia `44-augalas-naudingas-ne-tik-maistu` (trys naudos iš vieno kamieno). |
| Etikos 1 kl. užduotis C3/D3 „Brangus saldainio popierėlis“ (šiukšlinimas) | `sources:30896–30960`, `:31164–31290` | Kumuliacinė pasekmė jau sumodeliuota: `23-ismestas-daiktas-nedingsta` (krūva auga po kiekvieno „Išmesiu“) ir `35-gamtos-istekliai-tarsa-tausojimas` (kas suyra per metus, kas ne). Trečias modelis būtų „daugiau to paties“ (5 klausimas). |
| Etikos 1 kl. užduotis D4 „Kaip gyvena gyvūnai — pasakų veikėjai ir gyvūnai miške?“ | `sources:31291–31350` | Užduotis prašo palyginti antropomorfizuotą ir tikrą gyvūną, o tai geras paveikslas su dviem pusėmis, ne modelis: kintamasis (pasaka / tikrovė) neturi pasekmės, kurią vaikas pats sukeltų. Gairių 2 klausimas. |
| Talpa / tūris (litras) kaip atskiras matavimas | `sources:9013`, `:33839`, `:34292` | 1 kl. matavimai programoje yra ilgis, masė ir laikas (`matematika-1-klase.md:139`, `:227`); „litras“ dokumente pasitaiko tik kaip netinkamas variantas 4 kl. maršruto tyrime (`:9013`), o „Ilgis, plotas, tūris“ prasideda 4 kl. (`:33839`). Skysčių tūrio tvermės modelis būtų ir amžiaus ribos kirtimas (LL-23). |
| Saugaus eismo taisyklės (žmogaus sąraše „iš dalies“) | `sources:8157`, `:22801` | `14.4 Saugus elgesys` yra 30 % pamokų pasiūlymų lentelėje kartu su KMI ir statistinių duomenų analize (aukštesnės klasės), o šviesoforas dokumente naudojamas tik kaip „jei–tai“ pavyzdys informatikai (`:22801`). 1 kl. programos temos nėra — tai tebelieka struktūrine spraga, fiksuota `klausimai.md:77`. |
| Garso → skiemens → žodžio → sakinio hierarchija viename modelyje | `lietuviu-kalba-1-klase.md:39–45` | Pati wiki fiksuoja, kad skiemens lygmens 1–2 kl. pasiekimų apraše nėra (`:39749–39766`), o `02-skiemenu-jungimas` jau yra; be to, tai kelių lygmenų sąvoka viename modulyje — P1 ir T1.2 draudžia. |

**Ką tai reiškia eilei.** `backlog.json` (`2026-12-15T20:51:28`) rodo 46 covered / 1 partial / 0 missing; vienintelė `partial` eilutė `D:funkciniai-judesiai` turi `strand: null` ir `target: ""` — tai ta pati struktūrinė spraga, ne modulio darbas. Užvakar rasti trys temos pasiūlymai (#118218–#118220: dorinis 03, dorinis 04, matematika 44) tebėra eilėje, todėl šiandien pridėtas ketvirtas, o ne trys nauji. Kitam paleidimui lieka ne naujų temų paieška, o tie patys trys žmogaus sprendimai: fizinio ugdymo kryptis, 2 klasės įjungimas arba 1 kl. užšaldymas (`klausimai.md:597`).

## Ideator, 2026-12-17 (#963): naujos temos nereikia; du eilės įrašai jau turi failus, du sustabdyti

Šiandien naujos temos nereikia. `research/wiki/curriculum/backlog.json` (`generated 2026-12-16T20:52:28`) rodo 47 pozicijas — **46 covered / 1 partial / 0 missing**; vienintelė `partial` eilutė `D:funkciniai-judesiai` neturi `strand` ir `target` (ta pati struktūrinė spraga: `:137`, `:196`, `:209`, `:331`, `:571`, `:597`). `content/lt/grade-01/index.json` šiandien turi **118 modulių**. Žmogaus sąrašo „iš dalies“ eilutės jau patikrintos vakar po vieną (`:745–769`) ir sąrašas nepakito — kiekviena jų turi branduolio modulį arba jos 1 kl. programoje nėra.

**Ko šiandien nepasirinkau (kad kitas paleidimas neperkartotų):**

- **Sutartinė / kanonas kaip dviejų balsų modelis** — 1–2 kl. sąvokų sąraše tėra žodis „sutartinė“ (`sources/pradinio-bp-rekomendacijos-2024.txt:13930`); pats dvibalsis dainavimas („kanonai… sutartinės, dainos su burdono pritarimu“) ir planas „Daugiabalsis dainavimas. (burdonas, kanonas; sutartinė)“ yra **3–4 klasės** bloke (skyriaus riba `:19957`, eilutės `:19960`, `:19982–:19985`, `:19996`). → LL-23.
- **Muzikinės struktūros: 4–6 gaidų melodiniai dariniai** (`:19997–:19998`) — tas pats 3–4 kl. blokas, o 1–2 kl. plane tie patys 4–6 gaidų dariniai priskirti **2 klasei** (`:19891–:19892`: „2–3 gaidų motyvų ir melodijų (1 kl.), (trumpų 4–6 gaidų melodijų 2 kl.)“). 1 kl. trijų gaidų kombinacijas jau dengia `muzika/04-dermes-garsai`. → LL-23 + dublikatas.
- **Metro samprata (dvejiniai / trejiniai metrai)** (`:19917`, 1–2 kl. planas) — `muzika/08-takta-sudaro-kirtis` `sim.config` jau turi `groupSizes: [2, 3]` ir sakinį „Perjunk grupę po du, paskui po tris“. Antras modulis būtų tas pats modelis → gairių 5 klausimas.
- **Gamtos ir žmogaus garsai (tyla vs triukšmas)** (`:19926–`) — `muzika/02-ritmas-ir-perkusija` jau turi kortelę „Tyla“ ir praplėtimo užduotį apie tylą; atsakyta `:606`.

**Ką šiandien išmatavau apie eilę (ne ideatoriaus taisymo sritis, bet trukdo kitam paleidimui):**

1. **#118218 ir #118219 jau turi failus repo, bet eilėje tebėra `blocked`.** `test -e`: `content/lt/grade-01/dorinis-ugdymas/03-asmens-duomenys.json` yra, `content/lt/grade-01/matematika/44-nulis-yra-skaicius.json` yra. Pirmąjį sukūrė #952 (`f4281c54`), kuriame deklaruota tik `ĮGYVENDINTA: #118881` (`agents/log/kurejas-2026-12-16T2052.md:239`); antrasis pateko per sisteminį likutį `d4fbce69` po atmesto #941 — jo log'e deklaracija `ĮGYVENDINTA: #118219` yra (`agents/log/kurejas-2026-12-16T0937.md:217`), bet commit'o nebuvo, nes runas atmestas. `agents/runs.db` abiem atvejais — `blocked`: kūrėjas jų nebelaiko, bet ir neuždaro. Šeima: `:591` (deklaracija ne tame tekste) ir `:495` (target numeris pasensta).
2. **#118220 (`dorinis-ugdymas/04-saugu-nesaugu.json`) ir #118550 (`daile/07-skulptura-turi-daug-pusiu.json`) sustabdyti po atmesto kūrėjo bandymo.** #941 (`agents/log/kurejas-2026-12-16T0937.md`) ir #944 (`agents/log/kurejas-2026-12-16T1040.md`) turėjo `turinys: OK`, bet `garsas: KLAIDA` — garsas nebuvo sugeneruotas, todėl pakeitimai atversti (`agents/work/_reverted/20261216T093737`, `…20261216T110843`). Failų nėra (`test -e` → nėra). `scripts/kurejas_queue.py` blokuotų į eilę nemeta be `--retry-blocked`, o to niekas nepadarė. Pasiūlymai neprasti — juos atblokavus kūrėjas turėtų darbą; spręsti turi kuratorius / sistemos architektas.

Todėl šiandien naujos temos nereikia ir pasiūlymo failas nerašytas: eilėje jau du temos pasiūlymai su dar nesukurtais failais, o naujų 1 kl. programos pozicijų nėra. Vartai: `validate_content.py --grade 1 --strict` 0 klaidų / 0 įspėjimų; `check_audio.py` 4670 tekstų / 9340 įrašų, 0 trūkstamų.

## Ideator, 2026-12-17 (#964): naujos temos nereikia; 10 iš 16 „blocked“ pasiūlymų tikslas jau yra indekse

Šiandien naujos temos vėl nereikia. `research/wiki/curriculum/backlog.json` (`generated 2026-12-16T20:52:28`) rodo 47 pozicijas — **46 covered / 1 partial / 0 missing**; vienintelė `partial` eilutė `D:funkciniai-judesiai` neturi `strand` ir `target` (`(be srauto)`), tai ta pati struktūrinė spraga (`:137`, `:196`, `:597`). `content/lt/grade-01/index.json` turi **118 modulių** (9 srautai). Žmogaus sąrašo „iš dalies“ eilutės patikrintos po vieną (`:745–769`) ir sąrašas nepakito.

**Ką papildomai patikrinau šiandien** (1 kl. programos vietas, kurios wiki dar pažymėtos kaip be modulio):

- `lietuviu-kalba-1-klase.md:143` (D.1.3.1) — uždaro `lietuviu-kalba/07-balsiai-ir-priebalsiai`; `:144` (B.2 veikėjas) — `14-veikejas-pagal-teksta`. Abu teiginiai wiki pasenę, jau užrašyti `:274–275` — šiandien tik patvirtinta, kad moduliai yra indekse.
- `matematika-1-klase.md:81–86` (finansinis raštingumas) — dengia `matematika/14-pinigai` (`sim.config.component: pinigine-ir-kaina`).
- Tautinis kostiumas — atmestas `:552`; šešėlio savarankiškos temos 1 kl. programoje nėra (`pasaulio-pazinimas-1-klase.md` §2.2, 10 pozicijų).

Naujų kandidatų, kurie atitiktų ir programą, ir amžių, ir turėtų vieną klaidingą nuostatą su matoma pasekme, neradau, todėl `agents/proposals/` failo nerašau.

**Naujas matavimas apie eilę (ne ideatoriaus taisymo sritis).** `agents/runs.db` šiandien: **16 `blocked`** (be jų 296 `done`, 18 `new`, 10 `obsolete`). Iš 16 `blocked` **10** jau turi tikslą, kuris yra `content/lt/grade-01/…json` ir stovi `content/lt/grade-01/index.json`: #14726, #36408, #72707, #97655, #103157, #111715, #113975, #118218, #118219, #121201. Trys iš jų — **#72707, #97655, #103157** — savo `note` lauke jau sako „Pasiūlymas #… jau įgyvendintas (… sukurtas …)“, o `status` vis tiek `blocked`. Failo neturi tik **3** iš 16: #36240 (`technologijos/04-elektronika.json`; programos poziciją `D:elektronika` šiandien dengia `01-elektros-grandine` ir `07-elektronika`), #118220 (`dorinis-ugdymas/04-saugu-nesaugu.json`) ir #118550 (`daile/07-skulptura-turi-daug-pusiu.json`) — pastarieji du yra tie patys, kurių pakeitimai atversti po #941/#944 (`:828–829`). Ideatoriaus šeimos keturi (visi `tema`): du su failu indekse (#118218, #118219), du be failo (#118220, #118550). Kol eilė `blocked` įrašo neuždaro net tada, kai jo paties `note` sako „jau įgyvendintas“, kūrėjas to paties darbo negauna, o klausimas „ką daryti su išsemta 1 kl. padengtimi“ (`:597`) nesikeičia — spręsti turi kuratorius / sistemos architektas.

Vartai: `validate_content.py --grade 1 --strict` 0 klaidų / 0 įspėjimų.

## Ideator, 2026-12-18 (#984): naujos temos nereikia; vienintelis nesukurtas temos pasiūlymas — #118550, ir jis `blocked`

Šiandien naujos temos nereikia. `research/wiki/curriculum/backlog.json` (`generated 2026-12-17T20:52:28`, `modules_now: 119`) rodo **47 pozicijas: 46 covered / 1 partial / 0 missing**; vienintelė `partial` eilutė `D:funkciniai-judesiai` neturi `strand` ir `target` — ta pati struktūrinė spraga (`:137`, `:196`, `:597`). `content/lt/grade-01/index.json` šiandien turi **119 modulių** (9 kryptys). Žmogaus sąrašo „iš dalies“ eilutės patikrintos po vieną (`:745–769`) ir sąrašas nepakito.

**Kas pasikeitė nuo #964 (šiandien išmatuota):**

- **#118220 (`dorinis-ugdymas/04-saugu-nesaugu.json`) dabar turi failą** — sukurtas #976 (`282d01ce`), indekse yra; tai ir vienintelis modulių skaičiaus prieaugis 118 → 119. Eilėje jis vis tiek `blocked` (16 → 16 `blocked`).
- **Ideatoriaus `tema` šeimoje liko vienas neuždengtas tikslas — #118550** (`daile/07-skulptura-turi-daug-pusiu.json`; `test -e` → nėra, `daile/` 01–06). Jis `blocked` po #944 revert (`:828–829`), o `scripts/kurejas_queue.py` `blocked` į eilę nemeta be `--retry-blocked`. Kiti trys ideatoriaus `tema` pasiūlymai (#118218, #118219, #118220) jau turi failus indekse.
- **11 iš 16 `blocked` pasiūlymų tikslas jau yra repo** (anksčiau #964 matavo 10 iš 16 — prieaugis yra #118220). Trys (#72707, #97655, #103157) `note` jau sako „įgyvendintas“, `status` vis tiek `blocked`. Failo neturi keturi: #36240 (`technologijos/04-elektronika.json`; poziciją dengia `01-elektros-grandine` ir `07-elektronika`), #118550 ir #5834/#113977 (`assets/js/sims/…` — ne `content/` tikslai).

**Ką šiandien papildomai tikrinau** (kad nesikartotų tai, kas jau atsakyta):

- Kalendorius / savaitės dienos / mėnesių tvarka — `research/wiki/curriculum/pasaulio-pazinimas-1-klase.md:150`: kalendorinis metų ratas yra 3–4 kl. muzikos projekte, 1 kl. pozicijos nėra → LL-23.
- Gyvenimo įgūdžių dalyko turinys — `kti-dalykai-1-klase.md:87`: „Gyvenimo įgūdžių ugdymas. Medžiaga rengiama.“ Pilno 1 kl. turinio nėra (tik emocijų eilutė `:150`), tad naujos temos šaldyti nėra iš ko → `[PATIKRINTI]`.
- `1-klases-temų-žemėlapis.md` 40 vienetų — kiekviena eilutė turi modulį tarp 119 (trūksta tik `Fizinis ugdymas / Funkciniai judesiai`, `:77` — ta pati `(be srauto)` spraga).

**Verdiktas.** Naujų 1 kl. programos pozicijų, kurios turėtų vieną klaidingą nuostatą ir matomą pasekmę, nebeliko; eilėje jau yra nesukurtas temos pasiūlymas #118550, jo neprastumti yra kuratoriaus / sistemos architekto sprendimas (`:597`, `:964`). Pasiūlymo failas todėl nerašytas.

Vartai: `validate_content.py --grade 1 --strict` → 0 klaidų, 0 įspėjimų, rc 0.

## Ideator, 2026-12-18 (#985): naujos temos nereikia; eilė nepajudėjo

Šiandien naujos temos nereikia. Matuota: `research/wiki/curriculum/backlog.json` (`generated 2026-12-17T20:52:28`) — **47 pozicijos: 46 covered / 1 partial / 0 missing**; vienintelė `partial` (`D:funkciniai-judesiai`) neturi `strand` ir `target` (`(be srauto)`, ta pati struktūrinė spraga `:137`). `content/lt/grade-01/index.json` — **119 modulių**, 9 kryptys. Nuo #984 skaičiai nepakito.

**Kas patikrinta papildomai** (dvi žmogaus sąrašo „iš dalies“ eilutės, kad kitas paleidimas nekartotų):

- **Sakinio struktūra** — `lietuviu-kalba/03-sakinio-zodziai` jau turi branduolį: `concept.steps` sako „Žodžiai gali stovėti ir kita tvarka. Veikėjas ir veiksmas nesikeičia“, o `teacher.misconceptions` mini klaidingą nuostatą „Vaikas mano, kad kita žodžių tvarka yra klaida“ (`03-sakinio-zodziai.json:20, :121`). Antras modulis tą patį modelį tik kartotų (gairių 5 klausimas).
- **Ilgio matavimas** — `matematika/25-ilgis-ir-vienetas` dengia vieneto kintamąjį (`concept.big_idea`), o liniuotės skalė ir matavimas nuo nulio yra 2 kl. (klausimai `:52`: „modelis turėtų būti „tas pats ilgis, skirtingas vienetas — skirtingas skaičius“, o ne liniuotės skalė (LL-23)“). Liko atmesta.

**Eilė.** `agents/runs.db`: 16 `blocked` (303 `done`, 18 `new`, 10 `obsolete`). Ideatoriaus `tema` šeimoje keturi `blocked`: #118218, #118219, #118220 jau turi failą `content/lt/grade-01/…json` ir stovi indekse, tik #118550 (`daile/07-skulptura-turi-daug-pusiu.json`) neturi (`test -e` → nėra). Naujų temos pasiūlymų nerašyta, nes #118550 jau eilėje, o jo neprastumti — kuratoriaus / sistemos architekto sprendimas (`:597`).

Vartai: `validate_content.py --grade 1 --strict` → 0 klaidų, 0 įspėjimų, rc 0. `validate_content.py` patikrino 119 modulių.

## Ideator, 2026-12-19 (#1005): šiandien naujos temos nereikia; A:kalbos-vartojimo-tyrimas uždarytas, backlog.json atsilieka vienu moduliu

Matuota: `content/lt/grade-01/index.json` — **121 modulis**, 9 kryptys (nuo #985 +2: `lietuviu-kalba/20-kalbos-vartojimo-tyrimas` ir `daile/07-skulptura-turi-daug-pusiu`). `research/wiki/curriculum/backlog.json` (`generated 2026-12-18T20:52:28`, `modules_now: 120`, `curriculum_positions: 47`) vis dar rodo **45 covered / 2 partial / 0 missing**. Jo dvi `partial` eilutės:

- `A:kalbos-vartojimo-tyrimas` — `target` `content/lt/grade-01/lietuviu-kalba/20-kalbos-vartojimo-tyrimas.json` **jau yra** (`test -e` → 0, indekse, `sources` cituoja D.5.2). Modulis sukurtas #999 (`8e3408f6`) jau po backlog pergeneravimo, tad eilutė faktiškai `covered`, tik backlog to dar nerodo. Backlog pergeneravimas atnaujintų eilutę; jis ne ideatoriaus darbas, todėl tik užfiksuota, kad kitas paleidimas šios eilutės nelaikytų darbu.
- `D:funkciniai-judesiai` — `strand: null`, `target: ""` (`(be srauto)`, ta pati struktūrinė spraga `:137`, `:597`).

**Eilė.** `agents/runs.db`: 16 `blocked`, 310 `done`, 17 `new`, 10 `obsolete`. Visi keturi ideatoriaus `tema` pasiūlymai — #118218, #118219, #118220 ir **#118550** — dabar turi failą `content/lt/grade-01/…json` ir stovi indekse (`07-skulptura-turi-daug-pusiu.json` sukurta #1000, `166409fe`); atvirų ideatoriaus tikslų neliko. Vienintelis atviras `grade-01` `content/` tikslas be failo — #36240 (`technologijos/04-elektronika.json`, `sistemos-architektas`), o programos poziciją `D:elektronika` dengia `01-elektros-grandine` ir `07-elektronika`.

**Verdiktas.** Naujų 1 kl. temų su aiškia klaidinga nuostata ir matoma pasekme nebeliko; pasiūlymo failas nerašytas.

Vartai: `python3 scripts/validate_content.py --grade 1 --strict` → 0 klaidų, 0 įspėjimų, rc 0, patikrino 121 modulį.


## Ideator, 2026-12-19 (#1006): pasiūlyta „Pirminės spalvos“ (dažų maišymas); žmogaus sąrašas ir backlog nesutaria

Šiandien pateiktas vienas temos pasiūlymas — `agents/proposals/2026-12-19-ideator-du-dazai-gimdo-nauja-spalva.json` (target `content/lt/grade-01/daile/08-du-dazai-gimdo-nauja-spalva.json`). Pagrindas: `docs/SVIETIMAS-1-GAIRES.md` §4 penki klausimai visi „taip“; 1–2 kl. dailės programa tiesiogiai reikalauja „maišyti įvairias spalvas tarpusavyje… išgauti naujų spalvų (1-2 klasė)“ (`sources/pradinio-bp-rekomendacijos-2024.txt:10732–10734`, Dailė, tarpdalykinė tema 14.4). `content/lt/grade-01/daile/` yra 01–07; `grep -rn -i "maiš" content/lt/grade-01/daile/` → 0; joks esamas dailės modulis neturi maišymo modelio (`01-spalva-ir-nuotaika` — formos nuotaika, `04-deme-ir-fonas` — matomumas).

**Nesutarimas (gairių 2c).** Žmogaus sąrašas „Pirminės spalvos“ žymi „iš dalies (01-spalva-ir-nuotaika, 04-deme-ir-fonas)“, bet `research/wiki/curriculum/backlog.json` (`generated 2026-12-18T20:52:28`, 47 pozicijos) tokios eilutės neturi — jos 45 `covered` sąraše „Pirminės spalvos / spalvų maišymo“ nėra, o `1-klases-temų-žemėlapis.md` Dailės skyriuje įrašytas tik „Erdvinės raidės“. `kti-dalykai-1-klase.md:15` dailės pasiekimų sritys pažymėtos `[PATIKRINTI]`, tad dailės programos pozicijų backlog neapima. Pagal 2c laikyta PROGRAMOS PADENGTIS bloko, bet 2b + 1 punktas (minimalus sąrašas — apatinė riba) leido rašyti pasiūlymą: tai ne to paties modelio kartojimas, o oficialios programos teksto eilutė be modulio. Backlog pergeneravimą turi spręsti sistemos architektas.

**Saugaus eismo taisyklės (žmogaus sąrašas: „iš dalies (01-susitarimas-ir-zaidimas, 07-desningumai)“).** Formalios 1 kl. programos pozicijos „saugus eismas“ nerasta: eismas dokumente minimas tik kaip plakato pavyzdys (`sources/pradinio-bp-rekomendacijos-2024.txt:7633`, dengia `lietuviu-kalba/05-plakatas-ir-informacija` su plakatu „Saugus kelias į mokyklą“), kaip 1 kl. matematikos JEI–TAI pavyzdys „jei dega žalia šviesoforo šviesa, tai eik“ (`:22801`, dengia `matematika/35-logines-operacijos-ir-arba-ne` ir `24-komandu-seka`) ir kaip 1–5 kl. mokymo priemonių sąrašo animuotas filmukas (`:26038`, `:26046`). Modulis apie perėjimą per gatvę dublikuotų 05-plakatas ir JEI–TAI modelį be savo programos kodo, todėl nerašytas. Jei žmogus nori atskiro saugaus eismo modulio, reikia programos punkto — klausiama čia.

Vartai: paleisti po pasiūlymo failo įrašymo (žr. ataskaitą).
