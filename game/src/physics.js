// physics.js — the ball and its collisions. One job: move circles, bounce them
// off line segments and circles, nothing else. The table owns the geometry;
// flippers own their own moving-segment collision (see flippers.js).

// A ball is { x, y, vx, vy, r }.
export function makeBall(x, y) {
  return { x, y, vx: 0, vy: 0, r: 9, alive: true };
}

export function stepBall(ball, dt, gravity) {
  ball.vy += gravity * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
}

// Circle vs line segment. Pushes the ball out and reflects the velocity component
// along the segment normal. Returns true when a collision happened.
// `kick` adds extra speed along the normal (bumpers and slingshots use it).
export function collideSegment(ball, ax, ay, bx, by, restitution, kick = 0) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  let t = 0;
  if (lenSq > 0) {
    t = ((ball.x - ax) * abx + (ball.y - ay) * aby) / lenSq;
    t = Math.max(0, Math.min(1, t));
  }
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  let dx = ball.x - cx;
  let dy = ball.y - cy;
  let dist = Math.hypot(dx, dy);
  if (dist >= ball.r) return false;
  if (dist < 0.0001) {
    // Dead-centre hit: push along the segment normal.
    dx = -aby;
    dy = abx;
    dist = Math.hypot(dx, dy);
    if (dist < 0.0001) { dx = 0; dy = -1; dist = 1; }
  }
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = cx + nx * ball.r;
  ball.y = cy + ny * ball.r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0 || kick > 0) {
    const bounce = -vn * (1 + restitution);
    ball.vx += nx * (bounce + kick);
    ball.vy += ny * (bounce + kick);
  }
  return true;
}

// Circle vs circle (bumpers, standup targets). Same idea, normal is centre to centre.
export function collideCircle(ball, cx, cy, cr, restitution, kick = 0) {
  let dx = ball.x - cx;
  let dy = ball.y - cy;
  let dist = Math.hypot(dx, dy);
  const minDist = ball.r + cr;
  if (dist >= minDist) return false;
  if (dist < 0.0001) { dx = 0; dy = -1; dist = 1; }
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = cx + nx * minDist;
  ball.y = cy + ny * minDist;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0 || kick > 0) {
    const bounce = -vn * (1 + restitution);
    ball.vx += nx * (bounce + kick);
    ball.vy += ny * (bounce + kick);
  }
  return true;
}

// A point is inside a circle (sensors: rollovers, orbit, skill shot).
export function insideCircle(x, y, cx, cy, cr) {
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy < cr * cr;
}

export function clampSpeed(ball, maxSpeed) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > maxSpeed) {
    ball.vx = (ball.vx / speed) * maxSpeed;
    ball.vy = (ball.vy / speed) * maxSpeed;
  }
}
