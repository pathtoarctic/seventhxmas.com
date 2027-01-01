// 메시지창: 앨범을 담거나 사면 오른쪽 아래에 검은 메시지창이 올라오고, 앨범 주인이 한마디 한 다음 나머지 셋이 차례로 악플을 단다.
// 글은 hub.json의 talk(앨범 id → 주인 by, 주인 말 say[], 다른 사람들 hate[]). say는 여럿이면 하나를 무작위로(바로 앞과 같은 말은 피해서) 고른다.
// 얼굴은 그 이름의 폴라로이드에서, 이름 색은 그 사람 앨범에서 온다. 창은 머리를 잡고 옮기고, × 나 Esc로 닫는다(폰은 바깥을 눌러도 닫힌다).
import { lum } from './print.js?v=2';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const small = (src) => src.replace(/\.webp$/, '-s.webp');
const TYPING = 900, GAP = 1000; // 점 세 개가 도는 시간, 다음 사람이 쓰기 시작할 때까지

export function mountTalk({ goods, talk }) {
  const last = {}; let win = null, born = 0, timers = [];
  const who = (name) => { for (const p of goods()) { const x = (p.polaroids || []).find((q) => q.name.toLowerCase() === String(name).toLowerCase()); if (x) return { p, x }; } return null; };
  const bright = (c) => [c.text, c.sleeve, c.vinyl].find((v) => lum(v) > 85) || '#fff'; // 검은 바탕에서 읽히는 그 앨범 색
  const row = (m, inner) => { const w = who(m.by); return `<i class="ms-f"${w ? ` style="background-image:url('${esc(small(w.x.image))}')"` : ''}></i><div><b style="color:${esc(w ? bright(w.p.color) : '#fff')}">${esc(m.by)}</b>${inner}</div>`; };

  function close(now) {
    timers.forEach(clearTimeout); timers = []; if (!win) return; const el = win; win = null; if (now || calm.matches) { el.remove(); return; }
    el.style.pointerEvents = 'none'; el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(24px)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
  }
  const later = (f, ms) => timers.push(setTimeout(f, ms));

  function open(id) {
    const t = talk?.[id], p = goods().find((g) => g.id === id); if (!t || !p) return; const again = !!win, at = win?.style.translate || ''; close(true); born = performance.now();
    let n = Math.floor(Math.random() * t.say.length); if (t.say.length > 1 && n === last[id]) n = (n + 1 + Math.floor(Math.random() * (t.say.length - 1))) % t.say.length; last[id] = n;
    const list = [...(t.say[n] ? [{ by: t.by, mine: true, ...t.say[n] }] : []), ...(t.hate || [])];
    win = document.createElement('section'); win.className = 'ms'; win.setAttribute('aria-label', '메시지'); win.style.cssText = `--b:${p.color.sleeve};--c:${lum(p.color.sleeve) > 100 ? '#111' : '#fff'};translate:${at || '0px 0px'}`;
    win.innerHTML = `<header><img src="${esc(small(p.image))}" alt=""><b>${esc(p.end.name)}</b><button type="button" aria-label="메시지창 닫기"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2.5 2.5 11 11M13.5 2.5l-11 11"/></svg></button></header><ol role="log" tabindex="0" aria-label="${esc(p.end.name)} 메시지"></ol>`;
    document.body.append(win); const el = win, box = el.querySelector('ol'); el.querySelector('button').addEventListener('click', () => close()); carry(el, el.querySelector('header'));
    if (!calm.matches && !again) el.animate([{ opacity: 0, transform: 'translateY(48px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2, .8, .25, 1)' });

    // 새 말이 오면 맨 아래로. 위로 올려 읽는 중이면 그대로 둔다
    const add = (html, cls) => { const low = box.scrollHeight - box.scrollTop - box.clientHeight < 60, li = document.createElement('li'); if (cls) li.className = cls; li.innerHTML = html; box.append(li); if (low) box.scrollTo({ top: box.scrollHeight, behavior: calm.matches ? 'auto' : 'smooth' }); return li; };
    const say = (m) => add(row(m, `<div class="ms-b"><p lang="${esc(m.lang)}">${esc(m.text)}</p>${m.ko ? `<p class="ms-k" lang="ko">(${esc(m.ko)})</p>` : ''}</div>`), m.mine ? 'mine' : '');
    if (calm.matches) { list.forEach(say); box.scrollTop = 0; return; }
    const next = (i) => { if (i >= list.length || win !== el) return; const dots = add(row(list[i], '<div class="ms-b ms-d" aria-hidden="true"><i></i><i></i><i></i></div>'), list[i].mine ? 'mine' : ''); later(() => { dots.remove(); const li = say(list[i]); li.lastElementChild.lastElementChild.animate([{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2, .9, .3, 1.2)' }); later(() => next(i + 1), GAP); }, TYPING); };
    later(() => next(0), again ? 60 : 300);
  }

  // 머리를 잡고 옮기기: 화면 밖으로는 못 나간다
  function carry(el, grip) {
    grip.addEventListener('pointerdown', (e) => {
      if (e.button || e.target.closest('button')) return; e.preventDefault(); const X = e.clientX, Y = e.clientY, [x0, y0] = (el.style.translate || '0 0').split(' ').map((v) => parseFloat(v) || 0).concat(0), r = el.getBoundingClientRect(), vw = document.documentElement.clientWidth; try { grip.setPointerCapture(e.pointerId); } catch { /* 이미 놓음 */ }
      const move = (m) => { const dx = Math.max(8 - r.left, Math.min(vw - 8 - r.right, m.clientX - X)), dy = Math.max(8 - r.top, Math.min(innerHeight - 8 - r.bottom, m.clientY - Y)); el.style.translate = `${x0 + dx}px ${y0 + dy}px`; };
      const end = () => { for (const [n, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) grip.removeEventListener(n, f); };
      for (const [n, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) grip.addEventListener(n, f);
    });
  }
  document.addEventListener('click', (e) => { if (win && innerWidth < 700 && performance.now() - born > 350 && !e.target.closest?.('.ms')) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && win && !document.querySelector('dialog[open], .po, .pz')) close(); });
  let w0 = innerWidth; addEventListener('resize', () => { if (innerWidth !== w0 && win) win.style.translate = '0px 0px'; w0 = innerWidth; });
  return { open };
}
