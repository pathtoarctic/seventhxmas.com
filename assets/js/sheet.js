// 카드점 결과를 사진 한 장(PNG)으로 그린다. 화면이 넓든 좁든 늘 같은 짜임: 7의 말, 카드 세 장과 풀이, 마지막 말.
// 글과 카드 모양은 table.js가 넘겨준다. 크기는 전부 가로 1080을 기준으로 적고, 두 배로 크게 그린다.
const W = 1080, PAD = 36, INK = '#111', RED = '#d3191f';
const SANS = '"Inter Tight", "Pretendard JP Variable", "Pretendard Variable", Pretendard, system-ui, sans-serif', HAN = '"Inter Tight", "Noto Sans HK", "Pretendard JP Variable", "PingFang HK", "Microsoft JhengHei", sans-serif';
const T = { // 글자: [굵기, 크기, 줄 간격, 자간(글자 크기의 몇 배), 글꼴, 색]
  head: [500, 17, 1.4, -0.01, SANS, INK], spot: [400, 16, 1.4, -0.01, SANS, INK], tag: [600, 16, 1.4, 0, SANS, INK],
  big: [500, 30, 1.26, -0.032, HAN, '#fff'], bigKo: [400, 16, 1.5, -0.018, SANS, '#b0b0b0'], end: [500, 25, 1.28, -0.032, HAN, '#fff'],
  og: [500, 19.5, 1.44, -0.02, HAN, '#fff'], ko: [400, 15.5, 1.6, 0, SANS, '#b0b0b0'],
};
const fontOf = ([w, s, , , f]) => `${w} ${s}px ${f}`, SEVEN = (s) => `900 expanded ${s}px Archivo, sans-serif`;

export async function sheet({ who, say, spots, end, art }) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), gap = (px) => { if ('letterSpacing' in g) g.letterSpacing = `${px}px`; };
  const every = [who, ...say, ...end, ...spots.flatMap((s) => [s.en, s.ko, ...s.say])].join('');
  await Promise.race([Promise.all([...new Set([...Object.values(T).map(fontOf), SEVEN(50), '900 73px Archivo'])].map((f) => document.fonts.load(f, `${every}7AJQK0123456789()`).catch(() => {}))), new Promise((ok) => setTimeout(ok, 1500))]);

  /* 글 한 줄: 한자 바로 뒤의 쉼표와 점은 살짝 당겨 붙인다(화면의 .og i와 같음) */
  const bits = (s) => s.replace(/([\u3400-\u9fff])([.,?])/g, '$1\u0001$2').split('\u0001');
  const set = (t) => { g.font = fontOf(t); gap(t[1] * t[3]); g.fillStyle = t[5]; };
  const wide = (s, t) => { set(t); const b = bits(s); return b.reduce((n, x) => n + g.measureText(x).width, 0) - (b.length - 1) * t[1] * 0.035; };
  const line = (s, x, y, t) => { set(t); for (const b of bits(s)) { g.fillText(b, x, y + (t[1] * (t[2] - 1.21)) / 2 + t[1] * 0.969); x += g.measureText(b).width - t[1] * 0.035; } };
  const fit = (s, max, t) => { // 띄어쓴 데서만 줄을 바꾸고, 한 덩어리가 너무 길면 글자에서 자른다
    const out = []; let now = '';
    for (const word of s.split(' ')) {
      if (!now || wide(`${now} ${word}`, t) <= max) now = now ? `${now} ${word}` : word; else { out.push(now); now = word; }
      while (wide(now, t) > max) { const c = [...now]; let n = c.length - 1; while (n > 1 && (wide(c.slice(0, n).join(''), t) > max || /[.,?!)'’]/.test(c[n]))) n--; out.push(c.slice(0, n).join('')); now = c.slice(n).join(''); }
    }
    return [...out, now];
  };
  const wrap = (s, max, t) => { let a = fit(s, max, t); for (let m = max - 6; a.length > 1 && m > max * 0.6 && wide(a.at(-1), t) < max * 0.36; m -= 6) { const b = fit(s, m, t); if (b.length > a.length) break; a = b; } return a; }; // 마지막 줄에 한 마디만 남지 않게

  /* 말풍선: 원문, 아래 괄호로 한국어 */
  const bubble = ([o, k], max, [t, u], px, pt, pb, mid) => {
    const a = wrap(o, max - px * 2, t), b = wrap(k, max - px * 2, u), la = t[1] * t[2], lb = u[1] * u[2];
    return { w: Math.ceil(Math.max(...a.map((s) => wide(s, t)), ...b.map((s) => wide(s, u))) + px * 2), h: pt + a.length * la + mid + b.length * lb + pb,
      draw(x, y, w, h, r) { g.fillStyle = INK; g.beginPath(); round(x, y, w, h, r); g.fill(); let v = y + pt; for (const s of a) { line(s, x + px, v, t); v += la; } v += mid; for (const s of b) { line(s, x + px, v, u); v += lb; } } };
  };
  const round = (x, y, w, h, [a, b, c, d]) => { g.moveTo(x + a, y); g.arcTo(x + w, y, x + w, y + h, b); g.arcTo(x + w, y + h, x, y + h, c); g.arcTo(x, y + h, x, y, d); g.arcTo(x, y, x + w, y, a); g.closePath(); };
  const seven = (y, size, b) => { // 숫자 7이 하는 말
    g.font = SEVEN(size); gap(0); g.fillStyle = INK; g.fillText('7', PAD, y + 11 + size * 0.79); const x = PAD + num + 24;
    b.draw(x, y, b.w, b.h, [24, 24, 24, 24]); g.fillStyle = INK; g.beginPath(); g.moveTo(x + 2, y + 20); g.lineTo(x - 12, y + 31); g.lineTo(x + 2, y + 42); g.fill();
  };

  /* 카드 한 장(가로 100, 세로 140) */
  const path = Object.fromEntries(Object.entries(art.PIP).map(([k, v]) => [k, new Path2D(v.match(/ d="([^"]+)"/)[1])]));
  const pip = (s, x, y, k, flip = 1) => { g.save(); g.translate(x, y); g.scale(k, k * flip); g.fill(path[s]); g.restore(); };
  const turn = (f) => { f(); g.save(); g.translate(100, 140); g.rotate(Math.PI); f(); g.restore(); };
  const card = (c, x, y, w) => {
    const s = c[0], r = c.slice(1), t = art.face1(c); g.save(); g.translate(x, y); g.scale(w / 100, w / 100);
    g.save(); g.shadowColor = 'rgba(0,0,0,.2)'; g.shadowBlur = 11; g.shadowOffsetY = 2; g.fillStyle = '#fff'; g.beginPath(); round(0, 0, 100, 140, [5.5, 5.5, 5.5, 5.5]); g.fill(); g.restore(); g.lineWidth = 0.42; g.strokeStyle = 'rgba(0,0,0,.34)'; g.stroke();
    g.fillStyle = 'HD'.includes(s) ? RED : INK; g.textAlign = 'center';
    turn(() => { g.font = `600 15.5px ${SANS}`; gap(t === '10' ? -1.24 : 0); g.fillText(t, 10.2, 18); pip(s, 10.2, 26.5, 0.52); });
    if (art.PLACE[r]) art.PLACE[r].forEach(([a, b]) => pip(s, a, b, 0.88, b > 71 ? -1 : 1)); else if (r === '1') pip(s, 50, 70, 2.5);
    else turn(() => { gap(0); g.font = `900 ${t === 'Q' ? 64 : 73}px Archivo, sans-serif`; g.fillText(t, 50, t === 'Q' ? 59.5 : 68.5); });
    g.restore();
  };

  /* 먼저 재고, 그 높이만큼 종이를 잘라서 그린다 */
  g.font = SEVEN(52); gap(0); const num = g.measureText('7').width, room = W - PAD * 2 - num - 24, GAP = 20, col = (W - PAD * 2 - GAP * 2) / 3, TILE = 300;
  const one = bubble(say, room, [T.big, T.bigKo], 24, 19, 21, 8), last = bubble(end, room, [T.end, T.bigKo], 24, 18, 20, 8), notes = spots.map((s) => bubble(s.say, col, [T.og, T.ko], 20, 16, 18, 8));
  const y1 = PAD + 42, y2 = y1 + one.h + 36, y3 = y2 + TILE + 12, y4 = y3 + 36, y5 = y4 + Math.max(...notes.map((n) => n.h)) + 38, H = Math.ceil(y5 + last.h + PAD + 4);
  cv.width = W * 2; cv.height = H * 2; g.scale(2, 2); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  line('Card reading', PAD, PAD - 6, T.head); line(who, W - PAD - wide(who, T.head), PAD - 6, T.head); seven(y1, 52, one);
  spots.forEach((s, i) => {
    const x = PAD + i * (col + GAP), ink = 'HD'.includes(s.card[0]) ? RED : INK, t = [...T.tag.slice(0, 5), ink], k = art.face1(s.card);
    g.fillStyle = '#f1f1f1'; g.fillRect(x, y2, col, TILE); card(s.card, x + col / 2 - 89, y2 + TILE / 2 - 124.6, 178);
    line(`${s.en} (${s.ko})`, x, y3, T.spot); line(k, x + col - 18 - wide(k, t), y3, t); g.fillStyle = ink; pip(s.card[0], x + col - 7, y3 + 11.5, 0.66); notes[i].draw(x, y4, col, notes[i].h, [4, 18, 18, 18]);
  });
  seven(y5, 52, last);
  return new Promise((ok) => { cv.toBlob(ok, 'image/png'); });
}

// 폰은 공유 창(사진에 저장), 컴퓨터는 바로 내려받기
export async function hand(file) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
