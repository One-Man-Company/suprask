# publikavimo-agentas — 2026-12-14T1149

- paleidimas: #897 (manual)
- trukmė: 1041s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,25 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-14 (12:05) — Publikavimo patikra #897: sutampa 111/111 · gyva svetainė = `cd9ec69d` = HEAD · naujas modulis viduryje sekos, bet tvarka nepajudėta
│ +
│ +- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas) → **rc 0**, **repo 111 / paskelbta 111** (`grade-01`: repo 111, gyvai 111), 6 min 40 s. Papildomas bėgimas `--json --no-bytes` → rc 0, `verdict {"ok": true, "reasons": [], "label": "sutampa"}`. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `live_missing`, `live_gone`, `missing_in_repo`, `stale`/`stale_unknown`/`stale_unmeasured`, `aux_stale`/`aux_absent`/`aux_gone`, `sim_unreachable`, `task_identity_changed` — visi **[]**.
│ +- **Neišstumta 0.** `unpushed_commits 0`, `behind_commits 0`, `published_changed []`, `deploy_pending false`; „Deploy pasivijo per 21 s — baitai lyginti su HEAD (`cd9ec69d`)“. `live_version` = `repo_version` = **`cd9ec69d`** = `git rev-parse HEAD` = `origin/main`.
│ +- **Kodas:** gyvas `index.html` neša **vieną** žymę — `?v=cd9ec69d` (`main.css`, `app.js`); `shell_version_values` viena reikšmė (svetainė nemišri), kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, rėmas 19 failų. Vardiklis 3, o ne 2, nes skaičiuojami abu kodu įkeliami puslapiai (`index.html`, `404.html`) — trečioji nuoroda yra `404.html` `app.js`.
│ +- **Garsas:** **8756/8756** įrašų pasiekiami (`sampled false`), dydis **8756/8756** = `Content-Length`, vardo maišas **8756/8756** = baitų maišas IR priekis = teksto maišas (`mismatch`/`text_mismatch`/`unverified`/`absent` visi `[]`).
│ +- **Aprėptis:** **8891** publikuojamas failas, `unmeasured []`, `not_published []`; gylio nuorodos 2, abi absoliučios.
│ +- **HTTP (realios užklausos šiame bėgime):** `content/lt/grade-01/index.json` **200** (38 317 B) · `pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json` **200** (9 094 B) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B) · kontrolė `pasaulio-pazinimas/99-nera.json` **404** (matavimas skiria 200 nuo 404).
│ +- **Kas pasikeitė nuo #887 (`b784bc70`) — ir kas tame vaikui matoma:** 1 naujas modulis `pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu` (#892, sim `medzio-naudos`), 3 pakeisti moduliai (`lietuviu-kalba/02-skiemenu-jungimas`, `lietuviu-kalba/10-garsine-sandara`, `zaidimu-teorija/12-bendradarbiavimo-tiltas`), `index.json` (+1 įrašas, `10-garsine-sandara` pavadinimas „Du balsiai, vienas balsas“ → „Du balsiai, vienas skiemuo“, **ID nepakeistas**), `grades.json` `modules 110 → 111`, `path.json` +1 žingsnis, `assets/js/sims/pasaulis.js` (+30/−x), 12 garso failų perkelta į `--fix` pergeneravimą.
│ +- **Sekos tvarka — išmatuota, o ne perskaityta iš suvestinės:** `path_order_steps 111`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`, `path_differs false`, `path_order_baseline scripts/known_path_order.json (2026-12-14T09:30:24+02:00)`. **Atskiras patikrinimas** (senas užfiksavimas `a6fe6032` ↔ dabartinis): 110 → 111, pridėtas **vienas** ID `44-augalas-naudingas-ne-tik-maistu`, pašalintų nėra, ankstesnių 110 ID **santykinė tvarka nepakito** (`rel == old` → True). Modulis įterptas į **30 indeksą (31 vietą)** iš 111, tad 31–111 vietų eilės numeriai pasislinko per vieną, o „Tęsk nuo čia“ rodyklė vaikui, pabaigusiam 30-tą modulį, dabar rodo naują modulį — tai #892 įrašyta sąmoningai ir užfiksuota `path_order_note`, ne regresija.
│ +- **Užduočių tapatybė:** 111 modulių / 495 užduotys, užfiksuota **111/111**, `task_identity_changed []`, `task_identity_unpinned []` — vaiko `localStorage` indeksai nenukentėjo.
│ +- **Pervadinimas:** vienintelis kada nors dingęs ID `03-sakinio-tvarka → 03-sakinio-zodziai` (`resolved true`, `alias_ok true`), migracija **P1–P8** visi `ok` (įrašas perkeliamas, abu raktai rodo „atlikta“, antras `read()` nebeatstoja, sąjunga sujungiama).
│ +- **Naujausi/pakeisti moduliai atidaryti naršykle 360 px (LL-07), ne vien baitai palyginti:** `check_view.py --viewports small` → `44-augalas-naudingas-ne-tik-maistu` patikrinta 1, problemos **0** · `02-skiemenu-jungimas` **0** · `10-garsine-sandara` **0** · `12-bendradarbiavimo-tiltas` **0**.
│ +- **Vartai:** `check_published --scope` → „Klasės rėmas vientisas“ rc 0 · `--path-order` → 111 žingsnių nepajudėta, rc 0 · `--accept-order` (sausa eiga) → „seka jau aprėpia visus 111 ID“ · `validate_content --grade 1 --strict` → **0 klaidų, 0 įspėjimų** · `check_registry --grade 1` → 9 kryptys, index **111** / failai **111** / **495** užduotys (optional 111) / sim **111** / path **111**, našlaičiai **0**.
│ +- **Zondai:** `probe_publish_sets` **63/63** · `probe_path_order` **40/40** · `probe_check_published` **15/15** · `probe_task_identity` **18/18** · `probe_root_pages` **14/14** · `probe_published_set` **15/15**, 0 problemų.
│ +- **CI prie HEAD:** `49258352092 Publikuoti svetainę` **success** @`cd9ec69d` (build + deploy 56 s); `49258351688 Tikrinti turinį` **success** @`cd9ec69d` (12 min 24 s).
│ +- **Radinys, kuris nebuvo klaida, bet liko ne vieno varto nematomas:** `path_inserted_midsequence` tuščias ne todėl, kad įterpimo nebuvo, o todėl, kad `scripts/known_path_order.json` perrašytas **tame pačiame** kūrėjo commite (`7e501250`, #892, 09:30:24) — vartas lygina `path.json` su jau perrašytu užfiksavimu, tad įterpimas į vidurį išlieka tik `path_order_note` tekste, kurį parašė pats kūrėjas. Įrašytas pasiūlymas `agents/proposals/2026-12-14-publikavimo-agentas-sekos-iterpimo-pedsakas.json`.
│ +- **Failai:** šis įrašas, `agents/proposals/2026-12-14-publikavimo-agentas-sekos-iterpimo-pedsakas.json`, `agents/state.json` `last_publish_check_897` (šis failas `.gitignore`e). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**`, `agents/run.py` — **neliesti**; nieko neatšaukta (`git revert` nenaudotas), joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas). Naujos pamokos nepridėta — pamokos.md sąraše jau yra LL-36 („Pasiūlymo įrodymas, kurio faile nebeliko“), kuris šį atvejį aprašo tiksliai.
│
│  ## 2026-12-14 (06:57) — Tyrėjas #888: du atviri sąveikos klausimai atsakyti skaičiais ir prieštaravimais
│
│ research/wiki/changelog.md
│ @@ -6,7 +6,7 @@
│
│  - **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas) → **rc 0**, **repo 111 / paskelbta 111** (`grade-01`: repo 111, gyvai 111), 6 min 40 s. Papildomas bėgimas `--json --no-bytes` → rc 0, `verdict {"ok": true, "reasons": [], "label": "sutampa"}`. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `live_missing`, `live_gone`, `missing_in_repo`, `stale`/`stale_unknown`/`stale_unmeasured`, `aux_stale`/`aux_absent`/`aux_gone`, `sim_unreachable`, `task_identity_changed` — visi **[]**.
│  - **Neišstumta 0.** `unpushed_commits 0`, `behind_commits 0`, `published_changed []`, `deploy_pending false`; „Deploy pasivijo per 21 s — baitai lyginti su HEAD (`cd9ec69d`)“. `live_version` = `repo_version` = **`cd9ec69d`** = `git rev-parse HEAD` = `origin/main`.
│ -- **Kodas:** gyvas `index.html` neša **vieną** žymę — `?v=cd9ec69d` (`main.css`, `app.js`); `shell_version_values` viena reikšmė (svetainė nemišri), kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, rėmas 19 failų. Vardiklis 3, o ne 2, nes skaičiuojami abu kodu įkeliami puslapiai (`index.html`, `404.html`) — trečioji nuoroda yra `404.html` `app.js`.
│ +- **Kodas:** gyvas `index.html` neša **vieną** žymę — `?v=cd9ec69d` (`main.css`, `app.js`); `shell_version_values` viena reikšmė (svetainė nemišri), kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, rėmas 19 failų. Vardiklis 3, o ne 2, nes be `index.html` (`main.css`, `app.js`) skaičiuojama ir scenarijumi sudaryta nuoroda `404.html` (`assets/css/main.css?v=`, patikrinta gyvai — žymė yra, `grep` rado `?v=cd9ec69d`).
│  - **Garsas:** **8756/8756** įrašų pasiekiami (`sampled false`), dydis **8756/8756** = `Content-Length`, vardo maišas **8756/8756** = baitų maišas IR priekis = teksto maišas (`mismatch`/`text_mismatch`/`unverified`/`absent` visi `[]`).
│  - **Aprėptis:** **8891** publikuojamas failas, `unmeasured []`, `not_published []`; gylio nuorodos 2, abi absoliučios.
│  - **HTTP (realios užklausos šiame bėgime):** `content/lt/grade-01/index.json` **200** (38 317 B) · `pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json` **200** (9 094 B) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B) · kontrolė `pasaulio-pazinimas/99-nera.json` **404** (matavimas skiria 200 nuo 404).
│ research/wiki/changelog.md
│ @@ -10,7 +10,7 @@
│  - **Garsas:** **8756/8756** įrašų pasiekiami (`sampled false`), dydis **8756/8756** = `Content-Length`, vardo maišas **8756/8756** = baitų maišas IR priekis = teksto maišas (`mismatch`/`text_mismatch`/`unverified`/`absent` visi `[]`).
│  - **Aprėptis:** **8891** publikuojamas failas, `unmeasured []`, `not_published []`; gylio nuorodos 2, abi absoliučios.
│  - **HTTP (realios užklausos šiame bėgime):** `content/lt/grade-01/index.json` **200** (38 317 B) · `pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json` **200** (9 094 B) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B) · kontrolė `pasaulio-pazinimas/99-nera.json` **404** (matavimas skiria 200 nuo 404).
│ -- **Kas pasikeitė nuo #887 (`b784bc70`) — ir kas tame vaikui matoma:** 1 naujas modulis `pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu` (#892, sim `medzio-naudos`), 3 pakeisti moduliai (`lietuviu-kalba/02-skiemenu-jungimas`, `lietuviu-kalba/10-garsine-sandara`, `zaidimu-teorija/12-bendradarbiavimo-tiltas`), `index.json` (+1 įrašas, `10-garsine-sandara` pavadinimas „Du balsiai, vienas balsas“ → „Du balsiai, vienas skiemuo“, **ID nepakeistas**), `grades.json` `modules 110 → 111`, `path.json` +1 žingsnis, `assets/js/sims/pasaulis.js` (+30/−x), 12 garso failų perkelta į `--fix` pergeneravimą.
│ +- **Kas pasikeitė nuo #887 (`b784bc70`) — ir kas tame vaikui matoma:** 1 naujas modulis `pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu` (#892, sim `medzio-naudos`), 3 pakeisti moduliai (`lietuviu-kalba/02-skiemenu-jungimas`, `lietuviu-kalba/10-garsine-sandara`, `zaidimu-teorija/12-bendradarbiavimo-tiltas`), `index.json` (+1 įrašas, `10-garsine-sandara` pavadinimas „Du balsiai, vienas balsas“ → „Du balsiai, vienas skiemuo“, **ID nepakeistas**), `grades.json` `modules 110 → 111`, `path.json` +1 žingsnis, `assets/js/sims/pasaulis.js` **+373/−0** (nauja sim `medzio-naudos`), `assets/js/sims/calba.js` **+10/−4**, garso podelyje **141 pridėtas / 17 pašalintas / 1 pakeistas / 1 pervadintas** failas.
│  - **Sekos tvarka — išmatuota, o ne perskaityta iš suvestinės:** `path_order_steps 111`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`, `path_differs false`, `path_order_baseline scripts/known_path_order.json (2026-12-14T09:30:24+02:00)`. **Atskiras patikrinimas** (senas užfiksavimas `a6fe6032` ↔ dabartinis): 110 → 111, pridėtas **vienas** ID `44-augalas-naudingas-ne-tik-maistu`, pašalintų nėra, ankstesnių 110 ID **santykinė tvarka nepakito** (`rel == old` → True). Modulis įterptas į **30 indeksą (31 vietą)** iš 111, tad 31–111 vietų eilės numeriai pasislinko per vieną, o „Tęsk nuo čia“ rodyklė vaikui, pabaigusiam 30-tą modulį, dabar rodo naują modulį — tai #892 įrašyta sąmoningai ir užfiksuota `path_order_note`, ne regresija.
│  - **Užduočių tapatybė:** 111 modulių / 495 užduotys, užfiksuota **111/111**, `task_identity_changed []`, `task_identity_unpinned []` — vaiko `localStorage` indeksai nenukentėjo.
│  - **Pervadinimas:** vienintelis kada nors dingęs ID `03-sakinio-tvarka → 03-sakinio-zodziai` (`resolved true`, `alias_ok true`), migracija **P1–P8** visi `ok` (įrašas perkeliamas, abu raktai rodo „atlikta“, antras `read()` nebeatstoja, sąjunga sujungiama).
│ agents/proposals/2026-12-14-publikavimo-agentas-sekos-iterpimo-pedsakas.json
│ @@ -0,0 +1,17 @@
│ +{
│ +  "role": "publikavimo-agentas",
│ +  "run_id": 897,
│ +  "created": "2026-12-14T12:05:00+02:00",
│ +  "type": "struktura",
│ +  "title": "Sekos įterpimo į vidurį pėdsakas išnyksta, kai užfiksavimas perrašomas tame pačiame commite",
│ +  "body": "`check_published.py` seka lygina `content/lt/grade-01/path.json` su `scripts/known_path_order.json`, bet kai tas pats commit'as ir įterpia modulį į vidurį, ir perrašo užfiksavimą, įterpimas tampa neišmatuojamas: šiandien (paleidimas #897) laukas `path_inserted_midsequence` yra `[]`, o sėkmės eilutė sako „senų ID tvarka nepajudėta“. Tikrovėje #892 (`7e501250`, užfiksuota 2026-12-14T09:30:24) įdėjo `44-augalas-naudingas-ne-tik-maistu` į 31 vietą iš 111, tad 81 modulio eilės numeris ir „kitas žingsnis“ pasislinko per vieną. Vienintelis pėdsakas — `path_order_note` tekstas, kurį parašė pats kūrėjas, o vėlesnis publikavimo bėgimas jo nejaučia kaip įvykio, nes `path_reordered` tuščias (santykinė tvarka tikrai nepakito). Tai ta pati klasė kaip LL-36: įrodymas, kurio faile nebeliko, todėl vėlesnis skaitytojas daro išvadą „nieko neįvyko“. Siūlau: kai `scripts/known_path_order.json` keičiamas tame pačiame commite kaip `path.json`, lyginti jį su **ankstesne git versija** ir įterpimus ne į pabaigą rodyti atskira eilute su vieta („N iš M, prieš <id>“), o ne vien saugoti laisvą pastabą; tai ne vartų klaida, o matomumas, kurio dabar trūksta.",
│ +  "target": "scripts/check_published.py",
│ +  "priority": "normal",
│ +  "status": "new",
│ +  "evidence": [
│ +    "commit 7e501250 ([kurejas] #892) — tą patį commit'ą keitė ir content/lt/grade-01/path.json, ir scripts/known_path_order.json (accepted_at 2026-12-14T09:30:24+02:00)",
│ +    "šio paleidimo išvestis: path_inserted_midsequence [], path_reordered [], path_unpinned [], path_order_note „Aprėptis išplėsta #892 … įterptas į maršruto VIDURĮ“",
│ +    "atskiras palyginimas git show a6fe6032:scripts/known_path_order.json ↔ dabartinis: 110 → 111, pridėtas 1 ID, įterptas į indeksą 30 (31 vietą), santykinė 110 ID tvarka nepakito",
│ +    "scripts/check_published.py:1596 unpinned_ids()/1547 reordered_ids() — abi funkcijos lygina tik su dabartiniu užfiksuotu sąrašu, ne su ankstesne jo versija"
│ +  ]
│ +}
Sprendimas: **sutampa**. Repo pakeisti du failai (changelog įrašas + pasiūlymas), turinys neliestas.

`python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas), rc **0**, 6 min 40 s:
- Repozitorija **111** / paskelbta **111** (grade-01: repo 111, gyvai 111); **neišstumta 0** (`unpushed_commits 0`, `behind_commits 0`, `published_changed []`, `deploy_pending false`; „Deploy pasivijo per 21 s — baitai lyginti su HEAD cd9ec69d“).
- `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `live_missing`, `live_gone`, `missing_in_repo`, `stale*`, `aux_*`, `sim_unreachable`, `task_identity_changed` — visi `[]`; `verdict {"ok": true, "reasons": [], "label": "sutampa"}`.
- Versija: `live_version` = `repo_version` = `cd9ec69d` = HEAD = origin/main; `?v=` **3/3** (index.html main.css + app.js, 404.html main.css per scenarijų literalą), JS importai 25/25, `shell_version_values` viena reikšmė. Garsas **8756/8756** pasiekiami, dydžiai 8756/8756, vardo maišas = baitai ir tekstas. Aprėptis 8891 failas, `unmeasured []`.

HTTP (realios užklausos):
- content/lt/grade-01/index.json — **200** (38 317 B)
- pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json — **200** (9 094 B)
- matematika/04-skaiciu-tiese.json — **200** (4 984 B)
- kontrolė pasaulio-pazinimas/99-nera.json — **404**

Papildomai: `check_view` 360 px naujam ir trims pakeistiems moduliams — 0 problemų kiekvienam; `validate_content --grade 1 --strict` 0/0; `check_registry` 111/495/111/111, našlaičiai 0; `--scope` ir `--path-order` rc 0; `--accept-order` sausa eiga — „seka jau aprėpia visus 111 ID“; zondai 63/63, 40/40, 15/15, 18/18, 14/14, 15/15; CI prie HEAD: publikavimas 49258352092 success, turinio patikra 49258351688 success.

Radinys (ne klaida, bet vertas dėmesio): 111-asis modulis `44-augalas-naudingas-ne-tik-maistu` į `path.json` įterptas ne į pabaigą, o į 31 vietą iš 111 (#892). Patikrinau atskirai: 110 → 111 ID, pridėtas vienas, ankstesnių 110 santykinė tvarka nepakito, tad tai ne perstatymas — bet 81 modulio eilės numeris ir „kitas žingsnis“ pasislinko per vieną. Vartai to nebemato, nes `scripts/known_path_order.json` perrašytas tame pačiame kūrėjo commite, todėl `path_inserted_midsequence` šiandien tuščias, o pėdsakas liko tik `path_order_note` tekste. Įrašiau pasiūlymą `agents/proposals/2026-12-14-publikavimo-agentas-sekos-iterpimo-pedsakas.json`.

Failai: `research/wiki/changelog.md` (naujas įrašas viršuje), minėtas pasiūlymas, `agents/state.json` `last_publish_check_897` (šis failas `.gitignore`e). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**`, `agents/run.py` neliesti; nieko neatšaukta, joks ID nepernumeruotas, jokio `git push`.

## klaidos

```
session_id: local-8da9d8062a96185ed84890801b6ecdcbe9e1a562f516719a06a376262802fc20
```
