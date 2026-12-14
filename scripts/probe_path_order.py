#!/usr/bin/env python3
"""Zondas `check_published.py` ėjimo tvarkos patikrai — pakartojamas, be tinklo.

Kodėl šis failas egzistuoja (LL-36, LL-21). #41652 prašė, kad įrankis matytų
ne tik `path.json` **aibę**, bet ir **santykinę tvarką**: kai modulis
perkeliamas, visi skaičiai pranešime sutampa, o vaiko „Tęsk nuo čia“ taškas
persikelia. Tokios patikros negalima palikti vien docstring'e: teiginys
„perstatymas dabar raudonas“ turi turėti paleidžiamą įrodymą, kuris išlieka
repo (todėl `scratch/` zondai čia netinka — jų repo istorijoje nėra).

Zondas tikrina `reordered_ids()`, `inserted_midsequence()`,
`path_order_baseline()`, `pin_inserted()` ir `path_order_check()` su **laikinu**
užfiksuotos tvarkos failu. Repo failai nekeičiami, tinklo užklausų nėra.

M1–M3 (pasiūlymas #105013) tikrina matavimą, kuris lygina užfiksuotą seką su
**ankstesne jos git versija**. Be jo įterpimas į vidurį, atliktas tame pačiame
commite kaip užfiksuotos sekos perrašymas, išlieka nebematomas (LL-36).

K1–K6 (paleidimas #486, pasiūlymas #42399) tikrina patį CI režimą
`path_order_gate()`. Jam neužtenka „funkcija grąžina sąrašą“: vartai, kurie
šviežiame klone lygintų su `HEAD`, būtų žali visada (ten `HEAD` **yra** darbinė
kopija). Todėl zondas tikrina ir rc, ir tai, kad be užfiksuotos sekos rezultatas
yra „neišmatuota“ su rc 1, o ne tyli žalia.

Naudojimas:
    python3 scripts/probe_path_order.py      # 0 — visi lūkesčiai išsipildė
"""

from __future__ import annotations

import json
import pathlib
import re
import sqlite3
import subprocess
import sys
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

import check_published as cp  # noqa: E402

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str) -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")


def write_pin(path: pathlib.Path, grade: int, seq: list[str],
              when: str = "2026-11-23T00:00:00+02:00") -> None:
    data = {"note": "zondo laikina seka", "grades": {str(grade): {
        "accepted_at": when, "note": "zondas", "sequence": seq}}}
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


def ordered(seq: list[str], subset: list[str]) -> bool:
    """Ar `subset` ID pasirodo `seq` tokia pačia santykine tvarka."""
    pos = {m: i for i, m in enumerate(seq)}
    got = [pos[m] for m in subset if m in pos]
    return got == sorted(got)


BASE = ["a-01", "a-02", "a-03", "a-04", "a-05", "a-06"]


def main() -> int:
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="suprask-path-order-"))
    pin = tmp / "known_path_order.json"
    original = cp.PATH_ORDER
    cp.PATH_ORDER = pin  # zondas kalba su laikinu failu, ne su repo

    try:
        # A. Užfiksuota seka = dabartinė seka → jokio trūkumo.
        write_pin(pin, 1, BASE)
        out = cp.path_order_check(1, BASE)
        check("A tvarka sutampa su užfiksuota",
              out["path_reordered"] == [] and out["path_inserted_midsequence"] == []
              and out["path_order_checked"] is True,
              f"reordered={out['path_reordered']} inserted={out['path_inserted_midsequence']}")

        # B. Naujas modulis prirašytas gale → aibė auga, tvarka nepajudėta.
        grown = BASE + ["a-07"]
        out = cp.path_order_check(1, grown)
        check("B prirašymas gale nėra perstatymas",
              out["path_reordered"] == [] and out["path_inserted_midsequence"] == [],
              f"reordered={out['path_reordered']} inserted={out['path_inserted_midsequence']}")

        # C. Naujas modulis įterptas į vidurį → geltona, bet ne raudona.
        out = cp.path_order_check(1, BASE[:3] + ["a-99"] + BASE[3:])
        check("C įterpimas viduryje matomas kaip inserted_midsequence",
              out["path_reordered"] == [] and out["path_inserted_midsequence"] == ["a-99"],
              f"reordered={out['path_reordered']} inserted={out['path_inserted_midsequence']}")

        # B2. Riba, nuo kurios priklauso visas skirtumas: naujas ID **prieš**
        #     paskutinį seną yra „viduryje“, **po** jo — „gale“. Be šio
        #     lūkesčio J galėtų būti žalias ir tada, kai įrankis traktuoja
        #     paskutinę poziciją kaip vidurį.
        before_last = BASE[:-1] + ["a-98"] + BASE[-1:]
        after_last = BASE + ["a-97"]
        mid_out = cp.path_order_check(1, before_last)
        tail_out = cp.path_order_check(1, after_last)
        check("B2 riba prie paskutinio seno ID: prieš — viduryje, po — gale",
              mid_out["path_inserted_midsequence"] == ["a-98"]
              and tail_out["path_inserted_midsequence"] == [],
              f"prieš={mid_out['path_inserted_midsequence']} "
              f"po={tail_out['path_inserted_midsequence']}")

        # D. Du gretimi seni ID sukeisti → raudona, įvardytas bent vienas.
        swapped = BASE[:]
        swapped[2], swapped[3] = swapped[3], swapped[2]
        out = cp.path_order_check(1, swapped)
        check("D gretimų ID sukeitimas yra perstatymas",
              len(out["path_reordered"]) == 1
              and out["path_reordered"][0] in ("a-03", "a-04"),
              f"reordered={out['path_reordered']}")

        # E. Modulis perkeltas iš galo į vidurį → įvardytas būtent jis.
        moved = BASE[:2] + ["a-06"] + BASE[2:5]
        out = cp.path_order_check(1, moved)
        check("E perkeltas ID įvardytas tiksliai",
              out["path_reordered"] == ["a-06"],
              f"reordered={out['path_reordered']}")

        # F. Išėmus vieną seną ID, likusių tvarka nesikeičia → ne perstatymas.
        removed = [m for m in BASE if m != "a-03"]
        out = cp.path_order_check(1, removed)
        check("F pašalintas ID nėra perstatymas",
              out["path_reordered"] == [] and out["path_inserted_midsequence"] == [],
              f"reordered={out['path_reordered']} inserted={out['path_inserted_midsequence']}")

        # G. Teiginio invariantas: pašalinus `path_reordered`, likusi seka
        #    tikrai atitinka užfiksuotą — kitaip pranešimas kaltintų ne tuos.
        shuffled = ["a-04", "a-01", "a-06", "a-02", "a-05", "a-03"]
        bad = cp.reordered_ids(shuffled, BASE)
        rest = [m for m in shuffled if m not in set(bad)]
        ok = ordered(BASE, rest) and len(bad) > 0
        check("G „pašalinus įvardytus ID tvarka atitinka ankstesnę“",
              ok, f"reordered={bad} likę={rest}")

        # H. Sekos failo nėra → patikra neapsimeta švaria: arba lyginama su
        #    HEAD ir tai pasakoma, arba `checked` lieka False su priežastimi.
        pin.unlink()
        real_path_seq = json.loads(
            (ROOT / "content/lt/grade-01/path.json").read_text(encoding="utf-8"))["sequence"]
        out = cp.path_order_check(1, real_path_seq)
        note_h = out.get("path_order_note", "")
        check("H1 be užfiksuotos sekos pasakoma, kad apsauga neįjungta",
              out["path_order_checked"] is True
              and "known_path_order" in note_h
              and "HEAD" in out["path_order_baseline"],
              f"label={out['path_order_baseline']!r} note={note_h[:60]!r}")
        # H1b (#56887): tas pats, bet su NEcommitintu `path.json` — būtent
        # tokia būsena vyksta kūrėjo darbe. Iki pataisos `path_order_baseline()`
        # pastabą rašydavo tik švariame medyje, tad zondas tapdavo raudonas
        # būtent tada, kai saugomas darbas vyksta — ir kūrėjas mokydavosi jo
        # nepaleisti. Pastaba dabar pasako faktą (apsaugos nėra), o ne darbo
        # kopinėjimo būseną, todėl abu atvejai įvardijami.
        dirty_seq = real_path_seq + ["99-tik-zonde"]
        out_dirty = cp.path_order_check(1, dirty_seq)
        check("H1b necommitintas path.json taip pat įvardija išjungtą apsaugą",
              out_dirty["path_order_checked"] is True
              and "known_path_order" in out_dirty.get("path_order_note", "")
              and "darbinė kopija" in out_dirty["path_order_baseline"],
              f"label={out_dirty['path_order_baseline']!r} "
              f"note={out_dirty.get('path_order_note', '')[:50]!r}")
        shuffled_real = real_path_seq[:]
        shuffled_real[3], shuffled_real[4] = shuffled_real[4], shuffled_real[3]
        out = cp.path_order_check(1, shuffled_real)
        check("H2 necommitintas pakeitimas lyginamas su HEAD",
              out["path_order_checked"] is True
              and "HEAD" in out["path_order_baseline"]
              and len(out["path_reordered"]) > 0,
              f"label={out['path_order_baseline']!r} reordered={len(out['path_reordered'])}")
        out = cp.path_order_check(99, BASE)
        check("H3 nėra nei sekos, nei HEAD failo → checked False, ne „gera“",
              out["path_order_checked"] is False and "neužfiksuota" in out.get("path_order_note", ""),
              f"checked={out['path_order_checked']} note={out.get('path_order_note', '')[:60]!r}")

        # I. Sugadintas sekos failas nesugriauna įrankio.
        pin.write_text("{ ne json", encoding="utf-8")
        out = cp.path_order_check(1, BASE)
        check("I sugadintas sekos failas neša išimtį",
              isinstance(out, dict) and out["path_reordered"] == [],
              f"checked={out['path_order_checked']} note={out.get('path_order_note', '')[:60]!r}")

        # J. Tikras repo: užfiksuota seka egzistuoja, o path.json gali turėti
        # naujų ID, įterptų sąmoningai (pagal AGENTS.md leidžiama, jei esama
        # tvarka nesikeičia). Todėl tikrinama: visi užfiksuoti ID yra, nė vienas
        # nepajudėtas, o kiekvienas papildomas **viduryje** įvardytas kaip
        # įterptas. Skaičių lyginti negalima — po užfiksavimo (2026-11-23)
        # kūrėjas į 1 klasę įdėjo 5 modulius, tad lygybė tapo neteisingu
        # lūkesčiu, o raudoni vartai dėl teisingo darbo moko juos apeiti
        # (LL-38 — slenkstis, nuslinkęs nuo duomenų).
        #
        # Lūkestis skaičiuojamas TOMIS PAČIOMIS taisyklėmis kaip įrankis:
        # `inserted_midsequence()` matuoja **poziciją** (naujas ID prieš
        # paskutinį seną), o ne aibės skirtumą. 2026-11-24 būtent čia zondas
        # ir supuvo: 5 nauji ID, 4 jų viduryje, 1 gale, o lūkestis ėmė visą
        # aibės skirtumą (5) — zondas tapo raudonas dėl teisingo repo, o kad
        # jo niekas nepaleido CI, to niekas nematė (LL-182).
        cp.PATH_ORDER = original
        real_pin = json.loads(original.read_text(encoding="utf-8"))
        real_seq = list((real_pin.get("grades") or {}).get("1", {}).get("sequence") or [])
        path_seq = json.loads((ROOT / "content/lt/grade-01/path.json").read_text(encoding="utf-8"))["sequence"]
        out = cp.path_order_check(1, path_seq)
        new_ids = [m for m in path_seq if m not in set(real_seq)]
        pos = {m: i for i, m in enumerate(path_seq)}
        last_old = max((pos[m] for m in real_seq if m in pos), default=-1)
        expected_mid = [m for m in new_ids if pos[m] < last_old]
        expected_tail = [m for m in new_ids if pos[m] > last_old]
        check("J repo 1 klasės seka užfiksuota, seni ID nepajudėti",
              bool(real_seq) and out["path_order_checked"] is True
              and out["path_reordered"] == []
              and sorted(out["path_inserted_midsequence"]) == sorted(expected_mid)
              and set(real_seq) <= set(path_seq),
              f"pin={len(real_seq)} path={len(path_seq)} "
              f"viduryje={len(out['path_inserted_midsequence'])}/{len(expected_mid)} "
              f"gale={len(expected_tail)} "
              f"label={out['path_order_baseline'][:40]!r}")

        # J2. Ta pati riba neigiamai: ID, prirašytas **gale**, neturi būti
        #     įvardytas kaip įterptas į vidurį. Būtent šios dvi krūvos
        #     sumaišymas ir padarė J raudoną (aibė ≠ pozicija).
        check("J2 prirašytas gale nėra „įterptas į vidurį“",
              all(m not in out["path_inserted_midsequence"] for m in expected_tail),
              f"gale={expected_tail or '—'} "
              f"viduryje={sorted(out['path_inserted_midsequence'])}")

        # K. CI režimas `--path-order` (pasiūlymas #42399). Lyginama TIK su
        #    užfiksuota seka: šviežiame klone `HEAD` yra darbinė kopija, tad
        #    HEAD fallback'as duotų žalią visada.
        import contextlib
        import io

        cp.PATH_ORDER = pin
        gate_seq = json.loads(
            (ROOT / "content/lt/grade-01/path.json").read_text(encoding="utf-8"))["sequence"]
        write_pin(pin, 1, gate_seq)
        gate = cp.path_order_gate(1)
        check("K1 užfiksuota seka = path.json → ok, išmatuota",
              gate["ok"] is True and gate["checked"] is True
              and gate["reordered"] == [] and not gate["error"]
              and gate["sequence_len"] == len(gate_seq),
              f"ok={gate['ok']} checked={gate['checked']} n={gate['sequence_len']}")

        moved_seq = gate_seq[:]
        moved_id = moved_seq.pop(40)
        moved_seq.insert(3, moved_id)
        write_pin(pin, 1, moved_seq)
        gate = cp.path_order_gate(1)
        check("K2 realus perstatymas → ok False, įvardytas būtent jis",
              gate["ok"] is False and gate["checked"] is True
              and moved_id in gate["reordered"],
              f"ok={gate['ok']} reordered={gate['reordered']} perkeltas={moved_id}")

        pin.unlink()
        gate = cp.path_order_gate(1)
        check("K3 nėra užfiksuotos sekos → ok False, o ne tyli žalia",
              gate["ok"] is False and gate["checked"] is False
              and "NEIŠMATUOTA" in gate["note"],
              f"ok={gate['ok']} checked={gate['checked']} note={gate['note'][:50]!r}")

        write_pin(pin, 1, gate_seq)
        gate = cp.path_order_gate(99)
        check("K4 nėra path.json → ok False su priežastimi, ne išimtis",
              gate["ok"] is False and "neperskaitytas" in gate["error"],
              f"ok={gate['ok']} error={gate['error'][:50]!r}")

        # K5. rc yra tai, kuo remiasi CI (LL-10 — statusas pagal išėjimo kodą).
        write_pin(pin, 1, gate_seq)
        buf_ok = io.StringIO()
        with contextlib.redirect_stdout(buf_ok):
            rc_ok = cp.path_order_main(1, False)
        write_pin(pin, 1, moved_seq)
        buf_bad = io.StringIO()
        with contextlib.redirect_stdout(buf_bad):
            rc_bad = cp.path_order_main(1, False)
        check("K5 rc 0 kai tvarka gera, rc 1 kai pajudėta (ir ID pranešime)",
              rc_ok == 0 and rc_bad == 1 and moved_id in buf_bad.getvalue()
              and "NEIŠMATUOTA" not in buf_ok.getvalue(),
              f"rc_ok={rc_ok} rc_bad={rc_bad} id_pranešime={moved_id in buf_bad.getvalue()}")

        # K6. Režimas turi būti BE git ir BE tinklo — kitaip jis CI klone matuotų
        #     ne tą patį. Zondas uždraudžia abu kvietimus ir tikisi rc 0.
        write_pin(pin, 1, gate_seq)

        def boom(*a, **k):
            raise AssertionError("maršruto tvarkos režimas palietė git arba tinklą")

        real_run, real_urlopen = cp.subprocess.run, cp.urllib.request.urlopen
        cp.subprocess.run, cp.urllib.request.urlopen = boom, boom
        try:
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                rc_offline = cp.path_order_main(1, False)
        finally:
            cp.subprocess.run, cp.urllib.request.urlopen = real_run, real_urlopen
        check("K6 režimas be git ir be tinklo → rc 0, visi žingsniai",
              rc_offline == 0 and f"{len(gate_seq)} žingsnių" in buf.getvalue(),
              f"rc={rc_offline} laukta {len(gate_seq)} žingsnių, "
              f"išvestis={buf.getvalue().strip()[:60]!r}")

        # L. Aprėptis (#592). Tai ne perstatymas, o tai, ar `reordered` apskritai
        #    GALI suveikti: jis lygina tik poras, kurių abu nariai yra bazėje,
        #    tad ID, pridėtas po užfiksavimo, buvo visiškai už matavimo ribos.
        #    Matuota 2026-11-27 tikrame repo: 72 užfiksuoti, 87 sekoje.
        #
        #    L1 — neigiama kontrolė: su sena (siauresne) baze dviejų
        #    neužfiksuotų ID sukeitimas `reordered` NEMATO, o `unpinned` jį
        #    įvardija. Būtent šis lūkestis ir būtų raudonas be šios pataisos
        #    (senas įrankis `unpinned` neturėjo).
        base8 = [f"a-0{i}" for i in range(1, 9)]
        grown8 = base8[:6] + ["a-07", "a-08"]
        write_pin(pin, 1, base8[:6])
        swapped_new = grown8[:]
        swapped_new[-1], swapped_new[-2] = swapped_new[-2], swapped_new[-1]
        out = cp.path_order_check(1, swapped_new)
        check("L1 neužfiksuotų ID sukeitimas nemato „reordered“, bet įvardija „unpinned“",
              out["path_reordered"] == [] and out["path_unpinned"] == ["a-08", "a-07"],
              f"reordered={out['path_reordered']} unpinned={out['path_unpinned']}")

        #    L2 — sausos eigos `--accept-order` nieko nerašo, o pasako, ką
        #    užfiksuotų. Sąrašas turi būti būtent trūkstami ID. `CONTENT`
        #    nukreipiamas į laikiną katalogą: zondas negali rašyti į repo.
        tmp_content = tmp / "content"
        (tmp_content / "grade-01").mkdir(parents=True, exist_ok=True)
        real_content = cp.CONTENT
        cp.CONTENT = tmp_content
        (tmp_content / "grade-01" / "path.json").write_text(
            json.dumps({"sequence": grown8}, ensure_ascii=False), encoding="utf-8")
        dry = cp.accept_order(1, apply=False)
        check("L2 `accept_order` sausa eiga: nieko neįrašo, įvardija trūkstamus",
              dry["ok"] is True and dry["applied"] is False
              and dry["added"] == ["a-07", "a-08"]
              and dry["pinned_before"] == 6 and dry["sequence_len"] == 8,
              f"ok={dry['ok']} applied={dry['applied']} added={dry['added']}")

        #    L3 — `--apply` užfiksuoja TIK trūkstamus, o užfiksuotų ID
        #    santykinės tvarkos nekeičia. Tai sutarties sąlyga: papildymas
        #    negali tyliai įteisinti perstatymo.
        applied = cp.accept_order(1, apply=True)
        pin_doc = json.loads(pin.read_text(encoding="utf-8"))["grades"]["1"]
        check("L3 `--apply` papildo seka, senų ID tvarkos nekeičia",
              applied["applied"] is True
              and pin_doc["sequence"] == grown8
              and ordered(pin_doc["sequence"], base8[:6]),
              f"seq={pin_doc['sequence']}")

        #    L3a — provenencija (LL-236). Pastaba, kurią `--apply` įrašo,
        #    iki #602 buvo `f"Aprėptis išplėsta #592: …"` — numeris ranka.
        #    Todėl kiekvienas paleidimas įrašydavo tą patį skaičių su
        #    naujais dydžiais, o `git diff` atrodė kaip tiksli žymė.
        #    Zondas klausia ne „ar yra numeris“, o „ar tai TAS numeris,
        #    kuris buvo perduotas“ — kitaip kieta konstanta praeitų.
        #    Seka vėl susiaurinama: po L3 `added` būtų tuščias, o tada
        #    `accept_order()` grąžina anksčiau, nieko neįrašęs.
        write_pin(pin, 1, base8[:6])
        applied_run = cp.accept_order(1, apply=True, run_id=602)
        note_run = json.loads(pin.read_text(encoding="utf-8"))["grades"]["1"]["note"]
        check("L3a pastaba neša perduotą paleidimo numerį, ne kietą #592",
              applied_run["applied"] is True and "#602" in note_run,
              f"applied={applied_run['applied']} note={note_run[:40]!r}")

        #    L3b — neigiama kontrolė: be numerio (rankinis bėgimas) pastaba
        #    neturi skelbti NEI vieno `#<skaičius>` — „nežinau“ yra teisinga,
        #    o išgalvotas numeris yra tas pats defektas kita forma.
        write_pin(pin, 1, base8[:6])
        no_run = cp.accept_order(1, apply=True)
        note_no_run = json.loads(pin.read_text(encoding="utf-8"))["grades"]["1"]["note"]
        check("L3b be paleidimo numerio pastaba neturi išgalvoto #<nr>",
              no_run["applied"] is True
              and not re.search(r"#\d+", note_no_run),
              f"note={note_no_run[:40]!r}")

        #    L3c — dydžiai pastaboje perskaičiuojami iš to paties matavimo,
        #    kuriuo remiasi `--apply`, o ne rašomi ranka (LL-21). Šis
        #    lūkestis lygina abu skaičius su tikru sekos ilgiu.
        check("L3c pastabos skaičiai = seka, o ne ranka rašyti",
              f"turi {len(grown8)}" in note_no_run
              and f"seka aprėpė {len(base8[:6])}" in note_no_run,
              f"note={note_no_run[:90]!r}")

        #    L3e — LL-274. Įterpimas į VIDURĮ: pastaba privalo tai įvardyti,
        #    o `accept_order()` turi grąžinti įterptąjį ID. Iki šio pakeitimo
        #    pastaba visais atvejais sakė „perstatymas nebuvo pastebimas“, o
        #    po `--apply` `path_order_check()` signalo nebelikdavo — taigi
        #    faktas, kad 91 žingsnis pasislinko, išnykdavo iš visų išėjimų.
        #    Matuojama dviem kryptimis: pastabos tekstu IR tuo, kad signalas
        #    tikrai išnyksta iš `path_order_check()` (kitaip lūkestis būtų
        #    apie tekstą, ne apie priežastį).
        write_pin(pin, 1, base8[:6])
        mid_seq = base8[:2] + ["a-77"] + base8[2:]
        (tmp_content / "grade-01" / "path.json").write_text(
            json.dumps({"sequence": mid_seq}, ensure_ascii=False), encoding="utf-8")
        before_mid = cp.path_order_check(1, mid_seq)
        mid_applied = cp.accept_order(1, apply=True, run_id=655)
        note_mid = json.loads(pin.read_text(encoding="utf-8"))["grades"]["1"]["note"]
        after_mid = cp.path_order_check(1, mid_seq)
        check("L3e įterpimas į vidurį įvardijamas pastaboje, ne tik „nepastebimas“",
              mid_applied["applied"] is True
              and mid_applied.get("inserted_midsequence") == ["a-77"]
              and "a-77" in note_mid and "VIDURĮ" in note_mid
              and before_mid["path_inserted_midsequence"] == ["a-77"]
              and after_mid["path_inserted_midsequence"] == [],
              f"before={before_mid['path_inserted_midsequence']} "
              f"after={after_mid['path_inserted_midsequence']} "
              f"ret={mid_applied.get('inserted_midsequence')} "
              f"note_has_mid={'VIDURĮ' in note_mid}")

        #    L3f — neigiama kontrolė tam pačiam: prirašymas GALE neturi
        #    gauti „VIDURĮ“ žinios. Be jos L3e praeitų ir tada, kai įrankis
        #    kiekvieną papildymą vadina įterpimu į vidurį.
        write_pin(pin, 1, base8[:6])
        (tmp_content / "grade-01" / "path.json").write_text(
            json.dumps({"sequence": base8[:6] + ["a-88"]}, ensure_ascii=False),
            encoding="utf-8")
        tail_applied = cp.accept_order(1, apply=True, run_id=655)
        note_tail = json.loads(pin.read_text(encoding="utf-8"))["grades"]["1"]["note"]
        check("L3f prirašymas gale NĖRA vadinamas įterpimu į vidurį",
              tail_applied["applied"] is True
              and tail_applied.get("inserted_midsequence") == []
              and "VIDURĮ" not in note_tail,
              f"ret={tail_applied.get('inserted_midsequence')} "
              f"note_has_mid={'VIDURĮ' in note_tail}")

        #    L3e/L3f rašė į `path.json` (vidurys, tada kitas gale). Grąžinama
        #    ta būsena, kurios laukia L3d ir L4 — kitaip vėlesni lūkesčiai
        #    matuotų mano paties likutį, o ne savo scenarijų (LL-21).
        (tmp_content / "grade-01" / "path.json").write_text(
            json.dumps({"sequence": grown8}, ensure_ascii=False), encoding="utf-8")

        #    L3d — paleidimo numerio ŠALTINIS (LL-254). L3a įrodo, kad
        #    perduotas numeris įrašomas; neįrodo, kad jį kas nors perduoda.
        #    Iki šio pakeitimo `--run-id` pagalba skelbė „paduoda
        #    agents/run.py“, o `run.py` jo niekada nepaduodavo: kiekviena
        #    agento pastaba likdavo be numerio, nors numeris buvo žinomas
        #    (`runs.db`, status='running'). Zondas kalba su TIKRA sqlite
        #    baze laikname kataloge — tikrina, ką `current_run_id()` grąžina,
        #    o ne ką ji galėtų grąžinti.
        real_run_db = getattr(cp, "RUN_DB", None)
        db_path = tmp / "runs.db"
        #    Senas įrankis `current_run_id()` neturi — tai ir yra defektas,
        #    tad zondas turi jį PRANEŠTI, o ne lūžti AttributeError (LL-36:
        #    teiginys apie seną elgesį turi būti paleidžiamas ir švarus).
        check("L3d įrankis turi `current_run_id()` — numerio šaltinį, ne vien CLI vartus",
              callable(getattr(cp, "current_run_id", None)),
              f"turi={callable(getattr(cp, 'current_run_id', None))}")
        try:
            def write_runs(statuses: list[str]) -> None:
                db_path.unlink(missing_ok=True)
                conn = sqlite3.connect(db_path)
                conn.execute("CREATE TABLE runs (id INTEGER PRIMARY KEY "
                             "AUTOINCREMENT, role TEXT NOT NULL, "
                             "trigger TEXT NOT NULL DEFAULT 'manual', "
                             "status TEXT NOT NULL DEFAULT 'running', "
                             "started TEXT NOT NULL)")
                for st in statuses:
                    conn.execute("INSERT INTO runs (role, status, started) "
                                 "VALUES ('zondas', ?, '2026-11-29T00:00:00')", (st,))
                conn.commit()
                conn.close()

            cp.RUN_DB = db_path
            write_runs(["published", "published", "running"])
            get_run_id = getattr(cp, "current_run_id", None) or (lambda: "<nėra>")
            one = get_run_id()
            #    LL-271: VIENAS `running` įrašas NĖRA įrodymas, kad tai šis
            #    procesas. Bėgiklis kelia agentą per gateway, tad `run.py`
            #    protėvių grandinėje nėra — įrankis negali atskirti savo
            #    paleidimo nuo kito vaidmens, kuris ką tik pradėjo tame
            #    pačiame medyje. Matuota 2026-11-30 07:27:40: #646 numeris
            #    pateko į pastabą, nors failą rašė `kurejas`. Todėl vieno
            #    `running` įrašo numeris turi būti NEPRISIIMTAS (`None`).
            check("L3d vienas `running` įrašas → None (numeris nespėjamas)",
                  one is None, f"current_run_id()={one}")

            #    Bet eilutė turi būti MATOMA: „nežinau“ ir „nėra“ nėra tas
            #    pats, o `--accept-order` privalo pasakyti, kad numeris
            #    egzistuoja, tik neįrodytas (LL-37).
            unclaimed = getattr(cp, "unclaimed_running_runs", None)
            rows_seen = unclaimed() if callable(unclaimed) else "<nėra>"
            check("L3d neprisiimtos `running` eilutės įvardijamos, o ne nutylimos",
                  isinstance(rows_seen, list) and len(rows_seen) == 1
                  and rows_seen[0].get("id") == 3,
                  f"unclaimed_running_runs()={rows_seen}")

            write_runs(["published", "published"])
            none_running = get_run_id()
            check("L3d nė vieno `running` → None, o ne spėjamas skaičius",
                  none_running is None, f"current_run_id()={none_running}")

            write_runs(["running", "running"])
            two = get_run_id()
            check("L3d du `running` → None (nėra „tikėtina, kad tas“)",
                  two is None, f"current_run_id()={two}")

            cp.RUN_DB = tmp / "nera.db"
            missing = get_run_id()
            check("L3d nėra bazės → None, o ne lūžis",
                  missing is None, f"current_run_id()={missing}")

            #    Perdavus numerį ranka, jis turi pirmenybę prieš bazę:
            #    `--run-id` yra žmogaus/įrankio teiginys, o bazė — tik
            #    atspėjimas, kada tas pats procesas ėjo. Seka pirma
            #    susiaurinama: po L3 ji jau aprėpia visus 8 ID, tad
            #    `accept_order()` sąžiningai grąžintų „papildyti nereikia“
            #    ir pastabos nerašytų (tai ne defektas, o ankstyva išeitis).
            write_pin(pin, 1, base8[:6])
            pinned_note = cp.accept_order(1, apply=True, run_id=616)
            note_pinned = json.loads(pin.read_text(encoding="utf-8"))["grades"]["1"]["note"]
            check("L3d ranka perduotas numeris turi pirmenybę prieš DB",
                  pinned_note["applied"] is True and "#616" in note_pinned,
                  f"note={note_pinned[:40]!r}")
        finally:
            cp.RUN_DB = real_run_db

        #    L4 — po užfiksavimo tas pats sukeitimas JAU raudonas. Tai ir yra
        #    uždarymas: anksčiau nematomas perstatymas tampa matomu.
        out = cp.path_order_check(1, swapped_new)
        check("L4 po užfiksavimo tas pats sukeitimas yra perstatymas",
              len(out["path_reordered"]) >= 1 and out["path_unpinned"] == [],
              f"reordered={out['path_reordered']} unpinned={out['path_unpinned']}")

        #    L5 — jei jau užfiksuotų ID tvarka pajudėta, `accept_order`
        #    ATSISAKO: tai sprendimas, o ne aprėpties spraga. Priešingu atveju
        #    įrankis įteisintų būtent tą perstatymą, kurį turi sustabdyti
        #    (LL-37 atvirkštinė pusė — vartai, kurie visada žali).
        moved_seq = list(grown8)
        moved_seq[1], moved_seq[2] = moved_seq[2], moved_seq[1]
        (tmp_content / "grade-01" / "path.json").write_text(
            json.dumps({"sequence": moved_seq}, ensure_ascii=False), encoding="utf-8")
        before = pin.read_text(encoding="utf-8")
        refused = cp.accept_order(1, apply=True)
        after = pin.read_text(encoding="utf-8")
        check("L5 perstatymas atmetamas, o seka neperrašoma",
              refused["ok"] is False and "perstatymas" in refused["error"]
              and after == before,
              f"ok={refused['ok']} error={refused['error'][:70]!r} nepakito={after == before}")

        #    L6 — sugadintas užfiksuotos sekos failas: nerąšoma, kad
        #    neprarastume kitų klasių įrašų (tylus sutarties perrašymas).
        (tmp_content / "grade-01" / "path.json").write_text(
            json.dumps({"sequence": grown8}, ensure_ascii=False), encoding="utf-8")
        write_pin(pin, 1, base8[:6])
        pin.write_text("{ ne json", encoding="utf-8")
        corrupt = cp.accept_order(1, apply=True)
        check("L6 sugadintas sekos failas neperrašomas",
              corrupt["ok"] is False and corrupt["applied"] is False,
              f"ok={corrupt['ok']} error={corrupt['error'][:60]!r}")
        cp.CONTENT = real_content

        #    L7 — tikras repo: lyginama su **dokumentuotu** CI režimo
        #    kontraktu (`path_order_gate()`), ne su „galutine“ būsena.
        #    Kontraktas (žr. `path_order_gate()` docstring ir #592) sako:
        #    `unpinned` yra **geltona** ir rc nekeičia, nes ką tik prirašyto
        #    modulio tvarkos dar neužfiksavo niekas — užfiksuoja publikavimo
        #    agentas, o ne kūrėjo commit'as. Iki šios pataisos L7 reikalavo
        #    `unpinned == []`, tad kiekvienas kūrėjo commit'as, pridėjęs
        #    modulį į `path.json` galą, buvo raudonas iki sekančio
        #    publikavimo bėgimo. Matuota 2026-12-14 (#905–#907: 4 moduliai
        #    gale): CI žingsnis „Zondai (be tinklo)“ krito tris commit'us iš
        #    eilės su `pin aprėptis 111/115` — vartas baudė teisingą darbą
        #    (LL-38 forma: slenkstis griežtesnis už standartą).
        cp.PATH_ORDER = original
        real_out = cp.path_order_check(1, path_seq)
        pin_real = cp.pinned_sequence(1)
        pinned = list((pin_real or {}).get("seq") or [])
        gone = [m for m in pinned if m not in path_seq]
        check("L7 repo tvarka išmatuota: seni ID nepajudėti ir neprapuolę",
              real_out["path_order_checked"] is True
              and real_out["path_reordered"] == []
              and not gone,
              f"pin aprėptis {len(path_seq) - len(real_out['path_unpinned'])}/"
              f"{len(path_seq)}, pajudėta {real_out['path_reordered'] or '—'}, "
              f"prapuolę {gone or '—'}")

        #    L8 — neužfiksuoti ID turi būti **įvardijami**, o ne tyliai
        #    praleisti, IR jie rc nekeičia. Būtent tai yra dokumentuota
        #    geltona, kuria remiasi CI žingsnis `--path-order`; L7 anksčiau
        #    reikalavo priešingai. L8 saugo, kad L7 sušvelninus neliktų
        #    tylios žalios: pranešimas privalo pasakyti, kurių ID seka dar
        #    neaprėpia.
        cp.PATH_ORDER = pin
        write_pin(pin, 1, path_seq[:-2])
        tail = path_seq[-2:]
        buf_unp = io.StringIO()
        with contextlib.redirect_stdout(buf_unp):
            rc_unp = cp.path_order_main(1, False)
        gate_unp = cp.path_order_gate(1)
        cp.PATH_ORDER = original
        check("L8 neužfiksuoti ID įvardyti, rc 0 (dokumentuota geltona)",
              rc_unp == 0 and gate_unp["ok"] is True
              and gate_unp["unpinned"] == tail
              and all(m in buf_unp.getvalue() for m in tail),
              f"rc={rc_unp} unpinned={gate_unp['unpinned']}")

        #    L9 — L7 trečiasis dėmuo („neprapuolę“) turi būti išmatuotas, ne
        #    tuščias: `reordered_ids()` matuoja tik poras, kurių abu nariai
        #    yra `path.json`, tad ištrintas modulis jam yra **tyli žalia**.
        #    Šiandien tokį atvejį publikavimo režime randa `not_in_path`; L9
        #    įrodo, kad L7 sąlyga jį mato bent jau kaip sakinį.
        cp.PATH_ORDER = pin
        write_pin(pin, 1, path_seq[:-1] + ["zz-dinges"])
        out_gone = cp.path_order_check(1, path_seq)
        gone_l9 = [m for m in (cp.pinned_sequence(1) or {}).get("seq", [])
                   if m not in path_seq]
        cp.PATH_ORDER = original
        check("L9 užfiksuoto ID dingimas iš path.json matomas, ne tyli žalia",
              gone_l9 == ["zz-dinges"] and out_gone["path_reordered"] == [],
              f"gone={gone_l9} reordered={out_gone['path_reordered']}")

        #    M1–M2 — #105013 / LL-36. Defektas: tas pats commit'as įterpia
        #    modulį į VIDURĮ ir perrašo užfiksuotą seką, tad
        #    `inserted_midsequence()` jo nebemato (lygina su jau perrašytu
        #    sąrašu), o faktas lieka tik laisvoje pastaboje. Hermetinis
        #    scenarijus — laikinas git repo su dviem commit'ais, kad lūkestis
        #    nepriklausytų nuo tikros repo istorijos, kuri gali būti
        #    perrašyta.
        repo = tmp / "pin-repo"
        (repo / "scripts").mkdir(parents=True, exist_ok=True)
        git_cmd = ["git", "-C", str(repo), "-c", "user.name=zondas",
                   "-c", "user.email=zondas@example.invalid",
                   "-c", "commit.gpgsign=false"]

        def git(*args: str) -> None:
            subprocess.run(git_cmd + list(args), capture_output=True,
                           text=True, timeout=60)

        def write_repo_pin(seq: list[str]) -> None:
            (repo / "scripts" / "known_path_order.json").write_text(
                json.dumps({"grades": {"1": {
                    "accepted_at": "2026-12-13T00:00:00+02:00",
                    "sequence": seq}}}, ensure_ascii=False),
                encoding="utf-8")

        git("init", "-q")
        old_seq = ["a-01", "a-02", "a-03"]
        new_seq = ["a-01", "a-99", "a-02", "a-03"]  # įterpta į 2 vietą
        write_repo_pin(old_seq)
        git("add", "scripts/known_path_order.json")
        git("commit", "-qm", "seka")
        write_repo_pin(new_seq)          # tas pats commit'as: įterpimas + perrašymas
        git("add", "scripts/known_path_order.json")
        git("commit", "-qm", "iterpimas ir perrasymas")

        real_root = cp.ROOT
        cp.ROOT = repo
        cp.PATH_ORDER = repo / "scripts" / "known_path_order.json"
        try:
            blind = cp.path_order_check(1, new_seq)
        finally:
            cp.ROOT = real_root
            cp.PATH_ORDER = original

        check("M1 įterpimas į vidurį, perrašius užfiksuotą seką, nematomas senu matavimu",
              blind["path_inserted_midsequence"] == []
              and blind["path_reordered"] == [],
              f"inserted={blind['path_inserted_midsequence']} "
              f"reordered={blind['path_reordered']}")

        got = blind.get("path_pin_inserted") or []
        check("M2 tas pats įterpimas matomas iš užfiksuotos sekos istorijos, su vieta",
              [p["id"] for p in got] == ["a-99"]
              and got[0]["position"] == 2 and got[0]["of"] == 4
              and got[0]["before"] == "a-02"
              and bool(blind.get("path_pin_history_rev")),
              f"pin_inserted={got} rev={blind.get('path_pin_history_rev')}")

        #    M3 — neigiama kontrolė: kai istorijos nėra, tai turi būti
        #    pasakyta žodžiais, o ne tyli „įterpimo nebuvo“ (LL-37). Laikinas
        #    sekos failas guli už repo katalogo, tad git istorijos neturi.
        cp.PATH_ORDER = pin
        try:
            no_hist = cp.path_order_check(1, BASE)
        finally:
            cp.PATH_ORDER = original
        check("M3 be git istorijos — „neišmatuota“, o ne tuščias sąrašas",
              no_hist["path_pin_inserted"] == []
              and no_hist["path_pin_history_checked"] is False
              and "ne repo kataloge" in no_hist.get("path_pin_history_note", ""),
              f"checked={no_hist['path_pin_history_checked']} "
              f"note={no_hist.get('path_pin_history_note', '')[:40]!r}")
    finally:
        cp.PATH_ORDER = original
        # `CONTENT` gali likti nukreiptas į laikiną katalogą, jei lūkestis
        # išmetė išimtį tarp L2 ir L6 — tada likęs procesas matuotų ištrintą
        # katalogą (LL-36 atvirkštinė pusė).
        cp.CONTENT = ROOT / "content" / "lt"

    failed = [name for name, ok, _ in results if not ok]
    print(f"\n{len(results) - len(failed)}/{len(results)} lūkesčių išsipildė")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
