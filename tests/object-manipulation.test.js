import test from "node:test";
import assert from "node:assert/strict";
import { tryMoveMovableObject } from "../src/mechanics/object-manipulation.js";

const start = { col: 1, row: 2 };
const crate = { col: 2, row: 2 };

test("walking into an unheld crate pushes it one cell", () => {
  const result = tryMoveMovableObject({
    playerPosition: start,
    objectPosition: crate,
    direction: "right",
    width: 5,
    height: 5
  });

  assert.deepEqual(result, {
    moved: true,
    playerPosition: { col: 2, row: 2 },
    objectPosition: { col: 3, row: 2 },
    objectMoved: true
  });
});

test("an adjacent held crate follows when the player pulls away", () => {
  const result = tryMoveMovableObject({
    playerPosition: start,
    objectPosition: crate,
    direction: "left",
    width: 5,
    height: 5,
    objectHeld: true
  });

  assert.deepEqual(result, {
    moved: true,
    playerPosition: { col: 0, row: 2 },
    objectPosition: { col: 1, row: 2 },
    objectMoved: true
  });
});

test("a held crate stays ahead when the player pushes it", () => {
  const result = tryMoveMovableObject({
    playerPosition: start,
    objectPosition: crate,
    direction: "right",
    width: 5,
    height: 5,
    objectHeld: true
  });

  assert.deepEqual(result, {
    moved: true,
    playerPosition: { col: 2, row: 2 },
    objectPosition: { col: 3, row: 2 },
    objectMoved: true
  });
});

test("the crate cannot be pushed beyond the grid", () => {
  const result = tryMoveMovableObject({
    playerPosition: { col: 3, row: 2 },
    objectPosition: { col: 4, row: 2 },
    direction: "right",
    width: 5,
    height: 5
  });

  assert.deepEqual(result, { blockedBy: "object-boundary" });
});

test("a static obstacle blocks a push without moving the player or crate", () => {
  const result = tryMoveMovableObject({
    playerPosition: start,
    objectPosition: crate,
    direction: "right",
    width: 5,
    height: 5,
    obstacles: [{ col: 3, row: 2 }]
  });

  assert.deepEqual(result, { blockedBy: "object-obstacle" });
});

test("a held crate cannot be pulled through a static obstacle", () => {
  const result = tryMoveMovableObject({
    playerPosition: start,
    objectPosition: crate,
    direction: "up",
    width: 5,
    height: 5,
    obstacles: [{ col: 2, row: 1 }],
    objectHeld: true
  });

  assert.deepEqual(result, { blockedBy: "object-obstacle" });
});

test("an unheld crate stays in place when the player moves away", () => {
  const result = tryMoveMovableObject({
    playerPosition: start,
    objectPosition: crate,
    direction: "left",
    width: 5,
    height: 5
  });

  assert.deepEqual(result, {
    moved: true,
    playerPosition: { col: 0, row: 2 },
    objectPosition: crate,
    objectMoved: false
  });
});
