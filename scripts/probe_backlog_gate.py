#!/usr/bin/env python3
"""Zondas #56655: ar `push_backlog()` laiko turinio vartus prieš `push` į `main`.

Ko saugo: iki šio taisymo publikavimo agentas savo darbo pradžioje išstumdavo
VISKĄ, kas jau sukomituota (`git rev-list origin/main..HEAD` → `git push`),
be jokio validatoriaus. Paleidimas, atmestas jau PO to, kai modelis
sukomitavo, arba commit'as iš nutrūkusio paleidimo, taip atsidurdavo `main`
ir gyvoje svetainėje. Tai LL-10 šeima: „paskelbta“ turi reikšti „praėjo
vartus“, o ne „buvo git istorijoje“.

Zondas veikia be tinklo ir be `git` (visos komandos apsimestos), tad tinka CI.
Tikrinamos dvi kryptys — teigiama ir neigiama — nes vartai, kurie visada
krenta, ir vartai, kurių nėra, atrodo vienodai „saugūs“ (LL-28).
"""
from __future__ import annotations

import importlib.util
import subprocess
import sys
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
FAILS: list[str] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    print(f"{'✔' if ok else '✘'} {name}{' — ' + detail if detail else ''}")
    if not ok:
        FAILS.append(name)


def load_run():
    sys.path.insert(0, str(ROOT / "agents"))
    spec = importlib.util.spec_from_file_location("suprask_run", ROOT / "agents" / "run.py")
    if spec is None or spec.loader is None:  # failas turi egzistuoti — kitaip zondas apie nieką
        raise SystemExit("nepavyko įkelti agents/run.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules["suprask_run"] = module
    spec.loader.exec_module(module)
    return module


def fake_git_factory(calls: list[tuple], pending: str):
    def fake_git(*args, timeout=180):
        calls.append(args)
        cmd = args[0] if args else ""
        out = ""
        if cmd == "rev-list":
            out = pending
        elif cmd == "log":
            out = "abc1234 [kurejas] #900: modulis be garso"
        elif cmd == "diff":
            out = "content/lt/grade-01/matematika/99-x.json"
        return subprocess.CompletedProcess(args=["git", *args], returncode=0, stdout=out, stderr="")
    return fake_git


def run_case(run, pending: str, checks_result, expect_push: bool) -> str:
    calls: list[tuple] = []
    with mock.patch.object(run, "git", fake_git_factory(calls, pending)), \
         mock.patch.object(run, "run_checks", lambda files, allow_audio_repair=True: checks_result):
        msg = run.push_backlog()
    pushed = [c for c in calls if c and c[0] == "push"]
    merged = [c for c in calls if c and c[0] == "merge"]
    if expect_push:
        check("vartai praeina → push įvyksta", len(pushed) == 1, f"push={len(pushed)}")
        check("vartai praeina → merge įvyksta", len(merged) == 1, f"merge={len(merged)}")
        check("pranešimas sako „išstumta“", msg.startswith("išstumta"), msg[:80])
    else:
        check("vartai krenta → push NEįvyksta", len(pushed) == 0, f"push={len(pushed)}")
        check("vartai krenta → merge neįvyksta prieš vartus", len(merged) == 0, f"merge={len(merged)}")
        check("pranešimas sako „NEIŠSTUMTA“", msg.startswith("NEIŠSTUMTA"), msg[:80])
        check("pranešimas įvardija priežastį", "KLAIDA" in msg, msg[:120])
        check("pranešimas įvardija laukiantį commit'ą", "abc1234" in msg, msg[:160])
    return msg


def main() -> int:
    run = load_run()

    # S1. Vartų sąrašas imamas iš TIKRŲ laukiančių pakeitimų, ne iš viso repo.
    with mock.patch.object(run, "git", fake_git_factory([], "abc1234def")):
        files = run.backlog_changes()
    check("S1 backlog_changes() skaito `git diff origin/main..HEAD`",
          files == ["content/lt/grade-01/matematika/99-x.json"], str(files))

    # S2. Docs-only pakeitimai nevaro turinio validatorių (žalias be triukšmo).
    ok, report = run.backlog_gate(["research/wiki/changelog.md"])
    check("S2 docs-only → vartai žali be turinio validatorių",
          ok and "nereikalingi" in report, report[:80])

    # S3. Neigiamas zondas: krentant vartams nieko neišstumiama.
    run_case(run, "abc1234def",
             (False, "turinys: KLAIDA — 3 moduliai\nkalba: KLAIDA — 1 sakinys"), False)

    # S4. Teigiama kontrolė: praėjus vartams išstumiama (kitaip S3 rodytų tik
    # tai, kad funkcija apskritai niekada neprašo push — LL-28).
    run_case(run, "abc1234def", (True, "turinys: OK"), True)

    # S5. Tuščias backlog'as neliečia vartų ir nieko nestumia.
    calls: list[tuple] = []
    with mock.patch.object(run, "git", fake_git_factory(calls, "")):
        msg = run.push_backlog()
    check("S5 nėra laukiančių commit'ų → „backlog'o nėra“, jokio push",
          msg == "backlog'o nėra" and not [c for c in calls if c and c[0] == "push"], msg[:60])

    print(f"\nRezultatas: {len(FAILS)} nepavykę" if FAILS else "\nVisi zondo žingsniai praėjo")
    return 1 if FAILS else 0


if __name__ == "__main__":
    sys.exit(main())
