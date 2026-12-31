// Curling rules: hog line, back line, counting stones, hammer, ends.
import { BACK_LINE_X, HOG_LINE_X, HOUSE, STONE_RADIUS } from './config.js';

export function distanceToButton(stone) {
  return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);
}

export function inHouse(stone) {
  return !stone.removed && distanceToButton(stone) <= HOUSE.radius + STONE_RADIUS;
}

// After a stone comes to rest: short of the hog line or fully past the
// back line means it leaves play. Stones it knocked out stay out too.
export function settleStones(stones, thrown) {
  const notes = [];
  for (const stone of stones) {
    if (stone.removed) continue;
    if (stone.x - STONE_RADIUS > BACK_LINE_X) {
      stone.removed = true;
      notes.push('Through the house — removed');
    } else if (stone === thrown && stone.x + STONE_RADIUS < HOG_LINE_X) {
      stone.removed = true;
      notes.push('Short of the hog line — removed');
    }
  }
  return notes;
}

// Closest stone scores; every stone nearer than the opponent's best counts.
export function scoreEnd(stones) {
  const counting = stones
    .filter(inHouse)
    .map((s) => ({ team: s.team, dist: distanceToButton(s) }))
    .sort((a, b) => a.dist - b.dist);
  if (counting.length === 0) return { team: null, points: 0, counting };
  const winner = counting[0].team;
  let points = 0;
  for (const stone of counting) {
    if (stone.team !== winner) break;
    points++;
  }
  return { team: winner, points, counting };
}

// Scoring hands the hammer over; a blank end keeps it where it is.
export function nextHammer(hammer, scoredTeam) {
  if (!scoredTeam) return hammer;
  return scoredTeam === 'red' ? 'yellow' : 'red';
}

// The team without hammer throws first, so hammer owns the last stone.
export function throwOrder(hammer, stonesPerTeam) {
  const first = hammer === 'red' ? 'yellow' : 'red';
  const order = [];
  for (let i = 0; i < stonesPerTeam * 2; i++) {
    order.push(i % 2 === 0 ? first : hammer);
  }
  return order;
}

export function matchWinner(score) {
  if (score.red === score.yellow) return null;
  return score.red > score.yellow ? 'red' : 'yellow';
}
