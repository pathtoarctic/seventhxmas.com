// LP 재킷 굽기: 미리보기를 켠 채로 `node tools/make-covers.mjs` → tools/lp/cover.html의 네 장을 media/lp/이름.webp로 저장한다.
import { spawn } from 'node:child_process'; import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'lp-')), port = 9477, wait = (m) => new Promise((r) => setTimeout(r, m));
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let url; for (let i = 0; i < 50 && !url; i++) { await wait(200); try { url = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* 아직 */ } }
const ws = new WebSocket(url), got = new Map(); let n = 0; await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); got.get(m.id)?.(m.result); });
const cmd = (method, params = {}) => new Promise((r) => { got.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
await cmd('Emulation.setDeviceMetricsOverride', { width: 1200, height: 4800, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: `${process.env.HUB || 'http://localhost:4175'}/tools/lp/cover.html` });
for (let i = 0; i < 60; i++) { await wait(200); if ((await cmd('Runtime.evaluate', { expression: 'document.title' }))?.result?.value === 'ok') break; }
for (const [i, id] of ['lucky', 'arctic', 'chronic', 'radio'].entries()) { const { data } = await cmd('Page.captureScreenshot', { format: 'webp', quality: 86, clip: { x: 0, y: i * 1200, width: 1200, height: 1200, scale: 1 } }); const b = Buffer.from(data, 'base64'); writeFileSync(`media/lp/${id}.webp`, b); console.log(id, Math.round(b.length / 1024), 'KB'); }
cmd('Browser.close'); await wait(500); chrome.kill(); try { rmSync(dir, { recursive: true, force: true }); } catch { /* 크롬이 아직 잡고 있으면 그대로 */ }
process.exit(0);
