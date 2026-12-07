function isSameCell(first, second) {
  return first.col === second.col && first.row === second.row;
}

export function tryCollectKey(playerPosition, keyPosition, hasKey) {
  const collected = !hasKey && isSameCell(playerPosition, keyPosition);
  return { hasKey: hasKey || collected, collected };
}

export function tryUnlockDoor(hasKey, doorUnlocked) {
  if (doorUnlocked) {
    return { hasKey, doorUnlocked: true, unlockedNow: false };
  }
  if (!hasKey) {
    return { hasKey: false, doorUnlocked: false, unlockedNow: false };
  }
  return { hasKey: false, doorUnlocked: true, unlockedNow: true };
}

export function isPuzzleComplete(playerPosition, exitPosition, doorUnlocked) {
  return doorUnlocked && isSameCell(playerPosition, exitPosition);
}
