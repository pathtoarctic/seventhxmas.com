// 인포 & 링크 허브: 대문(커튼 + 하트 조명) → 커튼이 열리면 표(티켓) 한 장이 뜬다.
// 표는 크림 종이(파란 잉크) 한 칸 + 파란 칸(커튼을 찍은 판, 크림 잉크)이 절취선으로 이어진 두 칸짜리.
// 겉장을 누르면 뒤에 접혀 있던 파란 칸(PROGRAMME)이 펼쳐지고, 거기서 INFO / PROMPT / PAIR LIST / THE TEST로 간다.
// 색은 커튼 색(남색·푸른 회색 + 크림), 무드는 2도 인쇄 포스터. 글과 링크는 모두 content/hub.json에서 읽는다.
import { makeCurtain, printCurtain } from './curtain.js';
import { seatsArt, badge, rule, masthead } from './art.js';
import { mountTest } from './test.js';
import { mountBgm } from './bgm.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ko = (s, tag = 'small') => (s ? `<${tag} lang="ko">(${esc(s)})</${tag}>` : '');
const lines = (a) => (Array.isArray(a) ? a : [a]).filter(Boolean).map(esc).join('<br>');
const two = (n) => String(n).padStart(2, '0');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const OPEN = 'hub-open', UNFOLD = 'hub-unfold';
const wait = (ms) => new Promise((r) => setTimeout(r, calm.matches ? 0 : ms));

const gate = $('.gate'), main = $('#main');
let data = null, view = null, painted = '';

/* ── 커튼: 열린 뒤 양옆에 남는 너비는 CSS(--keep)와 같게 ── */
const curtain = makeCurtain($('.cur canvas'), { keep: () => (innerWidth < 600 ? 0.05 : 0.085) });
function paint(force) {
  const key = `${innerWidth}x${Math.round(innerHeight / 80)}`;
  if (!force && key === painted) return; painted = key;
  curtain.resize();
}
let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { paint(); prints(main); fitBig(); }, 180); });

function setOpen(open, animate = true) {
  const slow = animate && !calm.matches;
  document.body.classList.toggle('shut', !open);
  if (open) {
    sessionStorage.setItem(OPEN, '1');
    gate.classList.add('gone');
    if (slow) setTimeout(() => curtain.animate(1, 2600), 280); else curtain.set(1);
    gate.setAttribute('aria-hidden', 'true'); gate.inert = true; main.inert = false;
    setTimeout(() => main.querySelector('[data-first]')?.focus({ preventScroll: true }), slow ? 2200 : 0);
  } else {
    sessionStorage.removeItem(OPEN); sessionStorage.removeItem(UNFOLD);
    if (slow) curtain.animate(0, 2300); else curtain.set(0);
    setTimeout(() => { gate.classList.remove('gone'); if (!location.hash || location.hash === '#/') route(); }, slow ? 1900 : 0);
    gate.removeAttribute('aria-hidden'); gate.inert = false; main.inert = true;
    setTimeout(() => $('.g-open').focus({ preventScroll: true }), slow ? 1900 : 0);
    scrollTo(0, 0);
  }
}
gate.addEventListener('click', () => setOpen(true));
$('.recurtain').addEventListener('click', () => { if (location.hash && location.hash !== '#/') history.replaceState(null, '', '#/'); setOpen(false); });

function drawGate(g) {
  $('.g-mast').innerHTML = masthead({ small: g.small, big: g.big, script: g.script, tag: g.tag });
  $('.g-l').innerHTML = lines(g.left);
  $('.g-r').innerHTML = lines(g.right);
  $('.g-open').innerHTML = rule(`( ${g.open || 'OPEN'} )`);
}

/* ── 큰 제목이 칸을 넘으면 칸 너비에 맞게 줄인다(PAIR LIST처럼 긴 말) ── */
function fitBig(root = document) {
  root.querySelectorAll('.m-big').forEach((b) => {
    // 눈에 보이는(좁힌 뒤) 글씨 너비를 재서 칸 너비와 비교한다
    b.style.fontSize = '';
    const r = document.createRange(); r.selectNodeContents(b);
    const room = b.parentElement.getBoundingClientRect().width;
    let fs = parseFloat(getComputedStyle(b).fontSize);
    for (let k = 0; k < 40 && r.getBoundingClientRect().width > room + 0.5; k++) { fs *= 0.95; b.style.fontSize = `${fs}px`; }
  });
}

/* ── 파란 판: 커튼을 찍은 그림을 판 크기에 맞춰 깐다 ── */
function prints(root) {
  root.querySelectorAll('.blue[data-print]').forEach(async (el) => {
    const r = el.getBoundingClientRect(); if (r.width < 10 || r.height < 10) return;
    const w = Math.round(r.width / 20) * 20, h = Math.round(r.height / 40) * 40;
    if (el.dataset.print === `${w}x${h}`) return; el.dataset.print = `${w}x${h}`;
    const url = await printCurtain(w, h, undefined, undefined, +el.dataset.seed || 7031);
    if (el.dataset.print === `${w}x${h}`) el.style.setProperty('--print', `url("${url}")`);
  });
}

/* ── 표 ── */
function ticketHtml(t, unfolded) {
  const c = t.cover;
  return `<section class="stage menu-stage" aria-labelledby="t-cap">
    <h1 class="sr" id="t-cap">${esc(data.title || 'INFO & LINKS')}</h1>
    <div class="ticket${unfolded ? ' open' : ''}">
      <button type="button" class="panel cream cover" aria-expanded="${unfolded}" aria-controls="prog" data-first>
        ${masthead({ small: c.small, big: c.big, script: c.script, tag: c.tag })}
        <span class="art">${seatsArt()}</span>
        ${rule(c.rule)}
      </button>
      <nav class="panel blue prog" id="prog" aria-label="${esc(t.side || 'PROGRAMME')}" data-print>
        <span class="side" aria-hidden="true">${esc(t.side || '')}</span>
        <ol class="tl">
          ${t.items.map((x, i) => `<li><a href="#/${esc(x.id)}" ${unfolded ? '' : 'tabindex="-1"'}><span class="tl-t">${esc(x.text)}${ko(x.ko)}</span><span class="tl-n">${two(i + 1)}</span></a></li>`).join('')}
        </ol>
        ${badge(t.badge || '')}
      </nav>
    </div>
  </section>`;
}
function mountTicket(root) {
  const tk = root.querySelector('.ticket'), cover = root.querySelector('.cover'), links = [...root.querySelectorAll('.tl a')];
  const setFold = (open) => {
    tk.classList.toggle('open', open);
    cover.setAttribute('aria-expanded', String(open));
    links.forEach((a) => (open ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1')));
    open ? sessionStorage.setItem(UNFOLD, '1') : sessionStorage.removeItem(UNFOLD);
  };
  cover.addEventListener('click', () => {
    const open = !tk.classList.contains('open'); setFold(open);
    if (open) setTimeout(() => { const b = tk.getBoundingClientRect(); if (b.bottom > innerHeight || b.top < 0) tk.querySelector('.prog').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); }, calm.matches ? 0 : 720);
  });
  // 칸을 고르면 겉장(입장권 쪽)이 절취선에서 찢겨 나가고 그 페이지로
  root.addEventListener('click', async (e) => {
    const a = e.target.closest('.tl a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (!tk.classList.contains('open')) return;
    a.classList.add('on'); tk.classList.add('torn');
    await wait(560);
    location.hash = a.getAttribute('href');
  });
  prints(root);
  return { stop() {} };
}

/* ── INFO / PROMPT / PAIR LIST ── */
const EMPTY = '<p class="none">EMPTY FOR NOW <span lang="ko">(아직 비어 있어요)</span></p>';
// 글 속 꾸밈: **볼드**  !!컬러 볼드!!  %%연하게%%  ==형광펜==  (줄바꿈은 그대로)
const rich = (s) => esc(s)
  .replace(/\*\*([\s\S]+?)\*\*/g, '<b>$1</b>')
  .replace(/!!([\s\S]+?)!!/g, '<b class="hot">$1</b>')
  .replace(/%%([\s\S]+?)%%/g, '<span class="faint">$1</span>')
  .replace(/==([\s\S]+?)==/g, '<mark>$1</mark>');
// INFO 한 줄: "# 큰 제목", "## 소제목", "---" 가름줄, 나머지는 문단
const infoLine = (b) => {
  if (typeof b !== 'string') return `<div class="blk">${b.title ? `<h2>${esc(b.title)} ${ko(b.ko)}</h2>` : ''}<p>${rich(b.text)}</p></div>`;
  if (b.startsWith('## ')) return `<h3 class="i-sec">${rich(b.slice(3))}</h3>`;
  if (b.startsWith('# ')) return `<h2 class="i-big">${rich(b.slice(2))}</h2>`;
  if (b.trim() === '---') return '<hr class="i-hr">';
  return `<p class="i-p">${rich(b)}</p>`;
};
function sheetHtml(id) {
  const items = data.ticket.items, n = items.findIndex((x) => x.id === id), item = items[n] || { text: id.toUpperCase() };
  let body = '';
  if (id === 'info') {
    const l = data.info || [];
    body = l.length ? `<div class="info">${l.map(infoLine).join('')}</div>` : EMPTY;
  } else if (id === 'prompt') {
    body = secret ? promptsHtml(secret) : LOCK;
  } else if (id === 'pairs' && data.pairs && !Array.isArray(data.pairs)) {
    const P = data.pairs, text = P.text || [], list = P.list || [];
    body = text.length || list.length ? `<div class="pl">${text.map((p) => `<p class="pl-p">${rich(p)}</p>`).join('')}${list.length ? `<ul class="pl-list">${list.map((r) => `<li>${rich(r)}</li>`).join('')}</ul>` : ''}</div>` : EMPTY;
  } else if (id === 'pairs') {
    const l = data.pairs || [];
    body = l.length ? `<ul class="pairs">${l.map((p) => (typeof p === 'string' ? `<li>${esc(p)}</li>` : `<li><b>${esc(p.a)} <span aria-label="와">×</span> ${esc(p.b)}</b>${p.note ? ` <small lang="ko">(${esc(p.note)})</small>` : ''}</li>`)).join('')}</ul>` : EMPTY;
  } else if (id === 'banner') body = bannerBody(data.banner || {});
  return `<section class="stage sheet-stage" aria-labelledby="p-h">
    <a class="pill back" href="#/" data-first>← BACK</a>
    <article class="sheet${id === 'prompt' ? ' wide' : ''}">
      <aside class="panel blue s-side" data-print aria-hidden="true">
        <span class="side">${esc(item.text)}</span>
        <span class="s-no">${two(n + 1)}</span>
        ${badge(data.ticket.badge || '')}
      </aside>
      <div class="panel cream s-main">
        <header>${masthead({ big: item.text, script: item.script, tagKo: item.ko, level: 'h1', id: 'p-h' })}</header>
        <div class="s-body">${body}</div>
        ${rule(`${two(n + 1)} / ${two(items.length)}`)}
      </div>
    </article>
  </section>`;
}

/* ── PROMPT: 비밀번호로 잠긴 판(content/prompts.lock.json)을 풀어서 보여 준다. 원문은 private/에만 있다 ── */
const PW = 'hub-pw';
let secret = null;
const LOCK = `<form class="lock" novalidate>
    <label for="pw">PASSWORD <span lang="ko">(비밀번호)</span></label>
    <div class="lock-row"><input id="pw" name="pw" type="password" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="64" required><button type="submit" class="pill">OPEN</button></div>
    <p class="lock-msg" role="status" aria-live="polite"></p>
  </form>`;
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function unlock(pw) {
  const L = await fetch('content/prompts.lock.json', { cache: 'no-cache' }).then((r) => r.json());
  const { subtle } = crypto, enc = new TextEncoder();
  const base = await subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await subtle.deriveKey({ name: 'PBKDF2', salt: unb64(L.salt), iterations: L.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const plain = await subtle.decrypt({ name: 'AES-GCM', iv: unb64(L.iv) }, key, unb64(L.data)); // 틀리면 여기서 실패
  return JSON.parse(new TextDecoder().decode(plain));
}
const tidy = (s) => String(s || '').trim().replace(/[,\s]+$/, '');
const allOf = (c) => [tidy(c.looks), tidy(c.outfit)].filter(Boolean).join(', ');
function promptsHtml(list) {
  if (!list.length) return EMPTY;
  return list.map((g, gi) => `<details class="pg" open>
      <summary><b class="pg-g">${esc(g.group)}</b><span class="pg-who">${g.chars.map((c) => esc(c.name)).join(' <i>×</i> ')}</span><span class="pg-n">× ${g.chars.length}</span><span class="pg-x" aria-hidden="true">+</span></summary>
      <div class="pg-chars">${g.chars.map((c, ci) => `<article class="pc">
        <header><h2>${esc(c.name)} ${ko(c.ko)}</h2><button type="button" class="pill copy" data-copy="prompt:${gi}:${ci}:all">COPY ALL</button></header>
        ${[['looks', 'LOOKS'], ['outfit', 'OUTFIT']].filter(([k]) => c[k]).map(([k, label]) => `<section class="pc-sec"><div class="pc-h"><h3>${label}</h3><button type="button" class="pill copy sm" data-copy="prompt:${gi}:${ci}:${k}">COPY</button></div><p>${esc(c[k])}</p></section>`).join('')}
        ${c.note ? `<p class="pc-note" lang="ko">(${esc(c.note)})</p>` : ''}
      </article>`).join('')}</div>
    </details>`).join('');
}
main.addEventListener('submit', async (e) => {
  const f = e.target.closest('.lock'); if (!f) return;
  e.preventDefault();
  const pw = f.pw.value.trim(), msg = f.querySelector('.lock-msg'), btn = f.querySelector('button');
  if (!pw) { msg.innerHTML = 'ENTER IT FIRST <span lang="ko">(비밀번호를 넣어 주세요.)</span>'; f.pw.focus(); return; }
  btn.disabled = true; msg.textContent = '…';
  try { secret = await unlock(pw); sessionStorage.setItem(PW, pw); openPrompts(f); }
  catch { msg.innerHTML = 'WRONG <span lang="ko">(비밀번호가 달라요.)</span>'; f.pw.select(); btn.disabled = false; }
});
function openPrompts(at) {
  const body = at.closest('.s-body'); body.innerHTML = promptsHtml(secret); body.classList.add('open');
  body.querySelector('summary')?.focus({ preventScroll: true });
}
// 같은 탭에서 이미 연 적이 있으면 다시 묻지 않는다
async function reopen() {
  const pw = sessionStorage.getItem(PW), f = main.querySelector('.lock'); if (!pw || !f) return;
  try { secret = await unlock(pw); if (main.contains(f)) openPrompts(f); } catch { sessionStorage.removeItem(PW); }
}

/* ── BANNER: 내 홈 배너(가져갈 코드) + 그 아래 접어 둔 이웃 홈 배너들 ── */
const safe = (u) => (/^(https?:)?\/\/|^[\w./-]+$/i.test(String(u || '').trim()) ? String(u).trim() : '#');
const q = (s) => String(s ?? '').replace(/"/g, '&quot;');
// 남이 가져다 쓸 주소는 늘 전체 주소로. self: true면 이 허브 자기 주소(올린 뒤엔 저절로 맞는 주소가 된다)
const abs = (u) => { u = String(u || '').trim(); if (/^https?:\/\//i.test(u)) return u; try { return u ? new URL(u, location.href).href : ''; } catch { return ''; } }; // 이미 전체 주소면 적은 그대로
const here = () => location.origin + location.pathname;
const bnUrl = (b) => (b.url ? abs(b.url) : b.self ? here() : ''); // 주소를 적었으면 그 주소, 안 적은 자기 배너는 지금 주소
const bannerCode = (b) => `<img src="${q(abs(b.image))}" alt="${q(b.alt || b.name)}">`; // alt를 따로 적었으면 그걸로
const bnPart = (b, part) => (part === 'url' ? bnUrl(b) : part === 'image' ? abs(b.image) : bannerCode(b));
const myBanners = () => [].concat(data.banner?.mine || []).filter((b) => b && (b.url || b.image || b.self));
const bannerImg = (b, cls) => (b.image ? `<img class="${cls}" ${b.self ? 'data-restart ' : ''}src="${esc(safe(b.preview || b.image))}" alt="${esc(b.name || b.url || '')}" width="200" height="40" loading="lazy">` : `<span class="${cls} bn-text">${esc(b.name || b.url || '')}</span>`);
// 브라우저는 같은 GIF를 다시 보여 줄 때 돌던 자리부터 이어서 튼다. 허브 배너는 늘 첫 장면(닫힌 커튼)부터 시작하게 새 주소(blob)로 다시 건다.
let gifUrls = [];
function restartGifs(root) {
  gifUrls.forEach((u) => URL.revokeObjectURL(u)); gifUrls = [];
  root.querySelectorAll('img[data-restart]').forEach((img) => {
    const src = img.getAttribute('src');
    img.style.visibility = 'hidden';
    const unhide = () => { img.style.visibility = ''; };
    const show = (u) => { if (!u) return unhide(); img.addEventListener('load', unhide, { once: true }); setTimeout(unhide, 1500); img.src = u; };
    fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { const u = URL.createObjectURL(b); gifUrls.push(u); show(u); }, () => show());
  });
}
function bannerBody(B) {
  const mine = myBanners();
  const nb = B.neighbours || {}, list = (nb.list || []).filter((b) => b && (b.url || b.image || b.name));
  const host = (u) => String(u || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const minesHtml = mine.length ? mine.map((b, i) => `<section class="bn-mine" aria-labelledby="bn-h${i}">
      <header class="bn-head"><span class="bn-no" aria-hidden="true">${two(i + 1)}</span><h2 id="bn-h${i}">${esc(b.name || host(b.url))} ${ko(b.ko)}</h2></header>
      <a class="bn-frame" href="${esc(safe(bnUrl(b)))}"${b.self ? '' : ' target="_blank" rel="noopener"'}>${bannerImg(b, 'bn-img')}</a>
      <p class="bn-meta">${b.self ? '' : `<a class="pill sm" href="${esc(safe(bnUrl(b)))}" target="_blank" rel="noopener">${esc(host(b.url))} <span aria-hidden="true">→</span></a>`}${b.size ? `<span class="bn-size">${esc(b.size)}</span>` : ''}</p>
      ${b.image ? `<details class="nb bn-info">
        <summary class="pill"><span>DETAILS</span>${ko('정보')}<span class="nb-x" aria-hidden="true">+</span></summary>
        <dl class="bn-dl">
          <div><dt>HOME ${ko('홈 주소')}</dt><dd><code>${esc(bnUrl(b))}</code><button type="button" class="pill copy sm" data-copy="banner:${i}:url">COPY</button></dd></div>
          <div><dt>BANNER ${ko('배너 이미지 링크')}</dt><dd><code>${esc(abs(b.image))}</code><button type="button" class="pill copy sm" data-copy="banner:${i}:image">COPY</button></dd></div>
          <div><dt>HTML ${ko('html 태그')}</dt><dd><pre class="bn-code">${esc(bannerCode(b))}</pre><button type="button" class="pill copy sm" data-copy="banner:${i}:html">COPY</button></dd></div>
        </dl>
      </details>` : ''}
    </section>`).join('') : EMPTY;
  const n = list.length;
  return `${minesHtml}
    <details class="nb">
      <summary class="pill"><span>${esc(nb.label || 'NEIGHBOURS')}</span>${ko(nb.ko)}<span class="nb-n">${two(n)}</span><span class="nb-x" aria-hidden="true">+</span></summary>
      ${n ? `<ol class="nb-list">${list.map((b, i) => `<li><span class="nb-no">${two(i + 1)}</span><a href="${esc(safe(b.url))}" target="_blank" rel="noopener">${bannerImg(b, 'nb-img')}</a>${b.name ? `<span class="nb-nm">${esc(b.name)}</span>` : ''}</li>`).join('')}</ol>` : EMPTY}
    </details>`;
}

/* ── 길 ── */
function route() {
  const id = (location.hash.replace(/^#\/?/, '') || '').split('/')[0];
  view?.stop?.(); view = null;
  document.body.dataset.view = id || 'menu';
  if (!id) { main.innerHTML = ticketHtml(data.ticket, !!sessionStorage.getItem(UNFOLD)); view = mountTicket($('.stage')); }
  else if (id === 'test') {
    const h = data.testHead || {}, item = data.ticket.items.find((x) => x.id === 'test') || {};
    main.innerHTML = `<section class="stage test-stage" aria-labelledby="t-h">
      <a class="pill back" href="#/" data-first>← BACK</a>
      <article class="panel cream t-card">
        <header class="t-head">${masthead({ big: h.big || '3 A.M.', script: h.script, tagKo: h.tag || item.ko, level: 'h1', id: 't-h' })}</header>
        <div class="t-host"></div>
      </article>
    </section>`;
    view = mountTest($('.t-host'), data.test, { onEnd: () => prints(main) });
  } else if (['info', 'prompt', 'pairs', 'banner'].includes(id)) {
    main.innerHTML = sheetHtml(id); prints(main); restartGifs(main);
    view = { stop() {} };
    if (id === 'prompt' && !secret) reopen();
  } else { location.hash = '#/'; return; }
  fitBig(main);
  if (!document.body.classList.contains('shut')) { scrollTo(0, 0); main.querySelector('[data-first]')?.focus({ preventScroll: true }); }
}
addEventListener('hashchange', route);

main.addEventListener('click', async (e) => {
  const c = e.target.closest('[data-copy]'); if (!c) return;
  const [kind, a, b, part] = c.dataset.copy.split(':'), label = c.textContent;
  let t = '';
  if (kind === 'banner') { const bn = myBanners()[+a]; t = bn ? bnPart(bn, b) : ''; }
  else if (kind === 'prompt') { const ch = secret?.[+a]?.chars?.[+b] || {}; t = part === 'all' ? allOf(ch) : String(ch[part] || '').trim(); }
  if (!t) return;
  try { await navigator.clipboard.writeText(t); c.textContent = 'COPIED'; } catch { c.textContent = 'COPY FAILED'; }
  setTimeout(() => { c.textContent = label; }, 1600);
});

/* ── 시작 ── */
(async () => {
  paint(true);
  try { data = await (await fetch('content/hub.json', { cache: 'no-cache' })).json(); } catch { data = null; }
  if (!data) { main.innerHTML = '<p class="err">content/hub.json을 읽지 못했어요.</p>'; setOpen(true, false); return; }
  document.title = data.title || document.title;
    mountBgm($('.bgm'), data.bgm);
  drawGate(data.gate || {});
  const deep = location.hash && location.hash !== '#/';
  route();
  setOpen(!!(deep || sessionStorage.getItem(OPEN)), false);
  document.body.classList.add('ready');
  fitBig();
  document.fonts?.ready.then(() => { prints(main); fitBig(); });
})();
