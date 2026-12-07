export function isInsideGrid(position, width, height) {
  return Number.isInteger(position.col)
    && Number.isInteger(position.row)
    && position.col >= 0
    && position.row >= 0
    && position.col < width
    && position.row < height;
}

export function gridToIsometric(position, origin, tileWidth, tileHeight) {
  return {
    x: origin.x + (position.col - position.row) * tileWidth / 2,
    y: origin.y + (position.col + position.row) * tileHeight / 2
  };
}
