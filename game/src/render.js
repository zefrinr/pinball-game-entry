// render.js — everything the player sees, drawn on one canvas: the neon table,
// the ball and its trail, the lit targets and lanes, the HUD, the plunger gauge
// and the title / game-over screens. It reads game state and draws it; it
// never changes state.

import { COLORS, TABLE } from './config.js';
import { BUMPERS, TARGETS, ROLLOVERS, SLINGSHOTS, WALLS, RAIL, ORBIT_SENSOR, STARS } from './table.js';
import { flipperTip } from './flippers.js';

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function noGlow(ctx) {
  ctx.shadowBlur = 0;
}

function drawBackground(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, TABLE.height);
  grad.addColorStop(0, '#0d0722');
  grad.addColorStop(0.5, COLORS.background);
  grad.addColorStop(1, '#12081f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);
  for (const star of STARS) {
    const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time / 900 + star.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe9ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayfield(ctx) {
  // The table's body: a dark panel with a neon rim.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(24, 300);
  ctx.arc(240, 300, 216, Math.PI, Math.PI * 2);
  ctx.lineTo(456, 700);
  ctx.lineTo(312, 760);
  ctx.lineTo(312, 800);
  ctx.lineTo(168, 800);
  ctx.lineTo(168, 760);
  ctx.lineTo(24, 700);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 80, 0, 840);
  grad.addColorStop(0, '#1c0f3d');
  grad.addColorStop(1, COLORS.playfield);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

function drawWalls(ctx) {
  ctx.save();
  ctx.lineCap = 'round';
  // The orbit rail glows magenta; everything else glows cyan.
  ctx.strokeStyle = COLORS.rail;
  glow(ctx, COLORS.rail, 14);
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const w of RAIL) {
    ctx.moveTo(w.ax, w.ay);
    ctx.lineTo(w.bx, w.by);
  }
  ctx.stroke();
  ctx.strokeStyle = COLORS.wall;
  glow(ctx, COLORS.wall, 10);
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const w of WALLS) {
    ctx.moveTo(w.ax, w.ay);
    ctx.lineTo(w.bx, w.by);
  }
  ctx.stroke();
  noGlow(ctx);
  ctx.restore();
}

function drawBumpers(ctx) {
  for (const b of BUMPERS) {
    const lit = b.flash > 0;
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(b.x - 6, b.y - 8, 2, b.x, b.y, b.r);
    if (lit) {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, COLORS.bumperLit);
      grad.addColorStop(1, '#c98f00');
      glow(ctx, COLORS.bumper, 22);
    } else {
      grad.addColorStop(0, '#ffe98a');
      grad.addColorStop(0.5, COLORS.bumper);
      grad.addColorStop(1, '#8a6d00');
      glow(ctx, COLORS.bumper, 8);
    }
    ctx.fillStyle = grad;
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 2;
    ctx.stroke();
    // The cap ring.
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ffffff' : '#7a5c00';
    ctx.fill();
    ctx.restore();
  }
}

function drawTargets(ctx) {
  for (const t of TARGETS) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    const lit = t.lit || t.flash > 0;
    ctx.fillStyle = lit ? COLORS.targetLit : COLORS.targetDim;
    if (lit) glow(ctx, COLORS.targetLit, 16);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = lit ? '#fff3b0' : '#8a7420';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  // Label the bank so the rule reads at a glance.
  ctx.save();
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TARGETS', 54, 565);
  ctx.restore();
}

function drawRollovers(ctx) {
  for (const r of ROLLOVERS) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.fillStyle = r.lit ? COLORS.rolloverLit : COLORS.rolloverDim;
    if (r.lit) glow(ctx, COLORS.rolloverLit, 14);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = r.lit ? '#c9ffe0' : '#2c6b42';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = r.lit ? '#062b14' : '#9fe8bb';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.letter, r.x, r.y + 0.5);
    ctx.restore();
  }
}

function drawSlingshots(ctx) {
  const shapes = [
    { points: [[66, 600], [150, 688], [66, 688]], sling: SLINGSHOTS[0] },
    { points: [[414, 600], [330, 688], [414, 688]], sling: SLINGSHOTS[1] },
  ];
  for (const { points, sling } of shapes) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    ctx.lineTo(points[1][0], points[1][1]);
    ctx.lineTo(points[2][0], points[2][1]);
    ctx.closePath();
    const lit = sling.flash > 0;
    ctx.fillStyle = lit ? '#ff8fb0' : '#4a1030';
    if (lit) glow(ctx, COLORS.sling, 18);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = COLORS.sling;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawOrbitSensor(ctx, time) {
  ctx.save();
  ctx.globalAlpha = 0.5 + 0.3 * Math.sin(time / 300);
  ctx.beginPath();
  ctx.arc(ORBIT_SENSOR.x, ORBIT_SENSOR.y, 8, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.rail;
  glow(ctx, COLORS.rail, 12);
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
}

function drawFlipper(ctx, f) {
  const tip = flipperTip(f);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.flipper;
  glow(ctx, COLORS.flipper, 12);
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(f.px, f.py);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = COLORS.flipperEdge;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(f.px, f.py);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  noGlow(ctx);
  ctx.beginPath();
  ctx.arc(f.px, f.py, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#3a2400';
  ctx.fill();
  ctx.strokeStyle = COLORS.flipperEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawBall(ctx, ball) {
  ctx.save();
  // Trail: the last positions, fading — the ball's speed reads at a glance.
  if (ball.trail) {
    for (let i = 0; i < ball.trail.length; i++) {
      const p = ball.trail[i];
      const a = (i / ball.trail.length) * 0.25;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, ball.r * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
      ctx.fillStyle = COLORS.ballGlow;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const grad = ctx.createRadialGradient(ball.x - 3, ball.y - 4, 1, ball.x, ball.y, ball.r + 2);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.6, '#cfeeff');
  grad.addColorStop(1, '#5aa8d8');
  glow(ctx, COLORS.ballGlow, 16);
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
}

function drawPlungerGauge(ctx, g) {
  if (!g.ballInLane) return;
  const x = 458;
  const top = 320;
  const bottom = 690;
  const h = bottom - top;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, top, 9, h);
  // The skill band: the launch power that threads the orbit for the skill shot.
  const bandTop = top + h * (1 - 0.97);
  const bandH = h * (0.97 - 0.88);
  ctx.fillStyle = 'rgba(77,255,136,0.55)';
  ctx.fillRect(x, bandTop, 9, bandH);
  const p = g.plungerPower;
  if (p > 0) {
    const grad = ctx.createLinearGradient(0, bottom, 0, top);
    grad.addColorStop(0, '#37e6ff');
    grad.addColorStop(1, '#ff2fd6');
    ctx.fillStyle = grad;
    ctx.fillRect(x, bottom - h * p, 9, h * p);
  }
  ctx.strokeStyle = '#8fa8c8';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, top, 9, h);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POWER', x + 4, top - 6);
  ctx.restore();
}

function drawHud(ctx, g) {
  const s = g.scoring;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Score, big and centred over the top arch where nothing else lives.
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 34px ui-monospace, monospace';
  glow(ctx, COLORS.wall, 10);
  ctx.fillText(String(s.score).padStart(6, '0'), 240, 44);
  noGlow(ctx);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText(`HI ${String(s.highScore).padStart(6, '0')}`, 240, 62);
  // Balls left, bottom left; multiplier, bottom right — the drain strip.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('BALLS', 26, 826);
  for (let i = 0; i < Math.max(0, g.ballsLeft); i++) {
    ctx.beginPath();
    ctx.arc(86 + i * 20, 821, 6, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.ballGlow;
    ctx.fill();
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = s.multiplier > 1 ? COLORS.rolloverLit : COLORS.textDim;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`x${s.multiplier}`, 454, 826);
  if (s.combo >= 3) {
    ctx.fillStyle = COLORS.bumper;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`COMBO x${s.combo}`, 454, 800);
  }
  ctx.restore();
}

function drawMessage(ctx, g, time) {
  const m = g.scoring.lastAward;
  if (!m) return;
  const age = time - m.at;
  if (age > 1800) return;
  const alpha = age < 1400 ? 1 : 1 - (age - 1400) / 400;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = '700 26px system-ui, sans-serif';
  glow(ctx, COLORS.bumper, 16);
  ctx.fillStyle = '#fff3b0';
  ctx.fillText(m.text, 240, 420);
  noGlow(ctx);
  ctx.restore();
}

function drawHint(ctx, g) {
  if (g.state !== 'playing' || !g.ballInLane) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(g.plungerCharging ? 'RELEASE TO LAUNCH — green band is the skill shot' : 'HOLD SPACE / DOWN (or press the lane) TO CHARGE', 240, 640);
  ctx.restore();
}

function overlay(ctx, title, lines, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 2, 18, 0.82)';
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '700 52px system-ui, sans-serif';
  glow(ctx, accent, 24);
  ctx.fillText(title, 240, 300);
  noGlow(ctx);
  ctx.fillStyle = COLORS.text;
  ctx.font = '400 16px system-ui, sans-serif';
  let y = 350;
  for (const line of lines) {
    ctx.fillText(line, 240, y);
    y += 30;
  }
  ctx.restore();
}

export function drawGame(ctx, g, time) {
  ctx.clearRect(0, 0, TABLE.width, TABLE.height);
  drawBackground(ctx, time);
  drawPlayfield(ctx);
  drawWalls(ctx);
  drawOrbitSensor(ctx, time);
  drawBumpers(ctx);
  drawTargets(ctx);
  drawRollovers(ctx);
  drawSlingshots(ctx);
  drawFlipper(ctx, g.flippers.left);
  drawFlipper(ctx, g.flippers.right);
  for (const ball of g.balls) drawBall(ctx, ball);
  drawPlungerGauge(ctx, g);
  drawHud(ctx, g);
  drawMessage(ctx, g, time);
  drawHint(ctx, g);

  if (g.state === 'title') {
    overlay(ctx, 'NEON NOVA', [
      'PINBALL',
      '',
      `HIGH SCORE  ${String(g.scoring.highScore).padStart(6, '0')}`,
      '',
      'Z / Left Shift — left flipper',
      '/ / Right Shift — right flipper',
      'Hold SPACE to charge the plunger, release to launch',
      'Light N-O-V-A for a multiplier',
      'Light all targets for MULTIBALL',
      'M — mute',
      '',
      'PRESS ENTER OR CLICK TO START',
    ], COLORS.accent);
  } else if (g.state === 'gameover') {
    const lines = [
      `FINAL SCORE  ${String(g.scoring.score).padStart(6, '0')}`,
    ];
    if (g.newHighScore) lines.push('★ NEW HIGH SCORE ★');
    lines.push(`HIGH SCORE  ${String(g.scoring.highScore).padStart(6, '0')}`);
    lines.push('', 'PRESS ENTER OR CLICK TO PLAY AGAIN');
    overlay(ctx, 'GAME OVER', lines, COLORS.danger);
  }
}
