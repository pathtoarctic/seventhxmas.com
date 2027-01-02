// 7의 카드점(#/cards): 이름 둘을 적고 깔린 카드에서 세 장을 고르면 지금까지 · 지금 · 앞으로를 7이 읽어 준다.
// 어느 카드를 골라도 나오는 세 장은 이름과 보는 사람으로 정해져 있다(fortune.js). 같은 페어로 또 오면 7이 말리고, 뽑아도 같은 패가 나온다.
// 글은 전부 content/cards.json: [영어와 광둥어, 한국어] 짝. 이미 본 페어는 이 브라우저에만, 이름 대신 숫자로 바꿔서 기억한다.
import { deal, fill, isOurs, nameOf, rank, suit } from './fortune.js?v=2';
import { hangul } from './hangul.js?v=3';
import { esc } from './text.js';
import { hand, pack, unpack } from './save.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)'), ko = (s) => `<small lang="ko">(${s})</small>`;
const SPOTS = [['past', 'Until now', '지금까지'], ['now', 'Now', '지금'], ['next', 'From here', '앞으로']];
const HAN = 'https://fonts.googleapis.com/css2?family=Noto+Sans+HK:wght@400..700&display=swap'; // 광둥어 글자는 이 화면을 열 때만 받는다

/* ── 앨범 위에 붙는 스티커 ── */
const star = (n, a, b) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? b : a, q = (Math.PI * i) / n; return `${(Math.sin(q) * r).toFixed(1)},${(-Math.cos(q) * r).toFixed(1)}`; }).join(' ');
export const ALBUM = 'lucky'; // 이 앨범에 붙는다
export const sticker = (p) => (p.id === 'arctic' ? dress : p.id === ALBUM ? `<a class="bst" href="#/cards" draggable="false" aria-label="공짜 카드점 보러 가기"><svg viewBox="-106 -106 212 212" aria-hidden="true"><polygon class="b0" points="${star(20, 97, 80)}"/><polygon class="b1" points="${star(20, 97, 80)}"/><text class="b2" y="-20">CARD READING</text><text class="b3" y="27">FREE!!</text></svg></a>` : '');

// 양지 앨범에는 동글동글한 꽃 모양 스티커 → 2인조 꾸미기(#/duo). 글자만, 동물 그림은 넣지 않는다
const puff = Array.from({ length: 14 }, (_, i) => { const q = (i / 14) * Math.PI * 2; return `<circle cx="${(Math.sin(q) * 78).toFixed(1)}" cy="${(-Math.cos(q) * 78).toFixed(1)}" r="19"/>`; }).join('') + '<circle r="80"/>';
const dress = `<a class="bst dst" href="#/duo" draggable="false" aria-label="동물 2인조 꾸미러 가기"><svg viewBox="-106 -106 212 212" aria-hidden="true"><g class="b0">${puff}</g><g class="b1">${puff}</g><text class="b2" y="-33">TWO-PIECE BAND</text><text class="b3" y="9">DRESS</text><text class="b3" y="47">UP!!</text></svg></a>`;

/* ── 카드 그림 ── */
const PIP = {
  H: '<path d="M0 9.2C-2.6 5.2-10 1.6-10-4.1-10-7.5-7.7-9.6-5-9.6-2.6-9.6-.8-8.2 0-6 .8-8.2 2.6-9.6 5-9.6 7.7-9.6 10-7.5 10-4.1 10 1.6 2.6 5.2 0 9.2Z"/>',
  D: '<path d="M0-10.8C2-7 4.8-3.2 7.8 0 4.8 3.2 2 7 0 10.8-2 7-4.8 3.2-7.8 0-4.8-3.2-2-7 0-10.8Z"/>',
  C: '<path d="M0-10A4.7 4.7 0 0 1 3.6-2.3 4.7 4.7 0 1 1 1.3 4.6C1.5 7 2.2 8.8 3.6 9.8H-3.6C-2.2 8.8-1.5 7-1.3 4.6A4.7 4.7 0 1 1-3.6-2.3 4.7 4.7 0 0 1 0-10Z"/>',
  S: '<path d="M0-10.2C2.6-6.2 10-2.6 10 2.8 10 5.9 7.8 7.5 5.4 7.5 3.6 7.5 2.1 6.7 1.2 5.2 1.4 7.3 2.1 8.9 3.6 9.8H-3.6C-2.1 8.9-1.4 7.3-1.2 5.2-2.1 6.7-3.6 7.5-5.4 7.5-7.8 7.5-10 5.9-10 2.8-10-2.6-2.6-6.2 0-10.2Z"/>',
};
const L = 31, M = 50, R = 69; // 숫자 카드의 세 줄
const PLACE = { 2: [[M, 29], [M, 111]], 3: [[M, 29], [M, 70], [M, 111]], 4: [[L, 29], [R, 29], [L, 111], [R, 111]], 5: [[L, 29], [R, 29], [M, 70], [L, 111], [R, 111]], 6: [[L, 29], [R, 29], [L, 70], [R, 70], [L, 111], [R, 111]], 7: [[L, 29], [R, 29], [M, 49.5], [L, 70], [R, 70], [L, 111], [R, 111]], 8: [[L, 29], [R, 29], [M, 49.5], [L, 70], [R, 70], [M, 90.5], [L, 111], [R, 111]], 9: [[L, 29], [R, 29], [L, 56.3], [R, 56.3], [M, 70], [L, 83.7], [R, 83.7], [L, 111], [R, 111]], 10: [[L, 29], [R, 29], [M, 42.6], [L, 56.3], [R, 56.3], [L, 83.7], [R, 83.7], [M, 97.4], [L, 111], [R, 111]] };
const pip = (s, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k}${y > 71 ? ' -' + k : ''})">${PIP[s]}</g>`;
const face1 = (c) => (rank(c) === '1' ? 'A' : rank(c)), red = (c) => ('HD'.includes(suit(c)) ? 'red' : '');
export function face(c) {
  const s = suit(c), r = rank(c), t = face1(c), edge = `<text class="ix${t === '10' ? ' ten' : ''}" x="10.2" y="18">${t}</text><g transform="translate(10.2 26.5) scale(.52)">${PIP[s]}</g>`;
  const half = `<text class="jqk${t === 'Q' ? ' q' : ''}" x="50" y="${t === 'Q' ? 59.5 : 68.5}">${t}</text>`; // J Q K는 글자를 위아래로 마주 세운다
  const mid = PLACE[r] ? PLACE[r].map(([x, y]) => pip(s, x, y, 0.88)).join('') : r === '1' ? pip(s, 50, 70, 2.5) : `${half}<g transform="rotate(180 50 70)">${half}</g>`;
  return `<svg viewBox="0 0 100 140" class="${red(c)}" aria-hidden="true">${edge}<g transform="rotate(180 50 70)">${edge}</g>${mid}</svg>`;
}
const small = (c) => `<span class="tg ${red(c)}"><span aria-hidden="true">${face1(c)}</span><svg viewBox="-11 -11 22 22" aria-hidden="true">${PIP[suit(c)]}</svg></span>`;
/* ── 이미 본 페어 ── */
const BOX = 'hub-cards';
// 이 브라우저만의 값. 누구인지는 모르고, 같은 페어라도 사람마다 패가 달라지게만 한다
const ownId = (s) => { const id = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => n.toString(36)).join(''); let me = ''; try { me = localStorage.getItem(`${BOX}-me`) || ''; if (!me) localStorage.setItem(`${BOX}-me`, (me = s || id())); } catch { /* 저장을 막아 둔 브라우저 */ } return s || me || id(); };
const seen = (key, add) => { let m = {}; try { m = JSON.parse(localStorage.getItem(BOX)) || {}; } catch { /* 못 읽으면 처음으로 */ } const n = m[key] || 0; if (add) { delete m[key]; m[key] = n + 1; const all = Object.entries(m).slice(-300); try { localStorage.setItem(BOX, JSON.stringify(Object.fromEntries(all))); } catch { /* 저장을 막아 둔 브라우저 */ } } return n; };

// 말풍선: 원문, 아래 괄호로 한국어. 점 세 개는 7이 쓰는 중
const BUB = '<p class="og" lang="zh-HK"></p><p class="ko" lang="ko"></p>', DOTS = '<span class="ms-d" aria-hidden="true"><i></i><i></i><i></i></span>';
let words = null, han = null;
export function mountTable(main) {
  han ||= new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = HAN; l.onload = l.onerror = ok; document.head.append(l); setTimeout(ok, 1500); });
  main.innerHTML = `<section class="tb" data-step="name">
    <div class="tb-t"><h1 tabindex="-1">Card reading</h1><p class="tb-who"></p></div>
    <h2 class="tb-n" tabindex="-1"></h2>
    <div class="tb-say"><b>7</b><div class="bb dots" role="status" aria-live="polite">${BUB}${DOTS}</div></div>
    <form class="tb-f" novalidate><input name="a" maxlength="16" placeholder="이름" aria-label="첫 번째 이름" autocomplete="off" spellcheck="false" enterkeyhint="next"><i aria-hidden="true">×</i><input name="b" maxlength="16" placeholder="이름" aria-label="두 번째 이름" autocomplete="off" spellcheck="false" enterkeyhint="go"><button type="submit" class="btn">Deal ${ko('카드 깔기')}</button></form>
    <div class="tb-row">${SPOTS.map(([, en, k]) => `<article><div class="tb-s"></div><div class="tb-w"><h3><span>${en} ${ko(k)}</span><span class="tb-c"></span></h3><div class="bb">${BUB}</div></div></article>`).join('')}</div>
    <div class="tb-end"><div class="tb-say"><b>7</b><div class="bb">${BUB}</div></div><div class="tb-b"><button type="button" class="btn tb-p">Save ${ko('사진 저장')}</button><button type="button" class="btn line tb-x">Another pair ${ko('다른 페어')}</button></div></div>
    <div class="fan" role="group" aria-label="엎어 놓은 카드"></div></section>`;
  const $ = (s) => main.querySelector(s), all = (s) => [...main.querySelectorAll(s)], tb = $('.tb'), form = $('.tb-f'), fan = $('.fan'), slots = all('.tb-s'), notes = all('.tb-w'), box = $('.bb'), who = $('.tb-who');
  let d = null, me = ownId(), shot = null, count = 0, got = [], timers = [], skip = null, dead = false;
  const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };

  /* 7의 말: 원문은 이름을 그대로 넣고(이름 안에서는 줄이 안 바뀐다), 한국어는 조사를 맞춘다 */
  const og = (t) => esc(t).replace(/([\u3400-\u9fff])([.,?])/g, '$1<i>$2</i>').replace(/\{([AB])\}/g, (m, k) => `<span class="nw">${esc(d?.[k])}</span>`);
  const kor = (k) => `(${d ? fill(k, { A: hangul(d.A), B: hangul(d.B) }, d) : k})`, put = (el, [o, k]) => { el.querySelector('.og').innerHTML = og(o); el.querySelector('.ko').textContent = kor(k); };
  // 줄이 바뀌어도 말풍선은 글 너비에 맞춰 줄어든다
  const hug = () => all('.tb-say .bb').forEach((b) => {
    b.style.width = ''; if (!b.offsetWidth || b.classList.contains('dots')) return; const s = getComputedStyle(b), k = b.getBoundingClientRect().width / b.offsetWidth || 1; let w = 0;
    b.querySelectorAll('.og, .ko').forEach((e) => { const r = document.createRange(); r.selectNodeContents(e); w = Math.max(w, r.getBoundingClientRect().width / k); });
    if (w) b.style.width = `${Math.ceil(w + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight)) + 1}px`;
  });
  // 말풍선이 톡 올라온다. ms를 주면 그동안 점 세 개를 먼저 보여 준다
  let typing = 0;
  const say = (t, ms = 0) => {
    clearTimeout(typing); const show = () => { box.classList.remove('dots'); put(box, t); hug(); if (!calm.matches) box.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2, .9, .3, 1.2)' }); };
    if (!ms || calm.matches) show(); else { box.classList.add('dots'); hug(); typing = later(show, ms); }
  };
  const again = (list) => list[count <= list.length ? count - 1 : 1 + ((count - 2) % (list.length - 1 || 1))] || list[0]; // 같은 페어로 또 오면 위에서부터 하나씩, 다 쓰면 두 번째 말부터 다시 돈다
  const step = (s) => { tb.dataset.step = s; who.textContent = s === 'read' ? $('.tb-n').textContent : ''; };
  const up = () => { const y = tb.getBoundingClientRect().top + scrollY - document.querySelector('.bar').offsetHeight; if (Math.abs(scrollY - y) > 4) scrollTo({ top: Math.max(0, y), behavior: calm.matches ? 'auto' : 'smooth' }); };

  /* 한 벌을 화면 끝에서 끝까지 깐다 */
  let size = 0, seat = [];
  function spread() {
    const W = fan.clientWidth; if (!W) return; size = W; if (!fan.children.length) fan.innerHTML = '<button class="fc-b"></button>';
    const w = fan.firstElementChild.offsetWidth, n = Math.max(11, Math.min(52, Math.round((W - w * 0.7) / (W < 700 ? 27 : 42)))), a = (W < 700 ? 9 : 6.5) * (Math.PI / 180);
    if (fan.children.length !== n) { fan.innerHTML = Array.from({ length: n }, (_, i) => `<button type="button" class="fc-b" tabindex="-1" aria-label="${i + 1}번째 카드 고르기"><span></span></button>`).join(''); fan.children[n >> 1].tabIndex = 0; }
    const R = (W / 2 - w * 0.36) / Math.sin(a); seat = [...fan.children].map((el, i) => { const q = -a + (2 * a * i) / (n - 1), x = W / 2 - w / 2 + R * Math.sin(q); el.style.transform = `translate(${x.toFixed(1)}px,${(R * (1 - Math.cos(q))).toFixed(1)}px) rotate(${q.toFixed(4)}rad)`; return { el, lid: el.firstElementChild, x: x + Math.min(w / 2, W / n / 2) }; });
  }
  const look = new ResizeObserver(() => { hug(); if (fan.clientWidth && fan.clientWidth !== size && !got.length) spread(); }); look.observe(tb);
  document.fonts?.addEventListener('loadingdone', hug);
  // 손이 지나가는 자리의 카드가 물결처럼 솟는다
  const wave = (x) => { const w = slots.length && seat[0] ? seat[0].el.offsetWidth * 0.5 : 90; for (const s of seat) { if (s.el.disabled) continue; const k = x === null ? 0 : Math.exp(-(((x - s.x) / w) ** 2)); s.lid.style.transform = k > 0.02 ? `translateY(${(-26 * k).toFixed(1)}%)` : ''; } };
  const gate = (on) => { fan.inert = !on; if (!on) wave(null); };
  fan.addEventListener('pointermove', (e) => { if (tb.dataset.step === 'pick') wave(e.clientX - fan.getBoundingClientRect().left); });
  fan.addEventListener('pointerleave', () => wave(null));
  fan.addEventListener('focusin', (e) => { const s = seat.find((x) => x.el === e.target); if (s && e.target.matches(':focus-visible')) wave(s.x); });
  fan.addEventListener('keydown', (e) => { const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!way) return; e.preventDefault(); let i = seat.findIndex((s) => s.el === document.activeElement); do i += way; while (seat[i]?.el.disabled); seat[i]?.el.focus({ preventScroll: true }); });

  function start() {
    timers.forEach(clearTimeout); timers = []; d = null; got = []; skip = null; tb.classList.remove('done', 'drop'); form.reset(); step('name'); slots.forEach((s) => { s.innerHTML = ''; }); notes.forEach((n) => n.classList.remove('on'));
    fan.innerHTML = ''; box.parentElement.style.minHeight = ''; spread(); gate(false); say(words.lines.hello, 500);
  }
  form.addEventListener('input', () => tb.classList.remove('drop'));
  form.addEventListener('submit', (e) => {
    e.preventDefault(); if (!words) return; const a = form.a.value.trim(), b = form.b.value.trim();
    if (!a || !b) { const el = a ? form.b : form.a; if (a || b || document.activeElement?.tagName === 'BUTTON') say(words.lines.empty); el.focus({ preventScroll: true }); return; }
    if (isOurs(a, b, words.ours)) { const s = words.ours.say; document.activeElement?.blur?.(); tb.classList.add('drop'); say(s[seen('ours', true) % s.length], 900); return; } // 자기들 얘기라 카드를 치워 버린다
    d = deal(a, b, hangul, me); if (me) { const old = deal(a, b, hangul); if (seen(old.key)) d = old; } count = seen(d.key); document.activeElement?.blur?.();
    $('.tb-n').textContent = `${a} × ${b}`; step('pick'); spread(); gate(true); up();
    say(count ? again(words.lines.warn) : words.lines.pick[0], 650); $('.tb-n').focus({ preventScroll: true });
  });

  /* 고른 카드는 솟은 채로 남고, 세 장이 되면 나머지가 내려간다 */
  const at = (el) => { const r = el.getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2, el.offsetWidth]; };
  fan.addEventListener('click', (e) => {
    const b = e.target.closest('.fc-b'); if (!b || b.disabled || got.length > 2 || tb.dataset.step !== 'pick') return;
    const kb = e.detail === 0 && b.matches(':focus-visible'); got.push(b); b.disabled = true; b.classList.add('got'); b.firstElementChild.style.transform = '';
    if (got.length < 3) { if (!count) say(words.lines.pick[got.length]); if (kb) { const i = seat.findIndex((s) => s.el === b); (seat.slice(i).find((s) => !s.el.disabled) || seat.find((s) => !s.el.disabled)).el.focus({ preventScroll: true }); } return; }
    gate(false); later(() => tb.classList.add('drop'), calm.matches ? 0 : 380); later(read, calm.matches ? 0 : 860);
  });

  /* 세 장을 차례로 뒤집고 읽는다. 아무 데나 누르면 한꺼번에 */
  function read() {
    const cards = d.cards, was = got.map((b) => at(b.firstElementChild)), lean = got.map((b) => +(b.style.transform.match(/rotate\(([-\d.]+)rad/) || [0, 0])[1]), more = count > 0; seen(d.key, true);
    slots.forEach((s, i) => { s.innerHTML = `<div class="cd"><i class="bk"></i><i class="fr" role="img" aria-label="${esc(nameOf(cards[i]))}">${face(cards[i])}</i></div>`; }); const el = slots.map((s) => s.firstElementChild);
    SPOTS.forEach(([id], i) => { put(notes[i], words.cards[cards[i]][id]); notes[i].querySelector('.tb-c').innerHTML = small(cards[i]); });
    const list = words.ends[d.end], close = list[Math.floor(d.luck * list.length)]; put($('.tb-end'), close);
    // 마지막 말이 들어갈 만큼 말풍선 자리를 미리 비워 두면 카드가 밀리지 않는다
    const bye = more ? again(words.lines.told) : words.lines.bye, room = box.parentElement;
    const flat = ([o, k]) => [o.replace(/\{([AB])\}/g, (m, n) => d[n].replace(/ /g, '\u00a0')), kor(k)]; shot = { who: $('.tb-n').textContent, say: flat(bye), spots: SPOTS.map(([id, en, k], i) => ({ en, ko: k, card: cards[i], say: flat(words.cards[cards[i]][id]) })), end: flat(close), art: { PIP, PLACE, face1 } }; import('./sheet.js?v=2').catch(() => {}); // 사진에 그릴 것
    step('read'); box.classList.remove('dots'); put(box, bye); hug(); room.style.minHeight = ''; room.style.minHeight = `${room.offsetHeight}px`; up(); say(words.lines.look);
    if (!calm.matches) el.forEach((c, i) => { const [x, y, w] = at(c), [a, b, v] = was[i]; c.animate([{ translate: `${a - x}px ${b - y}px`, scale: v / w, rotate: `${lean[i]}rad` }, { translate: '0 0', scale: 1, rotate: '0rad' }], { duration: 620, easing: 'cubic-bezier(.3,.7,.15,1)' }); });
    const open = (i) => { el[i].classList.add('up'); notes[i].classList.add('on'); };
    const end = () => { if (!skip) return; skip = null; timers.forEach(clearTimeout); timers = []; [0, 1, 2].forEach(open); say(bye); tb.classList.add('done'); };
    skip = end; if (calm.matches) { end(); return; }
    const gap = more ? 260 : 1100; [0, 1, 2].forEach((i) => later(() => open(i), 760 + i * gap)); later(end, 760 + 3 * gap + (more ? 350 : 0));
  }
  tb.addEventListener('click', (e) => { if (skip && !e.target.closest('button, a, input')) skip(); });
  $('.tb-p').addEventListener('click', async (e) => { const b = e.currentTarget; if (!shot || b.disabled) return; b.disabled = true; try { const m = await import('./sheet.js?v=2'), s = shot, p = await m.sheet(s); await hand(new File([p], `${s.who.replace(/\s*×\s*/g, '_').replace(/[\\/:*?"<>|]/g, '').trim() || 'cards'}.png`, { type: 'image/png' }), `#/cards/${pack([d.A, d.B, d.mine])}`); } finally { b.disabled = false; } });
  $('.tb-x').addEventListener('click', () => { start(); up(); form.a.focus({ preventScroll: true }); });

  // 앱 속 브라우저에서 크롬으로 넘어오면 주소에 담긴 이름으로 바로 카드를 깐다
  const sent = unpack(location.hash.split('/')[2] || ''), from = Array.isArray(sent) ? sent : null; if (location.hash.split('/')[2]) history.replaceState(null, '', '#/cards');
  const carry = ([a, b, m]) => { me = typeof m === 'string' ? m && ownId(m.slice(0, 24)) : me; form.a.value = String(a || '').slice(0, 16); form.b.value = String(b || '').slice(0, 16); form.requestSubmit(); [5, 2, 8].forEach((n, i) => later(() => fan.children[n]?.click(), 900 + i * 260)); };
  step('name'); spread(); gate(false);
  (async () => { try { words ||= await (await fetch('content/cards.json', { cache: 'no-cache' })).json(); } catch { words = null; } if (words) { await han; await Promise.race([document.fonts?.load('500 20px "Noto Sans HK"', words.lines.hello[0]).catch(() => {}), new Promise((ok) => setTimeout(ok, 1200))]); } if (dead || tb.dataset.step !== 'name') return; // 첫마디는 글꼴이 온 다음에 띄운다
    if (words) { if (box.classList.contains('dots')) say(words.lines.hello, 300); if (from) carry(from); } else { box.classList.remove('dots'); box.querySelector('.ko').textContent = 'content/cards.json을 읽지 못했어요.'; } })();
  return { stop() { dead = true; timers.forEach(clearTimeout); look.disconnect(); document.fonts?.removeEventListener('loadingdone', hug); } };
}
