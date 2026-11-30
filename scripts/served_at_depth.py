#!/usr/bin/env python3
"""Puslapiai, kuriuos GitHub Pages atiduoda **bet kuriame** adresų gylyje.

Vienas šaltinis dviem vartams (`scripts/check_published.py` ir
`scripts/check_refs.py`): sąrašas buvo tik pirmajame, o antrasis — vienintelis
įrankis, kuris tikrina, ar nuorodos taikinys apskritai egzistuoja, — liko aklas
šiai taisyklei. Du to paties sąrašo egzemplioriai išsiskirtų taip pat tyliai,
kaip anksčiau išsiskyrė trys importų raštai (`probe_js_import_forms.py`,
LL-260).

Kas čia įrašyta ir kodėl:
  - `404.html` — GitHub Pages atsakydamas 404 atiduoda **tą patį** failą be
    peradresavimo, tad naršyklė jį renderina to adreso, kurio buvo prašyta,
    gylyje. Adresu `/suprask/content/lt/grade-01/matematika/99-nera.json`
    santykinė `./assets/css/main.css` virsta
    `/suprask/content/lt/grade-01/matematika/assets/css/main.css` → 404, o
    `./` mygtukas veda į dar vieną 404. Matuota gyvai 2026-11-26 (Chromium,
    390 px): 2 iš 3 adresų davė baltą nestiliuotą puslapį.
  - Todėl tokiame puslapyje santykinė nuoroda yra **klaida**, o ne „išspręsta
    failo katalogo atžvilgiu“: failo vieta repo ir adreso gylis, kuriame jis
    atiduodamas, sutampa tik tada, kai puslapis prašomas šaknyje.
"""

from __future__ import annotations

import re

# Failai, kuriuos svetainė atiduoda bet kuriame gylyje (repo šaknyje esantys
# HTML puslapiai, kuriuos `pages.yml` įkelia į `_site/`). Sąrašas turi būti
# trumpas ir pagrįstas: į jį įrašytas puslapis, kuris iš tikrųjų atiduodamas
# tik savo kelyje, reikalautų absoliučių nuorodų be priežasties.
SERVED_AT_DEPTH: tuple[str, ...] = ("404.html",)

# Nuoroda, kuri nuo gylio nepriklauso: `http(s):`/`data:`/`mailto:` schema,
# `//` protokolo atžvilgiu, arba kelias nuo šaknies (`/…`). Bare `/` irgi
# absoliutus — pirmoji `check_published.py` versija reikalavo `/` + ne-`/`
# simbolio ir `href="/"` klaidingai pavadino santykine.
ABSOLUTE_REF = re.compile(r"^(?:[a-zA-Z][a-zA-Z0-9+.\-]*:|//|/)")


def is_served_at_depth(name: str) -> bool:
    """Ar failo vardas (`404.html`) priklauso bet kuriame gylyje atiduodamiems."""
    return name in SERVED_AT_DEPTH
