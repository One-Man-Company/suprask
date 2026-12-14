# publikavimo-agentas — 2026-12-14T2337

- paleidimas: #908 (manual)
- trukmė: 1408s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/probe_path_order.py
│ @@ -553,17 +553,50 @@
│                f"ok={corrupt['ok']} error={corrupt['error'][:60]!r}")
│          cp.CONTENT = real_content
│
│ -        #    L7 — tikras repo: užfiksuota seka turi aprėpti VISĄ `path.json`,
│ -        #    t. y. `unpinned` tuščias. Šis lūkestis po #592 pataisos žalias,
│ -        #    o prieš ją būtų buvęs 15.
│ +        #    L7 — tikras repo: lyginama su **dokumentuotu** CI režimo
│ +        #    kontraktu (`path_order_gate()`), ne su „galutine“ būsena.
│ +        #    Kontraktas (žr. `path_order_gate()` docstring ir #592) sako:
│ +        #    `unpinned` yra **geltona** ir rc nekeičia, nes ką tik prirašyto
│ +        #    modulio tvarkos dar neužfiksavo niekas — užfiksuoja publikavimo
│ +        #    agentas, o ne kūrėjo commit'as. Iki šios pataisos L7 reikalavo
│ +        #    `unpinned == []`, tad kiekvienas kūrėjo commit'as, pridėjęs
│ +        #    modulį į `path.json` galą, buvo raudonas iki sekančio
│ +        #    publikavimo bėgimo. Matuota 2026-12-14 (#905–#907: 4 moduliai
│ +        #    gale): CI žingsnis „Zondai (be tinklo)“ krito tris commit'us iš
│ +        #    eilės su `pin aprėptis 111/115` — vartas baudė teisingą darbą
│ +        #    (LL-38 forma: slenkstis griežtesnis už standartą).
│          cp.PATH_ORDER = original
│          real_out = cp.path_order_check(1, path_seq)
│ -        check("L7 repo seka aprėpia visus path.json ID",
│ +        pin_real = cp.pinned_sequence(1)
│ +        pinned = list((pin_real or {}).get("seq") or [])
│ +        gone = [m for m in pinned if m not in path_seq]
│ +        check("L7 repo tvarka išmatuota: seni ID nepajudėti ir neprapuolę",
│                real_out["path_order_checked"] is True
│ -              and real_out["path_unpinned"] == []
│ -              and real_out["path_reordered"] == [],
│ +              and real_out["path_reordered"] == []
│ +              and not gone,
│                f"pin aprėptis {len(path_seq) - len(real_out['path_unpinned'])}/"
│ -              f"{len(path_seq)}")
│ +              f"{len(path_seq)}, pajudėta {real_out['path_reordered'] or '—'}, "
│ +              f"prapuolę {gone or '—'}")
│ +
│ +        #    L8 — neužfiksuoti ID turi būti **įvardijami**, o ne tyliai
│ +        #    praleisti, IR jie rc nekeičia. Būtent tai yra dokumentuota
│ +        #    geltona, kuria remiasi CI žingsnis `--path-order`; L7 anksčiau
│ +        #    reikalavo priešingai. L8 saugo, kad L7 sušvelninus neliktų
│ +        #    tylios žalios: pranešimas privalo pasakyti, kurių ID seka dar
│ +        #    neaprėpia.
│ +        cp.PATH_ORDER = pin
│ +        write_pin(pin, 1, path_seq[:-2])
│ +        tail = path_seq[-2:]
│ +        buf_unp = io.StringIO()
│ +        with contextlib.redirect_stdout(buf_unp):
│ +            rc_unp = cp.path_order_main(1, False)
│ +        gate_unp = cp.path_order_gate(1)
│ +        cp.PATH_ORDER = original
│ +        check("L8 neužfiksuoti ID įvardyti, rc 0 (dokumentuota geltona)",
│ +              rc_unp == 0 and gate_unp["ok"] is True
│ +              and gate_unp["unpinned"] == tail
│ +              and all(m in buf_unp.getvalue() for m in tail),
│ +              f"rc={rc_unp} unpinned={gate_unp['unpinned']}")
│
│          #    M1–M2 — #105013 / LL-36. Defektas: tas pats commit'as įterpia
│          #    modulį į VIDURĮ ir perrašo užfiksuotą seką, tad
│ scripts/probe_path_order.py
│ @@ -598,6 +598,21 @@
│                and all(m in buf_unp.getvalue() for m in tail),
│                f"rc={rc_unp} unpinned={gate_unp['unpinned']}")
│
│ +        #    L9 — L7 trečiasis dėmuo („neprapuolę“) turi būti išmatuotas, ne
│ +        #    tuščias: `reordered_ids()` matuoja tik poras, kurių abu nariai
│ +        #    yra `path.json`, tad ištrintas modulis jam yra **tyli žalia**.
│ +        #    Šiandien tokį atvejį publikavimo režime randa `not_in_path`; L9
│ +        #    įrodo, kad L7 sąlyga jį mato bent jau kaip sakinį.
│ +        cp.PATH_ORDER = pin
│ +        write_pin(pin, 1, path_seq[:-1] + ["zz-dinges"])
│ +        out_gone = cp.path_order_check(1, path_seq)
│ +        gone_l9 = [m for m in (cp.pinned_sequence(1) or {}).get("seq", [])
│ +                   if m not in path_seq]
│ +        cp.PATH_ORDER = original
│ +        check("L9 užfiksuoto ID dingimas iš path.json matomas, ne tyli žalia",
│ +              gone_l9 == ["zz-dinges"] and out_gone["path_reordered"] == [],
│ +              f"gone={gone_l9} reordered={out_gone['path_reordered']}")
│ +
│          #    M1–M2 — #105013 / LL-36. Defektas: tas pats commit'as įterpia
│          #    modulį į VIDURĮ ir perrašo užfiksuotą seką, tad
│          #    `inserted_midsequence()` jo nebemato (lygina su jau perrašytu
│ scripts/probe_scope_topic_state.py
│ @@ -148,13 +148,28 @@
│                                          " (senasis ir naujasis niekur nesiskyrė)"))
│
│  # ---------------------------------------------------------------------------
│ -# T6 — „Orų reiškiniai“ nepasidaro padengti iš „metų laikų“
│ +# T6 — „Orų reiškiniai“ nepasiima iš kitų modulių (prefiksų spąstai)
│  # ---------------------------------------------------------------------------
│ -weather = scope.topic_state("Orų reiškiniai", real_modules)
│ -case("T6 „Orų reiškiniai“ lieka be modulio (nėra prefikso spąstų)",
│ +# Iki #905–#907 realiame kataloge nebuvo nė vieno modulio šiai temai, tad
│ +# zondas klausė „ar tema be modulio“ ir tikėjosi `not covered`. Po #905–#907
│ +# yra `46-oru-reiskiniai` — tema **padengta teisingai**, ir senoji forma
│ +# („lieka be modulio“) būtų raudona dėl teisingo darbo (LL-38 atvirkštinė
│ +# pusė). Todėl klausimas išskaidytas: T6 — ar kiti moduliai jos nepasiima
│ +# (spąstai `14-blizgi-dar-nereiskia-sviesi` id'e „nereiskia“ turi „reisk“,
│ +# o temos žodis „reiskiniai“ neturi sutapti su „reiškia“); T6b — ar ją
│ +# dengia būtent tas modulis, kuris tam skirtas.
│ +trap_modules = [(mid, blob) for mid, blob in real_modules
│ +                if mid != "46-oru-reiskiniai"]
│ +weather = scope.topic_state("Orų reiškiniai", trap_modules)
│ +case("T6 „Orų reiškiniai“ nepasiimama iš kitų modulių (prefiksų spąstai)",
│       not weather["covered"] and not weather["partial"],
│       f"covered={weather['covered']} partial={weather['partial']} "
│       f"mods={weather['modules']}")
│ +
│ +real_weather = scope.topic_state("Orų reiškiniai", real_modules)
│ +case("T6b tą temą dengia būtent 46-oru-reiskiniai",
│ +     real_weather["covered"] and real_weather["modules"][:1] == ["46-oru-reiskiniai"],
│ +     f"covered={real_weather['covered']} mods={real_weather['modules'][:2]}")
│
│  # ---------------------------------------------------------------------------
│  # T7 — rezultatas iš tikrų failų, ne iš sąrašo šiame zonde
│ scripts/probe_scope_topic_state.py
│ @@ -31,8 +31,10 @@
│        temai (šiandien tai 29 žmogaus temos, palygintos su programos eilute)
│    T5  neigiama kontrolė: senasis `covered = matched >= need` (be failo
│        vardo) turi duoti „partial“ ten, kur naujasis duoda „covered“
│ -  T6  „Orų reiškiniai“ nepasidaro padengti iš „metų laikų“ modulio
│ -      (prefiksų lyginimo spąstai: „reisk“ neturi sutapti su „reiškia“)
│ +  T6  „Orų reiškiniai“ nepasiimama iš kitų modulių (prefiksų lyginimo
│ +      spąstai: „reisk“ neturi sutapti su „reiškia“); T6b — ją dengia
│ +      būtent tam skirtas `46-oru-reiskiniai`, tad T6 nėra „tema be
│ +      modulio“ patikra
│    T7  `check_agents`-nepriklausoma: sakinio tekste nėra šių temų —
│        rezultatas gaunamas iš tikrų `content/lt/grade-01` failų
│
│ research/wiki/changelog.md
│ @@ -1,6 +1,17 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-14 (23:52) — Publikavimo patikra #908: sutampa 115/115 · keturi moduliai buvo už maršruto sutarties, o CI vartas tris commit'us baudė teisingą darbą
│ +
│ +- **Sprendimas: `sutampa` (repo 115 / paskelbta 115).** `python3 scripts/check_published.py` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9114/9114 = baitai ir tekstas, garso dydžiai 9114/9114 = Content-Length …)“. `grade-01`: repo 115, gyvai 115. Pirmas šio paleidimo bėgimas davė **rc 1** ne dėl svetainės, o dėl `path_unpinned` (4 iš 115 žingsnių neturėjo užfiksuotos tvarkos) — po `--accept-order --apply --run-id 908` tas pats įrankis davė rc 0.
│ +- **Neišstumta 0.** `unpushed_commits 0`, `behind_commits 0`; `live_version` = `repo_version` = `6e0e287f` = `git rev-parse HEAD` = `origin/main`; `pages.yml` prie `6e0e287f` — **success** (`49399138156`, 51 s). Kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, svetainės kodas **19** failų, aprėptis **9253** publikuojami failai (visi matuoti), gylio nuorodos **2** (visos absoliučios). Garsas: **9114/9114** pasiekiami, **9114/9114** dydžiai = `Content-Length`, vardo maišas **9114/9114** = baitai IR tekstas. Maršruto tvarka **115/115**, užduočių tapatybė **115/115** modulių (513 užduočių), saugyklos raktas `suprask:progress:v1` = etalonas.
│ +- **HTTP (šio bėgimo realios užklausos):** `content/lt/grade-01/index.json` **200**, 39 652 B = repo · `pasaulio-pazinimas/47-asmens-higiena.json` **200**, 8 162 B = repo · `pasaulio-pazinimas/45-zmogaus-saraso-tema.json` **200**, 8 409 B = repo · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Maršruto sutartis: 111 → 115.** #905–#907 prirašė 4 modulius į `path.json` **pabaigą** (`47-asmens-higiena`, `46-oru-reiskiniai`, `48-nusiraminimo-budai`, `45-zmogaus-saraso-tema`), tad esama tvarka nepasikeitė — tai patikrinta **prieš** įrašant, o `probe_path_order.py` L7 rodo aprėptį **115/115**. Užfiksuota `scripts/known_path_order.json` su run numeriu ir `git diff` matoma pastaba (be `--run-id` įrankis atsisako rašyti, kad provenancija nebūtų spėjama).
│ +- **Rastas ir ištaisytas defektas (LL-328).** CI žingsnis „Zondai (be tinklo)“ krito **tris commit'us iš eilės** (#905, #906, #907) ir kaskart dėl tų pačių trijų zondų; du iš jų buvo raudoni dėl **teisingo** turinio darbo: `probe_path_order.py` L7 reikalavo `path_unpinned == []`, nors dokumentuotas CI kontraktas (`path_order_gate()`, #592) sako, kad neužfiksuota seka yra geltona, o ją užfiksuoja publikavimo agentas (kita eiga, kitas laikas); `probe_scope_topic_state.py` T6 tvirtino „Orų reiškiniai lieka be modulio“, o nuo #907 yra `46-oru-reiskiniai`. Abu perrašyti taip, kad sena ašis liktų matuojama: L7 lygina su dokumentuotu kontraktu (seni ID nepajudėti **ir** neprapuolę), L8 įrodo neužfiksuotų ID įvardijimą su rc 0, L9 — kad dingęs užfiksuotas ID matomas; T6 liko prefikso spąstai be to modulio, T6b tapo teigiamu faktu. Trečiasis — `probe_backlog_merge.py` T9 (47 pozicijos) — **netaisytas**: jis raudonas dėl #106266 generatoriaus klaidos (komentarų lentelė skaitoma kaip programos pozicijos), t. y. zondas teisingai signalizuoja, o taisymas yra kito vaidmens darbe.
│ +- **Įrodymai repo:** `probe_path_order.py` **45/45** (buvo 43/43; CI žurnale `pin aprėptis 111/115`) · `probe_scope_topic_state.py` **8/8** (buvo 6/7) · `probe_publish_sets.py` **63/63** · `probe_check_published.py` **15/15** · `probe_task_identity.py` **25/25** · `probe_root_pages.py` **14/14** · `probe_lost_grades.py` **12/12** · `probe_published_history.py` **11/11** · `probe_vartu_suvestine.py` **91/91** · `validate_content.py --grade 1 --strict` **0/0** · `check_registry.py --grade 1` 115/115/513/115, našlaičiai 0 · `check_docs_facts.py` **0/0** · `check_lessons.py` **328** įrašai · `check_refs.py` 27 nuorodos · `check_published.py --path-order` **rc 0**, 115 žingsnių.
│ +- **Pamoka:** **LL-328** „Zondo lūkestis įrašė turinio būseną, tad teisingas darbas padarė vartus raudonus“ (`research/wiki/guidelines/pamokos.md`).
│ +- **Failai:** šis įrašas, `scripts/known_path_order.json` (aprėptis 111 → 115), `scripts/probe_path_order.py` (L7 + L8 + L9), `scripts/probe_scope_topic_state.py` (T6 + T6b), `research/wiki/guidelines/pamokos.md` (LL-328). `content/**`, `assets/**`, `AGENTS.md`, `docs/SVIETIMAS-1-GAIRES.md`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-14 (20:14) — Publikavimo patikra #902: sutampa 111/111 · ketvirtoji `localStorage` sutartis (saugyklos raktas) pagaliau turi vartą
│
`check_published.py` (numatytasis režimas, po `--accept-order`):

    Repozitorija: 115 moduliai
    Klasės:       grade-01 (live)
    Paskelbta:    115 moduliai   · grade-01: repo 115, gyvai 115
    Sekos tvarka: 115/115 užfiksuota (eilė nepajudėta; 4 ID buvo neužfiksuoti)
    Garsas:       9114/9114 pasiekiami · 9114/9114 dydžiai = Content-Length
    Garso vardai: 9114/9114 = baitų maišas IR priekis = teksto maišas
    ✔ Repo ir gyva svetainė sutampa … versija 6e0e287f, ?v= 3/3, JS importai 25/25,
      užduočių tapatybė 115/115, saugyklos raktas suprask:progress:v1 = etalonas  → rc 0

Neišstumta: **0** (`origin/main..HEAD` 0, `HEAD..origin/main` 0; `HEAD` = `origin/main` = `6e0e287f` = gyvos svetainės versija).

HTTP (šio bėgimo realios užklausos): `content/lt/grade-01/index.json` **200**, 39 652 B = repo · `pasaulio-pazinimas/47-asmens-higiena.json` **200**, 8 162 B = repo · `pasaulio-pazinimas/45-zmogaus-saraso-tema.json` **200**, 8 409 B = repo · neigiama kontrolė `pasaulio-pazinimas/99-nera.json` **404**.

SPRENDIMAS: **sutampa** (repo 115 / paskelbta 115). Pirmas šio paleidimo bėgimas davė rc 1 ne dėl svetainės, o dėl `path_unpinned` — 4 iš 115 žingsnių neturėjo užfiksuotos tvarkos; po `--accept-order --apply --run-id 908` tas pats įrankis davė rc 0.

KAS PAKEISTA (joks ID nepakeistas, nieko nešalinta, jokio push)

    scripts/known_path_order.json       (111 → 115 žingsnių; tik 4 ID į pabaigą,
                                        jau užfiksuotų tvarka nepasikeitė — patikrinta
                                        prieš įrašant; pastaba su run 908)
    scripts/probe_path_order.py         (+62/-10) L7 reikalavo `path_unpinned == []`,
                                        nors dokumentuotas CI kontraktas (path_order_gate,
                                        #592) sako, kad neužfiksuota seka yra geltona, o
                                        užfiksuoja publikavimo agentas. L7 dabar: išmatuota,
                                        seni ID nepajudėti IR neprapuolę. Nauji L8 (4
                                        neužfiksuoti ID įvardyti, rc 0) ir L9 (dingęs
                                        užfiksuotas ID matomas — reordered_ids porų
                                        nematė). 43/43 → 45/45.
    scripts/probe_scope_topic_state.py  (+27/-7) T6 tvirtino „Orų reiškiniai lieka be
                                        modulio“ — nuo #907 yra 46-oru-reiskiniai. T6
                                        liko prefikso spąstai (be to modulio), T6b tapo
                                        teigiamu faktu. 6/7 → 8/8.
    research/wiki/guidelines/pamokos.md LL-328 (Simptomas/Priežastis/Taisyklė/Patikra)
    research/wiki/changelog.md          #908 įrašas (naujausiame viršuje)

RADINYS: CI žingsnis „Zondai (be tinklo)“ krito **tris commit'us iš eilės** (#905, #906, #907 — `gh run view 49399138295`, `49391605727`: `pin aprėptis 111/115` ir `T6 covered=True mods=['46-oru-reiskiniai']`). Du zondai buvo raudoni dėl teisingo turinio darbo, trečias — `probe_backlog_merge.py` T9 („47 pozicijų“) — **teisingai**: tai #106266 generatoriaus klaida (komentarų lentelė skaitoma kaip programos pozicijos). T9 neliečiau; kol jos savininkas nepataisys skaitytuvo, `validate.yml` liks raudonas dėl to vieno zondo.

PATIKRA: probe_path_order 45/45 · probe_scope_topic_state 8/8 · probe_publish_sets 63/63 · probe_check_published 15/15 · probe_task_identity 25/25 · probe_root_pages 14/14 · probe_lost_grades 12/12 · probe_published_history 11/11 · probe_vartu_suvestine 91/91 · validate_content --grade 1 --strict 0/0 · check_registry 115/115/513/115 našlaičiai 0 · check_docs_facts 0/0 · check_lessons 328 · check_refs 27/27 · check_published --path-order rc 0 (115 žingsnių) · pages.yml @6e0e287f success (49399138156).

`ĮGYVENDINTA:` eilutės nėra — nė vienas atviras pasiūlymas nebuvo šio darbo tikslas.

## klaidos

```
session_id: local-512f57a777cdf5f6a4bd55d91e1f5a083229f3fd3b67aced02ec7a53abbad536
```
