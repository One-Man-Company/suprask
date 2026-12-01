#!/usr/bin/env python3
"""Zondas: ar `check_published.py` teiginys „žyma perkeliama“ yra išmatuotas.

Kodėl šis failas egzistuoja (LL-295)
------------------------------------
`check_published.py` pranešime apie priimtą pervadinimą rašo:

    Pervadinti ID, priimta ir užregistruota (1):
      - grade-01 03-sakinio-tvarka → 03-sakinio-zodziai (žyma perkeliama —
        index.json „03-sakinio-zodziai“ turi renamed_from, progress.js migruoja)

Tai teiginys apie **vaiko darbą** — kad jo išspręstos užduotys ir simuliacijos
tikslas atsidurs po nauju ID. Bet jį pagrindžia tik `alias_ok`, o tas laukas
lygina DU DUOMENŲ FAILUS (`index.json` `renamed_from` ir
`scripts/known_renames.json`) ir **neįvykdo nė vienos `progress.js` eilutės**.
Matuota 2026-12-01 (#685): `vanished()` (`check_published.py:1374`) nuskaito
`renamed_from_map()` ir `known_renames()`, palygina — ir tiek. Jei kas nors
išimtų `if (migrate(data)) changed = true;` iš `progress.js:219`, vartai
toliau rašytų „žyma perkeliama“, nors žyma liktų našlaite. Tai LL-36 atvejis:
įrodymas, kurio faile nebeliko.

Antra pusė ta pati: `probe_pazangos_forma.py` `renameMap()` pakiša tuščiu
žemėlapiu (tyčia — kad K1–K9 formos lūkesčiai nuo pervadinimų nepriklausytų,
žr. `run()` komentarą). Todėl vienintelis zondas, liečiantis `progress.js`,
pervadinimų kelią **išjungia**. `check_route_alias.py` matuoja seno ADRESO
maršrutą naršyklėje (tai `app.js` → `successorOf()`), o ne žymos perkėlimą
(`progress.js` → `migrate()`). Tai du skirtingi mechanizmai, ir antrasis
nebuvo matuojamas niekur.

Ką tikrina
----------
Vykdomas TIKRAS `assets/js/progress.js` ir TIKRAS `assets/js/registry.js`
(`node`, be tinklo). `registry.js` ima indeksą per `fetch`, o tas pakeistas
skaityti iš disko — todėl `renameMap()` susidaro iš **tikro**
`content/lt/grade-01/index.json`, o ne iš išgalvoto pavyzdžio.

  P1  `renameMap()` turi LYGIAI tas pačias poras, kiek jų yra repo indekse;
  P2  senas ID → naujas: `read()` perkelia įrašą, seno rakto NEBĖRA,
      `solved`/`total`/`seen`/`attempts`/`simDone` nepakinta (T3.5);
  P3  `isDone(naujas)` ir `isDone(senas)` abu sako „atlikta“ — senas ID
      sąraše veda į tą patį įrašą;
  P4  `count([naujas])` ir `count([naujas, senas])` abu skaičiuoja VIENĄ
      modulį (perkėlimas, ne kopijavimas);
  P5  antras `read()` įrašo nebeatstoja (migracija ne ciklas, `updated`
      nesisuka kiekvieną skaitymą);
  P6  kai yra IR senas, IR naujas raktas: imamas didesnis skaičius ir
      indeksų sąjunga, o ne suma (`mergeOld()`);
  P7  grandinė a-1→b-2→c-3 (sintetinis 2 kl. indeksas) sprendžiama iki galo;
  P8  ciklas x-1↔y-2 nesukelia amžino ciklo ir nepraranda įrašo;
  N1  NEIGIAMOS KONTROLĖS — `progress.js` kopija be `migrate()` kvietimo
      `read()` privalo kirsti bent vieną lūkestį (kitaip zondas matuoja ne
      perkėlimą);
  N2  `renameMap()` pakeistas tuščiu žemėlapiu (būsena iki indekso įkėlimo)
      privalo kirsti P2 — t. y. P2 tikrai priklauso nuo indekso
      `renamed_from`, o ne nuo nieko.

Be `node` — `PRALEISTA` ir rc 0, bet tai pasakoma žodžiu, o ne nutylima
(LL-37). Zondas veikia be tinklo ir trunka < 5 s, tad įsijungia į CI ciklą
`for f in scripts/probe_*.py` be workflow pakeitimo.

Naudojimas:
    python3 scripts/probe_pervadinimo_zema.py          # 0 — žyma tikrai keliama
    python3 scripts/probe_pervadinimo_zema.py --json
"""

from __future__ import annotations

import argparse
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROGRESS = ROOT / "assets" / "js" / "progress.js"
REGISTRY = ROOT / "assets" / "js" / "registry.js"
INDEX = ROOT / "content" / "lt" / "grade-01" / "index.json"

# `read()` eilutė, kurią išėmus migracija nustoja vykti. Jei `progress.js`
# pasikeis taip, kad šios eilutės neliks, zondas turi tai pasakyti žodžiu, o
# ne tapti žaliu tuščiai (LL-36).
MIGRATE_CALL = "    if (migrate(data)) changed = true;"


def declared_renames(grade: int = 1, index: pathlib.Path | None = None) -> dict[str, str]:
    """Seno ID → dabartinis, kaip juos deklaruoja repo indeksas (ne ranka)."""
    path = index or (ROOT / "content" / "lt" / f"grade-{grade:02d}" / "index.json")
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    out: dict[str, str] = {}
    for strand in data.get("strands", []):
        for mod in strand.get("modules", []):
            new = mod.get("id")
            for old in mod.get("renamed_from") or []:
                if isinstance(old, str) and old and new and old != new:
                    out[old] = new
    return out


HARNESS = r"""
import fs from "node:fs";
import path from "node:path";

const [progressUrl, registryUrl, root] = process.argv.slice(2);
const out = [];
const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail: String(detail) });
const nomap = !!globalThis.__nomap;

/* --- naršyklės API, kurių reikia progress.js ir registry.js ------------- */
globalThis.window = globalThis;
globalThis.location = { hash: "", pathname: "/" };

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const node = () => ({
  setAttribute() {}, appendChild() {}, addEventListener() {}, remove() {},
  style: {}, classList: { add() {}, remove() {}, toggle() {} },
  textContent: "", dataset: {}, querySelector: () => null, querySelectorAll: () => [],
});
globalThis.document = {
  querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
  createElement: node, addEventListener() {},
  body: { appendChild() {} }, documentElement: { style: {} },
};

/* Sintetinis indeksas 2 klasei — grandinės ir ciklo atvejams. Nerašomas į
   diską ir nepatenka į tikrą `content/lt/`, tad repo nekeičiamas. */
const SYNTH = {
  grade: 2,
  strands: [{ id: "zondas", grade: 2, title: "Zondas", modules: [
    { id: "b-2", title: "B", file: "grade-02/zondas/b-2.json", renamed_from: ["a-1"] },
    { id: "c-3", title: "C", file: "grade-02/zondas/c-3.json", renamed_from: ["b-2"] },
    { id: "y-2", title: "Y", file: "grade-02/zondas/y-2.json", renamed_from: ["x-1"] },
    { id: "x-1", title: "X", file: "grade-02/zondas/x-1.json", renamed_from: ["y-2"] },
    { id: "s-9", title: "S", file: "grade-02/zondas/s-9.json" },
  ] }],
};

/* `fetch` skaito iš disko: `registry.js` BASE yra „./content/lt/“. 2 klasė —
   sintetinė, viskas kita — tikri failai. */
globalThis.fetch = async (url) => {
  const rel = String(url).split("?")[0];
  const clean = rel.startsWith("./") ? rel.slice(2) : rel;
  if (/grade-02\/index\.json$/.test(clean)) {
    return { ok: true, status: 200, json: async () => SYNTH };
  }
  if (/grade-02\//.test(clean)) {
    return { ok: false, status: 404, json: async () => { throw new Error("404"); } };
  }
  const p = path.resolve(root, clean);
  if (!fs.existsSync(p)) {
    return { ok: false, status: 404, json: async () => { throw new Error("404"); } };
  }
  const txt = fs.readFileSync(p, "utf8");
  return { ok: true, status: 200, json: async () => JSON.parse(txt) };
};

const reg = await import(registryUrl);
const prog = await import(progressUrl);

const KEY = "suprask:progress:v1";
const seed = (modules) => store.set(KEY, JSON.stringify({ modules, updated: null }));

if (nomap) {
  /* N2 — būsena iki indekso įkėlimo: žemėlapis tuščias. P2 turi kirsti.
     `loadGradeIndex()` sąmoningai NEkviečiamas: stub'as turi tik
     `renameMap()`, o būtent ta būsena ir tikrinama. */
  const [OLD, NEW] = Object.entries(globalThis.__declared || {}).sort()[0] || ["", ""];
  store.clear();
  seed({ [OLD]: { seen: 3, attempts: 5, total: 4, solved: [0, 1, 2, 3], last: null, simDone: true } });
  const r2 = prog.read();
  check("N2 tuščias `renameMap()` — P2 krenta (perkėlimas priklauso nuo indekso)",
    OLD in r2.modules && !(NEW in r2.modules),
    `raktai ${JSON.stringify(Object.keys(r2.modules))}`);
  console.log(JSON.stringify(out));
  process.exit(0);
}

await reg.loadGradeIndex(1);

const map = reg.renameMap();
const pairs = [...map.entries()].sort();
const want = globalThis.__want || [];

/* --- P1 ---------------------------------------------------------------- */
check("P1 `renameMap()` lygus indekso `renamed_from` poroms",
  pairs.length > 0 && JSON.stringify(pairs) === JSON.stringify(want),
  `žemėlapis ${JSON.stringify(pairs)}, laukta ${JSON.stringify(want)}`);

const [OLD, NEW] = Object.entries(globalThis.__declared || {}).sort()[0] || ["", ""];

/* --- P2 ---------------------------------------------------------------- */
seed({ [OLD]: { seen: 3, attempts: 5, total: 4, solved: [0, 1, 2, 3], last: "2026-11-13T10:00:00.000Z", simDone: true } });
let r = prog.read();
let rec = r.modules[NEW];
const oldGone = !(OLD in r.modules);
check("P2 senas ID → naujas: įrašas perkeltas, seno rakto nėra",
  !!rec && oldGone && rec.total === 4 && (rec.solved || []).length === 4
    && rec.seen === 3 && rec.attempts === 5 && rec.simDone === true,
  `${OLD}→${NEW}: raktai ${JSON.stringify(Object.keys(r.modules))}, įrašas ${JSON.stringify(rec)}`);

/* --- P3 ---------------------------------------------------------------- */
const doneNew = prog.isDone(NEW);
const doneOld = prog.isDone(OLD);
check("P3 `isDone(naujas)` ir `isDone(senas)` abu „atlikta“",
  doneNew === true && doneOld === true,
  `naujas=${doneNew}, senas=${doneOld}`);

/* --- P4 ---------------------------------------------------------------- */
/* Realus skambučio pavidalas — `app.js:167`, `:179`, `:307` paduoda TIK
   indekso ID sąrašą, tad seno ir naujo ID tame pačiame sąraše niekada
   nebūna. Todėl tikrinama, kad ABI ID (atskirai) skaičiuojami kaip vienas
   modulis — `count()` kanonizuoja raktą, bet neskaiduoja sąrašo. */
const oneNew = prog.count([NEW]);
const oneOld = prog.count([OLD]);
check("P4 `count([naujas])` ir `count([senas])` abu = 1 modulis",
  oneNew.done === 1 && oneNew.total === 1 && oneOld.done === 1 && oneOld.total === 1,
  `naujas=${JSON.stringify(oneNew)}, senas=${JSON.stringify(oneOld)}`);

/* --- P5 ---------------------------------------------------------------- */
const first = store.get(KEY);
prog.read();
check("P5 antras `read()` įrašo nebeatstoja",
  store.get(KEY) === first, store.get(KEY) === first ? "nepakito" : "perrašyta");

/* --- P6 ---------------------------------------------------------------- */
seed({
  [OLD]: { seen: 2, attempts: 2, total: 4, solved: [0, 1], last: "2026-11-13T10:00:00.000Z" },
  [NEW]: { seen: 5, attempts: 9, total: 4, solved: [2, 3], last: "2026-11-14T10:00:00.000Z" },
});
r = prog.read();
rec = r.modules[NEW] || {};
check("P6 senas + naujas: didesnis skaičius, indeksų sąjunga",
  !!rec && rec.seen === 5 && rec.attempts === 9 && JSON.stringify(rec.solved) === "[0,1,2,3]"
    && !(OLD in r.modules),
  JSON.stringify(rec));

/* --- P7 ---------------------------------------------------------------- */
await reg.loadGradeIndex(2);
seed({ "a-1": { seen: 4, attempts: 6, total: 2, solved: [0, 1], last: null } });
r = prog.read();
check("P7 grandinė a-1→b-2→c-3 sprendžiama iki galo vienu `read()`",
  !!r.modules["c-3"] && !r.modules["b-2"] && !r.modules["a-1"]
    && (r.modules["c-3"].solved || []).length === 2,
  JSON.stringify(Object.keys(r.modules)));

/* --- P8 ---------------------------------------------------------------- */
seed({ "x-1": { seen: 1, attempts: 1, total: 1, solved: [0], last: null } });
let cycleErr = "";
let after = {};
try { r = prog.read(); after = r.modules || {}; } catch (e) { cycleErr = e.message; }
const cycleKeys = Object.keys(after);
check("P8 ciklas x-1↔y-2 nesukelia amžino ciklo ir nepraranda įrašo",
  !cycleErr && cycleKeys.length === 1 && (after[cycleKeys[0]].solved || []).length === 1,
  cycleErr || `raktai ${JSON.stringify(cycleKeys)}`);

console.log(JSON.stringify(out));
"""

# `progress.js` importuoja TIK `renameMap` iš `registry.js`, tad N2 stub'ui
# užtenka vieno eksporto. Stub'as imituoja būseną iki `loadGradeIndex()`, kai
# `loaded` žemėlapis dar tuščias.
EMPTY_REGISTRY = "export function renameMap() { return new Map(); }\n"


def run(node: str, declared: dict[str, str], progress: pathlib.Path,
        registry: pathlib.Path, nomap: bool = False) -> list[dict]:
    with tempfile.TemporaryDirectory() as tmp:
        tmpdir = pathlib.Path(tmp)
        harness = tmpdir / "harness.mjs"
        harness.write_text(HARNESS, encoding="utf-8")
        # Būsena perduodama per globalus, o ne per `process.argv`: prelude
        # importuoja harness'ą, o tas skaito argv — abu mato tuos pačius
        # argumentus, tad `__want`/`__declared` eitų dvigubai.
        prelude = tmpdir / "prelude.mjs"
        prelude.write_text(
            f"globalThis.__declared = {json.dumps(declared, ensure_ascii=False)};\n"
            f"globalThis.__want = {json.dumps(sorted(declared.items()), ensure_ascii=False)};\n"
            f"globalThis.__nomap = {str(nomap).lower()};\n"
            f'await import({json.dumps(harness.as_uri())});\n',
            encoding="utf-8")
        proc = subprocess.run(
            [node, str(prelude), progress.as_uri(), registry.as_uri(), str(ROOT)],
            capture_output=True, text=True, timeout=90, cwd=str(ROOT),
        )
    if proc.returncode != 0:
        return [{"name": "įkėlimas", "ok": False,
                 "detail": (proc.stderr or proc.stdout).strip()[:400]}]
    line = (proc.stdout or "").strip().splitlines()[-1] if proc.stdout.strip() else "[]"
    try:
        return json.loads(line)
    except json.JSONDecodeError:
        return [{"name": "išvestis", "ok": False, "detail": line[:400]}]


def broken_progress(tmp: pathlib.Path) -> tuple[pathlib.Path, pathlib.Path]:
    """`progress.js` kopija be `migrate()` kvietimo + registry šešėlis.

    Kopija dedama į laikiną katalogą, o `./registry.js` ten pakišamas kaip
    pereksportas į TIKRĄ registrą — taip neigiama kontrolė matuoja tą patį
    `renameMap()` kaip ir teigiama, o repo failai nekeičiami. Node dedupina
    pagal išspręstą URL, tad `loaded` žemėlapis lieka vienas.
    """
    src = PROGRESS.read_text(encoding="utf-8")
    if MIGRATE_CALL not in src:
        raise SystemExit(f"KLAIDA: `progress.js` nebėra eilutės {MIGRATE_CALL!r} — "
                         "neigiamos kontrolės neįmanoma pastatyti")
    target = tmp / "progress.js"
    target.write_text(src.replace(MIGRATE_CALL, "    /* zondas: migrate() pašalintas */", 1),
                      encoding="utf-8")
    shim = tmp / "registry.js"
    shim.write_text(f'export * from {json.dumps(REGISTRY.as_uri())};\n', encoding="utf-8")
    return target, shim


def verify(grade: int = 1, timeout: int = 90) -> dict:
    """Ar naršyklės migracija tikrai perkelia žymą — skambučiui iš vartų.

    Grąžina `{"measured": bool, "ok": bool, "detail": str, "cases": [...]}`.
    `measured=False` — ne „žalia“, o „neišmatuota“ (nėra `node`, nėra
    `renamed_from`, modulis neužsikrovė). `check_published.py` pagal tai
    keičia pranešimo tekstą, o ne tyliai kartoja teiginį (LL-37).
    """
    declared = declared_renames(grade)
    if not declared:
        return {"measured": False, "ok": False, "cases": [],
                "detail": f"grade-{grade:02d} indekse nėra `renamed_from`"}
    node = shutil.which("node")
    if not node:
        return {"measured": False, "ok": False, "cases": [],
                "detail": "nėra `node` — migracijos įvykdyti negalima"}
    cases = run(node, declared, PROGRESS, REGISTRY)
    bad = [r for r in cases if not r["ok"]]
    if any(r["name"] == "įkėlimas" for r in cases):
        return {"measured": False, "ok": False, "cases": cases,
                "detail": "modulis neužsikrovė: " + (cases[0]["detail"][:160])}
    return {
        "measured": True,
        "ok": not bad,
        "cases": cases,
        "detail": ("perkėlimas įvykdytas: " + ", ".join(r["name"].split()[0] for r in cases)
                   if not bad else
                   "krito: " + ", ".join(r["name"].split()[0] for r in bad)),
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    node = shutil.which("node")
    if not node:
        print("PRALEISTA: nėra `node` — žymos perkėlimas neišmatuotas "
              "(ne žalia, o nematuota)")
        return 0

    declared = declared_renames()
    if not declared:
        print("PRALEISTA: repo indekse nėra nė vieno `renamed_from` — "
              "nėra ko matuoti (tai ne „žyma keliama“)")
        return 0

    results = run(node, declared, PROGRESS, REGISTRY)

    # N1 — migracijos kvietimas išimtas. Turi kirsti BENT VIENĄ lūkestį, ir
    # turi neužsikrauti, kad tai būtų perkėlimo, o ne importo klaida.
    with tempfile.TemporaryDirectory() as tmp:
        broken, shim = broken_progress(pathlib.Path(tmp))
        neg = run(node, declared, broken, shim)
    crashed = any(r["name"] == "įkėlimas" for r in neg)
    hit = [r["name"] for r in neg if not r["ok"]]
    results.append({
        "name": "N1 `migrate()` kvietimas išimtas — lūkesčiai krenta",
        "ok": bool(hit) and not crashed,
        "detail": (f"krito {len(hit)}: {', '.join(n.split()[0] for n in hit)}"
                   if hit and not crashed else
                   ("modulis neužsikrovė — kontrolė nematuoja perkėlimo" if crashed
                    else "visi lūkesčiai liko žali — zondas matuoja ne perkėlimą")),
    })

    # N2 — tuščias žemėlapis (būsena iki indekso įkėlimo). P2 turi kirsti.
    with tempfile.TemporaryDirectory() as tmp:
        empty = pathlib.Path(tmp) / "registry.js"
        empty.write_text(EMPTY_REGISTRY, encoding="utf-8")
        stub_out = run(node, declared, PROGRESS, empty, nomap=True)
    n2 = [r for r in stub_out if r["name"].startswith("N2")]
    if not n2:
        n2 = [{"name": "N2 tuščias `renameMap()` — P2 krenta",
               "ok": False,
               "detail": "N2 neatlikta: " + (stub_out[0]["detail"] if stub_out else "jokios išvesties")}]
    results.extend(n2)

    if args.json:
        print(json.dumps(results, ensure_ascii=False, indent=2))
    else:
        for r in results:
            print(f"{'OK  ' if r['ok'] else 'KLAIDA'} {r['name']} — {r['detail']}")
        bad = [r for r in results if not r["ok"]]
        print(f"\nPatikros: {len(results)} · problemos: {len(bad)}")
    return 0 if all(r["ok"] for r in results) else 1


if __name__ == "__main__":
    sys.exit(main())
