const http = require('http');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'ham-pm.db');
const STATIC_DIR = path.join(__dirname, 'src');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec(`
CREATE TABLE IF NOT EXISTS app_state (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`);

function nowIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function nowStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const PROJECT_TYPES = ['OCOP', 'Giảm nghèo', 'VietGAP', 'MSVT', 'Chuỗi giá trị', 'Khác'];
const STATUS = new Set(['CHO_DUYET', 'CAN_BO_SUNG', 'DANG_THUC_HIEN', 'CHO_KIEM_TRA', 'CAN_SUA_CHUA', 'HOAN_THANH']);

function getDefaultData() {
  return {
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    selectedDate: todayStr(),
    staff: [],
    projects: [],
    logs: []
  };
}

function todayStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function normalizeProjectData(p) {
  return {
    id: String(p?.id || '').trim(),
    name: String(p?.name || '').trim(),
    org: String(p?.org || '').trim(),
    location: String(p?.location || '').trim(),
    duration: String(p?.duration || '').trim(),
    type: PROJECT_TYPES.includes(p?.type) ? p.type : 'Khác',
    deadline: String(p?.deadline || '').trim(),
    docs: String(p?.docs || '').trim(),
    note: String(p?.note || '').trim(),
    status: STATUS.has(p?.status) ? p.status : 'CHO_DUYET',
    assignedTo: String(p?.assignedTo || '').trim(),
    managerNote: String(p?.managerNote || '').trim(),
    progress: Math.max(0, Math.min(100, Number(p?.progress) || 0)),
    hasBlocker: Boolean(p?.hasBlocker),
    driveLinks: Array.isArray(p?.driveLinks) ? p.driveLinks.filter((x) => x && x.url).map((x) => ({
      url: String(x.url),
      label: String(x.label || x.url),
      by: String(x.by || ''),
      time: String(x.time || '')
    })) : [],
    feedbacks: Array.isArray(p?.feedbacks) ? p.feedbacks.map((f) => ({
      time: String(f?.time || ''),
      by: String(f?.by || ''),
      type: String(f?.type || ''),
      text: String(f?.text || ''),
      resolved: Boolean(f?.resolved)
    })) : [],
    audit: Array.isArray(p?.audit) ? p.audit.map((a) => ({
      time: String(a?.time || ''),
      by: String(a?.by || ''),
      action: String(a?.action || '')
    })) : []
  };
}

function normalizeState(raw) {
  const base = getDefaultData();
  const s = raw && typeof raw === 'object' ? raw : base;
  const staff = Array.isArray(s.staff) ? s.staff.map((x) => ({
    id: String(x?.id || '').trim(),
    name: String(x?.name || '').trim(),
    title: String(x?.title || '').trim()
  })).filter((x) => x.id && x.name) : [];
  const projects = Array.isArray(s.projects) ? s.projects.map(normalizeProjectData).filter((p) => p.id && p.name) : [];
  return {
    calYear: Number(s.calYear) || base.calYear,
    calMonth: Number.isFinite(Number(s.calMonth)) ? Number(s.calMonth) : base.calMonth,
    selectedDate: String(s.selectedDate || base.selectedDate),
    staff,
    projects,
    logs: Array.isArray(s.logs) ? s.logs.slice(0, 200).map((l) => ({
      time: String(l?.time || ''),
      level: String(l?.level || 'INFO'),
      text: String(l?.text || '')
    })) : []
  };
}

function readState() {
  const row = db.prepare('SELECT data_json FROM app_state WHERE id = 1').get();
  if (!row) {
    const init = normalizeState(getDefaultData());
    db.prepare('INSERT INTO app_state (id, data_json, updated_at) VALUES (1, ?, ?)').run(JSON.stringify(init), nowIso());
    return init;
  }
  try {
    return normalizeState(JSON.parse(row.data_json));
  } catch {
    const init = normalizeState(getDefaultData());
    writeState(init);
    return init;
  }
}

function writeState(state) {
  const clean = normalizeState(state);
  db.prepare('INSERT INTO app_state (id, data_json, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data_json=excluded.data_json, updated_at=excluded.updated_at')
    .run(JSON.stringify(clean), nowIso());
  return clean;
}

function addLog(state, level, text) {
  state.logs.unshift({ time: nowStamp(), level, text: String(text || '') });
  if (state.logs.length > 200) state.logs = state.logs.slice(0, 200);
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(body);
}

async function readBody(req, limit = 2 * 1024 * 1024) {
  return await new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > limit) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function safeText(v, max = 5000) {
  return String(v ?? '').trim().slice(0, max);
}

const TYPE_ABBR = {
  'OCOP': 'OCOP',
  'Giảm nghèo': 'GNG',
  'VietGAP': 'VGAP',
  'MSVT': 'MSVT',
  'Chuỗi giá trị': 'CGT',
  'Khác': 'KHAC'
};

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D');
}

function provinceCode(input) {
  const raw = safeText(input, 120);
  if (!raw) return 'XX';
  const s = stripDiacritics(raw).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const known = [
    ['da nang', 'DN'], ['ha noi', 'HN'], ['ho chi minh', 'HCM'], ['tp ho chi minh', 'HCM'], ['hcm', 'HCM'],
    ['hai phong', 'HP'], ['can tho', 'CT'], ['an giang', 'AG'], ['ba ria vung tau', 'BRVT'], ['bac giang', 'BG'],
    ['bac kan', 'BK'], ['bac lieu', 'BL'], ['bac ninh', 'BN'], ['ben tre', 'BTR'], ['binh dinh', 'BDI'],
    ['binh duong', 'BDG'], ['binh phuoc', 'BP'], ['binh thuan', 'BTN'], ['ca mau', 'CM'], ['cao bang', 'CB'],
    ['dak lak', 'DL'], ['dac lak', 'DL'], ['dak nong', 'DNO'], ['dien bien', 'DB'], ['dong nai', 'DNA'],
    ['dong thap', 'DT'], ['gia lai', 'GL'], ['ha giang', 'HG'], ['ha nam', 'HNA'], ['ha tinh', 'HT'],
    ['hai duong', 'HD'], ['hau giang', 'HGI'], ['hoa binh', 'HB'], ['hung yen', 'HY'], ['khanh hoa', 'KH'],
    ['kien giang', 'KG'], ['kon tum', 'KT'], ['lai chau', 'LCH'], ['lam dong', 'LD'], ['lang son', 'LS'],
    ['lao cai', 'LC'], ['long an', 'LA'], ['nam dinh', 'ND'], ['nghe an', 'NA'], ['ninh binh', 'NB'],
    ['ninh thuan', 'NT'], ['phu tho', 'PT'], ['phu yen', 'PY'], ['quang binh', 'QB'], ['quang nam', 'QNA'],
    ['quang ngai', 'QNG'], ['quang ninh', 'QNI'], ['quang tri', 'QT'], ['soc trang', 'ST'], ['son la', 'SL'],
    ['tay ninh', 'TN'], ['thai binh', 'TB'], ['thai nguyen', 'TNG'], ['thanh hoa', 'TH'], ['thua thien hue', 'HUE'],
    ['hue', 'HUE'], ['tien giang', 'TG'], ['tra vinh', 'TV'], ['tuyen quang', 'TQ'], ['vinh long', 'VL'],
    ['vinh phuc', 'VP'], ['yen bai', 'YB']
  ];
  for (const [name, code] of known) {
    if (s === name || s.includes(name)) return code;
  }
  const parts = s.split(' ').filter(Boolean).filter(p => !['tinh','tp','thanh','pho','city','province'].includes(p));
  if (!parts.length) return 'XX';
  const initials = parts.map(p => p[0]).join('').toUpperCase();
  return (initials.slice(0, 4) || 'XX');
}

function makeProjectId(type, provinceOrLocation, projects) {
  const abbr = TYPE_ABBR[type] || 'KHAC';
  const pcode = provinceCode(provinceOrLocation);
  const prefix = `${abbr}_${pcode}_`;
  let max = 0;
  for (const p of projects || []) {
    const id = String(p.id || '');
    if (id.startsWith(prefix)) {
      const n = parseInt(id.slice(prefix.length), 10);
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  let n = max + 1;
  let id = `${prefix}${String(n).padStart(3, '0')}`;
  const used = new Set((projects || []).map(p => p.id));
  while (used.has(id)) { n += 1; id = `${prefix}${String(n).padStart(3, '0')}`; }
  return id;
}

function handleApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/state') {
    return json(res, 200, { ok: true, state: readState() });
  }

  if (req.method === 'PUT' && url.pathname === '/api/state') {
    return readBody(req).then((body) => {
      if (!body || typeof body.state !== 'object') return json(res, 400, { ok: false, error: 'Missing state' });
      const saved = writeState(body.state);
      return json(res, 200, { ok: true, state: saved, updated_at: nowIso() });
    }).catch((err) => json(res, 400, { ok: false, error: err.message || 'Invalid request' }));
  }

  if (req.method === 'POST' && url.pathname === '/api/projects') {
    return readBody(req).then((body) => {
      const state = readState();
      const name = safeText(body.name, 300);
      const org = safeText(body.org, 300);
      const type = safeText(body.type, 80) || 'Khác';
      if (!name || !org) return json(res, 400, { ok: false, error: 'Thiếu tên dự án hoặc đơn vị chủ quản' });
      const id = makeProjectId(type, body.location || body.province || org, state.projects);
      const project = normalizeProjectData({
        id,
        name,
        org,
        location: safeText(body.location, 200),
        duration: safeText(body.duration, 200),
        type,
        deadline: safeText(body.deadline, 30),
        docs: safeText(body.docs, 4000),
        note: safeText(body.note, 4000),
        status: 'CHO_DUYET',
        assignedTo: '',
        managerNote: '',
        progress: 0,
        hasBlocker: false,
        driveLinks: [],
        feedbacks: [],
        audit: [{ time: nowStamp(), by: 'SALES', action: 'Tạo dự án mới và gửi Quản lý duyệt.' }]
      });
      state.projects.unshift(project);
      addLog(state, 'WARN', `[SALES] Tạo & gửi duyệt dự án ${id}: ${name}.`);
      const saved = writeState(state);
      return json(res, 201, { ok: true, project, state: saved });
    }).catch((err) => json(res, 400, { ok: false, error: err.message || 'Invalid request' }));
  }

  if (req.method === 'POST' && url.pathname === '/api/staff') {
    return readBody(req).then((body) => {
      const state = readState();
      const id = safeText(body.id, 40).toUpperCase();
      const name = safeText(body.name, 120);
      const title = safeText(body.title, 120);
      if (!id || !name || !title) return json(res, 400, { ok: false, error: 'Thiếu mã/tên/chức vụ' });
      if (state.staff.some((s) => s.id === id)) return json(res, 409, { ok: false, error: `Mã nhân sự ${id} đã tồn tại` });
      state.staff.push({ id, name, title });
      addLog(state, 'INFO', `[QUẢN LÝ] Thêm nhân sự mới ${id} ${name} (${title}).`);
      const saved = writeState(state);
      return json(res, 201, { ok: true, staff: { id, name, title }, state: saved });
    }).catch((err) => json(res, 400, { ok: false, error: err.message || 'Invalid request' }));
  }

  if (req.method === 'DELETE' && url.pathname.startsWith('/api/staff/')) {
    const id = decodeURIComponent(url.pathname.slice('/api/staff/'.length)).trim().toUpperCase();
    const state = readState();
    const idx = state.staff.findIndex((s) => s.id === id);
    if (idx === -1) return json(res, 404, { ok: false, error: 'Không tìm thấy nhân sự' });
    const [removed] = state.staff.splice(idx, 1);
    let affected = 0;
    for (const p of state.projects) {
      if (p.assignedTo === id) {
        p.assignedTo = '';
        p.audit.push({ time: nowStamp(), by: 'QUẢN LÝ', action: `Gỡ nhân sự ${id} khỏi dự án (đã xóa nhân sự).` });
        affected += 1;
      }
    }
    addLog(state, 'WARN', `[QUẢN LÝ] Xóa nhân sự ${removed.id} ${removed.name}. Ảnh hưởng ${affected} dự án.`);
    const saved = writeState(state);
    return json(res, 200, { ok: true, state: saved, affected });
  }

  if (req.method === 'POST' && url.pathname === '/api/reset') {
    const saved = writeState(getDefaultData());
    return json(res, 200, { ok: true, state: saved });
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return json(res, 200, { ok: true, time: nowIso() });
  }

  return json(res, 404, { ok: false, error: 'Not found' });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function serveStatic(req, res, url) {
  let reqPath = decodeURIComponent(url.pathname);
  if (reqPath === '/') reqPath = '/index.html';
  const filePath = path.normalize(path.join(STATIC_DIR, reqPath));
  if (!filePath.startsWith(STATIC_DIR)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // SPA-style fallback to index.html for non-API routes
      if (!reqPath.startsWith('/api/')) {
        fs.readFile(path.join(STATIC_DIR, 'index.html'), (e2, idx) => {
          if (e2) { res.writeHead(404); res.end('Not found'); return; }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(idx);
        });
        return;
      }
      res.writeHead(404); res.end('Not found'); return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Cache-Control': 'no-store'
    });
    res.end();
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    return handleApi(req, res, url);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405); res.end('Method Not Allowed'); return;
  }
  return serveStatic(req, res, url);
});

server.listen(PORT, HOST, () => {
  console.log(`[HAM-PM] Server running at http://${HOST}:${PORT}`);
  console.log(`[HAM-PM] Data file: ${DB_PATH}`);
});
