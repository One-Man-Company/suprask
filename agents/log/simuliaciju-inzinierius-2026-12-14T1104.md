# simuliaciju-inzinierius — 2026-12-14T1104

- paleidimas: #896 (manual)
- trukmė: 2707s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/sim_audit.py
│ @@ -0,0 +1,52 @@
│ +import json, glob, os, re, collections
│ +
│ +ROOT = "/home/zoltanas/workspace/suprask"
│ +rows = []
│ +for f in glob.glob(os.path.join(ROOT, "content/lt/grade-01/*/*.json")):
│ +    if f.endswith("index.json") or f.endswith("path.json"):
│ +        continue
│ +    d = json.load(open(f))
│ +    sim = d.get("sim")
│ +    comp = sim.get("component") if isinstance(sim, dict) else sim
│ +    rows.append((d.get("id"), sim, comp))
│ +
│ +srcs = {os.path.basename(f): open(f).read() for f in glob.glob(os.path.join(ROOT, "assets/js/sims/*.js"))}
│ +
│ +def block_for(src, name):
│ +    m = re.search(r"(?:const|function)\s+" + re.escape(name) + r"\s*[=({]", src)
│ +    if not m:
│ +        return None
│ +    i = src.index("{", m.end() - 1)
│ +    depth = 0
│ +    for j in range(i, len(src)):
│ +        if src[j] == "{":
│ +            depth += 1
│ +        elif src[j] == "}":
│ +            depth -= 1
│ +            if depth == 0:
│ +                return src[i:j + 1]
│ +    return None
│ +
│ +missing = []
│ +per_comp = {}
│ +for fn, src in srcs.items():
│ +    for comp, var in re.findall(r'^\s*"([a-z0-9\-]+)":\s*([A-Za-z_$][\w$]*),?\s*$', src, re.M):
│ +        per_comp[comp] = (fn, var, src)
│ +
│ +print("SIMS raktai:", len(per_comp))
│ +no_progress = []
│ +for mid, sim, comp in rows:
│ +    if not comp:
│ +        print("BE SIM:", mid); continue
│ +    if comp not in per_comp:
│ +        print("NERA REGISTRE:", mid, comp); continue
│ +    fn, var, src = per_comp[comp]
│ +    body = block_for(src, var)
│ +    if body is None:
│ +        print("NERASTAS KUNAS:", comp, var, fn); continue
│ +    if "api.progress" not in body:
│ +        no_progress.append((mid, comp, fn, var, len(body)))
│ +
│ +print("\nKomponentai be api.progress:", len(no_progress))
│ +for x in no_progress:
│ +    print("  ", x[0], "|", x[1], "|", x[2], x[3], "body chars", x[4])
│ profiles/deepseek41flash/cache/scratch/probe_medis.py
│ @@ -0,0 +1,46 @@
│ +import os, pathlib, json
│ +from playwright.sync_api import sync_playwright
│ +
│ +BASE = "http://127.0.0.1:8911/"
│ +ROUTE = "#/modulis/1/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu"
│ +chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
│ +
│ +def state(page):
│ +    return page.evaluate("""() => ({
│ +      readout: (document.querySelector('#sim-readout')||{}).textContent || '',
│ +      note: (document.querySelector('#sim-note')||{}).textContent || '',
│ +      scene: (document.querySelector('#mn-scene')||{getAttribute:()=>null}).getAttribute
│ +             ? document.querySelector('#mn-scene').getAttribute('aria-label') : null,
│ +      table: (document.querySelector('#mn-table')||{}).textContent || '',
│ +      pressed: [...document.querySelectorAll('#mn-benefits button')].map(b=>b.dataset.benefit+':'+b.getAttribute('aria-pressed')),
│ +      blocked: [...document.querySelectorAll('#mn-benefits button')].map(b=>b.dataset.benefit+':'+b.getAttribute('aria-disabled')),
│ +    })""")
│ +
│ +with sync_playwright() as p:
│ +    b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
│ +    ctx = b.new_context(viewport={"width": 360, "height": 740}, device_scale_factor=1)
│ +    ctx.add_init_script("window.__prog=[]; const L=window.localStorage; try{L.clear()}catch(e){}")
│ +    page = ctx.new_page()
│ +    errs = []
│ +    page.on("pageerror", lambda e: errs.append(str(e)[:200]))
│ +    page.on("console", lambda m: errs.append("console:" + m.text[:200]) if m.type == "error" else None)
│ +    page.goto(BASE + ROUTE, wait_until="domcontentloaded", timeout=20000)
│ +    page.wait_for_selector("#mn-benefits button", timeout=10000)
│ +    page.wait_for_timeout(300)
│ +    print("START", json.dumps(state(page), ensure_ascii=False, indent=1))
│ +
│ +    def click(sel):
│ +        page.click(sel)
│ +        page.wait_for_timeout(250)
│ +        print("--", sel)
│ +        print(json.dumps(state(page), ensure_ascii=False, indent=1))
│ +
│ +    click('#mn-benefits button[data-benefit="giles"]')
│ +    click("#mn-year")
│ +    click('#mn-benefits button[data-benefit="seselis"]')
│ +    click('#mn-benefits button[data-benefit="kamienas"]')
│ +    click('#mn-guess button[data-guess="gone"]')
│ +    click("#mn-year")
│ +    print("progress calls:", page.evaluate("""() => { const el=document.querySelector('#sim-progress, [data-sim-progress]'); return el?el.textContent:'(nėra)'; }"""))
│ +    print("errors:", errs)
│ +    b.close()
│ profiles/deepseek41flash/cache/scratch/probe_medis2.py
│ @@ -0,0 +1,44 @@
│ +import os, pathlib, json
│ +from playwright.sync_api import sync_playwright
│ +
│ +BASE = "http://127.0.0.1:8911/"
│ +ROUTE = "#/modulis/1/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu"
│ +chrome = os.environ.get("CHROME_BIN") or str(pathlib.Path.home() / ".local/bin/google-chrome")
│ +
│ +def state(page):
│ +    return page.evaluate("""() => ({
│ +      readout: (document.querySelector('#sim-readout')||{}).textContent || '',
│ +      note: (document.querySelector('#sim-note')||{}).textContent || '',
│ +      scene: (document.querySelector('#mn-scene')||{getAttribute:()=>null}).getAttribute ? document.querySelector('#mn-scene').getAttribute('aria-label') : null,
│ +      table: (document.querySelector('#mn-table')||{}).textContent || '',
│ +      blocked: [...document.querySelectorAll('#mn-benefits button')].map(b=>b.dataset.benefit+':'+b.getAttribute('aria-disabled')),
│ +      progress: (() => { try { return JSON.stringify(Object.keys(JSON.parse(localStorage.getItem('suprask:progress')||'{}'))) } catch(e) { return 'err' } })(),
│ +    })""")
│ +
│ +def click_js(page, sel):
│ +    page.evaluate("""(sel) => { const el=document.querySelector(sel); if(!el) return 'no-el'; el.dispatchEvent(new MouseEvent('click',{bubbles:true})); return 'ok'; }""", sel)
│ +    page.wait_for_timeout(200)
│ +
│ +with sync_playwright() as p:
│ +    b = p.chromium.

… PRALEISTA 21874 SIMBOLIŲ IŠ 39874 (įrankių išklotinės) — visa ataskaita: agents/work/simuliaciju-inzinierius/00896/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

ki/guidelines/pamokos.md
│ @@ -2288,7 +2288,7 @@
│
│  ## LL-322 — Vienas veiksmas panaikina visas įrašytas eilutes, o suvestinė lieka seno rezultato
│
│ -- **Simptomas:** 2026-12-14 (#896) simuliacijoje `medzio-naudos` (modulis `44-augalas-naudingas-ne-tik-maistu`, `assets/js/sims/pasaulis.js`) vaikas ima giles, spaudžia „Po metų“, atsisėda šešėlyje, vėl spaudžia „Po metų“, tada nupjauna kamieną, spėja ir gauna žymą „atlikta“. Scena rodo kelmą ir dvi lentas — be šešėlio, be gilių (`aria-label`: „Ąžuolas nupjautas, liko kelmas, šalia dvi lentos“), o lentelė „Kas liko po metų“ greta jo vis dar rašo „Gilės: paėmei. Po metų: vėl yra.“ ir „Šešėlis: lieka vietoje. Po metų: tebėra.“ Būtent toje būsenoje įrašoma pažanga (`simDone` → `true`), o baigiamasis sakinys skelbė „Trys naudos, vienas šaltinis: stovintis ąžuolas“ — apie medį, kuris ekrane jau nupjautas. Modulio mokytojo blokas teigia priešingai: „Modelis rodo priešingai: nupjovus kamieną vienu metu dingo ir lapai, ir šešėlis.“ Visi vartai buvo žali: `validate_content.py` 0 klaidų, `check_ui.py` 0, `check_view.py --walk 6` per visus 111 modulių 607 būsenos / 0 problemų, `check_audio.py` „Garsas pilnas“.
│ +- **Simptomas:** 2026-12-14 (#896) simuliacijoje `medzio-naudos` (modulis `44-augalas-naudingas-ne-tik-maistu`, `assets/js/sims/pasaulis.js`) vaikas ima giles, spaudžia „Po metų“, atsisėda šešėlyje, vėl spaudžia „Po metų“, tada nupjauna kamieną, spėja ir gauna žymą „atlikta“. Scena rodo kelmą ir dvi lentas — be šešėlio, be gilių (`aria-label`: „Ąžuolas nupjautas, liko kelmas, šalia dvi lentos“), o lentelė „Kas liko po metų“ greta jo vis dar rašo „Gilės: paėmei. Po metų: vėl yra.“ ir „Šešėlis: lieka vietoje. Po metų: tebėra.“ Būtent toje būsenoje įrašoma pažanga (`simDone` → `true`), o baigiamasis sakinys skelbė „Trys naudos, vienas šaltinis: stovintis ąžuolas“ — apie medį, kuris ekrane jau nupjautas. Modulio mokytojo blokas teigia priešingai: „Modelis rodo priešingai: nupjovus kamieną vienu metu dingo ir lapai, ir šešėlis.“ Visi vartai buvo žali: `validate_content.py` 0 klaidų, `check_ui.py` 0, `check_view.py --viewports small --walk 6` per visus 111 modulių: 607 būsenos, 0 problemų, `check_audio.py` „Garsas pilnas“.
│  - **Priežastis:** eilutės buvo saugomos kaip **įvykio žurnalas** (`year[id]`), o rodomos kaip **dabarties suvestinė**. Kiekvienas įrašas buvo teisingas savo metu, bet negrįžtamas veiksmas — kirtimas — panaikino jų prielaidą (medį), ir niekas eilučių neperskaičiavo. Tai ne LL-17 (ten užbaigimo sąlyga tikrinama iš praeities) ir ne LL-25 (ten vienas žodis prieštarauja paveikslui): čia prieštarauja *suvestinė*, sąmoningai rodoma kaip atsakymas į klausimą „kas liko“. `--walk` to nematė, nes jis matuoja išplanavimą, konsolės klaidas ir ar `#sim-readout` netuščias, o ne ar lentelė sutaria su `aria-label`.
│  - **Taisyklė:** (1) Jei modelis turi negrįžtamą veiksmą, kuris panaikina anksčiau išmatuotus davinius, suvestinė perskaičiuojama iš **dabarties** būsenos, o ne iš įvykių žurnalo. (2) Įrašo, kurio prielaidos nebeliko, tekstas keičiamas nauju likimu („nebėra“), o ne paliekamas senasis („vėl yra“). (3) Negrįžtamo veiksmo negalima leisti anksčiau, negu surinkti jo palyginimui reikalingi daviniai: kitaip vaikas įžengia į aklavietę, kurioje visi valdikliai užrakinti, o bandymą užbaigti neįmanoma (LL-04 atvirkštinė pusė). (4) Baigiamasis sakinys formuluojamas iš tos pačios dabarties — „stovintis ąžuolas“ net kaip taisyklė rodo daiktą, kurio ekrane nebėra; teisinga forma — „turėjo vieną šaltinį“.
│  - **Patikra:** playwright zondas 360 px, seka giles → „Po metų“ → šešėlis → „Po metų“ → kamienas → spėjimas → „Po metų“; po kiekvieno žingsnio imami `#mn-scene[aria-label]`, `#mn-table.textContent`, `#sim-readout` ir `localStorage['suprask:progress:v1'].modules['44-augalas-naudingas-ne-tik-maistu'].simDone`. Prieš taisymą toje pačioje būsenoje matuota: scena „nupjautas, liko kelmas“, lentelė „Po metų: vėl yra“ + „tebėra“, o galiausiai readout „Trys naudos, vienas šaltinis: stovintis ąžuolas.“ Po taisymo: lentelė „nebėra“ ×2 + „medžio nebėra“, readout „Nupjovus kamieną dingo ir gilės, ir šešėlis.“, `simDone` = `True` tik po paskutinio žingsnio (anksčiau `None`); kelias „kamienas pirmu paspaudimu“ atsako „Pirma paimk giles ir šešėlį. Tada pjauk kamieną.“, pažangos neįrašo ir fokusą nukelia į „giles“ (`document.activeElement.dataset.benefit`). 360 px: `overflow 0`, `svg text=0`, mažiausias sim teksto dydis ≥ 14 px.
│ agents/proposals/2026-12-14-simuliaciju-inzinierius-metodai-medzio-naudos.json
│ @@ -0,0 +1,18 @@
│ +{
│ +  "role": "simuliaciju-inzinierius",
│ +  "run_id": 896,
│ +  "created": "2026-12-14T11:48:00+02:00",
│ +  "type": "atitiktis",
│ +  "title": "metodai.md cituoja senus `medzio-naudos` sakinius: metodas aprašo būseną, kurios modelis jau nebeturi",
│ +  "body": "`research/wiki/grades/01/metodai.md` (2289–2290, 2306 eil.) cituoja `44-augalas-naudingas-ne-tik-maistu` `sim.config.sentences` reikšmes, kurios po šio paleidimo pakeistos, nes skelbė netiesą: baigiamasis readout buvo „Trys naudos, vienas šaltinis: stovintis ąžuolas.“, o note „Kiekviena nauda baigėsi savaip.“ — nors kirtimas jau įvykęs ir scenoje kelmas. Dabar `done` = „Nupjovus kamieną dingo ir gilės, ir šešėlis.“, `doneNote` = „Visos trys naudos turėjo vieną šaltinį: stovintį ąžuolą.“, pridėti `rowGilesCut` / `rowSeselisCut` ir `beforeCut`. Metodo lentelėje taip pat nėra dviejų naujų būsenų: (a) lentelės eilutės po kirtimo („Po metų: nebėra“ ×2), (b) bandymas pjauti pirmu paspaudimu (readout „Pirma paimk giles ir šešėlį. Tada pjauk kamieną.“, fokusas į „giles“). Dokumentą prižiūri metodininkas, o simuliacijos inžinieriui `research/wiki/` failai draudžiami, todėl pateikiu kaip pasiūlymą, o ne kaip šio darbo pakeitimą. Be to, lentelė „Būsena | Ką vaikas mato | readout | api.note“ gali būti tikrinama vartu: kiekviena eilutė ištraukiama ir lyginama su `sim.config.sentences` — dabar tokio varto nėra, tad dokumentas gali atsilikti tyliai (LL-21 šeima).",
│ +  "target": "research/wiki/grades/01/metodai.md",
│ +  "priority": "low",
│ +  "status": "new",
│ +  "evidence": [
│ +    "research/wiki/grades/01/metodai.md:2289–2290 — `\"done\": \"Trys naudos, vienas šaltinis: stovintis ąžuolas.\"`, `\"doneNote\": \"Kiekviena nauda baigėsi savaip.\"` (po paleidimo #896 čia yra „Nupjovus kamieną dingo ir gilės, ir šešėlis.“ / „Visos trys naudos turėjo vieną šaltinį: stovintį ąžuolą.“)",
│ +    "research/wiki/grades/01/metodai.md:2306 — eilutė „visos trys eilutės“ cituoja seną readout ir note",
│ +    "content/lt/grade-01/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json — nauji raktai `rowGilesCut`, `rowSeselisCut`, `beforeCut`; pakeisti `done`, `doneNote`",
│ +    "assets/js/sims/pasaulis.js (`medzioNaudos`) — `paintTable()` po kirtimo ima `row*Cut`, `blockedBenefit()` grąžina `beforeCut`, kol `year.giles`/`year.seselis` neabu",
│ +    "`python3 scripts/check_docs_facts.py` → 0 klaidų: šio neatitikimo nė vienas vartas nemato"
│ +  ]
│ +}
│ agents/proposals/2026-12-14-simuliaciju-inzinierius-metodai-medzio-naudos.json
│ @@ -9,7 +9,7 @@
│    "priority": "low",
│    "status": "new",
│    "evidence": [
│ -    "research/wiki/grades/01/metodai.md:2289–2290 — `\"done\": \"Trys naudos, vienas šaltinis: stovintis ąžuolas.\"`, `\"doneNote\": \"Kiekviena nauda baigėsi savaip.\"` (po paleidimo #896 čia yra „Nupjovus kamieną dingo ir gilės, ir šešėlis.“ / „Visos trys naudos turėjo vieną šaltinį: stovintį ąžuolą.“)",
│ +    "research/wiki/grades/01/metodai.md:2289–2290 — `\"done\": \"Trys naudos, vienas šaltinis: stovintis ąžuolas.\"`, `\"doneNote\": \"Kiekviena nauda baigėsi savaip.\"` — o modulyje po paleidimo #896 yra „Nupjovus kamieną dingo ir gilės, ir šešėlis.“ / „Visos trys naudos turėjo vieną šaltinį: stovintį ąžuolą.“",
│      "research/wiki/grades/01/metodai.md:2306 — eilutė „visos trys eilutės“ cituoja seną readout ir note",
│      "content/lt/grade-01/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json — nauji raktai `rowGilesCut`, `rowSeselisCut`, `beforeCut`; pakeisti `done`, `doneNote`",
│      "assets/js/sims/pasaulis.js (`medzioNaudos`) — `paintTable()` po kirtimo ima `row*Cut`, `blockedBenefit()` grąžina `beforeCut`, kol `year.giles`/`year.seselis` neabu",
**Atlikta: viena simuliacija esmingai pataisyta — `medzio-naudos` (modulis `44-augalas-naudingas-ne-tik-maistu`).** Pasiūlymų iš eilės neįgyvendinau (šis defektas eilėje nebuvo), todėl `ĮGYVENDINTA:` eilutės nėra.

**Rastas defektas (matuota tikra naršykle, 360 px)**
Modelyje nupjovus kamieną ir įrašius pažangą, scena rodė kelmą be šešėlio ir be gilių (`aria-label`: „Ąžuolas nupjautas, liko kelmas, šalia dvi lentos“), o lentelė „Kas liko po metų“ greta jo — „Gilės: paėmei. Po metų: **vėl yra**“ ir „Šešėlis: lieka vietoje. Po metų: **tebėra**“. Baigiamasis readout skelbė „Trys naudos, vienas šaltinis: **stovintis** ąžuolas“ — apie medį, kurio ekrane nebėra. Tai prieštaravo modulio pačio mokytojo blokui („Modelis rodo priešingai: nupjovus kamieną vienu metu dingo ir lapai, ir šešėlis“). Visi vartai buvo žali, nes `--walk` matuoja išplanavimą ir ar readout netuščias, o ne ar lentelė sutaria su scena.

Antras, toje pačioje vietoje rastas defektas: pjauti buvo galima **pirmu** paspaudimu — tada visi trys mygtukai užsirakina, o bandymo užbaigti neįmanoma, lieka tik „Iš naujo“ be paaiškinimo (darbas prarastas).

**Pakeitimai**
- `assets/js/sims/pasaulis.js` — `paintTable()` po kirtimo ima naujus raktus `row*Cut` (eilutė rodo dabartį, ne įvykio žurnalą); `blockedBenefit()` neleidžia pjauti, kol gilės ir šešėlis nepalyginti, ir grąžina paaiškinimą `beforeCut`; paaiškinimas nukelia fokusą į pirmą nepalygintą naudą.
- `content/.../44-augalas-naudingas-ne-tik-maistu.json` — `done` / `doneNote` perfrazuoti iš dabarties („Nupjovus kamieną dingo ir gilės, ir šešėlis.“ / „Visos trys naudos turėjo vieną šaltinį: stovintį ąžuolą.“), pridėti `rowGilesCut`, `rowSeselisCut`, `beforeCut`.
- `assets/audio/lt/manifest.json` + 10 naujų mp3 (Piper, `n`/`s`), 4 pasenę įrašai pašalinti (`--prune`); `README.md` skaičiai 4375→4378, 8750→8756.
- `research/wiki/guidelines/pamokos.md` — nauja pamoka **LL-322** (suvestinė lieka seno rezultato po negrįžtamo veiksmo).
- `agents/proposals/2026-12-14-simuliaciju-inzinierius-metodai-medzio-naudos.json` — `metodai.md` vis dar cituoja senus sakinius; `research/wiki/` man draudžiami, todėl tai pasiūlymas metodininkui.

**Tikra išvestis**
```
validate_content.py                         0 klaidų, 0 įspėjimų
check_ui.py                                 12 failų, 0 klaidų
check_view --module 44-… --walk 8           3 plotai, 0 problemų; 15 būsenų, 0 problemų, 0 praleista
check_view (visi 111 modulių × 3 plotai)    333 patikros, 0 problemų, rc 0
check_audio.py                              4378 tekstų, 8756 įrašų, naudojama 8756 iš 8756
check_language --grade 1 --strict            0 klaidų;  check_art ok;  check_svg_fit 0 kerpama
check_docs_facts.py                         0 klaidų;  check_lessons 322 įrašai
```
360 px zondas: `overflow 0`, `svg text 0`, mažiausias sim teksto dydis ≥ 14 px, konsolės klaidų 0. Elgsena: `simDone` lieka `None` per visus tarpinius žingsnius ir tampa `True` tik po paskutinio „Po metų“; lentelė po kirtimo rodo „nebėra“ ×2 + „medžio nebėra“; ankstyvas kirtimas atsako „Pirma paimk giles ir šešėlį. Tada pjauk kamieną.“ ir fokusą nukelia į „giles“.

**Klaidinga nuostata, kurią modelis dabar griuna:** „šešėlis, gilės ir lentos yra trys atskiri dalykai — nupjovus kamieną naudos lieka“. Dabar vienintelis veiksmas (kirtimas) panaikina ir giles, ir šešėlį tame pačiame kadre, o tai matoma ir paveiksle, ir lentelėje, ir readout'e.

**Ne mano ribose, bet matuota ir jau eilėje:** viso bėgimo metu 79 iš 333 patikrų turi sim tekstą < 14 px (9,2–10 px scena: `22-medziai-krumai-zoles` „0“/„1 m“, `17-judejimas` „sunkus“, `14-pinigai` „10 €“). Tai jau padengta pasiūlymais #2026-11-23-sim-tekstas-per-mazas ir #2026-11-24-tikrintojas-sim-teksto-riba-standarte, todėl naujo nedubliravau.

## klaidos

```
session_id: local-07210f79a6ee2b2e78d7859a1503024ca2c8d459dc040380f326f3ff37a7cd06
```
