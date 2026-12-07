import test from "node:test";
import assert from "node:assert/strict";
import { EventBus } from "../src/core/event-bus.js";

test("event bus delivers payloads to subscribers", () => {
  const events = new EventBus();
  const received = [];
  events.on("door:opened", (payload) => received.push(payload));

  events.emit("door:opened", { levelId: "level-03" });

  assert.deepEqual(received, [{ levelId: "level-03" }]);
});

test("event bus unsubscribe stops future delivery", () => {
  const events = new EventBus();
  let received = 0;
  const unsubscribe = events.on("switch:toggled", () => {
    received += 1;
  });

  events.emit("switch:toggled");
  unsubscribe();
  events.emit("switch:toggled");

  assert.equal(received, 1);
});
