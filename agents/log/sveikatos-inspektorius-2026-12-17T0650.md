# sveikatos-inspektorius — 2026-12-17T0650

- paleidimas: #962 (manual)
- trukmė: 835s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/health962.py
│ @@ -0,0 +1,110 @@
│ +#!/usr/bin/env python3
│ +"""SUPRASK sveikatos-inspektorius #962 — dviejų ratų URL patikra per HTTPS, stdlib."""
│ +import json, time, sys, os, urllib.request, urllib.error, gzip, io, hashlib, re
│ +
│ +ROOT = "/home/zoltanas/workspace/suprask"
│ +BASE = "https://one-man-company.github.io/suprask/"
│ +DELAY = 0.35
│ +OUT = sys.argv[1] if len(sys.argv) > 1 else "/home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/health962.json"
│ +
│ +def get(url):
│ +    t0 = time.time()
│ +    req = urllib.request.Request(url, headers={"User-Agent": "suprask-health/962", "Accept-Encoding": "gzip"})
│ +    try:
│ +        with urllib.request.urlopen(req, timeout=45) as r:
│ +            raw = r.read()
│ +            if r.headers.get("Content-Encoding") == "gzip":
│ +                try:
│ +                    body = gzip.decompress(raw)
│ +                except Exception:
│ +                    body = raw
│ +            else:
│ +                body = raw
│ +            return {"url": url, "code": r.status, "bytes": len(body), "wire": len(raw),
│ +                    "sec": round(time.time()-t0, 3), "lm": r.headers.get("Last-Modified"),
│ +                    "ct": r.headers.get("Content-Type"), "body": body,
│ +                    "enc": r.headers.get("Content-Encoding")}
│ +    except urllib.error.HTTPError as e:
│ +        return {"url": url, "code": e.code, "bytes": 0, "wire": 0, "sec": round(time.time()-t0, 3),
│ +                "lm": None, "ct": None, "body": b"", "enc": None}
│ +    except Exception as e:
│ +        return {"url": url, "code": -1, "err": repr(e), "bytes": 0, "wire": 0,
│ +                "sec": round(time.time()-t0, 3), "lm": None, "ct": None, "body": b"", "enc": None}
│ +
│ +# URL list
│ +urls = [BASE, BASE + "index.html"]
│ +assets = ["assets/css/main.css", "assets/js/app.js", "assets/js/registry.js",
│ +          "assets/js/progress.js", "assets/js/speech.js"]
│ +sims = sorted(f for f in os.listdir(os.path.join(ROOT, "assets/js/sims")) if f.endswith(".js"))
│ +assets += ["assets/js/sims/" + f for f in sims]
│ +other = ["content/lt/grades.json", "content/lt/grade-01/index.json",
│ +         "content/lt/grade-01/path.json", "assets/audio/lt/manifest.json"]
│ +urls += [BASE + p for p in assets + other]
│ +
│ +idx = json.load(open(os.path.join(ROOT, "content/lt/grade-01/index.json")))
│ +mods = [(s["id"], m) for s in idx["strands"] for m in s["modules"]]
│ +for sid, m in mods:
│ +    urls.append(BASE + m["file"])
│ +
│ +negs = ["content/lt/grade-01/lietuviu-kalba/99-hbdoja-nieko.json",
│ +        "content/lt/grade-02/index.json",
│ +        "AGENTS.md", "scripts/validate_content.py", "research/wiki/changelog.md", ".git/config"]
│ +urls += [BASE + p for p in negs]
│ +
│ +print("URL count:", len(urls), file=sys.stderr)
│ +
│ +rounds = []
│ +for rnd in (1, 2):
│ +    res = []
│ +    for i, u in enumerate(urls):
│ +        r = get(u)
│ +        r["round"] = rnd
│ +        res.append(r)
│ +        if i < len(urls) - 1:
│ +            time.sleep(DELAY)
│ +    rounds.append(res)
│ +    print("round", rnd, "done", file=sys.stderr)
│ +
│ +# compare bodies to disk (normalize ?v= marker in JS/HTML)
│ +def disk_for(rel):
│ +    p = os.path.join(ROOT, rel)
│ +    if os.path.exists(p) and os.path.isfile(p):
│ +        return open(p, "rb").read()
│ +    return None
│ +
│ +def norm(b):
│ +    return re.sub(rb"\?v=[0-9a-f]{6,40}", b"", b)
│ +
│ +diffs = []
│ … omitted 32 diff line(s) across 1 additional file(s)/section(s)
│ /home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/health962.py
│ @@ -44,7 +44,8 @@
│  idx = json.load(open(os.path.join(ROOT, "content/lt/grade-01/index.json")))
│  mods = [(s["id"], m) for s in idx["strands"] for m in s["modules"]]
│  for sid, m in mods:
│ -    urls.append(BASE + m["file"])
│ +    # registry.js: BASE = "./content/lt/" + m.file
│ +    urls.append(BASE + "content/lt/" + m["file"])
│
│  negs = ["content/lt/grade-01/lietuviu-kalba/99-hbdoja-nieko.json",
│          "content/lt/grade-02/index.json",
│ profiles/deepseek41flash/cache/scratch/routes962.py
│ @@ -0,0 +1,25 @@
│ +#!/usr/bin/env python3
│ +import subprocess, os, time, json, re, html
│ +
│ +root = "/home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch"
│ +picks = [l.rstrip("\n").split("\t") for l in open(root + "/sample_routes.txt")]
│ +out = []
│ +for strand, mid, title in picks:
│ +    url = f"https://one-man-company.github.io/suprask/#/modulis/1/{strand}/{mid}"
│ +    t0 = time.time()
│ +    p = subprocess.run(["google-chrome", "--headless=new", "--no-sandbox", "--disable-gpu",
│ +                        "--virtual-time-budget=6000", "--dump-dom", url],
│ +                       capture_output=True, timeout=40)
│ +    dom = p.stdout.decode("utf-8", "replace")
│ +    err = p.stderr.decode("utf-8", "replace")
│ +    console_errs = [l for l in err.splitlines() if "ERROR:CONSOLE" in l or "Uncaught" in l]
│ +    text = re.sub(r"<[^>]+>", " ", dom)
│ +    text = re.sub(r"\s+", " ", html.unescape(text))
│ +    res = {"url": url, "sec": round(time.time()-t0, 2), "dom_bytes": len(dom),
│ +           "has_title": title in text, "has_stuck_kraunama": "Kraunama" in text,
│ +           "buttons": dom.count("<button"), "has_fallback": ".boot-fallback" in dom,
│ +           "console_errs": console_errs[:3]}
│ +    out.append(res)
│ +    print(mid, res["sec"], "title", res["has_title"], "kraunama", res["has_stuck_kraunama"],
│ +          "btn", res["buttons"], "errs", len(console_errs))
│ +json.dump(out, open(root + "/routes962.json", "w"), ensure_ascii=False, indent=1)
│ profiles/deepseek41flash/cache/scratch/audio962.py
│ @@ -0,0 +1,34 @@
│ +#!/usr/bin/env python3
│ +import json, time, urllib.request, urllib.error
│ +
│ +ROOT = "/home/zoltanas/workspace/suprask"
│ +BASE = "https://one-man-company.github.io/suprask/"
│ +man = json.load(open(ROOT + "/assets/audio/lt/manifest.json"))
│ +items = list(man.items())
│ +print("manifest entries:", len(items))
│ +step = max(1, len(items) // 20)
│ +sample = items[::step][:20]
│ +import os
│ +missing_local = 0
│ +urls = []
│ +for k, v in sample:
│ +    for fld in ("n", "s"):
│ +        rel = v[fld]
│ +        if not os.path.exists(ROOT + "/assets/audio/lt/" + rel):
│ +            missing_local += 1
│ +        urls.append(BASE + "assets/audio/lt/" + rel)
│ +print("sample files:", len(urls), "missing locally:", missing_local)
│ +res = []
│ +for u in urls:
│ +    t0 = time.time()
│ +    try:
│ +        with urllib.request.urlopen(urllib.request.Request(u, method="HEAD"), timeout=30) as r:
│ +            res.append((u, r.status, r.headers.get("Content-Type"), r.headers.get("Content-Length"), round(time.time()-t0, 3)))
│ +    except urllib.error.HTTPError as e:
│ +        res.append((u, e.code, None, None, round(time.time()-t0, 3)))
│ +    time.sleep(0.35)
│ +from collections import Counter
│ +print("codes:", Counter(r[1] for r in res), "ctypes:", Counter(r[2] for r in res))
│ +for r in res[:6]:
│ +    print(r)
│ +json.dump(res, open("/home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/audio962.json", "w"))
│ agents/log/sveikatos-inspektorius-2026-12-17T0654.md
│ @@ -34,7 +34,7 @@
│  ## 2. Publikuota = repo
│
│  - `main` == HEAD == `054e13e0`; gyvas `index.html` neša `?v=054e13e0`. Deploy jau užbaigtas.
│ -- **141/141** 200 atsakiusių failų turinys lygus diskui (po `?v=` normalizavimo) — 0 skirtumų (141/141).
│ +- **141/141** 200 atsakiusių failų turinys lygus diskui (po `?v=` normalizavimo) — 0 skirtumų.
│  - 118/118 modulių JSON validūs (`json.loads` abiem raundais, 0 klaidų).
│  - Indeksas: 9 kryptys, 118 modulių, 527 užduotys.
│  - Sim registras: 118 skirtingų `sim.component` nuorodų, visos 118 randamos `SIMS` registre, 0 našlaičių (stat. patikra per `assets/js/sims/*.js`).
│ agents/log/sveikatos-inspektorius-2026-12-17T0654.md
│ @@ -41,7 +41,7 @@
│
│  ## 3. Sąsaja — 18 maršrutų, 0 klaidų
│
│ -Headless Chrome (`#/modulis/1/<kryptis>/<id>`, po 2 krypties modulius — pirmą ir paskutinį, 9 kryptys × 2): **18/18** atsispindėjo modulio pavadinimas, simuliacija ir užduotys (`svg`/valdikliai + `<button>` 32–52 vnt.), **0** `ERROR:CONSOLE`/`Uncaught`. Žodis „Kraunama“ DOM'e pasitaiko tik `<noscript>`/CSS atsarginiame pranešime — ne aktyvi būsena. Sunkiai perkamas `.boot-fallback` blokas nesislėpė (kadangi visi failai 200).
│ +Headless Chrome (`#/modulis/1/<kryptis>/<id>`, po 2 krypties modulius — pirmą ir paskutinį, 9 kryptys × 2): **18/18** atsispindėjo modulio pavadinimas, simuliacija ir užduotys (`svg`/valdikliai + `<button>` 32–52 vnt.), **0** `ERROR:CONSOLE`/`Uncaught`. Žodis „Kraunama“ DOM'e pasitaiko tik CSS atsarginiame pranešime (be JS / užblokuoti skriptai) — ne aktyvi būsena. Atsarginis `.boot-fallback` pranešimas nepasireiškė, nes visi sim failai grąžino 200.
│
│  ## 4. Svoris ir našumas
│
SPRENDIMAS: svetainė VEIKIA — naujų defektų nerasta, naujo issue neatidaryta.

Ataskaita (147 URL × 2 raundus, pilna lentelė):
/home/zoltanas/workspace/suprask/agents/log/sveikatos-inspektorius-2026-12-17T0654.md
Commit: c45e604b

Ką parodė matavimas:
- 141 URL grąžino 200 abiem raundais; 6 neigiamos kontrolės (neegzistuojantis modulis, grade-02, AGENTS.md, scripts/, research/, .git/config) — 404 abiem raundais.
- 118/118 modulių JSON — 200 ir validus; 141/141 gyvų failų turinys lygus diskui po `?v=` normalizavimo.
- Publikuota = `main` = HEAD `054e13e0`, gyva žymė `?v=054e13e0`; 9 kryptys, 118 modulių, 527 užduotys; 118/118 sim nuorodų randamos registre, 0 našlaičių.
- Laikai: mediana 0,29 / 0,28 s, p95 0,47 / 0,42 s, pavieniai šalti maksimumai 1,46–1,47 s.
- 18 maršrutų headless Chrome (9 kryptys × 2): 18/18 atvaizdavo sim ir užduotis, 0 konsolės klaidų.
- Svoris: paleidimo tekstas 1 981 874 B raw / 539 150 B gzip (21 failas), didžiausias `pasaulis.js` 450 981 B raw; garso manifestas 622 837 B raw / 205 760 B gzip (4 670 įrašų = 9 340 mp3, sutampa su disku) — ~10× didesnis nei 2026-11-26, verta stebėti.
- 40/40 garso imtis — 200 audio/mp3; TLS galioja iki 2027-02-26.

Atvira: issue #4 (vienas nepavykęs sim importas → amžina „Kraunama…“; `registry.js:70-80` vis dar 11 statinių importų, `index.html:5` `html.js` prieš įkeliant) — patvirtinta statiškai, bet taisymas ne šio vaidmens ribose. #3 ir #2 liko neatnaujintos. Turinio ir kodo nekeičiau; `validate_content.py` — 0 klaidų, 0 įspėjimų; pamokos nepapildytos (naujo defekto tipo neradau).

## klaidos

```
session_id: local-b51134d32510b032226306da8f2e05970ac2838626f5ab2920cedff38fe43a6f
```
