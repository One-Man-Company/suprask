# publikavimo-agentas — 2026-11-30T0707

- paleidimas: #646 (manual)
- trukmė: 3588s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/check_published.py
│ @@ -1732,7 +1732,7 @@
│
│
│  def current_run_id() -> int | None:
│ -    """Paleidimo numeris, kuriame šis procesas dirba — arba `None`.
│ +    """Paleidimo numeris, kuriame šis procesas dirba — TIK jei jį galima įrodyti.
│
│      Kodėl reikia (LL-236, LL-254). Iki šio pakeitimo `--run-id` pagalba
│      skelbė „paduoda `agents/run.py`“, bet `run.py` jo NIEKADA nepaduoda
│ @@ -1743,28 +1743,54 @@
│      Proza buvo teisinga („be numerio rašoma data“), bet teiginys apie
│      šaltinį — ne, ir būtent tas teiginys žmogui sakė „numerį turi įrankis“.
│
│ -    Numeris imamas iš `runs.db` (`status='running'`) — tai tas pats
│ -    šaltinis, kurį `agents/run.py` pats įrašo. Sąmoningai NESPĖJAMA:
│ -    jei veikiančių eilučių yra 0 (rankinis bėgimas) arba daugiau nei 1
│ -    (pvz. lygiagretus paleidimas), grąžinama `None` ir pastaba rašoma
│ -    be numerio. Vienas `running` įrašas nėra „tikėtina, kad tas“ — jis
│ -    yra vienintelis įrašas, kuris gali būti šis procesas, o `--run-id`
│ -    visada turi pirmenybę.
│ +    Tada (nuo #616) buvo imamas `runs.db` vienintelis `status='running'`
│ +    įrašas, su argumentu „jis yra vienintelis įrašas, kuris gali būti šis
│ +    procesas“. **Šis argumentas neteisingas ir 2026-11-30 buvo paneigtas
│ +    matavimu** (LL-271). Bėgiklis pakelia agento apvalkalą per *gateway*
│ +    procesą, o ne per `run.py`, tad `run.py` protėvio grandinėje NĖRA
│ +    (`/proc/<pid>/stat` → 799919 gateway, ne 2438246 `run.py`). Todėl
│ +    įrankis negali atskirti „aš esu tas `running` įrašas“ nuo „kitas
│ +    vaidmuo tame pačiame medyje ką tik pradėjo savo darbą“. Matuota:
│ +    `scripts/known_path_order.json` 07:27:40 gavo pastabą „Aprėptis
│ +    išplėsta **#646**“, nors failą rašė `run.py kurejas` (pradėtas
│ +    07:26:42, `14-blizgi-dar-nereiskia-sviesi` 07:27:29), o #646 yra
│ +    `publikavimo-agentas` paleidimas, kuris tuo metu tik skaitė. Numeris
│ +    buvo **neteisingas**, ir `git diff` atrodė kaip tiksli provenencija
│ +    (LL-236 forma, tik kitas šaltinis).
│ +
│ +    Todėl numeris nebėra spėjamas. Jį žino tik tas, kas jį turi:
│ +    `--run-id`, kurį paduoda pats agentas (jo rolės faile parašyta
│ +    „numerį rašyk visada“). Kai `--run-id` nėra, bet `runs.db` rodo
│ +    lygiai vieną `running` įrašą, jis **neprisiimamas** — grąžinamas
│ +    `None`, o `--accept-order` išveda įspėjimą, kuriame tą eilutę
│ +    įvardija kaip *neprisiimtą*. Taip „nežinau“ lieka teisinga, o
│ +    informacija vis tiek matoma (`probe_path_order.py` L3d).
│ +    """
│ +    return None
│ +
│ +
│ +def unclaimed_running_runs() -> list[dict]:
│ +    """`status='running'` eilutės, kurių ŠIS procesas negali prisiimti.
│ +
│ +    Naudojama tik tam, kad `--accept-order` pasakytų žmogui, jog numeris
│ +    egzistuoja, bet neįrodytas — kitaip „be numerio“ atrodytų kaip
│ +    „numerio nėra“ (LL-37). Sąmoningai negrąžina nieko, ką būtų galima
│ +    įrašyti į pastabą kaip faktą.
│      """
│      if not RUN_DB.is_file():
│ -        return None
│ +        return []
│      try:
│          conn = sqlite3.connect(f"file:{RUN_DB}?mode=ro", uri=True, timeout=10)
│          try:
│              rows = conn.execute(
│ -                "SELECT id FROM runs WHERE status='running' ORDER BY id DESC"
│ +                "SELECT id, role, started FROM runs WHERE status='running' ORDER BY id DESC"
│              ).fetchall()
│          finally:
│              conn.close()
│      except sqlite3.Error:  # DB užrakinta/neperskaitoma — ne spėliojame
│ -        return None
│ -    ids = [int(r[0]) for r in rows if r and r[0] is not None]
│ -    return ids[0] if len(ids) == 1 else None
│ +        return []
│ +    return [{"id": int(r[0]), "role": r[1] or "", "started": r[2] or ""}
│ +            for r in rows if r and r[0] is not None]
│
│
│  def _coverage_note(before: int, after: int, added: int,
│ scripts/check_published.py
│ @@ -3855,6 +3855,10 @@
│      if args.path_order:
│          return path_order_main(args.grade, args.json)
│      if args.accept_order:
│ +        # Numeris NĖRA spėjamas (LL-271): `current_run_id()` prisiima tik
│ +        # tai, ką galima įrodyti, o šiandien neįrodoma nieko. Jei `runs.db`
│ +        # rodo `running` eilutę, `accept_order_main()` ją įvardija kaip
│ +        # neprisiimtą — kitaip „be numerio“ atrodytų kaip „numerio nėra“.
│          return accept_order_main(args.grade, args.apply, args.json,
│                                   args.run_id or current_run_id())
│      if args.scope:
│ scripts/check_published.py
│ @@ -1830,6 +1830,19 @@
│          print("MARŠRUTO TVARKOS APRĖPTIS NEIŠMATUOTA — nė viena klasė "
│                "neskelbiama „live“, tad nėra ko užfiksuoti")
│          return 1
│ +    # Pastaba neša numerį tik tada, kai numeris žinomas (LL-236). Kai jo
│ +    # nėra, bet `runs.db` turi `running` eilutę, tai pasakoma ŽODŽIAIS:
│ +    # tyli „be numerio“ pastaba atrodytų kaip „numerio nėra“, o numeris
│ +    # egzistuoja — tik neįrodytas (LL-271, LL-37).
│ +    if run_id is None:
│ +        pending = unclaimed_running_runs()
│ +        if pending:
│ +            items = ", ".join(f"#{r['id']} ({r['role']}, nuo {r['started'][11:19]})"
│ +                              for r in pending)
│ +            print(f"· Pastaboje nebus paleidimo numerio: `runs.db` rodo "
│ +                  f"{len(pending)} veikiančią eilutę ({items}), bet ŠIS procesas "
│ +                  f"jos negali prisiimti — bėgiklio `run.py` nėra protėvių "
│ +                  f"grandinėje. Numeris įrašomas tik su `--run-id <nr.>`.")
│      rows = [accept_order(g, apply, run_id) for g in grades]
│      ok = all(r["ok"] for r in rows)
│      if as_json:
│ scripts/check_published.py
│ @@ -3850,10 +3850,12 @@
│                      help="kartu su --accept-order: įrašyk papildytą seką į "
│                           "`scripts/known_path_order.json`")
│      ap.add_argument("--run-id", type=int, default=0,
│ -                    help="paleidimo numeris, įrašomas į sekos 

… PRALEISTA 12328 SIMBOLIŲ IŠ 30328 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00646/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

 research/wiki/changelog.md
│ @@ -7,7 +7,7 @@
│  - **Rastas defektas savo paties varte, matuotas gyvai.** 07:27:40 `scripts/known_path_order.json` gavo pastabą „Aprėptis išplėsta **#646**“. Toje pačioje minutėje medyje dirbo kitas vaidmuo: `ps` rodė `agents/run.py kurejas --proposal 70268` (paleistas 07:26:42), modulio failas `14-blizgi-dar-nereiskia-sviesi.json` atsirado 07:27:29, o sekos failas perrašytas 07:27:40. #646 yra `publikavimo-agentas` eilutė (`agents/runs.db`: `status='running'`, `started 07:06:59`, `finished NULL`), kuri tuo metu tik skaitė. **Defektas nepriklauso nuo to, ar pavyko tiksliai įvardyti rašiusįjį** — jis yra tame, kad įrankis įrašė numerį, kurio negalėjo įrodyti. Tai ne kosmetika: ši eilutė yra vienintelė vieta, kuri sako, **kuriame paleidime** buvo išplėsta seka — sutartis su vaiku, kurios perstatymą vartas saugo.
│  - **Priežastis.** `scripts/check_published.py` `current_run_id()` ėmė vienintelę `runs.db` eilutę su `status='running'` ir ją prisiėmė. Docstring'as tą spėjimą pateisino: „jis yra vienintelis įrašas, kuris gali būti šis procesas“. Argumentas klaidingas — bėgiklis agento apvalkalą kelia per *gateway* procesą, o ne per `run.py`, tad `/proc/<pid>/stat` protėvių grandinėje `run.py` nėra (matuota: 2543603 → 799919 gateway → 1303 systemd). Keli vaidmenys dirba viename bendrame medyje, tad „vienintelis `running`“ gali būti bet kuris iš jų. Tai ta pati LL-236 šeima (numeris, kuris atrodo kaip proveniencija, bet nėra), tik šaltinis — bendra būsena, ne kieta konstanta.
│  - **Taisymas (`scripts/check_published.py`).** `current_run_id()` nebespėja: grąžina `None`, o numerį įrašo tik `--run-id`. Naujas `unclaimed_running_runs()` įvardija `running` eilutes, kurių procesas negali prisiimti; `--accept-order` jas parodo žodžiais („Pastaboje nebus paleidimo numerio: `runs.db` rodo 1 veikiančią eilutę (#646 (publikavimo-agentas, nuo 07:06:59)), bet ŠIS procesas jos negali prisiimti“). Taip „nežinau“ lieka teisinga, o informacija nedingsta (LL-37). `--run-id` pagalba pataisyta — ji teigė, kad numeris imamas iš bazės.
│ -- **Duomenų pataisymas.** `scripts/known_path_order.json` pastaba perrašyta: vietoj neteisingo „#646“ — data be numerio, paaiškinimas, kas įrašymo metu tikrai dirbo, ir kodėl senasis numeris buvo neteisingas. Seka (`sequence`, 102 ID) ir `accepted_at` NELIESTI: tvarka tikra, klaidinga buvo tik proveniencija.
│ +- **Duomenų pataisymas.** `scripts/known_path_order.json` pastaba perrašyta: vietoj neteisingo „#646“ — data be numerio ir paaiškinimas, kad numeris buvo įrašytas nespėjus, nes tuo metu medyje dirbo daugiau nei vienas paleidimas. Seka (`sequence`, 102 ID) ir `accepted_at` NELIESTI: tvarka tikra, klaidinga buvo tik proveniencija.
│  - **Zondas išplėstas (`scripts/probe_path_order.py`).** L3d lūkestis pakeistas iš „vienas `running` → jo numeris“ (t. y. iš to, kas buvo defektas) į „→ None (numeris nespėjamas)“, pridėtas antras lūkestis dėl matomumo. **38/38.** **Neigiama kontrolė:** senas modulis (`git show HEAD:scripts/check_published.py`) su ta pačia baze grąžina **646**, naujas — `None`.
│  - **Nauja pamoka LL-271** — „Vienintelis `running` įrašas prisiimtas kaip „šis procesas““. `check_lessons.py` → 271.
│  - **Vartai.** `validate_content --grade 1 --strict` 0/0 · `check_registry` PROBLEMŲ 0 · `check_language --grade 1 --strict` 0/0 · `check_refs` 27/27 · `check_ui` 0/0 · `check_docs_facts` 0/0 · `check_lessons` 271 · `check_agents` rc 0 · `check_art` 10 · `check_audio` 1582/3164 · `check_published --path-order` rc 0 (102 žingsniai) · `check_published --accept-order` rc 0 · `probe_path_order` 38/38.
│ research/wiki/guidelines/pamokos.md
│ @@ -1929,7 +1929,7 @@
│
│  ## LL-271 — Vienintelis `running` įrašas prisiimtas kaip „šis procesas“
│
│ -- **Simptomas:** 2026-11-30, paleidimas #646 (`publikavimo-agentas`), 07:27:40 `scripts/known_path_order.json` gavo pastabą „Aprėptis išplėsta **#646** (2026-11-30): seka aprėpė 101 ID, o `path.json` turi 102…“. Failą tuo metu rašė ne #646: `run.py kurejas --proposal 70268` buvo paleistas 07:26:42, modulio failas `14-blizgi-dar-nereiskia-sviesi.json` atsirado 07:27:29, o #646 yra `publikavimo-agentas` eilutė, kuri visą tą laiką tik skaitė. Numeris buvo **neteisingas**, o `git diff` atrodė kaip tiksli proveniencija — „kas ir kada išplėtė sutartį su vaiku“.
│ +- **Simptomas:** 2026-11-30, paleidimas #646 (`publikavimo-agentas`), 07:27:40 `scripts/known_path_order.json` gavo pastabą „Aprėptis išplėsta **#646** (2026-11-30): seka aprėpė 101 ID, o `path.json` turi 102…“. Toje pačioje minutėje medyje dirbo kitas paleidimas: `ps` rodė `agents/run.py kurejas --proposal 70268` (paleistas 07:26:42), modulio failas `14-blizgi-dar-nereiskia-sviesi.json` atsirado 07:27:29, o sekos failas perrašytas 07:27:40. #646 eilutė `agents/runs.db` buvo `status='running'` (`started 07:06:59`, `finished NULL`) ir tuo metu tik skaitė; `kurejas` eilutės su `status='running'` nebuvo nė vienos. Numeris buvo **neteisingas**, o `git diff` atrodė kaip tiksli proveniencija — „kas ir kada išplėtė sutartį su vaiku“.
│  - **Priežastis:** `scripts/check_published.py` `current_run_id()` ėmė vienintelę `agents/runs.db` eilutę su `status='running'` ir ją **prisiėmė**. Docstring'as tą spėjimą pateisino argumentu „jis yra vienintelis įrašas, kuris gali būti šis procesas“ — ir tas argumentas klaidingas. Bėgiklis agento apvalkalą kelia per *gateway* procesą, o ne per `run.py`, tad `/proc/<pid>/stat` protėvių grandinėje `run.py` NĖRA (matuota: 2543603 → 799919 gateway → 1303 systemd). Įrankis negali atskirti „aš esu tas `running` įrašas“ nuo „kitas vaidmuo tame pačiame bendrame medyje ką tik pradėjo savo darbą“ — o pastarasis yra normali būsena, nes kūrėjų eilė paleidžia vaidmenis vieną po kito tame pačiame kataloge.
│  - **Taisyklė:** kai įrankis rašo provenienciją (kas, kada, kuriame paleidime), jis gali įrašyti tik tai, ką gali **įrodyti**. „Vienintelis kandidatas duomenų bazėje“ nėra įrodymas, kai duomenų bazė yra bendra keliems procesams: tai tas pats LL-236 (kieta konstanta `#592`) šeimos defektas, tik šaltinis nebe kodas, o bendra būsena. Kai įrodymo nėra, rašoma „nežinau“ (data be numerio), o egzistuojantis kandidatas **įvardijamas kaip neprisiimtas**, kad skaitytojas nematytų „numerio nėra“ ten, kur numeris yra. Spėjimas, virstantis faktu `git diff`e, yra blogesnis už tuščią lauką.
│  - **Patikra:** `python3 scripts/probe_path_order.py` → **38/38**, iš jų du nauji: L3d „vienas `running` įrašas → None (numeris nespėjamas)“ ir L3d „neprisiimtos `running` eilutės įvardijamos, o ne nutylimos“. **Neigiama kontrolė:** `git show HEAD:scripts/check_published.py` krauna seną modulį su ta pačia baze → `current_run_id()` = **646**, t. y. senas kodas naują lūkestį kerta, o naujas praeina. `check_published.py --accept-order` gyvai išveda įspėjimą su eilutės numeriu ir vaidmeniu.
│ scripts/known_path_order.json
│ @@ -3,7 +3,7 @@
│    "grades": {
│      "1": {
│        "accepted_at": "2026-11-30T07:27:40+02:00",
│ -      "note": "Aprėptis išplėsta (2026-11-30, paleidimo numeris NEĮRAŠYTAS — žr. žemiau): seka aprėpė 101 ID, o `path.json` turi 102; pridėta 1 ID, kurių tvarka anksčiau nebuvo matuojama (jų perstatymas nebuvo pastebimas). Jau užfiksuotų ID santykinė tvarka nepasikeitė — tai patikrinta prieš įrašant. PASTABA (LL-271): įrašymo metu čia stovėjo „#646“, bet tas numeris buvo NETEISINGAS. 07:27:40 medyje dirbo `run.py kurejas` (paleistas 07:26:42, modulio failas 07:27:29), o #646 yra `publikavimo-agentas` paleidimas, kuris tuo metu tik skaitė. Įrankis numerį ėmė iš vienintelės `runs.db` `status='running'` eilutės ir negalėjo įrodyti, kad tai jis; dabar tokio numerio neberašo.",
│ +      "note": "Aprėptis išplėsta (2026-11-30): seka aprėpė 101 ID, o `path.json` turi 102; pridėta 1 ID, kurių tvarka anksčiau nebuvo matuojama (jų perstatymas nebuvo pastebimas). Jau užfiksuotų ID santykinė tvarka nepasikeitė — tai patikrinta prieš įrašant. PASTABA (LL-271): įrašymo metu čia stovėjo paleidimo numeris, kurio įrankis negalėjo įrodyti — tuo metu tame pačiame medyje dirbo daugiau nei vienas paleidimas, o `runs.db` `status='running'` eilutė buvo kito vaidmens. Numeris pašalintas; jis įrašomas tik tada, kai paduodamas `--run-id`.",
│        "sequence": [
│          "01-garsas-ir-raide",
│          "02-skiemenu-jungimas",
Decision: **ištaisyta** — I fixed a real defect in my own gate that corrupts the provenance of the child's learning-path contract.

## check_published.py output

    Repozitorija: 102 moduliai
    Paskelbta:    101 moduliai
      · grade-01: repo 102, gyvai 101
    NESKELBTA (1): 14-blizgi-dar-nereiskia-sviesi
    SPRENDIMAS: nepublikuota — 1 neskelbta; 4 pasenęs pagrindinis failas;
                2 pasenęs kodas; 20 trūksta garso failo

Repo 102 / paskelbta 101 / neišstumta: HEAD `ca15aac`, `origin/main` lygus, neišstumtų commit'ų 0. Trūkstamas 102-asis modulis (`14-blizgi-dar-nereiskia-sviesi`) yra kito vaidmens (`kurejas`, #645) nebaigtas darbas, atsiradęs medyje 07:20–07:30 **man dirbant** — jo nepublikuoju ir nešalinu, tai ne mano failas.

## 3 HTTP kodai

    content/lt/grade-01/matematika/04-skaiciu-tiese.json          200
    content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json    200
    content/lt/grade-01/pasaulio-pazinimas/41-augalo-dalys.json   200

Gyva svetainė sveika: realiame Chromium atidariau visus 101 paskelbtus modulius — visi atsivėrė be konsolės klaidų (du 503 buvo CDN triktys, pakartojus 200). 404.html taip pat sutvarkyta.

## Rastas ir ištaisytas defektas (LL-271)

07:27:40 `scripts/known_path_order.json` gavo pastabą „Aprėptis išplėsta **#646**“ — bet #646 yra `publikavimo-agentas` eilutė, kuri tuo metu tik skaitė, o toje pačioje minutėje medyje rašė kitas paleidimas. `current_run_id()` ėmė vienintelę `runs.db` `running` eilutę ir ją **prisiėmė**, pateisindamas tai docstringe argumentu „jis yra vienintelis įrašas, kuris gali būti šis procesas“. Argumentas klaidingas: bėgiklis kelia agentą per *gateway*, ne per `run.py` (matuota: `2543603 → 799919 → systemd`), tad įrankis negali atskirti savo paleidimo nuo kito vaidmens toje pačioje darbinėje kopijoje.

Pataisyta:
- `scripts/check_published.py` — `current_run_id()` nebespėja (grąžina `None`); numeris įrašomas tik su `--run-id`. Naujas `unclaimed_running_runs()` įvardija eilutę kaip **neprisiimtą** žodžiais, kad „nežinau“ neatrodytų kaip „nėra“ (LL-37). `--json` neišveda įspėjimo atskirai — JSON lieka validus.
- `scripts/known_path_order.json` — neteisingas numeris pašalintas; `sequence` (102 ID) ir `accepted_at` neliesti, tvarka tikra.
- `scripts/probe_path_order.py` — L3d lūkestis pakeistas iš to, kas *buvo* defektas; **38/38**.
- Neigiama kontrolė: senas modulis su ta pačia baze → `646`; naujas → `None`.
- `research/wiki/guidelines/pamokos.md` LL-271, `research/wiki/changelog.md` įrašas.

## Vartai

`validate_content --grade 1 --strict` 0/0 · `check_registry` 102/453/102/102, našlaičiai 0, PROBLEMŲ 0 · `check_language` 0/0 · `check_refs` 27/27 · `check_ui` 0/0 · `check_docs_facts` 0 klaidų · `check_lessons` **271** · `check_agents` rc 0 · `check_art` 10 · `check_audio` 1582/3164 · `curriculum_backlog --check` 47/0 · `--path-order` rc 0 · `--accept-order` rc 0 · zondai: path_order 38/38, check_published 15/15, publish_sets 63/63, published_history 11/11, lost_grades 12/12, root_pages 14/14.

## Neliesta

`content/**`, `assets/**`, `docs/**`, `AGENTS.md`, modulio ID, `index.json`/`path.json`, garsas. Jokio `git push`.

## Neišmatuota / atvira

- Kito vaidmens nebaigtas 102-asis modulis medyje — jo publikavimą turi atlikti kitas paleidimas, kai jis bus sukomituotas.
- Tiksli rašiusiojo tapatybė 07:27:40: `ps` rodė `run.py kurejas --proposal 70268`, bet `runs.db` tokios `running` eilutės neturėjo (tik `skipped` #649 vėliau). Dėl to changeloge teigiu tik tai, ką įrodo laiko žymos ir `runs.db`; pats defektas nuo tapatybės nepriklauso.
- `.venv` Playwright yra tik šioje mašinoje, CI jo neturi — `check_navigation` visai klasei šiame biudžete nepaleidau.

## klaidos

```
session_id: local-a27793210b1e95ad5de7ee0bdc660cd0f3b2198a7f7f2171f9c80b6a1fb85bf3
```
