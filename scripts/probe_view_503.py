#!/usr/bin/env python3
"""Zondas: laikinas 429/5xx pranešamas vardu ir pakartojamas (#89758).

Be naršyklės: `FakePage` atkartoja tai, ko reikia `check_route()` —
`on/remove_listener`, `goto`, `wait_for_selector`, `wait_for_timeout`,
`evaluate`. Tikrinama:

  S1  is_transient: 429/500/502/503/504 — taip, 404/200 — ne, None — ne
  S2  name_http_failures įvardija adresą; ilgas adresas nukerpamas iš priekio
  S3  merge_errors: „Failed to load resource“ be adreso dingsta, vardas lieka
  S4  503 + `.task` neatsiranda → maršrutas pakartojamas, `retried` matomas,
      antra užklausa švari → klaidos tuščios
  S5  neigiama kontrolė: 404 nėra laikinas → NEBEpakartojama

Naudojimas: python3 scripts/probe_view_503.py
"""
from __future__ import annotations

import sys

import check_view as cv


class FakeResp:
    def __init__(self, status: int, url: str) -> None:
        self.status = status
        self.url = url


class FakeConsole:
    def __init__(self, kind: str, text: str) -> None:
        self.type = kind
        self.text = text


class FakePage:
    """Kiekvienas `goto` sunaudoja vieną scenarijų iš `attempts`."""

    def __init__(self, attempts: list[str]) -> None:
        self.attempts = attempts
        self.i = -1
        self.listeners: dict[str, list] = {}
        self.gotos = 0

    def on(self, ev: str, fn) -> None:
        self.listeners.setdefault(ev, []).append(fn)

    def remove_listener(self, ev: str, fn) -> None:
        self.listeners[ev].remove(fn)

    def _fire(self, ev: str, *args) -> None:
        for fn in list(self.listeners.get(ev, [])):
            fn(*args)

    def goto(self, url: str, **_kw) -> None:
        self.gotos += 1
        self.i += 1
        mode = self.attempts[self.i] if self.i < len(self.attempts) else "ok"
        if mode.startswith("fail-"):
            status = int(mode.split("-")[1])
            self._fire("response", FakeResp(status, url + "data/modulis.json"))
            self._fire("console", FakeConsole(
                "error",
                f"Failed to load resource: the server responded with a status of {status} ()"))
            raise TimeoutError("page load timeout")
        self._fire("response", FakeResp(200, url))

    def wait_for_selector(self, _sel: str, timeout: int = 0) -> None:
        mode = self.attempts[self.i]
        if mode == "timeout":
            raise TimeoutError("no .task")
        return None

    def wait_for_timeout(self, _ms: int) -> None:
        return None

    def evaluate(self, _expr: str) -> dict:
        return {
            "overflow": 0, "tasks": 1, "tasksVisible": 1, "smallCount": 0,
            "clipped": [], "loading": False, "fatal": False,
            "eyebrowNowrapLines": 1, "eyebrowLines": 1,
            "simVisibleControls": 1, "chipTall": 0, "voiceOnly": False,
            "simHiddenControls": [], "svgClip": [], "simFonts": {"min": 20},
        }


def main() -> int:
    fails: list[str] = []

    # S1. Kodų klasifikacija
    for code in (429, 500, 502, 503, 504):
        if not cv.is_transient(code):
            fails.append(f"S1: {code} turi būti laikinas")
    for code in (200, 404, 410):
        if cv.is_transient(code):
            fails.append(f"S1: {code} neturi būti laikinas")
    for bad in (None, "", {}, [], 503.0):
        if cv.is_transient(bad):
            fails.append(f"S1: {bad!r} neturi būti laikinas")
    # Skaičius eilute (iš JSON) — priimamas kaip kodas, ne atmetamas
    if not cv.is_transient("503"):
        fails.append("S1: „503“ eilutė turi būti atpažinta kaip 503")

    # S2. Vardas su adresu
    named = cv.name_http_failures([{"status": 503, "url": "https://x/y.json"}])
    if named != ["http 503 https://x/y.json"]:
        fails.append(f"S2: neteisingas vardas {named!r}")
    long = cv.name_http_failures([{"status": 429, "url": "https://x/" + "a" * 300 + "/pabaiga.json"}])
    if not long or not long[0].startswith("http 429 …") or not long[0].endswith("/pabaiga.json"):
        fails.append(f"S2: ilgas adresas neteisingai nukirptas {long!r}")
    if cv.name_http_failures([{"status": 503, "url": ""}]) != ["http 503"]:
        fails.append("S2: tuščias adresas neturi palikti dvigubo tarpo")

    # S3. Bendra konsolės eilutė pakeičiama vardu
    merged = cv.merge_errors(
        ["console: Failed to load resource: the server responded with a status of 503 ()",
         "console: kita klaida"],
        [{"status": 503, "url": "https://x/a.json"}],
    )
    if merged != ["http 503 https://x/a.json", "console: kita klaida"]:
        fails.append(f"S3: merge neteisingas {merged!r}")

    # S4. 503 → pakartojama, antra užklausa švari
    vp = {"width": 360}
    page = FakePage(["fail-503", "ok"])
    r = cv.check_route(page, "https://x/", "lietuviu-kalba/01-x", vp)
    if not r.get("retried"):
        fails.append("S4: pakartojimas neįrašytas")
    if (r.get("retriedFrom") or [{}])[0].get("status") != 503:
        fails.append(f"S4: retriedFrom be 503 {r.get('retriedFrom')!r}")
    if r.get("errors"):
        fails.append(f"S4: antra užklausa švari, bet klaidos liko {r['errors']!r}")
    if not r.get("ok"):
        fails.append(f"S4: po pakartojimo turėjo būti ok, gauta ok={r.get('ok')!r}")
    if page.gotos != 2:
        fails.append(f"S4: goto kartų {page.gotos}, tikėtasi 2")

    # S5. 404 ne laikinas → nepakartojama
    page2 = FakePage(["fail-404"])
    r2 = cv.check_route(page2, "https://x/", "lietuviu-kalba/02-y", vp)
    if r2.get("retried"):
        fails.append("S5: 404 neturi būti pakartojamas")
    if page2.gotos != 1:
        fails.append(f"S5: goto kartų {page2.gotos}, tikėtasi 1")
    if not any(e.startswith("http 404 ") for e in (r2.get("errors") or [])):
        fails.append(f"S5: 404 nepavadintas {r2.get('errors')!r}")

    for f in fails:
        print(f"✗ {f}")
    print(f"Rezultatas: 5 scenarijų, klaidų {len(fails)}")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
