// LP에 끼워 주는 접힌 포스터: 재킷 위로 비어져 나온 종이를 잡아당기면(누르기만 해도) 접힌 자국대로 펼쳐진다.
// 가로 세 칸 × 세로 두 칸으로 접혀 있다. t(0~1) 하나로 움직인다: 뽑기 → 화면 가운데로 → 아래로 펴기 → 왼쪽 → 오른쪽.
// 펼친 뒤 누르거나 끌거나 Esc·스크롤하면 거꾸로 접혀서 재킷으로 들어간다. 사진과 종이 색은 hub.json의 shop → poster.
import { onPull, tint } from './lp.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const part = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const OUT = 0.2, SHAPE = 1216 / 832; // OUT까지는 재킷에서 뽑는 동안
let now = null;

const cell = (x, y, cls, name = '') => `<div class="pn ${cls}"><i class="f" style="background-position:${x * 50}% ${y * 100}%"></i><i class="b">${name ? `<b>${esc(name).replace(/ (\S+)$/, '<br>$1')}</b>` : ''}</i></div>`;
const half = (y, cls, name = '') => `<div class="hf ${cls}">${cell(1, y, 'm', name)}${cell(2, y, 'r')}${cell(0, y, 'l')}</div>`;

export function mountPosters(good) {
  onPull((e, id, ps) => grab(e, good(id), ps));
  return { open: (id, from) => { const ps = from || [...document.querySelectorAll(`main .lp[data-lp="${id}"] .ps`)].at(0); if (ps) make(good(id), ps)?.go(1); }, peek: (p) => { if (p.poster) new Image().src = p.poster.image; } };
}

const nap = (e) => { e.preventDefault(); e.stopPropagation(); }; // 손을 뗄 때 생기는 누름이 뒤의 링크로 가지 않게
// 종이를 잡는 순간부터: 손을 따라오다가, 놓으면 마저 펼쳐지거나 도로 들어간다
function grab(e, p, ps) {
  if (e.button || !p?.poster) return; const X = e.clientX, Y = e.clientY; let o = null, moved = false;
  const move = (m) => {
    const dx = m.clientX - X, dy = m.clientY - Y; if (!moved) { if (Math.hypot(dx, dy) < 6) return; moved = true; try { ps.setPointerCapture(m.pointerId); } catch { /* 이미 놓음 */ } o = make(p, ps); }
    if (o) { const d = o.side ? dx : -dy, r = o.rise(); o.hold(d <= r ? (OUT * Math.max(0, d)) / r : OUT + ((d - r) / (Math.min(innerHeight, 900) * 0.42)) * (1 - OUT)); }
  };
  const end = (m) => { for (const [n, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) ps.removeEventListener(n, f); if (m.type === 'pointerup') { addEventListener('click', nap, { capture: true, once: true }); setTimeout(() => removeEventListener('click', nap, { capture: true }), 80); } if (moved) o?.go(m.type === 'pointerup' && o.t > 0.1 ? 1 : 0); else if (m.type === 'pointerup') make(p, ps)?.go(1); };
  ps.addEventListener('pointermove', move); ps.addEventListener('pointerup', end); ps.addEventListener('pointercancel', end);
}

function make(p, ps) {
  if (now) { if (now.ps === ps) return now; now.kill(); }
  const lp = ps.closest('.lp'), sl = lp?.querySelector('.sl'), side = !!lp && lp.clientWidth / lp.clientHeight >= 1.1, tilt = lp ? (side ? 0 : -1.2) : parseFloat(getComputedStyle(ps).rotate) || 0, LOW = lp ? 0 : OUT, /* 바닥에 놓인 종이는 뽑을 데가 없다 */ back = document.activeElement;
  const el = document.createElement('div'); el.className = 'po'; el.style.cssText = `${tint(p)};--paper:${esc(p.poster.paper)};--ink2:${esc(p.poster.ink || '#111')};--pic:url("${new URL(p.poster.image, document.baseURI).href}")`;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', p.poster.alt || `${p.end.name} 포스터`); el.tabIndex = -1;
  el.innerHTML = `<div class="po-bg"></div><div class="po-3d"><div class="sheet"><i class="sh"></i>${half(0, 'up')}${half(1, 'dn', p.end.name)}</div></div><button type="button" class="po-x" aria-label="포스터 접기"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2.5 2.5 11 11m0-11-11 11"/></svg></button>`;
  document.body.append(el); (lp || ps).classList.add('pulled');
  const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)], sheet = $('.sheet'), wrap = $('.po-3d'), bg = $('.po-bg'), dn = $('.dn'), L = $$('.l'), R = $$('.r'), M = $$('.m'), sh = $('.sh');
  let goal = null, raf = 0, last = 0, bend = [1, 1, 1], over = -1;

  const o = {
    ps, side, t: LOW,
    rise: () => { const a = ps.getBoundingClientRect(), s = sl.getBoundingClientRect(); return Math.max(60, side ? s.right - a.left : a.bottom - s.top); },
    hold(t) { goal = null; o.t = clamp(t); draw(); },
    go(g) { goal = g; if (g) { el.classList.add('open'); el.focus({ preventScroll: true }); } else el.classList.remove('open'); if (calm.matches) o.t = g || LOW; last = 0; if (!raf) raf = requestAnimationFrame(step); },
    kill() { cancelAnimationFrame(raf); now = null; el.remove(); document.documentElement.style.backgroundColor = ''; (lp || ps).classList.remove('pulled'); removeEventListener('wheel', away); removeEventListener('resize', draw); removeEventListener('hashchange', o.kill); if (el.contains(document.activeElement) || document.activeElement === document.body) back?.focus?.({ preventScroll: true }); },
  };
  const away = () => { if (goal === 1) o.go(0); };

  function step(n) {
    raf = 0; const dt = last ? Math.min(40, n - last) : 16; last = n; let more = false;
    if (goal != null) { const end = goal || LOW, d = end - o.t; o.t = Math.abs(d) < 0.002 ? end : clamp(o.t + Math.sign(d) * Math.min(Math.abs(d), (dt / 1000) * (goal ? 0.72 : 1.05) * (0.3 + Math.min(1, Math.abs(d) * 5)))); more = o.t !== end; }
    bend = bend.map((b, i) => { const g = over === i ? 0 : 1, v = b + (g - b) * Math.min(1, dt / 110); if (Math.abs(g - v) > 0.004) { more = true; return v; } return g; });
    draw(); if (goal === 0 && o.t === LOW) { o.kill(); return; } if (more) raf = requestAnimationFrame(step); else last = 0;
  }

  // 펼친 크기: 화면에 꽉 차게(사진보다 크게는 안 함)
  function draw() {
    const t = o.t, vw = document.documentElement.clientWidth, vh = innerHeight, W = Math.min(vw * (vw < 700 ? 0.955 : 0.9), (vh - 72) * SHAPE, 1216 * 1.15), w = W / 3, h = W / SHAPE / 2;
    const a = ps.getBoundingClientRect(), s = (sl || ps).getBoundingClientRect(), k0 = ps.offsetWidth / w, e0 = part(t, 0, OUT), e1 = part(t, OUT, 0.5), k = mix(k0, 1, part(t, 0, 0.5)), e2 = part(t, 0.36, 0.64), eL = part(t, 0.58, 0.84), eR = part(t, 0.7, 1);
    const hw = (w * k) / 2, hh = (h * k) / 2; // 접힌 꾸러미의 가운데(cx, cy)
    let cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2;
    if (!lp) { /* 놓인 자리 그대로 */ } else if (side) cx = mix(a.left, s.right, e0) + hw; else cy = mix(a.bottom, s.top, e0) - hh;
    cx = mix(cx, vw / 2, e1); cy = mix(cy, vh / 2, e1) - (hh * part(t, 0.36, 0.64));
    wrap.style.clipPath = lp && t < OUT ? (side ? `inset(0 0 0 ${s.right}px)` : `inset(0 0 ${vh - s.top}px 0)`) : '';
    wrap.style.perspectiveOrigin = `${vw / 2}px ${vh / 2}px`; const f = part(t, OUT, 0.62); bg.style.opacity = f; document.documentElement.style.backgroundColor = f ? `color-mix(in srgb, ${p.color.sleeve} ${f * 100}%, #fff)` : ''; /* 스크롤바 자리까지 */ el.classList.toggle('lit', t > 0.6);
    sheet.style.cssText = `--w:${w}px;--h:${h}px;transform:translate(${cx - w / 2}px,${cy - h / 2}px) scale(${k}) rotate(${(1 - e1) * tilt}deg)`;
    const [bl, bm, br] = bend, aD = 180 * (1 - e2) + 2.5 * bm * e2, aL = 178.4 * (1 - eL) + 7 * bl * eL, aR = 179.2 * (1 - eR) + 7 * br * eR, dim = (g) => 0.42 * Math.sin((clamp(g, 0, 180) * Math.PI) / 180);
    dn.style.transform = `translateZ(${26 * (1 - e2)}px) rotateX(${aD}deg)`; dn.style.setProperty('--d', dim(aD));
    for (const x of L) { x.style.transform = `translateZ(${9 * (1 - eL)}px) rotateY(${aL}deg)`; x.style.setProperty('--d', dim(aL) + (x.parentNode === dn ? dim(aD) * 0.6 : 0)); }
    for (const x of R) { x.style.transform = `rotateY(${-aR}deg)`; x.style.setProperty('--d', dim(aR) * 0.7 + (x.parentNode === dn ? dim(aD) * 0.6 : 0)); }
    const cL = Math.max(0, Math.cos((aL * Math.PI) / 180)), cR = Math.max(0, Math.cos((aR * Math.PI) / 180)), cD = Math.max(0, Math.cos((aD * Math.PI) / 180));
    sh.style.cssText = `left:${-w * cL}px;width:${w * (1 + cL + cR)}px;height:${h * (1 + cD)}px;opacity:${e1}`;
  }

  // 펼친 종이: 마우스가 올라간 칸은 눌려서 판판해진다. 끌면 접히고, 누르면 도로 들어간다
  el.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || o.t < 1) return; const r = M[0].getBoundingClientRect(), v = e.clientX < r.left ? 0 : e.clientX > r.right ? 2 : 1; if (v !== over) { over = v; if (!raf) raf = requestAnimationFrame(step); } });
  el.addEventListener('pointerleave', () => { over = -1; if (!raf) raf = requestAnimationFrame(step); });
  el.addEventListener('pointerdown', (e) => {
    if (e.button || goal !== 1 || e.target.closest('.po-x')) return; e.preventDefault(); const X = e.clientX, Y = e.clientY, t0 = o.t; let moved = false; el.setPointerCapture(e.pointerId);
    const move = (m) => { const d = Math.hypot(m.clientX - X, m.clientY - Y); if (!moved && d < 6) return; moved = true; o.hold(t0 - (d / Math.min(innerWidth, 900)) * 1.1); };
    const end = (m) => { for (const [n, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) el.removeEventListener(n, f); o.go(moved ? (m.type === 'pointerup' && o.t < 0.8 ? 0 : 1) : 0); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  });
  $('.po-x').addEventListener('click', () => o.go(0));
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); o.go(0); } else if (e.key === 'Tab') { e.preventDefault(); $('.po-x').focus(); } });
  addEventListener('wheel', away, { passive: true }); addEventListener('resize', draw); addEventListener('hashchange', o.kill);
  now = o; draw(); return o;
}
