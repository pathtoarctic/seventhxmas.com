// LP 네 장: 재킷(앞은 그림, 뒤는 수록곡)과 그 속의 색깔 판. 끌면 재킷이 돌아가고, 놓으면 가까운 면으로 가서 선다.
// 마우스를 올리면 판이 재킷에서 빠져나와 돈다(shop.css). 색과 수록곡은 hub.json의 shop에서 읽는다.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// 한 곡이면 A, 두 곡이면 A·B, 그보다 많으면 A1 A2 B1 B2
export const sides = (T = []) => T.map((t, i) => { const a = Math.ceil(T.length / 2), B = i >= a; return { ...t, side: T.length < 3 ? 'AB'[i] : `${B ? 'B' : 'A'}${(B ? i - a : i) + 1}` }; });
export const tint = (p) => `--b:${esc(p.color?.sleeve)};--t:${esc(p.color?.text)};--v:${esc(p.color?.vinyl)};--l:${esc(p.color?.label)}`;
// 판의 홈: 곡 사이마다 조금 넓은 골
function gaps(n) { const out = []; for (let i = 1; i < n; i++) { const r = 38 + (57 * i) / n; out.push(`transparent ${r}%, rgba(0,0,0,.3) ${r}% ${r + 0.9}%, transparent ${r + 0.9}%`); } return out.length ? `radial-gradient(circle closest-side, ${out.join(', ')})` : 'none'; }

let pull = null; export const onPull = (f) => { pull = f; }; // 재킷에 끼운 포스터를 잡았을 때(poster.js)

export function lpHtml(p, { big = false, line = '', at = '' } = {}) {
  const T = sides(p.tracks);
  return `<div class="lp${big ? ' big' : ''}" data-lp="${esc(p.id)}" style="${tint(p)}"${big ? ` tabindex="0" role="button" aria-label="${esc(p.end.name)} LP 뒤집기"` : ''}><div class="lp3">
      <div class="disc" aria-hidden="true"><div class="wax" style="background-image:${gaps(T.length)}"><div class="lab"><b>${esc(p.end.name)}</b><i></i><span>${esc(T[0]?.title)}</span></div></div></div>
      ${p.poster ? `<i class="ps" style="--paper:${esc(p.poster.paper)}"></i>` : ''}
      <div class="sl"><img src="${esc(p.image)}" alt="${esc(p.alt)}" draggable="false"></div>
      <div class="sl bk" aria-hidden="true"><b>${esc(p.end.name)}</b><ol>${T.map((t) => `<li><i>${t.side}</i><span>${esc(t.title)}</span><small>${esc(t.artist)}</small></li>`).join('')}</ol><p>${line}</p><small>${esc(at)}</small></div>
      <i class="eg r"></i><i class="eg l"></i><i class="eg d"></i></div></div>`;
}

const live = new Set(); let raf = 0;
const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
function tick() {
  raf = 0; let more = false;
  for (const v of live) {
    if (!v.el.isConnected) { live.delete(v); continue; }
    if (!v.drag) {
      for (const [k, g] of [['yaw', v.goal], ['pitch', 0]]) { v[`d${k}`] = (v[`d${k}`] + (g - v[k]) * 0.055) * 0.8; v[k] += v[`d${k}`]; }
      if (calm.matches || Math.abs(v.goal - v.yaw) + Math.abs(v.pitch) + Math.abs(v.dyaw) + Math.abs(v.dpitch) < 0.05) { v.yaw = v.goal; v.pitch = v.dyaw = v.dpitch = 0; live.delete(v); } else more = true;
    }
    // 돌아가는 동안만 입체. 멈추면 납작하게 되돌려 글자와 그림이 또렷하다(뒷면은 rev)
    const turn = v.drag || v.yaw % 180 || v.pitch; v.el.classList.toggle('turn', !!turn); v.el.classList.toggle('rev', !turn && !!(v.yaw % 360));
    v.body.style.transform = turn ? `rotateX(${v.pitch}deg) rotateY(${v.yaw}deg)` : '';
  }
  if (more) kick();
}

export function mountLps(root) {
  for (const el of root.querySelectorAll('.lp')) {
    if (el._v) continue;
    const v = el._v = { el, body: el.firstElementChild, yaw: 0, pitch: 0, dyaw: 0, dpitch: 0, goal: 0, drag: null }, big = el.classList.contains('big'), host = el.closest('a') || el; let moved = false;
    const go = () => { live.add(v); kick(); }, flip = () => { v.goal = (Math.round(v.goal / 180) + 1) * 180; go(); };
    el.addEventListener('pointerdown', (e) => { if (e.button) return; const ps = e.target.closest('.ps'); if (ps && pull) { pull(e, el.dataset.lp, ps); return; } moved = false; v.drag = { x: e.clientX, y: e.clientY, yaw: v.yaw, pitch: v.pitch, px: e.clientX, t: e.timeStamp, s: 0 }; });
    el.addEventListener('pointermove', (e) => {
      const d = v.drag; if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y;
      if (!moved) { if (Math.hypot(x, y) < 6) return; moved = true; el.classList.add('grab'); try { el.setPointerCapture(e.pointerId); } catch { /* 이미 놓음 */ } }
      d.s = (e.clientX - d.px) / Math.max(8, e.timeStamp - d.t); d.px = e.clientX; d.t = e.timeStamp; const k = 200 / el.clientWidth;
      v.yaw = d.yaw + x * k; v.pitch = Math.max(-28, Math.min(28, d.pitch - y * k * 0.5)); go();
    });
    const end = (e) => { const d = v.drag; if (!d) return; v.drag = null; el.classList.remove('grab'); if (!moved) return; const s = e.timeStamp - d.t > 90 ? 0 : d.s; v.dyaw = Math.max(-14, Math.min(14, s * 10)); v.goal = Math.round((v.yaw + s * 130) / 180) * 180; go(); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    host.addEventListener('click', (e) => { if (e.target.closest('.ps')) { e.preventDefault(); e.stopPropagation(); } else if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } else if (big) flip(); }, true); // 돌린 뒤에 손을 떼는 건 누른 게 아니다
    host.addEventListener('dragstart', (e) => e.preventDefault());
    if (big) el.addEventListener('keydown', (e) => { if (['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); flip(); } });
  }
}
