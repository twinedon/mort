// The one and only Mort. Same head all his life, everything else changes.
import { T, clay, shiny, ball, box, pill, ring, group, add, Tube, v, weld } from './clay.js';
export const SKIN = '#ff8365';
const HAIR = '#5a2a3c';
export class Mort {
  constructor(parent, o) {
    this.o = o = { leg: 1, body: 1, r: .42, belly: 0, head: .6, arm: 1.15, nose: 1, dry: 0, shirt: null, pants: '#2f4b9b', shoe: '#fff3df', lid: 0, thick: .13, sleeve: .5, ...o };
    this.root = group(parent); this.skin = clay(SKIN, { dry: o.dry, dent: .06 }); const S = o.shirt ? clay(o.shirt, {}) : this.skin, P = o.pants ? clay(o.pants, {}) : this.skin;
    this.hip = group(this.root); this.torso = group(this.hip);
    const R = o.r, H = o.body, pr = [[0, -.12], [R * .8, -.1], [R * 1.02, H * .18], [R * .98, H * .42], [R * .78, H * .74], [R * .5, H * .95], [R * .2, H * 1.04], [0, H * 1.05]];
    const g = new T.LatheGeometry(new T.SplineCurve(pr.map(a => new T.Vector2(...a))).getPoints(44).map(q => new T.Vector2(Math.max(0, q.x), q.y)), 48, Math.PI), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const y = a.getY(i) / H, z = a.getZ(i); a.setZ(i, z * .88 + (z > 0 ? o.belly * Math.exp(-((y - .3) ** 2) / .07) * (z / R) : 0)); } g.computeVertexNormals();
    this.trunk = add(this.torso, weld(g, true), S);
    ball(this.torso, R * 1.0, P, 0, .02, 0, [1.02, .62, .9 + o.belly * .3]);
    this.arms = [-1, 1].map(s => ({ s, sh: v(s * R * .74, H * .8, 0), skin: new Tube(this.root, this.skin), sleeve: o.shirt ? new Tube(this.root, S) : null, cap: ball(this.root, o.thick * (o.shirt ? 1.32 : 1.05), S), hand: this.mkHand(s) }));
    this.legs = [-1, 1].map(s => { const f = group(this.root), w = o.shoe ? clay(o.shoe) : this.skin, k = o.head * .42; ball(f, k, w, 0, k * .42, k * .45, [.82, .62, 1.25]); if (o.shoe) ball(f, k, clay('#40303c'), 0, k * .08, k * .45, [.88, .22, 1.3]); return { s, tube: new Tube(this.root, P), cap: ball(this.root, o.thick * 1.3, P), foot: f }; });
    this.neck = group(this.torso, 0, H * 1.0, 0); this.mkHead(); this.look = { x: 0, y: 0 }; this.blink = 0; this.sp = {}; this.inv = new T.Matrix4();
  }
  mkHand(s) { const g = group(this.root), r = this.o.thick * 1.45; ball(g, r, this.skin, 0, 0, 0, [1, 1.08, .8]); pill(g, r * .3, r * .5, this.skin, -s * r * .8, r * .35, r * .1, [0, 0, s * .8]); return g; }
  mkHead() {
    const o = this.o, R = o.head, h = this.head = group(this.neck, 0, R * .82, 0), g = new T.SphereGeometry(R, 56, 44), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = y / R, j = (1 + .1 * k * k * (1 - k * k) * 4) * (1 + .055 * Math.exp(-((k + .38) ** 2) / .1) * (o.cheeks ?? 1)); p.setXYZ(i, x * j, y * (k > 0 ? 1.03 : 1), z * .95 * (1 + .05 * (1 - Math.abs(k)))); } g.computeVertexNormals();
    this.skull = add(h, weld(g, true), this.skin);
    for (const s of [-1, 1]) { ball(h, R * .24, this.skin, s * R * 1.0, -R * .02, 0, [.5, 1, .8]); ball(h, R * .14, clay('#d9503a', { dry: o.dry }), s * R * 1.09, -R * .02, R * .05, [.4, 1, .8]); }
    this.nose = ball(h, R * .19 * o.nose, clay('#f8603f', { dry: o.dry }), 0, -R * .1, R * 1.02, [1, .92, 1]);
    this.eyes = [-1, 1].map(s => { const e = group(h, s * R * .36, R * .17, R * .74), r = R * .27; ball(e, r, shiny('#fffdf6', .18)); const pu = group(e); ball(pu, r * .5, shiny('#1d1220', .08), 0, 0, r * .66, [1, 1.06, .75]); ball(pu, r * .13, new T.MeshBasicMaterial({ color: '#fff' }), -r * .16, r * .2, r * 1.03); const lid = group(e), lg = new T.SphereGeometry(r * 1.12, 32, 14, 0, 7, 0, Math.PI / 2); add(lid, lg, this.lidM ||= clay('#f9704f', { dry: o.dry, side: T.DoubleSide })); return { e, pu, lid }; });
    this.brows = [-1, 1].map(s => pill(h, R * (o.browR || .06), R * .3, clay(o.hair || HAIR), s * R * .37, R * .6, R * .82, [-.35, 0, Math.PI / 2 - s * (o.browA ?? .16)]));
    this.mouth = group(h, 0, -R * .47, R * .83, [.32, 0, 0]); this.hole = ball(this.mouth, R * .24, clay('#5b1026', { print: 0 }), 0, 0, 0, [1, 1, .3]); this.tongue = ball(this.mouth, R * .15, clay('#ff9aa8'), 0, -R * .09, R * .04, [1, .55, .3]);
    this.grin = ring(h, R * .27, R * .035, clay('#8a1f2c', { print: 0 }), 0, -R * .3, R * .92, [.22, 0, Math.PI + .45], Math.PI - .9);
  }
  // A joint never jumps to its new place, it is pulled there: it starts late, overshoots a little and settles.
  spring(name, to, K, C, dt) {
    let q = this.sp[name]; if (!q) q = this.sp[name] = { x: [...to], v: to.map(() => 0) };
    for (let n = 0; n < 2; n++) for (let i = 0; i < to.length; i++) { q.v[i] += ((to[i] - q.x[i]) * K - q.v[i] * C) * dt / 2; q.x[i] += q.v[i] * dt / 2; } return q.x;
  }
  bump(v = -7) { this.sp.sq && (this.sp.sq.v[0] += v); }
  // Everything is given in the figure's own space. jl and jr are fast shakes added on top of the springs.
  pose({ hip = [0, this.o.leg + .1, 0], lean = 0, tilt = 0, twist = 0, head = [0, 0, 0], hl, hr, jl = [0, 0, 0], jr = [0, 0, 0], fl = [-.24, 0, .05], fr = [.24, 0, .05], el = [-.6, -.3, -.5], er = [.6, -.3, -.5], knee = [0, 0, 1], footL = [0, 0, 0], footR = [0, 0, 0], sq = 1, hk = 230, open = 0, brow = 0, smile = 1 }, dt = 1 / 60) {
    const o = this.o, S = (n, t, K, C) => this.spring(n, t, K, C, dt); hip = S('hip', hip, 420, 34); const [le, ti, tw] = S('body', [lean, tilt, twist], 150, 17), hd = S('head', head, 110, 13.5), H = [S('hl', hl, hk, 2 * Math.sqrt(hk) * .72), S('hr', hr, hk, 2 * Math.sqrt(hk) * .72)], F = [S('fl', fl, 600, 42), S('fr', fr, 600, 42)], FR = [S('rl', footL, 400, 30), S('rr', footR, 400, 30)], E = [S('el', el, 90, 18), S('er', er, 90, 18)], s1 = Math.max(.6, S('sq', [sq], 420, 19)[0]);
    this.root.scale.set(1 / Math.sqrt(s1), s1, 1 / Math.sqrt(s1)); this.time = (this.time || 0) + dt; const br = Math.sin(this.time * 2.1);
    this.hip.position.set(...hip); this.torso.rotation.set(le + br * .008, tw, ti); this.trunk.scale.set(1 + br * .012, 1 + br * .008, 1 + br * .02); this.head.rotation.set(hd[0] - br * .012, hd[1], hd[2]); this.root.updateMatrixWorld(true);
    const inv = this.inv.copy(this.root.matrixWorld).invert(); const mid = (a, c, L, d) => { const m = a.clone().add(c).multiplyScalar(.5), D = a.distanceTo(c); return m.addScaledVector(v(...d).normalize(), Math.sqrt(Math.max(.0004, L * L - D * D)) * .95); };
    this.arms.forEach((a, i) => { const J = i ? jr : jl, s = a.sh.clone().applyMatrix4(this.torso.matrixWorld).applyMatrix4(inv), h = v(H[i][0] + J[0], H[i][1] + J[1], H[i][2] + J[2]), m = mid(s, h, o.arm, E[i]); a.cap.position.copy(s); a.skin.set(s, m, h, o.thick, o.thick * .88); a.sleeve?.set(s, m, h, o.thick * 1.32, o.thick * 1.2, 0, o.sleeve); a.hand.position.copy(h); });
    this.legs.forEach((l, i) => { const s = v(l.s * o.r * .5, 0, 0).applyMatrix4(this.torso.matrixWorld).applyMatrix4(inv), f = v(...F[i]); l.foot.rotation.set(...FR[i]); const an = v(0, o.head * .27, 0).applyEuler(l.foot.rotation).add(f); l.cap.position.copy(s); l.tube.set(s, mid(s, an, o.leg * 1.12, knee), an, o.thick * 1.3, o.thick * 1.08); l.foot.position.copy(f); });
    const R = o.head, L = S('look', [(this.force || this.look).x, (this.force || this.look).y], 420, 36), op = Math.max(0, S('open', [this.talk ?? open], 700, 42)[0]), bw = S('brow', [brow], 200, 20)[0], sm = S('smile', [smile], 160, 20)[0];
    for (const e of this.eyes) { e.pu.rotation.set(-L[1] * .42, L[0] * .5, 0); e.lid.rotation.x = -1.15 + Math.min(1, o.lid * (1 - Math.max(0, bw) * .7) + this.blink) * 2.7; }
    this.mouth.visible = op > .06; this.grin.visible = !this.mouth.visible; this.mouth.scale.set(1 - op * .15, .2 + op * .9, 1); this.grin.scale.set(1, sm, 1); this.grin.position.y = -R * (sm < 0 ? .62 : .3);
    this.brows.forEach(b => { b.position.y = R * (.6 + bw * .065); });
  }
}
export function hair(m, kind) {
  const h = m.head, R = m.o.head, c = clay(m.o.hair || HAIR, {});
  const lock = (x, y, z, r, s, rot) => ball(h, R * r, c, x * R, y * R, z * R, s, rot);
  if (kind === 'curl') { ring(h, R * .15, R * .055, c, 0, R * 1.18, R * .12, [0, .5, 0], 5.2); pill(h, R * .055, R * .12, c, R * .02, R * 1.04, R * .1, [0, 0, .3]); }
  if (kind === 'tuft') { lock(0, .52, -.24, .92, [1.06, .82, 1]); for (const [x, y, z, a] of [[-.5, .92, .42, .9], [-.18, 1.02, .5, .35], [.18, 1.02, .5, -.3], [.52, .9, .4, -.9], [0, 1.18, .1, .2]]) lock(x, y, z, .24, [.75, 1.35, .75], [.5, 0, a]); }
  if (kind === 'fringe') { lock(0, .42, -.3, 1.02, [1.08, .95, .98]); for (let i = 0; i < 6; i++) lock(-.72 + i * .27, .72 - i * .035, .62 - Math.abs(i - 2.2) * .07, .27, [.62, 1.6, .6], [-.25, 0, .75 - i * .05]); for (const s of [-1, 1]) lock(s * .92, -.12, -.12, .3, [.6, 1.9, .9]); }
  if (kind === 'bun') { lock(0, .5, -.26, .95, [1.05, .84, 1]); lock(0, 1.36, -.2, .34, [1, .9, 1]); ring(h, R * .2, R * .06, clay('#35e0c0'), 0, R * 1.14, -R * .18, [1.5, 0, 0]); for (let i = 0; i < 9; i++) ball(h, R * .035, c, (Math.sin(i * 2.4) * .34) * R, -(.7 + .06 * (i % 3)) * R, R * (.72 - .02 * (i % 3))); }
  if (kind === 'dad') { lock(0, .5, -.34, .92, [1.08, .8, .95]); for (const s of [-1, 1]) { lock(s * .88, .3, -.02, .24, [.5, 1.3, 1]); pill(h, R * .11, R * .2, c, s * R * .17, -R * .3, R * .98, [0, 0, Math.PI / 2 - s * .35]); } }
  if (kind === 'bald') { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lock(s * (.95 - i * .16), .12 + (i % 2) * .14, -.3 - i * .26, .26, [.7, 1, 1]); for (let i = 0; i < 9; i++) { const a = (i - 4) * .33; lock(Math.sin(a) * .74, -.62 - Math.cos(a) * .2, .32 + Math.cos(a) * .42, .22, [1, 1.1, .9]); } for (const s of [-1, 1]) pill(h, R * .1, R * .2, c, s * R * .16, -R * .3, R * .98, [0, 0, Math.PI / 2 - s * .4]); }
  if (kind === 'wisps') { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lock(s * (.98 - i * .13), .16 + i * .08, -.18 - i * .2, .23, [.85, 1, 1]); for (const [x, a] of [[-.12, .5], [.02, 0], [.16, -.5]]) pill(h, R * .022, R * .3, c, x * R, R * 1.18, 0, [.2, 0, a]); }
}
export function glasses(m, color = '#3b2b3a') { const R = m.o.head, c = clay(color, { print: 0 }); for (const s of [-1, 1]) { ring(m.head, R * .31, R * .038, c, s * R * .37, R * .13, R * 1.02); } pill(m.head, R * .035, R * .08, c, 0, R * .16, R * 1.04, [0, 0, Math.PI / 2]); }
