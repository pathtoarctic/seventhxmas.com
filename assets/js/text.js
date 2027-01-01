// 홈(shop.js)과 편집 페이지(write.js)가 같이 쓰는 것: 글자 꾸밈 기호 풀기, 프롬프트 잠그기 · 풀기
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ── 글 속 꾸밈: **볼드**  !!컬러 볼드!!  %%연하게%%  ==형광펜==  (줄바꿈은 그대로) ── */
export const rich = (s) => esc(s)
  .replace(/\*\*([\s\S]+?)\*\*/g, '<b>$1</b>')
  .replace(/!!([\s\S]+?)!!/g, '<b class="hot">$1</b>')
  .replace(/%%([\s\S]+?)%%/g, '<span class="faint">$1</span>')
  .replace(/==([\s\S]+?)==/g, '<mark>$1</mark>');

/* ── 배려 리스트 한 줄: "**장르** • 이름들" ── */
export const pairRow = (r) => { const m = /^\*\*(.+?)\*\*\s*•\s*([\s\S]*)$/.exec(r); return m ? { g: m[1], n: m[2] } : { g: '', n: r }; };

/* ── 프롬프트 잠금: 비밀번호 → PBKDF2-SHA256 → AES-GCM (tools/lock-prompts.mjs와 같은 방식) ── */
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64 = (u) => { let o = ''; for (let i = 0; i < u.length; i += 0x8000) o += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(o); };
async function keyOf(pw, salt, iter, use) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, [use]);
}
export async function unlock(L, pw) { // 비밀번호가 틀리면 여기서 실패한다
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(L.iv) }, await keyOf(pw, unb64(L.salt), L.iter, 'decrypt'), unb64(L.data));
  return JSON.parse(new TextDecoder().decode(plain));
}
export async function lockUp(list, pw) {
  const iter = 310000, salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(pw, salt, iter, 'encrypt'), new TextEncoder().encode(JSON.stringify(list, null, 2) + '\n')));
  return { v: 1, kdf: 'PBKDF2-SHA256', iter, salt: b64(salt), iv: b64(iv), data: b64(data) };
}
