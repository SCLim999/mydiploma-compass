// MyDiploma Compass server: static files + JSON API over SQLite (Node's built-in node:sqlite, no npm install).
// Run: node server.js   Env: PORT (3000), ADMIN_KEY (random if unset, printed at start), DB_FILE (data/compass.db)
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const E = require('./public/engine.js');

const PORT = +process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || crypto.randomBytes(9).toString('base64url');
const DB_FILE = process.env.DB_FILE || path.join(__dirname, 'data', 'compass.db');
const PUBLIC = path.join(__dirname, 'public');

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new DatabaseSync(DB_FILE);
// Rollback-journal mode (not WAL): every write lands in compass.db itself, so the file is complete
// when copied or opened in a viewer. Switching an old WAL database here also merges its -wal file.
db.exec(`
PRAGMA journal_mode = DELETE;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY, visitor_id TEXT UNIQUE NOT NULL, school_level TEXT, avatar TEXT,
  curious_about TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS consent_records (
  id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id), consent_text TEXT, given INTEGER NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id), token TEXT NOT NULL, mode TEXT NOT NULL,
  engine_version TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'started', started_at TEXT DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT, duration_sec INTEGER, overall REAL, counselling INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS answers (
  attempt_id INTEGER NOT NULL REFERENCES attempts(id), question_id TEXT NOT NULL, value INTEGER NOT NULL, correct REAL, -- credit 0..1, NULL for rating items
  PRIMARY KEY (attempt_id, question_id));
CREATE TABLE IF NOT EXISTS scores (
  attempt_id INTEGER NOT NULL REFERENCES attempts(id), kind TEXT NOT NULL, key TEXT NOT NULL, score REAL,
  PRIMARY KEY (attempt_id, kind, key));
CREATE TABLE IF NOT EXISTS outcomes ( -- filled in by staff later: which diploma a visitor actually enrolled in
  visitor_id TEXT PRIMARY KEY, discipline_id TEXT NOT NULL, recorded_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS matches (
  attempt_id INTEGER NOT NULL REFERENCES attempts(id), discipline_id TEXT NOT NULL, score REAL, rank INTEGER,
  PRIMARY KEY (attempt_id, discipline_id));
`);

// Older databases lack attempts.lang: add it once.
if (!db.prepare('PRAGMA table_info(attempts)').all().some((c) => c.name === 'lang')) db.exec("ALTER TABLE attempts ADD COLUMN lang TEXT NOT NULL DEFAULT 'en'");
// Older databases lack answers.time_ms (milliseconds to answer): add it once.
if (!db.prepare('PRAGMA table_info(answers)').all().some((c) => c.name === 'time_ms')) db.exec('ALTER TABLE answers ADD COLUMN time_ms INTEGER');
const LANGS = new Set(['en', 'ms', 'zh']);
const CONSENT_TEXT = 'Save answers and results under an anonymous visitor ID for the report and programme improvement.';
const LEVELS = new Set(['Form 1', 'Form 2', 'Form 3', 'Form 4', 'Form 5', 'Form 6 / Pre-U', 'Other']);
const DISC_IDS = new Set(E.DISCIPLINES.map((d) => d.id));
const newVisitorId = () => 'MDC-' + Array.from(crypto.randomBytes(6), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');

function json(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 100_000) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { reject(new Error('bad json')); } });
  });
}
function isAdmin(req) {
  const k = Buffer.from(String(req.headers['x-admin-key'] || ''));
  const want = Buffer.from(ADMIN_KEY);
  return k.length === want.length && crypto.timingSafeEqual(k, want);
}

function loadReport(visitorId) {
  const a = db.prepare(`SELECT a.*, s.visitor_id, s.school_level, s.avatar FROM attempts a JOIN students s ON s.id = a.student_id
    WHERE s.visitor_id = ? AND a.status = 'completed' ORDER BY a.id DESC LIMIT 1`).get(visitorId);
  if (!a) return null;
  const rows = db.prepare('SELECT question_id, value, time_ms FROM answers WHERE attempt_id = ?').all(a.id);
  const answers = Object.fromEntries(rows.map((r) => [r.question_id, r.value]));
  const times = Object.fromEntries(rows.filter((r) => r.time_ms != null).map((r) => [r.question_id, r.time_ms]));
  const { clean, correct, ...result } = E.score(answers, times); // never send the answer key back
  return { result, meta: { visitorId: a.visitor_id, date: a.completed_at.slice(0, 10), schoolLevel: a.school_level, mode: a.mode, avatar: a.avatar, counselling: !!a.counselling } };
}

// Item analysis for the current question-bank version: facility (mean credit) and discrimination
// (facility among the top half of students by overall score minus the bottom half).
function itemAnalysis(lang) {
  const L = LANGS.has(lang) ? lang : null; // null = all languages
  const rows = db.prepare(`SELECT ans.question_id q, ans.correct c, ans.time_ms t, a.overall o, a.lang l FROM answers ans JOIN attempts a ON a.id = ans.attempt_id
    WHERE a.status = 'completed' AND a.engine_version = ? AND (? IS NULL OR a.lang = ?) AND ans.correct IS NOT NULL`).all(E.VERSION, L, L);
  const overall = db.prepare("SELECT overall FROM attempts WHERE status = 'completed' AND engine_version = ? AND (? IS NULL OR lang = ?) ORDER BY overall").all(E.VERSION, L, L).map((r) => r.overall);
  const median = overall.length ? overall[Math.floor(overall.length / 2)] : 0;
  const by = {};
  for (const r of rows) {
    const x = (by[r.q] ??= { n: 0, sum: 0, hi: [0, 0], lo: [0, 0], t: [], lang: {} });
    x.n++; x.sum += r.c;
    const g2 = (x.lang[r.l] ??= [0, 0]); g2[0] += r.c; g2[1]++;
    if (r.t != null) x.t.push(r.t);
    const g = r.o >= median ? x.hi : x.lo; g[0] += r.c; g[1]++;
  }
  return E.QUESTIONS.filter((q) => !q.retired).map((q) => {
    const x = by[q.id];
    if (!x) return { id: q.id, n: 0 };
    const t = x.t.sort((p, q2) => p - q2);
    // Translation check: facility per language with at least 10 answers; a big gap suggests the wording changed the question.
    const langs = Object.entries(x.lang).filter(([, v]) => v[1] >= 10).map(([l, v]) => [l, Math.round((v[0] / v[1]) * 100)]).sort((p, q2) => p[1] - q2[1]);
    const langGap = langs.length >= 2 ? { gap: langs[langs.length - 1][1] - langs[0][1], low: langs[0][0] } : null;
    const disc = x.hi[1] && x.lo[1] ? x.hi[0] / x.hi[1] - x.lo[0] / x.lo[1] : null;
    return { id: q.id, n: x.n, facility: Math.round((x.sum / x.n) * 100), discrimination: disc == null ? null : Math.round(disc * 100) / 100,
      langGap, medianSec: t.length ? Math.round(t[Math.floor(t.length / 2)] / 100) / 10 : null, rushedPct: t.length ? Math.round((t.filter((v) => v < E.RUSH_MS).length / t.length) * 100) : null };
  });
}

// Weight check: for visitors whose enrolment is known, how often the enrolled diploma was the top match / in the top 3,
// under the live weights and some alternatives. Uses each visitor's stored skill, interest and readiness scores.
const MIXES = [['Live: aptitude 0.6 · interest 0.3 · readiness 0.1', E.MIX], ['Aptitude only', [1, 0, 0]], ['Interest only', [0, 1, 0]],
  ['Aptitude 0.4 · interest 0.5 · readiness 0.1', [0.4, 0.5, 0.1]], ['Aptitude 0.8 · interest 0.15 · readiness 0.05', [0.8, 0.15, 0.05]]];
function outcomeCheck() {
  const rows = db.prepare(`SELECT o.discipline_id d, (SELECT a.id FROM attempts a WHERE a.student_id = s.id AND a.status = 'completed' ORDER BY a.id DESC LIMIT 1) aid
    FROM outcomes o JOIN students s ON s.visitor_id = o.visitor_id`).all().filter((r) => r.aid);
  const sc = db.prepare('SELECT kind, key, score FROM scores WHERE attempt_id = ?');
  const people = rows.map((r) => {
    const apt = {}, int = {}; let readiness = null;
    for (const x of sc.all(r.aid)) { if (x.kind === 'aptitude') apt[x.key] = x.score; else if (x.kind === 'interest') int[x.key] = x.score; else if (x.kind === 'readiness') readiness = x.score; }
    return { d: r.d, apt, int, readiness };
  });
  const mixes = MIXES.map(([label, mix]) => {
    let top1 = 0, top3 = 0;
    for (const p of people) {
      const M = E.blend(p.apt, p.int, p.readiness, mix);
      const rank = Object.keys(M).sort((a, b) => M[b] - M[a]).indexOf(p.d) + 1;
      if (rank === 1) top1++; if (rank && rank <= 3) top3++;
    }
    return { label, top1: people.length ? Math.round((top1 / people.length) * 100) : null, top3: people.length ? Math.round((top3 / people.length) * 100) : null };
  });
  const enrolled = db.prepare('SELECT discipline_id, COUNT(*) n FROM outcomes GROUP BY discipline_id ORDER BY n DESC').all();
  return { recorded: db.prepare('SELECT COUNT(*) n FROM outcomes').get().n, matched: people.length, mixes, enrolled,
    chanceTop3: Math.round((3 / E.DISCIPLINES.length) * 100) };
}

const routes = {
  'POST /api/start': async (req, res) => {
    const b = await readBody(req);
    if (b.consent !== true) return json(res, 400, { error: 'consent required to save' });
    const mode = b.mode === 'full' ? 'full' : 'quick';
    const level = LEVELS.has(b.schoolLevel) ? b.schoolLevel : null;
    const curious = DISC_IDS.has(b.curiousAbout) ? b.curiousAbout : null;
    const avatar = String(b.avatar || '').slice(0, 8);
    const visitorId = newVisitorId(), token = crypto.randomBytes(16).toString('hex');
    db.exec('BEGIN');
    try {
      const sid = db.prepare('INSERT INTO students (visitor_id, school_level, avatar, curious_about) VALUES (?, ?, ?, ?)').run(visitorId, level, avatar, curious).lastInsertRowid;
      db.prepare('INSERT INTO consent_records (student_id, consent_text, given) VALUES (?, ?, 1)').run(sid, CONSENT_TEXT);
      const attemptId = db.prepare('INSERT INTO attempts (student_id, token, mode, engine_version, lang) VALUES (?, ?, ?, ?, ?)').run(sid, token, mode, E.VERSION, LANGS.has(b.lang) ? b.lang : 'en').lastInsertRowid;
      db.exec('COMMIT');
      json(res, 200, { visitorId, attemptId: Number(attemptId), token });
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  },

  'POST /api/submit': async (req, res) => {
    const b = await readBody(req);
    const a = db.prepare('SELECT * FROM attempts WHERE id = ?').get(Number(b.attemptId));
    if (!a || a.token !== b.token) return json(res, 404, { error: 'attempt not found' });
    if (a.status === 'completed') return json(res, 409, { error: 'already submitted' });
    // Times are only used to flag rushed answers; keep whole milliseconds up to an hour, drop anything else.
    const times = {};
    for (const [qid, ms] of Object.entries(b.times && typeof b.times === 'object' ? b.times : {})) if (Number.isInteger(ms) && ms >= 0 && ms <= 3_600_000) times[qid] = ms;
    const r = E.score(b.answers, times); // re-score on the server: the browser's numbers are never trusted
    if (!r.answered) return json(res, 400, { error: 'no valid answers' });
    db.exec('BEGIN');
    try {
      const ins = db.prepare('INSERT INTO answers (attempt_id, question_id, value, correct, time_ms) VALUES (?, ?, ?, ?, ?)');
      for (const [qid, v] of Object.entries(r.clean)) ins.run(a.id, qid, v, qid in r.correct ? r.correct[qid] : null, times[qid] ?? null);
      const sc = db.prepare('INSERT INTO scores (attempt_id, kind, key, score) VALUES (?, ?, ?, ?)');
      for (const [k, v] of Object.entries(r.aptitude)) sc.run(a.id, 'aptitude', k, v);
      for (const [k, v] of Object.entries(r.interest)) sc.run(a.id, 'interest', k, v);
      sc.run(a.id, 'readiness', 'readiness', r.readiness);
      sc.run(a.id, 'overall', 'overall', r.overall);
      const m = db.prepare('INSERT INTO matches (attempt_id, discipline_id, score, rank) VALUES (?, ?, ?, ?)');
      r.matches.forEach((x, i) => m.run(a.id, x.id, x.score, i + 1));
      const dur = Math.max(0, Math.min(86400, Math.round(Number(b.durationSec) || 0)));
      db.prepare("UPDATE attempts SET status = 'completed', completed_at = CURRENT_TIMESTAMP, duration_sec = ?, overall = ? WHERE id = ?").run(dur, r.overall, a.id);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    const { clean, correct, ...result } = r;
    json(res, 200, { result });
  },

  'POST /api/counselling': async (req, res) => {
    const b = await readBody(req);
    const out = db.prepare(`UPDATE attempts SET counselling = 1 WHERE id = (SELECT a.id FROM attempts a JOIN students s ON s.id = a.student_id
      WHERE s.visitor_id = ? AND a.status = 'completed' ORDER BY a.id DESC LIMIT 1)`).run(String(b.visitorId || ''));
    json(res, out.changes ? 200 : 404, { ok: !!out.changes });
  },

  'GET /api/admin/stats': (req, res) => {
    if (!isAdmin(req)) return json(res, 401, { error: 'admin key required' });
    const one = (sql) => db.prepare(sql).get();
    const all = (sql) => db.prepare(sql).all();
    json(res, 200, {
      participants: one('SELECT COUNT(*) n FROM students').n,
      started: one('SELECT COUNT(*) n FROM attempts').n,
      completed: one("SELECT COUNT(*) n FROM attempts WHERE status = 'completed'").n,
      counselling: one('SELECT COUNT(*) n FROM attempts WHERE counselling = 1').n,
      duration: all("SELECT mode, ROUND(AVG(duration_sec)) avg_sec, COUNT(*) n FROM attempts WHERE status = 'completed' GROUP BY mode"),
      aptitude: all("SELECT key, ROUND(AVG(score), 1) avg FROM scores WHERE kind = 'aptitude' GROUP BY key"),
      interest: all("SELECT key, ROUND(AVG(score), 1) avg FROM scores WHERE kind = 'interest' GROUP BY key ORDER BY avg DESC"),
      topMatches: all('SELECT discipline_id, COUNT(*) n FROM matches WHERE rank <= 3 GROUP BY discipline_id ORDER BY n DESC'),
      curious: all('SELECT curious_about, COUNT(*) n FROM students WHERE curious_about IS NOT NULL GROUP BY curious_about ORDER BY n DESC'),
      byLevel: all('SELECT school_level, COUNT(*) n FROM students GROUP BY school_level ORDER BY school_level'),
      items: itemAnalysis(new URL(req.url, 'http://x').searchParams.get('lang')),
      byLang: all('SELECT lang, COUNT(*) n FROM attempts GROUP BY lang ORDER BY n DESC'),
      recent: all(`SELECT s.visitor_id, s.school_level, a.mode, a.status, a.started_at, a.duration_sec, a.overall, a.counselling,
        (SELECT COUNT(*) FROM answers x WHERE x.attempt_id = a.id AND x.correct IS NOT NULL AND x.time_ms < ${E.RUSH_MS}) rushed,
        (SELECT discipline_id FROM matches m WHERE m.attempt_id = a.id AND rank = 1) top1
        FROM attempts a JOIN students s ON s.id = a.student_id ORDER BY a.id DESC LIMIT 200`),
    });
  },

  // Staff paste "visitor ID, diploma" lines from enrolment records; re-pasting a visitor replaces their entry.
  'POST /api/admin/outcomes': async (req, res) => {
    if (!isAdmin(req)) return json(res, 401, { error: 'admin key required' });
    const b = await readBody(req);
    const byName = new Map(E.DISCIPLINES.flatMap((d) => [[d.id.toLowerCase(), d.id], [d.short.toLowerCase(), d.id], [d.name.toLowerCase(), d.id]]));
    const known = db.prepare('SELECT 1 FROM students WHERE visitor_id = ?');
    const up = db.prepare('INSERT INTO outcomes (visitor_id, discipline_id) VALUES (?, ?) ON CONFLICT(visitor_id) DO UPDATE SET discipline_id = excluded.discipline_id, recorded_at = CURRENT_TIMESTAMP');
    const bad = []; let saved = 0;
    for (const line of String(b.text || '').split(/\r?\n/).slice(0, 5000)) {
      if (!line.trim()) continue;
      const [vid, ...rest] = line.split(/[,\t]/).map((x) => x.trim());
      const did = byName.get(rest.join(',').toLowerCase());
      if (!did || !known.get(vid.toUpperCase())) { bad.push(line.slice(0, 80)); continue; }
      up.run(vid.toUpperCase(), did); saved++;
    }
    json(res, 200, { saved, bad: bad.slice(0, 20), badCount: bad.length });
  },

  'GET /api/admin/outcomes': (req, res) => {
    if (!isAdmin(req)) return json(res, 401, { error: 'admin key required' });
    json(res, 200, outcomeCheck());
  },

  'GET /api/admin/items.csv': (req, res) => {
    if (!isAdmin(req)) return json(res, 401, { error: 'admin key required' });
    const lang = new URL(req.url, 'http://x').searchParams.get('lang');
    const cell = (v) => { let s = v == null ? '' : String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const lines = [['id', 'dimension', 'level', 'answers', 'facility_pct', 'separation', 'median_sec', 'rushed_pct', 'language_gap', 'lowest_language', 'question'].map(cell).join(',')];
    for (const x of itemAnalysis(lang)) {
      const q = E.BY_ID[x.id];
      lines.push([x.id, q.dim, q.level, x.n, x.facility, x.discrimination, x.medianSec, x.rushedPct, x.langGap && x.langGap.gap, x.langGap && x.langGap.low, q.text].map(cell).join(','));
    }
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="question-review.csv"' });
    res.end('\ufeff' + lines.join('\r\n'));
  },

  'GET /api/admin/export.csv': (req, res) => {
    if (!isAdmin(req)) return json(res, 401, { error: 'admin key required' });
    const dims = E.DIMS.map((d) => d.id), discs = E.DISCIPLINES.map((d) => d.id);
    const head = ['visitor_id', 'school_level', 'curious_about', 'mode', 'lang', 'engine_version', 'completed_at', 'duration_sec', 'rushed_answers', 'counselling', 'overall', 'readiness',
      ...dims.map((d) => 'apt_' + d), ...discs.map((d) => 'interest_' + d), ...discs.map((d) => 'match_' + d), 'top1', 'top2', 'top3'];
    const rows = db.prepare(`SELECT a.id, s.visitor_id, s.school_level, s.curious_about, a.mode, a.lang, a.engine_version, a.completed_at, a.duration_sec, a.counselling, a.overall,
      (SELECT COUNT(*) FROM answers x WHERE x.attempt_id = a.id AND x.correct IS NOT NULL AND x.time_ms < ${E.RUSH_MS}) rushed
      FROM attempts a JOIN students s ON s.id = a.student_id WHERE a.status = 'completed' ORDER BY a.id`).all();
    const sc = db.prepare('SELECT kind, key, score FROM scores WHERE attempt_id = ?');
    const mt = db.prepare('SELECT discipline_id, score, rank FROM matches WHERE attempt_id = ? ORDER BY rank');
    // Quote every field; prefix formula-looking cells so spreadsheets do not execute them.
    const cell = (v) => { let s = v == null ? '' : String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const lines = [head.map(cell).join(',')];
    for (const r of rows) {
      const s = Object.fromEntries(sc.all(r.id).map((x) => [x.kind + ':' + x.key, x.score]));
      const m = mt.all(r.id);
      const ms = Object.fromEntries(m.map((x) => [x.discipline_id, x.score]));
      lines.push([r.visitor_id, r.school_level, r.curious_about, r.mode, r.lang, r.engine_version, r.completed_at, r.duration_sec, r.rushed, r.counselling, r.overall, s['readiness:readiness'],
        ...dims.map((d) => s['aptitude:' + d]), ...discs.map((d) => s['interest:' + d]), ...discs.map((d) => ms[d]), ...m.slice(0, 3).map((x) => x.discipline_id)].map(cell).join(','));
    }
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="mydiploma-compass.csv"' });
    res.end('﻿' + lines.join('\r\n'));
  },
};

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const route = routes[`${req.method} ${url.pathname}`];
    if (route) return await route(req, res);
    if (req.method === 'GET' && url.pathname.startsWith('/api/report/')) {
      const r = loadReport(decodeURIComponent(url.pathname.slice(12)));
      return r ? json(res, 200, r) : json(res, 404, { error: 'not found' });
    }
    if (req.method !== 'GET') return json(res, 404, { error: 'not found' });
    const file = path.join(PUBLIC, path.normalize(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(PUBLIC + path.sep)) return json(res, 403, { error: 'forbidden' });
    fs.readFile(file, (err, data) => {
      if (err) return json(res, 404, { error: 'not found' });
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  } catch (e) {
    const bad = /too large|bad json/.test(e.message);
    if (!bad) console.error(e);
    if (!res.headersSent) json(res, bad ? 400 : 500, { error: bad ? e.message : 'server error' });
  }
});

// Close the database cleanly on Ctrl+C or a hosting stop signal.
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { server.close(); db.close(); process.exit(0); });

server.listen(PORT, () => {
  console.log(`MyDiploma Compass on http://localhost:${PORT}  (admin: /admin.html)`);
  if (!process.env.ADMIN_KEY) console.log(`ADMIN_KEY not set; this run's admin key is: ${ADMIN_KEY}`);
});
