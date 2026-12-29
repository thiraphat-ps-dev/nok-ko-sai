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
/* melody voice: a soft mallet; pad: quieter and slower, for backing */
function sing(m, T = now(), len = 0.6, v = 0.3) { audio(); [[1, 1, 1.7], [2, 0.35, 1], [3, 0.12, 0.8], [4.02, 0.05, 0.5]].forEach(([k, g, l]) => osc(hz(m) * k, T, len * l + 0.15, v * g)); }
function pad(m, T, len, v = 0.07) { osc(hz(m), T, len, v, 'triangle', { attack: 0.04 }); }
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
