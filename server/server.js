// Fasal Fiesta - Node.js API gateway: email accounts, per-user SQLite history, static dashboard,
// and a proxy to the C++ machine-learning engine (started automatically).
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { spawn, spawnSync } = require('child_process');
const db = require('./db');

const PORT = +process.env.PORT || 3000;
const ENGINE_PORT = +process.env.ENGINE_PORT || 8081;
const ENGINE_URL = process.env.ENGINE_URL || `http://127.0.0.1:${ENGINE_PORT}`;
const samplesFile = path.join(__dirname, 'samples.json');
const SAMPLES = fs.existsSync(samplesFile) ? JSON.parse(fs.readFileSync(samplesFile, 'utf8')) : [];

// ---------- C++ engine process ----------
let engineProc = null;
function findCompiler() {
  const candidates = process.platform === 'win32' ? ['g++'] : ['g++', 'c++'];
  for (const candidate of candidates) {
    if (spawnSync(candidate, ['--version'], { stdio: 'ignore' }).status === 0) return candidate;
  }
  return null;
}

function buildEngine() {
  const dir = path.join(__dirname, '..', 'engine');
  const exe = path.join(dir, process.platform === 'win32' ? 'fasalfiesta.exe' : 'fasalfiesta');
  const compiler = findCompiler();
  if (!compiler) throw new Error('A C++17 compiler was not found. Install g++ and ensure it is on PATH.');
  const args = ['-std=c++17', '-O2', '-pthread', '-Isrc', '-Ithird_party', 'src/main.cpp', '-o', exe];
  if (process.platform === 'win32') {
    args.splice(5, 0, '-D_WIN32_WINNT=0x0A00', '-DNOMINMAX');
    args.push('-lws2_32');
  }
  console.log(`Building C++ engine with ${compiler}...`);
  return new Promise((resolve, reject) => {
    const build = spawn(compiler, args, { cwd: dir, stdio: 'inherit' });
    build.on('error', reject);
    build.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`C++ engine build failed with exit code ${code}`)));
  });
}

async function waitForEngine() {
  for (let i = 0; i < 120; i++) {
    const r = await engine('/api/options', {}, 1000);
    if (r.ok) return r;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`C++ engine did not become reachable at ${ENGINE_URL}`);
}

async function startEngine() {
  if (process.env.ENGINE_URL) {
    console.log('Using external engine at', ENGINE_URL);
    await waitForEngine();
    console.log('C++ engine connected at', ENGINE_URL);
    return;
  }
  const dir = path.join(__dirname, '..', 'engine');
  const exe = path.join(dir, process.platform === 'win32' ? 'fasalfiesta.exe' : 'fasalfiesta');
  if (!fs.existsSync(exe)) await buildEngine();
  if (!fs.existsSync(exe)) throw new Error(`C++ engine executable was not created at ${exe}`);
  engineProc = spawn(exe, ['--port', String(ENGINE_PORT)], { cwd: dir, stdio: 'inherit' });
  engineProc.on('error', (e) => console.error('Could not launch C++ engine:', e.message));
  engineProc.on('exit', (code) => { console.warn('C++ engine exited with code', code); engineProc = null; });
  const r = await waitForEngine();
  if (!(r.json.version >= 3)) console.warn('\n[!] Your C++ engine is outdated. Delete engine/fasalfiesta(.exe) and run npm start again.\n');
  console.log('C++ engine connected at', ENGINE_URL);
}
const stopEngine = () => { if (engineProc) engineProc.kill(); };
process.on('exit', stopEngine);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { stopEngine(); process.exit(0); });

async function engine(p, opt = {}, timeout = 60000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(ENGINE_URL + p, { ...opt, signal: ctl.signal });
    const json = await r.json().catch(() => ({ error: 'Bad response from engine' }));
    return { ok: r.ok, status: r.status, json };
  } catch (e) {
    return { ok: false, status: 503, json: { code: 'engine_down', error: 'ML engine is not reachable yet. If you just started the app, wait ~15 seconds.' } };
  } finally { clearTimeout(timer); }
}

// ---------- auth helpers (no external deps: scrypt + random session tokens) ----------
const hashPw = (pw) => { const s = crypto.randomBytes(16); return s.toString('hex') + ':' + crypto.scryptSync(pw, s, 64).toString('hex'); };
const verifyPw = (pw, stored) => {
  if (!stored) return false;
  const [s, h] = stored.split(':');
  return crypto.timingSafeEqual(crypto.scryptSync(pw, Buffer.from(s, 'hex'), 64), Buffer.from(h, 'hex'));
};
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const fails = new Map();                                   // naive login rate limit: ip|email -> {n, t}
const limited = (k) => { const f = fails.get(k); return f && Date.now() - f.t < 15 * 60e3 && f.n >= 8; };
const noteFail = (k) => { const f = fails.get(k); fails.set(k, f && Date.now() - f.t < 15 * 60e3 ? { n: f.n + 1, t: f.t } : { n: 1, t: Date.now() }); };

function startSession(req, res, userId, days) {
  const token = crypto.randomBytes(32).toString('hex');
  db.createSession(sha(token), userId, days);
  res.setHeader('Set-Cookie', `ff_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${days * 86400}${req.secure ? '; Secure' : ''}`);
}
const tokenOf = (req) => (/(?:^|;\s*)ff_session=([a-f0-9]{64})/.exec(req.headers.cookie || '') || [])[1];
function auth(req, res, next) {
  const t = tokenOf(req); const u = t && db.sessionUser(sha(t));
  if (!u) return res.status(401).json({ code: 'unauthorized', error: 'Please log in' });
  req.user = u; next();
}
const bad = (res, status, code, error) => res.status(status).json({ code, error });
const prefsOf = (b) => ({ lang: b.lang === 'hi' ? 'hi' : 'en', theme: b.theme === 'light' ? 'light' : 'dark' });

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const json = express.json({ limit: '100kb' });

// ---------- public routes ----------
app.get('/api/health', async (req, res) => {
  const r = await engine('/api/options');
  const state = !r.ok ? 'offline' : r.json.version >= 3 ? 'online' : 'outdated';   // outdated = engine .exe built from older sources
  res.json({ server: 'ok', engine: state, storage: 'sqlite' });
});
app.get('/api/options', async (req, res) => { const r = await engine('/api/options'); res.status(r.status).json(r.json); });

app.post('/api/auth/signup', json, (req, res) => {
  const { name = '', email = '', password = '' } = req.body || {};
  const em = String(email).trim().toLowerCase(), nm = String(name).trim().slice(0, 60);
  if (!nm) return bad(res, 400, 'name_required', 'Enter your name');
  if (!EMAIL_RE.test(em)) return bad(res, 400, 'invalid_email', 'Enter a valid email address');
  if (String(password).length < 8) return bad(res, 400, 'weak_password', 'Password must be at least 8 characters');
  if (db.userByEmail(em)) return bad(res, 409, 'email_taken', 'This email is already registered');
  const id = db.createUser({ email: em, name: nm, pwHash: hashPw(String(password)), ...prefsOf(req.body) });
  startSession(req, res, id, 30);
  res.status(201).json({ user: db.pub(db.userById(id)) });
});
app.post('/api/auth/login', json, (req, res) => {
  const em = String((req.body || {}).email || '').trim().toLowerCase(), pw = String((req.body || {}).password || '');
  const key = req.ip + '|' + em;
  if (limited(key)) return bad(res, 429, 'too_many', 'Too many attempts. Try again in a few minutes.');
  const u = db.userByEmail(em);
  if (!u || !verifyPw(pw, u.pw_hash)) { noteFail(key); return bad(res, 401, 'bad_credentials', 'Incorrect email or password'); }
  fails.delete(key);
  startSession(req, res, u.id, 30);
  res.json({ user: db.pub(u) });
});
app.post('/api/auth/guest', json, (req, res) => {          // one-click demo account with sample history
  const id = db.createUser({ name: 'Guest', isGuest: 1, ...prefsOf(req.body || {}) });
  db.seedSamples(id, SAMPLES);
  startSession(req, res, id, 7);
  res.status(201).json({ user: db.pub(db.userById(id)) });
});
app.post('/api/auth/logout', (req, res) => {
  const t = tokenOf(req); if (t) db.deleteSession(sha(t));
  res.setHeader('Set-Cookie', 'ff_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  res.json({ ok: true });
});

// ---------- authenticated routes ----------
app.use('/api', auth);
app.get('/api/me', (req, res) => res.json({ user: db.pub(req.user) }));
app.put('/api/me/prefs', json, (req, res) => { db.setPrefs(req.user.id, prefsOf(req.body || {})); res.json({ user: db.pub(db.userById(req.user.id)) }); });
app.delete('/api/me', (req, res) => { db.deleteUser(req.user.id); res.setHeader('Set-Cookie', 'ff_session=; Path=/; Max-Age=0'); res.json({ ok: true }); });

function predictRoute(type, summarize, path = type) {
  return [json, async (req, res) => {
    const r = await engine('/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req.body) });
    if (r.ok && req.query.save !== '0') r.json.id = Number(db.add(req.user.id, type, summarize(r.json), req.body, r.json));
    res.status(r.status).json(r.json);
  }];
}
app.post('/api/yield', ...predictRoute('yield', (r) => `${r.crop} · ${r.yield.toFixed(2)} t/ha · ${r.fertilizer}`));
app.post('/api/recommend', ...predictRoute('advisor', (r) => `${r.results[0].crop} · Rs ${r.results[0].income}/ha`, 'recommend'));
app.post('/api/price', ...predictRoute('price', (r) => `${r.crop} · ${r.state} · Rs ${r.price}/q`));
app.post('/api/disease', express.raw({ type: 'multipart/form-data', limit: '12mb' }), async (req, res) => {
  if (!Buffer.isBuffer(req.body) || !req.body.length) return bad(res, 400, 'no_image', 'Upload a leaf image');
  const r = await engine('/api/disease', { method: 'POST', headers: { 'Content-Type': req.headers['content-type'] }, body: req.body });
  if (r.ok) r.json.id = Number(db.add(req.user.id, 'disease', `${r.json.disease} · ${Math.round(r.json.confidence * 100)}%`, {}, r.json));
  res.status(r.status).json(r.json);
});

// ---------- weather auto-fill (Open-Meteo: free, no API key; https://open-meteo.com) ----------
const GEO_URL = process.env.METEO_GEO || 'https://geocoding-api.open-meteo.com/v1/search';
const ARCHIVE_URL = process.env.METEO_ARCHIVE || 'https://archive-api.open-meteo.com/v1/archive';
async function getJson(url) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'FasalFiesta/2.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(tm); }
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const wcache = new Map();                                   // lat,lon -> weather summary (6 h)
async function weatherFor(lat, lon) {
  const key = lat.toFixed(2) + ',' + lon.toFixed(2), hit = wcache.get(key);
  if (hit && Date.now() - hit.t < 6 * 3600e3) return hit.v;
  const iso = (d) => d.toISOString().slice(0, 10), end = new Date(Date.now() - 7 * 864e5);   // archive lags ~5 days
  const s365 = new Date(end.getTime() - 364 * 864e5), s90 = new Date(end.getTime() - 89 * 864e5);
  const q = `latitude=${lat}&longitude=${lon}&timezone=auto`;
  const [daily, hourly] = await Promise.all([
    getJson(`${ARCHIVE_URL}?${q}&start_date=${iso(s365)}&end_date=${iso(end)}&daily=precipitation_sum,temperature_2m_mean`),
    getJson(`${ARCHIVE_URL}?${q}&start_date=${iso(s90)}&end_date=${iso(end)}&hourly=relative_humidity_2m`),
  ]);
  const rain = ((daily.daily || {}).precipitation_sum || []).filter(Number.isFinite);
  const temps = ((daily.daily || {}).temperature_2m_mean || []).filter(Number.isFinite).slice(-90);
  const rh = ((hourly.hourly || {}).relative_humidity_2m || []).filter(Number.isFinite);
  if (!rain.length || !temps.length || !rh.length) throw new Error('no data');
  const v = { temperature: +mean(temps).toFixed(1), humidity: Math.round(mean(rh)), rainfall: Math.round(rain.reduce((a, b) => a + b, 0)),
              period: { from: iso(s365), to: iso(end) }, source: 'Open-Meteo' };
  wcache.set(key, { t: Date.now(), v });
  return v;
}
app.get('/api/geocode', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2 || q.length > 80) return bad(res, 400, 'bad_request', 'Enter a place name');
  try {
    const j = await getJson(`${GEO_URL}?name=${encodeURIComponent(q)}&count=8&language=en&format=json`);
    const out = (j.results || []).map((r) => ({ name: r.name, admin1: r.admin1 || '', country: r.country || '', cc: r.country_code || '', lat: r.latitude, lon: r.longitude }));
    out.sort((a, b) => (b.cc === 'IN') - (a.cc === 'IN'));   // farmers: show Indian places first
    res.json(out.slice(0, 5));
  } catch (e) { bad(res, 502, 'weather_down', 'Weather service unreachable'); }
});
app.get('/api/weather', async (req, res) => {
  const lat = Number(req.query.lat), lon = Number(req.query.lon);
  if (!(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)) return bad(res, 400, 'bad_request', 'Invalid location');
  try { res.json(await weatherFor(lat, lon)); } catch (e) { bad(res, 502, 'weather_down', 'Could not fetch weather data'); }
});

app.get('/api/history', (req, res) => {
  const type = ['yield', 'advisor', 'disease', 'price'].includes(req.query.type) ? req.query.type : null;
  res.json(db.list(req.user.id, type, Math.min(+req.query.limit || 50, 200)));
});
app.delete('/api/history/:id', (req, res) => { db.remove(req.user.id, +req.params.id); res.json({ ok: true }); });
app.delete('/api/history', (req, res) => { db.clear(req.user.id); res.json({ ok: true }); });
app.get('/api/stats', (req, res) => res.json(db.stats(req.user.id)));

app.use(express.static(path.join(__dirname, '..', 'public')));
app.use((err, req, res, next) => bad(res, 400, 'bad_request', 'Bad request'));

app.listen(PORT, () => {
  console.log(`Fasal Fiesta dashboard: http://localhost:${PORT}`);
  startEngine().catch((e) => console.error('\n[!] C++ engine unavailable:', e.message));
  db.purge(); setInterval(() => db.purge(), 6 * 3600e3).unref();
});
