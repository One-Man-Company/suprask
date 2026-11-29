# sistemos-architektas — 2026-11-29T2025

- paleidimas: #636 (manual)
- trukmė: 1520s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ agents/scope.py
│ @@ -320,6 +320,68 @@
│      return pattern.search(blob) is not None
│
│
│ +def topic_hits(topic: str, modules: list[tuple[str, str]]) -> dict:
│ +    """Temos žodžių sutapimas su kiekvienu moduliu — VIENA taisyklė abiem skaitytojams.
│ +
│ +    Kodėl atskira funkcija (#69707): tą patį klausimą „ar tema jau padengta?“
│ +    užduoda du skaitytojai — `coverage()` (žmogaus `min_topics` sąrašas
│ +    agento prompte) ir `scripts/curriculum_backlog.py::enrich()` (programos
│ +    pozicijos). Abu skaičiavo tuos pačius žodžių sutapimus savo kodu, todėl
│ +    viena tema tame pačiame prompte galėjo turėti DU atsakymus: matuota
│ +    2026-11-29 (#636) „Garso savybės“ ir „Medžiagų savybės“ — `min_topics`
│ +    blokas sakė „iš dalies“, o programos blokas — „padengta“.
│ +
│ +    Trys skaičiai, ne vienas:
│ +
│ +    - `text` — kiek temos žodžių rasta modulio TEKSTE (`title`, `subtitle`,
│ +      `strand`, `outcomes`),
│ +    - `id_only` — kiek jų rasta TIK failo varde (žmogaus duotas temos
│ +      pavadinimas, pvz. `30-dienos-rezimas-mityba`),
│ +    - `total` — `text + id_only`.
│ +
│ +    Modulio vardas yra įrodymas, kad kažkas tą temą kūrė, bet jis nėra
│ +    įrodymas, kad modulis ją MOKO: `Kūno dalys` ir `Kūno kultūra` prasideda
│ +    tuo pačiu žodžiu. Todėl žyma „padengta“ reikalauja bent vieno žodžio
│ +    modulio TEKSTE (`text >= 1`) — be šios sąlygos „Dienos rėžimas“ būtų
│ +    paskelbtas padengtu vien iš failo vardo, nors modulio tekstas kalba apie
│ +    kėlimąsi ir pusryčius, o temos branduolio (dienos eigos) nemoko (LL-18
│ +    atvirkštinė pusė: darbas, kuris jau padarytas).
│ +
│ +    Grąžina `{"words", "need", "rows"}`; `rows` rikiuota pagal įrodymo
│ +    stiprumą (daugiausia sutapimų, paskui daugiausia teksto, paskui id).
│ +    """
│ +    words = [w for w in _norm(topic).split() if len(w) >= 4] or _norm(topic).split()
│ +    need = max(1, -(-len(words) * 6 // 10))  # 60 %
│ +    rows: list[dict] = []
│ +    for mid, blob in modules:
│ +        key = _norm(mid)
│ +        text = sum(1 for w in words if _word_hits(w, blob))
│ +        id_only = sum(1 for w in words if _word_hits(w, key) and not _word_hits(w, blob))
│ +        if text + id_only:
│ +            rows.append({"id": mid, "text": text, "id_only": id_only,
│ +                         "total": text + id_only})
│ +    rows.sort(key=lambda r: (-r["total"], -r["text"], r["id"]))
│ +    return {"words": len(words), "need": need, "rows": rows}
│ +
│ +
│ +def topic_state(topic: str, modules: list[tuple[str, str]]) -> dict:
│ +    """`covered` / `partial` / `missing` vienai temai pagal `topic_hits`."""
│ +    hits = topic_hits(topic, modules)
│ +    need = hits["need"]
│ +    strong = [r for r in hits["rows"] if r["total"] >= need and r["text"] >= 1]
│ +    weak = [r for r in hits["rows"] if r not in strong]
│ +    return {
│ +        "topic": topic,
│ +        "covered": bool(strong),
│ +        "partial": bool(weak) and not strong,
│ +        "modules": [r["id"] for r in (strong + weak)][:4],
│ +        "matched": max((r["total"] for r in hits["rows"]), default=0),
│ +        "text_matched": max((r["text"] for r in hits["rows"]), default=0),
│ +        "words": hits["words"],
│ +        "need": need,
│ +    }
│ +
│ +
│  def coverage(grade: int) -> list[dict]:
│      """Ar minimalios temos jau turi bent vieną modulį.
│
│ @@ -327,46 +389,21 @@
│      parodyti, ko dar niekas nelietė, o ne pakeisti žmogaus sprendimą. Todėl
│      atsakymas turi tris reikšmes, ne dvi:
│
│ -    - `covered` — tema pakankamai sutampa su moduliu (≥60 % temų žodžių),
│ +    - `covered` — tema pakankamai sutampa su moduliu (≥60 % temų žodžių, iš
│ +      jų bent vienas — modulio tekste, ne vien failo varde),
│      - `partial` — modulis temą liečia, bet ne visus jos žodžius; tai DARBAS,
│        ne padengta tema (anksčiau toks atvejis atrodė kaip „DAR NĖRA“, o agentas
│        kūrė tai, kas jau buvo),
│ … omitted 43 diff line(s) across 1 additional file(s)/section(s)
│ scripts/curriculum_backlog.py
│ @@ -250,31 +250,27 @@
│  def enrich(rows: list[dict], grade: int) -> list[dict]:
│      """Prideda būseną: covered / partial / missing ir esamus modulius.
│
│ -    Lyginama ir su modulio TEKSTU, ir su jo ID (failo vardu). Be ID dalies
│ -    modulis su kūrybiniu pavadinimu atrodydavo nepadengtas: 53-asis modulis
│ -    `30-dienos-rezimas-mityba` vadinasi „Vėliau keltis — trumpesni pusryčiai",
│ -    o jo outcome'ai kalba apie kėlimąsi ir pusryčius — žodžių „dienos",
│ -    „režimas", „mityba" ten nėra, nors modulis būtent ta tema. `scope.coverage`
│ -    ID sutapimą skaičiuoja atskirai ir vertina jį daugiau, todėl darome taip pat.
│ +    Sąlyga NEra rašoma čia: ji gyvena `scope.topic_state()`, nes tą patį
│ +    klausimą užduoda ir agento prompto `min_topics` blokas
│ +    (`scope.coverage()`). Iki #69707 abu skaičiavo savo kodą — `enrich()`
│ +    dėliojo `hit + id_hit`, o `coverage()` sprendė tik iš `hit` — todėl
│ +    tame pačiame prompte „Medžiagų savybės“ ir „Garso savybės“ turėjo du
│ +    atsakymus (programos blokas „padengta“, žmogaus blokas „iš dalies“).
│ +    Skirtingi skaičiai tame pačiame agente yra ne du požiūriai, o klaida
│ +    (LL-21, LL-243).
│ +
│ +    Kodėl modulio ID svarbus: modulis su kūrybiniu pavadinimu atrodydavo
│ +    nepadengtas — `30-dienos-rezimas-mityba` vadinasi „Vėliau keltis —
│ +    trumpesni pusryčiai“, o jo outcome'ai kalba apie kėlimąsi ir pusryčius.
│ +    Todėl failo vardas skaitomas kaip papildomas įrodymas, bet ne vien jo
│ +    pakanka: `topic_state()` reikalauja bent vieno žodžio modulio tekste.
│      """
│      modules = _module_blobs(grade)
│ -    numbers: dict[str, int] = {}
│      for r in rows:
│ -        words = [w for w in scope._norm(r["topic"]).split() if len(w) >= 4] or scope._norm(r["topic"]).split()
│ -        scored = []
│ -        for mid, blob in modules:
│ -            hit = _matches(r["topic"], blob)
│ -            id_hit = _matches(r["topic"], scope._norm(mid))
│ -     

… PRALEISTA 983 SIMBOLIŲ IŠ 18983 (įrankių išklotinės) — visa ataskaita: agents/work/sistemos-architektas/00636/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

 +326,27 @@
│      Kodėl atskira funkcija (#69707): tą patį klausimą „ar tema jau padengta?“
│      užduoda du skaitytojai — `coverage()` (žmogaus `min_topics` sąrašas
│      agento prompte) ir `scripts/curriculum_backlog.py::enrich()` (programos
│ -    pozicijos). Abu skaičiavo tuos pačius žodžių sutapimus savo kodu, todėl
│ -    viena tema tame pačiame prompte galėjo turėti DU atsakymus: matuota
│ -    2026-11-29 (#636) „Garso savybės“ ir „Medžiagų savybės“ — `min_topics`
│ -    blokas sakė „iš dalies“, o programos blokas — „padengta“.
│ -
│ -    Trys skaičiai, ne vienas:
│ +    pozicijos). Abu skaičiavo tuos pačius žodžių sutapimus savo kodu ir
│ +    skirtingai, todėl viena tema tame pačiame prompte turėjo DU atsakymus:
│ +    matuota 2026-11-29 (#636) „Garso savybės“ ir „Medžiagų savybės“ —
│ +    `min_topics` blokas sakė „iš dalies“, o programos blokas — „padengta“.
│ +
│ +    Trys skaičiai vienam moduliui:
│
│      - `text` — kiek temos žodžių rasta modulio TEKSTE (`title`, `subtitle`,
│        `strand`, `outcomes`),
│      - `id_only` — kiek jų rasta TIK failo varde (žmogaus duotas temos
│        pavadinimas, pvz. `30-dienos-rezimas-mityba`),
│ -    - `total` — `text + id_only`.
│ -
│ -    Modulio vardas yra įrodymas, kad kažkas tą temą kūrė, bet jis nėra
│ -    įrodymas, kad modulis ją MOKO: `Kūno dalys` ir `Kūno kultūra` prasideda
│ -    tuo pačiu žodžiu. Todėl žyma „padengta“ reikalauja bent vieno žodžio
│ -    modulio TEKSTE (`text >= 1`) — be šios sąlygos „Dienos rėžimas“ būtų
│ -    paskelbtas padengtu vien iš failo vardo, nors modulio tekstas kalba apie
│ -    kėlimąsi ir pusryčius, o temos branduolio (dienos eigos) nemoko (LL-18
│ -    atvirkštinė pusė: darbas, kuris jau padarytas).
│ +    - `total` — `text + id_only`, t. y. kiekvienas temos žodis
│ +      suskaičiuojamas VIENĄ kartą.
│ +
│ +    `id_only` yra būtinas: modulis su kūrybiniu pavadinimu kitu atveju
│ +    atrodo nepadengtas („Vėliau keltis — trumpesni pusryčiai“ nevartoja
│ +    žodžių „dienos“, „režimas“). Bet jis skaičiuojamas atskirai, o ne
│ +    pridedamas prie `text` — buvęs `hit + id_hit` tą patį žodį, rastą ir
│ +    tekste, ir faile, skaičiavo DU kartus (LL-21 šeima: skaičius, kurio
│ +    niekas neperskaičiuoja). Todėl `02-medziagu-bandymas` temai „Medžiagų
│ +    savybės“ turėjo 2 sutapimus iš 2, nors temą atitinka vienu žodžiu.
│
│      Grąžina `{"words", "need", "rows"}`; `rows` rikiuota pagal įrodymo
│      stiprumą (daugiausia sutapimų, paskui daugiausia teksto, paskui id).
│ @@ -368,8 +369,8 @@
│      """`covered` / `partial` / `missing` vienai temai pagal `topic_hits`."""
│      hits = topic_hits(topic, modules)
│      need = hits["need"]
│ -    strong = [r for r in hits["rows"] if r["total"] >= need and r["text"] >= 1]
│ -    weak = [r for r in hits["rows"] if r not in strong]
│ +    strong = [r for r in hits["rows"] if r["total"] >= need]
│ +    weak = [r for r in hits["rows"] if r["total"] < need]
│      return {
│          "topic": topic,
│          "covered": bool(strong),
│ @@ -389,8 +390,8 @@
│      parodyti, ko dar niekas nelietė, o ne pakeisti žmogaus sprendimą. Todėl
│      atsakymas turi tris reikšmes, ne dvi:
│
│ -    - `covered` — tema pakankamai sutampa su moduliu (≥60 % temų žodžių, iš
│ -      jų bent vienas — modulio tekste, ne vien failo varde),
│ +    - `covered` — tema pakankamai sutampa su moduliu (≥60 % temų žodžių,
│ +      kiekvienas skaičiuojamas kartą — tekste arba failo varde),
│      - `partial` — modulis temą liečia, bet ne visus jos žodžius; tai DARBAS,
│        ne padengta tema (anksčiau toks atvejis atrodė kaip „DAR NĖRA“, o agentas
│        kūrė tai, kas jau buvo),
│ scripts/curriculum_backlog.py
│ @@ -242,11 +242,6 @@
│      return scope._module_texts(grade)
│
│
│ -def _matches(topic: str, blob: str) -> int:
│ -    words = [w for w in scope._norm(topic).split() if len(w) >= 4] or scope._norm(topic).split()
│ -    return sum(1 for w in words if scope._word_hits(w, blob))
│ -
│ -
│  def enrich(rows: list[dict], grade: int) -> list[dict]:
│      """Prideda būseną: covered / partial / missing ir esamus modulius.
│
│ scripts/probe_scope_topic_state.py
│ @@ -0,0 +1,171 @@
│ +#!/usr/bin/env python3
│ +"""Zondas `scope.topic_state()` — VIENA taisyklė abiem skaitytojams (#69707, LL-243).
│ +
│ +Kodėl šis failas egzistuoja
│ +---------------------------
│ +`agents/scope.py::coverage()` atsako į klausimą „ar žmogaus sąrašo tema jau
│ +turima?“, o `scripts/curriculum_backlog.py::enrich()` — į tą patį klausimą
│ +programos pozicijai. Abu ėjo į tą patį agento promptą (`agents/run.py`
│ +`scope_brief()` → `min_topics` blokas ir `_backlog_brief()` → programos
│ +blokas), bet skaičiavo SKIRTINGAI:
│ +
│ +  · `coverage()` sprendė tik iš teksto sutapimų (`matched`), o failo vardo
│ +    sutapimą (`id_hit`) naudojo vien rikiavimui;
│ +  · `enrich()` sprendė iš `hit + id_hit`, tad tą patį žodį, rastą ir tekste,
│ +    ir failo varde, skaičiavo DU kartus.
│ +
│ +Matuota 2026-11-29 (#636) tame pačiame prompte: „Garso savybės“ ir
│ +„Medžiagų savybės“ — žmogaus blokas „iš dalies“, programos blokas
│ +„padengta“. Agentas, gavęs du atsakymus į vieną klausimą, renkasi vieną iš
│ +jų, o kuris teisingas — nežino (LL-21, LL-243).
│ +
│ +Zondas kviečia TĄ PAČIĄ funkciją, kurią kviečia abu skaitytojai. Kopijos
│ +tikrinimas žaliuotų savaime ir neįrodytų nieko (LL-36).
│ +
│ +  T1  failo vardo sutapimas įskaitomas: modulis, kurio pavadinimas
│ +      kūrybinis, bet failas vadinasi temos žodžiais, nėra „missing“
│ +  T2  tas pats žodis neskaičiuojamas du kartus: 1 temos žodis, rastas ir
│ +      tekste, ir faile → `total` 1, ne 2
│ +  T3  dalinis sutapimas lieka `partial`, o ne `covered`
│ +  T4  `coverage()` ir `backlog.enrich()` duoda TĄ PAČIĄ būseną tai pačiai
│ +      temai (šiandien tai 29 žmogaus temos, palygintos su programos eilute)
│ +  T5  neigiama kontrolė: senasis `covered = matched >= need` (be failo
│ +      vardo) turi duoti „partial“ ten, kur naujasis duoda „covered“
│ +  T6  „Orų reiškiniai“ nepasidaro padengti iš „metų laikų“ modulio
│ +      (prefiksų lyginimo spąstai: „reisk“ neturi sutapti su „reiškia“)
│ +  T7  `check_agents`-nepriklausoma: sakinio tekste nėra šių temų —
│ +      rezultatas gaunamas iš tikrų `content/lt/grade-01` failų
│ +
│ +Be tinklo, be git, be failų rašymo. Tinka CI ciklui `for f in probe_*.py`.
│ +
│ +Naudojimas:
│ +    python3 scripts/probe_scope_topic_state.py     # 0 — visi lūkesčiai išsipildė
│ +"""
│ +
│ +from __future__ import annotations
│ +
│ +import pathlib
│ +import sys
│ +
│ +HERE = pathlib.Path(__file__).resolve().parent
│ +ROOT = HERE.parent
│ +sys.path.insert(0, str(ROOT / "agents"))
│ +sys.path.insert(0, str(HERE))
│ +
│ +import scope  # noqa: E402
│ +import curriculum_backlog as cb  # noqa: E402
│ +
│ +results: list[tuple[str, bool, str]] = []
│ +
│ +
│ +def case(name: str, ok: bool, detail: str) -> None:
│ +    results.append((name, ok, detail))
│ +    print(f"{'✔' if ok else 'KLAIDA'} {name} — {detail}")
│ +
│ +
│ +# Dirbtiniai moduliai: (id, normalizuotas tekstas), kaip grąžina `_module_texts()`.
│ +CREATIVE = [
│ +    # Failas vadinasi temos žodžiais, tekstas — kūrybinis (tikras atvejis:
│ +    # 30-dienos-rezimas-mityba „Vėliau keltis — trumpesni pusryčiai“).
│ +    ("30-dienos-rezimas-mityba", "veliau keltis trumpesni pusryciai"),
│ +    # Nesusijęs modulis, kuris turi vieną atsitiktinį žodį.
│ +    ("08-metu-laikai", "metu laikai ziema vasara ruduo pavasaris"),
│ +]
│ +
│ +# ---------------------------------------------------------------------------
│ +# T1 — failo vardo sutapimas įskaitomas
│ +# ---------------------------------------------------------------------------
│ +st = scope.topic_state("Dienos rėžimas", CREATIVE)
│ … omitted 93 diff line(s) across 1 additional file(s)/section(s)
│ scripts/probe_scope_topic_state.py
│ @@ -93,12 +93,14 @@
│  # ---------------------------------------------------------------------------
│  # T3 — dalinis sutapimas lieka „partial“
│  # ---------------------------------------------------------------------------
│ -half = [("01-garsas-ir-raide", "garsas ir raide")]
│ -st = scope.topic_state("Garsai ir raidės", half)
│ +# Modulio tekstas IR failo vardas turi tik vieną temos žodį („sakinio“), o
│ +# „struktūra“ nevartoja — todėl 1 iš 2.
│ +half = [("03-sakinio-zodziai", "sakinio zodziu tvarka")]
│ +st = scope.topic_state("Sakinio struktūra", half)
│  case("T3 rastas 1 iš 2 žodžių → partial, ne covered",
│       (not st["covered"]) and st["partial"],
│       f"covered={st['covered']} partial={st['partial']} "
│ -     f"matched={st['matched']}/{st['need']}")
│ +     f"matched={st['matched']}/{st['need']} text={st['text_matched']}")
│
│  # ---------------------------------------------------------------------------
│  # T4 — abu skaitytojai sutaria tai pačiai temai
Done.

**ĮGYVENDINTA: #69707**

**Ką matavau (prieš)**
`system_report` (190 paleidimų / 7 d.): `sistemos-architektas` 43 %, `metodininkas` 43 %, `simuliaciju-inzinierius` 28 %, `leidejas` 28 %, `publikavimo-agentas` 23 %, `kurejas` 18 %; pasiūlymai 271 (new 34, blocked 5), sisteminėje eilėje 27. `runs.db` 14 d.: didžiausias nuostolis — 18 paleidimų `skipped: lock` (900 s laukimas), ne tuščias darbas.

Bet sisteminėje eilėje seniausias punktas (#5342, 21 d.) yra daugiaetapis, todėl ėmiau #69707 — vienintelį, kurį galima išmatuoti ir uždaryti per vieną paleidimą, ir kuris liečia **kiekvieną** agento promptą, ne vieną vaidmenį.

**Rastas defektas**
`agents/run.py::scope_brief()` į tą patį promptą įdeda du padengties blokus: žmogaus `min_topics` (`scope.coverage()`) ir programos „PROGRAMOS PADENGTIS“ (`curriculum_backlog.enrich()`). Abu atsako į tą patį klausimą — ir tame pačiame prompts „Garso savybės“ bei „Medžiagų savybės“ gavo **du atsakymus**: „iš dalies — temos branduolio dar nėra“ / „padengta“.

Priežastis dviguba: `coverage()` sprendė tik iš teksto (failo vardo sutapimą naudojo vien rikiavimui), o `enrich()` sprendė iš `hit + id_hit` — ir tą patį žodį, rastą ir tekste, ir faile, skaičiavo **du kartus**.

**Kodėl neįgyvendinau pasiūlymo pažodžiui**
Išmatavau, kad `matched + id_hit` apverstų **15 iš 29** žmogaus temų į „padengta“, įskaitant „Sakinio struktūra“ ir „Laikas ir laikrodis“, kurių branduolio dar nėra.

**Ką keičiau**
- `agents/scope.py` — sąlyga iškelta į vieną `topic_hits()` / `topic_state()` su trimis įvardytais skaičiais (`text`, `id_only`, `total`). `total` skaičiuoja kiekvieną temos žodį **vieną kartą**, ne `text + id`.
- `scripts/curriculum_backlog.py` — `enrich()` nebeturi savo kopijos, kviečia tą pačią funkciją; pašalinta `_matches()`.
- `scripts/probe_scope_topic_state.py` (naujas) — 7 lūkesčiai, įsijungia į CI per esamą ciklą.
- `pamokos.md` — LL-262 (262 įrašai). `system-journal.md` — įrašas.

**Patikra**
- Zondas **7/7**, rc 0, < 1 s, be tinklo.
- **Neigiama kontrolė end-to-end** su `git show HEAD:` abiem failams, tame pačiame procese: **2 priešpriešos** („Medžiagų savybės“, „Garso savybės“); su dabartiniais — **0**.
- `scope_brief()` realiai: abu blokai sutaria. `backlog`: 43 padengta / 4 iš dalies / 0 be modulio (buvo 46/1/0); trys pasikeitusios pozicijos patikrintos ranka — nė viena neturi ≥60 % temos žodžių, sena žyma rėmėsi dvigubu skaičiavimu.
- Visi 51 `probe_*.py` rc 0; `validate_content --strict`, `check_agents`, `check_lessons` (262), `check_docs_facts`, `check_ui`, `check_art`, `check_refs`, `check_language`, `curriculum_backlog --check` — rc 0.
- Dashboard po `restart`: `/api/grades` rodo naujus skaičius (1 kl.: 7 → 13 padengtų), HTTP 200. Grafikai neliesti.

**Neišspręsta sąmoningai**
#69708 (`scope.json` — žmogaus sprendimas, man draudžiamas). #69706/#69436 (rašybos vartas — reikia kalbos šaltinio sprendimo, ne mano; imti abu iš karto reiškia rašyti vieną vartą du kartus). #69172 (`check_ui` + `el.hidden` — reikia naršyklės matavimo, biudžetas baigėsi). #5342, #56655 — daugiaetapiai. #42973 — `AGENTS.md` draudžiamas. `content/`, `assets/js/sims/`, `agents/scope.json` — neliesti.

## klaidos

```
session_id: local-b0a4570dd1eb9e76d012e25e3e3b8e273276170b9054848abf9f61e721928663
```
