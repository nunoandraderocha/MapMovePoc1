import test from "node:test";
import assert from "node:assert/strict";
import { areAdjacent, tryToggleAdjacent } from "../src/mechanics/interaction.js";

test("only orthogonally adjacent cells count as adjacent", () => {
  assert.equal(areAdjacent({ col: 1, row: 2 }, { col: 1, row: 1 }), true);
  assert.equal(areAdjacent({ col: 1, row: 2 }, { col: 2, row: 1 }), false);
  assert.equal(areAdjacent({ col: 0, row: 0 }, { col: 2, row: 0 }), false);
});

test("an adjacent interaction toggles the target; a distant one preserves it", () => {
  assert.deepEqual(
    tryToggleAdjacent({ col: 1, row: 2 }, { col: 1, row: 1 }, false),
    { interacted: true, isOn: true }
  );
  assert.deepEqual(
    tryToggleAdjacent({ col: 0, row: 0 }, { col: 1, row: 1 }, true),
    { interacted: false, isOn: true }
  );
});
