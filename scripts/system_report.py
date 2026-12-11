#!/usr/bin/env python3
"""
Sistemos ataskaita sistemininkui (sistemos-architektas).

Vienas šaltinis, iš kurio matosi, ar agentų sistema dirba efektyviai: kiek
paleidimų baigėsi tuščiai, kiek konfliktų, kur stringa pasiūlymai, ar grafikai
sutampa su ROLES, ar turinio patikros žalios.

Naudojimas:
    python3 scripts/system_report.py            # žmogui
    python3 scripts/system_report.py --json     # JSON agentui
    python3 scripts/system_report.py --days 7
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "agents"))
sys.path.insert(0, str(ROOT / "scripts"))

import db  # noqa: E402
import scope as grade_scope  # noqa: E402

# Klasifikacija „šis pasiūlymas — sisteminis, ne kūrėjo darbas“ gyvena vienoje
# vietoje (`kurejas_queue.py`). Ataskaita ją importuoja, o ne kartoja: jei
# sąrašas išsiskirs, ataskaita rodys vieną eilę, o kūrėjo eilė gyvuos pagal kitą.
try:
    from kurejas_queue import SYSTEM_PREFIXES  # noqa: E402
except Exception:  # noqa: BLE001
    SYSTEM_PREFIXES = ("agents/", "scripts/", "deploy/", "dashboard/", "docs/")

BAD = ("empty", "conflict", "rejected", "timeout", "failed", "infra", "interrupted",
       "unpushed", "skipped", "blocked")

# Statusai, kurie NĖRA naudingas darbas. `checked` čia neįtrauktas: patikros
# vaidmeniui (tikrintojas, publikavimo-agentas…) būtent ataskaita ir yra
# rezultatas (žr. `ROLES[…]["inspect"]`). Nekūrybiniam vaidmeniui `checked`
# reiškia tą patį kaip `empty`, todėl jis pridedamas atskirai.
USELESS = ("empty", "conflict", "rejected", "timeout", "skipped", "failed",
           "infra", "interrupted", "unpushed", "other",
           # `exhausted` (2026-11-19): vaidmuo dirbo, bet baigėsi ėjimai prieš
           # įrašant failą. Paleidimas PRARASTAS, todėl jis priklauso šiai
           # sumai — kitaip vaidmuo, kuris visada trenkiasi į ėjimų ribą,
           # atrodytų su 0 % nenaudingų. Bet priežastis kita, todėl rodoma
           # atskira kolona `talpa` (`kurejas_queue.py` grąžina pasiūlymą į eilę).
           "exhausted")


def inspect_roles() -> set[str]:
    """Vaidmenys, kurių rezultatas yra ataskaita, o ne failų pakeitimas."""
    try:
        import run as runner
    except Exception:  # noqa: BLE001
        return set()
    return {r for r, c in runner.ROLES.items() if c.get("inspect")}


def runs_summary(days: int) -> tuple[dict, list[dict]]:
    since = (dt.datetime.now() - dt.timedelta(days=days)).isoformat()
    rows = [r for r in db.recent_runs(400) if (r.get("started") or "") >= since]
    inspectors = inspect_roles()
    per_role: dict[str, dict] = {}
    for r in rows:
        role = r.get("role") or "?"
        cell = per_role.setdefault(role, {
            "runs": 0, "published": 0, "ok": 0, "empty": 0, "conflict": 0,
            "rejected": 0, "timeout": 0, "skipped": 0, "failed": 0, "infra": 0,
            "interrupted": 0, "unpushed": 0, "checked": 0, "partial": 0,
            "dry-run": 0, "running": 0, "other": 0, "paused": 0,
            "exhausted": 0, "duration_s": 0, "last": None,
        })
        st = (r.get("status") or "other").lower()
        # Pristabdytas paleidimas NĖRA bandymas: jis įvyko tam, kad bėgiklis
        # pasakytų „sistema pristabdyta“, ir truko 0 s. Jei jis skaičiuojamas kaip
        # paleidimas, vidutinė trukmė krenta, o „nenaudingų“ dalis išsiskiedžia —
        # 2026-11-11 sistema buvo sustojusi ~28 val., o lentelė rodė sveikus
        # skaičius ir 0 % nenaudingų (LL-82).
        if st == "paused":
            cell["paused"] += 1
            continue
        cell["runs"] += 1
        if st in cell:
            cell[st] += 1
        else:
            cell["other"] += 1
        cell["duration_s"] += int(r.get("duration_s") or 0)
        started = r.get("started") or ""
        if cell["last"] is None or started > (cell["last"].get("started") or ""):
            cell["last"] = {"started": started, "status": st, "summary": (r.get("summary") or "")[:160],
                            "detail": (r.get("detail") or "")[:200]}
    for role, cell in per_role.items():
        cell["avg_min"] = round(cell["duration_s"] / max(1, cell["runs"]) / 60, 1)
        # `failed` ir `interrupted` anksčiau neįėjo į šią sumą, nors abu yra
        # prarastas paleidimas: 2026-11-14 kurejas turėjo 124 paleidimus,
        # 81 paskelbtą ir 43 niekur nematomus, o lentelė skelbė „0 % nenaudingų“.
        # Skaičiuojame VISKĄ, kas nepagamino darbo, ir parodome atskirai.
        useless = sum(cell[k] for k in USELESS)
        if role not in inspectors:
            useless += cell["checked"]
        cell["useless"] = useless
        cell["useless_ratio"] = round(useless / max(1, cell["runs"]), 2)
        cell["failed_all"] = cell["failed"] + cell["interrupted"] + cell["timeout"]
        # `infra` rodomas ATSKIRAI (2026-12-11): kvota ar 429 yra providerio,
        # o ne vaidmens gedimas. Kol jis buvo sulietas su `failed`, lentelė
        # `kalbu-redaktorius` 91 % „nenaudingų“ rodė kaip vaidmens problemą —
        # nors dešimt paleidimų buvo tas pats providerio 429 atsakymas.
        # Į `nenaud.` jis vis tiek įeina: laikas prarastas.
        cell["other_all"] = (cell["checked"] + cell["ok"] + cell["partial"]
                             + cell["dry-run"] + cell["running"] + cell["other"])
    return per_role, rows


def _stamp(value: str) -> dt.datetime | None:
    try:
        return dt.datetime.fromisoformat(value)
    except (TypeError, ValueError):
        return None


def pause_windows(rows: list[dict]) -> list[dict]:
    """Kiek laiko sistema buvo pristabdyta (žmogaus sprendimas dashboard'e).

    Pristabdymas yra teisėtas, bet jo trukmė iki šiol nebuvo niekur matuojama:
    `paused` paleidimai liko sąraše kaip eiliniai, o turinys per tą laiką neaugo.
    Todėl laiką skaičiuojame iš paleidimų laiko žymų: pristabdytų paleidimų
    atkarpa baigiasi pirmu ne pristabdytu paleidimu po jos (arba dabartimi, jei
    sistema vis dar pristabdyta).

    Atkarpa NEdalijama pagal tarpą tarp paleidimų: grafikas ir taip daro
    kelių valandų pertraukas, o pauzės būsena tęsiasi iki pirmo realaus
    paleidimo. 2026-11-11 pirmoji versija dalijo ties 2 val. ir vieną ~18 val.
    pauzę suskaičiavo kaip 6 atkarpas / 107,7 val. (LL-82).
    """
    items = sorted(((_stamp(r.get("started") or ""), (r.get("status") or "").lower()) for r in rows),
                   key=lambda x: x[0] or dt.datetime.min.replace(tzinfo=dt.timezone.utc))
    windows: list[dict] = []
    cur: dict | None = None
    for stamp, status in items:
        if stamp is None:
            continue
        if status == "paused":
            if cur:
                cur["last"] = stamp
                cur["n"] += 1
            else:
                cur = {"start": stamp, "last": stamp, "n": 1, "end": None}
        elif cur:
            cur["end"] = stamp
            windows.append(cur)
            cur = None
    if cur:
        windows.append(cur)
    for w in windows:
        end = w["end"] or dt.datetime.now(tz=w["last"].tzinfo)
        w["hours"] = round(max(0.0, (end - w["start"]).total_seconds()) / 3600, 1)
    return windows


def proposals_summary() -> dict:
    rows = db.proposals(500)
    by_status: dict[str, int] = {}
    oldest_new = None
    blocked: list[dict] = []
    # Sisteminiai pasiūlymai (tikslas `agents/`, `scripts/`, `deploy/`,
    # `dashboard/`, `docs/`) kūrėjui sąmoningai neduodami — jų neįgyvendina
    # niekas, kol architektas nepaima. Todėl jie turi būti ataskaitoje
    # sąrašu, o ne bendru „new“ skaičiumi: 2026-11-09 tokių buvo 8, o
    # kiekvienas jų yra vartų aklumas, kuris liks nematomas visą savaitę.
    system_queue: list[dict] = []
    now = dt.datetime.now().astimezone()
    for r in rows:
        if (r.get("status") or "") != "new":
            continue
        target = (r.get("target") or "").strip()
        paths = [p.strip() for p in target.replace(";", ",").split(",") if p.strip()]
        if not paths or not all(p.startswith(SYSTEM_PREFIXES) for p in paths):
            continue
        created = r.get("created") or ""
        age = None
        if created:
            try:
                stamp = dt.datetime.fromisoformat(created)
                age = (now - (stamp if stamp.tzinfo else stamp.replace(tzinfo=now.tzinfo))).days
            except ValueError:
                age = None
        system_queue.append({"id": int(r["id"]), "title": (r.get("title") or "")[:80],
                             "target": target[:80], "age_days": age})

    for r in rows:
        st = r.get("status") or "?"
        by_status[st] = by_status.get(st, 0) + 1
        if st == "new":
            created = r.get("created") or ""
            if created and (oldest_new is None or created < oldest_new):
                oldest_new = created
        elif st == "blocked":
            blocked.append({"id": int(r["id"]), "title": (r.get("title") or "")[:70],
                            "note": (r.get("note") or "")[:80]})
    age_days = None
    if oldest_new:
        try:
            stamp = dt.datetime.fromisoformat(oldest_new)
            now2 = dt.datetime.now(stamp.tzinfo) if stamp.tzinfo else dt.datetime.now()
            age_days = (now2 - stamp).days
        except ValueError:
            age_days = None
    # `blocked` yra kapinės: eilė jų nebeliečia, niekas jų nebeatidaro. Todėl
    # ataskaita privalo jas parodyti vardais, o ne vienu skaičiumi (2026-11-08
    # visi 6 blokuoti buvo realūs defektai, kurių niekas nebetaisys).
    return {"by_status": by_status, "oldest_new_days": age_days, "total": len(rows),
            "blocked": sorted(blocked, key=lambda x: x["id"]),
            "system_queue": sorted(system_queue, key=lambda x: (-(x["age_days"] or 0), x["id"]))}



def timers() -> list[dict]:
    try:
        out = subprocess.run(
            ["systemctl", "--user", "list-timers", "suprask*", "--all", "--no-pager", "--output=json"],
            capture_output=True, text=True, timeout=15,
        ).stdout
        data = json.loads(out) if out.strip().startswith("[") else []
    except Exception:  # noqa: BLE001
        return []
    def iso(usec) -> str:
        try:
            n = int(usec)
        except (TypeError, ValueError):
            return "—"
        if n <= 0:
            return "—"
        return dt.datetime.fromtimestamp(n / 1_000_000).strftime("%Y-%m-%d %H:%M")

    result = []
    for t in data:
        result.append({
            "timer": t.get("unit", ""),
            "activates": t.get("activates", ""),
            "next": iso(t.get("next")),
            "last": iso(t.get("last")),
        })
    return result


def checks() -> dict:
    """Lengvos patikros — be naršyklės."""
    scripts = {
        "turinys": "scripts/validate_content.py",
        "garsas": "scripts/check_audio.py",
        "iliustracijos": "scripts/check_art.py",
        "pamokos": "scripts/check_lessons.py",
        "sąsaja": "scripts/check_ui.py",
        "agentai": "scripts/check_agents.py",
    }
    out = {}
    for name, rel in scripts.items():
        path = ROOT / rel
        if not path.exists():
            out[name] = {"ok": None, "line": "nėra failo"}
            continue
        try:
            proc = subprocess.run([sys.executable, str(path)], cwd=ROOT, capture_output=True, text=True, timeout=300)
            tail = (proc.stdout or proc.stderr).strip().splitlines()
            out[name] = {"ok": proc.returncode == 0, "line": (tail[-1] if tail else "")[:200]}
        except Exception as exc:  # noqa: BLE001
            out[name] = {"ok": False, "line": str(exc)[:200]}
    return out


def roles_config() -> dict:
    try:
        import run as runner
    except Exception as exc:  # noqa: BLE001
        return {"error": str(exc)}
    return {
        r: {
            "cadence": c.get("cadence"),
            "on_calendar": c.get("on_calendar"),
            "profile": c.get("profile"),
            "queue": c.get("queue"),
            "timeout": c.get("timeout"),
            "max_turns": c.get("max_turns"),
        }
        for r, c in runner.ROLES.items()
    }


def ledger_gap(rows: list[dict]) -> list[dict]:
    """Paleidimai, kurių statusas sako „darbo nėra“, o commit'as YRA istorijoje.

    Kodėl tai atskira matavimo dalis (LL-211): 2026-11-24/25 du architekto
    paleidimai (#516, #542) paskelbė penkis commit'us į `origin/main`, o
    `runs.db` juos įrašė `exhausted` ir `empty` su `artifacts = []`. Priežastis
    buvo matavimo, ne darbo: bėgiklis darė išvadą iš `git status`, o modelis
    buvo pats sukomitavęs, todėl darbinė kopija atrodė švari. Statistika tokius
    paleidimus skaičiavo kaip nenaudingus (architektas 43 %), ir tai nukreipė
    dėmesį nuo tikros problemos.

    Todėl ataskaita lygina DU šaltinius — `runs.db` statusą ir git istoriją —
    ir įvardija kiekvieną nesutapimą. Tai nėra „įspėjimas dėl tvarkos“: kol
    nesutapimas yra, nenaudingų procentas meluoja, o pasiūlymai lieka eilėje.

    Commit'as laikomas TO paleidimo įrodymu tik tada, kai antraštė yra
    `[role] #<id>:` — ta pati taisyklė, kurią taiko bėgiklis
    (`agents/run.py: own_commits_since`). Kito vaidmens ar kito numerio
    commit'as nesutapimu nelaikomas.
    """
    if not rows:
        return []
    since = min((r.get("started") or "") for r in rows) or ""
    try:
        raw = subprocess.run(
            ["git", "log", "--all", "--no-merges", f"--since={since}",
             "--format=%H%x00%s"], cwd=ROOT, capture_output=True, text=True, timeout=60,
        ).stdout
    except (OSError, subprocess.SubprocessError):
        return []
    pattern = re.compile(r"^\[(?P<role>[a-z0-9-]+)\]\s+#(?P<run>\d+):")
    seen: dict[tuple[str, int], list[str]] = {}
    for line in raw.splitlines():
        if "\x00" not in line:
            continue
        sha, subject = line.split("\x00", 1)
        found = pattern.match(subject.strip())
        if found:
            seen.setdefault((found.group("role"), int(found.group("run"))), []).append(sha.strip())
    gaps: list[dict] = []
    for r in rows:
        key = (r.get("role") or "", int(r.get("id") or 0))
        status = (r.get("status") or "").lower()
        if status not in USELESS and status != "exhausted":
            continue
        if key in seen:
            gaps.append({"id": key[1], "role": key[0], "status": status,
                         "commits": [s[:7] for s in seen[key]]})
    return sorted(gaps, key=lambda g: g["id"])


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--days", type=int, default=7)
    args = ap.parse_args()

    per_role, rows = runs_summary(args.days)
    paused_n = sum(c["paused"] for c in per_role.values())
    windows = [w for w in pause_windows(rows) if w["hours"] >= 0.5]
    data = {
        "generated": dt.datetime.now().isoformat(timespec="seconds"),
        "days": args.days,
        "runs": {"total": len(rows), "paused": paused_n, "per_role": per_role},
        "pauses": [{"start": w["start"].isoformat(timespec="minutes"),
                    "end": (w["end"] or w["last"]).isoformat(timespec="minutes"),
                    "hours": w["hours"], "runs": w["n"]} for w in windows],
        "proposals": proposals_summary(),
        "timers": timers(),
        "checks": checks(),
        "roles": roles_config(),
        "scope": {
            "enabled": grade_scope.enabled_grades(),
            "report": grade_scope.report(),
        },
        # Sąskaitos nesutapimas: statusas sako „nėra darbo“, o commit'as yra.
        # Be šio lauko matavimas gali būti klaidingas ir niekas to nepamatys.
        "ledger_gap": ledger_gap(rows),
    }

    if args.json:
        print(json.dumps(data, ensure_ascii=False, indent=2))
        return 0

    print(f"AGENTŲ SISTEMOS ATASKAITA · {data['generated']} · paskutinės {args.days} d.")
    pause_note = f" (dar {paused_n} pristabdyta — žr. žemiau)" if paused_n else ""
    print(f"\nPaleidimai: {len(rows)}{pause_note}")
    print(f"{'vaidmuo':<24}{'paleid.':>8}{'publ.':>7}{'tušti':>7}{'konfl.':>7}{'atm.':>6}"
          f"{'nepav.':>7}{'infra':>6}{'talpa':>7}{'kita':>6}{'vid.m':>7}{'nenaud.':>9}{'prist.':>7}")
    for role, c in sorted(per_role.items(), key=lambda kv: -kv[1]["runs"]):
        print(f"{role:<24}{c['runs']:>8}{c['published']:>7}{c['empty']:>7}{c['conflict']:>7}"
              f"{c['rejected']:>6}{c['failed_all']:>7}{c['infra']:>6}{c['exhausted']:>7}{c['other_all']:>6}"
              f"{c['avg_min']:>7}"
              f"{int(c['useless_ratio'] * 100):>8}%{c['paused']:>7}")
    print("  nepav. = failed + interrupted + timeout · kita = checked + ok + partial + dry-run · "
          "nenaud. skaičiuoja ir failed/interrupted, ir `checked` ne patikros vaidmeniui")
    print("  infra = providerio vartai (kvota, 401/429, draining): laikas prarastas, bet tai NE "
          "vaidmens gedimas — profilis atidedamas `agents/.cooldown/`, o ne mažinamas grafikas")
    print("  talpa = baigėsi ėjimų limitas (`exhausted`): paleidimas prarastas, bet pasiūlymas "
          "grąžinamas į eilę, o ne blokuojamas")

    if windows:
        total_h = sum(w["hours"] for w in windows)
        print(f"\nPristabdyta: {len(windows)} atkarp.(-os), iš viso {total_h:.1f} val. "
              f"(pristabdyti paleidimai neskaičiuojami kaip bandymai)")
        for w in windows:
            end = w["end"] or w["last"]
            tail = " (be pabaigos — galbūt dar pristabdyta)" if w["end"] is None else ""
            print(f"  {w['start']:%Y-%m-%d %H:%M} → {end:%Y-%m-%d %H:%M} · {w['hours']:.1f} val. · {w['n']} paleid.{tail}")

    p = data["proposals"]
    print(f"\nPasiūlymai: {p['total']} · " + ", ".join(f"{k} {v}" for k, v in sorted(p["by_status"].items())))
    if p["oldest_new_days"] is not None:
        print(f"Seniausias neapdorotas: prieš {p['oldest_new_days']} d.")
    if p.get("blocked"):
        print(f"Blokuoti (niekas nebeatidaro — reikia sprendimo): {len(p['blocked'])}")
        for b in p["blocked"][:6]:
            print(f"  #{b['id']} {b['title']} · {b['note']}")
    if p.get("system_queue"):
        print(f"\nSisteminiai pasiūlymai (kūrėjas jų neima — tai architekto eilė): {len(p['system_queue'])}")
        for s in p["system_queue"]:
            age = f", prieš {s['age_days']} d." if s.get("age_days") else ""
            print(f"  #{s['id']} {s['title']} → {s['target']}{age}")

    print("\nPatikros:")
    for name, c in data["checks"].items():
        mark = "✔" if c["ok"] else ("…" if c["ok"] is None else "✘")
        print(f"  {mark} {name}: {c['line']}")

    # Sąskaitos nesutapimas (LL-211). Rodomas PIRMIAU grafikų, nes jo buvimas
    # keičia tai, kaip reikia skaityti nenaudingų procentą aukščiau.
    gaps = data["ledger_gap"]
    if gaps:
        print(f"\nSąskaita nesutampa su git istorija: {len(gaps)} paleid.(-ų) su commit'ais, "
              "kurių statusas sako „darbo nėra“")
        for g in gaps:
            print(f"  #{g['id']} {g['role']} · {g['status']} · commit "
                  f"{', '.join(g['commits'][:3])}{' …' if len(g['commits']) > 3 else ''}")
        print("  (nenaudingų procentas aukščiau šių paleidimų neskaičiuoja kaip darbo)")

    print("\nGrafikai:")
    for t in data["timers"]:
        print(f"  {t['activates']:<46} next {t['next']}")

    # Diagnostika: paskutiniai nepavykę paleidimai kartu su bėgiklio priežastimi.
    # Be šio bloko konfliktų priežastis matydavo tik tas, kuris tą akimirką žiūrėjo į terminalą.
    broken = ("conflict", "rejected", "unpushed", "failed", "timeout", "infra", "interrupted")
    problems = [r for r in rows if (r.get("status") or "") in broken]
    if problems:
        print("\nPaskutinės problemos (bėgiklio žodžiais):")
        for r in problems[:5]:
            print(f"  #{r['id']} {r['role']} · {r['status']}: {(r.get('detail') or '— priežastis neužrašyta')[:150]}")

    enabled = data["scope"]["enabled"]
    print("\nModeliai (kas paleidžia kiekvieną agentą):")
    try:
        import profiles as prof
        import run as runner
        rows = prof.for_roles(runner.ROLES)
        w = max(len(x["role"]) for x in rows)
        print(f"  {'agentas':<{w}}  {'profilis':<22}{'provider':<14}{'modelis'}")
        for x in rows:
            print(f"  {x['role']:<{w}}  {x['profile']:<22}{x['provider']:<14}{x['model']}")
    except Exception as exc:  # noqa: BLE001
        print("  (nepavyko:", exc, ")")

    print("\nĮjungtos klasės:", enabled)
    return 0


if __name__ == "__main__":
    sys.exit(main())
