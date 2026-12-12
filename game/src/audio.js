// Tiny synthesized sound: footsteps, pickups and the gate's chime, all from
// oscillators so the game ships no audio files.
let audioCtx = null;
function ensure() {
  if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { audioCtx = null; } }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
function tone(freq, dur, type, gain, slideTo) {
  const ctx = ensure(); if (!ctx) return;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + dur);
}
export const sfx = {
  step() { tone(180 + Math.random() * 40, 0.06, "triangle", 0.05); },
  wall() { tone(90, 0.09, "square", 0.05, 60); },
  gem() { tone(880, 0.14, "sine", 0.09, 1320); },
  key() { tone(660, 0.1, "sine", 0.09); setTimeout(() => tone(990, 0.14, "sine", 0.09), 70); },
  oil() { tone(320, 0.16, "sine", 0.08, 520); },
  thorn() { tone(240, 0.2, "sawtooth", 0.07, 110); },
  gate() { tone(196, 0.3, "triangle", 0.1, 392); },
  locked() { tone(140, 0.12, "square", 0.06); },
  pulse() { tone(523, 0.4, "sine", 0.07, 1046); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, "sine", 0.1), i * 110)); },
  fail() { tone(220, 0.6, "sine", 0.09, 55); },
};
