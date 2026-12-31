// 테스트: 타원 = 질문, 네모 = 답, 끊긴 타원 = 잠깐(NICE! · TOO SOON.), 점선 끝 = 상품. 고른 길만 굵어지고 고른 답은 까매진다.
// 넓은 화면은 순서도 한 장을 다 펼치고(자리는 chart.js), 좁은 화면은 같은 모양이 한 칸씩 아래로 이어진다.
// 지나온 답을 바꾸면 거기서부터 다시 간다. 끝에 나오는 화면(영수증 + 상품)은 shop.js가 준 endHtml이, 상품 그림은 pic이 그린다.
import { W as CW, H as CH, at, pics, ways, asks } from './chart.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ko = (s) => (s ? `<small lang="ko">(${esc(s)})</small>` : '');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const num = (id, n) => (/^q\d+$/.test(id) ? `Q${id.slice(1)}` : n?.kind === 'loop' ? 'LOOP' : n?.kind === 'wait' ? '!' : 'Q0');
const NS = 'http://www.w3.org/2000/svg', WIDE = 1080;

export function mountTest(host, T, { endHtml, pic, onDraw } = {}) {
  let path = [{ id: T.start, i: null }], timer = 0, root = null, svg = null, all = false, wide = 0, done = false; // path: [{ id, i }] i는 고른 답
  const whole = Object.entries(T.nodes).every(([id, n]) => at[id] && (n.go ? n.go.every((_, i) => at[id].a?.[i] && ways[`${id}.${i}`]) : ways[id])); // 순서도에 자리가 다 있는지
  const step = (id) => path.find((s) => s.id === id), trail = () => path.filter((s) => s.i != null).map((s) => ({ text: T.nodes[s.id].go[s.i].text, no: num(s.id, T.nodes[s.id]) }));
  const el = (kind, key) => root.querySelector(`.${kind}[data-k="${key}"]`);
  const qHtml = (id, n) => `<h2 class="fq${id === T.start ? ' first' : ''}${n.kind === 'wait' ? ' wait' : ''}" data-k="${id}" tabindex="-1"><span>${esc(n.text)}${ko(n.ko)}</span></h2>`;
  const aHtml = (id, g, i) => `<button type="button" class="fa" data-k="${id}.${i}" aria-pressed="false"><span>${esc(g.text)}${ko(g.ko)}</span></button>`;
  const pHtml = (id) => `<div class="fp" data-k="${esc(id)}">${pic(id)}<small>${esc(T.ends[id]?.name)}</small></div>`;
  const stepHtml = ({ id }) => { const n = T.nodes[id]; return `<section class="fs" data-s="${id}">${qHtml(id, n)}${n.go ? `<div class="fas n${n.go.length}">${n.go.map((g, i) => `<div>${aHtml(id, g, i)}${n.kind === 'loop' ? pHtml(g.to) : ''}</div>`).join('')}</div>` : ''}</section>`; };

  /* ── 자리 재기와 선 ── */
  const box = (e) => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth - 1.5, h: e.offsetHeight - 1.5 });
  const pt = (n) => Math.round(n) + 0.75; // 1.5px 선이 늘 같은 굵기로 보이게
  function put(e, x, y, w, h, u) { const l = Math.round(x * u), t = Math.round(y * u); Object.assign(e.style, { left: `${l}px`, top: `${t}px`, width: `${Math.round((x + w) * u) - l + 1.5}px`, height: `${Math.round((y + h) * u) - t + 1.5}px` }); }
  function layout(run = []) {
    if (!root?.isConnected || !root.clientWidth) return;
    wide = root.clientWidth; const L = [], u = wide / CW, on = (id, i) => step(id)?.i === i;
    const line = (key, pts, o = {}) => L.push({ key, pts, ...o });
    if (all) {
      root.style.setProperty('--u', `${u}px`); root.style.height = `${Math.round(CH * u)}px`;
      for (const [id, n] of Object.entries(T.nodes)) {
        const { q, a } = at[id]; put(el('fq', id), q[0] - q[2] / 2, q[1], q[2], q[3], u);
        n.go?.forEach((g, i) => { put(el('fa', `${id}.${i}`), ...a[i], u); line(`${id}.${i}`, asks(id, i), { on: on(id, i), tip: true, ask: true }); line(`${id}.${i}`, ways[`${id}.${i}`], { on: on(id, i), tip: !T.ends[g.to], dot: !!T.ends[g.to] }); });
        if (!n.go) line(id, ways[id], { on: !!step(id), tip: true });
      }
      for (const [id, p] of Object.entries(pics)) put(el('fp', id), ...p, u);
      for (const l of L) l.pts = l.pts.map(([x, y]) => [pt(x * u), pt(y * u)]);
    } else {
      path.forEach((s, k) => {
        const n = T.nodes[s.id], q = box(el('fq', s.id)), cx = q.x + q.w / 2, low = q.y + q.h, next = path[k + 1] && box(el('fq', path[k + 1].id));
        n.go?.forEach((g, i) => {
          const key = `${s.id}.${i}`, b = box(el('fa', key)), m = b.x + b.w / 2, off = s.i != null && s.i !== i, two = n.go.length > 3 && i > 1;
          line(key, [[cx, low], [cx, b.y - 20], [m, b.y - 20], [m, b.y]], { on: on(s.id, i), off: off && !two, tip: true, ask: true });
          if (n.kind === 'loop') line(key, [[m, b.y + b.h], [m, box(el('fp', g.to)).y]], { on: on(s.id, i), dot: true });
          else if (on(s.id, i) && next) line(key, [[m, b.y + b.h], [m, next.y - 24], [cx, next.y - 24], [cx, next.y]], { on: true, tip: true });
        });
        if (!n.go && next) line(s.id, [[cx, low], [cx, next.y]], { on: true, tip: true });
      });
      for (const l of L) l.pts = l.pts.map(([x, y]) => [pt(x), pt(y)]);
    }
    draw(L, run);
  }
  function draw(L, run) {
    svg.setAttribute('viewBox', `0 0 ${root.clientWidth} ${root.offsetHeight}`);
    const out = [], add = (tag, o, c) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); e.setAttribute('class', c); out.push(e); return e; };
    for (const e of root.querySelectorAll('.fq, .fa, .fp')) {
      const b = box(e), id = e.dataset.k, [q, i] = id.split('.'), off = i && step(q)?.i != null && step(q).i !== +i && !all ? ' off' : '', fresh = e.closest('.fs.new') ? ' new' : '';
      if (e.classList.contains('fq')) add('ellipse', { cx: b.x + 0.75 + b.w / 2, cy: b.y + 0.75 + b.h / 2, rx: b.w / 2, ry: b.h / 2 }, `w${e.classList.contains('wait') || T.nodes[id].kind === 'loop' ? ' dash' : ''}${step(id) ? ' on' : ''}${fresh}`);
      else add('rect', { x: b.x + 0.75, y: b.y + 0.75, width: b.w, height: b.h }, `w${off}${fresh}`);
      if (i) { const s = step(q)?.i === +i; e.classList.toggle('on', s); e.classList.toggle('off', !!off); e.setAttribute('aria-pressed', String(s)); }
    }
    for (const l of L.sort((a, b) => (a.on ? 2 : a.off ? 0 : 1) - (b.on ? 2 : b.off ? 0 : 1))) {
      const go = l.on && run.includes(l.key) && !calm.matches, P = l.pts.filter((p, k, A) => !k || p[0] !== A[k - 1][0] || p[1] !== A[k - 1][1]), c = `${l.off ? ' off' : ''}${l.on ? ' on' : ''}`;
      const e = add('path', { d: `M${P.map((p) => p.join(' ')).join('L')}`, 'data-w': l.key, ...(go ? { pathLength: 1 } : {}) }, `w${c}${l.dot && !l.on ? ' dot' : ''}${go ? ` run${l.ask ? '' : ' late'}` : ''}`); void e;
      if (l.tip) { const [x, y] = P.at(-1), [a, b] = P.at(-2), dx = Math.sign(Math.round(x - a)), dy = Math.sign(Math.round(y - b)), s = l.on ? 10 : 7.5, w = l.on ? 5 : 3.6; add('path', { d: `M${x} ${y}L${x - dx * s - dy * w} ${y - dy * s - dx * w}L${x - dx * s + dy * w} ${y - dy * s + dx * w}Z`, 'data-w': l.key }, `tip${c}${go ? ` pop${l.ask ? '' : ' late'}` : ''}`); }
    }
    svg.replaceChildren(...out);
  }

  /* ── 그리기 ── */
  function build() {
    all = whole && host.clientWidth >= WIDE;
    host.innerHTML = `<h1 class="sr">The test</h1><div class="fc${all ? ' all' : ''}">${all ? Object.entries(T.nodes).map(([id, n]) => qHtml(id, n) + (n.go || []).map((g, i) => aHtml(id, g, i)).join('')).join('') + Object.keys(pics).map(pHtml).join('') : path.map(stepHtml).join('')}<svg aria-hidden="true"></svg></div>`;
    root = host.querySelector('.fc'); svg = root.lastElementChild; ro.disconnect(); ro.observe(host);
    layout(); onDraw?.();
  }
  // 다음 질문이 화면에 다 안 들어올 때만 거기까지 내려간다
  function show(id) {
    const q = el('fq', id); q.focus({ preventScroll: true });
    const E = [q, ...root.querySelectorAll(`.fa[data-k^="${id}."]`)].map((e) => e.getBoundingClientRect()), a = Math.min(...E.map((r) => r.top)), b = Math.max(...E.map((r) => r.bottom));
    if (a < 80 || b > innerHeight - 24) scrollBy({ top: (a + b) / 2 - Math.max(innerHeight / 2, (b - a) / 2 + 80), behavior: calm.matches ? 'auto' : 'smooth' });
  }
  function go(id, run) { // run: 지금 그어지는 선
    clearTimeout(timer); const n = T.nodes[id];
    if (!n) { layout(run); timer = setTimeout(() => end(id), calm.matches ? 150 : 900); return; }
    path.push({ id, i: null });
    if (!all) { root.querySelectorAll('.fs.new').forEach((e) => e.classList.remove('new')); svg.insertAdjacentHTML('beforebegin', stepHtml({ id })); if (!calm.matches) svg.previousElementSibling.classList.add('new'); if (n.kind === 'loop') onDraw?.(); }
    layout(run);
    if (n.go) timer = setTimeout(() => show(id), calm.matches || !all ? 0 : 420); else { show(id); timer = setTimeout(() => go(n.to, [id]), calm.matches ? 500 : 850); }
  }
  function choose(id, i) {
    let k = path.findIndex((s) => s.id === id); if (k < 0) { path = [{ id, i }]; k = 0; } // 순서도에서 건너뛰어 누르면 거기서부터
    path.length = k + 1; path[k].i = i;
    if (!all) { const S = [...root.querySelectorAll('.fs')]; S.slice(S.findIndex((e) => e.dataset.s === id) + 1).forEach((e) => e.remove()); }
    go(T.nodes[id].go[i].to, [`${id}.${i}`]);
  }
  function end(id) { done = true; ro.disconnect(); const t = trail(); root = null; host.innerHTML = `<div class="step end${calm.matches ? '' : ' in'}">${endHtml(id, t)}</div>`; scrollTo(0, 0); host.querySelector('.i-name')?.focus({ preventScroll: true }); onDraw?.(); }
  function restart() { clearTimeout(timer); done = false; path = [{ id: T.start, i: null }]; build(); scrollTo(0, 0); el('fq', T.start).focus({ preventScroll: true }); }

  const ro = new ResizeObserver(() => { if (done || !root) return; if ((whole && host.clientWidth >= WIDE) !== all) build(); else if (root.clientWidth !== wide) layout(); });
  host.addEventListener('click', (e) => { const b = e.target.closest('.fa'); if (b) { const [id, i] = b.dataset.k.split('.'); choose(id, +i); } else if (e.target.closest('[data-again]')) restart(); });
  // 답에 마우스를 올리면 그 답에서 나가는 선이 진해진다
  const hint = (e, v) => { const k = e.target.closest?.('.fa')?.dataset.k; if (k) svg.querySelectorAll(`[data-w="${k}"]`).forEach((p) => p.classList.toggle('hov', v)); };
  host.addEventListener('pointerover', (e) => hint(e, true)); host.addEventListener('pointerout', (e) => hint(e, false));
  build(); document.fonts?.ready.then(() => { if (!done) layout(); });
  return { restart, stop: () => { clearTimeout(timer); ro.disconnect(); } };
}
