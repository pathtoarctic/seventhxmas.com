// 움직이는 GIF 만들기: 색 고르기(254색) → 앞 장과 달라진 곳만 → LZW로 줄이기. 다른 라이브러리는 쓰지 않는다
const bin = (r, g, b) => ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);

export class Gif {
  constructor(w, h, wait, clear = false) { this.clear = clear; this.w = w; this.h = h; this.wait = wait; this.sum = new Map(); this.out = []; this.size = 0; this.old = null; } // wait: 한 장에 머무는 시간(1/100초), clear: 배경을 비운다(반 넘게 비치는 점은 빈칸)
  look(d) { // 색을 고르려고 미리 보는 장
    for (let i = 0; i < d.length; i += 4) { if (this.clear && d[i + 3] < 128) continue; const k = bin(d[i], d[i + 1], d[i + 2]); let s = this.sum.get(k); if (!s) this.sum.set(k, (s = [0, 0, 0, 0])); s[0]++; s[1] += d[i]; s[2] += d[i + 1]; s[3] += d[i + 2]; }
  }
  choose(keep = []) { // 비슷한 색끼리 묶어 나누기. keep은 꼭 그대로 나와야 하는 색
    const all = [...this.sum.values()].map(([n, r, g, b]) => ({ c: [r / n, g / n, b / n], n: Math.sqrt(n) })), weigh = (a) => { let n = 0; const m = [0, 0, 0], v = [0, 0, 0]; for (const q of a) { n += q.n; for (let i = 0; i < 3; i++) m[i] += q.c[i] * q.n; } for (let i = 0; i < 3; i++) m[i] /= n; for (const q of a) for (let i = 0; i < 3; i++) v[i] += (q.c[i] - m[i]) ** 2 * q.n; const x = v.indexOf(Math.max(...v)); return { a, m, x, v: a.length > 1 ? v[x] : 0 }; };
    const box = [weigh(all)], most = 255 - keep.length; while (box.length < most) { let at = 0; for (let i = 1; i < box.length; i++) if (box[i].v > box[at].v) at = i; const { a, m, x, v } = box[at]; if (!v) break; const lo = a.filter((q) => q.c[x] <= m[x]), hi = a.filter((q) => q.c[x] > m[x]); if (!lo.length || !hi.length) { box[at].v = 0; continue; } box.splice(at, 1, weigh(lo), weigh(hi)); }
    this.pal = [...keep, ...box.map((q) => q.m.map(Math.round))]; this.near = new Int16Array(262144).fill(-1); this.sum = null;
    const head = [71, 73, 70, 56, 57, 97, this.w & 255, this.w >> 8, this.h & 255, this.h >> 8, 0xf7, 0, 0]; for (let i = 0; i < 256; i++) head.push(...(this.pal[i] || [0, 0, 0])); this.put(Uint8Array.from([...head, 33, 255, 11, ...[...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0]));
  }
  put(a) { this.out.push(a); this.size += a.length; }
  index(r, g, b) { const k = bin(r, g, b); let i = this.near[k]; if (i < 0) { let best = 1e9; for (let j = 0; j < this.pal.length; j++) { const p = this.pal[j], d = (p[0] - r) ** 2 * 0.3 + (p[1] - g) ** 2 * 0.59 + (p[2] - b) ** 2 * 0.11; if (d < best) { best = d; i = j; } } this.near[k] = i; } return i; }
  add(d) {
    if (this.clear) return this.cut(d);
    const { w, h, old } = this, now = new Uint8Array(w * h); let x0 = w, y0 = h, x1 = -1, y1 = -1, lastK = -1, lastI = 0;
    for (let y = 0, i = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, i++, q += 4) { const k = (d[q] << 16) | (d[q + 1] << 8) | d[q + 2]; if (k !== lastK) { lastK = k; lastI = this.index(d[q], d[q + 1], d[q + 2]); } now[i] = lastI; if (!old || old[i] !== lastI) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) { x0 = y0 = x1 = y1 = 0; } const W = x1 - x0 + 1, H = y1 - y0 + 1, px = new Uint8Array(W * H); for (let y = 0, j = 0; y < H; y++) for (let x = 0, i = (y + y0) * w + x0; x < W; x++, i++, j++) px[j] = old && old[i] === now[i] ? 255 : now[i]; this.old = now;
    this.put(Uint8Array.from([33, 249, 4, 5, this.wait & 255, this.wait >> 8, 255, 0, 44, x0 & 255, x0 >> 8, y0 & 255, y0 >> 8, W & 255, W >> 8, H & 255, H >> 8, 0, 8])); this.put(lzw(px));
  }
  cut(d) { // 배경이 빈 장: 앞 장을 지우고(지우는 법 2) 새로 그린다
    const { w, h } = this, now = new Uint8Array(w * h).fill(255); let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0, i = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, i++, q += 4) { if (d[q + 3] < 128) continue; now[i] = this.index(d[q], d[q + 1], d[q + 2]); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { x0 = y0 = x1 = y1 = 0; } const W = x1 - x0 + 1, H = y1 - y0 + 1, px = new Uint8Array(W * H); for (let y = 0; y < H; y++) px.set(now.subarray((y + y0) * w + x0, (y + y0) * w + x0 + W), y * W);
    this.put(Uint8Array.from([33, 249, 4, 9, this.wait & 255, this.wait >> 8, 255, 0, 44, x0 & 255, x0 >> 8, y0 & 255, y0 >> 8, W & 255, W >> 8, H & 255, H >> 8, 0, 8])); this.put(lzw(px));
  }
  done() { this.put(Uint8Array.of(0x3b)); return new Blob(this.out, { type: 'image/gif' }); }
}

function lzw(px) {
  const keys = new Int32Array(16384).fill(-1), vals = new Int16Array(16384); let out = new Uint8Array(1 << 16), n = 1, from = 0, acc = 0, bits = 0, size = 9, next = 258;
  const byte = (b) => { if (n + 2 >= out.length) { const o = new Uint8Array(out.length * 2); o.set(out); out = o; } out[n++] = b; if (n - from === 256) { out[from] = 255; from = n++; } }, code = (c) => { acc |= c << bits; bits += size; while (bits >= 8) { byte(acc & 255); acc >>>= 8; bits -= 8; } };
  code(256); let pre = px[0];
  for (let i = 1; i < px.length; i++) { const key = (pre << 8) | px[i]; let h = (Math.imul(key, 2654435761) >>> 18) & 16383; while (keys[h] !== -1 && keys[h] !== key) h = (h + 1) & 16383; if (keys[h] === key) { pre = vals[h]; continue; }
    code(pre); if (next === 4096) { code(256); keys.fill(-1); size = 9; next = 258; } else { if (next === 1 << size) size++; keys[h] = key; vals[h] = next++; } pre = px[i]; }
  code(pre); code(257); if (bits > 0) byte(acc & 255); out[from] = n - from - 1; if (out[from]) out[n++] = 0; return out.slice(0, n);
}
