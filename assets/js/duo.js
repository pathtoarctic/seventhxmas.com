// 2인조 꾸미기(#/duo): 동물 두 마리의 귀·털·눈·점과 흉터·장식·옷·악기를 골라 꾸민다. 양지 앨범의 스티커를 누르면 온다.
// 이름을 적으면 그 이름의 모습이 나오고(같은 이름이면 늘 같은 모습), 한 번이라도 손대면 그때부터는 이름만 바뀐다.
// 동물은 pals.js, 그리기는 mesh.js. 꾸민 것은 이 브라우저에만 기억한다.
import { INK, PICK, START, bones, build, darkAt, lockOf, moleOf } from './pals.js?v=3';
import { Painter } from './mesh.js';
import { hand, pack, unpack } from './save.js';
import { esc } from './text.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)'), BOX = 'hub-duo', ko = (s) => `<small lang="ko">(${s})</small>`;
/* 칸: [열쇠, 영어, 한국어, 미리보기 눈높이, 미리보기에서 벗길 것, 색 줄들] */
const HEAD = { x: 0, y: 1.72, h: 2.75, tilt: 0.05 }, FACE = { x: 0, y: 1.34, h: 1.66, tilt: 0.03 }, BODY = { x: 0, y: 0.56, h: 1.5, tilt: 0.07 }, ALL = { x: 0, y: 1.36, h: 3.2, tilt: 0.07 }, LOW = { x: 0, y: 0.72, h: 2.35, tilt: 0.09 };
const TABS = [
  ['ears', 'Ears', '귀', HEAD, { hat: 'none', tool: 'none' }, []],
  ['pat', 'Fur', '털', ALL, { hat: 'none', tool: 'none', wear: 'none', neck: 'none' }, [['fur', 'Fur', '털', 'fur'], ['fur2', 'Pattern', '무늬', 'fur']]],
  ['eyes', 'Eyes', '눈', FACE, { glass: 'none', lip: 'none', hat: 'none', tool: 'none' }, [['eye', 'Eyes', '눈', 'eye'], ['eye2', 'Right eye', '오른눈', 'eye']]],
  ['brow', 'Brows', '눈썹', FACE, { glass: 'none', lip: 'none', hat: 'none', tool: 'none' }, []],
  ['mouth', 'Mouth', '입', { ...FACE, y: 1.12, h: 1.05 }, { glass: 'none', lip: 'none', hat: 'none', tool: 'none' }, []],
  ['marks', 'Marks', '점 · 흉터', { ...FACE, y: 1.27, h: 1.86 }, { glass: 'none', lip: 'none', hat: 'none', tool: 'none' }, [['mole', 'Mole colour', '점 색', 'mole']]],
  ['glass', 'Facewear', '얼굴 장식', { ...FACE, y: 1.4, h: 1.9 }, { hat: 'none', tool: 'none' }, [['glassC', 'Colour', '색', 'dye'], ['lens2', 'Two-tone', '렌즈 아래쪽 색', 'dye'], ['rim', 'Frame', '테두리 색', 'rim'], ['lipC', 'Colour', '색', 'dye'], ['lockC', 'Streak', '브릿지 색', 'dye']]],
  ['hat', 'Headwear', '머리 장식', HEAD, { tool: 'none' }, [['hatC', 'Colour', '색', 'dye']]],
  ['neck', 'Neck', '목', BODY, { tool: 'none' }, [['neckC', 'Colour', '색', 'dye']]],
  ['wear', 'Clothes', '옷', BODY, { neck: 'none', tool: 'none' }, [['cloth', 'Colour', '색', 'dye']]],
  ['tool', 'Instrument', '악기', LOW, { neck: 'none' }, [['tone', 'Colour', '색', 'dye']]],
];
const cells = (k) => (k === 'glass' ? [...PICK.glass, ...PICK.lip.slice(1), ...PICK.lock.slice(1)] : PICK[k]), slot = (k, v) => (k !== 'glass' || v === 'none' ? k : ['lip', 'lock'].find((q) => PICK[q].some((o) => o[0] === v)) || k), nameFor = (k, v) => cells(k).find((o) => o[0] === v); // 얼굴 장식 칸에는 눈에 쓰는 것, 입에 하는 것, 브릿지가 같이 있다

/* ── 이름 → 모습: 아무 이름이나 넣어도 색이 어울리게, 미리 짝지어 둔 색 안에서 고른다 ── */
const dice = (s) => { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const COAT = [['#f1edef', '#37343a'], ['#f1edef', '#b9b5ba'], ['#f1edef', '#dc9a62'], ['#37343a', '#f1edef'], ['#77737b', '#f1edef'], ['#b9b5ba', '#77737b'], ['#e9dcc6', '#8d6a50'], ['#cfb48f', '#f1edef'], ['#8d6a50', '#e9dcc6'], ['#dc9a62', '#f1edef'], ['#a8503f', '#f1edef'], ['#eac3cb', '#f1edef'], ['#c0b1d6', '#f1edef'], ['#aec3de', '#f1edef'], ['#b6d0bb', '#f1edef']];
const SET = [['#1f1d21', '#d9203b'], ['#2b4a84', '#e5c33f'], ['#e88fa7', '#f4f1ee'], ['#55603a', '#e0762f'], ['#8db4dc', '#f4f1ee'], ['#7c5bb0', '#e5c33f'], ['#7a5238', '#2f8f57'], ['#f4f1ee', '#2b4a84'], ['#8f2433', '#f4f1ee'], ['#8f8d93', '#d9203b'], ['#2f8f57', '#d9203b'], ['#1f1d21', '#8db4dc'], ['#f4f1ee', '#e88fa7']];
// 나중에 넣은 동물: 이름마다 정해진 모습이 흔들리지 않게, 먼저 있던 동물로 다 뽑은 뒤 주사위를 따로 굴려 열에 하나쯤만 바꾼다
const LATE = { monkey: [['#8d6a50', '#e9dcc6'], ['#8d6a50', '#e9dcc6'], ['#cfb48f', '#f1edef'], ['#37343a', '#e9dcc6'], ['#dc9a62', '#f1edef'], ['#f1edef', '#37343a']], bird: [['#aec3de', '#f1edef'], ['#f0d98a', '#f1edef'], ['#f1edef', '#b9b5ba'], ['#37343a', '#f1edef', 'mask'], ['#77737b', '#f1edef', 'mask'], ['#a8503f', '#f1edef', 'tux'], ['#b6d0bb', '#f1edef'], ['#eac3cb', '#f1edef']] };
function late(L, seed, not) { const q = dice(`${seed} late`), of = (a) => a[Math.floor(q() * a.length)]; for (let i = 0; i < 4; i++) q(); if (q() >= 0.1) return L; const ears = of(Object.keys(LATE).filter((e) => e !== not.ears)), [fur, fur2, pat = 'solid'] = of(LATE[ears]); Object.assign(L, { ears, fur, fur2, pat }); if (ears === 'bird') L.mouth = 'beak'; if (L.eye === INK.eye[0] && darkAt(L, 1)) L.eye = of(INK.eye.slice(3)); return L; }
function roll(seed, not = {}) {
  const r = dice(seed), of = (a) => a[Math.floor(r() * a.length)], ids = (k) => PICK[k].map((o) => o[0]), some = (k, p) => (r() < p ? of(ids(k).slice(1)) : 'none'); for (let i = 0; i < 4; i++) r();
  const coat = of(COAT), [cloth, pop] = of(SET), ears = of(ids('ears').filter((e) => e !== not.ears && !LATE[e])), [fur, fur2] = ears === 'croc' ? of([['#7d9f68', '#37343a'], ['#7d9f68', '#37343a'], ['#b6d0bb', '#77737b'], coat]) : ears === 'lobo' ? of([['#77737b', '#f1edef'], ['#b9b5ba', '#f1edef'], ['#37343a', '#b9b5ba'], coat]) : coat, L = { ears, fur, fur2 };
  L.pat = { shiba: 'shiba', tiger: 'tabby', wolf: of(['mask', 'solid']), lobo: of(['solid', 'mask', 'tux']), croc: 'solid', fox: of(['tux', 'solid']), dragon: 'solid', deer: of(['spot', 'solid']), sheep: 'solid', bun: of(['solid', 'patch', 'split']), lop: of(['solid', 'patch', 'tux']), bear: of(['solid', 'panda', 'solid']) }[ears] || of(ids('pat')); if (L.pat === 'tabby' && !darkAt(L, -1)) L.fur2 = r() < 0.7 ? '#37343a' : '#8d6a50';
  L.eyes = of(['round', 'round', 'round', 'tall', 'dot', 'sleepy', 'sleepy', 'droop', 'sharp', 'big', 'hollow', 'happy', 'flat', 'wink']); L.eye = r() < 0.55 ? INK.eye[0] : of(INK.eye.slice(1)); L.eye2 = r() < 0.07 ? of(INK.eye.slice(1)) : '';
  if (L.eye === INK.eye[0] && (darkAt(L, -1) || darkAt(L, 1))) L.eye = of(INK.eye.slice(3)); // 검은 털에 검은 눈은 안 보이니 이름으로 나올 때는 색 있는 눈으로
  L.brow = some('brow', 0.25); L.mouth = of(['cat', 'cat', 'cat', 'fang', 'tiny', 'line', 'smile', 'frown', 'smirk', 'open', 'blep', 'wavy', 'siot', 'siot']);
  const n = [1, 1, 2, 2, 2, 3][Math.floor(r() * 6)], deck = ['hat', 'hat', 'glass', 'neck', 'mark', 'mark'].map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), on = new Set(deck.slice(0, n)); // 장식은 한 번에 두 군데쯤만
  L.marks = r() < 0.4 ? ['blush'] : []; if (on.has('mark')) { const spots = [['moleL', 'moleL', 'tear', 'eyeL', 'burnL'], ['moleR', 'moleR', 'eyeR', 'cheek', 'aid', 'star', 'burnR'], ['moleM', 'freck', 'bags', 'nose', 'aidN'], ['cross', 'stitch']].map((a) => [r(), of(a)]).sort((a, b) => a[0] - b[0]); L.marks.push(...spots.slice(0, [1, 1, 1, 2, 2, 3][Math.floor(r() * 6)]).map((x) => x[1])); L.marks = L.marks.slice(0, MOST); } // 자리가 겹치지 않게 한 자리에 하나씩
  L.glass = on.has('glass') ? of(['wire', 'wire', 'half', 'thick', 'thick', 'shade', 'shade', 'tint', 'patch', 'spin', 'sleep', 'heart', 'star', 'mono']) : 'none'; L.glassC = L.glass === 'tint' ? of(['#e0762f', '#8db4dc', '#e88fa7', '#e5c33f', '#7c5bb0', '#d9203b']) : OWN[L.glass] || of(['#1f1d21', '#8f8d93', pop]); L.hat = on.has('hat') ? of(ids('hat').slice(1)) : 'none'; L.hatC = OWN[L.hat] || pop; L.neck = on.has('neck') ? of(ids('neck').slice(1)) : 'none'; L.neckC = OWN[L.neck] || pop;
  L.wear = of(ids('wear').slice(1)); L.cloth = OWN[L.wear] || cloth; L.tool = of(ids('tool').slice(1).filter((t) => t !== not.tool)); L.tone = OWN[L.tool] || (r() < 0.6 ? pop : of(INK.dye));
  L.mole = ''; L.lip = 'none'; L.lipC = OWN.candy; L.lock = r() < (ears === 'wolf' ? 0.4 : 0.15) ? 'lock' : 'none'; L.lockC = r() < 0.6 ? '' : pop; if (r() < 0.25) L.marks = L.marks.map((m) => m.replace(/^mole/, 'two')); L.rim = of([INK.rim[2], INK.rim[2], INK.rim[0], '#e5c33f', pop === L.glassC ? INK.rim[1] : pop]); L.lens2 = SHADES.includes(L.glass) && r() < 0.4 ? of([cloth, '#e88fa7', '#e5c33f', '#8db4dc'].filter((c) => c !== L.glassC)) : ''; return late(L, seed, not); // 점은 넷 중 하나쯤 나란히 두 개
}
// 제 색이 있는 것들: 처음 고를 때는 이 색으로 나오고, 그다음에는 마음대로 바꿀 수 있다
const OWN = { shade: '#1f1d21', tint: '#e0762f', clover: '#2f8f57', halo: '#e5c33f', crown: '#e5c33f', santa: '#d9203b', chain: '#8f8d93', wrap: '#f4f1ee', acoustic: '#7a5238', violin: '#7a5238', sax: '#e5c33f', candy: '#d9203b', mask: '#f4f1ee', rose: '#d9203b', gum: '#e88fa7', nose: '#d9203b', heart: '#d9203b', star: '#e5c33f', mono: '#e5c33f', tophat: '#1f1d21', witch: '#1f1d21', cap2: '#f4f1ee', sprout: '#2f8f57', wreath: '#e88fa7', maid: '#f4f1ee', spike: '#1f1d21', pearl: '#f4f1ee', cross: '#8f8d93', ruff: '#f4f1ee', lab: '#f4f1ee', priest: '#1f1d21', suit: '#1f1d21', goth: '#1f1d21', nurse: '#f4f1ee', rain: '#e5c33f', claus: '#d9203b', camo: '#55603a' }, DYE = { glass: 'glassC', wear: 'cloth', lip: 'lipC', hat: 'hatC', neck: 'neckC', tool: 'tone' };
const put = (L, k, v) => { const key = slot(k, v), bill = key === 'ears' && v !== L.ears && (v === 'bird' ? { mouth: 'beak', was: L.mouth } : L.ears === 'bird' && L.mouth === 'beak' ? { mouth: L.was || 'cat' } : null); /* 새를 고르면 부리가 따라오고, 다른 동물로 바꾸면 전에 고른 입으로 돌아간다 */ return { ...L, [key]: v, ...bill, ...(k === 'glass' && v === 'none' ? { lip: 'none', lock: 'none' } : {}), ...(DYE[key] && L[key] !== v && OWN[v] ? { [DYE[key]]: OWN[v] } : {}) }; };
const NAMES = { glassC: (L) => ({ shade: ['Sunglasses', '선글라스 색'], tint: ['Lens', '렌즈 색'], heart: ['Lens', '렌즈 색'], star: ['Lens', '렌즈 색'], mono: ['Monocle', '안경 색'], patch: ['Eyepatch', '안대 색'], sleep: ['Sleep mask', '안대 색'] })[L.glass] || ['Glasses', '안경 색'], lipC: (L) => ({ mask: ['Face mask', '마스크 색'], rose: ['Rose', '장미 색'], gum: ['Bubble gum', '풍선껌 색'], nose: ['Nose', '코 색'] })[L.lip] || ['Lollipop', '사탕 색'] };
const SHADES = ['tint', 'heart', 'star']; // 렌즈에 색이 있어 투톤과 테두리 색을 고를 수 있는 것
const MOST = 3, MOLE = /^(mole|two)/, spot = (m) => m.replace(MOLE, 'mole'); // 점과 흉터는 세 개까지, 같은 자리의 한 점과 두 점은 서로 바뀐다
const plain = (s) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ''), OURS = [['santa', '산타', '이태양', '태양'], ['veronica', '베로니카', '하지윤', '지윤']];
export const fromName = (n, i, other) => { const k = plain(n), us = OURS.findIndex((o) => o.includes(k)); if (!k) return { ...START[i] }; if (us >= 0) return { ...START[us] }; return roll(`duo ${k}`, other ? { ears: other.ears, tool: other.tool } : {}); };

/* ── 기억 ── */
const sane = (L, i) => { const o = { ...START[i] }; for (const k of Object.keys(o)) { const v = L?.[k]; if (k === 'marks') o.marks = Array.isArray(v) ? v.filter((m) => nameFor('marks', m)).slice(-MOST) : o.marks; else if (PICK[k]) { if (nameFor(k, v)) o[k] = v; } else if (/^#[0-9a-f]{6}$/i.test(v) || (['eye2', 'mole', 'lockC', 'lens2'].includes(k) && v === '')) o[k] = v; } return o; };
const recall = () => { let m = {}; try { m = JSON.parse(localStorage.getItem(BOX)) || {}; } catch { /* 못 읽으면 처음으로 */ } return { name: [0, 1].map((i) => String(m.name?.[i] || '').slice(0, 16)), look: [0, 1].map((i) => (!m.mine?.[i] && (!plain(m.name?.[i] || '') || OURS.some((o) => o.includes(plain(m.name[i])))) ? fromName(m.name?.[i] || '', i) : sane(m.look?.[i], i))) /* 손대지 않은 시작 모습은 기억해 둔 것 말고 늘 지금의 START로 */, mine: [0, 1].map((i) => !!m.mine?.[i]), low: m.low ?? true /* 처음에는 저화질로 시작 */, bare: !!m.bare, plain: !!m.plain }; }; // low 저화질, bare 배경 투명, plain 아래 출처 빼기

export function mountDuo(main) {
  const sent = location.hash.split('/')[2]; if (sent) { const m = unpack(sent); history.replaceState(null, '', '#/duo'); if (m) try { localStorage.setItem(BOX, JSON.stringify(m)); } catch { /* 저장을 막아 둔 브라우저 */ } } // 앱 속 브라우저에서 크롬으로 넘어오면 꾸미던 그대로 잇는다
  const me = recall(); let who = 0, tab = 0, on = true;
  main.innerHTML = `<section class="du">
    <header class="tb-t"><h1 tabindex="-1">Two-piece band</h1></header>
    <div class="du-g">
      <div class="du-s${me.bare ? ' bare' : ''}"><canvas role="img" aria-label="악기를 든 동물 두 마리"></canvas><canvas class="du-l" aria-hidden="true"></canvas>
        <div class="du-a"><p><button type="button" data-do="shuffle">Shuffle ${ko('섞기')}</button><button type="button" data-do="reset">Reset ${ko('처음으로')}</button><button type="button" data-do="png">PNG ${ko('저장')}</button><button type="button" data-do="gif">GIF ${ko('저장')}</button></p>
          <p><button type="button" data-do="low" aria-pressed="${me.low}">Low-res ${ko('저화질')}</button><button type="button" data-do="bare" aria-pressed="${me.bare}">Cutout ${ko('배경 투명')}</button><button type="button" data-do="plain" aria-pressed="${me.plain}">No credit ${ko('출처 빼기')}</button></p></div>
        <form class="du-n" autocomplete="off">${[0, 1].map((i) => `<input name="n${i}" maxlength="16" placeholder="Name (이름)" aria-label="${i ? '오른쪽' : '왼쪽'} 동물 이름" value="${esc(me.name[i])}" spellcheck="false" enterkeyhint="done">`).join('')}</form></div>
      <div class="du-k" role="tablist" aria-label="꾸밀 곳">${TABS.map(([, en, k], i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${!i}">${en} ${ko(k)}</button>`).join('')}</div>
      <div class="du-p" role="tabpanel"><p class="du-h"></p><div class="du-o"></div><div class="du-c"></div></div>
    </div></section>`;
  const $ = (q) => main.querySelector(q), $$ = (q) => [...main.querySelectorAll(q)], stage = $('.du-s canvas'), opts = $('.du-o'), dyes = $('.du-c'), head = $('.du-h'), names = $$('.du-n input');
  const big = new Painter(stage); if (!big.gl) { $('.du-g').innerHTML = `<p class="du-x">This browser can’t draw 3D. ${ko('이 브라우저에서는 3D 그림을 그릴 수 없어요.')}</p>`; return { stop() {} }; }
  const pal = [0, 1].map((i) => ({ yaw: i ? -0.2 : 0.2, hop: 1, mesh: null, pose: null }));
  const keep = () => { if (ready) { ready = null; $('[data-do=gif]').innerHTML = GIFS; } try { localStorage.setItem(BOX, JSON.stringify(me)); } catch { /* 저장을 막아 둔 브라우저 */ } };
  const lowCv = $('.du-l'); let low = null; // 저화질로 볼 때만 쓰는 캔버스
  const dress = (i) => { const d = build(me.look[i]); pal[i].mesh = big.load(d, d.atlas, pal[i].mesh); if (me.low && low) pal[i].rough = low.load(d, d.atlas, pal[i].rough); pal[i].pose = d.pose; wake(); };

  /* ── 무대 ── */
  const ROUGH = 57.6, tall = (asp) => Math.max(3.75, 5.3 / asp); // 저화질에서 길이 1에 들어가는 픽셀 수(저장하는 그림과 같게), 화면에 담는 높이
  let raf = 0, last = 0; const fit = () => { const r = stage.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * q), h = Math.round(r.height * q); if (w && h && (stage.width !== w || stage.height !== h)) { stage.width = w; stage.height = h; }
    if (me.low && w && h) { const d = devicePixelRatio || 1, s = Math.max(2, Math.round((r.height * d) / (ROUGH * tall(r.width / r.height)))), lw = Math.floor((r.width * d) / s), lh = Math.floor((r.height * d) / s); if (lowCv.width !== lw || lowCv.height !== lh) { lowCv.width = lw; lowCv.height = lh; } lowCv.style.width = `${(lw * s) / d}px`; lowCv.style.height = `${(lh * s) / d}px`; lowCv.style.top = `${stage.offsetTop}px`; } wake(); }; // 저화질 픽셀 하나가 화면 픽셀 몇 개인지는 정수로 맞춘다
  const scene = (t, W, H, loop = 0, ms = null) => { const still = calm.matches && !loop, turn = loop || 4.6; const h = tall(W / H), list = pal.map((p, i) => { const k = ((t + i * 1.7) % turn) / turn, [mesh, pose] = ms ? ms[i] : [me.low && low ? p.rough : p.mesh, p.pose]; return { mesh, at: i ? 1.2 : -1.14, blink: !still && k > 0.965 ? 1 : 0, bones: bones(pose, { t: still ? 0 : t, play: !still, loop, hop: p.hop < 1 && !ms ? p.hop : 0, yaw: p.yaw, x: i ? 1.2 : -1.14, seed: i * 0.35 }) }; }); return [{ x: 0, y: 1.58 + Math.min(0.24, Math.max(0, (h - 3.9) * 0.16)), h, tilt: 0.085, bare: me.bare }, list]; };
  const draw = (now) => { raf = 0; if (!on) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; for (const p of pal) if (p.hop < 1) p.hop = Math.min(1, p.hop + dt / 0.42); if (pal[0].mesh && pal[1].mesh && stage.width > 1) { const r = me.low && low; (r ? low : big).draw(...scene(now / 1000, (r ? lowCv : stage).width, (r ? lowCv : stage).height)); } if (!calm.matches && seen) wake(); };
  let seen = true; const wake = () => { if (!raf && on) raf = requestAnimationFrame(draw); };
  const size = new ResizeObserver(fit); size.observe(stage); const eyeOn = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); eyeOn.observe(stage);

  const rough = (yes) => { me.low = yes; if (yes && !low) { low = new Painter(lowCv, false); if (!low.gl) { low = null; me.low = false; } } $('.du-s').classList.toggle('low', me.low); $('[data-do=low]').setAttribute('aria-pressed', me.low); if (me.low) { dress(0); dress(1); } fit(); };

  // 누르면 그 아이를 고르고, 끌면 돌아간다
  let grab = null; const side = (e) => { const r = stage.getBoundingClientRect(); return e.clientX - r.left > r.width / 2 ? 1 : 0; };
  stage.addEventListener('pointerdown', (e) => { grab = { i: side(e), x: e.clientX, x0: e.clientX, far: false }; stage.setPointerCapture?.(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (!grab) return; if (Math.abs(e.clientX - grab.x0) > 6) grab.far = true; if (grab.far) { pal[grab.i].yaw += (e.clientX - grab.x) * 0.012; wake(); } grab.x = e.clientX; });
  const drop = (e) => { if (grab && !grab.far && e.type === 'pointerup') { document.activeElement?.blur?.(); choose(grab.i, true); } grab = null; }; stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);
  const jump = (i) => { if (!calm.matches) pal[i].hop = 0; wake(); };
  function choose(i, hop) { if (hop) jump(i); if (i === who && opts.children.length) return; who = i; names.forEach((n, j) => n.classList.toggle('on', j === i)); panel(); }

  /* ── 고르는 칸: 미리보기는 지금 그 아이에게 입힌 모습 그대로 ── */
  const mini = document.createElement('canvas'); let small = null, job = 0;
  function previews() {
    const mark = ++job, [key, , , view, off] = TABS[tab], L = me.look[who], list = [...opts.children]; let n = 0; if (!list.length) return;
    const px = Math.round(Math.min(2, devicePixelRatio || 1) * (list[0].clientWidth || 110)); if (mini.width !== px || !small) { mini.width = mini.height = px; small ||= new Painter(mini); } if (!small.gl) return;
    const step = () => { if (!on || mark !== job) return; const t0 = performance.now(); do { const b = list[n++], v = b.dataset.v, d = build({ ...(key === 'marks' ? { ...L, marks: [v] } : put(key === 'glass' ? { ...L, glass: 'none', lip: 'none', lock: 'none' } : L, key, v)), ...off }, 0.5), m = small.load(d, d.atlas), c = b.firstElementChild; small.draw({ ...view, ...(slot(key, v) === 'lip' || (key === 'marks' && MOLE.test(v)) ? { y: 1.13, h: 1.42 } : {}) /* 점과 입에 하는 것은 작아서 가까이 */, bare: view === FACE || view === HEAD }, [{ mesh: m, bones: bones(d.pose, { yaw: key === 'ears' || key === 'hat' ? 0.18 : 0 }), at: 0 }]); c.width = c.height = px; c.getContext('2d').drawImage(mini, 0, 0); b.classList.add('ok'); small.free(m); } while (n < list.length && performance.now() - t0 < 9); if (n < list.length) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const has = (key, v) => (key === 'marks' ? me.look[who].marks.includes(v) : me.look[who][slot(key, v)] === v && (key !== 'glass' || v !== 'none' || (me.look[who].lip === 'none' && me.look[who].lock === 'none'))), label = (o) => `${o[1]} ${ko(o[2])}`;
  const title = (o) => { const [key] = TABS[tab], now = o ? [o] : cells(key).filter((x) => has(key, x[0])); head.innerHTML = `<span>${now.length ? now.map(label).join(', ') : `None ${ko('없음')}`}</span>${key === 'marks' ? `<i>${me.look[who].marks.length}/${MOST}</i>` : ''}`; };
  const marks = () => { const [key] = TABS[tab]; for (const b of opts.children) b.setAttribute('aria-pressed', has(key, b.dataset.v)); title(); paints(); };
  function paints() {
    const [key, , , , , rows] = TABS[tab], L = me.look[who], show = key === 'pat' || key === 'eyes' || (key === 'marks' ? L.marks.some((m) => MOLE.test(m)) : key === 'glass' ? L.glass !== 'none' || L.lip !== 'none' || L.lock !== 'none' : L[key] !== 'none');
    dyes.innerHTML = !show ? '' : rows.filter(([k]) => (k === 'rim' || k === 'lens2' ? SHADES.includes(L.glass) : k === 'glassC' ? L.glass !== 'none' : k === 'lockC' ? L.lock !== 'none' : k === 'lipC' ? !['none', 'cig', 'toast'].includes(L.lip) : true)).map((q) => (NAMES[q[0]] ? [q[0], ...NAMES[q[0]](L), q[3]] : q)).filter(([k]) => k !== 'fur2' || L.pat !== 'solid' || ['fox', 'lobo', 'wolf', 'shiba', 'tiger', 'dragon', 'croc', 'monkey'].includes(L.ears)).map(([k, en, kr, set]) => { const now = k === 'mole' ? moleOf(L) : k === 'lockC' ? lockOf(L) : L[k], all = k === 'eye2' || k === 'lens2' ? ['', ...INK[set]] : INK[set], own = now && !all.includes(now); return `<div class="du-r"><span>${en} ${ko(kr)}</span><div>${all.map((c) => `<button type="button" data-dye="${k}" data-c="${c}" aria-pressed="${c === now}" aria-label="${c ? `${kr} ${c}` : k === 'lens2' ? '한 가지 색' : '두 눈 같은 색'}"${c ? ` style="--c:${c}"` : ' class="du-eq"'}></button>`).join('')}<label class="own${own ? ' on' : ''}"${own ? ` style="--c:${now}"` : ''}><input type="color" data-own="${k}" value="${now || (k === 'lens2' ? L.glassC : L.eye)}" aria-label="${kr} 직접 고르기"></label></div></div>`; }).join('');
  }
  function panel() {
    const [key] = TABS[tab]; $('.du-p').dataset.k = key; $$('.du-k button').forEach((b, i) => b.setAttribute('aria-selected', i === tab));
    opts.innerHTML = cells(key).map((o) => `<button type="button" data-v="${o[0]}" aria-pressed="${has(key, o[0])}" aria-label="${o[2]}"><canvas></canvas></button>`).join(''); title(); paints(); previews();
  }
  const touch = (fn, redo) => { fn(me.look[who]); me.mine[who] = true; keep(); dress(who); if (redo) { clearTimeout(touch.t); touch.t = setTimeout(previews, 120); } };
  opts.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const [key] = TABS[tab], v = b.dataset.v; touch((L) => { if (key === 'marks') L.marks = L.marks.includes(v) ? L.marks.filter((m) => m !== v) : [...L.marks.filter((m) => spot(m) !== spot(v)), v].slice(-MOST); /* 네 개째를 누르면 가장 먼저 고른 것이 빠진다 */ else if (key === 'glass' && v !== 'none' && L[slot(key, v)] === v) L[slot(key, v)] = 'none'; /* 얼굴 장식은 다시 누르면 빠진다 */ else Object.assign(L, put(L, key, v)); }); marks(); });
  for (const t of ['pointerover', 'focusin']) opts.addEventListener(t, (e) => { const b = e.target.closest('button'); if (b && e.pointerType !== 'touch') title(nameFor(TABS[tab][0], b.dataset.v)); });
  opts.addEventListener('pointerleave', () => title()); opts.addEventListener('focusout', () => title());
  dyes.addEventListener('click', (e) => { const b = e.target.closest('[data-dye]'); if (!b) return; const { dye, c } = b.dataset; touch((L) => { L[dye] = c; }, true); paints(); dyes.querySelector(`[data-dye="${dye}"][data-c="${c}"]`)?.focus({ preventScroll: true }); });
  let wait = 0; dyes.addEventListener('input', (e) => { const k = e.target.dataset.own; if (!k) return; const c = e.target.value, box = e.target.parentElement; box.classList.add('on'); box.style.setProperty('--c', c); box.parentElement.querySelectorAll('[aria-pressed=true]').forEach((b) => b.setAttribute('aria-pressed', 'false')); cancelAnimationFrame(wait); wait = requestAnimationFrame(() => touch((L) => { L[k] = c; }, true)); });
  const tabs = $('.du-k'); tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tab = +b.dataset.tab; panel(); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); });
  tabs.addEventListener('keydown', (e) => { const way = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!way) return; e.preventDefault(); tab = (tab + way + TABS.length) % TABS.length; panel(); tabs.children[tab].focus(); });

  /* ── 이름 ── */
  const late = [0, 0]; const reset = (i) => { me.look[i] = fromName(me.name[i], i, i ? me.look[0] : null); me.mine[i] = false; keep(); dress(i); jump(i); if (i === who) panel(); };
  names.forEach((n, i) => { n.addEventListener('focus', () => choose(i)); n.addEventListener('input', () => { me.name[i] = n.value.trim(); keep(); if (me.mine[i]) return; clearTimeout(late[i]); late[i] = setTimeout(() => on && reset(i), 280); }); });
  $('.du-n').addEventListener('submit', (e) => { e.preventDefault(); document.activeElement?.blur?.(); });

  /* ── 섞기 · 처음으로 · 저장 ── */
  const LOOP = 4.32, TICK = 6; // GIF 한 바퀴(초)와 한 장에 머무는 시간(1/100초): 72장
  async function paper(size, low) { // 저장할 종이 한 장: 두 마리와 이름. 화면과 따로 그려서, 만드는 동안 화면은 계속 움직인다. 저화질은 320×256으로 그려 각지게 키운다
    const W = low ? 320 : size, k = W / 1600, H = 1280 * k, cv = document.createElement('canvas'), gl = document.createElement('canvas'); cv.width = W; cv.height = H; gl.width = low ? W : 1600; gl.height = low ? 1080 * k : 1080; const p = new Painter(gl, !low), g = cv.getContext('2d', { willReadFrequently: !low && W < 1600 }), out = low ? document.createElement('canvas') : cv, og = low ? out.getContext('2d', { willReadFrequently: size < 1600 }) : g, name = [...me.name], bare = me.bare, ms = me.look.map((L) => { const d = build(L); return [p.load(d, d.atlas), d.pose]; }), face = getComputedStyle(document.body).fontFamily;
    await document.fonts?.load('500 46px "Inter Tight"').catch(() => {}); const words = document.createElement('canvas'); words.width = W; words.height = H; const w = words.getContext('2d'); w.scale(k, k); w.fillStyle = '#111'; w.textAlign = 'center'; w.letterSpacing = `${low ? 0 : -1.4 * k}px`; if (low) { out.width = size; out.height = size * 0.8; og.imageSmoothingEnabled = false; }
    name.forEach((n, i) => { let s = low ? 64 : 50; do w.font = `${low ? 600 : 500} ${s}px ${face}`; while (w.measureText(n).width > 620 && (s -= 2) > 20); w.fillText(n, 800 + (i ? 1 : -1) * 358, 1150); }); if (!me.plain) { w.letterSpacing = `${low ? 0 : -0.3 * k}px`; w.font = `500 ${low ? 45 : k < 1 ? 30 : 24}px ${face}`; w.textAlign = 'left'; w.fillText('Two-piece band', low ? 45 : 44, low ? 1235 : 1238); w.textAlign = 'right'; w.fillText('seventhxmas.com', 1555, low ? 1235 : 1238); }
    return { cv: out, W: out.width, H: out.height, draw(t, loop) { const [view, list] = scene(t, 1600, 1080, loop, ms); if (!loop) for (const o of list) o.blink = 0; p.draw(view, list); if (bare) g.clearRect(0, 0, W, H); else { g.fillStyle = '#f1f1f1'; g.fillRect(0, 0, W, H); } g.imageSmoothingQuality = 'high'; g.drawImage(gl, 0, 20 * k, W, 1080 * k); g.drawImage(words, 0, 0); if (low) { if (bare) og.clearRect(0, 0, out.width, out.height); og.drawImage(cv, 0, 0, out.width, out.height); } return loop ? og.getImageData(0, 0, out.width, out.height).data : null; }, end() { p.gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
  }
  const title2 = (ext) => `${me.name.filter(Boolean).map((n) => n.replace(/[\\/:*?"<>|]/g, '')).join('_') || 'two-piece'}.${ext}`;
  const give = (file) => hand(file, `#/duo/${pack(me)}`, true); // 시간이 지나 아이폰 공유 창이 막히면 false
  async function still(b) { b.disabled = true; try { const s = await paper(1600, me.low); s.draw(performance.now() / 1000); s.end(); await give(new File([await new Promise((r) => { s.cv.toBlob(r, 'image/png'); })], title2('png'), { type: 'image/png' })); } finally { b.disabled = false; } }
  let ready = null; const GIFS = `GIF ${ko('저장')}`;
  async function moving(b) {
    if (ready) { const f = ready; ready = null; b.innerHTML = GIFS; return give(f); } // 폰에서 한 번 더 눌러 받기
    b.disabled = true; b.style.minWidth = `${b.offsetWidth}px`; const breath = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); let s = null;
    try {
      b.textContent = 'GIF 0%'; const { Gif } = await import('./gif.js?v=2'), n = Math.round((LOOP * 100) / TICK), file = title2('gif'); s = await paper(me.low ? 960 : 800, me.low); const gif = new Gif(s.W, s.H, TICK, me.bare), at = (i) => s.draw((i / n) * LOOP, LOOP);
      for (let i = 0; i < 6; i++) { gif.look(at(Math.round((i * n) / 6))); await breath(); } gif.choose(me.bare ? [[17, 17, 17]] : [[241, 241, 241], [17, 17, 17]]);
      for (let i = 0; i < n; i++) { if (!on) return; gif.add(at(i)); b.textContent = `GIF ${Math.round(((i + 1) / n) * 100)}%`; await breath(); }
      const f = new File([gif.done()], file, { type: 'image/gif' }); if (await give(f)) b.innerHTML = GIFS; else { ready = f; b.innerHTML = `Get GIF ${ko('받기')}`; }
    } catch (x) { b.innerHTML = GIFS; throw x; } finally { s?.end(); b.disabled = false; b.style.minWidth = ''; }
  }
  $('.du-a').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset.do; if (d === 'png') still(b).catch(() => {}); if (d === 'gif') moving(b).catch(() => {}); if (d === 'low') { rough(!me.low); keep(); } if (d === 'bare' || d === 'plain') { me[d] = !me[d]; b.setAttribute('aria-pressed', me[d]); $('.du-s').classList.toggle('bare', me.bare); keep(); wake(); } if (d === 'reset') reset(who); if (d === 'shuffle') { me.look[who] = roll(`${Math.random()}`, me.look[1 - who]); me.mine[who] = true; keep(); dress(who); jump(who); panel(); } });

  dress(0); dress(1); names[0].classList.add('on'); panel(); if (me.low) rough(true); fit();
  return { stop() { on = false; job++; cancelAnimationFrame(raf); size.disconnect(); eyeOn.disconnect(); late.forEach(clearTimeout); clearTimeout(touch.t); for (const p of [big, small, low]) p?.gl?.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
