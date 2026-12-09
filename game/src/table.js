// table.js — the Neon Nova table's geometry: every wall segment, bumper,
// target, rollover sensor and slingshot face, plus the table's name and art.
// Physics reads these lists; render draws them. No game rules live here.

import { TABLE } from './config.js';

// Turn an arc into short straight segments (physics only knows segments).
function arcSegments(cx, cy, r, startAngle, endAngle, steps) {
  const out = [];
  for (let i = 0; i < steps; i++) {
    const a0 = startAngle + ((endAngle - startAngle) * i) / steps;
    const a1 = startAngle + ((endAngle - startAngle) * (i + 1)) / steps;
    out.push({
      ax: cx + r * Math.cos(a0), ay: cy + r * Math.sin(a0),
      bx: cx + r * Math.cos(a1), by: cy + r * Math.sin(a1),
    });
  }
  return out;
}

// Wall segments the ball bounces off. Coordinates are table pixels, y down.
// Top arc: centre (240,300), radius 216 — the outer wall over the top.
// `rest` is the wall's own restitution; the top arc is lively (0.55) so a
// launched ball keeps its speed as it curves around the orbit.
const TOP_ARC = arcSegments(240, 300, 216, Math.PI, Math.PI * 2, 28).map((s) => ({ ...s, rest: 0.55 }));

export const WALLS = [
  ...TOP_ARC,
  // Left side: straight down, then the diagonal that feeds the left flipper.
  { ax: 24, ay: 300, bx: 24, by: 700 },
  { ax: 24, ay: 700, bx: 168, by: 760 },
  // Right side: straight down, then the diagonal that feeds the right flipper.
  { ax: 456, ay: 300, bx: 456, by: 700 },
  { ax: 456, ay: 700, bx: 312, by: 760 },
  // Plunger lane divider: seals the lane so a live ball can never fall into it.
  // It ends at y=260, below the launch deflector: a ball the deflector sends
  // up-left passes over the divider's top instead of ping-ponging off its face.
  { ax: 420, ay: 260, bx: 420, by: 700 },
  // Launch deflector: the ball racing up the lane hits this steep slope and is
  // steered up-left, over the divider's top and into the orbit lane, instead
  // of bouncing straight back down. Its lower end meets the top arc.
  { ax: 420, ay: 190, bx: 447, by: 240, rest: 0.4 },
  // Plunger lane floor: the ball rests here in the divider/diagonal corner.
  { ax: 420, ay: 700, bx: 456, by: 700 },
  { ax: 456, ay: 700, bx: 456, by: 760 },
];

// The orbit rail: the glowing arch that makes the top lane a ramp loop.
// Ball shot up the right side loops around the top and drops down the left.
// Kept apart from WALLS so the renderer can draw it in its own colour.
// The rail stops at 340° (not 360°): its right end leaves the orbit lane
// open, so a ball deflected off the launch deflector enters the lane instead
// of bouncing off the rail's outer curve back down the plunger lane.
export const RAIL = arcSegments(240, 300, 168, Math.PI, (340 * Math.PI) / 180, 20).map((s) => ({ ...s, rest: 0.5 }));

// Pop bumpers: circle, kick speed, and a flash timer render reads.
export const BUMPERS = [
  { x: 170, y: 235, r: 24, kick: 420, flash: 0 },
  { x: 310, y: 235, r: 24, kick: 420, flash: 0 },
  { x: 240, y: 185, r: 24, kick: 460, flash: 0 },
];

// Standup targets on the left wall. Light all three to open multiball.
export const TARGETS = [
  { x: 54, y: 430, r: 12, lit: false, flash: 0 },
  { x: 54, y: 480, r: 12, lit: false, flash: 0 },
  { x: 54, y: 530, r: 12, lit: false, flash: 0 },
];

// Rollover lanes: N O V A. Roll through one to light its letter;
// light all four to raise the score multiplier.
export const ROLLOVERS = [
  { x: 170, y: 335, r: 13, letter: 'N', lit: false, armed: true },
  { x: 220, y: 335, r: 13, letter: 'O', lit: false, armed: true },
  { x: 270, y: 335, r: 13, letter: 'V', lit: false, armed: true },
  { x: 320, y: 335, r: 13, letter: 'A', lit: false, armed: true },
];

// Slingshot faces: a ball hitting one gets kicked back up-table.
export const SLINGSHOTS = [
  { ax: 66, ay: 600, bx: 150, by: 688, side: 'left', flash: 0, cooldown: 0 },
  { ax: 414, ay: 600, bx: 330, by: 688, side: 'right', flash: 0, cooldown: 0 },
];

// The orbit sensor at the top of the ramp loop: passing through scores,
// and doing it on the launch shot is the skill shot.
export const ORBIT_SENSOR = { x: 240, y: 110, r: 22 };

// Where a fresh ball waits in the plunger lane.
export const PLUNGER = { x: 438, y: 691 };

// The drain line: a ball whose centre falls below this is gone.
export const DRAIN_Y = 800;

// Stars for the playfield backdrop (fixed seed so the table always looks the same).
export const STARS = (() => {
  let seed = 1337;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: next() * TABLE.width, y: next() * TABLE.height, r: 0.6 + next() * 1.6, tw: next() * Math.PI * 2 });
  }
  return stars;
})();
