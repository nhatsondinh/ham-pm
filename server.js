const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'state.json');
const USERS_PATH = process.env.USERS_PATH || path.join(DATA_DIR, 'users.json');
const SESSIONS_PATH = process.env.SESSIONS_PATH || path.join(DATA_DIR, 'sessions.json');
const STATIC_DIR = path.join(__dirname, 'src');

fs.mkdirSync(DATA_DIR, { recursive: true });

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
function todayStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const PROJECT_CATEGORIES = {
  'Cảnh quan': ['Tư vấn thiết kế sân vườn','Chăm sóc, bảo dưỡng cây xanh','Cung cấp cây giống','Khác'],
  'Chất lượng sản phẩm': ['Công bố chất lượng sản phẩm','Hợp chuẩn hợp quy','Mã số vùng trồng (MSVT)','Truy xuất nguồn gốc','Khác'],
  'Hệ thống quản lý': ['VietGAP','GlobalGAP','HACCP','ISO 9001:2015','ISO 22000:2018','ISO 14001:2015','Khác'],
  'Dịch vụ khác': ['Tư vấn phát triển Nông Lâm Ngư nghiệp','OCOP','Giảm nghèo bền vững','Chuỗi giá trị','Đào tạo','Nhiệm vụ khoa học - công nghệ','Truyền thông','Khác']
};
const PROJECT_TYPES = ['OCOP', 'Giảm nghèo', 'VietGAP', 'MSVT', 'Chuỗi giá trị', 'Khác']; // legacy
const STATUS = new Set(['CHO_DUYET', 'CAN_BO_SUNG', 'DANG_THUC_HIEN', 'CHO_KIEM_TRA', 'CAN_SUA_CHUA', 'CHO_THANH_TOAN', 'HOAN_THANH']);

function inferProjectMain(type, typeMain) {
  if (typeMain && PROJECT_CATEGORIES[typeMain]) return typeMain;
  if (type === 'Khác' && !typeMain) return 'Dịch vụ khác';
  for (const [main, subs] of Object.entries(PROJECT_CATEGORIES)) {
    if (subs.includes(type) && type !== 'Khác') return main;
  }
  const legacy = {
    'OCOP':'Dịch vụ khác','Giảm nghèo':'Dịch vụ khác','Giảm nghèo bền vững':'Dịch vụ khác','VietGAP':'Hệ thống quản lý',
    'MSVT':'Chất lượng sản phẩm','Mã số vùng trồng (MSVT)':'Chất lượng sản phẩm','Chuỗi giá trị':'Dịch vụ khác',
    'Khác':'Dịch vụ khác'
  };
  return legacy[type] || 'Dịch vụ khác';
}
function normalizeProjectType(type, typeMain) {
  const main = inferProjectMain(type, typeMain);
  const subs = PROJECT_CATEGORIES[main] || ['Khác'];
  const t = String(type || '').trim();
  if (subs.includes(t)) return { typeMain: main, type: t };
  const alias = { 'Giảm nghèo':'Giảm nghèo bền vững', 'MSVT':'Mã số vùng trồng (MSVT)' };
  if (alias[t] && subs.includes(alias[t])) return { typeMain: main, type: alias[t] };
  return { typeMain: main, type: t || subs[subs.length-1] || 'Khác' };
}
const ROLE_VALUES = ['ADMIN', 'QUAN_LY', 'SALES', 'NHAN_SU'];
const ROLE_LABELS = { ADMIN: 'Admin', QUAN_LY: 'Quản lý', SALES: 'Sales', NHAN_SU: 'Nhân viên' };
const DEFAULT_PASSWORD = 'H@m123456';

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

function parseDocsChecklist(docsText, existing = []) {
  const items = String(docsText || '').split(',').map(s => s.trim()).filter(Boolean);
  const prev = Array.isArray(existing) ? existing : [];
  return items.map(text => {
    const found = prev.find(x => String(x?.text || '').trim().toLowerCase() === text.toLowerCase());
    return { text, done: !!found?.done, doneAt: String(found?.doneAt || ''), doneBy: String(found?.doneBy || '') };
  });
}

function normalizeProjectData(p) {
  const docs = String(p?.docs || '').trim();
  const docChecklist = Array.isArray(p?.docChecklist)
    ? p.docChecklist.map(x => ({
        text: String(x?.text || '').trim(),
        done: !!x?.done,
        doneAt: String(x?.doneAt || ''),
        doneBy: String(x?.doneBy || '')
      })).filter(x => x.text)
    : parseDocsChecklist(docs, []);
  const assignedTo = String(p?.assignedTo || '').trim();
  const typeNorm = normalizeProjectType(p?.type, p?.typeMain);
  const executorId = String(p?.executorId || assignedTo || '').trim();
  const status = STATUS.has(p?.status) ? p.status : 'CHO_DUYET';
  const inferredPayment = (status === 'CHO_THANH_TOAN' || (status === 'HOAN_THANH' && assignedTo && assignedTo !== executorId)) ? assignedTo : '';
  return {
    id: String(p?.id || '').trim(),
    name: String(p?.name || '').trim(),
    org: String(p?.org || '').trim(),
    location: String(p?.location || '').trim(),
    duration: String(p?.duration || '').trim(),
    typeMain: typeNorm.typeMain,
    type: typeNorm.type,
    deadline: String(p?.deadline || '').trim(),
    docs,
    docChecklist: docChecklist.length ? docChecklist : parseDocsChecklist(docs, []),
    note: String(p?.note || '').trim(),
    status,
    assignedTo,
    executorId,
    paymentAssigneeId: String(p?.paymentAssigneeId || inferredPayment || '').trim(),
    managerNote: String(p?.managerNote || '').trim(),
    progress: Math.max(0, Math.min(100, Number(p?.progress) || 0)),
    hasBlocker: Boolean(p?.hasBlocker),
    driveLinks: Array.isArray(p?.driveLinks) ? p.driveLinks.filter((x) => x && x.url).map((x) => ({
      url: String(x.url), label: String(x.label || x.url), by: String(x.by || ''), time: String(x.time || '')
    })) : [],
    feedbacks: Array.isArray(p?.feedbacks) ? p.feedbacks.map((f) => ({
      time: String(f?.time || ''), by: String(f?.by || ''), type: String(f?.type || ''), text: String(f?.text || ''), resolved: Boolean(f?.resolved)
    })) : [],
    audit: Array.isArray(p?.audit) ? p.audit.map((a) => ({
      time: String(a?.time || ''), by: String(a?.by || ''), action: String(a?.action || '')
    })) : []
  };
}

function normalizeState(raw) {
  const base = getDefaultData();
  const s = raw && typeof raw === 'object' ? raw : base;
  const staff = Array.isArray(s.staff) ? s.staff.map((x) => ({
    id: String(x?.id || '').trim().toUpperCase(),
    name: String(x?.name || '').trim(),
    email: String(x?.email || '').trim().toLowerCase(),
    position: ROLE_VALUES.includes(x?.position) ? x.position : mapTitleToRole(x?.title),
    title: ROLE_LABELS[ROLE_VALUES.includes(x?.position) ? x.position : mapTitleToRole(x?.title)] || String(x?.title || '').trim()
  })).filter((x) => x.id && x.name) : [];
  const projects = Array.isArray(s.projects) ? s.projects.map(normalizeProjectData).filter((p) => p.id && p.name) : [];
  return {
    calYear: Number(s.calYear) || base.calYear,
    calMonth: Number.isFinite(Number(s.calMonth)) ? Number(s.calMonth) : base.calMonth,
    selectedDate: String(s.selectedDate || base.selectedDate),
    staff,
    projects,
    logs: Array.isArray(s.logs) ? s.logs.slice(0, 200).map((l) => ({
      time: String(l?.time || ''), level: String(l?.level || 'INFO'), text: String(l?.text || '')
    })) : []
  };
}
function mapTitleToRole(title) {
  const t = String(title || '').toLowerCase();
  if (t.includes('admin')) return 'ADMIN';
  if (t.includes('quản') || t.includes('quan ly') || t.includes('manager')) return 'QUAN_LY';
  if (t.includes('sale') || t.includes('kinh doanh')) return 'SALES';
  return 'NHAN_SU';
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}
function verifyPassword(password, stored) {
  try {
    const [algo, salt, hash] = String(stored || '').split('$');
    if (algo !== 'scrypt' || !salt || !hash) return false;
    const a = Buffer.from(hash, 'hex');
    const b = crypto.scryptSync(String(password), salt, 64);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch { return false; }
}
function makeToken() { return crypto.randomBytes(32).toString('hex'); }

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  raw.split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0,i).trim()] = decodeURIComponent(part.slice(i+1).trim());
  });
  return out;
}

let stateCache = null;
function readState() {
  if (stateCache) return JSON.parse(JSON.stringify(stateCache));
  try {
    if (fs.existsSync(DB_PATH)) {
      stateCache = normalizeState(JSON.parse(fs.readFileSync(DB_PATH, 'utf8')));
      return JSON.parse(JSON.stringify(stateCache));
    }
  } catch (e) { console.error('[HAM-PM] read state failed:', e.message); }
  stateCache = normalizeState(getDefaultData());
  writeState(stateCache);
  return JSON.parse(JSON.stringify(stateCache));
}
function writeState(state) {
  const clean = normalizeState(state);
  const tmp = DB_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(clean, null, 2), 'utf8');
  fs.renameSync(tmp, DB_PATH);
  stateCache = clean;
  return JSON.parse(JSON.stringify(clean));
}
function addLog(state, level, text) {
  state.logs.unshift({ time: nowStamp(), level, text: String(text || '') });
  if (state.logs.length > 200) state.logs = state.logs.slice(0, 200);
}

let usersCache = null;
function normalizeUser(u) {
  const roles = Array.isArray(u?.roles) ? u.roles.filter(r => ROLE_VALUES.includes(r)) : [];
  const finalRoles = roles.length ? Array.from(new Set(roles)) : ['NHAN_SU'];
  return {
    username: String(u?.username || '').trim().toLowerCase(),
    name: String(u?.name || '').trim(),
    password_hash: String(u?.password_hash || ''),
    roles: finalRoles,
    active: u?.active !== false,
    created_at: String(u?.created_at || nowIso())
  };
}
function readUsers() {
  if (usersCache) return JSON.parse(JSON.stringify(usersCache));
  try {
    if (fs.existsSync(USERS_PATH)) {
      const arr = JSON.parse(fs.readFileSync(USERS_PATH, 'utf8'));
      usersCache = Array.isArray(arr) ? arr.map(normalizeUser).filter(u => u.username && u.password_hash) : [];
    } else {
      usersCache = [normalizeUser({
        username: 'admin', name: 'Admin', password_hash: hashPassword(DEFAULT_PASSWORD),
        roles: ['ADMIN','QUAN_LY','SALES','NHAN_SU'], active: true, created_at: nowIso()
      })];
      writeUsers(usersCache);
    }
  } catch (e) {
    console.error('[HAM-PM] read users failed:', e.message);
    usersCache = [normalizeUser({ username:'admin', name:'Admin', password_hash: hashPassword(DEFAULT_PASSWORD), roles:['ADMIN','QUAN_LY','SALES','NHAN_SU'], active:true, created_at: nowIso() })];
  }
  return JSON.parse(JSON.stringify(usersCache));
}
function writeUsers(users) {
  const clean = (Array.isArray(users) ? users : []).map(normalizeUser).filter(u => u.username && u.password_hash);
  const tmp = USERS_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(clean, null, 2), 'utf8');
  fs.renameSync(tmp, USERS_PATH);
  usersCache = clean;
  return JSON.parse(JSON.stringify(clean));
}

let sessionsCache = null;
function readSessions() {
  if (sessionsCache) return JSON.parse(JSON.stringify(sessionsCache));
  try {
    if (fs.existsSync(SESSIONS_PATH)) {
      const obj = JSON.parse(fs.readFileSync(SESSIONS_PATH, 'utf8'));
      sessionsCache = obj && typeof obj === 'object' ? obj : {};
    } else {
      sessionsCache = {};
      writeSessions(sessionsCache);
    }
  } catch (e) {
    console.error('[HAM-PM] read sessions failed:', e.message);
    sessionsCache = {};
  }
  return JSON.parse(JSON.stringify(sessionsCache));
}
function writeSessions(sessions) {
  const clean = sessions && typeof sessions === 'object' ? sessions : {};
  const tmp = SESSIONS_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(clean, null, 2), 'utf8');
  fs.renameSync(tmp, SESSIONS_PATH);
  sessionsCache = clean;
  return JSON.parse(JSON.stringify(clean));
}
function publicUser(u) { return { username: u.username, name: u.name, roles: u.roles, active: u.active }; }
function getAuthUser(req) {
  const cookies = parseCookies(req);
  const token = cookies.ham_pm_session;
  if (!token) return null;
  const sessions = readSessions();
  const sess = sessions[token];
  if (!sess) return null;
  if (sess.expires_at && Date.parse(sess.expires_at) < Date.now()) { delete sessions[token]; writeSessions(sessions); return null; }
  const user = readUsers().find(u => u.username === sess.username && u.active);
  if (!user) return null;
  return { token, ...publicUser(user) };
}
function requireAuth(req, res) {
  const user = getAuthUser(req);
  if (!user) { json(res, 401, { ok:false, error: 'Chưa đăng nhập' }); return null; }
  return user;
}
function hasRole(user, role) { return !!user && Array.isArray(user.roles) && user.roles.includes(role); }
function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}
function json(res, status, payload) { sendJson(res, status, payload); }

async function readBody(req, limit = 2 * 1024 * 1024) {
  return await new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > limit) { reject(new Error('Payload too large')); req.destroy(); }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}
function safeText(v, max = 5000) { return String(v ?? '').trim().slice(0, max); }

const TYPE_ABBR = { 
  'Cảnh quan':'CQ','Chất lượng sản phẩm':'CLSP','Hệ thống quản lý':'HTQL','Dịch vụ khác':'DVK',
  'OCOP':'OCOP','Giảm nghèo':'GNG','Giảm nghèo bền vững':'GNG','VietGAP':'VGAP','MSVT':'MSVT','Mã số vùng trồng (MSVT)':'MSVT','Chuỗi giá trị':'CGT','Khác':'KHAC'
};
function stripDiacritics(str) {
  return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
}
function provinceCode(input) {
  const raw = safeText(input, 120);
  if (!raw) return 'XX';
  const s = stripDiacritics(raw).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const known = [
    ['da nang','DN'],['ha noi','HN'],['ho chi minh','HCM'],['tp ho chi minh','HCM'],['hcm','HCM'],
    ['hai phong','HP'],['can tho','CT'],['an giang','AG'],['ba ria vung tau','BRVT'],['bac giang','BG'],
    ['bac kan','BK'],['bac lieu','BL'],['bac ninh','BN'],['ben tre','BTR'],['binh dinh','BDI'],
    ['binh duong','BDG'],['binh phuoc','BP'],['binh thuan','BTN'],['ca mau','CM'],['cao bang','CB'],
    ['dak lak','DL'],['dac lak','DL'],['dak nong','DNO'],['dien bien','DB'],['dong nai','DNA'],
    ['dong thap','DT'],['gia lai','GL'],['ha giang','HG'],['ha nam','HNA'],['ha tinh','HT'],
    ['hai duong','HD'],['hau giang','HGI'],['hoa binh','HB'],['hung yen','HY'],['khanh hoa','KH'],
    ['kien giang','KG'],['kon tum','KT'],['lai chau','LCH'],['lam dong','LD'],['lang son','LS'],
    ['lao cai','LC'],['long an','LA'],['nam dinh','ND'],['nghe an','NA'],['ninh binh','NB'],
    ['ninh thuan','NT'],['phu tho','PT'],['phu yen','PY'],['quang binh','QB'],['quang nam','QNA'],
    ['quang ngai','QNG'],['quang ninh','QNI'],['quang tri','QT'],['soc trang','ST'],['son la','SL'],
    ['tay ninh','TN'],['thai binh','TB'],['thai nguyen','TNG'],['thanh hoa','TH'],['thua thien hue','HUE'],['hue','HUE'],
    ['tien giang','TG'],['tra vinh','TV'],['tuyen quang','TQ'],['vinh long','VL'],['vinh phuc','VP'],['yen bai','YB']
  ];
  for (const [name, code] of known) if (s === name || s.includes(name)) return code;
  const parts = s.split(' ').filter(Boolean).filter(p => !['tinh','tp','thanh','pho','city','province'].includes(p));
  if (!parts.length) return 'XX';
  return (parts.map(p => p[0]).join('').toUpperCase().slice(0, 4) || 'XX');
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

function syncUsersWithStaff(state) {
  const users = readUsers();
  let changed = false;
  for (const st of state.staff) {
    const username = String(st.id || '').trim().toLowerCase();
    if (!username) continue;
    const idx = users.findIndex(u => u.username === username);
    const role = ROLE_VALUES.includes(st.position) ? st.position : 'NHAN_SU';
    if (idx === -1) {
      users.push(normalizeUser({
        username, name: st.name, password_hash: hashPassword(DEFAULT_PASSWORD), roles: [role], active: true, created_at: nowIso()
      }));
      changed = true;
    } else {
      const u = users[idx];
      if (u.name !== st.name) { u.name = st.name; changed = true; }
      // keep existing roles if admin edited; but ensure has at least position
      if (!u.roles.includes(role)) { u.roles.push(role); changed = true; }
    }
  }
  if (changed) writeUsers(users);
  return readUsers();
}

function handleApi(req, res, url) {
  // Auth
  if (req.method === 'POST' && url.pathname === '/api/login') {
    return readBody(req).then((body) => {
      const username = safeText(body.username, 60).toLowerCase();
      const password = String(body.password || '');
      const users = readUsers();
      const user = users.find(u => u.username === username && u.active);
      if (!user || !verifyPassword(password, user.password_hash)) {
        return json(res, 401, { ok:false, error: 'Sai tài khoản hoặc mật khẩu' });
      }
      const token = makeToken();
      const sessions = readSessions();
      sessions[token] = { username: user.username, created_at: nowIso(), expires_at: new Date(Date.now() + 7*24*3600*1000).toISOString() };
      writeSessions(sessions);
      sendJson(res, 200, { ok:true, user: publicUser(user) }, {
        'Set-Cookie': `ham_pm_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7*24*3600}`
      });
    }).catch(err => json(res, 400, { ok:false, error: err.message || 'Invalid request' }));
  }

  if (req.method === 'POST' && url.pathname === '/api/logout') {
    const cookies = parseCookies(req);
    const token = cookies.ham_pm_session;
    if (token) { const sessions = readSessions(); delete sessions[token]; writeSessions(sessions); }
    sendJson(res, 200, { ok:true }, { 'Set-Cookie': 'ham_pm_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/me') {
    const user = getAuthUser(req);
    if (!user) return json(res, 401, { ok:false, error: 'Chưa đăng nhập' });
    return json(res, 200, { ok:true, user: { username:user.username, name:user.name, roles:user.roles, active:user.active } });
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return json(res, 200, { ok: true, time: nowIso() });
  }

  // Protected routes
  const auth = requireAuth(req, res);
  if (!auth) return;

  if (req.method === 'GET' && url.pathname === '/api/state') {
    const state = readState();
    syncUsersWithStaff(state);
    return json(res, 200, { ok: true, state, user: auth, roleLabels: ROLE_LABELS });
  }

  if (req.method === 'PUT' && url.pathname === '/api/state') {
    return readBody(req).then((body) => {
      if (!body || typeof body.state !== 'object') return json(res, 400, { ok: false, error: 'Missing state' });
      // Any authenticated user can save state (UI restricts by role); admin/manager manage users.
      const saved = writeState(body.state);
      syncUsersWithStaff(saved);
      return json(res, 200, { ok: true, state: saved, updated_at: nowIso() });
    }).catch((err) => json(res, 400, { ok: false, error: err.message || 'Invalid request' }));
  }

  // User management (admin only)
  if (url.pathname === '/api/users' || url.pathname.startsWith('/api/users/')) {
    if (!hasRole(auth,'ADMIN')) return json(res, 403, { ok:false, error: 'Chỉ admin được quản lý tài khoản' });

    if (req.method === 'GET' && url.pathname === '/api/users') {
      const users = readUsers().map(publicUser);
      return json(res, 200, { ok:true, users, roleLabels: ROLE_LABELS, defaultPassword: DEFAULT_PASSWORD });
    }

    if (req.method === 'POST' && url.pathname === '/api/users') {
      return readBody(req).then((body) => {
        const username = safeText(body.username, 60).toLowerCase();
        const name = safeText(body.name, 120);
        const roles = Array.isArray(body.roles) ? body.roles.filter(r => ROLE_VALUES.includes(r)) : [];
        const password = String(body.password || DEFAULT_PASSWORD);
        if (!username || !name) return json(res, 400, { ok:false, error: 'Thiếu tên tài khoản hoặc họ tên' });
        if (!roles.length) return json(res, 400, { ok:false, error: 'Chọn ít nhất 1 vai trò' });
        const users = readUsers();
        if (users.some(u => u.username === username)) return json(res, 409, { ok:false, error: 'Tài khoản đã tồn tại' });
        users.push(normalizeUser({ username, name, roles, password_hash: hashPassword(password), active: true, created_at: nowIso() }));
        writeUsers(users);
        return json(res, 201, { ok:true, users: readUsers().map(publicUser) });
      }).catch(err => json(res, 400, { ok:false, error: err.message || 'Invalid request' }));
    }

    if (req.method === 'PUT' && url.pathname.startsWith('/api/users/')) {
      const username = decodeURIComponent(url.pathname.slice('/api/users/'.length)).trim().toLowerCase();
      return readBody(req).then((body) => {
        const users = readUsers();
        const u = users.find(x => x.username === username);
        if (!u) return json(res, 404, { ok:false, error: 'Không tìm thấy tài khoản' });
        if (body.name != null) u.name = safeText(body.name, 120) || u.name;
        if (Array.isArray(body.roles) && body.roles.length) u.roles = Array.from(new Set(body.roles.filter(r => ROLE_VALUES.includes(r))));
        if (body.active != null) u.active = !!body.active;
        if (body.resetPassword) u.password_hash = hashPassword(String(body.newPassword || DEFAULT_PASSWORD));
        writeUsers(users);
        return json(res, 200, { ok:true, users: readUsers().map(publicUser) });
      }).catch(err => json(res, 400, { ok:false, error: err.message || 'Invalid request' }));
    }

    if (req.method === 'DELETE' && url.pathname.startsWith('/api/users/')) {
      const username = decodeURIComponent(url.pathname.slice('/api/users/'.length)).trim().toLowerCase();
      if (username === 'admin') return json(res, 400, { ok:false, error: 'Không thể xóa tài khoản admin mặc định' });
      const users = readUsers();
      const next = users.filter(u => u.username !== username);
      if (next.length === users.length) return json(res, 404, { ok:false, error: 'Không tìm thấy tài khoản' });
      writeUsers(next);
      return json(res, 200, { ok:true, users: readUsers().map(publicUser) });
    }
  }

  // Existing APIs (protected by role)
  if (req.method === 'POST' && url.pathname === '/api/projects') {
    if (!(hasRole(auth,'ADMIN') || hasRole(auth,'SALES') || hasRole(auth,'QUAN_LY'))) return json(res,403,{ok:false,error:'Không có quyền tạo dự án'});
    return readBody(req).then((body) => {
      const state = readState();
      const name = safeText(body.name, 300);
      const org = safeText(body.org, 300);
      const typeMain = safeText(body.typeMain, 120);
      const type = safeText(body.type, 120) || 'Khác';
      const normType = normalizeProjectType(type, typeMain);
      if (!name || !org) return json(res, 400, { ok: false, error: 'Thiếu tên dự án hoặc đơn vị chủ quản' });
      const id = makeProjectId(normType.typeMain, body.location || body.province || org, state.projects);
      const project = normalizeProjectData({
        id, name, org, location: safeText(body.location, 200), duration: safeText(body.duration, 200),
        type: normType.type, typeMain: normType.typeMain,
        deadline: safeText(body.deadline, 30), docs: safeText(body.docs, 4000), note: safeText(body.note, 4000),
        status: 'CHO_DUYET', assignedTo: '', managerNote: '', progress: 0, hasBlocker: false, driveLinks: [], feedbacks: [],
        audit: [{ time: nowStamp(), by: auth.username.toUpperCase(), action: `Tạo dự án mới (${normType.typeMain} / ${normType.type}) và gửi Quản lý duyệt.` }]
      });
      state.projects.unshift(project);
      addLog(state, 'WARN', `[${auth.username}] Tạo & gửi duyệt dự án ${id}: ${name}.`);
      const saved = writeState(state);
      return json(res, 201, { ok: true, project, state: saved });
    }).catch((err) => json(res, 400, { ok: false, error: err.message || 'Invalid request' }));
  }

  if (req.method === 'POST' && url.pathname === '/api/staff') {
    if (!(hasRole(auth,'ADMIN') || hasRole(auth,'QUAN_LY'))) return json(res,403,{ok:false,error:'Không có quyền thêm nhân sự'});
    return readBody(req).then((body) => {
      const state = readState();
      const id = safeText(body.id, 40).toUpperCase();
      const name = safeText(body.name, 120);
      const email = safeText(body.email, 160).toLowerCase();
      const position = ROLE_VALUES.includes(body.position) ? body.position : 'NHAN_SU';
      if (!id || !name) return json(res, 400, { ok: false, error: 'Thiếu mã/tên nhân sự' });
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 400, { ok:false, error: 'Email không hợp lệ' });
      if (state.staff.some((s) => s.id === id)) return json(res, 409, { ok: false, error: `Mã nhân sự ${id} đã tồn tại` });
      if (email && state.staff.some((s) => String(s.email || '').toLowerCase() === email)) return json(res, 409, { ok:false, error: 'Email này đã được dùng cho nhân sự khác' });
      state.staff.push({ id, name, email, position, title: ROLE_LABELS[position] });
      addLog(state, 'INFO', `[${auth.username}] Thêm nhân sự mới ${id} ${name} (${ROLE_LABELS[position]})${email ? ` <${email}>` : ''}.`);
      const saved = writeState(state);
      syncUsersWithStaff(saved); // auto-create login
      return json(res, 201, { ok: true, staff: { id, name, email, position, title: ROLE_LABELS[position] }, state: saved, defaultPassword: DEFAULT_PASSWORD });
    }).catch((err) => json(res, 400, { ok: false, error: err.message || 'Invalid request' }));
  }

  if (req.method === 'PUT' && url.pathname.startsWith('/api/staff/')) {
    if (!(hasRole(auth,'ADMIN') || hasRole(auth,'QUAN_LY'))) return json(res,403,{ok:false,error:'Không có quyền sửa nhân sự'});
    const id = decodeURIComponent(url.pathname.slice('/api/staff/'.length)).trim().toUpperCase();
    return readBody(req).then((body) => {
      const state = readState();
      const staff = state.staff.find(s => s.id === id);
      if (!staff) return json(res, 404, { ok:false, error:'Không tìm thấy nhân sự' });
      if (body.name != null) staff.name = safeText(body.name, 120) || staff.name;
      if (body.position && ROLE_VALUES.includes(body.position)) { staff.position = body.position; staff.title = ROLE_LABELS[body.position]; }
      if (body.email != null) {
        const email = safeText(body.email, 160).toLowerCase();
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 400, { ok:false, error:'Email không hợp lệ' });
        // Cho phép để trống để xóa email; chặn trùng email với nhân sự khác
        if (email && state.staff.some(s => s.id !== id && String(s.email || '').toLowerCase() === email)) {
          return json(res, 409, { ok:false, error:'Email này đã được dùng cho nhân sự khác' });
        }
        staff.email = email;
      }
      addLog(state, 'INFO', `[${auth.username}] Cập nhật nhân sự ${id}${staff.email ? ` (email: ${staff.email})` : ''}.`);
      const saved = writeState(state);
      return json(res, 200, { ok:true, staff, state: saved });
    }).catch((err) => json(res, 400, { ok:false, error: err.message || 'Invalid request' }));
  }

  if (req.method === 'DELETE' && url.pathname.startsWith('/api/staff/')) {
    if (!(hasRole(auth,'ADMIN') || hasRole(auth,'QUAN_LY'))) return json(res,403,{ok:false,error:'Không có quyền xóa nhân sự'});
    const id = decodeURIComponent(url.pathname.slice('/api/staff/'.length)).trim().toUpperCase();
    const state = readState();
    const idx = state.staff.findIndex((s) => s.id === id);
    if (idx === -1) return json(res, 404, { ok: false, error: 'Không tìm thấy nhân sự' });
    const [removed] = state.staff.splice(idx, 1);
    let affected = 0;
    for (const p of state.projects) {
      if (p.assignedTo === id) { p.assignedTo = ''; p.audit.push({ time: nowStamp(), by: auth.username.toUpperCase(), action: `Gỡ nhân sự ${id} khỏi dự án (đã xóa nhân sự).` }); affected += 1; }
    }
    addLog(state, 'WARN', `[${auth.username}] Xóa nhân sự ${removed.id} ${removed.name}. Ảnh hưởng ${affected} dự án.`);
    const saved = writeState(state);
    // also deactivate user account
    const users = readUsers();
    const u = users.find(x => x.username === id.toLowerCase());
    if (u && u.username !== 'admin') { u.active = false; writeUsers(users); }
    return json(res, 200, { ok: true, state: saved, affected });
  }

  if (req.method === 'POST' && url.pathname === '/api/reset') {
    if (!hasRole(auth,'ADMIN')) return json(res,403,{ok:false,error:'Chỉ admin mới được xóa dữ liệu'});
    return readBody(req).then((body) => {
      const mode = String(body?.mode || 'all');
      const state = readState();
      let saved;
      if (mode === 'projects') {
        state.projects = [];
        addLog(state, 'WARN', `[${auth.username}] Xóa dữ liệu dự án (giữ nhân sự).`);
        saved = writeState(state);
      } else if (mode === 'staff') {
        const removed = state.staff.length;
        state.staff = [];
        state.activeStaffId = '';
        for (const p of state.projects) {
          p.assignedTo = '';
          p.executorId = '';
          p.paymentAssigneeId = '';
          p.audit.push({ time: nowStamp(), by: auth.username.toUpperCase(), action: 'Xóa dữ liệu nhân sự: gỡ người phụ trách/thực hiện/thanh toán khỏi dự án.' });
        }
        addLog(state, 'WARN', `[${auth.username}] Xóa dữ liệu nhân sự (${removed} người, giữ dự án).`);
        saved = writeState(state);
        // khóa các tài khoản không phải admin (giữ admin)
        const users = readUsers();
        let changed = false;
        for (const u of users) {
          if (u.username !== 'admin') { u.active = false; changed = true; }
        }
        if (changed) writeUsers(users);
      } else {
        saved = writeState(getDefaultData());
      }
      return json(res, 200, { ok: true, state: saved, mode });
    }).catch((err) => json(res, 400, { ok:false, error: err.message || 'Invalid request' }));
  }

  return json(res, 404, { ok: false, error: 'Not found' });
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon'
};

function serveStatic(req, res, url) {
  let reqPath = decodeURIComponent(url.pathname);
  if (reqPath === '/') reqPath = '/index.html';
  const filePath = path.normalize(path.join(STATIC_DIR, reqPath));
  if (!filePath.startsWith(STATIC_DIR)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(filePath, (err, data) => {
    if (err) {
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
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' });
    res.end(); return;
  }
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end('Method Not Allowed'); return; }
  return serveStatic(req, res, url);
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`[HAM-PM] Port ${PORT} đang được dùng. Hãy đổi PORT (vd set PORT=3001) hoặc tắt tiến trình đang dùng port này.`);
    process.exit(1);
  }
  console.error('[HAM-PM] Server error:', err);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const shownHost = (HOST === '0.0.0.0' || HOST === '::') ? 'localhost' : HOST;
  console.log(`[HAM-PM] Server running at http://${shownHost}:${PORT}`);
  if (HOST === '0.0.0.0' || HOST === '::') {
    console.log(`[HAM-PM] LAN mode: use http://<IP-may-chu>:${PORT} from other devices`);
  }
  console.log(`[HAM-PM] Data file: ${DB_PATH}`);
});
