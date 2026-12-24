// To add the finished edit: put the files in media/ and set this to
// {src: 'media/edit.mp4', poster: 'media/cover.jpg'}
const VIDEO = null;

const $ = s => document.querySelector(s), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');
if (!calm) root.classList.add('anim');

// ---------- helpers
const SVG = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, ...kids) => { const n = document.createElementNS(SVG, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.append(...kids); return n; };
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const spread = (r, n, gap, lo, hi, taken = []) => { const out = []; for (let i = 0; out.length < n && i < 9000; i++) { const p = [lo + r() * (hi - lo), lo + r() * (hi - lo)]; if ([...taken, ...out].every(q => dist(p, q) > gap)) out.push(p); } return out; };
const combos = (list, k) => k === 0 ? [[]] : list.flatMap((x, i) => combos(list.slice(i + 1), k - 1).map(c => [x, ...c]));
const press = (node, fn) => { node.addEventListener('click', fn); node.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } }); };

// ---------- video, sound, name
if (VIDEO) { const v = $('#watch video'); v.src = VIDEO.src; v.poster = VIDEO.poster; $('#watch').hidden = false; v.addEventListener('play', () => setSound(false)); }

const track = $('#track'), soundBtn = $('#sound');
let raf = 0;
function beat() { // 120 BPM: the headline glows on each beat
  root.style.setProperty('--pulse', Math.exp(-(track.currentTime * 2 % 1) * 4).toFixed(3));
  raf = requestAnimationFrame(beat);
}
function setSound(on) {
  soundBtn.textContent = 'SOUND: ' + (on ? 'ON' : 'OFF');
  soundBtn.setAttribute('aria-pressed', on);
  cancelAnimationFrame(raf);
  if (on) { track.play().catch(() => setSound(false)); if (!calm) beat(); } else { track.pause(); root.style.setProperty('--pulse', 0); }
}
soundBtn.addEventListener('click', () => setSound(track.paused));

const red = $('#redacted');
red.setAttribute('aria-label', 'Tap to declassify the subject’s name');
red.addEventListener('click', () => { red.classList.add('open'); red.removeAttribute('aria-label'); });

// ---------- game 1: defend the network
(() => {
  const map = $('#df-map'), go = $('#df-go'), say = $('#df-status'), K = 3;
  let seed = 12, sites, dots, shields, over;
  const nearest = (d, up) => up.reduce((m, s) => dist(d, sites[s]) < dist(d, sites[m]) ? s : m, up[0]);
  const cost = up => dots.reduce((t, d) => t + dist(d, sites[nearest(d, up)]), 0);
  const all = () => sites.map((_, i) => i);
  // the attacker checks every combination of unprotected sites and picks the worst one for you
  const attack = safe => combos(all().filter(i => !safe.includes(i)), K).map(hit => ({hit, cost: cost(all().filter(i => !hit.includes(i)))})).reduce((a, b) => b.cost > a.cost ? b : a);
  function start() {
    const r = rng(seed); sites = spread(r, 8, 135, 70, 530); dots = spread(r, 46, 30, 25, 575, sites); shields = []; over = false;
    if (sites.length < 8) { seed++; return start(); }
    map.replaceChildren();
    dots.forEach((d, i) => { const s = sites[nearest(d, all())]; map.append(el('line', {class: 'link', x1: d[0], y1: d[1], x2: s[0], y2: s[1]})); });
    dots.forEach(d => map.append(el('circle', {class: 'cust', cx: d[0], cy: d[1], r: 6})));
    sites.forEach((s, i) => {
      const used = dots.filter(d => nearest(d, all()) === i).length;
      const name = 'ABCDEFGH'[i], g = el('g', {class: 'site', role: 'button', tabindex: 0, 'aria-pressed': false, 'aria-label': `Site ${name}, used by ${used} ${used === 1 ? 'dot' : 'dots'}`, transform: `translate(${s[0]} ${s[1]})`},
        el('circle', {class: 'hit', r: 44}), el('circle', {class: 'ring', r: 43}), el('path', {class: 'shield', d: 'M0-37 32-24V4Q30 26 0 39-30 26-32 4V-24Z'}), el('rect', {x: -20, y: -20, width: 40, height: 40}));
      const t = el('text', {y: 1}); t.textContent = name; g.append(t);
      press(g, () => toggle(i, g)); map.append(g);
    });
    go.setAttribute('aria-disabled', true); say.textContent = 'Tap three sites to protect them.';
  }
  function toggle(i, g) {
    if (over) return;
    if (shields.includes(i)) shields = shields.filter(x => x !== i); else if (shields.length < K) shields.push(i); else { say.textContent = 'All three shields are used. Tap a protected site to take one back.'; return; }
    g.setAttribute('aria-pressed', shields.includes(i)); go.setAttribute('aria-disabled', shields.length < K);
    const left = K - shields.length; say.textContent = left ? `${left} ${left === 1 ? 'shield' : 'shields'} left.` : 'Shields up. Start the attack when you’re ready.';
  }
  go.addEventListener('click', () => {
    if (over || shields.length < K) return;
    over = true; go.setAttribute('aria-disabled', true);
    const base = cost(all()), res = attack(shields), up = all().filter(i => !res.hit.includes(i)), pct = c => Math.round((c / base - 1) * 100);
    const best = combos(all(), K).map(s => ({s, cost: attack(s).cost})).reduce((a, b) => b.cost < a.cost - 1e-9 ? b : a);
    const groups = map.querySelectorAll('.site'), links = map.querySelectorAll('.link');
    res.hit.forEach(i => groups[i].classList.add('gone'));
    dots.forEach((d, i) => { const s = sites[nearest(d, up)], moved = nearest(d, all()) !== nearest(d, up); links[i].classList.toggle('moved', moved); links[i].setAttribute('x2', s[0]); links[i].setAttribute('y2', s[1]); });
    const mine = pct(res.cost), top = pct(best.cost), names = a => a.map(i => 'ABCDEFGH'[i]).sort().join(', ');
    if (res.cost <= best.cost + 1e-6) say.textContent = `They took out ${names(res.hit)}. Travel went up ${mine}%, and no defence does better. Perfect.`;
    else { best.s.forEach(i => groups[i].classList.add('best')); say.textContent = `They took out ${names(res.hit)}. Travel went up ${mine}%. Protecting ${names(best.s)} would have ` + (mine === top ? 'been better by less than one percentage point.' : `kept it to ${top}%.`); }
  });
  $('#df-new').addEventListener('click', () => { seed += 7; start(); });
  start();
})();

// ---------- the exam
(() => {
  const out = $('#ex-out'), bar = $('.bar'), fill = $('.bar i'), btns = [...document.querySelectorAll('.answers button')];
  let hp = 100;
  const show = (word, text, good) => { const s = document.createElement('strong'); s.textContent = word; if (!calm) s.className = 'slam'; out.replaceChildren(s, text); out.classList.toggle('good', good); out.scrollIntoView({block: 'nearest', behavior: calm ? 'auto' : 'smooth'}); };
  const life = v => { hp = v; fill.style.width = v + '%'; bar.setAttribute('aria-label', `Can: yüzde ${v}`); };
  life(100);
  btns.forEach(b => b.addEventListener('click', () => {
    if (b.getAttribute('aria-disabled')) return;
    b.setAttribute('aria-disabled', true);
    if ('ok' in b.dataset) {
      b.classList.add('yes'); btns.forEach(x => x.setAttribute('aria-disabled', true));
      show('DOĞRU.', 'İnternet, birbirine bağlı ağlardan oluşan fiziksel iletişim altyapısıdır. Web ise bu altyapı üzerinden HTTP ile ulaşılan sistem ve içeriktir.', true);
    } else {
      b.classList.add('no'); life(Math.max(4, hp - 32));
      show('YANLIŞ.', hp <= 4 ? 'Geriye tek şık kaldı. Bu sefer olacak.' : 'Bir daha dene.', false);
    }
  }));
})();

// ---------- game 2: the oil run
(() => {
  const map = $('#oil-map'), undo = $('#oil-undo'), say = $('#oil-status'), N = 9;
  const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  let seed = 5, pts, order, route, best, pins;
  const len = o => { const p = [0, ...o, 0]; let t = 0; for (let i = 1; i < p.length; i++) t += dist(pts[p[i - 1]], pts[p[i]]); return t; };
  function shortest() { // exact answer by dynamic programming over subsets of stops
    const full = 1 << N, C = Array.from({length: full}, () => Array(N).fill(Infinity)), P = Array.from({length: full}, () => Array(N).fill(-1));
    for (let i = 0; i < N; i++) C[1 << i][i] = dist(pts[0], pts[i + 1]);
    for (let m = 1; m < full; m++) for (let i = 0; i < N; i++) if (C[m][i] < Infinity) for (let j = 0; j < N; j++) if (!(m >> j & 1)) { const c = C[m][i] + dist(pts[i + 1], pts[j + 1]), q = m | 1 << j; if (c < C[q][j]) { C[q][j] = c; P[q][j] = i; } }
    let m = full - 1, i = 0; for (let j = 1; j < N; j++) if (C[m][j] + dist(pts[j + 1], pts[0]) < C[m][i] + dist(pts[i + 1], pts[0])) i = j;
    const o = []; while (i >= 0) { o.unshift(i + 1); const p = P[m][i]; m ^= 1 << i; i = p; } return o;
  }
  const line = o => o.map(i => pts[i].map(v => v.toFixed(1)).join(' ')).join(' L');
  function start() {
    const r = rng(seed); pts = spread(r, N + 1, 105, 62, 538); order = [];
    if (pts.length <= N) { seed++; return start(); }
    map.replaceChildren();
    for (let i = 1; i < 6; i++) { const a = i * 100 + r() * 30 - 15, b = i * 100 + r() * 30 - 15; map.append(el('line', {class: 'street', x1: 0, y1: a, x2: 600, y2: a - 40}), el('line', {class: 'street', x1: b, y1: 0, x2: b + 40, y2: 600})); }
    best = el('path', {class: 'bestroute'}); route = el('path', {class: 'route'}); map.append(route, best);
    const plant = el('g', {class: 'plant', transform: `translate(${pts[0]})`}, el('rect', {x: -42, y: -21, width: 84, height: 42})), pt = el('text', {y: 1}); pt.textContent = 'PLANT'; plant.append(pt);
    pins = pts.slice(1).map((p, k) => {
      const g = el('g', {class: 'stop', role: 'button', tabindex: 0, 'aria-pressed': false, 'aria-label': `Stop ${k + 1}`, transform: `translate(${p[0]} ${p[1]})`}, el('circle', {class: 'hit', r: 46}), el('circle', {class: 'ring', r: 44}), el('path', {d: 'M0 14C-8 2-22-6-22-22A22 22 0 0 1 22-22C22-6 8 2 0 14Z'}), el('text', {y: -21}));
      press(g, () => tap(k + 1)); return g;
    });
    map.append(...pins, plant); draw();
  }
  function tap(i) { if (order.includes(i) || order.length === N) return; order.push(i); draw(); }
  function draw() {
    const left = N - order.length;
    route.setAttribute('d', 'M' + line([0, ...order, ...(left ? [] : [0])])); best.removeAttribute('d');
    pins.forEach((g, k) => { const n = order.indexOf(k + 1); g.setAttribute('aria-pressed', n >= 0); g.querySelector('text').textContent = n >= 0 ? n + 1 : ''; g.setAttribute('aria-label', `Stop ${k + 1}` + (n >= 0 ? `, number ${n + 1} on your route` : '')); });
    undo.setAttribute('aria-disabled', !order.length);
    if (left) { say.textContent = `${WORDS[left]} ${left === 1 ? 'stop' : 'stops'} to go.`; return; }
    const b = shortest(), over = (len(order) / len(b) - 1) * 100;
    if (over < 0.01) say.textContent = 'Every stop done, and that is the shortest route there is. Perfect.';
    else { best.setAttribute('d', 'M' + line([0, ...b, 0])); say.textContent = `Every stop done. Your route is ${over < 1 ? 'less than 1' : Math.round(over)}% longer than the shortest one, shown as a dotted line.`; }
  }
  undo.addEventListener('click', () => { order.pop(); draw(); });
  $('#oil-new').addEventListener('click', () => { seed += 11; start(); });
  start();
})();

// ---------- 2,521 dots
(() => {
  const c = $('#swarm').getContext('2d'), n = 2521, pick = 1290;
  for (let i = 0; i < n; i++) { const a = i * 2.399963, r = Math.sqrt((i + .5) / n) * 580; if (i === pick) continue; c.fillStyle = '#8c877b'; c.beginPath(); c.arc(600 + Math.cos(a) * r, 600 + Math.sin(a) * r, 5, 0, 7); c.fill(); }
  const a = pick * 2.399963, r = Math.sqrt((pick + .5) / n) * 580, x = 600 + Math.cos(a) * r, y = 600 + Math.sin(a) * r;
  c.fillStyle = c.strokeStyle = '#ffb000'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.beginPath(); c.arc(x, y, 42, 0, 7); c.stroke();
})();

// ---------- the last field: scrolling deletes UNKNOWN, then the real answer lands
if (!calm) {
  const sec = $('#motive'), stick = sec.querySelector('.stick'), unk = $('#unk');
  const update = () => { const b = sec.getBoundingClientRect(), t = Math.min(1, Math.max(0, -b.top / (b.height - innerHeight)));
    unk.textContent = 'UNKNOWN'.slice(0, 7 - Math.min(7, Math.max(0, Math.floor((t - .08) / .05))));
    stick.classList.toggle('filled', t > .5); stick.classList.toggle('done', t > .72); };
  addEventListener('scroll', update, {passive: true}); addEventListener('resize', update); update();
}
