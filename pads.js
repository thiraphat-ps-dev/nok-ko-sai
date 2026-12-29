/* What sits under the wires. A pad turns real playing actions into notes for the current song:
   tip(midi) marks what has to change for that note, key(code, down) handles the keyboard. */
let pad = null, voice = sing;
const need = {}; // instrument -> f(midi) = what the real instrument needs for that note
const HOLES = { 60: 7, 62: 6, 64: 5, 65: 4, 67: 3, 69: 2, 71: 1, 72: 1 };
need.khlui = (m) => (HOLES[m] ? { n: HOLES[m], thumb: m !== 72 } : null);
const LIPS = [{ name: 'ปากผ่อน', base: 60 }, { name: 'ปากกลาง', base: 67 }, { name: 'ปากเม้ม', base: 72 }];
const DROP = (v) => (v[0] ? 2 : 0) + (v[1] ? 1 : 0) + (v[2] ? 3 : 0);
need.trumpet = (m) => ({ 60: [0, ''], 62: [1, '13'], 64: [1, '12'], 65: [1, '1'], 67: [1, ''], 69: [2, '12'], 71: [2, '2'], 72: [2, ''] })[m];
const BOWED = [{ name: 'ซอล', open: 55 }, { name: 'เร', open: 62 }, { name: 'ลา', open: 69 }, { name: 'มี', open: 76 }], STOP = [0, 2, 4, 5];
need.violin = (m) => { for (const s of [1, 2, 3, 0]) { const f = STOP.indexOf(m - BOWED[s].open); if (f >= 0) return [s, f]; } };

/* one button per note */
function notePad(html, map, cls) {
  $('#pad').innerHTML = html; const box = $('#pad').firstElementChild, held = new Map(), live = new Map();
  const play = (m, down) => { const k = $(`[data-m="${m}"]`); if (!k) return; k.classList.toggle('on', down); if (down) { live.get(m)?.(); live.set(m, voice(m, undefined, cls === 'long' ? 6 : 0.3)); } else { live.get(m)?.(); live.delete(m); } S?.key?.(m, down); };
  box.onpointerdown = (e) => { const k = e.target.closest('[data-m]'); if (!k) return; e.preventDefault(); held.set(e.pointerId, +k.dataset.m); box.setPointerCapture?.(e.pointerId); play(+k.dataset.m, true); };
  box.onpointerup = box.onpointercancel = (e) => { if (held.has(e.pointerId)) { play(held.get(e.pointerId), false); held.delete(e.pointerId); } };
  box.onclick = (e) => { const k = e.detail === 0 && e.target.closest('[data-m]'); if (k) { play(+k.dataset.m, true); setTimeout(() => play(+k.dataset.m, false), 200); } };
  pad = { plan: (m) => [Object.keys(map).find((c) => map[c] === m)], key: (c, d) => { if (map[c] === undefined) return false; play(map[c], d); return true; }, tip: (m) => $$('#pad [data-m]').forEach((k) => k.classList.toggle('tip', +k.dataset.m === m)) };
}
/* set the fingers first, then blow or bow */
function setPad(html, { keys, act, pitch, wrong, todo, verb = 'เป่า' }) {
  $('#pad').innerHTML = html; let tip = null, stop = null, m = null; const b = $('#blow');
  const mark = () => { $$('#pad .tip').forEach((e) => e.classList.remove('tip')); if (tip === null) return; const t = todo(tip); t.length ? t.forEach((c) => $(`#pad [data-c="${c}"]`)?.classList.add('tip')) : b.classList.add('tip'); };
  const set = (c) => { act(c); mark(); };
  const blow = (d) => { b.classList.toggle('on', d); if (d) { if (m !== null) return; m = pitch(); if (m === null) { chirp(false); say(wrong); return; } stop = voice(m); S?.key?.(m, true); } else { stop?.(); stop = null; if (m !== null) { const x = m; m = null; S?.key?.(x, false); } } };
  $$('#pad [data-c]').forEach((e) => (e.onclick = () => { e.blur(); set(e.dataset.c); }));
  b.onpointerdown = (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); blow(true); }; b.onpointerup = b.onpointercancel = () => blow(false); b.onclick = (e) => { if (e.detail === 0) { blow(true); setTimeout(() => blow(false), 300); } };
  pad = { auto: save.aid, verb: `${touch ? 'ปุ่ม' : 'เว้นวรรค'}เพื่อ${verb}`, plan: (x) => [...todo(x).map((c) => Object.keys(keys).find((k) => keys[k] === c)), 'Space'], tip: (x) => { tip = x ?? null; if (save.aid && tip !== null) todo(tip).forEach(act); mark(); }, key: (c, d) => { if (c === 'Space') { blow(d); return true; } if (keys[c] === undefined) return false; if (d) set(keys[c]); return true; } };
}
const cap = (t) => `<small>${t}</small>`;
const PADS = {
  khlui() {
    const shut = Array(8).fill(true), fingers = ['โป้ง', 'ชี้', 'กลาง', 'นาง', 'ชี้', 'กลาง', 'นาง', 'ก้อย'], caps = 'GASDJKL;', codes = ['KeyG', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'];
    const draw = () => shut.forEach((s, i) => { const e = $(`#pad [data-c="${i}"]`); e.classList.toggle('shut', s); e.setAttribute('aria-pressed', s); });
    setPad(`<div class="ctl"><div class="flute">${shut.map((_, i) => `<button class="hole ${i === 0 ? 'thumb' : ''} ${i === 4 ? 'gap' : ''}" data-c="${i}" style="--c:${COLORS[i % 7]}" aria-label="${i ? `รูที่ ${i}` : 'รูนิ้วโป้งด้านหลัง'}"><i></i><b>${fingers[i]}</b>${cap(caps[i])}</button>`).join('')}</div><button class="btn go blow" id="blow">เป่า<kbd>เว้นวรรค</kbd></button></div>`,
      { keys: Object.fromEntries(codes.map((c, i) => [c, i])), act: (i) => { shut[i] = !shut[i]; draw(); }, wrong: 'มีรูรั่วผิดที่ ลมเลยออกมั่ว ต้องปิดไล่จากรูบนสุดลงมาไม่ให้มีช่องว่าง',
        pitch: () => { let n = 0; while (n < 7 && shut[n + 1]) n++; if (shut.slice(n + 1).some(Boolean) || !n) return null; if (!shut[0]) return n === 1 ? 72 : null; return [0, 71, 69, 67, 65, 64, 62, 60][n]; },
        todo: (m) => { const w = need.khlui(m); return shut.map((s, i) => (s !== (i ? i <= w.n : w.thumb) ? i : null)).filter((x) => x !== null); } }); draw();
  },
  trumpet() {
    const v = [false, false, false]; let lip = 1; const draw = () => { v.forEach((x, i) => { const e = $(`#pad [data-c="v${i}"]`); e.classList.toggle('shut', x); e.setAttribute('aria-pressed', x); }); LIPS.forEach((_, i) => $(`#pad [data-c="l${i}"]`).classList.toggle('sel', i === lip)); };
    setPad(`<div class="ctl"><div class="pair"><div class="valves">${v.map((_, i) => `<button class="valve" data-c="v${i}" aria-label="ปุ่ม ${i + 1}"><i></i><b>${i + 1}</b>${cap('JKL'[i])}</button>`).join('')}</div><div class="lips">${LIPS.map((l, i) => `<button class="pick" data-c="l${i}">${l.name}${cap('ASD'[i])}</button>`).join('')}</div></div><button class="btn go blow" id="blow">เป่า<kbd>เว้นวรรค</kbd></button></div>`,
      { keys: { KeyJ: 'v0', KeyK: 'v1', KeyL: 'v2', KeyA: 'l0', KeyS: 'l1', KeyD: 'l2' }, act: (c) => { c[0] === 'v' ? (v[c[1]] = !v[c[1]]) : (lip = +c[1]); draw(); }, pitch: () => LIPS[lip].base - DROP(v), wrong: '',
        todo: (m) => { const [l, s] = need.trumpet(m); return [...(l !== lip ? ['l' + l] : []), ...v.map((x, i) => (x !== s.includes(i + 1) ? 'v' + i : null)).filter(Boolean)]; } }); draw();
  },
  violin() {
    let s = 1, f = 0, dir = 0; const draw = () => $$('#pad .spot').forEach((e) => e.classList.toggle('sel', e.dataset.c === `${s}${f}`)), codes = [['Digit1', 'Digit2', 'Digit3', 'Digit4'], ['KeyQ', 'KeyW', 'KeyE', 'KeyR'], ['KeyA', 'KeyS', 'KeyD', 'KeyF'], ['KeyZ', 'KeyX', 'KeyC', 'KeyV']], keys = {};
    [3, 2, 1, 0].forEach((st, r) => codes[r].forEach((c, k) => (keys[c] = `${st}${k}`)));
    setPad(`<div class="ctl"><div class="neck">${[3, 2, 1, 0].map((st, r) => `<div class="str" style="--w:${5 - st}px"><b>${BOWED[st].name}</b>${[0, 1, 2, 3].map((k) => `<button class="spot" data-c="${st}${k}" aria-label="สาย${BOWED[st].name} ${k ? 'นิ้ว ' + k : 'สายเปล่า'}"><i>${k || 'เปล่า'}</i>${cap(codes[r][k].slice(-1))}</button>`).join('')}</div>`).join('')}</div><button class="btn go blow bow" id="blow">สีคันชัก<kbd>เว้นวรรค</kbd></button></div>`,
      { keys, act: (c) => { s = +c[0]; f = +c[1]; draw(); }, pitch: () => { dir = 1 - dir; $('#blow').classList.toggle('up', !!dir); return BOWED[s].open + STOP[f]; }, wrong: '', verb: 'สี', todo: (m) => { const w = need.violin(m).join(''); return w === `${s}${f}` ? [] : [w]; } }); draw();
  },
  harmonica() {
    const B = [60, 64, 67, 72], D = [62, 65, 69, 71], map = {}; ['Digit4', 'Digit5', 'Digit6', 'Digit7'].forEach((c, i) => (map[c] = B[i])); ['KeyR', 'KeyT', 'KeyY', 'KeyU'].forEach((c, i) => (map[c] = D[i]));
    const row = (a, l, k) => a.map((m, i) => `<button class="reed" data-m="${m}" style="--c:${COLORS[MIDI.indexOf(m)]}">${l} ${i + 4}<span>${NAMES[MIDI.indexOf(m)]}</span>${cap(k[i])}</button>`).join('');
    notePad(`<div class="harp">${row(B, 'เป่า', '4567')}${row(D, 'ดูด', 'RTYU')}</div>`, map, 'long');
  },
  ranat() { const map = {}; WHITE.slice(0, 8).forEach((c, i) => (map[c] = MIDI[i])); notePad(`<div class="ranat">${MIDI.slice(0, 8).map((m, i) => `<button data-m="${m}" style="--h:${100 - i * 5}%;--c:${COLORS[i]}"><b>${NAMES[i]}</b>${cap('ASDFGHJK'[i])}</button>`).join('')}</div>`, map, 'long'); },
  kalimba() { const order = [76, 72, 69, 65, 62, 60, 64, 67, 71, 74], map = {}; order.forEach((m, i) => (map[WHITE[i]] = m)); notePad(`<div class="kal">${order.map((m, i) => `<button data-m="${m}" style="--h:${96 - MIDI.indexOf(m) * 5.5}%;--c:${COLORS[MIDI.indexOf(m)]}"><b>${NAMES[MIDI.indexOf(m)]}</b>${cap('ASDFGHJKL;'[i])}</button>`).join('')}</div>`, map); },
};

/* ---------- drums and ching: first one bird at a time, then in time ---------- */
function beat(o) {
  const kit = KITS[o.kit], X = (i) => 300 + i * 100, G = o.grid, total = G.flat().length; let col = -1, got = new Set(), miss = 0, c = null, phase = 'learn', hits = new Set(), shown = -1; const aid = save.aid, bpm = o.bpm * (aid ? 0.75 : 1);
  const bird = (k, i, cls) => at(X(i), yOf(kit[k].step, X(i)), birdSVG(kit[k].step, 0.5, { cls }), `data-h="${k}-${i}"`);
  sheet({ lines: [X(4) - 50] }); look(300); say(o.msg);
  $('#pad').innerHTML = `<div class="kit">${kit.map((q, k) => `<button class="drum d-${o.kit}${k}" data-d="${k}"><span>${drumArt(o.kit, k)}</span><b>${q.name}</b><em>${q.real}</em>${cap(q.cap)}</button>`).join('')}</div>`;
  const next = () => { do col++; while (col < 8 && !G[col].length); got = new Set(); miss = 0; if (col >= 8) return ready(); show(); };
  const show = () => { look(X(col)); const left = G[col].filter((k) => !got.has(k)); $('#now').innerHTML = left.map((k) => bird(k, col, 'ghost')).join(''); $$('#pad .drum').forEach((e, k) => e.classList.toggle('tip', left.includes(k) && (aid || col < 3 || miss > 0))); };
  const ready = () => { $('#now').innerHTML = ''; $$('#pad .tip').forEach((e) => e.classList.remove('tip')); chirp(); phase = 'wait'; say('ครบแล้ว ทีนี้เล่นให้ทันจังหวะ ฟังนำหนึ่งรอบ แล้วเล่นสองรอบ'); acts([['พร้อมแล้ว', go, 'main']]); };
  const tune = o.tune?.split(' ').map((l) => MIDI[LETTERS.indexOf(l)]);
  const go = () => { phase = 'play'; hits = new Set(); acts([]); c = clock(bpm, (s, T) => { if (s > 23) return; if (aid) soon(T - 12 / bpm, () => $$('#pad .drum').forEach((e, k) => e.classList.toggle('tip', G[s % 8].includes(k)))); const i = s % 8; if (i % 2 === 0) tick(T, i === 0); if (tune) VOICES.ranat(tune[i], T); if (s < 8) G[i].forEach((k) => kitSound(o.kit, k, T)); soon(T, () => { $('#now').innerHTML = `<rect class="cur" x="${X(i) - 50}" y="110" width="100" height="330" rx="10"/>`; look(X(i)); if (i === 0) say(['ฟังก่อน', 'เล่นเลย รอบแรก', 'รอบสุดท้าย'][s / 8]); }); });
    later(() => { phase = 'done'; const n = hits.size, all = total * 2; $$('#pad .tip').forEach((e) => e.classList.remove('tip')); if (aid || n >= all * 0.6) { if (!aid) L.miss += all - n; chirp(); say(`ตรงจังหวะ ${n} จาก ${all} ${n >= all * 0.6 ? 'ดีมาก' : 'ไปต่อได้เลย หรือจะลองอีกรอบก็ได้'}`); acts([['ไปต่อ', nextStep, 'main'], ['อีกรอบ', go, 'alt', 'KeyR']]); } else { say(`ตรงจังหวะ ${n} จาก ${all} ต้องได้ ${Math.ceil(all * 0.6)} ลองนับ 1 และ 2 และ ไปด้วย`); acts([['ลองใหม่', go, 'main']]); } $('#now').innerHTML = ''; }, 120 + (24.4 * 30000) / bpm); };
  const hit = (k) => {
    const e = $(`#pad [data-d="${k}"]`); e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 110); kitSound(o.kit, k);
    if (phase === 'learn') { if (!G[col].includes(k)) { if (!miss) L.miss++; miss++; $('#oops').innerHTML = at(X(col), yOf(kit[k].step, X(col)), birdSVG(kit[k].step, 0.5, { cls: 'drop' })); say(`ช่องนี้คือ${G[col].map((x) => kit[x].name).join('กับ')} ไม่ใช่${kit[k].name}`); return show(); } if (got.has(k)) return; got.add(k); $('#birds').insertAdjacentHTML('beforeend', bird(k, col, 'fly')); return got.size === G[col].length ? next() : show(); }
    if (phase === 'play') { const t = c.at() - (ac.outputLatency || 0) * (bpm / 30), s = Math.round(t); if (s < 8 || s > 23 || Math.abs(t - s) > 0.42 || !G[s % 8].includes(k)) return; hits.add(`${s}-${k}`); const b = $(`#birds [data-h="${k}-${s % 8}"] .b`); if (b) { b.setAttribute('class', 'b'); b.getBoundingClientRect(); b.setAttribute('class', 'b sing'); } }
  };
  $$('#pad .drum').forEach((e) => { e.onpointerdown = (ev) => { ev.preventDefault(); hit(+e.dataset.d); }; e.onclick = (ev) => { if (ev.detail === 0) hit(+e.dataset.d); }; });
  pad = { key: (code, d) => { const k = kit.findIndex((q) => q.key === code); if (k < 0) return false; if (d) hit(k); return true; } };
  S = { grid: G, at: () => (c ? c.at() : null), phase: () => phase, todo: () => (phase === 'learn' ? G[col].filter((k) => !got.has(k)) : []) }; acts([]); next();
}
function drumArt(kit, k) {
  const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff"/><circle cx="${x - 1.5}" cy="${y}" r="3" fill="${INK}"/>`;
  if (kit === 'ching') return `<svg viewBox="0 0 110 74">${k ? '<path d="M14 36q41-34 82 0z" fill="#ffd23f"/><path d="M14 40q41 34 82 0z" fill="#e5a91e"/>' : '<path d="M14 26q41-34 82 0z" fill="#ffd23f"/><path d="M14 50q41 34 82 0z" fill="#e5a91e"/>'}${eye(46, k ? 28 : 18)}${eye(66, k ? 28 : 18)}</svg>`;
  return ['<path d="M30 10h50l-4 8q26 16 16 36-6 14-20 16H38q-14-2-20-16-10-20 16-36z" fill="#c9663d"/>', '<path d="M22 12h66l-7 56H29z" fill="#fff"/><path d="M22 12h66l-1.500 12h-63z" fill="#2f9bea"/>', '<path d="M8 50q47-50 94 0z" fill="#cfd6e6"/><path d="M4 50h102v7H4z" fill="#97a1ba"/><circle cx="55" cy="20" r="7" fill="#1b2145"/>'].map((d) => `<svg viewBox="0 0 110 74">${d}${eye(46, 40)}${eye(66, 40)}</svg>`)[k];
}

/* ---------- guitar and ukulele: wires are strings, birds are fingertips ---------- */
const NUT = 370, FW = 180;
function board(on) {
  const I = FRETTED[on], n = I.open.length, gap = n === 6 ? 52 : 70, y = (s) => 130 + (n - 1 - s) * gap, bottom = y(0) + 62; // s = 0 is the thick string, drawn lowest
  $('#s').innerHTML = `${roofs(-1200)}${roofs(0)}${roofs(1200)}<rect x="${NUT - 90}" y="${y(n - 1) - 34}" width="${FW * 3 + 140}" height="${bottom - y(n - 1) + 34}" rx="14" fill="${INK}"/><path d="M${NUT} ${y(n - 1) - 22}V${y(0) + 22}" stroke="#fff" stroke-width="10" stroke-linecap="round"/>
    ${[1, 2, 3].map((f) => `<path d="M${NUT + f * FW} ${y(n - 1) - 24}V${y(0) + 24}" stroke="#6d758c" stroke-width="5"/><text x="${NUT + (f - 0.5) * FW}" y="${bottom - 12}" text-anchor="middle" font-size="24" font-weight="600" fill="#fff">ช่อง ${f}</text>`).join('')}
    ${I.open.map((_, s) => `<path class="gs" data-s="${s}" d="M${NUT - 60} ${y(s)}H${NUT + FW * 3 + 34}" stroke="#ffe9b0" stroke-width="${2 + (n - 1 - s) * 0.9}"/><text x="${NUT - 118}" y="${y(s) + 9}" text-anchor="middle" font-size="26" font-weight="800" fill="${INK}">${I.names[s]}</text>`).join('')}
    <g id="spots"></g><g pointer-events="none"><g id="birds"></g><g id="now"></g><g id="oops"></g></g>`;
  vh = [420, 560, y(0) + 100, 740]; look(606);
  const buzz = (s) => { const e = $(`.gs[data-s="${s}"]`); if (e) { e.classList.remove('hum'); e.getBoundingClientRect(); e.classList.add('hum'); } };
  return { I, n, y, pluck: (s, fret, T, v = 0.3) => { pluck(I.open[s] + fret, T, v); buzz(s); } };
}
const tipBird = (x, y, f, ghost) => at(x, y, `<g class="b ${ghost ? 'ghost' : 'fly'}"><circle r="21" fill="${ghost ? INK : COLORS[[0, 2, 4, 0, 3][f]]}" stroke="${ghost ? '#ffd23f' : INK}" stroke-width="3" ${ghost ? 'stroke-dasharray="6 5"' : ''}/>${ghost ? '' : `<path d="M-19 4l-13 4 13 6z" fill="#ff8a3d"/>`}<text y="9" text-anchor="middle" font-size="26" font-weight="800" fill="${ghost ? '#ffd23f' : f === 2 ? '#fff' : INK}">${f}</text></g>`);
const shapeOf = (I, c) => { const [f, g] = I.shapes[c]; return [...f].map((x, s) => ({ s, fret: x === 'x' ? -1 : +x, finger: +g[s] })); };
/* dragging across the strings plays them */
function dragStrum(B, frets, done) {
  const sc = $('#scene'); let last = null, n = 0; const pos = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('#s').getScreenCTM().inverse()); return p.y; };
  sc.onpointerdown = (e) => { last = pos(e); n = 0; }; sc.onpointermove = (e) => { if (last === null) return; const p = pos(e); for (let s = 0; s < B.n; s++) if ((B.y(s) - last) * (B.y(s) - p) < 0) { const f = frets(s); if (f >= 0) B.pluck(s, f); n++; } last = p; }; sc.onpointerup = sc.onpointerleave = sc.onpointercancel = () => { if (last !== null && n >= B.n - 2) done(); last = null; };
}
const strumAll = (B, shape) => { const T = now(); shape.filter((q) => q.fret >= 0).forEach((q, i) => B.pluck(q.s, q.fret, T + i * 0.028, 0.24)); };
function openStrings(o) {
  const B = board(o.on); let k = 0; say(o.msg); acts([]); $('#pad').innerHTML = `<div class="row">${B.I.open.map((_, s) => `<button class="btn" data-s="${s}">${B.I.names[s]}<kbd>${s + 1}</kbd></button>`).join('')}</div>`;
  const show = () => { $('#now').innerHTML = `<g class="ghost"><rect x="${NUT - 60}" y="${B.y(k) - 9}" width="${FW * 3 + 94}" height="18" rx="9" fill="#ffd23f" opacity=".75"/></g>`; };
  const hit = (s) => { B.pluck(s, 0); if (k >= B.n) return; if (s !== k) { L.miss++; return say(`นั่นสาย ${B.I.names[s]} ลองสายที่เรืองแสง`); } k++; if (k < B.n) { say(`สาย ${B.I.names[s]} ต่อไป ${B.I.names[k]}`); return show(); } $('#now').innerHTML = ''; say('ครบทุกสายแล้ว'); later(nextStep, 1400); };
  $('#spots').innerHTML = B.I.open.map((_, s) => `<rect class="cell" data-s="${s}" x="${NUT - 90}" y="${B.y(s) - 25}" width="${FW * 3 + 140}" height="50"/>`).join(''); $$('.cell').forEach((e) => (e.onclick = () => hit(+e.dataset.s))); $$('#pad [data-s]').forEach((e) => (e.onclick = () => { e.blur(); hit(+e.dataset.s); }));
  pad = { key: (c, d) => { const m = c.match(/^Digit([1-6])$/); if (!m || +m[1] > B.n) return false; if (d) hit(m[1] - 1); return true; } }; S = { todo: () => (k < B.n ? ['Digit' + (k + 1)] : []) }; show();
}
function fret(o) {
  const B = board(o.on); let k = 0, put = new Map(), wait = false; $('#pad').innerHTML = '<div class="row"><button class="btn go" id="st">ดีด<kbd>เว้นวรรค</kbd></button></div>';
  const shape = () => shapeOf(B.I, o.list[k]), fingers = () => shape().filter((q) => q.fret > 0), left = () => fingers().filter((q) => put.get(q.s) !== q.fret);
  const show = () => { const X = (f) => NUT + (f - 0.5) * FW; $('#ttl').textContent = `คอร์ด ${o.list[k]}`; $('#now').innerHTML = left().map((q) => tipBird(X(q.fret), B.y(q.s), q.finger, true)).join('') + shape().filter((q) => q.fret < 0).map((q) => `<text x="${NUT - 40}" y="${B.y(q.s) + 11}" text-anchor="middle" font-size="32" font-weight="800" fill="#ff6a5c">✕</text>`).join(''); $('#birds').innerHTML = fingers().filter((q) => put.get(q.s) === q.fret).map((q) => tipBird(X(q.fret), B.y(q.s), q.finger, false)).join(''); $('#st').classList.toggle('tip', !left().length); };
  const place = (s, f) => { if (wait) return; const q = fingers().find((x) => x.s === s && x.fret === f); if (!q) { L.miss++; $('#oops').innerHTML = at(NUT + (f - 0.5) * FW, B.y(s), birdSVG(0, 1, { cls: 'drop' })); B.pluck(s, f); return say('ตรงนั้นไม่มีนิ้วในคอร์ดนี้ ดูวงประ'); } if (put.get(s) === f) return; put.set(s, f); B.pluck(s, f); show(); if (!left().length) say('จับครบแล้ว ดีดเลย หรือลากเมาส์ผ่านสายก็ได้'); };
  const done = () => { if (wait) return; if (left().length) return say(`ยังขาดอีก ${left().length} นิ้ว เสียงเลยยังไม่ใช่คอร์ด ${o.list[k]}`); wait = true; chirp(); say(`นี่คือคอร์ด ${o.list[k]}`); later(() => { k++; wait = false; put = new Map(); if (k < o.list.length) { say(`ต่อไปคอร์ด ${o.list[k]}`); show(); } else nextStep(); }, 1700); };
  const held = () => shape().map((q) => ({ ...q, fret: q.fret < 0 ? -1 : put.get(q.s) ?? 0 })), st = () => { if (wait) return; strumAll(B, held()); done(); };
  $('#spots').innerHTML = B.I.open.flatMap((_, s) => [1, 2, 3].map((f) => `<rect class="cell" role="button" tabindex="0" aria-label="สาย ${B.I.names[s]} ช่อง ${f}" data-s="${s}" data-f="${f}" x="${NUT + (f - 1) * FW}" y="${B.y(s) - 25}" width="${FW}" height="50"/>`)).join('');
  $$('.cell').forEach((e) => { const go = () => place(+e.dataset.s, +e.dataset.f); e.onclick = () => { e.blur(); go(); }; e.onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); go(); } }; });
  $('#st').onclick = () => { $('#st').blur(); st(); }; dragStrum(B, (s) => held()[s].fret, done);
  pad = { key: (c, d) => { if (c === 'Space') { if (d) { const q = save.aid && !wait && left()[0]; q ? place(q.s, q.fret) : st(); } return true; } const m = c.match(/^Digit([1-4])$/), q = m && left().find((x) => x.finger === +m[1]); if (!m) return false; if (d && q) place(q.s, q.fret); return true; } };
  S = { todo: () => (wait ? [] : left().length ? ['Digit' + left()[0].finger] : ['Space']) }; acts([]); say(save.aid ? (touch ? 'แตะที่วงประทีละวง แล้วกดดีด' : 'กดเว้นวรรคเพื่อวางนิ้วทีละตัว วางครบแล้วกดอีกทีเพื่อดีด') : `${o.msg} แตะที่วงประ หรือกดเลขนิ้วบนคีย์บอร์ด`); show();
}
function jam(o) {
  const B = board(o.on); let cur = 0, target = -1, c = null, over = false; const ok = new Set(), X = (f) => NUT + (f - 0.5) * FW;
  $('#pad').innerHTML = `<div class="row">${o.list.map((n, i) => `<button class="btn chd" data-k="${i}">${n}<kbd>${i + 1}</kbd></button>`).join('')}<button class="btn go" id="st">ดีด<kbd>เว้นวรรค</kbd></button></div>`;
  const draw = () => { const sh = shapeOf(B.I, o.list[cur]); $('#birds').innerHTML = sh.filter((q) => q.fret > 0).map((q) => tipBird(X(q.fret), B.y(q.s), q.finger, false)).join(''); $$('.chd').forEach((e, i) => { e.classList.toggle('sel', i === cur); e.classList.toggle('tip', i === target); e.classList.toggle('ok', ok.has(i)); }); };
  const judge = () => { if (!c || target < 0) return; if (cur !== target) return say(`ห้องนี้คอร์ด ${o.list[target]}`); if (!ok.has(cur)) { ok.add(cur); say(ok.size < 4 ? `ทันแล้ว ได้ ${ok.size} จาก 4 คอร์ด` : 'ครบสี่คอร์ด เล่นต่อได้เรื่อย ๆ หรือไปต่อก็ได้'); draw(); if (ok.size === 4 && !over) { over = true; chirp(); acts([['ไปต่อ', nextStep, 'main']]); } } };
  const st = () => { strumAll(B, shapeOf(B.I, o.list[cur])); judge(); }, pick = (i) => { cur = i; draw(); };
  $$('.chd').forEach((e) => (e.onclick = () => { e.blur(); pick(+e.dataset.k); })); $('#st').onclick = () => { $('#st').blur(); st(); }; dragStrum(B, (s) => shapeOf(B.I, o.list[cur])[s].fret, judge);
  const go = () => { acts([]); c = clock(o.bpm * (save.aid ? 0.8 : 1), (s, T) => { const i = s % 8; if (i % 4 === 0) drum(0, T); if (i % 4 === 2) noise(T, 0.1, 0.14, 1800, 'bandpass'); drum(2, T); if (s < 8) { if (i % 2 === 0) soon(T, () => say(`เตรียมตัว ${i / 2 + 1}`)); } else if (i === 0) soon(T, () => { target = Math.floor(s / 8 - 1) % 4; if (save.aid) cur = target; if (!over) say(`คอร์ด ${o.list[target]}`); draw(); }); }); };
  pad = { key: (code, d) => { if (code === 'Space') { if (d) st(); return true; } const m = code.match(/^Digit([1-4])$/); if (!m) return false; if (d) pick(m[1] - 1); return true; } };
  S = { todo: () => (target < 0 || ok.has(target) ? [] : cur === target ? ['Space'] : ['Digit' + (target + 1)]) }; say(save.aid ? 'นิ้วเปลี่ยนคอร์ดให้เอง ดีดตามเพลงอย่างเดียว ดีดกี่ทีก็ได้' : o.msg); acts([['เริ่ม', go, 'main']]); draw();
}

/* ---------- pictures for the home page ---------- */
const ICON = {
  drums: '<path d="M30 60h42l-3 6q20 12 12 28-5 10-16 12H37q-11-2-16-12-8-16 12-28z" fill="#c9663d"/><path d="M88 58h46l-5 48H93z" fill="#fff"/><path d="M88 58h46l-1 10H89z" fill="#2f9bea"/><path d="M58 40q30-30 60 0z" fill="#cfd6e6"/><path d="M54 40h68v5H54z" fill="#97a1ba"/>',
  ching: '<path d="M76 40Q92 6 108 34" fill="none" stroke="#f0525e" stroke-width="5"/><path d="M28 62q34-38 68 0z" fill="#ffd23f"/><path d="M72 96q34 38 68 0z" fill="#e5a91e" transform="translate(0 -8)"/>',
  guitar: '<path d="M92 40l44-28 7 11-44 28z" fill="#1b2145"/><path d="M40 62q14-20 30-10t30-8q18 12 4 30t-24 18-28 16-34-10 22-36z" fill="#ff8a3d"/><circle cx="76" cy="72" r="11" fill="#1b2145"/><path d="M58 88l80-68" stroke="#fff" stroke-width="2"/>',
  ukulele: '<path d="M88 46l38-26 6 9-38 26z" fill="#1b2145"/><path d="M50 66q10-14 22-7t22-6q13 9 3 22t-18 13-20 12-25-8 16-26z" fill="#ffd23f"/><circle cx="76" cy="72" r="8" fill="#1b2145"/>',
  violin: '<path d="M88 46l46-32 5 8-46 32z" fill="#1b2145"/><path d="M40 72q4-18 20-14 2-14 20-16t18 16-10 18q2 16-16 20-4 14-22 10T40 72z" fill="#c9443d"/><path d="M58 84l70-60" stroke="#fff" stroke-width="2"/><path d="M26 34l92 66" stroke="#1b2145" stroke-width="4"/>',
  khlui: '<path d="M18 92L132 26l9 15L27 107z" fill="#e2b45c"/><g fill="#1b2145"><circle cx="58" cy="80" r="4"/><circle cx="70" cy="73" r="4"/><circle cx="82" cy="66" r="4"/><circle cx="96" cy="58" r="4"/><circle cx="108" cy="51" r="4"/></g>',
  harmonica: '<rect x="18" y="46" width="124" height="50" rx="12" fill="#cfd6e6"/><rect x="18" y="62" width="124" height="18" fill="#1b2145"/><g fill="#ffd23f"><path d="M28 65h9v12h-9zM43 65h9v12h-9zM58 65h9v12h-9zM73 65h9v12h-9zM88 65h9v12h-9zM103 65h9v12h-9zM118 65h9v12h-9z"/></g>',
  trumpet: '<path d="M16 64h86q22 0 38-24v62q-16-24-38-24H16z" fill="#ffc21a"/><path d="M52 74v18q0 10 10 10h26q10 0 10-10V74" fill="none" stroke="#e5a01e" stroke-width="7"/><path d="M58 42h9v24h-9zM72 42h9v24h-9zM86 42h9v24h-9z" fill="#1b2145"/>',
  ranat: '<path d="M14 58q66 40 132 0l-10 44H24z" fill="#8a4b2f"/><g fill="#ffcf8a"><path d="M20 48h12v36H20zM36 54h12v36H36zM52 59h12v34H52zM68 61h12v32H68zM84 60h12v31H84zM100 56h12v31h-12zM116 50h12v30h-12z"/></g>',
  kalimba: '<rect x="36" y="22" width="88" height="88" rx="18" fill="#43b873"/><circle cx="80" cy="88" r="11" fill="#1b2145"/><g fill="#fff"><path d="M48 32h7v24h-7zM59 32h7v32h-7zM70 32h7v40h-7zM81 32h7v42h-7zM92 32h7v34h-7zM103 32h7v26h-7z"/></g>',
};
const iconSVG = (id) => `<svg viewBox="0 0 160 124" aria-hidden="true">${ICON[id]}</svg>`;
