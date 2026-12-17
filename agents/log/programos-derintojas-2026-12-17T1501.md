# programos-derintojas — 2026-12-17T1501

- paleidimas: #971 (manual)
- trukmė: 1065s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ agents/proposals/2026-12-17-programos-derintojas-zinute-3-4-klase.json
│ @@ -0,0 +1,21 @@
│ +{
│ +  "role": "programos-derintojas",
│ +  "run_id": 971,
│ +  "created": "2026-12-17T15:14:31+02:00",
│ +  "type": "atitiktis",
│ +  "title": "12-zinute-skaitytojui 3–4 kl. rašymo lygį vadina 1–2 kl. C.1.2.1",
│ +  "body": "Modulio teacher.goal (12-zinute-skaitytojui.json:138) ir sources (:148–149) skelbia C.1.2.1 „slenkstinis, 1–2 kl.“ ir C.1.2.2 „patenkinamas, 1–2 kl.“, cituodami sources/pradinio-bp-rekomendacijos-2024.txt:33185–33189 ir :33147–33149. Šios eilutės stovi po antrašte „3–4 KLASĖS RAŠYMO PASIEKIMUS ILIUSTRUOJANTYS PAVYZDŽIAI“ (:32980), o po jomis dar viena 3–4 klasės rašymo (laiško) pavyzdžių antraštė (:33214) — tai 3–4 klasės lygio aprašai, ne 1–2 klasės. Pats modulio turinys (žinutė su kam/kada/kur) yra 1–2 klasei tinkamas ir remiamas 1–2 klasės turinio eilutėmis :12153–12156 ir :40705–40707, todėl modelio ir užduočių keisti nereikia. Siūloma pataisyti teacher.goal ir sources: nuorią šios mokymo programos paruoštą nurodą pakeisti į C.1 srities 1–2 kl. turinį (:40705–40707; :12153–12156), o 1–2 kl. rašymo lygio aprašą žymėti [PATIKRINTI], jei jo vietiniame kataloge nėra, vietoj 3–4 klasės lygio citavimo. Taip pat pašalinti :33147–33149 ir :33185–33189 citatas kaip klaidingas klasei.",
│ +  "target": "content/lt/grade-01/lietuviu-kalba/12-zinute-skaitytojui.json",
│ +  "priority": "high",
│ +  "status": "new",
│ +  "evidence": [
│ +    "content/lt/grade-01/lietuviu-kalba/12-zinute-skaitytojui.json:138 — teacher.goal „C.1.2.1 (slenkstinis, 1–2 kl.)“",
│ +    "content/lt/grade-01/lietuviu-kalba/12-zinute-skaitytojui.json:148–149 — sources cituoja C.1.2.1 :33185–33189 ir C.1.2.2 :33147–33149 kaip 1–2 kl.",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:32980 — „3–4 KLASĖS RAŠYMO PASIEKIMUS ILIUSTRUOJANTYS PAVYZDŽIAI“ (bloko pradžia prieš :33000–33213)",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:32613 — „3-4 KLASĖS SKAITYMO IR TEKSTO SUPRATIMO PASIEKIMUS ILIUSTRUOJANTYS PAVYZDŽIAI“ (1–2 kl. pavyzdžiai baigėsi prieš šią antraštę)",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:33214 — „3–4 KLASĖS RAŠYMO (LAIŠKO) PASIEKIMUS ILIUSTRUOJANTYS PAVYZDŽIAI“",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:40705–40707 — „1-2 klasės. Teksto kūrimas. Mokomasi… parašyti trumpą žinutę, kvietimą, skelbimą…”",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:12153–12156 — 1–2 kl. lietuvių kalbos turinys: „Rašyti kelių sakinių tekstus… siekiant perduoti informaciją (pvz., raštelis, žinutė, skelbimas)…“",
│ +    "docs/SVIETIMAS-1-GAIRES.md T2.1 — pasiekimo nuoroda turi būti konkreti ir teisingos klasės"
│ +  ]
│ +}
│ agents/proposals/2026-12-17-programos-derintojas-pasakojimo-vidurys-3-4-klase.json
│ @@ -0,0 +1,21 @@
│ +{
│ +  "role": "programos-derintojas",
│ +  "run_id": 971,
│ +  "created": "2026-12-17T15:14:31+02:00",
│ +  "type": "atitiktis",
│ +  "title": "13-pasakojimo-vidurys lygių šaltiniai yra 3–4 kl. rašymo pavyzdžiai, ne 1–2 kl.",
│ +  "body": "Modulio teacher.goal (13-pasakojimo-vidurys.json:116) vadina C.2.1.1 „slenkstinis, 1–2 kl.“, o sources (:126–128) prideda C.2.1.2 ir C.2.2.1, pastarąjį vėl su išgalvotu paaiškinimu „2 kl. slenkstinis“. Visos trys citatos (:33119–33121, :33153–33155, :33191–33193) yra 3–4 klasės rašymo pavyzdžių bloke, kuris prasideda :32980, o :33214 prasideda dar kitas 3–4 klasės rašymo (laiško) pavyzdžių blokas; dokumente C.2.2.1 niekur nepriskiriamas 2 klasei — eilutė :33191 tepasako „Slenkstinis C. 2. 2.1.“. Pats modelis (vidurinio įvykio parinkimas pasakojimo pabaigai paaiškinti) dera su 1–2 kl. turiniu :12153–12156 (rašyti pasakojimą/kelis sakinius) ir bendrąja C.2 sritimi. Siūloma perrašyti teacher.goal ir sources: išimti 1–2 kl. ir 2 kl. lygio priskyrimus tiems trims kodams, remtis 1–2 kl. turinio eilutėmis :12153–12156, o vietinio katalogo lygio aprašą žymėti [PATIKRINTI]. Modulio užduočių ir simuliacijos keisti nereikia.",
│ +  "target": "content/lt/grade-01/lietuviu-kalba/13-pasakojimo-vidurys.json",
│ +  "priority": "high",
│ +  "status": "new",
│ +  "evidence": [
│ +    "content/lt/grade-01/lietuviu-kalba/13-pasakojimo-vidurys.json:116 — teacher.goal „C.2.1.1 (slenkstinis, 1–2 kl.)“ ir teiginys apie C.2.2.1 „2 klasei“",
│ +    "content/lt/grade-01/lietuviu-kalba/13-pasakojimo-vidurys.json:126–128 — sources cituoja :33153–33155, :33119–33121 ir :33191–33193",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:32980 — „3–4 KLASĖS RAŠYMO PASIEKIMUS ILIUSTRUOJANTYS PAVYZDŽIAI“ (prieš :33000–33213)",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:33119–33121 — „Patenkinamas C.2.1.2. Rašo pasakojimą…” (3–4 kl. blokas)",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:33153–33155 — „Slenkstinis C.2.1.1. Sukuria kelių sakinių pagrindinę pasakojimo dalį…” (3–4 kl. blokas)",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:33191–33193 — „Slenkstinis C. 2.2.1. Sukuria kelių sakinių pasakojimo dalį…” (3–4 kl. blokas, ne „2 kl.“)",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:33214 — „3–4 KLASĖS RAŠYMO (LAIŠKO) PASIEKIMUS ILIUSTRUOJANTYS PAVYZDŽIAI“",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:12153–12156 — 1–2 kl. lietuvių kalbos turinys: „Rašyti kelių sakinių tekstus… (pvz., … pasakojimą/pasaką)“"
│ +  ]
│ +}
│ agents/proposals/2026-12-17-programos-derintojas-garsine-sandara-planas-ir-lygis.json
│ @@ -0,0 +1,20 @@
│ +{
│ +  "role": "programos-derintojas",
│ +  "run_id": 971,
│ +  "created": "2026-12-17T15:14:31+02:00",
│ +  "type": "atitiktis",
│ +  "title": "10-garsine-sandara: D.1.3.1 rodo ne tą lygį, o bendrą lentelę vadina 1 kl. planu",
│ +  "body": "Modulio teacher.goal (:99) ir sources (:112–113) kaip pagrindą nurodo D.1.3.1, tačiau šio lygio aprašas yra „Naudodamasis pagalbine medžiaga, skiria balsius, priebalsius (nevartojant terminų), taisyklingai juos taria“ (:39749–39752), o modulio rezultatai (:9–11) ir visos užduotys (:48–94) moko skiemenų skaičiaus ir dvibalsių — tai D.1.3.3–D.1.3.4 lygmeny

… PRALEISTA 12374 SIMBOLIŲ IŠ 30374 (įrankių išklotinės) — visa ataskaita: agents/work/programos-derintojas/00971/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

 `:14497–14500` vadina „1 klasės ilgalaikis planas“ — tai 1 lentelės eilutė (:14415). Pasiūlymas `2026-12-17-programos-derintojas-garsine-sandara-planas-ir-lygis.json` (normal) |
│ +| `11-teksto-supratimas` | atitinka | B.1.2.1 (`:32449–32452`), B.1.2.2 (`:32463–32467`); veikla `:7590` | Klausimas rodo sakinį, kuriame ieškoti — B.1.2 tiesioginė informacija |
│ +| `12-zinute-skaitytojui` | iš dalies | Turinys: 1–2 kl. tekstų kūrimas `:12153–12156`, `:40705–40707`; C.1.2.1 `:33185–33189` ir C.1.2.2 `:33147–33149` yra 3–4 kl. rašymo bloke (`:32980`, `:33214`) | **Naujas neatitikimas (LL-158 šeima).** `teacher.goal` (`:138`) ir `sources` (`:148–149`) 3–4 kl. lygį vadina 1–2 kl.; pats modelis ir informacijos branduolys (kam/kada/kur) 1–2 klasei tinka. Pasiūlymas `2026-12-17-programos-derintojas-zinute-3-4-klase.json` (high) |
│ +| `13-pasakojimo-vidurys` | iš dalies | Turinys: 1–2 kl. „Rašyti kelių sakinių tekstus… pasakojimą/pasaką“ (`:12153–12156`); C.2.1.1 `:33153–33155`, C.2.1.2 `:33119–33121`, C.2.2.1 `:33191–33193` yra 3–4 kl. bloke (`:32980`) | **Naujas neatitikimas.** `teacher.goal` (`:116`) ir `sources` (`:126–128`) priskiria šiuos lygius 1–2 kl., o C.2.2.1 — dar ir „2 kl.“; eilutė `:33191` tepasako „Slenkstinis C. 2. 2.1“, o visas blokas yra 3–4 kl. pavyzdžiai. Pasiūlymas `2026-12-17-programos-derintojas-pasakojimo-vidurys-3-4-klase.json` (high) |
│ +| `14-veikejas-pagal-teksta` | atitinka | B.2.1.1 „Įvardija ir apibūdina bent vieną veikėją“ (`:32540–32541`; 1–2 kl. pavyzdžiai prasideda `:32407`) | Uždaro §9.2 B.2 spragą; apibūdinimas grindžiamas poelgiu sakinyje |
│ +| `15-nezinomas-zodis` | atitinka | B.1.2 (`:7604–7607`), B.3.1 (`:7610–7611`); „ieško tinkamiausio būdo nežinomam žodžiui išsiaiškinti“ yra `:235–236`, ne `:233–234` | Citata ir sąsaja teisingos; tik eilučių numeriai modulyje paslinkę dvi eilėmis — cheminė pastaba, ne atitikties defektas |
│ +| `16-pokalbio-eile` | atitinka | A.2.3.1 (1 lygis): „Klausydamas ar kalbėdamas iš dalies atsižvelgia į adresatą… stengiasi laikytis tam tikrų mandagaus bendravimo susitarimų“ (`:40708–40713`); 1–2 kl. turinys `:40838–40841` | Pirma A srities vieta; kalbėjimasis pakaitomis čia yra mandagaus susitarimo modelis |
│ +| `17-kalbos-srautas` | iš dalies | D.1.1 (`:382–386`); 1–2 kl. turinys „įsiklausys į kalbos garsus ir mokės juos išgirsti kalbos sraute“ (`:14491–14494`) | Modelis moko ne garsų, o žodžių ribų sraute; tai skaitymo technikos prielaida (kaip `02`), o D.1.1 formuluotė apie garsus. Siūlymas šiame paleidime neįrašytas dėl 3 pasiūlymų ribos — siūlytina pataisyti `teacher.goal`/`sources` kaip `02` modulyje |
│ +| `18-garso-vieta` | atitinka | D.1.1 „Skiria lietuvių kalbos garsus kalbos sraute, užrašo juos atitinkamomis raidėmis; paaiškina, kuo raidė skiriasi nuo garso“ (`:382–386`); turinys `:14488–14494` | Garso vietos pokytis grindžiamas girdimu žodžiu ir raidžių eilute; pirmoji garsas-raidė atskirtis palikta `01` |
│ +| `19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p` | atitinka | B.1.2.1 (`:32449–32452`), B.1.2.2 (`:32463–32467`) | „Tekstas to nesako“ būsena išvedama iš kortelės, ne įrašyta; žr. §9.5 |
│ +
│ +**Ataskaitos išvados.** Trys neatitikimų šeimos rastos ir įformintos 3 pasiūlymais (12, 13 — high; 10 — normal). Du smulkūs trūkumai (`01` sources be D.1.1 numerio; `17` D.1.1 pritaikymas žodžių riboms; `15` eilučių numeriai paslinkę) užrašyti lentelėje be atskirų pasiūlymų, nes paleidimui leidžiama daugiausiai 3. Visi §9.2 nurodyti turinio trūkumai dabar turi bent po vieną modulį; §9.3 abu defektai pataisyti (#894, #401). Turinio failai nekeisti — šio vaidmens išėjimas yra pasiūlymai ir wiki įrašas.
│ +
│  Susiję: [[matematika-1-klase]] · [[pasaulio-pazinimas-1-klase]] · [[kti-dalykai-1-klase]] · [[1-klases-temų-žemėlapis]]
│
│
│ research/wiki/curriculum/lietuviu-kalba-1-klase.md
│ @@ -198,7 +198,7 @@
│  1. **Pradinio ugdymo bendrųjų programų įgyvendinimo rekomendacijos (projektas)**. Nacionalinė švietimo agentūra (NŠA), 2024. 864 p.
│     - Vietinis failas: `/home/zoltanas/workspace/suprask/sources/pradinio-bp-rekomendacijos-2024.txt`
│     - Oficiali prieiga: https://www.emokykla.lt/bendrosios-programos/visos-bendrosios-programos · https://emokykla.lt/naujienos/perziura/bendruju-programu-igyvendinimo-rekomendacijos-1/48994
│ -   - Naudoti skyriai: „Lietuvių kalba ir literatūra“ (esminių pokyčių lentelė), „Kalbos pažinimo mokymasis tyrinėjant“, „Tyrinėjimu grįsto kalbos pažinimo mokymosi veiklų pavyzdžiai“ (1–2 pavyzdžiai), „4. Kalbinių gebėjimų ugdymas per dalyko pamokas“ (1 lentelė), „Skaitmeninio turinio kūrimas“, 9 skyriaus B.1 / C.1 pasiekimų lygių lentelės.
│ +   - Naudoti skyriai: „Lietuvių kalba ir literatūra“ (esminių pokyčių lentelė), „Kalbos pažinimo mokymasis tyrinėjant“, „Tyrinėjimu grįsto kalbos pažinimo mokymosi veiklų pavyzdžiai“ (1–2 pavyzdžiai), „4. Kalbinių gebėjimų ugdymas per dalyko pamokas“ (1 lentelė), „Skaitmeninio turinio kūrimas“, 9 skyriaus B.1 / C.1 pasiekimų lygių lentelės (1–2 kl. skaitymo pavyzdžiai `:32407–32612`, 3–4 kl. skaitymo `:32613–32979`, 3–4 kl. rašymo `:32980–33213` ir `:33214+`; 1–2 kl. rašymo lygio aprašo vietiniame kataloge nėra).
│  2. **Pradinio ugdymo bendrosios programos (2022, atnaujintos)**. Švietimo, mokslo ir sporto ministerija / NŠA.
│     - Oficiali prieiga: https://www.emokykla.lt/bendrosios-programos/visos-bendrosios-programos
│     - Pastaba: pirminio BP teksto su pilnu 1 klasės turiniu vietiniame kataloge nėra — su juo reikia sulyginti [PATIKRINTI] žymėtas vietas.
│ research/wiki/curriculum/lietuviu-kalba-1-klase.md
│ @@ -188,7 +188,7 @@
│  | `18-garso-vieta` | atitinka | D.1.1 „Skiria lietuvių kalbos garsus kalbos sraute, užrašo juos atitinkamomis raidėmis; paaiškina, kuo raidė skiriasi nuo garso“ (`:382–386`); turinys `:14488–14494` | Garso vietos pokytis grindžiamas girdimu žodžiu ir raidžių eilute; pirmoji garsas-raidė atskirtis palikta `01` |
│  | `19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p` | atitinka | B.1.2.1 (`:32449–32452`), B.1.2.2 (`:32463–32467`) | „Tekstas to nesako“ būsena išvedama iš kortelės, ne įrašyta; žr. §9.5 |
│
│ -**Ataskaitos išvados.** Trys neatitikimų šeimos rastos ir įformintos 3 pasiūlymais (12, 13 — high; 10 — normal). Du smulkūs trūkumai (`01` sources be D.1.1 numerio; `17` D.1.1 pritaikymas žodžių riboms; `15` eilučių numeriai paslinkę) užrašyti lentelėje be atskirų pasiūlymų, nes paleidimui leidžiama daugiausiai 3. Visi §9.2 nurodyti turinio trūkumai dabar turi bent po vieną modulį; §9.3 abu defektai pataisyti (#894, #401). Turinio failai nekeisti — šio vaidmens išėjimas yra pasiūlymai ir wiki įrašas.
│ +**Ataskaitos išvados.** Trys neatitikimų šeimos rastos ir įformintos 3 pasiūlymais (12, 13 — high; 10 — normal). Trys smulkūs trūkumai (`01` sources be D.1.1 numerio; `17` D.1.1 pritaikymas žodžių riboms; `15` eilučių numeriai paslinkę) užrašyti lentelėje be atskirų pasiūlymų, nes paleidimui leidžiama daugiausiai 3. Visi §9.2 nurodyti turinio trūkumai dabar turi bent po vieną modulį; §9.3 abu defektai pataisyti (#894, #401). Turinio failai nekeisti — šio vaidmens išėjimas yra pasiūlymai ir wiki įrašas.
│
│  Susiję: [[matematika-1-klase]] · [[pasaulio-pazinimas-1-klase]] · [[kti-dalykai-1-klase]] · [[1-klases-temų-žemėlapis]]
│
│ agents/state.json
│ @@ -476,6 +476,23 @@
│        }
│      }
│    },
│ +  "last_curriculum_check_971": {
│ +    "date": "2026-12-17",
│ +    "run_id": 971,
│ +    "scope": "1 klasė, lietuvių kalba (visi 17 modulių)",
│ +    "source": "sources/pradinio-bp-rekomendacijos-2024.txt (cituotos eilutės: 235–236, 317–352, 374–405, 517–524, 7590–7611, 12153–12156, 14415–14500, 17002, 32407–32545, 32980–33214, 39749–39796, 39798–39810, 40705–40713, 40838–40841)",
│ +    "verdicts": "atitinka 12, iš dalies 5 (02, 10, 12, 13, 17), neatitinka 0",
│ +    "key_finding": "12-zinute-skaitytojui ir 13-pasakojimo-vidurys 3–4 kl. rašymo lygio aprašus (:33185–33189, :33147–33149, :33119–33121, :33153–33155, :33191–33193) vadina 1–2 kl. lygiais, nors jie yra po antrašte :32980 „3–4 KLASĖS RAŠYMO…“; 10-garsine-sandara D.1.3.1 (balsiai/priebalsiai) nurodo dvibalsių moduliui (D.1.3.3–4, :39756–39766) ir bendrą lentelę :14497–14500 (po :14415) vadina 1 kl. planu. Ankstesni §9.3 defektai pataisyti (#894 skaidymas mo/kyk/la, #401 D.1.1 vietoj D.1.3.1).",
│ +    "proposals": [
│ +      "agents/proposals/2026-12-17-programos-derintojas-zinute-3-4-klase.json (atitiktis/high, target content/lt/grade-01/lietuviu-kalba/12-zinute-skaitytojui.json)",
│ +      "agents/proposals/2026-12-17-programos-derintojas-pasakojimo-vidurys-3-4-klase.json (atitiktis/high, target content/lt/grade-01/lietuviu-kalba/13-pasakojimo-vidurys.json)",
│ +      "agents/proposals/2026-12-17-programos-derintojas-garsine-sandara-planas-ir-lygis.json (atitiktis/normal, target content/lt/grade-01/lietuviu-kalba/10-garsine-sandara.json)"
│ +    ],
│ +    "minor_not_proposed": "01 sources be D.1.1 numerio; 17 D.1.1 pritaikytas žodžių riboms (ne garsams); 15 eilučių nr. paslinkę (:233–234, tikroji vieta :235–236) — 3 pasiūlymų riba",
│ +    "wiki_updated": "research/wiki/curriculum/lietuviu-kalba-1-klase.md — §9 pataisyti §9.2–§9.4 ženklai, naujas §9.6 su visų 17 modulių lentele ir 3 neatitikimų šeimomis; frontmatter 2026-12-17",
│ +    "verified": "validate_content.py --grade 1 --strict → 0 klaidų, 0 įspėjimų; check_docs_facts.py → 0/0; 3 pasiūlymų JSON validūs; visos citatos perskaitytos sed/read_file šiame paleidime",
│ +    "notes": "Vienas dalykas, viena klasė. Turinio failai neliesti (vaidmuo teikia pasiūlymus, wiki — jo sritis)."
│ +  },
│    "last_ui_work": {
│      "date": "2026-11-05",
│      "run_id": 20,
PATIKRA: 1 klasė, lietuvių kalba (17 modulių) — atitinka 12, iš dalies 5, neatitinka 0.

RASTI NEATITIKIMAI:
- 12-zinute-skaitytojui — teacher.goal (:138) ir sources (:148–149) C.1.2.1 / C.1.2.2 vadina 1–2 kl. lygiais, bet :33185–33189 ir :33147–33149 stovi 3–4 kl. rašymo pavyzdžių bloke (antraštė :32980, kitas blokas :33214). Turinys pats (kam/kada/kur žinutė) atitinka 1–2 kl. turinį :12153–12156 ir :40705–40707.
- 13-pasakojimo-vidurys — C.2.1.1, C.2.1.2, C.2.2.1 citatos (:33153–33155, :33119–33121, :33191–33193) taip pat iš 3–4 kl. rašymo pavyzdžių bloko; teiginys, kad C.2.2.1 yra „2 kl. slenkstinis“, dokumente nepagrįstas (:33191 tiesiog „Slenkstinis C. 2. 2.1“). Modelis dera su 1–2 kl. pasakojimo turiniu :12153–12156.
- 10-garsine-sandara — teacher.goal (:99) ir sources (:112–113) nurodo D.1.3.1, bet modelis moko dvibalsių ir skiemenų (D.1.3.3–D.1.3.4, :39756–39766). Be to, :14497–14500 vadinama „1 klasės ilgalaikis planas“, o tai bendra lentelė po :14415; 1 kl. plano lietuvių kalbai dokumente nėra.
- Smulkiau (be atskirų pasiūlymų dėl 3 ribos): 01-garsas-ir-raide sources neturi D.1.1 numerio; 17-kalbos-srautas D.1.1 pritaikytas žodžių riboms, ne garsams; 15-nezinomas-zodis eilučių numeriai paslinkę (:233–234 vietoj :235–236).

PAKEISTI / SUKURTI FAILAI:
- agents/proposals/2026-12-17-programos-derintojas-zinute-3-4-klase.json (atitiktis/high → 12-zinute-skaitytojui.json)
- agents/proposals/2026-12-17-programos-derintojas-pasakojimo-vidurys-3-4-klase.json (atitiktis/high → 13-pasakojimo-vidurys.json)
- agents/proposals/2026-12-17-programos-derintojas-garsine-sandara-planas-ir-lygis.json (atitiktis/normal → 10-garsine-sandara.json)
- research/wiki/curriculum/lietuviu-kalba-1-klase.md — §9.2–§9.4 pataisyti seni ženklai (02 skaidymas sutvarkytas #894, 06 — #401), naujas §9.6 su visų 17 modulių lentele ir citatomis, frontmatter 2026-12-17.
- agents/state.json — pridėtas last_curriculum_check_971 (gitignored).

PATIKRA:
- validate_content.py --grade 1 --strict → 0 klaidų, 0 įspėjimų, rc 0.
- check_docs_facts.py → 0/0, rc 0.
- check_agents.py → rc 0 (įspėjimai seni, buvo prieš).
- 3 pasiūlymų JSON validūs; visos lentelės citatos perskaitytos šiame paleidime.

Naujos pamokos nepridėjau: abu klaidingos klasės citatų atvejai priklauso esamai LL-158 šeimai. Turinio failai neliesti — šio vaidmens išėjimas pasiūlymai ir wiki įrašas.

## klaidos

```
session_id: local-15ad230ae9cc450c2f9fd631a11d752ea00b0fbabd0711021df0a8b3fb6d5f6a
```
