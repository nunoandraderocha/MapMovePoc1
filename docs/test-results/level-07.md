# Level 07 — Cozinha Interativa

## Latest verdict: NEEDS REVIEW — 2026-12-07

### Automated

- `npm test` — PASS, 41 tests.
- Fridge pickup, stove placement/cooking countdown, burn timing, cooked pickup, and eater delivery — PASS.

### Manual

- Browser playtest — PASS: raw steak was collected at the fridge, placed on the stove, cooked for 10 seconds, picked up, and delivered to the eater.
- Burn timer playtest — PASS: the stove showed the 10-second countdown, switched to `PRONTO 5s`, changed to `QUEIMADO` after 15 seconds, and could be cleared with `Interagir`.
- Desktop browser and mobile viewport emulation (320 × 568, 390 × 844 portrait, 844 × 390 landscape) — PASS, no overflow.
- Browser console — no errors during the checks.
- Physical mobile-device validation — pending.

### Decision

`NEEDS REVIEW` until automated and manual browser/device checks are recorded.
