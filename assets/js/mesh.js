// 2인조 만들기(#/duo)의 3D 바탕: 각진 덩어리를 만드는 도구와 그것을 그리는 작은 WebGL. 다른 라이브러리는 쓰지 않는다.
// 덩어리는 전부 숫자로 만든다(받아 오는 모델 파일 없음). 무엇을 만들지는 pals.js가 정한다.

/* ── 행렬(세로 우선 4×4) ── */
export const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export const T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const Sc = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export const Rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
export const Ry = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
export const Rz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
export const chain = (...m) => m.reduce(mul);
export const ap = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const perspective = (f, asp, n, r) => { const t = 1 / Math.tan(f / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0]; };

/* ── 색 ── */
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/* ── 모양: { v: 점들, f: 삼각형(점 번호 셋) } ── */
const sgnpow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
// 고리를 세로로 쌓은 덩어리. 고리 = [높이, 반너비, 반두께, 앞뒤 치우침, 좌우 치우침], e가 클수록 네모에 가깝다
export function loft(rings, seg = 12, e = 2, open = false) {
  const v = [], f = [], q = 2 / e;
  rings.forEach(([y, w, d, z = 0, x = 0]) => { for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; v.push([x + w * sgnpow(Math.cos(a), q), y, z + d * sgnpow(Math.sin(a), q)]); } });
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + ((i + 1) % seg), c = a + seg, g = b + seg; f.push([a, c, b], [b, c, g]); }
  if (!open) for (const r of [0, rings.length - 1]) { const [y, , , z = 0, x = 0] = rings[r], c = v.push([x, y, z]) - 1; for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + ((i + 1) % seg); f.push(r ? [a, c, b] : [b, c, a]); } }
  return { v, f };
}
// 길을 따라가는 관. r은 굵기 하나 또는 점마다 [너비, 두께]
export function tube(path, r, seg = 6, closed = false) {
  const v = [], f = [], n = path.length, at = (i) => (Array.isArray(r) ? r[Math.min(i, r.length - 1)] : r); let up = null;
  for (let i = 0; i < n; i++) {
    const a = path[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = unit(sub(b, a));
    if (!up) up = Math.abs(t[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    const s = unit(cross(up, t)); up = unit(cross(t, s)); const R = at(i), [rw, rh] = Array.isArray(R) ? R : [R, R];
    for (let k = 0; k < seg; k++) { const q = (k / seg) * Math.PI * 2, c = Math.cos(q) * rw, h = Math.sin(q) * rh; v.push([0, 1, 2].map((j) => path[i][j] + s[j] * c + up[j] * h)); }
  }
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + ((k + 1) % seg), j = (i + 1) % n, c = j * seg + k, d = j * seg + ((k + 1) % seg); f.push([a, b, c], [b, d, c]); }
  if (!closed) for (const i of [0, n - 1]) { const c = v.push(path[i]) - 1; for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + ((k + 1) % seg); f.push(i ? [a, b, c] : [b, a, c]); } }
  return { v, f };
}
export const ring = (R, r, n = 18, seg = 6, ry = R) => tube(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * ry, 0]; }), r, seg, true);
export const box = (w, h, d) => ({ v: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]].map(([x, y, z]) => [(x * w) / 2, (y * h) / 2, (z * d) / 2]), f: [[0, 1, 2], [0, 2, 3], [5, 4, 7], [5, 7, 6], [4, 0, 3], [4, 3, 7], [1, 5, 6], [1, 6, 2], [3, 2, 6], [3, 6, 7], [4, 5, 1], [4, 1, 0]] });
export const ball = (rx, ry = rx, rz = rx, n = 5, seg = 10) => loft(Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (0.06 + (0.88 * i) / n) - Math.PI / 2; return [Math.sin(a) * ry, Math.cos(a) * rx, Math.cos(a) * rz]; }), seg);
export const disc = (r, h, seg = 18, r2 = r) => loft([[0, r, r], [h, r2, r2]], seg);
// 납작한 그림을 앞뒤로 두껍게. pts는 [x, y] 시계 반대 방향, b는 모서리 깎기
export function plate(pts, d, b = 0.012) {
  const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) pts = [...pts].reverse();
  const n = pts.length, v = [], f = [], tri = ears(pts);
  const inn = pts.map((p, i) => { const a = pts[(i - 1 + n) % n], c = pts[(i + 1) % n], t1 = unit([p[0] - a[0], p[1] - a[1], 0]), t2 = unit([c[0] - p[0], c[1] - p[1], 0]), m = unit([-(t1[1] + t2[1]), t1[0] + t2[0], 0]); return [p[0] + m[0] * b, p[1] + m[1] * b]; });
  for (const [P, z] of [[inn, d / 2], [pts, d / 2 - b], [pts, -d / 2 + b], [inn, -d / 2]]) P.forEach((p) => v.push([p[0], p[1], z]));
  for (const t of tri) { f.push(t, [t[2] + n * 3, t[1] + n * 3, t[0] + n * 3]); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const a = r * n + i, c = r * n + ((i + 1) % n); f.push([a, a + n, c], [c, a + n, c + n]); }
  return { v, f };
}
// 모양을 가로로 자른다(겉모습은 그대로): 자른 높이에서 색이 바뀌게 칠할 수 있다
export function slice({ v, f }, ...ys) {
  v = [...v]; for (const y of ys) { const out = [], cut = (a, b) => { const k = (y - v[a][1]) / (v[b][1] - v[a][1]); return v.push(v[a].map((n, i) => n + (v[b][i] - n) * k)) - 1; };
    for (const t of f) { const up = t.map((i) => v[i][1] > y + 1e-6), dn = t.map((i) => v[i][1] < y - 1e-6); if (!up.includes(true) || !dn.includes(true)) { out.push(t); continue; }
      for (const side of [dn, up]) { const q = []; t.forEach((a, i) => { const j = (i + 1) % 3, b = t[j]; if (!side[i]) q.push(a); if ((up[i] && dn[j]) || (dn[i] && up[j])) q.push(cut(a, b)); }); for (let i = 2; i < q.length; i++) out.push([q[0], q[i - 1], q[i]]); } }
    f = out; } return { v, f };
}
function ears(p) { // 다각형을 삼각형으로
  const idx = p.map((_, i) => i), out = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = 4000;
  while (idx.length > 3 && guard--) { let cut = false;
    for (let i = 0; i < idx.length; i++) { const a = idx[(i - 1 + idx.length) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length]; if (cr(p[a], p[b], p[c]) <= 1e-9) continue;
      if (idx.some((k) => k !== a && k !== b && k !== c && cr(p[a], p[b], p[k]) >= 0 && cr(p[b], p[c], p[k]) >= 0 && cr(p[c], p[a], p[k]) >= 0)) continue;
      out.push([a, b, c]); idx.splice(i, 1); cut = true; break; }
    if (!cut) break; }
  out.push(idx.slice(0, 3)); return out;
}
// 둥근 곡선 한 바퀴를 점으로(기타 몸통 같은 것): 지나갈 점들을 매끈하게 잇는다
export function curve(pts, k = 4, closed = true) {
  const n = pts.length, out = [], P = (i) => pts[closed ? (i + n * 2) % n : Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < k; j++) { const t = j / k, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); out.push(b.map((_, x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t * t * t))); }
  if (!closed) out.push(pts[n - 1]); return out;
}

/* ── 모으기: 모양을 색·뼈와 함께 한 덩어리로 ── */
// mat 0 보송한 것, 1 번들거리는 것, 2 비치는 유리, 3 얼굴(눈 깜빡임)
const FACET = 0.55; // 0이면 매끈, 1이면 면마다 딱 꺾인다
export class Pile {
  constructor() { this.a = []; this.glass = []; this.m = I(); }
  at(m, fn) { const was = this.m; this.m = mul(was, m); fn(); this.m = was; }
  add(s, { color = [1, 1, 1], bone = 0, mat = 0, uv = null, m = null, soft = 52, shade = null } = {}) {
    const M = m ? mul(this.m, m) : this.m, V = s.v.map((p) => ap(M, p)), lim = Math.cos((soft * Math.PI) / 180), key = V.map((p) => p.map((x) => Math.round(x * 2000)).join()), by = new Map();
    const flip = dot(cross(M.slice(0, 3), M.slice(4, 7)), M.slice(8, 11)) < 0; // 거울로 뒤집힌 것은 앞뒤를 되돌린다
    const F = s.f.map((t) => (flip ? [t[2], t[1], t[0]] : t)), N = F.map(([a, b, c], i) => { const n = cross(sub(V[b], V[a]), sub(V[c], V[a])); for (const k of [a, b, c]) { if (!by.has(key[k])) by.set(key[k], []); by.get(key[k]).push(i); } return n; }), U = N.map(unit), out = mat === 2 ? this.glass : this.a;
    F.forEach((t, i) => { if (!N[i].some((x) => Math.abs(x) > 1e-12)) return;
      for (const k of t) { const n = [0, 0, 0]; for (const j of by.get(key[k])) if (dot(U[i], U[j]) >= lim) for (let x = 0; x < 3; x++) n[x] += N[j][x]; const sm = unit(n), nn = unit(sm.map((x, q) => x * (1 - FACET) + U[i][q] * FACET)), p = V[k], c = shade ? shade(s.v[k], p, color) : color, w = uv ? uv(p, U[i]) : [0.9985, 0.9985];
        out.push(...p, ...nn, ...c, ...w, bone, mat); } });
  }
  data() { return { buf: new Float32Array([...this.a, ...this.glass]), solid: this.a.length / 13, all: (this.a.length + this.glass.length) / 13 }; }
}

/* ── 그리기 ── */
export const BONES = 10;
const VS = `attribute vec3 p,n,c;attribute vec2 u,b;uniform mat4 B[${BONES}];uniform mat4 V,P;uniform float blink,ox;varying vec3 vN,vC,vR,vW;varying vec2 vU;varying float vM,vB;
void main(){mat4 m=B[int(b.x+.5)];vec4 w=m*vec4(p,1.);vW=w.xyz-vec3(ox,0.,0.);vN=mat3(m)*n;vC=c;vR=p;vU=u;if(b.y>2.5)vU.y+=blink*.6298828;vM=b.y;vB=b.x;gl_Position=P*V*w;}`;
const FS = `precision highp float;varying vec3 vN,vC,vR,vW;varying vec2 vU;varying float vM,vB;uniform sampler2D t;
float h(vec3 q){return fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=vC*texture2D(t,vU).rgb;
float l=.5+.5*n.y,k=max(0.,dot(n,normalize(vec3(-.38,.62,.68)))*.62+.38),a=1.;
if(vB>.5&&vB<3.5){if(vB>1.5)a*=1.-.16*smoothstep(2.3,1.75,vR.y);else a*=1.-.2*smoothstep(1.5,.7,vR.y)*(1.-.35*max(0.,n.z));}
else{float q=smoothstep(.3,.86,vW.y)*smoothstep(1.3,.45,length(vW.xz*vec2(1.,.8)));a*=1.-.34*q*(.55+.45*l);a*=1.-.2*smoothstep(.34,0.,vW.y);}
float li=(.34+.3*l+.42*k)*a;vec3 o=c*mix(vec3(.5,.44,.48),vec3(1.02,1.01,1.01),clamp(li,0.,1.));
if(vM<.5||vM>2.5)o*=.988+.024*ns(vR*46.);
if(vM>.5&&vM<1.5){vec3 r=reflect(vec3(0.,0.,-1.),n);o*=.9+.22*smoothstep(-.3,.9,r.y);o+=.34*pow(max(0.,dot(r,normalize(vec3(-.35,.6,.72)))),14.);}
if(vM>1.5&&vM<2.5){float e=.5+.42*pow(1.-abs(n.z),2.);e*=mix(1.,.22,step(.9,min(vC.r,min(vC.g,vC.b))));o+=.3*pow(max(0.,dot(reflect(vec3(0.,0.,-1.),n),normalize(vec3(-.3,.45,.85)))),30.);gl_FragColor=vec4(o*e,e);return;}
gl_FragColor=vec4(o,1.);}`;
const SV = 'attribute vec3 p;uniform mat4 V,P,M;varying vec2 q;void main(){q=p.xz;gl_Position=P*V*M*vec4(p,1.);}';
const SF = 'precision mediump float;varying vec2 q;uniform float s;void main(){float d=length(q),a=s*pow(max(0.,1.-d),1.7);gl_FragColor=vec4(vec3(.1,.08,.1)*a,a);}';

export class Painter {
  constructor(canvas, fine = true) { // fine이 false면 가장자리를 다듬지 않아 픽셀이 각지게 나온다(저화질)
    const gl = (this.gl = canvas.getContext('webgl', { alpha: true, antialias: fine, premultipliedAlpha: true, preserveDrawingBuffer: true })); this.cv = canvas; if (!gl) return;
    const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); return p; };
    this.p = prog(VS, FS); this.s = prog(SV, SF); this.u = {}; this.at = [['p', 3], ['n', 3], ['c', 3], ['u', 2], ['b', 2]].map(([k, n]) => [gl.getAttribLocation(this.p, k), n]); for (const k of ['V', 'P', 'blink', 't', 'ox']) this.u[k] = gl.getUniformLocation(this.p, k); this.u.B = gl.getUniformLocation(this.p, 'B[0]');
    this.su = {}; for (const k of ['V', 'P', 'M', 's']) this.su[k] = gl.getUniformLocation(this.s, k);
    this.q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
  }
  load(d, atlas, old) { // 덩어리와 겉그림을 그래픽 카드로
    const gl = this.gl, o = old || { b: gl.createBuffer(), t: gl.createTexture() }; gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferData(gl.ARRAY_BUFFER, d.buf, gl.DYNAMIC_DRAW); o.solid = d.solid; o.all = d.all;
    gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return o;
  }
  free(o) { if (o) { this.gl.deleteBuffer(o.b); this.gl.deleteTexture(o.t); } }
  // view: { x, y 보는 곳, h 화면 높이에 담을 길이, tilt 내려다보는 각도 }, list: [{ mesh, bones, blink, at 그림자 자리 }]
  draw(view, list) {
    const gl = this.gl, W = this.cv.width, H = this.cv.height, fov = 0.27, dist = view.h / 2 / Math.tan(fov / 2); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
    const P = perspective(fov, W / H, dist - 8 > 0.5 ? dist - 8 : 0.5, dist + 8), V = chain(T(0, 0, -dist), Rx(view.tilt ?? 0.09), T(-view.x, -view.y, 0));
    gl.useProgram(this.s); gl.uniformMatrix4fv(this.su.V, false, V); gl.uniformMatrix4fv(this.su.P, false, P); gl.bindBuffer(gl.ARRAY_BUFFER, this.q); const sp = gl.getAttribLocation(this.s, 'p'); gl.enableVertexAttribArray(sp); gl.vertexAttribPointer(sp, 3, gl.FLOAT, false, 0, 0); gl.depthMask(false);
    for (const [l] of this.at) if (l !== sp) gl.disableVertexAttribArray(l); if (!view.bare) for (const o of list) for (const [w, d, s] of [[1.15, 0.62, 0.3], [0.52, 0.36, 0.42]]) { gl.uniformMatrix4fv(this.su.M, false, chain(T(o.at, 0.004, 0.06), Sc(w, 1, d))); gl.uniform1f(this.su.s, s); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.depthMask(true); gl.useProgram(this.p); gl.uniformMatrix4fv(this.u.V, false, V); gl.uniformMatrix4fv(this.u.P, false, P); gl.uniform1i(this.u.t, 0);
    for (const glass of [false, true]) for (const o of list) { const g = o.mesh; if (glass && g.all === g.solid) continue; gl.bindBuffer(gl.ARRAY_BUFFER, g.b); gl.bindTexture(gl.TEXTURE_2D, g.t);
      let at = 0; for (const [l, n] of this.at) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 52, at); at += n * 4; }
      gl.uniformMatrix4fv(this.u.B, false, new Float32Array(o.bones.flat())); gl.uniform1f(this.u.blink, o.blink || 0); gl.uniform1f(this.u.ox, o.at); gl.depthMask(!glass); gl.drawArrays(gl.TRIANGLES, glass ? g.solid : 0, glass ? g.all - g.solid : g.solid); }
    gl.depthMask(true);
  }
}
