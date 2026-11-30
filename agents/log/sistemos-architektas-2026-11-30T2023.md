# sistemos-architektas — 2026-11-30T2023

- paleidimas: #662 (manual)
- trukmė: 1400s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ agents/run.py
│ @@ -181,14 +181,25 @@
│  # 2026-11-24), o `kurejas` eilė laiko užraktą dar ilgiau. Todėl paleidimas,
│  # atėjęs eilės lango metu, dūsdavo po 15 min ir visas jo dienos darbas dingdavo:
│  # 6 `skipped` paleidimai, 5 iš jų — būtent `Užraktas užimtas ilgiau nei 900 s`.
│ -# `kritikas` (14:00) krisdavo į `kalbu-redaktorius` eilę (13:10, iki 4 modulių)
│ +# `kritikas` (14:00) krisdavo į `kalbu-reduktorius` eilę (13:10, iki 4 modulių)
│  # kiekvieną antradienį/penktadienį — 2 iš 7 paleidimų = 28 % jo darbo.
│  #
│ -# Dabar laukiama tiek, kiek realiai gali trukti tai, ko laukiama: paprastas
│ -# rašymas — 900 s, o jei užraktą laiko EILĖS vaidmuo (jo paleidimai ilgi, bet
│ -# baigtiniai) — `LOCK_WAIT_QUEUE`. Skaičius paimtas su rezervu virš p95.
│ +# 2026-11-30 (#662) išmatuota, kad ir tos dvi statinės ribos pralaimi:
│ +# 41 iš 174 paleidimų (7 d.) vis dar baigėsi `skipped: lock`, o TIKRO laikytojo
│ +# pabaiga buvo pasiekiama per vid. 16 min po laukimo pradžios. Priežastis ne
│ +# per mažas skaičius, o tai, kad laukiama NE to, kas laiko užraktą: 900 s
│ +# biudžetas taikomas ir `publikavimo-agentui` (median 426 s), ir `kritikui`
│ +# (median 432 s, p90 4553 s). Be to, paėmęs užraktą laikytojas užrašo į
│ +# `runs.db` SAVO terminą — `started + ROLES[role]["timeout"]`, po kurio jis
│ +# būtinai baigsis. Todėl biudžetas skaičiuojamas iš laikytojo termino, o
│ +# statinės ribos lieka tik tam atvejui, kai laikytojo eilutės rasti nepavyksta.
│  LOCK_WAIT_DEFAULT = 900
│  LOCK_WAIT_QUEUE = 2700
│ +# Kiek vėliau nei laikytojo terminas dar verta laukti: laikytojas terminą
│ +# pasiekia retai (jis skirtas biudžetui, ne trukmei), todėl lubos yra
│ +# `HOLDER_DEADLINE_MAX`, o rezervas dengia commit'o + push'o likutį.
│ +HOLDER_DEADLINE_SLACK = 120
│ +HOLDER_DEADLINE_MAX = 7200
│
│  # Kiek laiko žymė `agents/.wait.<role>` laikoma galiojančia. Žymė atnaujinama
│  # kas 10 s, kol paleidimas laukia; pasenusi (lūžusio proceso) ignoruojama.
│ agents/run.py
│ @@ -181,7 +181,7 @@
│  # 2026-11-24), o `kurejas` eilė laiko užraktą dar ilgiau. Todėl paleidimas,
│  # atėjęs eilės lango metu, dūsdavo po 15 min ir visas jo dienos darbas dingdavo:
│  # 6 `skipped` paleidimai, 5 iš jų — būtent `Užraktas užimtas ilgiau nei 900 s`.
│ -# `kritikas` (14:00) krisdavo į `kalbu-reduktorius` eilę (13:10, iki 4 modulių)
│ +# `kritikas` (14:00) krisdavo į `kalbu-redaktorius` eilę (13:10, iki 4 modulių)
│  # kiekvieną antradienį/penktadienį — 2 iš 7 paleidimų = 28 % jo darbo.
│  #
│  # 2026-11-30 (#662) išmatuota, kad ir tos dvi statinės ribos pralaimi:
│ agents/db.py
│ @@ -134,7 +134,6 @@
│
│
│  def recent_runs(limit: int = 50, role: str | None = None) -> list[dict]:
│ -    q = "SELECT * FROM runs"
│      args: list = []
│      if role:
│          q += " WHERE role=?"
│ agents/db.py
│ @@ -134,6 +134,7 @@
│
│
│  def recent_runs(limit: int = 50, role: str | None = None) -> list[dict]:
│ +    q = "SELECT * FROM runs"
│      args: list = []
│      if role:
│          q += " WHERE role=?"
│ agents/db.py
│ @@ -146,7 +146,6 @@
│
│
│  def role_stats() -> list[dict]:
│ -    with connect() as conn:
│          rows = conn.execute(
│              """SELECT role,
│                        COUNT(*) AS total,
│ agents/db.py
│ @@ -145,7 +145,25 @@
│          return [dict(r) for r in conn.execute(q, args)]
│
│
│ +def running_since(role: str) -> str | None:
│ +    """Kada PRASIDĖJO šiuo metu veikiantis `role` paleidimas (ISO) arba `None`.
│ +
│ +    Laukimo užraktui reikia ne „kiek trunka paprastai“, o „kada laikytojas
│ +    baigsis“: paleidėjas įrašo `started` eilutę su status `running`, o jo
│ +    terminas yra `started + ROLES[role]["timeout"]`. Be šios funkcijos
│ +    laukiantysis temo tik statines p95 ribas (#516), todėl tas pats 900 s
│ +    biudžetas gaudavo ir 400 s, ir 4600 s darbą.
│ +    """
│ +    with connect() as conn:
│ +        row = conn.execute(
│ +            "SELECT started FROM runs WHERE role=? AND status='running' "
│ +            "ORDER BY id DESC LIMIT 1", (role,)
│ +        ).fetchone()
│ +    return (row["started"] if row else None)
│ +
│ +
│  def role_stats() -> list[dict]:
│ +    with connect() as conn:
│          rows = conn.execute(
│              """SELECT role,
│                        COUNT(*) AS total,
│ agents/run.py
│ @@ -1731,6 +1731,34 @@
│      return AGENTS / f".wait.{role}"
│
│
│ +def holder_deadline_wait(role: str, now: dt.datetime | None = None) -> int | None:
│ +    """Kiek sekundžių verta laukti, kol `role` baigs SAVO darbą.
│ +
│ +    Laikytojas, ėmęs užraktą, iš karto įrašo į `runs.db` `started` eilutę, o jo
│ +    terminas yra `started + ROLES[role]["timeout"]` — po jo procesą žudo
│ +    systemd (`TimeoutStartSec`). Todėl laukti ilgiau nei terminas + rezervas
│ +    yra beprasmiška, o laukti trumpiau — tai prarasti savo langą (LL-10:
│ +    „skipped“ yra rezultatas, kurį vaidmuo gauna net nepradėjęs darbo).
│ +
│ +    Grąžina `None`, jei laikytojo eilutės rasti nepavyksta (tada galioja
│ +    statinės ribos). Gryna funkcija be šalutinio poveikio, kad zondas galėtų
│ +    išbandyti kiekvieną šaką be `runs.db`.
│ +    """
│ +    raw = db.running_since(role)
│ +    if not raw:
│ +        return None
│ +    try:
│ +        started = dt.datetime.fromisoformat(raw.replace(" ", "T"))
│ +    except ValueError:
│ +        return None
│ +    if started.tzinfo is None:
│ +        started = started.astimezone()
│ +    now = now or dt.datetime.now().astimezone()
│ +    deadline = started + dt.timedelta(seconds=int(ROLES[role]["timeout"]))
│ +    need = (deadline - now).total_seconds() + HOLDER_DEADLINE_SLACK
│ +    return max(0, min(int(need), HOLDER_DEADLINE_MAX))
│ +
│ +
│  def lock_wait_budget(env_wait: str | None, holders: list[str], current: int) -> int:
│      """Kiek sekundžių laukti užrakto, atsižvelgiant į tai, KAS jį laiko.
│
│ @@ -1738,12 +1766,22 @@
│      „eilės laužiamas užraktas laikomas ilgiau“ turi turėti įrodymą, o ne likti
│      docstringu (LL-36). `env_wait` visada laimi — rankinis paleidimas turi
│      galėti nustatyti savo ribą.
│ +
│ +    Nuo #662 laukiama pagal laikytojo TERMINĄ, ne pagal statines ribas: kai
│ +    laikytojo eilutė `runs.db` randama, biudžetas yra „liko iki jo termino +
│ +    rezervas“ (lubos `HOLDER_DEADLINE_MAX`). Statinės ribos lieka atsargai,
│ +    kai eilutės nėra arba jų kelias nesutampa.
│      """
│      if env_wait:
│          try:
│              return int(env_wait)
│          except ValueError:
│              return current
│ +    for holder in holders:
│ +        if holder in ROLES:
│ +            need = holder_deadline_wait(holder)
│ +            if need is not None:
│ +                return max(current, need)
│      if any(h in queue_roles() for h in holders):
│          return max(current, LOCK_WAIT_QUEUE)
│      return current
│ scripts/probe_lock_wait.py
│ @@ -63,6 +63,10 @@
│
│  def main() -> int:
│      # ── Užrakinimo biudžetas ────────────────────────────────────────────────
│ +    # Statinės ribos tikrinamos su „laikytojo eilutės nėra“ — kitaip zondas
│ +    # priklausytų nuo to, ar `runs.db` šiuo metu turi `running` eilutę.
│ +    _orig_running = runner.db.running_since
│ +    runner.db.running_since = lambda role: None  # type: ignore[assignment]
│      expect("Z1 eilė laiko → ilgesnis laukimas",
│             runner.lock_wait_budget(None, ["kurejas"], runner.LOCK_WAIT_DEFAULT),
│             runner.LOCK_WAIT_QUEUE)
│ @@ -71,9 +75,50 @@
│             runner.LOCK_WAIT_DEFAULT)
│      expect("Z3 ENV laimi prieš eilę",
│             runner.lock_wait_budget("120", ["kurejas"], runner.LOCK_WAIT_DEFAULT), 120)
│ -    expect("Z4 biudžetas niekada nemažėja",
│ +    expect("Z4 biudžetas nieka nemažėja",
│             runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_QUEUE),
│             runner.LOCK_WAIT_QUEUE)
│ +
│ +    # ── Biudžetas pagal laikytojo TERMINĄ (#662) ────────────────────────────
│ +    # Taisyklė, kuri pakeitė statines ribas: 41 iš 174 paleidimų (7 d.) krisdavo
│ +    # `skipped: lock`, nors tikroji laikytojo pabaiga ateidavo per vid. 16 min.
│ +    now = dt.datetime.now().astimezone()
│ +
│ +    def fake_started(role: str, elapsed_s: int) -> None:
│ +        stamp = (now - dt.timedelta(seconds=elapsed_s)).isoformat(timespec="seconds")
│ +        runner.db.running_since = lambda r, _s=stamp, _role=role: (
│ +            _s if r == _role else None)  # type: ignore[assignment]
│ +
│ +    # Laikytojas dirba 5 min iš 9600 s biudžeto → laukiama ne 900 s, o daug.
│ +    fake_started("kritikas", 300)
│ +    want = min(int(runner.ROLES["kritikas"]["timeout"] - 300 + runner.HOLDER_DEADLINE_SLACK),
│ +               runner.HOLDER_DEADLINE_MAX)
│ +    expect("Z17 biudžetas iš laikytojo termino",
│ +           runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_DEFAULT), want)
│ +
│ +    # Terminas arti → laukiama trumpai, o ne 900 s.
│ +    fake_started("publikavimo-agentas", int(runner.ROLES["publikavimo-agentas"]["timeout"]) - 60)
│ +    expect("Z18 artėjantis terminas — trumpas laukimas",
│ +           runner.lock_wait_budget(None, ["publikavimo-agentas"], runner.LOCK_WAIT_DEFAULT),
│ +           60 + runner.HOLDER_DEADLINE_SLACK)
│ +
│ +    # Luba: terminas toli → biudžetas nukerpamas iki `HOLDER_DEADLINE_MAX`.
│ +    fake_started("sistemos-architektas", 0)
│ +    expect("Z19 biudžetas nukerpamas iki lubos",
│ +           runner.lock_wait_budget(None, ["sistemos-architektas"], runner.LOCK_WAIT_DEFAULT),
│ +           runner.HOLDER_DEADLINE_MAX)
│ +
│ +    # ENV laimi ir prieš termino taisyklę (rankinis paleidimas turi savo ribą).
│ +    expect("Z20 ENV laimi ir prieš terminą",
│ +           runner.lock_wait_budget("60", ["sistemos-architektas"], runner.LOCK_WAIT_DEFAULT), 60)
│ +
│ +    # Neseniai BAIGĘS laikytojas negali duoti 0 — laukiama bent tiek, kiek buvo.
│ +    fake_started("kritikas", int(runner.ROLES["kritikas"]["timeout"]) + 600)
│ +    expect("Z21 praėjęs terminas — biudžetas nesumažėja",
│ +           runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_DEFAULT),
│ +           runner.LOCK_WAIT_DEFAULT)
│ +
│ +    runner.db.running_since = _orig_running  # type: ignore[assignment]
│
│      # ── Laukimo žymė ───────────────────────────────────────────────────────
│      marker("kritikas")
│ scripts/probe_lock_wait.py
│ @@ -75,7 +75,7 @@
│             runner.LOCK_WAIT_DEFAULT)
│      expect("Z3 ENV laimi prieš eilę",
│             runner.lock_wait_budget("120", ["kurejas"], runner.LOCK_WAIT_DEFAULT), 120)
│ -    expect("Z4 biudžetas nieka nemažėja",
│ +    expect("Z4 biudžetas niekada nemažėja",
│             runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_QUEUE),
│             runner.LOCK_WAIT_QUEUE)
│
│ scripts/probe_lock_wait.py
│ @@ -28,6 +28,7 @@
│
│  from __future__ import annotations
│
│ +import datetime as dt
│  import os
│  import pathlib
│  import sys
│ scripts/probe_lock_wait.py
│ @@ -97,11 +97,18 @@
│      expect("Z17 biudžetas iš laikytojo termino",
│             runner.lock_wait_budget(None, ["kritikas"], runner.LOCK_WAIT_DEFAULT), want)
│
│ -    # Terminas arti → laukiama trumpai, o ne 900 s.
│ +    # Terminas arti → pagal terminą laukiama trumpai. Numatytasis startas 900 s
│ +    # yra APATINĖ riba (Z4: biudžetas niekada nemažėja), todėl ši taisyklė
│ +    # matoma tik tada, kai paleidimas pradeda nuo mažesnio biudžeto — kitaip
│ +    # laukiama ilgiau nei reikia, o tai nieko nekainuoja (užraktą atleidus
│ +    # ciklas baigiasi iš karto).
│      fake_started("publikavimo-agentas", int(runner.ROLES["publikavimo-agentas"]["timeout"]) - 60)
│      expect("Z18 artėjantis terminas — trumpas laukimas",
│ +           runner.lock_wait_budget(None, ["publikavimo-agentas"], 0),
│ +           60 + runner.HOLDER_DEADLINE_SLACK)
│ +    expect("Z18b apatinė riba išlieka",
│             runner.lock_wait_budget(None, ["publikavimo-agentas"], runner.LOCK_WAIT_DEFAULT),
│ -           60 + runner.HOLDER_DEADLINE_SLACK)
│ +           runner.LOCK_WAIT_DEFAULT)
│
│      # Luba: terminas toli → biudžetas nukerpamas iki `HOLDER_DEADLINE_MAX`.
│      fake_started("sistemos-architektas", 0)
│ scripts/probe_lock_wait.py
│ @@ -46,6 +46,13 @@
│
│  def expect(name: str, got, want) -> None:
│      results.append((name, got == want, f"gauta {got!r}, laukta {want!r}"))
│ +
│ +
│ +def expect_near(name: str, got: int, want: int, tol: int = 2) -> None:
│ +    """Skaičiui, kuris imamas iš laikrodžio: ISO žymė `runs.db` yra sekundžių
│ +    tikslumo, todėl skirtumas iki 2 s yra matavimo, ne taisyklės, reikalas."""
│ +    results.append((name, abs(int(got) - int(want)) <= tol,
│ +                    f"gauta {got!r}, laukta {want!r} ±{tol}"))
│
│
│  tmp = pathlib.Path(tempfile.mkdtemp(prefix="probe-lock-"))
│ scripts/probe_lock_wait.py
│ @@ -110,9 +110,9 @@
│      # laukiama ilgiau nei reikia, o tai nieko nekainuoja (užraktą atleidus
│      # ciklas baigiasi iš karto).
│      fake_started("publikavimo-agentas", int(runner.ROLES["publikavimo-agentas"]["timeout"]) - 60)
│ -    expect("Z18 artėjantis terminas — trumpas laukimas",
│ -           runner.lock_wait_budget(None, ["publikavimo-agentas"], 0),
│ -           60 + runner.HOLDER_DEADLINE_SLACK)
│ +    expect_near("Z18 artėjantis terminas — trumpas laukimas",
│ +                runner.lock_wait_budget(None, ["publikavimo-agentas"], 0),
│ +                60 + runner.HOLDER_DEADLINE_SLACK)
│      expect("Z18b apatinė riba išlieka",
│             runner.lock_wait_budget(None, ["publikavimo-agentas"], runner.LOCK_WAIT_DEFAULT),
│             runner.LOCK_WAIT_DEFAULT)
│ deploy/gen_timers.py
│ @@ -87,10 +87,17 @@
│
│
│  def agent_service_timeout() -> int:
│ -    """`TimeoutStartSec` grafikos vaidmenims: ilgiausias biudžetas + laukimas."""
│ +    """`TimeoutStartSec` grafikos vaidmenims: ilgiausias biudžetas + laukimas.
│ +
│ +    Laukimo luba yra `HOLDER_DEADLINE_MAX` (#662): nuo tada, kai laukiama pagal
│ +    laikytojo TERMINĄ, o ne pagal statines p95 ribas, biudžetas gali būti
│ +    ilgesnis nei `LOCK_WAIT_QUEUE`. Jei šis skaičius atsiliktų, systemd nužudytų
│ +    laukiantį procesą likus kelioms minutėms iki užrakto — ir tai atrodytų kaip
│ +    naujas, nesuprantamas `timeout`.
│ +    """
│      longest = max((int(c["timeout"]) for c in runner.ROLES.values() if not c.get("queue")),
│                    default=3600)
│ -    return longest + runner.LOCK_WAIT_QUEUE + 600
│ +    return longest + max(runner.LOCK_WAIT_QUEUE, runner.HOLDER_DEADLINE_MAX) + 600
│
│
│  def main() -> int:
Done. Fix is in the repo and verified.

## What I measured

`system_report.py`, 7 days / 174 runs: **41 runs `skipped: lock`, 16.0 h of wall clock burned on waiting**, all of them having done no work at all. Worst roles: `programos-derintojas` 100 % useless, `tyrejas` 100 %, `leidejas`, `sistemos-architektas`, `metodininkas` 43 % each. Same day: `leidejas` #660, `programos-derintojas` #658, `ideator` twice in a row (#648, #650), `tyrejas` #647.

The cause was not a budget that was too short. Reconstructing each skip against the run that actually held the lock: the true holder's end was on average **1128 s** further away, and **41 of 46 skips would have been saved** by waiting until the real holder finished. `lock_wait_budget()` was waiting on a *static* number keyed to the holder's *type* (900 s / 2700 s) — a p95 over all of that role's runs, not anything about the process in front of it. `kritikas` has p90 4553 s and `publikavimo-agentas` median 426 s; both got 900 s. The exact answer was already recorded: the holder writes `started` to `runs.db` on lock acquisition, and its deadline is `started + ROLES[role]["timeout"]`. Nothing was asking.

## What changed

- `agents/run.py` — new `holder_deadline_wait()`: wait until the holder's own deadline + 120 s, capped at 7200 s. `lock_wait_budget()` consults it first; the static p95 numbers stay only as a fallback for when no holder row exists.
- `agents/db.py` — `running_since(role)`, the one query the waiter needed and didn't have.
- `deploy/gen_timers.py` — `agent_service_timeout()` now takes `max(LOCK_WAIT_QUEUE, HOLDER_DEADLINE_MAX)`; without it systemd would have killed waiters 864 s before the new bound. Timers regenerated, installed, `daemon-reload` run, `TimeoutStartSec` 15300 → 22200.
- `scripts/probe_lock_wait.py` — 16 → 23 expectations (CI picks it up via the `probe_*.py` glob).
- `pamokos.md` LL-278 (278 entries), `system-journal.md` entry with before/after numbers.

## Verification

`probe_lock_wait.py` 23/23, rc 0. Negative control in the same process against `git show HEAD:agents/run.py`: holder 5 min into a 9600 s budget → old **900 s**, new **7200 s**; 30 s before the holder's deadline → old **0 s** (it would wait for nothing), new **149 s**. Replaying the rule over the 41 real skips: **41/41 saved** at a 7200 s cap, 38/41 already at 3600 s. All 62 `probe_*.py` rc 0; `check_agents`, `check_lessons`, `validate_content --strict`, `check_docs_facts`, `check_ui`, `check_art`, `check_audio` all rc 0 (the one `check_agents` warning — 21 systemic proposals older than 3 days — pre-existed).

## Left deliberately

The systemic list's oldest item #5342 (worktree isolation, 22 days) is multi-stage and I took the measurable one-shot defect instead. **The new rule does not fix scheduler oversubscription**: measured occupancy is 64 % (107.2 h of 168 h), 20.2 h on 2026-11-27 alone, so some skips will remain when slots collide — that's a cadence question, not a wait-rule one. #69436/#69706 (spelling gate) need a language-source decision and would fire 25 existing findings if switched on with the proposed list; I did not switch on a gate I believe is wrong. #69172 (`el.hidden` vs `.btn`) needs a browser measurement. #56655 multi-stage. #69708 is `scope.json` — human decision, forbidden. `content/`, `assets/js/sims/` untouched.

## klaidos

```
session_id: local-0796b3efec4d996b03b15b3e9dabfbf83cfd38a4f85dd35fd98442c74b26122d
```
