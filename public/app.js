import { T, v, env } from './clay.js';
import { STAGES, grave } from './scenes.js';
import { LINES, POKED } from './lines.js';
import { CONFIG } from './config.js';

const $ = i => document.getElementById(i), still = matchMedia('(prefers-reduced-motion:reduce)').matches, YEARS = 90, q = new URLSearchParams(location.search);
$('me').href = 'https://x.com/' + CONFIG.xHandle; $('me').querySelector('b').textContent = '@' + CONFIG.xHandle; if (CONFIG.githubUrl) { $('gh').href = CONFIG.githubUrl; $('gh').hidden = false; }

/* ---------- His life ---------- */
let S = null, skew = 0, counted = null, memory = null, shownStage = -1;
const now = () => Date.now() + skew, spent = () => S.visits * S.cost, deathAt = () => S.born + S.life - spent();
const ageNow = () => S.died ? YEARS : Math.min(YEARS - .001, Math.max(0, (now() - S.born + spent()) / S.life * YEARS));
const stageOf = a => { let i = 0; STAGES.forEach((s, k) => { if (a >= s.from) i = k; }); return i; };
const cn = (() => { let d; try { d = new Intl.DisplayNames(['en'], { type: 'region' }); } catch { } return c => { try { return c && !/^(XX|T1)$/.test(c) ? (/^(US|GB|NL|PH|AE|DO|CZ|BS|MV)$/.test(c) ? 'the ' : '') + d.of(c) : ''; } catch { return ''; } }; })();
const num = n => n.toLocaleString('en-US'), per = () => S.cost / 1000 + ' seconds', days = ms => Math.round(ms / 864e5);
const date = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const PV = CONFIG.preview || q.has('preview');
if (PV) {
  document.body.classList.add('pv'); $('pv').hidden = false; const el = $('age'); el.value = q.get('age') || 0;
  const set = () => { const a = +el.value, life = 30 * 864e5, visits = Math.round(a * 1180), t = Date.now(); S = { life, cost: 10000, visits, watching: 14, died: a >= YEARS ? t : 0, last: 'BR', you: 'UA', top: [['US', .31], ['BR', .22], ['JP', .13], ['UA', .08], ['IN', .06]].map(([c, k]) => [c, Math.round(visits * k)]).filter(x => x[1]), born: t - (Math.min(a, YEARS) / YEARS * life - visits * 10000) }; $('agev').textContent = Math.floor(a); counted = true; memory = null; news(); draw(); };
  el.oninput = set; queueMicrotask(set);
}
let tries = 0, owe = 0, mine = 'UA'; const mem = {};
function keep(k, v) { mem[k] = v; try { localStorage.setItem('mort-' + k, v); } catch { } } function kept(k) { try { return mem[k] ?? localStorage.getItem('mort-' + k); } catch { return mem[k]; } }
// The moment a visit lands: seconds fly off the clock and he feels it.
function hit(n = 1) { const l = $('left'), i = document.createElement('i'); i.textContent = `\u2212${n * S.cost / 1000} s`; l.querySelector('i')?.remove(); l.append(i); l.classList.remove('hit'); void l.offsetWidth; l.classList.add('hit'); flinch = 3; setTimeout(() => i.remove(), 1500); }
const took = n => { const m = n * S.cost / 6e4; return m < 1 ? n * S.cost / 1000 + ' s' : m < 60 ? Math.round(m) + ' min' : m < 2880 ? (m / 60).toFixed(m < 600 ? 1 : 0).replace('.0', '') + ' h' : (m / 1440).toFixed(1).replace('.0', '') + ' days'; };
function board() { const t = (S.top || []).filter(x => cn(x[0])).slice(0, 3); $('top').hidden = memory !== null || t.length < 2; $('top').replaceChildren(...t.map(([c, n]) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = cn(c).replace(/^the/, 'The') + ' took'; b.textContent = took(n); li.append(a, b); return li; })); }
function connect() {
  let ok = false; const ws = new WebSocket((/^(localhost|127\.)/.test(location.hostname) || !CONFIG.apiUrl ? location.origin : CONFIG.apiUrl).replace(/^http/, 'ws') + '/api/life'); let beat;
  ws.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); ok = true; tries = 0; const was = S; S = m; skew = m.now - Date.now(); if (m.you !== undefined) mine = m.you; if (counted === null && m.counted !== undefined) { counted = m.counted; if (counted) { keep('n', m.visits); if (!m.died) { owe = m.cost; setTimeout(() => { hit(); owe = 0; speak(['ow.', 'hey!', 'i felt that.'][Math.random() * 3 | 0]); }, 2600); } } } if (m.killer) S.killer = killer = true; news(m.news, was); draw(); };
  ws.onopen = () => { beat = setInterval(() => ws.send('ping'), 45000); };
  ws.onclose = () => { clearInterval(beat); if (S?.died) return; if (++tries > 2 && !S) { $('h').textContent = 'Mort is asleep'; $('say').textContent = "We can't reach him right now. Too many people probably came at once. This page keeps trying."; } setTimeout(connect, Math.min(60000, 1500 * 2 ** tries) * (.7 + Math.random() * .6)); };
}
let killer = false, newsT = 0;
function news(list, was) {
  const base = () => { $('who').textContent = S.died ? '' : `${num(S.visits)} ${S.visits === 1 ? 'person has' : 'people have'} come. ${S.watching > 1 ? num(S.watching) + ' are here now.' : 'Only you are here now.'}`; };
  if (list?.length && was && !S.died) { const c = cn(list[list.length - 1]), n = S.visits - was.visits; $('who').textContent = n > 1 ? `${n} more people just took ${n * S.cost / 1000} seconds.` : `Someone${c ? ' in ' + c : ''} just took ${per()}.`; clearTimeout(newsT); newsT = setTimeout(base, 3500); if (n > 0 && !owe) hit(n); } else base(); board();
}
const life = $('life'); STAGES.slice(0, -1).forEach((s, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.onclick = () => { const cur = stageOf(ageNow()); memory = i === cur ? null : i; draw(); }; li.append(b); life.append(li); }); { const li = document.createElement('li'), b = document.createElement('button'); b.onclick = () => { memory = null; draw(); }; li.append(b); life.append(li); }

$('go').onclick = () => { if (memory === null) return confess(); memory = null; draw(); board(); };
let lastTxt = '';
function draw() {
  if (!S) return; const a = ageNow(), cur = stageOf(a), i = memory ?? cur, st = STAGES[i], dead = !!S.died;
  if (i !== shownStage) { shownStage = i; go(i); }
  const w = Math.round(900 - Math.min(1, a / YEARS) * 640); document.documentElement.style.setProperty('--w', memory === null ? (dead ? 200 : w) : 900 - st.from / YEARS * 640);
  const yr = Math.floor(a), key = [yr, i, memory, dead, counted, S.visits > 0].join();
  if (key !== lastTxt) {
    lastTxt = key; [...life.children].forEach((li, k) => { const b = li.firstChild, s = STAGES[k], end = STAGES[k + 1]?.from ?? YEARS, past = k <= cur; b.disabled = !past; b.textContent = past ? s.name : k === cur + 1 && k < STAGES.length - 1 ? 'Not yet' : ''; b.setAttribute('aria-label', past ? s.name : 'Not yet'); k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); li.style.setProperty('--p', Math.max(0, Math.min(1, (a - s.from) / (end - s.from)))); });
    if (memory !== null) { $('h').textContent = `Mort was ${Math.round((st.from + STAGES[i + 1].from) / 2)}`; $('say').textContent = `Back then he was ${st.doing}. This is only a memory.`; }
    else if (dead) { $('h').textContent = 'Mort is gone'; const d = S.died - S.born, D = Math.floor(d / 864e5), H = Math.floor(d % 864e5 / 36e5); $('say').textContent = `He lived ${D} ${D === 1 ? 'day' : 'days'} and ${H} ${H === 1 ? 'hour' : 'hours'} instead of ${days(S.life)}. ${killer ? 'You took his last seconds.' : cn(S.last) ? `The last visitor came from ${cn(S.last)}.` : ''} He is not coming back.`; }
    else { $('h').textContent = yr ? `Mort is ${yr}` : 'Mort is born'; $('say').textContent = `He was given ${days(S.life)} days. Every visit takes ${per()} off. ${counted ? 'You just did that.' : "You already took yours today."}`; }
    $('left').hidden = dead || memory !== null; $('who').hidden = $('left').hidden; const g = $('go'); g.hidden = false; g.textContent = memory !== null ? 'Back to today' : dead ? 'Say goodbye' : 'Confess';
    board();
  }
}
setInterval(() => { if (!S || S.died) return; const l = Math.max(0, deathAt() - now() + owe), p = n => String(n).padStart(2, '0'), D = Math.floor(l / 864e5); const T = `${D ? D + (D === 1 ? ' day ' : ' days ') : ''}${p(Math.floor(l % 864e5 / 36e5))}:${p(Math.floor(l % 36e5 / 6e4))}:${p(Math.floor(l % 6e4 / 1e3))} left`, L = $('left'); if (!L.firstChild || L.firstChild.nodeType !== 3) L.prepend(''); L.firstChild.nodeValue = T; draw(); }, 250);

/* ---------- Confession ---------- */
const EXCUSES = ['He looked at me first.', 'I was only curious.', 'The link made me do it.', 'It was ten seconds. Who counts?', 'I thought it was a game.', 'My friend sent me here.', 'I would do it again.', 'He has plenty left. Probably.', 'I just wanted to see the pigeon.', 'Nobody told me it was real.', 'I came to say sorry.', 'I pressed it with love.', 'I was bored at work.', 'He seemed fine when I left.'];
let ex = Math.random() * EXCUSES.length | 0;
function drawCard() {
  const c = $('card'), g = c.getContext('2d'), st = STAGES[stageOf(ageNow())], dead = !!S.died, ink = st.ink || '#2b1420', yr = Math.floor(ageNow()), F = 'Grandstander, sans-serif', I = 'Instrument, sans-serif', L = Math.max(0, deathAt() - now()), D = Math.floor(L / 864e5), n = PV ? S.visits : +kept('n');
  snap(g, 1200, 675); g.fillStyle = ink; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.font = `900 82px ${F}`; (dead ? ['I helped', 'to end', 'Mort'] : ['I took', `${S.cost / 1000} seconds`, "of Mort's life"]).forEach((l, i) => g.fillText(l, 56, 128 + i * 78));
  // the excuse, wrapped into a bubble
  g.font = `700 32px ${F}`; const words = EXCUSES[ex].split(' '), lines = ['']; words.forEach(w => { const t = (lines.at(-1) + ' ' + w).trim(); g.measureText(t).width > 390 ? lines.push(w) : lines[lines.length - 1] = t; }); const w = Math.max(...lines.map(l => g.measureText(l).width)) + 52, h = lines.length * 40 + 34; g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(56, 336, w, h, 26); g.fill(); g.beginPath(); g.moveTo(92, 336 + h - 2); g.lineTo(128, 336 + h - 2); g.lineTo(92, 336 + h + 22); g.fill(); g.fillStyle = '#2b1420'; lines.forEach((l, i) => g.fillText(l, 82, 336 + 48 + i * 40));
  g.fillStyle = ink; g.font = `700 27px ${I}`; const from = cn(mine); g.fillText(`${n ? 'Visitor ' + num(n) : 'One of ' + num(S.visits) + ' visitors'}${from ? ' from ' + from : ''}`, 56, 556); g.font = `500 27px ${I}`; g.fillText(dead ? 'He is not coming back.' : `He is ${yr || 'a baby'} and has ${D ? D + (D === 1 ? ' day' : ' days') : Math.ceil(L / 36e5) + ' hours'} left.`, 56, 594); if (!PV) g.fillText(site().replace(/^https?:\/\//, ''), 56, 632);
  g.save(); g.translate(1035, 118); g.rotate(.16); g.strokeStyle = g.fillStyle = '#e02a1f'; g.font = `900 62px ${F}`; g.textAlign = 'center'; const gw = g.measureText('GUILTY').width; g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(-gw / 2 - 24, -52, gw + 48, 84, 18); g.fill(); g.lineWidth = 8; g.stroke(); g.fillStyle = '#e02a1f'; g.fillText('GUILTY', 0, 14); g.restore();
  c.setAttribute('aria-label', `Card: guilty. ${EXCUSES[ex]}`);
  // X turns a link to a post into a quote of that post
  const text = (dead ? `Mort is gone. I was one of ${num(S.visits)}.` : `I took ${per()} of Mort's life.`) + `\n\nMy excuse: ${/^I /.test(EXCUSES[ex]) ? 'I' : EXCUSES[ex][0].toLowerCase()}${EXCUSES[ex].slice(1)}`; $('post').href = 'https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(CONFIG.postUrl || site());
}
const site = () => CONFIG.siteUrl || (PV ? 'mort' : location.origin), blob = () => new Promise(r => $('card').toBlob(r, 'image/png'));
async function copyCard() { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]); $('tip').textContent = 'The card is copied. Paste it into your post.'; } catch { $('tip').textContent = 'Save the picture and add it to your post.'; } }
function confess() { if (!S || !cur) return; drawCard(); $('tip').textContent = ''; if (!$('dlg').open) $('dlg').showModal(); copyCard(); }
$('again').onclick = () => { ex = (ex + 1 + Math.floor(Math.random() * (EXCUSES.length - 2))) % EXCUSES.length; confess(); }; $('x').onclick = () => $('dlg').close(); $('dlg').onclick = e => { if (e.target === $('dlg')) $('dlg').close(); };
$('save').onclick = async () => { const a = document.createElement('a'), u = URL.createObjectURL(await blob()); a.href = u; a.download = 'mort-confession.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };

/* ---------- Stage ---------- */
const cv = $('c'), R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('shot') }); R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(23, 1, 1, 80), bg = new T.Color(STAGES[0].bg); scene.background = bg; scene.fog = new T.Fog(bg, 21, 44); const pm = new T.PMREMGenerator(R); env.value = pm.fromScene(new T.RoomEnvironment(), .04).texture;
const key = new T.DirectionalLight('#fff', 2.7); key.position.set(-5.5, 9, 7.5); key.castShadow = true; key.shadow.mapSize.setScalar(2048); Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 7.5, bottom: -4.5, near: 2, far: 24 }); key.shadow.radius = 5; key.shadow.normalBias = .03; key.shadow.bias = -.0004; const hemi = new T.HemisphereLight('#fff', '#fff', 2.15), rim = new T.DirectionalLight('#fff', 1.1); rim.position.set(6, 5, -7); scene.add(key, hemi, rim);
const floorM = new T.MeshLambertMaterial({ color: bg }), floor = new T.Mesh(new T.PlaneGeometry(120, 120), floorM); floor.rotation.x = -Math.PI / 2; floor.position.y = -.62; floor.receiveShadow = true; scene.add(floor);
const sets = {}; let cur = null, next = null, morph = 1, flinch = 0;
function build(i) { if (sets[i] && i < STAGES.length - 1) return sets[i]; const g = new T.Group(), s = STAGES[i], f = s.build(g, i === STAGES.length - 1 ? { lines: [`${date(S.born)}`, `to ${date(S.died || Date.now())}`, `${num(S.visits)} visitors`] } : undefined); scene.add(g); g.visible = false; return sets[i] = { g, s, ...f }; }
// Build the other sets while nothing happens, so changing the age never stutters.
async function warm() { const c = stageOf(ageNow()), order = PV ? STAGES.map((_, i) => i).slice(0, -1).sort((a, b) => Math.abs(a - c) - Math.abs(b - c)) : [c + 1]; for (const i of order) { if (sets[i] || !STAGES[i]?.id || i === STAGES.length - 1) continue; await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 })); const s = build(i); s.g.visible = true; try { const p = R.compileAsync(s.g, cam, scene); s.g.visible = false; await p; } catch { } s.g.visible = false; await new Promise(r => setTimeout(r, 120)); } }
setTimeout(() => S && !q.has('shot') && warm(), 2500);
function go(i) { next = build(i); morph = cur ? 0 : .5; hush(); if (!cur) { light(STAGES[i], 1); } sayT = 1.8; const s = STAGES[i], r = document.documentElement.style; r.setProperty('--bg', s.bg); r.setProperty('--ink', s.ink || '#2b1420'); document.body.classList.toggle('night', s.id === 'twenties'); document.querySelector('[name=theme-color]').content = s.bg; }
const C = new T.Color(), WHITE = new T.Color('#fff'); function light(s, k) { bg.lerp(C.set(s.bg), k); scene.fog.color.copy(bg); floorM.color.copy(bg); key.color.lerp(C.set(s.key), k); hemi.color.lerp(C.set(s.sky), k); hemi.groundColor.lerp(C.set(s.ground).lerp(WHITE, .4), k); const n = s.id === 'twenties'; key.intensity += ((n ? 1.9 : 2.7) - key.intensity) * k; hemi.intensity += ((n ? 1.7 : 2.15) - hemi.intensity) * k; rim.intensity += ((n ? 2 : 1.1) - rim.intensity) * k; }

let W, H, tall, sharp = 1, pr = 1;
function size() { W = innerWidth; H = innerHeight; pr = Math.max(.8, Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(2.2e6 / (W * H)))) * sharp); tall = W <= 820 || W / H <= 1; R.setPixelRatio(pr); R.setSize(W, H, false); cam.aspect = W / H; if (tall) cam.setViewOffset(W, H, 0, H * .148, W, H); else cam.setViewOffset(W, H, -W * .155, H * .07, W, H); cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

/* ---------- Voice ---------- */
let ac = null, voice = false; $('snd').onclick = () => { voice = !voice; $('snd').textContent = voice ? 'Turn his voice off' : 'Turn his voice on'; $('snd').setAttribute('aria-pressed', voice); if (voice) { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); speak(pickLine()); } };
const PITCH = { baby: 420, kid: 330, teen: 190, twenties: 165, dad: 125, fisher: 112, old: 138 };
function syll(id, ch) { if (!voice || !ac) return; const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g = ac.createGain(), p = PITCH[id] * (.88 + (ch.charCodeAt(0) * 7 % 11) / 40); o.type = 'sawtooth'; o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * (.9 + Math.random() * .2), t + .09); if (id === 'old') { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 11; lg.gain.value = 9; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + .13); } f.type = 'bandpass'; f.frequency.value = 500 + (ch.charCodeAt(0) * 53 % 700); f.Q.value = 3; f2.type = 'lowpass'; f2.frequency.value = 2400; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(f).connect(f2).connect(g).connect(ac.destination); o.start(t); o.stop(t + .13); }
let line = '', chars = 0, hold = 0, sayT = 2, bubS = 0; const used = {}, bub = $('bub');
function pickLine() { const id = cur?.s.id; if (!LINES[id]) return ''; if (!used[id]?.length) used[id] = LINES[id].map((_, i) => i).sort(() => Math.random() - .5); return LINES[id][used[id].pop()]; }
function speak(t) { if (!t || !cur?.m) return; line = t; chars = 0; said = -1; hold = 2.6 + t.length * .035; bub.textContent = t; bubS = .01; }
function hush() { line = ''; bubS = 0; bub.style.opacity = 0; if (cur?.m) cur.m.talk = undefined; }

/* ---------- Hands ---------- */
const ray = new T.Raycaster(), P = new T.Vector2(), mouse = { x: 0, y: 0, t: -9 }; let yaw = 0, vy = 0, drag = null; const hits = e => { if (!cur?.m) return false; P.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(P, cam); return ray.intersectObject(cur.m.root, true).length > 0; };
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, x0: e.clientX, id: e.pointerId, moved: false }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = clock; mouse.seen = true; if (drag) { vy = (e.clientX - drag.x) * .007; if (Math.abs(e.clientX - drag.x0) > 6) drag.moved = true; if (drag.moved) yaw += vy; drag.x = e.clientX; } else if (e.pointerType === 'mouse') cv.classList.toggle('hot', hits(e)); });
const up = e => { if (drag && !drag.moved && e.type === 'pointerup' && hits(e)) { cur.m.bump(-9); blinkT = 0; const l = POKED[cur.s.id]; speak(l[Math.random() * l.length | 0]); } drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

/* ---------- Time ---------- */
let clock = 0, prev = 0, blinkT = 2, slow = 0, frames = 0, said = 0; const hp = v(0, 0, 0), mE = o => Math.exp(-o);
function step(t, dt) {
  if (morph < 1) {
    morph = Math.min(1, morph + dt / (still ? .2 : 1.05)); const cut = .3;
    if (morph < cut) { const k = morph / cut, y = 1 + Math.sin(Math.min(1, k * 2.4) * Math.PI) * .07 - Math.max(0, k - .35) / .65 * 1.0; cur.g.scale.set(1 + (1 - y) * .22, Math.max(.02, y), 1 + (1 - y) * .22); }
    else { if (cur !== next) { if (cur) { cur.g.visible = false; cur.g.scale.set(1, 1, 1); } cur = next; cur.g.visible = true; if (cur.m) cur.m.sp = {}; } const k = (morph - cut) / (1 - cut), y = 1 - Math.cos(k * 11) * mE(k * 5.2) * (1 - k); cur.g.scale.set(1 + (1 - y) * .2, Math.max(.02, y), 1 + (1 - y) * .2); if (morph >= 1) cur.g.scale.set(1, 1, 1); }
  }
  if (!cur) return; if (morph > .15) light(next.s, 1 - mE(dt * 5)); const m = cur.m;
  if (m) {
    blinkT -= dt; if (blinkT < -.2) blinkT = 1.4 + Math.random() * 3.6; m.blink = blinkT < 0 ? Math.sin(Math.min(1, -blinkT / .2) * Math.PI) : 0; if (flinch > 0) { flinch = 0; m.bump(-5); blinkT = 0; }
    if (line && chars < line.length) { const n = Math.floor(chars), ch = line[n]; chars += dt * 15; if (n !== said) { said = n; if (/[a-z]/i.test(ch)) syll(cur.s.id, ch); } m.talk = /[aeiouy]/i.test(ch) ? .85 : /[a-z]/i.test(ch) ? .3 : 0; } else m.talk = undefined;
    if (clock - mouse.t < 2.5 && mouse.seen) { hp.setFromMatrixPosition(m.head.matrixWorld).project(cam); const hx = (hp.x + 1) / 2 * W, hy = (1 - hp.y) / 2 * H, rel = m.head.getWorldDirection(v(0, 0, 0)); m.force = { x: Math.max(-1, Math.min(1, (mouse.x - hx) / 260 - rel.x * .9)), y: Math.max(-1, Math.min(1, (hy - mouse.y) / 260 - rel.y * .9)) }; } else m.force = null;
  }
  cur.anim(still ? t * .35 : t, dt);
}
function bubble(dt) {
  if (!line || !cur?.m) return; hold -= dt; bubS = hold < .15 ? bubS - dt * 8 : Math.min(1, bubS + dt * 6); if (hold < 0 && bubS <= 0) { hush(); sayT = 5 + Math.random() * 4; return; }
  const m = cur.m, r = m.o.head; hp.set(0, 0, 0).applyMatrix4(m.head.matrixWorld).project(cam); const x = (hp.x + 1) / 2 * W, y = (1 - hp.y) / 2 * H; hp.setFromMatrixPosition(m.head.matrixWorld); const px = r * H / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(hp)) ; const bw = bub.offsetWidth, bh = bub.offsetHeight, L = (cur.s.left && !tall) || x + px * .9 + bw > W - 12; bub.classList.toggle('l', L); const bx = L ? Math.max(12, x - px * .9 - bw) : x + px * .9, by = Math.max(tall ? 128 : 16, y - px * 1.25 - bh); const e = bubS < 0 ? 0 : 1 - (1 - bubS) ** 3; bub.style.transformOrigin = L ? '100% 100%' : '0 100%'; bub.style.opacity = bubS > .05 ? 1 : 0; bub.style.transform = `translate(${bx}px,${by}px) scale(${e})`;
}
// A still of the set for the confession card, taken in the same moment on the same canvas.
function snap(g, w, h) { R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, -w * .2, h * .02, w, h); cam.updateProjectionMatrix(); const t = tall; tall = false; if (cur) { cur.g.rotation.y = 0; place(); cam.updateMatrixWorld(); render(); g.drawImage(cv, 0, 0, w, h); } tall = t; size(); place(); cam.updateMatrixWorld(); render(); }
function render() { R.render(scene, cam); }
function place() { const dist = tall ? Math.max(15.5, 7.7 / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect)) * 1.0 : 20, sway = still ? 0 : Math.sin(clock * .25) * .05, a = .27; const m = clock - mouse.t < 4 && !tall ? (mouse.x / W - .5) * .1 : 0; scene.fog.near = dist + 4; scene.fog.far = dist + 27; cam.position.set(Math.sin(sway + m) * dist * Math.cos(a), 1.9 + Math.sin(a) * dist, Math.cos(sway + m) * dist * Math.cos(a)); cam.lookAt(0, 2.05, 0); }
function frame(ms) {
  requestAnimationFrame(frame); if (document.hidden) return; const dt = Math.min(.1, (ms - prev) / 1000); prev = ms; clock += dt;
  if (!drag) { yaw += vy; vy *= .93; yaw += (0 - yaw) * Math.min(1, dt * (Math.abs(vy) > .01 ? 0 : 1.6)); } if (Math.abs(yaw) > Math.PI) yaw -= Math.sign(yaw) * Math.PI * 2; if (cur) cur.g.rotation.y = yaw; place(); cam.updateMatrixWorld();
  if (next || cur) step(clock, Math.min(dt, 1 / 24));
  if (line) bubble(dt); else if (cur?.m && morph >= 1 && (sayT -= dt) < 0) speak(pickLine());
  render();
  // Slow machine: give up some sharpness, never the smoothness.
  if (++frames > 50 && morph >= 1) { slow += ((dt > .021 ? 1 : 0) - slow) * .03; if (slow > .55 && pr > .8) { sharp *= .82; slow = 0; frames = 0; size(); if (pr < 1.1 && key.shadow.mapSize.x > 1024) { key.shadow.mapSize.setScalar(1024); key.shadow.map?.dispose(); key.shadow.map = null; } } }
}
if (q.has('shot')) window.__shot = { at(t, y = 0, pre = 1.6) { mouse.t = -99; blinkT = 3; while (morph < 1 || cur !== next) step(t - pre, 1 / 60); if (cur.m && pre) cur.m.sp = {}; for (let x = t - pre; x < t; x += 1 / 60) { blinkT = 3; step(x, 1 / 60); } clock = t; yaw = y; cur.g.rotation.y = y; place(); cam.updateMatrixWorld(); render(); }, speak: s => { speak(s); bubS = 1; hold = 9; bubble(0); }, set: a => { $('age').value = a; $('age').oninput(); }, R, step, render, key };
else requestAnimationFrame(frame);
if (!PV) connect();
