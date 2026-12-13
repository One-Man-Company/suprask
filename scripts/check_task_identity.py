#!/usr/bin/env python3
"""Užduočių tapatybė: ar vaiko `solved` indeksai vis dar rodo tuos pačius klausimus.

Kodėl šis failas egzistuoja
---------------------------
`assets/js/app.js:654` įrašo pažangą **indeksu**:

    progress.markTask(mod.id, true, { index: Number(btn.dataset.i), total: tasks.length })

o `assets/js/progress.js:300` sprendžia „atlikta“ iš ilgio:

    if (m.total > 0) return m.solved.length >= m.total;

Tai reiškia, kad vaiko darbas saugomas kaip **pozicijų sąrašas**, o ne kaip
klausimų tapatybė. Indeksas yra sutartis su naršykle: jei modulio `tasks[]`
masyvas pasikeičia taip, kad senas indeksas rodo kitą klausimą, žyma tampa
melaginga — vaikas gauna kreditą už klausimą, kurio niekada nematė, arba
netenka kredito už tą, kurį atsakė.

Modulio **ID** lygmenyje ši sutartis jau saugoma (`scripts/known_renames.json`,
`scripts/known_path_order.json`, `progress.js` `migrate()`), o užduoties
lygmenyje nebuvo saugoma niekaip: joks vartas nelygino vakarykščio ir
šiandieninio `tasks[]` sąrašo.

Matuota 2026-12-01 (#683) šio repo git istorijoje — 105 moduliai, 60 su
bent dviem revizijomis:

    22 įterpimai į vidurį  → indeksai pasislinko (4→5, 3→4 …)
    66 pakeitimai toje pačioje vietoje → indeksas tas pats, klausimas kitas

Konkretus pavyzdys (tikri duomenys, ne iliustracija):
`lietuviu-kalba/07-balsiai-ir-priebalsiai.json` revizijoje `e2d18f5` turėjo
4 užduotis, `a6043a4` — 5, o nauja užduotis įterpta **į antrą vietą**, ne į
galą. Vaikas, anksčiau atsakęs [0,1,2,3], po publikavimo turi `solved`
[0,1,2,3] prieš `total 5` — t. y. jam pasakoma „nebaigta“, nors jis atsakė į
viską, ką matė. Ir atvirkščiai: indeksas 2, kurį jis atsakė kaip „Kodėl garso
„k“ negalima tempti?“, dabar rodo „Kuris garsas turi kliūtį, bet oras vis
tiek eina toliau?“ — žalias langelis prie neperskaityto klausimo.

Ką įrankis gali ir ko negali
----------------------------
Automatinis įrankis negali atskirti **perrašytos formuluotės** (tas pats
klausimas kitais žodžiais — `kalbu-redaktorius` darbas, vaikui saugus) nuo
**pakeisto klausimo** (kitas klausimas toje pačioje vietoje — vaikui
melaginga). Todėl įrankis nesprendžia: jis **įvardija** pakeitimą ir
reikalauja, kad sprendimas būtų matomas `git diff` — ta pati sutartis kaip
`check_published.py --accept-order` (`scripts/known_path_order.json`).

Trys atvejai sąmoningai skiriami:

  `appended`   — senas sąrašas yra naujo **pradžia**; naujos užduotys tik
                 gale. Indeksai nepajudėjo → saugu, problema nekeliama.
                 Tai leidžia kurti turinį neprašant nieko priimti.
  `truncated`  — senas sąrašas ilgesnis, o naujas yra jo pradžia. Kreditas
                 už nukirptas užduotis nustoja galioti (`tidySolved()`), bet
                 joks indeksas nerodo kito klausimo → įspėjimas, ne klaida.
  `changed`    — bet kuris kitas atvejis: indeksas rodo kitą klausimą.
                 **Klaida**, kol nėra sąmoningo priėmimo.

Naudojimas
----------
    python3 scripts/check_task_identity.py                  # vartai (rc 1, jei changed)
    python3 scripts/check_task_identity.py --json
    python3 scripts/check_task_identity.py --accept --run-id 683           # sausa eiga
    python3 scripts/check_task_identity.py --accept --apply --run-id 683   # įrašyti

Priėmimas atsisako, jei paleidimo numeris nenurodytas: pastaba be
provenencijos yra ta pati tyli riba, tik atvirkščia kryptimi (LL-37).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content" / "lt"
BASELINE = ROOT / "scripts" / "known_task_identity.json"

# Klausimo tekstas yra vienintelis laukas, pagal kurį vaikas atpažįsta, į ką
# atsakė. Variantai (`options`) ir `answer` indeksas sąmoningai NEįtraukiami:
# `scripts/rebalance_answers.py` juos perstato sąmoningai, ir tai nekeičia
# klausimo — jei įtrauktume, kiekvienas jo paleidimas taptų klaida ir mokytų
# apeiti vartus (LL-37 atvirkštinė pusė).
WHITESPACE = re.compile(r"\s+")


def task_signature(task: dict | str) -> str:
    """Trumpa užduoties tapatybė: normalizuotas klausimo tekstas.

    Normalizuojama tik tai, kas ekrane nekeičia klausimo: tarpai ir eilučių
    lūžiai. Kabutės, skyryba ir didžiosios raidės **lieka** — jų keitimas
    yra formuluotės pakeitimas, kurį žmogus turi matyti, o ne tyliai praleisti.
    """
    text = task if isinstance(task, str) else str(task.get("q") or "")
    return hashlib.sha1(WHITESPACE.sub(" ", text).strip().encode("utf-8")).hexdigest()[:10]


def module_signatures(module: dict) -> list[str]:
    return [task_signature(t) for t in (module.get("tasks") or [])]


def current_map(base: pathlib.Path | None = None) -> dict[str, list[str]]:
    """`{ "grade-01/01-garsas-ir-raide": [sig, …] }` iš disko.

    Raktas yra klasė + modulio ID, nes du sluoksniai turi skirtingas taisykles:
    klasė gali turėti tą patį ID kaip kita, o modulio failo vardas per
    `index.json` gali būti perkeltas (žr. `known_renames.json`).
    """
    root = base if base is not None else CONTENT
    out: dict[str, list[str]] = {}
    for grade_dir in sorted(p for p in root.glob("grade-*") if p.is_dir()):
        for path in sorted(grade_dir.glob("*/*.json")):
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                continue
            if not isinstance(data, dict):
                continue
            mid = data.get("id") or path.stem
            out[f"{grade_dir.name}/{mid}"] = module_signatures(data)
    return out


def pinned(base: pathlib.Path | None = None) -> dict[str, dict]:
    """Užfiksuota būsena iš `scripts/known_task_identity.json` (arba tuščia)."""
    path = base if base is not None else BASELINE
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    out: dict[str, dict] = {}
    for grade, entry in (data.get("grades") or {}).items():
        if not isinstance(entry, dict):
            continue
        for mid, sigs in (entry.get("modules") or {}).items():
            if isinstance(sigs, list):
                out[f"{grade}/{mid}"] = {"sigs": [str(s) for s in sigs],
                                         "accepted_at": entry.get("accepted_at", "?"),
                                         "run": entry.get("run")}
    return out


def diff_module(old: list[str], new: list[str]) -> dict:
    """Sąmoningai mažas sąrašas: trys atvejai ir jų indeksai.

    `changed` indeksai imami tik iš **persidengiančio** ilgio: jei naujas
    sąrašas ilgesnis, o senas yra jo pradžia, tai `appended`. Jei trumpesnis,
    o pradžia ta pati — `truncated`. Viskas kita rodo, kad pozicija ėmė
    reikšti kitą klausimą.
    """
    if new == old:
        return {"kind": "same", "indices": [], "moved": []}
    if len(new) > len(old) and new[:len(old)] == old:
        return {"kind": "appended", "indices": [], "moved": [],
                "added": len(new) - len(old)}
    if len(new) < len(old) and old[:len(new)] == new:
        return {"kind": "truncated", "indices": [], "moved": [],
                "removed": len(old) - len(new)}
    common = min(len(old), len(new))
    changed = [i for i in range(common) if old[i] != new[i]]
    # Klausimai, kurie yra abiejuose sąrašuose, bet persikėlė į kitą vietą —
    # tai įterpimo į vidurį požymis, o ne formuluotės pataisymas.
    moved = sorted({(i, new.index(old[i])) for i in range(common)
                    if old[i] in new and new.index(old[i]) != i})
    return {"kind": "changed", "indices": changed, "moved": moved,
            "added": max(0, len(new) - len(old)),
            "removed": max(0, len(old) - len(new))}


def report(content_dir: pathlib.Path | None = None,
           baseline: pathlib.Path | None = None) -> dict:
    """Palygina diską su užfiksuota būsena ir grąžina, ką žmogus turi matyti.

    `content_dir` ir `baseline` yra **atskiri** parametrai, nes tai du
    skirtingi failai: pirmas yra katalogo šaknis (`content/lt`), antras —
    fiksavimo failas (`scripts/known_task_identity.json`). Bendra `base`
    reikšmė abiem būtų ta pati klaida, kurią zondas `A2` iškart pagavo:
    tada `report()` ieškotų fiksavimo `content/lt/` viduje ir visada
    atsakytų „neužfiksuota“.

    `checked=False` reiškia, kad palyginimo **nebuvo**, o ne kad viskas gerai.
    Tai ta pati taisyklė kaip `check_published.sim_reachability()`: tuščias
    rezultatas be priežasties yra tyli žalia (LL-37).
    """
    current = current_map(content_dir)
    pin = pinned(baseline)
    out: dict = {
        "checked": True,
        "note": "",
        "modules": len(current),
        "tasks": sum(len(v) for v in current.values()),
        "pinned_modules": len(pin),
        # Raktai (`grade-NN/<modulio ID>`), ne vien skaičius. Reikia tam, kad
        # būtų galima pasakyti **vardiklį vienai klasei**: `modules` ir
        # `pinned_modules` yra viso `content/lt` sumos, o `check_published.py`
        # sprendžia per klasę. Be šio sąrašo tenka arba skaityti diską antrą
        # kartą (dvi tiesos apie tą patį dalyką — LL-38), arba pranešti bendrą
        # skaičių kaip klasės (LL-21). Tai ta pati priežastis, dėl kurios
        # `unpinned` yra sąrašas, o ne skaičius.
        "module_keys": sorted(current),
        # Saugūs pokyčiai — matomi, bet nekerta.
        "appended": [],
        "truncated": [],
        # Pavojingi pokyčiai — kerta, kol nėra priėmimo.
        "changed": [],
        "unpinned": [],
    }
    if not current:
        # LL-286 precedentas: fixtūra be užduočių nėra „neišmatuota sritis“ —
        # matuoti nėra ko. Kitu atveju visi zondai su minimaliomis fixtūromis
        # taptų raudoni, o vartai mokytų juos apeiti (LL-37 atvirkštinė pusė).
        # Tikrą „iš viso nėra užduočių“ atvejį jau kerta `validate_content.py`
        # (3–5 užduotys privalomos), tad čia nekartojama (LL-129).
        out["checked"] = True
        out["note"] = "nė vienas modulis neturi `tasks` — patikra įvykdyta tuščiai"
        return out
    if not pin:
        out["checked"] = False
        out["note"] = (f"{BASELINE.name} nėra arba tuščias — užduočių tapatybė "
                       f"neužfiksuota, palyginimo nebuvo")
        return out
    for key, sigs in sorted(current.items()):
        entry = pin.get(key)
        if entry is None:
            # Naujas modulis: neturi su kuo lygintis, bet ir neturi vaiko
            # pažangos, kuri galėtų likti melaginga. Įvardijama, nekerta.
            out["unpinned"].append(key)
            continue
        d = diff_module(entry["sigs"], sigs)
        if d["kind"] == "same":
            continue
        item = {"module": key, "was": len(entry["sigs"]), "now": len(sigs),
                "pinned_at": entry["accepted_at"], **d}
        if d["kind"] == "appended":
            out["appended"].append(item)
        elif d["kind"] == "truncated":
            out["truncated"].append(item)
        else:
            out["changed"].append(item)
    # Moduliai, kurie buvo užfiksuoti, o dabar jų nėra: failas ištrintas arba
    # pervadintas. Tai ne šio įrankio sritis (`check_published.vanished()` jį
    # jau mato ID lygmenyje), bet nutylėti negalima — kitaip dingimas atrodytų
    # kaip „švaru“.
    out["missing"] = sorted(k for k in pin if k not in current)
    return out


def _grade_of(key: str) -> str:
    return key.split("/", 1)[0]


def accept(run_id: int | None, apply: bool, content_dir: pathlib.Path | None = None,
           baseline: pathlib.Path | None = None) -> dict:
    """Perrašo užfiksuotą būseną dabartine.

    Nerašoma, jei `run_id` nenurodytas: įrašas be paleidimo numerio yra
    pastaba be provenancijos, o `git diff` tada meluoja apie tai, kas ir kada
    nusprendė (tą pačią klaidą `check_published --accept-order` turėjo iki #602,
    kai numeris buvo kietai įrašytas).
    """
    if not run_id:
        return {"ok": False, "error": "nurodyk --run-id <paleidimo nr.> "
                                      "(be jo įrašas lieka be provenancijos)"}
    current = current_map(content_dir)
    if not current:
        return {"ok": False, "error": "nėra ką fiksuoti: nerasta modulių su `tasks`"}
    by_grade: dict[str, dict[str, list[str]]] = {}
    for key, sigs in current.items():
        by_grade.setdefault(_grade_of(key), {})[key.split("/", 1)[1]] = sigs
    now = _now()
    data = {
        "note": ("Užfiksuota užduočių tapatybė. Įrašas čia reiškia: kiekvieno "
                 "modulio `tasks[]` klausimai šia tvarka yra sutartis su vaiko "
                 "`localStorage` (`solved` saugo INDEKSUS, ne klausimus). "
                 "Naršyklė šio failo neskaito — jis yra vartų etalonas. "
                 "Įterpus užduotį į vidurį ar pakeitus klausimą toje pačioje "
                 "vietoje, vaiko žyma ima rodyti kitą klausimą, todėl tokį "
                 "pakeitimą reikia priimti sąmoningai: "
                 "`python3 scripts/check_task_identity.py --accept --apply --run-id <nr.>`. "
                 "Naujos užduotys gale yra saugios ir priimamos be klausimų."),
        "grades": {},
    }
    for grade in sorted(by_grade):
        data["grades"][grade] = {
            "accepted_at": now,
            "run": run_id,
            "modules": dict(sorted(by_grade[grade].items())),
        }
    if apply:
        path = baseline if baseline is not None else BASELINE
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n",
                        encoding="utf-8")
    return {"ok": True, "grades": {g: len(v["modules"]) for g, v in data["grades"].items()},
            "written": apply, "accepted_at": now, "data": data}


def _now() -> str:
    import datetime
    return datetime.datetime.now().astimezone().replace(microsecond=0).isoformat()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--accept", action="store_true",
                    help="perrašyti užfiksuotą būseną dabartine (sausa eiga)")
    ap.add_argument("--apply", action="store_true", help="su --accept: įrašyti")
    ap.add_argument("--run-id", type=int, default=0)
    args = ap.parse_args()

    if args.accept:
        res = accept(args.run_id or None, args.apply)
        if args.json:
            print(json.dumps(res, ensure_ascii=False, indent=1))
        elif not res["ok"]:
            print(f"KLAIDA: {res['error']}", file=sys.stderr)
        else:
            mods = ", ".join(f"{g} {n}" for g, n in res["grades"].items())
            verb = "įrašyta" if res["written"] else "būtų įrašyta (sausa eiga)"
            print(f"Užduočių tapatybė {verb}: {mods} · run #{args.run_id}")
            if not res["written"]:
                print("  → paleisk su --apply, kad įrašytum")
        return 0 if res["ok"] else 1

    data = report()
    if args.json:
        print(json.dumps(data, ensure_ascii=False, indent=1))
    else:
        print(f"Užduočių tapatybė: {data['modules']} moduliai · "
              f"{data['tasks']} užduočių · užfiksuota {data['pinned_modules']}")
        if not data["checked"]:
            print(f"    NEPATIKRINTA: {data['note']}")
        for item in data["changed"]:
            which = ", ".join(str(i) for i in item["indices"][:8])
            more = "" if len(item["indices"]) <= 8 else f" … (+{len(item['indices']) - 8})"
            if item["moved"]:
                why = (f"klausimai persikėlė į kitas vietas ({len(item['moved'])}) — "
                       f"įterpta į VIDURĮ: vaiko `solved` indeksai dabar rodo kitus klausimus")
            else:
                why = (f"indeksas tas pats, klausimas kitas — jei tai tik perrašyta "
                       f"formuluotė, priimk; jei KITAS klausimas, vaiko žyma melaginga")
            print(f"    UŽDUOČIŲ TAPATYBĖ PASIKEITĖ: {item['module']} "
                  f"({item['was']}→{item['now']} užduočių, indeksai {which}{more})")
            print(f"        {why}")
        for item in data["truncated"]:
            print(f"    įspėjimas: {item['module']} neteko {item['removed']} užduočių "
                  f"gale — kreditas už jas nustoja galioti, indeksai nepajudėjo")
        for item in data["appended"]:
            print(f"    saugu: {item['module']} +{item['added']} užduočių gale "
                  f"(indeksai nepajudėjo)")
        for key in data["unpinned"]:
            print(f"    neužfiksuota: {key} (naujas modulis — neturi su kuo lygintis)")
        for key in data.get("missing") or []:
            print(f"    dingo iš repo: {key} (užfiksuotas, modulio nebėra)")
        if not data["checked"]:
            # LL-10: sakinys šalia skaičiaus negali teigti „0 problemų“, kai
            # patikros nebuvo. Nematavimas yra būsena, kurią reikia įvardyti.
            print(f"PROBLEMŲ: neišmatuota ({data['note']})")
        elif data["changed"]:
            print(f"PROBLEMŲ: {len(data['changed'])} — priimk sąmoningai, jei pakeitimai "
                  f"tinkami: python3 scripts/check_task_identity.py --accept --apply "
                  f"--run-id <šio paleidimo nr.>")
        else:
            # LL-317: „PROBLEMŲ: 0“ yra atsakymas į „ar kas nors pasikeitė“, o
            # ne į „ar viskas išmatuota“. #877 matuota būtent taip: eilutė
            # „110 moduliai · 491 užduočių · užfiksuota 108“ + „PROBLEMŲ: 0“
            # buvo perskaityta kaip „nieko daryti nereikia“, o CI krito dėl
            # neužfiksuotų modulių. Todėl vardiklis rašomas toje pačioje
            # eilutėje, o uždarymo komanda — šalia jo, ne atskirai.
            covered = data["modules"] - len(data["unpinned"])
            line = f"PROBLEMŲ: 0 · aprėptis {covered}/{data['modules']} modulių"
            if data["unpinned"]:
                line += (f" — {len(data['unpinned'])} be etalono (nauji moduliai), "
                         f"užfiksuok: python3 scripts/check_task_identity.py "
                         f"--accept --apply --run-id <šio paleidimo nr.>")
            print(line)
    return 1 if (not data["checked"] or data["changed"]) else 0


if __name__ == "__main__":
    sys.exit(main())
