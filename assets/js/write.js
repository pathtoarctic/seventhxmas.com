// 편집 페이지(write.html): content/hub.json의 글을 화면에서 고쳐 깃허브에 바로 올린다. 프롬프트는 비밀번호로 풀어 고치고 다시 잠가 올린다.
// 저장하면 고친 묶음(PARTS)만 저장소의 최신 hub.json에 바꿔 넣는다. 토큰은 깃허브로만 보내고, 기본으로 이 탭에만 기억한다.
import { esc, rich, pairRow, unlock, lockUp } from './text.js';
import { Repo } from './github.js';

const HOME = { owner: 'pathtoarctic', repo: 'seventhxmas.com', branch: 'main' };
const TABS = { info: '인포', pairs: '리스트', prompt: '프롬프트', album: '앨범', talk: '댓글', test: '테스트', banner: '배너', music: '노래' };
const HUB = 'content/hub.json', LOCKED = 'content/prompts.lock.json', LINK = 'hub-link', DRAFT = 'hub-draft', PW = 'hub-pw';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), dlg = $('#connect'), J = JSON.stringify, copy = (o) => JSON.parse(J(o));
const phone = matchMedia('(max-width: 699px)');

// R.D = 지금 고치는 hub.json, R.S = 푼 프롬프트({ list }). 칸마다 적힌 길(data-at)로 찾아간다: "D/pairs/list/3"
const R = { D: null, S: null };
let base = null, lock = null, repo = null, busy = false, tab = 'info', after = null;
const pend = {}, open = new Set(['lucky']); // 아직 안 올린 그림(경로 → { b64, url }), 펼쳐 둔 앨범
const at = (p) => p.split('/').reduce((o, k) => o?.[k], R);
const put = (p, v) => { const k = p.split('/'), z = k.pop(); k.reduce((o, x) => o[x], R)[z] = v; };

/* ── 묶음: 저장할 때 통째로 바꿔 넣는 단위 ── */
const PARTS = { info: ['인포', 'info'], pairs: ['리스트', 'pairs'], shop: ['앨범', 'shop'], ends: ['앨범', 'test/ends'], talk: ['댓글', 'talk'], nodes: ['테스트', 'test/nodes'], banner: ['배너', 'banner'], bgm: ['노래', 'bgm'], sections: ['메뉴 이름', 'sections'] };
const get = (o, k) => PARTS[k][1].split('/').reduce((x, y) => x?.[y], o);
const set = (o, k, v) => { const p = PARTS[k][1].split('/'), z = p.pop(); p.reduce((x, y) => x[y], o)[z] = copy(v); };
const dirty = () => Object.keys(PARTS).filter((k) => J(get(R.D, k)) !== J(get(base, k)));
const pDirty = () => !!R.S && J(R.S.list) !== lock.was;

/* ── 기억 ── */
const box = (w) => ({ get: (k) => { try { return JSON.parse(w().getItem(k)); } catch { return null; } }, set: (k, v) => { try { w().setItem(k, J(v)); return true; } catch { return false; } }, del: (k) => { try { w().removeItem(k); } catch { /* 사생활 보호 모드 */ } } });
const local = box(() => localStorage), sess = box(() => sessionStorage);
let tt = 0;
function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.className = bad ? 'bad' : ''; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, bad ? 9000 : 4500); }

/* ── 꾸민 글 칸: 글자마다 꾸밈을 달아 읽고, 기호(==, %% …)로 적어 둔다 ── */
const MARKS = [['mark', '=='], ['faint', '%%'], ['hot', '!!'], ['b', '**']];
function runsOf(el, whole = true) {
  const out = [], add = (t, a) => { if (t) out.push({ t, ...a }); }, ends = () => !out.length || out.at(-1).t.endsWith('\n');
  (function walk(n, a) {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) add(c.data.replace(/\u00a0/g, ' ').replace(/\r/g, ''), a);
      else if (c.nodeName === 'BR') add('\n', { ...a, br: 1 });
      else if (c.nodeType === 1) {
        if (/^(DIV|P|LI)$/.test(c.nodeName) && !ends()) add('\n', a);
        walk(c, { ...a, ...(c.nodeName === 'MARK' ? { mark: 1 } : c.matches('.faint') ? { faint: 1 } : c.matches('.hot') ? { hot: 1 } : /^(B|STRONG)$/.test(c.nodeName) ? { b: 1 } : {}) });
      }
    }
  })(el, {});
  if (whole && out.at(-1)?.br) out.pop(); // 맨 끝 <br>은 브라우저가 빈 줄을 보이려고 둔 것
  return out;
}
const lineOf = (rs, lv = 0) => {
  if (lv === MARKS.length) return rs.map((r) => r.t).join('');
  const [k, m] = MARKS[lv], g = [];
  for (const r of rs) { if (g.length && !!g.at(-1)[0][k] === !!r[k]) g.at(-1).push(r); else g.push([r]); }
  return g.map((x) => (x[0][k] ? m + lineOf(x, lv + 1) + m : lineOf(x, lv + 1))).join('');
};
// 기호는 줄을 넘지 않게 줄마다 따로 친다
function textOf(rs) {
  const lines = [[]];
  for (const r of rs) r.t.split('\n').forEach((t, i) => { if (i) lines.push([]); if (t) lines.at(-1).push({ ...r, t }); });
  return lines.map((l) => lineOf(l)).join('\n');
}
const show = (el, s) => { el.innerHTML = rich(s) + (s.endsWith('\n') ? '<br>' : ''); };
const plainOf = (rs) => rs.map((r) => r.t).join('');
function selOf(el) {
  const s = getSelection(); if (!s.rangeCount || !el.contains(s.anchorNode) || !el.contains(s.focusNode)) return null;
  const g = s.getRangeAt(0), n = (c, o) => { const x = document.createRange(); x.selectNodeContents(el); x.setEnd(c, o); return plainOf(runsOf(x.cloneContents(), false)).length; };
  return [n(g.startContainer, g.startOffset), n(g.endContainer, g.endOffset)];
}
function selTo(el, a, b = a) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), g = document.createRange(); let n, sum = 0, last = null, s = null, e = null;
  while ((n = w.nextNode())) { last = n; if (!s && a <= sum + n.length) s = [n, a - sum]; if (!e && b <= sum + n.length) { e = [n, b - sum]; break; } sum += n.length; }
  if (!last) { g.selectNodeContents(el); g.collapse(true); } else { g.setStart(...(s || [last, last.length])); g.setEnd(...(e || [last, last.length])); }
  const q = getSelection(); q.removeAllRanges(); q.addRange(g);
}
// 글자를 [a, b) 만큼 잘라 꾸밈이나 글을 바꾼다
function slice(rs, a, b) {
  const l = [], m = [], r = []; let i = 0;
  for (const x of rs) { const z = i + x.t.length, p = (from, to, t) => { if (to > from) t.push({ ...x, t: x.t.slice(from - i, to - i) }); }; p(i, Math.min(z, a), l); p(Math.max(i, a), Math.min(z, b), m); p(Math.max(i, b), z, r); i = z; }
  return [l, m, r];
}
function type(el, text, like) {
  const [a, b] = selOf(el) || cur.sel || [0, 0], [l, , r] = slice(runsOf(el), a, b); like ||= l.at(-1) || {};
  show(el, textOf([...l, { ...like, t: text, br: 0 }, ...r])); selTo(el, a + text.length); wrote(el);
}
const cur = { el: null, sel: null };
function style(k) {
  const el = cur.el; if (!el?.isConnected || !cur.sel) { toast('바꿀 낱말을 먼저 눌러 주세요.', true); return; }
  const rs = runsOf(el), s = plainOf(rs), was = cur.sel; let [a, b] = was;
  if (a === b) { // 고른 글자가 없으면 커서가 있는 낱말. 이미 꾸민 자리면 꾸민 만큼
    const hit = k === 'plain' ? null : span(rs, a, k);
    if (hit) [a, b] = hit; else { while (a > 0 && /\S/.test(s[a - 1])) a--; while (b < s.length && /\S/.test(s[b])) b++; }
  }
  while (a < b && /\s/.test(s[a])) a++; while (b > a && /\s/.test(s[b - 1])) b--;
  if (a >= b) { toast('바꿀 낱말을 먼저 눌러 주세요.', true); return; }
  const [l, m, r] = slice(rs, a, b), on = m.every((x) => x[k] || !x.t.trim());
  const now = m.map((x) => (k === 'plain' ? { t: x.t } : { ...x, [k]: on ? 0 : 1 }));
  el.focus({ preventScroll: true }); show(el, textOf([...l, ...now, ...r])); selTo(el, ...was); cur.sel = was; wrote(el, true); press(); // 커서는 있던 자리에 그대로
}
function span(rs, i, k) { let z = 0, a = -1; for (const x of rs) { const e = z + x.t.length; if (x[k]) { if (a < 0) a = z; if (i >= a && i <= e && (i < e || !rs[rs.indexOf(x) + 1]?.[k])) { let b = e; for (let j = rs.indexOf(x) + 1; rs[j]?.[k]; j++) b += rs[j].t.length; return [a, b]; } } else a = -1; z = e; } return null; }
function press() { // 커서가 있는 글자의 꾸밈을 단추에 보인다
  const el = cur.el, rs = el?.isConnected && cur.sel ? runsOf(el) : [], [a, b] = cur.sel || [0, 0], m = a === b ? null : slice(rs, a, b)[1];
  $$('[data-style]').forEach((x) => { const k = x.dataset.style; if (k !== 'plain') x.setAttribute('aria-pressed', String(m ? m.length > 0 && m.every((r) => r[k] || !r.t.trim()) : !!span(rs, a, k))); });
}
document.addEventListener('selectionchange', () => { const el = getSelection().anchorNode?.parentElement?.closest?.('.rich') || (getSelection().anchorNode?.matches?.('.rich') ? getSelection().anchorNode : null); if (!el) return; const s = selOf(el); if (s) { cur.el = el; cur.sel = s; press(); } });

/* ── 칸 ↔ 내용 ── */
const KIND = { p: '글', h1: '큰 제목', h2: '작은 제목', hr: '가르는 선' };
const kindOf = (s) => (s.startsWith('## ') || s === '##' ? 'h2' : s.startsWith('# ') || s === '#' ? 'h1' : s.trim() === '---' ? 'hr' : 'p');
const bare = (s) => ({ h1: s.slice(2), h2: s.slice(3), hr: '', p: s })[kindOf(s)];
const half = (s) => { const i = s.indexOf('\n'); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };
const yt = (u) => { const s = String(u || '').trim(), m = s.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? m[1] : s; };
// 한 칸이 줄글의 일부일 때(data-c): 내용을 어떻게 꺼내고 넣나
const C = {
  g: [(s) => pairRow(s).g, (s, v) => { const n = pairRow(s).n, g = v.replace(/\*\*/g, '').trim(); return g ? `**${g}** • ${n}` : n; }],
  n: [(s) => pairRow(s).n, (s, v) => { const g = pairRow(s).g, n = v.replace(/\s*\n\s*/g, ' '); return g ? `**${g}** • ${n}` : n; }],
  h: [bare, (s, v) => `${kindOf(s) === 'h1' ? '# ' : '## '}${v.replace(/\n/g, ' ')}`],
  lead: [(s) => half(s)[0], (s, v) => { const b = half(s)[1], a = v.replace(/\n/g, ' '); return b ? `${a}\n${b}` : a; }],
  body: [(s) => half(s)[1], (s, v) => { const a = half(s)[0]; return v ? `${a}\n${v}` : a; }],
  yt: [(s) => (/^[\w-]{11}$/.test(s) ? `https://youtu.be/${s}` : s), (s, v) => yt(v)],
  vol: [(s) => s, (s, v) => Math.max(0, Math.min(100, Math.round(+v) || 0))],
};
const val = (el) => { const v = at(el.dataset.at) ?? '', c = C[el.dataset.c]; return c ? c[0](v) : v; };
function wrote(el, now) {
  const p = el.dataset.at, v = el.matches('.rich') ? textOf(runsOf(el)) : el.value, c = C[el.dataset.c];
  put(p, c ? c[1](at(p) ?? '', v) : v);
  if (el.matches('textarea')) grow(el);
  if (el.matches('.rich')) el.classList.toggle('empty', !v);
  note(now);
}
const grow = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };

/* ── 되돌리기: 고칠 때마다 내용을 통째로 적어 둔다 ── */
const hist = { l: [], i: -1, t: 0 };
const state = () => J([R.D, R.S?.list ?? null]);
function snap() { clearTimeout(hist.t); hist.t = 0; const s = state(); if (hist.l[hist.i] === s) return; hist.l.length = hist.i + 1; hist.l.push(s); if (hist.l.length > 80) hist.l.shift(); hist.i = hist.l.length - 1; }
function note(now) { bar(); clearTimeout(hist.t); if (now) snap(); else hist.t = setTimeout(snap, 500); keep(); }
function undo(k = -1) {
  snap(); const i = hist.i + k; if (i < 0 || i >= hist.l.length) { if (k < 0) toast('더 되돌릴 것이 없어요.'); return; }
  hist.i = i; const [d, s] = JSON.parse(hist.l[i]); R.D = d; if (R.S && s) R.S.list = s; draw(); bar(); keep();
}

/* ── 저장 안 한 글을 이 브라우저에 남겨 둔다(프롬프트와 새 그림은 남기지 않는다) ── */
let kt = 0;
function keep() {
  clearTimeout(kt);
  kt = setTimeout(() => { const o = {}; for (const k of dirty()) { const now = get(R.D, k); if (!Object.keys(pend).some((p) => J(now).includes(p))) o[k] = { was: J(get(base, k)), now }; } if (Object.keys(o).length) local.set(DRAFT, o); else local.del(DRAFT); }, 400);
}
function resume() {
  const o = local.get(DRAFT); if (!o) return; let n = 0;
  for (const [k, x] of Object.entries(o)) {
    if (!PARTS[k] || J(x.now) === J(get(base, k))) continue;
    if (x.was !== J(get(base, k)) && !confirm(`저장 안 한 ‘${PARTS[k][0]}’ 글이 남아 있는데, 그 사이 홈의 글도 바뀌었어요.\n남아 있던 글로 열까요? 취소하면 지금 홈의 글로 열어요.`)) continue;
    set(R.D, k, x.now); n++;
  }
  if (n) toast('지난번에 저장 안 한 글을 이어서 열었어요.'); else local.del(DRAFT);
}

/* ── 그리기 ── */
const I = { up: 'M4 10l4-4 4 4', down: 'M4 6l4 4 4-4', add: 'M8 3v10M3 8h10', drop: 'M4 4l8 8M12 4l-8 8' }, N = { up: '위로', down: '아래로', add: '아래에 더하기', drop: '빼기' };
const ops = (list, i, n, o = ['up', 'down', 'add', 'drop']) => `<div class="ops">${o.map((k) => `<button type="button" data-op="${k}" data-l="${list}" data-i="${i}" aria-label="${N[k]}" title="${N[k]}"${(k === 'up' && !i) || (k === 'down' && i === n - 1) ? ' disabled' : ''}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${I[k]}"/></svg></button>`).join('')}</div>`;
const inp = (label, p, o = {}) => `<label class="f ${o.cls || ''}"><span>${label}</span>${o.area ? `<textarea data-at="${p}" rows="${o.area}" spellcheck="false"${o.lang ? ` lang="${o.lang}"` : ''}></textarea>` : `<input data-at="${p}"${o.c ? ` data-c="${o.c}"` : ''} type="${o.type || 'text'}" autocomplete="off" spellcheck="false"${o.mode ? ` inputmode="${o.mode}"` : ''}${o.ph ? ` placeholder="${o.ph}"` : ''}>`}</label>`;
const ric = (label, p, c = '', cls = '', one = false) => `<div class="rich ${cls}" contenteditable="true" role="textbox" aria-multiline="${!one}" aria-label="${label}" data-ph="${label}" data-at="${p}"${c ? ` data-c="${c}"` : ''}${one ? ' data-one' : ''} spellcheck="false"></div>`;
const more = (list, t) => `<p class="more"><button type="button" class="btn line" data-op="add" data-l="${list}" data-i="-1">${t}</button></p>`;
const secAt = (id) => { const i = R.D.sections.findIndex((s) => s.id === id); return `D/sections/${i}`; };
const cap = (s) => String(s || '').charAt(0) + String(s || '').slice(1).toLowerCase();
const head = (id) => { const s = at(secAt(id)); return `<h1 class="head">${esc(cap(s.text))} <small>(${esc(s.ko)})</small></h1>`; };
const plain = (t, k) => `<h1 class="head">${t} <small>(${k})</small></h1>`;
const menu = (id) => `<section class="sub"><h2>메뉴 이름</h2><div class="two">${inp('영어', secAt(id) + '/text')}${inp('괄호 뜻', secAt(id) + '/ko')}</div></section>`;
const TOOLS = `<div class="wtools" role="toolbar" aria-label="글자 꾸미기"><button type="button" data-style="mark" aria-pressed="false"><mark>형광펜</mark></button><button type="button" data-style="b" aria-pressed="false"><b>굵게</b></button><button type="button" data-style="faint" aria-pressed="false"><span class="faint">회색</span></button><button type="button" data-style="plain">모양 지우기</button></div>`;
const byRow = (l, f) => l.map(f).join('');

const VIEW = {
  info() {
    const l = R.D.info, L = 'D/info';
    return `${head('info')}${TOOLS}<ol class="bl">${byRow(l, (s, i) => {
      const k = kindOf(s), p = `${L}/${i}`, first = k === 'p' && i > 0 && kindOf(l[i - 1]) === 'h2';
      return `<li class="wb ${k}"><select data-kind="${i}" aria-label="종류">${Object.entries(KIND).map(([v, t]) => `<option value="${v}"${v === k ? ' selected' : ''}>${t}</option>`).join('')}</select>
        <div class="bv">${k === 'hr' ? '<hr>' : k === 'h1' ? ric('큰 제목', p, 'h', 'v-big', true) : k === 'h2' ? `<input class="h2" data-at="${p}" data-c="h" aria-label="작은 제목" autocomplete="off">` : first ? ric('크게 나오는 첫 줄', p, 'lead', 'v-lead', true) + ric('글', p, 'body') : ric('글', p)}</div>${ops(L, i, l.length)}</li>`;
    })}</ol>${more(L, '글 더하기')}${menu('info')}`;
  },
  pairs() {
    const P = R.D.pairs, t = P.text, l = P.list;
    return `${head('pairs')}${TOOLS}<ol class="bl">${byRow(t, (s, i) => `<li class="wb p solo"><div class="bv">${ric('안내 글', `D/pairs/text/${i}`)}</div>${ops('D/pairs/text', i, t.length)}</li>`)}</ol>
      <ol class="wl">${byRow(l, (s, i) => `<li><input class="g" data-at="D/pairs/list/${i}" data-c="g" aria-label="장르" placeholder="장르" autocomplete="off" spellcheck="false">${ric('이름', `D/pairs/list/${i}`, 'n', '', true)}${ops('D/pairs/list', i, l.length)}</li>`)}</ol>${more('D/pairs/list', '장르 더하기')}${menu('pairs')}`;
  },
  prompt() {
    if (!R.S) return `${head('prompt')}<form class="lock" id="unlock" novalidate><label for="pw">비밀번호</label><div class="lock-row"><input id="pw" type="password" inputmode="numeric" autocomplete="off" maxlength="64"><button type="submit" class="btn">열기</button></div><p class="lock-msg" role="status"></p></form>${menu('prompt')}`;
    const l = R.S.list;
    return `${head('prompt')}${byRow(l, (g, i) => `<section class="sub"><div class="hd">${inp('묶음 이름', `S/list/${i}/group`)}${ops('S/list', i, l.length)}</div>${byRow(g.chars, (c, j) => { const p = `S/list/${i}/chars/${j}`; return `<article class="ch"><div class="hd"><div class="two">${inp('이름', p + '/name')}${inp('괄호 이름', p + '/ko')}</div>${ops(`S/list/${i}/chars`, j, g.chars.length)}</div>${inp('Looks', p + '/looks', { area: 4, cls: 'code' })}${inp('Outfit', p + '/outfit', { area: 3, cls: 'code' })}${inp('덧붙임 (안 적으면 안 나와요)', p + '/note')}</article>`; })}</section>`)}${more('S/list', '묶음 더하기')}${menu('prompt')}`;
  },
  album() {
    return `${plain('Albums', '앨범 네 장')}<p class="hint">재킷과 포스터 그림 속 글자는 그림이라서 여기서 안 바뀌어요.</p>${byRow(R.D.shop, (p, i) => {
      const e = `D/test/ends/${p.id}`, t = `D/shop/${i}/tracks`;
      return `<details class="al" data-al="${p.id}"${open.has(p.id) ? ' open' : ''}><summary><img src="${esc(p.image)}" alt="" width="56" height="56"><h2>${esc(at(e).name)}</h2><span>${esc(p.price)}</span><i class="x" aria-hidden="true"></i></summary>
        <div class="two">${inp('이름', e + '/name')}${inp('값', `D/shop/${i}/price`)}</div>${inp('주소 (비우면 “링크 준비 중”)', e + '/url', { ph: 'https://', mode: 'url' })}
        ${inp('한마디', e + '/short', { area: 1 })}${inp('글', e + '/text', { area: 4 })}
        <h3>수록곡</h3><ol class="rows">${byRow(p.tracks, (x, j) => `<li>${inp('제목', `${t}/${j}/title`)}${inp('부른 사람', `${t}/${j}/artist`)}${ops(t, j, p.tracks.length)}</li>`)}</ol>
        ${p.polaroids?.length ? `<h3>두 사람 이름 (폴라로이드, 입장권)</h3><div class="two">${byRow(p.polaroids, (x, j) => inp(j ? '둘째' : '첫째', `D/shop/${i}/polaroids/${j}/name`))}</div>` : ''}</details>`;
    })}`;
  },
  talk() {
    const names = R.D.shop.flatMap((p) => (p.polaroids || []).map((x) => x.name)), LANG = { ko: '한국어', en: '영어', 'zh-Hant-HK': '광둥어', 'zh-Hans': '중국어', ja: '일본어' };
    const sel = (p, o, label) => { const v = at(p) ?? '', has = o.find(([k]) => k.toLowerCase() === String(v).toLowerCase()); return `<label class="f s"><span>${label}</span><select data-at="${p}">${(has ? o : [[v, v], ...o]).map(([k, t]) => `<option value="${esc(has && k === has[0] ? v : k)}"${k === (has ? has[0] : v) ? ' selected' : ''}>${esc(has && k === has[0] && o === people ? v : t)}</option>`).join('')}</select></label>`; };
    const people = names.map((n) => [n, n]), langs = Object.entries(LANG);
    const msg = (p, n, i, who) => `<li class="mg"><div class="hd"><div class="two">${who ? sel(`${p}/${i}/by`, people, '누가') : ''}${sel(`${p}/${i}/lang`, langs, '어느 나라 말')}</div>${ops(p, i, n)}</div>${inp('말', `${p}/${i}/text`, { area: 1, lang: at(`${p}/${i}/lang`) })}${at(`${p}/${i}/lang`) === 'ko' && !at(`${p}/${i}/ko`) ? '' : inp('괄호 뜻', `${p}/${i}/ko`, { area: 1 })}</li>`;
    return `${plain('Messages', '앨범을 사면 뜨는 댓글')}${byRow(R.D.shop, (p) => { const t = R.D.talk[p.id], k = `D/talk/${p.id}`; if (!t) return ''; return `<details class="al" data-al="${p.id}"${open.has(p.id) ? ' open' : ''}><summary><img src="${esc(p.image)}" alt="" width="56" height="56"><h2>${esc(R.D.test.ends[p.id].name)}</h2><i class="x" aria-hidden="true"></i></summary>
      <h3>주인의 말 (하나만 아무거나 나와요)</h3><div class="two">${sel(k + '/by', people, '주인')}</div><ol class="rows">${byRow(t.say, (x, i) => msg(k + '/say', t.say.length, i))}</ol>${t.say.length ? '' : more(k + '/say', '말 더하기')}
      <h3>다른 사람들의 악플 (차례로 다 나와요)</h3><ol class="rows">${byRow(t.hate, (x, i) => msg(k + '/hate', t.hate.length, i, true))}</ol>${t.hate.length ? '' : more(k + '/hate', '악플 더하기')}</details>`; })}`;
  },
  test() {
    const T = R.D.test.nodes, no = (id) => (/^q\d+$/.test(id) ? `Q${id.slice(1)}` : id === 'start' ? 'Q0' : T[id]?.kind === 'loop' ? 'LOOP' : T[id] ? '!' : esc(R.D.test.ends[id]?.name || id));
    return `${head('test')}<p class="hint">순서도 칸이 작아서, 지금 글과 비슷한 길이로 적어야 칸 안에 들어가요. 질문이 이어지는 순서는 여기서 못 바꿔요.</p><ol class="qs">${Object.entries(T).map(([id, n]) => { const p = `D/test/nodes/${id}`; return `<li><b>${no(id)}</b><div><div class="two q">${inp('질문', p + '/text')}${inp('괄호 뜻', p + '/ko')}</div>${(n.go || []).map((g, i) => `<div class="two a">${inp(`답 ${i + 1} → ${no(g.to)}`, `${p}/go/${i}/text`)}${inp('괄호 뜻', `${p}/go/${i}/ko`)}</div>`).join('')}</div></li>`; }).join('')}</ol>${menu('test')}`;
  },
  banner() {
    const B = R.D.banner, pic = (b) => { const s = pend[b.image]?.url || b.preview || b.image; return s ? `<img src="${esc(s)}" alt="" loading="lazy">` : ''; };
    const row = (L, l, mine) => byRow(l, (b, i) => `<li class="bn"><div class="th">${pic(b)}</div><div class="bf">${inp('이름', `${L}/${i}/name`)}${mine ? inp('괄호 이름', `${L}/${i}/ko`) : ''}${inp('주소', `${L}/${i}/url`, { ph: 'https://', mode: 'url' })}<div class="up">${inp('그림', `${L}/${i}/image`, { ph: 'https:// 또는 파일' })}<button type="button" class="btn line" data-up="${L}/${i}">파일</button></div></div>${ops(L, i, l.length, ['up', 'down', 'drop'])}</li>`);
    return `${head('banner')}<h2 class="h2">내 홈</h2><ol class="rows">${row('D/banner/mine', B.mine, true)}</ol>${more('D/banner/mine', '내 홈 더하기')}<h2 class="h2">이웃 홈 ${B.neighbours.list.length}곳</h2><p class="hint">여기에 올리거나 빼면 칠복, 양지, 쌍린, 디어 홈에도 저절로 똑같이 돼요.</p><ol class="rows">${row('D/banner/neighbours/list', B.neighbours.list)}</ol>${more('D/banner/neighbours/list', '이웃 더하기')}
      <section class="sub"><h2>이웃 칸 이름</h2><div class="two">${inp('영어', 'D/banner/neighbours/label')}${inp('괄호 뜻', 'D/banner/neighbours/ko')}</div></section>${menu('banner')}`;
  },
  music() {
    const l = R.D.bgm.tracks;
    return `${plain('Music', '노래')}<ol class="rows">${byRow(l, (x, i) => `<li>${inp('제목', `D/bgm/tracks/${i}/title`)}${inp('유튜브 주소', `D/bgm/tracks/${i}/youtube`, { c: 'yt', ph: 'https://youtu.be/', mode: 'url' })}${ops('D/bgm/tracks', i, l.length)}</li>`)}</ol>${more('D/bgm/tracks', '노래 더하기')}<section class="sub"><div class="two">${inp('소리 크기 (0에서 100)', 'D/bgm/volume', { type: 'number', c: 'vol' })}</div></section>`;
  },
};
// 새 줄: 목록마다 빈 모양이 다르다
const blank = (l) => (/info$|pairs\/text$/.test(l) ? '' : /pairs\/list$/.test(l) ? '**새 장르** • ' : /tracks$/.test(l) ? (l.startsWith('D/bgm') ? { title: '', youtube: '' } : { title: '', artist: '' }) : /say$/.test(l) ? { lang: 'ko', text: '', ko: '' } : /hate$/.test(l) ? { by: R.D.shop[0].polaroids[0].name, lang: 'ko', text: '', ko: '' }
  : /chars$/.test(l) ? { name: '', ko: '', looks: '', outfit: '' } : /^S\/list$/.test(l) ? { group: '', chars: [{ name: '', ko: '', looks: '', outfit: '' }] } : /mine$/.test(l) ? { name: '', ko: '', url: '', image: '', size: '200×40' } : { name: '', url: '', image: '' });

function draw() {
  $('#tabs').innerHTML = Object.entries(TABS).map(([k, t]) => `<button type="button" data-tab="${k}"${k === tab ? ' aria-current="page"' : ''}>${t}</button>`).join('');
  const y = scrollY; cur.el = cur.sel = null;
  app.innerHTML = `<div class="page wp t-${tab}">${VIEW[tab]()}</div>`;
  $$('[data-at]', app).forEach((el) => { const v = val(el); if (el.matches('.rich')) { show(el, v); el.classList.toggle('empty', !v); } else if (!el.matches('select')) el.value = v; });
  $$('textarea', app).forEach(grow); scrollTo(0, y);
}
function bar() {
  const d = [...new Set([...dirty().map((k) => PARTS[k][0]), ...(pDirty() ? ['프롬프트'] : [])])];
  $('#save').hidden = !d.length; $('#what').textContent = d.length ? `저장 안 함: ${d.join(', ')}` : '';
  const l = $('#link'); l.textContent = repo ? '연결됨' : '깃허브 연결';
}
const focusAt = (p) => { const el = $$('[data-at]', app).find((e) => e.dataset.at === p || e.dataset.at.startsWith(p + '/')); if (!el) return; el.focus(); if (el.matches('input')) el.select(); el.scrollIntoView({ block: 'center' }); };

function op(k, l, i) {
  const a = at(l); let to = i;
  if (k === 'up' || k === 'down') { to = i + (k === 'up' ? -1 : 1); if (to < 0 || to >= a.length) return; [a[i], a[to]] = [a[to], a[i]]; }
  else if (k === 'drop') a.splice(i, 1);
  else { to = i < 0 ? a.length : i + 1; if (i < 0 && l === 'D/pairs/list' && /^\*\*ETC\*\*/i.test(a.at(-1) || '')) to--; a.splice(to, 0, blank(l)); } // 새 장르는 맨 끝 ETC 위에
  draw(); note(true);
  if (k === 'add') focusAt(`${l}/${to}`); else if (k !== 'drop') { const b = $$(`[data-l="${l}"][data-op="${k}"]`).find((x) => +x.dataset.i === to); (b?.disabled ? $$(`[data-l="${l}"]:not(:disabled)`).find((x) => +x.dataset.i === to) : b)?.focus(); }
}
function kind(i, k) { const s = bare(R.D.info[i]); R.D.info[i] = k === 'h1' ? `# ${s}` : k === 'h2' ? `## ${s}` : k === 'hr' ? '---' : s; draw(); note(true); }

/* ── 그림 고르기(배너): 움직이는 그림이 많아서 줄이지 않고 그대로 올린다 ── */
function pick(p) {
  const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
  f.onchange = () => take(p, f.files[0]); f.click();
}
async function take(p, f) {
  if (!f) return;
  const ext = { 'image/gif': 'gif', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/avif': 'avif' }[f.type];
  if (!ext) { toast('gif, png, jpg, webp 그림만 올릴 수 있어요.', true); return; }
  if (f.size > 10e6) { toast('10MB보다 큰 그림은 올릴 수 없어요.', true); return; }
  const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
  const path = `media/banner/${Date.now().toString(36)}.${ext}`, b = at(p);
  pend[path] = { b64: url.split(',')[1], url }; b.image = path; delete b.preview; draw(); note(true); toast('그림을 골랐어요. 저장해야 올라가요.');
}

/* ── 저장 ── */
const site = (u) => { const s = String(u || '').trim(); return !s || /^(https?:)?\/\//i.test(s) ? s : `https://${s}`; };
function tidy() { // 빈 줄을 걷어 내고, 못 올릴 것이 있으면 어디가 문제인지 돌려준다
  const D = R.D;
  D.info = D.info.filter((s) => s.trim() && !/^#{1,2}\s*$/.test(s)).map((s) => s.trimEnd());
  D.pairs.text = D.pairs.text.filter((s) => s.trim()).map((s) => s.trim());
  D.pairs.list = D.pairs.list.filter((s) => { const r = pairRow(s); return r.n.trim() || (r.g && r.g !== '새 장르'); }).map((s) => s.trimEnd());
  for (const k of ['mine']) D.banner[k] = D.banner[k].filter((b) => b.name?.trim() || b.url?.trim() || b.image?.trim());
  D.banner.neighbours.list = D.banner.neighbours.list.filter((b) => b.name?.trim() || b.url?.trim() || b.image?.trim());
  for (const b of [...D.banner.mine, ...D.banner.neighbours.list]) { b.url = site(b.url); b.image = String(b.image || '').trim(); }
  for (const e of Object.values(D.test.ends)) e.url = site(e.url);
  D.bgm.tracks = D.bgm.tracks.filter((t) => t.title.trim() || t.youtube.trim());
  for (const t of Object.values(D.talk)) { t.say = t.say.filter((m) => m.text.trim()); t.hate = t.hate.filter((m) => m.text.trim()); }
  for (const p of D.shop) p.tracks = p.tracks.filter((t) => t.title.trim());
  if (R.S) { for (const g of R.S.list) { g.chars = g.chars.filter((c) => c.name.trim() || c.looks?.trim() || c.outfit?.trim()); for (const c of g.chars) if ('note' in c && !c.note.trim()) delete c.note; } R.S.list = R.S.list.filter((g) => g.chars.length); }
  const t = D.bgm.tracks.findIndex((x) => !/^[\w-]{11}$/.test(x.youtube)); if (t >= 0) return ['music', `D/bgm/tracks/${t}`, `‘${D.bgm.tracks[t].title || '이름 없는 노래'}’의 유튜브 주소를 확인해 주세요.`];
  for (const [id, n] of Object.entries(D.test.nodes)) if (!n.text.trim() || (n.go || []).some((g) => !g.text.trim())) return ['test', `D/test/nodes/${id}`, '테스트에 빈 질문이나 빈 답이 있어요.'];
  for (const [id, e] of Object.entries(D.test.ends)) if (!e.name.trim()) { open.add(id); return ['album', `D/test/ends/${id}`, '앨범 이름이 비어 있어요.']; }
  for (const s of D.sections) if (!s.text.trim()) return [{ info: 'info', pairs: 'pairs', prompt: 'prompt', test: 'test', banner: 'banner' }[s.id] || 'info', '', '메뉴 이름이 비어 있어요.'];
  return null;
}
async function save() {
  if (busy) return; snap();
  const bad = tidy(); if (bad) { tab = bad[0]; draw(); bar(); if (bad[1]) focusAt(bad[1]); toast(bad[2], true); return; }
  const parts = dirty(), P = pDirty();
  if (!parts.length && !P) { draw(); bar(); toast('바뀐 것이 없어요.'); return; }
  if (!repo) { draw(); bar(); after = save; connect(); return; }
  busy = true; document.body.classList.add('busy'); $('#what').textContent = '올리는 중이에요…';
  try {
    const now = JSON.parse(await repo.read(HUB)), raw = P ? await repo.read(LOCKED) : '';
    const other = [...parts.filter((k) => J(get(now, k)) !== J(get(base, k)) && J(get(now, k)) !== J(get(R.D, k))).map((k) => PARTS[k][0]), ...(P && raw.trim() !== lock.raw.trim() ? ['프롬프트'] : [])];
    if (other.length && !confirm(`이 화면을 연 다음에 다른 곳에서 ‘${[...new Set(other)].join(', ')}’이 바뀌었어요.\n지금 화면의 글로 덮을까요? 취소하면 아무것도 올리지 않아요.`)) return;
    const files = []; for (const k of parts) set(now, k, get(R.D, k));
    if (parts.length) files.push({ path: HUB, text: J(now, null, 2) + '\n' });
    const used = J(now), list = Object.keys(pend).filter((p) => used.includes(p)); list.forEach((p) => files.push({ path: p, base64: pend[p].b64 }));
    let sealed = ''; if (P) { sealed = J(await lockUp(R.S.list, lock.pw)) + '\n'; files.push({ path: LOCKED, text: sealed }); }
    const names = [...new Set([...parts.map((k) => PARTS[k][0]), ...(P ? ['프롬프트'] : [])])].join(', ');
    await repo.commit(files, `편집 페이지에서 고침: ${names}`);
    base = copy(now); for (const k of Object.keys(PARTS)) if (!parts.includes(k)) set(R.D, k, get(now, k));
    if (P) lock = { ...lock, raw: sealed, was: J(R.S.list) };
    clearTimeout(kt); local.del(DRAFT); hist.l = []; hist.i = -1; snap(); draw(); toast('저장했어요. 1~2분 뒤에 홈에 보여요.');
  } catch (e) { toast(e.message, true); } finally { busy = false; document.body.classList.remove('busy'); bar(); }
}
function throwAway() {
  if (!confirm('저장 안 한 것을 모두 버리고 지금 홈에 있는 글로 돌아갈까요?')) return;
  R.D = copy(base); if (R.S) R.S.list = JSON.parse(lock.was); clearTimeout(kt); local.del(DRAFT); draw(); snap(); bar();
}

/* ── 깃허브 연결 ── */
function connect() {
  dlg.innerHTML = `<form method="dialog"><h2 id="c-h">깃허브 연결</h2><p>${HOME.owner}/${HOME.repo} 저장소에 글을 올릴 수 있는 토큰이 있어야 저장돼요. 토큰은 깃허브로만 보내요.</p>
    <label class="f"><span>토큰</span><input name="token" type="password" required autocomplete="off" placeholder="github_pat_"></label>
    <p class="hint"><a class="ln" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">토큰 만들기</a> Repository access는 Only select repositories에서 ${HOME.repo}만, Repository permissions는 Contents를 Read and write로 골라요.</p>
    <label class="ck"><input type="checkbox" name="keep"> 이 브라우저에 계속 기억하기 (내 기기에서만)</label><p class="err" role="alert"></p>
    <div class="cb"><button type="submit" class="btn">연결하기</button><button type="button" class="btn line" data-do="close">닫기</button>${repo ? '<button type="button" class="ln" data-do="unlink">연결 끊기</button>' : ''}</div></form>`;
  dlg.showModal();
}
dlg.addEventListener('close', () => { after = null; dlg.innerHTML = ''; });
dlg.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, b = $('.btn', f), err = $('.err', f), token = f.token.value.trim(); if (!token) return;
  b.disabled = true; b.textContent = '확인하는 중'; err.textContent = '';
  try {
    const r = new Repo({ ...HOME, token }), now = JSON.parse(await r.read(HUB)); repo = r; rebase(now);
    local.del(LINK); sess.del(LINK); (f.keep.checked ? local : sess).set(LINK, token);
    const next = after; dlg.close(); draw(); bar(); if (next) next(); else toast('연결했어요. 이제 저장할 수 있어요.');
  } catch (x) { err.textContent = x.message; b.disabled = false; b.textContent = '연결하기'; }
});
// 저장소의 최신 글로 바꾸되, 고치던 묶음은 그대로 둔다
function rebase(now) { const d = dirty(); for (const k of Object.keys(PARTS)) if (!d.includes(k)) { set(R.D, k, get(now, k)); set(base, k, get(now, k)); } hist.l = []; hist.i = -1; snap(); }

/* ── 프롬프트 열기 ── */
async function openLock(pw) {
  const raw = repo ? await repo.read(LOCKED) : await fetch(LOCKED, { cache: 'no-cache' }).then((r) => r.text());
  const list = await unlock(JSON.parse(raw), pw); lock = { pw, raw, was: J(list) }; R.S = { list }; hist.l = []; hist.i = -1; snap(); sessionStorage.setItem(PW, pw);
}

/* ── 듣기 ── */
document.addEventListener('pointerdown', (e) => { if (e.target.closest('[data-style]')) e.preventDefault(); });
document.addEventListener('mousedown', (e) => { if (e.target.closest('[data-style]')) e.preventDefault(); }); // 단추를 눌러도 고른 글자가 안 풀리게
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset;
  if (b.id === 'link') connect();
  else if (d.tab) { if (d.tab === tab) return; tab = d.tab; scrollTo(0, 0); draw(); if (tab === 'prompt' && !R.S) { const pw = sessionStorage.getItem(PW); if (pw) openLock(pw).then(() => { if (tab === 'prompt') draw(); }, () => sessionStorage.removeItem(PW)); } }
  else if (d.style) style(d.style);
  else if (d.op) op(d.op, d.l, +d.i);
  else if (d.up) pick(d.up);
  else if (d.do === 'save') save(); else if (d.do === 'undo') undo(); else if (d.do === 'throw') throwAway();
  else if (d.do === 'close') dlg.close();
  else if (d.do === 'unlink') { local.del(LINK); sess.del(LINK); repo = null; dlg.close(); bar(); toast('연결을 끊고 이 브라우저에서 토큰을 지웠어요.'); }
});
document.addEventListener('input', (e) => { if (e.target.dataset?.at) wrote(e.target); });
document.addEventListener('change', (e) => { const t = e.target; if (t.dataset.kind) kind(+t.dataset.kind, t.value); else if (t.matches('select[data-at]')) { draw(); note(true); } else if (t.matches('[data-up] ~ *, .up input')) draw(); });
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'unlock') return; e.preventDefault();
  const i = $('#pw'), m = $('.lock-msg'), b = $('button', e.target), pw = i.value.trim(); if (!pw) { m.textContent = '비밀번호를 넣어 주세요.'; i.focus(); return; }
  b.disabled = true; m.textContent = '여는 중이에요…';
  try { await openLock(pw); draw(); } catch (x) { m.textContent = x.status ? x.message : '비밀번호가 달라요.'; b.disabled = false; i.select(); }
});
document.addEventListener('beforeinput', (e) => {
  const el = e.target.closest?.('.rich'); if (!el) return;
  if (/^insert(Paragraph|LineBreak)$/.test(e.inputType)) { e.preventDefault(); if (!('one' in el.dataset)) type(el, '\n'); }
  else if (e.inputType === 'insertText' && /^\s/.test(e.data || '') && el.dataset.c === 'n') { // 형광펜 친 이름 바로 뒤에서 띄어 쓰면 다음 이름까지 번지지 않게
    const [a, b] = selOf(el) || [0, 1]; if (a !== b) return;
    const [l, , r] = slice(runsOf(el), a, a), x = l.at(-1); if (x && MARKS.some(([k]) => x[k] && !r[0]?.[k])) { e.preventDefault(); type(el, e.data, { t: '' }); }
  } else if (/^format/.test(e.inputType)) { e.preventDefault(); if (e.inputType === 'formatBold') style('b'); }
});
document.addEventListener('paste', (e) => { const el = e.target.closest?.('.rich'); if (!el) return; e.preventDefault(); const t = e.clipboardData.getData('text/plain').replace(/\r/g, ''); if (t) type(el, 'one' in el.dataset ? t.replace(/\s*\n\s*/g, ' ') : t); });
document.addEventListener('drop', (e) => { if (e.target.closest?.('.rich')) e.preventDefault(); });
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || dlg.open) return; const k = e.key.toLowerCase();
  if (k === 's') { e.preventDefault(); save(); } else if ((k === 'z' || k === 'y') && !e.isComposing) { e.preventDefault(); undo(k === 'y' || e.shiftKey ? 1 : -1); }
});
document.addEventListener('toggle', (e) => { const id = e.target.dataset?.al; if (!id) return; if (e.target.open) { open.add(id); $$('textarea', e.target).forEach(grow); } else open.delete(id); }, true);
phone.addEventListener('change', () => $$('textarea', app).forEach(grow)); document.fonts?.ready.then(() => $$('textarea', app).forEach(grow));
addEventListener('beforeunload', (e) => { if (busy || Object.keys(pend).length || pDirty()) e.preventDefault(); });

/* ── 시작 ── */
try {
  const token = sess.get(LINK) || local.get(LINK); let now = null;
  if (token) { repo = new Repo({ ...HOME, token }); try { now = JSON.parse(await repo.read(HUB)); } catch (e) { repo = null; toast(e.message, true); } }
  now ||= await fetch(HUB, { cache: 'no-cache' }).then((r) => r.json());
  base = copy(now); R.D = copy(now); resume(); draw(); snap(); bar();
} catch { app.innerHTML = '<div class="page wp"><h1 class="head">열지 못했어요</h1><p>새로고침해 주세요.</p></div>'; }
