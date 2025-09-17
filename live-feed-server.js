// ...existing code...
const WebSocket = require('ws');
const puppeteer = require('puppeteer');

const wss = new WebSocket.Server({ port: 8080 });
console.log('Live feed WS server listening on ws://localhost:8080');

let browser = null;
let page = null;
let captureInterval = null;
let stopOnNoClientsTimeout = null;

async function startBrowser(targetUrl = '', openVisible = true) {
  if (browser) {
    console.log('Browser already running');
    return;
  }

  browser = await puppeteer.launch({
    headless: !openVisible,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--window-size=1280,720'
    ],
  });

  page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on('close', () => {
    console.log('Page closed');
    page = null;
    clearCaptureInterval();
  });

  page.on('error', (err) => {
    console.error('Page error', err);
  });

  try {
    await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 30000 });
    console.log('Browser started and navigated to', targetUrl);
  } catch (err) {
    console.warn('Navigation error', err.message || err);
  }

  startCaptureLoop();
}

function startCaptureLoop() {
  clearCaptureInterval();
  
  captureInterval = setInterval(async () => {
    try {
      if (!page || page.isClosed?.()) {
    
        clearCaptureInterval();
        return;
      }
      if (wss.clients.size === 0) {
   
        return;
      }
      const buf = await page.screenshot({ type: 'png', fullPage: false });
      const base64 = buf.toString('base64');
      wss.clients.forEach(ws => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(base64);
        }
      });
    } catch (err) {
      console.error('Screenshot error', err && err.message ? err.message : err);
     
      if (err && (err.message?.includes('Session closed') || err.message?.includes('Target closed'))) {
        clearCaptureInterval();
        page = null;
      }
    }
  }, 800);
}

function clearCaptureInterval() {
  if (captureInterval) {
    clearInterval(captureInterval);
    captureInterval = null;
  }
}

async function stopBrowser() {
  clearCaptureInterval();
  if (stopOnNoClientsTimeout) {
    clearTimeout(stopOnNoClientsTimeout);
    stopOnNoClientsTimeout = null;
  }
  if (page) {
    try { await page.close(); } catch(e){ console.warn('page.close failed', e.message || e); }
    page = null;
  }
  if (browser) {
    try { await browser.close(); } catch(e){ console.warn('browser.close failed', e.message || e); }
    browser = null;
  }
  console.log('Browser stopped');
}

wss.on('connection', ws => {
  console.log('Client connected, total clients:', wss.clients.size);
  ws.on('message', async raw => {
    try {
      const data = JSON.parse(raw.toString());
      if (data.action === 'start') {
        await startBrowser(data.url ||"", data.visible !== false);
      } else if (data.action === 'stop') {
        await stopBrowser();
      }
    } catch (e) {
      console.log('Non-JSON message or parse error - ignoring');
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected, remaining clients:', wss.clients.size);
    
    if (wss.clients.size === 0 && browser) {
      if (stopOnNoClientsTimeout) clearTimeout(stopOnNoClientsTimeout);
      stopOnNoClientsTimeout = setTimeout(() => {
        console.log('No clients for 30s — stopping browser to conserve resources');
        stopBrowser();
      }, 30000);
    }
  });

  ws.on('error', err => {
    console.warn('WS client error', err && err.message ? err.message : err);
  });
});


process.on('SIGINT', async () => {
  console.log('SIGINT received — shutting down');
  await stopBrowser();
  process.exit();
});