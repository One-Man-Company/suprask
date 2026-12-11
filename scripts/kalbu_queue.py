#!/usr/bin/env python3
"""
Kalbos taisymo eilė: po vieną modulį, kol sąrašas baigsis.

Kodėl eilė: `kalbu-redaktorius` pagal sutartį dirba su VIENU moduliu per paleidimą.
31 moduliui reikia 31 paleidimo, o ne vieno „perrašyk viską“ — kitaip ataskaita
būna graži, o pakeitimai paviršutiniški.

Sąrašo tvarka:
  1. jei yra `research/wiki/guidelines/kalbos-auditas.md` — moduliai imami ta
     tvarka, kokia minima ataskaitoje (ji surikiuota pagal sunkumą);
  2. kitaip — pagal `scripts/check_language.py` įspėjimų skaičių.

Naudojimas:
    python3 scripts/kalbu_queue.py --dry-run
    python3 scripts/kalbu_queue.py --max-items 5
"""

from __future__ import annotations

import argparse
import json
import os
import pathlib
import re
import subprocess
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "agents"))
import db  # noqa: E402
import pause as system_pause  # noqa: E402
import run as runner  # noqa: E402  (yield_to_waiting — žr. #516)

AUDIT = ROOT / "research" / "wiki" / "guidelines" / "kalbos-auditas.md"
STATE = ROOT / "agents" / "kalbos-queue.json"

# Kiek nepavykusių darbų IŠ EILĖS stabdo eilę. Skaičiuojami tik greta einantys
# nepavykę darbai — sėkmė skaitiklį nulina.
MAX_CONSECUTIVE_FAILURES = 2


def queue_stop(done: int, consecutive_failed: int, elapsed_min: float,
               max_minutes: int) -> str:
    """Kodėl šią akimirką eilę reikia sustabdyti (arba `""`).

    Gryna funkcija, kad zondas galėtų išbandyti taisyklę be 20 minučių
    paleidimo (LL-36). 2026-12-11 paaiškėjo, kad sena sąlyga
    `failed >= 2 and done == 0` buvo klaidinga: po PIRMO sėkmingo modulio
    (`#830`) ji nebegalėjo suveikti, todėl eilė 4 valandas ėjo per dešimt
    modulių, kurių kiekvienas baigėsi tuo pačiu providerio 429 atsakymu
    (10 × 1210 s = 3,4 h, nulis failų). Sustabdymo sąlyga turi matuoti
    NEPAVYKIMUS IŠ EILĖS, o ne santykį su jau atliktais darbais (LL-17).
    """
    if consecutive_failed >= MAX_CONSECUTIVE_FAILURES:
        return f"{consecutive_failed} nepavykę iš eilės"
    if elapsed_min > max_minutes:
        return f"laiko limitas ({max_minutes} min)"
    return ""


def all_modules() -> list[dict]:
    index = json.loads((ROOT / "content/lt/grade-01/index.json").read_text(encoding="utf-8"))
    out = []
    for strand in index.get("strands", []):
        for m in strand.get("modules", []):
            path = ROOT / "content" / "lt" / "grade-01" / strand["id"] / f"{m['id']}.json"
            out.append({"id": m["id"], "strand": strand["id"], "path": str(path.relative_to(ROOT))})
    return out


def order_from_audit(mods: list[dict]) -> list[dict]:
    if not AUDIT.exists():
        return []
    text = AUDIT.read_text(encoding="utf-8")
    seen, out = set(), []
    for m in mods:
        pos = text.find(m["id"])
        if pos >= 0 and m["id"] not in seen:
            seen.add(m["id"])
            out.append((pos, m))
    return [m for _, m in sorted(out, key=lambda x: x[0])]


import hashlib


def module_hash(module: dict) -> str:
    """Turinio maiša: modulis „sutvarkytas“ tik tol, kol failas nepasikeitė.

    Taip naujas ar pakeistas modulis (pvz. kūrėjo perrašytas) vėl patenka į
    eilę, o jau peržiūrėtas ir nepakitęs — ne. Tai atsakymas į klausimą
    „ar kas nors peržiūrės viską iš naujo kiekvieną kartą?“ — ne.
    """
    try:
        return hashlib.sha256((ROOT / module["path"]).read_bytes()).hexdigest()[:16]
    except OSError:
        return ""


def load_state() -> dict:
    if STATE.exists():
        try:
            data = json.loads(STATE.read_text(encoding="utf-8"))
            if "modules" not in data:
                # Sena forma {"done": [...]}: laikom, kad peržiūrėta BŪTENT tokia
                # failo versija, kokia yra dabar — kitaip po atnaujinimo visi
                # jau sutvarkyti moduliai vėl patektų į eilę.
                old = data.get("done", [])
                data = {"modules": {m: {"hash": module_hash({"id": m, "path": str(
                    pathlib.Path("content/lt/grade-01").glob(f"*/{m}.json").__next__())}), "at": ""}
                    for m in old if list(pathlib.Path("content/lt/grade-01").glob(f"*/{m}.json"))}}
            return data
        except json.JSONDecodeError:
            pass
    return {"modules": {}}


def save_state(state: dict) -> None:
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def focus_for(module: dict) -> str:
    return (
        f"Modulis: **{module['id']}** (`{module['path']}`).\n"
        "Šį paleidimą dirbk TIK su šiuo moduliu.\n"
        "1. Perskaityk failą ir `research/wiki/guidelines/kalbos-auditas.md` (jei yra) — ten šio modulio radiniai.\n"
        "2. Perrašyk tas vietas, kur 6–7 metų vaikas gali suprasti ne taip, kaip sumanyta:\n"
        "   klausimas be klausiamojo žodžio, nesusietas kiekis, beveik tapačios reikšmės variantai,\n"
        "   dvigubas neigiamas, netaisyklinga „arba“, vertiniai, ilgas/retas žodis.\n"
        "3. Turinio prasmės ir teisingo atsakymo Nekeisk; jei atsakymas atrodo neteisingas — rašyk pasiūlymą.\n"
        "4. Paleisk `python3 scripts/check_language.py` ir `python3 scripts/validate_content.py` — 0 klaidų.\n"
        "5. Ataskaitoje: ką pakeitei (prieš → po) ir ką palikai bei kodėl."
    )


def main() -> int:
    paused, until = system_pause.is_paused()
    if paused:
        print(f"Sistema pristabdyta iki {until} — eilė nestartuojama.")
        return 0

    ap = argparse.ArgumentParser()
    ap.add_argument("--max-items", type=int, default=8)
    ap.add_argument("--max-minutes", type=int, default=180)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--all", action="store_true", help="nepaisyti jau padarytų")
    args = ap.parse_args()

    mods = all_modules()
    ordered = order_from_audit(mods)
    queue = ordered + [m for m in mods if m not in ordered]

    state = load_state()
    reviewed = state.get("modules", {})
    if not args.all:
        queue = [m for m in queue
                 if reviewed.get(m["id"], {}).get("hash") != module_hash(m)]

    print(f"Modulių iš viso: {len(mods)} · audito tvarka: {'taip' if ordered else 'ne'} · eilėje: {len(queue)}")
    if args.dry_run:
        for m in queue[: args.max_items]:
            print(f"  {m['id']}  ({m['strand']})")
        return 0

    started = time.time()
    done = failed = 0
    consecutive_failed = 0
    for m in queue:
        stop = queue_stop(done, consecutive_failed,
                          (time.time() - started) / 60, args.max_minutes)
        if stop or done >= args.max_items:
            if stop:
                print(f"   Stabdau eilę: {stop}.")
            break
        # Grafinis vaidmuo laukia užrakto? Užleidžiam vietą — jo langas vienas
        # per dieną, o eilė gali tęstis kitą kartą (`kalbu_queue.py` yra
        # antradieniais/penktadieniais 13:10, būtent kritiko 14:00 akivaizdoje).
        yielded = runner.yield_to_waiting("kalbu-redaktorius")
        if yielded:
            print(f"   {yielded}")
        print(f"→ {m['id']}")
        before_id = max([int(r["id"]) for r in db.recent_runs(5)] or [0])
        env = dict(os.environ, SUPRASK_LOCK_WAIT=os.environ.get("SUPRASK_LOCK_WAIT", "3600"))
        proc = subprocess.run(
            [sys.executable, str(ROOT / "agents" / "run.py"), "kalbu-redaktorius",
             "--trigger", "queue", "--note", focus_for(m)],
            cwd=ROOT, capture_output=True, text=True, env=env,
        )
        line = ((proc.stdout or "").strip().splitlines() or [""])[-1]
        print("  ", line[:140])
        # Būsena — BŪTENT šio paleidimo, ne „paskutinio kalbos redaktoriaus“:
        # kol laukiama užrakto, paskutinis įrašas gali būti kito proceso.
        rows = [r for r in db.recent_runs(60, "kalbu-redaktorius") if int(r["id"]) > before_id]
        status = (rows[0]["status"] if rows else "unrun")
        # „empty“ = agentas dirbo, bet keisti nereikėjo — tai sėkmė, ne klaida.
        if status in ("published", "ok", "partial", "checked", "empty"):
            done += 1
            consecutive_failed = 0
            state.setdefault("modules", {})[m["id"]] = {
                "hash": module_hash(m),
                "at": time.strftime("%Y-%m-%dT%H:%M"),
            }
            save_state(state)
        elif status == "exhausted":
            # Talpa, ne modulio kaltė: redaktorius dirbo, bet baigėsi ėjimai.
            # Modulis NĖRA peržiūrėtas (į hash neįrašom), o eilė stabdoma —
            # kitaip du tokie iš eilės sustabdytų visą eilę kaip nepasisekusius.
            print("   Baigėsi ėjimų limitas — modulis lieka eilėje, stabdau šį paleidimą.")
            break
        else:
            failed += 1
            consecutive_failed += 1

    print(f"\nBaigta: sutvarkyta {done}, nepavyko {failed}, liko {len(queue) - done}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
