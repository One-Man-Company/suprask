# publikavimo-agentas — 2026-12-14T1602

- paleidimas: #900 (manual)
- trukmė: 1142s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/check_published.py
│ @@ -1494,6 +1494,124 @@
│      when = entry.get("accepted_at") or "?"
│      return {"seq": seq, "label": f"scripts/known_path_order.json ({when})",
│              "note": entry.get("note", "")}
│ +
│ +
│ +def pinned_sequence_at(grade: int, rev: str) -> list[str] | None:
│ +    """Klasės seka iš `scripts/known_path_order.json` **git revizijoje** `rev`.
│ +
│ +    `sequence_at()` čia netinka: jis skaito `path.json` formą (aukščiausias
│ +    raktas `sequence`), o užfiksuotoje sekoje yra `grades.<nr>.sequence`.
│ +    Grąžinama `None`, kai revizijoje failo nėra arba įrašo nėra — tai
│ +    „nėra su kuo lyginti“, o ne „tuščia seka“ (LL-37).
│ +    """
│ +    try:
│ +        rel = PATH_ORDER.resolve().relative_to(ROOT.resolve()).as_posix()
│ +    except (OSError, ValueError):
│ +        return None
│ +    try:
│ +        blob = subprocess.run(
│ +            ["git", "show", f"{rev}:{rel}"],
│ +            cwd=ROOT, capture_output=True, text=True, timeout=30,
│ +        ).stdout
│ +        if not blob.strip():
│ +            return None
│ +        entry = (json.loads(blob).get("grades") or {}).get(str(grade))
│ +        if not isinstance(entry, dict):
│ +            return None
│ +        seq = [m for m in entry.get("sequence") or [] if isinstance(m, str) and m]
│ +        return seq or None
│ +    except Exception:  # noqa: BLE001
│ +        return None
│ +
│ +
│ +def pin_previous(grade: int, current_seq: list[str], limit: int = 12) -> dict:
│ +    """Ankstesnė užfiksuotos sekos versija, kuri **skiriasi** nuo dabartinės.
│ +
│ +    Kodėl git istorija, o ne dabartinis užfiksuotas sąrašas (#105013, LL-36).
│ +    `inserted_midsequence()` lygina `path.json` su **dabartiniu**
│ +    `scripts/known_path_order.json`. Kai tas pats commit'as ir įterpia modulį
│ +    į vidurį, ir perrašo užfiksuotą seką, įterpimas tampa neišmatuojamas:
│ +    2026-12-14 (#892, `7e501250`) `44-augalas-naudingas-ne-tik-maistu`
│ +    atsidūrė 31 vietoje iš 111, o po to vartai rodė
│ +    `path_inserted_midsequence []` ir „senų ID tvarka nepajudėta“. Faktas
│ +    liko tik laisvoje `path_order_note` pastaboje, kurią parašė pats kūrėjas,
│ +    tad vėlesnis matavimas jo neberanda (LL-36). Todėl lyginama su ankstesne
│ +    **git** versija: imama pirmoji nuo viršaus, kurios seka skiriasi nuo
│ +    dabartinės. Taip pat veikia, kai užfiksuotas failas dar necommitintas —
│ +    tada pirmasis skirtumas yra būtent necommitintas pakeitimas.
│ +
│ +    `looked` — kiek versijų perskaityta. Be jo „nėra su kuo lyginti“ būtų
│ +    tvirtinimas apie istoriją, kurios nepamatėme (LL-37).
│ +    """
│ +    out: dict = {"seq": [], "rev": "", "when": "", "checked": False,
│ +                 "note": "", "looked": 0}
│ +    try:
│ +        rel = PATH_ORDER.resolve().relative_to(ROOT.resolve()).as_posix()
│ +    except (OSError, ValueError):
│ +        out["note"] = "užfiksuotos sekos failas ne repo kataloge — ankstesnės versijos nėra"
│ +        return out
│ +    try:
│ +        log = subprocess.run(
│ +            ["git", "log", f"-n{int(limit)}", "--format=%H%x09%cI", "--", rel],
│ +            cwd=ROOT, capture_output=True, text=True, timeout=30,
│ +        )
│ +    except Exception as exc:  # noqa: BLE001
│ +        out["note"] = f"git istorija neperskaityta ({type(exc).__name__})"
│ +        return out
│ +    if log.returncode != 0:
│ +        out["note"] = "git istorija neperskaityta (git log baigėsi klaida)"
│ +        return out
│ +    rows = [ln.split("\t") for ln in log.stdout.splitlines() if "\t" in ln]
│ +    if not rows:
│ +        out["note"] = "nė vienas commit'as nelietė užfiksuotos sekos — ankstesnės versijos nėra"
│ +        return out
│ +    for sha, when in rows[:int(limit)]:
│ +        seq = pinned_sequence_at(grade, sha)
│ +        out["looked"] += 1
│ +        if not seq or seq == current_seq:
│ … omitted 46 diff line(s) across 1 additional file(s)/section(s)
│ scripts/check_published.py
│ @@ -1751,6 +1751,17 @@
│          "path_reordered": [],
│          "path_inserted_midsequence": [],
│          "path_unpinned": [],
│ +        # Įterpimas, kurį paslėpė pats sekos užfiksavimas (#105013). Atskiri
│ +        # raktai, o ne `path_inserted_midsequence` pratęsimas: to lauko
│ +        # reikšmė yra sutartis su zondais ir CI, o čia matuojama kita aibė —
│ +        # skirtumas tarp **dabartinės** užfiksuotos sekos ir ankstesnės jos
│ +        # git versijos.
│ +        "path_pin_inserted": [],
│ +        "path_pin_history_rev": "",
│ +        "path_pin_history_when": "",
│ +        "path_pin_history_checked": False,
│ +        "path_pin_history_note": "",
│ +        "path_pin_history_looked": 0,
│          # Kiek žingsnių iš viso yra (aprėpties vardiklis). Be jo pranešimas
│          # galėtų pasakyti „17 neaprėpta“, o skaitytojas nežinotų, iš kiek.
│          "path_order_steps": len(current_seq),
│ @@ -1759,6 +1770,10 @@
│      }
│      if baseline.get("note"):
│          out["path_order_note"] = baseline["note"]
│ +    # Matuojama NEPRIKLAUSOMAI nuo to, ar yra su kuo lyginti `path.json`:
│ +    # užfiksuotos sekos istorija gyvena savo gyvenimą, o būtent jos
│ +    # perrašymas paslėpė #892 įterpimą.
│ +    out.update(pin_inserted(grade, current_seq))
│      base = baseline.get("seq") or []
│      if not base:
│          # Be bazės `unpinned_ids()` pavadintų visus ID „neužfiksuotais“, o tai
│ scripts/check_published.py
│ @@ -1773,12 +1773,12 @@
│      # Matuojama NEPRIKLAUSOMAI nuo to, ar yra su kuo lyginti `path.json`:
│      # užfiksuotos sekos istorija gyvena savo gyvenimą, o būtent jos
│      # perrašymas paslėpė #892 įterpimą.
│ -    out.update(pin_inserted(grade, current_seq))
│      base = baseline.get("seq") or []
│      if not base:
│          # Be bazės `unpinned_ids()` pavadintų visus ID „neužfiksuotais“, o tai
│          # būtų teiginys apie sąrašą, kurio nematėme (LL-37). Apie tai jau
│          # pasako `path_order_note` / `path_order_checked`.
│ +        out.update(pin_inser

… PRALEISTA 13288 SIMBOLIŲ IŠ 31288 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00900/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

 per_grade
│ +            if g.get("path_pin_history_when")),
│          # Sudedama, o ne imamas didžiausias: `path_unpinned` irgi sulietas iš
│          # visų klasių, tad vardiklis turi būti tos pačios aibės (LL-21 —
│          # skaičius turi atitikti matavimą, o ne būti „gražesnis“).
│ research/wiki/changelog.md
│ @@ -1,6 +1,18 @@
│  # Changelog
│
│  Kiekvienas žinių bazės pakeitimas — vienas įrašas. Naujausi viršuje. Formatas: data · failas · kas pasikeitė · kodėl.
│ +
│ +## 2026-12-14 (16:20) — Publikavimo patikra #900: sutampa 111/111 · įrankis dabar matuoja įterpimą, kurį buvo paslėpęs pats sekos užfiksavimas (#105013)
│ +
│ +- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas) → **rc 0**, **repo 111 / paskelbta 111** (`grade-01`: repo 111, gyvai 111), sėkmės eilutė „✔ Repo ir gyva svetainė sutampa“. Papildomas bėgimas `--json --no-bytes` → `verdict {"ok": true, "reasons": [], "label": "sutampa"}`, rc 0. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `live_missing`, `live_gone`, `missing_in_repo`, `stale`/`stale_unknown`/`stale_unmeasured`, `sim_unreachable`, `task_identity_changed`, `task_identity_unpinned` — visi **[]**; `path_differs false`.
│ +- **Neišstumta 0.** `unpushed_commits 0`, `behind_commits 0`, `published_changed []`, `deploy_pending false`. `live_version` = `repo_version` = **`4acf7421`** = `git rev-parse HEAD` = `origin/main`. Kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, svetainės kodas **19** failų; aprėptis **8891** publikuojamas failas, `unmeasured []`. Garsas **8756/8756** pasiekiami, dydžiai 8756/8756, vardo maišas = baitai IR tekstas; užduočių tapatybė užfiksuota 111/111 modulių.
│ +- **HTTP (realios užklausos šiame bėgime, 16:19):** `content/lt/grade-01/index.json` **200** (38 317 B) · `pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json` **200** (9 094 B) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B) · kontrolė `pasaulio-pazinimas/99-nera.json` **404** (matavimas skiria 200 nuo 404).
│ +- **Kodas, kuris pasikeitė šiame paleidime (ne turinys): `scripts/check_published.py`** — įgyvendintas pasiūlymas **#105013**. Pridėtos `pinned_sequence_at()` (klasių seka iš `scripts/known_path_order.json` **git revizijoje**), `pin_previous()` (pirmoji nuo viršaus užfiksuotos sekos versija, kuri **skiriasi** nuo dabartinės; `looked` skaičiuoja, kiek versijų perskaityta) ir `pin_inserted()` (įterpimas su **vieta ir kaimynu**). Nauji raktai — `path_pin_inserted`, `path_pin_history_rev|when|checked|note|looked` — rodomi ir numatytajame pranešime, ir CI režime `--path-order`, ir `--json`. Senasis `path_inserted_midsequence` **nekeistas**: jis yra sutartis su zondais ir CI, o čia matuojama kita aibė (skirtumas tarp **dviejų** užfiksuotų versijų).
│ +- **Ką jis dabar parodo (matuota, ne perskaityta iš praeities ataskaitos):** `python3 scripts/check_published.py --path-order` → rc 0 ir eilutė „Užfiksuota seka buvo perrašyta tame pačiame pakeitime ir paslėpė įterpimą (lyginta su **a6fe6032**, 2026-12-13): `44-augalas-naudingas-ne-tik-maistu` — **31 vieta iš 111, prieš `01-spalva-ir-nuotaika`**“. Tai įterpimas, apie kurį #897 bėgimas galėjo pasakyti tik iš kūrėjo `path_order_note` prozos, nes `scripts/known_path_order.json` buvo perrašytas tame pačiame commite (`7e501250`, #892, 09:30:24). `path_inserted_midsequence` lieka tuščias sąmoningai — jis lygina su jau perrašytu sąrašu.
│ +- **Klaida, rasta ir ištaisyta tame pačiame darbe (LL-21 forma):** pirmas pilnas šio paleidimo bėgimas atspausdino „lyginta su **?**, “ — pranešimo duomenų objektui trūko `path_pin_history_rev`/`_when` raktų, nors pats matavimas juos turėjo. Sutaisius ir pakartojus pilną bėgimą, eilutė rodo `a6fe6032, 2026-12-13`; skaičiai (111/111, `4acf7421`, 8756/8756) nepakito.
│ +- **Vartai ir zondai:** `probe_path_order` **43/43** (nauji M1–M3 stato **hermetinį** laikiną git repo — du commit'ai: seka, tada įterpimas į vidurį IR tos pačios sekos perrašymas; M1 neigiama kontrolė rodo, kad senasis matavimas tikrai nemato, M2 — kad naujasis mato su vieta, M3 — kad bazė be git istorijos yra „neišmatuota“, o ne „įterpimo nebuvo“) · `probe_check_published` **15/15** · `probe_publish_sets` **63/63** · `validate_content.py --grade 1 --strict` → **0 klaidų, 0 įspėjimų** · `check_registry.py --grade 1` → 9 kryptys, index **111** / failai **111** / **495** užduotys (optional 111) / sim **111** / path **111**, našlaičiai **0** · `--accept-order` sausa eiga → „seka jau aprėpia visus 111 ID“, rc 0.
│ +- **Pamoka:** įrašyta **LL-323** „Bazė, perrašyta tame pačiame pakeitime, lygina būseną su savimi“ (`research/wiki/guidelines/pamokos.md`) — tai LL-36 šeima, bet pjūvis kitas: įrodymas faile liko, tik **palyginimo bazė** buvo perrašyta tame pačiame commite, tad vartas ėmė lyginti būseną su savimi.
│ +- **Failai:** šis įrašas, `scripts/check_published.py`, `scripts/probe_path_order.py`, `research/wiki/guidelines/pamokos.md`, `agents/state.json` `last_publish_check_900` (šis failas `.gitignore`e). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**`, `agents/run.py` — **neliesti**; joks modulio ID nepakeistas ir nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-14 (12:05) — Publikavimo patikra #897: sutampa 111/111 · gyva svetainė = `cd9ec69d` = HEAD · naujas modulis viduryje sekos, bet tvarka nepajudėta
│
│ research/wiki/changelog.md
│ @@ -4,7 +4,7 @@
│
│  ## 2026-12-14 (16:20) — Publikavimo patikra #900: sutampa 111/111 · įrankis dabar matuoja įterpimą, kurį buvo paslėpęs pats sekos užfiksavimas (#105013)
│
│ -- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas) → **rc 0**, **repo 111 / paskelbta 111** (`grade-01`: repo 111, gyvai 111), sėkmės eilutė „✔ Repo ir gyva svetainė sutampa“. Papildomas bėgimas `--json --no-bytes` → `verdict {"ok": true, "reasons": [], "label": "sutampa"}`, rc 0. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `live_missing`, `live_gone`, `missing_in_repo`, `stale`/`stale_unknown`/`stale_unmeasured`, `sim_unreachable`, `task_identity_changed`, `task_identity_unpinned` — visi **[]**; `path_differs false`.
│ +- **Sprendimas: `sutampa`.** `python3 scripts/check_published.py` (numatytasis režimas: baitai + visas garsas) → **rc 0**, **repo 111 / paskelbta 111** (`grade-01`: repo 111, gyvai 111), sėkmės eilutė „✔ Repo ir gyva svetainė sutampa“. Papildomas bėgimas `--json --no-bytes` → `verdict {"ok": true, "reasons": [], "label": "sutampa"}`, rc 0. `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `live_missing`, `live_gone`, `missing_in_repo`, `stale`/`stale_unknown`/`stale_unmeasured`, `sim_unreachable`, `task_identity_changed`, `task_identity_unpinned` — visi **[]**; `path_differs []`.
│  - **Neišstumta 0.** `unpushed_commits 0`, `behind_commits 0`, `published_changed []`, `deploy_pending false`. `live_version` = `repo_version` = **`4acf7421`** = `git rev-parse HEAD` = `origin/main`. Kodo nuorodos su `?v=` **3/3**, JS importai **25/25**, svetainės kodas **19** failų; aprėptis **8891** publikuojamas failas, `unmeasured []`. Garsas **8756/8756** pasiekiami, dydžiai 8756/8756, vardo maišas = baitai IR tekstas; užduočių tapatybė užfiksuota 111/111 modulių.
│  - **HTTP (realios užklausos šiame bėgime, 16:19):** `content/lt/grade-01/index.json` **200** (38 317 B) · `pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json` **200** (9 094 B) · `matematika/04-skaiciu-tiese.json` **200** (4 984 B) · kontrolė `pasaulio-pazinimas/99-nera.json` **404** (matavimas skiria 200 nuo 404).
│  - **Kodas, kuris pasikeitė šiame paleidime (ne turinys): `scripts/check_published.py`** — įgyvendintas pasiūlymas **#105013**. Pridėtos `pinned_sequence_at()` (klasių seka iš `scripts/known_path_order.json` **git revizijoje**), `pin_previous()` (pirmoji nuo viršaus užfiksuotos sekos versija, kuri **skiriasi** nuo dabartinės; `looked` skaičiuoja, kiek versijų perskaityta) ir `pin_inserted()` (įterpimas su **vieta ir kaimynu**). Nauji raktai — `path_pin_inserted`, `path_pin_history_rev|when|checked|note|looked` — rodomi ir numatytajame pranešime, ir CI režime `--path-order`, ir `--json`. Senasis `path_inserted_midsequence` **nekeistas**: jis yra sutartis su zondais ir CI, o čia matuojama kita aibė (skirtumas tarp **dviejų** užfiksuotų versijų).
ĮGYVENDINTA: #105013

SPRENDIMAS: **sutampa** (turinys nepakitęs: repo 111 / paskelbta 111). Atskirai šiame paleidime įgyvendintas eilės pasiūlymas **#105013** (įrankio matavimas, ne turinys).

check_published.py (numatytasis režimas: baitai + visas garsas), rc 0
```
Repozitorija: 111 moduliai
Klasės:       grade-01 (statusas „live“ iš content/lt/grades.json)
Paskelbta:    111 moduliai
  · grade-01: repo 111, gyvai 111
Garsas: patikrinta 8756 iš 8756 (visi) — visi pasiekiami
  dydis: 8756 iš 8756 — visi tokio pat dydžio (diskas = Content-Length)
Garso vardai: 8756 iš 8756 — vardo maišas = baitų maišas IR priekis = teksto maišas
✔ Repo ir gyva svetainė sutampa (… versija 4acf7421, kodo nuorodos su ?v=: 3/3, JS importai su ?v=: 25/25)
rc=0
```
Neišstumta **0**: `unpushed_commits 0`, `behind_commits 0`, `published_changed []`, `deploy_pending false`; `missing_on_live`, `hidden_locally`, `not_in_path`, `orphan_files`, `lost_grades`, `live_missing`, `live_gone`, `missing_in_repo`, `stale*`, `sim_unreachable`, `task_identity_changed`, `task_identity_unpinned` — visi `[]`; `verdict {"ok": true, "reasons": [], "label": "sutampa"}`. Gyva versija = repo versija = `4acf7421` = HEAD = origin/main (gyvai matuota: index.html 2× `?v=4acf7421`, 404.html 1×).

HTTP (realios užklausos 16:19)
```
content/lt/grade-01/index.json                                       200  38 317 B
pasaulio-pazinimas/44-augalas-naudingas-ne-tik-maistu.json           200   9 094 B
matematika/04-skaiciu-tiese.json                                     200   4 984 B
pasaulio-pazinimas/99-nera.json (neigiama kontrolė)                  404
```

KAS PAKEISTA (failai repo)
- `scripts/check_published.py` (+211): `pinned_sequence_at()`, `pin_previous()`, `pin_inserted()` — užfiksuota seka dabar lyginama ir su **ankstesne jos git versija**, tad įterpimas, atliktas tame pačiame commite kaip `known_path_order.json` perrašymas, nebeišnyksta. Nauji raktai `path_pin_inserted` / `path_pin_history_*` rodomi numatytame pranešime, CI režime `--path-order` ir `--json`. Senasis `path_inserted_midsequence` nekeistas (sutartis su zondais).
- Matuota tikrame repo: `--path-order` → rc 0 ir „Užfiksuota seka buvo perrašyta tame pačiame pakeitime ir paslėpė įterpimą (lyginta su **a6fe6032**, 2026-12-13): `44-augalas-naudingas-ne-tik-maistu` — 31 vieta iš 111, prieš `01-spalva-ir-nuotaika`“ — tai, ką #897 galėjo pasakyti tik iš kūrėjo prozos.
- `scripts/probe_path_order.py` (+81): M1–M3 su **hermetiniu** laikinu git repo — M1 neigiama kontrolė (senasis matavimas tikrai nemato), M2 (naujasis mato su vieta), M3 (bazė be istorijos = „neišmatuota“, ne „įterpimo nebuvo“). **43/43**.
- `research/wiki/changelog.md` — šio paleidimo įrašas; `research/wiki/guidelines/pamokos.md` — nauja pamoka **LL-323** („Bazė, perrašyta tame pačiame pakeitime, lygina būseną su savimi“).
- `agents/state.json` `last_publish_check_900` (gitignore'intas). `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**`, `agents/run.py` neliesti; joks ID nepakeistas, nieko nešalinta, jokio `git push`.

Kitos patikros: `probe_check_published` 15/15 · `probe_publish_sets` 63/63 · `validate_content --grade 1 --strict` 0/0 · `check_registry --grade 1` 111/111/495/111, našlaičiai 0 · `--accept-order` sausa eiga „seka jau aprėpia visus 111 ID“ · `--scope` rc 0 · `check_docs_facts` 0/0.

Radinys kelyje: pirmas pilnas bėgimas atspausdino „lyginta su ?, “ (pranešimo objektui trūko `path_pin_history_rev/_when`); ištaisyta ir pakartota pilnu bėgimu — skaičiai tie patys, eilutė rodo `a6fe6032, 2026-12-13`.

## klaidos

```
session_id: local-fc65086e691153cde0908c88565105cb924a18c89fd0660b87465baae679b4f7
```
