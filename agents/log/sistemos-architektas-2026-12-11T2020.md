# sistemos-architektas — 2026-12-11T2020

- paleidimas: #845 (manual)
- trukmė: 2868s
- modelio išėjimas: 0 (pirminis statusas: failed)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ agents/run.py
│ @@ -165,6 +165,55 @@
│  # Kiek kartų tas pats pasiūlymas grąžinamas į eilę po infrastruktūros gedimo,
│  # kol sustojama. Be ribos eilė suktųsi amžinai, jei vartai neveikia visą dieną.
│  INFRA_MAX_ATTEMPTS = 3
│ +
│ +# ---------------------------------------------------------------------------
│ +# Providerio KVOTA — ketvirta nesėkmės rūšis, kurią sistema iki 2026-12-11
│ +# skaitė kaip turinio gedimą. Matuota `runs.db`: dešimt `kalbu-redaktorius`
│ +# paleidimų iš eilės po ~1210 s (`#832`–`#843`), visi „Pakeista tik paleidimo
│ +# ataskaita“ — 3,4 valandos vieno lango ir nulis failų. Priežastis ne modulis:
│ +# `education41-gemini` raktas yra nemokamo lygio (20 užklausų per parą), o
│ +# `deepseek41flash` tą pačią popietę atsakė „insufficient credits“. Bėgiklis
│ +# tokį atsakymą klasifikavo `failed` (t. y. „vaidmuo dirbo ir nepavyko“), tad:
│ +#   1) eilė laikė jį modulio klaida ir ėjo prie kito modulio — 10 kartų;
│ +#   2) kiekvienas bandymas vėl laukė ~20 min to paties atsakymo.
│ +# Todėl trys dalys: (a) kvota = `infra`, ne `failed`; (b) profilis, gavęs
│ +# kvotos atsakymą, rašomas į `agents/.cooldown/<profilis>` ir kitus paleidimus
│ +# praleidžiamas be laukimo; (c) jei kvotos atsakymas ateina per pirmas
│ +# minutes ir dar nėra nė vieno darbo failo — procesas nutraukiamas iškart
│ +# (`run_cmd`), nes laukti daugiau nėra ko.
│ +# ---------------------------------------------------------------------------
│ +QUOTA_MARKERS = (
│ +    "insufficient credits",
│ +    "insufficient_quota",
│ +    "rate limit exceeded",
│ +    "too_many_requests",
│ +    "rejected your api key",
│ +    "http 401",
│ +    "http 429",
│ +)
│ +
│ +# Siauresnis sąrašas TIK procesui žudyti. Skirtumas sąmoningas: platųjį
│ +# sąrašą galima taikyti tik PO paleidimo (kai jau žinoma, kad darbo failų
│ +# nėra), o žudymas vyksta tuo metu, kai vaidmuo dar gali rašyti ataskaitą —
│ +# todėl čia tik tos frazės, kurių pats vaidmuo neparašo, nes jos ateina iš
│ +# providerio adapterio (`provider said: …`, `Gemini HTTP 429 …`).
│ +HARD_QUOTA_MARKERS = (
│ +    "too_many_requests",
│ +    "insufficient_quota",
│ +    "insufficient credits to make this request",
│ +    "rate limit exceeded for model",
│ +    "rate-limited every one of",
│ +    "rejected your api key",
│ +)
│ +
│ +# Kiek sekundžių nuo paleidimo pradžios dar verta laukti kvotos atsakymo.
│ +# Hermes 429 kartoja 3 kartus su ilgomis pauzėmis; matuota 1210 s vienam
│ +# paleidimui. Po šio lango atsakymas jau nebeatneš darbo.
│ +QUOTA_ABORT_S = 180
│ +
│ +COOLDOWN_DIR = AGENTS / ".cooldown"
│ +COOLDOWN_DEFAULT_S = 1800
│ +COOLDOWN_MAX_S = 8 * 3600
│
│  # Šio paleidimo ataskaita. Ji nėra DARBAS: bėgiklis ją rašo pats, todėl ji
│  # atsiranda ir tada, kai modelis nepradėjo darbo. Kol žurnalas buvo skaičiuojamas
│ agents/run.py
│ @@ -293,12 +293,115 @@
│
│
│  def infra_reason(*texts: str) -> str:
│ -    """Trumpa infrastruktūros gedimo priežastis arba `""`, jei jo nebuvo."""
│ +    """Trumpa infrastruktūros gedimo priežastis arba `""`, jei jo nebuvo.
│ +
│ +    Kvota (`HTTP 429`, „insufficient credits“) yra ta pati klasė kaip
│ +    „draining“: modelis negavo užduoties, todėl paleidimas negali būti
│ +    skaitomas kaip turinio verdiktas (žr. `QUOTA_MARKERS`).
│ +    """
│      blob = " ".join(t or "" for t in texts).lower()
│      for marker in INFRA_MARKERS:
│          if marker in blob:
│              return marker
│ +    return quota_reason(*texts)
│ +
│ +
│ +def quota_reason(*texts: str) -> str:
│ +    """Providerio kvotos atsisakymas tekste arba `""`.
│ +
│ +    Platusis sąrašas: taikomas tik PO paleidimo, kai jau žinoma, kad darbo
│ +    failų nėra. Vaidmens tekste žodis „429“ gali pasitaikyti teisėtai
│ +    (pvz. sveikatos inspektorius, radęs lūžusią nuorodą), todėl vienas
│ +    skaičius čia dar nereiškia kvotos — reikia providerio frazės.
│ +    """
│ +    blob = " ".join(t or "" for t in texts).lower()
│ +    for marker in QUOTA_MARKERS:
│ +        if marker in blob:
│ +            return marker
│      return ""
│ +
│ +
│ +def quota_abort_hit(*texts: str) -> bool:
│ +    """Ar galima NUTRAUKTI procesą dėl kvotos (tik providerio frazės)."""
│ +    blob = " ".join(t or "" for t in texts).lower()
│ +    return any(marker in blob for marker in HARD_QUOTA_MARKERS)
│ +
│ +
│ +def parse_retry_after(text: str) -> int:
│ +    """Kiek sekundžių provideris prašo palaukti, iš jo paties pranešimo.
│ +
│ +    `… retry in 16h32m34s …` → 59554; `… retry in 33m …` → 1980; jei laiko
│ +    nėra — 0 (tada galioja `COOLDOWN_DEFAULT_S`). Lubos taikomos atskirai
│ +    (`COOLDOWN_MAX_S`), kad neteisingai perskaitytas skaičius neišjungtų
│ +    profilio visai savaitei.
│ +    """
│ +    if not text:
│ +        return 0
│ +    for pattern, parts in (
│ +        (r"(\d+)\s*h\s*(\d+)\s*m\s*(\d+)\s*s", ("h", "m", "s")),
│ +        (r"(\d+)\s*h\s*(\d+)\s*m", ("h", "m")),
│ +        (r"(\d+)\s*h", ("h",)),
│ +        (r"(\d+)\s*m\s*(\d+)\s*s", ("m", "s")),
│ +        (r"(\d+)\s*m", ("m",)),
│ +    ):
│ +        match = re.search(pattern, text, re.I)
│ +        if match:
│ +            scale = {"h": 3600, "m": 60, "s": 1}
│ +            return sum(int(v) * scale[p] for v, p in zip(match.groups(), parts))
│ +    return 0
│ +
│ +
│ +def cooldown_path(profile: str) -> Path:
│ +    return COOLDOWN_DIR / profile
│ +
│ +
│ +def cooldown_until(profile: str) -> float:
│ +    """Iki kada profilis atidėtas (epoch sek., 0 — neatidėtas)."""
│ +    try:
│ +        return float(cooldown_path(profile).read_text(encoding="utf-8").split()[0])
│ +    except (OSError, ValueError, IndexError):
│ +        return 0.0
│ +
│ +
│ +def cooldown_note(profile: str, now: float | None = None) -> str:
│ +    """Žmogui skaitomas paaiškinimas, kodėl profilis praleidžiamas (arba `""`)."""
│ +    now = now or time.time()
│ +    until = cooldown_until(profile)
│ … omitted 38 diff line(s) across 1 additional file(s)/section(s)
│ agents/run.py
│ @@ -2585,17 +2585,61 @@
│              """Paleidžia he

… PRALEISTA 34000 SIMBOLIŲ IŠ 52000 (įrankių išklotinės) — visa ataskaita: agents/work/sistemos-architektas/00845/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

muo dirbo:
│          # matavo, skaitė, darė išvadas, bet baigėsi ėjimai PIRMS failo įrašymo.
│ agents/run.py
│ @@ -2825,12 +2825,6 @@
│          infra = infra_reason(out, err) if not work else ""
│          if infra and status in ("failed", "partial", "ok"):
│              status = "infra"
│ -            # `result["detail"]` ateina iš publikavimo („Agentas failų
│ -            # nepakeitė“), o toks tekstas slepia PRIEŽASTĮ. `runs.db` detail
│ -            # yra tai, ką žmogus ir dashboard'as perskaito pirmiausia, todėl
│ -            # infrastruktūros atveju ten įrašomas providerio atsakymas (LL-10:
│ -            # statusas pagal rezultatą, o ne pagal bendrą įspūdį).
│ -            result["detail"] = f"Infrastruktūros gedimas ({infra}): {result['detail']}"
│
│          # Talpos trūkumas — trečia nesėkmės rūšis (2026-11-19). Vaidmuo dirbo:
│          # matavo, skaitė, darė išvadas, bet baigėsi ėjimai PIRMS failo įrašymo.
│ agents/run.py
│ @@ -2864,6 +2864,12 @@
│          # `blocked`. Statistika tokius skaičiavo kaip nenaudingus (architektas
│          # 28 %, kūrėjas 31 %), o eilė neteko įrašų. Taisyklė — `resolve_status()`.
│          status = resolve_status(status, result["status"])
│ +        if status == "infra" and infra:
│ +            # `detail` iš publikavimo („Agentas failų nepakeitė“) slepia
│ +            # PRIEŽASTĮ, o `runs.db` detail yra tai, ką žmogus ir dashboard'as
│ +            # perskaito pirmiausia: infrastruktūros atveju ten turi būti
│ +            # providerio atsakymas, ne publikavimo verdiktas (LL-10).
│ +            result["detail"] = f"Infrastruktūros gedimas ({infra}): {result['detail']}"
│          # Patikros vaidmenys (tikrintojas, publikavimo-agentas, kuratorius,
│          # sveikatos inspektorius) iš esmės failų nekeičia — jų rezultatas yra
│          # ataskaita. „empty“ klaidingai atrodydavo kaip „nieko nepadarė“, todėl
│ docs/AGENTU-SISTEMA.md
│ @@ -129,12 +129,37 @@
│  | `failed` / `timeout` | modelio klaida arba laikas baigėsi |
│  | `skipped` | užraktas buvo užimtas visą laukimo ribą — paleidimas net neprasidėjo |
│  | `exhausted` | baigėsi ėjimų biudžetas PIRMS įrašant failą (talpa, ne turinys) |
│ +| `infra` | providerio vartai atsisakė darbo (draining, 401/429, kvota) — modelis negavo užduoties |
│
│  Anksčiau statusas priklausė nuo `exit` kodo, todėl „partial“ atrodė kaip sėkmė, nors repo nepasikeitė.
│
│  `skipped` **nėra** turinio gedimas: jo negali sukelti pasiūlymas, ir
│  `scripts/kurejas_queue.py` tokio paleidimo nebeblokuoja — pasiūlymas grąžinamas
│  į `new` (2026-11-24 #47139 buvo prarastas būtent taip).
│ +
│ +## Providerio kvota (`infra`, `agents/.cooldown/`)
│ +
│ +Kvota yra `infra`, o ne `failed`: modelis negavo užduoties, todėl paleidimas
│ +negali būti turinio verdiktas. Trys dalys (visos 2026-12-11, po to kai
│ +`kalbu-redaktorius` sudegino 10 × 1210 s tam pačiam 429 atsakymui):
│ +
│ +1. **Klasifikacija.** `QUOTA_MARKERS` (`400`, `insufficient credits`,
│ +   `too_many_requests`, `http 429` …) įtraukti į `infra_reason()`, todėl
│ +   `runs.db` statusas yra `infra`, o `detail` pradeda „Infrastruktūros
│ +   gedimas (<požymis>)“.
│ +2. **Nutraukimas.** `run_with_quota_watch()` skaito abu srautus po eilutę ir,
│ +   jei per `QUOTA_ABORT_S` (180 s) pasirodo providerio frazė (`HARD_QUOTA_MARKERS`)
│ +   IR dar nėra nė vieno šio paleidimo darbo failo, žudo visą procesų grupę.
│ +   Sąlyga „nėra darbo failų“ saugo nuo klaidingo žudymo: parašytas darbas
│ +   visada publikuojamas.
│ +3. **Atidėjimas.** Profilis, gavęs kvotos atsakymą, rašomas į
│ +   `agents/.cooldown/<profilis>` (iki providerio nurodyto laiko, lubos 8 h).
│ +   Kitas paleidimas tą profilį praleidžia per sekundę ir eina prie
│ +   `FALLBACK_PROFILE`; sėkmingas paleidimas žymę nuima.
│ +
│ +Žymė yra vykdymo būsena (`RUNTIME_RE`, `.gitignore`), į commit'ą nepatenka.
│ +Eilės (tiek `kalbu_queue.py`, tiek `kurejas_queue.py`) stabdo **du nepavykę iš
│ +eilės** nepriklausomai nuo to, kiek darbų jau atlikta.
│
│  ## Jau įgyvendinti, bet neuždaryti pasiūlymai
│
│ docs/AGENTU-SISTEMA.md
│ @@ -143,7 +143,7 @@
│  negali būti turinio verdiktas. Trys dalys (visos 2026-12-11, po to kai
│  `kalbu-redaktorius` sudegino 10 × 1210 s tam pačiam 429 atsakymui):
│
│ -1. **Klasifikacija.** `QUOTA_MARKERS` (`400`, `insufficient credits`,
│ +1. **Klasifikacija.** `QUOTA_MARKERS` (`insufficient credits`,
│     `too_many_requests`, `http 429` …) įtraukti į `infra_reason()`, todėl
│     `runs.db` statusas yra `infra`, o `detail` pradeda „Infrastruktūros
│     gedimas (<požymis>)“.
│ scripts/system_report.py
│ @@ -107,7 +107,12 @@
│              useless += cell["checked"]
│          cell["useless"] = useless
│          cell["useless_ratio"] = round(useless / max(1, cell["runs"]), 2)
│ -        cell["failed_all"] = cell["failed"] + cell["infra"] + cell["interrupted"] + cell["timeout"]
│ +        cell["failed_all"] = cell["failed"] + cell["interrupted"] + cell["timeout"]
│ +        # `infra` rodomas ATSKIRAI (2026-12-11): kvota ar 429 yra providerio,
│ +        # o ne vaidmens gedimas. Kol jis buvo sulietas su `failed`, lentelė
│ +        # `kalbu-redaktorius` 91 % „nenaudingų“ rodė kaip vaidmens problemą —
│ +        # nors dešimt paleidimų buvo tas pats providerio 429 atsakymas.
│ +        # Į `nenaud.` jis vis tiek įeina: laikas prarastas.
│          cell["other_all"] = (cell["checked"] + cell["ok"] + cell["partial"]
│                               + cell["dry-run"] + cell["running"] + cell["other"])
│      return per_role, rows
│ scripts/system_report.py
│ @@ -381,14 +381,16 @@
│      pause_note = f" (dar {paused_n} pristabdyta — žr. žemiau)" if paused_n else ""
│      print(f"\nPaleidimai: {len(rows)}{pause_note}")
│      print(f"{'vaidmuo':<24}{'paleid.':>8}{'publ.':>7}{'tušti':>7}{'konfl.':>7}{'atm.':>6}"
│ -          f"{'nepav.':>7}{'talpa':>7}{'kita':>6}{'vid.m':>7}{'nenaud.':>9}{'prist.':>7}")
│ +          f"{'nepav.':>7}{'infra':>6}{'talpa':>7}{'kita':>6}{'vid.m':>7}{'nenaud.':>9}{'prist.':>7}")
│      for role, c in sorted(per_role.items(), key=lambda kv: -kv[1]["runs"]):
│          print(f"{role:<24}{c['runs']:>8}{c['published']:>7}{c['empty']:>7}{c['conflict']:>7}"
│ -              f"{c['rejected']:>6}{c['failed_all']:>7}{c['exhausted']:>7}{c['other_all']:>6}"
│ +              f"{c['rejected']:>6}{c['failed_all']:>7}{c['infra']:>6}{c['exhausted']:>7}{c['other_all']:>6}"
│                f"{c['avg_min']:>7}"
│                f"{int(c['useless_ratio'] * 100):>8}%{c['paused']:>7}")
│ -    print("  nepav. = failed + infra + interrupted + timeout · kita = checked + ok + partial + dry-run · "
│ +    print("  nepav. = failed + interrupted + timeout · kita = checked + ok + partial + dry-run · "
│            "nenaud. skaičiuoja ir failed/interrupted, ir `checked` ne patikros vaidmeniui")
│ +    print("  infra = providerio vartai (kvota, 401/429, draining): laikas prarastas, bet tai NE "
│ +          "vaidmens gedimas — profilis atidedamas `agents/.cooldown/`, o ne mažinamas grafikas")
│      print("  talpa = baigėsi ėjimų limitas (`exhausted`): paleidimas prarastas, bet pasiūlymas "
│            "grąžinamas į eilę, o ne blokuojamas")
│
│ scripts/kalbu_queue.py
│ @@ -37,7 +37,7 @@
│  STATE = ROOT / "agents" / "kalbos-queue.json"
│
│  # Kiek nepavykusių darbų IŠ EILĖS stabdo eilę. Skaičiuojami tik greta einantys
│ -# nepavykę darbai — sėkmė skaitiklį nulinio.
│ +# nepavykę darbai — sėkmė skaitiklį nulina.
│  MAX_CONSECUTIVE_FAILURES = 2
│
│
│ agents/run.py
│ @@ -192,7 +192,7 @@
│      "http 429",
│  )
│
│ -# Siauresnis sąrašas TIK procesui žudyti. Skirtumas sąmoningas: platųjį
│ +# siauresnis sąrašas TIK procesui žudyti. Skirtumas sąmoningas: platųjį
│  # sąrašą galima taikyti tik PO paleidimo (kai jau žinoma, kad darbo failų
│  # nėra), o žudymas vyksta tuo metu, kai vaidmuo dar gali rašyti ataskaitą —
│  # todėl čia tik tos frazės, kurių pats vaidmuo neparašo, nes jos ateina iš
## Ką radau (matavimas prieš)

`system_report.py` (20:20, 7 d.): `kalbu-redaktorius` — **11 paleidimų, 1 paskelbtas, 10 `failed`, 91 % nenaudingų, vid. 23,1 min**. Tai ne vaidmens problema: `agents/log/` rodo tą patį `Gemini HTTP 429 … limit: 20 requests per day`, o `journalctl` — eilės servisas dirbo **4 h 16 min viename lange**, 10 paleidimų po ~1210 s (`#832`–`#843`), nulis failų.

Dvi savarankiškos klaidos, sustiprinusios viena kitą:
1. **Kvota klasifikuota kaip turinio gedimas.** `INFRA_MARKERS` neturėjo nė vienos kvotos frazės (`http 429`, `insufficient credits`, `too_many_requests`), nors `FAIL_MARKERS` jas žinojo → statusas `failed`, o eilė jį skaitė „šis modulis nepavyko, imu kitą“.
2. **Eilės stabdymo sąlyga buvo santykis, ne seka.** `failed >= 2 and done == 0` — po `#830` sėkmės `done` jau buvo 1, todėl sąlyga nebegalėjo suveikti iki `--max-minutes` pabaigos. Ta pati klaida buvo `kurejas_queue.py` (`blocked >= 2 and done == 0`).

## Ką pakeičiau

- **`agents/run.py`** — `QUOTA_MARKERS` / `HARD_QUOTA_MARKERS`; `infra_reason()` dabar grąžina ir kvotą (statusas `infra`, o `detail` pradeda „Infrastruktūros gedimas (<požymis>)“).
- **`agents/run.py`** — `run_with_quota_watch()`: skaito abu srautus po eilutę ir, jei per 180 s pasirodo providerio frazė **ir** nėra nė vieno šio paleidimo darbo failo (`changed_files(before)`), žudo visą procesų grupę. Antroji sąlyga saugo nuo klaidingo žudymo — parašytas darbas visada publikuojamas.
- **`agents/run.py`** — `agents/.cooldown/<profilis>`: profilis, gavęs kvotą, praleidžiamas iki providerio nurodyto laiko (lubos 8 h); sėkmė žymę nuima. Žymė įtraukta į `RUNTIME_RE` ir `.gitignore`.
- **`scripts/kalbu_queue.py`** — gryna `queue_stop()` + `consecutive_failed`; **`scripts/kurejas_queue.py`** — ta pati klaida pataisyta.
- **`scripts/system_report.py`** — atskira `infra` kolona (anksčiau sulieta su `nepav.`), kad kitas architektas nemažintų grafiko vaidmeniui, kurio kaltė buvo providerio kvota.
- **`scripts/probe_provider_quota.py`** — naujas zondas, 29 lūkesčiai (Z1–Z20).
- **`docs/AGENTU-SISTEMA.md`** (statusai + kvotos skyrius), **`pamokos.md` LL-300**, **`agents/system-journal.md`** įrašas.

## Įrodymai (po)

- `probe_provider_quota.py` **29/29** rc 0 — tarp jų tikras procesas: kvotos frazė + nėra failų → nutraukta per <10 s; ta pati frazė, kai darbas yra → NEnutraukta; paprastas „429“ vaidmens tekste → nežudo. Neigiama kontrolė Z19: `git show HEAD:agents/run.py` neturi nei `QUOTA_MARKERS`, nei `run_with_quota_watch`.
- **E2E** su apsimestiniu `hermes` (`SUPRASK_HERMES_BIN`), atskiru `runs.db`, laikinu `.cooldown`: pirmas paleidimas — `infra` per **0,4 s** (`detail` su `insufficient_quota`), antras — `infra` per **0,3 s** (profilis praleistas pagal žymę). Prieš taisymą tas pats kelias: **1210 s, `failed`**.
- Historiškai perklasifikavus pagal naują taisyklę: **visi 10** eilučių (`#832`–`#843`) turi `rate limit exceeded` — išmatuota, ne numanoma.
- `queue_repair.py` — grąžintinų 0. `check_agents`, `validate_content` (0/0), `check_lessons` (300), `check_audio`, `check_art`, `check_ui`, `check_docs_facts`, `check_registry` — rc 0. Visi 79 paleidžiami `probe_*.py` — rc 0 (`probe_ll299_flex_etikete.py` reikalauja `playwright`, kurio šiame python'e nėra — aplinkos, ne kodo būsena). `ROLES` neliestas → `gen_timers.py` nereikėjo.

## Sąmoningai neliesta

- **Modelio pasirinkimas.** `education41-gemini` yra nemokamo lygio raktas (20 užklausų/parą), o vienam moduliui reikia 3–10 užklausų → ~2–6 moduliai per parą. Žymė padaro gedimą pigų, bet pajėgumo nepadidina — tai žmogaus sprendimas (mokamas raktas ar modelio keitimas).
- **Istorinių 10 `runs.db` eilučių neperrašiau** — audito žurnalas; įrodymas užrašytas dienoraštyje, o ne pakeistas tyliai.
- **#5342** (worktree izoliacija), **#56655** (`push_backlog()` vartai) — daugiaetapiai; **#69708** (`scope.json`) ir **#42973** (`AGENTS.md`) — draudžiami; **#69436/#69706** — reikia kalbos šaltinio sprendimo (siūlomas sąrašas atmestų 25 teisingus sakinius).
- `content/`, `assets/js/sims/`, `agents/scope.json` — neliesti.

## klaidos

```
session_id: local-4540d68e5c0ead852c0395efa6d38f13ca1c54253ec5b4a4d676708ce58a5b8c
```
