# publikavimo-agentas — 2026-12-15T0623

- paleidimas: #915 (manual)
- trukmė: 682s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ research/wiki/changelog.md
│ @@ -1,6 +1,14 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-15 (06:34) — Publikavimo patikra #915: sutampa 115/115 · gyva svetainė = `1b5add96` = HEAD, garso 9118/9118
│ +
│ +- **Sprendimas: `sutampa` (repo 115 / paskelbta 115).** `python3 scripts/check_published.py --audio-full` → **rc 0**, „✔ Repo ir gyva svetainė sutampa (ID, seka, modulių ir pagrindinių failų baitai, svetainės kodas 19 failų, garso vardai 9118/9118 = baitai ir tekstas, garso dydžiai 9118/9118 = Content-Length (senų ID tvarka nepajudėta — užfiksuota 115/115 žingsnių, lyginta su grade-01 scripts/known_path_order.json (2026-12-14T23:45:19+02:00)), užduočių tapatybė 115/115 modulių užfiksuota, saugyklos raktas suprask:progress:v1 = etalonas (2026-12-14), rėmas 9257 publikuojami failai visi matuoti, gylio nuorodos 2 tikrintos, visos absoliučios, versija 1b5add96, kodo nuorodos su `?v=`: 3/3, JS importai su `?v=`: 25/25)“. `grade-01`: repo 115, gyvai 115. Pervadintas ID (`03-sakinio-tvarka → 03-sakinio-zodziai`) priimtas ir žyma perkeliama; `path_unpinned`, `missing_on_live`, `hidden_locally`, `not_in_path` — nėra.
│ +- **Neišstumta 0.** `git rev-list origin/main..HEAD` tuščias, `git status` švarus; `HEAD` = `origin/main` = `1b5add96`. Kodo nuorodos su `?v=` **3/3** (`main.css?v=1b5add96`, `app.js?v=1b5add96` — matuota tiesioginiu `curl`), JS importai **25/25**, svetainės kodas **19** failų, aprėptis **9257** publikuojami failai. Garsas: **9118/9118** pasiekiami ir tokio pat dydžio (`Content-Length` = diskas), vardo maišas **9118/9118** = baitai IR tekstas. Maršruto tvarka **115/115** žingsnių (`check_published.py --no-bytes --path-order` → rc 0), užduočių tapatybė **115/115** modulių, saugyklos raktas `suprask:progress:v1` = etalonas.
│ +- **HTTP (šio bėgimo realios užklausos):** `matematika/04-skaiciu-tiese.json` **200** · `lietuviu-kalba/03-sakinio-zodziai.json` **200** · `pasaulio-pazinimas/46-oru-reiskiniai.json` **200** · **neigiama kontrolė** `pasaulio-pazinimas/99-nera.json` **404**.
│ +- **Deploymentas:** `pages.yml` prie `1b5add96` — **success** (`49460969493`, 1m3s). `validate.yml` @`1b5add96` — **failure** (`49460969325`, 11m29s): 16 iš 18 vartų praėjo, raudoni lieka „Zondai (be tinklo)“ ir „Programos padengties eilė“ — tai #106266 generatoriaus klaida (komentarų lentelė skaitoma kaip programos pozicijos), ne svetainės defektas; svetainė publikuota su tuo pačiu commit'u.
│ +- **Failai:** šis įrašas. `content/**`, `assets/**`, `scripts/**`, `docs/**`, `.github/**` — **neliesti**; joks modulio ID nepakeistas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-14 (23:52) — Publikavimo patikra #908: sutampa 115/115 · keturi moduliai buvo už maršruto sutarties, o CI vartas tris commit'us baudė teisingą darbą
│
Ataskaita (#915, publikavimo-agentas)

check_published.py (--audio-full, rc 0):
  Repo:       115 modulių (grade-01, live)
  Paskelbta:  115 modulių (grade-01: repo 115, gyvai 115)
  Neišstumta: 0 (`HEAD` = `origin/main` = `1b5add96`, working tree clean)
  Garsas:     9118/9118 pasiekiami, dydžiai 9118/9118 = Content-Length, vardo maišas 9118/9118 = baitai ir tekstas
  Kodo nuorodos su `?v=`: 3/3 · JS importai: 25/25 · svetainės kodas 19 failų · aprėptis 9257 publikuojami failai
  Maršruto tvarka: 115/115 užfiksuota (`--path-order` rc 0) · užduočių tapatybė 115/115 · saugyklos raktas `suprask:progress:v1` = etalonas
  ✔ „Repo ir gyva svetainė sutampa“

HTTP (realios užklausos):
  content/lt/grade-01/matematika/04-skaiciu-tiese.json → 200
  content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json → 200
  content/lt/grade-01/pasaulio-pazinimas/46-oru-reiskiniai.json → 200
  (neigiama kontrolė: pasaulio-pazinimas/99-nera.json → 404)

Deploymentas: pages.yml @1b5add96 success (49460969493); index.html `?v=1b5add96` = HEAD.
validate.yml @1b5add96 failure: 16/18 vartų — raudoni „Zondai (be tinklo)“ ir „Programos padengties eilė“, tai atviras #106266 generatoriaus defektas, ne svetainės.

SPRENDIMAS: sutampa (repo 115 / paskelbta 115). Pakeistas tik research/wiki/changelog.md (naujas #915 įrašas viršuje); content/, assets/, scripts/, docs/, .github/ neliesti. `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų, kurių tikslas būtų šio vaidmens failas, neįgyvendinau.

## klaidos

```
session_id: local-4717ccf6a945b15c4ae82135610fa90457542d36b2f8b42eaa5899cd869899be
```
