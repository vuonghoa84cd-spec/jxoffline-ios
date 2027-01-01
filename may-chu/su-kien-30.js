// Hệ thống 30 Sự Kiện Tiểu Âu (EVENT2026 V25.6) — quản lý & tương tác qua NPC Lễ Quan mọi bản đồ
// - Chỉ 1 Event hoạt động tại một thời điểm (activeId: 0..30), cấu hình lưu ở du-lieu/su-kien-30.json
// - Đánh quái rơi nguyên liệu đúng Event đang bật (tỷ lệ dropRate 1..100%)
// - Hỗ trợ mở hộp sự kiện (evBox), dùng vật phẩm thưởng sự kiện (evDung), ghép/đổi tại Lễ Quan
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DATA_PATH = path.join(ROOT, "assets/data/ace-events30.json");
const STATE_PATH = path.join(process.env.VL_DU_LIEU || path.join(ROOT, "du-lieu"), "su-kien-30.json");

const PACK = (() => {
  try { return JSON.parse(fs.readFileSync(DATA_PATH, "utf8")); }
  catch { return { events: [] }; }
})();
const BY_ID = new Map((PACK.events || []).map((e) => [e.id, e]));
const MAX_ID = Math.max(30, ...(PACK.events || []).map((e) => e.id | 0));
const BOX_KEY = "ace:ms:1502"; // Túi nguyên liệu (chưa mở — mở ra theo đúng sự kiện đang chạy)

// Lịch 365 ngày phủ đủ 61 sự kiện trên 12 tháng (mỗi tháng 5–6 sự kiện nối tiếp liên tục)
// Mỗi mục: [tháng (1..12), ngày bắt đầu, ngày kết thúc, eventId]
const REALTIME_SCHEDULE = [
  // Tháng 1 (6): Tết Dương lịch & Tết Nguyên Đán
  [1, 1, 5, 19], [1, 6, 10, 45], [1, 11, 15, 4], [1, 16, 20, 20], [1, 21, 25, 16], [1, 26, 31, 33],
  // Tháng 2 (5): Du Xuân & Lễ Tình Nhân
  [2, 1, 5, 54], [2, 6, 10, 58], [2, 11, 16, 29], [2, 17, 22, 48], [2, 23, 29, 49],
  // Tháng 3 (5): Quốc tế Phụ nữ & Hàn Thực
  [3, 1, 6, 55], [3, 7, 12, 22], [3, 13, 18, 9], [3, 19, 24, 31], [3, 25, 31, 52],
  // Tháng 4 (5): Giải phóng miền Nam 30/4
  [4, 1, 6, 15], [4, 7, 12, 36], [4, 13, 18, 51], [4, 19, 24, 23], [4, 25, 30, 38],
  // Tháng 5 (5): Lao động & Chiến trường
  [5, 1, 6, 39], [5, 7, 12, 59], [5, 13, 18, 46], [5, 19, 24, 30], [5, 25, 31, 42],
  // Tháng 6 (5): Sinh nhật Võ Lâm & World Cup
  [6, 1, 6, 1], [6, 7, 12, 8], [6, 13, 18, 6], [6, 19, 24, 27], [6, 25, 30, 41],
  // Tháng 7 (5): Mùa Hè & Luyện Đan
  [7, 1, 6, 32], [7, 7, 12, 35], [7, 13, 18, 7], [7, 19, 24, 34], [7, 25, 31, 60],
  // Tháng 8 (5): Vu Lan & Mãnh Tướng
  [8, 1, 6, 5], [8, 7, 12, 17], [8, 13, 18, 40], [8, 19, 24, 53], [8, 25, 31, 61],
  // Tháng 9 (5): Quốc Khánh 2/9
  [9, 1, 6, 2], [9, 7, 12, 37], [9, 13, 18, 3], [9, 19, 24, 10], [9, 25, 30, 18],
  // Tháng 10 (5): Trung Thu & Thu Hoàng Kim
  [10, 1, 6, 24], [10, 7, 12, 11], [10, 13, 18, 26], [10, 19, 24, 47], [10, 25, 31, 43],
  // Tháng 11 (5): Nhà giáo Việt Nam 20/11
  [11, 1, 6, 14], [11, 7, 12, 13], [11, 13, 18, 12], [11, 19, 24, 56], [11, 25, 30, 44],
  // Tháng 12 (5): Giáng Sinh
  [12, 1, 6, 25], [12, 7, 12, 21], [12, 13, 18, 50], [12, 19, 24, 28], [12, 25, 31, 57],
];

const AUX_PRICE = 100000;
const AUX_QTY = 5;

const TIER_EXP = {
  1: [0.015, 0.06, 500000],
  2: [0.035, 0.12, 1500000],
  3: [0.06, 0.20, 3500000],
};

const MOC12 = [
  {
    idx: 0, diem: 500, k: "ace:ms:4551", n: 5,
    items: [["ace:ms:4551", 5], ["ace:qk:2045", 5]],
    kn: 10000000, knPct: 0.06, cn: 600, hmd: 50, pd: 150, vd: 0, dv: 150, bac: 1000000, xu: 15,
    label: "5× Tinh Hỏa Than + 5× Kim Loại Hiếm",
  },
  {
    idx: 1, diem: 1000, k: "ace:ms:3507", n: 3,
    items: [["ace:ms:3507", 3], ["ace:ms:4549", 5], ["p5:dh:5562", 1]],
    kn: 20000000, knPct: 0.12, cn: 1200, hmd: 100, pd: 0, vd: 200, dv: 300, bac: 2500000, xu: 30,
    label: "3× Huyền Hỏa Than + 5× Bách Luyện + 1× Danh Hiệp GL",
  },
  {
    idx: 2, diem: 2000, k: "ace:ms:4832", n: 20,
    items: [["ace:ms:4832", 20], ["p5:dh:5600", 2], ["p5:pp:5017", 1], ["p5:km:4964", 1], ["ace:ms:4959", 1]],
    kn: 50000000, knPct: 0.20, cn: 2500, hmd: 200, pd: 0, vd: 400, dv: 600, bac: 5000000, xu: 60,
    label: "20× Đại Tinh Ngọc + 2× Phù Văn + Hóa Linh + ĐHNĐ + TĐT",
  },
];

// Bảng ánh xạ vật phẩm nguyên liệu thuộc từng sự kiện (loại trừ BOX_KEY chưa mở) để tự động quy đổi khi sang sự kiện mới
const EV_KEYS_BY_ID = new Map();
const ALL_EV_KEYS = new Set();
for (const e of PACK.events || []) {
  const s = new Set();
  for (const [k] of e.drops || []) if (k && k !== BOX_KEY) { s.add(k); ALL_EV_KEYS.add(k); }
  for (const [k] of e.boxDrops || []) if (k && k !== BOX_KEY) { s.add(k); ALL_EV_KEYS.add(k); }
  for (const r of e.recipes || []) {
    for (const [k] of r.can || []) if (k && k !== BOX_KEY && String(k).startsWith("ace:")) { s.add(k); ALL_EV_KEYS.add(k); }
  }
  EV_KEYS_BY_ID.set(e.id, s);
}

let STATE = {
  activeId: 0,
  dropRate: 4,          // Meta cân bằng: 4% rơi từ quái thường (~40–70 túi/giờ train)
  expRate: 0.3,         // Hệ số quy đổi EXP sự kiện (0.05..2.0, mặc định 0.3)
  maxExpPctItem: 0.12,  // Trần EXP mỗi lần ăn vật phẩm event: tối đa 12% lượng EXP cần lên cấp hiện tại
  maxExpPctRecipe: 0.35,// Trần EXP mỗi lần nộp công thức / mốc sự kiện: tối đa 35% EXP cần lên cấp
  maxExpUseDay: 25,     // Giới hạn ăn vật phẩm EXP sự kiện mỗi ngày (nhân với limitMult)
  limitMult: 1,
  paused: 0,
  dropMode: "box",
  autoSchedule: 1,
};
try {
  if (fs.existsSync(STATE_PATH)) {
    const s = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
    if (s && typeof s === "object") {
      STATE.activeId = Math.max(0, Math.min(MAX_ID, s.activeId | 0));
      STATE.dropRate = Math.max(1, Math.min(100, Number(s.dropRate) || 4));
      if (s.expRate != null) STATE.expRate = Math.max(0.05, Math.min(2, Number(s.expRate) || 0.3));
      if (s.maxExpPctItem != null) STATE.maxExpPctItem = Math.max(0.05, Math.min(1, Number(s.maxExpPctItem) || 0.12));
      if (s.maxExpPctRecipe != null) STATE.maxExpPctRecipe = Math.max(0.1, Math.min(1, Number(s.maxExpPctRecipe) || 0.35));
      if (s.maxExpUseDay != null) STATE.maxExpUseDay = Math.max(5, Math.min(500, (s.maxExpUseDay | 0) || 25));
      STATE.limitMult = Math.max(1, Math.min(10, (s.limitMult | 0) || 1));
      STATE.paused = s.paused ? 1 : 0;
      STATE.dropMode = s.dropMode === "direct" ? "direct" : "box";
      if (s.autoSchedule != null) STATE.autoSchedule = s.autoSchedule ? 1 : 0;
    }
  }
} catch {}

function lichHienTai(nowMs = Date.now()) {
  const vn = new Date(nowMs + 7 * 3600e3);
  const m = vn.getUTCMonth() + 1, d = vn.getUTCDate();
  let idx = REALTIME_SCHEDULE.findIndex(([sm, d1, d2]) => sm === m && d >= d1 && d <= d2);
  if (idx < 0) idx = 0;
  const cur = REALTIME_SCHEDULE[idx];
  const nxt = REALTIME_SCHEDULE[(idx + 1) % REALTIME_SCHEDULE.length];
  const pad = (n) => String(n).padStart(2, "0");
  const nextEv = BY_ID.get(nxt[3]);
  return {
    id: cur[3],
    from: `${pad(cur[1])}/${pad(cur[0])}`,
    to: `${pad(cur[2])}/${pad(cur[0])}`,
    nextId: nxt[3],
    nextName: (nextEv && nextEv.name) || `Event #${nxt[3]}`,
    nextFrom: `${pad(nxt[1])}/${pad(nxt[0])}`,
  };
}

// Tự động đồng bộ sự kiện đang mở theo ngày thực (UTC+7) — đóng sự kiện cũ là nối tiếp sự kiện mới ngay
function dongBoLich(nowMs = Date.now()) {
  const slot = lichHienTai(nowMs);
  if (STATE.autoSchedule && STATE.activeId !== slot.id && BY_ID.has(slot.id)) {
    STATE.activeId = slot.id;
    STATE.paused = 0;
    saveState();
    // dựng lại Tra cứu ở lượt sau (rà soát 13/12): gọi ngay lúc su-kien-30 đang nạp lần đầu thì tra-cuu đọc trangThai chưa có (cảnh báo vòng phụ thuộc)
    setImmediate(() => { try { require("./tra-cuu.js").lamMoi(); } catch {} });
  }
  return slot;
}

// Tự động quy đổi nguyên liệu sự kiện cũ còn tồn trong hành trang thành Túi nguyên liệu (chưa mở, ace:ms:1502)
function quyDoiNguyenLieuCu(DO, h, nowMs = Date.now()) {
  dongBoLich(nowMs);
  if (!h || !Array.isArray(h.bag) || !STATE.activeId) return null;
  const curKeys = EV_KEYS_BY_ID.get(STATE.activeId) || new Set();
  let total = 0;
  for (let i = h.bag.length - 1; i >= 0; i--) {
    const it = h.bag[i];
    if (!it || !it.k || it.k === BOX_KEY) continue;
    if (!ALL_EV_KEYS.has(it.k) || curKeys.has(it.k)) continue;
    total += (it.n | 0) || 1;
    h.bag.splice(i, 1);
  }
  if (total <= 0) return null;
  const N = DO && DO.NOI;
  if (N) themVat(N, h, BOX_KEY, total);
  else {
    const ex = h.bag.find((x) => x && x.k === BOX_KEY);
    if (ex) ex.n = ((ex.n | 0) || 1) + total;
    else h.bag.push({ u: ++h.uN, k: BOX_KEY, n: total });
  }
  const ev = BY_ID.get(STATE.activeId);
  return {
    count: total,
    msg: `Sự kiện cũ đã kết thúc — tự động quy đổi ${total} nguyên liệu cũ thành ${total} Túi nguyên liệu (chưa mở) cho Sự kiện #${STATE.activeId}${ev ? ` (${ev.name})` : ""}!`,
  };
}
dongBoLich();

function saveState() {
  try {
    fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
    fs.writeFileSync(STATE_PATH, JSON.stringify(STATE, null, 2), "utf8");
  } catch {}
}

function pickWeighted(arr) {
  let sum = 0;
  for (const [, w] of arr) sum += Number(w) || 0;
  let r = Math.random() * sum;
  for (const [k, w] of arr) {
    r -= Number(w) || 0;
    if (r <= 0) return k;
  }
  return arr[arr.length - 1][0];
}

function evStore(h) {
  h.ace = h.ace || {};
  h.ace.ev30 = h.ace.ev30 || { exp: {}, lim: {}, day: {}, diem: {} };
  const st = h.ace.ev30;
  st.exp = st.exp || {}; st.lim = st.lim || {}; st.day = st.day || {}; st.diem = st.diem || {};
  if (!st.moc || typeof st.moc !== "object") st.moc = { diem: 0, nhan: [], chuKy: 1 };
  st.moc.diem = st.moc.diem | 0;
  st.moc.nhan = Array.isArray(st.moc.nhan) ? st.moc.nhan : [];
  st.moc.chuKy = Math.max(1, st.moc.chuKy | 0);
  return st;
}

function demVat(h, k) {
  let n = 0;
  for (const it of h.bag || []) if (it && it.k === k) n += (it.n | 0) || 1;
  return n;
}

function truVat(h, k, count) {
  if (count <= 0) return true;
  if (demVat(h, k) < count) return false;
  let need = count;
  for (let i = (h.bag || []).length - 1; i >= 0 && need > 0; i--) {
    const it = h.bag[i];
    if (!it || it.k !== k) continue;
    const st = (it.n | 0) || 1;
    if (st <= need) { need -= st; h.bag.splice(i, 1); }
    else { it.n = st - need; need = 0; }
  }
  return true;
}

function themVat(N, h, k, qty) {
  const n = Math.max(1, qty | 0);
  const def = N.BY && N.BY.get(k);
  if (N.themChong && def) return N.themChong(h, def, n);
  h.bag = h.bag || [];
  h.uN = h.uN | 0;
  const ex = h.bag.find((x) => x && x.k === k);
  if (ex) { ex.n = ((ex.n | 0) || 1) + n; return true; }
  return N.vaoTui(h, { u: ++h.uN, k, n });
}

function themVatAnToan(N, h, k, qty, lyDo = "Thưởng sự kiện") {
  const n = Math.max(1, qty | 0);
  try {
    if (themVat(N, h, k, n)) return true;
  } catch {}
  h.quaCho = [...(Array.isArray(h.quaCho) ? h.quaCho : []), { mon: [{ k, n }], luc: Date.now(), he: 1, loi: lyDo }];
  return false;
}

function effectiveDrops(DO, ev) {
  const N = DO && DO.NOI;
  const eff = new Map();
  if (!ev) return eff;
  const tbl = ev.boxDrops && ev.boxDrops.length ? ev.boxDrops : ev.drops || [];
  let sum = 0;
  for (const [, w] of tbl) sum += Number(w) || 0;
  sum = sum || 100;
  for (const [k, w] of tbl) {
    const p1 = ((Number(w) || 0) * 100) / sum;
    eff.set(k, (eff.get(k) || 0) + p1);
    const def = N && N.BY && N.BY.get(k);
    if (def && def.dung && def.dung.loai === "evBox" && Array.isArray(def.dung.drops)) {
      let s2 = 0;
      for (const [, w2] of def.dung.drops) s2 += Number(w2) || 0;
      s2 = s2 || 100;
      for (const [k2, w2] of def.dung.drops) {
        eff.set(k2, (eff.get(k2) || 0) + (p1 * (Number(w2) || 0)) / s2);
      }
    }
  }
  return eff;
}

function bacCuaCongThuc(DO, ev, r, effDrops) {
  if (!ev || !r) return 1;
  const produced = new Set();
  for (const x of ev.recipes || []) for (const [k] of x.nhan || []) if (k) produced.add(k);
  const rawExp = r.expNhan | 0;
  let minDrop = 100, usesProduced = false;
  for (const [k] of r.can || []) {
    if (produced.has(k)) usesProduced = true;
    const p = effDrops ? effDrops.get(k) : null;
    if (p != null && p < minDrop) minDrop = p;
  }
  if (rawExp >= 2500000 || (r.evDiemCan | 0) >= 35 || usesProduced || minDrop <= 5) return 3;
  if (rawExp >= 1000000 || (r.gold | 0) >= 50000 || (r.can || []).length >= 2 || minDrop <= 20) return 2;
  return 1;
}

function bacCuaVat(DO, def) {
  const d = (def && def.dung) || {};
  const raw = d.exp || (d.expRand && d.expRand.length ? Math.max(...d.expRand) : 0) || (d.genderExp && d.genderExp.length ? Math.max(...d.genderExp) : 0);
  let t = 1;
  if (raw >= 2500000 || (d.summonBoss | 0) >= 3 || d.bonusChance >= 25) t = 3;
  else if (raw >= 1000000 || d.summonBoss || d.giveItems || d.bonusItem) t = 2;
  const ev = d.ev ? BY_ID.get(d.ev | 0) : null;
  if (ev) {
    const rec = (ev.recipes || []).find((r) => (r.nhan || []).some(([nk]) => nk === def.k) || (r.nhanRand || []).some(([nk]) => nk === def.k));
    if (rec) t = Math.max(t, bacCuaCongThuc(DO, ev, rec, effectiveDrops(DO, ev)));
  }
  return t;
}

function tinhExpSuKien(N, h, rawExp, isRecipe, tier = 1) {
  const t = Math.max(1, Math.min(3, tier | 0 || 1));
  const [baseFloorPct, ceilPct, fallbackNoCap] = TIER_EXP[t];
  const floorPct = (rawExp | 0) >= 10000000 ? Math.max(baseFloorPct, 0.08) : baseFloorPct;
  const rate = Math.max(0.05, Math.min(2, Number(STATE.expRate) || 0.3));
  const scaled = rawExp > 0 ? Math.round(rawExp * rate) : 0;
  if (N && typeof N.need === "function") {
    const lv = Math.max(1, h.lvl | 0);
    const need = N.need(lv);
    if (isFinite(need) && need > 0) {
      const floor = Math.max(1000, Math.round(need * floorPct));
      const ceil = Math.max(floor, Math.round(need * ceilPct));
      return Math.min(ceil, Math.max(scaled, floor));
    }
  }
  return Math.max(scaled, fallbackNoCap);
}

function congExp(N, h, val) {
  if (!val || val <= 0) return 0;
  h.exp = (h.exp || 0) + val;
  if (N.lenCap) N.lenCap(h);
  return val;
}

function phatQuaMeta(DO, h, tier, parts, cong, opts = {}) {
  const N = DO.NOI;
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const addPart = (txt, key, val) => {
    if (parts) parts.push(txt);
    if (cong && key) cong(key, val);
  };
  h.ace = h.ace || {};
  h.pd = h.pd || { bat: 1, diem: 0, tich: 0, ngay: 0, lan: 0 };
  h.pd.bat = 1;

  if (opts.free) {
    const cn = 500, hmd = 40, dv = 100, pd = 100, xu = 10;
    h.ace.chanNguyen = Math.min(5000000, (h.ace.chanNguyen | 0) + cn);
    h.ace.hoMachDon = (h.ace.hoMachDon | 0) + hmd;
    h.danhVong = (h.danhVong | 0) + dv; h.ace.danhVong = h.danhVong;
    h.pd.diem = (h.pd.diem | 0) + pd;
    h.xu = (h.xu | 0) + xu;
    addPart(`+${cn} Chân Nguyên`, "+ Chân Nguyên", cn);
    addPart(`+${hmd} Hộ Mạch Đơn`, "+ Hộ Mạch Đơn", hmd);
    addPart(`+${dv} Danh Vọng`, "+ Danh Vọng", dv);
    addPart(`+${pd} Phúc Duyên`, "+ Phúc Duyên", pd);
    addPart(`+${xu} Xu`, "+ Xu", xu);
    return;
  }

  const CFG = {
    1: { cn: [25, 45],  hmd: [3, 5],   dv: 5,  pvProb: 25, pv: 5,  xuProb: 20, xu: [1, 2], bacProb: 30, bac: [3, 8],   p5Prob: 8,  p5Pool: [["ace:ms:4551", 1], ["ace:qk:2045", 1]] },
    2: { cn: [50, 80],  hmd: [6, 10],  dv: 10, pvProb: 45, pv: 10, xuProb: 35, xu: [2, 4], bacProb: 40, bac: [8, 15],  p5Prob: 15, p5Pool: [["ace:ms:4551", 2], ["ace:ms:4832", 3], ["ace:ms:4549", 1]] },
    3: { cn: [90, 140], hmd: [12, 18], dv: 20, pvProb: 70, pv: 20, xuProb: 60, xu: [3, 6], bacProb: 50, bac: [15, 30], p5Prob: 25, p5Pool: [["ace:ms:3507", 1], ["ace:ms:4832", 5], ["p5:km:4963", 2]], phuVanProb: 5 },
  };
  const Q = CFG[Math.max(1, Math.min(3, tier | 0 || 1))];
  const cn = ri(Q.cn[0], Q.cn[1]);
  const hmd = ri(Q.hmd[0], Q.hmd[1]);
  h.ace.chanNguyen = Math.min(5000000, (h.ace.chanNguyen | 0) + cn);
  h.ace.hoMachDon = (h.ace.hoMachDon | 0) + hmd;
  h.danhVong = (h.danhVong | 0) + Q.dv; h.ace.danhVong = h.danhVong;
  addPart(`+${cn} Chân Nguyên`, "+ Chân Nguyên", cn);
  addPart(`+${hmd} Hộ Mạch Đơn`, "+ Hộ Mạch Đơn", hmd);
  addPart(`+${Q.dv} Danh Vọng`, "+ Danh Vọng", Q.dv);

  if (Math.random() * 100 < Q.pvProb) {
    if (Math.random() < 0.5) {
      h.pd.diem = (h.pd.diem | 0) + Q.pv;
      addPart(`+${Q.pv} Phúc Duyên`, "+ Phúc Duyên", Q.pv);
    } else {
      h.ace.vinhDu = (h.ace.vinhDu | 0) + Q.pv;
      addPart(`+${Q.pv} Vinh Dự`, "+ Vinh Dự", Q.pv);
    }
  }
  if (Math.random() * 100 < Q.xuProb) {
    const xu = ri(Q.xu[0], Q.xu[1]);
    h.xu = (h.xu | 0) + xu;
    addPart(`+${xu} Xu`, "+ Xu", xu);
  }
  if (Math.random() * 100 < Q.bacProb) {
    const v = ri(Q.bac[0], Q.bac[1]);
    h.gold = (h.gold || 0) + v * 10000;
    addPart(`+${v} vạn`, "+ vạn", v);
  }
  if (Math.random() * 100 < Q.p5Prob) {
    const [pk, pn] = Q.p5Pool[Math.floor(Math.random() * Q.p5Pool.length)];
    if (N.BY.has(pk)) {
      themVatAnToan(N, h, pk, pn);
      const tenP = monInfo(DO, pk).ten;
      addPart(`+${pn}× ${tenP}`, tenP, pn);
    }
  }
  if (Q.phuVanProb && Math.random() * 100 < Q.phuVanProb && N.BY.has("p5:dh:5600")) {
    themVatAnToan(N, h, "p5:dh:5600", 1);
    const tenPv = monInfo(DO, "p5:dh:5600").ten;
    addPart(`+1× ${tenPv}`, tenPv, 1);
  }
}

const laMienPhiCt = (r) => !(r && r.can && r.can.length) && !(r && r.gold) && !(r && r.evDiemCan);

// Số lần đổi được công thức r với hành trang hiện tại (mở khóa không giới hạn mọi công thức có nguyên liệu/bạc/điểm)
const ngayHom = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
function soLanDoi(h, ev, r) {
  if (!h || !r) return 0;
  const st = evStore(h);
  if ((h.lvl || 1) < (r.minLv || ev.minLv || 1)) return 0;
  if (laMienPhiCt(r)) {
    return (st.day[`free:${r.id}:${ngayHom()}`] | 0) >= 1 ? 0 : 1;
  }
  let m = 9999;
  for (const [k, sl] of r.can || []) m = Math.min(m, Math.floor(demVat(h, k) / Math.max(1, sl)));
  if (r.gold) m = Math.min(m, Math.floor((h.gold || 0) / r.gold));
  if (r.evDiemCan) m = Math.min(m, Math.floor((st.diem[ev.id] | 0) / r.evDiemCan));
  return Math.max(0, m);
}
function trangThai(h) {
  const slot = dongBoLich();
  const ev = STATE.activeId ? BY_ID.get(STATE.activeId) || null : null;
  const st = h ? evStore(h) : null;
  return {
    activeId: STATE.activeId,
    dropRate: STATE.dropRate,
    expRate: STATE.expRate,
    maxExpUseDay: STATE.maxExpUseDay,
    limitMult: STATE.limitMult,
    paused: STATE.paused ? 1 : 0,
    dropMode: STATE.dropMode,
    autoSchedule: STATE.autoSchedule ? 1 : 0,
    schedule: slot,
    event: ev,
    diem: st && ev ? (st.diem[ev.id] | 0) : 0,
    soLan: h && ev ? Object.fromEntries((ev.recipes || []).map((r) => [r.id, soLanDoi(h, ev, r)])) : {},
    list: (PACK.events || []).map((e) => ({ id: e.id, name: e.name, minLv: e.minLv || 1 })),
  };
}

function datCauHinh(b) {
  if (b.autoSchedule != null) STATE.autoSchedule = b.autoSchedule ? 1 : 0;
  if (b.activeId != null) {
    STATE.activeId = Math.max(0, Math.min(MAX_ID, b.activeId | 0));
    if (b.autoSchedule == null) STATE.autoSchedule = 0; // Admin chọn tay thì tạm tắt lịch tự động cho tới khi bật lại
    if (b.paused == null) STATE.paused = 0; // chuyển sự kiện mới tự mở săn lại
  }
  if (b.dropRate != null) STATE.dropRate = Math.max(1, Math.min(100, Number(b.dropRate) || 4));
  if (b.expRate != null) STATE.expRate = Math.max(0.05, Math.min(2, Number(b.expRate) || 0.3));
  if (b.maxExpUseDay != null) STATE.maxExpUseDay = Math.max(5, Math.min(500, (b.maxExpUseDay | 0) || 25));
  if (b.limitMult != null) STATE.limitMult = Math.max(1, Math.min(10, (b.limitMult | 0) || 1));
  if (b.paused != null) STATE.paused = b.paused ? 1 : 0;
  if (b.dropMode != null) STATE.dropMode = b.dropMode === "direct" ? "direct" : "box";
  if (STATE.autoSchedule) dongBoLich();
  saveState();
  try { require("./tra-cuu.js").lamMoi(); } catch {}
  const ev = STATE.activeId ? BY_ID.get(STATE.activeId) : null;
  const modeStr = STATE.dropMode === "direct" ? "rơi thẳng nguyên liệu" : "rơi Hộp Tiểu Âu";
  return {
    ok: 1,
    msg: ev
      ? `Event #${ev.id}: ${ev.name} (${STATE.autoSchedule ? "Tự động theo ngày thực" : "Thủ công"} · ${STATE.paused ? "TẠM DỪNG SĂN · vẫn đổi quà" : `rơi ${STATE.dropRate}% · EXP x${STATE.expRate} · ${modeStr}`} · giới hạn x${STATE.limitMult}).`
      : `Đã tắt toàn bộ Sự Kiện (không có Event nào hoạt động).`,
    ...trangThai(),
  };
}

function roiNguyenLieu(boss, ta) {
  dongBoLich();
  if (!STATE.activeId || STATE.paused) return null;
  // Chuẩn PC event_drop.lua: chỉ quái luyện công thông thường (nPower == 1) rơi theo đúng dropRate%
  if (boss || ta) return null;
  const ev = BY_ID.get(STATE.activeId);
  if (!ev) return null;
  if (Math.random() * 100 >= STATE.dropRate) return null;
  if (STATE.dropMode === "direct") {
    const tbl = ev.boxDrops && ev.boxDrops.length ? ev.boxDrops : ev.drops;
    return tbl && tbl.length ? pickWeighted(tbl) : "ace:ms:1502";
  }
  return "ace:ms:1502";
}

// đổi b.n lần liền (tối đa số lần đổi được), gộp phần thưởng thành 1 thông báo
function ghep(DO, h, b) {
  const n = Math.max(1, Math.min(9999, (b && b.n) | 0 || 1));
  if (n === 1) return ghepMot(DO, h, b);
  const tong = new Map(); let ok = 0, hong = 0, loiCuoi = null;
  for (let i = 0; i < n; i++) {
    const r = ghepMot(DO, h, b, tong);
    if (!r.ok) { loiCuoi = r.msg; break; }
    if (r.hong) hong++; else ok++;
  }
  if (!ok && !hong) return { ok: 0, msg: loiCuoi || "Không đổi được.", ...trangThai(h) };
  const ds = [...tong.entries()].map(([ten, sl]) => `${typeof sl === "number" ? sl.toLocaleString("vi-VN") : sl}${/^[+]/.test(ten) ? ten.slice(1) : "× " + ten}`);
  return { ok: 1, msg: `Đổi ${ok + hong} lần${hong ? ` (${hong} lần thất bại)` : ""}: nhận ${ds.join(", ") || "không có gì"}!${loiCuoi && ok + hong < n ? ` (dừng: ${loiCuoi})` : ""}`, ...trangThai(h) };
}
function ghepMot(DO, h, b, tong) {
  const N = DO.NOI;
  const cong = (ten, sl) => { if (tong) tong.set(ten, (tong.get(ten) || 0) + sl); };
  dongBoLich();
  if (!STATE.activeId) return { ok: 0, msg: "Hiện chưa có Sự Kiện nào đang hoạt động." };
  const ev = BY_ID.get(STATE.activeId);
  if (!ev) return { ok: 0, msg: "Sự kiện không hợp lệ." };
  const r = (ev.recipes || []).find((x) => x.id === b.rid);
  if (!r) return { ok: 0, msg: "Không tìm thấy công thức sự kiện." };
  const minLv = r.minLv || ev.minLv || 1;
  if ((h.lvl || 1) < minLv) return { ok: 0, msg: `Cần đạt cấp ${minLv} trở lên mới có thể tham gia.` };

  const st = evStore(h);
  const today = N.ngayVN ? N.ngayVN(Date.now()) : new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const laMienPhi = laMienPhiCt(r);
  if (laMienPhi) {
    const fKey = `free:${r.id}:${today}`;
    if ((st.day[fKey] | 0) >= 1) return { ok: 0, msg: "Quà miễn phí này hôm nay đã nhận rồi, mai nhận lại nhé!" };
  }
  if (r.evDiemCan && (st.diem[ev.id] | 0) < r.evDiemCan) {
    return { ok: 0, msg: `Cần ${r.evDiemCan} điểm sự kiện (đang có ${st.diem[ev.id] | 0}).` };
  }
  if (r.gold && (h.gold || 0) < r.gold) {
    return { ok: 0, msg: `Không đủ ngân lượng (cần ${r.gold.toLocaleString()} lượng).` };
  }
  for (const [k, sl] of r.can || []) {
    if (demVat(h, k) < sl) {
      const def = N.BY.get(k);
      return { ok: 0, msg: `Thiếu nguyên liệu: cần ${sl} ${(def && def.n) || k} (đang có ${demVat(h, k)}).` };
    }
  }
  if ((r.nhan || r.nhanRand) && N.oTrong && N.oTrong(h) < 1) {
    return { ok: 0, msg: "Hành trang không đủ ô trống!" };
  }

  // Trừ chi phí
  if (r.gold) h.gold -= r.gold;
  if (r.evDiemCan) st.diem[ev.id] = (st.diem[ev.id] | 0) - r.evDiemCan;
  for (const [k, sl] of r.can || []) truVat(h, k, sl);

  // Kiểm tra tỷ lệ thành công (Event 17, 20)
  if (r.rate != null && r.rate < 100 && Math.random() * 100 >= r.rate) {
    let keepMsg = "";
    if (r.failKeep) {
      themVat(N, h, r.failKeep[0], r.failKeep[1]);
      const kd = N.BY.get(r.failKeep[0]);
      keepMsg = ` (giữ lại ${r.failKeep[1]} ${(kd && kd.n) || r.failKeep[0]})`;
    }
    if (r.failKeep) { const kd = N.BY.get(r.failKeep[0]); cong((kd && kd.n) || r.failKeep[0], r.failKeep[1]); }
    return { ok: 1, hong: 1, msg: `Ghép thất bại${keepMsg}!`, ...(tong ? {} : trangThai(h)) };
  }

  if (laMienPhi) {
    st.day[`free:${r.id}:${today}`] = 1;
  }

  const outsAll = [...(r.nhan || []).map((x) => x[0]), ...(r.nhanRand || []).map((x) => x[0])];
  const producesUsable = outsAll.some((ok) => {
    const od = N.BY && N.BY.get(ok);
    return !!(od && od.dung && (od.dung.loai === "evDung" || od.dung.loai === "evBox"));
  });
  const laDoiThang = !producesUsable && ((r.expNhan | 0) > 0 || (r.goldNhan | 0) > 0 || (!r.evDiemNhan && !outsAll.length));
  const tier = bacCuaCongThuc(DO, ev, r, effectiveDrops(DO, ev));

  st.moc.diem = (st.moc.diem | 0) + (laDoiThang ? 6 : 2);

  const parts = [];
  if (r.goldNhan) { h.gold = (h.gold || 0) + r.goldNhan; parts.push(`+${r.goldNhan.toLocaleString()} lượng`); cong("+ lượng", r.goldNhan); }
  if (r.evDiemNhan) { st.diem[ev.id] = (st.diem[ev.id] | 0) + r.evDiemNhan; parts.push(`+${r.evDiemNhan} điểm sự kiện (tổng ${st.diem[ev.id]})`); }
  if (r.expNhan || laDoiThang) {
    const expGain = tinhExpSuKien(N, h, r.expNhan || 0, true, tier);
    congExp(N, h, expGain);
    parts.push(`+${expGain.toLocaleString()} EXP`); cong("+ EXP", expGain);
  }
  if (laDoiThang) {
    phatQuaMeta(DO, h, tier, parts, cong, { free: laMienPhi });
  }
  for (const [k, sl] of r.nhan || []) {
    themVat(N, h, k, sl);
    const d = N.BY.get(k);
    parts.push(`${sl}× ${(d && d.n) || k}`); cong((d && d.n) || k, sl);
  }
  if (r.nhanRand && r.nhanRand.length) {
    const rk = pickWeighted(r.nhanRand);
    themVat(N, h, rk, 1);
    const d = N.BY.get(rk);
    parts.push(`1× ${(d && d.n) || rk}`); cong((d && d.n) || rk, 1);
  }
  if (r.bonus && r.bonus.length) {
    const roll = Math.random() * 100;
    let acc = 0;
    for (const [bk, pct] of r.bonus) {
      acc += pct;
      if (roll < acc) {
        themVat(N, h, bk, 1);
        const d = N.BY.get(bk);
        parts.push(`thêm 1× ${(d && d.n) || bk}`); cong((d && d.n) || bk, 1);
        break;
      }
    }
  }
  return { ok: 1, msg: `Thành công: nhận ${parts.join(", ")}!`, ...(tong ? {} : trangThai(h)) };
}

function nhanBoTest(DO, h) {
  const N = DO.NOI;
  if (!STATE.activeId) return { ok: 0, msg: "Chưa có Event nào đang bật để nhận bộ nguyên liệu kiểm tra." };
  const ev = BY_ID.get(STATE.activeId);
  if (!ev || !ev.testKit) return { ok: 0, msg: "Event không có bộ nguyên liệu kiểm tra." };
  for (const [k, sl] of ev.testKit) themVat(N, h, k, sl);
  return { ok: 1, msg: `Admin: đã nhận bộ nguyên liệu kiểm tra của Event #${ev.id} (${ev.name}).`, ...trangThai(h) };
}

function dungVatSuKien(DO, h, def, key) {
  const N = DO.NOI;
  dongBoLich();
  const dung = def && def.dung;
  if (!dung) return null;
  const st = evStore(h);
  const mult = STATE.limitMult || 1;

  if (dung.loai === "evTieuAuBox") {
    if (!STATE.activeId) return { ok: 0, msg: "Chưa có Sự Kiện nào đang bật! Hãy tới Lễ Quan -> Quản lý 30 Sự Kiện để bật." };
    const ev = BY_ID.get(STATE.activeId);
    if (!ev) return { ok: 0, msg: "Sự kiện hiện tại không hợp lệ." };
    if (N.oTrong && N.oTrong(h) < 1) return { ok: 0, msg: "Hành trang không đủ ô trống!" };
    const tbl = ev.boxDrops && ev.boxDrops.length ? ev.boxDrops : ev.drops;
    const k = pickWeighted(tbl);
    themVat(N, h, k, 1);
    const d = N.BY.get(k);
    return { ok: 1, consume: true, msg: `Mở Hộp Quà Tiểu Âu (Event #${ev.id}): nhận 1 ${(d && d.n) || k}!` };
  }

  if (dung.loai === "evNop") {
    if (dung.rid && STATE.activeId === dung.ev) {
      const r = ghep(DO, h, { rid: dung.rid });
      return { ok: r.ok, consume: false, msg: r.msg }; // ghep đã tự trừ nguyên liệu
    }
    return { ok: 1, consume: false, msg: dung.tin || `${def.n}: mang tới Lễ Quan để tham gia Event #${dung.ev}.` };
  }

  if (dung.loai === "evBox") {
    if (dung.ev && STATE.activeId !== dung.ev) {
      return { ok: 0, msg: `Vật phẩm này chỉ sử dụng được khi Sự Kiện #${dung.ev} đang bật!` };
    }
    if (N.oTrong && N.oTrong(h) < 1) return { ok: 0, msg: "Hành trang không đủ ô trống!" };
    const k = pickWeighted(dung.drops);
    themVat(N, h, k, 1);
    const d = N.BY.get(k);
    return { ok: 1, consume: true, msg: `Mở ${def.n}: nhận 1 ${(d && d.n) || k}!` };
  }

  if (dung.loai === "evDung") {
    if (dung.ev && STATE.activeId !== dung.ev) {
      return { ok: 0, msg: `Vật phẩm này chỉ sử dụng được khi Sự Kiện #${dung.ev} đang bật!` };
    }
    const rawBaseExp = dung.exp || (dung.expRand && dung.expRand.length ? Math.max(...dung.expRand) : 0) || (dung.genderExp && dung.genderExp.length ? Math.max(...dung.genderExp) : 0);
    const reqLv = Math.max(dung.minLv || 1, rawBaseExp >= 1000000 ? 60 : 1);
    if ((h.lvl || 1) < reqLv) {
      return { ok: 0, msg: `Cần đạt cấp ${reqLv} trở lên để sử dụng ${def.n}.` };
    }
    if (dung.giveItems && dung.giveItems.length && N.oTrong && N.oTrong(h) < dung.giveItems.length) {
      return { ok: 0, msg: `Hành trang cần ít nhất ${dung.giveItems.length} ô trống!` };
    }
    const parts = [];
    const tier = bacCuaVat(DO, def);
    let expGain = dung.exp || 0;
    if (dung.expRand && dung.expRand.length) {
      expGain = dung.expRand[Math.floor(Math.random() * dung.expRand.length)];
    }
    if (dung.expPctNext && N.need) {
      expGain = Math.max(10000, Math.round(N.need(h.lvl || 1) * Math.min(dung.expPctNext, STATE.maxExpPctItem || 0.12)));
    }
    if (dung.genderExp && dung.genderExp.length === 2) {
      const isFemale = h.sex === "f" || (h.sex | 0) === 1;
      expGain = isFemale ? dung.genderExp[1] : dung.genderExp[0];
    }
    expGain = Math.max(expGain, tinhExpSuKien(N, h, expGain, false, tier));
    const today = N.ngayVN ? N.ngayVN(Date.now()) : new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    if (st.expDay !== today) { st.expDay = today; st.expDayUsed = 0; }
    const maxDay = Math.max(5, (STATE.maxExpUseDay | 0) || 25) * mult;
    if (expGain > 0 && (st.expDayUsed | 0) >= maxDay) {
      return { ok: 0, msg: `Hôm nay đã dùng đủ ${st.expDayUsed | 0}/${maxDay} vật phẩm EXP sự kiện — quay lại vào ngày mai!` };
    }
    if (expGain > 0) {
      st.expDayUsed = (st.expDayUsed | 0) + 1;
      congExp(N, h, expGain);
      parts.push(`+${expGain.toLocaleString()} EXP (${st.expDayUsed}/${maxDay} lượt/ngày)`);
    }
    // Quà kèm chuẩn meta 4 tầng cho mọi vật phẩm sự kiện (không giới hạn lượt/ngày)
    phatQuaMeta(DO, h, tier, parts, null, { free: false });
    if (dung.gold) { h.gold = (h.gold || 0) + dung.gold; parts.push(`+${dung.gold.toLocaleString()} lượng`); }
    if (dung.giveItems && dung.giveItems.length) {
      for (const [ik, qty] of dung.giveItems) {
        themVat(N, h, ik, qty || 1);
        const idf = N.BY && N.BY.get(ik);
        parts.push(`${qty || 1}× ${(idf && idf.n) || ik}`);
      }
    }
    if (dung.dv) {
      h.danhVong = (h.danhVong | 0) + dung.dv;
      h.ace = h.ace || {};
      h.ace.danhVong = h.danhVong;
      parts.push(`+${dung.dv} Danh vọng (tổng ${h.danhVong.toLocaleString("vi-VN")})`);
    }
    if (dung.vd) {
      h.ace = h.ace || {};
      h.ace.vinhDu = (h.ace.vinhDu | 0) + dung.vd;
      parts.push(`+${dung.vd} Điểm Vinh dự (tổng ${h.ace.vinhDu.toLocaleString("vi-VN")})`);
    }
    if (dung.x2Min) {
      const sec = dung.x2Min * 60;
      h.buff = h.buff || {};
      h.buff.x2 = (h.buff.x2 | 0) + sec;
      let teamCount = 0;
      if (dung.x2Team && key) {
        try {
          const tkSelf = String(key).split("|")[0];
          const TD = require("./to-doi");
          const DL = require("./du-lieu");
          const grp = TD && TD.thanhVien ? TD.thanhVien(tkSelf) : null;
          if (grp && Array.isArray(grp.tv)) {
            for (const tv of grp.tv) {
              if (!tv || tv === tkSelf) continue;
              const mtk = DL.docTk(tv);
              if (!mtk || !Array.isArray(mtk.nv)) continue;
              let touched = false;
              for (const mh of mtk.nv) {
                if (!mh) continue;
                mh.buff = mh.buff || {};
                mh.buff.x2 = (mh.buff.x2 | 0) + sec;
                touched = true;
              }
              if (touched) { DL.ghiTk(mtk); teamCount++; }
            }
          }
        } catch {}
      }
      parts.push(`x2 EXP trong ${dung.x2Min} phút${dung.x2Team ? (teamCount > 0 ? ` (toàn đội +${teamCount} đồng đội)` : " (toàn đội)") : ""}`);
    }
    if (dung.hpMpBuffMin) {
      const sec = dung.hpMpBuffMin * 60;
      h.buff = h.buff || {};
      h.buff["ace:hq4943"] = Math.max(h.buff["ace:hq4943"] | 0, sec);
      h.buff["ace:hq4944"] = Math.max(h.buff["ace:hq4944"] | 0, sec);
      parts.push(`tăng Sinh lực & Nội lực +1000 trong ${dung.hpMpBuffMin} phút`);
    }
    if (dung.bonusChance && dung.bonusItem && Math.random() * 100 < dung.bonusChance) {
      themVat(N, h, dung.bonusItem, 1);
      const bd = N.BY.get(dung.bonusItem);
      parts.push(`may mắn nhận thêm ${(bd && bd.n) || dung.bonusItem}`);
    }
    if (dung.summonBoss) {
      const MANH_TUONG = [
        { tpl: 1365, ten: "Mãnh Tướng (Mộc Bài)", he: 1 },
        { tpl: 1366, ten: "Mãnh Tướng (Đồng Bài)", he: 0 },
        { tpl: 1367, ten: "Mãnh Tướng (Ngân Bài)", he: 2 },
        { tpl: 1368, ten: "Mãnh Tướng (Kim Bài)", he: 3 },
        { tpl: 740,  ten: "Mãnh Tướng (Ngọc Bài)", he: 4 },
      ];
      const tier = Math.max(1, Math.min(5, dung.summonBoss | 0));
      try {
        const BTG = require("./boss-tg");
        if (BTG && BTG.goi) {
          if (tier === 5) {
            for (const mt of MANH_TUONG) BTG.goi({ custom: mt });
          } else {
            BTG.goi({ custom: MANH_TUONG[tier - 1] });
          }
        }
      } catch {}
      parts.push(tier === 5 ? "triệu hồi cả 5 Mãnh Tướng (Ngọc Bài)" : `triệu hồi ${MANH_TUONG[tier - 1].ten}`);
    }
    return { ok: 1, consume: true, msg: `Sử dụng ${def.n}: ${parts.join(", ")}!` };
  }
  return null;
}

const TEN_RIENG = {
  "ace:ms:30572": "Bạch Chân Đơn",
  "ace:ms:30070": "Kết Tinh Đỏ",
  "ace:ms:30072": "Kết Tinh Vàng",
  "ace:ms:30073": "Kết Tinh Xanh",
};
function monInfo(DO, k) {
  const N = DO && DO.NOI;
  const def = N && N.BY && N.BY.get(k);
  const tenGoc = def && def.n ? String(def.n).trim() : "";
  const ten = TEN_RIENG[k] || ((tenGoc && tenGoc !== "Free Item") ? tenGoc : k);
  return { k, ten, ic: (def && def.ic) || "", dung: (def && def.dung) || null };
}

function boxKeysForEvent(DO, evId, onlyDropBoxes = false) {
  const N = DO && DO.NOI;
  const out = [];
  if (!N || !N.BY) return out;
  if (onlyDropBoxes) {
    const ev = BY_ID.get(evId | 0);
    const tbl = ev ? (ev.boxDrops && ev.boxDrops.length ? ev.boxDrops : ev.drops || []) : [];
    for (const [k] of tbl) {
      const def = N.BY.get(k);
      if (def && def.dung && def.dung.loai === "evBox" && (def.dung.ev | 0) === (evId | 0) && !out.includes(k)) out.push(k);
    }
    return out;
  }
  for (const [k, def] of N.BY) {
    if (def && def.dung && def.dung.loai === "evBox" && (def.dung.ev | 0) === (evId | 0)) out.push(k);
  }
  return out;
}

function auxKeysForEvent(DO, ev) {
  if (!ev) return [];
  const N = DO && DO.NOI;
  const hasItem = (k) => k && k !== BOX_KEY && (!N || !N.BY || N.BY.has(k));
  const effW = effectiveDrops(DO, ev);
  const produced = new Set();
  for (const r of ev.recipes || []) {
    for (const [k] of r.nhan || []) if (k) produced.add(k);
  }
  const raw = [];
  const seen = new Set();
  for (const r of ev.recipes || []) {
    for (const [k] of r.can || []) {
      if (!hasItem(k) || produced.has(k) || seen.has(k)) continue;
      seen.add(k);
      raw.push(k);
    }
  }
  if (!raw.length) {
    for (const [k] of ev.drops || []) {
      if (!hasItem(k) || seen.has(k)) continue;
      seen.add(k);
      raw.push(k);
    }
  }
  raw.sort((a, b) => (effW.get(a) || 0) - (effW.get(b) || 0));
  return raw.slice(0, 6);
}

const pad2 = (n) => String(n).padStart(2, "0");

function bang12(DO, h, reqMonth, reqEvId) {
  const N = DO && DO.NOI;
  const slot = dongBoLich();
  const vn = new Date(Date.now() + 7 * 3600e3);
  const curMonth = vn.getUTCMonth() + 1;
  const activeSlot = REALTIME_SCHEDULE.find(([, , , id]) => id === STATE.activeId);
  const wantEvId = reqEvId | 0;
  const reqSlotByEv = wantEvId ? REALTIME_SCHEDULE.find(([, , , id]) => id === wantEvId) : null;
  const defaultMonth = (activeSlot && activeSlot[0]) || curMonth;
  const selMonth = reqSlotByEv ? reqSlotByEv[0] : Math.max(1, Math.min(12, (reqMonth | 0) || defaultMonth));
  const rowsInMonth = REALTIME_SCHEDULE.filter(([m]) => m === selMonth);
  let selSlot = reqSlotByEv
    || rowsInMonth.find(([, , , id]) => id === STATE.activeId)
    || rowsInMonth[0]
    || REALTIME_SCHEDULE[0];
  const selEvId = wantEvId && BY_ID.has(wantEvId) ? wantEvId : (selSlot ? selSlot[3] : 0);
  const ev = BY_ID.get(selEvId) || null;
  const st = h ? evStore(h) : { exp: {}, lim: {}, day: {}, diem: {}, moc: { diem: 0, nhan: [], chuKy: 1 } };

  const months = [];
  for (let m = 1; m <= 12; m++) {
    const ms = REALTIME_SCHEDULE.filter(([sm]) => sm === m);
    months.push({
      thang: m,
      count: ms.length,
      active: ms.some(([, , , eid]) => STATE.activeId === eid),
      running: m === curMonth,
    });
  }
  const monthSlots = rowsInMonth.map(([sm, d1, d2, eid]) => {
    const e = BY_ID.get(eid);
    return {
      evId: eid,
      from: `${pad2(d1)}/${pad2(sm)}`,
      to: `${pad2(d2)}/${pad2(sm)}`,
      name: (e && e.name) || `Event #${eid}`,
      active: STATE.activeId === eid,
      selected: eid === selEvId,
    };
  });

  let eventInfo = null;
  if (ev) {
    const isActive = STATE.activeId === ev.id;
    const auxKeys = auxKeysForEvent(DO, ev);
    const phuLieu = auxKeys.map((k) => ({ ...monInfo(DO, k), co: h ? demVat(h, k) : 0, gia: AUX_PRICE, sl: AUX_QTY }));
    const boxKeys = boxKeysForEvent(DO, ev.id, true);
    const hopTieuAu = h ? demVat(h, BOX_KEY) : 0;
    const hopRieng = boxKeys.map((k) => ({ ...monInfo(DO, k), co: h ? demVat(h, k) : 0 }));
    const hopTong = hopTieuAu + hopRieng.reduce((s, x) => s + x.co, 0);
    const effDrops = effectiveDrops(DO, ev);

    const recipes = (ev.recipes || []).map((r) => {
      const inputs = (r.can || []).map(([k, can]) => {
        const co = h ? demVat(h, k) : 0;
        const mi = monInfo(DO, k);
        return { k, ten: mi.ten, ic: mi.ic, can, co, du: co >= can };
      });
      const nhan0 = Array.isArray(r.nhan) && r.nhan[0] ? r.nhan[0] : null;
      const outKey = nhan0 ? nhan0[0] : null;
      const outSl = nhan0 ? nhan0[1] : 0;
      const outMeta = outKey ? monInfo(DO, outKey) : null;
      const outCo = outKey && h ? demVat(h, outKey) : 0;
      const outDef = outKey && N && N.BY ? N.BY.get(outKey) : null;
      const outLoai = outDef && outDef.dung ? outDef.dung.loai : "";
      const usable = outLoai === "evDung" || outLoai === "evBox";
      const tier = outDef && outLoai === "evDung" ? bacCuaVat(DO, outDef) : bacCuaCongThuc(DO, ev, r, effDrops);
      const canLan = h && isActive ? soLanDoi(h, ev, r) : 0;
      return {
        id: r.id,
        ten: r.ten,
        tier,
        minLv: r.minLv || ev.minLv || 1,
        gold: r.gold | 0,
        evDiemCan: r.evDiemCan | 0,
        evDiemNhan: r.evDiemNhan | 0,
        expNhan: r.expNhan | 0,
        canLan,
        inputs,
        output: outMeta ? {
          k: outKey, ten: outMeta.ten, ic: outMeta.ic, sl: outSl,
          co: outCo, usable, canUse: isActive && usable && outCo > 0,
        } : null,
      };
    });

    // Đồ sự kiện có thể dùng (dung.loai === "evDung" && dung.ev === ev.id)
    const dungItems = [];
    if (N && N.BY) {
      for (const [k, def] of N.BY) {
        if (!def || !def.dung || def.dung.loai !== "evDung" || (def.dung.ev | 0) !== (ev.id | 0)) continue;
        const mi = monInfo(DO, k);
        dungItems.push({
          k, ten: mi.ten, ic: mi.ic,
          tier: bacCuaVat(DO, def),
          co: h ? demVat(h, k) : 0,
          exp: def.dung.exp || 0,
          x2Min: def.dung.x2Min | 0,
        });
      }
    }

    const evSlot = REALTIME_SCHEDULE.find(([, , , eid]) => eid === ev.id);
    eventInfo = {
      id: ev.id,
      thang: selMonth,
      from: evSlot ? `${pad2(evSlot[1])}/${pad2(evSlot[0])}` : "",
      to: evSlot ? `${pad2(evSlot[2])}/${pad2(evSlot[0])}` : "",
      name: ev.name,
      desc: ev.desc,
      minLv: ev.minLv || 1,
      isActive,
      diemEv: (st.diem && st.diem[ev.id]) | 0,
      hopTieuAu,
      hopRieng,
      hopTong,
      phuLieu,
      recipes,
      dungItems,
    };
  }

  const mocDiem = st.moc.diem | 0;
  const daNhan = st.moc.nhan || [];
  const milestones = MOC12.map((m) => {
    const mi = monInfo(DO, m.k);
    return {
      idx: m.idx, diem: m.diem, label: m.label,
      k: m.k, ten: mi.ten, ic: mi.ic, n: m.n,
      items: (m.items || []).map(([ik, q]) => ({ ...monInfo(DO, ik), n: q })),
      kn: m.kn, knPct: m.knPct || 0, cn: m.cn, hmd: m.hmd, pd: m.pd || 0, vd: m.vd || 0, dv: m.dv || 0, bac: m.bac, xu: m.xu,
      du: mocDiem >= m.diem,
      nhan: daNhan.includes(m.idx),
    };
  });

  return {
    ok: 1,
    totalEvents: (PACK.events || []).length || 61,
    curMonth,
    selMonth,
    selEvId,
    activeId: STATE.activeId,
    dropRate: STATE.dropRate,
    expRate: STATE.expRate,
    paused: STATE.paused ? 1 : 0,
    limitMult: STATE.limitMult,
    expDayUsed: (() => {
      const today = N.ngayVN ? N.ngayVN(Date.now()) : new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      return st.expDay === today ? (st.expDayUsed | 0) : 0;
    })(),
    expDayMax: Math.max(5, (STATE.maxExpUseDay | 0) || 25) * (STATE.limitMult || 1),
    schedule: slot,
    months,
    monthSlots,
    event: eventInfo,
    moc: {
      diem: mocDiem,
      chuKy: st.moc.chuKy | 0,
      milestones,
    },
    hero: h ? { gold: h.gold | 0, xu: h.xu | 0, lvl: h.lvl | 0, dv: h.danhVong | 0 } : null,
  };
}

function moHop(DO, h, b) {
  const N = DO.NOI;
  dongBoLich();
  if (!STATE.activeId) return { ok: 0, msg: "Chưa có sự kiện nào đang hoạt động." };
  const ev = BY_ID.get(STATE.activeId);
  if (!ev) return { ok: 0, msg: "Sự kiện hiện tại không hợp lệ." };
  const st = evStore(h);
  const gained = new Map();
  let opened = 0, stoppedByBag = false;

  // Lần 1: mở Hộp Quà Tiểu Âu (ace:ms:1502)
  const tbl = ev.boxDrops && ev.boxDrops.length ? ev.boxDrops : ev.drops;
  while (demVat(h, BOX_KEY) > 0 && tbl && tbl.length) {
    if (N.oTrong && N.oTrong(h) < 1) { stoppedByBag = true; break; }
    truVat(h, BOX_KEY, 1);
    const dk = pickWeighted(tbl);
    themVat(N, h, dk, 1);
    gained.set(dk, (gained.get(dk) || 0) + 1);
    opened++;
    if (opened >= 500) break;
  }

  // Lần 2: mở luôn hộp trung gian thuộc bảng rơi sự kiện hiện tại (không mở hộp thành phẩm ghép)
  const subBoxes = boxKeysForEvent(DO, ev.id, true);
  for (const bk of subBoxes) {
    const def = N.BY.get(bk);
    const drops = def && def.dung && def.dung.drops;
    if (!drops || !drops.length) continue;
    while (demVat(h, bk) > 0) {
      if (N.oTrong && N.oTrong(h) < 1) { stoppedByBag = true; break; }
      truVat(h, bk, 1);
      const dk = pickWeighted(drops);
      themVat(N, h, dk, 1);
      // nếu vừa rơi chính túi con thì giảm lại trên tổng hiển thị
      gained.set(bk, Math.max(0, (gained.get(bk) || 0) - 1));
      gained.set(dk, (gained.get(dk) || 0) + 1);
      opened++;
      if (opened >= 800) break;
    }
    if (stoppedByBag) break;
  }

  if (!opened) {
    return {
      ...bang12(DO, h, b && b.thang, b && b.evId),
      ok: 0,
      msg: stoppedByBag ? "Hành trang đã đầy, hãy dọn túi rồi mở tiếp!" : "Không có Hộp quà sự kiện nào trong hành trang.",
    };
  }
  const parts = [];
  for (const [k, sl] of gained) {
    if (sl <= 0) continue;
    parts.push(`${sl}× ${monInfo(DO, k).ten}`);
  }
  st.moc.diem = (st.moc.diem | 0) + opened;
  return {
    ok: 1,
    opened,
    msg: `Đã mở ${opened} hộp sự kiện (${ev.name}): nhận ${parts.join(", ") || "vật phẩm"}${stoppedByBag ? " (tạm dừng vì đầy túi)" : ""}.`,
    ...bang12(DO, h, b && b.thang, b && b.evId),
  };
}

function muaPhuLieu(DO, h, b) {
  const N = DO.NOI;
  dongBoLich();
  const thang = Math.max(1, Math.min(12, (b && b.thang) | 0 || new Date(Date.now() + 7 * 3600e3).getUTCMonth() + 1));
  const wantEvId = (b && b.evId) | 0 || STATE.activeId;
  const activeEv = BY_ID.get(STATE.activeId) || null;
  if (!activeEv || wantEvId !== STATE.activeId) {
    return { ...bang12(DO, h, thang, wantEvId), ok: 0, msg: `Chỉ mua được phụ liệu của sự kiện đang chạy (hiện là Event #${STATE.activeId}).` };
  }
  const k = String((b && b.k) || "");
  const allowed = auxKeysForEvent(DO, activeEv);
  if (!allowed.includes(k)) return { ...bang12(DO, h, thang, wantEvId), ok: 0, msg: "Phụ liệu không thuộc sự kiện này." };
  const packs = Math.max(1, Math.min(20, (b && b.n) | 0 || 1));
  const cost = AUX_PRICE * packs;
  const qty = AUX_QTY * packs;
  if ((h.gold || 0) < cost) {
    return { ...bang12(DO, h, thang, wantEvId), ok: 0, msg: `Không đủ bạc: cần ${cost.toLocaleString("vi-VN")} lượng.` };
  }
  if (N.oTrong && N.oTrong(h) < 1) {
    return { ...bang12(DO, h, thang, wantEvId), ok: 0, msg: "Hành trang không đủ ô trống!" };
  }
  h.gold -= cost;
  themVat(N, h, k, qty);
  return {
    ok: 1,
    msg: `Đã mua ${qty}× ${monInfo(DO, k).ten} (-${(cost / 10000).toLocaleString("vi-VN")} vạn lượng)!`,
    ...bang12(DO, h, thang, wantEvId),
  };
}

function dungNhanh(DO, h, b) {
  const N = DO.NOI;
  dongBoLich();
  const k = String((b && b.k) || "");
  const n = Math.max(1, Math.min(200, (b && b.n) | 0 || 1));
  const def = N.BY.get(k);
  const loai = def && def.dung ? def.dung.loai : "";
  if (!def || !def.dung || (loai !== "evDung" && loai !== "evBox")) {
    return { ...bang12(DO, h, b && b.thang, b && b.evId), ok: 0, msg: "Vật phẩm sự kiện không dùng trực tiếp được." };
  }
  const st = evStore(h);
  let okCount = 0, lastErr = null, lastMsg = "";
  for (let i = 0; i < n; i++) {
    if (demVat(h, k) < 1) { lastErr = "Đã hết vật phẩm trong túi."; break; }
    if (loai === "evBox") {
      if (def.dung.ev && STATE.activeId !== def.dung.ev) {
        lastErr = `Vật phẩm này chỉ sử dụng được khi Sự Kiện #${def.dung.ev} đang bật!`;
        break;
      }
      const dk = pickWeighted(def.dung.drops || []);
      const dDef = dk && N.BY.get(dk);
      if (dDef && dDef.dung && dDef.dung.loai === "evDung") {
        const r = dungVatSuKien(DO, h, dDef, null);
        if (!r || !r.ok) { lastErr = (r && r.msg) || "Không thể sử dụng."; break; }
        truVat(h, k, 1);
        okCount++;
        st.moc.diem = (st.moc.diem | 0) + 5;
        lastMsg = `Mở ${monInfo(DO, k).ten} → ${r.msg}`;
      } else {
        if (N.oTrong && N.oTrong(h) < 1) { lastErr = "Hành trang không đủ ô trống!"; break; }
        truVat(h, k, 1);
        themVat(N, h, dk, 1);
        okCount++;
        st.moc.diem = (st.moc.diem | 0) + 5;
        lastMsg = `Mở ${monInfo(DO, k).ten}: nhận 1× ${monInfo(DO, dk).ten}!`;
      }
    } else {
      const r = dungVatSuKien(DO, h, def, null);
      if (!r || !r.ok) { lastErr = (r && r.msg) || "Không thể sử dụng."; break; }
      if (r.consume) truVat(h, k, 1);
      okCount++;
      st.moc.diem = (st.moc.diem | 0) + 5;
      lastMsg = r.msg;
    }
  }
  if (!okCount) return { ...bang12(DO, h, b && b.thang, b && b.evId), ok: 0, msg: lastErr || "Không sử dụng được." };
  return {
    ok: 1,
    msg: okCount === 1 ? lastMsg : `Đã dùng ${okCount}× ${monInfo(DO, k).ten}${lastErr ? ` (dừng: ${lastErr})` : ""}.`,
    ...bang12(DO, h, b && b.thang, b && b.evId),
  };
}

function nhanMoc(DO, h, b) {
  const N = DO.NOI;
  const st = evStore(h);
  const idx = (b && b.idx) | 0;
  const m = MOC12.find((x) => x.idx === idx);
  if (!m) return { ...bang12(DO, h, b && b.thang, b && b.evId), ok: 0, msg: "Mốc thưởng không hợp lệ." };
  if (st.moc.nhan.includes(idx)) return { ...bang12(DO, h, b && b.thang, b && b.evId), ok: 0, msg: `Đã nhận Mốc ${m.diem} ở chu kỳ này.` };
  if ((st.moc.diem | 0) < m.diem) {
    return { ...bang12(DO, h, b && b.thang, b && b.evId), ok: 0, msg: `Cần ${m.diem} điểm để nhận thưởng (hiện có ${st.moc.diem | 0}).` };
  }
  const rewardItems = Array.isArray(m.items) && m.items.length ? m.items : [[m.k, m.n]];
  st.moc.nhan.push(idx);
  for (const [ik, iq] of rewardItems) {
    if (N.BY.has(ik)) themVatAnToan(N, h, ik, iq, `Mốc ${m.diem} Sự kiện 12 tháng`);
  }
  const need = N && N.need ? N.need(Math.max(1, h.lvl | 0)) : Infinity;
  const knReal = Math.max(m.kn | 0, isFinite(need) && m.knPct ? Math.round(need * m.knPct) : 0);
  if (knReal > 0) congExp(N, h, knReal);
  h.ace = h.ace || {};
  h.pd = h.pd || { bat: 1, diem: 0, tich: 0, ngay: 0, lan: 0 }; h.pd.bat = 1;
  if (m.cn) h.ace.chanNguyen = Math.min(5000000, (h.ace.chanNguyen | 0) + m.cn);
  if (m.hmd) h.ace.hoMachDon = (h.ace.hoMachDon | 0) + m.hmd;
  if (m.pd) h.pd.diem = (h.pd.diem | 0) + m.pd;
  if (m.vd) h.ace.vinhDu = (h.ace.vinhDu | 0) + m.vd;
  if (m.dv) { h.danhVong = (h.danhVong | 0) + m.dv; h.ace.danhVong = h.danhVong; }
  if (m.bac) h.gold = (h.gold || 0) + m.bac;
  if (m.xu) h.xu = (h.xu | 0) + m.xu;
  return {
    ok: 1,
    msg: `Nhận Mốc ${m.diem} (Chu kỳ ${st.moc.chuKy}): ${m.label}, +${knReal.toLocaleString("vi-VN")} EXP, +${m.cn} CN, +${m.hmd} HMĐ${m.pd ? `, +${m.pd} PD` : ""}${m.vd ? `, +${m.vd} VD` : ""}, +${m.dv || 0} DV, +${m.bac / 10000} vạn, +${m.xu} Xu!`,
    ...bang12(DO, h, b && b.thang, b && b.evId),
  };
}

function lamMoiMoc(DO, h, b) {
  const st = evStore(h);
  const doneAll = MOC12.every((m) => st.moc.nhan.includes(m.idx));
  if (!doneAll) {
    return { ...bang12(DO, h, b && b.thang, b && b.evId), ok: 0, msg: "Cần nhận đủ cả 3 mốc (500 / 1000 / 2000) trước khi làm mới chu kỳ!" };
  }
  st.moc.diem = Math.max(0, (st.moc.diem | 0) - 2000);
  st.moc.nhan = [];
  st.moc.chuKy = (st.moc.chuKy | 0) + 1;
  return {
    ok: 1,
    msg: `Đã làm mới Chu kỳ mốc #${st.moc.chuKy} (điểm dư còn ${st.moc.diem})!`,
    ...bang12(DO, h, b && b.thang, b && b.evId),
  };
}

module.exports = {
  trangThai, datCauHinh, roiNguyenLieu, ghep, nhanBoTest, dungVatSuKien,
  dongBoLich, quyDoiNguyenLieuCu, lichHienTai,
  bang12, moHop, muaPhuLieu, dungNhanh, nhanMoc, lamMoiMoc, auxKeysForEvent,
  REALTIME_SCHEDULE, MOC12,
};
