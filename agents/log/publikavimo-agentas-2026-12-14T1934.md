# publikavimo-agentas — 2026-12-14T1934

- paleidimas: #902 (manual)
- trukmė: 2622s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/check_task_identity.py
│ @@ -57,12 +57,45 @@
│    `changed`    — bet kuris kitas atvejis: indeksas rodo kitą klausimą.
│                   **Klaida**, kol nėra sąmoningo priėmimo.
│
│ +Ketvirtoji sutartis: saugyklos raktas
│ +------------------------------------
│ +Pažanga saugoma `localStorage`, o `assets/js/progress.js` raktas yra
│ +`suprask:progress:v1`. Modulio ID, užduoties indeksas ir **šis raktas** yra
│ +trys tos pačios sutarties dalys, ir iki 2026-12-14 (#902) trečioji nebuvo
│ +matuojama niekur:
│ +
│ +  · `known_renames.json` saugo ID, `known_path_order.json` — tvarką,
│ +    `known_task_identity.json` — užduočių indeksus;
│ +  · o `const KEY = "…"` keitimas ar versijos kėlimas (`v1` → `v2`) neįvardytas
│ +    jokiame varte. Pasekmė vaikui: `getItem("…:v2")` tuščias, tad **visi**
│ +    moduliai atsidaro kaip nebandyti, nors darbas guli naršyklėje po senu
│ +    raktu. Jokios klaidos, jokio įspėjimo — tik tyliai išnykusi pažanga.
│ +    Matuota šiame darbe: `git log -S'suprask:progress' -- assets/js/progress.js`
│ +    → raktas nekeistas nuo pirmo commit'o, tad defektas dar neįvyko; saugo
│ +    jį šiandien tik tai, kad devyni zondai **atsitiktinai** įrašę literalą
│ +    (`probe_pazangos_forma.py`, `probe_garso_isgavimas.py`, …). Tai nėra
│ +    vartas: pakeitus raktą jie kris su „simDone nėra“, o ne „pasikeitė
│ +    saugyklos raktas“, ir bet kuris naujas zondas tą apsaugą susilpnina.
│ +
│ +Todėl raktas fiksuojamas `scripts/known_progress_key.json` — taip pat, kaip
│ +kitos trys sutartys: sąmoningas keitimas yra `git diff` matomas veiksmas, o
│ +ne tyli regresija. Sąmoningas kėlimas priimamas
│ +`--accept-key --apply --run-id <nr.>`, o senas raktas lieka `history`
│ +sąraše (žmogus mato, kada ir kodėl jis buvo paliktas).
│ +
│ +Sąmoningai griežta skaitymo taisyklė: `progress.js` turi turėti **lygiai
│ +vieną** `const KEY = "…"`. Jei nerasta arba rasta daugiau nei viena, tai
│ +`checked=False` (neišmatuota), o ne „raktas nepakitęs“ — `_version_of()`
│ +pamoka (LL-233): pirmas radinys, praneštas kaip visuma, yra tyli žalia.
│ +
│  Naudojimas
│  ----------
│      python3 scripts/check_task_identity.py                  # vartai (rc 1, jei changed)
│      python3 scripts/check_task_identity.py --json
│      python3 scripts/check_task_identity.py --accept --run-id 683           # sausa eiga
│      python3 scripts/check_task_identity.py --accept --apply --run-id 683   # įrašyti
│ +    python3 scripts/check_task_identity.py --accept-key --run-id 902       # sausa eiga
│ +    python3 scripts/check_task_identity.py --accept-key --apply --run-id 902
│
│  Priėmimas atsisako, jei paleidimo numeris nenurodytas: pastaba be
│  provenencijos yra ta pati tyli riba, tik atvirkščia kryptimi (LL-37).
│ scripts/check_task_identity.py
│ @@ -112,6 +112,9 @@
│  ROOT = pathlib.Path(__file__).resolve().parent.parent
│  CONTENT = ROOT / "content" / "lt"
│  BASELINE = ROOT / "scripts" / "known_task_identity.json"
│ +# Saugyklos rakto sutartis (žr. docstring „Ketvirtoji sutartis“).
│ +PROGRESS_JS = ROOT / "assets" / "js" / "progress.js"
│ +KEY_PIN = ROOT / "scripts" / "known_progress_key.json"
│
│  # Klausimo tekstas yra vienintelis laukas, pagal kurį vaikas atpažįsta, į ką
│  # atsakė. Variantai (`options`) ir `answer` indeksas sąmoningai NEįtraukiami:
│ scripts/check_task_identity.py
│ @@ -289,6 +289,141 @@
│      return key.split("/", 1)[0]
│
│
│ +# ---------------------------------------------------------------------------
│ +# Saugyklos raktas: adresas, po kuriuo guli visas vaiko darbas
│ +# ---------------------------------------------------------------------------
│ +# Sąmoningai griežtas raštas: imama tik `const KEY = "…"` arba `const KEY="…"`.
│ +# Kintamasis (`KEY = STORAGE_PREFIX + ":v1"`) nesudaro literalo, tad toks
│ +# failas bus „neišmatuotas“, o ne tyliai žalias — sąmoningai, nes tada raktą
│ +# reikia užrašyti taip, kad jį būtų galima perskaityti ir palyginti.
│ +KEY_DECL = re.compile(r'const\s+KEY\s*=\s*"([^"\n]+)"')
│ +
│ +
│ +def key_declaration(js: pathlib.Path | None = None) -> dict:
│ +    """Raktas iš `progress.js` — **lygiai vienas** radinys, kitaip neišmatuota.
│ +
│ +    Kodėl ne „pirmas radinys“: `check_published._version_of()` tą pačią
│ +    klaidą jau padarė — ėmė pirmą `?v=` ir vardiklį paskelbė visuma (LL-233).
│ +    Čia deklaracija turi būti viena: jei faile atsirado antras `const KEY`
│ +    (arba raktas liko ir komentare, ir kode), sąžiningas atsakymas yra
│ +    „neaišku, kuris galioja“, o ne „pirmas galioja“.
│ +    """
│ +    path = js if js is not None else PROGRESS_JS
│ +    try:
│ +        text = path.read_text(encoding="utf-8")
│ +    except OSError as exc:
│ +        return {"read": False, "key": "", "matches": 0,
│ +                "note": f"{path.name} neperskaitytas ({exc.__class__.__name__})"}
│ +    found = KEY_DECL.findall(text)
│ +    if not found:
│ +        return {"read": True, "key": "", "matches": 0,
│ +                "note": (f"{path.name} neturi `const KEY = \"…\"` deklaracijos — "
│ +                         f"raktas nenuskaitomas")}
│ +    if len(found) > 1:
│ +        return {"read": True, "key": "", "matches": len(found),
│ +                "note": (f"{path.name} turi {len(found)} `const KEY` deklaracijas "
│ +                         f"({', '.join(sorted(set(found)))}) — neaišku, kuri galioja")}
│ +    return {"read": True, "key": found[0], "matches": 1, "note": ""}
│ +
│ +
│ +def key_pin_read(pin: pathlib.Path | None = None) -> dict:
│ +    """Užfiksuotas raktas iš `scripts/known_progress_key.json` (arba tuščias)."""
│ +    path = pin if pin is not None else KEY_PIN
│ +    empty = {"found": False, "key": "", "accepted_at": "", "run": None, "history": []}
│ +    try:
│ +        data = json.loads(path.read_text(encoding="utf-8"))
│ +    except (OSError, json.JSONDecodeError):
│ +        return empty
│ +    if not isinstance(data, dict) or not data.get("key"):
│ +        return empty
│ +    history = data.get("history")
│ +    ret

… PRALEISTA 38830 SIMBOLIŲ IŠ 56830 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00902/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

raktas**.
│
│      Modulio ID (`known_renames.json`), maršruto tvarka
│      (`known_path_order.json`) ir užduočių indeksai (`known_task_identity.json`)
│ -    jau saugomi. Raktas, po kuriuo guli visas vaiko darbas
│ +    jau saugomi; raktas, be kurio visi trys netenka prasmės, nebuvo matuojamas.
│      (`progress.js` → `suprask:progress:v1`), iki #902 nebuvo matuojamas
│      niekur: jo pakeitimas ar versijos kėlimas (`v1` → `v2`) reiškia, kad
│      `getItem()` grąžina tuščią, tad **visi** moduliai atsidaro kaip nebandyti.
│ scripts/check_published.py
│ @@ -3618,11 +3618,10 @@
│
│      Modulio ID (`known_renames.json`), maršruto tvarka
│      (`known_path_order.json`) ir užduočių indeksai (`known_task_identity.json`)
│ -    jau saugomi; raktas, be kurio visi trys netenka prasmės, nebuvo matuojamas.
│ -    (`progress.js` → `suprask:progress:v1`), iki #902 nebuvo matuojamas
│ -    niekur: jo pakeitimas ar versijos kėlimas (`v1` → `v2`) reiškia, kad
│ -    `getItem()` grąžina tuščią, tad **visi** moduliai atsidaro kaip nebandyti.
│ -    Jokios klaidos, jokio įspėjimo — tik tyliai išnykusi pažanga.
│ +    jau saugomi; raktas, be kurio visi trys netenka prasmės, iki #902 nebuvo
│ +    matuojamas niekur. Jo pakeitimas ar versijos kėlimas (`v1` → `v2`) reiškia,
│ +    kad `getItem()` grąžina tuščią, tad **visi** moduliai atsidaro kaip
│ +    nebandyti. Jokios klaidos, jokio įspėjimo — tik tyliai išnykusi pažanga.
│
│      Ontologija nekuriama: lyginama `check_task_identity.progress_key()`
│      rezultatu, kad CI vartas ir šis kelias nematuotų skirtingų aibių (LL-38).
│ research/wiki/changelog.md
│ @@ -1,6 +1,18 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-14 (20:14) — Publikavimo patikra #902: sutampa 111/111 · ketvirtoji `localStorage` sutartis (saugyklos raktas) pagaliau turi vartą
│ +
│ +- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas) → **rc 0**, **repo 111 / paskelbta 111** (`grade-01`: repo 111, gyvai 111), sėkmės eilutė „✔ Repo ir gyva svetainė sutampa“. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `live_missing`, `live_gone`, `missing_in_repo`, `stale*`, `sim_unreachable`, `task_identity_changed`, `task_identity_unpinned` — visi **[]**; `progress_key` **`suprask:progress:v1`**, `progress_key_checked true`, `progress_key_changed false`.
│ +- **Neišstumta 0.** `unpushed_commits 0`, `behind_commits 0`, `published_changed []`, `deploy_pending false`. `live_version` = `repo_version` = **`b7379beb`** = `git rev-parse HEAD` = `origin/main`; šio darbo failai (`scripts/`, `docs/`, `research/`) nėra publikuojami, tad svetainė ir toliau atstovauja `b7379beb`. Kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, svetainės kodas **19** failų, aprėptis **8891** publikuojamas failas (visi matuoti), gylio nuorodos **2** (visos absoliučios). Garsas: **8756/8756** pasiekiami, **8756/8756** dydžiai = `Content-Length`, vardo maišas **8756/8756** = baitai IR tekstas. Maršruto tvarka: **111/111** žingsnių užfiksuota, senų ID tvarka nepajudėta (etalonas `2026-12-14T09:30:24+02:00`), užduočių tapatybė **111/111** modulių.
│ +- **HTTP (realios užklausos šiame bėgime):** `content/lt/grade-01/index.json` **200**, 38 317 B = repo · `pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json` **200**, 9 094 B = repo · `matematika/04-skaiciu-tiese.json` **200**, 4 984 B = repo · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404** (matavimas skiria 200 nuo 404). `pages.yml` prie `b7379beb` — **success** (`49313598978`); `validate.yml` šiam commit'ui **nepaleistas** (paths filtras: #901 lietė tik `research/` ir `agents/`), o paskutinis jo bėgimas (`49307846512` @`7bc0aa46`) raudonas dėl programos eilės generatoriaus — tai #106266 sritis, ne svetainė.
│ +- **Kas išmatuota ir ko nebuvo: saugyklos raktas.** Vaiko pažanga turi **keturis** dydžius: modulio `id` (`known_renames.json`), maršruto tvarką (`known_path_order.json`), užduočių indeksus (`known_task_identity.json`) ir **raktą**, po kuriuo visi trys guli `localStorage` (`progress.js` → `const KEY = "suprask:progress:v1"`). Pirmi trys turi fiksuotą bazę ir vartą; raktas neturėjo nė vieno. `git log -S'suprask:progress' -- assets/js/progress.js` → viena revizija (raktas nekeistas nuo pirmo commit'o), tad defektas dar neįvyko; jį saugojo tik tai, kad devyni zondai įrašę literalą — o tai nėra vartas, ir pakeitus raktą jie krisdavo su „`simDone` nėra“, ne „pasikeitė raktas“.
│ +- **Ką dabar daro įrankis.** `check_task_identity.py` skaito `const KEY` deklaraciją ir lygina su nauju etalonu `scripts/known_progress_key.json` (`key`, `accepted_at`, `run`, `history`). Trys būsenos skiriamos sąmoningai: *nepakitęs* / *pasikeitė* (raudona: „visų vaikų pažanga liktų po senu raktu, o moduliai atsidarytų kaip nebandyti“) / *netaikoma* (veidrodis be `assets/js/`). Sąmoningas kėlimas — `--accept-key --apply --run-id <nr.>`; senas raktas lieka `history` su savo `run` ir `accepted_at`, be `--run-id` atsisakoma ir disko nekeičiama. `check_published.py` perima tai kaip `progress_key*` raktus, turi atskirą `verdict()` priežastį ir eilutę sėkmės pranešime („saugyklos raktas … = etalonas“). Dokumentuota `docs/KURINIO-STANDARTAS.md` §7.2.
│ +- **Klaida, rasta ir ištaisyta tame pačiame darbe (LL-37 forma, atvirkščia kryptimi).** Pirmas įjungimas padarė `check_published.verdict()` raudoną visiems zondų veidrodžiams: jie stato `content/` be `assets/js/`, tad `progress.js` nerastas, o „nepalyginta“ virto „saugyklos rakto patikra neįvyko“. Matuota: `probe_publish_sets.py` **50/63** (13 žingsnių krito dėl įrankio, ne dėl svetainės). Tai ta pati klaida, kurią `probe_task_identity.py` E3 jau buvo užrašęs užduočių tapatybei: fixtūra neturi būti baudžiama už tai, ko joje nėra. Ištaisyta trečia būsena `applicable` — veidrodis be svetainės kodo yra „netaikoma“ (sakoma žodžiais, rc nekeičia), o trūkstamas **etalonas** tikrame repo lieka raudonas. Po pataisos `probe_publish_sets.py` **63/63**, `probe_task_identity.py` **25/25**.
│ +- **Įrodymai repo:** `probe_task_identity.py` **25/25** (nauji F1–F6: tikras repo; hermetinis repo su raktu `v2` → `progress_key_changed` ir raudonas `verdict()`; etalono nėra → „neišmatuota“ ir raudona; dvi `const KEY` deklaracijos → „neišmatuota, ne pirmoji“ (LL-233); `--accept-key` be `--run-id` atsisako ir disko nekeičia; priėmimas saugo `history`; veidrodis be `progress.js` → „netaikoma“) · `probe_check_published.py` **15/15** · `probe_path_order.py` **43/43** · `probe_publish_sets.py` **63/63** · `validate_content.py --grade 1 --strict` **0/0** · `check_registry.py --grade 1` 111/111/495/111, našlaičiai 0 · `check_docs_facts.py` 0/0 · `check_lessons.py` 325 įrašai, visi su 4 laukais · `check_refs.py` 27 nuorodos, visos veda į esantį failą · `check_task_identity.py` → „Saugyklos raktas: suprask:progress:v1 — nepakitęs (etalonas 2026-12-14T19:53:16+02:00, užfiksuotas #902)“, `PROBLEMŲ: 0 · aprėptis 111/111`.
│ +- **Pamoka:** **LL-325** „Sutartį su vaiko naršykle saugojo tik zondų literalai, o vartai jos neįvardijo“ (`research/wiki/guidelines/pamokos.md`).
│ +- **Failai:** šis įrašas, `scripts/check_task_identity.py`, `scripts/check_published.py`, `scripts/probe_task_identity.py`, `scripts/known_progress_key.json` (naujas etalonas), `docs/KURINIO-STANDARTAS.md` (§7.2), `research/wiki/guidelines/pamokos.md` (LL-325). `content/**`, `assets/**`, `AGENTS.md`, `docs/SVIETIMAS-1-GAIRES.md`, `.github/**`, `agents/run.py` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-14 (16:47) — Publikavimo patikra #901: gyva svetainė = `7bc0aa46` = HEAD, 111/111 · CI raudonas ne dėl svetainės, o todėl, kad #899 lentelę-komentarą padarė programos pozicijomis
│
PUBLIKAVIMO PATIKRA #902 — sprendimas: SUTAMPA (ir vienas naujas vartas)

check_published.py (numatytasis režimas: baitai + visas garsas), rc 0
    Repozitorija: 111 modulių · Klasės: grade-01 (live) · Paskelbta: 111 (repo 111, gyvai 111)
    „✔ Repo ir gyva svetainė sutampa“: svetainės kodas 19 failų · garsas 8756/8756 pasiekiami,
    8756/8756 dydis = Content-Length · vardo maišas 8756/8756 = baitai IR tekstas · rėmas 8891
    publikuojamas failas (visi matuoti) · gylio nuorodos 2 · versija b7379beb · ?v= 3/3 · JS
    importai 25/25 · maršruto tvarka 111/111 · užduočių tapatybė 111/111 · saugyklos raktas
    suprask:progress:v1 = etalonas.
    Neišstumta 0: unpushed_commits 0, behind_commits 0, published_changed [], deploy_pending false.
    missing_on_live / hidden_locally / not_in_path / orphan_files / lost_grades / live_missing /
    live_gone / missing_in_repo / stale* / sim_unreachable / task_identity_changed(_unpinned) — visi [].
    live_version = repo_version = b7379beb = HEAD = origin/main (mano failai scripts/docs/research —
    nepublikuojami, tad svetainė teisėtai lieka ties b7379beb).

HTTP (realios užklausos)
    content/lt/grade-01/index.json                                          200  38 317 B = repo
    pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json              200   9 094 B = repo
    matematika/04-skaiciu-tiese.json                                        200   4 984 B = repo
    pasaulio-pazinimas/99-nera.json (neigiama kontrolė)                     404
    pages.yml @b7379beb: success (49313598978). validate.yml šiam commit'ui nepaleistas (paths
    filtras), paskutinis jo bėgimas raudonas dėl programos eilės generatoriaus — #106266 sritis.

KAS PAKEISTA (failai repo; joks ID nepakeistas, nieko nešalinta, jokio push)
    scripts/known_progress_key.json   (naujas etalonas: key, accepted_at, run 902, history)
    scripts/check_task_identity.py    (+270) `const KEY` deklaracija lyginama su etalonu. Trys
        būsenos: nepakitęs / pasikeitė / netaikoma (veidrodis be assets/js). Priėmimas
        `--accept-key --apply --run-id <nr.>`; be numerio atsisako ir disko nekeičia; senas
        raktas lieka history su savo run+accepted_at. Deklaracija turi būti LYGIAI VIENA —
        kitaip „neišmatuota“, o ne pirmas radinys (LL-233).
    scripts/check_published.py        (+82) `progress_key_contract()`, `progress_key*` raktai
        --json išvestyje, atskira verdict() priežastis, eilutė sėkmės pranešime.
    scripts/probe_task_identity.py    (+124) F1–F6 hermetiniai: v2 → changed ir raudonas verdict;
        nėra etalono → neišmatuota ir raudona; dvi deklaracijos → neišmatuota; accept-key
        provenancija; veidrodis be progress.js → netaikoma.
    docs/KURINIO-STANDARTAS.md §7.2 · research/wiki/guidelines/pamokos.md LL-325 · changelog įrašas.

KODĖL: vaiko pažangą saugojo keturi dydžiai, o vartą turėjo trys. Raktas (suprask:progress:v1)
nebuvo matuojamas niekur — `git log -S'suprask:progress' -- assets/js/progress.js` rodo vieną
reviziją, t. y. defektas dar neįvykęs; jį saugojo tik tai, kad devyni zondai įrašę literalą (jie
kristų su „simDone nėra“, ne „pasikeitė raktas“). Dabar keitimas matomas git diff ir kerta vartus.

RADINYS KELYJE: pirmas įjungimas padarė verdict() raudoną visiems zondų veidrodžiams (jie neturi
assets/js) — probe_publish_sets 50/63. Tai ta pati klaida, kurią E3 jau buvo užrašęs užduočių
tapatybei, todėl pridėta trečia būsena `applicable`: fixtūra be svetainės kodo yra „netaikoma“
(sakoma žodžiais, rc nekeičia), o trūkstamas etalonas tikrame repo lieka raudonas.

PATIKRA: probe_task_identity 25/25 · probe_publish_sets 63/63 · probe_check_published 15/15 ·
probe_path_order 43/43 · probe_vartu_suvestine 91/91 · probe_ci_pilna_istorija 5/5 ·
validate_content --grade 1 --strict 0/0 · check_registry 111/111/495/111, našlaičiai 0 ·
check_docs_facts 0/0 · check_lessons 325 · check_refs 27/27 · check_agents rc 0.
Eilėje iš šio paleidimo neįgyvendinta nė viena pasiūlymo numerio neturinčio darbo dalis —
`ĮGYVENDINTA:` eilutės nėra, nes nė vienas atviras pasiūlymas nebuvo šio darbo tikslas.

## klaidos

```
session_id: local-68966093c9248043692c78676032560c784f7b3e1e679075324bf3b9e2bbbc6c
```
