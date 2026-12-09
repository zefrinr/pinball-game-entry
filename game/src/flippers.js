// flippers.js — the two flippers. Each is a rotating segment: a pivot, a length,
// a rest angle and a raised angle. While the player holds the key the flipper
// snaps up fast; released, it falls back. Collision treats the flipper as a
// moving wall, so the ball picks up the flipper's own speed at the contact point.

const REST = (28 * Math.PI) / 180;    // tip hangs below the pivot, toward the drain
const RAISED = (-32 * Math.PI) / 180; // tip snaps up above the pivot
const SNAP_SPEED = 26;                // rad/s up — the snap the player feels
const FALL_SPEED = 14;                // rad/s back down

export function makeFlipper(px, py, side) {
  // side 'left': pivot on the left, tip reaches right and down at rest.
  // side 'right': mirrored.
  return {
    px, py, side,
    length: 62,
    angle: side === 'left' ? REST : Math.PI - REST,
    angularVelocity: 0,
    pressed: false,
  };
}

export function flipperTip(f) {
  return {
    x: f.px + f.length * Math.cos(f.angle),
    y: f.py + f.length * Math.sin(f.angle),
  };
}

function targetAngle(f) {
  if (f.side === 'left') return f.pressed ? RAISED : REST;
  return f.pressed ? Math.PI - RAISED : Math.PI - REST;
}

export function updateFlipper(f, dt) {
  const target = targetAngle(f);
  const speed = f.pressed ? SNAP_SPEED : FALL_SPEED;
  const diff = target - f.angle;
  const step = Math.max(-speed * dt, Math.min(speed * dt, diff));
  f.angularVelocity = step / dt;
  f.angle += step;
  if (f.angle === target) f.angularVelocity = 0;
}

// Ball vs the flipper's segment. The segment moves, so the ball is tested
// against the flipper surface's velocity at the contact point.
export function collideFlipper(ball, f) {
  const tip = flipperTip(f);
  const abx = tip.x - f.px;
  const aby = tip.y - f.py;
  const lenSq = abx * abx + aby * aby;
  let t = ((ball.x - f.px) * abx + (ball.y - f.py) * aby) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = f.px + abx * t;
  const cy = f.py + aby * t;
  let dx = ball.x - cx;
  let dy = ball.y - cy;
  let dist = Math.hypot(dx, dy);
  if (dist >= ball.r) return false;
  if (dist < 0.0001) { dx = 0; dy = -1; dist = 1; }
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = cx + nx * ball.r;
  ball.y = cy + ny * ball.r;
  // Surface velocity at the contact point from the flipper's rotation.
  const rx = cx - f.px;
  const ry = cy - f.py;
  const svx = -f.angularVelocity * ry;
  const svy = f.angularVelocity * rx;
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const restitution = 0.25;
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
    // A snapping flipper adds a little extra lift so shots feel powerful.
    if (f.pressed) {
      ball.vy -= 60;
    }
  }
  return true;
}
