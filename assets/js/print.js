// 구성품에 찍는 글자와 그림: 입장권, 종이 팔찌, 긁는 카드의 은박, 스티커, 폴라로이드의 손글씨. 자리와 옮기기는 kit.js가 맡는다.
// 글자는 전부 캔버스에 그림으로 찍는다. 글씨로 두면 폰의 글자 크기 설정이나 글꼴 차이 때문에 칸을 넘어 잘린다.
export const lum = (h) => { const v = parseInt(String(h || '#111').slice(1), 16); return (v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11; };
const TALL = '900 extra-condensed 100px Archivo, "Inter Tight", sans-serif', WIDE = '800 expanded 100px Archivo, "Inter Tight", sans-serif', FAT = '400 100px "Dela Gothic One", Archivo, "Inter Tight", sans-serif', PEN = '400 100px "Pinyon Script", cursive';
export const HAND = '400 100px "Nothing You Could Do", cursive', BOLD = '700 100px "Inter Tight", sans-serif', THIN = '400 100px "Inter Tight", sans-serif';
const at = (font, px) => font.replace('100px', `${px}px`);
const dpr = () => Math.min(2, window.devicePixelRatio || 1);

// 두꺼운 스티커 글꼴은 쓰는 글자만 받는다(한자 한 벌이 너무 커서). 2.5초 안에 안 오면 있는 글꼴로 먼저 찍고, 다 오면 late로 다시 찍는다
const got = new Map();
export async function fonts(words, late) {
  const text = [...new Set((words.join('') + words.join('').toUpperCase() + 'Seventh').replace(/\s/g, ''))].sort().join('');
  const load = (l) => Promise.allSettled(l.map(([f, t]) => document.fonts.load(f, t)));
  if (!got.has(text)) got.set(text, Promise.all([load([[TALL, 'A'], [WIDE, 'A'], [BOLD, 'A'], [THIN, '0'], [HAND, 'A']]), new Promise((r) => { document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Pinyon+Script&text=${encodeURIComponent(text)}&display=swap`, onload: r, onerror: r })); }).then(() => load([[FAT, text], [PEN, 'Seventh']]))]));
  const all = got.get(text); if ((await Promise.race([all, new Promise((r) => setTimeout(r, 2500, 'late'))])) === 'late') all.then(late);
}

const pen = document.createElement('canvas').getContext('2d');
const size = (text, font) => { pen.font = font; const m = pen.measureText(text); return { adv: m.width, l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent }; };

// 칸에 새 캔버스를 넣는다. 크기는 실제 화면 점
const fresh = (box, w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); box.replaceChildren(c); return [c, c.getContext('2d')]; };
const sharp = () => Math.min(3, Math.max(2, window.devicePixelRatio || 1));

// 글자 몇 줄. 크기 k는 물건 너비(--w)의 몇 배인지. 칸보다 넓으면 잘리지 않고 통째로 줄어든다(.tx canvas)
export function write(box, text, k, { font = WIDE, lead = 1.04, track = 0 } = {}) {
  const w = box.closest('.it, .big').offsetWidth, q = sharp(), px = w * k * q, f = at(font, px), L = px * lead, g = px * track; if (!w) return;
  const rows = [].concat(text).map((s) => { const m = size(s, f); return { s, l: m.l, w: m.w + g * ([...s].length - 1), a: m.a, d: m.h - m.a }; }), pad = Math.ceil(px * 0.06) + 1, top = Math.max(...rows.map((r, i) => r.a - i * L)), low = Math.max(...rows.map((r, i) => r.d + i * L));
  const [c, x] = fresh(box, Math.ceil(Math.max(...rows.map((r) => r.w))) + pad * 2, Math.ceil(top + low) + pad * 2); c.style.width = `calc(var(--w) * ${(c.width / q / w).toFixed(5)})`; c.style.height = `calc(var(--w) * ${(c.height / q / w).toFixed(5)})`; c.textContent = [].concat(text).join(' ');
  x.font = f; x.fillStyle = getComputedStyle(box).color; rows.forEach((r, i) => { const Y = pad + top + i * L; if (!g) return x.fillText(r.s, pad + r.l, Y); let n = 0, s = ''; for (const ch of r.s) { x.fillText(ch, pad + r.l + x.measureText(s).width + g * n++, Y); s += ch; } });
}
// 칸에 꽉 차게 늘여 찍는 제목
export function wideTitle(box, text) { const q = sharp(), m = size(text, TALL), [c, x] = fresh(box, box.offsetWidth * q, box.offsetHeight * q), o = 2; x.setTransform((c.width - o * 2) / m.w, 0, 0, (c.height - o * 2) / m.h, o, o); x.font = TALL; x.fillStyle = getComputedStyle(box).color; x.fillText(text, m.l, m.a); }
// 테두리만 있는 되풀이 글자
export function outline(box, text) { const one = text.toUpperCase(), n = Math.max(2, Math.round(17 / [...one].reduce((s, c) => s + (c.codePointAt(0) > 0x2e80 ? 1.35 : 0.8), 0))), all = Array(n).fill(one).join(' '), m = size(all, FAT), o = 6, [c, x] = board(box, m.w + o * 2, m.h + o * 2); x.font = FAT; x.strokeStyle = getComputedStyle(box).color; x.lineWidth = 4.5; x.lineJoin = 'round'; x.strokeText(all, o + m.l, o + m.a); return c; }
// 너비 w, 높이 h로 본 그림을 칸 한가운데에 통째로 들어가게 그릴 판
function board(box, w, h) { const q = sharp(), [c, x] = fresh(box, box.offsetWidth * q, box.offsetHeight * q), s = Math.min(c.width / w, c.height / h); x.setTransform(s, 0, 0, s, (c.width - w * s) / 2, (c.height - h * s) / 2); return [c, x]; }

// 스프레이로 뿌린 듯 가장자리가 자글자글한 숫자
export function spray(c, text, ink) {
  const H = 150, m = size(text, at(WIDE, 150)), pad = 26, W = Math.ceil(m.w + pad * 2); c.width = W; c.height = Math.ceil(m.h + pad * 2); const x = c.getContext('2d');
  x.font = at(WIDE, H); x.shadowColor = '#000'; x.shadowBlur = 15; x.shadowOffsetX = 4000; for (let i = 0; i < 2; i++) x.fillText(text, pad + m.l - 4000, pad + m.a);
  const d = x.getImageData(0, 0, W, c.height), v = parseInt(ink.slice(1), 16);
  for (let i = 0; i < d.data.length; i += 4) { const a = d.data[i + 3] / 255; d.data[i] = v >> 16; d.data[i + 1] = (v >> 8) & 255; d.data[i + 2] = v & 255; d.data[i + 3] = 255 * Math.max(0, Math.min(1, (a - 0.22 - Math.random() * 0.46) * 4)); }
  x.putImageData(d, 0, 0);
}

/* ── 종이 팔찌 ── */
// 겉면을 납작하게 한 장 찍어 두고(높이를 100으로 본 자리), 펼친 모습부터 고리까지 가는 세로 조각으로 잘라 그린다
function face(p, kind, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = H / 100, L = W / k; x.scale(k, k);
  const [bg, ink] = kind ? [p.color.vinyl, lum(p.color.vinyl) > 120 ? '#111111' : p.color.label] : [p.poster?.paper || p.color.sleeve, p.poster?.ink || '#111111'];
  x.fillStyle = '#f7f6f2'; x.fillRect(0, 0, L, 100); x.fillStyle = bg; x.fillRect(112, 0, L - 112 - 96, 100);
  x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 1.3; for (let r = 0; r < 6; r++) { x.beginPath(); for (let i = 0; i <= 10; i++) x.lineTo(i % 2 ? 24 + r * 12 : 14 + r * 12, i * 10); x.stroke(); }
  x.fillStyle = '#1a1a1a'; x.save(); x.translate(97, 50); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '500 17px "DM Mono", monospace'; x.fillText(String(p.price).replace(/\D/g, '').padStart(6, '0'), 0, 1); x.restore();
  // 토막마다 너비를 재서 남는 자리를 똑같이 나눈다
  const TOP = 82, T = (text, font, px0) => { const px = px0 * Math.min(1, TOP / size(text, at(font, px0)).h), m = size(text, at(font, px)); /* 띠보다 키가 크면 위아래가 잘리니 줄인다 */ return { w: m.w, draw: (X, fat) => { x.font = at(font, px); const Y = 50 + m.a - m.h / 2; x.fillText(text, X + m.l, Y); if (fat) { x.lineWidth = fat; x.strokeText(text, X + m.l, Y); } } }; };
  const two = (a, b, px) => { const A = size(a, at(WIDE, px)), B = size(b, at(WIDE, px)); return { w: Math.max(A.w, B.w), draw: (X) => { x.font = at(WIDE, px); x.fillText(a, X + A.l, 45); x.fillText(b, X + B.l, 55 + B.a); } }; };
  const arrow = { w: 74, draw: (X) => { x.lineWidth = 13; x.strokeStyle = ink; x.beginPath(); x.moveTo(X, 50); x.lineTo(X + 66, 50); x.moveTo(X + 40, 22); x.lineTo(X + 68, 50); x.lineTo(X + 40, 78); x.stroke(); } };
  const check = { w: 60, draw: (X) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2 === 0) x.fillRect(X + i * 10, 15 + j * 10, 10, 10); } };
  const name = p.end.name, tr = p.tracks?.[0], names = p.polaroids.map((q) => q.name.toUpperCase()).join(' × ');
  const parts = kind ? [T('THE', WIDE, 74), T('Seventh', PEN, 128), T('CHRISTMAS', WIDE, 74)] : [T(name, TALL, 100), arrow, two(names, 'SIDE A', 31), T((tr?.title || '').toUpperCase(), FAT, 62), check];
  const room = L - 112 - 96, sum = parts.reduce((s, q) => s + q.w, 0), pad = 30, gap0 = kind ? 14 : 26, f = Math.min(1, (room - pad * 2 - gap0 * (parts.length - 1)) / sum), gap = Math.min(kind ? 60 : 90, (room - pad * 2 - sum * f) / (parts.length - 1));
  let X = 112 + (room - sum * f - gap * (parts.length - 1)) / 2; x.fillStyle = ink; if (kind) { x.strokeStyle = ink; }
  parts.forEach((q, i) => { x.save(); x.translate(X, 50 - 50 * f); x.scale(f, f); q.draw(0, kind && i === 1 ? 2.2 : 0); x.restore(); X += q.w * f + gap; });
  return c;
}
export function band(c, p, kind) {
  const el = c.parentNode, TILT = 0.3, TURN = Math.PI * 2 * 1.05; let W, H, R, img, t = 0;
  const draw = () => {
    const x = c.getContext('2d'), k = (t * TURN) / W, cx = c.width / 2, cy = c.height / 2 + (k ? (1 - Math.cos(Math.min(Math.PI, (k * W) / 2))) / k : 0) * TILT * 0.5, step = 2, N = Math.ceil(W / step), order = [];
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); if (!t) { x.drawImage(img, cx - W / 2, c.height / 2 - H / 2); return; }
    for (let i = 0; i < N; i++) order.push(i); order.sort((a, b) => Math.abs(b - N / 2) - Math.abs(a - N / 2));
    for (const i of order) { const s = i * step - W / 2, a = (s + step / 2) * k, C = Math.cos(a), S = Math.sin(a), w = Math.min(W - i * step, step + Math.min(14, 1.3 / Math.max(0.05, Math.abs(C)))); /* 옆으로 꺾인 조각일수록 더 겹쳐서 틈을 없앤다 */ x.setTransform(C, -S * TILT, 0, 1, cx + Math.sin(s * k) / k, cy - ((1 - Math.cos(s * k)) / k) * TILT); if (C > 0) x.drawImage(img, i * step, 0, w, H, 0, -H / 2, w, H); else { x.fillStyle = Math.abs(s) > W / 2 - H ? '#dedcd5' : '#e9e7e1'; x.fillRect(0, -H / 2, w, H); } }
  };
  const fit = () => { const d = dpr(); W = Math.round(el.offsetWidth * d); H = Math.round(el.offsetHeight * d); if (!W) return; R = W / TURN; c.width = W + 4; c.height = Math.ceil(H + R * 2 * TILT + 8); c.style.width = `${c.width / d}px`; c.style.height = `${c.height / d}px`; img = face(p, kind, W, H); draw(); };
  fit(); let w0 = innerWidth, tm = 0; const re = () => { if (!el.isConnected) return removeEventListener('resize', re); if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(tm); tm = setTimeout(fit, 160); }; addEventListener('resize', re);
  let to = 0, raf = 0;
  const roll = (ms) => { to = to ? 0 : 1; el.classList.toggle('loop', !!to); const from = t, t0 = performance.now(); cancelAnimationFrame(raf); const go = (n) => { const q = ms ? Math.min(1, (n - t0) / ms) : 1, e = 1 - (1 - q) ** 3; t = from + (to - from) * e; if (q === 1) t = to; draw(); if (q < 1 && el.isConnected) raf = requestAnimationFrame(go); }; go(performance.now()); };
  roll.fit = fit; return roll;
}

/* ── 긁는 카드의 은박 ── */
export function coat(c, word, onClear) {
  const d = dpr(), W = c.width = Math.round(c.offsetWidth * d), H = c.height = Math.round(c.offsetHeight * d), x = c.getContext('2d'); if (!W) return () => {};
  x.fillStyle = '#b4b5b3'; x.fillRect(0, 0, W, H); const em = size(word, at(WIDE, 100)), px = Math.min(H * 0.085, (W * 0.93) / ((em.w * 2) / 100 + 1.3)), sw = (em.w * px) / 100, cap = (em.a * px) / 100; x.font = at(WIDE, px); x.fillStyle = '#a3a4a2';
  const n = Math.floor((H * 0.93 - cap) / (px * 1.62)) + 1, y0 = (H - cap - (n - 1) * px * 1.62) / 2 + cap, mx = W * 0.035; // 낱말이 가장자리에서 잘리지 않게, 둘 · 하나 · 둘로 엇갈려 통째로만
  for (let r = 0; r < n; r++) for (const X of r % 2 ? [(W - sw) / 2] : [mx, W - mx - sw]) x.fillText(word, X, y0 + r * px * 1.62);
  const g = x.getImageData(0, 0, W, H); for (let i = 0; i < g.data.length; i += 4) { const n = (Math.random() - 0.5) * 34 + (Math.random() > 0.985 ? 46 : 0); g.data[i] += n; g.data[i + 1] += n; g.data[i + 2] += n; } x.putImageData(g, 0, 0);
  x.globalCompositeOperation = 'destination-out'; const GX = 24, GY = 12, hit = new Set(), R = H * 0.115; let done = false, lx = 0, ly = 0;
  const clear = () => { if (done) return; done = true; onClear(); };
  const rub = (X, Y) => { const n = Math.max(1, Math.ceil(Math.hypot(X - lx, Y - ly) / (R * 0.35))); for (let i = 0; i <= n; i++) { const a = lx + ((X - lx) * i) / n, b = ly + ((Y - ly) * i) / n; x.beginPath(); for (let j = 0; j < 9; j++) { const q = (j / 9) * 6.283, r = R * (0.78 + Math.random() * 0.4); x.lineTo(a + Math.cos(q) * r, b + Math.sin(q) * r); } x.fill(); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const p = Math.floor(((a + u * R * 0.8) / W) * GX), o = Math.floor(((b + v * R * 0.8) / H) * GY); if (p >= 0 && o >= 0 && p < GX && o < GY) hit.add(o * GX + p); } } lx = X; ly = Y; if (hit.size > GX * GY * 0.62) clear(); };
  const pos = (e) => { // 카드가 기울어 있어서 되돌려 잰다
    const b = c.getBoundingClientRect(), r = (-(parseFloat(getComputedStyle(c.closest('.it')).rotate) || 0) * Math.PI) / 180, X = e.clientX - (b.left + b.right) / 2, Y = e.clientY - (b.top + b.bottom) / 2; return [(X * Math.cos(r) - Y * Math.sin(r)) * d + W / 2, (X * Math.sin(r) + Y * Math.cos(r)) * d + H / 2];
  };
  c.addEventListener('pointerdown', (e) => { if (done || e.button) return; e.stopPropagation(); try { c.setPointerCapture(e.pointerId); } catch { /* 이미 놓음 */ } [lx, ly] = pos(e); rub(lx, ly); const mv = (m) => { for (const q of m.getCoalescedEvents?.().length ? m.getCoalescedEvents() : [m]) rub(...pos(q)); }, end = () => { for (const [n, f] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) c.removeEventListener(n, f); }; c.addEventListener('pointermove', mv); c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); });
  return clear;
}

/* ── 스티커 ── */
const heart = 'M0 -2C-6 -11 -21 -14 -21 -26C-21 -37 -8 -40 0 -30C8 -40 21 -37 21 -26C21 -14 6 -11 0 -2Z';
const turns = (n, s, a = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i + a})">${s}</g>`).join('');
const MARK = { // 가운데가 0,0이고 반지름 40쯤인 납작한 표시
  lucky: `${turns(4, `<path fill="currentColor" d="${heart}"/>`, 45)}<path fill="none" stroke="currentColor" stroke-width="5" d="M0 0C3 16 6 28 14 40"/>`,
  arctic: turns(6, '<path fill="none" stroke="currentColor" stroke-width="7.5" d="M0 0V-39M-12 -37L0 -24L12 -37"/>'),
  chronic: '<g fill="none" stroke="currentColor" stroke-width="8"><circle cx="-14" r="22"/><circle cx="14" r="22"/></g><path fill="none" stroke="var(--mk, #111)" stroke-width="15" d="M-1.5 -18A22 22 0 0 1 6.5 -8"/><path fill="none" stroke="currentColor" stroke-width="8" d="M-4 -19.6A22 22 0 0 1 7.7 -4"/>',
  radio: '<g fill="none" stroke="currentColor" stroke-width="5"><circle r="31"/><circle r="15"/><path d="M0 -41V-22M0 22V41M-41 0H-22M22 0H41"/></g><path fill="currentColor" d="M0 0V-31A31 31 0 0 1 31 0Z"/>',
};
export const mark = (id) => `<svg viewBox="-44 -44 88 88" aria-hidden="true">${MARK[id] || MARK.arctic}</svg>`;
const lit = (p) => [p.color.text, p.color.vinyl, p.color.sleeve].find((c) => lum(c) > 80) || '#fff';
const ring = (n, a, b) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? b : a, q = (Math.PI * i) / n; return `${(Math.sin(q) * r).toFixed(1)},${(-Math.cos(q) * r).toFixed(1)}`; }).join(' ');
export const burst = (p) => `<svg viewBox="-60 -60 120 120" aria-hidden="true" style="color:${lit(p)}"><circle r="59" fill="#fff"/><polygon points="${ring(26, 55, 47.5)}" fill="#111"/><g transform="scale(.82)">${MARK[p.id] || MARK.arctic}</g></svg>`;
export function pill(box, p) {
  const t = p.polaroids.map((q) => q.name.toUpperCase()).join(' × '), f = at(WIDE, 30), m = size(t, f), w = m.w + 76, ink = p.poster?.ink || '#111', [, x] = board(box, w + 2, 78); x.translate(1, 1);
  const cap = (o) => { const r = 38 - o; x.beginPath(); x.arc(38, 38, r, Math.PI / 2, Math.PI * 1.5); x.arc(w - 38, 38, r, -Math.PI / 2, Math.PI / 2); x.closePath(); };
  x.fillStyle = '#fff'; cap(0); x.fill(); x.fillStyle = p.poster?.paper || p.color.sleeve; cap(7); x.fill(); x.strokeStyle = x.fillStyle = ink; x.lineWidth = 2.4; cap(13); x.stroke(); x.font = f; x.fillText(t, 38 + m.l, 38 + m.a - m.h / 2);
}
// 첫 곡 제목을 두 줄로 쌓아 오려 낸 스티커(한자 넉 자는 두 자씩). 높이는 글자 모양에서 나온다(--k)
export function logo(box, p) {
  const s = (p.tracks?.[0]?.title || p.end.name).toUpperCase(), han = /^[\u2e80-\u9fff]+$/.test(s), ln = han ? (s.length > 2 ? [s.slice(0, Math.ceil(s.length / 2)), s.slice(Math.ceil(s.length / 2))] : [s]) : s.split(' '), bg = p.color.vinyl, ink = lum(bg) > 120 ? '#111' : p.color.label;
  let y = 0; const W = 300, row = []; for (const w of ln) { const m = size(w, FAT), k = W / m.w; y += m.a * k; row.push([m.l * k, y, k, w]); y += (m.h - m.a) * k + 9; }
  const H = y - 9, lean = H * 0.16, w = W + 76 + lean, h = H + 76; if (box.matches('.it')) box.style.setProperty('--k', (h / w).toFixed(3));
  const [, x] = board(box, w, h); x.translate(38 + lean, 38); x.transform(1, 0, -Math.tan(Math.PI / 20), 1, 0, 0); x.lineJoin = 'round';
  for (const [c, sw] of [['#fff', 62], [bg, 38], [ink, 0]]) for (const [X, Y, k, t] of row) { x.save(); x.translate(X, Y); x.scale(k, k); x.font = FAT; x.fillStyle = x.strokeStyle = c; if (sw) { x.lineWidth = sw / k; x.strokeText(t, 0, 0); } x.fillText(t, 0, 0); x.restore(); }
}
