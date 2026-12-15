# metodininkas — 2026-12-15T0824

- paleidimas: #918 (manual)
- trukmė: 2006s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/43-dvizenklis-plius-vienazenklis.json
│ @@ -0,0 +1,126 @@
│ +{
│ +  "id": "43-dvizenklis-plius-vienazenklis",
│ +  "grade": 1,
│ +  "strand": "matematika",
│ +  "title": "Dviženklis plius vienaženklis",
│ +  "subtitle": "Pirmas dešimtukas pilnas — kelias eina per antrą",
│ +  "minutes": 9,
│ +  "outcomes": [
│ +    "Sudedu dviženklį ir vienaženklį skaičių per antrą dešimtuką.",
│ +    "Paaiškinu, kodėl 16 + 7 = 16 + 4 + 3."
│ +  ],
│ +  "concept": {
│ +    "title": "Antras dešimtukas pilnas",
│ +    "big_idea": "16 jau turi pilną dešimtuką ir šešis vienetus. Iki antro dešimtuko trūksta keturių. Pirmiausia 16 + 4 = 20, paskui 20 + 3 = 23.",
│ +    "steps": [
│ +      "Pasirink skaičius: 16 + 7. Pirmas dešimtukas pilnas, antrame šešios dėmės.",
│ +      "Spėk, kiek dėmių trūksta iki antro dešimtuko.",
│ +      "Spausk „Papildyk“ ir pažiūrėk, kiek dėmių liko ant stalo.",
│ +      "Prie dvidešimties pridėk likusias dėmes: 20 + 3 = 23."
│ +    ],
│ +    "example": "Krepšyje 14 obuolių. Draugas atneša dar 8. Paimk 6, kad būtų dvidešimt. Liko 2, viso 22."
│ +  },
│ +  "sim": {
│ +    "component": "antras-desimtukas",
│ +    "config": {
│ +      "pairs": [
│ +        [16, 7],
│ +        [14, 8],
│ +        [18, 6]
│ +      ],
│ +      "guesses": [2, 3, 4, 6],
│ +      "sentences": {
│ +        "pradzia": "Pirmas skaičius jau dešimtukuose, o antras laukia ant stalo.",
│ +        "klausk": "Kiek dėmių trūksta iki antro dešimtuko?",
│ +        "spejimas": "Spėjimas įrašytas. Dabar papildyk antrą dešimtuką.",
│ +        "jau": "Antras dešimtukas jau pilnas.",
│ +        "kiti": "Kiti skaičiai. Vėl spėk, kiek trūksta.",
│ +        "isnaujo": "Pradedam iš naujo. Vėl spėk, kiek trūksta.",
│ +        "suma_16_7": "Šešiolika ir septyni yra dvidešimt trys.",
│ +        "suma_14_8": "Keturiolika ir aštuoni yra dvidešimt du.",
│ +        "suma_18_6": "Aštuoniolika ir šeši yra dvidešimt keturi."
│ +      }
│ +    }
│ +  },
│ +  "tasks": [
│ +    {
│ +      "q": "Simuliacijoje 16 + 7. Kiek dėmių trūksta iki antro dešimtuko?",
│ +      "options": [
│ +        "4",
│ +        "3",
│ +        "7"
│ +      ],
│ +      "answer": 0,
│ +      "hint": "Suskaičiuok tuščius langelius antrame dešimtuke.",
│ +      "why": "16 + 4 = 20, todėl trūksta keturių."
│ +    },
│ +    {
│ +      "q": "Kaip 16 + 7 skaičiuoti per antrą dešimtuką?",
│ +      "options": [
│ +        "16 + 4 = 20, paskui 20 + 3",
│ +        "16 + 7 = 20, paskui 20 + 3",
│ +        "6 + 7 = 13, todėl atsakymas 13"
│ +      ],
│ +      "answer": 0,
│ +      "hint": "Kiek dėmių telpa antrame dešimtuke?",
│ +      "why": "Paimk 4 iki 20, likusius 3 pridėk."
│ +    },
│ +    {
│ +      "q": "Krepšyje 14 obuolių. Įdėjo dar 8. Kiek obuolių dabar?",
│ +      "options": [
│ +        "22",
│ +        "20",
│ +        "24"
│ +      ],
│ +      "answer": 0,
│ +      "hint": "Kiek obuolių trūksta iki pilno antro dešimtuko?",
│ +      "why": "14 + 6 = 20, liko 2. Viso 22."
│ +    },
│ … omitted 48 diff line(s) across 1 additional file(s)/section(s)
│ profiles/deepseek41flash/cache/scratch/check43.py
│ @@ -0,0 +1,102 @@
│ +import json, re, sys, shutil
│ +from pathlib import Path
│ +
│ +ROOT = Path("/home/zoltanas/workspace/suprask")
│ +sys.path.insert(0, str(ROOT / "scripts"))
│ +import validate_content as vc
│ +import check_language as cl
│ +
│ +src = Path("/home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/43-dvizenklis-plius-vienazenklis.json")
│ +tmp = ROOT / "content/lt/grade-01/matematika/43-dvizenklis-plius-vienazenklis.json"
│ +shutil.copy(src, tmp)
│ +try:
│ +    data = json.loads(tmp.read_text(encoding="utf-8"))
│ +    rep = vc.Report()
│ +    sims = vc.registered_sims()
│ +    meta = {}
│ +    grades = json.loads((ROOT / "content/lt/grades.json").read_text(encoding="utf-8"))
│ +    for g in grades if isinstance(grades, list) else grades.get("grades", []):
│ +        if isinstance(g, dict):
│ +            meta[g.get("grade")] = g
│ +    vc.check_module(tmp, data, rep, sims, meta)
│ +    print("validate errors:", len(rep.errors))
│ +    for e in rep.errors:
│ +        print("  ERR:", e.replace(str(ROOT) + "/", ""))
│ +    print("validate warnings:", len(rep.warnings))
│ +    for w in rep.warnings:
│ +        print("  WARN:", w.replace(str(ROOT) + "/", ""))
│ +    out = []
│ +    cl.check_module(tmp, out)
│ +    print("language findings:", len(out))
│ +    for f in out:
│ +        print("  LANG:", f)
│ +
│ +    # word/sentence counts
│ +    def words(t):
│ +        return vc.word_count(t)
│ +    def sents(t):
│ +        return [s for s in re.split(r"(?<=[.!?])\s+", t.strip()) if s.strip()]
│ +
│ +    texts = []
│ +    texts.append(("title", data["title"]))
│ +    texts.append(("subtitle", data["subtitle"]))
│ +    for i, o in enumerate(data["outcomes"], 1):
│ +        texts.append((f"outcome{i}", o))
│ +    texts.append(("concept.title", data["concept"]["title"]))
│ +    texts.append(("big_idea", data["concept"]["big_idea"]))
│ +    for i, s in enumerate(data["concept"]["steps"], 1):
│ +        texts.append((f"step{i}", s))
│ +    texts.append(("example", data["concept"]["example"]))
│ +    for k, v in data["sim"]["config"]["sentences"].items():
│ +        texts.append((f"S.{k}", v))
│ +    for i, t in enumerate(data["tasks"], 1):
│ +        texts.append((f"task{i}.q", t["q"]))
│ +        for j, o in enumerate(t["options"]):
│ +            texts.append((f"task{i}.opt{j}", o))
│ +        texts.append((f"task{i}.hint", t["hint"]))
│ +        texts.append((f"task{i}.why", t["why"]))
│ +    texts.append(("reflect", data["reflect"]))
│ +    texts.append(("teacher.goal", data["teacher"]["goal"]))
│ +    texts.append(("teacher.prompt", data["teacher"]["prompt"]))
│ +    texts.append(("teacher.offline", data["teacher"]["offline"]))
│ +    for i, m in enumerate(data["teacher"]["misconceptions"], 1):
│ +        texts.append((f"misconception{i}", m))
│ +
│ +    longest = 0
│ +    nsent = 0
│ +    nwords = 0
│ +    ove

… PRALEISTA 40420 SIMBOLIŲ IŠ 58420 (įrankių išklotinės) — visa ataskaita: agents/work/metodininkas/00918/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

stalo 7 geltonos; `16 + 7 = ?`; spėjimai 2/3/4/6; „Papildyk“ punktyrinis | `Skaičiai 16 ir 7. Pirmas dešimtukas pilnas, antrame 6. Ant stalo 7.` | `klausk` | `klausk` |
│ +| paspaustas spėjimas 4 | tas mygtukas `aria-pressed="true"`, kiti atleisti; scena nepakito; „Papildyk“ tapo tvirtas | tas pats | `spejimas` | `spejimas` |
│ +| „Papildyk“ be spėjimo | niekas nesislenka; fokusas perkeliamas į pirmą spėjimo mygtuką | tas pats | `pirmaSpek` | `pirmaSpek` |
│ +| „Papildyk“ su spėjimu (bet kuriuo) | 4 geltonos į antrą dešimtuką; antras pilnas; ant stalo 3; `16 + 7 = 23`; po ja `16 + 4 = 20, paskui 20 + 3 = 23.` | `Dvidešimt ir dar 3. Viso 23.` | `Į antrą dešimtuką nuėjo 4 dėmės. Ant stalo liko 3.` + palyginimas (žr. aukščiau) | `suma_16_7` |
│ +| „Papildyk“ pakartotinai | niekas nesikeičia (LL-14) | tas pats | `jau` | `jau` |
│ +| „Kiti skaičiai“ | 14 + 8: antras dešimtukas 4 mėlynos ir 6 tušti, ant stalo 8; `14 + 8 = ?`; spėjimas išvalytas | `Skaičiai 14 ir 8. Pirmas dešimtukas pilnas, antrame 4. Ant stalo 8.` | `kiti` | `kiti` |
│ +| trečia pora 18 + 6 papildyta | 18 + 6 = 24: antras pilnas, ant stalo 4; `18 + 6 = 24`; `18 + 2 = 20, paskui 20 + 4 = 24.` | `Dvidešimt ir dar 4. Viso 24.` | palyginimas + `baigta` | `suma_18_6` |
│ +| „Iš naujo“ | pirma pora (16 + 7), spėjimas išvalytas; jau papildytų porų aibė lieka | pradžios `readout` | `isnaujo` | `isnaujo` |
│ +
│ +Šešios savybės, kurių negalima praleisti:
│ … omitted 40 diff line(s) across 1 additional file(s)/section(s)
│ research/wiki/guidelines/klausimai.md
│ @@ -778,6 +778,6 @@
│  | Modulis | Ką sako `teacher.goal` / `svietimas1` | Ką rodo `sim.config` | Matuota |
│  |---|---|---|---|
│  | `22-sudetis-per-desimti` | „taikyti tai vienaženkliams (8 + 5) ir dviženkliui su vienaženkliu (16 + 7)“; `svietimas1` — „užduotys tikrina strategijos pritaikymą (9 + 6, 16 + 7)“ | `first [7, 8, 9]`, `second [4, 5, 6]`, vienas dešimtukas → didžiausia suma **15**; 16 + 7 egzistuoja tik **penktoje (papildomoje) užduotyje** (`22-sudetis-per-desimti.json:90`), o jos užuomina „Kiek trūksta nuo 16 iki 20?“ remiasi dvidešimtuku, kurio modelis nerodo | `json.load` + `mean([a+b])` → 15; `grep '\"16 + 7\"'` → 1 eilutė (`:90`) |
│ -| `29-atimtis-per-desimti` | „atlikti 13 − 9, 12 − 8, 14 − 8 ir 16 − 9“ | `whole: 13, ten: 10, take: 9` — vienas fiksuotas atvejis; 12 − 8, 14 − 8 ir 16 − 9 yra **užduotyse** (`:63–71`), bet modelis jų neparodo | `json.load` → `{'whole': 13, 'ten': 10, 'take': 9}` |
│ +| `29-atimtis-per-desimti` | „atlikti 13 − 9, 12 − 8, 14 − 8 ir 16 − 9“ | `whole: 13, ten: 10, take: 9` — vienas fiksuotas atvejis; 12 − 8, 14 − 8 ir 16 − 9 yra **užduotyse** (`:43`, `:50`, `:64`), bet modelis jų neparodo | `json.load` → `{'whole': 13, 'ten': 10, 'take': 9}` |
│
│  **Ką tai reiškia.** Antrasis programos atvejis (dviženklis + vienaženklis per dešimtį) platformoje neturėjo modelio, tik dvi užduotis — tai išspręsta metodu M-23 (`research/wiki/grades/01/metodai.md`, `agents/proposals/2026-12-15-metodininkas-dvizenklis-plius-vienazenklis.json`, modulis 43). Bet **22 ir 29 tekstus reikia suderinti su modeliu**: arba `teacher.goal` ir `svietimas1` nebesižada 16 + 7 (tada 22 modelis lieka toks, koks yra, o 16 + 7 siunčiama į 43), arba 22 modelis gauna porą su 16 + 7 — bet tai jau antras dešimtukas, kuris prieštarautų 22 vieno dešimtuko sandarai. Siūliau pirmąjį kelią: **tekstus taisyti, modelio neplėsti**. Pasirinkimas lieka kūrėjui / programos derintojui, todėl čia užrašyta, o ne padaryta.
│ agents/proposals/2026-12-15-metodininkas-dvizenklis-plius-vienazenklis.json
│ @@ -0,0 +1,23 @@
│ +{
│ +  "role": "metodininkas",
│ +  "run_id": 918,
│ +  "created": "2026-12-15T08:52:00+02:00",
│ +  "type": "metodas",
│ +  "title": "M-23 — Dviženklis ir vienaženklis: 16 + 7 per antrą dešimtuką",
│ +  "body": "1 klasės matematikos A1.1 įvardija tris privalomus sudėties ir atimties atvejus (sources:33520–33521); antrasis — dviženklis ir vienaženklis peržengiant dešimtį — platformoje neturi nė vieno modelio: 22-sudetis-per-desimti sim.config telpa iki 15 (first [7,8,9], second [4,5,6]), o 16 + 7 yra tik jo penkta papildoma užduotis su užuomina apie dvidešimtuką, kurio modelis nerodo. Kadangi 23 netelpa į vieną dešimtuką, reikia antro dešimtuko: vaikas spėja, kiek dėmių trūksta (2/3/4/6), spaudžia „Papildyk antrą dešimtuką“, mato, kaip 4 geltonos dėmės persikelia, antras dešimtukas pilnas (20), o ant stalo lieka 3 — ir tik tada pasirodo 16 + 4 = 20, paskui 20 + 3 = 23. Klaidinga nuostata „6 + 7 = 13, todėl 16 + 7 = 13“ paneigiama pačiu kadru (pirmas dešimtukas visą laiką pilnas, todėl negali būti mažiau už 20); antra klaida „paimu 4, paskui pridedu visus 7“ paneigiama likučiu ant stalo. Trys poros (16 + 7, 14 + 8, 18 + 6) yra ta pati taisyklė su skirtingais skaičiais, o pažanga žymima tik papildžius visas tris (LL-29). Visa specifikacija (seka, būsenų lentelė, config, išdėstymo px, 5 užduotys su tipinėmis klaidomis, modelio ribos, patikra) — research/wiki/grades/01/metodai.md M-23; pagrindas — research/wiki/foundations/desimtukas-kaip-stotele.md.",
│ +  "target": "content/lt/grade-01/matematika/43-dvizenklis-plius-vienazenklis.json",
│ +  "priority": "high",
│ +  "status": "new",
│ +  "evidence": [
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:33520–33521 ir :692–699 — 1 klasė: „Atliekami sudėties ir atimties veiksmai šimto ribose: vienaženklių skaičių peržengiant dešimtį, dviženklio ir vienaženklio skaičių peržengiant dešimtį, dviženklių skaičių neperžengiant dešimties“",
│ +    "content/lt/grade-01/matematika/22-sudetis-per-desimti.json — sim.config.first [7, 8, 9], second [4, 5, 6] (didžiausia suma 15), vienas dešimtukas; 16 + 7 tik 5-oje (papildomoje) užduotyje :90 su užuomina „Kiek trūksta nuo 16 iki 20?“",
│ +    "content/lt/grade-01/matematika/29-atimtis-per-desimti.json — sim.config {whole: 13, ten: 10, take: 9}; 16 − 9 tik 4-oje užduotyje :64",
│ +    "content/lt/grade-01/matematika/34-dvizenklis-plius-dvizenklis.json — pairs [[16, 12], [23, 14], [41, 27]] (be peržengimo); 32 matematikos moduliai, numeris 43 laisvas (40, 41, 42)",
│ +    "research/wiki/grades/01/metodai.md — M-23 (šis paleidimas): seka, simuliacijos būsenos, config, geometrija, užduotys, modelio ribos, patikra",
│ +    "research/wiki/foundations/desimtukas-kaip-stotele.md — naujas foundations įrašas (šis paleidimas)",
│ +    "Fuson, K. C., & Kwon, Y. (1992). JRME 23(2), 148–165. https://doi.org/10.2307/749498",
│ +    "Klein, A. S., Beishuizen, M., & Treffers, A. (1998). JRME 29(4), 443–464. https://doi.org/10.5951/jresematheduc.29.4.0443",
│ +    "Murphy, C. (2004). Educational Studies in Mathematics 56(1), 3–18. https://doi.org/10.1023/B:EDUC.0000028403.25781.79",
│ +    "validate_content.check_module (juodraštis) — 1 laukiama klaida („simuliacija „antras-desimtukas“ neegzistuoja registre“), 0 įspėjimų; check_language.check_module — 0 radinių, ilgiausias vaikui rodomas sakinys 9 žodžiai; 39 garso tekstai → 78 mp3"
│ +  ]
│ +}
│ agents/proposals/2026-12-15-metodininkas-dvizenklis-plius-vienazenklis.json
│ @@ -12,6 +12,7 @@
│      "sources/pradinio-bp-rekomendacijos-2024.txt:33520–33521 ir :692–699 — 1 klasė: „Atliekami sudėties ir atimties veiksmai šimto ribose: vienaženklių skaičių peržengiant dešimtį, dviženklio ir vienaženklio skaičių peržengiant dešimtį, dviženklių skaičių neperžengiant dešimties“",
│      "content/lt/grade-01/matematika/22-sudetis-per-desimti.json — sim.config.first [7, 8, 9], second [4, 5, 6] (didžiausia suma 15), vienas dešimtukas; 16 + 7 tik 5-oje (papildomoje) užduotyje :90 su užuomina „Kiek trūksta nuo 16 iki 20?“",
│      "content/lt/grade-01/matematika/29-atimtis-per-desimti.json — sim.config {whole: 13, ten: 10, take: 9}; 16 − 9 tik 4-oje užduotyje :64",
│ +    "content/lt/grade-01/matematika/04-skaiciu-tiese.json:79 — 4 užduotis „Nuo 16 eini septynis žingsnius į dešinę“ (why „16 + 7 = 23“) — šuolis skaičių tiese, ne dešimtuko modelis",
│      "content/lt/grade-01/matematika/34-dvizenklis-plius-dvizenklis.json — pairs [[16, 12], [23, 14], [41, 27]] (be peržengimo); 32 matematikos moduliai, numeris 43 laisvas (40, 41, 42)",
│      "research/wiki/grades/01/metodai.md — M-23 (šis paleidimas): seka, simuliacijos būsenos, config, geometrija, užduotys, modelio ribos, patikra",
│      "research/wiki/foundations/desimtukas-kaip-stotele.md — naujas foundations įrašas (šis paleidimas)",
Metodas M-23 įrašytas. Penki failai:

  research/wiki/grades/01/metodai.md — naujas skyrius M-23 (112 eilučių)
  research/wiki/foundations/desimtukas-kaip-stotele.md — naujas foundations įrašas
  research/wiki/foundations/README.md — viena eilutė indekse
  research/wiki/guidelines/klausimai.md — dviejų neatitikimų radinys su matavimu
  agents/proposals/2026-12-15-metodininkas-dvizenklis-plius-vienazenklis.json — `type: metodas`,
  target content/lt/grade-01/matematika/43-dvizenklis-plius-vienazenklis.json

Kodėl ši tema, o ne eilės pasiūlymas. Peržiūrėjau visus 319 `new` pasiūlymų: tikslo failas neegzistuoja tik 4, ir visi 4 pasenę (pvz., 03-sakinio-tvarka pervadintas, backlog-d-elektronika numeris 07). Ideatoriaus #916/#917 jau patvirtino, kad 1 kl. programa išsėmta (51 pozicija: 50 covered / 1 partial / 0 missing). Todėl ieškojau ne temos, o programos atvejo, kuris turi užduotį, bet neturi modelio. Radau: NŠA 1 kl. A1.1 įvardija tris sudėties/atimties atvejus (sources:33520–33521), o antrasis — dviženklis ir vienaženklis peržengiant dešimtį — neturi nė vieno simuliacijos. 22-sudetis-per-desimti config rodo tik 15 (first [7,8,9], second [4,5,6], vienas dešimtukas); 16 + 7 gyvena tik 22 penktoje (papildomoje) užduotyje, o jos užuomina prašo dvidešimtuko, kurio modelis neparodo. 23 netelpa į vieną dešimtuką — todėl modeliui reikia antro dešimtuko, o ne 22 pataisos.

Metodas: du dešimtukai (pirmas pilnas, antrame 6 + 4 tušti), 7 geltonos dėmės ant stalo, vienas kintamasis — pora (16+7, 14+8, 18+6) ir veiksmas „Papildyk“. Vaikas pirmiausia spėja, kiek trūksta (2/3/4/6; be spėjimo mygtukas ne tyli — sako `pirmaSpek` ir perkelia fokusą), tada 4 dėmės persikelia, antras dešimtukas pilnas (20), ant stalo lieka 3, ir tik tada pasirodo 16 + 4 = 20, paskui 20 + 3 = 23. Trys nuostatos paneigiamos pačiu kadru („6 + 7 = 13, todėl 16 + 7 = 13“, „paimu 4, paskui pridedu visus 7“, „prie 16 reikia pridėti 10“), o skaičiavimas po vieną paskelbtas teisėtu keliu, ne klaida. Pažanga žymima tik papildžius visas tris poras (LL-29, priešingai nei 22, kur pažymima po pirmo papildymo).

Patikra (tikra išvestis):
  modulio juodraštis (laikinai įrašytas, po to ištrintas):
    validate_content.check_module → 1 laukiama klaida („simuliacija „antras-desimtukas“ neegzistuoja
      registre“), 0 įspėjimų
    check_language.check_module → 0 radinių
    vaikui rodomi tekstai: 51 tekstas / 67 sakiniai / 324 žodžiai, ilgiausias sakinys 9 žodžiai
    atsakymų indeksai [1, 2, 0, 1, 2]; garso tekstai 39 → 78 mp3
  validate_content.py --grade 1 --strict → 0/0
  check_docs_facts.py → 0 klaidų („Sutampa su failais“)
  check_lessons.py → 328 įrašai; check_agents.py → 15 vaidmenų, 0 klaidų (2 seni įspėjimai)
  check_language.py --grade 1 --strict → 0 klaidų; check_refs.py → visos nuorodos gyvos
  Geometrija skaičiuota: prie 360 px sim turinys 301,2 px → dėžutė 144,6 px, langelis 25,72 px,
  dėmė 15,95 px; desktop (30rem) langelis 43,6 px; tiny 320 px langelis 22,0 px; dėmių juosta
  (8 dėmės) 212,8 px, spėjimų juosta 208,8 px — telpa.

Radinys klausimai.md: 22 ir 29 `teacher.goal` / `svietimas1` žada daugiau, negu jų `sim.config` gali parodyti (22 modelis telpa iki 15, 29 fiksuotas ties 13 − 9). Tai LL-147 šeima (tekstas aprašo modelio savybės, kurių kode nėra), todėl naujos pamokos nedėjau — tik užrašiau su matavimu ir siūlymu tekstus suderinti, o 16 + 7 siųsti į 43 modulį.

„ĮGYVENDINTA“ nerašau: nė vienas eilės pasiūlymas šiame commit'e neuždarytas (mano pasiūlymas — naujas M-23; modulio JSON ir komponento `antras-desimtukas` nerašo metodininkas).

Neliesta: content/**, assets/**, docs/**, AGENTS.md, scripts/**.

## klaidos

```
session_id: local-af1cb2d3d20fb4111c8afa85ec60c3a8d812214d76f1fd6b2494215847ae62e4
```
