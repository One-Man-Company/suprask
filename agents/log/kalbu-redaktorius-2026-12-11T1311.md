# kalbu-redaktorius — 2026-12-11T1311

- paleidimas: #830 (queue)
- trukmė: 3164s
- modelio išėjimas: 1 (pirminis statusas: failed)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:education41-gemini

## Ataskaita

│ content/lt/grade-01/matematika/04-skaiciu-tiese.json
│ @@ -6,20 +6,20 @@
│    "subtitle": "Sudėti ir atimti reiškia judėti tiese",
│    "minutes": 9,
│    "outcomes": [
│ -    "Parodau skaičiaus vietą skaičių tiesėje iki 100. Judu į dešinę ir į kairę.",
│ +    "Parodau skaičiaus vietą tiesėje iki 100. Judu į dešinę ir į kairę.",
│      "Paaiškinu, kad pridėti reiškia judėti į dešinę. Atimti reiškia judėti į kairę.",
│      "Suskaičiuoju, kiek žingsnių liko iki tikslo."
│    ],
│    "concept": {
│      "title": "Skaičiai turi savo vietas",
│ -    "big_idea": "Skaičių tiesė — tai kelias, kuriame kiekvienas skaičius turi savo vietą. Pridėti reiškia eiti į dešinę, atimti — į kairę. Tiesė tęsiasi iki 100, o dešimtukai joje stovi tolygiai.",
│ +    "big_idea": "Skaičių tiesė — tai kelias, kuriame kiekvienas skaičius turi savo vietą. Pridėti reiškia eiti į dešinę. Atimti reiškia eiti į kairę. Tiesė tęsiasi iki 100, o dešimtukai joje stovi tolygiai.",
│      "steps": [
│        "Rask skaičių 5. Jis yra tarp 4 ir 6.",
│ -      "Pridėk 3 ir eik į dešinę tris kartus: 5 → 6 → 7 → 8.",
│ +      "Nuo 5 pridėk 3. Eik tris žingsnius į dešinę: 5 → 6 → 7 → 8.",
│        "Ilgoje tiesėje ieškok dešimtukų: 10, 20, 30. Tarp jų stovi visi kiti skaičiai.",
│ -      "Nuo 40 eik septynis žingsnius į dešinę ir atsidursi ties 47."
│ +      "Nuo 40 eik septynis žingsnius į dešinę. Atsidursi ties 47."
│      ],
│ -    "example": "Pradėk nuo 68 ir atimk 20. Du dešimtukai į kairę — ir esi ties 48. Tiesė parodo kelią, todėl mintinai skaičiuoti nereikia."
│ +    "example": "Pradėk nuo 68 ir atimk 20. Eik du dešimtukus į kairę. Atsidursi ties 48. Tiesė parodo kelią, todėl mintinai skaičiuoti nereikia."
│    },
│    "sim": {
│      "component": "skaiciu-tiese",
│ content/lt/grade-01/matematika/04-skaiciu-tiese.json
│ @@ -50,7 +50,7 @@
│          "6"
│        ],
│        "answer": 0,
│ -      "hint": "8 nėra pirmas žingsnis. Pirmyn du žingsniai — du nauji skaičiai.",
│ +      "hint": "8 nėra pirmas žingsnis. Nuo 8 eik du žingsnius į dešinę.",
│        "why": "8 + 2 = 10."
│      },
│      {
│ @@ -58,7 +58,7 @@
│        "options": [
│          "Į dešinę",
│          "Į kairę",
│ -        "Niekur"
│ +        "Lieki vietoje"
│        ],
│        "answer": 1,
│        "hint": "Pagalvok, kurioje pusėje stovi mažesni skaičiai.",
│ @@ -72,7 +72,7 @@
│          "12"
│        ],
│        "answer": 2,
│ -      "hint": "Rask 11 ir eik vieną žingsnį į dešinę.",
│ +      "hint": "Rask 11. Eik vieną žingsnį į dešinę.",
│        "why": "12 yra tarp 11 ir 13."
│      },
│      {
│ @@ -83,8 +83,8 @@
│          "24"
│        ],
│        "answer": 1,
│ -      "hint": "Pirmiausia eik iki 20. Nuo 16 tai keturi žingsniai, o liko dar trys.",
│ -      "why": "16 + 7 = 23, o tiesėje 23 yra tarp 20 ir 30."
│ +      "hint": "Pirma eik iki 20. Nuo 16 iki 20 yra keturi žingsniai. Liko dar trys.",
│ +      "why": "16 + 7 = 23. Tiesėje 23 yra tarp 20 ir 30."
│      },
│      {
│        "q": "Nuo 92 eini tris dešimtukus į kairę. Kur atsidursi?",
│ @@ -94,12 +94,12 @@
│          "72"
│        ],
│        "answer": 0,
│ -      "hint": "Trys dešimtukai — tai trys šuoliai po dešimt. Dešimtys mažėja.",
│ -      "why": "92 − 30 = 62, nes 62 yra tarp 60 ir 70.",
│ +      "hint": "Trys dešimtukai yra trys šuoliai po 10. Kiekvienu šuoliu eik į kairę.",
│ +      "why": "92 − 30 = 62. Tiesėje 62 yra tarp 60 ir 70.",
│        "optional": true
│      }
│    ],
│ -  "reflect": "Sugalvok savo kelią skaičių tiese ir papasakok jį draugui. Nuo kurio skaičiaus pradedi ir kur atsiduri?",
│ +  "reflect": "Sugalvok savo kelią skaičių tiese. Papasakok jį draugui. Nuo kurio skaičiaus pradedi ir kur atsiduri?",
│    "teacher": {
│      "goal": "Skaičių tiesės kaip modelio naudojimas sudėčiai ir atimčiai iki 100: vieta, kryptis ir dešimtukų žingsniai.",
│      "prompt": "Kodėl sudėdami einame į dešinę, o dešimtukai tiesėje stovi tolygiai?",
Google AI Studio rate-limited every one of 3 attempts — its usage limit resets in ~20h. Send /retry after that, or switch models with /model. To avoid this in future, add a backup provider with `hermes fallback add`.

Provider said: Gemini HTTP 429 (too_many_requests): Rate limit exceeded for model gemini-4-hydrogen (limit: 20 requests per day on Free Tier). Please retry in 19h55m55s or upgrade your tier at https://ai.dev/rate-limit.

Your Google API key is on the free tier (a few hundred requests/day for Gemini Flash models). Hermes typically makes 3-10 API calls per user turn, so the free tier is exhausted in a handful of messages and cannot sustain an agent session. Enable billing on your Google Cloud project and regenerate the key in a billing-enabled project: https://aistudio.google.com/apikey

Limit resets at 10:00 (in 19h 56m).

## klaidos

```
session_id: local-b50cde353c315fd374325495c96797478da2351418761ee97ac9d06eb9efa1a9
```
