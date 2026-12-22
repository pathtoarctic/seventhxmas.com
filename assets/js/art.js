// 인쇄물 꾸밈(파란 잉크 한 색): 위에서 본 극장 객석 부채꼴 + 박스석 아치 줄, 톱니 동그라미 도장, 반짝 별 달린 자 줄.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// 객석: 가운데 아래를 중심으로 한 반원 고리들(블록·눈금·점선), 그 아래 박스석 아치 세 줄(오른쪽은 꽉 찬 단면)
export function seatsArt() {
  const cx = 153, cy = 118, arc = (r) => `M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  const rings = [
    [112, 7, '3.4 2.2'], [104, 1, ''], [97, 8, '1 2.4'], [89.5, 1, ''], [83, 6, '5.5 2.4'],
    [76.5, 1, ''], [71, 4.5, '1.6 1.6'], [65, 1, ''], [58, 7, '2.6 3.6'], [51, 1, ''],
  ].map(([r, w, d]) => `<path d="${arc(r)}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''}/>`).join('');
  const rows = [120, 135, 150].map((y) => `<rect x="17" y="${y}" width="170" height="15" fill="url(#hub-arch)" stroke="none"/><rect x="187" y="${y}" width="102" height="15" fill="url(#hub-arch-solid)" stroke="none"/><path d="M17 ${y + 15}H289" stroke-width="1"/>`).join('');
  return `<svg class="seats" viewBox="8 2 290 166" aria-hidden="true" focusable="false">
    <defs>
      <pattern id="hub-arch" width="8.5" height="15" patternUnits="userSpaceOnUse"><path d="M1.6 15V6.2a2.65 2.65 0 0 1 5.3 0V15" fill="none" stroke="currentColor" stroke-width="1"/></pattern>
      <pattern id="hub-arch-solid" width="8.5" height="15" patternUnits="userSpaceOnUse"><rect width="8.5" height="15" fill="currentColor"/><path d="M2.2 15V6.6a2.05 2.05 0 0 1 4.1 0V15Z" style="fill:var(--paper)"/></pattern>
    </defs>
    <g fill="none" stroke="currentColor">${rings}<path d="M17 119.4H289" stroke-width="1.2"/>${rows}</g>
    <path transform="translate(3 0)" d="M150 108.5c-6-4.4-10-8-10-12a5 5 0 0 1 10-1.2 5 5 0 0 1 10 1.2c0 4-4 7.6-10 12Z" fill="currentColor"/>
  </svg>`;
}

// 톱니 동그라미 도장(가운데 글자)
export function badge(text) {
  const n = 18, R = 19, r = 16.6;
  let d = '';
  for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r : R; d += `${i ? 'L' : 'M'}${(20 + q * Math.cos(a)).toFixed(2)} ${(20 + q * Math.sin(a)).toFixed(2)}`; }
  return `<span class="badge" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="${d}Z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg><b>${esc(text)}</b></span>`;
}

// |—— 글 ——|———✦———|
export function rule(text) {
  return `<span class="rule" aria-hidden="true"><i class="tk"></i><i class="ln"></i>${text ? `<em>${esc(text)}</em><i class="ln"></i>` : ''}<i class="tk"></i><i class="ln wide"></i><svg class="spark" viewBox="0 0 20 20"><path d="M10 0C10.6 6.2 13.8 9.4 20 10 13.8 10.6 10.6 13.8 10 20 9.4 13.8 6.2 10.6 0 10 6.2 9.4 9.4 6.2 10 0Z" fill="currentColor"/></svg><i class="ln wide"></i><i class="tk"></i></span>`;
}

// 큰 제목 + 그 위를 가로지르는 필기체 + 점 두 개와 둥근 꼬리표
export function masthead({ small, big, script, tag, tagKo, level = 'span', id = '' }) {
  return `<span class="mast">${small ? `<span class="m-small">${esc(small)}</span>` : ''}<${level} class="m-big"${id ? ` id="${id}"` : ''}>${esc(big)}</${level}>${script ? `<span class="m-script" aria-hidden="true">${esc(script)}</span>` : ''}</span>
    <span class="m-row"><span class="dots" aria-hidden="true"><i></i><i></i></span>${tag ? `<span class="pill">${esc(tag)}</span>` : ''}${tagKo ? `<span class="pill" lang="ko">(${esc(tagKo)})</span>` : ''}</span>`;
}
