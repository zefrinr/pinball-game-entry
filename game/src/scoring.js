// scoring.js — the score, the multiplier, the bonus and the high score.
// Rules are numbers here, not hidden in the main loop: a bumper is worth
// SCORING.bumper times the multiplier, a full N-O-V-A set raises it, and the
// drain pays a bonus built from whatever is still lit.

import { SCORING } from './config.js';

const HIGH_SCORE_KEY = 'neon-nova-pinball-highscore';

export function createScoring() {
  return {
    score: 0,
    highScore: loadHighScore(),
    multiplier: 1,
    combo: 0,            // consecutive bumper hits without a flipper touch
    comboTimer: 0,
    bonusPool: 0,        // built up during the ball, paid out at the drain
    lastAward: null,     // { text, at } — the floating message render shows
  };
}

function loadHighScore() {
  try {
    return Number(window.localStorage.getItem(HIGH_SCORE_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveHighScore(value) {
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(value));
  } catch {
    // Private mode or no storage: the score still counts for this session.
  }
}

// Add points, already multiplied. `label` is the floating message, if any.
export function award(s, points, label) {
  s.score += points;
  if (s.score > s.highScore) {
    s.highScore = s.score;
    saveHighScore(s.highScore);
  }
  if (label) s.lastAward = { text: label, at: performance.now() };
}

export function awardBumper(s) {
  s.combo += 1;
  s.comboTimer = 1.5;
  // Every bumper in a combo is worth a little more: combos reward control.
  const comboBonus = 1 + Math.min(s.combo, 10) * 0.1;
  award(s, Math.round(SCORING.bumper * s.multiplier * comboBonus));
}

export function awardSling(s) {
  award(s, SCORING.slingshot * s.multiplier);
}

export function awardTarget(s) {
  award(s, SCORING.target * s.multiplier);
}

export function awardRollover(s) {
  award(s, SCORING.rollover * s.multiplier);
}

export function awardOrbit(s) {
  award(s, SCORING.orbit * s.multiplier, `ORBIT +${SCORING.orbit * s.multiplier}`);
}

export function awardSkillShot(s) {
  award(s, SCORING.skillShot, `SKILL SHOT +${SCORING.skillShot}`);
}

// A full N-O-V-A set: multiplier up one step (max 5) and a flat bonus.
export function completeRolloverSet(s) {
  if (s.multiplier < SCORING.maxMultiplier) s.multiplier += 1;
  award(s, SCORING.rolloverSet, `NOVA! MULTIPLIER x${s.multiplier}`);
}

// A full target bank: a flat bonus, and the caller opens multiball.
export function completeTargetBank(s) {
  award(s, SCORING.targetBank, 'TARGET BANK!');
}

export function awardMultiball(s) {
  award(s, SCORING.multiball, `MULTIBALL +${SCORING.multiball}`);
}

// At the drain: lit targets and lit rollovers pay into the bonus, times the
// multiplier. Returns the bonus paid so the game can show it.
export function payDrainBonus(s, litTargets, litRollovers) {
  const bonus = (litTargets * 250 + litRollovers * 500) * s.multiplier;
  if (bonus > 0) award(s, bonus, `BONUS +${bonus}`);
  return bonus;
}

export function resetForNewGame(s) {
  s.score = 0;
  s.multiplier = 1;
  s.combo = 0;
  s.comboTimer = 0;
  s.bonusPool = 0;
  s.lastAward = null;
}

export function tickCombo(s, dt) {
  if (s.comboTimer > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0) s.combo = 0;
  }
}
