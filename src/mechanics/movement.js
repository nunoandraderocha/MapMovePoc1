import { isInsideGrid } from "../core/grid.js";

const DIRECTIONS = {
  up: { col: 0, row: -1 },
  right: { col: 1, row: 0 },
  down: { col: 0, row: 1 },
  left: { col: -1, row: 0 }
};

export function moveOnGrid(position, direction, width, height) {
  const delta = DIRECTIONS[direction];
  if (!delta) {
    throw new RangeError(`Unknown movement direction: ${direction}`);
  }
  if (!isInsideGrid(position, width, height)) {
    throw new RangeError("Player position is outside the grid.");
  }

  const destination = {
    col: position.col + delta.col,
    row: position.row + delta.row
  };
  return isInsideGrid(destination, width, height) ? destination : null;
}
