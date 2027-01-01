// 앨범 구성품: 폴라로이드 두 장 · 필름 · 접힌 포스터 · 입장권 · 종이 팔찌 둘 · 긁는 카드 · 스티커 셋 · 기타 피크를 바닥에 펼쳐 놓는다. 전부 집어서 옮길 수 있다.
// 폴라로이드는 화면에 들어오면 천천히 현상되고(흔들면 빨라짐) 누르면 크게, 포스터는 누르면 펼쳐지고, 입장권은 끝을 당기면 뜯기고, 팔찌는 누르면 동그랗게 말리고, 카드는 문지르면 긁히고, 피크는 누르면 튕긴다.
// 스티커는 다른 구성품 위에 놓으면 붙어서 같이 움직인다. 찍는 글자와 그림은 print.js.
// 사진과 이름은 hub.json의 shop → polaroids, 입장권·피크의 숫자는 값(price)에서 온다. 자리와 크기는 shop.css의 "앨범 구성품".
import { BOLD, HAND, THIN, band, burst, coat, fonts, logo, mark, outline, pill, spray, wideTitle, write } from './print.js?v=2';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const small = (src) => src.replace(/\.webp$/, '-s.webp');

const tx = (n) => `<span class="tx" data-tx="${n}"></span>`; // 글자가 찍힐 자리. 무엇을 찍는지는 아래 letters
const pol = (x, i) => `<figure class="it pol ${'ab'[i]}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(x.alt || x.name)} 크게 보기"><div class="ph"><img srcset="${esc(small(x.image))} 420w, ${esc(x.image)} 832w" sizes="(max-width: 699px) 44vw, 17vw" src="${esc(x.image)}" alt="" draggable="false"></div><figcaption>${tx('name')}</figcaption></figure>`;
const dark = (h) => { const v = parseInt(String(h).slice(1), 16); return (v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11 < 150; }; // 바탕이 어두우면 흰 글자
const pick = (k, c) => `<button type="button" class="it pick ${k}" aria-label="기타 피크 튕기기"><span class="pf" style="color:${dark(c) ? '#fff' : '#111'}"><svg viewBox="0 0 100 112" aria-hidden="true"><path d="M50 111C40 111 3 47 3 22 3 7 25 2 50 2s47 5 47 20c0 25-37 89-47 89Z"/></svg>${tx('num')}</span></button>`;

// 필름 여섯 컷: 포스터 · 재킷 그림 · 폴라로이드에서 잘라 쓴다 [그림, 크기, 자리]
const frames = (p) => { const P = p.poster && small(p.poster.image), C = small(p.image), [A, B] = p.polaroids.map((x) => small(x.image)); return [[A, '116%', '50% 14%'], [P, 'cover', '50% 50%'], [P, '235%', '34% 22%'], [C, '100%', '50% 100%'], [P, '235%', '78% 26%'], [B, '116%', '50% 14%'], [C, '215%', '50% 86%']].filter((f) => f[0]); };

const cards = new Map(); // 앨범 id → 정보(움직임을 붙일 때 다시 쓴다)
const arrow = '<svg viewBox="0 0 24 14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" d="M0 7H21M14 1l7 6-7 6"/></svg>';

export function kitHtml(p, title) {
  if (!p.polaroids?.length) return ''; cards.set(p.id, { ...p, site: title });
  return `<section class="kit" aria-labelledby="kit-h"><h2 id="kit-h">Inside <span lang="ko">(구성품)</span></h2><div class="mat" data-kit-id="${esc(p.id)}">
    <div class="it film" aria-hidden="true"><div class="fr">${frames(p).map(([src, size, at], i) => `<i style="background-image:url('${esc(src)}');background-size:${size};background-position:${at}"></i>`).join('')}</div></div>
    ${p.poster ? `<button type="button" class="it pk" style="--ink2:${esc(p.poster.ink)}" aria-label="${esc(p.end.name)} 포스터 펼치기">${tx('poster')}</button>` : ''}
    <div class="it sc"><div class="sa"><i role="img" aria-label="${esc(p.scratch?.alt || '')}" style="background-image:url('${esc(small(p.scratch?.image || p.poster?.image || p.image))}')"></i><canvas class="coat"></canvas></div><p>${tx('album')}${tx('scratch')}</p></div>
    <div class="it tk"><div class="tm"><div class="tf"><p class="t1">${tx('title')}${mark(p.id)}</p><p class="t2">${tx('names')}${tx('lp')}</p><p class="t3">${tx('day')}</p><div class="t4">${mark(p.id)}</div><div class="t5"><i data-out></i><i data-title></i></div><div class="t6"><canvas></canvas></div><p class="t7">${arrow}${tx('host')}${arrow}</p></div></div><div class="ts" data-stub><b>${tx('admit')}</b><i></i><small>${tx('no')}</small></div></div>
    ${pick('p1', p.color.vinyl)}${pick('p2', p.poster?.paper || p.color.sleeve)}
    ${p.polaroids.map(pol).join('')}
    ${[0, 1].map((k) => `<div class="it band b${k + 1}" tabindex="0" role="button" aria-label="종이 팔찌 말기"><canvas></canvas><i></i></div>`).join('')}
    <div class="it st s1" aria-hidden="true"></div><div class="it st s2" aria-hidden="true"></div><div class="it st s3" aria-hidden="true"></div>
  </div></section>`;
}

// 자리마다 찍을 글자 [글자, 크기(물건 너비의 몇 배), 나머지]
const letters = (p) => {
  const n = String(p.price).replace('$', ''), names = p.polaroids.map((x) => x.name);
  return { title: [p.site.toUpperCase(), 0.0367], names: [names.map((s) => s.toUpperCase()), 0.0267], lp: ['LP', 0.082], day: ['DEC 25', 0.0303], host: [(p.end.url || '').replace(/^https?:\/\/|\/$/g, '') || 'seventhxmas.com', 0.0303], admit: ['ADMIT ONE', 0.0385], no: [n.replace(/\D/g, '').padStart(6, '0'), 0.0231, { font: THIN, track: 0.06 }], album: [p.end.name, 0.0449], scratch: ['SCRATCH', 0.0449], num: [n, Math.min(0.36, 1.02 / n.length)], poster: [p.end.name.replace(/ (\S+)$/, '\n$1').split('\n'), 0.135, { font: BOLD, lead: 0.92, track: -0.05 }], name: [names, 0.118, { font: HAND }] };
};
function print(root, p) { const all = letters(p); for (const el of root.querySelectorAll('.tx')) { const [t, k, o] = all[el.dataset.tx]; write(el, el.dataset.tx === 'name' ? t[el.closest('.pol').dataset.i] : t, k, o); } }

let top = 40;
const spot = new WeakMap(), z = (el) => +el.style.zIndex || 0, put = (el, x, y) => { spot.set(el, [x, y]); el.style.translate = `${x}px ${y}px`; }, mid = (el) => { const r = el.getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; }, lean = (el) => parseFloat(getComputedStyle(el).rotate) || 0;
// 화면의 한 점을 기울어진 물건의 자리(가운데가 0,0)로
const local = (el, X, Y) => { const [a, b] = mid(el), q = (-lean(el) * Math.PI) / 180; return [(X - a) * Math.cos(q) - (Y - b) * Math.sin(q), (X - a) * Math.sin(q) + (Y - b) * Math.cos(q)]; };
// 이 물건 위에 붙어 있는 스티커들: 스티커 한가운데 바로 밑에 깔린 물건이 이것일 때
function stuck(el) {
  if (el.classList.contains('st')) return []; const mat = el.parentNode, base = [...mat.querySelectorAll('.it:not(.st)')];
  return [...mat.querySelectorAll('.st')].filter((s) => { const [X, Y] = mid(s), under = base.filter((b) => z(b) < z(s) && !b.classList.contains('loop')).filter((b) => { const [a, c] = local(b, X, Y); return Math.abs(a) < b.offsetWidth / 2 && Math.abs(c) < b.offsetHeight / 2; }); return under.sort((a, b) => z(b) - z(a))[0] === el; }).sort((a, b) => z(a) - z(b));
}
// 집어서 옮기기. 손을 뗄 때 움직인 적이 없으면 누른 것
function carry(el, { mat, onTap, onMove, onDrop }) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return; e.stopPropagation(); const X = e.clientX, Y = e.clientY, [x0, y0] = spot.get(el) || [0, 0], whole = el.closest('.it') === el, with_ = whole ? stuck(el).map((s) => [s, ...(spot.get(s) || [0, 0])]) : [], b = mat.getBoundingClientRect(), r = el.getBoundingClientRect(), mx = (r.left + r.right) / 2, my = (r.top + r.bottom) / 2; let moved = false, px = X, py = Y;
    const box = el.closest('.it'); for (const s of [box, ...(whole ? with_.map((w) => w[0]) : stuck(box))]) s.style.zIndex = ++top;
    const move = (m) => {
      const dx = m.clientX - X, dy = m.clientY - Y; if (!moved) { if (Math.hypot(dx, dy) < 5) return; moved = true; el.classList.add('held'); try { el.setPointerCapture(m.pointerId); } catch { /* 이미 놓음 */ } }
      const gx = Math.max(b.left - mx, Math.min(b.right - mx, dx)), gy = Math.max(b.top - my, Math.min(b.bottom - my, dy)); put(el, x0 + gx, y0 + gy); for (const [s, sx, sy] of with_) put(s, sx + gx, sy + gy); onMove?.(Math.hypot(m.clientX - px, m.clientY - py)); px = m.clientX; py = m.clientY;
    };
    const end = (m) => { for (const [n, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) el.removeEventListener(n, f); el.classList.remove('held'); if (moved) onDrop?.(); else if (m.type === 'pointerup') onTap?.(); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  });
  el.addEventListener('dragstart', (e) => e.preventDefault());
  if (onTap) el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(true); } });
}

export function mountKit(root, { openPoster }) {
  const mat = root.querySelector('.mat'); if (!mat || mat._on) return; mat._on = true; const id = mat.dataset.kitId, p = cards.get(id);
  [...mat.children].forEach((el, i) => { el.style.zIndex = i + 1; });
  for (const el of mat.querySelectorAll('.pol')) {
    // 현상: 0(뿌연 판) → 1(다 나옴). 화면에 들어오면 저절로, 흔들면 더 빨리
    let d = calm.matches ? 1 : 0, raf = 0, last = 0, boost = 0; const ph = el.querySelector('.ph'), set = () => ph.style.setProperty('--d', d.toFixed(3));
    const step = (n) => { raf = 0; const dt = last ? Math.min(50, n - last) / 1000 : 0; last = n; d = Math.min(1, d + dt * 0.26 + boost); boost = 0; set(); if (d < 1 && el.isConnected) raf = requestAnimationFrame(step); };
    set(); if (d < 1) new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); setTimeout(() => { if (!raf) raf = requestAnimationFrame(step); }, el.classList.contains('b') ? 450 : 0); } }, { threshold: 0.35 }).observe(el);
    carry(el, { mat, onMove: (s) => { boost += s * 0.00055; }, onTap: (kb) => { d = 1; set(); zoom(el, kb); } });
  }
  const pk = mat.querySelector('.pk'); if (pk) carry(pk, { mat, onTap: () => { const on = stuck(pk); openPoster(id, pk); new MutationObserver((_, o) => { const off = pk.classList.contains('pulled'); for (const s of on) s.classList.toggle('pulled', off); if (!off) o.disconnect(); }).observe(pk, { attributeFilter: ['class'] }); for (const s of on) s.classList.add('pulled'); } });
  carry(mat.querySelector('.film'), { mat });
  const tk = mat.querySelector('.tk'), st = tk.querySelector('.ts'); carry(tk, { mat });
  carry(st, { mat, onMove: () => st.classList.add('torn'), onTap: () => st.classList.toggle('torn') });
  for (const el of mat.querySelectorAll('.pick')) carry(el, { mat, onTap: () => el.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-90%) rotateX(540deg) rotateZ(40deg)', easing: 'ease-in' }, { transform: 'rotateX(1080deg)' }], { duration: calm.matches ? 0 : 760, easing: 'ease-out' }) });
  const sc = mat.querySelector('.sc'); carry(sc, { mat });
  for (const el of mat.querySelectorAll('.st')) { let a = 0; carry(el, { mat, onTap: () => { a += 24; el.style.setProperty('--a', `${a}deg`); } }); }
  // 글자를 찍는 것들은 글꼴이 온 다음에. 글꼴이 늦게 오거나 화면 너비가 바뀌면 다시 찍는다
  const rolls = [], ink = () => {
    if (!mat.isConnected) return; print(mat, p); outline(mat.querySelector('[data-out]'), p.tracks?.[0]?.title || p.end.name); wideTitle(mat.querySelector('[data-title]'), p.end.name); spray(mat.querySelector('.t6 canvas'), p.stamp || String(p.price).replace('$', ''), p.color.text);
    mat.querySelector('.s1').innerHTML = burst(p); logo(mat.querySelector('.s2'), p); pill(mat.querySelector('.s3'), p);
  };
  fonts([p.end.name, ...(p.tracks || []).map((t) => t.title), ...p.polaroids.map((x) => x.name)], () => { ink(); if (mat.isConnected) for (const r of rolls) r.fit(); }).then(() => {
    if (!mat.isConnected) return; ink(); const cv = sc.querySelector('.coat'); coat(cv, p.end.name, () => cv.classList.add('off'));
    [...mat.querySelectorAll('.band')].forEach((el, k) => { const roll = band(el.firstElementChild, p, k); rolls.push(roll); carry(el, { mat, onTap: () => roll(calm.matches ? 0 : 620) }); }); mat.classList.add('ready');
    let w = mat.offsetWidth, tm = 0; new ResizeObserver(() => { if (mat.offsetWidth === w) return; w = mat.offsetWidth; clearTimeout(tm); tm = setTimeout(ink, 160); }).observe(mat);
  });
}

/* ── 폴라로이드 크게 ── */
let up = null;
function zoom(el, kb) {
  up?.(true); const z = document.createElement('div'), c = el.cloneNode(true), mat = el.closest('.kit'), vw = document.documentElement.clientWidth, vh = innerHeight, k = 86 / 54, W = Math.min(vw * 0.86, (vh * 0.9) / k, 620);
  z.className = 'pz'; z.style.cssText = mat.getAttribute('style') || mat.parentNode.getAttribute('style') || ''; z.style.setProperty('--b', getComputedStyle(mat).getPropertyValue('--b')); z.tabIndex = -1; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-label', el.getAttribute('aria-label'));
  c.removeAttribute('role'); c.removeAttribute('tabindex'); c.className = 'pol big'; c.querySelector('img').removeAttribute('srcset'); c.style.cssText = `--w:${W}px;left:${(vw - W) / 2}px;top:${(vh - W * k) / 2}px`; z.innerHTML = '<i class="pz-bg"></i>'; z.append(c);
  // 붙여 둔 스티커도 같이 커진다
  const on = stuck(el), S = W / el.offsetWidth; for (const s of on) { const [X, Y] = local(el, ...mid(s)), q = s.cloneNode(true); q.className = s.className.replace('it ', ''); q.style.cssText = `position:absolute;width:${s.offsetWidth * S}px;height:${s.offsetHeight * S}px;left:${(el.offsetWidth / 2 + X - s.offsetWidth / 2) * S}px;top:${(el.offsetHeight / 2 + Y - s.offsetHeight / 2) * S}px;rotate:${lean(s) - lean(el)}deg;--a:${s.style.getPropertyValue('--a') || '0deg'}`; c.append(q); s.classList.add('pulled'); } document.body.append(z);
  const p = cards.get(el.closest('.mat').dataset.kitId); print(c, p); for (const q of c.querySelectorAll('.st')) if (q.matches('.s2')) logo(q, p); else if (q.matches('.s3')) pill(q, p); // 베낀 캔버스는 비어 있어서 큰 크기로 새로 찍는다
  const from = () => { const r = el.getBoundingClientRect(); return { transform: `translate(${(r.left + r.right) / 2 - vw / 2}px,${(r.top + r.bottom) / 2 - vh / 2}px) rotate(${getComputedStyle(el).rotate === 'none' ? '0deg' : getComputedStyle(el).rotate}) scale(${el.offsetWidth / W})` }; };
  const o = { duration: calm.matches ? 0 : 480, easing: 'cubic-bezier(.3,.75,.2,1)', fill: 'both' }; el.classList.add('pulled'); c.animate([from(), { transform: 'rotate(-1.2deg)' }], o); z.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], o); z.focus({ preventScroll: true });
  const bye = (now) => { if (up !== bye) return; up = null; removeEventListener('wheel', bye2); removeEventListener('hashchange', now1); const done = () => { z.remove(); for (const s of [el, ...on]) s.classList.remove('pulled'); if (kb && el.isConnected) el.focus({ preventScroll: true }); }; if (now === true) return done(); z.style.pointerEvents = 'none'; z.firstElementChild.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: o.duration * 0.8 }); c.animate([{ transform: 'rotate(-1.2deg)' }, from()], { ...o, duration: o.duration * 0.8 }).finished.then(done, done); };
  const born = performance.now(), bye2 = () => { if (performance.now() - born > 350) bye(); }, /* 폰에서는 연 손가락의 누름이 뒤늦게 온다 */ now1 = () => bye(true); up = bye;
  z.addEventListener('click', bye2); z.addEventListener('keydown', (e) => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); bye(); } else if (e.key === 'Tab') e.preventDefault(); }); addEventListener('wheel', bye2, { passive: true }); addEventListener('hashchange', now1);
}
