# kalbu-redaktorius — 2026-12-11T1425

- paleidimas: #833 (queue)
- trukmė: 1211s
- modelio išėjimas: 1 (pirminis statusas: failed)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:education41-gemini

## Ataskaita

Google AI Studio rate-limited every one of 3 attempts — its usage limit resets in ~20h. Send /retry after that, or switch models with /model. To avoid this in future, add a backup provider with `hermes fallback add`.

Provider said: Gemini HTTP 429 (too_many_requests): Rate limit exceeded for model gemini-4-hydrogen (limit: 20 requests per day on Free Tier). Please retry in 19h14m48s or upgrade your tier at https://ai.dev/rate-limit.

Your Google API key is on the free tier (a few hundred requests/day for Gemini Flash models). Hermes typically makes 3-10 API calls per user turn, so the free tier is exhausted in a handful of messages and cannot sustain an agent session. Enable billing on your Google Cloud project and regenerate the key in a billing-enabled project: https://aistudio.google.com/apikey

Limit resets at 09:59 (in 19h 15m).

## klaidos

```
session_id: local-0356d26cf005a8e45abc599cb370aab2751ed465a96aa5ae370b3be2035b5ed3
```
