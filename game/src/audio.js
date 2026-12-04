// Small procedural sounds, made with the Web Audio API and nothing else: no audio
// files, no network. The context only starts after a real key press or click, so
// a headless screenshot run stays silent and never throws.

let context = null;
let muted = false;

function ensureContext() {
  if (context !== null) return context;
  try {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) {
      muted = true;
      return null;
    }
    context = new AudioContextClass();
  } catch {
    muted = true;
    context = null;
  }
  return context;
}

/** Call once from the first real gesture (key or click) to unlock sound. */
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx !== null && ctx.state === 'suspended') {
    ctx.resume().catch(() => { muted = true; });
  }
}

function tone(frequency, seconds, type, gainValue, when = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (ctx === null) return;
  try {
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  } catch {
    muted = true;
  }
}

/** A find lands: two rising notes. */
export function playScanDone() {
  tone(660, 0.16, 'sine', 0.12);
  tone(990, 0.24, 'sine', 0.1, 0.1);
}

/** Hull hit: a low thud. */
export function playCollision() {
  tone(90, 0.25, 'square', 0.14);
  tone(55, 0.3, 'triangle', 0.12, 0.02);
}

/** Docked: a soft welcome chime. */
export function playDocked() {
  tone(520, 0.12, 'sine', 0.08);
  tone(780, 0.18, 'sine', 0.08, 0.09);
}

/** Mission complete: a short rising fanfare. */
export function playWin() {
  tone(523, 0.18, 'triangle', 0.12);
  tone(659, 0.18, 'triangle', 0.12, 0.14);
  tone(784, 0.3, 'triangle', 0.12, 0.28);
}

/** Mission failed: two falling notes. */
export function playOver() {
  tone(330, 0.25, 'sine', 0.1);
  tone(220, 0.4, 'sine', 0.1, 0.18);
}
