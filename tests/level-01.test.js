import test from "node:test";
import assert from "node:assert/strict";
import { isLampCell, level01 } from "../src/levels/level-01.js";

test("the lamp occupies one grid cell which the player cannot enter", () => {
  assert.equal(isLampCell(level01.lamp), true);
  assert.equal(isLampCell({ col: 0, row: 0 }), false);
});
