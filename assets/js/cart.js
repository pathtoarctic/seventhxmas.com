// 장바구니: 담은 것은 이 브라우저에만 남는다(localStorage). 옆에서 열리는 판에서 수를 바꾸고, 그 홈으로 건너간다.
const KEY = 'hub-cart', MAX = 99;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cents = (p) => Math.round(parseFloat(String(p).replace(/[^\d.]/g, '')) * 100) || 0;
const money = (c) => `$${(c / 100).toFixed(2).replace(/\.00$/, '')}`;

// 글자가 바뀔 때 옛 글자는 위로 빠지고 새 글자가 아래에서 올라온다
export function roll(el, text) {
  text = String(text); if ((el._now ?? el.textContent) === text) return; const old = el._now ?? el.textContent; el._now = text;
  if (calm.matches || !el.isConnected) { el.textContent = text; return; }
  el.innerHTML = `<span class="roll"><span aria-hidden="true">${esc(old)}</span><span>${esc(text)}</span></span>`; const [a, b] = el.firstChild.children, o = { duration: 320, easing: 'cubic-bezier(.3, .7, .2, 1)', fill: 'both' };
  a.animate({ translate: ['0 0', '0 -105%'] }, o); b.animate({ translate: ['0 105%', '0 0'] }, o).finished.then(() => { if (el._now === text && b.isConnected) el.textContent = text; }).catch(() => {});
}

// btn: 위쪽 Cart 단추, goods(): 상품 목록, buy(p): 그 홈으로 가는 링크
export function mountCart(btn, { goods, buy }) {
  let bag = {};
  const read = () => { try { bag = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { bag = {}; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* 저장을 막은 브라우저: 이번 방문에서만 */ } };
  const lines = () => goods().filter((p) => Number.isInteger(bag[p.id]) && bag[p.id] > 0).map((p) => ({ ...p, n: Math.min(MAX, bag[p.id]) }));
  const count = () => lines().reduce((s, l) => s + l.n, 0);

  const box = document.createElement('dialog'); box.className = 'cart'; box.setAttribute('aria-labelledby', 'cart-h');
  box.innerHTML = '<div class="ct"><header><h2 id="cart-h" tabindex="-1"></h2><button type="button" class="ct-x" aria-label="장바구니 닫기"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2 2 12 12M14 2 2 14"/></svg></button></header><div class="ct-body"></div></div>';
  document.body.append(box);
  const body = box.querySelector('.ct-body'), title = box.querySelector('h2');

  function draw() {
    const L = lines(), n = count();
    title.textContent = `Cart (${n})`; if (!btn.firstElementChild) btn.innerHTML = `Cart (<span>${n}</span>)`; roll(btn.firstElementChild, n); btn.setAttribute('aria-label', `장바구니, ${n}개 담김`);
    body.innerHTML = L.length ? `<ul>${L.map((p) => `<li data-id="${esc(p.id)}"><a class="ct-pic" href="#/item/${esc(p.id)}" tabindex="-1" aria-hidden="true"><img src="${esc(p.image)}" alt=""></a>
        <div class="ct-i"><p class="ct-n"><a href="#/item/${esc(p.id)}">${esc(p.end.name)}</a><span>${money(cents(p.price) * p.n)}</span></p>
          <div class="ct-b"><span class="ct-q"><button type="button" data-n="-1" aria-label="하나 빼기">−</button><output>${p.n}</output><button type="button" data-n="1" aria-label="하나 더"${p.n >= MAX ? ' disabled' : ''}>+</button></span><button type="button" class="ln" data-out>Remove</button></div>
          ${buy(p)}</div></li>`).join('')}</ul>
      <p class="ct-t"><span>Total</span><span>${money(L.reduce((s, p) => s + cents(p.price) * p.n, 0))}</span></p>`
      : '<p class="ct-0">Your cart is empty. <span lang="ko">(장바구니가 비어 있어요.)</span></p>';
  }
  const set = (id, n) => { read(); n > 0 ? (bag[id] = Math.min(MAX, n)) : delete bag[id]; save(); draw(); };

  btn.addEventListener('click', () => { read(); draw(); box.showModal(); title.focus(); });
  box.addEventListener('click', (e) => {
    if (e.target === box || e.target.closest('.ct-x')) { box.close(); return; }
    if (e.target.closest('a[href^="#/"]')) { box.close(); return; }
    const li = e.target.closest('li[data-id]'), id = li?.dataset.id, step = e.target.closest('[data-n]'); if (!id) return;
    if (step) { const d = +step.dataset.n; set(id, (bag[id] || 0) + d); (body.querySelector(`li[data-id="${id}"] [data-n="${d}"]:not(:disabled)`) || title).focus(); }
    else if (e.target.closest('[data-out]')) { set(id, 0); title.focus(); }
  });
  addEventListener('storage', (e) => { if (e.key === KEY) { read(); draw(); } }); // 다른 탭에서 바뀌었을 때
  read(); draw();

  // 담기: 위쪽 숫자가 굴러 올라간다(눌린 단추의 움직임은 shop.js)
  function add(id) { if (!goods().some((p) => p.id === id)) return; read(); set(id, (Number.isInteger(bag[id]) ? bag[id] : 0) + 1); }
  return { add };
}
