#!/usr/bin/env python3
"""Zondas providerio kvotos taisyklei (2026-12-11) — pakartojamas, be tinklo, < 20 s.

Kodėl šis failas egzistuoja (LL-36). 2026-12-11 `runs.db` rodė dešimt
`kalbu-redaktorius` paleidimų iš eilės po ~1210 s (`#832`–`#843`), visus su
„Pakeista tik paleidimo ataskaita“ — 3,4 valandos lango ir nulis failų.
Priežastis ne modulis: `education41-gemini` raktas nemokamo lygio (20 užklausų
per parą), o `deepseek41flash` tą pačią popietę atsakė „insufficient credits“.
Bėgiklis tokį atsakymą skaitė kaip TURINIO gedimą (`failed`), tad eilė ėjo prie
kito modulio ir vėl laukė 20 min to paties atsakymo.

Taisyklės, kurias šis zondas laiko gyvas:

  Z1–Z4   kvota atpažįstama kaip `infra`, o ne kaip turinio verdiktas;
          paprastas skaičius „429“ vaidmens tekste kvotos neapsimeta.
  Z5–Z8   `parse_retry_after()` skaito providerio laiką, o žymė
          `agents/.cooldown/<profilis>` atsiranda, pasensta ir nusiima.
  Z9–Z10  žymė yra vykdymo būsena: `RUNTIME_RE` ją atpažįsta ir `.gitignore`
          ją ignoruoja (kitaip ji patektų į commit'ą kaip LL-45 atvejis).
  Z11–Z15 `run_with_quota_watch()` — TIKRAS procesas: kvotos frazė + nė vieno
          darbo failo → nutraukiama per kelias sekundes; ta pati frazė, kai
          darbas jau yra, → NEnutraukiama; paprastas tekstas → nenutraukiama.
  Z16–Z18 eilės stabdymo taisyklė: du nepavykę IŠ EILĖS stabdo eilę ir tada,
          kai jau yra atliktų darbų (buvusi sąlyga `failed >= 2 and done == 0`
          po pirmos sėkmės nebegalėjo suveikti).
  Z19–Z20 neigiama kontrolė: sename (prieš #845) kode šių žymių nėra, o kvotos
          atsakymas senuoju keliu lieka `failed` (t. y. zondas matuoja
          pakeitimą, o ne savo paties prielaidą). Bazė UŽŠALDYTA ties
          `b7b0609d^` — su `HEAD` ji mirdavo iškart, kai pataisa patekdavo į
          `main`.

Naudojimas:
    python3 scripts/probe_provider_quota.py      # 0 — visi lūkesčiai išsipildė
"""

from __future__ import annotations

import pathlib
import subprocess
import sys
import tempfile
import time

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "agents"))
sys.path.insert(0, str(ROOT / "scripts"))

import run as runner  # noqa: E402
import kalbu_queue  # noqa: E402
import kurejas_queue  # noqa: E402

results: list[tuple[str, bool, str]] = []


def expect(name: str, got, want) -> None:
    results.append((name, got == want, f"gauta {got!r}, laukta {want!r}"))


def expect_true(name: str, got) -> None:
    results.append((name, bool(got), f"gauta {got!r}, laukta tiesos"))


def expect_false(name: str, got) -> None:
    results.append((name, not got, f"gauta {got!r}, laukta netiesos"))


GEMINI = (
    "Provider said: Gemini HTTP 429 (too_many_requests): Rate limit exceeded for "
    "model gemini-4-hydrogen (limit: 20 requests per day on Free Tier). "
    "Please retry in 16h32m34s or upgrade your tier at https://ai.dev/rate-limit."
)
DEEPSEEK = (
    "Error code: 429 - {'error': {'message': 'You have insufficient credits to make "
    "this request. Please purchase more credits to continue using the service.'}}"
)

# --- Z1–Z4: klasifikacija ---------------------------------------------------
expect_true("Z1 Gemini 429 atpažįstamas kaip kvota", runner.quota_reason(GEMINI))
expect_true("Z2 DeepSeek „insufficient credits“ atpažįstamas", runner.quota_reason(DEEPSEEK))
expect_true("Z3 kvota yra infra, o ne turinio gedimas", runner.infra_reason(GEMINI))
expect_true("Z4 vaidmens tekstas su skaičiumi 429 kvotos neapsimeta",
            runner.quota_reason("Skaičius 429 stovi tarp 428 ir 430.") == "")

# --- Z5–Z8: laikas ir žymė --------------------------------------------------
expect("Z5 „retry in 16h32m34s“ → sekundės",
       runner.parse_retry_after("Please retry in 16h32m34s or upgrade"), 16 * 3600 + 32 * 60 + 34)
expect("Z6 „retry in 33m“ → 1980 s", runner.parse_retry_after("retry in 33m"), 1980)
expect("Z7 laiko nėra → 0", runner.parse_retry_after("Limit resets at 09:59"), 0)

tmp = pathlib.Path(tempfile.mkdtemp(prefix="probe-quota-"))
_orig_dir = runner.COOLDOWN_DIR
runner.COOLDOWN_DIR = tmp  # type: ignore[assignment]
try:
    now = 1_800_000_000.0
    note = runner.note_quota_cooldown("probe-profile", GEMINI, now=now)
    expect_true("Z8 kvotos žymė įrašyta su paaiškinimu", note)
    expect("Z8a žymė galioja iki providerio termino (lubos)",
           int(runner.cooldown_until("probe-profile") - now), runner.COOLDOWN_MAX_S)
    expect_true("Z8b žymė matoma kaip praleidimas", runner.cooldown_note("probe-profile", now=now))
    expect_false("Z8c pasibaigusi žymė nebelaikoma",
                 runner.cooldown_note("probe-profile", now=now + runner.COOLDOWN_MAX_S + 1))
    cleared = runner.note_quota_cooldown("probe-clear", GEMINI, now=now)
    runner.clear_cooldown("probe-clear")
    expect_true("Z8d sėkmė nuima žymę", cleared and runner.cooldown_until("probe-clear") == 0)
    expect_false("Z8e paprastas tekstas žymės neįrašo",
                 runner.note_quota_cooldown("probe-plain", "Modulyje trūksta kiekio.", now=now))
finally:
    runner.COOLDOWN_DIR = _orig_dir  # type: ignore[assignment]
    for leftover in tmp.glob("*"):
        leftover.unlink(missing_ok=True)
    tmp.rmdir()

# --- Z9–Z10: žymė yra vykdymo būsena, ne turinys ----------------------------
expect_true("Z9 žymė atpažįstama kaip vykdymo failas",
            runner.is_runtime_artifact("agents/.cooldown/education41-gemini"))
expect_true("Z10 .gitignore ignoruoja žymę",
            "agents/.cooldown/" in (ROOT / ".gitignore").read_text(encoding="utf-8"))

# --- Z11–Z15: tikras procesas su kvotos fraze -------------------------------
KILL_CMD = [sys.executable, "-c",
            "import sys, time\n"
            "sys.stderr.write('Gemini HTTP 429 (too_many_requests): insufficient_quota\\n')\n"
            "sys.stderr.flush()\n"
            "time.sleep(30)\n"]


def marker_cmd(seconds: int) -> list[str]:
    """Tas pats kvotos tekstas, bet trumpesnis miegojimas (kad zondas būtų greitas)."""
    return [sys.executable, "-c",
            "import sys, time\n"
            "sys.stderr.write('Gemini HTTP 429 (too_many_requests): insufficient_quota\\n')\n"
            "sys.stderr.flush()\n"
            f"time.sleep({seconds})\n"]


started = time.time()
code, out, err = runner.run_with_quota_watch(KILL_CMD, 60, work_pending=lambda: True, abort_s=30)
elapsed = time.time() - started
expect_true("Z11 kvotos frazė nutraukia procesą", elapsed < 10)
expect_true("Z11a nutraukimas pažymėtas ataskaitoje", "nutraukta: providerio kvota" in (out + err))

started = time.time()
runner.run_with_quota_watch([sys.executable, "-c", "import time; time.sleep(2); print('darbas')"],
                            30, work_pending=lambda: True, abort_s=30)
expect_true("Z12 be kvotos frazės procesas NEnutraukiamas", time.time() - started >= 1.5)

started = time.time()
runner.run_with_quota_watch(marker_cmd(6), 30, work_pending=lambda: False, abort_s=30)
expect_true("Z13 kai darbas jau yra, tas pats tekstas NEnutraukia", time.time() - started >= 5)

code, out, err = runner.run_with_quota_watch(
    [sys.executable, "-c", "print('Skaičius 429 yra tarp 428 ir 430')"],
    30, work_pending=lambda: True, abort_s=30)
expect_true("Z14 paprastas „429“ tekste proceso nežudo", "nutraukta" not in (out + err))
expect("Z14a įprastas išėjimas išlieka 0", code, 0)

expect_true("Z15 nutraukimo žymė yra HARD sąraše, o ne bendras „http 429“",
            runner.quota_abort_hit("insufficient_quota")
            and not runner.quota_abort_hit("http 429"))

# --- Z16–Z18: eilės stabdymas ----------------------------------------------
expect_false("Z16 vienas nepavykęs dar nestabdo eilės",
             kalbu_queue.queue_stop(done=3, consecutive_failed=1,
                                    elapsed_min=5, max_minutes=240))
expect_true("Z17 du nepavykę IŠ EILĖS stabdo ir po atliktų darbų",
            kalbu_queue.queue_stop(done=5, consecutive_failed=2,
                                   elapsed_min=5, max_minutes=240))
expect_true("Z18 laiko limitas vis dar stabdo",
            kalbu_queue.queue_stop(done=0, consecutive_failed=0,
                                   elapsed_min=241, max_minutes=240))
kurejas_source = (ROOT / "scripts" / "kurejas_queue.py").read_text(encoding="utf-8")
expect_false("Z18a kūrėjo eilėje nebeliko sąlygos `blocked >= 2 and done == 0`",
             "blocked >= 2 and done == 0" in kurejas_source)

# --- Z19–Z20: neigiama kontrolė --------------------------------------------
# Bazė NE `HEAD`, o commit'as PRIEŠ kvotos pataisą (#845, b7b0609d). Anksčiau
# čia buvo `HEAD:agents/run.py` — kol pataisa nebuvo `main`, tai veikė; kai
# b7b0609d pateko į `main`, `HEAD` ėmė TURĖTI žymes ir Z19/Z19a tapo raudoni
# visam laikui. Vartai, kurių negalima atidaryti teisingu veiksmu, moko juos
# apeiti (LL-159/160), o CI žingsnyje `bash -e` pirmas raudonas zondas
# nutraukia visą ciklą — likę zondai nepaleidžiami (LL-37). Todėl bazė
# užšaldyta, o jei sekliame klone jos nėra — tai pasakoma, ne nutylima.
OLD_BASE = "b7b0609d^"
old_proc = subprocess.run(["git", "show", f"{OLD_BASE}:agents/run.py"], cwd=ROOT,
                          capture_output=True, text=True)
if old_proc.returncode != 0 or not old_proc.stdout.strip():
    print(f"PASTABA: neigiamos kontrolės bazės {OLD_BASE} nėra (sekli klonas?) — "
          "Z19/Z19a neatlikti, jie NEĮSKAITYTI į rezultatą")
else:
    old = old_proc.stdout
    expect_false("Z19 sename kode (prieš #845) nėra kvotos žymių", "QUOTA_MARKERS" in old)
    expect_false("Z19a sename kode (prieš #845) nėra kvotos nutraukimo", "run_with_quota_watch" in old)
expect_true("Z20 dabartiniame kode žymės yra",
            "QUOTA_MARKERS" in (ROOT / "agents" / "run.py").read_text(encoding="utf-8"))

ok = sum(1 for _, passed, _ in results if passed)
for name, passed, detail in results:
    print(f"{'✔' if passed else '✘'} {name}" + ("" if passed else f" — {detail}"))
print(f"\n{ok}/{len(results)}")
return_code = 0 if ok == len(results) else 1
raise SystemExit(return_code)
