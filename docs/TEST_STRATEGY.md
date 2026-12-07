# Test Strategy

## Automated

Use the built-in Node.js `node:test` runner (`npm test`) for deterministic game rules without booting Phaser or a browser.

| Area | Coverage |
| --- | --- |
| Grid | Valid cell bounds and isometric projection |
| Movement | Each direction, one-cell movement, edge blocking, invalid input |
| Interaction | Orthogonal adjacency, diagonal/distant rejection, toggle and unchanged state |
| Level manager | Add tests when level loading/transitions are implemented |
| Collision/puzzles | Add focused tests with the mechanics that introduce them |

Keep mechanics pure where practical so their verdicts do not depend on rendering or animation timing. Do not remove tests protecting an accepted verdict without recording why.

## Manual

For each new level, validate in a desktop browser and on a touch device or mobile emulation:

1. Confirm layout fits portrait and landscape without page scrolling.
2. Move using keyboard and each touch direction; confirm one tile per input and no movement through the edge.
3. Try interacting from a distant/diagonal tile, then from an adjacent tile.
4. Toggle the lamp on and off and confirm its light/state is visually clear.
5. Check browser console for runtime errors.

Record manual checks separately from automated test results. Never report manual validation as passed unless it was actually performed.

## Verdict policy

Each level has a result in `docs/test-results/`. Summarize the latest state in `docs/VERDICTS.md`. Use `PASS` only when all required automated tests pass and manual checks are complete; use `NEEDS REVIEW` when manual checks remain; use `FAIL` when an expected behavior or test fails. Preserve prior results when retesting.
