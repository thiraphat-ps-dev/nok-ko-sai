/* Everything is synthesized. hush() swaps the output bus, which silences whatever was scheduled. */
let ac, master, bus, noiseBuf;
function audio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = 0.8;
    master.connect(g).connect(ac.destination); window.masterOut = g; bus = ac.createGain(); bus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume(); return ac;
}
function hush() { if (!ac) return; const old = bus; old.gain.setTargetAtTime(0, ac.currentTime, 0.03); setTimeout(() => old.disconnect(), 250); bus = ac.createGain(); bus.connect(master); }
const now = () => audio().currentTime;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function osc(f, T, d, v, type = 'sine', { to, attack = 0.005 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + 0.09);
  g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + attack); g.gain.exponentialRampToValueAtTime(0.0008, T + d); o.connect(g).connect(bus); o.start(T); o.stop(T + d + 0.05);
}
/* melody voice: a soft mallet; hum: quieter and slower, for backing */
function sing(m, T = now(), len = 0.6, v = 0.3) { audio(); [[1, 1, 1.7], [2, 0.35, 1], [3, 0.12, 0.8], [4.02, 0.05, 0.5]].forEach(([k, g, l]) => osc(hz(m) * k, T, len * l + 0.15, v * g)); }
function hum(m, T, len, v = 0.07) { osc(hz(m), T, len, v, 'triangle', { attack: 0.04 }); }
function chirp(ok = true) { const T = now(); if (ok) { osc(1900, T, 0.09, 0.08, 'sine', { to: 2900 }); osc(2300, T + 0.1, 0.1, 0.08, 'sine', { to: 3300 }); } else osc(520, T, 0.3, 0.1, 'triangle', { to: 240 }); }
function noise(T, d, v, f, type) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(0.001, T + d); s.connect(b).connect(g).connect(bus); s.start(T); s.stop(T + d + 0.05); }
function tick(T, strong) { osc(strong ? 1500 : 1000, T, 0.05, 0.16, 'square'); }
/* 0 kick, 1 clap, 2 hat, 3 bass */
function drum(k, T, bass = 45) {
  if (k === 0) osc(150, T, 0.28, 0.7, 'sine', { to: 46 });
  if (k === 1) { noise(T, 0.16, 0.45, 1500, 'bandpass'); noise(T + 0.012, 0.1, 0.28, 1900, 'bandpass'); }
  if (k === 2) noise(T, 0.055, 0.2, 7500, 'highpass');
  if (k === 3) osc(hz(bass), T, 0.34, 0.36, 'triangle');
}

/* ---------- instrument voices: (midi, time, seconds) -> function that ends the note early ---------- */
function out(T, d, v, attack = 0.03) {
  const g = ac.createGain(); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + attack); g.gain.setValueAtTime(v, Math.max(T + attack, T + d - 0.05)); g.gain.linearRampToValueAtTime(0, T + d + 0.04); g.connect(bus);
  return { g, stop: () => { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.03); } };
}
function tone(o, type, f, v, T, d, vib = 0) {
  const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.frequency.value = f; g.gain.value = v; s.connect(g).connect(o); s.start(T); s.stop(T + d + 0.1);
  if (vib) { const l = ac.createOscillator(), a = ac.createGain(); l.frequency.value = 5.2; a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(f * vib, T + 0.45); l.connect(a).connect(s.frequency); l.start(T); l.stop(T + d + 0.1); }
}
const filt = (to, type, f, q = 0.7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
const ranatHz = (m) => { const i = MIDI.indexOf(m); return 261.63 * 2 ** ((i < 0 ? 0 : i) / 7); }; // seven equal steps
const bar = (f, T, v) => { osc(f, T, 0.42, v); osc(f * 3.95, T, 0.07, v * 0.35); noise(T, 0.012, v * 0.3, 2400, 'bandpass'); };
const strings = {};
/* Karplus-Strong: a burst of noise going round a short loop */
function pluckBuffer(m) {
  if (strings[m]) return strings[m]; const sr = ac.sampleRate, n = Math.round(sr / hz(m)), len = Math.round(sr * 2.2), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0); let prev = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; prev = d[i] = prev * 0.45 + w * 0.55; } for (let i = n; i < len; i++) d[i] = (d[i - n] * 0.5 + d[Math.max(0, i - n - 1)] * 0.5) * 0.9965;
  let pk = 0; for (const x of d) pk = Math.max(pk, Math.abs(x)); for (let i = 0; i < len; i++) d[i] *= (1 / pk) * Math.min(1, (len - i) / 3000); return (strings[m] = b);
}
function pluck(m, T = now(), v = 0.3) { audio(); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = pluckBuffer(m); g.gain.value = v; s.connect(g).connect(bus); s.start(T); return () => g.gain.setTargetAtTime(0, ac.currentTime, 0.03); }
const VOICES = {
  khlui(m, T = now(), d = 6) { audio(); const f = hz(m + 12), o = out(T, d, 0.26, 0.05); tone(o.g, 'sine', f, 0.8, T, d, 0.006); tone(o.g, 'triangle', f, 0.16, T, d, 0.006); tone(o.g, 'sine', f * 2, 0.1, T, d); const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = noiseBuf; s.loop = true; a.gain.value = 0.14; s.connect(filt(a, 'bandpass', f, 2)); a.connect(o.g); s.start(T); s.stop(T + d + 0.1); return o.stop; },
  trumpet(m, T = now(), d = 6) { audio(); const f = hz(m), o = out(T, d, 0.24, 0.04), l = filt(o.g, 'lowpass', f * 2); l.frequency.setValueAtTime(f * 2, T); l.frequency.linearRampToValueAtTime(f * 6, T + 0.09); tone(l, 'sawtooth', f, 0.75, T, d, 0.004); return o.stop; },
  violin(m, T = now(), d = 6) { audio(); const f = hz(m), o = out(T, d, 0.26, 0.09), l = filt(o.g, 'lowpass', 3200); tone(l, 'sawtooth', f, 0.5, T, d, 0.008); tone(l, 'sawtooth', f * 1.002, 0.25, T, d, 0.008); return o.stop; },
  harmonica(m, T = now(), d = 6) { audio(); const f = hz(m + 12), o = out(T, d, 0.2, 0.04), l = filt(o.g, 'lowpass', 3600); tone(l, 'square', f, 0.4, T, d); tone(l, 'sawtooth', f * 1.004, 0.35, T, d); return o.stop; },
  /* both mallets an octave apart; a long note is a roll */
  ranat(m, T = now(), d = 0.3) { audio(); const f = ranatHz(m); if (d < 0.9) { bar(f, T, 0.3); bar(f / 2, T, 0.26); return () => {}; } let k = 0, t = T; const end = T + Math.min(d, 6), g = bus, live = ac.createGain(); live.connect(g); bus = live; while (t < end) { bar(k % 2 ? f / 2 : f, t, 0.24); t += 0.065; k++; } bus = g; return () => live.gain.setTargetAtTime(0, ac.currentTime, 0.04); },
  kalimba(m, T = now()) { audio(); const f = hz(m); osc(f, T, 1.5, 0.34); osc(f * 2, T, 0.5, 0.05); osc(f * 5.4, T, 0.08, 0.07); return () => {}; },
};
function kitSound(kit, k, T = now()) {
  audio(); if (kit === 'ching') { const long = k === 0; [2350, 3720, 5480].forEach((f, i) => osc(f, T, long ? 1.3 - i * 0.3 : 0.09, [0.13, 0.08, 0.05][i], 'sine', { attack: 0.002 })); if (!long) noise(T, 0.05, 0.16, 4200, 'highpass'); return; }
  if (k === 0) osc(135, T, 0.34, 0.75, 'sine', { to: 58 }); if (k === 1) { noise(T, 0.13, 0.42, 1900, 'bandpass'); osc(215, T, 0.1, 0.28, 'triangle'); } if (k === 2) { noise(T, 0.07, 0.16, 7000, 'highpass'); osc(3100, T, 0.12, 0.03, 'square'); }
}
