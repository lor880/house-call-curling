// The yellow skip: draws when the house is open, hits when red is counting.
import { HACK, HOUSE } from './config.js';
import { distanceToButton, inHouse } from './rules.js';

function aimAt(from, target, curl) {
  // Aim off by the expected curl drift so the stone bends onto the target.
  const drift = curl * 34;
  const angle = Math.atan2(target.y - drift - from.y, target.x - from.x);
  const dist = Math.hypot(target.x - from.x, target.y - from.y);
  return { angle, dist };
}

export function planCpuShot(stones, rng = Math.random) {
  const redCounting = stones
    .filter((s) => s.team === 'red' && inHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const yellowBest = stones
    .filter((s) => s.team === 'yellow' && inHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  const curl = rng() < 0.5 ? -1 : 1;

  if (redCounting.length > 0 && (!yellowBest || distanceToButton(redCounting[0]) < distanceToButton(yellowBest))) {
    // Takeout weight: firm through the red stone, slight overthrow.
    const target = redCounting[0];
    const { angle } = aimAt(HACK, target, curl);
    return {
      kind: 'takeout', angle, curl,
      speed: 470 + rng() * 45,
      sweepUntil: 0.25,
      call: 'Yellow calls the takeout…',
    };
  }
  if (redCounting.length > 0 && yellowBest) {
    // Guard the counting yellow stone, short of the house.
    const target = { x: HOUSE.x - 235, y: HOUSE.y + (rng() - 0.5) * 70 };
    const { angle } = aimAt(HACK, target, curl);
    return {
      kind: 'guard', angle, curl,
      speed: 352 + rng() * 22,
      sweepUntil: 0.55,
      call: 'Yellow lays a guard…',
    };
  }
  // Draw to the button with a human amount of error.
  const target = {
    x: HOUSE.x + (rng() - 0.5) * 56,
    y: HOUSE.y + (rng() - 0.5) * 64,
  };
  const { angle } = aimAt(HACK, target, curl);
  return {
    kind: 'draw', angle, curl,
    speed: 392 + rng() * 26,
    sweepUntil: 0.7,
    call: 'Yellow draws to the house…',
  };
}
