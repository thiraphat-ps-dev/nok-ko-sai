/* The street. Five wires are a real staff: a bird's body is the notehead, its tail is the stem. */
const INK = '#1b2145', ROOF = '#24305e';
const LETTERS = ['c', 'd', 'e', 'f', 'g', 'a', 'b', 'C', 'D', 'E'], MIDI = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76];
const NAMES = ['โด', 'เร', 'มี', 'ฟา', 'ซอล', 'ลา', 'ที', 'โด', 'เร', 'มี'];
const COLORS = ['#f0525e', '#ff8a3d', '#ffd23f', '#43b873', '#2f9bea', '#7666ea', '#dd66c0', '#f0525e', '#ff8a3d', '#ffd23f'];
const sag = (x) => 30 * Math.abs(Math.sin((Math.PI * (x - 40)) / 1160));
const yOf = (step, x) => 352 - (step - 2) * 21 + sag(x);
const wire = (y, a = -1200, b = 2400) => { const n = Math.ceil((b - a) / 40); return `<path class="wire" d="M${a} ${y + sag(a)}${Array.from({ length: n }, (_, i) => { const x = a + ((b - a) * (i + 1)) / n; return `L${x.toFixed(1)} ${(y + sag(x)).toFixed(1)}`; }).join('')}"/>`; };
const pole = (x) => `<path d="M${x} 96h26v600h-26z" fill="#8b93a8"/><path d="M${x - 34} 122h94v12h-94zM${x - 34} 336h94v12h-94z" fill="#6d758c"/>`;
/* cls: ghost = outline of the bird that should land here */
function birdSVG(step, beats = 1, { sharp, cls = '', stem = true, up = false } = {}) {
  const g = cls.includes('ghost'), c = g ? INK : COLORS[step], down = step >= 6 && !up, open = beats >= 2, dot = beats === 1.5 || beats === 3, tail = stem && beats < 4;
  const y1 = down ? 4 : -4, y2 = down ? 104 : -104, f = down ? -1 : 1;
  return `${sharp ? `<text x="${down ? -62 : -66}" y="14" font-family="Noto Music" font-size="46" fill="${INK}">♯</text>` : ''}<g class="b ${cls}"><g transform="scale(${down ? -0.88 : 0.88} .88)">
    ${tail ? `<path d="M21 ${y1}V${y2}" stroke="${c}" stroke-width="8" stroke-linecap="round"/>` : ''}${tail && beats === 0.5 ? `<path d="M21 ${y2}q3 ${20 * f} 20 ${32 * f}q12 ${10 * f} 5 ${32 * f}q-1 ${-20 * f} -25 ${-26 * f}z" fill="${c}"/>` : ''}
    <ellipse rx="27" ry="19" transform="rotate(${down ? 20 : -20})" fill="${g ? 'none' : open ? '#fff' : c}" stroke="${c}" stroke-width="${open ? 7 : 4}" ${g ? 'stroke-dasharray="7 6"' : ''}/>
    ${g ? '' : `<path d="M-24 2l-19 5 17 7z" fill="${INK}"/><circle cx="-11" cy="-3" r="7.5" fill="#fff"/><circle cx="-13" cy="-3" r="3.6" fill="${INK}"/>`}</g>${dot ? `<path d="M34 6q5 -9 10 0t10 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : ''}</g>`;
}
const at = (x, y, html, extra = '') => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" ${extra}>${html}</g>`;
const ledge = (step, x) => (step === 0 ? `<path class="wire" d="M${x - 36} ${yOf(0, x)}h72"/>` : '');
const catSVG = `<g id="cat" transform="translate(1100 424) scale(.9)"><path d="M-30 52q-6-52 14-62l-4-26 16 12h16l16-12-4 26q20 12 14 62z" fill="${INK}"/><path d="M36 48q34 0 26-38" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="-5" cy="-10" r="7" fill="#ffd23f"/><circle cx="14" cy="-10" r="7" fill="#ffd23f"/><g id="pup"><circle cx="-5" cy="-10" r="3"/><circle cx="14" cy="-10" r="3"/></g></g>`;
const roofs = (dx) => `<g transform="translate(${dx} 0)"><path d="M0 470h150v-46h120v46h90l70-60 70 60h130v-30h180v30h60l80-66 80 66h170v400H0z" fill="${ROOF}"/><path d="M180 440h22v18h-22zM220 440h22v18h-22zM690 456h26v18h-26zM740 456h26v18h-26z" fill="#ffd23f"/><path d="M770 392h60v38h-60zM778 430h6v14h-6zM816 430h6v14h-6z" fill="${ROOF}"/></g>`;
const streetSVG = (staff = true) => `<circle cx="930" cy="172" r="60" fill="#fff6c9"/>${roofs(-1200)}${roofs(0)}${roofs(1200)}${catSVG}
  ${staff ? `${pole(-1160)}${pole(27)}${pole(1187)}${[2, 4, 6, 8, 10].map((n) => wire(352 - (n - 2) * 21)).join('')}<text x="98" y="384" font-family="Noto Music" font-size="172" fill="${INK}">𝄞</text>` : ''}
  <g id="bars"></g><g id="birds"></g><g id="now"></g><g id="oops"></g>`;
/* the rhythm wheel: an old satellite dish */
const DX = 600, DY = 268, RAD = [168, 134, 100, 66], BEAT = ['1', 'และ', '2', 'และ', '3', 'และ', '4', 'และ'];
const spot = (r, i, x = DX, y = DY) => { const a = (i * Math.PI) / 4; return [x + r * Math.sin(a), y - r * Math.cos(a)]; };
const poly = (set, r, x, y) => [...set].sort((a, b) => a - b).map((i) => spot(r, i, x, y).map((v) => v.toFixed(1)).join()).join(' ');
const dishSVG = () => `<path d="M588 450l-46 120h116l-46-120z" fill="#6d758c"/><circle cx="${DX}" cy="${DY}" r="222" fill="${INK}"/><circle cx="${DX}" cy="${DY}" r="213" fill="none" stroke="#3a4478" stroke-width="3" stroke-dasharray="3 7"/>
  ${RAD.map((r) => `<circle cx="${DX}" cy="${DY}" r="${r}" fill="none" stroke="#3a4478" stroke-width="2"/>`).join('')}
  ${BEAT.map((l, i) => { const [x, y] = spot(196, i); return `<text x="${x}" y="${y + (i % 2 ? 5 : 9)}" text-anchor="middle" font-size="${i % 2 ? 15 : 26}" font-weight="800" fill="${i % 2 ? '#aab2dc' : '#fff'}">${l}</text>`; }).join('')}
  ${RINGS.map((q, k) => `<polygon id="p${k}" fill="${q.color}" fill-opacity=".16" stroke="${q.color}" stroke-width="5" stroke-linejoin="round"/>`).join('')}
  <path id="hand" d="M${DX} ${DY}V${DY - 180}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  ${RINGS.map((q, k) => `<g id="g${k}">${BEAT.map((l, i) => { const [x, y] = spot(RAD[k], i); return `<g class="slot" data-k="${k}" data-i="${i}" role="button" tabindex="0" aria-label="${q.name} ${l}${i % 2 ? ` หลัง ${(i + 1) / 2}` : ''}" aria-pressed="false" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${k === 3 ? 22 : 17}" fill="transparent"/><g class="dot"><circle class="c" r="7" fill="${INK}" stroke="${q.color}" stroke-width="2.5"/><g class="face"><path d="M-10 1l-8 2 7 4z" fill="#fff"/><circle cx="-4" cy="-2" r="4" fill="#fff"/><circle cx="-5" cy="-2" r="2" fill="${INK}"/></g></g></g>`; }).join('')}</g>`).join('')}
  <circle cx="${DX}" cy="${DY}" r="36" fill="#a9dcea"/><text id="mid" x="${DX}" y="${DY + 9}" text-anchor="middle" font-size="26" font-weight="800" fill="${INK}"></text>`;
