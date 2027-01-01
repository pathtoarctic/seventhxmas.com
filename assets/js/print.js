// 구성품에 찍는 글자와 그림: 입장권의 큰 제목과 스프레이 숫자, 종이 팔찌, 긁는 카드의 은박, 스티커. 자리와 옮기기는 kit.js가 맡는다.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const lum = (h) => { const v = parseInt(String(h || '#111').slice(1), 16); return (v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11; };
const TALL = '900 extra-condensed 100px Archivo, "Inter Tight", sans-serif', WIDE = '800 expanded 100px Archivo, "Inter Tight", sans-serif', FAT = '400 100px "Dela Gothic One", Archivo, "Inter Tight", sans-serif', PEN = '400 100px "Pinyon Script", cursive';
const at = (font, px) => font.replace('100px', `${px}px`);
const dpr = () => Math.min(2, window.devicePixelRatio || 1);

// 두꺼운 스티커 글꼴은 쓰는 글자만 받는다(한자 한 벌이 너무 커서)
export async function fonts(words) {
  const text = [...new Set((words.join('') + words.join('').toUpperCase() + 'Seventh').replace(/\s/g, ''))].sort().join(''), id = 'f' + [...text].map((c) => c.codePointAt(0).toString(36)).join('');
  if (!document.getElementById(id)) await Promise.race([new Promise((r) => { const l = Object.assign(document.createElement('link'), { id, rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Pinyon+Script&text=${encodeURIComponent(text)}&display=swap`, onload: r, onerror: r }); document.head.append(l); }), new Promise((r) => setTimeout(r, 4000))]);
  await Promise.race([Promise.allSettled([document.fonts.load(TALL, 'A'), document.fonts.load(WIDE, 'A'), document.fonts.load(FAT, text), document.fonts.load(PEN, 'Seventh')]), new Promise((r) => setTimeout(r, 4000))]);
}

const pen = document.createElement('canvas').getContext('2d');
const size = (text, font) => { pen.font = font; const m = pen.measureText(text); return { adv: m.width, l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent }; };

// 브라우저마다 글자 폭을 다르게 재도(특히 아이폰) 재 둔 폭을 넘지 않게 묶는다: 그래야 칸 밖으로 잘리지 않는다
const keep = (m) => `textLength="${m.adv.toFixed(1)}" lengthAdjust="spacingAndGlyphs"`;

// 칸에 꽉 차게 늘여 찍는 제목
export const wideTitle = (text) => { const m = size(text, TALL); return `<svg viewBox="${-m.l} ${-m.a} ${m.w} ${m.h}" preserveAspectRatio="none" aria-hidden="true"><text fill="currentColor" ${keep(m)} style='font:${TALL}'>${esc(text)}</text></svg>`; };
// 테두리만 있는 되풀이 글자
export const outline = (text) => { const one = text.toUpperCase(), n = Math.max(2, Math.round(17 / [...one].reduce((s, c) => s + (c.codePointAt(0) > 0x2e80 ? 1.35 : 0.8), 0))), all = Array(n).fill(one).join(' '), m = size(all, FAT), o = 5; return `<svg viewBox="${-m.l - o} ${-m.a - o} ${m.w + o * 2} ${m.h + o * 2}" aria-hidden="true"><text ${keep(m)} style='font:${FAT}' fill="none" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round">${esc(all)}</text></svg>`; };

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
  return (ms) => { to = to ? 0 : 1; el.classList.toggle('loop', !!to); const from = t, t0 = performance.now(); cancelAnimationFrame(raf); const go = (n) => { const q = ms ? Math.min(1, (n - t0) / ms) : 1, e = 1 - (1 - q) ** 3; t = from + (to - from) * e; if (q === 1) t = to; draw(); if (q < 1 && el.isConnected) raf = requestAnimationFrame(go); }; go(performance.now()); };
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
export function pill(p) {
  const t = p.polaroids.map((q) => q.name.toUpperCase()).join(' × '), m = size(t, at(WIDE, 30)), w = m.w + 62, bg = p.poster?.paper || p.color.sleeve, ink = p.poster?.ink || '#111';
  return `<svg viewBox="0 0 ${w + 14} 76" aria-hidden="true"><rect width="${w + 14}" height="76" rx="38" fill="#fff"/><rect x="7" y="7" width="${w}" height="62" rx="31" fill="${bg}"/><rect x="13" y="13" width="${w - 12}" height="50" rx="25" fill="none" stroke="${ink}" stroke-width="2.4"/><text x="${7 + 31 + m.l}" y="${38 + m.a - m.h / 2}" fill="${ink}" ${keep(m)} style='font:${at(WIDE, 30)}'>${esc(t)}</text></svg>`;
}
// 첫 곡 제목을 두 줄로 쌓아 오려 낸 스티커(한자 넉 자는 두 자씩)
export function logo(p) {
  const s = (p.tracks?.[0]?.title || p.end.name).toUpperCase(), han = /^[\u2e80-\u9fff]+$/.test(s), ln = han ? (s.length > 2 ? [s.slice(0, Math.ceil(s.length / 2)), s.slice(Math.ceil(s.length / 2))] : [s]) : s.split(' '), bg = p.color.vinyl, ink = lum(bg) > 120 ? '#111' : p.color.label;
  let y = 0; const W = 300, row = []; for (const w of ln) { const m = size(w, FAT), k = W / m.w; y += m.a * k; row.push([m.l * k, y, k, w, m]); y += (m.h - m.a) * k + 9; }
  const layer = (c, sw) => `<g fill="${c}"${sw ? ` stroke="${c}" stroke-linejoin="round"` : ''}>${row.map(([X, Y, k, w, m]) => `<text transform="translate(${X} ${Y}) scale(${k})"${sw ? ` stroke-width="${sw / k}"` : ''} ${keep(m)} style='font:${FAT}'>${esc(w)}</text>`).join('')}</g>`, H = y - 9;
  return { ratio: (H + 76) / (W + 76 + H * 0.16), svg: `<svg viewBox="${-38 - H * 0.16} -38 ${W + 76 + H * 0.16} ${H + 76}" aria-hidden="true"><g transform="skewX(-9)">${layer('#fff', 62)}${layer(bg, 38)}${layer(ink)}</g></svg>` };
}
