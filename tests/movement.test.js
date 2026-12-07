import test from "node:test";
import assert from "node:assert/strict";
import { moveOnGrid } from "../src/mechanics/movement.js";

const size = { width: 3, height: 3 };

test("movement advances exactly one cell in each supported direction", () => {
  assert.deepEqual(moveOnGrid({ col: 1, row: 1 }, "up", size.width, size.height), { col: 1, row: 0 });
  assert.deepEqual(moveOnGrid({ col: 1, row: 1 }, "right", size.width, size.height), { col: 2, row: 1 });
  assert.deepEqual(moveOnGrid({ col: 1, row: 1 }, "down", size.width, size.height), { col: 1, row: 2 });
  assert.deepEqual(moveOnGrid({ col: 1, row: 1 }, "left", size.width, size.height), { col: 0, row: 1 });
});

test("movement cannot leave the grid and does not mutate the source position", () => {
  const position = { col: 0, row: 0 };
  assert.equal(moveOnGrid(position, "up", size.width, size.height), null);
  assert.equal(moveOnGrid(position, "left", size.width, size.height), null);
  assert.deepEqual(position, { col: 0, row: 0 });
});

test("unknown directions and invalid player positions are reported", () => {
  assert.throws(() => moveOnGrid({ col: 1, row: 1 }, "diagonal", 3, 3), RangeError);
  assert.throws(() => moveOnGrid({ col: 3, row: 0 }, "down", 3, 3), RangeError);
});
