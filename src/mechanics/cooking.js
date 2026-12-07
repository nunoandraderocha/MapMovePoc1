export function takeRawSteak(inventory) {
  if (inventory !== null) {
    return { interacted: false, inventory };
  }
  return { interacted: true, inventory: "raw" };
}

export function placeOnStove(inventory, stoveState) {
  if (inventory !== "raw") {
    return { interacted: false, inventory, stoveState };
  }
  if (stoveState !== "idle") {
    return { interacted: false, inventory, stoveState };
  }
  return { interacted: true, inventory: null, stoveState: "cooking" };
}

export function pickUpCookedSteak(inventory, stoveState) {
  if (inventory !== null) {
    return { interacted: false, inventory, stoveState };
  }
  if (stoveState !== "cooked") {
    return { interacted: false, inventory, stoveState };
  }
  return { interacted: true, inventory: "cooked", stoveState: "idle" };
}

export function deliverCookedSteak(inventory, delivered) {
  if (inventory !== "cooked" || delivered) {
    return { delivered, inventory };
  }
  return { delivered: true, inventory: null };
}

export function getCookingSecondsRemaining(startedAt, now, durationMs = 10000) {
  if (startedAt === null) return 0;
  return Math.max(0, Math.ceil((durationMs - (now - startedAt)) / 1000));
}

export function getCookingPhase(startedAt, now, cookedAtMs = 10000, burntAtMs = 15000) {
  if (startedAt === null) return "idle";
  const elapsed = now - startedAt;
  if (elapsed >= burntAtMs) return "burned";
  if (elapsed >= cookedAtMs) return "cooked";
  return "cooking";
}

export function getBurnSecondsRemaining(startedAt, now, cookedAtMs = 10000, burntAtMs = 15000) {
  if (startedAt === null) return 0;
  const elapsed = now - startedAt;
  if (elapsed < cookedAtMs) {
    return Math.max(0, Math.ceil((cookedAtMs - elapsed) / 1000));
  }
  return Math.max(0, Math.ceil((burntAtMs - elapsed) / 1000));
}
