export function isBlocked(position, obstacles) {
  return obstacles.some(
    (obstacle) => obstacle.col === position.col && obstacle.row === position.row
  );
}
