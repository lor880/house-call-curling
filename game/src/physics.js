// Stone motion: friction, curl from handle rotation, sweeping, collisions.
import { ICE, SHEET, STONE_RADIUS } from './config.js';

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0,
    curl: 0, spin: 0, moving: false, removed: false,
    trail: [],
  };
}

export function launchStone(stone, angle, speed, curl) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.curl = curl;
  stone.moving = true;
  stone.trail = [{ x: stone.x, y: stone.y }];
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

function applyIceForces(stone, dt, sweeping) {
  const speed = stoneSpeed(stone);
  if (speed <= 0) return;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  // Curl pulls across the direction of travel; it bites harder as the
  // stone slows, which is why draws bend late.
  const lateBite = 1 + Math.max(0, (150 - speed)) / 90;
  const curlScale = sweeping ? ICE.sweptCurlFactor : 1;
  const side = ICE.curlAccel * stone.curl * lateBite * curlScale;
  stone.vx += -uy * side * dt;
  stone.vy += ux * side * dt;
  const friction = sweeping ? ICE.sweptFriction : ICE.friction;
  const next = Math.max(0, stoneSpeed(stone) - friction * dt);
  if (next <= ICE.stopSpeed && speed < 40) {
    stone.vx = 0; stone.vy = 0; stone.moving = false;
    return;
  }
  const scale = next / stoneSpeed(stone);
  stone.vx *= scale;
  stone.vy *= scale;
}

function collidePair(a, b, onHit) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = STONE_RADIUS * 2;
  if (dist === 0 || dist >= minDist) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return;
  const impulse = rel * ICE.restitution;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  a.moving = stoneSpeed(a) > ICE.stopSpeed;
  b.moving = true;
  b.curl = a.curl * 0.35;
  if (onHit) onHit(Math.min(1, rel / 320));
}

export function stepStones(stones, dt, sweepingStone, onHit) {
  const sub = 4;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const stone of stones) {
      if (stone.removed || !stone.moving) continue;
      applyIceForces(stone, h, stone === sweepingStone);
      stone.x += stone.vx * h;
      stone.y += stone.vy * h;
      stone.spin += stone.curl * h * 1.6;
    }
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        if (!stones[i].removed && !stones[j].removed) {
          collidePair(stones[i], stones[j], onHit);
        }
      }
    }
  }
  for (const stone of stones) {
    if (stone.moving && stone.trail.length < 240) {
      const last = stone.trail[stone.trail.length - 1];
      if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 9) {
        stone.trail.push({ x: stone.x, y: stone.y });
      }
    }
  }
}

export function anyMoving(stones) {
  return stones.some((s) => !s.removed && s.moving);
}

export function outOfPlay(stone) {
  return stone.y < SHEET.top + 6 || stone.y > SHEET.bottom - 6;
}
