import { isBlocked } from "./collision.js";
import { moveOnGrid } from "./movement.js";

function isSameCell(first, second) {
  return first.col === second.col && first.row === second.row;
}

export function tryMoveMovableObject({
  playerPosition,
  objectPosition,
  direction,
  width,
  height,
  obstacles = [],
  objectHeld = false
}) {
  const playerDestination = moveOnGrid(playerPosition, direction, width, height);
  if (!playerDestination) return { blockedBy: "player-boundary" };
  if (isBlocked(playerDestination, obstacles)) return { blockedBy: "player-obstacle" };

  const pushingObject = isSameCell(playerDestination, objectPosition);
  if (!objectHeld && !pushingObject) {
    return {
      moved: true,
      playerPosition: playerDestination,
      objectPosition,
      objectMoved: false
    };
  }

  const objectDestination = moveOnGrid(objectPosition, direction, width, height);
  if (!objectDestination) return { blockedBy: "object-boundary" };
  if (isBlocked(objectDestination, obstacles)) return { blockedBy: "object-obstacle" };

  return {
    moved: true,
    playerPosition: playerDestination,
    objectPosition: objectDestination,
    objectMoved: true
  };
}
