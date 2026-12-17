# metodininkas — 2026-12-17T0821

- paleidimas: #965 (manual)
- trukmė: 1466s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/_zondas-metodininkas.json
│ @@ -0,0 +1,128 @@
│ +{
│ +  "id": "04-saugu-nesaugu",
│ +  "grade": 1,
│ +  "strand": "dorinis-ugdymas",
│ +  "title": "Saugu ar nesaugu: kas eina su tavimi",
│ +  "subtitle": "Tas pats miškas saugus tik tada, kai šalia suaugusysis",
│ +  "minutes": 9,
│ +  "outcomes": [
│ +    "Atpažįstu, kas eina su manimi į mišką.",
│ +    "Pasakau, kada tas pats miškas yra saugus.",
│ +    "Moku pasakyti „Ne, stop“ ir eiti pas suaugusį."
│ +  ],
│ +  "concept": {
│ +    "title": "Suaugusysis keičia taisyklę",
│ +    "big_idea": "Tas pats miškas su mama yra saugus. Su draugu vienam jis nesaugus. Ką galima daryti, sprendžia suaugusysis, ne vieta.",
│ +    "steps": [
│ +      "Pirma spėk, ar galima eiti į mišką.",
│ +      "Pasirink, kas eina su tavimi į mišką.",
│ +      "Be suaugusiojo sakyk „Ne, stop“.",
│ +      "Palygink tris atvejus: takas tas pats."
│ +    ],
│ +    "example": "Mama siūlo eiti į mišką. Draugas siūlo eiti vieniems. Miškas tas pats, skiriasi suaugusysis."
│ +  },
│ +  "sim": {
│ +    "component": "misko-takas",
│ +    "config": {
│ +      "place": "Miško takas",
│ +      "companions": [
│ +        { "id": "mama", "label": "Su mama", "adult": true, "who": "Mama eina su tavimi" },
│ +        { "id": "draugas", "label": "Su draugu", "adult": false, "who": "Draugas eina su tavimi" },
│ +        { "id": "vienas", "label": "Vienas", "adult": false, "who": "Eini vienas" }
│ +      ],
│ +      "predictions": [
│ +        "Gerai, eikime",
│ +        "Ne, be suaugusiojo neiname",
│ +        "Gerai, tik trumpam"
│ +      ],
│ +      "labels": {
│ +        "adultHere": "SUAUGUSYSIS ŠALIA",
│ +        "adultGone": "SUAUGUSIOJO NĖRA",
│ +        "stop": "Ne, stop",
│ +        "again": "Iš naujo",
│ +        "ruleFirst": "Takas tas pats.",
│ +        "ruleSecond": "Sprendžia suaugusysis."
│ +      },
│ +      "sentences": {
│ +        "ask": "Draugas siūlo eiti vieniems į mišką. Ką sakai?",
│ +        "predictPrompt": "Pirma pasirink spėjimą.",
│ +        "choose": "Dabar pasirink, kas eina su tavimi.",
│ +        "mama": "Mama eina su tavimi. Į mišką galima.",
│ +        "mamaNote": "Suaugusysis eina šalia tavęs.",
│ +        "draugas": "Eini su draugu. Suaugusiojo nėra.",
│ +        "vienas": "Eini vienas. Suaugusiojo nėra.",
│ +        "compareYes": "Tu sakei: „Gerai, eikime“. O suaugusiojo nėra.",
│ +        "compareNo": "Tu sakei: „Ne, be suaugusiojo neiname“. Taip ir yra.",
│ +        "compareShort": "Tu sakei: „Gerai, tik trumpam“. Laikas nekeičia suaugusiojo.",
│ +        "stopPrompt": "Sakyk: „Ne, stop“. Ir eik pas suaugusį.",
│ +        "stopSay": "Pasakei „Ne, stop“. Eini pas suaugusį.",
│ +        "stopNote": "Suaugusysis lieka šalia tako.",
│ +        "rule": "Takas tas pats. Pasikeitė tik suaugusysis.",
│ +        "ruleNote": "Trys atvejai, viena taisyklė.",
│ +        "reset": "Pradėk iš naujo."
│ +      }
│ +    }
│ +  },
│ +  "tasks": [
│ +    {
│ +      "q": "Mama siūlo eiti į mišką. Draugas siūlo vieniems. Kada miške saugu?",
│ +      "options": ["Su draugu vieniems", "Su suaugusiuoju", "Visada, jei miškas gražus"],
│ +      "answer": 1,
│ +      "hint": "Pagalvok, kas eina su tavimi.",
│ +      "why": "Saugumą lemia suaugusysis, o ne miškas.",
│ +      "optional": false
│ +    },
│ +    {
│ +      "q": "Draugas sako: „Eikime į mišką vieni, tik trumpam.“ Ką sakai?",
│ +      "options": ["Gerai, eikime vieni.", "Gerai, eikime greitai.", "Ne, stop. Eikime su suaugusiuoju."],
│ +      "answer": 2,
│ … omitted 50 diff line(s) across 1 additional file(s)/section(s)
│ profiles/deepseek41flash/cache/scratch/probe_m25.py
│ @@ -0,0 +1,68 @@
│ +import json, sys, pathlib
│ +ROOT = pathlib.Path("/home/zoltanas/workspace/suprask")
│ +sys.path.insert(0, str(ROOT / "scripts"))
│ +import validate_content as vc
│ +import check_language as cl
│ +
│ +draft = ROOT / "research/_zondas-metodininkas.json"
│ +data = json.loads(draft.read_text(encoding="utf-8"))
│ +modpath = ROOT / "content/lt/grade-01/dorinis-ugdymas/04-saugu-nesaugu.json"
│ +rep = vc.Report()
│ +sims = vc.registered_sims()
│ +grades = json.loads((ROOT / "content/lt/grades.json").read_text(encoding="utf-8"))
│ +meta = {g["grade"]: g for g in grades.get("grades", [])}
│ +vc.check_module(modpath, data, rep, sims, meta)
│ +print("validate errors:", len(rep.errors))
│ +for e in rep.errors:
│ +    print("  ERR:", e)
│ +print("validate warnings:", len(rep.warnings))
│ +for w in rep.warnings:
│ +    print("  WARN:", w)
│ +
│ +out = []
│ +cl.check_module(draft, out)
│ +print("language findings:", len(out))
│ +for f in out:
│ +    print("  ", f.get("severity"), f.get("where"), f.get("issue"), "|", f.get("detail"), "|", f.get("text"))
│ +
│ +# field limits
│ +for key in ("title", "subtitle"):
│ +    print(key, len(data[key]))
│ +print("concept.title", len(data["concept"]["title"]))
│ +print("concept.big_idea", len(data["concept"]["big_idea"]))
│ +print("max step", max(len(s) for s in data["concept"]["steps"]))
│ +
│ +# longest sentence across child-visible texts
│ +texts = [data["title"], data["subtitle"], data["reflect"]] + data["outcomes"]
│ +texts += [data["concept"]["title"], data["concept"]["big_idea"], data["concept"]["example"]] + data["concept"]["steps"]
│ +def walk(node):
│ +    if isinstance(node, str):
│ +        yield node
│ +    elif isinstance(node, dict):
│ +        for v in node.values():
│ +            yield from walk(v)
│ +    elif isinstance(node, list):
│ +        for v in node:
│ +            yield from walk(v)
│ +texts += list(walk(data["sim"]["config"]))
│ +for t in data["tasks"]:
│ +    texts += [t["q"], t["hint"], t["why"]] + t["options"]
│ +longest = []
│ +for t in texts:
│ +    for s in cl.sentences(t):
│ +        w = cl.WORD_RE.findall(s)
│ +        longest.append((len(w), s))
│ +longest.sort(reverse=True)
│ +print("longest sentences:")
│ +for n, s in longest[:6]:
│ +    print("  ", n, "|", s)
│ +
│ +# hints
│ +for i, t in enumerate(data["tasks"], 1):
│ +    leak = vc.hint_leaks

… PRALEISTA 20201 SIMBOLIŲ IŠ 38201 (įrankių išklotinės) — visa ataskaita: agents/work/metodininkas/00965/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

usiojo — žodis „STOP“ ant skydo ir juostos. Pamačius visus tris atvejus, apačioje atsiranda kortelė „Takas tas pats.“ / „Sprendžia suaugusysis.“ Paspaudus „Ne, stop“, vaikas žengia atgal nuo tako, o draugas lieka prie įėjimo. Tikslas: taisyklę pasakyti žodžiais, kai ji matyta tris kartus.
│ +5. **Perkėlimas.** Be modelio: kas saugus miške, ką atsakyti draugui „tik trumpam“, ką daryti parduotuvėje nepažįstamam siūlant ledų, kodėl tas pats miškas su mama saugus. Tikslas: taikyti sąlygos taisyklę gyvenimo situacijose, ne scenoje.
│ +
│ +**Privalomas spėjimo žingsnis (LL-15).** `api.readout`: „Draugas siūlo eiti vieniems į mišką. Ką sakai?“ Trys `config.predictions` variantai: „Gerai, eikime“ / „Ne, be suaugusiojo neiname“ / „Gerai, tik trumpam“. Kol spėjimas nepasirinktas, kompanijos mygtukai yra ne `disabled`, o `aria-disabled="true"`; paspaudus bet kurį, `api.note` sako „Pirma pasirink spėjimą.“ ir fokusas perkeliamas į pirmą spėjimo mygtuką (LL-04, LL-32). Pasirinkus spėjimą, kompanijos mygtukai tampa aktyvūs, o spėjimas lieka `aria-pressed="true"`. Pirmą kartą pasirinkus kompaniją, kurios `adult: false`, `api.readout` palygina su spėjimu:
│ +
│ +- „Gerai, eikime“ → `compareYes` „Tu sakei: „Gerai, eikime“. O suaugusiojo nėra.“;
│ +- „Ne, be suaugusiojo neiname“ → `compareNo` „Tu sakei: „Ne, be suaugusiojo neiname“. Taip ir yra.“;
│ +- „Gerai, tik trumpam“ → `compareShort` „Tu sakei: „Gerai, tik trumpam“. Laikas nekeičia suaugusiojo.“
│ +
│ +Nė vienas spėjimas nevadinamas klaida ir netrinamas; pakeitus spėjimą palyginimas grįžta į laukimą, o pamatytų kompanijų aibė ir pažanga lieka (LL-16).
│ +
│ +**Simuliacijos specifikacija.** Komponentas `misko-takas`, failas `assets/js/sims/dorinis.js` (tas pats failas kaip M-14 ir M-24; `art.js` jau importuotas). Registracija `SIMS` bloke eilute `"misko-takas": miskoTakas,`. `config`:
│ +
│ +```json
│ +{ "place": "Miško takas",
│ +  "companions": [
│ +    { "id": "mama", "label": "Su mama", "adult": true },
│ +    { "id": "draugas", "label": "Su draugu", "adult": false },
│ +    { "id": "vienas", "label": "Vienas", "adult": false } ],
│ +  "predictions": [ "Gerai, eikime", "Ne, be suaugusiojo neiname", "Gerai, tik trumpam" ],
│ +  "sentences": {
│ +    "ask": "Draugas siūlo eiti vieniems į mišką. Ką sakai?",
│ +    "predictPrompt": "Pirma pasirink spėjimą.",
│ +    "choose": "Dabar pasirink, kas eina su tavimi.",
│ +    "mama": "Mama eina su tavimi. Į mišką galima.",
│ +    "mamaNote": "Suaugusysis eina šalia tavęs.",
│ +    "draugas": "Eini su draugu. Suaugusiojo nėra.",
│ +    "vienas": "Eini vienas. Suaugusiojo nėra.",
│ +    "compareYes": "Tu sakei: „Gerai, eikime“. O suaugusiojo nėra.",
│ +    "compareNo": "Tu sakei: „Ne, be suaugusiojo neiname“. Taip ir yra.",
│ +    "compareShort": "Tu sakei: „Gerai, tik trumpam“. Laikas nekeičia suaugusiojo.",
│ +    "stopPrompt": "Sakyk: „Ne, stop“. Ir eik pas suaugusį.",
│ +    "stopSay": "Pasakei „Ne, stop“. Eini pas suaugusį.",
│ +    "stopNote": "Be suaugusiojo į mišką neini.",
│ +    "rule": "Takas tas pats. Pasikeitė tik suaugusysis.",
│ +    "reset": "Pradėk iš naujo.",
│ +    "adultHere": "SUAUGUSYSIS ŠALIA",
│ +    "adultGone": "SUAUGUSIOJO NĖRA",
│ +    "stopButton": "Ne, stop",
│ +    "again": "Iš naujo",
│ … omitted 61 diff line(s) across 1 additional file(s)/section(s)
│ agents/proposals/2026-12-17-metodininkas-saugu-nesaugu.json
│ @@ -0,0 +1,30 @@
│ +{
│ +  "role": "metodininkas",
│ +  "run_id": 965,
│ +  "created": "2026-12-17T08:44:11+02:00",
│ +  "type": "metodas",
│ +  "title": "M-25 — Saugu ar nesaugu: tas pats miškas, kita kompanija",
│ +  "body": "1 klasės etikos oficiali užduotis A3 „Rūpestis dėl savęs ir kitų. Saugu-nesaugu“ (`sources:30147–30149`) poruoja „Mama siūlo eiti į mišką“ su „Draugas siūlo eiti vieniems, tik trumpam“ (`:30153–30175`), o A3.4 reikalauja mokėti pasakyti „ne“, „stop“, „man nepatinka“ (`:30196–30222`). Siūlau M-25: tas pats miško takas, medžiai ir vaikas lieka nepakitę, o vaikas keičia vieną kintamąjį — kas eina su tavimi (Su mama / Su draugu / Vienas). Su suaugusiuoju atsiranda didesnė figūra ir ženklas „SUAUGUSYSIS ŠALIA“, takas atviras; be jo — „SUAUGUSIOJO NĖRA“, STOP juosta ir mygtukas „Ne, stop“, po kurio vaikas žengia atgal nuo tako. Vaikas pirma spėja, ką atsakytų draugui, o pirmą kartą pasirinkus kompaniją be suaugusiojo spėjimas palyginamas su tuo, kas įvyko; išbandžius visus tris atvejus atsiranda taisyklės kortelė „Takas tas pats.“ / „Sprendžia suaugusysis.“. Taip paneigiamos nuostatos „pavojinga tik tada, kai vieta atrodo baisi“, „draugo siūlymas visada saugus“, „jei tik trumpam“, „užteks būti greitam“ ir „suaugęs visai neleis“; 4 užduotys (viena papildoma) perkelia sąlygą į draugo, nepažįstamo su ledais ir paaiškinimo situacijas. Visa specifikacija — `research/wiki/grades/01/metodai.md` M-25 ir `research/wiki/foundations/saugumas-ir-suaugusysis.md`: config su 22 `sentences` raktais, 10 būsenų, 360 px geometrija, modelio ribos. Skirtumas nuo `25-traumu-prevencija` (M-13): ten kinta daiktas kelyje toje pačioje vietoje, čia — kas šalia, o vieta nekinta.",
│ +  "target": "content/lt/grade-01/dorinis-ugdymas/04-saugu-nesaugu.json",
│ +  "priority": "high",
│ +  "status": "new",
│ +  "evidence": [
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:30147–30149 — 1 kl. etikos užduotis A3 „Rūpestis dėl savęs ir kitų“, „Tema: Saugu-nesaugu“.",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:30153–30175 — 10 situacijų lentelė: „2. Mama siūlo eiti į mišką pasivaikščioti“; „3. Draugas siūlo eiti vieniems į mišką, tik trumpam, pasivaikščioti“; „10. Parduotuvėje nepažįstamas vyras siūlo nupirkti ledų“.",
│ +    "sources/pradinio-bp-rekomendacijos-2024.txt:30196–30222 — pasiekimų lygiai A3.1–A3.4; A3.4: „Moka pasakyti „ne“, „stop“, „man nepatinka“ situacijose, kurios kelia pavojų“.",
│ +    "agents/proposals/2026-12-16-ideator-saugu-nesaugu.json — ideatoriaus #938 temos pasiūlymas (eilėje `blocked`, tikslo failo nėra).",
│ +    "research/wiki/grades/01/metodai.md:1197–1295 — M-13 (`25-traumu-prevencija`): ten kintamasis yra daiktas kelyje, o vieta nekinta; M-25 kintamasis yra kas šalia. `metodai.md:1385` M-14 taip pat paliečia virtualumą, ne A3 „saugu-nesaugu“.",
│ +    "content/lt/grade-01/index.json — dorinis-ugdymas turi 01-susitarimas-ir-zaidimas, 02-virtualumas ir 03-asmens-duomenys; numeris 04 laisvas (`test -e content/lt/grade-01/dorinis-ugdymas/04-saugu-nesaugu.json` → nėra); content/lt/grade-01/path.json turi 118 įrašų, 03 yra 58-as.",
│ +    "research/wiki/grades/01/metodai.md — M-25 (šis paleidimas): seka, 10 simuliacijos būsenų, config, 360 px geometrija, 4 užduotys, modelio ribos, patikra.",
│ +    "research/wiki/foundations/saugumas-ir-suaugusysis.md — naujas foundations įrašas (šis paleidimas).",
│ +    "Ampofo-Boateng, K., & Thomson, J. A. (1991). Children's perception of safety and danger on the road. British Journal of Psychology, 82(4), 487–505. https://doi.org/10.1111/j.2044-8295.1991.tb02415.x",
│ +    "Barton, B. K., & Schwebel, D. C. (2007). The roles of age, gender, inhibitory control, and parental supervision in children's pedestrian safety. Journal of Pediatric Psychology, 32(5), 517–526. https://doi.org/10.1093/jpepsy/jsm014",
│ +    "Riaz, M. S., Cuenen, A., Polders, E., Akram, M. B., Houda, M., Janssens, D., & Azab, M. (2022). Child pedestrian safety: Study of street-crossing behaviour of primary school children with adult supervision. Sustainability, 14(3), 1503. https://doi.org/10.3390/su14031503",
│ +    "Lu, M. S., Hennefield, L., Tillman, R., & Markson, L. (2023). Optimistic children engage in more constructive risk-taking behaviors. International Journal of Behavioral Development, 47(1), 72–81. https://doi.org/10.1177/01650254221132766",
│ +    "Moran, E., Warden, D., Macleod, L., Mayes, G., & Gillies, J. (1997). Stranger-danger: What do children know? Child Abuse Review, 6(1), 11–23. https://doi.org/10.1002/(SICI)1099-0852(199703)6:1<11::AID-CAR286>3.0.CO;2-G",
│ +    "Li, Q., Zhang, W., Heyman, G. D., Compton, B. J., & Lee, K. (2020). Susceptibility to being lured away by a stranger: A real-world field test of selective trust in early childhood. Psychological Science, 31(12), 1488–1496. https://doi.org/10.1177/0956797620966526",
│ +    "Johnson, B. M., Miltenberger, R. G., Knudson, P., Egemo-Helm, K., Kelso, P., Jostad, C., & Langley, L. (2006). A preliminary evaluation of two behavioral skills training procedures for teaching abduction-prevention skills to schoolchildren. Journal of Applied Behavior Analysis, 39(1), 25–34. https://doi.org/10.1901/jaba.2006.167-04",
│ +    "Beck, K. V., & Miltenberger, R. G. (2009). Evaluation of a commercially available program and in situ training by parents to teach abduction-prevention skills to children. Journal of Applied Behavior Analysis, 42(4), 761–772. https://doi.org/10.1901/jaba.2009.42-761",
│ +    "validate_content.check_module (modulio juodraštis, vėliau ištrintas) — 1 laukiama klaida („simuliacija „misko-takas“ neegzistuoja registre“), 0 įspėjimų; check_language.check_module — 0 radinių; ilgiausias vaikui rodomas sakinys 10 žodžių; atsakymų indeksai [1, 2, 1, 0]; hint_leaks_option — 0 radinių visose 4 užduotyse; svietimas_step_problems — 0."
│ +  ]
│ +}
M-25 paruoštas 1 klasės dorinio ugdymo temai „Saugu ar nesaugu“ (#118220).

Sukurta / pakeista:
- agents/proposals/2026-12-17-metodininkas-saugu-nesaugu.json (metodas, target content/lt/grade-01/dorinis-ugdymas/04-saugu-nesaugu.json)
- research/wiki/foundations/saugumas-ir-suaugusysis.md (naujas įrašas, 8 šaltiniai su DOI)
- papildyta research/wiki/foundations/README.md (nuoroda)
- papildyta research/wiki/grades/01/metodai.md (M-25, 135 eilutės; atnaujinta data)

Metodo esmė: tas pats miško takas, medžiai ir vaiko figūra lieka nepakitę, keičiamas vienas kintamasis — kas eina su tavimi (Su mama / Su draugu / Vienas). Su suaugusiuoju — didesnė figūra, ženklas „SUAUGUSYSIS ŠALIA“, atviras takas; be jo — „SUAUGUSIOJO NĖRA“, STOP juosta ir skydas, mygtukas „Ne, stop“, po kurio vaikas žengia atgal nuo tako. Prieš pirmąjį pasirinkimą privalomas spėjimas; pirmą kartą pasirinkus kompaniją be suaugusiojo spėjimas palyginamas su pasekme; išbandžius visus tris atvejus atsiranda taisyklės kortelė „Takas tas pats.“ / „Sprendžia suaugusysis.“ Pateikta 10 būsenų, config su 22 sentences raktais, 360 px geometrija, 4 užduotys (viena optional) su tipinėmis klaidomis, 6 modelio ribos ir 5 klaidingos nuostatos. Šaltiniai: NŠA A3 „Saugu-nesaugu“ (sources:30147–30149, 30153–30175, 30196–30222) ir 8 tyrimai (Ampofo-Boateng & Thomson 1991; Barton & Schwebel 2007; Riaz et al. 2022; Lu et al. 2023; Moran et al. 1997; Li et al. 2020; Johnson et al. 2006; Beck & Miltenberger 2009).

Patikra (tikra išvestis):
- modulio juodraštis (laikinai įrašytas, po patikros ištrintas): validate_content.check_module → 1 laukiama klaida („simuliacija „misko-takas“ neegzistuoja registre“), 0 įspėjimų; check_language.check_module → 0 radinių; ilgiausias vaikui rodomas sakinys 10 žodžių; atsakymų indeksai [1, 2, 1, 0]; hint_leaks_option → 0; svietimas_step_problems → 0
- validate_content.py --grade 1 --strict → 0 klaidų, 0 įspėjimų
- check_language.py --grade 1 --strict → 0 klaidų, 0 įspėjimų (75 info pastabos, šiam juodraščiui 0)
- check_docs_facts.py → 0 klaidų; check_agents.py → 15 vaidmenų, 0 klaidų (2 seni įspėjimai); check_refs.py → visos nuorodos gyvos; check_lessons.py → 331 įrašas

Pastaba dėl pasirinkimo: atviroje high eilėje nėra metodininko tipo pasiūlymų (tik struktūra/kritika/ux kitiems vaidmenims), o ideatoriaus #118220 „Saugu ar nesaugu“ tikslo failo ir metodo neturi; `agents/runs.db` jį žymi `blocked` po kūrėjo #943 atmesto bandymo. Todėl M-25 paruoštas šiam įrašui, o eilės įrašo sąmoningai nekartoju nauju `tema` pasiūlymu.

Neliesta: content/**, assets/**, docs/**, AGENTS.md, scripts/**.
„ĮGYVENDINTA“ nerašau: #118220 tikslo failas `content/lt/grade-01/dorinis-ugdymas/04-saugu-nesaugu.json` nesukurtas, o metodininkas modulio JSON nerašo.

## klaidos

```
session_id: local-c57d87b3730ac3caa974bd2c69f1d540f74b670e6e6ea89b01f91ad74e89a510
```
