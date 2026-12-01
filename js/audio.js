// Small synthesised sound cues (no audio files, so they work offline).
let ctx = null;
let muted = localStorage.getItem("r10.muted") === "1";

function ac() {
  if (muted) return null;
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = "sine", gain = 0.05, when = 0, glide = null } = {}) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const tap = () => tone(740, 0.06, { type: "triangle", gain: 0.035 });
export const choose = () => { tone(523, 0.12, { type: "triangle", gain: 0.05 }); tone(784, 0.2, { gain: 0.035, when: 0.07 }); };
export const spend = () => { tone(880, 0.09, { type: "triangle", gain: 0.04 }); tone(660, 0.12, { type: "triangle", gain: 0.035, when: 0.08 }); tone(440, 0.22, { gain: 0.03, when: 0.16 }); };
export const calm = () => { tone(392, 0.3, { gain: 0.03 }); tone(587, 0.4, { gain: 0.025, when: 0.1 }); };
export const warn = () => { tone(196, 0.5, { type: "sawtooth", gain: 0.025, glide: 147 }); };
export const ring = () => { for (let i = 0; i < 2; i++) { tone(1046, 0.12, { type: "square", gain: 0.02, when: i * 0.22 }); tone(1318, 0.12, { type: "square", gain: 0.015, when: i * 0.22 + 0.06 }); } };
export const reveal = () => { [262, 330, 392, 523].forEach((f, i) => tone(f, 0.9, { gain: 0.03, when: i * 0.09 })); };
export const tick = () => tone(1400, 0.02, { type: "square", gain: 0.008 });

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  localStorage.setItem("r10.muted", m ? "1" : "0");
  if (m && ctx) ctx.suspend();
}
