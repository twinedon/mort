// Clay: every surface gets fingerprints, dents and, with age, cracks. No textures, all in the shader.
import * as T from './vendor/three.js';
export { T };
// A small tiling block of random numbers. Reading it is many times cheaper than computing noise for every pixel.
const vol = (() => { const n = 32, d = new Uint8Array(n * n * n); let s = 1234567; for (let i = 0; i < d.length; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 1 | 0; s ^= s >>> 13; d[i] = s & 255; } const t = new T.Data3DTexture(d, n, n, n); t.format = T.RedFormat; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
export const shared = { uVol: { value: vol } };
const NOISE = `
uniform mediump sampler3D uVol;
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uVol,(i+f+.5)/32.,0.).r;}`;
const FRAG = `
uniform float uDry,uPrint;varying vec3 vP;varying float vWY;
float clayH(vec3 p){
 float h=vn(p*2.6)*.05+vn(p*7.)*.012;
 vec3 q=p*1.35,c=floor(q);vec3 r=h33(c+7.);float d=length(q-c-.25-.5*r);
 float m=smoothstep(.5,.16,d)*step(.35,r.x);
 return h+m*uPrint*(sin(d*78.+vn(p*4.)*5.)*.0022-.012*smoothstep(.45,.1,d));}
vec2 crackF(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);float d=length(g+h33(i+g)-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
vec3 bend(vec3 sp,vec3 n,vec2 dh,float fd){vec3 sx=normalize(dFdx(sp))*length(dFdx(sp)),sy=dFdy(sp);vec3 r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*fd;vec3 g=sign(det)*(dh.x*r1+dh.y*r2);return normalize(abs(det)*n-g);}`;
function patch(m, u) {
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;varying float vWY;uniform float uDent;${NOISE}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 mS=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vP=position*mS+modelMatrix[1].xyz*0.;
      float dn=vn(vP*2.1+3.)-.5;vWY=(modelMatrix*vec4(position,1.)).y;transformed+=objectNormal*dn*min(uDent,length(position*mS)*.22)/max(mS.x,.001);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}${FRAG}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb*=.93+.14*vn(vP*1.7+9.);
      float crk=1.;if(uDry>.02){vec2 F=crackF(vP*2.3+vn(vP*3.)*.7);crk=smoothstep(0.,.03+.05*uDry,F.y-F.x);crk=mix(1.,crk,smoothstep(.62-uDry*.6,.72-uDry*.5,vn(vP*1.1+4.)));
      float l=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(1.12,1.04,.96)+.05,uDry*.42);diffuseColor.rgb*=mix(1.-.62*uDry-.1,1.,crk);}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 px=dFdx(vP),py=dFdy(vP);float fw=length(px)+length(py);if(fw<.12){float h0=clayH(vP);vec2 dh=vec2(clayH(vP+px),clayH(vP+py))-h0;dh+=vec2(dFdx(crk),dFdy(crk))*.02*uDry;normal=bend(-vViewPosition,normal,dh*smoothstep(.12,.02,fw),faceDirection);}}`)
      // soft darkening near the ground and on undersides, almost free
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {float up=inverseTransformDirection(normal,viewMatrix).y;float ao=mix(1.,.5+.5*smoothstep(-.15,.75,vWY),1.-clamp(up*1.4,0.,1.))*(.86+.14*clamp(up+.6,0.,1.));reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=mix(1.,ao,.35);}`);
  };
  m.customProgramCacheKey = () => 'clay'; return m;
}
const cache = new Map();
export function clay(color, o = {}) {
  const k = color + JSON.stringify(o); if (cache.has(k)) return cache.get(k);
  const m = patch(new T.MeshStandardMaterial({ color, roughness: o.rough ?? .58, metalness: 0, emissive: o.glow || '#000', emissiveIntensity: o.glow ? (o.power ?? 1) : 0, side: o.side ?? T.FrontSide }), { uDry: { value: o.dry || 0 }, uDent: { value: o.dent ?? .07 }, uPrint: { value: o.print ?? 1 } });
  cache.set(k, m); return m;
}
export const env = { value: null };
export const shiny = (color, r = .12) => { const k = 's' + color + r; if (!cache.has(k)) cache.set(k, new T.MeshStandardMaterial({ color, roughness: r, envMap: env.value, envMapIntensity: .3 })); return cache.get(k); };
export const v = (x, y, z) => new T.Vector3(x, y, z);
const M = m => typeof m === 'string' ? clay(m) : m;
export function add(p, geo, m, x = 0, y = 0, z = 0, r, s) { const a = new T.Mesh(geo, M(m)); a.position.set(x, y, z); if (r) a.rotation.set(...r); if (s) typeof s === 'number' ? a.scale.setScalar(s) : a.scale.set(...s); a.castShadow = a.receiveShadow = true; p.add(a); return a; }
export const group = (p, x = 0, y = 0, z = 0, r, s = 1) => { const g = new T.Group(); g.position.set(x, y, z); if (r) g.rotation.set(...r); g.scale.setScalar(s); p?.add(g); return g; };
// Close the seams, otherwise dented shapes show hairline gaps.
export function weld(g, smooth) { g.deleteAttribute('uv'); if (smooth) g.deleteAttribute('normal'); g = T.mergeVertices(g, 1e-4); if (smooth) g.computeVertexNormals(); return g; }
const max3 = Math.max, G = {}; const memo = (k, f) => G[k] || (G[k] = weld(f(), k[0] === 'l' || k[0] === 'd'));
export const ball = (p, r, m, x, y, z, s, rot) => add(p, memo('b' + r, () => r < .09 ? new T.SphereGeometry(r, 12, 9) : r < .22 ? new T.SphereGeometry(r, 20, 14) : new T.SphereGeometry(r, 30, 22)), m, x, y, z, rot, s);
export const box = (p, w, h, d, m, x, y, z, rot, r = .08) => add(p, memo('x' + [w, h, d, r], () => new T.RoundedBoxGeometry(w, h, d, max3(w, h, d) < .5 ? 2 : 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), m, x, y, z, rot);
export const pill = (p, r, l, m, x, y, z, rot) => add(p, memo('p' + [r, l], () => r < .07 ? new T.CapsuleGeometry(r, l, 4, 10, 1) : new T.CapsuleGeometry(r, l, 6, 16, 1)), m, x, y, z, rot);
export const ring = (p, R, r, m, x, y, z, rot, arc = Math.PI * 2) => add(p, memo('t' + [R, r, arc], () => new T.TorusGeometry(R, r, r < .07 ? 8 : 12, R < .4 ? 24 : 44, arc)), m, x, y, z, rot);
export const lathe = (p, pts, m, x, y, z, rot, s) => add(p, memo('l' + pts, () => { const c = new T.SplineCurve(pts.map(a => new T.Vector2(a[0], a[1]))); return new T.LatheGeometry(c.getPoints(pts.length * 5).map(q => new T.Vector2(Math.max(0, q.x), q.y)), 48, Math.PI); }), m, x, y, z, rot, s);
export const cone = (p, r, h, m, x, y, z, rot, s) => lathe(p, [[0, 0], [r * .9, 0], [r, h * .06], [r * .55, h * .5], [r * .12, h * .95], [0, h]], m, x, y, z, rot, s);
export function disc(p, R, h, m, y = 0) { const b = .16; const pts = [[0, 0], [R - b, 0]]; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 8; pts.push([R - b + Math.cos(a) * b, h / 2 + Math.sin(a) * h / 2]); } pts.push([0, h]); return add(p, memo('d' + [R, h], () => { const q = []; q.push(new T.Vector2(0, 0)); pts.slice(1, -1).forEach(a => q.push(new T.Vector2(...a))); for (let i = 1; i <= 14; i++) q.push(new T.Vector2((R - b) * (1 - i / 14), h)); return new T.LatheGeometry(q, 96, Math.PI); }), m, 0, y, 0); }

// A bendy tube through three points. Rebuilt every animation step, so limbs behave like rolled clay.
export class Tube {
  constructor(p, m, n = 14, k = 12) {
    this.n = n; this.k = k; const g = this.g = new T.BufferGeometry(), c = (n + 1) * (k + 1), ix = [];
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(c * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(c * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(c * 2), 2));
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(ix);
    this.mesh = add(p, g, m); this.mesh.frustumCulled = false; this.a = v(0, 0, 0); this.b = v(0, 0, 0); this.c = v(0, 0, 0); this.x = v(0, 0, 0); this.y = v(0, 0, 0); this.q = v(0, 0, 0);
  }
  set(p0, p1, p2, r0, r1, t0 = 0, t1 = 1) {
    const P = this.g.attributes.position.array, N = this.g.attributes.normal.array; let o = 0; const ref = Math.abs(p2.y - p0.y) > Math.abs(p2.z - p0.z) ? v(0, 0, 1) : v(0, 1, 0);
    for (let i = 0; i <= this.n; i++) {
      const f = i / this.n, t = t0 + (t1 - t0) * f, u = 1 - t; this.q.set(0, 0, 0).addScaledVector(p0, u * u).addScaledVector(p1, 2 * u * t).addScaledVector(p2, t * t);
      this.a.set(0, 0, 0).addScaledVector(p1, 2 * u - 2 * t).addScaledVector(p0, -2 * u).addScaledVector(p2, 2 * t).normalize();
      this.x.crossVectors(ref, this.a).normalize(); this.y.crossVectors(this.a, this.x); const r = r0 + (r1 - r0) * f;
      for (let j = 0; j <= this.k; j++) { const w = j / this.k * Math.PI * 2, c = Math.cos(w), s = Math.sin(w); for (const e of ['x', 'y', 'z']) { const nn = this.x[e] * c + this.y[e] * s; N[o] = nn; P[o++] = this.q[e] + nn * r; } }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}
export function ink(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.redraw = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; }; t.redraw(); return t; }
