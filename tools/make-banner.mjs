// 허브 배너 굽기: 미리보기 서버(포트 4175)가 켜져 있을 때, 크롬으로 tools/banner.html을 열어
// media/banner-info.gif(움직이는 배너)와 media/banner-info.png(첫 장면)를 저장한다. 600×120으로 굽고 200×40으로 건다.
// 쓰는 법(hub 폴더에서): node tools/make-banner.mjs [크롬 경로]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = process.argv[2] || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(existsSync);
const p = spawn(chrome, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'hub-banner-'))}`, 'about:blank']);
let ws; for (let i = 0; i < 40 && !ws; i++) { await sleep(250); try { ws = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* 아직 안 켜짐 */ } }
const sock = new WebSocket(ws); await new Promise((r) => sock.addEventListener('open', r));
let n = 0; const wait = new Map(); sock.addEventListener('message', (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m); });
const send = (method, params = {}) => new Promise((r) => { const id = ++n; wait.set(id, r); sock.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
await send('Page.navigate', { url: 'http://localhost:4175/tools/banner.html' });
for (let i = 0; i < 60 && (await run('document.body?.dataset.ready')) !== '1'; i++) await sleep(250);
const png = await run("draw(0), document.getElementById('bn').toDataURL('image/png').split(',')[1]"), v = await run('makeGif()');
writeFileSync(root + 'media/banner-info.png', Buffer.from(png, 'base64')); writeFileSync(root + 'media/banner-info.gif', Buffer.from(v.b64, 'base64'));
console.log(`저장: media/banner-info.gif (600×120, ${v.frames}장면, ${v.secs}초, ${Math.round(v.size / 1024)}KB) · media/banner-info.png (첫 장면)`);
await send('Browser.close'); p.kill(); process.exit(0);
