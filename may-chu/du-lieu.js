// Kho dữ liệu máy chủ: node:sqlite (WAL mode) tại du-lieu/jxoffline.sqlite
//   - Bảng accounts(ten, data, updated_at): lưu 100% dữ liệu tài khoản + nhân vật (ACID transaction, an toàn khi cúp điện / tắt đột ngột).
//   - Bảng kv_meta(key, value, updated_at): metadata hệ thống (phiên bản schema, trạng thái di trú JSON -> SQLite).
//   - Tự động di trú (migrate) toàn bộ tệp cũ trong du-lieu/tai-khoan/*.json ở lần mở DB đầu tiên (giữ nguyên tệp JSON cũ làm bản dự phòng).
//   - du-lieu/da-xoa/           nhân vật / tài khoản đã xóa (lưu JSON để cứu nếu xóa nhầm).
//   - du-lieu/sao-luu/<ngày>/   sao lưu nóng SQLite (VACUUM INTO) + xuất bản JSON tài khoản + tệp dữ liệu chung mỗi ngày, giữ SAO_LUU_GIU bản mới nhất.
//   - Hỗ trợ đa tiến trình an toàn (chay-game.js + quan-tri.js chạy song song nhờ WAL + busy_timeout = 5000ms).
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

let DatabaseSync = null;
if (process.env.VL_STORAGE !== "json") {
  try { ({ DatabaseSync } = require("node:sqlite")); } catch { DatabaseSync = null; }
}
const USE_SQLITE = !!DatabaseSync;

const ROOT = process.env.VL_DU_LIEU || path.join(__dirname, "..", "du-lieu"); // VL_DU_LIEU: thư mục khác (chạy thử không đụng dữ liệu thật)
const TK = path.join(ROOT, "tai-khoan");
const DB_PATH = path.join(ROOT, "jxoffline.sqlite");
const SLOT_N = 9999, INIT_SLOTS = 3, SAO_LUU_GIU = 7;
const TEN_RE = /^[a-z0-9_]{3,20}$/; // tên tài khoản: chữ thường không dấu, số, _

const tenTk = (s) => String(s || "").trim().toLowerCase();

const mkDone = new Set();
function ghi(file, obj) {
  const dir = path.dirname(file);
  if (!mkDone.has(dir)) { fs.mkdirSync(dir, { recursive: true }); mkDone.add(dir); }
  const tmp = file + "." + process.pid + ".tmp";
  const raw = JSON.stringify(obj);
  fs.writeFileSync(tmp, raw);
  fs.renameSync(tmp, file);
  return raw;
}

let _db = null;
let _stGet = null, _stUpsert = null, _stHas = null, _stAll = null, _stDel = null;
let _stMetaGet = null, _stMetaSet = null;
let _txDepth = 0;

// Bộ nhớ đệm JSON (chỉ dùng khi USE_SQLITE = false — vd Node 18 trên iOS nodejs-mobile)
const _jsonCache = new Map();
let _jsonLoaded = false;

function _napJson() {
  if (_jsonLoaded) return;
  fs.mkdirSync(TK, { recursive: true });
  let files = [];
  try { files = fs.readdirSync(TK).filter((f) => f.endsWith(".json")); } catch {}
  for (const f of files) {
    const ten = tenTk(f.slice(0, -5));
    if (!TEN_RE.test(ten)) continue;
    try {
      const obj = JSON.parse(fs.readFileSync(path.join(TK, f), "utf8"));
      if (obj && typeof obj === "object") {
        obj.ten = ten;
        _jsonCache.set(ten, JSON.stringify(obj));
      }
    } catch (e) {
      console.error(`[du-lieu] Bỏ qua tệp JSON lỗi ${f}: ${e.message}`);
    }
  }
  _jsonLoaded = true;
}

function moDb() {
  if (!USE_SQLITE) { _napJson(); return null; }
  if (_db) return _db;
  fs.mkdirSync(ROOT, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    PRAGMA cache_size = -16000;
    PRAGMA temp_store = MEMORY;
    CREATE TABLE IF NOT EXISTS accounts (
      ten TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS kv_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
  _db = db;
  _stGet = db.prepare("SELECT data FROM accounts WHERE ten = ?");
  _stUpsert = db.prepare("INSERT INTO accounts (ten, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(ten) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at");
  _stHas = db.prepare("SELECT 1 AS ok FROM accounts WHERE ten = ? LIMIT 1");
  _stAll = db.prepare("SELECT data FROM accounts ORDER BY ten");
  _stDel = db.prepare("DELETE FROM accounts WHERE ten = ?");
  _stMetaGet = db.prepare("SELECT value FROM kv_meta WHERE key = ?");
  _stMetaSet = db.prepare("INSERT INTO kv_meta (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at");

  diTruJsonNeuCan();
  return _db;
}

function tx(fn) {
  if (!USE_SQLITE) { _napJson(); return fn(null); }
  const db = moDb();
  if (_txDepth > 0) return fn(db);
  db.exec("BEGIN IMMEDIATE");
  _txDepth++;
  try {
    const res = fn(db);
    db.exec("COMMIT");
    return res;
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch {}
    throw e;
  } finally {
    _txDepth--;
  }
}

// Tự động di trú dữ liệu từ du-lieu/tai-khoan/*.json sang SQLite ở lần chạy đầu tiên (không xóa tệp JSON cũ)
function diTruJsonNeuCan() {
  const da = _stMetaGet.get("migrated_json_v1");
  if (da) return;
  let files = [];
  try { files = fs.readdirSync(TK).filter((f) => f.endsWith(".json")); } catch {}
  let count = 0;
  tx(() => {
    const now = Date.now();
    for (const f of files) {
      const ten = tenTk(f.slice(0, -5));
      if (!TEN_RE.test(ten)) continue;
      if (_stHas.get(ten)) continue;
      try {
        const raw = fs.readFileSync(path.join(TK, f), "utf8");
        const obj = JSON.parse(raw);
        if (!obj || typeof obj !== "object") continue;
        obj.ten = ten;
        _stUpsert.run(ten, JSON.stringify(obj), now);
        count++;
      } catch (e) {
        console.error(`[du-lieu] Bỏ qua tệp JSON lỗi khi di trú ${f}: ${e.message}`);
      }
    }
    _stMetaSet.run("migrated_json_v1", JSON.stringify({ luc: now, soTk: count }), now);
  });
  if (count > 0) console.log(`[du-lieu] Đã di trú ${count} tài khoản từ JSON sang SQLite (${DB_PATH}).`);
}

function dongDb() {
  if (!USE_SQLITE) return;
  if (!_db) return;
  try { _db.exec("PRAGMA wal_checkpoint(TRUNCATE);"); } catch {}
  try { _db.close(); } catch {}
  _db = null;
  _stGet = _stUpsert = _stHas = _stAll = _stDel = _stMetaGet = _stMetaSet = null;
}

function thongTinDb() {
  if (!USE_SQLITE) {
    _napJson();
    return {
      engine: "json",
      journalMode: "file",
      dbPath: TK,
      accountsCount: _jsonCache.size
    };
  }
  const db = moDb();
  const jm = db.prepare("PRAGMA journal_mode").get();
  const cnt = db.prepare("SELECT COUNT(*) AS n FROM accounts").get();
  return {
    engine: "node:sqlite",
    journalMode: jm ? jm.journal_mode : "unknown",
    dbPath: DB_PATH,
    accountsCount: cnt ? cnt.n : 0
  };
}

function docTk(ten) {
  ten = tenTk(ten);
  if (!TEN_RE.test(ten)) return null;
  if (!USE_SQLITE) {
    _napJson();
    const raw = _jsonCache.get(ten);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  }
  moDb();
  const row = _stGet.get(ten);
  if (!row) return null;
  try { return JSON.parse(row.data); } catch { return null; }
}

function ghiTk(tk) {
  const ten = tenTk(tk.ten);
  if (!TEN_RE.test(ten)) throw new Error(`Tên tài khoản không hợp lệ: ${tk.ten}`);
  tk.ten = ten;
  if (!USE_SQLITE) {
    _napJson();
    const raw = ghi(path.join(TK, ten + ".json"), tk);
    _jsonCache.set(ten, raw);
    return;
  }
  moDb();
  _stUpsert.run(ten, JSON.stringify(tk), Date.now());
}

const coTk = (ten) => {
  ten = tenTk(ten);
  if (!TEN_RE.test(ten)) return false;
  if (!USE_SQLITE) { _napJson(); return _jsonCache.has(ten); }
  moDb();
  return !!_stHas.get(ten);
};

function dsTk() {
  if (!USE_SQLITE) {
    _napJson();
    const out = [];
    for (const ten of [..._jsonCache.keys()].sort()) {
      try { out.push(JSON.parse(_jsonCache.get(ten))); } catch {}
    }
    return out;
  }
  moDb();
  const rows = _stAll.all();
  const out = [];
  for (const r of rows) {
    try { out.push(JSON.parse(r.data)); } catch {}
  }
  return out;
}

// mật khẩu: scrypt + muối ngẫu nhiên; so bằng timingSafeEqual
function bam(mk) {
  const muoi = crypto.randomBytes(16);
  return "scrypt$" + muoi.toString("hex") + "$" + crypto.scryptSync(String(mk), muoi, 64).toString("hex");
}
function dungMk(tk, mk) {
  const [kieu, muoi, h] = String(tk.bam || "").split("$");
  if (kieu !== "scrypt" || !muoi || !h) return false;
  const a = crypto.scryptSync(String(mk), Buffer.from(muoi, "hex"), 64), b = Buffer.from(h, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// tài khoản đầu tiên của máy chủ là quản trị
function taoTk(ten, mk, admin) {
  ten = tenTk(ten);
  if (!TEN_RE.test(ten)) throw new Error("Tên tài khoản 3–20 ký tự: chữ thường không dấu, số, dấu _");
  if (String(mk || "").length < 4) throw new Error("Mật khẩu cần ít nhất 4 ký tự");
  return tx(() => {
    if (!USE_SQLITE) {
      if (_jsonCache.has(ten)) throw new Error(`Tài khoản ${ten} đã có`);
      const tk = { v: 1, ten, bam: bam(mk), admin: !!admin || _jsonCache.size === 0, phien: null, nv: Array(INIT_SLOTS).fill(null), tao: Date.now(), vao: null };
      const raw = ghi(path.join(TK, ten + ".json"), tk);
      _jsonCache.set(ten, raw);
      return tk;
    }
    if (_stHas.get(ten)) throw new Error(`Tài khoản ${ten} đã có`);
    const cnt = _db.prepare("SELECT COUNT(*) AS n FROM accounts").get();
    const tk = { v: 1, ten, bam: bam(mk), admin: !!admin || (cnt && cnt.n === 0), phien: null, nv: Array(INIT_SLOTS).fill(null), tao: Date.now(), vao: null };
    _stUpsert.run(ten, JSON.stringify(tk), Date.now());
    return tk;
  });
}

function doiMk(ten, mk) {
  const tk = docTk(ten); if (!tk) throw new Error(`Không có tài khoản ${tenTk(ten)}`);
  if (String(mk || "").length < 4) throw new Error("Mật khẩu cần ít nhất 4 ký tự");
  tk.bam = bam(mk); tk.phien = null; ghiTk(tk); // đổi mật khẩu thì đăng xuất mọi nơi
  return tk;
}

// tên nhân vật dùng chung cả máy chủ: so không phân biệt hoa thường, gộp khoảng trắng
const khoaTen = (s) => String(s || "").normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
function tenDaCo(ten) {
  const k = khoaTen(ten);
  return dsTk().some((tk) => tk.nv.some((h) => h && khoaTen(h.name) === k));
}

function catXoa(tk, o) {
  const h = tk.nv[o]; if (!h) return;
  ghi(path.join(ROOT, "da-xoa", `${tk.ten}-${o}-${Date.now()}.json`), h);
}

// xóa tài khoản (bảng quản trị): xuất bản JSON sang da-xoa/ rồi xóa khỏi SQLite
function xoaTk(ten) {
  ten = tenTk(ten);
  const tk = docTk(ten);
  if (!tk) throw new Error(`Không có tài khoản ${ten}`);
  ghi(path.join(ROOT, "da-xoa", `tk-${ten}-${Date.now()}.json`), tk);
  if (!USE_SQLITE) {
    _napJson();
    _jsonCache.delete(ten);
    try { fs.unlinkSync(path.join(TK, ten + ".json")); } catch {}
    return;
  }
  moDb();
  _stDel.run(ten);
}

// sao lưu vào sao-luu/<YYYY-MM-DD>/ (mỗi ngày 1 bản, giữ SAO_LUU_GIU bản mới nhất):
//   1) Bản chụp SQLite nhất quán bằng VACUUM INTO (khi dùng SQLite)
//   2) Xuất bản <ten>.json từng tài khoản để dễ đối chiếu/cứu hộ thủ công
//   3) Sao chép các tệp dữ liệu chung (ma-qua.json, bang-hoi.json, su-kien-30.json, phu-quy.json, phong-giu.json)
function saoLuu() {
  const db = moDb();
  const list = dsTk();
  if (!list.length) return null;
  const ngay = new Date().toISOString().slice(0, 10), dir = path.join(ROOT, "sao-luu", ngay);
  fs.mkdirSync(dir, { recursive: true });
  if (USE_SQLITE && db) {
    const snapFile = path.join(dir, "jxoffline.sqlite");
    try { if (fs.existsSync(snapFile)) fs.unlinkSync(snapFile); } catch {}
    db.exec(`VACUUM INTO '${snapFile.replace(/'/g, "''")}'`);
  }
  for (const tk of list) ghi(path.join(dir, tk.ten + ".json"), tk);
  for (const extra of ["ma-qua.json", "bang-hoi.json", "su-kien-30.json", "phu-quy.json", "phong-giu.json", "anh-hung-thap.json", "thien-tri.json", "xoyo-bxh.json", "cau-hinh-qt.json", "mau-bot.json"]) {
    try { fs.copyFileSync(path.join(ROOT, extra), path.join(dir, extra)); } catch {}
  }
  const cu = fs.readdirSync(path.join(ROOT, "sao-luu")).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort().slice(0, -SAO_LUU_GIU);
  for (const d of cu) fs.rmSync(path.join(ROOT, "sao-luu", d), { recursive: true, force: true });
  return dir;
}

module.exports = { ROOT, DB_PATH, SLOT_N, tenTk, docTk, ghiTk, coTk, dsTk, taoTk, doiMk, dungMk, bam, khoaTen, tenDaCo, catXoa, xoaTk, saoLuu, tx, dongDb, thongTinDb };
