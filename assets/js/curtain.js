// 대문 커튼: 짙은 파랑 벨벳 주름 + 가운데 하트 모양 조명 + 인쇄물 같은 거친 낟알.
// 천은 조명 없는 판과 조명 받은 판 두 장을 미리 그려 두고, 세로로 가늘게 잘라 한 줄씩 옮겨 그린다.
// 열 때: 앞자락이 끌려가면 바깥쪽 천부터 주름이 겹겹이 몰리고, 밑단은 조금 늦게 따라오다 멈춘 뒤 살짝 흔들린다.
// 하트 조명은 천이 아니라 무대에 고정된 빛이라 천과 같이 움직이지 않고, 커튼이 걷히는 동안 서서히 꺼진다.

// 어둠 → 조명 받은 하늘빛 → 거의 흰 빛
const RAMP = [[0, [6, 11, 22]], [0.2, [16, 28, 48]], [0.42, [44, 68, 102]], [0.64, [104, 133, 170]], [0.84, [176, 197, 220]], [1, [228, 236, 244]]];
function ramp(t, o) {
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  let i = 1; while (i < RAMP.length - 1 && RAMP[i][0] < t) i++;
  const [a, A] = RAMP[i - 1], [b, B] = RAMP[i], k = (t - a) / (b - a);
  o[0] = A[0] + (B[0] - A[0]) * k; o[1] = A[1] + (B[1] - A[1]) * k; o[2] = A[2] + (B[2] - A[2]) * k;
}
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

// 하트(위가 둥근 고전 모양). t: 0..2π, 반환은 대략 x -16..16, y -17..12 (y는 아래로)
const heartPt = (t) => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];

// 하트 조명: 흰 하트를 흐리게 번진 그림자로 찍은 그림(투명도 = 밝기). 사파리도 되게 그림자로 번지게 한다
function lightCanvas(w, h, phone, zoom = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const k = (phone ? Math.min((w * 0.94) / 32, (h * 0.6) / 29) : Math.min((w * 0.62) / 32, (h * 0.86) / 29)) * zoom;
  const cx = w / 2, cy = h * (phone ? 0.47 : 0.5) - 2.5 * k;
  const blur = k * (phone ? 2.4 : 2.1);
  g.shadowColor = '#fff'; g.shadowBlur = blur; g.shadowOffsetX = w * 2;
  g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i <= 120; i++) { const [x, y] = heartPt((i / 120) * Math.PI * 2); const px = cx + x * k - w * 2, py = cy + y * k; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.closePath(); g.fill(); g.fill();
  return c;
}
function lightMap(w, h, phone) {
  const d = lightCanvas(w, h, phone).getContext('2d').getImageData(0, 0, w, h).data, out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] / 255;
  return out;
}

// 주름 단면: 주기가 조금씩 들쭉날쭉한 코사인, 마루는 넓고 골은 좁게. 주름마다 세기도 조금씩 다르다
function foldProfile(n, P, R) {
  const out = new Float32Array(n);
  let ph = R() * 6.28, per = P, target = P, amp = 1, nextAmp = 1;
  for (let x = 0; x < n; x++) {
    if (x % Math.round(P / 3) === 0) target = P * (0.72 + R() * 0.6);
    per += (target - per) * 0.02;
    const before = ph; ph += (Math.PI * 2) / per;
    if (Math.floor(before / 6.2832) !== Math.floor(ph / 6.2832)) nextAmp = 0.7 + R() * 0.3;
    amp += (nextAmp - amp) * 0.05;
    const c = 0.5 + 0.5 * Math.cos(ph);
    out[x] = (Math.pow(c, 0.65) * 0.85 + 0.15 * (0.5 + 0.5 * Math.cos(ph * 2 + 0.6))) * amp;
  }
  return out;
}

// 커튼 밝기 지도(0 어둠 … 1 빛). seam: 가운데 두 폭이 만나는 틈을 그릴지
function field(w, h, s, phone, seam, seed) {
  const R = rng(seed);
  const L = lightMap(w, h, phone);
  const P = Math.max(26, Math.min(48, w / s / 26)) * s, A = P * 0.9;
  const pad = Math.ceil(A) + 2, prof = foldProfile(w + pad * 2, P, R);
  const colS = new Float32Array(w), rowF = new Float32Array(h), rowV = new Float32Array(h);
  for (let x = 0; x < w; x++) colS[x] = Math.sin(x / (P * 3.7) + 1.3) * 0.7 + Math.sin(x / (P * 9.1)) * 0.3;
  for (let y = 0; y < h; y++) { const v = y / h; rowF[y] = v * v; rowV[y] = (0.86 + 0.14 * Math.sin(Math.min(1, v * 1.15) * Math.PI)) * (v < 0.06 ? 0.75 + v * 4.1 : 1); }
  const out = new Float32Array(w * h), mid = w / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = x + pad + A * rowF[y] * colS[x];
      const i0 = sx | 0, f = sx - i0, F = prof[i0] * (1 - f) + prof[i0 + 1] * f;
      const sm = Math.abs(x - mid) / (1.4 * s), cut = seam && sm < 3 ? 0.35 + 0.65 * Math.min(1, sm / 3) : 1;
      const l = L[y * w + x];
      const v = ((0.13 + 0.87 * l) * (0.3 + 0.7 * F) + 0.04 * F) * rowV[y] * cut;
      out[y * w + x] = v * 0.96 + (R() - 0.5) * 0.075 + 0.02;
    }
  }
  return out;
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export function makeCurtain(cv, { keep = () => 0.085, light = 1, grain = 1 } = {}) {
  const ctx = cv.getContext('2d'), B = document.createElement('canvas'), bx = B.getContext('2d'), M = document.createElement('canvas'), mx = M.getContext('2d');
  let F = null, p = 0, raf = 0;

  // 천 두 장(조명 없음 / 조명 받음)과 무대에 고정된 하트 빛
  function build() {
    const W = Math.max(2, cv.clientWidth || innerWidth), H = Math.max(2, cv.clientHeight || innerHeight), phone = W < 700;
    const s = Math.min(1.25, window.devicePixelRatio || 1, Math.sqrt(1.4e6 / (W * H)));
    const w = Math.max(2, Math.round((W * s) / 2) * 2), h = Math.max(2, Math.round(H * s));
    const R = rng(20261219);
    const P = Math.max(26, Math.min(48, W / 26)) * s, A = P * 0.9;
    const pad = Math.ceil(A) + 2, prof = foldProfile(w + pad * 2, P, R);
    const colS = new Float32Array(w), rowF = new Float32Array(h), rowV = new Float32Array(h);
    for (let x = 0; x < w; x++) colS[x] = Math.sin(x / (P * 3.7) + 1.3) * 0.7 + Math.sin(x / (P * 9.1)) * 0.3;
    for (let y = 0; y < h; y++) { const v = y / h; rowF[y] = v * v; rowV[y] = (0.86 + 0.14 * Math.sin(Math.min(1, v * 1.15) * Math.PI)) * (v < 0.06 ? 0.75 + v * 4.1 : 1); }
    const dk = new ImageData(w, h), lt = new ImageData(w, h), c1 = [0, 0, 0], c2 = [0, 0, 0], mid = w / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sx = x + pad + A * rowF[y] * colS[x], i0 = sx | 0, f = sx - i0, Fd = prof[i0] * (1 - f) + prof[i0 + 1] * f;
      const sm = Math.abs(x - mid) / (1.4 * s), cut = sm < 3 ? 0.35 + 0.65 * Math.min(1, sm / 3) : 1;
      const n = (R() - 0.5) * 0.075 * grain + 0.02, body = 0.3 + 0.7 * Fd, row = rowV[y] * cut * 0.96;
      ramp((0.13 * body + 0.04 * Fd) * row + n, c1); ramp((body + 0.04 * Fd) * row + n, c2);
      const q = (y * w + x) * 4;
      dk.data[q] = c1[0]; dk.data[q + 1] = c1[1]; dk.data[q + 2] = c1[2]; dk.data[q + 3] = 255;
      lt.data[q] = c2[0]; lt.data[q + 1] = c2[1]; lt.data[q + 2] = c2[2]; lt.data[q + 3] = 255;
    }
    const mk = (img) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(img, 0, 0); return c; };
    F = { w, h, s, dark: mk(dk), lit: mk(lt), light: lightCanvas(w, h, phone, light) };
    cv.width = B.width = M.width = w; cv.height = B.height = M.height = h;
  }

  // q: 0 닫힘 … 1 열림. dir: 움직이는 쪽(밑단이 늦게 따라오는 방향). swing: 멈춘 뒤 밑단 흔들림(px)
  function draw(q, dir = 1, swing = 0) {
    if (!F) return;
    const { w, h, s, dark, lit, light } = F, half = w / 2, k = keep();
    const width = (t) => half * (1 - (1 - k) * ease(Math.min(1, Math.max(0, t))));
    const gam = 1 + 1.15 * Math.sin(Math.PI * Math.min(1, Math.max(0, q))); // 움직이는 동안 바깥쪽부터 몰린다
    const pos = (u, t) => width(t) * Math.pow(u, gam);
    const lag = 0.12 * Math.sin(Math.PI * Math.min(1, Math.max(0, q)));
    const N = Math.max(24, Math.round(half / (8 * s))), sw = half / N, over = sw * 0.7;
    // 하트 조명은 서서히 꺼지고, 대신 무대 전체 조명이 켜져 걷힌 커튼이 양옆에 보이게 남는다
    const lv = 1 - smooth(0.1, 0.78, q), wash = 0.36 * smooth(0.04, 0.9, q);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    const glow = lv > 0.01 || wash > 0.01;
    if (glow) { bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, w, h); }
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < N; i++) {
        const u0 = i / N, u1 = (i + 1) / N;
        const t0 = pos(u0, q), t1 = pos(u1, q);
        const qb = q - dir * lag * u0;
        const b0 = pos(u0, qb) + swing * u0 * u0, b1 = pos(u1, qb) + swing * u1 * u1;
        const a = (t1 - t0) / sw;
        let left, shear, src;
        if (side === 0) { left = t0; shear = (b0 - t0) / h; src = u0 * half; }
        else { left = w - t1; shear = (t1 - b1) / h; src = w - u1 * half; }
        ctx.setTransform(a, 0, shear, 1, left, 0);
        ctx.drawImage(dark, src, 0, Math.min(sw + over, w - src), h, 0, 0, Math.min(sw + over, w - src), h);
        const shade = a < 0.97 ? `rgba(3,6,14,${((1 - a) * 0.32).toFixed(3)})` : ''; // 몰린 주름은 그늘이 진다
        if (shade) { ctx.fillStyle = shade; ctx.fillRect(0, 0, sw + over, h); }
        if (glow) { bx.setTransform(a, 0, shear, 1, left, 0); bx.drawImage(lit, src, 0, Math.min(sw + over, w - src), h, 0, 0, Math.min(sw + over, w - src), h); if (shade) { bx.fillStyle = shade; bx.fillRect(0, 0, sw + over, h); } }
      }
    }
    if (glow) {
      mx.clearRect(0, 0, w, h);
      if (wash > 0.01) { mx.globalAlpha = wash; mx.fillStyle = '#fff'; mx.fillRect(0, 0, w, h); }
      if (lv > 0.01) { mx.globalAlpha = lv; mx.drawImage(light, 0, 0); }
      mx.globalAlpha = 1;
      bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'destination-in'; bx.drawImage(M, 0, 0); bx.globalCompositeOperation = 'source-over';
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(B, 0, 0);
    }
  }

  function animate(to, ms, done) {
    cancelAnimationFrame(raf);
    const from = p, dir = to >= from ? 1 : -1, dur = ms * Math.abs(to - from), settle = ms ? 1100 : 0, t0 = performance.now();
    const step = () => {
      const e = performance.now() - t0;
      if (e < dur) { p = from + (to - from) * (e / dur); draw(p, dir); raf = requestAnimationFrame(step); return; }
      p = to;
      const z = e - dur;
      if (z < settle) { // 멈춘 뒤 밑단이 한 번 더 나갔다가 돌아온다
        draw(p, dir, -dir * 15 * F.s * Math.exp(-z / 300) * Math.sin((z / 1000) * Math.PI * 2 * 1.4));
        raf = requestAnimationFrame(step); return;
      }
      draw(p); done?.();
    };
    raf = requestAnimationFrame(step);
  }
  return {
    resize() { build(); draw(p); },
    set(q, dir = 1, swing = 0) { cancelAnimationFrame(raf); p = q; draw(p, dir, swing * (F?.s || 1)); }, // 한 장면만(배너 GIF 만들 때 dir·swing까지)
    animate,
    get progress() { return p; },
  };
}

// 같은 커튼을 두 가지 잉크(파랑 바탕 + 밝은 잉크)로 찍은 인쇄물처럼: 판(파란 면)에 까는 사진 대신.
// 어두운 데는 바탕 파랑, 밝은 데만 잉크가 올라오고, 잉크 얼룩과 낟알이 섞인다. 같은 크기는 한 번만 만든다.
const prints = new Map();
const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
export function printCurtain(W, H, base = '#3d5c8e', ink = '#d8e1ec', seed = 7031) {
  const key = `${W}x${H}${base}${ink}${seed}`;
  if (prints.has(key)) return prints.get(key);
  const p = new Promise((done) => {
    const s = 1.25, w = Math.max(2, Math.round(W * s)), h = Math.max(2, Math.round(H * s));
    const T = field(w, h, s, true, false, seed);
    const R = rng(99), B = hex(base), K = hex(ink);
    const img = new ImageData(w, h), d = img.data;
    // 잉크가 고르게 안 묻은 얼룩(아주 느린 물결)
    const blot = (x, y) => 0.5 + 0.25 * Math.sin(x * 0.021 + Math.sin(y * 0.013) * 2) + 0.25 * Math.sin(y * 0.017 + Math.sin(x * 0.009) * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let k = (T[i] - 0.34) / 0.5; k = k < 0 ? 0 : k > 1 ? 1 : k; k = k * k * (3 - 2 * k);
      k = k * (0.82 + 0.18 * blot(x, y)) + (R() - 0.5) * 0.22;
      if (R() < 0.012) k += 0.5; // 튄 잉크 점
      k = k < 0 ? 0 : k > 1 ? 1 : k;
      const q = i * 4; d[q] = B[0] + (K[0] - B[0]) * k; d[q + 1] = B[1] + (K[1] - B[1]) * k; d[q + 2] = B[2] + (K[2] - B[2]) * k; d[q + 3] = 255;
    }
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(img, 0, 0);
    c.toBlob((b) => done(b ? URL.createObjectURL(b) : c.toDataURL('image/jpeg', 0.82)), 'image/jpeg', 0.84);
  });
  prints.set(key, p); return p;
}
