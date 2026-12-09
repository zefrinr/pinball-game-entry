// main.js — the game loop and the rules. It owns the state machine
// (title → playing → game over), launches and drains balls, and calls the
// physics, scoring and render modules each frame. It holds no art and no
// physics of its own.

import { TABLE, SCORING, PLUNGE_SPEED } from './config.js';
import { BUMPERS, TARGETS, ROLLOVERS, SLINGSHOTS, WALLS, RAIL, ORBIT_SENSOR, PLUNGER, DRAIN_Y } from './table.js';
import { makeBall, stepBall, collideSegment, collideCircle, insideCircle, clampSpeed } from './physics.js';
import { makeFlipper, updateFlipper, collideFlipper } from './flippers.js';
import { createInput } from './input.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import {
  createScoring, awardBumper, awardSling, awardTarget, awardRollover, awardOrbit,
  awardSkillShot, completeRolloverSet, completeTargetBank, awardMultiball,
  payDrainBonus, resetForNewGame, tickCombo, award,
} from './scoring.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  state: 'title', // 'title' | 'playing' | 'gameover'
  balls: [],
  flippers: {
    left: makeFlipper(168, 760, 'left'),
    right: makeFlipper(312, 760, 'right'),
  },
  scoring: createScoring(),
  ballsLeft: SCORING.ballsPerGame,
  ballInLane: false,       // a ball is waiting in the plunger lane
  waitingLaunch: false,
  plungerCharging: false,
  plungerPower: 0,
  plungerDir: 1,           // the charge ping-pongs 0 → 1 → 0
  launchTime: 0,
  launchPower: 0,
  skillShotDone: false,
  ballSaveUntil: 0,
  newHighScore: false,
  time: 0,
  stuckTimers: new Map(),
};

const statusEl = document.getElementById('status');

// Every wall the ball can bounce off: the table walls plus the orbit rail.
const ALL_WALLS = [...WALLS, ...RAIL];

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

// ---- sizing: the table is 480x840 logical pixels, scaled to the window ----
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / TABLE.width, window.innerHeight / TABLE.height);
  canvas.width = Math.round(TABLE.width * scale * dpr);
  canvas.height = Math.round(TABLE.height * scale * dpr);
  canvas.style.width = `${Math.round(TABLE.width * scale)}px`;
  canvas.style.height = `${Math.round(TABLE.height * scale)}px`;
  ctx.setTransform((canvas.width / TABLE.width), 0, 0, (canvas.height / TABLE.height), 0, 0);
}
window.addEventListener('resize', resize);
resize();

// ---- input ----
const input = createInput(canvas, {
  onAction: () => {
    if (game.state === 'title' || game.state === 'gameover') startGame();
  },
  onMute: () => {
    const muted = toggleMute();
    setStatus(muted ? 'Sound off' : 'Sound on');
  },
  inPlungerLane: () => game.waitingLaunch,
});

// ---- balls ----
function placeBallInLane() {
  const ball = makeBall(PLUNGER.x, PLUNGER.y);
  ball.trail = [];
  game.balls = [ball];
  game.ballInLane = true;
  game.waitingLaunch = true;
  game.plungerPower = 0;
  game.plungerCharging = false;
}

function launchBall(power) {
  const ball = game.balls[0];
  if (!ball || !game.waitingLaunch) return;
  const speed = 500 + 1000 * power;
  ball.vy = -speed;
  ball.vx = 0;
  game.waitingLaunch = false;
  game.ballInLane = false;
  game.plungerCharging = false;
  game.plungerPower = 0;
  game.launchTime = game.time;
  game.launchPower = power;
  game.skillShotDone = false;
  game.ballSaveUntil = game.time + SCORING.ballSaveSeconds;
  sfx.launch();
}

function spawnMultiball() {
  const ball = makeBall(PLUNGER.x, PLUNGER.y);
  ball.trail = [];
  ball.vy = -1350;
  game.balls.push(ball);
  game.ballSaveUntil = game.time + SCORING.ballSaveSeconds;
  awardMultiball(game.scoring);
  sfx.multiball();
  setStatus('Multiball!');
}

function startGame() {
  resetForNewGame(game.scoring);
  game.ballsLeft = SCORING.ballsPerGame;
  game.newHighScore = false;
  for (const t of TARGETS) t.lit = false;
  for (const r of ROLLOVERS) r.lit = false;
  game.state = 'playing';
  placeBallInLane();
  sfx.start();
  setStatus('Ball 1. Hold Space to charge the plunger.');
}

function loseBall(ball) {
  game.balls = game.balls.filter((b) => b !== ball);
  if (game.balls.length > 0) return; // multiball: one ball left, keep playing
  sfx.drain();
  if (game.time < game.ballSaveUntil) {
    award(game.scoring, 0, 'BALL SAVED');
    sfx.ballSave();
    placeBallInLane();
    return;
  }
  const litTargets = TARGETS.filter((t) => t.lit).length;
  const litRollovers = ROLLOVERS.filter((r) => r.lit).length;
  payDrainBonus(game.scoring, litTargets, litRollovers);
  game.ballsLeft -= 1;
  if (game.ballsLeft > 0) {
    setStatus(`Ball ${SCORING.ballsPerGame - game.ballsLeft + 1}.`);
    placeBallInLane();
  } else {
    game.newHighScore = game.scoring.score > 0 && game.scoring.score >= game.scoring.highScore;
    game.state = 'gameover';
    game.ballInLane = false;
    game.waitingLaunch = false;
    game.scoring.lastAward = null;
    sfx.gameOver();
    setStatus(`Game over. Score ${game.scoring.score}.`);
  }
}

// ---- collisions and sensors, one physics substep ----
let lastWallTap = 0;

function physicsStep(h) {
  const s = game.scoring;

  // Flippers follow the keys.
  game.flippers.left.pressed = input.leftFlipper;
  game.flippers.right.pressed = input.rightFlipper;
  updateFlipper(game.flippers.left, h);
  updateFlipper(game.flippers.right, h);

  for (const ball of game.balls) {
    stepBall(ball, h, TABLE.gravity);
    clampSpeed(ball, TABLE.maxSpeed);

    for (const w of ALL_WALLS) {
      const before = Math.hypot(ball.vx, ball.vy);
      if (collideSegment(ball, w.ax, w.ay, w.bx, w.by, w.rest ?? TABLE.wallRestitution)) {
        if (before > 350 && game.time - lastWallTap > 0.1) {
          lastWallTap = game.time;
          sfx.wallTap();
        }
      }
    }

    for (const b of BUMPERS) {
      if (collideCircle(ball, b.x, b.y, b.r, 0.4, b.kick)) {
        if (b.flash <= 0) {
          b.flash = 0.18;
          awardBumper(s);
          sfx.bumper();
        }
      }
    }

    for (const t of TARGETS) {
      if (collideCircle(ball, t.x, t.y, t.r, 0.5, 60)) {
        if (!t.lit && t.flash <= 0) {
          t.lit = true;
          t.flash = 0.25;
          awardTarget(s);
          sfx.target();
          if (TARGETS.every((x) => x.lit)) {
            completeTargetBank(s);
            for (const x of TARGETS) x.lit = false;
            spawnMultiball();
          }
        }
      }
    }

    for (const sl of SLINGSHOTS) {
      if (sl.cooldown > 0) continue;
      if (collideSegment(ball, sl.ax, sl.ay, sl.bx, sl.by, 0.4, 260)) {
        sl.flash = 0.15;
        sl.cooldown = 0.15;
        awardSling(s);
        sfx.sling();
      }
    }

    for (const r of ROLLOVERS) {
      if (insideCircle(ball.x, ball.y, r.x, r.y, r.r)) {
        if (r.armed && !r.lit) {
          r.lit = true;
          r.armed = false;
          awardRollover(s);
          sfx.rollover(ROLLOVERS.filter((x) => x.lit).length - 1);
          if (ROLLOVERS.every((x) => x.lit)) {
            completeRolloverSet(s);
            for (const x of ROLLOVERS) x.lit = false;
          }
        }
      } else if (!insideCircle(ball.x, ball.y, r.x, r.y, r.r + 8)) {
        r.armed = true;
      }
    }

    if (insideCircle(ball.x, ball.y, ORBIT_SENSOR.x, ORBIT_SENSOR.y, ORBIT_SENSOR.r)) {
      if (!game.orbitCooldown || game.time > game.orbitCooldown) {
        game.orbitCooldown = game.time + 1.0;
        if (!game.skillShotDone && game.time - game.launchTime < 3 && game.launchPower >= 0.88 && game.launchPower <= 0.97) {
          game.skillShotDone = true;
          awardSkillShot(s);
          sfx.skillShot();
        } else {
          awardOrbit(s);
          sfx.orbit();
        }
      }
    }

    for (const f of [game.flippers.left, game.flippers.right]) {
      if (collideFlipper(ball, f)) {
        s.combo = 0; // a flipper touch ends the bumper combo
        if (f.pressed && game.time - (f.lastSfx || 0) > 0.08) {
          f.lastSfx = game.time;
          sfx.flipper();
        }
      }
    }

    // A ball that stopped dead somewhere it should not rest gets a nudge up.
    const speed = Math.hypot(ball.vx, ball.vy);
    const key = game.balls.indexOf(ball);
    if (speed < 8 && !game.waitingLaunch && ball.y < 640) {
      const t = (game.stuckTimers.get(key) || 0) + h;
      game.stuckTimers.set(key, t);
      if (t > 4) {
        ball.vy = -260;
        ball.vx = (Math.random() - 0.5) * 120;
        game.stuckTimers.set(key, 0);
      }
    } else {
      game.stuckTimers.set(key, 0);
    }
  }

  // Ball vs ball: push apart and swap the closing speed along the normal.
  for (let i = 0; i < game.balls.length; i++) {
    for (let j = i + 1; j < game.balls.length; j++) {
      const a = game.balls[i];
      const b = game.balls[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = a.r + b.r;
      if (dist > 0 && dist < min) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (min - dist) / 2;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          a.vx += vn * nx;
          a.vy += vn * ny;
          b.vx -= vn * nx;
          b.vy -= vn * ny;
        }
      }
    }
  }
}

// ---- frame update ----
function update(dt) {
  game.time += dt;
  tickCombo(game.scoring, dt);

  for (const b of BUMPERS) if (b.flash > 0) b.flash -= dt;
  for (const t of TARGETS) if (t.flash > 0) t.flash -= dt;
  for (const sl of SLINGSHOTS) {
    if (sl.flash > 0) sl.flash -= dt;
    if (sl.cooldown > 0) sl.cooldown -= dt;
  }

  if (game.state !== 'playing') return;

  // A ball that fell back down the plunger lane and came to rest there is
  // waiting to launch again: re-arm the plunger instead of soft-locking.
  if (!game.waitingLaunch && game.balls.length > 0) {
    for (const ball of game.balls) {
      const speed = Math.hypot(ball.vx, ball.vy);
      if (ball.x > 415 && ball.y > 640 && speed < 25) {
        game.ballInLane = true;
        game.waitingLaunch = true;
        game.plungerPower = 0;
        game.plungerCharging = false;
        break;
      }
    }
  }

  // Plunger: hold to charge (the power ping-pongs so the release is a skill
  // shot), release to launch.
  if (game.waitingLaunch) {
    if (input.plungerHeld) {
      if (!game.plungerCharging) game.plungerCharging = true;
      game.plungerPower += game.plungerDir * dt * 0.9;
      if (game.plungerPower >= 1) { game.plungerPower = 1; game.plungerDir = -1; }
      if (game.plungerPower <= 0) { game.plungerPower = 0; game.plungerDir = 1; }
    } else if (game.plungerCharging) {
      launchBall(Math.max(0.05, game.plungerPower));
    }
  }

  // Fixed 1/240 s substeps: at the 1700 px/s speed cap the ball moves at most
  // ~7 px a substep, so it can never tunnel through a thin wall the way a
  // 2-substep frame let a 1200 px/s ball jump the plunger floor.
  const n = Math.max(1, Math.ceil(dt * 240));
  const h = dt / n;
  for (let i = 0; i < n; i++) physicsStep(h);

  // Trails and drains, once per frame.
  for (const ball of [...game.balls]) {
    ball.trail = ball.trail || [];
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 12) ball.trail.shift();
    if (ball.y > DRAIN_Y) loseBall(ball);
  }
}

// ---- the loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  drawGame(ctx, game, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- playtest hooks: the automated playtest drives the game through these.
// They are part of the shipped game so anyone can verify it the same way.
window.__pinball = {
  game,
  start: startGame,
  launch: (power) => launchBall(power),
  setScore: (n) => { game.scoring.score = n; },
  setBallsLeft: (n) => { game.ballsLeft = n; },
  drain: () => { for (const b of [...game.balls]) loseBall(b); },
  state: () => ({
    state: game.state,
    score: game.scoring.score,
    balls: game.balls.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy) })),
    ballsLeft: game.ballsLeft,
    multiplier: game.scoring.multiplier,
    waitingLaunch: game.waitingLaunch,
  }),
};
