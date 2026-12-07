export function isOnCell(position, cell) {
  return position.col === cell.col && position.row === cell.row;
}

export function shouldDoorBeOpen(playerPosition, pressurePlate, switchOn, door) {
  return switchOn
    || isOnCell(playerPosition, pressurePlate)
    || isOnCell(playerPosition, door);
}
