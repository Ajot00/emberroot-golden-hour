// audio.js — WebAudio synth SFX + night pad. No audio files, no network.
// Everything is an oscillator/envelope; created lazily on first user gesture.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) {
  muted = m;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.12, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

export const sfx = {
  plant() { tone(420, 0.12, 'triangle', 0.12, 640); },
  water() { tone(300, 0.25, 'sine', 0.1, 140); },
  harvest() { tone(660, 0.12, 'triangle', 0.14); setTimeout(() => tone(880, 0.16, 'triangle', 0.14), 70); },
  coin() { tone(990, 0.1, 'square', 0.07); setTimeout(() => tone(1320, 0.14, 'square', 0.07), 60); },
  squish() { tone(180, 0.15, 'sawtooth', 0.1, 60); },
  bloom() { tone(523, 0.2, 'triangle', 0.14); setTimeout(() => tone(659, 0.2, 'triangle', 0.14), 90); setTimeout(() => tone(784, 0.3, 'triangle', 0.14), 180); },
  sleep() { tone(392, 0.25, 'sine', 0.1); setTimeout(() => tone(330, 0.25, 'sine', 0.1), 140); setTimeout(() => tone(262, 0.4, 'sine', 0.1), 280); },
  error() { tone(140, 0.15, 'square', 0.08, 90); },
};

export function unlockAudio() {
  ac();
}
