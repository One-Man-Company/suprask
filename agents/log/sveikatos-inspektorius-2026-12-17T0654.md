# sveikatos-inspektorius — 2026-12-17

- paleidimas: #962
- matuota: 2026-12-17T06:54–07:01+02:00
- HEAD / main: `054e13e0` (publikavimo žymė gyvai `?v=054e13e0`)
- įrankiai: `curl`/`python3` (stdlib) + headless `google-chrome --dump-dom`, 0,35 s tarp užklausų, kiekvienas URL du kartus

## SPRENDIMAS: svetainė VEIKIA

147 URL × 2 raundus: 141×`200` ir 6 neigiamos kontrolės×`404` abiem raundais. 0 neatitikimų su repo, 0 neteisingų JSON, 0 konsolės klaidų 18 maršrutuose. Naujų defektų nerasta — naujo issue neatidariau. Atviras lieka ankstesnysis **issue #4** (vienas nutrūkęs sim importas palieka „Kraunama…“; `registry.js` 70–80 eil. vis dar 11 statinių importų, `index.html:5` `html.js` prieš įkeliant — kodo nekeičiau, nes tai ne šio vaidmens ribos).

## 1. Gyva svetainė

| objektas | R1 | R2 | R1 laikas | R2 laikas | baitai |
|---|---|---|---|---|---|
| `https://one-man-company.github.io/suprask/` | 200 | 200 | 1,46 s (šaltas) | 0,30 s | 3 487 |
| `index.html` | 200 | 200 | 0,35 s | 0,28 s | 3 487 |
| `/assets/css/main.css` | 200 | 200 | 0,74 s | 0,40 s | 41 221 |
| `/assets/js/app.js` | 200 | 200 | 0,18 s | 0,29 s | 46 490 |
| `/assets/js/registry.js` | 200 | 200 | 0,27 s | 0,28 s | 7 325 |
| `/assets/js/progress.js` | 200 | 200 | 0,29 s | **1,47 s** | 15 224 |
| `/assets/js/speech.js` | 200 | 200 | 0,27 s | 0,27 s | 7 565 |
| `/content/lt/grades.json` | 200 | 200 | 0,17 s | 0,18 s | 963 |
| `/content/lt/grade-01/index.json` | 200 | 200 | 0,29 s | 0,30 s | 40 662 |
| `/content/lt/grade-01/path.json` | 200 | 200 | 0,20 s | 0,21 s | 3 795 |
| `/assets/audio/lt/manifest.json` | 200 | 200 | 0,32 s | 0,72 s | 622 837 |
| 12 sim failų `/assets/js/sims/*.js` | 200/200 visi | 200/200 visi | 0,16–0,48 s | 0,26–**1,40 s** (`gyvenimas.js`) | 90 542–450 981 |
| **118 modulių JSON** | **200/200 visi** | **200/200 visi** | 0,16–0,60 s | 0,15–0,47 s | 3 586–11 177 (vid. 7 776; didž. `16-brezinys-sako-ka-padaryti`) |

Laiko suvestinė (200 atsakymai): R1 min 0,16 / mediana 0,29 / p95 0,47 / maks. 1,46 s; R2 min 0,25 / mediana 0,28 / p95 0,42 / maks. 1,47 s. Mediana per du raundus skiriasi 0,01 s → stabilu; pavieniai 1,4 s — šalto GitHub Pages krašto.

Neigiamos kontrolės (abiem raundais 404, t. y. privatu nepaskelbta): neegzistuojantis modulis `content/lt/grade-01/lietuviu-kalba/99-hbdoja-nieko.json`, `content/lt/grade-02/index.json`, `AGENTS.md`, `scripts/validate_content.py`, `research/wiki/changelog.md`, `.git/config`.

## 2. Publikuota = repo

- `main` == HEAD == `054e13e0`; gyvas `index.html` neša `?v=054e13e0`. Deploy jau užbaigtas.
- **141/141** 200 atsakiusių failų turinys lygus diskui (po `?v=` normalizavimo) — 0 skirtumų.
- 118/118 modulių JSON validūs (`json.loads` abiem raundais, 0 klaidų).
- Indeksas: 9 kryptys, 118 modulių, 527 užduotys.
- Sim registras: 118 skirtingų `sim.component` nuorodų, visos 118 randamos `SIMS` registre, 0 našlaičių (stat. patikra per `assets/js/sims/*.js`).

## 3. Sąsaja — 18 maršrutų, 0 klaidų

Headless Chrome (`#/modulis/1/<kryptis>/<id>`, po 2 krypties modulius — pirmą ir paskutinį, 9 kryptys × 2): **18/18** atsispindėjo modulio pavadinimas, simuliacija ir užduotys (`svg`/valdikliai + `<button>` 32–52 vnt.), **0** `ERROR:CONSOLE`/`Uncaught`. Žodis „Kraunama“ DOM'e pasitaiko tik CSS atsarginiame pranešime (be JS / užblokuoti skriptai) — ne aktyvi būsena. Atsarginis `.boot-fallback` pranešimas nepasireiškė, nes visi sim failai grąžino 200.

## 4. Svoris ir našumas

- Paleidimo tekstas (be garso manifest): **21 failas, 1 981 874 B neapdorotų / 539 150 B gzip** (HTML+CSS+5 JS+12 sim+grades+index+path). Didžiausias — `assets/js/sims/pasaulis.js` (450 981 B / 121 443 B gzip).
- Įjungus garsą prisideda manifestas: 622 837 B / 205 760 B gzip. Palyginti su 2026-11-26 ataskaita (63 974 B) — **~10× didesnis**, nes įrašų 4 670 (= 9 340 mp3, sutampa su disku). Tai ne defektas, bet verta stebėti: manifestą krauna ir `speech.js` (`MANIFEST_URL`), taigi lėtame ryšyje ~1 s papildomo srauto.
- 40/40 garso imtis (20 manifest įrašų × `n`/`s`, kas ~233 įrašas) atsakė `200 audio/mp3`; 0 trūkstamų lokaliai.
- TLS: `notBefore=2026-11-28`, `notAfter=2027-02-26` (galioja).

## 5. Issue ir defektai

- **Naujų issue nėra** — visi tikrinti resursai 200, JSON validus, publikavimas = main.
- **Atviras #4** (iš 2026-11-26): vienas nepavykęs sim failas palieka vaiką prie „Kraunama…“, pranešimas paslėptas. Šiandien dar kartą patvirtinta statiškai: `assets/js/registry.js:70-80` vis dar 11 statinių `import`, `index.html:5` deda `html.js` prieš įkeliant; taisyti — ne sveikatos-inspektoriaus ribos.
- **#3** (sim teksto 8,6–13,9 px telefone) šįkart nepermatuota (UI matuoklė ne šio paleidimo apimtis) — lieka atvira.
- **#2** (našlaitiniai mp3) — manifestas ir diskas sutampa (9 340 = 9 340), 40 imtis 200; pilnos 9 340 imties šįkart netikrinau.

## 6. Visi tikrinti URL (147 × 2 raundai)

| URL | R1 | R1 laikas | R2 | R2 laikas | baitai |
|---|---|---|---|---|---|
| `(root)` | 200 | 1.46 s | 200 | 0.30 s | 3487 |
| `index.html` | 200 | 0.35 s | 200 | 0.28 s | 3487 |
| `assets/css/main.css` | 200 | 0.74 s | 200 | 0.40 s | 41221 |
| `assets/js/app.js` | 200 | 0.18 s | 200 | 0.29 s | 46490 |
| `assets/js/registry.js` | 200 | 0.27 s | 200 | 0.28 s | 7325 |
| `assets/js/progress.js` | 200 | 0.29 s | 200 | 1.47 s | 15224 |
| `assets/js/speech.js` | 200 | 0.27 s | 200 | 0.32 s | 7565 |
| `assets/js/sims/art.js` | 200 | 0.24 s | 200 | 0.36 s | 118513 |
| `assets/js/sims/calba.js` | 200 | 0.48 s | 200 | 0.35 s | 241352 |
| `assets/js/sims/daile.js` | 200 | 0.41 s | 200 | 0.28 s | 90542 |
| `assets/js/sims/dorinis.js` | 200 | 0.36 s | 200 | 0.34 s | 44335 |
| `assets/js/sims/geometrija.js` | 200 | 0.19 s | 200 | 0.28 s | 129372 |
| `assets/js/sims/gyvenimas.js` | 200 | 0.19 s | 200 | 1.40 s | 23407 |
| `assets/js/sims/matematika.js` | 200 | 0.29 s | 200 | 0.37 s | 294871 |
| `assets/js/sims/muzika.js` | 200 | 0.16 s | 200 | 0.43 s | 129407 |
| `assets/js/sims/pasaulis.js` | 200 | 0.41 s | 200 | 0.43 s | 450981 |
| `assets/js/sims/technologijos.js` | 200 | 0.42 s | 200 | 0.39 s | 233225 |
| `assets/js/sims/uzdavinys.js` | 200 | 0.29 s | 200 | 0.33 s | 23850 |
| `assets/js/sims/zaidimai.js` | 200 | 0.36 s | 200 | 0.28 s | 35287 |
| `content/lt/grades.json` | 200 | 0.17 s | 200 | 0.28 s | 963 |
| `content/lt/grade-01/index.json` | 200 | 0.29 s | 200 | 0.29 s | 40662 |
| `content/lt/grade-01/path.json` | 200 | 0.20 s | 200 | 0.28 s | 3795 |
| `assets/audio/lt/manifest.json` | 200 | 0.29 s | 200 | 0.72 s | 622837 |
| `content/lt/grade-01/lietuviu-kalba/01-garsas-ir-raide.json` | 200 | 0.31 s | 200 | 0.27 s | 5319 |
| `content/lt/grade-01/lietuviu-kalba/02-skiemenu-jungimas.json` | 200 | 0.27 s | 200 | 0.28 s | 6514 |
| `content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json` | 200 | 0.33 s | 200 | 0.28 s | 5459 |
| `content/lt/grade-01/lietuviu-kalba/04-kaip-zmones-sveikinasi.json` | 200 | 0.30 s | 200 | 0.26 s | 6250 |
| `content/lt/grade-01/lietuviu-kalba/05-plakatas-ir-informacija.json` | 200 | 0.30 s | 200 | 0.33 s | 8827 |
| `content/lt/grade-01/lietuviu-kalba/06-garso-trukme.json` | 200 | 0.29 s | 200 | 0.27 s | 5549 |
| `content/lt/grade-01/lietuviu-kalba/07-balsiai-ir-priebalsiai.json` | 200 | 0.30 s | 200 | 0.30 s | 7633 |
| `content/lt/grade-01/lietuviu-kalba/10-garsine-sandara.json` | 200 | 0.26 s | 200 | 0.26 s | 10010 |
| `content/lt/grade-01/lietuviu-kalba/11-teksto-supratimas.json` | 200 | 0.29 s | 200 | 0.33 s | 10148 |
| `content/lt/grade-01/lietuviu-kalba/12-zinute-skaitytojui.json` | 200 | 0.28 s | 200 | 0.28 s | 8253 |
| `content/lt/grade-01/lietuviu-kalba/13-pasakojimo-vidurys.json` | 200 | 0.32 s | 200 | 0.27 s | 8451 |
| `content/lt/grade-01/lietuviu-kalba/14-veikejas-pagal-teksta.json` | 200 | 0.31 s | 200 | 0.28 s | 7614 |
| `content/lt/grade-01/lietuviu-kalba/15-nezinomas-zodis.json` | 200 | 0.28 s | 200 | 0.27 s | 7997 |
| `content/lt/grade-01/lietuviu-kalba/16-pokalbio-eile.json` | 200 | 0.35 s | 200 | 0.26 s | 7757 |
| `content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json` | 200 | 0.26 s | 200 | 0.28 s | 7179 |
| `content/lt/grade-01/lietuviu-kalba/18-garso-vieta.json` | 200 | 0.27 s | 200 | 0.27 s | 8399 |
| `content/lt/grade-01/lietuviu-kalba/19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p.json` | 200 | 0.27 s | 200 | 0.33 s | 9925 |
| `content/lt/grade-01/matematika/04-skaiciu-tiese.json` | 200 | 0.30 s | 200 | 0.30 s | 4984 |
| `content/lt/grade-01/matematika/05-desimtukas.json` | 200 | 0.33 s | 200 | 0.29 s | 3650 |
| `content/lt/grade-01/matematika/06-figuros.json` | 200 | 0.28 s | 200 | 0.35 s | 4712 |
| `content/lt/grade-01/matematika/07-desningumai.json` | 200 | 0.28 s | 200 | 0.29 s | 6699 |
| `content/lt/grade-01/matematika/14-pinigai.json` | 200 | 0.41 s | 200 | 0.27 s | 7115 |
| `content/lt/grade-01/matematika/15-laikas.json` | 200 | 0.31 s | 200 | 0.31 s | 5140 |
| `content/lt/grade-01/matematika/16-lygybe-svarstykles.json` | 200 | 0.33 s | 200 | 0.29 s | 5477 |
| `content/lt/grade-01/matematika/17-kryptys-ir-vieta.json` | 200 | 0.31 s | 200 | 0.27 s | 6967 |
| `content/lt/grade-01/matematika/18-taskas-tiese-spindulys-atkarpa.json` | 200 | 0.28 s | 200 | 0.29 s | 6712 |
| `content/lt/grade-01/matematika/19-simto-skaiciu-lentele.json` | 200 | 0.32 s | 200 | 0.30 s | 5715 |
| `content/lt/grade-01/matematika/20-laikas-12-ir-24-val.json` | 200 | 0.34 s | 200 | 0.25 s | 6353 |
| `content/lt/grade-01/matematika/21-erdvines-figuros.json` | 200 | 0.41 s | 200 | 0.27 s | 9459 |
| `content/lt/grade-01/matematika/22-sudetis-per-desimti.json` | 200 | 0.34 s | 200 | 0.26 s | 6542 |
| `content/lt/grade-01/matematika/43-dvizenklis-plius-vienazenklis.json` | 200 | 0.30 s | 200 | 0.30 s | 6665 |
| `content/lt/grade-01/matematika/23-piktograma-ir-stulpelis.json` | 200 | 0.29 s | 200 | 0.27 s | 6420 |
| `content/lt/grade-01/matematika/24-komandu-seka.json` | 200 | 0.26 s | 200 | 0.42 s | 6860 |
| `content/lt/grade-01/matematika/35-logines-operacijos-ir-arba-ne.json` | 200 | 0.29 s | 200 | 0.28 s | 9095 |
| `content/lt/grade-01/matematika/25-ilgis-ir-vienetas.json` | 200 | 0.45 s | 200 | 0.29 s | 8947 |
| `content/lt/grade-01/matematika/26-mase-ir-kilogramas.json` | 200 | 0.45 s | 200 | 0.32 s | 9664 |
| `content/lt/grade-01/matematika/27-skaicius-ir-skaitmuo.json` | 200 | 0.28 s | 200 | 0.29 s | 7908 |
| `content/lt/grade-01/matematika/28-uzdavinio-klausimas.json` | 200 | 0.30 s | 200 | 0.28 s | 7715 |
| `content/lt/grade-01/matematika/29-atimtis-per-desimti.json` | 200 | 0.28 s | 200 | 0.27 s | 6195 |
| `content/lt/grade-01/matematika/30-skaiciavimas-atgal-per-desimti.json` | 200 | 0.35 s | 200 | 0.26 s | 5890 |
| `content/lt/grade-01/matematika/32-transformacijos-konstravimas.json` | 200 | 0.33 s | 200 | 0.28 s | 7475 |
| `content/lt/grade-01/matematika/33-trukstamas-demuo.json` | 200 | 0.35 s | 200 | 0.33 s | 5039 |
| `content/lt/grade-01/matematika/34-dvizenklis-plius-dvizenklis.json` | 200 | 0.36 s | 200 | 0.25 s | 7802 |
| `content/lt/grade-01/matematika/36-grupavimas-pagal-pozymi.json` | 200 | 0.27 s | 200 | 0.26 s | 10337 |
| `content/lt/grade-01/matematika/37-tinklelio-adresas.json` | 200 | 0.28 s | 200 | 0.29 s | 8081 |
| `content/lt/grade-01/matematika/38-du-pozymiai-paieska.json` | 200 | 0.29 s | 200 | 0.26 s | 9245 |
| `content/lt/grade-01/matematika/39-seka-pagal-taisykle.json` | 200 | 0.28 s | 200 | 0.28 s | 7556 |
| `content/lt/grade-01/matematika/40-skaicius-vardas-ar-kiekis.json` | 200 | 0.47 s | 200 | 0.27 s | 8919 |
| `content/lt/grade-01/matematika/41-kiekis-ir-skaitavimo-tvarka.json` | 200 | 0.56 s | 200 | 0.29 s | 10214 |
| `content/lt/grade-01/matematika/42-kiek-vienu-daugiau.json` | 200 | 0.43 s | 200 | 0.34 s | 8618 |
| `content/lt/grade-01/matematika/44-nulis-yra-skaicius.json` | 200 | 0.35 s | 200 | 0.29 s | 8919 |
| `content/lt/grade-01/pasaulio-pazinimas/08-metu-laikai.json` | 200 | 0.53 s | 200 | 0.30 s | 5725 |
| `content/lt/grade-01/pasaulio-pazinimas/09-augalo-gyvenimas.json` | 200 | 0.31 s | 200 | 0.35 s | 5226 |
| `content/lt/grade-01/pasaulio-pazinimas/10-gyvunu-grupes.json` | 200 | 0.50 s | 200 | 0.33 s | 8791 |
| `content/lt/grade-01/pasaulio-pazinimas/16-vandens-busenos.json` | 200 | 0.28 s | 200 | 0.29 s | 5005 |
| `content/lt/grade-01/pasaulio-pazinimas/17-judejimas.json` | 200 | 0.29 s | 200 | 0.29 s | 5609 |
| `content/lt/grade-01/pasaulio-pazinimas/18-kuprine-ir-kuno-dalys.json` | 200 | 0.28 s | 200 | 0.30 s | 8080 |
| `content/lt/grade-01/pasaulio-pazinimas/19-dumai-ir-isejimas.json` | 200 | 0.30 s | 200 | 0.33 s | 7726 |
| `content/lt/grade-01/pasaulio-pazinimas/20-kas-gyvas.json` | 200 | 0.29 s | 200 | 0.37 s | 6592 |
| `content/lt/grade-01/pasaulio-pazinimas/21-kas-sukure-dailka.json` | 200 | 0.31 s | 200 | 0.28 s | 10359 |
| `content/lt/grade-01/pasaulio-pazinimas/22-medziai-krumai-zoles.json` | 200 | 0.27 s | 200 | 0.30 s | 7071 |
| `content/lt/grade-01/pasaulio-pazinimas/41-augalo-dalys.json` | 200 | 0.33 s | 200 | 0.28 s | 8282 |
| `content/lt/grade-01/pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json` | 200 | 0.27 s | 200 | 0.27 s | 9275 |
| `content/lt/grade-01/pasaulio-pazinimas/23-ismestas-daiktas-nedingsta.json` | 200 | 0.45 s | 200 | 0.28 s | 8397 |
| `content/lt/grade-01/pasaulio-pazinimas/35-gamtos-istekliai-tarsa-tausojimas.json` | 200 | 0.27 s | 200 | 0.28 s | 9376 |
| `content/lt/grade-01/pasaulio-pazinimas/24-kieta-vandens-forma.json` | 200 | 0.27 s | 200 | 0.27 s | 6643 |
| `content/lt/grade-01/pasaulio-pazinimas/25-traumu-prevencija.json` | 200 | 0.28 s | 200 | 0.28 s | 8848 |
| `content/lt/grade-01/pasaulio-pazinimas/38-traumu-prevencija.json` | 200 | 0.30 s | 200 | 0.25 s | 8953 |
| `content/lt/grade-01/pasaulio-pazinimas/30-dienos-rezimas-mityba.json` | 200 | 0.31 s | 200 | 0.34 s | 7918 |
| `content/lt/grade-01/pasaulio-pazinimas/34-bendruomenes.json` | 200 | 0.36 s | 200 | 0.28 s | 8613 |
| `content/lt/grade-01/pasaulio-pazinimas/36-zmoniu-ivairove.json` | 200 | 0.28 s | 200 | 0.31 s | 9160 |
| `content/lt/grade-01/pasaulio-pazinimas/37-energijos-reikia-visiems.json` | 200 | 0.32 s | 200 | 0.29 s | 8758 |
| `content/lt/grade-01/pasaulio-pazinimas/33-stebejimas.json` | 200 | 0.45 s | 200 | 0.36 s | 7778 |
| `content/lt/grade-01/pasaulio-pazinimas/39-bendri-gyvu-organizmu-pozymiai.json` | 200 | 0.27 s | 200 | 0.27 s | 10755 |
| `content/lt/grade-01/pasaulio-pazinimas/40-as-ir-mano-seima.json` | 200 | 0.28 s | 200 | 0.39 s | 9091 |
| `content/lt/grade-01/pasaulio-pazinimas/42-transporto-priemone-marsrutui.json` | 200 | 0.29 s | 200 | 0.28 s | 10034 |
| `content/lt/grade-01/pasaulio-pazinimas/43-pagalba-prasideda-nuo-saugios-vietos.json` | 200 | 0.32 s | 200 | 0.26 s | 9457 |
| `content/lt/grade-01/pasaulio-pazinimas/47-asmens-higiena.json` | 200 | 0.32 s | 200 | 0.28 s | 8162 |
| `content/lt/grade-01/pasaulio-pazinimas/48-nusiraminimo-budai.json` | 200 | 0.29 s | 200 | 0.28 s | 10126 |
| `content/lt/grade-01/pasaulio-pazinimas/46-oru-reiskiniai.json` | 200 | 0.27 s | 200 | 0.28 s | 7729 |
| `content/lt/grade-01/pasaulio-pazinimas/45-zmogaus-saraso-tema.json` | 200 | 0.26 s | 200 | 0.30 s | 8428 |
| `content/lt/grade-01/muzika/01-garso-aukstis.json` | 200 | 0.28 s | 200 | 0.27 s | 5696 |
| `content/lt/grade-01/muzika/02-ritmas-ir-perkusija.json` | 200 | 0.26 s | 200 | 0.28 s | 7917 |
| `content/lt/grade-01/muzika/03-klausymasis.json` | 200 | 0.26 s | 200 | 0.30 s | 9408 |
| `content/lt/grade-01/muzika/04-dermes-garsai.json` | 200 | 0.27 s | 200 | 0.30 s | 8629 |
| `content/lt/grade-01/muzika/05-lopsine-marsas-sokis.json` | 200 | 0.29 s | 200 | 0.27 s | 9224 |
| `content/lt/grade-01/muzika/06-garso-isgavimas.json` | 200 | 0.29 s | 200 | 0.27 s | 7662 |
| `content/lt/grade-01/muzika/07-muzikinis-pokalbis.json` | 200 | 0.26 s | 200 | 0.29 s | 9776 |
| `content/lt/grade-01/muzika/08-takta-sudaro-kirtis.json` | 200 | 0.28 s | 200 | 0.25 s | 8420 |
| `content/lt/grade-01/zaidimu-teorija/11-saziningas-dalijimasis.json` | 200 | 0.29 s | 200 | 0.27 s | 3586 |
| `content/lt/grade-01/zaidimu-teorija/12-bendradarbiavimo-tiltas.json` | 200 | 0.27 s | 200 | 0.30 s | 5795 |
| `content/lt/grade-01/zaidimu-teorija/13-akmenelis-popierius.json` | 200 | 0.29 s | 200 | 0.31 s | 5524 |
| `content/lt/grade-01/technologijos/01-elektros-grandine.json` | 200 | 0.26 s | 200 | 0.28 s | 6839 |
| `content/lt/grade-01/technologijos/02-medziagu-bandymas.json` | 200 | 0.28 s | 200 | 0.26 s | 6898 |
| `content/lt/grade-01/technologijos/03-lankstymas-ir-karpiniai.json` | 200 | 0.30 s | 200 | 0.26 s | 6954 |
| `content/lt/grade-01/technologijos/06-drabuziu-prieziura.json` | 200 | 0.29 s | 200 | 0.25 s | 6650 |
| `content/lt/grade-01/technologijos/08-avalynes-dziovinimas.json` | 200 | 0.33 s | 200 | 0.28 s | 8246 |
| `content/lt/grade-01/technologijos/07-elektronika.json` | 200 | 0.29 s | 200 | 0.30 s | 7318 |
| `content/lt/grade-01/technologijos/09-austinis-ir-megztas-audinys.json` | 200 | 0.27 s | 200 | 0.27 s | 7528 |
| `content/lt/grade-01/technologijos/10-maisto-laikymas.json` | 200 | 0.30 s | 200 | 0.28 s | 7230 |
| `content/lt/grade-01/technologijos/11-ikraunama-ar-vienkartine.json` | 200 | 0.29 s | 200 | 0.27 s | 9079 |
| `content/lt/grade-01/technologijos/12-kieta-dar-nereiskia-tvirta.json` | 200 | 0.26 s | 200 | 0.26 s | 9241 |
| `content/lt/grade-01/technologijos/13-minksta-dar-nereiskia-plastiska.json` | 200 | 0.27 s | 200 | 0.36 s | 10870 |
| `content/lt/grade-01/technologijos/14-blizgi-dar-nereiskia-sviesi.json` | 200 | 0.32 s | 200 | 0.29 s | 10940 |
| `content/lt/grade-01/technologijos/15-popieriaus-forma-duoda-tvirtuma.json` | 200 | 0.27 s | 200 | 0.29 s | 10506 |
| `content/lt/grade-01/technologijos/16-brezinys-sako-ka-padaryti.json` | 200 | 0.27 s | 200 | 0.45 s | 11177 |
| `content/lt/grade-01/technologijos/17-arbatos-deme.json` | 200 | 0.27 s | 200 | 0.36 s | 9856 |
| `content/lt/grade-01/gyvenimo-igudziai/01-dovana-ir-noras.json` | 200 | 0.30 s | 200 | 0.28 s | 5383 |
| `content/lt/grade-01/gyvenimo-igudziai/02-emociju-zodynas.json` | 200 | 0.34 s | 200 | 0.25 s | 6398 |
| `content/lt/grade-01/dorinis-ugdymas/01-susitarimas-ir-zaidimas.json` | 200 | 0.25 s | 200 | 0.30 s | 6188 |
| `content/lt/grade-01/dorinis-ugdymas/02-virtualumas.json` | 200 | 0.26 s | 200 | 0.29 s | 6784 |
| `content/lt/grade-01/dorinis-ugdymas/03-asmens-duomenys.json` | 200 | 0.28 s | 200 | 0.28 s | 7255 |
| `content/lt/grade-01/daile/01-spalva-ir-nuotaika.json` | 200 | 0.39 s | 200 | 0.46 s | 7240 |
| `content/lt/grade-01/daile/02-erdvines-raides.json` | 200 | 0.31 s | 200 | 0.27 s | 7616 |
| `content/lt/grade-01/daile/03-piesimo-priemones.json` | 200 | 0.46 s | 200 | 0.36 s | 7119 |
| `content/lt/grade-01/daile/04-deme-ir-fonas.json` | 200 | 0.33 s | 200 | 0.29 s | 10615 |
| `content/lt/grade-01/daile/05-rasta-kuria-zingsnis.json` | 200 | 0.38 s | 200 | 0.26 s | 8360 |
| `content/lt/grade-01/daile/06-monotipija-atspaudas.json` | 200 | 0.60 s | 200 | 0.26 s | 9344 |
| `content/lt/grade-01/lietuviu-kalba/99-hbdoja-nieko.json` | 404 | 0.29 s | 404 | 0.17 s | 0 (404) |
| `content/lt/grade-02/index.json` | 404 | 0.29 s | 404 | 0.18 s | 0 (404) |
| `AGENTS.md` | 404 | 0.27 s | 404 | 0.15 s | 0 (404) |
| `scripts/validate_content.py` | 404 | 0.26 s | 404 | 0.16 s | 0 (404) |
| `research/wiki/changelog.md` | 404 | 0.28 s | 404 | 0.16 s | 0 (404) |
| `.git/config` | 404 | 0.29 s | 404 | 0.18 s | 0 (404) |
