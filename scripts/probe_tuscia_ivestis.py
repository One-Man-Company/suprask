#!/usr/bin/env python3
"""Vartas: tuščia atsakymo lauko įvestis NĖRA reikšmė (pasiūlymas #60243, LL-252).

Kodėl šis failas egzistuoja
---------------------------
`assets/js/registry.js` `makeSimApi().ask({ onValue })` perdavė `input.value`
tokį, koks jis buvo — ir tuščią eilutę. Simuliacija, kuri ima skaičių
(`Number(String(v).replace(/[^0-9]/g,""))`), negalėjo atskirti „vaikas
neatsakė“ nuo „vaikas atsakė 0“, nes `Number("") === 0`. Kiekviena tokia
simuliacija turėjo saugotis pati; nepasaugojusi (`16-lygybe-svarstykles`,
`14-pinigai`) tyliai registruodavo sąmoningą spėjimą, kurio vaikas nepadarė,
ir dar sąžiningai jį palygindavo su rezultatu (LL-223, LL-252).

Taisyklė gyvena vienoje vietoje — helperyje, todėl čia tikrinama **elgsena**,
o ne kodo forma: `node` įkelia TIKRĄ `registry.js`, naršyklės API pakeičiami
minimaliais stubs, o zondas spaudžia „Gerai“ su skirtingomis įvestimis.

  T1  Tuščia įvestis → `onValue` NEkviečiamas, `api.note` pasako, ką daryti,
      fokusas grąžinamas į lauką (užraktas niekada nėra tylus — LL-04, LL-32).
  T2  `" "` (tarpai), `"-"` ir `"abc"` skaičiaus lauke — ta pati būsena kaip
      tuščia: `Number("-".replace(...))` irgi duoda 0.
  T3  `"0"` VIS DAR yra atsakymas (nulis yra teisėta reikšmė!) — helperis
      neturi uždrausti to, ką simuliacija laiko teisingu.
  T4  `" 7 "` ateina be tarpų (kaip ir anksčiau), `">"`-klavišas Enter veikia.
  T5  `emptyNote` (simuliacijos sakinys) turi pirmenybę prieš bendrą tekstą.
  T6  Tekstinis laukas (`type: "text"`) tuščias elgiasi taip pat.
  T7  STATINĖ dalis (be naršyklės): nė viena `assets/js/sims/*.js`
      simuliacija nebeturi **savo** tuščios įvesties apsaugos. Jei ji rašo
      `if (!String(value || "").trim())` ar `if (!value)`, vadinasi, ji vis
      dar tikisi gauti `""` — t. y. spraga grįžo į komponentą, o taisyklė
      vėl gyvena ne vienoje vietoje (LL-252). Taip pat: kiekvienas
      `api.ask({...})` kvietimas turi `onValue`, o `emptyNote` (jei yra) yra
      lietuviškas sakinys, ne tuščia eilutė.

Naudojimas:
    python3 scripts/probe_tuscia_ivestis.py              # 0 — helperis saugo
    python3 scripts/probe_tuscia_ivestis.py --file senas.js   # neigiama kontrolė

Be `node` — `PRALEISTA` (ne žalia, o nematuota; LL-37). Be tinklo, < 1 s.
"""

from __future__ import annotations

import argparse
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
TARGET = ROOT / "assets" / "js" / "registry.js"

HARNESS = r"""
const file = process.argv[2];

/* Minimalus DOM: `ask()` sukuria vieną div, o iš jo ieško `input` ir
   `button`. Nieko daugiau nereikia — todėl zondas gali tikrinti TIKRĄ
   helperį be jsdom ir be naršyklės. */
class El {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.listeners = {};
    this.attrs = {};
    this.style = {};
    this.classList = { add() {}, remove() {}, toggle() {} };
    this.textContent = "";
    this.value = "";
    this.focused = false;
    this.innerHTML = "";
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  fire(type, ev = {}) { (this.listeners[type] || []).forEach((f) => f(ev)); }
  querySelector(sel) { return (this.parts && this.parts[sel]) || null; }
  closest() { return this; }
  focus() { this.focused = true; }
  remove() { this.removed = true; }
}

const input = new El("input");
const button = new El("button");
globalThis.window = globalThis;
globalThis.document = {
  createElement(tag) {
    const el = new El(tag);
    if (tag === "div") el.parts = { input, button };
    return el;
  },
  querySelector: () => null,
  querySelectorAll: () => [],
  getElementById: () => null,
  addEventListener() {},
  body: { appendChild() {} },
  documentElement: { style: {} },
};
globalThis.fetch = async () => { throw new Error("zondas be tinklo"); };

const out = [];
const check = (name, ok, detail = "") => out.push({ name, ok: !!ok, detail: String(detail) });

const reg = await import(file);
const note = new El("p");
const controls = new El("div");

const reset = () => { input.value = ""; input.focused = false; note.textContent = ""; };

function make(opts) {
  reset();
  let calls = [];
  const api = reg.makeSimApi({
    speak() {}, readout: null, note, moduleId: "zondas", onProgress() {}, controls,
  });
  api.ask({ ...opts, onValue: (v) => calls.push(v) });
  return { calls, click: () => button.fire("click"), enter: () => input.fire("keydown", { key: "Enter", preventDefault() {} }) };
}

/* T1 — tuščia įvestis neperduodama, bet paaiškinama ir fokusuojama. */
let s = make({ label: "Kiek?", type: "number" });
s.click();
check("T1 tuščia → onValue nekviestas", s.calls.length === 0, JSON.stringify(s.calls));
check("T1 tuščia → note pasako, ką daryti", /skaič/i.test(note.textContent), note.textContent);
check("T1 tuščia → fokusas lauke", input.focused === true, String(input.focused));
s.enter();
check("T1 Enter ant tuščio → irgi nekviestas", s.calls.length === 0, JSON.stringify(s.calls));

/* T2 — be skaitmens skaičiaus laukas yra ta pati būsena. */
for (const bad of ["   ", "-", "abc", "  ·  "]) {
  s = make({ label: "Kiek?", type: "number" });
  input.value = bad;
  s.click();
  check(`T2 „${bad}“ → onValue nekviestas`, s.calls.length === 0, JSON.stringify(s.calls));
}

/* T3 — nulis yra teisėtas atsakymas. */
s = make({ label: "Kiek?", type: "number" });
input.value = "0";
s.click();
check("T3 „0“ → onValue(„0“)", JSON.stringify(s.calls) === '["0"]', JSON.stringify(s.calls));

/* T4 — normali įvestis nepakitusi, Enter veikia. */
s = make({ label: "Kiek?", type: "number" });
input.value = " 7 ";
s.enter();
check("T4 „ 7 “ → onValue(„7“) per Enter", JSON.stringify(s.calls) === '["7"]', JSON.stringify(s.calls));
reset();
s.click();
check("T4 po reset () → nekviestas", s.calls.length === 1, JSON.stringify(s.calls));

/* T5 — simuliacijos sakinys turi pirmenybę. */
s = make({ label: "Kiek?", type: "number", emptyNote: "Pirmiausia spėk." });
s.click();
check("T5 emptyNote vartojamas", note.textContent === "Pirmiausia spėk.", note.textContent);

/* T6 — tekstinis laukas. */
s = make({ label: "Atsakymas", type: "text" });
s.click();
check("T6 tekstinis tuščias → nekviestas", s.calls.length === 0, JSON.stringify(s.calls));
check("T6 tekstinis tuščias → note tekstas", /tuščias|įrašyk/i.test(note.textContent), note.textContent);
input.value = "sol";
s.click();
check("T6 tekstinis „sol“ → onValue(„sol“)", JSON.stringify(s.calls) === '["sol"]', JSON.stringify(s.calls));

console.log(JSON.stringify(out));
"""


def static_checks() -> list[dict]:
    """T7 — kodo forma, kuri išduoda, kad komponentas vėl saugosi pats."""
    import re

    out: list[dict] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        out.append({"name": name, "ok": bool(ok), "detail": detail})

    # Ta pati forma, kuri buvo 16-lygybe-svarstykles iki #578 ir kuri reiškia
    # „lauke gali ateiti tuščia eilutė“.
    GUARD = re.compile(r"!\s*String\(\s*value[^)]*\)\s*\.trim\(\)|if\s*\(\s*!\s*value\s*\)")

    sims = sorted((ROOT / "assets" / "js" / "sims").glob("*.js"))
    guilty: list[str] = []
    asks = 0
    for path in sims:
        text = path.read_text(encoding="utf-8")
        for m in GUARD.finditer(text):
            line = text[: m.start()].count("\n") + 1
            guilty.append(f"{path.name}:{line} „{m.group(0).strip()}“")
        # Kiekvienas `api.ask({ … })` turi turėti `onValue` ir ne tuščią
        # `emptyNote`; skaičiuojami tik realūs kvietimai, ne dokumentacija.
        for m in re.finditer(r"api\.ask\(\{(.*?)\n    \}\)", text, re.S):
            body = m.group(1)
            asks += 1
            line = text[: m.start()].count("\n") + 1
            if "onValue" not in body:
                guilty.append(f"{path.name}:{line} api.ask be `onValue`")
            empty = re.search(r"emptyNote:\s*(\"[^\"]*\"|'[^']*')", body)
            if empty and not empty.group(1).strip("\"'").strip():
                guilty.append(f"{path.name}:{line} `emptyNote` tuščia eilutė")

    check("T7 nė viena simuliacija neturi savo tuščios įvesties apsaugos",
          not guilty, "; ".join(guilty)[:400])
    check("T7 simuliacijų `api.ask` kvietimų rasta", asks > 0, f"{asks} kvietimai")
    return out


def run(node: str, target: pathlib.Path) -> list[dict]:
    with tempfile.TemporaryDirectory() as tmp:
        tmpdir = pathlib.Path(tmp)
        source = target
        # `registry.js` importuoja `./sims/*.js`. Neigiamos kontrolės failas
        # guli kitur, todėl kaimynas pakišamas nuoroda — helperio elgsena nuo
        # to nepriklauso, bet importas turi susirasti.
        if not (target.parent / "sims").is_dir():
            staged = tmpdir / "registry.js"
            staged.write_bytes(target.read_bytes())
            (tmpdir / "sims").symlink_to(ROOT / "assets" / "js" / "sims")
            source = staged
        harness = tmpdir / "harness.mjs"
        harness.write_text(HARNESS, encoding="utf-8")
        proc = subprocess.run(
            [node, str(harness), str(source)],
            capture_output=True, text=True, timeout=60, cwd=str(ROOT),
        )
    if proc.returncode != 0:
        return [{"name": "įkėlimas", "ok": False,
                 "detail": (proc.stderr or proc.stdout).strip()[:400]}]
    line = (proc.stdout or "").strip().splitlines()[-1] if proc.stdout.strip() else "[]"
    try:
        return json.loads(line)
    except json.JSONDecodeError:
        return [{"name": "išvestis", "ok": False, "detail": line[:400]}]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", default=str(TARGET),
                    help="kurį registry.js tikrinti (neigiamai kontrolei — senas)")
    args = ap.parse_args()
    target = pathlib.Path(args.file)
    if not target.is_file():
        print(f"KLAIDA: nėra {target}", file=sys.stderr)
        return 2

    # T7 eina pirmas: jis nematuoja elgsenos, o parodo, ar komponentai
    # nebegrąžina spragos atgal. Be `node` vis tiek prasmingas.
    results = static_checks()

    node = shutil.which("node")
    if not node:
        print("PRALEISTA: nėra `node` — tuščios įvesties ELGSENA neišmatuota "
              "(T7 statinė dalis vis tiek įvykdyta)")
    else:
        results += run(node, target)

    for r in results:
        print(f"{'OK    ' if r['ok'] else 'KLAIDA'} {r['name']} — {r['detail']}")
    bad = [r for r in results if not r["ok"]]
    print(f"\n{target}: {len(results) - len(bad)}/{len(results)} lūkesčių išsipildė"
          + (f", {len(bad)} krito" if bad else ""))
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main())
