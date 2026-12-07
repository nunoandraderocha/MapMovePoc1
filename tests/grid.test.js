import test from "node:test";
import assert from "node:assert/strict";
import { gridToIsometric, isInsideGrid } from "../src/core/grid.js";

test("grid coordinates project onto the isometric diamond axes", () => {
  const origin = { x: 400, y: 100 };
  assert.deepEqual(gridToIsometric({ col: 1, row: 0 }, origin, 100, 50), {
    x: 450,
    y: 125
  });
  assert.deepEqual(gridToIsometric({ col: 0, row: 1 }, origin, 100, 50), {
    x: 350,
    y: 125
  });
});

test("grid validation rejects fractional and out-of-range positions", () => {
  assert.equal(isInsideGrid({ col: 2, row: 2 }, 3, 3), true);
  assert.equal(isInsideGrid({ col: 3, row: 1 }, 3, 3), false);
  assert.equal(isInsideGrid({ col: 1.5, row: 1 }, 3, 3), false);
});
