# Test Strategy

## Automated

Use the built-in Node.js `node:test` runner (`npm test`) for deterministic game rules without booting Phaser or a browser.

| Area | Coverage |
| --- | --- |
| Grid | Valid cell bounds and isometric projection |
| Movement | Each direction, one-cell movement, edge blocking, invalid input |
| Interaction | Orthogonal adjacency, diagonal/distant rejection, toggle and unchanged state |
| Collision | Occupied cells block entry; clear neighboring cells remain walkable |
| Level selection | Verify selected config loads and existing levels can be reselected |
| Triggers/switches | Plate occupancy, switch state, door open/close rule, event delivery and unsubscribe |
| Object manipulation | Push, pull, grab/release state, boundaries, and blocked object movement |
| Puzzle logic | Key pickup and use, locked/unlocked door, wall crossing, and completion conditions |
| Object interactions | Fridge pickup, timed stove cooking, burn timing, cooked-item pickup, and delivery |

Keep mechanics pure where practical so their verdicts do not depend on rendering or animation timing. Do not remove tests protecting an accepted verdict without recording why.

## Manual

For each new level, validate in a desktop browser and on a touch device or mobile emulation:

1. Confirm layout fits portrait and landscape without page scrolling.
2. Move using keyboard and each touch direction; confirm one tile per input and no movement through the edge.
3. Check that collision obstacles are visible and cannot be entered; clear tiles remain walkable.
4. For interactive levels, try interacting from a distant/diagonal tile, then from an adjacent tile.
5. Toggle the lamp on and off and confirm its light/state is visually clear.
6. Check browser console for runtime errors.
7. On Level 03, verify that the plate opens the door only while occupied, the adjacent switch toggles it, the closed door blocks movement, and events/status reflect state changes.
8. On Level 04, push the crate, grab it from an adjacent tile and pull it, release it, and confirm neither it nor the player can move through the map boundary.
9. On Level 05, verify the key is required to cross the wall door, remains consumed after unlocking, and the exit only completes the puzzle after unlocking.

Record manual checks separately from automated test results. Never report manual validation as passed unless it was actually performed.

## Verdict policy

Each level has a result in `docs/test-results/`. Summarize the latest state in `docs/VERDICTS.md`. Use `PASS` only when all required automated tests pass and manual checks are complete; use `NEEDS REVIEW` when manual checks remain; use `FAIL` when an expected behavior or test fails. Preserve prior results when retesting.
