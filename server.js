const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');
const JavaScriptObfuscator = require('javascript-obfuscator');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));

// Server-private secrets (ephemeral fallback stays in-memory only)
const SESSION_SECRET = (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim())
  ? process.env.SESSION_SECRET.trim()
  : crypto.randomBytes(32).toString('hex');
const ASSET_SIGNING_KEY = crypto.randomBytes(32);

// Persistent server-side admin credential store (never exposed statically)
const DATA_DIR = path.join(__dirname, '.data');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');
const DEFAULT_ADMIN_EMAIL = 'ssrdevelopers@gmail.com';
const DEFAULT_ADMIN_NAME = 'SSR Developers Admin';

const activeTokens = new Set();
const revokedTokens = new Set();

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readAdminAuthRecord() {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (err) {
    return null;
  }
}

function writeAdminAuthRecord(record) {
  ensureDataDir();
  fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), { encoding: 'utf8', mode: 0o600 });
}

function hashPasswordScrypt(password, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPasswordScrypt(password, salt, expectedHashHex) {
  if (!password || !salt || !expectedHashHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyConstantTimeString(input, expected) {
  const a = crypto.createHash('sha256').update(String(input || '')).digest();
  const b = crypto.createHash('sha256').update(String(expected || '')).digest();
  return crypto.timingSafeEqual(a, b);
}

function signAdminSessionToken(email) {
  const payloadObj = {
    sub: email,
    iat: Date.now(),
    exp: Date.now() + 12 * 60 * 60 * 1000,
    jti: crypto.randomBytes(12).toString('hex')
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  const token = `${payloadB64}.${sig}`;
  activeTokens.add(token);
  return token;
}

function verifyAdminSessionToken(token) {
  if (!token || typeof token !== 'string' || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload || !payload.exp || payload.exp < Date.now()) {
      activeTokens.delete(token);
      return null;
    }
    return payload;
  } catch (err) {
    return null;
  }
}

function parseCookies(req) {
  const header = String(req.headers.cookie || '');
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch (e) {
      cookies[key] = val;
    }
  }
  return cookies;
}

function setAdminSessionCookie(res, token) {
  res.cookie('useas_admin', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
    maxAge: 12 * 60 * 60 * 1000
  });
}

function clearAdminSessionCookie(res) {
  res.clearCookie('useas_admin', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/'
  });
}

function verifyMutationCsrf(req) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return true;
  if (String(req.headers['x-requested-with'] || '') === 'UseasAdmin') return true;
  const origin = String(req.headers.origin || '');
  const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (!origin || !expectedHost) return false;
  try {
    return new URL(origin).host === expectedHost;
  } catch (e) {
    return false;
  }
}

function requireAdminAuth(req, res, next) {
  const authHeader = String(req.headers.authorization || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const bearerToken = match ? match[1].trim() : '';
  if (bearerToken) {
    const payload = verifyAdminSessionToken(bearerToken);
    if (!payload) {
      return res.status(401).json({ success: false, error: 'Unauthorized Access. Please sign in as administrator.' });
    }
    req.adminToken = bearerToken;
    req.adminSession = payload;
    return next();
  }

  const cookies = parseCookies(req);
  const cookieToken = cookies.useas_admin || '';
  const cookiePayload = verifyAdminSessionToken(cookieToken);
  if (!cookiePayload || !verifyMutationCsrf(req)) {
    return res.status(401).json({ success: false, error: 'Unauthorized Access. Please sign in as administrator.' });
  }
  req.adminToken = cookieToken;
  req.adminSession = cookiePayload;
  return next();
}

function getEnvAdminPassword() {
  const val = process.env.ADMIN_PASSWORD;
  return (typeof val === 'string' && val.trim() !== '') ? val : '';
}

// ==================== SECURITY & ANTI-INSPECTION HELPERS ====================

function isBrowserDirectNavigation(req) {
  const dest = String(req.headers['sec-fetch-dest'] || '').toLowerCase();
  const mode = String(req.headers['sec-fetch-mode'] || '').toLowerCase();
  const accept = String(req.headers.accept || '').toLowerCase();
  if (dest === 'document' || mode === 'navigate') return true;
  if (accept.includes('text/html')) return true;
  return false;
}

function sendUnauthorized(res, preferHtml = false) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (preferHtml) {
    return res.status(403).type('text/html; charset=utf-8').send(
      '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unauthorized Access</title>' +
      '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0f172a;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;}' +
      '.box{background:rgba(30,41,59,.92);border:1px solid rgba(239,68,68,.45);padding:2.25rem 2.5rem;border-radius:18px;text-align:center;max-width:420px;box-shadow:0 24px 48px rgba(0,0,0,.4);}' +
      'h1{margin:0 0 .5rem;font-size:1.55rem;color:#fca5a5;}p{margin:0;color:#cbd5e1;font-size:.95rem;line-height:1.5;}</style></head>' +
      '<body><div class="box"><h1>Unauthorized Access</h1><p>Direct access to application source code and internal resources is forbidden.</p></div></body></html>'
    );
  }
  return res.status(403).json({ status: 'error', message: 'Unauthorized Access' });
}

function signAssetToken(assetId, ttlMs = 6 * 60 * 60 * 1000) {
  const exp = Date.now() + ttlMs;
  const data = `${assetId}:${exp}`;
  const sig = crypto.createHmac('sha256', ASSET_SIGNING_KEY).update(data).digest('base64url');
  return `${exp}.${sig}`;
}

function verifyAssetToken(assetId, tokenStr) {
  if (!tokenStr || typeof tokenStr !== 'string') return false;
  const parts = tokenStr.split('.');
  if (parts.length !== 2) return false;
  const [expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expectedSig = crypto.createHmac('sha256', ASSET_SIGNING_KEY).update(`${assetId}:${expStr}`).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ==================== BUILD OBFUSCATED & MINIFIED ASSET MAP ====================

const ASSET_DEFINITIONS = [
  { orig: 'styles.css', opaqueId: 'c9f1a2.css', contentType: 'text/css; charset=utf-8', mode: 'css' },
  { orig: 'lottie.min.js', opaqueId: 'm3d5a8.js', contentType: 'application/javascript; charset=utf-8', mode: 'js-minify' },
  { orig: 'animations/no-item-found.js', opaqueId: 'n7b2c4.js', contentType: 'application/javascript; charset=utf-8', mode: 'js-minify' },
  { orig: 'animations/locked.js', opaqueId: 'k9a1d6.js', contentType: 'application/javascript; charset=utf-8', mode: 'js-minify' },
  { orig: 'firebase-config.js', opaqueId: 'e1f9b7.js', contentType: 'application/javascript; charset=utf-8', mode: 'js-esm-minify' },
  { orig: 'store.js', opaqueId: 'b4e8d1.js', contentType: 'application/javascript; charset=utf-8', mode: 'js-obfuscate' },
  { orig: 'app.js', opaqueId: 'f2a7c9.js', contentType: 'application/javascript; charset=utf-8', mode: 'js-obfuscate' },
  { orig: 'admin.js', opaqueId: 'd8e3b1.js', contentType: 'application/javascript; charset=utf-8', mode: 'js-obfuscate' },
  { orig: 'exam.js', opaqueId: 'a6c4e2.js', contentType: 'application/javascript; charset=utf-8', mode: 'js-obfuscate' }
];

const PROTECTED_ASSETS = new Map();
const ORIG_TO_OPAQUE = new Map();

function buildProtectedAssets() {
  for (const def of ASSET_DEFINITIONS) {
    const absPath = path.join(__dirname, def.orig);
    if (!fs.existsSync(absPath)) continue;
    const raw = fs.readFileSync(absPath, 'utf8');
    let output = raw;

    if (def.mode === 'css') {
      output = esbuild.transformSync(raw, { loader: 'css', minify: true, legalComments: 'none' }).code;
    } else if (def.mode === 'js-minify') {
      output = esbuild.transformSync(raw, { loader: 'js', minify: true, legalComments: 'none' }).code;
    } else if (def.mode === 'js-esm-minify') {
      output = esbuild.transformSync(raw, { loader: 'js', format: 'esm', minify: true, legalComments: 'none' }).code;
    } else if (def.mode === 'js-obfuscate') {
      const minified = esbuild.transformSync(raw, { loader: 'js', minify: true, legalComments: 'none' }).code;
      output = JavaScriptObfuscator.obfuscate(minified, {
        compact: true,
        controlFlowFlattening: false,
        deadCodeInjection: false,
        identifierNamesGenerator: 'hexadecimal',
        renameGlobals: false,
        simplify: true,
        splitStrings: true,
        splitStringsChunkLength: 8,
        stringArray: true,
        stringArrayEncoding: ['rc4'],
        stringArrayThreshold: 0.75,
        transformObjectKeys: false,
        unicodeEscapeSequence: false
      }).getObfuscatedCode();
    }

    PROTECTED_ASSETS.set(def.opaqueId, {
      contentType: def.contentType,
      body: Buffer.from(output, 'utf8')
    });
    ORIG_TO_OPAQUE.set(def.orig, def.opaqueId);
  }
}

buildProtectedAssets();

function renderProtectedHtml(htmlFilename) {
  const absHtml = path.join(__dirname, htmlFilename);
  let html = fs.readFileSync(absHtml, 'utf8');

  // Strip HTML comments so internal structure hints do not appear in view-source
  html = html.replace(/<!--[\s\S]*?-->/g, '');

  for (const [origPath, opaqueId] of ORIG_TO_OPAQUE.entries()) {
    const token = signAssetToken(opaqueId);
    const signedUrl = `/_assets/${opaqueId}?t=${encodeURIComponent(token)}`;
    const escapedOrig = origPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const attrRegex = new RegExp(`(href|src)=["']${escapedOrig}["']`, 'g');
    html = html.replace(attrRegex, `$1="${signedUrl}"`);
  }
  return html;
}

// ==================== API ROUTES ====================

app.get('/api/firebase-config', (req, res) => {
  const apiKey = process.env.FIREBASE_API_KEY || '';
  if (!apiKey) {
    return res.json({ configured: false });
  }

  return res.json({
    configured: true,
    config: {
      apiKey,
      authDomain: process.env.FIREBASE_AUTH_DOMAIN || '',
      databaseURL: process.env.FIREBASE_DATABASE_URL || '',
      projectId: process.env.FIREBASE_PROJECT_ID || '',
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
      messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
      appId: process.env.FIREBASE_APP_ID || '',
      measurementId: process.env.FIREBASE_MEASUREMENT_ID || ''
    }
  });
});

app.get('/api/admin/status', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const envPass = getEnvAdminPassword();
  const record = readAdminAuthRecord();
  return res.json({
    passwordConfigured: Boolean(envPass),
    claimed: Boolean(envPass || (record && record.passwordHash)),
    defaultEmail: (record && record.email) || DEFAULT_ADMIN_EMAIL,
    defaultName: (record && record.name) || DEFAULT_ADMIN_NAME
  });
});

app.get('/api/admin/verify', requireAdminAuth, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const record = readAdminAuthRecord();
  return res.json({
    valid: true,
    token: req.adminToken,
    profile: {
      email: (record && record.email) || DEFAULT_ADMIN_EMAIL,
      name: (record && record.name) || DEFAULT_ADMIN_NAME,
      photo: (record && record.photo) || ''
    }
  });
});

app.post('/api/admin/claim', (req, res) => {
  const envPass = getEnvAdminPassword();
  const existing = readAdminAuthRecord();
  if (envPass || (existing && existing.passwordHash)) {
    return res.status(409).json({
      success: false,
      error: 'Admin password is already claimed. Please log in with your password.'
    });
  }

  const identifier = String((req.body && req.body.identifier) || '').trim();
  const password = String((req.body && req.body.password) || '');
  if (!password || password.length < 6) {
    return res.status(400).json({
      success: false,
      error: 'Please choose an admin password with at least 6 characters.'
    });
  }

  const email = identifier.includes('@') ? identifier : DEFAULT_ADMIN_EMAIL;
  const name = (!identifier.includes('@') && identifier) ? identifier : DEFAULT_ADMIN_NAME;
  const { salt, hash } = hashPasswordScrypt(password);

  const record = {
    email,
    name,
    photo: '',
    salt,
    passwordHash: hash,
    claimedAt: Date.now()
  };
  writeAdminAuthRecord(record);

  const token = signAdminSessionToken(email);
  setAdminSessionCookie(res, token);
  return res.json({
    success: true,
    token,
    profile: { email: record.email, name: record.name, photo: record.photo }
  });
});

app.post('/api/admin/login', (req, res) => {
  const envPass = getEnvAdminPassword();
  const record = readAdminAuthRecord();

  if (!envPass && !(record && record.passwordHash)) {
    return res.status(403).json({
      success: false,
      error: 'Admin console has not been claimed yet. Set your password to continue.'
    });
  }

  const identifier = String((req.body && req.body.identifier) || '').trim().toLowerCase();
  const password = String((req.body && req.body.password) || '');
  const expectedEmail = ((record && record.email) || DEFAULT_ADMIN_EMAIL).toLowerCase();
  const expectedName = ((record && record.name) || DEFAULT_ADMIN_NAME).toLowerCase();

  const idMatch = identifier === expectedEmail || identifier === expectedName || identifier === 'admin';
  const passMatch = envPass
    ? verifyConstantTimeString(password, envPass)
    : verifyPasswordScrypt(password, record.salt, record.passwordHash);

  if (!idMatch || !passMatch) {
    return res.status(401).json({
      success: false,
      error: 'Invalid Admin Email/Name or Password!'
    });
  }

  const token = signAdminSessionToken(expectedEmail);
  setAdminSessionCookie(res, token);
  return res.json({
    success: true,
    token,
    profile: {
      email: (record && record.email) || DEFAULT_ADMIN_EMAIL,
      name: (record && record.name) || DEFAULT_ADMIN_NAME,
      photo: (record && record.photo) || ''
    }
  });
});

app.post('/api/admin/profile', requireAdminAuth, (req, res) => {
  const email = String((req.body && req.body.email) || '').trim();
  const name = String((req.body && req.body.name) || '').trim();
  const photo = (req.body && typeof req.body.photo === 'string') ? req.body.photo : undefined;
  const newPassword = (req.body && typeof req.body.password === 'string') ? req.body.password : '';

  if (!email || !name) {
    return res.status(400).json({ success: false, error: 'Admin email and display name are required.' });
  }

  const envPass = getEnvAdminPassword();
  if (newPassword) {
    if (envPass) {
      return res.status(400).json({
        success: false,
        error: 'Password is managed by the ADMIN_PASSWORD environment secret.'
      });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters long.'
      });
    }
  }

  const existing = readAdminAuthRecord() || {
    email: DEFAULT_ADMIN_EMAIL,
    name: DEFAULT_ADMIN_NAME,
    photo: ''
  };

  existing.email = email;
  existing.name = name;
  if (photo !== undefined) existing.photo = photo;
  if (newPassword) {
    const { salt, hash } = hashPasswordScrypt(newPassword);
    existing.salt = salt;
    existing.passwordHash = hash;
  }
  existing.updatedAt = Date.now();
  writeAdminAuthRecord(existing);

  return res.json({
    success: true,
    profile: { email: existing.email, name: existing.name, photo: existing.photo || '' }
  });
});

app.post('/api/admin/logout', requireAdminAuth, (req, res) => {
  if (req.adminToken) {
    activeTokens.delete(req.adminToken);
    revokedTokens.add(req.adminToken);
  }
  clearAdminSessionCookie(res);
  return res.json({ success: true });
});

app.get('/api/abhyas/student/:sucCode', async (req, res) => {
  const rawInput = String(req.params.sucCode || '').trim();
  const digitsOnly = rawInput.replace(/\D/g, '');
  if (digitsOnly.length < 10) {
    return res.status(400).json({
      status: 'error',
      message: 'Please enter a valid 10-digit Abhyas SUC number.'
    });
  }
  const sucCode = digitsOnly.slice(-10);

  const headers = {
    'User-Agent': 'Mozilla/5.0',
    'Accept': 'application/json'
  };

  const fetchJsonWithTimeout = async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const resp = await fetch(url, {
        method: 'GET',
        headers,
        signal: controller.signal
      });
      if (!resp.ok) return null;
      return await resp.json();
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    const [regPayload, msPayload] = await Promise.all([
      fetchJsonWithTimeout(`https://analysis.aditya.ac.in/aep/api/studentreg/getbyid/${encodeURIComponent(sucCode)}`),
      fetchJsonWithTimeout(`https://touchstone.aditya.ac.in/degree/v23/touchstoneapi/milestones/${encodeURIComponent(sucCode)}`)
    ]);

    let name = '';
    let suc = '';
    let email = '';
    let group = '';

    const regRec = Array.isArray(regPayload) ? regPayload[0] : (regPayload && typeof regPayload === 'object' ? regPayload : null);
    if (regRec) {
      const info = Array.isArray(regRec.studentinfo) && regRec.studentinfo[0] ? regRec.studentinfo[0] : {};
      name = String(info.student_name || regRec.studentname || regRec.student_name || regRec.name || '').trim();
      suc = String(info.student_no || regRec.suc || regRec.student_no || '').trim();
      email = String(info.email || regRec.studentemail || regRec.email || '').trim().toLowerCase();
      group = String(info.section_name || info.section || regRec.section_name || regRec.section || info.group || regRec.group || info.course_name || '').trim();
    }

    const msRec = Array.isArray(msPayload) ? msPayload[0] : (msPayload && typeof msPayload === 'object' ? msPayload : null);
    if (msRec) {
      if (!name) name = String(msRec.studentname || msRec.student_name || msRec.name || '').trim();
      if (!suc) suc = String(msRec.suc || msRec.student_no || '').trim();
      if (!email) email = String(msRec.studentemail || msRec.email || '').trim().toLowerCase();
      if (!group) group = String(msRec.section || msRec.section_name || msRec.group || '').trim();
    }

    if (name || suc || email || group) {
      return res.json({
        status: 'success',
        data: {
          name,
          sucCode: suc || sucCode,
          email,
          group
        }
      });
    }

    return res.status(404).json({
      status: 'error',
      message: `No student records found for SUC Code: ${sucCode}. Please check your code.`
    });
  } catch (err) {
    return res.status(502).json({
      status: 'error',
      message: 'Unable to reach student verification service right now. Please try again.'
    });
  }
});

// ==================== PROTECTED OPAQUE ASSET ENDPOINT ====================

app.get('/_assets/:assetId', (req, res) => {
  // Block "Open in new tab", double-click navigation, and direct URL bar loads
  if (isBrowserDirectNavigation(req)) {
    return sendUnauthorized(res, true);
  }

  const assetId = String(req.params.assetId || '');
  const token = String(req.query.t || '');
  if (!verifyAssetToken(assetId, token)) {
    return sendUnauthorized(res, false);
  }

  const asset = PROTECTED_ASSETS.get(assetId);
  if (!asset) {
    return sendUnauthorized(res, false);
  }

  res.setHeader('Content-Type', asset.contentType);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  return res.send(asset.body);
});

// Protected media / JSON assets (blocked on direct browser tab navigation)
app.get('/abhyas-logo.png', (req, res) => {
  if (isBrowserDirectNavigation(req)) {
    return sendUnauthorized(res, true);
  }
  const logoPath = path.join(__dirname, 'abhyas-logo.png');
  if (!fs.existsSync(logoPath)) return res.status(404).end();
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(logoPath);
});

const IMAGES_DIR = path.resolve(__dirname, 'src', 'assets', 'images');
app.get('/src/assets/images/:filename', (req, res) => {
  if (isBrowserDirectNavigation(req)) {
    return sendUnauthorized(res, true);
  }
  const safeName = path.basename(String(req.params.filename || ''));
  const resolved = path.resolve(IMAGES_DIR, safeName);
  if (!resolved.startsWith(IMAGES_DIR + path.sep) || !fs.existsSync(resolved)) {
    return sendUnauthorized(res, false);
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(resolved);
});

const ALLOWED_ANIMATION_JSON = new Set(['no-item-found.json', 'Locked.json']);
const ANIMATIONS_DIR = path.resolve(__dirname, 'animations');
app.get('/animations/:filename', (req, res) => {
  if (isBrowserDirectNavigation(req)) {
    return sendUnauthorized(res, true);
  }
  const safeName = path.basename(String(req.params.filename || ''));
  if (!ALLOWED_ANIMATION_JSON.has(safeName)) {
    return sendUnauthorized(res, false);
  }
  const resolved = path.resolve(ANIMATIONS_DIR, safeName);
  if (!resolved.startsWith(ANIMATIONS_DIR + path.sep) || !fs.existsSync(resolved)) {
    return sendUnauthorized(res, false);
  }
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.sendFile(resolved);
});

// ==================== HTML ENTRY POINTS ====================

function serveProtectedPage(htmlFile) {
  return (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(renderProtectedHtml(htmlFile));
  };
}

app.get(['/', '/index.html'], serveProtectedPage('index.html'));
app.get(['/admin', '/admin.html'], serveProtectedPage('admin.html'));
app.get(['/exam', '/exam.html'], serveProtectedPage('exam.html'));

// Block any direct access to raw JS, CSS, JSON, Markdown, env, or config files
app.use((req, res) => {
  return sendUnauthorized(res, isBrowserDirectNavigation(req));
});

app.listen(PORT, HOST, () => {
  console.log(`useas Courses server listening at http://${HOST}:${PORT}`);
});
