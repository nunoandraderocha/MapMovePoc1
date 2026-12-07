import test from "node:test";
import assert from "node:assert/strict";
import { isOnCell, shouldDoorBeOpen } from "../src/mechanics/triggers.js";
import { level03 } from "../src/levels/level-03.js";

test("pressure plate is active only while the player occupies its cell", () => {
  assert.equal(isOnCell(level03.pressurePlate, level03.pressurePlate), true);
  assert.equal(isOnCell(level03.playerStart, level03.pressurePlate), false);
});

test("either a pressed plate or active switch opens the door", () => {
  assert.equal(
    shouldDoorBeOpen(level03.playerStart, level03.pressurePlate, false, level03.door),
    false
  );
  assert.equal(
    shouldDoorBeOpen(level03.pressurePlate, level03.pressurePlate, false, level03.door),
    true
  );
  assert.equal(
    shouldDoorBeOpen(level03.playerStart, level03.pressurePlate, true, level03.door),
    true
  );
});

test("door remains open while the player occupies its cell", () => {
  assert.equal(
    shouldDoorBeOpen(level03.door, level03.pressurePlate, false, level03.door),
    true
  );
});

test("door closes after leaving the plate when the switch is off", () => {
  assert.equal(
    shouldDoorBeOpen(level03.playerStart, level03.pressurePlate, false, level03.door),
    false
  );
});

test("switch keeps the door open after leaving the pressure plate", () => {
  assert.equal(
    shouldDoorBeOpen(level03.playerStart, level03.pressurePlate, true, level03.door),
    true
  );
});
