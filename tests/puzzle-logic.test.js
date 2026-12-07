import test from "node:test";
import assert from "node:assert/strict";
import {
  areAllLampsOn,
  canUnlockFinalDoor,
  isPuzzleComplete,
  tryCollectKey,
  tryUnlockDoor
} from "../src/mechanics/puzzle-logic.js";
import { level05 } from "../src/levels/level-05.js";
import { level06 } from "../src/levels/level-06.js";

test("the key is collected only when the player enters its cell", () => {
  assert.deepEqual(
    tryCollectKey(level05.key, level05.key, false),
    { hasKey: true, collected: true }
  );
  assert.deepEqual(
    tryCollectKey(level05.playerStart, level05.key, false),
    { hasKey: false, collected: false }
  );
});

test("an already collected key is not collected a second time", () => {
  assert.deepEqual(
    tryCollectKey(level05.key, level05.key, true),
    { hasKey: true, collected: false }
  );
});

test("the locked door opens only when the player has the key", () => {
  assert.deepEqual(
    tryUnlockDoor(false, false),
    { hasKey: false, doorUnlocked: false, unlockedNow: false }
  );
  assert.deepEqual(
    tryUnlockDoor(true, false),
    { hasKey: false, doorUnlocked: true, unlockedNow: true }
  );
});

test("the unlocked door remains open and does not consume another key", () => {
  assert.deepEqual(
    tryUnlockDoor(true, true),
    { hasKey: true, doorUnlocked: true, unlockedNow: false }
  );
});

test("the puzzle completes only at the exit after the door is unlocked", () => {
  assert.equal(isPuzzleComplete(level05.exit, level05.exit, false), false);
  assert.equal(isPuzzleComplete(level05.playerStart, level05.exit, true), false);
  assert.equal(isPuzzleComplete(level05.exit, level05.exit, true), true);
});

test("the Level 05 wall leaves the locked door as the only crossing", () => {
  for (let col = 0; col < level05.width; col += 1) {
    const isDoorCell = col === level05.door.col;
    const isBlocked = level05.obstacles.some(
      (cell) => cell.col === col && cell.row === level05.door.row
    );
    assert.equal(isBlocked, !isDoorCell);
  }
});

test("the Level 06 first door requires all three lamps", () => {
  assert.equal(areAllLampsOn([false, true, true]), false);
  assert.equal(areAllLampsOn([true, true, true]), true);
  assert.equal(areAllLampsOn([]), false);
});

test("the Level 06 final door requires both keys", () => {
  assert.equal(canUnlockFinalDoor(false, false), false);
  assert.equal(canUnlockFinalDoor(true, false), false);
  assert.equal(canUnlockFinalDoor(false, true), false);
  assert.equal(canUnlockFinalDoor(true, true), true);
});

test("the Level 06 challenge contains all required stages", () => {
  assert.equal(level06.width, 7);
  assert.equal(level06.height, 7);
  assert.equal(level06.lamps.length, 3);
  assert.ok(level06.movableObject);
  assert.ok(level06.key1);
  assert.ok(level06.key2);
  assert.ok(level06.door1);
  assert.ok(level06.door2);
  assert.ok(level06.exit);
});
