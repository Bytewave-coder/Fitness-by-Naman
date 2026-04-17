const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const ANALYTICS_FILE = path.join(DATA_DIR, 'analytics.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

function ensureAnalyticsStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(ANALYTICS_FILE)) {
    const seed = { visits: [], events: [] };
    fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(seed, null, 2));
  }
}

function readStore() {
  ensureAnalyticsStore();
  try {
    const raw = fs.readFileSync(ANALYTICS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return { visits: [], events: [] };
  }
}

function writeStore(payload) {
  fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(payload, null, 2));
}

function getBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e6) {
        req.socket.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function sendJson(res, code, payload) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function parseDeviceCategory(ua = '') {
  if (/mobile|android|iphone/i.test(ua)) return 'mobile';
  if (/ipad|tablet/i.test(ua)) return 'tablet';
  return 'desktop';
}

function getSummary(store) {
  const totalVisits = store.visits.length;
  const uniqueVisitors = new Set(store.visits.map((v) => `${v.ip}|${v.userAgent}`)).size;

  const deviceBreakdown = store.visits.reduce((acc, visit) => {
    acc[visit.deviceType] = (acc[visit.deviceType] || 0) + 1;
    return acc;
  }, {});

  const recentEvents = store.events.slice(-10).reverse();
  const topInteractions = store.events.reduce((acc, evt) => {
    acc[evt.eventType] = (acc[evt.eventType] || 0) + 1;
    return acc;
  }, {});

  return {
    totalVisits,
    uniqueVisitors,
    deviceBreakdown,
    topInteractions,
    recentEvents
  };
}

function serveStatic(req, res) {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  let pathname = parsedUrl.pathname;
  if (pathname === '/') pathname = '/index.html';

  const safePath = path.normalize(pathname).replace(/^([.][.][/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        sendJson(res, 404, { error: 'Not found' });
      } else {
        sendJson(res, 500, { error: 'Server error' });
      }
      return;
    }

    const ext = path.extname(filePath);
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'POST' && parsedUrl.pathname === '/api/analytics/visit') {
    try {
      const raw = await getBody(req);
      const payload = raw ? JSON.parse(raw) : {};
      const store = readStore();
      const userAgent = req.headers['user-agent'] || payload.userAgent || 'unknown';

      store.visits.push({
        timestamp: new Date().toISOString(),
        ip: req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown',
        deviceType: payload.deviceType || parseDeviceCategory(userAgent),
        browser: payload.browser || 'unknown',
        language: payload.language || 'unknown',
        timezone: payload.timezone || 'unknown',
        referrer: payload.referrer || 'direct',
        userAgent
      });

      writeStore(store);
      sendJson(res, 201, { ok: true });
    } catch (error) {
      sendJson(res, 400, { ok: false, message: 'Invalid payload' });
    }
    return;
  }

  if (req.method === 'POST' && parsedUrl.pathname === '/api/analytics/event') {
    try {
      const raw = await getBody(req);
      const payload = raw ? JSON.parse(raw) : {};
      const store = readStore();

      store.events.push({
        timestamp: new Date().toISOString(),
        eventType: payload.eventType || 'unknown_action',
        metadata: payload.metadata || {}
      });

      writeStore(store);
      sendJson(res, 201, { ok: true });
    } catch (error) {
      sendJson(res, 400, { ok: false, message: 'Invalid payload' });
    }
    return;
  }

  if (req.method === 'GET' && parsedUrl.pathname === '/api/analytics/summary') {
    const store = readStore();
    const summary = getSummary(store);
    sendJson(res, 200, summary);
    return;
  }

  serveStatic(req, res);
});

ensureAnalyticsStore();
server.listen(PORT, () => {
  console.log(`Fitness app running at http://localhost:${PORT}`);
});
