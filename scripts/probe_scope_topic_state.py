#!/usr/bin/env python3
"""Zondas `scope.topic_state()` — VIENA taisyklė abiem skaitytojams (#69707, LL-243).

Kodėl šis failas egzistuoja
---------------------------
`agents/scope.py::coverage()` atsako į klausimą „ar žmogaus sąrašo tema jau
turima?“, o `scripts/curriculum_backlog.py::enrich()` — į tą patį klausimą
programos pozicijai. Abu ėjo į tą patį agento promptą (`agents/run.py`
`scope_brief()` → `min_topics` blokas ir `_backlog_brief()` → programos
blokas), bet skaičiavo SKIRTINGAI:

  · `coverage()` sprendė tik iš teksto sutapimų (`matched`), o failo vardo
    sutapimą (`id_hit`) naudojo vien rikiavimui;
  · `enrich()` sprendė iš `hit + id_hit`, tad tą patį žodį, rastą ir tekste,
    ir failo varde, skaičiavo DU kartus.

Matuota 2026-11-29 (#636) tame pačiame prompte: „Garso savybės“ ir
„Medžiagų savybės“ — žmogaus blokas „iš dalies“, programos blokas
„padengta“. Agentas, gavęs du atsakymus į vieną klausimą, renkasi vieną iš
jų, o kuris teisingas — nežino (LL-21, LL-243).

Zondas kviečia TĄ PAČIĄ funkciją, kurią kviečia abu skaitytojai. Kopijos
tikrinimas žaliuotų savaime ir neįrodytų nieko (LL-36).

  T1  failo vardo sutapimas įskaitomas: modulis, kurio pavadinimas
      kūrybinis, bet failas vadinasi temos žodžiais, nėra „missing“
  T2  tas pats žodis neskaičiuojamas du kartus: 1 temos žodis, rastas ir
      tekste, ir faile → `total` 1, ne 2
  T3  dalinis sutapimas lieka `partial`, o ne `covered`
  T4  `coverage()` ir `backlog.enrich()` duoda TĄ PAČIĄ būseną tai pačiai
      temai (šiandien tai 29 žmogaus temos, palygintos su programos eilute)
  T5  neigiama kontrolė: senasis `covered = matched >= need` (be failo
      vardo) turi duoti „partial“ ten, kur naujasis duoda „covered“
  T6  „Orų reiškiniai“ nepasiimama iš kitų modulių (prefiksų lyginimo
      spąstai: „reisk“ neturi sutapti su „reiškia“); T6b — ją dengia
      būtent tam skirtas `46-oru-reiskiniai`, tad T6 nėra „tema be
      modulio“ patikra
  T7  `check_agents`-nepriklausoma: sakinio tekste nėra šių temų —
      rezultatas gaunamas iš tikrų `content/lt/grade-01` failų

Be tinklo, be git, be failų rašymo. Tinka CI ciklui `for f in probe_*.py`.

Naudojimas:
    python3 scripts/probe_scope_topic_state.py     # 0 — visi lūkesčiai išsipildė
"""

from __future__ import annotations

import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "agents"))
sys.path.insert(0, str(HERE))

import scope  # noqa: E402
import curriculum_backlog as cb  # noqa: E402

results: list[tuple[str, bool, str]] = []


def case(name: str, ok: bool, detail: str) -> None:
    results.append((name, ok, detail))
    print(f"{'✔' if ok else 'KLAIDA'} {name} — {detail}")


# Dirbtiniai moduliai: (id, normalizuotas tekstas), kaip grąžina `_module_texts()`.
CREATIVE = [
    # Failas vadinasi temos žodžiais, tekstas — kūrybinis (tikras atvejis:
    # 30-dienos-rezimas-mityba „Vėliau keltis — trumpesni pusryčiai“).
    ("30-dienos-rezimas-mityba", "veliau keltis trumpesni pusryciai"),
    # Nesusijęs modulis, kuris turi vieną atsitiktinį žodį.
    ("08-metu-laikai", "metu laikai ziema vasara ruduo pavasaris"),
]

# ---------------------------------------------------------------------------
# T1 — failo vardo sutapimas įskaitomas
# ---------------------------------------------------------------------------
st = scope.topic_state("Dienos rėžimas", CREATIVE)
case("T1 kūrybinis pavadinimas, failas temos žodžiais → ne „missing“",
     st["covered"] and st["modules"][:1] == ["30-dienos-rezimas-mityba"],
     f"covered={st['covered']} matched={st['matched']}/{st['need']} "
     f"mods={st['modules'][:2]}")

# ---------------------------------------------------------------------------
# T2 — tas pats žodis neskaičiuojamas du kartus
# ---------------------------------------------------------------------------
same = [("14-pinigai", "pinigai monetos")]
hit = scope.topic_hits("Pinigai", same)
case("T2 vienas žodis tekste IR faile → total 1 (ne 2)",
     hit["rows"] and hit["rows"][0]["total"] == 1,
     f"rows={hit['rows']}")

# ---------------------------------------------------------------------------
# T3 — dalinis sutapimas lieka „partial“
# ---------------------------------------------------------------------------
# Modulio tekstas IR failo vardas turi tik vieną temos žodį („sakinio“), o
# „struktūra“ nevartoja — todėl 1 iš 2.
half = [("03-sakinio-zodziai", "sakinio zodziu tvarka")]
st = scope.topic_state("Sakinio struktūra", half)
case("T3 rastas 1 iš 2 žodžių → partial, ne covered",
     (not st["covered"]) and st["partial"],
     f"covered={st['covered']} partial={st['partial']} "
     f"matched={st['matched']}/{st['need']} text={st['text_matched']}")

# ---------------------------------------------------------------------------
# T4 — abu skaitytojai sutaria tai pačiai temai
# ---------------------------------------------------------------------------
real_modules = scope._module_texts(1)
backlog = cb.build(1)
by_topic = {r["topic"].lower(): r for r in backlog["rows"]}
mismatch: list[str] = []
for c in scope.coverage(1):
    state = ("covered" if c["covered"] else
             "partial" if c["partial"] else "missing")
    row = by_topic.get(c["topic"].lower())
    if row is None:
        continue  # žmogaus tema, kurios nėra programos eilutėje — tikrinama T1–T3
    if row["status"] != state:
        mismatch.append(f"{c['topic']}: min_topics={state} backlog={row['status']}")
case("T4 žmogaus blokas ir programos blokas sutaria",
     not mismatch,
     f"nesutarimų {len(mismatch)}" + (f" — {'; '.join(mismatch[:3])}" if mismatch else ""))

# ---------------------------------------------------------------------------
# T5 — neigiama kontrolė: senasis sprendimas be failo vardo
# ---------------------------------------------------------------------------
def old_state(topic: str, modules: list[tuple[str, str]]) -> str:
    """Buvusi `coverage()` sąlyga: sprendžia TIK iš `matched` (teksto)."""
    words = [w for w in scope._norm(topic).split() if len(w) >= 4] or scope._norm(topic).split()
    need = max(1, -(-len(words) * 6 // 10))
    best = 0
    for _mid, blob in modules:
        best = max(best, sum(1 for w in words if scope._word_hits(w, blob)))
    return "covered" if best >= need else "partial" if best else "missing"

creative_topics = [t["topic"] for t in backlog["rows"]]
old_and_new = []
for topic in creative_topics:
    new_state = scope.topic_state(topic, real_modules)
    new = ("covered" if new_state["covered"] else
           "partial" if new_state["partial"] else "missing")
    old = old_state(topic, real_modules)
    if old != new:
        old_and_new.append(f"{topic}: senas={old} naujas={new}")
case("T5 neigiama kontrolė — senasis sprendimas bent vieną temą rodo kitaip",
     bool(old_and_new),
     f"skiriasi {len(old_and_new)}" + (f" — {old_and_new[0]}" if old_and_new else
                                        " (senasis ir naujasis niekur nesiskyrė)"))

# ---------------------------------------------------------------------------
# T6 — „Orų reiškiniai“ nepasiima iš kitų modulių (prefiksų spąstai)
# ---------------------------------------------------------------------------
# Iki #905–#907 realiame kataloge nebuvo nė vieno modulio šiai temai, tad
# zondas klausė „ar tema be modulio“ ir tikėjosi `not covered`. Po #905–#907
# yra `46-oru-reiskiniai` — tema **padengta teisingai**, ir senoji forma
# („lieka be modulio“) būtų raudona dėl teisingo darbo (LL-38 atvirkštinė
# pusė). Todėl klausimas išskaidytas: T6 — ar kiti moduliai jos nepasiima
# (spąstai `14-blizgi-dar-nereiskia-sviesi` id'e „nereiskia“ turi „reisk“,
# o temos žodis „reiskiniai“ neturi sutapti su „reiškia“); T6b — ar ją
# dengia būtent tas modulis, kuris tam skirtas.
trap_modules = [(mid, blob) for mid, blob in real_modules
                if mid != "46-oru-reiskiniai"]
weather = scope.topic_state("Orų reiškiniai", trap_modules)
case("T6 „Orų reiškiniai“ nepasiimama iš kitų modulių (prefiksų spąstai)",
     not weather["covered"] and not weather["partial"],
     f"covered={weather['covered']} partial={weather['partial']} "
     f"mods={weather['modules']}")

real_weather = scope.topic_state("Orų reiškiniai", real_modules)
case("T6b tą temą dengia būtent 46-oru-reiskiniai",
     real_weather["covered"] and real_weather["modules"][:1] == ["46-oru-reiskiniai"],
     f"covered={real_weather['covered']} mods={real_weather['modules'][:2]}")

# ---------------------------------------------------------------------------
# T7 — rezultatas iš tikrų failų, ne iš sąrašo šiame zonde
# ---------------------------------------------------------------------------
real_count = len(real_modules)
real_covered = sum(1 for c in scope.coverage(1) if c["covered"])
case("T7 skaičiuota iš tikrų content/lt/grade-01 failų",
     real_count >= 90 and real_covered >= 1,
     f"modulių {real_count}, padengtų žmogaus temų {real_covered}")

failed = [name for name, ok, _detail in results if not ok]
print()
print(f"{len(results) - len(failed)}/{len(results)} lūkesčių išsipildė")
if failed:
    print("Nepraėjo: " + ", ".join(failed))
raise SystemExit(0 if not failed else 1)
