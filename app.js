const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* the course is numbered 0-7, instruments go by name */
const lesson = (i) => (Object.hasOwn(LESSONS, i) && i !== 'length' ? LESSONS[i] : null) || INSTRUMENTS.find((x) => x.id === i);
const courseDone = () => LESSONS.filter((_, i) => save.done[i] !== undefined).length;

/* ---------- save: done[lesson] = fewest fallen birds, tune = 16 characters ---------- */
const KEY = 'nok-ko-sai'; let save = { v: 1, done: {}, tune: '', aid: true };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { for (const k in s.done) if (lesson(k) && s.done[k] >= 0) save.done[k] = Math.round(Number(s.done[k])); if (/^[0-6]{16}$/.test(s.tune)) save.tune = s.tune; save.aid = s.aid !== false; } } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

/* ---------- notes ---------- */
const LEN = { '': 1, '/': 0.5, '.': 1.5, 2: 2, 3: 3, 4: 4 };
function parse(text) {
  let t = 0; const notes = [], bars = [0];
  text.split('|').forEach((bar, i) => { if (i) bars.push(t); bar.trim().split(/\s+/).forEach((w) => { const [, l, sharp, len] = w.match(/^([a-gCDE])(#?)([/.234]?)$/), step = LETTERS.indexOf(l); notes.push({ step, sharp: !!sharp, midi: MIDI[step] + (sharp ? 1 : 0), beats: LEN[len], t, bar: i }); t += LEN[len]; }); });
  let wide = 0; const slots = notes.map((n, i) => { if (n.sharp) wide += 0.55; return i + n.bar * 0.3 + wide; }), gap = Math.min(66, 815 / Math.max(1, slots[slots.length - 1])); notes.forEach((n, i) => { n.x = 270 + slots[i] * gap; });
  return { notes, bars, total: t, lines: bars.slice(1).map((b) => { const i = notes.findIndex((n) => n.t === b); return (notes[i - 1].x + notes[i].x) / 2 + 4; }) };
}
const nameOf = (n) => NAMES[n.step] + (n.sharp ? ' ชาร์ป' : '') + (n.step > 6 ? ' สูง' : '');

/* ---------- one lesson at a time ---------- */
let L = null; // { i, step, miss }
let S = null; // the running step: { key(midi, down), space(), ... }
let timers = [], loops = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const every = (fn, ms) => loops.push(setInterval(fn, ms));
function clear() { const sc = $('#scene'); sc.onpointerdown = sc.onpointermove = sc.onpointerup = sc.onpointercancel = sc.onpointerleave = null; timers.forEach(clearTimeout); loops.forEach(clearInterval); timers = []; loops = []; hush(); S = null; pad = null; }
const say = (h) => ($('#msg').innerHTML = h);
/* buttons in the header: [label, fn, kind, key] */
function acts(list) { $('#acts').innerHTML = list.map(([l, , k = 'alt', key], i) => `<button class="btn ${k === 'main' ? 'go' : k}" ${k === 'main' ? 'data-main' : ''} data-a="${i}" ${key ? `data-key="${key}"` : ''}>${l}${k === 'main' ? '<kbd>Enter</kbd>' : key ? `<kbd>${key.replace('Key', '')}</kbd>` : ''}</button>`).join(''); $$('#acts button').forEach((b) => (b.onclick = () => { b.blur(); list[+b.dataset.a][1](); })); }

/* camera: the whole street when it fits, otherwise follow the current bird */
let cam = null, want = 600, vh = [400, 560];
function frame() {
  const r = $('#scene').getBoundingClientRect(); if (!r.width || !r.height) return; const need = (1200 * r.height) / r.width, h = Math.max(clamp(need, vh[0], vh[1]), ((vh[3] || 0) * r.height) / r.width), w = (h * r.width) / r.height;
  const tx = w >= 1200 ? 600 - w / 2 : clamp(want - w * (vh[3] ? 0.5 : 0.45), 0, 1200 - w); cam = cam === null || w >= 1200 ? tx : cam + (tx - cam) * 0.16; if (Math.abs(tx - cam) < 0.3) cam = tx;
  $('#s').setAttribute('viewBox', `${cam.toFixed(1)} ${(vh[2] || 505) - h} ${w.toFixed(1)} ${h.toFixed(1)}`);
}
(function loop() { if (!$('#play').hidden) { frame(); S?.frame?.(); } requestAnimationFrame(loop); })();
const look = (x) => { want = x; $('#pup')?.setAttribute('transform', `translate(${clamp((x - 1110) / 300, -3, 1).toFixed(1)} -1)`); };

/* ---------- piano ---------- */
const WHITE = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'], BLACK = { 0: 'KeyW', 1: 'KeyE', 3: 'KeyT', 4: 'KeyY', 5: 'KeyU', 7: 'KeyO', 8: 'KeyP' };
const PC = {}; WHITE.forEach((c, i) => (PC[c] = MIDI[i])); Object.entries(BLACK).forEach(([i, c]) => (PC[c] = MIDI[i] + 1));
/* the piano, or whatever instrument this lesson is about */
function hands() { const p = PADS[L.i]; if (p) p(); else piano(); }
function piano({ keys = 8, black = false } = lesson(L.i)) {
  $('#pad').innerHTML = `<div class="piano">${Array.from({ length: keys }, (_, i) => `<button class="w" data-m="${MIDI[i]}" style="--c:${COLORS[i]}">${NAMES[i]}<small>${WHITE[i] === 'Semicolon' ? ';' : WHITE[i][3]}</small></button>`).join('')}
    ${black ? Object.entries(BLACK).filter(([i]) => +i < keys - 1).map(([i, c]) => `<button class="bk" data-m="${MIDI[i] + 1}" aria-label="${NAMES[i]} ชาร์ป" style="--c:${COLORS[i]};left:calc(${((+i + 1) * 100) / keys}% - ${31 / keys}%);width:${62 / keys}%">${c[3]}</button>`).join('') : ''}</div>`;
  const held = new Map(), p = $('.piano');
  p.onpointerdown = (e) => { const k = e.target.closest('[data-m]'); if (!k) return; e.preventDefault(); held.set(e.pointerId, +k.dataset.m); p.setPointerCapture?.(e.pointerId); press(+k.dataset.m, true); };
  p.onpointerup = p.onpointercancel = (e) => { if (held.has(e.pointerId)) { press(held.get(e.pointerId), false); held.delete(e.pointerId); } };
  p.onclick = (e) => { if (e.detail === 0) { const k = e.target.closest('[data-m]'); if (k) { press(+k.dataset.m, true); setTimeout(() => press(+k.dataset.m, false), 150); } } };
}
function press(m, down) { const k = $(`[data-m="${m}"]`); if (!k) return; k.classList.toggle('on', down); if (down) sing(m); S?.key?.(m, down); }
const tip = (m) => { if (pad) return pad.tip(m); $$('.tip').forEach((e) => e.classList.remove('tip')); if (m) $(`[data-m="${m}"]`)?.classList.add('tip'); };

/* ---------- the helper: shows every key in advance, sets the fingers, never blocks the way. On until switched off ---------- */
const touch = matchMedia('(pointer:coarse)').matches;
const keyCap = (n) => { const c = pad ? !pad.auto && pad.plan(n.midi)[0] : Object.keys(PC).find((k) => PC[k] === n.midi); return touch || !c ? NAMES[n.step] + (n.sharp ? '♯' : '') : c === 'Semicolon' ? ';' : c.replace(/Key|Digit/, ''); };
function caps(P, pos) { return P.notes.map((n, i) => { const w = Math.min(44, Math.max(24, (P.notes[i + 1]?.x ?? n.x + 60) - n.x - 4)); return `<g opacity="${i < pos ? 0.3 : 1}"><rect x="${n.x - w / 2}" y="455" width="${w}" height="38" rx="8" fill="${i === pos ? '#ffd23f' : '#fff'}"/><text x="${n.x}" y="482" text-anchor="middle" font-size="${Math.min(24, w * (keyCap(n).length > 2 ? 0.44 : 0.62))}" font-weight="700" fill="${INK}">${keyCap(n)}</text></g>`; }).join(''); }
const aidLabel = () => { $('#aid').textContent = `ตัวช่วย ${save.aid ? 'เปิด' : 'ปิด'}`; $('#aid').setAttribute('aria-pressed', save.aid); };
$('#aid').onclick = () => { $('#aid').blur(); save.aid = !save.aid; store(); aidLabel(); const s = L && lesson(L.i).steps[L.step]; if (s) runStep(s); };
$('#skip').onclick = () => { $('#skip').blur(); if (L && $('#card').hidden) { L.skip++; nextStep(); } };

/* ---------- lesson flow ---------- */
function openLesson(i) {
  clear(); L = { i, step: -1, miss: 0, skip: 0 }; $('#opt').hidden = false; aidLabel(); const l = lesson(i), nth = LESSONS.indexOf(l); voice = VOICES[i] || sing; showPlay(); scrollTo(0, 0); cam = null; want = 270; vh = [400, 560];
  $('#ttl').textContent = l.title; $('#s').innerHTML = streetSVG(); $('#pad').innerHTML = ''; say(''); acts([]); dots();
  card(`<div class="in"><p class="sub">${nth < 0 ? 'เครื่องดนตรีในซอย' : `บทที่ ${nth + 1} จาก ${LESSONS.length}`}</p>${nth < 0 ? `<div class="pic">${iconSVG(i)}</div>` : ''}<h2>${l.title}</h2><p>${l.intro}</p><div class="a"><button class="btn go" data-main>เริ่มเลย<kbd>Enter</kbd></button></div></div>`);
  $('#card [data-main]').onclick = () => { audio(); closeCard(); nextStep(); };
}
const dots = () => ($('#dots').innerHTML = lesson(L.i).steps.map((_, k) => `<i class="${k <= L.step ? 'on' : ''}"></i>`).join(''));
function nextStep() { clear(); L.step++; const s = lesson(L.i).steps[L.step]; if (!s) return finish(); dots(); runStep(s); }
function runStep(s) { clear(); $('#ttl').textContent = s.name || lesson(L.i).title; vh = [400, 560]; ({ ear, song, wheel, tap, chord, compose, beat, open: openStrings, fret, jam })[s.type](s); }
function card(h) { $('#card').innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${h}</div>`; $('#card').hidden = false; $('#card [data-main]')?.focus({ preventScroll: true }); }
const closeCard = () => { $('#card').hidden = true; $('#card').innerHTML = ''; };
/* only one street exists at a time: its groups are found by id */
function showPlay() { $('#home').hidden = true; $('#home').innerHTML = ''; $('#play').hidden = false; }
function finish() {
  const { i, miss } = L, l = lesson(i), first = save.done[i] === undefined; if (first || miss < save.done[i]) save.done[i] = miss; store(); chirp(); const skip = L.skip;
  const list = LESSONS[i] ? LESSONS.map((_, k) => k) : INSTRUMENTS.map((x) => x.id), n = list[list.indexOf(i) + 1], more = n !== undefined, all = LESSONS[i] && courseDone() === LESSONS.length;
  card(`${LESSONS[i] ? `<svg viewBox="0 110 1200 330" aria-hidden="true">${homeBirds(i)}</svg>` : `<div class="pic">${iconSVG(i)}</div>`}<div class="in"><h2>${skip ? 'จบบทแล้ว' : miss ? `นกร่วง ${miss} ตัว แต่กลับมาครบ` : 'ไม่มีนกร่วงเลย'}</h2><p>${l.end}</p>${save.aid && !skip && !miss ? '<p>ถ้าเริ่มง่ายไป ลองปิดตัวช่วยที่มุมขวาบนแล้วเล่นอีกรอบ</p>' : ''}${all && first ? '<p><b>ครบแปดตัวแล้ว กลับไปหน้าแรกแล้วลองให้ทั้งฝูงร้องไล่กันดู</b></p>' : ''}
    <div class="a"><button class="btn go" data-main>${more ? `ต่อไป ${lesson(n).title}` : 'กลับหน้าแรก'}<kbd>Enter</kbd></button><button class="btn alt" data-key="KeyR" id="again">เล่นอีกรอบ<kbd>R</kbd></button>${more ? '<button class="btn alt" id="hm">หน้าแรก</button>' : ''}</div></div>`);
  $('#card [data-main]').onclick = () => (more ? openLesson(n) : home()); $('#again').onclick = () => openLesson(i); if (more) $('#hm').onclick = home;
}

/* ---------- song: birds land one by one ---------- */
const put = (n, cls, x = n.x) => ledge(n.step, x) + at(x, yOf(n.step, x), birdSVG(n.step, n.beats, { sharp: n.sharp, cls }));
function sheet(P) { $('#s').innerHTML = streetSVG(); $('#bars').innerHTML = P.lines.map((x) => `<path class="wire" d="M${x} ${yOf(10, x)}V${yOf(2, x)}"/>`).join(''); }
/* play the tune with the birds hopping; returns its length in ms */
function perform(P, o, backing) {
  const q = 60 / (o.bpm || 108), T0 = now() + 0.15, hop = $$('#birds .b');
  P.notes.forEach((n, i) => { voice(n.midi, T0 + n.t * q, n.beats * q * 0.94); later(() => { const b = hop[i]; if (!b) return; b.setAttribute('class', 'b'); b.getBoundingClientRect(); b.setAttribute('class', 'b sing'); look(n.x); }, 150 + n.t * q * 1000); });
  if (backing) P.bars.forEach((t, k) => { const c = o.chords[k], len = ((P.bars[k + 1] ?? P.total) - t) * q; if (!c) return; CHORDS[c].split(' ').forEach((l) => hum(MIDI[LETTERS.indexOf(l)] - 12, T0 + t * q, Math.max(len, 1))); for (let b = 0; b < len / q; b += 2) drum(3, T0 + (t + b) * q, BASS[c]); });
  return 150 + P.total * q * 1000;
}
function song(o) {
  const P = parse(o.notes), blind = o.blind; const aid = save.aid, ahead = aid && !blind; let pos = 0, miss = 0, playing = false, hold = null; sheet(P); hands(); say(ahead && pad?.auto ? `นิ้วขยับให้เอง กด${pad.verb}อย่างเดียว แล้วดูว่านิ้วเปลี่ยนยังไง` : o.msg);
  if (aid) $$('#pad [data-m]').forEach((k) => k.classList.toggle('far', !P.notes.some((n) => n.midi === +k.dataset.m)));
  const demo = () => { if (playing) return; playing = true; tip(); $('#now').innerHTML = ''; if (!blind) $('#birds').innerHTML = P.notes.map((n) => put(n)).join(''); say(blind ? 'ฟังให้ดี' : 'ดูว่านกตัวไหนร้องตอนไหน'); later(() => { playing = false; pos = 0; $('#birds').innerHTML = ''; say(o.msg); next(); }, perform(P, o) + 350); };
  const btn = () => acts([[blind ? 'ฟังอีกที' : 'ฟังก่อน', demo, 'alt', L.i === 'violin' || L.i === 'harmonica' ? '' : 'KeyR']]);
  const next = () => {
    tip(); const n = P.notes[pos]; look(n.x);
    if (blind && miss < (aid ? 1 : 2)) $('#now').innerHTML = `<text class="ghost" x="${n.x}" y="${yOf(5, n.x)}" text-anchor="middle" font-size="72" font-weight="800" fill="${INK}">?</text>`;
    else { $('#now').innerHTML = (ahead ? `<g opacity=".28">${P.notes.slice(pos + 1).map((m) => put(m, 'ghost still')).join('')}</g>${caps(P, pos)}` : '') + put(n, 'ghost') + (o.hold ? `<rect x="${n.x - 26}" y="436" width="52" height="12" rx="6" fill="#fff"/><rect id="bar" x="${n.x - 26}" y="436" width="0" height="12" rx="6" fill="#ffd23f"/>` : ''); if (aid || o.help || miss > 1 || (!pos && !blind)) tip(n.midi); }
  };
  const land = (n) => { $('#birds').insertAdjacentHTML('beforeend', put(n, 'fly')); pos++; miss = 0; if (pos < P.notes.length) { const m = P.notes[pos]; if (ahead) { if (!o.hold && !pad?.auto) say(`ต่อไป ${nameOf(m)}${touch ? '' : ` กด ${keyCap(m)}`}`); } else if (!o.hold && !blind) say(m.midi === n.midi ? 'ตัวต่อไปเกาะที่เดิม เสียงเดิม' : m.midi > n.midi ? 'ตัวต่อไปเกาะสูงขึ้น เสียงสูงขึ้น' : 'ตัวต่อไปเกาะต่ำลง เสียงต่ำลง'); return next(); }
    $('#now').innerHTML = ''; tip(); playing = true; later(chirp, 250);
    if (!o.chords) { say(blind ? 'หูดีมาก จับได้ครบ' : 'เกาะครบแล้ว'); return later(nextStep, 1300); }
    say(`ครบฝูงแล้ว ฟัง ${o.name} ที่คุณเล่น${o.chords.some(Boolean) ? ' มีวงมาช่วยด้วย' : ''}`); acts([['ไปต่อ', nextStep, 'main'], ['เล่นท่อนนี้อีก', () => runStep(o), 'alt', 'KeyR']]); later(() => { perform(P, o, true); }, 900); };
  const fall = (m) => { const n = P.notes[pos], i = MIDI.indexOf(m), step = i >= 0 ? i : MIDI.indexOf(m - 1); if (!miss) L.miss++; miss++; $('#oops').innerHTML = at(n.x, yOf(step, n.x), birdSVG(step, 1, { sharp: i < 0, cls: 'drop' })); const d = Math.abs(m - n.midi);
    say(`นั่น ${nameOf({ step, sharp: i < 0 })} นกเกาะผิดที่เลยร่วง ${blind ? '' : d === 1 ? 'ใกล้มาก ' : ''}${pad ? `ต้องเป็น ${nameOf(n)} ซึ่ง${m > n.midi ? 'ต่ำกว่า' : 'สูงกว่า'}` : `ลองขยับไปทาง${m > n.midi ? 'ซ้าย ให้ต่ำลง' : 'ขวา ให้สูงขึ้น'}`}${blind && miss > 1 ? ' เปิดไฟให้ดูตัวนี้หนึ่งตัว' : ''}`); next(); };
  S = {
    want: () => (playing || pos >= P.notes.length ? null : P.notes[pos]),
    key(m, down) {
      if (playing) return; const n = P.notes[pos];
      if (!down) { if (hold && hold.m === m) { const early = (performance.now() - hold.t) / hold.ms; hold = null; if (aid && early > 0.5) return land(n); $('#bar').setAttribute('width', 0); if (!miss) L.miss++; miss++; say(n.beats > 1 ? 'ปล่อยเร็วไป ตัวนี้ร้องยาว กดค้างจนแถบเต็ม' : 'ปล่อยเร็วไปนิด รอให้แถบเต็มก่อน'); } return; }
      if (m !== n.midi) { hold = null; return fall(m); } if (!o.hold) return land(n); $('#oops').innerHTML = ''; hold = { m, t: performance.now(), ms: (n.beats * 60000) / o.bpm };
    },
    frame() { if (!hold) return; const f = (performance.now() - hold.t) / hold.ms; $('#bar').setAttribute('width', Math.min(1, f) * 52); if (f >= 0.92) { hold = null; land(P.notes[pos]); } },
  };
  btn(); if (blind) later(demo, 500); else next();
}

/* ---------- ear: birds sing in the dark ---------- */
function ear(o) {
  let k = 0, lock = true, missed = false; const last = o.pairs[0].split(' ').length > 2; $('#pad').innerHTML = `<div class="row">${o.opts.map((t, i) => `<button class="btn go" data-o="${i}" data-key="Digit${i + 1}">${t}<kbd>${i + 1}</kbd></button>`).join('')}</div>`;
  const P = () => parse(o.pairs[k]).notes.map((n, i, a) => ({ ...n, x: 600 + (i - (a.length - 1) / 2) * 170 }));
  const listen = () => { const ns = P(); lock = true; sheet({ lines: [] }); look(600); $('#birds').innerHTML = ns.map((n) => `<g class="b">${at(n.x, 300, `<circle r="44" fill="${INK}"/><circle cx="-14" cy="-6" r="9" fill="#fff"/><circle cx="14" cy="-6" r="9" fill="#fff"/><circle cx="-14" cy="-6" r="4" fill="${INK}"/><circle cx="14" cy="-6" r="4" fill="${INK}"/>`)}</g>`).join('');
    say(`${o.ask} (ข้อ ${k + 1} จาก ${o.pairs.length})`); ns.forEach((n, i) => { sing(n.midi, now() + 0.3 + i * 0.7, 0.6); later(() => $$('#birds .b')[i]?.setAttribute('class', 'b sing'), 300 + i * 700); }); later(() => (lock = false), 300 + (ns.length - 1) * 700); };
  const right = () => { const n = P(); return n[n.length - 1].midi > n[0].midi ? 1 : 0; };
  const answer = (i) => { if (lock) return; const ok = i === right(), ns = P(); if (!ok) { chirp(false); if (!missed) L.miss++; missed = true; say('ยังไม่ใช่ ฟังอีกรอบ ลองฮัมตามเบา ๆ จะรู้สึกว่าเสียงขึ้นหรือลง'); lock = true; return later(listen, 1700); }
    lock = true; chirp(); $('#birds').innerHTML = ns.map((n) => put(n, 'fly')).join(''); say(last ? (right() ? 'ใช่ บินขึ้น ไฟมาแล้วเห็นไหมว่าเกาะไล่ขึ้นไป' : 'ใช่ บินลง ไฟมาแล้วเห็นไหมว่าเกาะไล่ลงมา') : `ใช่ ${o.opts[i]}เสียงสูงกว่า ไฟมาแล้วเห็นไหมว่าเกาะสูงกว่าจริง`);
    later(() => { missed = false; k++; k < o.pairs.length ? listen() : nextStep(); }, 1900); };
  S = { right, ready: () => !lock }; $$('[data-o]').forEach((b) => (b.onclick = () => answer(+b.dataset.o))); acts([['ฟังอีกที', () => { if (!lock) listen(); }, 'alt', 'KeyR']]); listen();
}

/* ---------- rhythm dish ---------- */
const BAND = ['C', 'G', 'Am', 'F'];
/* shared look-ahead clock: fn(step, time) twice per beat */
function clock(bpm, fn) { const d = 30 / bpm, t0 = now() + 0.12; let k = 0; every(() => { while (t0 + k * d < ac.currentTime + 0.13) { fn(k, t0 + k * d); k++; } }, 25); return { at: () => (ac.currentTime - t0) / d }; }
const soon = (T, fn) => later(fn, Math.max(0, (T - ac.currentTime) * 1000));
function wheel() {
  const on = RINGS.map(() => new Set()); let lv = 0, c; $('#s').innerHTML = streetSVG(false) + dishSVG(); look(600); vh = [470, 560, 525, 470]; acts([]); $('#cat').remove();
  $('#pad').innerHTML = `<div class="row">${RINGS.map((q, k) => `<div class="ring" id="r${k}"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="21" fill="${INK}"/><polygon points="${poly(q.want, 16, 22, 22)}" fill="none" stroke="${q.color}" stroke-width="3.5" stroke-linejoin="round"/></svg><div>${q.name}<span>${q.goal}</span></div></div>`).join('')}</div>`;
  const draw = () => RINGS.forEach((q, k) => { $('#p' + k).setAttribute('points', poly(on[k], RAD[k])); $('#g' + k).setAttribute('class', lv < 4 && k > lv ? 'dim' : ''); $('#r' + k).className = `ring${k < lv ? ' ok' : k === lv ? ' on' : ''}`; $$(`.slot[data-k="${k}"]`).forEach((e) => { const y = on[k].has(+e.dataset.i); e.setAttribute('class', `slot${y ? ' set' : save.aid && k === lv && q.want.includes(+e.dataset.i) ? ' hint' : ''}`); e.setAttribute('aria-pressed', y); $('.c', e).setAttribute('fill', y ? q.color : INK); }); });
  const start = () => { c = clock(112, (s, T) => { const i = s % 8, ch = BAND[Math.floor(s / 8) % 4]; RINGS.forEach((_, k) => { if (!on[k].has(i)) return; drum(k, T, BASS[ch]); soon(T, () => { const e = $(`.slot[data-k="${k}"][data-i="${i}"] .dot`); if (e) { e.setAttribute('class', 'dot'); e.getBoundingClientRect(); e.setAttribute('class', 'dot pop'); } }); });
    if (lv === 4) { if (i === 0 || i === 3) CHORDS[ch].split(' ').forEach((l) => hum(MIDI[LETTERS.indexOf(l)], T, 0.6)); if (!i) soon(T, () => $('#mid') && ($('#mid').textContent = ch)); } else if (i % 2 === 0) osc(i ? 900 : 1350, T, 0.04, 0.05, 'square'); }); };
  const tap = (k, i) => {
    if (lv < 4 && k !== lv) return; const s = on[k], q = RINGS[k]; s.has(i) ? s.delete(i) : s.add(i); if (!c) start();
    if (lv < 4) { if (s.size === q.want.length && q.want.every((x) => s.has(x))) { lv++; chirp(); if (lv < 4) say(RINGS[lv].text); else { say('ได้บีตเต็มวงแล้ว คอร์ดเข้ามาเล่นด้วย ทีนี้ย้ายจุดไหนก็ได้ ลองทำรูปอื่นแล้วฟังว่าเพลงเปลี่ยนไปยังไง'); acts([['ไปต่อ', nextStep, 'main']]); } }
      else if (s.has(i) && !q.want.includes(i)) { L.miss++; say(`จุดนี้คือ "${BEAT[i]}"${i % 2 ? ` หลังจังหวะ ${(i + 1) / 2}` : ''} ฟังดู แล้วแตะซ้ำเพื่อเอาออก ${q.goal}`); } else say(q.text); }
    draw();
  };
  $$('.slot').forEach((e) => { const go = () => tap(+e.dataset.k, +e.dataset.i); e.onclick = () => { e.blur(); go(); }; /* or Enter would toggle this spot instead of going on */ e.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); go(); } }; });
  S = { frame() { if (c) $('#hand').setAttribute('transform', `rotate(${Math.max(0, (c.at() % 8) * 45).toFixed(1)} ${DX} ${DY})`); } }; say(RINGS[0].text); draw();
}

/* ---------- tap in time: 4 clicks in, then 8 taps; a bird lands early or late of its mark ---------- */
function tap(o) {
  const X = (i) => 300 + i * 100, y = (x) => yOf(4, x), hits = Array(8).fill(null), bpm = o.bpm * (save.aid ? 0.8 : 1), pass = save.aid ? 0 : 5; let c = null, over = false; sheet({ lines: [] }); look(600); say(o.msg);
  $('#bars').innerHTML = hits.map((_, i) => `<path d="M${X(i)} ${y(X(i)) - 76}v150" stroke="#fff" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>`).join('');
  $('#pad').innerHTML = `<div class="row"><button class="btn go" id="hit">เคาะ<kbd>เว้นวรรค</kbd></button></div>`;
  const hit = () => { if (!c || over) return; const b = c.at() / 2 - 4 - (ac.outputLatency || 0) * (bpm / 60), i = Math.round(b); if (i < 0 || i > 7 || hits[i] !== null) return; const off = b - i, x = X(i) + off * 100, good = Math.abs(off) < (save.aid ? 0.3 : 0.2); hits[i] = good; drum(1, now()); $('#birds').insertAdjacentHTML('beforeend', at(x, y(x), birdSVG(good ? 4 : 0, 1, { cls: 'sing' }))); say(good ? 'ตรงเป๊ะ' : off < 0 ? 'เร็วไปนิด รอเสียงติ๊กก่อน' : 'ช้าไปนิด อย่ารอให้ได้ยินแล้วค่อยเคาะ ให้เดาไว้ก่อน'); };
  const begin = () => { c = clock(bpm, (s, T) => { if (s % 2 || s / 2 > 11) return; const b = s / 2; tick(T, b % 4 === 0); soon(T, () => { if (b < 4) say(`เตรียมตัว ${b + 1}`); }); }); acts([]); later(() => { over = true; const n = hits.filter(Boolean).length; L.miss += save.aid ? 0 : 8 - n; if (n >= pass) { chirp(); say(`ตรงจังหวะ ${n} จาก 8 ${n >= 5 ? 'ดีมาก' : 'ไปต่อได้เลย หรือจะลองอีกรอบก็ได้'}`); acts([['ไปต่อ', nextStep, 'main'], ['เคาะอีกรอบ', () => runStep(o), 'alt', 'KeyR']]); } else { say(`ตรงจังหวะ ${n} จาก 8 ต้องได้ 5 ลองผงกหัวตามเสียงติ๊กไปด้วย`); acts([['ลองใหม่', () => runStep(o), 'main']]); } }, 120 + (12.3 * 60000) / bpm); };
  S = { space: hit, beat: () => (c ? c.at() / 2 - 4 : null) }; $('#hit').onpointerdown = (e) => { e.preventDefault(); hit(); }; $('#scene').onpointerdown = () => S?.space?.(); acts([['เริ่ม', begin, 'main']]);
}

/* ---------- chords: three birds on one tail ---------- */
const chordNotes = (c) => CHORDS[c].split(' ').map((l) => LETTERS.indexOf(l));
function chord(o) {
  let k = 0, miss = 0, done = false, got = new Set(); const X = (i) => 600 + (i - (o.list.length - 1) / 2) * 200; sheet({ lines: [] }); piano(); say(o.msg);
  const stack = (c, x, only, cls) => chordNotes(c).filter(only).map((s) => ledge(s, x) + at(x, yOf(s, x), birdSVG(s, 2, { cls, stem: false, up: true }))).join('');
  const tail = (c, x) => { const n = chordNotes(c); return `<path d="M${x + 20} ${yOf(n[0], x) - 6}V${yOf(n[2], x) - 92}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`; };
  const show = () => { const c = o.list[k], x = X(k); look(x); $('#now').innerHTML = `<text x="${x}" y="490" text-anchor="middle" font-size="42" font-weight="800" fill="#fff">${c}</text>` + stack(c, x, (s) => !got.has(MIDI[s]), 'ghost') + stack(c, x, (s) => got.has(MIDI[s]), ''); tip(); if (save.aid || k === 0 || miss > 0) chordNotes(c).forEach((s) => { if (!got.has(MIDI[s])) $(`[data-m="${MIDI[s]}"]`).classList.add('tip'); }); };
  const strum = (c, T, len) => chordNotes(c).forEach((s, i) => sing(MIDI[s], T + i * 0.025, len, 0.2));
  const band = () => { const d = 30 / 108; let bar = -1; acts([['ไปต่อ', nextStep, 'main']]); clock(108, (s, T) => { const i = s % 8, b = Math.floor(s / 8) % 4, c = o.list[b]; RINGS.forEach((q, r) => { if (q.want.includes(i)) drum(r, T, BASS[c]); }); if (i === 0 || i === 3) strum(c, T, d * 2); if (i === 0) soon(T, () => { $$('#birds > g').forEach((g, n) => $$('.b', g).forEach((e) => e.setAttribute('class', `b ${n === b ? 'sing' : ''}`))); }); }); };
  S = { want: () => (done ? null : chordNotes(o.list[k]).map((s) => MIDI[s]).find((m) => !got.has(m)) ?? null), key(m, down) {
    if (!down || done) return; const c = o.list[k], ok = chordNotes(c).some((s) => MIDI[s] === m);
    if (!ok) { if (!miss) L.miss++; miss++; $('#oops').innerHTML = at(X(k), yOf(MIDI.indexOf(m), X(k)), birdSVG(MIDI.indexOf(m), 1, { cls: 'drop' })); say(`${nameOf({ step: MIDI.indexOf(m) })} ไม่อยู่ในคอร์ด ${c} คอร์ดนี้มี ${chordNotes(c).map((s) => NAMES[s]).join(' ')}`); return show(); }
    got.add(m); if (got.size < 3) return show(); const x = X(k); strum(c, now() + 0.12, 1.2); $('#birds').insertAdjacentHTML('beforeend', `<g>${tail(c, x)}${stack(c, x, () => true, 'sing')}<text x="${x}" y="490" text-anchor="middle" font-size="42" font-weight="800" fill="#fff">${c}</text></g>`); $('#now').innerHTML = ''; got = new Set(); miss = 0; k++;
    if (k < o.list.length) { say(`ได้คอร์ด ${c} แล้ว ต่อไปคอร์ด ${o.list[k]}`); return show(); } done = true; tip(); if (o.band) { say('ครบสี่คอร์ด ฟังวงของคุณ เพลงดังหลายเพลงใช้สี่คอร์ดนี้วนทั้งเพลง'); later(band, 1300); } else { say('ครบแล้ว เสียงเต็มขึ้นเยอะเลย'); later(nextStep, 1700); } } };
  acts([]); show();
}

/* ---------- compose: 16 half-beats, 6 pitches that never clash ---------- */
const PENTA = [0, 1, 2, 4, 5, 7]; // tune digit 1-6 -> step; 0 = rest
const packTune = (a) => a.map((v) => (v === null ? 0 : PENTA.indexOf(v) + 1)).join('');
const readTune = (s) => (/^[0-6]{16}$/.test(s) && /[1-6]/.test(s) ? [...s].map((d) => (+d ? PENTA[d - 1] : null)) : null);
function compose(o) {
  let tune = readTune(o.tune || save.tune) || Array(16).fill(null), c = null, cur = -1; const X = (i) => 262 + i * 52; sheet({ lines: [X(8) - 26] }); look(262); vh = [400, 560];
  $('#pad').innerHTML = '<div class="row"><button class="btn go" id="pl">เล่น<kbd>เว้นวรรค</kbd></button><button class="btn" id="rnd">ให้นกเลือกเอง</button><button class="btn" id="clr">ไล่นกออก</button><button class="btn" id="snd">ส่งเพลงให้เพื่อน</button></div>';
  $('#now').innerHTML = '<rect id="cur" class="cur" y="100" width="52" height="340" rx="8" x="-999"/>' + tune.map((_, i) => PENTA.map((s) => `<rect class="cell" role="button" tabindex="${s === 4 ? 0 : -1}" aria-label="ช่อง ${i + 1} ${NAMES[s]}" data-i="${i}" data-s="${s}" x="${X(i) - 26}" y="${yOf(s, X(i)) - (s === 2 || s === 5 ? 21 : 10.5) + (s === 5 ? 10.5 : 0)}" width="52" height="${s === 2 || s === 4 ? 31.5 : s === 7 || s === 5 ? 31.5 : 21}"/>`).join('')).join('');
  /* narrow screens show part of the wire: drag it sideways */
  let from = null, dragged = false; const sc = $('#scene');
  sc.onpointerdown = (e) => { from = [e.clientX, cam + $('#s').viewBox.baseVal.width * 0.45]; dragged = false; };
  sc.onpointermove = (e) => { if (!from) return; const dx = e.clientX - from[0], v = $('#s').viewBox.baseVal.width; if (Math.abs(dx) > 8) dragged = true; if (dragged && v < 1200) look(clamp(from[1] - (dx * v) / sc.clientWidth, v * 0.45, 1200 - v * 0.55)); };
  sc.onpointerup = sc.onpointercancel = sc.onpointerleave = () => (from = null);
  const draw = (fly) => { $('#birds').innerHTML = tune.map((s, i) => (s === null ? '' : ledge(s, X(i)) + at(X(i), yOf(s, X(i)), birdSVG(s, 0.5, { cls: i === fly ? 'fly' : '' }), `data-b="${i}"`))).join(''); const n = tune.filter((s) => s !== null).length; if (!o.tune) { save.tune = n ? packTune(tune) : ''; store(); } acts(n >= 4 ? [[o.tune ? 'ไปหน้าแรก' : 'เสร็จแล้ว', o.tune ? home : nextStep, 'main']] : o.tune ? [['ไปหน้าแรก', home, 'main']] : []); };
  const stop = () => { loops.forEach(clearInterval); loops = []; hush(); c = null; $('#cur').setAttribute('x', -999); $('#pl').innerHTML = 'เล่น<kbd>เว้นวรรค</kbd>'; };
  const play = () => { if (c) return stop(); $('#pl').innerHTML = 'หยุด<kbd>เว้นวรรค</kbd>'; c = clock(104, (s, T) => { const i = s % 16, ch = BAND[Math.floor(s / 4) % 4]; if (tune[i] !== null) sing(MIDI[tune[i]], T, 0.4); RINGS.forEach((q, k) => { if (k < 3 ? q.want.includes(i % 8) : i % 4 === 0) drum(k, T, BASS[ch]); }); if (i % 4 === 0) CHORDS[ch].split(' ').forEach((l) => hum(MIDI[LETTERS.indexOf(l)] - 12, T, 1)); soon(T, () => { if (!c) return; $('#cur').setAttribute('x', X(i) - 26); look(X(i)); const b = $(`[data-b="${i}"] .b`); if (b) { b.setAttribute('class', 'b'); b.getBoundingClientRect(); b.setAttribute('class', 'b sing'); } }); }); };
  const set = (i, s) => { tune[i] = tune[i] === s ? null : s; if (tune[i] !== null && !c) sing(MIDI[s]); draw(i); };
  $$('.cell').forEach((e) => { const i = +e.dataset.i, s = +e.dataset.s; e.onclick = () => { e.blur(); if (!dragged) set(i, s); }; e.onkeydown = (ev) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key]; if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); set(i, s); } else if (d) { ev.preventDefault(); $(`.cell[data-i="${i + d[0]}"][data-s="${PENTA[PENTA.indexOf(s) + d[1]]}"]`)?.focus(); } }; });
  $('#pl').onclick = play; $('#clr').onclick = () => { tune = Array(16).fill(null); draw(); };
  $('#rnd').onclick = () => { let p = 2; tune = tune.map((_, i) => { if (i % 2 && Math.random() < 0.55) return null; p = clamp(p + Math.floor(Math.random() * 3) - 1, 0, 5); return PENTA[p]; }); tune[0] = 0; tune[14] = 0; tune[15] = null; draw(); if (!c) play(); };
  $('#snd').onclick = async () => { const n = tune.some((s) => s !== null); if (!n) return say('วางนกก่อนสักตัว ยังไม่มีเพลงให้ส่ง'); const url = `${/^http/.test(location.protocol) ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://thiraphat-ps-dev.github.io/nok-ko-sai/'}#tune=${packTune(tune)}`;
    try { if (matchMedia('(pointer:coarse)').matches && navigator.share) await navigator.share({ text: 'ฟังเพลงที่แต่งเองหน่อย', url }); else { await navigator.clipboard.writeText(url); say('คัดลอกลิงก์แล้ว เพื่อนเปิดแล้วได้ยินเพลงนี้เลย'); } } catch (e) { if (e.name !== 'AbortError') say(`คัดลอกไม่ได้ ก๊อปลิงก์นี้แทนนะ ${esc(url)}`); } };
  S = { space: play }; say(o.tune ? 'เพื่อนแต่งเพลงนี้มาให้ กดเล่นได้เลย จะย้ายนกแก้เพลงเพื่อนก็ได้' : 'แตะบนสายเพื่อวางนก แตะซ้ำเพื่อเอาออก จอแคบให้ลากสายไปซ้ายขวา วางอย่างน้อย 4 ตัว'); draw();
}

/* ---------- home: eight lessons are the eight notes of the scale ---------- */
const HX = (i) => 300 + i * 106;
const homeBirds = (fly) => streetSVG() + LESSONS.map((l, i) => { const done = save.done[i] !== undefined; return ledge(i, HX(i)) + `<g class="hb" data-l="${i}" role="button" tabindex="0" aria-label="บทที่ ${i + 1} ${l.title}">${at(HX(i), yOf(i, HX(i)), `<rect x="-46" y="-60" width="92" height="120" fill="transparent"/>${birdSVG(i, 1, { cls: done ? (i === fly ? 'fly' : '') : 'ghost' })}`)}</g>`; }).join('');
function home() {
  clear(); closeCard(); L = null; $('#play').hidden = true; $('#s').innerHTML = ''; $('#home').hidden = false; scrollTo(0, 0); if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  const nx = LESSONS.findIndex((_, i) => save.done[i] === undefined), n = courseDone();
  $('#home').innerHTML = `<div class="hero"><div class="in"><h1>นกเกาะสาย</h1><div><p>เรียนดนตรีจากศูนย์ สายไฟห้าเส้นคือบรรทัดห้าเส้น นกแต่ละตัวคือโน้ตจริง ใช้แค่คีย์บอร์ดหรือนิ้วจิ้มจอ</p>${nx >= 0 ? `<button class="btn go" data-main>${n ? `เรียนต่อ บทที่ ${nx + 1}` : 'เริ่มบทแรก'}<kbd>Enter</kbd></button>` : '<button class="btn go" data-main>ให้ทั้งฝูงร้องไล่กัน<kbd>Enter</kbd></button>'}</div></div>
    <svg viewBox="0 96 1200 390">${homeBirds()}</svg></div>
    <main><ol class="list">${LESSONS.map((l, i) => `<li><button data-go="${i}"><svg viewBox="-60 -40 100 86" aria-hidden="true">${birdSVG(i, 1, { stem: false, cls: save.done[i] === undefined ? '' : '' })}</svg><div><b>${i + 1}. ${l.title}</b><span>${l.sub}</span></div><em>${save.done[i] === undefined ? '' : save.done[i] ? `ร่วง ${save.done[i]} ตัว` : 'เกาะครบ'}</em></button></li>`).join('')}</ol><h2 class="hh">เครื่องดนตรีในซอย</h2><p class="hp">เลือกเครื่องไหนก่อนก็ได้ แต่ละเครื่องเล่นด้วยท่าจริงของมัน อ่านโน้ตไม่เป็นก็เล่นได้ มีตัวช่วยบอกทุกปุ่ม</p><div class="ins">${INSTRUMENTS.map((x) => `<button data-go="${x.id}">${iconSVG(x.id)}<b>${x.title}</b><span>${x.sub}</span>${save.done[x.id] === undefined ? '' : '<em>เล่นเป็นแล้ว</em>'}</button>`).join('')}</div><footer>เสียงทั้งหมดสร้างสดในเบราว์เซอร์ ความคืบหน้าเก็บในเครื่องนี้เท่านั้น</footer></main>`;
  $$('[data-go]').forEach((b) => (b.onclick = () => openLesson(LESSONS[b.dataset.go] ? +b.dataset.go : b.dataset.go)));
  $$('.hb').forEach((g) => { const i = +g.dataset.l; g.onclick = () => openLesson(i); g.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); openLesson(i); } }; });
  $('#home [data-main]').onclick = () => { if (nx >= 0) return openLesson(nx); const T = now() + 0.1; [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0].forEach((s, k) => { sing(MIDI[s], T + k * 0.22, 0.3); later(() => { const b = $$('.hero .hb .b')[s]; if (!b) return; b.setAttribute('class', 'b'); b.getBoundingClientRect(); b.setAttribute('class', 'b sing'); }, 100 + k * 220); }); };
}
$('#back').onclick = home;

/* ---------- keyboard ---------- */
const down = new Set();
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const open = !$('#card').hidden, box = open ? $('#card') : L || S ? $('#play') : $('#home');
  if (e.code === 'Escape') return void home();
  if (/Enter$/.test(e.code)) { const f = document.activeElement; if (f?.matches?.('button:not([data-main])') && box.contains(f) && f.matches(':focus-visible')) return; const b = $('[data-main]', box); if (b) { e.preventDefault(); if (!e.repeat) b.click(); } return; }
  if (!open && pad?.key) { if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; } if (pad.key(e.code, true)) { e.preventDefault(); document.activeElement?.blur?.(); down.add(e.code); return; } }
  if (e.repeat) { if (PC[e.code] || e.code === 'Space') e.preventDefault(); return; }
  if (e.code === 'Space' && !open && S?.space) { e.preventDefault(); document.activeElement?.blur?.(); return S.space(); }
  const b = $(`[data-key="${e.code}"]`, box); if (b) { e.preventDefault(); return b.click(); }
  if (!open && !pad && PC[e.code] && $('.piano')) { e.preventDefault(); down.add(e.code); press(PC[e.code], true); }
});
addEventListener('keyup', (e) => { if (down.delete(e.code)) { if (pad) pad.key(e.code, false); else press(PC[e.code], false); } });
addEventListener('blur', () => { down.forEach((c) => (pad ? pad.key(c, false) : press(PC[c], false))); down.clear(); });

/* a friend's tune in the link */
function start() {
  const m = location.hash.match(/^#tune=([0-6]{16})$/); if (!m || !readTune(m[1])) return home();
  clear(); L = { i: 7, step: 0, miss: 0, skip: 0 }; $('#opt').hidden = true; showPlay(); cam = null; $('#s').innerHTML = streetSVG(); $('#ttl').textContent = 'เพลงจากเพื่อน'; $('#dots').innerHTML = ''; compose({ tune: m[1] });
}
addEventListener('hashchange', () => { if (location.hash) start(); }); start();
