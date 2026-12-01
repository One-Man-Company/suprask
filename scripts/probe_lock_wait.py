#!/usr/bin/env python3
"""Zondas užrakto laukimo taisyklei (#516) — pakartojamas, be tinklo, < 5 s.

Kodėl šis failas egzistuoja (LL-36). Iki šio paleidimo `agents/run.py` laukė
užrakto VISADA 900 s, nors eilės vaidmens vienas darbas trunka iki 2098 s
(p95, `runs.db` 2026-11-24). Todėl grafinis vaidmuo, atėjęs eilės lango metu,
dūsdavo po 15 min ir visas jo dienos darbas virsdavo `skipped`. Matuota:
6 `skipped` paleidimai, 5 iš jų — `Užraktas užimtas ilgiau nei 900 s`;
`kritikas` neteko 2 iš 7 paleidimų (28 %) būtent taip (2026-11-20 #408,
2026-11-24 #511 — abu kartus kaltas `kalbu-redaktorius` eilė).

Taisyklės, kurias šis zondas laiko gyvas:

  Z1–Z4  `lock_wait_budget()` — laukiama ilgiau, kai laiko EILĖS vaidmuo, o
         `SUPRASK_LOCK_WAIT` visada laimi (rankinis paleidimas turi savo ribą).
  Z5–Z7  laukimo žymė `agents/.wait.<role>`: šviežia matoma, pasenusi ne
         (lūžęs procesas neturi amžinai blokuoti eilės), savas vaidmuo
         neskaičiuojamas.
  Z8–Z10 `yield_to_waiting()`: eilė užleidžia vietą laukiančiam ir pasako, kam;
         kai laukiančių nėra — negaišta nė sekundės.
  Z11–Z13 žymė NĖRA turinys: `RUNTIME_RE` ją atpažįsta, `.gitignore` ją ignoruoja,
         o publikuojamų failų sąrašas jos neima (kitaip žymė patektų į commit'ą
         kaip LL-45 atvejis su `.run.ideator.lock`).

Naudojimas:
    python3 scripts/probe_lock_wait.py      # 0 — visi lūkesčiai išsipildė
"""

from __future__ import annotations

import datetime as dt
import os
import pathlib
import sys
import tempfile
import time

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "agents"))

import run as runner  # noqa: E402

results: list[tuple[str, bool, str]] = []


def expect(name: str, got, want) -> None:
    results.append((name, got == want, f"gauta {got!r}, laukta {want!r}"))


def expect_near(name: str, got: int, want: int, tol: int = 2) -> None:
    """Skaičiui, kuris imamas iš laikrodžio: ISO žymė `runs.db` yra sekundžių
    tikslumo, todėl skirtumas iki 2 s yra matavimo, ne taisyklės, reikalas."""
    results.append((name, abs(int(got) - int(want)) <= tol,
                    f"gauta {got!r}, laukta {want!r} ±{tol}"))


tmp = pathlib.Path(tempfile.mkdtemp(prefix="probe-lock-"))
_orig_dir = runner.WAIT_DIR
runner.WAIT_DIR = tmp  # type: ignore[assignment]
_orig_marker = runner.role_wait_marker
runner.role_wait_marker = lambda role: tmp / role  # type: ignore[assignment]
_orig_lock = runner.LOCK_FILE


def marker(role: str, age_s: float = 0.0, since: float | None = None) -> None:
    """Sukuria laukimo bilietą; `since` — kiek sekundžių atgal jis „įrašytas“."""
    path = runner.role_wait_marker(role)
    stamp = time.time() - (since if since is not None else 0.0)
    path.write_text(f"{stamp:.6f}", encoding="utf-8")
    if age_s:
        old = time.time() - age_s
        os.utime(path, (old, old))


def main() -> int:
    # ── Užrakinimo biudžetas ────────────────────────────────────────────────
    # Statinės ribos tikrinamos su „laikytojo eilutės nėra“ — kitaip zondas
    # priklausytų nuo to, ar `runs.db` šiuo metu turi `running` eilutę.
    _orig_running = runner.db.running_since
    runner.db.running_since = lambda role: None  # type: ignore[assignment]
    expect("Z1 eilė laiko → ilgesnis laukimas",
           runner.lock_wait_budget(None, ["kurejas"], runner.LOCK_WAIT_DEFAULT),
           runner.LOCK_WAIT_QUEUE)
    expect("Z2 ne eilė laiko → bazinė riba",
           runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_DEFAULT),
           runner.LOCK_WAIT_DEFAULT)
    expect("Z3 ENV laimi prieš eilę",
           runner.lock_wait_budget("120", ["kurejas"], runner.LOCK_WAIT_DEFAULT), 120)
    expect("Z4 biudžetas niekada nemažėja",
           runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_QUEUE),
           runner.LOCK_WAIT_QUEUE)

    # ── Biudžetas pagal laikytojo TERMINĄ (#662) ────────────────────────────
    # Taisyklė, kuri pakeitė statines ribas: 41 iš 174 paleidimų (7 d.) krisdavo
    # `skipped: lock`, nors tikroji laikytojo pabaiga ateidavo per vid. 16 min.
    now = dt.datetime.now().astimezone()

    def fake_started(role: str, elapsed_s: int) -> None:
        stamp = (now - dt.timedelta(seconds=elapsed_s)).isoformat(timespec="seconds")
        runner.db.running_since = lambda r, _s=stamp, _role=role: (
            _s if r == _role else None)  # type: ignore[assignment]

    # Laikytojas dirba 5 min iš 9600 s biudžeto → laukiama ne 900 s, o daug.
    fake_started("kritikas", 300)
    want = min(int(runner.ROLES["kritikas"]["timeout"] - 300 + runner.HOLDER_DEADLINE_SLACK),
               runner.HOLDER_DEADLINE_MAX)
    # `want` skaičiuojamas iš kito `now()`, todėl ±2 s yra matavimo, ne
    # taisyklės, reikalas (`expect_near`).
    expect_near("Z17 biudžetas iš laikytojo termino",
                runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_DEFAULT), want)
    # Terminas arti → pagal terminą laukiama trumpai. Numatytasis startas 900 s
    # yra APATINĖ riba (Z4: biudžetas niekada nemažėja), todėl ši taisyklė
    # matoma tik tada, kai paleidimas pradeda nuo mažesnio biudžeto — kitaip
    # laukiama ilgiau nei reikia, o tai nieko nekainuoja (užraktą atleidus
    # ciklas baigiasi iš karto).
    fake_started("publikavimo-agentas", int(runner.ROLES["publikavimo-agentas"]["timeout"]) - 60)
    expect_near("Z18 artėjantis terminas — trumpas laukimas",
                runner.lock_wait_budget(None, ["publikavimo-agentas"], 0),
                60 + runner.HOLDER_DEADLINE_SLACK)
    expect("Z18b apatinė riba išlieka",
           runner.lock_wait_budget(None, ["publikavimo-agentas"], runner.LOCK_WAIT_DEFAULT),
           runner.LOCK_WAIT_DEFAULT)

    # Luba: terminas toli → biudžetas = „liko iki termino + rezervas“, bet ne
    # daugiau už `HOLDER_DEADLINE_MAX`. Nuo #688 tas pats skaičius yra ir
    # `LOCK_WAIT_TOTAL_MAX`, todėl viršutinę ribą varžo VISOS eilės lubos
    # (Z29), o čia tikrinama, kad vieno laikytojo indėlis neapkerpamas žemiau.
    fake_started("sistemos-architektas", 0)
    expect_near("Z19 biudžetas ne didesnis už visos eilės lubas",
                runner.lock_wait_budget(None, ["sistemos-architektas"], runner.LOCK_WAIT_DEFAULT),
                min(int(runner.ROLES["sistemos-architektas"]["timeout"]) + runner.HOLDER_DEADLINE_SLACK,
                    runner.LOCK_WAIT_TOTAL_MAX))

    # ENV laimi ir prieš termino taisyklę (rankinis paleidimas turi savo ribą).
    expect("Z20 ENV laimi ir prieš terminą",
           runner.lock_wait_budget("60", ["sistemos-architektas"], runner.LOCK_WAIT_DEFAULT), 60)

    # Neseniai BAIGĘS laikytojas negali duoti 0 — laukiama bent tiek, kiek buvo.
    fake_started("kritikas", int(runner.ROLES["kritikas"]["timeout"]) + 600)
    expect("Z21 praėjęs terminas — biudžetas nesumažėja",
           runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_DEFAULT),
           runner.LOCK_WAIT_DEFAULT)

    # #688: biudžetas yra VISOS eilės, ne paskutinio laikytojo. Senoji taisyklė
    # grąžindavo `max(current, need)` — naujas laikytojas NUNULINDYDavo
    # skaitiklį, todėl procesas, jau laukęs 3 h, po kito laikytojo atėjimo
    # būdavo praleidžiamas iškart (LL-17: sąlyga matavo įvykį, ne dabartį).
    fake_started("kritikas", 300)
    expect_near("Z28 jau laukta trukmė pridedama prie likučio",
                runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_DEFAULT, elapsed=3600),
                3600 + min(runner.ROLES["kritikas"]["timeout"] - 300 + runner.HOLDER_DEADLINE_SLACK,
                           runner.HOLDER_DEADLINE_MAX))
    expect("Z29 visos eilės lubos laikosi ir su elapsed",
           runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_DEFAULT, elapsed=10 ** 6),
           runner.LOCK_WAIT_TOTAL_MAX)

    runner.db.running_since = _orig_running  # type: ignore[assignment]

    # ── Laukimo žymė ───────────────────────────────────────────────────────
    marker("kritikas")
    expect("Z5 švieži žymė matoma", runner.waiting_roles(exclude="kurejas"), ["kritikas"])
    expect("Z6 savas vaidmuo neskaičiuojamas", runner.waiting_roles(exclude="kritikas"), [])

    marker("sistemos-architektas", age_s=runner.WAIT_MARKER_FRESH_S + 60)
    expect("Z7 pasenusi žymė ignoruojama",
           runner.waiting_roles(exclude="kurejas"), ["kritikas"])

    # ── Eilės tvarka (FIFO, #688) ──────────────────────────────────────────
    # Tai ŠIANDIENOS taisymas, todėl turi turėti paleidžiamą įrodymą. Taisyklė:
    # užraktą ima tas, kieno bilietas SENIAUSIAS, o ne tas, kuris atsitiktinai
    # paklausė pirmas. Senoji elgsena (`waiting_roles()` grąžina abėcėlės
    # tvarka) yra neigiama kontrolė: Z22 su ja duotų `False`.
    for f in tmp.glob("*"):
        f.unlink(missing_ok=True)
    marker("sistemos-architektas", since=600)   # atėjo pirmas
    marker("kritikas", since=60)                # atėjo antras
    marker("kurejas", since=0)                  # atėjo trečias
    expect("Z22 eilė — seniausias pirmas (ne abėcėlė)",
           runner.waiting_roles(), ["sistemos-architektas", "kritikas", "kurejas"])
    expect("Z23 seniausias gauna eilę",
           runner.lock_turn("sistemos-architektas"), (True, ["sistemos-architektas", "kritikas", "kurejas"]))
    expect("Z24 vėliau atėjęs laukia",
           runner.lock_turn("kurejas"), (False, ["sistemos-architektas", "kritikas", "kurejas"]))
    # Seniausiasis paima užraktą → jo bilietas išnyksta, eilė juda į priekį.
    runner.clear_waiting("sistemos-architektas")
    expect("Z25 eilė juda po paėmimo",
           runner.lock_turn("kritikas"), (True, ["kritikas", "kurejas"]))
    # Savo bilieto dar nėra: negalima aplenkti jau laukiančių (LL-17).
    expect("Z26 be savo bilieto — ne pirmas",
           runner.lock_turn("dizaineris"), (False, ["kritikas", "kurejas"]))
    # Bilieto turinys NEGALI keistis atnaujinant žymę, antraip laukiantysis
    # kaskart atsidurtų eilės gale ir niekada nepatektų į priekį.
    before = runner.role_wait_marker("kritikas").read_text(encoding="utf-8")
    runner.mark_waiting("kritikas", since=time.time())
    after = runner.role_wait_marker("kritikas").read_text(encoding="utf-8")
    expect("Z27 bilietas nepersirašo atnaujinant", after, before)
    for f in tmp.glob("*"):
        f.unlink(missing_ok=True)

    # ── Eilė užleidžia vietą ───────────────────────────────────────────────
    # Z8–Z9: laukiantis vaidmuo atpažįstamas, o eilė NEGAIŠTA laukdama amžinai —
    # lubos (max_wait_s) grąžina tekstą su kaltuoju, o ne tildo įvykį.
    marker("kritikas")
    started = time.time()
    msg = runner.yield_to_waiting("kurejas", max_wait_s=1, step_s=0.05, give_s=0)
    results.append(("Z8 laukiantis atpažintas ir pavadintas",
                    "kritikas" in msg, f"pranešimas: {msg!r}"))
    results.append(("Z9 laukimas laikosi savo lubų", time.time() - started < 5,
                    f"{time.time() - started:.2f} s"))

    # Z8b: kai laukiantis paleidimas paima užraktą (žymė dingsta), eilė grąžina
    # „užleista“ — tai šaka, kuri realiai saugo grafinį vaidmenį.
    import threading
    marker("kritikas")
    threading.Timer(0.2, lambda: runner.role_wait_marker("kritikas").unlink(missing_ok=True)).start()
    msg = runner.yield_to_waiting("kurejas", max_wait_s=10, step_s=0.05, give_s=0)
    results.append(("Z8b užleista, kai žymė dingsta",
                    msg.startswith("užleista") and "kritikas" in msg, f"pranešimas: {msg!r}"))

    for role in ("kritikas", "sistemos-architektas"):
        runner.role_wait_marker(role).unlink(missing_ok=True)
    started = time.time()
    msg = runner.yield_to_waiting("kurejas", step_s=0.02, give_s=0)
    expect("Z10 kai laukiančių nėra — tuščia ir greitai",
           (msg, time.time() - started < 2), ("", True))

    # ── Žymė nėra turinys ──────────────────────────────────────────────────
    expect("Z11 RUNTIME_RE pažįsta žymę",
           runner.is_runtime_artifact("agents/.wait/kritikas"), True)
    expect("Z12 RUNTIME_RE nepažįsta modulio",
           runner.is_runtime_artifact("content/lt/grade-01/matematika/14-pinigai.json"),
           False)
    ignored = (ROOT / ".gitignore").read_text(encoding="utf-8")
    expect("Z13 .gitignore ignoruoja žymes",
           any(line.strip() == "agents/.wait/" for line in ignored.splitlines()), True)

    # ── Kas laiko užraktą (#516) ───────────────────────────────────────────
    # Z14–Z16: iki šio pakeitimo `active_role_locks()` skaitė
    # `agents/.run.<role>.lock`, kurių niekas neužrakina nuo 378dbd8, todėl
    # VISADA grąžindavo []. Todėl žurnalas sakė „laukia, kad baigs kitas
    # agentas“ be vardo, o eilės biudžetas negalėdavo sužinoti, kad laukiama
    # būtent eilės vaidmens. Čia paleidžiamas tikras vaidmens procesas, kuris
    # laiko bendrą užraktą, ir tikrinama, ar jis matomas.
    import subprocess
    work = pathlib.Path(tempfile.mkdtemp(prefix="probe-holder-"))
    fake = work / "agents" / "run.py"
    fake.parent.mkdir(parents=True)
    fake.write_text(
        "import fcntl, os, sys, time\n"
        "h = open(os.environ['LOCK'], 'w')\n"
        "fcntl.flock(h, fcntl.LOCK_EX)\n"
        "print('ready', flush=True)\n"
        "time.sleep(30)\n",
        encoding="utf-8",
    )
    lock_path = work / ".run.lock"
    lock_path.touch()
    child = subprocess.Popen(
        [sys.executable, str(fake), "kritikas"],
        env=dict(os.environ, LOCK=str(lock_path)),
        stdout=subprocess.PIPE, text=True,
    )
    try:
        assert child.stdout is not None
        child.stdout.readline()          # „ready“ — užraktas tikrai laikomas
        runner.LOCK_FILE = lock_path     # type: ignore[assignment]
        expect("Z14 laikytojas atpažįstamas pagal PID",
               runner.lock_holder_role(), "kritikas")
        expect("Z15 laikytojas matomas sąraše",
               "kritikas" in runner.active_role_locks(), True)
        expect("Z16 savas vaidmuo atskiriamas",
               runner.lock_holder_role(exclude="kritikas"), None)
    finally:
        runner.LOCK_FILE = _orig_lock  # type: ignore[assignment]
        child.kill()
        child.wait(timeout=5)
        for leftover in work.rglob("*"):
            if leftover.is_file():
                leftover.unlink(missing_ok=True)
        for d in sorted(work.rglob("*"), reverse=True):
            if d.is_dir():
                d.rmdir()
        work.rmdir()

    runner.role_wait_marker = _orig_marker  # type: ignore[assignment]
    runner.WAIT_DIR = _orig_dir  # type: ignore[assignment]
    for leftover in tmp.glob("*"):
        leftover.unlink(missing_ok=True)
    tmp.rmdir()

    ok = sum(1 for _, passed, _ in results if passed)
    for name, passed, detail in results:
        print(f"{'✔' if passed else '✘'} {name}" + ("" if passed else f" — {detail}"))
    print(f"\n{ok}/{len(results)}")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
