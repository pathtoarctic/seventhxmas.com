// 작은 그림 굽기: 미리보기를 켠 채로 `node tools/make-thumbs.mjs` → media/polaroid·poster·lp·scratch의 이름.webp마다 이름-s.webp를 만든다. 구성품의 폴라로이드, 필름, 긁는 카드에 쓴다.
import { spawn } from 'node:child_process'; import { mkdtempSync, readdirSync, writeFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'lp-')), port = 9478, wait = (m) => new Promise((r) => setTimeout(r, m));
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let url; for (let i = 0; i < 50 && !url; i++) { await wait(200); try { url = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* 아직 */ } }
const ws = new WebSocket(url), got = new Map(); let n = 0; await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); got.get(m.id)?.(m.result); });
const cmd = (method, params = {}) => new Promise((r) => { got.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const at = process.env.HUB || 'http://localhost:4175'; await cmd('Page.navigate', { url: `${at}/tools/lp/cover.html` }); await wait(600);
for (const [dir, W] of [['polaroid', 420], ['poster', 560], ['lp', 480], ['scratch', 720]]) for (const f of readdirSync(`media/${dir}`).filter((x) => /\.webp$/.test(x) && !/-s\.webp$/.test(x))) {
  const { result } = await cmd('Runtime.evaluate', { awaitPromise: true, expression: `(async () => { const i = new Image(); i.src = '${at}/media/${dir}/${f}'; await i.decode(); const c = document.createElement('canvas'); c.width = ${W}; c.height = Math.round(${W} * i.naturalHeight / i.naturalWidth); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .84); })()` });
  const b = Buffer.from(result.value.split(',')[1], 'base64'); writeFileSync(`media/${dir}/${f.replace('.webp', '-s.webp')}`, b); console.log(dir, f, Math.round(b.length / 1024), 'KB');
}
cmd('Browser.close'); await wait(500); chrome.kill(); try { rmSync(dir, { recursive: true, force: true }); } catch { /* 크롬이 아직 잡고 있으면 그대로 */ }
process.exit(0);
