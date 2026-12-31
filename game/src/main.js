// HOUSE CALL match flow: 4 ends, 4 stones a side, hammer, CPU skip.
import { HACK, HOUSE, STONES_PER_TEAM, THROW, TOTAL_ENDS } from './config.js';
import { anyMoving, launchStone, makeStone, outOfPlay, stepStones } from './physics.js';
import { matchWinner, nextHammer, scoreEnd, settleStones, throwOrder } from './rules.js';
import { planCpuShot } from './ai.js';
import { attachInput } from './input.js';
import {
  playRelease, playScore, playStoneHit, playSweepTick,
  setSoundEnabled, soundEnabled,
} from './audio.js';
import {
  drawAimGuide, drawBackdrop, drawBanner, drawBrushTrail, drawFooter,
  drawHud, drawPowerMeter, drawSheet, drawStone,
} from './render.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');

const state = {
  phase: 'aim', // aim | charge | sliding | cpu-wait | end-banner | match-banner
  end: 1,
  score: { red: 0, yellow: 0 },
  hammer: 'red',
  order: [],
  throwIndex: 0,
  stones: [],
  activeStone: null,
  aimPoint: { x: HOUSE.x, y: HOUSE.y },
  curl: 1,
  power: 0,
  chargeDir: 1,
  sweeping: false,
  sweepKey: false,
  mouseDown: false,
  cpuPlan: null,
  cpuTimer: 0,
  bannerTimer: 0,
  banner: null,
  message: 'Your shot — aim with the mouse, hold to charge.',
  turnLabel: 'RED to throw',
  soundOn: true,
  tick: 0,
  frozen: false,
};

function stonesLeft() {
  const left = { red: STONES_PER_TEAM, yellow: STONES_PER_TEAM };
  for (const team of state.order.slice(0, state.throwIndex)) left[team]--;
  return left;
}

function currentTeam() {
  return state.order[state.throwIndex];
}

function startEnd() {
  state.stones = [];
  state.order = throwOrder(state.hammer, STONES_PER_TEAM);
  state.throwIndex = 0;
  beginTurn();
}

function beginTurn() {
  const team = currentTeam();
  state.activeStone = makeStone(team, HACK.x + 34, HACK.y);
  state.stones.push(state.activeStone);
  state.power = 0;
  state.sweeping = false;
  if (team === 'red') {
    state.phase = 'aim';
    state.turnLabel = 'RED to throw';
    state.message = state.hammer === 'red' && state.throwIndex === state.order.length - 1
      ? 'Last stone, hammer in hand — make it count.'
      : 'Your shot — aim with the mouse, hold to charge, release to throw.';
  } else {
    state.phase = 'cpu-wait';
    state.cpuTimer = 0.9;
    state.cpuPlan = planCpuShot(state.stones.filter((s) => s !== state.activeStone));
    state.turnLabel = 'YELLOW to throw';
    state.message = state.cpuPlan.call;
  }
}

function throwActive(angle, speed, curl) {
  launchStone(state.activeStone, angle, speed, curl);
  state.throwIndex++;
  state.phase = 'sliding';
  state.turnLabel = state.activeStone.team === 'red' ? 'RED sliding' : 'YELLOW sliding';
  state.message = state.activeStone.team === 'red'
    ? 'Sweep with SPACE or mouse to stretch it and hold the line!'
    : 'Yellow is away — watch the curl…';
  playRelease();
}

function finishThrow() {
  const notes = settleStones(state.stones, state.activeStone);
  for (const stone of state.stones) {
    if (!stone.removed && outOfPlay(stone)) stone.removed = true;
  }
  if (notes.length > 0) state.message = notes[0];
  state.sweeping = false;
  if (state.throwIndex >= state.order.length) {
    finishEnd();
  } else {
    beginTurn();
    if (notes.length > 0 && currentTeam() === 'red') {
      state.message = `${notes[0]} Your shot next.`;
    }
  }
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  if (result.team) {
    state.score[result.team] += result.points;
    playScore(result.points);
  }
  const scoredName = result.team ? result.team.toUpperCase() : null;
  state.banner = {
    title: result.team ? `${scoredName} scores ${result.points}` : 'Blank end',
    lines: [
      `End ${state.end} of ${TOTAL_ENDS} — RED ${state.score.red} · YELLOW ${state.score.yellow}`,
      result.team
        ? `Hammer passes to ${result.team === 'red' ? 'YELLOW' : 'RED'}.`
        : `No score — ${state.hammer.toUpperCase()} keeps the hammer.`,
    ],
  };
  state.hammer = nextHammer(state.hammer, result.team);
  state.phase = 'end-banner';
  state.bannerTimer = 3.2;
  state.turnLabel = 'End complete';
}

function finishMatch() {
  const winner = matchWinner(state.score);
  state.banner = {
    title: winner ? `${winner.toUpperCase()} wins the match` : 'A tied match',
    lines: [
      `Final score — RED ${state.score.red} · YELLOW ${state.score.yellow}`,
      winner === 'red' ? 'House call answered. Champion of the sheet!' : 'The CPU skip takes this one.',
      'Press R or Enter for a new match.',
    ],
  };
  state.phase = 'match-banner';
  state.turnLabel = 'Match over';
}

function restartMatch() {
  state.end = 1;
  state.score = { red: 0, yellow: 0 };
  state.hammer = 'red';
  state.banner = null;
  startEnd();
}

function update(dt) {
  state.tick++;
  if (state.frozen) return;
  if (state.phase === 'charge') {
    state.power += state.chargeDir * dt / THROW.chargeSeconds;
    if (state.power >= 1) { state.power = 1; state.chargeDir = -1; }
    if (state.power <= 0) { state.power = 0; state.chargeDir = 1; }
  }
  if (state.phase === 'cpu-wait') {
    state.cpuTimer -= dt;
    if (state.cpuTimer <= 0) {
      const plan = state.cpuPlan;
      throwActive(plan.angle, plan.speed, plan.curl);
    }
  }
  if (state.phase === 'sliding') {
    const stone = state.activeStone;
    const speed = Math.hypot(stone.vx, stone.vy);
    if (stone.team === 'red') {
      state.sweeping = (state.sweepKey || state.mouseDown) && stone.moving;
    } else if (state.cpuPlan) {
      state.sweeping = stone.moving && speed > 130 && stone.x < HOUSE.x - 60;
    }
    if (state.sweeping && state.tick % 9 === 0) playSweepTick();
    stepStones(state.stones, dt, state.sweeping ? stone : null, playStoneHit);
    if (!anyMoving(state.stones)) finishThrow();
  }
  if (state.phase === 'end-banner') {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) {
      state.banner = null;
      if (state.end >= TOTAL_ENDS) finishMatch();
      else { state.end++; startEnd(); }
    }
  }
}

function draw() {
  drawBackdrop(ctx);
  drawSheet(ctx, state.tick);
  for (const stone of state.stones) {
    if (!stone.removed) drawBrushTrail(ctx, stone, stone === state.activeStone && state.sweeping, state.tick);
  }
  if ((state.phase === 'aim' || state.phase === 'charge') && state.activeStone) {
    const angle = Math.atan2(
      state.aimPoint.y - state.activeStone.y,
      state.aimPoint.x - state.activeStone.x,
    );
    drawAimGuide(ctx, state.activeStone, angle, state.curl, state.power);
  }
  for (const stone of state.stones) {
    drawStone(ctx, stone, stone === state.activeStone && state.phase !== 'sliding');
  }
  drawHud(ctx, {
    end: state.end,
    score: state.score,
    hammer: state.hammer,
    stonesLeft: stonesLeft(),
    phase: state.phase,
    turnLabel: state.turnLabel,
  });
  if (state.phase === 'charge') drawPowerMeter(ctx, state.power);
  drawFooter(ctx, {
    message: state.message,
    curl: state.curl,
    soundOn: state.soundOn,
  });
  if (state.banner) drawBanner(ctx, state.banner.title, state.banner.lines);
}

attachInput(canvas, {
  onAim(point) { state.aimPoint = point; },
  onPress() {
    state.mouseDown = true;
    if (state.phase === 'aim') {
      state.phase = 'charge';
      state.power = 0;
      state.chargeDir = 1;
    }
  },
  onRelease() {
    state.mouseDown = false;
    if (state.phase === 'charge' && state.activeStone) {
      const angle = Math.atan2(
        state.aimPoint.y - state.activeStone.y,
        state.aimPoint.x - state.activeStone.x,
      );
      const speed = THROW.minSpeed + state.power * (THROW.maxSpeed - THROW.minSpeed);
      throwActive(angle, speed, state.curl);
    }
  },
  onCurl(delta) {
    state.curl = Math.max(-THROW.maxCurl, Math.min(THROW.maxCurl, state.curl + delta));
  },
  onSweepKey(down) { state.sweepKey = down; },
  onToggleSound() { state.soundOn = setSoundEnabled(!soundEnabled()); },
  onRestart() { if (!state.frozen) restartMatch(); },
  onConfirm() {
    if (state.phase === 'match-banner') restartMatch();
    else if (state.phase === 'end-banner') state.bannerTimer = 0;
  },
});

// Deterministic staged scenes for screenshots: ?shot=cover|aim|slide|score
// These are real renders of the game code with stones placed mid-match.
function stageShot(name) {
  state.frozen = true;
  const place = (team, x, y, spin = 0.6) => {
    const stone = makeStone(team, x, y);
    stone.spin = spin;
    state.stones.push(stone);
    return stone;
  };
  if (name === 'cover' || name === 'slide') {
    state.end = name === 'cover' ? 3 : 1;
    state.score = name === 'cover' ? { red: 3, yellow: 2 } : { red: 0, yellow: 0 };
    state.hammer = 'red';
    state.order = throwOrder('red', STONES_PER_TEAM);
    state.throwIndex = 7;
    place('yellow', HOUSE.x - 42, HOUSE.y - 66, 1.1);
    place('red', HOUSE.x + 58, HOUSE.y + 44, 2.2);
    place('yellow', HOUSE.x + 96, HOUSE.y - 30, 0.4);
    place('red', HOUSE.x - 118, HOUSE.y + 88, 1.7);
    place('yellow', HOUSE.x - 252, HOUSE.y - 38, 0.9);
    if (name === 'cover') place('red', HOUSE.x - 196, HOUSE.y + 120, 2.8);
    const sliding = place('red', 806, HOUSE.y - 58, 1.4);
    sliding.vx = 190; sliding.vy = 26; sliding.moving = true; sliding.curl = 1;
    sliding.trail = [];
    for (let i = 0; i <= 16; i++) {
      sliding.trail.push({ x: 300 + i * 31.5, y: HOUSE.y - 118 + i * 3.8 + Math.sin(i / 3) * 4 });
    }
    state.activeStone = sliding;
    state.phase = 'sliding';
    state.sweeping = true;
    state.turnLabel = 'RED sliding';
    state.message = 'Last stone of the end — sweep it home!';
  } else if (name === 'aim') {
    state.end = 2;
    state.score = { red: 2, yellow: 1 };
    state.hammer = 'yellow';
    state.order = throwOrder('yellow', STONES_PER_TEAM);
    state.throwIndex = 4;
    place('yellow', HOUSE.x - 30, HOUSE.y + 40, 0.8);
    place('red', HOUSE.x + 74, HOUSE.y - 52, 2.0);
    place('yellow', HOUSE.x - 238, HOUSE.y + 16, 1.3);
    state.activeStone = makeStone('red', HACK.x + 34, HACK.y);
    state.stones.push(state.activeStone);
    state.phase = 'charge';
    state.power = 0.58;
    state.curl = 1;
    state.aimPoint = { x: HOUSE.x - 60, y: HOUSE.y - 112 };
    state.turnLabel = 'RED to throw';
    state.message = 'Draw weight — curl it around the guard.';
  } else if (name === 'score') {
    state.end = 4;
    state.score = { red: 5, yellow: 3 };
    state.hammer = 'yellow';
    state.order = throwOrder('yellow', STONES_PER_TEAM);
    state.throwIndex = 8;
    place('red', HOUSE.x - 18, HOUSE.y - 24, 1.2);
    place('red', HOUSE.x + 46, HOUSE.y + 38, 2.4);
    place('yellow', HOUSE.x + 88, HOUSE.y - 58, 0.5);
    place('yellow', HOUSE.x - 132, HOUSE.y + 70, 1.9);
    state.activeStone = null;
    state.phase = 'end-banner';
    state.turnLabel = 'End complete';
    state.message = 'Red counts two in the house.';
    state.banner = {
      title: 'RED scores 2',
      lines: ['End 4 of 4 — RED 5 · YELLOW 3', 'Closest stone counts, and every stone inside counts too.'],
    };
  }
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) stageShot(shot);
else startEnd();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
