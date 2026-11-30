#!/usr/bin/env python3
"""
„Tekstas to nesako“ modelio invariantai (LL-272).

Kodėl atskiras įrankis. Modelyje `kas-parasyta-tekste` teiginys „neatsako“
yra teiginys apie VISUMĄ: jis teisingas tik tada, kai atsakymo žodžio nėra
nė viename sakinyje. Tokio teiginio nei `validate_content.py`, nei
`check_language.py` nemato iš principo — jie tikrina laukus po vieną.
Matuota 2026-11-30 (#651): įrašius vardą į bazinį tekstą ir palikus
`where: none`, abu vartai liko žali (0 klaidų, 0 radinių), o modelis
vaikui melavo.

Tikrina devynis lūkesčius:
  1. kiekvieno klausimo `quote` yra LYGIAI viename tekste;
  2. frazė, esanti dviejuose tekstuose, yra klaida — atsakymo šaltinis
     dviprasmis;
  3. `cards[].answers` yra klausimo id arba null;
  4. kortelė su `answers: null` turi `absent`, ir nė vienas jo kamienas
     nėra nei baziniame tekste, nei toje kortelėje (kitos kortelės scenoje
     neegzistuoja tuo pačiu metu, todėl jos netikrinamos);
  5. kiekviena kortelė turi `mentions` žodį savo tekste;
  6. be kortelės bent vienas klausimas atsakomas IR bent vienas neatsakomas;
  7. kiekvienas ne kontrolinis klausimas turi lygiai vieną atsakančią kortelę;
  8. kiekvienas ne kontrolinis klausimas mato abi būsenas (su kortele ir be);
  9. `control: true` klausimo įrodymas yra baziniame tekste, o ne kortelėje.

Naudojimas:
    python3 scripts/probe_kas_parasyta.py                    # 19-... modulis
    python3 scripts/probe_kas_parasyta.py --config failas.json
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT = ROOT / "content/lt/grade-01/lietuviu-kalba/19-teksto-skaitymas-su-supratimu-b-1-2-tiesiogine-p.json"


def stem(word: str) -> str:
    """Kamienas palyginimui: pirmos šešios raidės be skyrybos.

    Šešios, o ne penkios, nes lietuvių kalboje linksnis keičia galūnę, o ne
    kamieną („vardu“ / „vardas“, „septyneri“ / „septynerių“). Trumpesnis
    kamienas pradėtų liesti nesusijusius žodžius („vardas“ ir „vardai“).
    """
    return word.lower().strip(".,!?„“()")[:6]


def load(config_path: pathlib.Path | None) -> dict:
    path = config_path or DEFAULT
    if not path.exists():
        # Sąmoningai NE 0: modulio dar nėra, tad nieko nepatikrinta. Tylus
        # praėjimas būtų ta pati LL-37 klasė — sąrašas nukertamas, o
        # rezultatas pranešamas kaip pilnas.
        print(f"NĖRA KO TIKRINTI: {path.relative_to(ROOT) if path.is_absolute() else path}")
        print("Modulis dar nesukurtas. Kai jis atsiras, šis zondas tikrins 9 lūkesčius.")
        sys.exit(2)
    data = json.loads(path.read_text(encoding="utf-8"))
    cfg = (data.get("sim") or {}).get("config")
    if not isinstance(cfg, dict):
        sys.exit("KLAIDA: nėra sim.config")
    return cfg


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", type=pathlib.Path, default=None,
                    help="modulio JSON arba atskiras config failas")
    args = ap.parse_args()

    cfg = load(args.config)
    lines = {l["id"]: l["text"] for l in cfg.get("lines") or []}
    cards = cfg.get("cards") or []
    questions = {q["id"]: q for q in cfg.get("questions") or []}
    if not lines or not cards or not questions:
        sys.exit("KLAIDA: config turi turėti lines, cards ir questions")

    texts = {f"line:{k}": v for k, v in lines.items()}
    texts.update({f"card:{c['id']}": c["text"] for c in cards})

    problems: list[str] = []

    def where_is(phrase: str) -> list[str]:
        return [k for k, t in texts.items() if stem(phrase) in t.lower()]

    # 1, 2, 9
    for qid, q in questions.items():
        hits = where_is(q["quote"])
        if not hits:
            problems.append(f"klausimas {qid}: „{q['quote']}“ nėra nė viename tekste — neatsakomas niekada")
        elif len(hits) > 1:
            problems.append(f"klausimas {qid}: „{q['quote']}“ yra {hits} — atsakymo šaltinis dviprasmis")
        elif hits[0].startswith("line:") != bool(q.get("control")):
            problems.append(f"klausimas {qid}: control={bool(q.get('control'))}, o įrodymas {hits[0]}")

    # 3, 4, 5, 7
    for c in cards:
        a = c.get("answers")
        if a is not None and a not in questions:
            problems.append(f"kortelė {c['id']}: answers={a!r} neegzistuoja")
        elif a is not None:
            hits = where_is(questions[a]["quote"])
            if hits != [f"card:{c['id']}"]:
                problems.append(f"kortelė {c['id']}: turi atsakyti į {a}, bet įrodymas {hits}")
        else:
            if not c.get("absent"):
                problems.append(f"kortelė {c['id']}: answers=null be „absent“ — neįrodoma, kad neatsako")
            for w in c.get("absent") or []:
                for k in [f"line:{x}" for x in lines] + [f"card:{c['id']}"]:
                    if stem(w) in texts[k].lower():
                        problems.append(f"kortelė {c['id']}: „{w}“ vis dėlto yra {k} — „neatsako“ netiesa")
        if not c.get("mentions"):
            problems.append(f"kortelė {c['id']}: be „mentions“ neįmanoma parodyti, kad žodis dar neatlieka atsakymo")
        elif stem(c["mentions"]) not in c["text"].lower():
            problems.append(f"kortelė {c['id']}: „mentions“ žodžio „{c['mentions']}“ jos tekste nėra")

    def answered(card: dict | None) -> dict[str, str]:
        out = {}
        for qid, q in questions.items():
            ok = bool(q.get("control"))
            if card is not None and card.get("answers") == qid:
                ok = True
            out[qid] = "atsako" if ok else "nesako"
        return out

    # 6
    be = answered(None)
    if all(v == "atsako" for v in be.values()):
        problems.append("visi klausimai atsakomi jau be kortelės — modelis neturi ką parodyti")
    if all(v == "nesako" for v in be.values()):
        problems.append("nė vienas klausimas neatsakomas be kortelės — vaikas nepamato, kaip atsakymas atrodo")

    # 7, 8
    for qid, q in questions.items():
        if q.get("control"):
            continue
        n = sum(1 for c in cards if c.get("answers") == qid)
        if n != 1:
            problems.append(f"klausimas {qid}: atsakančių kortelių {n}, o turi būti lygiai 1")
        seen = {be[qid]} | {answered(c)[qid] for c in cards}
        if seen != {"atsako", "nesako"}:
            problems.append(f"klausimas {qid}: matomos tik būsenos {sorted(seen)} — reikia abiejų")

    print(f"sakinių {len(lines)}, kortelių {len(cards)}, klausimų {len(questions)}")
    print("  be kortelės:", be)
    for c in cards:
        print(f"  po {c['id']:8s}", answered(c))
    print(f"problemų {len(problems)}")
    for p in problems:
        print("  !", p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
