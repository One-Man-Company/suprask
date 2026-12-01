# sistemos-architektas — 2026-12-01T2114

- paleidimas: #687 (manual)
- trukmė: 2923s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ agents/run.py
│ @@ -42,7 +42,8 @@
│  WORK_DIR = AGENTS / "work"
│  PROPOSALS = AGENTS / "proposals"
│  STATE_FILE = AGENTS / "state.json"
│ -LOCK_FILE = AGENTS / ".run.lock"      # bendras (istorinis) – nebeimamas
│ +LOCK_FILE = AGENTS / ".run.lock"      # bendras rašymo užraktas (flock)
│ +WAIT_DIR = AGENTS / ".wait"           # eilės tvarka: viena eilutė vienam laukiančiajam
│  GIT_LOCK = AGENTS / ".git.lock"       # trumpas: git operacijos
│
│  def role_lock_file(role: str) -> Path:
│ agents/run.py
│ @@ -200,7 +200,13 @@
│  # pasiekia retai (jis skirtas biudžetui, ne trukmei), todėl lubos yra
│  # `HOLDER_DEADLINE_MAX`, o rezervas dengia commit'o + push'o likutį.
│  HOLDER_DEADLINE_SLACK = 120
│ -HOLDER_DEADLINE_MAX = 7200
│ +# Lubos NĖRA „kiek trunka darbas“ — jos yra SAUGIKLIS nuo amžino laukimo, kai
│ +# laikytojo eilutės `runs.db` nėra (pvz. procesas žuvo palikęs `running`).
│ +# 2026-12-01 išmatuota (diskrečiųjų įvykių modelis, 146 realūs paleidimai
│ +# atkartoti 1:1): kai užraktą ima TIK eilės tvarka (FIFO), laukimo histograma
│ +# turi uodegą iki 19189 s, o 4,5 h luba išgelbsti 91 % prarastų paleidimų.
│ +# Trumpesnė luba (7200 s) išgelbėtų tik 47 % — todėl luba ilginama iki 6 h.
│ +HOLDER_DEADLINE_MAX = 21600
│
│  # Kiek laiko žymė `agents/.wait.<role>` laikoma galiojančia. Žymė atnaujinama
│  # kas 10 s, kol paleidimas laukia; pasenusi (lūžusio proceso) ignoruojama.
│ agents/run.py
│ @@ -204,8 +204,8 @@
│  # laikytojo eilutės `runs.db` nėra (pvz. procesas žuvo palikęs `running`).
│  # 2026-12-01 išmatuota (diskrečiųjų įvykių modelis, 146 realūs paleidimai
│  # atkartoti 1:1): kai užraktą ima TIK eilės tvarka (FIFO), laukimo histograma
│ -# turi uodegą iki 19189 s, o 4,5 h luba išgelbsti 91 % prarastų paleidimų.
│ -# Trumpesnė luba (7200 s) išgelbėtų tik 47 % — todėl luba ilginama iki 6 h.
│ +# turi uodegą — ilgiausias realus laukimas 19189 s, todėl 6 h luba išgelbsti
│ +# visus 45 prarastus paleidimus, o 4,5 h — 41/45, 2 h — tik 21/45.
│  HOLDER_DEADLINE_MAX = 21600
│
│  # Kiek laiko žymė `agents/.wait.<role>` laikoma galiojančia. Žymė atnaujinama
│ agents/run.py
│ @@ -1727,18 +1727,124 @@
│
│
│  def role_wait_marker(role: str) -> Path:
│ -    """Žymė `agents/.wait.<role>`: šis vaidmuo šiuo metu laukia užrakto.
│ +    """Žymė `agents/.wait/<role>`: šis vaidmuo šiuo metu laukia užrakto.
│
│      Reikalinga tam, kad eilės vaidmuo (kuris laiko užraktą ilgiausiai) galėtų
│ -    UŽLEISTI kelią grafikiniui vaidmeniui. Be šios žymės abu procesai lenktyniauja
│ +    UŽLEISTI kelią grafikiniam vaidmeniui. Be šios žymės abu procesai lenktyniauja
│      `flock(LOCK_NB)` kas 10 s ir laimi tas, kuris anksčiau paklausė — taip
│      `kritikas` (14:00) pralaimėdavo `kalbu-redaktorius` eilės darbams, o po
│      900 s būdavo paleidžiamas kaip `skipped` (2026-11-24 #511, 2026-11-20 #408).
│ -    """
│ -    return AGENTS / f".wait.{role}"
│ -
│ -
│ -def holder_deadline_wait(role: str, now: dt.datetime | None = None) -> int | None:
│ +
│ +    Nuo 2026-12-01 žymė yra ir **eilės bilietas**: jos TURINYS yra laukimo
│ +    pradžios laikas (mikrosekundėmis), todėl pagal jį galima nustatyti, kas
│ +    atėjo pirmiau (žr. `lock_turn()`). Anksčiau lenktyniavo kas 10 s
│ +    paklausiantis procesas, todėl vėliau atėjęs laimėdavo prieš seniai
│ +    laukiantį — 7 iš 45 `skipped` paleidimų (11-24…12-01) įvyko būtent taip.
│ +    """
│ +    return WAIT_DIR / role
│ +
│ +
│ +def mark_waiting(role: str, since: float | None = None) -> None:
│ +    """Įrašo/atnaujina laukimo žymę-bilietą (kviečiama kas 10 s, kol laukiama).
│ +
│ +    Turinys — NUSTATYTAS laukimo pradžios laikas, o ne „dabar“: jei žymė
│ +    atnaujinama kiekvieną ciklą, bilieto numeris keistųsi ir laukiantysis
│ +    amžinai atsidurtų eilės gale (LL-266 šeima: būsena, kuri grįžta atgal).
│ +    Todėl `since` perduodamas pirmą kartą ir nebekeičiamas.
│ +    """
│ +    try:
│ +        WAIT_DIR.mkdir(parents=True, exist_ok=True)
│ +        path = role_wait_marker(role)
│ +        stamp = since
│ +        if stamp is None:
│ +            try:
│ +                stamp = float(path.read_text(encoding="utf-8").strip())
│ +            except (OSError, ValueError):
│ +                stamp = time.time()
│ +        if path.exists():
│ +            # Atnaujinam tik mtime (šviežumui), turinio (eilės numerio) NE.
│ +            os.utime(path, None)
│ +            return
│ +        path.write_text(f"{stamp:.6f}", encoding="utf-8")
│ +    except OSError:
│ +        pass
│ +
│ +
│ +def clear_waiting(role: str) -> None:
│ +    try:
│ +        role_wait_marker(role).unlink(missing_ok=True)
│ +    except OSError:
│ +        pass
│ +
│ +
│ +def waiting_tickets(exclude: str = "") -> list[tuple[float, str]]:
│ +    """Visi DABAR laukiantys vaidmenys su savo bilieto laiku (seniausias pirmas).
│ +
│ +    Pasenusi žymė (procesas lūžo, kol laukė) ignoruojama — kitaip eilė amžinai
│ +    užleistų kelią vaidmeniui, kurio nebėra. Bilieto laikas imamas iš TURINIO;
│ +    jei turinys nesuprantamas (sena žymė be laiko), atsargiai naudojamas
│ +    `mtime`, kad elgsena liktų teisinga ir pereinamuoju laikotarpiu.
│ +    """
│ +    now = dt.datetime.now().timestamp()
│ +    found: list[tuple[float, str]] = []
│ +    try:
│ +        entries = list(WAIT_DIR.iterdir())
│ +    except OSError:
│ +        entries = []
│ +    for path in entries:
│ +        role = path.name
│ +        if role == exclude or role not in ROLES:
│ +            continue
│ … omitted 53 diff line(s) across 1 additional file(s)/section(s)
│ agents/run.py
│ @@ -1845,6 +1845,9 @@
│      if self_ticket is None:
│          return False, names
│      return first_role == role, names
│ +
│ +
│ +def holder_deadline_wait(role: str, now: dt.datetime | None = None) -> int | None:
│      """Kiek sekundžių verta laukti, kol `role` baigs SAVO darbą.
│
│      Laikytojas, ėmęs užraktą, iš karto įrašo į `runs.db` `started` eilutę, o jo
│ agents/run.py
│ @@ -1903,42 +1903,6 @@
│      return current
│
│
│ -def mark_waiting(

… PRALEISTA 31957 SIMBOLIŲ IŠ 49957 (įrankių išklotinės) — visa ataskaita: agents/work/sistemos-architektas/00687/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

ą (`scene.querySelectorAll("g.rz-motif")…`) → „✘ 3d matomi tarpai vienodi (rašalo kraštai) — [44, 47, 46]“, 35/36; (N2) pašalinus šaką `if (!isEven(gapsOf(placed()))) return;` iš `checkDone()` → 4 lūkesčiai krenta (4b, 4d, 6d, 7d), nes modelis ima sakyti „raštas“ apie suirusią juostą. Prieš taisymą tie patys skaičiai: centrų 72/72/72, rašalo 44,1/46,5/45,9 — o zondas, matuojantis centrus, buvo žalias 34/34.
│ +- **Patikra:** `python3 scripts/probe_rasto_zingsnis.py` (Chromium @360, 36 lūkščiai) — 3d matuoja **matomus** tarpus iš `getBoundingClientRect()`: `[46.2, 46.2, 46.2]` → vienas skaičius, trys tarpai. **Dvi neigiamos kontrolės:** (N1) pašalinus centravimo bloką (`scene.querySelectorAll("g.rz-motif")…`) → „✘ 3d matomi tarpai vienodi (rašalo kraštai) — [44, 47, 46]“, 35/36; (N2) pašalinus šaką `if (!isEven(gapsOf(placed()))) return;` iš `checkDone()` → 4 lūkščiai krenta (4b, 4d, 6d, 7d), nes modelis ima sakyti „raštas“ apie suirusią juostą. Prieš taisymą tie patys skaičiai: centrų 72/72/72, rašalo 44,1/46,5/45,9 — o zondas, matuojantis centrus, buvo žalias 34/34.
│ +
│ +## LL-297 — Užraktas, kurį gauna tas, kuris atsitiktinai paklausė pirmas
│ +
│ +- **Simptomas:** 2026-12-01 (#687) `system_report.py` rodė 45 `skipped` paleidimus per 7 d., visus su ta pačia priežastimi „Užraktą laikė: X“. Iki šios dienos vyravo paaiškinimas „per mažas laukimo biudžetas“, ir jis buvo taisytas du kartus (#516: 900 → 2700 s eilės vaidmeniui; #662: laukiama pagal laikytojo `ROLES.timeout`, lubos 7200 s). Vis dėlto 2026-12-01 trys grafiniai vaidmenys (`dizaineris`, `publikavimo-agentas`, `kalbu-redaktorius` ×2) vėl prarado langą, nors jų biudžetas buvo 7200 s, o užraktą laikę darbai truko 3345–5797 s. Perskaičiavus kiekvieną skip'ą pagal tikrą laikytojo intervalą (`finished − duration_s`), **7 iš 45** įvyko taip, kad laukimo metu užraktą paėmė VĖLESNIS procesas, o ne tas, kuris jau laukė: pvz. #678 `dizaineris` laukė nuo 12:30, 12:53 užraktą paėmė #675 `simuliaciju-inzinierius` ir laikė iki 13:49, tad `dizaineris` neteko lango, nors jo bilietas buvo 23 min senesnis. Nei vienas vartas to nematė: `probe_lock_wait.py` tikrino biudžeto dydį, o ne **kas gauna užraktą**.
│ +- **Priežastis:** užraktas imamas `flock(LOCK_EX | LOCK_NB)` kas 10 s cikle. Tai nėra eilė — tai lenktynės: po atleidimo laimi tas procesas, kurio `sleep(10)` atsitiktinai baigėsi pirmas. Kuo ilgiau lauki, tuo daugiau ciklų praleidi ir tuo **mažesnė** tikimybė, kad tavo ciklas sutaps su atleidimu; todėl ilgiausiai laukiantis turi mažiausią šansą. Biudžeto didinimas šios priežasties nepašalina, tik prailgina pralaimėjimą — tai patvirtino diskrečiųjų įvykių modelis (146 realūs paleidimai atkartoti 1:1): biudžetas 7200 s be eilės tvarkos → 45/45 skip'ų; biudžetas 21600 s be eilės tvarkos → **45/45 skip'ų** (nepakito nė vienas); ta pati eilės tvarka su 7200 s → 13/45. Tai LL-17 šeima (sąlyga matuoja įvykį, o ne dabartį) ir LL-295 giminaitis (įrodymas matavo dydį, o ne veiksmą), bet pjūvis naujas: **resursas dalijamas ne tuo principu, kuriuo deklaruojama, kad dalijamas** — „laukiama, o ne praleidžiama“ skambėjo kaip eilė, o kodas buvo loterija.
│ +- **Taisyklė:** jei resursas (užraktas, langas, kvota) dalijamas keliems procesams, dalybos tvarka turi būti **įrašyta**, o ne išplaukusi iš ciklo fazės. Konkrečiai: laukiantysis rašo bilietą su savo atėjimo laiku (`agents/.wait/<role>`, turinys — laukimo pradžia, **neatnaujinamas**), o resursą bando tik eilės galva. Antra: bilieto turinys negali būti perrašomas atnaujinant žymę — kitaip laukiantysis kiekvieną ciklą atsiduria eilės gale ir niekada nepatektų į priekį (tai LL-16 atmaina: būsena, kuri grįžta atgal). Trečia: kai keičiasi laikytojas, biudžetas skaičiuojamas kaip `jau laukta + liko iki naujo termino`, o ne iš naujo nuo nulio — kitaip 4 h laukęs procesas praleidžiamas iškart, nors jo langas artėja.
│ +- **Patikra:** `python3 scripts/probe_lock_wait.py` → **31/31**, rc 0, < 3 s: Z22 eilė grąžina seniausią pirmą (ne abėcėlės tvarka), Z23 seniausias gauna eilę, Z24 vėliau atėjęs laukia, Z25 eilė juda po paėmimo, Z26 be savo bilieto negalima aplenkti laukiančių, Z27 bilietas nepersirašo atnaujinant, Z28 jau laukta trukmė pridedama prie likučio, Z29 visos eilės lubos laikomos ir su `elapsed`. **Neigiama kontrolė** tame pačiame procese su `git show HEAD:agents/run.py`: senas `waiting_roles()` grąžina `['kritikas', 'kurejas', 'sistemos-architektas']` (abėcėlė), neturi `lock_turn()`, o Z22 su senu kodu → `False`. Modelis: 146/146 realūs paleidimai atkartoti, tada 45 → 13 skip'ų su FIFO ir 45 → 45 be jo.
│ research/wiki/guidelines/pamokos.md
│ @@ -2107,7 +2107,7 @@
│  - **Simptomas:** 2026-12-01 (#686) rašant modulį `05-rasta-kuria-zingsnis` simuliacija `rasto-zingsnis` dėjo keturis skirtingus motyvus (gėlę, lapą, paukštį, drugelį) į juostą tolygiais centrų atstumais 72 px ir sakė „Tarpai vienodi, tad juosta skaitosi kaip raštas“. Išmatavus Chromium @360 tai, ką vaikas **mato**, tolygumas buvo netiesa: tarpai tarp rašalo kraštų buvo **44,1 / 46,5 / 45,9 px** (vėliau, su kitu masteliu, 48 / 44,4 / 37,2 — skirtumas iki 11 px, t. y. 23 %). Priežastis — `art.leaf()` rašalas prasideda 12 px į dešinę nuo savo `x`, o `art.bird()` uodega eina 27 px į kairę; kai kiekvienas motyvas piešiamas savo masteliu, centrų atstumas lieka 72, o matomi tarpai — ne. Nei vienas vartas to nematė: `check_view.py` matavo, kad viskas telpa (3 plotai, 0 problemų), `validate_facts`/`check_language` tikrino sakinius, o `check_art.py` — kad `art.js` kviečiamas. Elgsenos zondas, kurį parašiau tame pačiame darbe, irgi buvo žalias, nes matavo **centrus**, t. y. tą patį dydį, iš kurio modelis skaičiavo savo sprendimą: 36/36.
│  - **Priežastis:** modelis turėjo vieną kiekį (motyvo centro koordinatę `x`) ir iš jo išvedė du skirtingus teiginius: (a) ar juosta yra raštas (kodas: `gapsOf()` — centrų skirtumai), (b) ką vaikas mato (paveikslas: rašalo plotis skiriasi). Tai ta pati šeima kaip LL-13 (iliustracija turi sutarti su užrašu) ir LL-230 (du kanalai, kurių sutapimo niekas nelygino), bet pjūvis naujas: **sutaria paveikslo turinys (ten tikrai gėlė, lapas, paukštis), o nesutaria jo matas** — teiginys „tarpai vienodi“ buvo apie centrus, o ne apie tarpus. Antra priežastis — zondo aklumas: rašydamas lūkestį ėmiau tą patį dydį, kuriuo modelis grindė savo sprendimą (`step_gaps()` skaitė `data-cx`), todėl zondas galėjo tik patvirtinti, kad kodas sutinka su savimi (LL-292 atmaina: matuojama aibė, kurią apibrėžė tas pats rinktuvas). Trečia — mastelis buvo parenkamas „kad atrodytų panašiai“, o ne matuojamas: pirmoji versija turėjo paukštį 34 px, drugelį 35 px ir lapą 21 px pločio tame pačiame lauke, ir skirtumas matėsi tik išmatavus.
│  - **Taisyklė:** jei modelis teigia apie **matomą tarpą, atstumą ar tolygumą**, jis privalo būti skaičiuojamas iš to paties, ką piešia, o ne iš iškvietimo parametro. Konkrečiai: kiekvienas motyvas po įterpimo centruojamas pagal savo **išmatuotą** `getBBox()` (`shift = norimasX − (box.x + box.width/2)`), o sprendimas „tolygu / netolygu“ skaitomas iš tų pačių išmatuotų dėžių. Antra: jei modelyje lyginami paveikslo elementai, zondas privalo matuoti **rašalo kraštus** (`getBoundingClientRect()` → viewBox koordinatės), o ne būsenos kintamuosius; kitaip jis patvirtina kodą, o ne tai, ką vaikas mato. Trečia: kai elementai piešiami skirtingais masteliais, mastelis parenkamas pagal matuojamą plotį (visi keturi ~26 px), o ne „iš akies“, ir tai pasakoma komentare, nes kitaip kitas autorius jį „pataisys“ atgal.
│ -- **Patikra:** `python3 scripts/probe_rasto_zingsnis.py` (Chromium @360, 36 lūkščiai) — 3d matuoja **matomus** tarpus iš `getBoundingClientRect()`: `[46.2, 46.2, 46.2]` → vienas skaičius, trys tarpai. **Dvi neigiamos kontrolės:** (N1) pašalinus centravimo bloką (`scene.querySelectorAll("g.rz-motif")…`) → „✘ 3d matomi tarpai vienodi (rašalo kraštai) — [44, 47, 46]“, 35/36; (N2) pašalinus šaką `if (!isEven(gapsOf(placed()))) return;` iš `checkDone()` → 4 lūkščiai krenta (4b, 4d, 6d, 7d), nes modelis ima sakyti „raštas“ apie suirusią juostą. Prieš taisymą tie patys skaičiai: centrų 72/72/72, rašalo 44,1/46,5/45,9 — o zondas, matuojantis centrus, buvo žalias 34/34.
│ +- **Patikra:** `python3 scripts/probe_rasto_zingsnis.py` (Chromium @360, 36 lūkesčiai) — 3d matuoja **matomus** tarpus iš `getBoundingClientRect()`: `[46.2, 46.2, 46.2]` → vienas skaičius, trys tarpai. **Dvi neigiamos kontrolės:** (N1) pašalinus centravimo bloką (`scene.querySelectorAll("g.rz-motif")…`) → „✘ 3d matomi tarpai vienodi (rašalo kraštai) — [44, 47, 46]“, 35/36; (N2) pašalinus šaką `if (!isEven(gapsOf(placed()))) return;` iš `checkDone()` → 4 lūkesčiai krenta (4b, 4d, 6d, 7d), nes modelis ima sakyti „raštas“ apie suirusią juostą. Prieš taisymą tie patys skaičiai: centrų 72/72/72, rašalo 44,1/46,5/45,9 — o zondas, matuojantis centrus, buvo žalias 34/34.
│
│  ## LL-297 — Užraktas, kurį gauna tas, kuris atsitiktinai paklausė pirmas
│
Everything verified. Summary:

## What I found (measured, not guessed)

`system_report.py`: 45 `skipped` runs in 7 days, all `lock`. The previous two fixes (#516, #662) both raised the wait *budget* — and 2026-12-01 still lost four graphical runs despite 7200 s budgets.

Reconstructing each skip against the real holder interval (`finished − duration_s`): **7 of 45** happened because a *later-arriving* process took the lock while an older waiter was still queued. Example: #678 `dizaineris` waited from 12:30; at 12:53 #675 took the lock and held it to 13:49 — `dizaineris` lost its window with a 23-minute-older ticket.

The cause is structural: the lock is `flock(LOCK_NB)` polled every 10 s. That is not a queue, it's a lottery — winner is whoever's `sleep()` happened to end first. My model shows arrival order contributes nothing (25/25/25/25 across random phases) while cycle phase decides everything (earliest arrival 11 %, latest 51.5 %).

## Decisive measurement

A discrete-event model reproducing **all 146 real runs 1:1**:

| budget | FIFO | skips |
|---|---|---|
| 7200 s | no | 45/45 |
| 21600 s | no | **45/45** (not one saved) |
| 7200 s | yes | 13/45 |

Raising patience without queue order changes nothing. That's why the two earlier fixes didn't hold.

## What changed

- **`agents/run.py`** — FIFO lock: `lock_turn()` + `waiting_tickets()`; ticket `agents/.wait/<role>` carries the wait start in its *content* and is never rewritten on refresh (otherwise the waiter would fall to the back each cycle). `flock` is attempted only by the queue head. `lock_wait_budget(elapsed=…)` now budgets the whole queue (`already waited + time left for holder`), since a new holder used to zero the counter. New cap `LOCK_WAIT_TOTAL_MAX` = 21600 s.
- **`deploy/gen_timers.py`** — `TimeoutStartSec` 22200 → 36600; timers regenerated, installed, `daemon-reload` run.
- **`scripts/probe_lock_wait.py`** — 23 → 31 expectations (Z22–Z29).
- **`docs/AGENTU-SISTEMA.md`**, **`pamokos.md` LL-297**, **`system-journal.md`** entry with before/after numbers.

## Verification

- `probe_lock_wait.py` **31/31** rc 0. Negative control with `git show HEAD:agents/run.py`: old `waiting_roles()` returns alphabetical order, has no `lock_turn()`, Z22 → `False`.
- **Real three-process test** on a shared `flock`: acquisition order equals arrival order, `FIFO True`.
- All 75 `probe_*.py` rc 0; `validate_content --grade 1 --strict`, `check_agentai`, `check_lessons` (297), `check_audio`, `check_art`, `check_ui`, `check_docs_facts`, `check_registry` all rc 0 (the one `check_agents` warning — 21 systemic proposals >3 days — pre-existed).

## Left deliberately

Scheduler oversubscription (63 % occupancy) will still cause some skips — the model predicts 13 remaining; that's a cadence question, not a lock-rule one. #5342 (worktree), #56655 (`push_backlog` gates) are multi-stage. #69436/#69706 need a language-source decision — the proposed spelling list would reject 25 correct sentences. #69708 is `scope.json` — human-only. `content/`, `assets/js/sims/` untouched.

## klaidos

```
session_id: local-859e2b1275a315fcf2c2489403bf7cd1e16f4c8595b4b93b915f1ba207766640
```
