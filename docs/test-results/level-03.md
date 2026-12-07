# Level 03 — Triggers & Switches

## Latest verdict: NEEDS REVIEW — 2026-12-07

### Automated

- `npm test` — PASS, 17 tests.
- Trigger rules: pressure-plate occupancy, switch override, closed-door state, and door occupancy.
- Event bus: payload delivery and unsubscribe behavior.

### Manual

- Browser playtest — PASS: distant switch interaction rejected; adjacent switch toggles both ways; plate opens the door; the door stays open while occupied, closes after leaving, and blocks entry while closed. HUD/event feedback matched each state.
- Level selection and reselection across Levels 01–03 — PASS.
- Desktop browser and mobile viewport emulation (320 × 568, 390 × 844 portrait, 844 × 390 landscape) — PASS, no page overflow.
- Browser console — no errors during the checks.
- Physical mobile-device validation — pending.

### Known limitations

- Switch state resets when the level restarts.

### Decision

`NEEDS REVIEW` until the mobile layout is checked on a physical device.
