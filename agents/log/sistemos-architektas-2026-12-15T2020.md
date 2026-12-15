# sistemos-architektas — 2026-12-15T2020

- paleidimas: #929 (manual)
- trukmė: 1274s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/validate_content.py
│ @@ -169,6 +169,119 @@
│      return bodies
│
│
│ +# --- sim.config žodžių skiemenys (LL-108, LL-123, #29003) -----------------
│ +# `sim.config.words[].syllables` reikšmė gali būti bet kokia: gyvumo patikra
│ +# tikrina tik rakto panaudojimą, garso vartai — ar įrašas yra, o ar „mo“ +
│ +# „kyk“ + „la“ duoda žodį „mokykla“, netikrino niekas. Todėl du priešingi to
│ +# paties žodžio skaidymai gyveno tame pačiame faile, o visi vartai buvo žali
│ +# (LL-123). Ši patikra nesprendžia kalbos taisyklės (ar mo-kyk-la, ar
│ +# mo-ky-kla — tai sprendžia šaltinis), tik sustabdo atvejį, kai plytelės rodo
│ +# kitą žodį, negu vaikas turi perskaityti.
│ +_VOWELS = set("aąeęėiįiouųūyAĄEĘĖIĮIOUŲŪY")
│ +
│ +
│ +def check_sim_words(rel: str, cfg: dict, rep: Report) -> None:
│ +    words = cfg.get("words")
│ +    if not isinstance(words, list):
│ +        return
│ +    for i, item in enumerate(words, 1):
│ +        if not isinstance(item, dict) or "syllables" not in item:
│ +            continue
│ +        word = item.get("word")
│ +        syllables = item.get("syllables")
│ +        if not isinstance(word, str) or not word.strip():
│ +            rep.err(
│ +                f"{rel}: „sim.config.words[{i}]“ neturi „word“ — skiemenų "
│ +                "neįmanoma palyginti su žodžiu (#29003, LL-108)"
│ +            )
│ +            continue
│ +        if not isinstance(syllables, list) or not syllables:
│ +            rep.err(
│ +                f"{rel}: „sim.config.words[{i}].syllables“ turi būti ne tuščias "
│ +                f"sąrašas žodžiui „{word}“ (#29003, LL-108)"
│ +            )
│ +            continue
│ +        if any(not isinstance(s, str) or not s.strip() for s in syllables):
│ +            rep.err(
│ +                f"{rel}: „sim.config.words[{i}].syllables“ žodyje „{word}“ turi "
│ +                "tuščią ar ne tekstinį skiemenį (#29003, LL-108)"
│ +            )
│ +            continue
│ +        joined = "".join(syllables)
│ +        if joined.casefold() != word.strip().casefold():
│ +            rep.err(
│ +                f"{rel}: „sim.config.words[{i}]“ skiemenys {syllables} sudaro "
│ +                f"„{joined}“, o žodis yra „{word}“ — plytelės rodo ne tą žodį, "
│ +                "kurį vaikas turi perskaityti (#29003, LL-108)"
│ +            )
│ +        for j, syl in enumerate(syllables, 1):
│ +            if not any(ch in _VOWELS for ch in syl):
│ +                rep.err(
│ +                    f"{rel}: „sim.config.words[{i}].syllables[{j}]“ = „{syl}“ "
│ +                    f"neturi nė vieno balsio — tai ne skiemuo žodyje „{word}“ "
│ +                    "(#29003, LL-123)"
│ +                )
│ +
│ +
│ +# --- sim.config zone/miss danga (LL-117, #24447) --------------------------
│ +# Grįžtamasis ryšys, priklausantis nuo pasirinkto elemento, turi būti visas:
│ +# jei `questions[]` klausimas turi `zone`, tai kiekvienai `zones[]` daliai,
│ +# išskyrus tą zoną, `miss` žemėlapyje turi būti įrašas. Trūkstamas įrašas
│ +# anksčiau atrodė kaip veikiantis atsarginis sakinys kode (LL-117), todėl
│ +# vaikas, paspaudęs kitą dalį, girdėdavo bendrą frazę, kuri nepaaiškino jo
│ +# klaidos. Patikra neturi reikalauti konkrečių žodžių, tik dangos — todėl ji
│ +# neprieštarauja mokytojo laisvei formuluoti.
│ +def check_zone_miss(rel: str, cfg: dict, rep: Report) -> None:
│ +    blocks: list[tuple[str, dict]] = []
│ +    if isinstance(cfg.get("zones"), list) and isinstance(cfg.get("questions"), list):
│ +        blocks.append(("sim.config", cfg))
│ +    for key, val in cfg.items():
│ +        if (isinstance(val, dict) and isinstance(val.get("zones"), list)
│ +                and isinstance(val.get("questions"), list)):
│ +            blocks.append((f"sim.config.{key}", val))
│ +    for where, block in blocks:
│ +        zone_ids = []
│ +        for z in block.get("zones") or []:
│ +            if isinstance(z, dict) and isinstance(z.get("id"), str) and z["id"].strip():
│ +                zone_ids.append(z["id"])
│ … omitted 52 diff line(s) across 1 additional file(s)/section(s)
│ docs/KURINIO-STANDARTAS.md
│ @@ -97,6 +97,8 @@
│  5. **Be išorinių resursų.** Jokių CDN, šriftų, sekimo skriptų, tinklo užklausų po įkėlimo.
│  6. **Mobilus pirmiausia.** Veikia 360 px pločio ekrane; lietimo taikiniai ≥ 48 px.
│  7. **Tvarkingas išėjimas.** Jei naudojami `setInterval`/`setTimeout`, grąžinama valymo funkcija.
│ +
│ +**Regimasis ir girdimasis kanalas — atskiri laukai.** Jei simuliacija turi ir regimą (kortelė, užrašas, lentelė), ir girdimą (balsas) kanalą, jie aprašomi atskirais `sim.config` laukais: regimasis lieka `label` (arba `title`, `text`), girdimasis — `say`. Tęsti abu iš vieno lauko draudžiama: kai modelis parodo ne žodinį įvykį (linktelėjimą, mostą), vaikas kortelėje mato veiksmo pavadinimą, o balsas taria tą patį pavadinimą vietoj to, ką žmogus iš tikrųjų pasakė (LL-116). Sąmoninga tyla žymima **tuščia eilute** (`"say": ""`), ne lauko nebuvimu, ir niekada nepaliekama be paaiškinimo vaikui: šalia pasakoma, kad žmogus nieko nesakė. Jei `say` lauko nėra, tariamas `label` — ši sutartis leidžiama tik tada, kai abu kanalai neša tą patį tekstą (pvz. žodinis sveikinimas „Labas!“).
│
│  ## 5. Vertinimo lygiai
│
│ docs/KURINIO-STANDARTAS.md
│ @@ -237,7 +237,7 @@
│  laukas `scaled_unapplied` pasako, jei šaknies šriftas nepakilo (tada matavimas
│  būtų apie nieką, o ne apie „telpa“).
│
│ -Validatorius tikrina: JSON validumą, privalomus laukus, ID unikalumą, nuorodų į failus egzistavimą, simuliacijos registravimą, užduočių skaičių, `hint`/`why` buvimą, atsakymų pasiskirstymą, teksto ilgį, diakritiką, draudžiamus žodžius, `renamed_from` vienareikšmiškumą (§7.1) ir jo sutapimą su `scripts/known_renames.json`.
│ +Validatorius tikrina: JSON validumą, privalomus laukus, ID unikalumą, nuorodų į failus egzistavimą, simuliacijos registravimą, užduočių skaičių, `hint`/`why` buvimą, atsakymų pasiskirstymą, teksto ilgį, diakritiką, draudžiamus žodžius, `renamed_from` vienareikšmiš

… PRALEISTA 20547 SIMBOLIŲ IŠ 38547 (įrankių išklotinės) — visa ataskaita: agents/work/sistemos-architektas/00929/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

kodėl neužtenka“ pastaba; §2.6 komentarai
│ +        # („padengta …“, „sąmoningai ne ekrane …“) nėra nei `gap`, nei
│ +        # pasenęs teiginys (#106266).
│ +        if _ABSENCE_RE.search(extra) and extra not in (dst.get("gap") or ""):
│              dst["gap"] = ((dst.get("gap", "") + " " + extra).strip()
│                            if dst.get("gap") else extra)
│      # Užpildyta pozicija negali nešti „ko trūksta“ pastabos: jei moduliai
│      # ją moko, ta pastaba yra pasenęs wiki teiginys, o ne darbo užsakymas.
│      # Ji prijungiama prie `stale_claim` (o ne užrašoma vietoj jo), kad liktų
│      # matoma ir būtų taisoma šaltinyje, o ne skaitoma kaip dar neatliktas
│ -    # darbas (LL-37).
│ +    # darbas (LL-37). Komentaro eilutė, kuri `nėra` nerašo, tiesiog
│ +    # atmetama, o ne tampa melagingu pasenusiu teiginiu.
│      if dst["status"] == "covered" and dst.get("gap"):
│          gap = dst.pop("gap")
│ -        have = dst.get("stale_claim") or ""
│ -        dst["stale_claim"] = f"{have} (šaltinis rašo: „{gap}“)".strip() if have else gap
│ +        if _ABSENCE_RE.search(gap):
│ +            have = dst.get("stale_claim") or ""
│ +            dst["stale_claim"] = f"{have} (šaltinis rašo: „{gap}“)".strip() if have else gap
│      for field in ("strand", "sritis", "outcome", "source", "level",
│                    "interactivity", "hours"):
│          if not dst.get(field) and src.get(field):
│ agents/system-journal.md
│ @@ -1188,3 +1188,77 @@
│    - `runs.summary` seni įrašai liko su išklotine — atgal nieko neperrašiau
│      (istorija yra audito pėdsakas).
│
│ +## 2026-12-15 20:36 · sistemos-architektas #929
│ +
│ +- **Mačiau** (`scripts/system_report.py`, 20:20 → 20:36): 138 paleidimų per
│ +  7 d. (po — 137, vienas istorinis iškrito iš lango), mano eilėje 24 sisteminiai,
│ +  `new` 29, `blocked` 9, `done` 281, seniausias #5342 (37 d.). Trys matuoti
│ +  dalykai: (1) `probe_backlog_merge.py` buvo **14/15 raudonas** — T9 tikėjosi
│ +  47 pozicijų, o generatorius davė 51 su 4 išgalvotais `target` ir pervadintais
│ +  26.4.1/26.1.2; CI vartas „Programos padengties eilė“ buvo žalias, nes
│ +  `--check` lygina failą su tuo pačiu klaidingu skaitytuvu (LL-326);
│ +  (2) `validate_content.py` netikrino `sim.config.words[].syllables` (LL-108)
│ +  ir `questions[].zone`/`miss` dangos (LL-117); (3) KURINIO-STANDARTAS §4
│ +  neaprašė `label`/`say` atskyrimo — taisyklė gyveno tik simuliacijos kode
│ +  (LL-116). Eilės seniausias po neįmanomų/imtų sąmoningai buvo #24307,
│ +  #24447, #29003, o raudonas zondas vedė prie #106266 / #107536.
│ +- **Keičiau:**
│ +  - `docs/KURINIO-STANDARTAS.md` — §4 papildyta pastraipa apie regimąjį
│ +    (`label`) ir girdimąjį (`say`) kanalus, tuščią `say: ""` kaip sąmoningą tylą
│ +    ir paaiškinimą vaikui; §8 išvardyti nauji validatoriaus patikrinimai
│ +    (#24307).
│ +  - `scripts/validate_content.py` — `check_sTP`? no. `check_sim_words()`:
│ +    skiemenų junginys be tarpų turi sutapti su `word` (didžiųjų raidžių
│ +    skirtumas neturi kilti klaidos), kiekvienas skiemuo turi būti su balsiu;
│ +    `check_zone_miss()`: klausimas su `zone` turi turėti `miss` įrašą kiekvienai
│ +    `zones[] - {zone}` daliai, o `zone` ir `miss` raktai turi egzistuoti
│ +    `zones[]` sąraše. Abu kviečiami `check_sim_config()` prieš ieškant
│ +    komponento kūno (#24447, #29003).
│ +  - `scripts/curriculum_backlog.py` — `_code_rows()` skaito tik §2.2 skyrių,
│ +    `_gaps()` režimą užbaigia ties bet kuria `##`/`###` antrašte, `build()`
│ +    pirmiausia ima §2.2 koduotas eilutes ir atmeta komentarų eilutes su §2.2
│ +    neturinčiu kodu, o `_asserts_absence()`/`_merge()` nebevadina §2.6
│ +    teigiamų komentarų „pas manipuliantys“? no. „pasenusiais“ teiginiais;
│ +    pergeneruoti `research/wiki/curriculum/backlog.{json,md}` → 47 pozicijos,
│ +    46/1/0, vardai atstatyti (26.4.1 „Judėjimas“, 26.1.1 „Saugus elgesys“)
│ +    (#106266).
│ +  - `scripts/backlog_proposals.py` — `_is_program_position()` atmeta eilutes su
│ +    `section = "Ko platformoje nėra"`, tuščiu `sritis` arba `outcome` pradedamu
│ +    „programoje … nėra“; `_target_number_problem()` atmeta jau esantį failą ar
│ +    pasislinkusį numerį; praleidimai pranešami eilute „! praleista: …“ (#107536).
│ +  - `scripts/probe_sim_config twist`? no. `scripts/probe_sim_config_gates.py`
│ +    (naujas, 13 lūkesnių) ir `scripts/probe_backlog_plan_gate.py` (naujas, 6)
│ +    su teigiamomis ir neigiamomis kontrolėmis.
│ +- **Kodėl:** visos trys šeimos turi tą pačią ligą — taisyklė gyvavo žodžiais
│ +  arba viename kode, o vartai jos nematė arba lygino ne tą tekstą. Žodyno
│ +  invariantas ir zone/miss danga buvo pamokose, bet ne validatoriuje;
│ +  backlog skaitytuvas tą patį markdowną skaitė kaip duomenis ir komentarus;
│ +  eilė nepriėmė eilutės be programos kodo ir jos `target` numerio netikrino.
│ +  Neimta tai, kas reikalauja žmogaus sprendimo ar kelių etapų.
│ +- **Patikra:** `validate_content.py --strict` 0/0 rc 0;
│ +  `probe_sim_config_gates.py` **13/13**; `curriculum_backlog.py --check`
│ +  47 pozicijos, 0 be modulio; `probe_backlog_merge.py` **15/15** (buvo 14/15);
│ +  `probe_backlog_plan_gate.py` **6/6**; `probe_wiki_vardai_backlog.py`
│ +  **15/15**; `probe_backlog_gate.py` praėjo; `probe_field_limits.py` 10/10;
│ +  `probe_palette_gate.py` 7/7; `probe_scope_topic_state.py` 8/8. Neigiama
│ +  kontrolė laikinoje kopijoje: į §2.6 įtraukus `| 26.9.9 …`, lieka 47
│ +  pozicijos, 26.4.1 — „Judėjimas“, 26.1.1 — „Saugus elgesys“.
│ +  `check_agents.py` rc 0 (įspėjimų 2 — tie patys kaip prieš: sisteminiai >3 d.
│ +  ir #55248/#42973 tikslas dar nesukurtas); `check_lessons.py` 329;
│ +  `check_docs_facts.py` 0/0; `check_ui.py` 0/0; `check_art.py` ✔;
│ +  `check_language.py --grade 1 --strict` 0/0; `check_registry.py --grade 1`
│ +  0 problemų; `py_compile` OK. `ROLES` neliestas → `deploy/gen_timers.py`
│ +  nereikėjo; dashboard neliestas.
│ +- **Neišspręsta sąmoningai:**
│ +  - **#5342** (worktree izoliacija, 37 d.) — pats pasiūlymas rašo, kad vienu
│ +    žingsniu negalimas; imta matuojami darbai, o ne aklas 15 vaidmenų
│ +    perrašymas.
│ +  - **#24171** (netaisyklingų formų sąrašas) — patikrinta: trys jo formos yra
│ +    taisyklingos (kaip #69706 įvardijo tą pačią šeimą); sąrašas atmestų
│ +    teisingus sakinius.
│ +  - **#69708** (`scope.json`) ir **#42973** (`AGENTS.md`) — žmogaus sprendimas;
│ +    **#112684** (`push_backlog()` pėdsakas) — atskiras pjūvis, palikta eilėje;
│ +    **#69436/#69706** — reikia kalbos šaltinio sprendimo.
│ +  - `content/`, `assets/js/sims/`, `agents/scope.json`, šaknies `AGENTS.md` —
│ +    neliesti.
│ +
│ agents/system-journal.md
│ @@ -1207,7 +1207,7 @@
│      (`label`) ir girdimąjį (`say`) kanalus, tuščią `say: ""` kaip sąmoningą tylą
│      ir paaiškinimą vaikui; §8 išvardyti nauji validatoriaus patikrinimai
│      (#24307).
│ -  - `scripts/validate_content.py` — `check_sTP`? no. `check_sim_words()`:
│ +  - `scripts/validate_content.py` — `check_sim_words()`:
│      skiemenų junginys be tarpų turi sutapti su `word` (didžiųjų raidžių
│      skirtumas neturi kilti klaidos), kiekvienas skiemuo turi būti su balsiu;
│      `check_zone_miss()`: klausimas su `zone` turi turėti `miss` įrašą kiekvienai
│ agents/system-journal.md
│ @@ -1218,7 +1218,7 @@
│      `_gaps()` režimą užbaigia ties bet kuria `##`/`###` antrašte, `build()`
│      pirmiausia ima §2.2 koduotas eilutes ir atmeta komentarų eilutes su §2.2
│      neturinčiu kodu, o `_asserts_absence()`/`_merge()` nebevadina §2.6
│ -    teigiamų komentarų „pas manipuliantys“? no. „pasenusiais“ teiginiais;
│ +    teigiamų komentarų „pasenusiais“ teiginiais;
│      pergeneruoti `research/wiki/curriculum/backlog.{json,md}` → 47 pozicijos,
│      46/1/0, vardai atstatyti (26.4.1 „Judėjimas“, 26.1.1 „Saugus elgesys“)
│      (#106266).
│ agents/system-journal.md
│ @@ -1226,7 +1226,7 @@
│      `section = "Ko platformoje nėra"`, tuščiu `sritis` arba `outcome` pradedamu
│      „programoje … nėra“; `_target_number_problem()` atmeta jau esantį failą ar
│      pasislinkusį numerį; praleidimai pranešami eilute „! praleista: …“ (#107536).
│ -  - `scripts/probe_sim_config twist`? no. `scripts/probe_sim_config_gates.py`
│ +  - `scripts/probe_sim_config_gates.py`
│      (naujas, 13 lūkesnių) ir `scripts/probe_backlog_plan_gate.py` (naujas, 6)
│      su teigiamomis ir neigiamomis kontrolėmis.
│  - **Kodėl:** visos trys šeimos turi tą pačią ligą — taisyklė gyvavo žodžiais
│ agents/system-journal.md
│ @@ -1200,7 +1200,7 @@
│    (2) `validate_content.py` netikrino `sim.config.words[].syllables` (LL-108)
│    ir `questions[].zone`/`miss` dangos (LL-117); (3) KURINIO-STANDARTAS §4
│    neaprašė `label`/`say` atskyrimo — taisyklė gyveno tik simuliacijos kode
│ -  (LL-116). Eilės seniausias po neįmanomų/imtų sąmoningai buvo #24307,
│ +  (LL-116). Eilės seniausias imamas buvo #24307,
│    #24447, #29003, o raudonas zondas vedė prie #106266 / #107536.
│  - **Keičiau:**
│    - `docs/KURINIO-STANDARTAS.md` — §4 papildyta pastraipa apie regimąjį
ĮGYVENDINTA: #24307, #24447, #29003, #106266, #107536

Matavimas (system_report): 20:20 buvo 138 paleidimai per 7 d., 24 sisteminiai pasiūlymai, 29 new, 9 blocked, 281 done, seniausias #5342 (37 d.); 20:36 — 137 paleidimai, tie patys eilės skaičiai (bėgiklis dar neuždarė šiame commit'e deklaruotų numerių). Rastas raudonas `probe_backlog_merge.py` (14/15) ir trys neaprašytos sim.config/standarto spragos.

Pakeitimai:
- docs/KURINIO-STANDARTAS.md — §4 papildyta `label`/`say` atskyrimo pastraipa, tuščia `say: ""` elgsena ir paaiškinimu vaikui; §8 išvardyti nauji patikrinimai (#24307).
- scripts/validate_content.py — `check_sim_words()` (skiemenys be tarpų turi sudaryti `word`, kiekvienas su balsiu) ir `check_zone_miss()` (`zones[] - {zone}` danga, raktai tik iš `zones[]`); kviečiami `check_sim_config()` (#24447, #29003).
- scripts/curriculum_backlog.py — skisexual? no — `_code_rows()` skaito tik §2.2 skyrių; `_gaps()` režimą užbaigia ties bet kuria `##`/`###` antrašte; `build()` pirmiausia ima §2.2 koduotas eilutes ir atmeta komentarų eiles su §2.2 neturinčiu kodu; `_asserts_absence()`/`_merge()` nebevadina §2.6 pozityvių komentarų pasenusiais teiginiais; pergeneruoti `research/wiki/curriculum/backlog.{json,md}` → 47 pozicijos, 46/1/0, atstatyti oficialūs vardai (26.4.1 „Judėjimas“, 26.1.1 „Saugus elgesys“) (#106266).
- scripts/backlog_proposals.py — `_is_program_position()` atmeta eilutes su `section = "Ko platformoje nėra"`, tuščiu `sritis` arba `outcome` „programoje … nėra“; `_target_number_problem()` atmeta jau esantį failą ar pasislinkusį numerį; praleidimai spausdinami (#107536).
- scripts/probe_sim_config_gates.py (13 lūkesnių) ir scripts/probe_backlog_plan_gate.py (6 lūkesniai) — naujiENA? no — naujos patikros su teigiamomis ir neigiamomis kontrolėmis.
- agents/system-journal.md — įrašytas #929 įrašas su Mačiau / Keičiau / Kodėl / Patikra.

Patikra: validate_content --strict 0/0; probe_sim_config_gates 13/13; curriculum_backlog --check 47 pozicijos, 0 be modulio; probe_backlog_merge 15/15 (buvo 14/15); probe_backlog_plan_gate 6/6; probe_wiki_vardai_backlog 15/15; probe_backlog_gate praėjo; probe_field_limits 10/10; probe_palette_gate 7/7; probe_scope_topic_state 8/8; check_agents rc 0 (2 seni įspėjimai); check_lessons 329; check_docs_facts 0/0; check_ui 0/0; check_art ✔; check_language --grade 1 --strict 0/0; check_registry --grade 1 0 problemų; py_compile OK. Neigiama kontrolė laikinoje kopijoje: į §2.6 įtraukus `| 26.9.9 …`, lieka 47 pozicijos ir oficialūs vardai. `ROLES` nel自己的人生? no — neliestas, `gen_timers.py` nereikėjo.

Neišspręsta sąmoningai: #5342 (worktree izoliacija — vienu žingsniu neįmanoma), #24171 (sąrašas atmestų teisingas formas), #69708 (`scope.json`) ir #42973 (`AGENTS.md`) — žmogaus sprendimas, #112684 (`push_backlog()` pėdsakas) — atskiras pjūvis, #69436/#69706 — reikia kalbos šaltinio sprendimo. `content/`, `assets/js/sims/`, `agents/scope.json`, šaknies `AGENTS.md` neliesti.

## klaidos

```
session_id: local-b39fcfc9d822153fe76b2e0effb6432389e9cf815c747ddfeb107b054160b3c1
```
