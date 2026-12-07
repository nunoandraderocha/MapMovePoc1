export const level01 = {
  id: "level-01",
  title: "Movement & Interaction",
  width: 3,
  height: 3,
  playerStart: { col: 1, row: 2 },
  lamp: { col: 1, row: 1 }
};

export function isLampCell(position) {
  return position.col === level01.lamp.col && position.row === level01.lamp.row;
}
