// config.js — the one place for the table's size, physics constants and palette.
// Everything else reads these, so tuning the feel means editing this file only.

export const TABLE = {
  width: 480,
  height: 840,
  ballRadius: 9,
  gravity: 1500,          // px / s^2, pulls the ball down the table
  maxSpeed: 1700,         // px / s, keeps a hard bumper kick from escaping
  wallRestitution: 0.35,  // how bouncy the rails are
  airDrag: 0.02,          // per-second velocity damping, tiny so the ball keeps pace
};

export const COLORS = {
  background: '#0a0618',
  playfield: '#140b2e',
  playfieldEdge: '#241447',
  wall: '#37e6ff',
  wallDim: '#1d7f96',
  rail: '#ff2fd6',
  bumper: '#ffd23f',
  bumperLit: '#fff3b0',
  targetLit: '#ffe14d',
  targetDim: '#5c4a12',
  rolloverLit: '#4dff88',
  rolloverDim: '#1d4a2e',
  sling: '#ff5c8a',
  flipper: '#ff9f1c',
  flipperEdge: '#ffd23f',
  ball: '#ffffff',
  ballGlow: '#9be8ff',
  text: '#eaf6ff',
  textDim: '#8fa8c8',
  accent: '#ff2fd6',
  danger: '#ff3b30',
};

export const SCORING = {
  bumper: 100,
  slingshot: 50,
  target: 250,
  targetBank: 1000,
  rollover: 500,
  rolloverSet: 1000,
  orbit: 1000,
  skillShot: 2500,
  multiball: 5000,
  ballsPerGame: 3,
  ballSaveSeconds: 8,
  maxMultiplier: 5,
};

// Plunger launch: power 0..1 maps to this upward speed (px/s).
export const PLUNGE_SPEED = 1500;
