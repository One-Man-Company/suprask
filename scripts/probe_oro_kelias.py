#!/usr/bin/env python3
"""Vartas: trys oro būsenos turi tris sakinius, o simuliacija ima būseną iš lauko.

Kodėl šis failas egzistuoja (LL-238, pasiūlymas #64266)
------------------------------------------------------
Modulis `07-balsiai-ir-priebalsiai` skirsto garsus pagal kliūtį kelyje, bet
oras po kliūties elgiasi NE dvejetai: `m` eina pro nosį ir `s` pro plyšį
(oras eina toliau), o `k` ir `t` orą sustabdo. Simuliacija visiems „kliūties“
garsams tardavo vieną sakinį „Oras sustojo: kelią užstoja lūpos“, nors pats
modulis tuos garsus žymėjo kaip `long: true` ir baigiamasis sakinys vaikui
sakydavo „abiejose krūvose yra garsų, kuriuos gali tempti“. Vaikas apie tą
patį „mmm“ girdėdavo du prieštaraujančius teiginius, o modelis įtvirtindavo
netiesą „kliūtis visada sustabdo orą“.

Tikrinama (be tinklo, be naršyklės):

  T1  Kiekvienas modulio garso įrašas turi oro būseną `air` iš trijų
      (`free`, `around`, `blocked`) — būsena įvardyta duomenyse, ne tekste.
  T2  Jei modelyje yra `air: around` (oras eina toliau per kliūtį), tai
      `sentences.around` turi būti ne tuščias — kitaip trečia būsena liktų
      be žodžių ir vaikas girdėtų bendrą apibendrinimą (LL-122).
  T3  Būsena suderinta su ilgiu: `air: blocked` negali būti `long: true`
      (sustojęs oras netęsiasi), o `air: around` negali būti `long: false` —
      būtent tas prieštaravimas buvo defektas.
  T4  `assets/js/sims/calba.js` komponento `oro-kelias` kūnas ima būseną iš
      `air` (`s.air`, `air ===`, `FILL[air]`), o ne vien iš dvejetainės
      `obstacle === "none"`; `underEl`, `api.readout` ir `api.speak` eina per
      tą pačią būseną.

Naudojimas:
    python3 scripts/probe_oro_kelias.py        # 0 — visi lūkesčiai išpildyti
"""

from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SIMS = ROOT / "assets" / "js" / "sims" / "calba.js"
MODULES = sorted(ROOT.glob("content/lt/grade-*/**/*.json"))

AIR = {"free", "around", "blocked"}
results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")


def oro_modules() -> list[tuple[pathlib.Path, dict]]:
    out = []
    for path in MODULES:
        if path.name in ("index.json", "path.json"):
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        sim = data.get("sim") or {}
        if isinstance(sim, dict) and sim.get("component") == "oro-kelias":
            out.append((path, data))
    return out


def body_of(text: str) -> str:
    start = text.find("const oroKelias = {")
    end = text.find("\n};", start)
    return text[start:end] if start >= 0 and end > start else ""


def run(module_texts: list[tuple[str, dict]], sim_body: str) -> list[str]:
    """Grąžina problemas. Išskirta, kad neigiama kontrolė galėtų ją paleisti."""
    problems: list[str] = []
    for where, data in module_texts:
        raw = ((data.get("sim") or {}).get("config") or {}).get("sounds")
        sounds = [s for s in (raw or []) if isinstance(s, dict)]
        if not sounds:
            problems.append(f"{where}: nėra „sim.config.sounds“")
            continue
        sentences = ((data.get("sim") or {}).get("config") or {}).get("sentences") or {}
        for s in sounds:
            air = s.get("air")
            if air not in AIR:
                problems.append(
                    f"{where}: garso „{s.get('sound')}“ oro būsena {air!r} — "
                    f"turi būti viena iš {sorted(AIR)} (T1)"
                )
                continue
            if air == "blocked" and s.get("long") is True:
                problems.append(
                    f"{where}: „{s.get('sound')}“ turi air=blocked IR long=true — "
                    "sustojęs oras netęsiasi (T3)"
                )
            if air == "around" and s.get("long") is not True:
                problems.append(
                    f"{where}: „{s.get('sound')}“ turi air=around, bet long!=true — "
                    "oras, einantis toliau, tęsiasi (T3)"
                )
            if air == "around" and not str(s.get("via") or "").strip():
                problems.append(
                    f"{where}: „{s.get('sound')}“ turi air=around, bet neturi „via“ — "
                    "vaikas negirdi, KUR oras eina (T2)"
                )
        if any(s.get("air") == "around" for s in sounds):
            if not str(sentences.get("around") or "").strip():
                problems.append(
                    f"{where}: yra air=around garsų, o „sentences.around“ tuščias — "
                    "trečia būsena liktų be žodžių (T2)"
                )
        # Kiekviena modelyje vartojama būsena privalo turėti savo sakinį TUO PAČIU
        # vardu. Būsena (`air`) ir sakinių žodynas (`sentences`) yra du atskiri
        # sąrašai, kurių niekas nelygina: būsena be sakinio tyliai taria
        # atsarginį tekstą arba tylą, o tekstas ekrane atrodo teisingas (LL-249).
        for air in sorted({str(s.get("air")) for s in sounds if s.get("air")}):
            if not str(sentences.get(air) or "").strip():
                problems.append(
                    f"{where}: būsena „{air}“ neturi „sentences.{air}“ — "
                    "vaikas tos būsenos negirdėtų (T2)"
                )
    # T4: simuliacija ima būseną iš `air`, o ne iš dvejetainės `obstacle`.
    if not sim_body:
        problems.append("calba.js: nerastas komponento „oro-kelias“ kūnas")
        return problems
    for needle, why in (
        ("s.air", "būsena skaitoma iš garso įrašo"),
        ("FILL[air]", "oro langelių skaičius imamas iš būsenos"),
        ("air === \"around\"", "trečia būsena atskirta nuo sustojimo"),
    ):
        if needle not in sim_body:
            problems.append(f"calba.js: „oro-kelias“ nenaudoja {needle} ({why}) — T4")
    if re.search(r"const target = free \? OK_SLOTS : 3", sim_body):
        problems.append("calba.js: oro kelias vis dar dvejetainis (`free ? OK_SLOTS : 3`) — T4")
    if re.search(r"underEl\.textContent = free\b", sim_body):
        problems.append("calba.js: `underEl` tekstas vis dar imamas iš dvejetainės `free` — T4")
    return problems


def main() -> int:
    modules = [(p.relative_to(ROOT).as_posix(), d) for p, d in oro_modules()]
    body = body_of(SIMS.read_text(encoding="utf-8"))

    check("rasta modulių su „oro-kelias“", bool(modules),
          f"{len(modules)}: " + ", ".join(w for w, _ in modules))

    problems = run(modules, body)
    check("turinys ir simuliacija sutaria (trys būsenos)", not problems,
          "; ".join(problems[:4]) if problems else "0 problemų")

    # Neigiama kontrolė: modulis be `sentences.around` turi būti pagautas.
    if modules:
        where, data = modules[0]
        clone = json.loads(json.dumps(data))
        clone["sim"]["config"]["sentences"].pop("around", None)
        bad = run([(where, clone)], body)
        check("neigiama kontrolė: dingęs `sentences.around` — raudona",
              any("sentences.around" in p for p in bad), f"{len(bad)} problemų")

        # Neigiama kontrolė: dvejetainė simuliacija turi būti pagauta.
        bad = run(modules, body.replace("FILL[air]", "free ? OK_SLOTS : 3"))
        check("neigiama kontrolė: dvejetainis oras simuliacijoje — raudona",
              any("FILL[air]" in p for p in bad), f"{len(bad)} problemų")

        # Neigiama kontrolė: būsena, kurios sakinio žodynas vadinasi kitaip,
        # turi būti pagauta. Būtent taip ir gimė defektas — simuliacija
        # tardavo `sentences.blocked`, o būsena buvo `stops`.
        clone = json.loads(json.dumps(data))
        clone["sim"]["config"]["sounds"][4]["air"] = "stops"
        bad = run([(where, clone)], body)
        check("neigiama kontrolė: būsena „stops“ be savo sakinio — raudona",
              any("sentences.stops" in p for p in bad), f"{len(bad)} problemų")

        # Neigiama kontrolė: sustojęs ilgas garsas turi būti pagautas.
        clone = json.loads(json.dumps(data))
        clone["sim"]["config"]["sounds"][0]["air"] = "blocked"
        clone["sim"]["config"]["sounds"][0]["long"] = True
        bad = run([(where, clone)], body)
        check("neigiama kontrolė: „blocked“ su `long: true` — raudona",
              any("netęsiasi" in p for p in bad), f"{len(bad)} problemų")

    ok = all(r[1] for r in results)
    print(f"\nRezultatas: {sum(r[1] for r in results)}/{len(results)} lūkesčių išsipildė")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
