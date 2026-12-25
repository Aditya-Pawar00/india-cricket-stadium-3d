// Zero-dependency headless Edge/Chrome CDP screenshotter for:
//   1) Exact 16:9 ?clay reference shots -> clay/*.png (for Nano Banana image-to-image!)
//   2) Live 3D beauty renders -> clay/preview-*.png (for visual QA!)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const CLAY_DIR = path.join(ROOT, 'clay');
fs.mkdirSync(CLAY_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

function findBrowser() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  return candidates.find((p) => fs.existsSync(p));
}

async function waitForPort(url, timeoutMs = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('CDP endpoint did not start in time');
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.pending = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    this.ws.close();
  }
}

const VIEWS = [
  ['overview', 'overview-clay.png'],
  ['pavilion', 'view-pavilion-clay.png'],
  ['club_lower', 'view-club-lower-clay.png'],
  ['lower_end', 'view-lower-end-clay.png'],
  ['upper_side', 'view-upper-side-clay.png'],
  ['upper_end', 'view-upper-end-clay.png'],
  ['partial', 'view-partial-clay.png'],
  ['vip_skybox', 'view-vip-clay.png'],
];

const LIVE_PREVIEWS = [
  ['overview', 'preview-live-overview.png'],
  ['pavilion', 'preview-live-pavilion.png'],
  ['club_lower', 'preview-live-club.png'],
  ['spidercam', 'preview-live-spidercam.png'],
  ['vip_skybox', 'preview-live-vip.png'],
];

async function main() {
  const browserPath = findBrowser();
  if (!browserPath) throw new Error('No Chrome/Edge found');
  const srv = await startStaticServer();
  const port = srv.address().port;
  const debugPort = 9225;
  const userDataDir = path.join(ROOT, '.tmp-browser-profile');

  const proc = spawn(browserPath, [
    '--headless=new',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1920,1080',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-gpu-sandbox',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ], { stdio: 'ignore' });

  try {
    const targets = await waitForPort(`http://127.0.0.1:${debugPort}/json/list`);
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    const cdp = new CDP(pageTarget.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const evalJs = async (expression) => {
      const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) {
        console.error('JS exception:', JSON.stringify(r.exceptionDetails));
      }
      return r.result?.value;
    };

    // 1) Navigate to ?clay&export=1 and capture exact 1920x1080 clay references!
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/?clay=1&export=1` });
    for (let i = 0; i < 40; i++) {
      const ready = await evalJs('Boolean(window.__STADIUM_API__)');
      if (ready) break;
      await new Promise((r) => setTimeout(r, 300));
    }
    await new Promise((r) => setTimeout(r, 1200));

    for (const [viewId, fname] of VIEWS) {
      await evalJs(`window.__STADIUM_API__.setView('${viewId}')`);
      await new Promise((r) => setTimeout(r, 350));
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(CLAY_DIR, fname), Buffer.from(shot.data, 'base64'));
      console.log('Captured clay:', fname);
    }

    // 2) Navigate to live 3D mode (with UI) and capture beauty previews for visual QA!
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
    for (let i = 0; i < 40; i++) {
      const ready = await evalJs('Boolean(window.__STADIUM_API__)');
      if (ready) break;
      await new Promise((r) => setTimeout(r, 300));
    }
    await new Promise((r) => setTimeout(r, 1500));

    for (const [viewId, fname] of LIVE_PREVIEWS) {
      await evalJs(`window.__STADIUM_API__.setView('${viewId}')`);
      await new Promise((r) => setTimeout(r, 650));
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(CLAY_DIR, fname), Buffer.from(shot.data, 'base64'));
      console.log('Captured live:', fname);
    }

    // 3) Capture interactive booking flow verification shots (hover glow, seat drawer, VIP flip)!
    await evalJs(`window.__STADIUM_API__.setView('overview'); window.__STADIUM_API__.hoverSection('119');`);
    await new Promise((r) => setTimeout(r, 550));
    fs.writeFileSync(path.join(CLAY_DIR, 'preview-hover.png'), Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    console.log('Captured flow: preview-hover.png');

    await evalJs(`window.__STADIUM_API__.openBlock('119');`);
    await new Promise((r) => setTimeout(r, 1500));
    fs.writeFileSync(path.join(CLAY_DIR, 'preview-seat-drawer.png'), Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    console.log('Captured flow: preview-seat-drawer.png');

    await evalJs(`window.__STADIUM_API__.openVipFlip();`);
    await new Promise((r) => setTimeout(r, 1600));
    fs.writeFileSync(path.join(CLAY_DIR, 'preview-vip-ticket.png'), Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    console.log('Captured flow: preview-vip-ticket.png');

    cdp.close();
  } finally {
    proc.kill();
    srv.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
