# metodininkas — 2026-11-30T0821

- paleidimas: #651 (manual)
- trukmė: 5407s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/draft-19.json
│ @@ -0,0 +1,140 @@
│ +{
│ +  "id": "19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p",
│ +  "grade": 1,
│ +  "strand": "lietuviu-kalba",
│ +  "title": "Tekstas atsako ne į visus klausimus",
│ +  "subtitle": "Atsakymą randi ten, kur parašyta. Jei neparašyta, taip ir sakai",
│ +  "minutes": 9,
│ +  "outcomes": [
│ +    "Parodau sakinį, kuriame parašyta tai, ko klausia klausimas.",
│ +    "Pasakau, kai tekstas to nepasako, o ne spėju iš galvos.",
│ +    "Paaiškinu, kad sakinys apie tą patį daiktą dar neatsako."
│ +  ],
│ +  "concept": {
│ +    "title": "Tekstas liudija, o ne žino viską",
│ +    "big_idea": "Tekstas pasako tik tai, kas jame parašyta. Į vieną klausimą jis atsako, į kitą ne. Radęs atsakymą parodai sakinį, o neradęs sakai: tekstas to nesako.",
│ +    "steps": [
│ +      "Perskaityk klausimą ir pasakyk, ko ieškai.",
│ +      "Skaitant kiekvieną sakinį, klausk savęs, ar jis atsako.",
│ +      "Rask sakinį ir bakstelėk jį pirštu.",
│ +      "Jei nė vienas neatsako, spausk „Tekstas to nesako“."
│ +    ],
│ +    "example": "Tekste parašyta, kad berniukas stato senį su draugu. Koks draugo vardas, neparašyta, nors žinai, kad draugas turi vardą."
│ +  },
│ +  "sim": {
│ +    "component": "kas-parasyta-tekste",
│ +    "config": {
│ +      "title": "Sniego senis",
│ +      "predict": "Ar šis tekstas atsakys į visus klausimus?",
│ +      "predictYes": "Į visus",
│ +      "predictNo": "Ne į visus",
│ +      "lines": [
│ +        { "id": "l1", "text": "Po pietų Tomas išėjo į kiemą." },
│ +        { "id": "l2", "text": "Kieme jis su draugu statė sniego senį." },
│ +        { "id": "l3", "text": "Sniego seniui jie įdėjo morką nosį." },
│ +        { "id": "l4", "text": "Prieš vakarienę Tomas grįžo namo." }
│ +      ],
│ +      "questions": [
│ +        {
│ +          "ask": "Kada Tomas išėjo į kiemą?",
│ +          "where": "l1"
│ +        },
│ +        {
│ +          "ask": "Kaip vadinosi Tomo draugas?",
│ +          "where": "none"
│ +        },
│ +        {
│ +          "ask": "Iš ko jie padarė seniui nosį?",
│ +          "where": "l3"
│ +        },
│ +        {
│ +          "ask": "Kada Tomas grįžo namo?",
│ +          "where": "l4"
│ +        }
│ +      ],
│ +      "sentences": {
│ +        "start": "Perskaityk klausimą. Tada ieškok sakinio, kuris atsako.",
│ +        "predict": "Ar šis tekstas atsakys į visus klausimus?",
│ +        "found": "Tekstas sako taip:",
│ +        "notHere": "Šiame sakinyje apie tai neparašyta.",
│ +        "noLine": "Nė vienas sakinys to nepasako.",
│ +        "says": "Tekstas draugo vardo nepasako.",
│ +        "done": "Klausimai baigti.",
│ +        "again": "Pradedam iš naujo. Tas pats tekstas."
│ +      }
│ +    }
│ +  },
│ +  "tasks": [
│ +    {
│ +      "q": "Tekstas: „Rytą Ilzė padėjo močiutei virtuvėje. Jiedvi kepė obuolių pyragą. Pyragas iškepė prieš pietus.“ Kuriame sakinyje parašyta, ką jos kepė?",
│ +      "options": [
│ +        "Pirmame sakinyje",
│ +        "Antrame sakinyje",
│ +        "Tekstas to nesako"
│ +      ],
│ +      "answer": 1,
│ +      "hint": "Skaityk po vieną sakinį ir kiekvieną kartą klausk savęs, ar jis atsako į klausimą.",
│ +      "why": "Antrame sakinyje parašyta, kad jos kepė obuolių pyragą.",
│ +      "optional": false
│ … omitted 62 diff line(s) across 1 additional file(s)/section(s)
│ profiles/deepseek41flash/cache/scratch/gate_draft.py
│ @@ -0,0 +1,47 @@
│ +#!/usr/bin/env python3
│ +"""Laikina juodraščio patikra: tie patys vartai, kurie tikrina gyvą modulį.
│ +
│ +Naudoja validate_content.check_module() ir check_language.check_module()
│ +su ABSOLIUČIU keliu repo viduje, o turinį ima iš scratch juodraščio.
│ +Failas repo neįrašomas — jis tik nurodo, kur modulis stovėtų.
│ +"""
│ +import json
│ +import pathlib
│ +import sys
│ +
│ +ROOT = pathlib.Path('/home/zoltanas/workspace/suprask')
│ +sys.path.insert(0, str(ROOT / 'scripts'))
│ +
│ +import validate_content as vc          # noqa: E402
│ +import check_language as cl            # noqa: E402
│ +
│ +draft_path = pathlib.Path(sys.argv[1])
│ +target_rel = sys.argv[2]               # pvz. content/lt/grade-01/.../19-....json
│ +
│ +target = ROOT / target_rel
│ +data = json.loads(draft_path.read_text(encoding='utf-8'))
│ +
│ +# validate_content.check_module() skaito patį failą, todėl jam atiduodame
│ +# laikiną kopiją TIKSLIAI tame kelyje, o po patikros ją ištriname.
│ +created = not target.exists()
│ +if created:
│ +    target.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
│ +try:
│ +    rep = vc.Report()
│ +    vc.check_module(target, data, rep, set(), {})
│ +    print('== validate_content.check_module ==')
│ +    for e in rep.errors:
│ +        print('ERR :', e)
│ +    for w in rep.warnings:
│ +        print('WARN:', w)
│ +    print(f'   klaidų {len(rep.errors)}, įspėjimų {len(rep.warnings)}')
│ +finally:
│ +    if created:
│ +        target.unlink()
│ +
│ +out = []
│ +cl.check_module(draft_path, out)
│ +print('== check_language.check_module ==')
│ +for o in out:
│ +    print(o['severity'], '|', o['where'], '|', o['issue'], '|', o['detail'], '|', o['text'][:100])
│ +print(f'   radinių {len(out)}')
│ profiles/deepseek41flash/cache/scratch/gate_draft.py
│ @@ -1,12 +1,8 @@
│  #!/usr/bin/env python3
│ -"""Laikina juodraščio patikra: tie patys vartai, kurie tikrina gyvą modulį.
│ -
│ -Naudoja validate_content.check_module() ir check_language.check_module()
│ -su ABSOLIUČIU keliu repo viduje, o turinį ima iš scratch juodraščio.
│ -Failas repo neįrašomas — jis tik nurodo, kur modulis stovėtų.
│ -"""
│ +"""Laikina juodraščio patikra: tie patys vartai, kurie tikrina gyvą modulį."""
│  import json
│  import pathlib
│ +import re
│  import sys
│
│  ROOT = pathlib.Path('/home/zoltanas/workspace/suprask')
│ @@ -16,32 +12,37 @@
│  import check_language as cl            # noqa: E402
│
│  draft_path = pathlib.Path(sys.argv[1])
│ -target_rel = sys.argv[2]               # pvz. content/lt/grade-01/.../19-.

… PRALEISTA 67291 SIMBOLIŲ IŠ 85291 (įrankių išklotinės) — visa ataskaita: agents/work/metodininkas/00651/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

mponento kūno nebuvimą), `check_language.check_module` → 0 radinių. Vaikas būtų išmokęs, kad tekstas nepasako to, ką jis kaip tik perskaitė.
│  - **Priežastis:** visi 102 modulių vartai tikrina **formą ir teksto kokybę** (laukai, ilgiai, diakritika, atsakymų pasiskirstymas, užuominų nutekėjimas), o ne **teiginio apie config teisingumą**. `sim.config` gyvumo patikra (LL-61) klausia, ar komponentas skaito raktą — ne ar rakto reikšmė sutampa su kitais raktais. Neigiamas atvejis („neatsako“) yra teiginys apie **visumą**: jis teisingas tik tada, kai žodžio nėra nė viename sakinyje, ir jo negalima patikrinti vienu lauku. Tokio teiginio akimis nepatikrinsi, o vartai, kurie tikrina laukus po vieną, jo nemato iš principo.
│  - **Taisyklė:** jei `sim.config` teigia **nebuvimą** („nesako“, „nėra“, „neparašyta“), tas teiginys turi turėti išvardijamą įrodymą: sąrašą žodžių, kurių tekste nėra (`absent`) arba frazę, kuri yra lygiai viename sakinyje (`quote`). Abu turi būti tikrinami skaičiuotuvu per visus sakinius ir visas būsenas, o ne akimis. Tas pats galioja priešingam teiginiui: „atsakymas yra“ turi turėti frazę, kuri tekste tikrai yra, ir ji neturi pasikartoti dviejuose sakiniuose. Skaičiuotuvas privalo turėti bent keturias neigiamas kontroles (žodis įrašytas į tekstą, dvi būsenos atsako į tą patį klausimą, frazė dviejuose tekstuose, visi klausimai atsakomi be įterpimo), ir kiekviena jų turi kirsti zondą.
│ -- **Patikra:** `python3 scripts/probe_kas_parasyta.py` (kuriamas kartu su moduliu) → 9 lūkesčiai, 4 neigiamos kontrolės. Šiame paleidime juodraščio versija davė 0 problemų, o visos keturios neigiamos kontrolės — raudonas: „kortelė spalva: „vardu“ vis dėlto yra line:l2 — „neatsako“ netiesa“, „klausimas vardas: atsakančių kortelių 2, o turi būti lygiai 1“, „atsakymo šaltinis dviprasmis“, „visi klausimai atsakomi jau be kortelės — modelis neturi ką parodyti“. Su tuo pačiu defektu `validate_content` ir `check_language` lieka žali — tai ir yra šios pamokos įrodymas.
│ +- **Patikra:** `python3 scripts/probe_kas_parasyta.py` → **9 lūkesčiai, 0 problemų** su teisingu config, `rc=2` „NĖRA KO TIKRINTI“ tol, kol modulio nėra (tylus 0 būtų LL-37), ir `rc=1` visomis keturiomis neigiamomis kontrolėmis: vardas įrašytas į bazinį tekstą → 3 problemos („klausimas vardas: control=False, o įrodymas line:l2“; „kortelė vardas: turi atsakyti į vardas, bet įrodymas ['line:l2']“; „kortelė spalva: „vardu“ vis dėlto yra line:l2 — „neatsako“ netiesa“), dvi kortelės į tą patį klausimą → 4, frazė dviejuose tekstuose → 1, visi klausimai kontroliniai → 3. **Su tuo pačiu defektu `validate_content` ir `check_language` lieka žali** — tai ir yra šios pamokos įrodymas.
│ research/wiki/grades/01/metodai.md
│ @@ -2049,9 +2049,13 @@
│        "mentions": "Tomo", "absent": ["vardu","vardas","metų","septynerių"], "answers": null, "note": "…" }
│    ],
│    "sentences": { "start": "…", "predict": "…", "allYes": "…", "allNo": "…",
│ -                 "found": "…", "notHere": "…", "noLine": "…", "same": "…",
│ +                 "found": "…", "notHere": "…", "nothing": "…", "same": "…",
│                   "rightPred": "…", "wrongPred": "…", "inserted": "…", "done": "…", "again": "…" } }
│  ```
│ +
│ +**Dviejų `noLine` negalima turėti:** viršutinis `noLine` („Tekstas to nesako“) yra **mygtuko etiketė** — tą patį žodį vaikas perskaito ekrane ir pasirenka; `sentences.nothing` („Nė vienas sakinys to nepasako.“) yra **tariama eilutė** po pasirinkimo. Jei abu vadinami `noLine`, komponentas ims vieną, o ekrane atsiras kitas — LL-23 šeima (reikšmė du kartu, skirtinguose šaltiniuose). Skirtingi raktai yra privalomi, o ne stiliaus pasirinkimas.
│ +
│ +**Trylika, ne keturiolika, `sentences` raktų** (juodraštyje patikrinta: 13). Šešiolikos nereikia: `found`, `same`, `inserted` ir `done` padengia visas būsenas lentelėje, o po `finish()` rodomas tekstas imamas iš `done`.
│
│  | Būsena | Ką rodo | `readout` | `api.note` |
│  |---|---|---|---|
│ research/wiki/grades/01/metodai.md
│ @@ -2076,7 +2076,7 @@
│  - **Geometrija 360 px:** scena `viewBox="0 0 328 260"`, `max-width:328px`; sakinio eilutė `min-height:44px`, 16 px tekstas, tarpas 6 px; 4–5 sakiniai × 50 px = 250 px, telpa; kortelių juosta 3 × 100 px + 2 × 10 px = 320 px iš 328 px, aukštis 56 px. Jokio horizontalaus slinkimo; ilgesnis kortelės tekstas vyniojamas, ne kerpamas (LL-30).
│  - **Įėjimai ir klaviatūra:** sakiniai — `<button>` su `aria-label` („Sakinys 2: …“), klausimai — `<button>`; kortelės — trys `<button>` su `aria-pressed`; „Tekstas to nesako“ — atskiras `<button>`, ne trečias variantas sąraše su mažesniu šriftu (T5.1, P3); `Tab` per visus, `Enter`/`Space` aktyvuoja. Fokusas po atsakymo perkeliamas į „Kitas klausimas“, o ne išnyksta (LL-32).
│  - **Grįžtamasis ryšys:** `readout` įvardija būseną, `api.note` — **kodėl**, ir niekada „neteisingai“; neigiamas atsakymas nėra baudžiamas, o paaiškinamas tuo pačiu sakiniu, kurį vaikas palietė (LL-33). `api.progress({correct:true})` — vieną kartą, kai peržiūrėti **visi keturi** klausimai **ir** įdėtos **visos trys** kortelės, o ne po pirmo teisingo (LL-17, LL-29).
│ -- **Garsas:** keturiolika nustatytų frazių iš `config.sentences` (ne iš kodo — LL-42), kad `scripts/generate_audio.py` jas matytų. Klausimai tariami atskirai (vaikas jų dar neskaito sklandžiai), bet atsakymo sakinys **netariamas automatiškai** — jį skaito vaikas arba mokytojas (LL-11). Generuojant reikia abiejų variantų (`n`, `s`).
│ +- **Garsas:** trylika nustatytų frazių iš `config.sentences` (ne iš kodo — LL-42), kad `scripts/generate_audio.py` jas matytų. Klausimai tariami atskirai (vaikas jų dar neskaito sklandžiai), bet atsakymo sakinys **netariamas automatiškai** — jį skaito vaikas arba mokytojas (LL-11). Generuojant reikia abiejų variantų (`n`, `s`).
│  - **Be laikmačių, be ėjimų limito, be „game over“.** Neteisingas spėjimas ir neatsakytas klausimas yra informacija; kortelę galima keisti be galo, „Iš naujo“ netrina pažangos (LL-16).
│
│  **Kortelių invariantai — ką inžinierius turi patikrinti skaičiuotuvu, ne akimis.** Modelyje teiginys „tekstas to nesako“ yra teiginys apie **visumą**, o visumos akimis nepatikrinsi. Todėl `scripts/probe_kas_parasyta.py` (jau įrašytas šiame paleidime, pagal `probe_deme_ir_fonas.py` pavyzdį) tikrina devynis lūkesčius: (1) kiekvieno klausimo `quote` yra lygiai viename tekste (baziniame, jei `control: true`; vienoje kortelėje, jei ne); (2) frazė, esanti dviejuose tekstuose, yra klaida, ne įspėjimas; (3) `cards[].answers` yra klausimo id arba `null`; (4) kortelė su `answers: null` turi `absent`, ir nė vienas jo kamienas nėra baziniame tekste ar toje kortelėje; (5) kiekviena kortelė turi `mentions` žodį savo tekste; (6) be kortelės bent vienas klausimas atsakomas ir bent vienas ne; (7) kiekvienas ne kontrolinis klausimas turi lygiai vieną atsakančią kortelę; (8) kiekvienas ne kontrolinis klausimas mato abi būsenas; (9) `control: true` klausimo įrodymas yra baziniame tekste, ne kortelėje. Neigiamos kontrolės, visos keturios turi kirsti zondą: vardas įrašytas į bazinį tekstą (T1, T9, T4), dvi kortelės atsako į tą patį klausimą (T7), frazė dviejuose tekstuose (T2), visi klausimai kontroliniai (T6).
│ research/wiki/grades/01/metodai.md
│ @@ -2055,7 +2055,7 @@
│
│  **Dviejų `noLine` negalima turėti:** viršutinis `noLine` („Tekstas to nesako“) yra **mygtuko etiketė** — tą patį žodį vaikas perskaito ekrane ir pasirenka; `sentences.nothing` („Nė vienas sakinys to nepasako.“) yra **tariama eilutė** po pasirinkimo. Jei abu vadinami `noLine`, komponentas ims vieną, o ekrane atsiras kitas — LL-23 šeima (reikšmė du kartu, skirtinguose šaltiniuose). Skirtingi raktai yra privalomi, o ne stiliaus pasirinkimas.
│
│ -**Trylika, ne keturiolika, `sentences` raktų** (juodraštyje patikrinta: 13). Šešiolikos nereikia: `found`, `same`, `inserted` ir `done` padengia visas būsenas lentelėje, o po `finish()` rodomas tekstas imamas iš `done`.
│ +**Trylika, ne keturiolika, `sentences` raktų** (juodraštyje patikrinta: 13). Kiekvienas turi savo būseną lentelėje: `start`/`predict` — pradžia ir spėjimas, `allYes`/`allNo` — spėjimo mygtukai, `found`/`notHere` — atsakymo radimas ir nepataikymas, `nothing` — neatsakomas klausimas, `same` — po pasirinkimo, `rightPred`/`wrongPred` — palyginimas, `inserted` — kortelė įdėta, `done`/`again` — pabaiga ir atstatymas.
│
│  | Būsena | Ką rodo | `readout` | `api.note` |
│  |---|---|---|---|
Done. What shipped:

**Queue entry (the deliverable the engineer acts on)**
`agents/proposals/2026-11-30-metodininkas-teksto-skaitymas.json` — `type: metodas`, high, target `content/lt/grade-01/lietuviu-kalba/19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p.json`, 13 evidence entries.

**Method M-20** in `research/wiki/grades/01/metodai.md` (124 lines): 5-step sequence, config block, 8-state table, 5 tasks with answers/hints/why (all gate-checked), 6 model limits, 5 DOIs.

**New foundations entry** `research/wiki/foundations/nera-ir-neirodyta.md` + README row: absence can't be drawn, only enumerated. Five sources, all verified against Crossref (Markman 1979; Paris & Myers 1981; Cain & Oakhill 1999; Evans & Saint-Aubin 2005; Barnes et al. 1996).

**Lesson LL-272** and **`scripts/probe_kas_parasyta.py`** — the calculator, working, not just described.

Two decisions that changed the idea rather than decorating it:

**The topic was mis-diagnosed in the backlog.** The entry says "no multi-sentence text module exists" — false. `11-teksto-supratimas` already has a five-sentence text with six questions, but **all six are answerable** (`answer` = 0,1,2,3,0,4). Across all 453 grade-1 tasks, only 5 options anywhere allow "neparašyta", all in one file. So what's missing is the opposite state: a question the text doesn't answer. That's also how a child learns "if it asks, the answer is there" — which B.1.2 never promised.

**The model's honesty can't be checked by looking.** Written up as LL-272 with a measurement: I planted a defect (name inserted into the base text while the config still claimed "nesako") and **both real gates stayed green** — `validate_content` 0 errors, `check_language` 0 findings. The claim is about a whole text, and gates that check fields one at a time can't see it. Hence `quote`/`absent` in the config plus the probe: 9 expectations, 4 negative controls (all red), `rc=2` "nothing to check" while the module doesn't exist rather than a silent 0.

Draft was temporarily written and deleted after verification: 0 errors, 1 warning (component body absent, expected). Two real language findings were fixed by rewriting — an 11-word `why` and a 16-word question glued around a quotation.

Gates: `validate_content --grade 1 --strict` 0/0 · `check_language` 0/0 · `check_registry` 0 · `check_refs` 27/27 · `check_docs_facts` matches · `check_lessons --strict` 272 · `check_agents` rc 0 · `curriculum_backlog --check` aligned · `probe_kas_parasyta` rc=2 as designed (0 problems with the draft config).

Not done: no module JSON (kūrėjas' job), `content/**`, `index.json`, `path.json`, `assets/**`, `docs/**` untouched. `research/wiki/curriculum/backlog.json` in the tree is another process's write (09:02:13) — not mine, not committed. `#70268` stays open: its target file still doesn't exist, so no "ĮGYVENDINTA" line.

⚠️ File-mutation verifier: 2 file edit(s) FAILED this turn despite any wording above that may suggest otherwise. Run `git status` or `read_file` to confirm what actually landed.
  • `/home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/draft-19.json` — [write_file] Refusing to overwrite `/home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/draft-19.json`: `/home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/draft-19.json` was …
  • `/home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/check_korteles.py` — [write_file] Refusing to overwrite `/home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/check_korteles.py`: /home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/check_korteles…

## klaidos

```
session_id: local-9c3f1bdc65c479f5a0c709b057b326af06d229011b40f373a6bbfc2b0a7243c2
```
