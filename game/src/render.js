// All drawing: pebbled ice, house rings, stones, brush trail, HUD, aim.
import {
  BACK_LINE_X, HACK, HOG_LINE_X, HOUSE, HUD_HEIGHT, RINGS,
  SHEET, STONE_RADIUS, TEAMS, TOTAL_ENDS, VIEW,
} from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#123a56');
  grad.addColorStop(1, '#0a2438');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function drawSheet(ctx, tick) {
  const { left, right, top, bottom, centerY } = SHEET;
  ctx.save();
  roundRect(ctx, left - 14, top - 14, right - left + 28, bottom - top + 28, 18);
  ctx.fillStyle = '#7d5a33';
  ctx.fill();
  roundRect(ctx, left, top, right - left, bottom - top, 10);
  const ice = ctx.createLinearGradient(left, top, right, bottom);
  ice.addColorStop(0, '#eaf3f9');
  ice.addColorStop(0.55, '#dcebf5');
  ice.addColorStop(1, '#eef6fb');
  ctx.fillStyle = ice;
  ctx.fill();
  ctx.clip();
  // Pebble sparkle, deterministic so the ice does not shimmer.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 420; i++) {
    const x = left + ((i * 613) % (right - left));
    const y = top + ((i * 389) % (bottom - top));
    ctx.fillRect(x, y, 2, 2);
  }
  // Centre line and side lines.
  ctx.strokeStyle = 'rgba(46,111,183,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(left, centerY); ctx.lineTo(right, centerY); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,60,95,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(left + 4, top + 26, right - left - 8, bottom - top - 52);
  // Hack.
  ctx.fillStyle = '#33424f';
  ctx.fillRect(HACK.x - 16, centerY - 26, 10, 52);
  ctx.fillRect(HACK.x + 8, centerY - 26, 10, 52);
  // Hog line and back line.
  ctx.fillStyle = 'rgba(198,58,58,0.85)';
  ctx.fillRect(HOG_LINE_X - 3, top + 26, 6, bottom - top - 52);
  ctx.fillStyle = 'rgba(20,60,95,0.8)';
  ctx.fillRect(BACK_LINE_X - 2, top + 26, 4, bottom - top - 52);
  ctx.fillStyle = 'rgba(20,60,95,0.75)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_LINE_X, top + 18);
  ctx.textAlign = 'right';
  ctx.fillText('BACK LINE', BACK_LINE_X - 8, top + 18);
  ctx.textAlign = 'center';
  drawHouse(ctx);
  ctx.restore();
}

export function drawHouse(ctx) {
  for (const ring of RINGS) {
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, ring.radius, 0, Math.PI * 2);
    ctx.fillStyle = ring.fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,95,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,60,95,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(HOUSE.x - HOUSE.radius - 26, HOUSE.y);
  ctx.lineTo(HOUSE.x + HOUSE.radius + 26, HOUSE.y);
  ctx.moveTo(HOUSE.x, HOUSE.y - HOUSE.radius - 26);
  ctx.lineTo(HOUSE.x, HOUSE.y + HOUSE.radius + 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#123a56';
  ctx.fill();
}

export function drawBrushTrail(ctx, stone, sweeping, tick) {
  if (stone.trail.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(120,180,225,0.55)';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
    for (const p of stone.trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
    for (const p of stone.trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.restore();
  }
  if (!sweeping || !stone.moving) return;
  // Two brooms working the ice just ahead of the stone.
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  for (const sideSign of [-1, 1]) {
    const sway = Math.sin(tick * 0.045 + sideSign) * 13;
    const bx = stone.x + ux * 34 - uy * (sideSign * 17 + sway * 0.3);
    const by = stone.y + uy * 34 + ux * (sideSign * 17 + sway * 0.3);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-4, -15, 8, 30);
    ctx.fillStyle = '#e8d9a0';
    for (let i = -3; i <= 3; i++) ctx.fillRect(3, i * 4 - 1, 11, 2.4);
    ctx.restore();
  }
}

export function drawStone(ctx, stone, highlighted) {
  if (stone.removed) return;
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(stone.x + 3, stone.y + 5, STONE_RADIUS, STONE_RADIUS * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(18,58,86,0.28)';
  ctx.fill();
  const body = ctx.createRadialGradient(
    stone.x - 5, stone.y - 6, 3, stone.x, stone.y, STONE_RADIUS,
  );
  body.addColorStop(0, '#aeb9c2');
  body.addColorStop(0.55, '#77828d');
  body.addColorStop(1, '#4c565f');
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = highlighted ? '#ffffff' : 'rgba(18,38,54,0.6)';
  ctx.lineWidth = highlighted ? 3 : 1.6;
  ctx.stroke();
  // Coloured handle, rotated by the stone's spin.
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.spin);
  ctx.fillStyle = team.handle;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5);
  ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawAimGuide(ctx, from, angle, curl, power) {
  ctx.save();
  ctx.strokeStyle = 'rgba(18,58,86,0.75)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 9]);
  ctx.beginPath();
  let x = from.x;
  let y = from.y;
  let vx = Math.cos(angle);
  let vy = Math.sin(angle);
  ctx.moveTo(x, y);
  const length = 260 + power * 420;
  for (let d = 0; d < length; d += 14) {
    const bend = curl * 0.00042 * (1 + d / 300);
    const nvx = vx - vy * bend * 14;
    const nvy = vy + vx * bend * 14;
    const norm = Math.hypot(nvx, nvy);
    vx = nvx / norm; vy = nvy / norm;
    x += vx * 14; y += vy * 14;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.strokeStyle = '#c63a3a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,30,48,0.92)';
  ctx.fillRect(0, 0, VIEW.width, HUD_HEIGHT);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4f8fb';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOUSE CALL', 26, HUD_HEIGHT / 2 - 8);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#9fc6e4';
  ctx.fillText('C U R L I N G', 28, HUD_HEIGHT / 2 + 18);

  const panel = (x, w) => {
    roundRect(ctx, x, 10, w, HUD_HEIGHT - 20, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();
  };
  panel(300, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc6e4';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('END', 375, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`${Math.min(state.end, TOTAL_ENDS)} / ${TOTAL_ENDS}`, 375, 50);

  const teamPanel = (x, teamId, stonesLeft) => {
    const team = TEAMS[teamId];
    panel(x, 250);
    ctx.beginPath(); ctx.arc(x + 30, HUD_HEIGHT / 2, 13, 0, Math.PI * 2);
    ctx.fillStyle = team.handle; ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(`${team.name} ${state.score[teamId]}`, x + 54, HUD_HEIGHT / 2 - 8);
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = '#9fc6e4';
    const hammerMark = state.hammer === teamId ? '  🔨 HAMMER' : '';
    ctx.fillText(`${team.label}${hammerMark}`, x + 55, HUD_HEIGHT / 2 + 17);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(x + 176 + i * 19, HUD_HEIGHT / 2 - 9, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < stonesLeft ? team.handle : 'rgba(255,255,255,0.18)';
      ctx.fill();
    }
  };
  teamPanel(478, 'red', state.stonesLeft.red);
  teamPanel(752, 'yellow', state.stonesLeft.yellow);

  panel(1030, 224);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc6e4';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(state.phase === 'aim' || state.phase === 'charge' ? 'YOUR SHOT' : 'ON THE ICE', 1142, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(state.turnLabel, 1142, 50);
  ctx.restore();
}

export function drawFooter(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,30,48,0.88)';
  ctx.fillRect(0, VIEW.height - 40, VIEW.width, 40);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dcebf5';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(state.message, 26, VIEW.height - 20);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fc6e4';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(
    `Mouse aim · Q/E curl ${state.curl > 0 ? '+' : ''}${state.curl} · Hold + release throw · SPACE sweep · M sound ${state.soundOn ? 'on' : 'off'} · R restart`,
    VIEW.width - 26, VIEW.height - 20,
  );
  ctx.restore();
}

export function drawPowerMeter(ctx, power) {
  const x = 470;
  const y = VIEW.height - 78;
  const w = 340;
  ctx.save();
  roundRect(ctx, x - 8, y - 26, w + 16, 52, 12);
  ctx.fillStyle = 'rgba(8,30,48,0.9)';
  ctx.fill();
  ctx.fillStyle = '#9fc6e4';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WEIGHT', x, y - 10);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, 14, 7); ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#57b06a');
  grad.addColorStop(0.62, '#e8b93c');
  grad.addColorStop(1, '#c63a3a');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, Math.max(14, w * power), 14, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  const label = power < 0.42 ? 'DRAW' : power < 0.68 ? 'FIRM' : 'TAKEOUT';
  ctx.fillText(label, x + w, y - 10);
  ctx.restore();
}

export function drawBanner(ctx, title, lines) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,30,48,0.72)';
  ctx.fillRect(0, HUD_HEIGHT, VIEW.width, VIEW.height - HUD_HEIGHT);
  const w = 620;
  const h = 210 + lines.length * 34;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2 + 20;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = '#f4f8fb';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#123a56';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText(title, VIEW.width / 2, y + 72);
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillStyle = '#33566e';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, y + 122 + i * 34);
  });
  ctx.restore();
}
