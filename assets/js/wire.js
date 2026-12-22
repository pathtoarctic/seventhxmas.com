// 표의 선: 칸과 칸을 잇는 가는 검은 선(곧은 선·점선·끊긴 선)과 작은 화살촉을 SVG로 그린다.
// 칸 자리는 화면에서 재서 그리니 창 크기가 바뀌면 다시 그린다.
const NS = 'http://www.w3.org/2000/svg';

export function wireUp(host) {
  let svg = host.querySelector(':scope > svg.wires');
  if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'wires'); svg.setAttribute('aria-hidden', 'true'); host.prepend(svg); }
  let list = [];
  const box = (el) => { const r = el.getBoundingClientRect(), o = host.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, cx: (r.left + r.right) / 2 - o.left, cy: (r.top + r.bottom) / 2 - o.top }; };
  const head = (x, y, dir) => {
    const s = 5.5, w = 3.6;
    const pts = { down: [[x, y], [x - w, y - s], [x + w, y - s]], up: [[x, y], [x - w, y + s], [x + w, y + s]], right: [[x, y], [x - s, y - w], [x - s, y + w]], left: [[x, y], [x + s, y - w], [x + s, y + w]] }[dir];
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', `M${pts.map((q) => q.join(' ')).join('L')}Z`); p.setAttribute('class', 'tip'); return p;
  };
  function draw() {
    const o = host.getBoundingClientRect();
    svg.setAttribute('width', o.width); svg.setAttribute('height', o.height); svg.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`);
    svg.textContent = '';
    for (const w of list) {
      if (!w.a?.isConnected || (w.b && !w.b.isConnected) || w.a.offsetParent === null) continue;
      const A = box(w.a), B = w.b ? box(w.b) : null;
      let d = '', end = null;
      const k = w.kind || 'arrow';
      if (w.path === 'down') { // A 아래 가운데 → B 위 가운데, 꺾일 땐 가운데 높이(bus)에서
        const x1 = w.ax ?? A.cx, y1 = A.b, x2 = w.bx ?? B.cx, y2 = B.t - (k === 'arrow' ? 0.5 : 0);
        if (Math.abs(x1 - x2) < 1) d = `M${x1} ${y1}V${y2}`;
        else { const my = w.bus != null ? A.b + w.bus : (y1 + y2) / 2; d = `M${x1} ${y1}V${my}H${x2}V${y2}`; }
        end = [x2, y2, 'down'];
      } else if (w.path === 'side') { // A 오른쪽(또는 왼쪽) 가운데 → B 왼쪽(또는 오른쪽) 가운데
        const rt = B.cx > A.cx, x1 = rt ? A.r : A.l, y1 = A.cy, x2 = rt ? B.l : B.r, y2 = B.cy;
        d = Math.abs(y1 - y2) < 1 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${(x1 + x2) / 2}V${y2}H${x2}`;
        end = [x2, y2, rt ? 'right' : 'left'];
      } else if (w.path === 'sideDown') { // A 오른쪽 가운데 → 옆으로 간 뒤 B 위 가운데로 내려감
        const x1 = A.r, y1 = A.cy, x2 = B.cx, y2 = B.t;
        d = `M${x1} ${y1}H${x2}V${y2}`; end = [x2, y2, 'down'];
      } else if (w.path === 'spine') { // 휴대폰: A 아래 왼쪽 등줄기를 타고 내려와 B 왼쪽으로
        const sx = w.sx, y1 = A.b, y2 = B.cy;
        d = `M${A.cx} ${y1}V${y1 + 10}H${sx}V${y2}H${B.l}`; end = [B.l, y2, 'right'];
      } else if (w.path === 'rspine') { // 휴대폰: 고른 칸 오른쪽에서 오른쪽 등줄기를 타고 내려와 B 위로(다른 칸을 가로지르지 않게)
        const sx = w.sx, x1 = A.r, y1 = A.cy, my = B.t - 16;
        d = `M${x1} ${y1}H${sx}V${my}H${B.cx}V${B.t}`; end = [B.cx, B.t, 'down'];
      } else if (w.path === 'in') { // 화면 왼쪽 끝에서 들어오는 화살표
        d = `M0 ${A.cy}H${A.l}`; end = [A.l, A.cy, 'right'];
      }
      if (!d) continue;
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', `ln ${k}${w.cls ? ' ' + w.cls : ''}`); svg.append(p);
      if (k === 'arrow' && end && w.tip !== false) { const t = head(...end); if (w.cls) t.classList.add(...w.cls.split(' ')); svg.append(t); }
    }
  }
  const ro = new ResizeObserver(() => draw()); ro.observe(host);
  addEventListener('resize', draw);
  return { set(l) { list = l; draw(); }, add(l) { list.push(...l); draw(); }, draw, get list() { return list; }, stop() { ro.disconnect(); removeEventListener('resize', draw); } };
}
