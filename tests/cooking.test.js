import test from "node:test";
import assert from "node:assert/strict";
import {
  deliverCookedSteak,
  getBurnSecondsRemaining,
  getCookingPhase,
  getCookingSecondsRemaining,
  pickUpCookedSteak,
  placeOnStove,
  takeRawSteak
} from "../src/mechanics/cooking.js";
import { level07 } from "../src/levels/level-07.js";

test("the fridge gives raw steak only to an empty player", () => {
  assert.deepEqual(takeRawSteak(null), { interacted: true, inventory: "raw" });
  assert.deepEqual(takeRawSteak("raw"), { interacted: false, inventory: "raw" });
});

test("raw steak starts the stove cooking and leaves the inventory empty", () => {
  assert.deepEqual(
    placeOnStove("raw", "idle"),
    { interacted: true, inventory: null, stoveState: "cooking" }
  );
  assert.deepEqual(
    placeOnStove(null, "idle"),
    { interacted: false, inventory: null, stoveState: "idle" }
  );
});

test("only a ready stove gives cooked steak to an empty player", () => {
  assert.deepEqual(
    pickUpCookedSteak(null, "cooked"),
    { interacted: true, inventory: "cooked", stoveState: "idle" }
  );
  assert.deepEqual(
    pickUpCookedSteak("raw", "cooked"),
    { interacted: false, inventory: "raw", stoveState: "cooked" }
  );
});

test("the eater accepts cooked steak once", () => {
  assert.deepEqual(deliverCookedSteak("cooked", false), {
    delivered: true,
    inventory: null
  });
  assert.deepEqual(deliverCookedSteak("raw", false), {
    delivered: false,
    inventory: "raw"
  });
  assert.deepEqual(deliverCookedSteak("cooked", true), {
    delivered: true,
    inventory: "cooked"
  });
});

test("cooking countdown reaches zero after ten seconds", () => {
  assert.equal(getCookingSecondsRemaining(1000, 1000), 10);
  assert.equal(getCookingSecondsRemaining(1000, 6000), 5);
  assert.equal(getCookingSecondsRemaining(1000, 11000), 0);
  assert.equal(getCookingSecondsRemaining(null, 11000), 0);
});

test("Level 07 exposes fridge, stove and eater locations", () => {
  assert.equal(level07.width, 7);
  assert.equal(level07.height, 7);
  assert.ok(level07.fridge);
  assert.ok(level07.stove);
  assert.ok(level07.eater);
});

test("the steak becomes cooked after ten seconds and burned after fifteen", () => {
  assert.equal(getCookingPhase(1000, 10999), "cooking");
  assert.equal(getCookingPhase(1000, 11000), "cooked");
  assert.equal(getCookingPhase(1000, 15999), "cooked");
  assert.equal(getCookingPhase(1000, 16000), "burned");
});

test("the ready window countdown reaches the burn limit", () => {
  assert.equal(getBurnSecondsRemaining(1000, 1000), 10);
  assert.equal(getBurnSecondsRemaining(1000, 11000), 5);
  assert.equal(getBurnSecondsRemaining(1000, 16000), 0);
});

test("the stove timer is inactive after the cooked steak is picked up", () => {
  const result = pickUpCookedSteak(null, "cooked");
  assert.equal(result.stoveState, "idle");
  assert.equal(getCookingPhase(null, 16000), "idle");
  assert.equal(getBurnSecondsRemaining(null, 16000), 0);
});
