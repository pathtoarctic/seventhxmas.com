// 3 A.M. 테스트(링크 허브): 알고리즘 표를 한 칸씩 따라 내려간다.
// 동그라미 = 질문, 네모 = 고를 것, 끊긴 동그라미 = 잠깐(WAIT!·NICE!·TOO SOON.), 겹친 네모 = LOOP.
// 도착하면 파란 판(커튼을 찍은 그림) 위에 결과 이름과 지나온 길(연표처럼)이 찍혀 나온다.
// 고른 길만 선으로 이어지고, 안 고른 칸은 옅게 남는다. 위쪽 칸을 다시 누르면 거기서부터 다시 간다.
import { wireUp } from './wire.js';
import { badge, rule } from './art.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ko = (s) => (s ? `<small lang="ko">(${esc(s)})</small>` : '');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// 칸 번호: q7 → Q7, 첫 질문 → 00, 잠깐 칸 → !, LOOP → ↺
const isQ = (id) => /^q\d+$/.test(id);
// 결과마다 판에 찍히는 커튼 그림을 조금씩 다르게
const SEED = { lucky: 7031, arctic: 4417, chronic: 9203, radio: 1559 };
const seedOf = (id) => SEED[id] || 7031;
const num = (id, n) => (isQ(id) ? `Q${id.slice(1)}` : n?.kind === 'loop' ? '↺' : n?.kind === 'wait' ? '!' : '00');

export function mountTest(host, T, { onEnd } = {}) {
  host.innerHTML = '<div class="flow"></div>';
  const flow = host.firstChild, W = wireUp(host), path = [];
  const phone = () => innerWidth < 600;

  const goOf = (e) => (e.url ? `<a class="pill go" href="${esc(e.url)}" target="_blank" rel="noopener">GO <span aria-hidden="true">→</span></a>` : '<span class="go soon" lang="ko">(링크 준비 중)</span>');
  const textOf = (e) => (e.text ? `<p class="f-text" lang="ko">${esc(e.text)}</p>` : '');
  // 나머지 결과 판에는 짧은 한 줄(없으면 긴 글). 말이 섞여 있어 글자에 맞춰 lang을 단다
  const langOf = (s) => (/[\uac00-\ud7a3]/.test(s) ? 'ko' : /[\u4e00-\u9fff]/.test(s) ? 'zh-Hans' : 'en');
  const shortOf = (e) => (e.short ? `<p class="o-line" lang="${langOf(e.short)}">${esc(e.short)}</p>` : textOf(e));
  function endHtml(id) {
    const e = T.ends[id] || { name: id }, go = goOf(e);
    // 나머지 결과들도 아래에 작은 판으로
    const others = Object.entries(T.ends).filter(([k]) => k !== id).map(([k, o]) => `<li class="panel blue o-card" data-print data-seed="${seedOf(k)}"><span class="star" aria-hidden="true">★</span><h3 class="nm">${esc(o.name)}</h3>${shortOf(o)}${goOf(o)}</li>`).join('');
    // 지나온 길(고른 답)을 오른쪽 연표처럼 적는다
    const trail = [...flow.children].map((st) => {
      const b = st.querySelector('.opt.on, .row.on'); if (!b) return '';
      return `<li><span class="tl-t">${esc(b.firstElementChild.textContent)}</span><span class="tl-n">${num(st.dataset.id, T.nodes[st.dataset.id])}</span></li>`;
    }).join('');
    return `<div class="step end" data-id="${esc(id)}">
      <div class="panel blue final" data-print data-seed="${seedOf(id)}" tabindex="-1">
        <span class="side" aria-hidden="true">RESULT</span>
        <div class="f-main"><span class="star" aria-hidden="true">★</span><b class="nm">${esc(e.name)}</b>${textOf(e)}${go}</div>
        <ol class="tl f-tl" aria-label="지나온 길">${trail}</ol>
        ${badge('★')}
      </div>
      ${others ? `<section class="others" aria-labelledby="o-h"><h2 class="sr" id="o-h">${esc(T.othersLabel || 'OTHER RESULTS')}</h2>${rule(T.othersLabel || 'OTHER RESULTS')}<ul class="o-list">${others}</ul></section>` : ''}
      <div class="after"><button type="button" class="pill" data-again>↺ AGAIN</button><a class="pill" href="#/">← BACK</a></div>
    </div>`;
  }

  function stepHtml(id) {
    const n = T.nodes[id];
    if (!n) return endHtml(id);
    const tag = n.kind === 'loop' ? '↺ LOOP' : isQ(id) ? num(id) : '';
    const head = `<div class="node oval${n.kind === 'wait' ? ' dash' : ''} q" tabindex="-1">${tag ? `<span class="qn" aria-hidden="true">${tag}</span>` : ''}<span class="qt">${esc(n.text)}</span>${ko(n.ko)}</div>`;
    if (!n.go) return `<div class="step" data-id="${esc(id)}">${head}</div>`;
    const opts = n.kind === 'loop'
      ? `<div class="stack" role="group" aria-label="${esc(n.text)}">${n.go.map((g, i) => `<button type="button" class="row" data-i="${i}"><span>${esc(g.text)}</span>${ko(g.ko)}</button>`).join('')}</div>`
      : `<div class="opts n${n.go.length}" role="group" aria-label="${esc(n.text)}">${n.go.map((g, i) => `<button type="button" class="node box opt" data-i="${i}"><span>${esc(g.text)}</span>${ko(g.ko)}</button>`).join('')}</div>`;
    return `<div class="step" data-id="${esc(id)}">${head}${opts}</div>`;
  }

  function wires() {
    const l = [], steps = [...flow.children];
    steps.forEach((st, k) => {
      const q = st.querySelector('.q, .final'), opts = [...st.querySelectorAll('.opt')], stack = st.querySelector('.stack');
      if (opts.length) {
        if (phone()) opts.forEach((o) => l.push({ a: q, b: o, path: 'spine', sx: 9, cls: o.classList.contains('off') ? 'off' : '' }));
        else opts.forEach((o) => l.push({ a: q, b: o, path: 'down', bus: 16, cls: o.classList.contains('off') ? 'off' : '' }));
      }
      if (stack) l.push({ a: q, b: stack, path: 'down' });
      const next = steps[k + 1]; if (!next) return;
      const nq = next.querySelector('.q, .final');
      const pick = st.querySelector('.opt.on, .row.on');
      if (pick && pick.classList.contains('opt')) l.push(phone() && opts.length > 1 ? { a: pick, b: nq, path: 'rspine', sx: host.clientWidth - 10 } : { a: pick, b: nq, path: 'down', bus: 18 });
      else if (pick) l.push({ a: stack, b: nq, path: 'down' });
      else l.push({ a: q, b: nq, path: 'down' }); // NICE! → 다음 칸
    });
    W.set(l);
  }

  function add(id, focus = true) {
    path.push(id);
    flow.insertAdjacentHTML('beforeend', stepHtml(id));
    const st = flow.lastElementChild;
    if (!calm.matches) st.classList.add('in');
    wires();
    if (focus) {
      const t = st.querySelector('.q, .final');
      requestAnimationFrame(() => { st.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'center' }); t?.focus({ preventScroll: true }); });
    }
    const n = T.nodes[id];
    if (n && !n.go && n.to) setTimeout(() => { if (path.at(-1) === id) add(n.to); }, calm.matches ? 0 : 650);
    if (!n) onEnd?.(id);
  }

  function choose(st, i) {
    const k = [...flow.children].indexOf(st), id = st.dataset.id, n = T.nodes[id];
    while (flow.children.length > k + 1) flow.lastElementChild.remove();
    path.length = k + 1;
    st.querySelectorAll('.opt, .row').forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('off', j !== i); b.setAttribute('aria-pressed', String(j === i)); });
    add(n.go[i].to);
  }

  flow.addEventListener('click', (e) => {
    const b = e.target.closest('.opt, .row'); if (b) { choose(b.closest('.step'), +b.dataset.i); return; }
    if (e.target.closest('[data-again]')) restart();
  });
  function restart() { flow.textContent = ''; path.length = 0; add(T.start, false); host.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); flow.querySelector('.opt, .row')?.focus({ preventScroll: true }); }

  add(T.start, false);
  let wasPhone = phone();
  const on = () => { if (phone() !== wasPhone) { wasPhone = phone(); wires(); } };
  addEventListener('resize', on);
  document.fonts?.ready.then(() => W.draw());
  return { restart, stop: () => { W.stop(); removeEventListener('resize', on); } };
}
