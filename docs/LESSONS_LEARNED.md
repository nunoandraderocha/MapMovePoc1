# Lessons Learned

## Keep game rules independent from rendering

Movement, interaction, puzzle conditions, and cooking transitions are easier to
reason about when represented as small pure functions. They can be tested with
deterministic inputs without starting Phaser or depending on animation timing.
The scene should coordinate those rules and update graphics, HUD, and events.

## Treat interactions as explicit state transitions

An object interaction should define its accepted starting states, resulting
state, and rejected cases. For example, the stove accepts raw steak only while
idle, produces cooked steak after ten seconds, and burns it if it remains for
five more seconds. Picking up the cooked steak must clear both the stove state
and its timer; otherwise a stale timer can change state after the item is gone.

## Resolve overlapping interaction targets deliberately

Two objects can both be adjacent to the player at once. Choosing whichever is
checked first can make the intended object impossible to use from that tile.
Arrange targets with clear approach tiles where possible, and define an explicit
priority when adjacency overlaps.

## Make feedback part of the mechanic

Show important state changes where players need them: the cooking countdown is
displayed on the stove, while the HUD summarizes inventory and progress.
Readable feedback helps distinguish cooking, ready-to-pick-up, burned, and
empty states. Events also provide a useful trace for debugging.

## Test boundaries, not only the happy path

For each interaction, test missing items, occupied inventory, wrong order,
repeat actions, timing boundaries, and state reset. Test the complete playable
sequence in a browser as well as the underlying rules; unit tests do not catch
scene wiring, render, or input-priority problems.

## Recheck layout as content grows

Adding levels and controls can create horizontal or vertical overflow,
especially on small screens and short landscape viewports. Validate representative
mobile and desktop sizes after UI changes, not just the original viewport.

## Keep deployment simple and verifiable

The project is static and can be deployed from the repository root with GitHub
Pages. After publishing, check both the Actions deployment result and the public
URL. The game also loads Phaser from a CDN, so the first visit requires network
access.

## Related project records

- [Test strategy](./TEST_STRATEGY.md)
- [Level verdicts](./VERDICTS.md)
- [Level 07 browser and automated results](./test-results/level-07.md)
