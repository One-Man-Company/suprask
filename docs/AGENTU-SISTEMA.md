# Agentų sistema

Penkiolika vaidmenų, kurie kasdien vysto SUPRASK: randa temų, kuria metodus, rašo modulius, tobulina simuliacijas ir tikrina rezultatą. Šis dokumentas aprašo, **kaip darbas patenka į svetainę** ir kaip diagnozuoti, kai nepatenka.

## Grandinė

```
agentas (modelis)  →  pakeitimai darbinėje kopijoje
                   →  bėgiklis: validatoriai
                   →  commit + push į main (arba atmetimas)
                   →  GitHub Pages deploy
                   →  leidejas: gyvos svetainės patikra
```

Bėgiklis — `agents/run.py`. Jis paleidžiamas systemd timer'io (`suprask-agent@<vaidmuo>.service`), vienu metu dirba vienas agentas (`agents/.run.lock`).

## Rašymo užraktas (vienas visiems)

Visi agentai dirba **tame pačiame** darbiniame kataloge, todėl du rašantys
agentai vienu metu negali dirbti: pirmasis publikuotų antrojo nebaigtus
pakeitimus (taip atsitiko commit'e `5b58476`). Todėl:

- `agents/.run.lock` imamas **visiems vaidmenims** viso paleidimo metu;
- antrasis agentas **laukia**, o ne praleidžia — kitaip jis tyliai praranda
  savo dienos paleidimą. Užraktas dalijamas **atėjimo tvarka (FIFO)**: laukdamas
  vaidmuo rašo bilietą `agents/.wait/<role>` (turinys — laukimo pradžia), o
  `flock` bando TIK eilės galva. Nuo 2026-12-01 tai pakeitė lenktynes, kuriose
  laimėdavo tas, kuris atsitiktinai paklausė pirmas po atleidimo: iš 45
  `skipped` paleidimų (11-24…12-01) **7** pralaimėjo vėliau atėjusiam ir neteko
  savo lango, nors buvo laukę ilgiau. Diskrečiųjų įvykių modelis (146 realūs
  paleidimai atkartoti 1:1) rodo, kad vien eilės tvarka mažina prarastus
  paleidimus 45 → 13, o ilgesnė kantrybė be eilės tvarkos — nė vieno (45 → 45);
- kantrybė matuojama VISAI eilei, ne paskutiniam laikytojui: biudžetas =
  `jau laukta` + `liko iki laikytojo termino` + 120 s rezervas, lubos
  `LOCK_WAIT_TOTAL_MAX` (6 h). Anksčiau naujas laikytojas nunulindydavo
  skaitiklį, todėl 4 h laukęs procesas galėjo būti praleistas iškart.
  `SUPRASK_LOCK_WAIT` visada laimi (rankinis paleidimas turi savo ribą);
- laukiantis vaidmuo eilės procesui matomas per tą pačią žymę, todėl `kurejas`
  ar `kalbu-redaktorius` tarp savo darbų **sąmoningai užleidžia vietą**
  (`yield_to_waiting()`): eilė turi daug langų, grafinis vaidmuo — vieną;
- kas laiko užraktą, nustatoma iš `/proc/locks` (PID) ir
  `/proc/<pid>/cmdline` (vaidmuo) — `lock_holder_role()`. Nuo 2026-11-08 iki
  2026-11-24 čia buvo skaitomi `agents/.run.<role>.lock`, kurių niekas
  nebeužrakina, todėl atsakymas visada buvo tuščias, o `RoleWatch` nematė
  svetimo vaidmens (LL-184);
- git operacijos papildomai saugomos trumpu `.git.lock`;
- failas, kuris buvo nešvarus **prieš** paleidimą, niekada nepatenka į to
  paleidimo commit'ą.

## Klasių apimtis ir minimalios temos

Kurias klases agentai vysto, sprendžia **žmogus** dashboard'e
(`/` → „Klasės ir minimalios temos"), ne agentai. Būsena saugoma
`agents/scope.json`, valdoma `agents/scope.py`.

- **Įjungta klasė** — agentai jai kuria turinį. Išjungta — neliečiama: jei
  pasiūlymo failas nurodo išjungtą klasę, bėgiklis jį pažymi `blocked`
  („N klasė išjungta") ir net nepradeda darbo.
- **Minimalios temos** — laisvas sąrašas (viena tema — viena eilutė). Tai
  **apatinė riba**, ne visas darbas: agentai privalo padengti šias temas, bet
  kuria ir žymiai daugiau.
- **Vienai temai gali būti keli moduliai**, skaičius neribojamas, jei temai
  išnagrinėti reikia kelių dalių (skirtingi aspektai, skirtingi veiksmai).
- Dashboard rodo apytikrę padengtį (✓ / ○) lygindamas temos žodžius su
  modulių pavadinimais — tai užuomina, o ne sprendimas.

Blokas „KLASIŲ APIMTIS" įterpiamas į **kiekvieno** agento promptą, todėl
ideatorius, metodininkas ir kūrėjas mato tą patį susitarimą.

## Kūrėjo eilė (kodėl ne vienas modulis per dieną)

`kurejas` yra **eilės darbuotojas**. Vienas jo darbo vienetas — vienas pasiūlymas, bet paleidimas
(iš systemd) eina per `scripts/kurejas_queue.py`, kuris:

1. pažymi pasenusius pasiūlymus (`tema`, kurio failas jau yra) ir dublius → `obsolete`;
2. ima pasiūlymus prioriteto tvarka (high → normal → low, tada pagal ID);
3. kiekvienam kviečia `agents/run.py kurejas --proposal <id>`, kuris **pats** validuoja, commituoja
   ir publikuoja;
4. po kiekvieno paleidimo užraktas atleidžiamas, todėl kiti agentai nelaukia;
5. pasiūlymas pažymimas `done` (arba `blocked`, jei nepavyko); numatytos ribos — 60 pasiūlymų /
   720 minučių vienam paleidimui (12 h, `TimeoutStartSec` 13 h).

**Laikas parinktas pagal kitus agentus:** ideatorius siūlo 07:10, metodininkas prideda metodus
08:20, o kūrėjas pradeda 09:00 — eilė jau pripildyta ir su metodais. Kūrėjas dirba eilės režimu:
kiekvienas pasiūlymas — atskiras paleidimas, po jo bendras rašymo užraktas (`.run.lock`)
atleidžiamas, o laukiantys vaidmenys (sim inžinierius 11:00, dizaineris 12:30, kritikas 14:00)
imami atėjimo tvarka (FIFO) ir nelieka praleisti. Ypatingo „savo užrakto“ vaidmeniui
nebėra — `.run.<vaidmuo>.lock` failai likę tik istoriškai. Git operacijos serializuojamos
atskiru `.git.lock`.

Todėl per dieną apdorojama iki 8 pasiūlymų, o ne vienas, ir eilė gali išsekti. Kai eilė tuščia,
paleidimas baigiasi — kitas tikrina vėl pagal grafiką (09:30).

## Kas atsakingas už ką

| Veiksmas | Kas atlieka | Kodėl taip |
|---|---|---|
| Failų keitimas | agentas (modelis) | reikia supratimo, ne šablono |
| Validacija | bėgiklis | agentas neturi „prisipažinti“, kad nepatikrino |
| Commit / push | bėgiklis | agentai dažnai neturi laiko ir rašo „nepadaryta“ |
| Publikavimo priežiūra | `leidejas` | patikrina gyvą svetainę, atsuka sugedusį commit'ą |

Agentui **draudžiama** daryti `git commit`, `git push`, `gh pr create` — tai buvo pagrindinė priežastis, kodėl per parą 9 paleidimai nedavė nė vieno pokyčio svetainėje.

Draudimas yra taisyklė, o ne vartas: modelis turi terminalą ir kartais commit'ą
padaro vis tiek (2026-11-24 #516, 2026-11-25 #542 — 5 commit'ai). Iki
2026-11-26 bėgiklis tokį darbą laikė **nematomu**: `changed_files()` matuoja
`git status`, o sukomitavus darbinė kopija švari, tad paleidimas įrašomas
`empty`/`exhausted` su `artifacts = []`, nors commit'ai jau `main`. Pasekmės
buvo trys: nenaudingų procentas melavo (architektas 43 %), **vartai nebuvo
paleisti** (turinys galėjo patekti į `main` be `validate_content.py`), o
pasiūlymai liko `new`, tad eilė tą patį darbą būtų davusi antrą kartą.

Nuo 2026-11-26 bėgiklis (`agents/run.py: own_commits_since`) lygina HEAD prieš
paleidimą ir po jo: commit'ai, kurių antraštė `[vaidmuo] #<paleidimas>:`, yra
įtraukiami į failų sąrašą, todėl jiems paleidžiami vartai, o nepavykus —
`undo_own_commits()` atsuka juos (tik jei tarp jų nėra svetimo commit'o ir nė
vienas nėra pasiekęs `origin/main`). `scripts/system_report.py` tuo pačiu
lygina `runs.db` statusą su git istorija ir rodo „Sąskaita nesutampa su git
istorija“ — jei matavimas vėl ims meluoti, tai bus matoma kiekvieną paleidimą
(LL-211).

## Statusai (`agents/runs.db`)

| Statusas | Reikšmė |
|---|---|
| `published` | validacija praėjo, commit paskelbtas (yra `commit_sha`) |
| `empty` | agentas failų nepakeitė — nieko nepaskelbta |
| `rejected` | validacija nepraėjo, pakeitimai atmesti (žr. `validation`) |
| `conflict` | susidūrė su `origin/main`, reikia žmogaus |
| `unpushed` | commit yra, bet push nepavyko |
| `failed` / `timeout` | modelio klaida arba laikas baigėsi |
| `skipped` | užraktas buvo užimtas visą laukimo ribą — paleidimas net neprasidėjo |
| `exhausted` | baigėsi ėjimų biudžetas PIRMS įrašant failą (talpa, ne turinys) |
| `infra` | providerio vartai atsisakė darbo (draining, 401/429, kvota) — modelis negavo užduoties |

Anksčiau statusas priklausė nuo `exit` kodo, todėl „partial“ atrodė kaip sėkmė, nors repo nepasikeitė.

`skipped` **nėra** turinio gedimas: jo negali sukelti pasiūlymas, ir
`scripts/kurejas_queue.py` tokio paleidimo nebeblokuoja — pasiūlymas grąžinamas
į `new` (2026-11-24 #47139 buvo prarastas būtent taip).

## Providerio kvota (`infra`, `agents/.cooldown/`)

Kvota yra `infra`, o ne `failed`: modelis negavo užduoties, todėl paleidimas
negali būti turinio verdiktas. Trys dalys (visos 2026-12-11, po to kai
`kalbu-redaktorius` sudegino 10 × 1210 s tam pačiam 429 atsakymui):

1. **Klasifikacija.** `QUOTA_MARKERS` (`insufficient credits`,
   `too_many_requests`, `http 429` …) įtraukti į `infra_reason()`, todėl
   `runs.db` statusas yra `infra`, o `detail` pradeda „Infrastruktūros
   gedimas (<požymis>)“.
2. **Nutraukimas.** `run_with_quota_watch()` skaito abu srautus po eilutę ir,
   jei per `QUOTA_ABORT_S` (180 s) pasirodo providerio frazė (`HARD_QUOTA_MARKERS`)
   IR dar nėra nė vieno šio paleidimo darbo failo, žudo visą procesų grupę.
   Sąlyga „nėra darbo failų“ saugo nuo klaidingo žudymo: parašytas darbas
   visada publikuojamas.
3. **Atidėjimas.** Profilis, gavęs kvotos atsakymą, rašomas į
   `agents/.cooldown/<profilis>` (iki providerio nurodyto laiko, lubos 8 h).
   Kitas paleidimas tą profilį praleidžia per sekundę ir eina prie
   `FALLBACK_PROFILE`; sėkmingas paleidimas žymę nuima.

Žymė yra vykdymo būsena (`RUNTIME_RE`, `.gitignore`), į commit'ą nepatenka.
Eilės (tiek `kalbu_queue.py`, tiek `kurejas_queue.py`) stabdo **du nepavykę iš
eilės** nepriklausomai nuo to, kiek darbų jau atlikta.

## Jau įgyvendinti, bet neuždaryti pasiūlymai

Pasiūlymas uždaromas tik tada, kai jo tikslo failas pakeistas TAME PAČIAME
commite (apsauga nuo #486). Darbas padarytas vėliau lieka `new`, todėl yra du
liudytojai, kuriuos rašo bėgiklis (`#100080`, 2026-12-14):

1. **Deklaracijos ieškoma visur, kur ji gali būti** (`run.declaration_texts()`):
   modelio išvedime, šiame paleidime pakeistuose `agents/log/*.md` ir
   `agents/work/<vaidmuo>/<paleidimas>/ataskaita-visa.md`. Anksčiau skaitomas
   buvo TIK išvedimas, o vaidmens failas liepia ataskaitą rašyti į failą — todėl
   įgyvendintas pasiūlymas galėjo kabėti `new` niekam nesakant (LL-319).
2. **Tyla nebėra tyla:** jei `new` pasiūlymo tikslo failas pakeistas, o numeris
   niekur nepaminėtas, tai pasakoma `runs.detail`
   (`run.undeclared_targets()`) — neuždaro (#486), bet matosi.

`runs.summary` saugo išvedimo PABAIGĄ (`run.answer_tail()`): Hermes one-shot
spausdina įrankių išklotines prieš atsakymą, o iki 2026-12-14 saugoma buvo
pradžia — 60/60 paskutinių `published` suvestinių prasidėjo `│` eilute. Visa
išklotinė lieka `agents/work/`.

Patikrinti ir uždaryti su įrodymu (jei darbas padarytas kitame commite):

```bash
python3 scripts/queue_repair.py --prove '4455=REPORT_MAX'          # sausa eiga
python3 scripts/queue_repair.py --apply --prove '4455=REPORT_MAX'  # uždaro
```

Uždaroma tik su trimis įrodymais: būsena dar `new`, tikslo failas keistas PO
pasiūlymo sukūrimo, ir `REGEX` randamas dabartiniame faile. Be vieno iš jų
atsisakoma ir pasakoma kodėl.

## Rankinis įstrigusio darbo paskelbimas

Jei agentas padarė darbą, bet jis liko necommitintas (pvz. trūko laiko):

```bash
python3 agents/run.py <vaidmuo> --publish-only
```

Šis režimas **neatmeta** pakeitimų, jei validacija krenta — tik praneša, kad nepradingtų žmogaus darbo.

## Diagnostika

```bash
python3 agents/run.py <vaidmuo> --dry-run     # parodyti promptą
python3 agents/run.py <vaidmuo> --trigger dashboard
python3 - <<'PY'                              # paskutiniai paleidimai
import sqlite3; c=sqlite3.connect("agents/runs.db"); c.row_factory=sqlite3.Row
for r in c.execute("select id,role,status,commit_sha,validation from runs order by id desc limit 10"):
    print(dict(r))
PY
gh run list --workflow=pages.yml --limit 3    # ar deploy žalias
```

Dashboard (tik Tailscale): `http://zoltanas.tail4bbf34.ts.net:9410/` — rodo statusą, commit'ą ir validacijos išvestį.

## Klaidų, kurios jau buvo, sąrašas

- **Nepublikavimas.** Bėgiklis tik fiksavo `artifacts`, bet necommituodavo. `kurejas` buvo sukūręs `15-laikas` modulį su simuliacija ir 24 garso įrašais — jis pragulėjo parą ir į svetainę nepateko.
- **Statusas pagal exit kodą.** `partial` atrodė kaip sėkmė; žmogus matė „daug paleidimų, jokių pokyčių“.
- **`git add -A`.** Vienas publikavimas įtraukė ir žmogaus nebaigtus pakeitimus į agento commit'ą. Dabar komituojami tik to paleidimo failai.
- **Revert be ribų.** `--publish-only` su nepavykusia validacija atsukdavo VISUS darbinius failus, įskaitant žmogaus redaguotus. Dabar rankiniu režimu nieko neatmeta.
- **Konfliktai.** Du agentai pridėdavo skirtingus įrašus į tą patį markdown žurnalą; rebase krisdavo ir darbas likdavo šakoje. Dabar naudojamas merge, o `.md` žurnalų konfliktai sujungiami išsaugant abi puses.
