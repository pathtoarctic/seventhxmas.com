// PROMPT 칸 잠그기: private/prompts.json(원문)을 비밀번호로 암호화해 content/prompts.lock.json에 쓴다.
// 쓰는 법(hub 폴더에서): node tools/lock-prompts.mjs 비밀번호   (또는 HUB_PW=비밀번호 node tools/lock-prompts.mjs)
// 페이지는 방문자가 넣은 비밀번호로 같은 방식(PBKDF2-SHA256 → AES-GCM)으로 풀어 보여 준다. 원문은 올라가지 않는다.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const pw = process.argv[2] || process.env.HUB_PW;
if (!pw) { console.error('비밀번호를 같이 적어 주세요: node tools/lock-prompts.mjs 비밀번호'); process.exit(1); }
const plain = readFileSync(root + 'private/prompts.json', 'utf8'); JSON.parse(plain);
const { subtle } = globalThis.crypto, iter = 310000;
const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
const base = await subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const data = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain)));
const b64 = (u) => Buffer.from(u).toString('base64');
writeFileSync(root + 'content/prompts.lock.json', JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA256', iter, salt: b64(salt), iv: b64(iv), data: b64(data) }) + '\n');
console.log('잠금 완료: content/prompts.lock.json');
