// SQLite storage (better-sqlite3): users, sessions and per-user analysis history.
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dir = process.env.DATA_DIR || path.join(__dirname, '..', 'storage');
fs.mkdirSync(dir, { recursive: true });
const ANALYSES_SQL = `CREATE TABLE IF NOT EXISTS analyses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('yield','advisor','disease','price')),
  summary TEXT NOT NULL,
  input TEXT,
  result TEXT NOT NULL,
  demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);`;
const db = new Database(path.join(dir, 'fasalfiesta.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  pw_hash TEXT,
  is_guest INTEGER NOT NULL DEFAULT 0,
  lang TEXT NOT NULL DEFAULT 'en',
  theme TEXT NOT NULL DEFAULT 'dark',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
`);
db.exec(ANALYSES_SQL);
// Upgrade databases created before the Crop Advisor existed (SQLite cannot alter a CHECK constraint, so rebuild the table).
const tableSql = (db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='analyses'").get() || {}).sql || '';
if (!tableSql.includes("'advisor'")) {
  db.pragma('foreign_keys = OFF');
  db.transaction(() => {
    db.exec('ALTER TABLE analyses RENAME TO analyses_old');
    db.exec(ANALYSES_SQL);
    db.exec('INSERT INTO analyses (id, user_id, type, summary, input, result, demo, created_at) SELECT id, user_id, type, summary, input, result, demo, created_at FROM analyses_old');
    db.exec('DROP TABLE analyses_old');
  })();
  db.pragma('foreign_keys = ON');
}
db.exec('CREATE INDEX IF NOT EXISTS idx_analyses_user ON analyses(user_id, id DESC)');

const parse = (r) => r && { ...r, input: JSON.parse(r.input || '{}'), result: JSON.parse(r.result) };
const insA = db.prepare(`INSERT INTO analyses (user_id, type, summary, input, result, demo, created_at)
                         VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))`);
const pub = (u) => u && { id: u.id, name: u.name, email: u.email, guest: !!u.is_guest, lang: u.lang, theme: u.theme };

module.exports = {
  pub,
  // ---- users & sessions
  createUser: ({ email = null, name, pwHash = null, isGuest = 0, lang = 'en', theme = 'dark' }) =>
    db.prepare('INSERT INTO users (email, name, pw_hash, is_guest, lang, theme) VALUES (?, ?, ?, ?, ?, ?)')
      .run(email, name, pwHash, isGuest, lang, theme).lastInsertRowid,
  userByEmail: (email) => db.prepare('SELECT * FROM users WHERE email = ?').get(email),
  userById: (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id),
  setPrefs(id, { lang, theme }) {
    if (lang) db.prepare('UPDATE users SET lang = ? WHERE id = ?').run(lang, id);
    if (theme) db.prepare('UPDATE users SET theme = ? WHERE id = ?').run(theme, id);
  },
  deleteUser: (id) => db.prepare('DELETE FROM users WHERE id = ?').run(id),
  createSession: (hash, userId, days) =>
    db.prepare(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', ?))`).run(hash, userId, `+${days} days`),
  sessionUser: (hash) => db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
                                     WHERE s.token_hash = ? AND s.expires_at > datetime('now')`).get(hash),
  deleteSession: (hash) => db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash),
  purge() {
    db.prepare(`DELETE FROM sessions WHERE expires_at <= datetime('now')`).run();
    db.prepare(`DELETE FROM users WHERE is_guest = 1 AND created_at < datetime('now','-7 days')`).run();
  },
  // ---- analyses (always scoped to one user)
  add(uid, type, summary, input, result, { demo = 0, hoursAgo = 0 } = {}) {
    return insA.run(uid, type, summary, JSON.stringify(input || {}), JSON.stringify(result), demo, `-${hoursAgo} hours`).lastInsertRowid;
  },
  seedSamples(uid, samples) {
    db.transaction(() => samples.forEach((s) => insA.run(uid, s.type, s.summary, JSON.stringify(s.input), JSON.stringify(s.result), 1, `-${s.hoursAgo} hours`)))();
  },
  list(uid, type, limit = 50) {
    const rows = type
      ? db.prepare('SELECT * FROM analyses WHERE user_id = ? AND type = ? ORDER BY id DESC LIMIT ?').all(uid, type, limit)
      : db.prepare('SELECT * FROM analyses WHERE user_id = ? ORDER BY id DESC LIMIT ?').all(uid, limit);
    return rows.map(parse);
  },
  remove: (uid, id) => db.prepare('DELETE FROM analyses WHERE id = ? AND user_id = ?').run(id, uid),
  clear: (uid) => db.prepare('DELETE FROM analyses WHERE user_id = ?').run(uid),
  stats(uid) {
    const q = (sql, ...a) => db.prepare(sql).all(uid, ...a);
    const counts = { yield: 0, advisor: 0, disease: 0, price: 0 };
    for (const r of q('SELECT type, COUNT(*) n FROM analyses WHERE user_id = ? GROUP BY type')) counts[r.type] = r.n;
    const byDay = Object.fromEntries(q(`SELECT date(created_at) d, COUNT(*) n FROM analyses
        WHERE user_id = ? AND created_at >= datetime('now','-7 days') GROUP BY d`).map((r) => [r.d, r.n]));
    const daily = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
      daily.push({ day, n: byDay[day] || 0 });
    }
    const latest = {};
    for (const t of ['yield', 'advisor', 'disease', 'price'])
      latest[t] = parse(db.prepare('SELECT * FROM analyses WHERE user_id = ? AND type = ? ORDER BY id DESC LIMIT 1').get(uid, t)) || null;
    const one = (sql) => db.prepare(sql).get(uid).n;
    return {
      total: Object.values(counts).reduce((a, b) => a + b, 0), counts, daily, latest,
      today: one(`SELECT COUNT(*) n FROM analyses WHERE user_id = ? AND created_at >= date('now')`),
      demo: one('SELECT COUNT(*) n FROM analyses WHERE user_id = ? AND demo = 1'),
      topCrops: q(`SELECT json_extract(result,'$.crop') crop, AVG(json_extract(result,'$.yield')) avg, COUNT(*) n
                   FROM analyses WHERE user_id = ? AND type='yield' GROUP BY crop ORDER BY n DESC LIMIT 5`),
      topDiseases: q(`SELECT json_extract(result,'$.disease') name, COUNT(*) n
                      FROM analyses WHERE user_id = ? AND type='disease' GROUP BY name ORDER BY n DESC LIMIT 3`),
      recentConfidence: q(`SELECT json_extract(result,'$.confidence') c FROM analyses
                           WHERE user_id = ? AND type='yield' ORDER BY id DESC LIMIT 10`).map((r) => Math.round(r.c * 100)).reverse(),
    };
  },
};
