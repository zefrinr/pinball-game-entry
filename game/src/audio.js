// audio.js — every sound is synthesized with WebAudio: no audio files, no
// network. One AudioContext, created lazily on the first user gesture so the
// browser's autoplay rules stay happy. M toggles mute.

let ctx = null;
let muted = false;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

// A short oscillator blip: frequency slides from `from` to `to` over `dur`.
function blip({ type = 'square', from = 440, to = 220, dur = 0.08, gain = 0.12, when = 0 }) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// A burst of filtered noise: the flipper click and the ball's wall taps.
function noise({ dur = 0.05, gain = 0.1, freq = 2000, when = 0 }) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  flipper() { noise({ dur: 0.04, gain: 0.14, freq: 3200 }); },
  bumper() { blip({ type: 'square', from: 220, to: 90, dur: 0.12, gain: 0.16 }); },
  sling() { blip({ type: 'sawtooth', from: 180, to: 320, dur: 0.09, gain: 0.12 }); },
  target() { blip({ type: 'triangle', from: 660, to: 520, dur: 0.1, gain: 0.16 }); },
  rollover(step) {
    // The N-O-V-A ding climbs a note each letter, so a full set sings upward.
    const notes = [523, 587, 659, 784];
    blip({ type: 'sine', from: notes[step % 4], to: notes[step % 4], dur: 0.18, gain: 0.16 });
  },
  orbit() { blip({ type: 'sine', from: 880, to: 1760, dur: 0.22, gain: 0.14 }); },
  skillShot() {
    [523, 659, 784, 1047].forEach((f, i) => blip({ type: 'sine', from: f, to: f, dur: 0.16, gain: 0.14, when: i * 0.07 }));
  },
  multiball() {
    [392, 523, 659, 784, 1047].forEach((f, i) => blip({ type: 'square', from: f, to: f, dur: 0.14, gain: 0.1, when: i * 0.06 }));
  },
  launch() { blip({ type: 'sawtooth', from: 120, to: 900, dur: 0.3, gain: 0.1 }); },
  drain() { blip({ type: 'sawtooth', from: 300, to: 60, dur: 0.5, gain: 0.14 }); },
  ballSave() { blip({ type: 'sine', from: 440, to: 880, dur: 0.25, gain: 0.14 }); },
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => blip({ type: 'triangle', from: f, to: f, dur: 0.3, gain: 0.14, when: i * 0.16 }));
  },
  start() {
    [262, 392, 523].forEach((f, i) => blip({ type: 'triangle', from: f, to: f, dur: 0.14, gain: 0.12, when: i * 0.08 }));
  },
  wallTap() { noise({ dur: 0.02, gain: 0.03, freq: 1200 }); },
};
