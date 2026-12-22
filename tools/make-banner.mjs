// media/banner-info.png 만들기: 미리보기 서버(포트 4175)가 켜져 있을 때, 크롬으로 tools/banner.html을 찍는다.
// 쓰는 법(hub 폴더에서): node tools/make-banner.mjs [크롬 경로]
// 움직이는 배너(커튼이 천천히 닫힘): node tools/make-banner.mjs --gif  → media/banner-info.gif
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2), gif = args.includes('--gif');
const chrome = args.find((a) => !a.startsWith('--')) || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(existsSync);
const dir = mkdtempSync(join(tmpdir(), 'hub-banner-'));
const p = spawn(chrome, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${dir}`, '--window-size=600,120', '--hide-scrollbars', 'about:blank']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 40 && !ws; i++) { await sleep(250); try { const l = await (await fetch('http://127.0.0.1:9333/json')).json(); ws = l.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
const sock = new WebSocket(ws); await new Promise((r) => sock.addEventListener('open', r));
let n = 0; const wait = new Map(); sock.addEventListener('message', (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m); });
const send = (method, params = {}) => new Promise((r) => { const id = ++n; wait.set(id, r); sock.send(JSON.stringify({ id, method, params })); });
await send('Emulation.setDeviceMetricsOverride', { width: 600, height: 120, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://localhost:4175/tools/banner.html' + (gif ? '?gif' + (args.find((a) => a.startsWith('--q='))?.slice(4).replace(/^/, '&') || '') : '') });
for (let i = 0; i < 60; i++) { await sleep(250); const r = await send('Runtime.evaluate', { expression: 'document.body?.dataset.ready', returnByValue: true }); if (r.result?.result?.value === '1') break; }
await sleep(500);
if (gif) {
  // 제목만 투명 바탕으로 한 장 찍어서, 커튼 장면마다 얹는다
  await send('Runtime.evaluate', { expression: `document.querySelector('#bn canvas').style.visibility='hidden'; document.querySelector('.grain').style.display='none'; document.documentElement.style.background=document.body.style.background=document.getElementById('bn').style.background='transparent'` });
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const layer = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 600, height: 120, scale: 1 } });
  await send('Runtime.evaluate', { expression: `document.querySelector('#bn canvas').style.visibility=''` });
  const r = await send('Runtime.evaluate', { expression: `makeGif('data:image/png;base64,${layer.result.data}')`, awaitPromise: true, returnByValue: true });
  const v = r.result?.result?.value;
  if (!v) { console.error(r.result?.exceptionDetails?.exception?.description || r); sock.close(); p.kill(); process.exit(1); }
  writeFileSync(root + 'media/banner-info.gif', Buffer.from(v.b64, 'base64'));
  console.log(`저장: media/banner-info.gif (600×120, ${v.frames}장면, ${Math.round(v.size / 1024)}KB, 200×40로 걸어요)`); if (args.includes("--sizes")) console.log(v.sizes);
  sock.close(); p.kill(); process.exit(0);
}
const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 600, height: 120, scale: 1 } });
writeFileSync(root + 'media/banner-info.png', Buffer.from(shot.result.data, 'base64'));
console.log('저장: media/banner-info.png (600×120, 200×40로 걸어요)');
sock.close(); p.kill();
