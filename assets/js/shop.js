// 인포 & 링크 허브 = LP 가게. 네 홈이 LP 네 장이고, 끌면 재킷이 돌아간다(lp.js).
// 첫 화면은 상품 네 칸, 누르면 상품 화면(#/item/이름). 거기서 장바구니에 담거나(cart.js) BUY NOW로 그 홈에 간다.
// 테스트를 끝내면 왼쪽에 지나온 길 영수증, 오른쪽에 그 상품이 나온다. 글과 링크는 모두 content/hub.json에서 읽는다.
import { mountTest } from './test.js';
import { mountBgm } from './bgm.js';
import { lpHtml, mountLps, sides, tint } from './lp.js';
import { mountPosters } from './poster.js';
import { kitHtml, mountKit } from './kit.js';
import { mountCart, roll } from './cart.js';
import { mountTalk } from './talk.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ko = (s, tag = 'small') => (s ? `<${tag} lang="ko">(${esc(s)})</${tag}>` : '');
const main = $('#main');
let data = null, view = null, cart = null, posters = null, talk = null, born = false;

const ARROW = '<svg class="arr" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 16 4M6.5 4H16v9.5"/></svg>';
const EMPTY = '<p class="none">Empty for now <span lang="ko">(아직 비어 있어요)</span></p>';
const cap = (s) => String(s || '').charAt(0) + String(s || '').slice(1).toLowerCase(); // THE TEST → The test
const sec = (id) => data.sections.find((x) => x.id === id) || { id, text: id.toUpperCase() };

/* ── 글 속 꾸밈: **볼드**  !!컬러 볼드!!  %%연하게%%  ==형광펜==  (줄바꿈은 그대로) ── */
const rich = (s) => esc(s)
  .replace(/\*\*([\s\S]+?)\*\*/g, '<b>$1</b>')
  .replace(/!!([\s\S]+?)!!/g, '<b class="hot">$1</b>')
  .replace(/%%([\s\S]+?)%%/g, '<span class="faint">$1</span>')
  .replace(/==([\s\S]+?)==/g, '<mark>$1</mark>');

/* ── 상품 ── */
const goods = () => data.shop.map((p) => ({ ...p, end: data.test.ends[p.id] || {} }));
const good = (id) => goods().find((p) => p.id === id);
const langOf = (s) => (/[\uac00-\ud7a3]/.test(s) ? 'ko' : /[\u4e00-\u9fff]/.test(s) ? 'zh-Hans' : 'en');
const SOON = 'Coming soon <span lang="ko">(링크 준비 중)</span>';
const turn = (p, big) => lpHtml(p, { big, line: p.end.short ? `<i lang="${langOf(p.end.short)}">${esc(p.end.short)}</i>` : '', at: p.end.url ? host(p.end.url) : '' });
const buy = (p, cls = 'ln') => (p.end.url ? `<a class="${cls}" href="${esc(p.end.url)}" target="_blank" rel="noopener" data-buy="${esc(p.id)}">Buy now ${ARROW}</a>` : `<span class="${cls} off">${SOON}</span>`);
const card = (p) => `<article class="card" style="${tint(p)}"><a class="pic" href="#/item/${esc(p.id)}" draggable="false" aria-label="${esc(p.end.name)}">${turn(p)}</a>
    <button type="button" class="add" data-add="${esc(p.id)}" aria-label="${esc(p.end.name)} 장바구니에 담기"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12"/><path d="m2.5 8.6 3.7 3.7 7.3-8" pathLength="1"/></svg></button>
    <p class="cap"><a href="#/item/${esc(p.id)}">${esc(p.end.name)}</a><span>${esc(p.price)}</span><small>${p.end.url ? esc(host(p.end.url)) : SOON}</small></p></article>`;
// 상품 화면(테스트 결과에서도 같은 것을 쓴다)
const item = (p, h = 'h1') => `<article class="item" style="${tint(p)}">
    <div class="pic">${turn(p, true)}</div>
    <div class="info">
      <${h} class="i-name" tabindex="-1">${esc(p.end.name)}</${h}>
      <p class="i-price">${esc(p.price)}</p>
      <ol class="i-tr">${sides(p.tracks).map((t) => `<li><span>${t.side}</span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></li>`).join('')}${p.poster ? `<li><button type="button" data-poster="${esc(p.id)}"><span aria-hidden="true">+</span><b>Folded poster</b><small lang="ko">(접힌 포스터)</small></button></li>` : ''}${p.polaroids?.length ? `<li><button type="button" data-kit><span aria-hidden="true">+</span><b>Polaroids, ticket, bands, stickers</b><small lang="ko">(구성품)</small></button></li>` : ''}</ol>
      <div class="i-low">${p.end.short ? `<p class="i-short"><span aria-hidden="true">—</span><i lang="${langOf(p.end.short)}">${esc(p.end.short)}</i></p>` : ''}${p.end.text ? `<p class="i-text" lang="ko">${esc(p.end.text)}</p>` : ''}
        <div class="i-btn"><button type="button" class="btn" data-add="${esc(p.id)}">Add to cart</button>${buy(p, 'btn line')}</div></div>
    </div>
  </article>`;
const inside = (p) => `<div style="${tint(p)};--paper:${esc(p.poster?.paper)}">${kitHtml(p, data.title)}</div>`; // 앨범 구성품
const others = (id) => `<div class="shelf rest">${goods().filter((p) => p.id !== id).map(card).join('')}</div>`;

/* ── 첫 화면: 이름 한 줄 · 상품 네 칸 ── */
const homeHtml = () => `<div class="home"><h1 class="mast">${esc(data.title)}</h1><div class="shelf">${goods().map(card).join('')}</div></div>`;

/* ── 글 화면의 제목 ── */
const head = (id) => `<h1 class="head" id="h" tabindex="-1">${esc(cap(sec(id).text))} ${ko(sec(id).ko)}</h1>`;

/* ── INFO ── */
// 인포 글을 묶음으로: "# 큰 제목"·"## 소제목"마다 한 묶음, "---" 뒤는 따로
function infoGroups() {
  const out = [];
  for (const b of data.info || []) {
    const s = typeof b === 'string' ? b : `## ${b.title || ''}`;
    if (s.startsWith('## ')) out.push({ label: s.slice(3), p: [] });
    else if (s.startsWith('# ')) out.push({ big: s.slice(2), p: [] });
    else if (s.trim() === '---') out.push({ rest: true, p: [] });
    else { if (!out.length) out.push({ p: [] }); out.at(-1).p.push(s); }
    if (typeof b !== 'string' && b.text) out.at(-1).p.push(b.text);
  }
  return out;
}
const infoHtml = () => {
  const G = infoGroups();
  return `<div class="page doc">${head('info')}${!G.length ? EMPTY : `<div class="rows">${G.map((x) => {
    const [a = '', ...r] = x.label ? x.p : ['', ...x.p], [lead, ...more] = a.split('\n');
    return `<section class="rw"><div class="k">${x.label ? `<h2>${esc(cap(x.label))}</h2>` : ''}</div><div class="v">${x.big ? `<h2 class="v-big">${rich(x.big)}</h2>` : ''}${lead ? `<p class="v-lead">${rich(lead)}</p>` : ''}${[more.join('\n'), ...r].filter(Boolean).map((t) => `<p>${rich(t)}</p>`).join('')}</div></section>`;
  }).join('')}</div>`}</div>`;
};

/* ── LIST ── */
const pairRow = (r) => { const m = /^\*\*(.+?)\*\*\s*•\s*([\s\S]*)$/.exec(r); return m ? { g: m[1], n: m[2] } : { g: '', n: r }; };
function pairsHtml() {
  const P = data.pairs || {}, list = (P.list || []).map(pairRow);
  return `<div class="page doc">${head('pairs')}<div class="note">${(P.text || []).map((t) => `<p>${rich(t)}</p>`).join('')}</div>
    ${list.length ? `<dl class="pl">${list.map((r) => `<div><dt>${esc(r.g)}</dt><dd>${rich(r.n).replace(/[\w()]+-\w+/g, '<span class="nw">$&</span>')}</dd></div>`).join('')}</dl>` : EMPTY}</div>`;
}

/* ── PROMPT: 비밀번호로 잠긴 판(content/prompts.lock.json)을 풀어서 보여 준다. 원문은 private/에만 있다 ── */
const PW = 'hub-pw';
let secret = null;
const LOCK = `<form class="lock" novalidate>
    <label for="pw">Password <span lang="ko">(비밀번호)</span></label>
    <div class="lock-row"><input id="pw" name="pw" type="password" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="64" required><button type="submit" class="btn">Open</button></div>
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
const promptsHtml = (list) => (!list.length ? EMPTY : list.map((g, gi) => `<details class="pg" open>
    <summary><h2>${esc(g.group)}</h2><span>${g.chars.map((c) => esc(c.name)).join(' × ')}</span><i class="x" aria-hidden="true"></i></summary>
    <div class="pg-chars">${g.chars.map((c, ci) => `<article>
      <h3>${esc(c.name)} ${ko(c.ko)}<button type="button" class="ln" data-copy="prompt:${gi}:${ci}:all">Copy all</button></h3>
      ${[['looks', 'Looks'], ['outfit', 'Outfit']].filter(([k]) => c[k]).map(([k, label]) => `<h4>${label}<button type="button" class="ln" data-copy="prompt:${gi}:${ci}:${k}">Copy</button></h4><p class="code">${esc(c[k])}</p>`).join('')}
      ${c.note ? `<p class="p-note" lang="ko">(${esc(c.note)})</p>` : ''}
    </article>`).join('')}</div>
  </details>`).join(''));
const promptHtml = () => `<div class="page doc">${head('prompt')}<div class="p-body">${secret ? promptsHtml(secret) : LOCK}</div></div>`;
main.addEventListener('submit', async (e) => {
  const f = e.target.closest('.lock'); if (!f) return;
  e.preventDefault();
  const pw = f.pw.value.trim(), msg = f.querySelector('.lock-msg'), btn = f.querySelector('button');
  if (!pw) { msg.innerHTML = 'Enter it first <span lang="ko">(비밀번호를 넣어 주세요.)</span>'; f.pw.focus(); return; }
  btn.disabled = true; msg.textContent = '…';
  try { secret = await unlock(pw); sessionStorage.setItem(PW, pw); openPrompts(f); }
  catch { msg.innerHTML = 'Wrong <span lang="ko">(비밀번호가 달라요.)</span>'; f.pw.select(); btn.disabled = false; }
});
function openPrompts(at) {
  const body = at.closest('.p-body'); if (!body) { location.hash = '#/prompt'; return; } // 첫 화면에서 풀었으면 프롬프트 칸으로
  body.innerHTML = promptsHtml(secret); body.querySelector('summary')?.focus({ preventScroll: true });
}
// 같은 탭에서 이미 연 적이 있으면 다시 묻지 않는다
async function reopen() {
  const pw = sessionStorage.getItem(PW), f = main.querySelector('.p-body .lock'); if (!pw || !f) return;
  try { secret = await unlock(pw); if (main.contains(f)) openPrompts(f); } catch { sessionStorage.removeItem(PW); }
}

/* ── BANNER: 내 홈 배너(가져갈 코드) + 그 아래 접어 둔 이웃 홈 배너들 ── */
const safe = (u) => (/^(https?:)?\/\/|^[\w./-]+$/i.test(String(u || '').trim()) ? String(u).trim() : '#');
const q = (s) => String(s ?? '').replace(/"/g, '&quot;');
// 남이 가져다 쓸 주소는 늘 전체 주소로. self: true면 이 허브 자기 주소(올린 뒤엔 저절로 맞는 주소가 된다)
const abs = (u) => { u = String(u || '').trim(); if (/^https?:\/\//i.test(u)) return u; try { return u ? new URL(u, location.href).href : ''; } catch { return ''; } }; // 이미 전체 주소면 적은 그대로
const here = () => location.origin + location.pathname;
const bnUrl = (b) => (b.url ? abs(b.url) : b.self ? here() : '');
const bannerCode = (b) => `<img src="${q(abs(b.image))}" alt="${q(b.alt || b.name)}">`; // alt를 따로 적었으면 그걸로
const bnPart = (b, part) => (part === 'url' ? bnUrl(b) : part === 'image' ? abs(b.image) : bannerCode(b));
const myBanners = () => [].concat(data.banner?.mine || []).filter((b) => b && (b.url || b.image || b.self));
const bannerImg = (b, cls) => (b.image ? `<img class="${cls}" ${b.self ? 'data-restart ' : ''}src="${esc(safe(b.preview || b.image))}" alt="${esc(b.name || b.url || '')}" width="200" height="40" loading="lazy">` : `<span class="${cls} bn-text">${esc(b.name || b.url || '')}</span>`);
// 브라우저는 같은 GIF를 다시 보여 줄 때 돌던 자리부터 이어서 튼다. 허브 배너는 늘 첫 장면부터 시작하게 새 주소(blob)로 다시 건다.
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
const host = (u) => String(u || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
function bannerHtml() {
  const mine = myBanners(), nb = data.banner?.neighbours || {}, list = (nb.list || []).filter((b) => b && (b.url || b.image || b.name));
  const row = (k, v, i, part) => `<div class="bn-r"><h3>${k}</h3><code>${esc(v)}</code><button type="button" class="ln" data-copy="banner:${i}:${part}">Copy</button></div>`;
  return `<div class="page doc">${head('banner')}
    <div class="bn-grid">${mine.map((b, i) => `<section aria-labelledby="bn-h${i}">
      <a class="bn-pic" href="${esc(safe(bnUrl(b)))}"${b.self ? '' : ' target="_blank" rel="noopener"'}>${bannerImg(b, 'bn-img')}</a>
      <h2 id="bn-h${i}">${esc(b.name || host(b.url))} ${ko(b.ko)}</h2>
      <details class="bn-d"><summary>Details ${ko('정보')}<i class="x" aria-hidden="true"></i></summary>${b.size ? `<div class="bn-r"><h3>Size</h3><code>${esc(b.size)}</code></div>` : ''}${row('Link', bnUrl(b), i, 'url')}${b.image ? row('Image', abs(b.image), i, 'image') + row('HTML', bannerCode(b), i, 'html') : ''}</details>
    </section>`).join('') || EMPTY}</div>
    <details class="nb">
      <summary><h2>${esc(cap(nb.label || 'NEIGHBOURS'))} ${ko(nb.ko)}</h2><span>${list.length}</span><i class="x" aria-hidden="true"></i></summary>
      ${list.length ? `<ol class="nb-list">${list.map((b) => `<li><a href="${esc(safe(b.url))}" target="_blank" rel="noopener"><span class="bn-pic">${bannerImg(b, 'nb-img')}</span><span>${esc(b.name || '')}</span></a></li>`).join('')}</ol>` : EMPTY}
    </details></div>`;
}

/* ── THE TEST: 무엇을 데려갈지 고르는 물음. 끝에 영수증(지나온 답) + 상품 ── */
const endHtml = (id, trail) => {
  const p = good(id); if (!p) return '';
  return `<div class="result"><div class="slot"><aside class="receipt" aria-label="지나온 길">
      <p class="r-h">${esc(data.title)}</p>
      <ol>${trail.map((t) => `<li><span>${esc(t.text)}</span><span>${esc(t.no)}</span></li>`).join('')}</ol>
      <p class="r-t"><span>TOTAL</span><span>${esc(p.price)}</span></p>
      <button type="button" class="ln" data-again>Again</button>
    </aside></div>${item(p)}</div>${inside(p)}${others(id)}`;
};

/* ── 길 ── */
const kitOn = () => mountKit(main, { openPoster: posters.open });
function route() {
  const [id, sub] = location.hash.replace(/^#\/?/, '').split('/');
  view?.stop?.(); view = null;
  document.body.dataset.view = id || 'home';
  document.querySelectorAll('.nav a, .logo').forEach((a) => { const on = a.getAttribute('href') === `#/${id}`; on && id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (!id) main.innerHTML = homeHtml();
  else if (id === 'item' && good(sub)) { main.innerHTML = `${item(good(sub))}${inside(good(sub))}${others(sub)}`; kitOn(); }
  else if (id === 'info') main.innerHTML = infoHtml();
  else if (id === 'pairs') main.innerHTML = pairsHtml();
  else if (id === 'prompt') { main.innerHTML = promptHtml(); if (!secret) reopen(); }
  else if (id === 'banner') main.innerHTML = bannerHtml();
  else if (id === 'test') {
    main.innerHTML = '<div class="t-host"></div>';
    view = mountTest($('.t-host'), data.test, { endHtml, pic: (id) => turn(good(id)), onDraw: () => { mountLps(main); kitOn(); } });
  } else { location.hash = '#/'; return; }
  if (id === 'banner') restartGifs(main);
  mountLps(main);
  if (born) scrollTo(0, 0);
  if (born) main.querySelector('h1')?.focus?.({ preventScroll: true });
  born = true;
}
addEventListener('hashchange', route);

main.addEventListener('click', async (e) => {
  const add = e.target.closest('[data-add]');
  if (add) {
    cart.add(add.dataset.add); talk.open(add.dataset.add); clearTimeout(add._t);
    if (add.classList.contains('btn')) { roll(add, 'Added'); add._t = setTimeout(() => roll(add, 'Add to cart'), 1500); }
    else { add.classList.remove('ok'); void add.offsetWidth; add.classList.add('ok'); add._t = setTimeout(() => add.classList.remove('ok'), 1300); }
    return;
  }
  const by = e.target.closest('[data-buy]'); if (by) { talk.open(by.dataset.buy); return; } // 새 탭으로 그 홈이 열리고, 돌아오면 메시지가 와 있다
  const po = e.target.closest('[data-poster]'); if (po) { posters.open(po.dataset.poster); return; }
  if (e.target.closest('[data-kit]')) { ($('.item ~ div .kit') || $('.kit'))?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  const c = e.target.closest('[data-copy]'); if (!c) return;
  const [kind, a, b, part] = c.dataset.copy.split(':'), label = c.textContent;
  let t = '';
  if (kind === 'banner') { const bn = myBanners()[+a]; t = bn ? bnPart(bn, b) : ''; }
  else if (kind === 'prompt') { const ch = secret?.[+a]?.chars?.[+b] || {}; t = part === 'all' ? allOf(ch) : String(ch[part] || '').trim(); }
  if (!t) return;
  try { await navigator.clipboard.writeText(t); c.textContent = 'Copied'; } catch { c.textContent = 'Copy failed'; }
  setTimeout(() => { c.textContent = label; }, 1600);
});

/* ── 시작 ── */
(async () => {
  try { data = await (await fetch('content/hub.json', { cache: 'no-cache' })).json(); } catch { data = null; }
  if (!data) { main.innerHTML = '<p class="none">content/hub.json을 읽지 못했어요.</p>'; return; }
  document.title = data.title || document.title;
  $('.nav').innerHTML = data.sections.map((s) => `<a href="#/${esc(s.id)}" title="${esc(s.ko)}">${esc(cap(s.text))}</a>`).join('');
  $('.logo').textContent = data.title;
  cart = mountCart($('.cart-btn'), { goods, buy });
  talk = mountTalk({ goods, talk: data.talk });
  $('.cart').addEventListener('click', (e) => { const by = e.target.closest('[data-buy]'); if (by) { $('.cart').close(); talk.open(by.dataset.buy); } }); // 장바구니에서 사도 메시지가 온다
  posters = mountPosters(good); mountBgm($('.bgm'), data.bgm);
  addEventListener('load', () => setTimeout(() => goods().forEach((p) => posters.peek(p)), 1500), { once: true });
  route();
})();
