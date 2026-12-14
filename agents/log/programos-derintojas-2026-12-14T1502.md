# programos-derintojas — 2026-12-14T1502

- paleidimas: #899 (manual)
- trukmė: 1323s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/wiki/curriculum/pasaulio-pazinimas-1-klase.md
│ @@ -43,8 +43,12 @@
│
│  Dokumentas 1 klasei tiesiogiai priskiria vieną temą — iš etikos sąsajų lentelės:
│
│ -> „7. **Pilietinės visuomenės savikūra.** Ugdant šią temą svarbu atkreipti dėmesį, kad vaikas suprastų **bendruomenių skirtingumus**… **1 kl.** Šiame etape vaikas mokosi **atpažinti skirtingas bendruomenes, religijas, aplinkas**, susipažįsta su jų išskirtinumu ir **tolerancijos kitybei** reiškiniu. Tokiai veiklai būdinga **situacinė diskusija, refleksija**.“
│ -> — *Etika, tarpdalykinių ir turinio temų sąsajos, 1–4 klasėms*
│ +> „7. **Pilietinės visuomenės savikūra.** Ugdant šią temą svarbu atkreipti dėmesį, kad vaikas suprastų **bendruomenių skirtingumus, aptariant skirtingus pavyzdžius**. **1 kl.**“
│ +> „Šiame etape vaikas mokosi **atpažinti skirtingas bendruomenes, religijas, aplinkas**, susipažįsta su jų išskirtinumu ir **tolerancijos kitybei** reiškiniu. Tokiai veiklai būdinga **situacinė diskusija, refleksija**. **2 kl.**“
│ +> „Nagrinėjamas klausimus apie kitas religines, tautines, socialines bendruomenes… **3–4 kl.**“
│ +> — *Etika, tarpdalykinių ir turinio temų sąsajos, 1–4 klasėms* (`sources/pradinio-bp-rekomendacijos-2024.txt:7057–7067`)
│ +
│ +**Pataisyta 2026-12-14 (programos-derintojas #899).** Ankstesnė šio skyriaus versija visas tris eilutes citavo kaip **1 kl.** sakinį. Šaltinyje klasė stovi **eilutės gale**, o ne pradžioje: 1 kl. yra tik „bendruomenių skirtingumus, aptariant skirtingus pavyzdžius“ (:7060), o „religijos, aplinkos, tolerancijos kitybei“ yra **2 kl.** (:7061–7063) ir „kitos religinės, tautinės, socialinės bendruomenės“ — **3–4 kl.** (:7064–7067). Tai ta pati defekto šeima kaip LL-158 (citata teisinga, bet paimta iš kitos klasės pastraipos): citata vartams atrodė tvarkinga, nes sakinys dokumente tikras — tik ne toje klasėje.
│
│  Kitos temos dokumente priskirtos kitoms klasėms: „Aš ir mano šeimos istorija“ (projektas, be klasės nuorodos), „Praeitis, dabartis ir ateitis“ (socialinis tyrimas), „Verslas ir verslumas“ (verslo planas — akivaizdžiai ne 1 kl.).
│
│ research/wiki/curriculum/pasaulio-pazinimas-1-klase.md
│ @@ -58,7 +58,7 @@
│
│  - Prisistatyti ir papasakoti apie save bei šeimą (šalia dokumento pateiktos atvejo analizės: berniukas, besiruošiantis eiti į mokyklą, ir klausimai „Kaip jautėtės, kai ruošėtės lankyti mokyklą?“, „Ar sunku prisistatyti kitiems?“ — *Visuomeninis ugdymas, Pasiūlymai veikloms*).
│  - Atpažinti savo artimiausią aplinką (mokykla, kiemas, gatvė, biblioteka) ir joje esančius objektus.
│ -- Atpažinti skirtingas bendruomenes ir jų išskirtinumą.
│ +- Suprasti bendruomenių skirtingumus per konkrečius pavyzdžius (religijų ir aplinkų lyginimas — 2 kl., §1.3).
│  - Klausytis, klausti, dalyvauti situacinėje diskusijoje.
│
│  ## 2. Gamtos mokslai
│ research/wiki/curriculum/pasaulio-pazinimas-1-klase.md
│ @@ -193,7 +193,7 @@
│  - [ ] Paaiškina, iš ko atsirado paprastas daiktas (popierius, stiklas, plastikas) ir kaip jį tausoti.
│  - [ ] Skiria mechaninius ir elektrinius daiktus; pasako, kad prietaisui reikia energijos.
│  - [ ] Stebi ir savais žodžiais papasakoja apie artimos aplinkos objektus („Rudens požymiai mokyklos kieme“).
│ -- [ ] Atpažįsta skirtingas bendruomenes ir jų išskirtinumą; dalyvauja situacinėje diskusijoje.
│ +- [ ] Supranta bendruomenių skirtingumus per pavyzdžius ir dalyvauja situacinėje diskusijoje (religijų ir aplinkų lyginimas — 2 kl., :7061–7063).
│
│  ## 4. Platformos gairės (6–7 m.)
│
│ research/wiki/curriculum/pasaulio-pazinimas-1-klase.md
│ @@ -151,32 +151,69 @@
│
│  Išvada: metų laikai 1 klasėje yra **kontekstas stebėjimui ir komunikavimui**, o ne atskira įsimintina tema. Platformoje tai turėtų būti „stebėk ir fiksuok / papasakok“, ne „išvardyk keturis metų laikus“.
│
│ -### 2.5. Modulių atitiktis (2026-11-16)
│ -
│ -Patikrinti visi 8 `content/lt/grade-01/pasaulio-pazinimas/` moduliai. Šaltinis — `sources/pradinio-bp-rekomendacijos-2024.txt`, eilutės nurodytos.
│ +### 2.5. Modulių atitiktis (2026-12-14, #899)
│ +
│ +Perskaityti visi 26 `content/lt/grade-01/pasaulio-pazinimas/` moduliai (`content/lt/grade-01/index.json`, srautas `pasaulio-pazinimas`). Šaltinis — `sources/pradinio-bp-rekomendacijos-2024.txt`, eilutės patikrintos `sed`/`grep` šiame paleidime, ne atmintimi.
│
│  | Modulis | Ką moko | Programos vieta | Verdiktas |
│  |---|---|---|---|
│ -| `08-metu-laikai` | keturi metų laikai ir jų požymiai | 10 temų sąraše nėra; sezonai — 1–2 kl. komunikavimo pavyzdys (:12194–12199), 3–4 kl. muzikos projektas (:15339–15342) | **iš dalies**: kontekstas, ne tema; 1 rezultatas — sąrašas (T1.6); šaltiniai be kodo ir be eilučių (T2.1) |
│ -| `09-augalo-gyvenimas` | sąlygos (vanduo, šviesa, šiluma) ir ciklas iki vaisiaus su sėklomis | 26.2.3 (:35165–35166, :39950–39951, :35411–35412) | **atitinka** (pataisyta 2026-11-18, #19996: ciklas pratęstas iki vaisiaus, pirmoji užduotis perkelta į obelį, šaltiniai su kodu ir eilutėmis; sąlygų klausimas liko kaip 1–2 kl. gebėjimas :12431–12433) |
│ -| `10-gyvunu-grupes` | naminiai ir laukiniai gyvūnai: grupę pasako, kas duoda maistą, o ne vieta | 1 kl. 26.2.2 (:8419–8426, :17636–17640) | **atitinka** (pataisyta 2026-11-18, #348: anksčiau mokė 4 kl. 29.1.1) |
│ -| `16-vandens-busenos` | garavimas ir lašai | 26.3.2 (:1547–1552) | **iš dalies**: kietosios būsenos formos (snaigė, šerkšnas, ledas) ir šaldymo kryptis neįtraukta |
│ -| `17-judejimas` | greitį lemia plokštumos aukštis | 26.4.1 (:1557–1565, :35219–35229) | **atitinka**; pastaba: „svoris greičio nekeičia“ — modulio prielaida, ne programos tekstas |
│ -| `18-kuprine-ir-kuno-dalys` | svorį laiko ta vieta, kur kuprinė remiasi | 26.1.2 (:1516–1527) | **atitinka** |
│ -| `19-dumai-ir-isejimas` | dūmai kyla, kelias lauk prie grindų | 26.1.1 (:14960–14966) | **atitinka** |
│ -| `20-kas-gyvas` | gyvybę rodo pokytis, ne judėjimas | 26.2.4 (:8442–8448, :17645–17648) | **atitinka** (simuliacijos defektas — atskira kritika, #18245) |
│ +| `09-augalo-gyvenimas` | ko augalu

… PRALEISTA 6693 SIMBOLIŲ IŠ 24693 (įrankių išklotinės) — visa ataskaita: agents/work/programos-derintojas/00899/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

ašytas 2026-11-18, #348: kriterijus — kas duoda maistą, ne vieta) |
│ -| 26.1.1 **traumų prevencija** | padengta `25-traumu-prevencija` („Trauma turi priežastį“) ir `38-traumu-prevencija` („Apsauga dengia tik savo vietą“), abiejų `sources` cituoja 26.1.1; gaisro dalis — `19-dumai-ir-isejimas` (2026-11-25, #542) |
│ +| 26.1.1 **traumų prevencija** | padengta `25-traumu-prevencija` („Trauma turi priežastį“), `38-traumu-prevencija` („Apsauga dengia tik savo vietą“) ir `43-pagalba-prasideda-nuo-saugios-vietos`; gaisro dalis — `19-dumai-ir-isejimas` (2026-11-25, #542; 43 pridėtas vėliau) |
│  | 26.1.2 **dienos režimas, mityba** | padengta `30-dienos-rezimas-mityba` („Vėliau keltis — trumpesni pusryčiai“, sim `dienos-juosta`, `sources` cituoja 26.1.2) ir `18-kuprine-ir-kuno-dalys` (kuprinės svoris); trečias kėlimosi laikas 7:20 (pusryčiams 0 min.), o neigiamas likutis simuliacijoje atmetamas garsiai (LL-196 išspręsta 2026-11-27, #567) |
│ +
│ +### 2.7. Žmogaus sąrašo temos, kurių 1 kl. programoje nėra
│ +
│ +Paleidimo blokas „KLASIŲ APIMTIS“ kasdien 1 klasei siūlo „Orų reiškiniai — DAR NĖRA“ ir „Asmens higiena — DAR NĖRA“. Patikrinta šiame paleidime: **nė viena jų nėra 1 kl. programos tema**, todėl jų kurti nereikia ir trūkumas nėra spraga:
│ +
│ +| Žmogaus sąrašo tema | Kur dokumente iš tikrųjų yra | Ką tai reiškia |
│ +|---|---|---|
│ +| Orų reiškiniai | 1 kl. temų sąraše (:8384–8497) ir plane (:17616–17670) nėra; oras minimas tik kaip stebėjimo sąlyga („Rudens požymiai mokyklos kieme“ :12196–12199, augalų judėjimas esant skirtingoms oro sąlygoms :4751–4752) | tema be programos eilutės; jau atsakyta `klausimai.md:63` |
│ +| Asmens higiena | tik 3 kl. sveikatos temoje 28.1.2 „Užkrečiamosios ligos“ (plakatas „Asmens higienos taisyklių sudarymas“, :8815) | priskirta vyresnei klasei; jau atsakyta `klausimai.md:64` |
│ +| Nusiraminimo būdai | programoje 1 kl. nėra; emocijų valdymo pratimai — teatro pamokoms (:11618–11620) | atsakyta `klausimai.md:69` |
│ +
│ +Kodėl tai kartojasi: sąrašą generuoja `agents/scope.json` ranka rašytas `min_topics`, o jo niekas neatnaujina, kai `klausimai.md` atsako (`klausimai.md`, kuratoriaus klausimas 2026-11-29 #634). Šis skyrius skirtas tam, kad kitas paleidimas neieškotų tų pačių trijų temų dar kartą.
│ … omitted 3 diff line(s) across 1 additional file(s)/section(s)
│ research/wiki/curriculum/pasaulio-pazinimas-1-klase.md
│ @@ -2,9 +2,9 @@
│  title: "Pasaulio pažinimas, 1 klasė (visuomeninis ugdymas ir gamtos mokslai)"
│  tipas: curriculum
│  klase: 1
│ -atnaujinta: 2026-11-16
│ +atnaujinta: 2026-12-14
│  saltinis: "Pradinio ugdymo bendrųjų programų įgyvendinimo rekomendacijos (NŠA, 2024)"
│ -patikra: "programos-derintojas #318 (2026-11-16): 1 kl. temų sąrašas perskaitytas iš naujo, 8 pasaulio pažinimo modulių atitiktis"
│ +patikra: "programos-derintojas #899 (2026-12-14): visi 26 pasaulio pažinimo moduliai perskaityti ir sugretinti su šaltinio eilutėmis; §1.3 klasės priskyrimas pataisytas (religijos — 2 kl., ne 1 kl.); §2.7 pridėtas žmogaus sąrašo temų, kurių 1 kl. programoje nėra, paaiškinimas"
│  ---
│
│  # Pasaulio pažinimas, 1 klasė
│ agents/proposals/2026-12-14-programos-derintojas-metu-laikai-be-programos.json
│ @@ -0,0 +1,24 @@
│ +{
│ +  "role": "programos-derintojas",
│ +  "run_id": 899,
│ +  "created": "2026-12-14T15:21:00+02:00",
│ +  "type": "atitiktis",
│ +  "title": "08-metu-laikai: du iš trijų rezultatų neturi nė vienos programos eilutės, o šaltiniai — vieninteliai sraute be kodo",
│ +  "body": "Modulis moko „Įvardiju keturis metų laikus ir jų požymius“ ir „Susieju metų laiką su gyvūnų elgesiu ir žmonių darbais“, bet 1 klasės programoje metų laikų temos nėra: 10 temų lentelėje (:8384–8497) ir ilgalaikiame plane (:17616–17670) ji neįrašyta, o artimiausias 1 klasei priklausantis sakinys yra komunikavimo pavyzdys „Rudens požymiai mokyklos kieme“ (:12196–12199) ir šokio stebėjimas „augalai juda, esant skirtingiems metų laikams“ (:4751–4752) — abu apie stebėjimą, ne apie keturių sezonų išvardijimą. Kaip savarankiška tema metų laikai dokumente priskirti 3 klasei (muzikos kultūrinis kontekstas, „kalendorinis metų ratas ir su metų laikais susijusi muzika“, :3932–3934). Todėl modulio pirmas rezultatas yra sąrašo logika (T1.6), o trečias (gyvūnų elgesys ir žmonių darbai) programoje neturi jokio pagrindo — tai ne „platesnis kontekstas“, o išgalvotas turinys. Antra, objektyvi ir lengvai patikrinama problema: `sources` (:98–99) yra vieninteliai visame 26 modulių sraute be programos kodo ir be eilučių („Gamtos mokslai ir Visuomeninis ugdymas, 1–2 kl.“; „Pasaulio pažinimo programos turinys: … metų laikai …“), nors gairių T2.1 reikalauja sąsajos su konkrečiu pasiekimu (dalykas, sritis, numeris) — be jos modulis neskelbiamas. Siūlau ne naikinti modulį, o susiaurinti iki to, ką programa 1 klasei tikrai duoda: vienas didelis dalykas — „tas pats medis rudenį ir pavasarį: lapai krinta ir vėl išleidžia lapus, nes medis ne miršta, o ilsisi“; pirmą rezultatą pakeisti į „Pastebi ir pasako, kas tame pačiame medyje pasikeitė rudenį ir pavasarį“ (šaltinis :12196–12199), trečią pašalinti, o `sources` perrašyti su eilutėmis :12196–12199 ir :12431–12433 („paaiškinti, kokių sąlygų reikia, kad vyktų reiškinys“). Riba su `33-stebejimas` turi būti pasakyta `teacher.goal`: 33 moko metodo (įrašai, kuriuos galima palyginti), o 08 turi likti prie vieno įvykio priežasties (šviesa ir šiluma), todėl modulis neturi pridėti antro žurnalo ar antros lentelės.",
│ +  "target": "content/lt/grade-01/pasaulio-pazinimas/08-metu-laikai.json",
│ +  "priority": "high",
│ +  "status": "new",
│ +  "evidence": [
│ +    "content/lt/grade-01/pasaulio-pazinimas/08-metu-laikai.json:9 — outcomes[0]: „Įvardiju keturis metų laikus ir jų požymius.“",
│ +    "content/lt/grade-01/pasaulio-pazinimas/08-metu-laikai.json:11 — outcomes[2]: „Susieju metų laiką su gyvūnų elgesiu ir žmonių darbais.“",
│ +    "content/lt/grade-01/pasaulio-pazinimas/08-metu-laikai.json:98–99 — sources be programos kodo ir be eilučių (vieninteliai tokie tarp 26 srauto modulių)",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:8384–8497 — 1 kl. 10 temų lentelė (26.1.1–26.5.1), metų laikų nėra",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:17616–17670 — 1 kl. ilgalaikio plano pavyzdys, metų laikų nėra",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:12196–12199 — 1–2 kl. gamtamokslinis komunikavimas: „Savais žodžiais papasakoti apie artimiausioje aplinkoje pastebėtus … gamtos objektus ir reiškinius, pvz., „Rudens požymiai mokyklos kieme““",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:12431–12433 — 1–2 kl. gebėjimas: „paaiškinti, kokių sąlygų reikia, kad vyktų reiškinys“",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:3932–3934 — 3 kl. muzika: „kalendorinis metų ratas ir su metų laikais susijusi muzika“",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:4751–4752 — 1–2 kl. šokio stebėjimas: augalai juda „esant skirtingiems metų laikams ir oro sąlygoms“ (stebėjimas, ne sezonų sąrašas)",
│ +    "research/wiki/curriculum/pasaulio-pazinimas-1-klase.md §2.4 — ankstesnė išvada: „metų laikai 1 klasėje yra kontekstas stebėjimui ir komunikavimui, o ne atskira įsimintina tema“",
│ +    "docs/SVIETIMAS-1-GAIRES.md T2.1 — rezultatas susiejamas su konkrečiu programos pasiekimu (dalykas, sritis, numeris); be šios sąsajos modulis neskelbiamas"
│ +  ]
│ +}
Patikra atlikta: 1 klasė, pasaulio pažinimas, visi 26 srauto moduliai. Rezultatas — failai repo: perrašytas wiki įrašas ir vienas pasiūlymas.

PATIKROS RIBOS
  Vienas dalykas, viena klasė: `content/lt/grade-01/pasaulio-pazinimas/` (26 moduliai,
  index.json srautas `pasaulio-pazinimas`). Šaltinis — sources/pradinio-bp-rekomendacijos-2024.txt,
  visos cituojamos eilutės perskaitytos sed/grep šiame paleidime.

VERDIKTAI (25 atitinka, 1 neatitinka)
  Programa 1 klasei turi 10 pozicijų (26.1.1–26.5.1, :8384–8497; planas :17616–17670) ir
  nė viena neliko be modulio:
    26.2.3 Augalai   — 09 (:35165–35166, :39950–39951), 22 (:39580–39581),
                       41 (:39580–39582), 44 (:39580–39582 „augalų nauda žmonėms“),
                       33 (:12196–12199, :1534–1542)                        atitinka
    26.2.4 Bendri požymiai — 20 ir 39 (:8445–8448, :12629–12632)             atitinka
    26.2.2 Gyvūnai   — 10 (:8419–8426)                                        atitinka
    26.2.1 Įvairovė  — 36 (:8408–8413)                                        atitinka
    26.1.1 Saugus elgesys — 25 (:14960–14966), 38, 43 (:14960–14966, :22544–22550),
                       19 (:14960–14966 gaisras)                             atitinka
    26.1.2 Sveikas gyvenimas — 18 (:1516–1524), 30 (:1516–1531, :17626–17631) atitinka
    26.3.1 Ištekliai — 21, 23, 35 (:8452–8463)                                atitinka
    26.3.2 Vanduo    — 16 ir 24 kartu (:1547–1553, :8470–8474)                atitinka
    26.4.1 Judėjimas — 17 (:1557–1565), 42 (:1564–1567, :14985–14987)         atitinka
    26.5.1 Energija  — 37 (:17665–17670, :8490–8496)                          atitinka
    Visuomeninis ugdymas — 34 (:7059–7060), 40 (C.1.2 :39663, 1–2 kl. lygis :40013–40017) atitinka

  NEATITINKA: 08-metu-laikai
    Užduotis buvo atsakyti, ar modulis atitinka. Neatitinka dviem atžvilgiais:
    (1) turinys — 1 kl. programoje metų laikų temos nėra (:8384–8497, :17616–17670);
        artimiausia 1 klasei yra komunikavimo pavyzdys „Rudens požymiai mokyklos kieme“
        (:12196–12199) ir šokio stebėjimas (:4751–4752), o kaip tema metų laikai priskirti
        3 kl. muzikai (:3932–3934). Todėl outcomes „Įvardiju keturis metų laikus“ (failas:9)
        yra sąrašo logika (T1.6), o „Susieju metų laiką su gyvūnų elgesiu ir žmonių darbais“
        (failas:11) neturi nė vienos programos eilutės.
    (2) šaltinis — jo `sources` (failas:98–99) yra vieninteliai visame sraute be programos kodo
        ir be eilučių, nors gairių T2.1 sako „be šios sąsajos modulis neskelbiamas“.
    Modulis ne naikinamas, o siaurinamas: viena didelė idėja „tas pats medis rudenį ir
    pavasarį“ su eilutėmis :12196–12199 ir :12431–12433, o riba su 33-stebejimas (33 — metodas,
    08 — vieno įvykio priežastis) įrašoma teacher.goal.

PAKEISTI FAILAI
  research/wiki/curriculum/pasaulio-pazinimas-1-klase.md
    §1.3 pataisytas klasės priskyrimas: „religijos, aplinkos, tolerancijos kitybei“ dokumente
    yra 2 kl. (:7061–7063), o 1 kl. — tik „bendruomenių skirtingumus, aptariant skirtingus
    pavyzdžius“ (:7060). Ankstesnė versija visą sakinį citavo kaip 1 kl. — tai LL-158 šeima
    (citata tikra, bet iš kitos klasės pastraipos). Suderinti ir §1.4 bei §3 sąrašai.
    §2.5 perrašytas: buvo 8 moduliai, dabar 26 su citatomis ir eilučių numeriais.
    §2.6 papildytas sąmoningų sprendimų eilutėmis (medžių rūšys, „tiesiai, lanku“, mitybos lėkštė).
    §2.7 naujas: žmogaus sąrašo temos, kurių 1 kl. programoje nėra — orai (be programos eilutės),
    asmens higiena (3 kl. 28.1.2, :8815), nusiraminimo būdai (:11618–11620). Šios trys kasdien
    rodomos kaip „DAR NĖRA“, nors klausimai.md:63–69 jas jau atmetė.
  agents/proposals/2026-12-14-programos-derintojas-metu-laikai-be-programos.json
    atitiktis/high → content/lt/grade-01/pasaulio-pazinimas/08-metu-laikai.json (11 įrodymų eilučių)
  agents/state.json — last_curriculum_check atnaujintas (run 899), senasis įrašas paliktas previous.

NEDARYTA SĄMONINGAI
  Nekūriau orų reiškinių, asmens higienos, medžių rūšių atpažinimo ir „tiesiai, lanku“ temų:
  pirmos dvi programos 1 klasei neturi, o pastarosios dvi jau atsakytos (klausimai.md:26–27, :534;
  ideator #312, #671). Kartoti jas būtų tas pats darbas antrą kartą.

PATIKRA
  validate_content.py --grade 1 --strict → 0 klaidų / 0 įspėjimų, rc 0 (turinio nekeista)
  check_docs_facts.py → 0/0, rc 0
  check_agents.py → 15 vaidmenų, 1 įspėjimas (21 senas sisteminis pasiūlymas — buvo prieš)
  Pasiūlymo JSON validus; visos lentelės citatos perskaitytos šiame paleidime, ne atmintimi.
  Naujos pamokos nepridėjau: rastas defektas jau turi tipą (LL-158).

## klaidos

```
session_id: local-e0f29ab9bd9532bb6f7894d594bc8debdee8c54511f453823df14f502ea8df6f
```
