# Kurinio standartas

Techninė ir pedagoginė specifikacija tam, kaip atrodo SUPRASK modulis. Viskas, kas neatitinka šio dokumento, automatiškai atmetama `scripts/validate_content.py`.

## 1. Failo vieta ir pavadinimas

```
content/lt/grade-XX/<kryptis>/<NN>-<slug>.json
```

- `grade-XX` — dviejų skaitmenų klasė (`grade-01` … `grade-12`).
- `<kryptis>` — viena iš `index.json` nurodytų krypčių (`lietuviu-kalba`, `matematika`, `pasaulio-pazinimas`, `zaidimu-teorija`, …).
- `NN` — dviejų skaitmenų eilės numeris kryptyje.
- `<slug>` — lietuviškas pavadinimas be diakritikų, brūkšneliais.

Modulis registruojamas `content/lt/grade-XX/index.json` masyve `strands[].modules[]`.

## 2. Modulio JSON laukai

| laukas | tipas | privalomas | reikšmė |
|---|---|---|---|
| `id` | string | ✔ | unikalus visoje platformoje, toks pat kaip failo pavadinimas be `.json` |
| `grade` | int | ✔ | 1–12 |
| `strand` | string | ✔ | krypties ID iš `index.json` |
| `title` | string | ✔ | iki 42 simbolių, be taško gale |
| `subtitle` | string | ✔ | viena eilutė, iki 80 simbolių |
| `minutes` | int | ✔ | 8–12 |
| `outcomes` | string[] | ✔ | 1–3 rezultatai, prasidedantys veiksmažodžiu („Skiriu…“) |
| `concept.title` | string | ✔ | iki 40 simbolių |
| `concept.big_idea` | string | ✔ | 1–2 sakiniai, iki 240 simbolių |
| `concept.steps` | string[] | ✔ | 2–4 žingsniai, kiekvienas iki 200 simbolių |
| `concept.example` | string | – | konkretus pavyzdys iš vaiko gyvenimo |
| `sim` | object | – | `{ component, config }`; `component` turi egzistuoti simuliacijų registre |
| `tasks` | object[] | ✔ | 3–5 užduotys (žr. 3 skyrių) |
| `reflect` | string | ✔ | vienas atviras klausimas, į kurį atsakoma žodžiu |
| `teacher` | object | ✔ | `goal`, `prompt`, `offline`, `misconceptions[]` |
| `sources` | string[] | ✔ | bent vienas oficialus šaltinis |
| `svietimas1` | string[] | ✔ | bent viena sąsaja su „Švietimo kelrodžio“ žingsniu |

## 3. Užduoties objektas

```json
{
  "q": "Klausimas, kuris tikrina supratimą naujoje situacijoje",
  "options": ["A", "B", "C"],
  "answer": 0,
  "hint": "Užuomina, nukreipianti į klaidą, o ne į atsakymą",
  "why": "Paaiškinimas, kodėl atsakymas teisingas",
  "optional": false
}
```

Taisyklės:

- `answer` — indeksas į `options`; teisingas atsakymas negali būti visada pirmas (validatorius tikrina pasiskirstymą).
- `hint` privalomas kiekvienai užduočiai; jame draudžiama rašyti teisingą atsakymą.
- `why` — vienas sakinys, susiejantis atsakymą su modeliu ar sąvoka.
- Klausimai „Ką atsimeni?“, „Kuris teiginys teisingas?“ be konteksto neleidžiami.
- Bent viena užduotis turi būti perkėlimo (transfer) tipo: ta pati sąvoka kitoje situacijoje.
- `optional: true` — praplėtimo užduotis greitesniems mokiniams. **Kiekviename modulyje privaloma bent viena** (gairių T3.4), visose klasėse.

## 4. Simuliacijos sutartis

Simuliacija registruojama `assets/js/sims/<sritis>.js` faile:

```js
export const SIMS = {
  "mano-sim": {
    mount({ stage, controls, api, config }) {
      // piešiam į stage ir controls
      return () => { /* valymas, jei reikia */ };
    },
  },
};
```

`api` suteikia:

- `api.speak(text)` — lietuviškas balsas (gerbia garso išjungimą);
- `api.readout(text)` — didelis tekstas virš simuliacijos (`aria-live`);
- `api.note(text)` — paaiškinimas po simuliacija;
- `api.progress(payload)` — pažymima, kad mokinys pasiekė simuliacijos mokymosi tikslą.

`api.progress()` kviečiamas tada, kai pasiektas simuliacijos mokymosi tikslas — pabaigus
visą ciklą arba įvykdžius vieną išbaigtą veiksmą, o ne po pirmo teisingo tarpinio žingsnio.
Jei modelis turi kelis žingsnius (raidės žodyje, gyvūnai grupėse, sekos iš eilės, keli
skaičių tiesės taškai), pažanga žymima įveikus paskutinį; tarpiniai žingsniai gali turėti
savo grįžtamąjį ryšį (`api.note`), bet ne pažangos įrašo. Kitaip mokytojas mato „atlikta“
po pirmo bandymo, o vaikas — klaidingą „baigta“ būseną.

Reikalavimai simuliacijai:

1. **Turi būti modelis, ne animacija.** Naudotojas keičia bent vieną parametrą ir mato pasekmę.
2. **Jokia klaida nėra galutinė.** Visada galima bandyti dar kartą be perkrovimo.
3. **Be laiko spaudimo.** Jokių laikmačių, ėjimų limitų, „game over“.
4. **Prieinamumas.** Visi interaktyvūs elementai — `button` arba `[role=button]` su `tabindex` ir `aria-label`; spalva niekada nėra vienintelis informacijos nešėjas.
5. **Be išorinių resursų.** Jokių CDN, šriftų, sekimo skriptų, tinklo užklausų po įkėlimo.
6. **Mobilus pirmiausia.** Veikia 360 px pločio ekrane; lietimo taikiniai ≥ 48 px.
7. **Tvarkingas išėjimas.** Jei naudojami `setInterval`/`setTimeout`, grąžinama valymo funkcija.

**Regimasis ir girdimasis kanalas — atskiri laukai.** Jei simuliacija turi ir regimą (kortelė, užrašas, lentelė), ir girdimą (balsas) kanalą, jie aprašomi atskirais `sim.config` laukais: regimasis lieka `label` (arba `title`, `text`), girdimasis — `say`. Tęsti abu iš vieno lauko draudžiama: kai modelis parodo ne žodinį įvykį (linktelėjimą, mostą), vaikas kortelėje mato veiksmo pavadinimą, o balsas taria tą patį pavadinimą vietoj to, ką žmogus iš tikrųjų pasakė (LL-116). Sąmoninga tyla žymima **tuščia eilute** (`"say": ""`), ne lauko nebuvimu, ir niekada nepaliekama be paaiškinimo vaikui: šalia pasakoma, kad žmogus nieko nesakė. Jei `say` lauko nėra, tariamas `label` — ši sutartis leidžiama tik tada, kai abu kanalai neša tą patį tekstą (pvz. žodinis sveikinimas „Labas!“).

## 5. Vertinimo lygiai

Tie patys visose klasėse:

| lygis | ką reiškia | kaip atrodo platformoje |
|---|---|---|
| pradedantysis | atpažįsta sąvoką su pagalba | užuominos, modelio demonstracija |
| pagrindinis | taiko sąvoką įprastoje situacijoje | visos privalomos užduotys |
| aukštesnysis | taiko sąvoką naujoje situacijoje ir paaiškina | `optional` užduotis + refleksija |

Naudojama tik mokymuisi. Pažymiai nerašomi, lygiai nėra rodomi kaip „įvertinimas“ vaikui.

## 6. Kalbos taisyklės

- Sąsaja ir turinys — tik lietuvių kalba; kitos kalbos pridedamos per `content/<lang>/`, ne maišant į vieną failą.
- Terminija — oficiali: **skaičių tiesė**, **garsas**, **raidė**, **skiemuo**, **dėmuo**, **pasiekimų sritis**.
- Sakinio ilgis 1–2 klasei — iki 10 žodžių; 3–4 — iki 14; 5–6 — iki 18.
- Vienaskaitos antrasis asmuo („pabandyk“, „pasakyk“), ne „mokinys turi“.
- Jokių anglicizmų vartotojo sąsajoje („skill“, „level“, „streak“, „challenge“).
- Diakritika privaloma visur, įskaitant klaidų pranešimus.

## 7. Klasės indeksas

`content/lt/grade-XX/index.json`:

```json
{
  "grade": 1,
  "age": "6–7 metai",
  "note": "viena eilutė apie klasės tikslą",
  "strands": [
    {
      "id": "matematika",
      "grade": 1,
      "title": "Matematika",
      "emoji": "🔢",
      "intro": "viena eilutė",
      "modules": [
        { "id": "04-skaiciu-tiese", "title": "Skaičių tiesė", "subtitle": "…",
          "file": "grade-01/matematika/04-skaiciu-tiese.json",
          "minutes": 9, "sim": "skaiciu-tiese" },
        { "id": "03-sakinio-zodziai", "title": "Kas? Ką veikia?", "subtitle": "…",
          "file": "grade-01/lietuviu-kalba/03-sakinio-zodziai.json",
          "minutes": 10, "sim": "sakinio-zodziai",
          "renamed_from": ["03-sakinio-tvarka"] }
      ]
    }
  ]
}
```

### 7.1. `renamed_from` — pervadinimo pėdsakas

Pažanga saugoma `localStorage` pagal modulio `id`. Kai modulis pervadinamas,
vaiko žyma lieka po senu raktu, o modulis atsiverčia kaip neatliktas — vaikas
praranda savo darbą ir negali suprasti, kodėl (gairės T3.5, T3.6). Todėl
modulio įrašas gali turėti neprivalomą lauką `renamed_from` — senų ID sąrašą.

- Rašomas **tik** tada, kai įpėdinis moko tos pačios programos pasiekimų srities
  ir to paties dalyko temos. Jei vietoj senojo modulio pradedama kita tema —
  tai naujas modulis, o ne pervadinimas, ir `renamed_from` nerašomas.
- Senas ID negali likti gyvas (nei `index.json`, nei `path.json`, nei
  `index.json` kitos klasės įraše), negali būti kartojamas ir negali sudaryti
  ciklo. Grandinė A→B→C leidžiama ir naršyklė ją išsprendžia iki galo.
- Įrašas `scripts/known_renames.json` (vartų duomenys) ir `renamed_from`
  (svetainės duomenys) turi sutapti: `validate_content.py` tikrina abi puses,
  kad pervadinimas negalėtų likti „žalias vartuose, bet našlaitis naršyklėje“.
- Naršyklė (`assets/js/progress.js`) perkelia žymą vieną kartą: senas raktas
  išnyksta, o įrašai sujungiami (didesnis apsilankymų skaičius, indeksų
  sąjunga). Indeksai, kurių užduočių nebeliko, nesiskaito.
- **Senas adresas taip pat nenustoja veikti.** `renamed_from` yra ne tik
  `localStorage` raktų žemėlapis: senas ID lieka mokytojo numatytoje
  nuorodoje, atidarytoje kortelėje ir naršyklės istorijoje. Todėl
  `#/modulis/1/<kryptis>/<senas-id>` nukreipiamas į įpėdinį
  (`assets/js/app.js` `successorOf()` + `history.replaceState`), o ne rodomas
  „Nerasta“. Grandinė A→B→C sprendžiama iki galo. Patikra:
  `.venv/bin/python scripts/check_route_alias.py` (atidaro tikrą naršyklę,
  kaip `check_view.py`; CI neturi nei playwright, nei Chrome).

### 7.2. Saugyklos raktas — `suprask:progress:v1`

Visas vaiko darbas guli viename `localStorage` įraše, po raktu, kurį nustato
`assets/js/progress.js` (`const KEY = "suprask:progress:v1"`). Raktas yra
**ne mažesnė sutartis** už modulio `id` ar užduoties indeksą: jo pakeitimas
ar versijos kėlimas (`v1` → `v2`) reiškia, kad `getItem()` grąžina tuščią,
tad visi moduliai atsidaro kaip nebandyti — be klaidos, be įspėjimo (gairės
T3.5).

- Raktas užfiksuotas `scripts/known_progress_key.json` kartu su `run` ir
  `accepted_at`. Sąmoningas keitimas yra atskiras, `git diff` matomas
  veiksmas: `python3 scripts/check_task_identity.py --accept-key --apply
  --run-id <nr.>`; senas raktas lieka `history` sąraše su savo provenancija.
- `progress.js` turi turėti **lygiai vieną** `const KEY = "…"` deklaraciją.
  Jei jos nėra arba yra kelios, patikra sako „neišmatuota“, o ne „raktas
  geras“ — pirmas radinys, praneštas kaip visuma, yra tyli žalia (LL-233).
- Veidrodis be svetainės kodo (`content/` yra, `assets/js/` nėra) yra
  „netaikoma“, o ne klaida: zondų fixtūros neturi ko saugoti (LL-37
  atvirkštinė pusė — vartai, kurių neįmanoma praeiti, moko juos apeiti).

## 8. Patikra

```bash
python3 scripts/validate_content.py             # visi moduliai
python3 scripts/validate_content.py --grade 1   # viena klasė
python3 scripts/validate_content.py --strict    # įspėjimai kaip klaidos
```

Matomumo patikra (`check_view.py`) numatytai matuoja desktop / phone / small (360 px).
Du papildomi režimai yra **diagnostika**, o ne publikavimo vartai:

```bash
python3 scripts/check_view.py --viewports tiny            # 320 px, žemiau standarto ribos
python3 scripts/check_view.py --text-scale 200            # WCAG 1.4.4, šaknis 16 → 32 px
```

Perėjimo patikra (`check_navigation.py`) matuoja tai, ko `check_view.py`
nepamato iš principo: jis kiekvieną maršrutą atidaro **nauju įkėlimu**, o tada
slinktis visada 0. Visi maršrutai gyvena viename dokumente (hash
maršrutizatorius), todėl fragmento navigacija slinkties nekeičia — vaikas,
paspaudęs „Toliau“ modulio apačioje, pamatydavo kito modulio vidurį, o jo
antraštė likdavo už ekrano (matuota: 61 iš 92 perėjimų ne viršuje,
2280–3251 px). Zondas atidaro modulį, nuslenka į apačią ir spaudžia nuorodą, o
ne `page.goto`, ir turi dvi neigiamas kontroles (§8 aukščiau — `#app` vis dar
„Nerasta“, o slinktis prieš paspaudimą tikrai ≠ 0). Kaip `check_view.py` ir
`check_route_alias.py`, jis atidaro tikrą naršyklę, tad CI jo nepaleidžia:

```bash
.venv/bin/python scripts/check_navigation.py              # visi perėjimai
.venv/bin/python scripts/check_navigation.py --limit 12   # greitas rinkinys
```

`--text-scale` atskirai nuo numatytojo bėgimo sąmoningai: 200 % teksto yra
realus naudotojas, bet raudoni vartai be pataisymo moko juos apeiti. Režimas
spausdina konkretų išlindusį elementą ir jo perteklių pikseliais, o `--json`
laukas `scaled_unapplied` pasako, jei šaknies šriftas nepakilo (tada matavimas
būtų apie nieką, o ne apie „telpa“). Papildomai jis matuoja vieno žodžio
eilutes valdikliuose (`Range.getClientRects()`): žodis, perlaužtas viduryje,
rodomas kaip diagnostika `scaled_broken_words` su selektoriumi ir žodžiu
(pvz. `overflow-wrap:anywhere` pašalina slinktį, bet sulaužo žodį — LL-55), ir
`ok` nekeičia, kol defektai nesutvarkyti.

Validatorius tikrina: JSON validumą, privalomus laukus, ID unikalumą, nuorodų į failus egzistavimą, simuliacijos registravimą, užduočių skaičių, `hint`/`why` buvimą, atsakymų pasiskirstymą, teksto ilgį, diakritiką, draudžiamus žodžius, `renamed_from` vienareikšmiškumą (§7.1) ir jo sutapimą su `scripts/known_renames.json`. Jis taip pat tikrina `sim.config.words[].syllables` invariantą — skiemenys be tarpų turi sudaryti patį žodį, o kiekvienas skiemuo turi būti su balsiu (LL-108) — ir `sim.config` žemėlapį „zone/miss“: jei klausimas turi `zone`, tai `miss` turi aprašyti kiekvieną kitą zoną, o raktai turi egzistuoti `zones[]` sąraše (LL-117).

Simbolių ribos iš §2 lentelės (`title` 42, `subtitle` 80, `concept.title` 40,
`concept.big_idea` 240, kiekvienas `concept.steps` elementas 200, `title` be
taško gale) tikrinamos kaip klaidos, o pati lentelė kiekvieno paleidimo pradžioje
lyginama su šiuo dokumentu: jei §2 pasikeis, o `FIELD_LIMITS` liks sena, vartai
nešauks „0 klaidų“, o praneš normų nesutapimą (LL-38). Neigiamas zondas:
`python3 scripts/probe_field_limits.py`.


Jei modelis deklaruoja `sim.config.palette` (§4.4), validatorius papildomai tikrina sprendžiamumą **be spalvos**: kiekvienas uždavinyje naudojamas žetonas turi egzistuoti paletėje ir turėti ne tuščią `shape`, atsakymų variantai turi skirtis forma, o po teisingo žetono įterpimo seka turi būti periodiška. Be to, teisingas variantas (`answer`) privalo būti tas, kuris be spalvos padaro seką periodiška — kitaip atsakymas priklauso nuo spalvos. Neigiamas zondas: `python3 scripts/probe_palette_gate.py`.

## 9. Naujos klasės pridėjimas

1. Sukurk `content/lt/grade-XX/index.json` pagal 7 skyrių.
2. `content/lt/grades.json` faile pakeisk `status` į `live`.
3. Sukurk `research/wiki/grades/XX/` su `index.md`, `temos.md`, `metodai.md`.
4. Pravesk `validate_content.py --grade XX`.
5. Atnaujink `docs/ARCHITEKTURA.md` skiltyje „Būsena“.

## Iliustracijos

Simuliacijų scena yra mokymo priemonė, ne puošmena: vaikas turi suprasti, kas
pavaizduota, be paaiškinimo.

- Scena surenkama iš `assets/js/sims/art.js` dalių (`defs`, `sun`, `cloud`,
  `hills`, `soil`, `pot`, `seed`, `stem`, `leaf`, `flower`, `tree`, `river`,
  `bridge`, `block`, `kid`, `grass`, `snow`, `drops`).
- Savo `<rect>` „dangui“ ar „žemei“ rašyti negalima; elipsė lapui — negalima.
- Iliustracija keičiasi pagal būseną: vanduo, šviesa, šiluma, sezonas.
- Užrašas ir paveikslas privalo sutarti (jei „žiema“ — ne žalios kalvos).
- Patikra: `python3 scripts/check_art.py` (CI) + žmogaus akis kiekvienai naujai scenai.
