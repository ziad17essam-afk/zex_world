// Animate from actual movement, not input, so walking stops at obstacles and while paused.
export function createWalkCycle() {
  let phase = 0;
  let amount = 0;
  return (distance, dt) => {
    const moving = distance > 0.0001 && dt > 0;
    const speed = moving ? Math.min(distance / dt, 5) : 0;
    if (moving) phase += distance * 2.7;
    amount += ((speed / 5) - amount) * (1 - Math.exp(-12 * dt));
    return {
      swing: Math.sin(phase) * 0.65 * amount,
      bob: Math.abs(Math.sin(phase)) * 0.055 * amount,
    };
  };
}

// The visitor's straight, hip-pivoted legs swing in arcs. Compensate for that
// arc so the lowest shoe stays near the ground instead of hovering each step.
export function groundedWalkOffset(swing) {
  const angle = Math.abs(swing);
  return 1.05 * (1 - Math.cos(angle)) - .24 * Math.sin(angle);
}
