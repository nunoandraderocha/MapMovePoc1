export function areAdjacent(first, second) {
  return Math.abs(first.col - second.col) + Math.abs(first.row - second.row) === 1;
}

export function tryToggleAdjacent(playerPosition, targetPosition, isOn) {
  if (!areAdjacent(playerPosition, targetPosition)) {
    return { interacted: false, isOn };
  }

  return { interacted: true, isOn: !isOn };
}
