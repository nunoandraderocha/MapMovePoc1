import test from "node:test";
import assert from "node:assert/strict";
import { isBlocked } from "../src/mechanics/collision.js";
import { level02 } from "../src/levels/level-02.js";

test("collision blocks occupied cells but leaves neighboring cells walkable", () => {
  assert.equal(isBlocked({ col: 0, row: 3 }, level02.obstacles), true);
  assert.equal(isBlocked({ col: 1, row: 3 }, level02.obstacles), false);
});

test("the Level 02 start cell is clear and all obstacles are inside its grid", () => {
  assert.equal(isBlocked(level02.playerStart, level02.obstacles), false);
  assert.equal(
    level02.obstacles.every(
      ({ col, row }) => col >= 0 && row >= 0 && col < level02.width && row < level02.height
    ),
    true
  );
});
