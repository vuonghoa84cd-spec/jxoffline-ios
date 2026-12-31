// GM Tool Thử Nghiệm ACEV5 (1:1 theo thunghiemmaychu.lua + mở rộng đầy đủ điểm, trang bị, mở nhanh hoạt động)
// POST /api/quan-tri/ace-test { o, viec, ... }
"use strict";

const DO = require("./do");
const TKM = require("./tong-kim");

const CLAMP = (v, a, b) => Math.max(a, Math.min(b, v));
const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim();
const BAD_RING_PREFIX = /^\[(Định thời|Hạn Thời|Liên đấu|Hoàn Mỹ|Cực phẩm|Tinh Chế|Phỏng chế|Giờ Ngọ|Tống Kim|Hạn chế thời gian|Không hạn chế)/i;
const KEEP_TAG_PREFIX = /^\[(Thiên Tứ|Tinh Xảo|Huyền Kim)\]/i;
const cleanSetPart = (s) => String(s || "").replace(/^\[[^\]]+\]\s*/, "").replace(/^Đồ phổ Hoàng Kim\s*-\s*/i, "").trim();
const idNumOf = (k) => Number(String(k || "").split(":").pop()) || 0;
const GR_ORDER = { hkmp: 0, hk: 1, tuyetdinh: 2, bachkim: 3 };
const TIER_ORDER = [
  "Thanh Câu", "Vân Lộc", "Thương Lang", "Huyền Viên", "Tử Mãng",
  "Kim Ô", "Bạch Hổ", "Xích Lân", "Minh Phượng", "Đằng Long",
  "Tinh Sương", "Nguyệt Khuyết", "Nhật Diệu",
  "Diệu Dương", "Anh Hào", "Thiên Mệnh", "Nghĩa Hiệp", "Tuấn Kiệt", "Hùng Chủ", "Chiến Thần",
];
function tierRankOf(ten, sk) {
  const clean = String(ten || "").replace(/^\[[^\]]+\]\s*/, "").trim();
  for (let i = 0; i < TIER_ORDER.length; i++) if (clean.startsWith(TIER_ORDER[i])) return i + 1;
  if (/^(g|p):([1-9]|[12]\d|3[0-5]|6\d|7\d|8[0-2])$/.test(String(sk || ""))) return 0;
  return 99;
}
function isPvMidNoGold(sk, facs) {
  if (!facs || !facs.length) return false;
  if (facs.every((f) => f >= 10)) return false;
  if (String(sk || "").startsWith("pv:")) return true;
  const m = /^p:(\d+)$/.exec(String(sk || ""));
  if (!m) return false;
  const id = +m[1];
  return id >= 83 && id <= 312;
}

let ALL_CACHE = null;
let SUITE_CACHE = null;
function allIndex() {
  if (ALL_CACHE) return ALL_CACHE;
  const list = [];
  for (const [k, x] of DO.NOI.BY.entries()) {
    if (!x) continue;
    list.push({ k, x, fn: fold(x.n), fk: fold(k) });
  }
  ALL_CACHE = list;
  return ALL_CACHE;
}

function deriveSetName(list) {
  if (!list.length) return "";
  if (list.length === 1) return list[0].n;
  const hasDoPho = list.every((x) => /^Đồ phổ Hoàng Kim\s*-\s*/i.test(String(x.n || "")));
  const core0 = list.filter((x) => !/^\[(Trấn Bang|Hạn chế thời gian)/i.test(String(x.n || "")));
  const src = core0.length >= 2 ? core0 : list;
  const tagM = KEEP_TAG_PREFIX.exec(String(src[0].n || ""));
  const tagPrefix = tagM && src.every((x) => String(x.n || "").startsWith(tagM[0])) ? tagM[0] + " " : "";
  const toks = src.map((x) => cleanSetPart(x.n).replace(/\s*-\s*/g, " ").split(/\s+/).filter(Boolean));
  const common = [];
  for (let i = 0; i < (toks[0] || []).length; i++) {
    const w = toks[0][i];
    if (toks.every((t) => t[i] && t[i].toLowerCase() === w.toLowerCase())) common.push(w);
    else break;
  }
  const baseName = common.length >= 2 ? common.join(" ") : common.length === 1 ? common[0] : (toks[0] || []).slice(0, 3).join(" ");
  const dpPrefix = hasDoPho && list[0].gr === "bachkim" ? "[Bạch Kim] " : "";
  return (dpPrefix + tagPrefix + baseName).trim() || String(list[0].n || "");
}

function suiteIndex() {
  if (SUITE_CACHE) return SUITE_CACHE;
  const suites = (DO.NOI.ACE_ITEMS && DO.NOI.ACE_ITEMS.suites) || {};
  const bySuite = new Map();
  for (const x of DO.NOI.BY.values()) {
    if (!x || !x.suiteKey) continue;
    let arr = bySuite.get(x.suiteKey);
    if (!arr) { arr = []; bySuite.set(x.suiteKey, arr); }
    arr.push(x);
  }
  const out = [];
  for (const [sk, su] of Object.entries(suites)) {
    const list = ((su && su.items) || []).map((o) => DO.NOI.BY.get(o.k)).filter((x) => x && x.t != null);
    // Recover missing 2nd ring (t === 3) for 2-ring sets such as Vô Trần, An Bang, Vân Lộc..Đằng Long
    const rings = list.filter((x) => x.t === 3);
    if (rings.length === 1) {
      const r0 = rings[0];
      const r0Clean = cleanSetPart(r0.n).toLowerCase();
      const baseIsBad = BAD_RING_PREFIX.test(String(r0.n || ""));
      const r0Id = idNumOf(r0.k);
      const cands = (bySuite.get(sk) || []).filter((x) =>
        x.t === 3 && x.k !== r0.k && x.gr === r0.gr &&
        (baseIsBad || !BAD_RING_PREFIX.test(String(x.n || ""))) &&
        cleanSetPart(x.n).toLowerCase() !== r0Clean
      );
      if (cands.length) {
        cands.sort((a, b) => Math.abs(idNumOf(a.k) - r0Id) - Math.abs(idNumOf(b.k) - r0Id));
        list.push(cands[0]);
      }
    }
    if (list.length < 2) continue;
    const gr = list[0].gr || "hk";
    const loaiBo = gr === "bachkim" ? "bk" : "hk";
    const facs = [...new Set(list.map((x) => x.f).filter((f) => f != null && f >= 0))].sort((a, b) => a - b);
    const chung = facs.length === 0;
    const lvs = list.map((x) => x.lv || 1);
    const lvMin = Math.min(...lvs), lvMax = Math.max(...lvs);
    const ten = deriveSetName(list);
    const icItem = list.find((x) => x.t === 0 || x.t === 1) || list.find((x) => x.t === 2) || list[0];
    const fn = fold(ten + " " + sk + " " + list.map((x) => x.n).join(" "));
    const tierRank = tierRankOf(ten, sk);
    const hkAlias = loaiBo === "bk" && isPvMidNoGold(sk, facs) ? 1 : 0;
    out.push({ sk, ten, gr, loaiBo, hkAlias, facs, chung, lvMin, lvMax, n: list.length, ic: (icItem && icItem.ic) || "", items: list, fn, sid: idNumOf(sk), tierRank });
  }
  out.sort((a, b) =>
    (a.tierRank - b.tierRank) ||
    (a.loaiBo === b.loaiBo ? 0 : a.loaiBo === "hk" ? -1 : 1) ||
    ((GR_ORDER[a.gr] ?? 9) - (GR_ORDER[b.gr] ?? 9)) ||
    (a.sid - b.sid) ||
    String(a.ten).localeCompare(String(b.ten), "vi")
  );
  SUITE_CACHE = out;
  return SUITE_CACHE;
}

function catDoVaoKho(h, it, preferRuong = false) {
  h.bag = h.bag || [];
  h.ruong = h.ruong || [];
  const RW = DO.NOI.RUONG_W || 6, RH = DO.NOI.RUONG_H || 10;
  const thuRuong = () => {
    if (DO.NOI.vaoO(h.ruong, it, null, null, RW, RH)) return "ruong";
    const mo = h.ruongMo | 0;
    if (mo > 0) {
      h.ruongPhu = h.ruongPhu || [];
      for (let r = 0; r < mo; r++) {
        const R = (h.ruongPhu[r] = h.ruongPhu[r] || []);
        if (DO.NOI.vaoO(R, it, null, null, RW, RH)) return "ruong";
      }
    }
    return null;
  };
  const thuTui = () => (DO.NOI.vaoTui(h, it) ? "tui" : null);
  return preferRuong ? (thuRuong() || thuTui()) : (thuTui() || thuRuong());
}

function taoMonAce(h, x, b = {}) {
  const baseS = (b.he != null && b.he !== "" && +b.he >= 0 && +b.he <= 4)
    ? (+b.he | 0)
    : (x.s >= 0 && x.s <= 4 ? x.s : Math.floor(Math.random() * 5));
  const baseD = Array.isArray(x.magic)
    ? x.magic.map((m) => {
        const val = b.maxOpt === false ? Math.floor((m[2] + m[3]) / 2) : m[1];
        return m[5] > 0 ? [m[0], val, m[5]] : [m[0], val];
      })
    : [];
  return { u: ++h.uN, k: x.k, s: baseS, d: baseD.map((r) => [...r]), m: x.lv || 1 };
}

function damBaoAce(h) {
  if (!h.ace) h.ace = {};
  return h.ace;
}

// 1. Thêm toàn bộ loại điểm & chỉ số
function themDiem(h, b) {
  const ace = damBaoAce(h);
  const kq = [];
  const addNum = (val, min, max) => {
    const n = Math.floor(Number(val) || 0);
    return CLAMP(n, min, max);
  };

  if (b.lvl != null && b.lvl !== "") {
    const targetLv = CLAMP(Math.floor(+b.lvl) || 1, 1, DO.MAX_LEVEL);
    const diff = targetLv - (h.lvl || 1);
    h.lvl = targetLv;
    if (diff > 0) {
      h.pts = (h.pts | 0) + diff * 5;
      h.skPts = (h.skPts | 0) + diff;
    }
    kq.push(`Cấp ${h.lvl}`);
  }
  if (+b.exp > 0) {
    const e = addNum(b.exp, 0, 1e13);
    h.exp = (h.exp || 0) + e;
    if (typeof DO.NOI.lenCap === "function") DO.NOI.lenCap(h);
    kq.push(`+${e.toLocaleString("vi-VN")} EXP`);
  }
  if (+b.statPts) {
    const n = addNum(b.statPts, -10000, 100000);
    h.tiemNangThem = Math.max(0, (h.tiemNangThem | 0) + n);
    h.pts = Math.max(0, (h.pts | 0) + n);
    kq.push(`+${n} Tiềm năng`);
  }
  if (+b.skillPts) {
    const n = addNum(b.skillPts, -500, 5000);
    const curExtra = Math.max(h.kyNangThem | 0, h.mt | 0);
    h.kyNangThem = Math.max(0, curExtra + n);
    const spent = DO.diemDaDung(h);
    const skTotal = Math.max(0, (h.lvl || 1) - 1) + Math.max(h.mt | 0, h.kyNangThem | 0);
    h.skPts = Math.max(0, skTotal - spent);
    kq.push(`+${n} Kỹ năng`);
  }
  if (+b.danhVong) {
    const n = addNum(b.danhVong, 0, 1e7);
    h.danhVong = (h.danhVong | 0) + n;
    ace.danhVong = h.danhVong;
    kq.push(`+${n} Danh vọng (tổng ${h.danhVong})`);
  }
  if (+b.diemTK) {
    const n = addNum(b.diemTK, 0, 1e8);
    h.diemTk = (h.diemTk | 0) + n;
    ace.diemTK = h.diemTk;
    kq.push(`+${n} Điểm Tống Kim (tổng ${h.diemTk})`);
  }
  if (+b.phucDuyen) {
    const n = addNum(b.phucDuyen, 0, 1e7);
    if (!h.pd) h.pd = { bat: 1, diem: 0, giay: 0, tich: 0 };
    h.pd.bat = 1;
    h.pd.diem = (h.pd.diem | 0) + n;
    kq.push(`+${n} Phúc Duyên (tổng ${h.pd.diem})`);
  }
  if (+b.vinhDu) {
    const n = addNum(b.vinhDu, 0, 1e7);
    ace.vinhDu = (ace.vinhDu | 0) + n;
    kq.push(`+${n} Điểm Vinh Dự`);
  }
  if (+b.leadLv) {
    const n = addNum(b.leadLv, 0, 100);
    h.leadLv = CLAMP((h.leadLv | 0) + n, 0, 100);
    kq.push(`Lãnh đạo Lv.${h.leadLv}`);
  }
  if (+b.chanNguyen) {
    const n = addNum(b.chanNguyen, 0, 1000000);
    ace.chanNguyen = CLAMP((ace.chanNguyen | 0) + n, 0, 1000000);
    kq.push(`+${n} Chân Nguyên (tổng ${ace.chanNguyen})`);
  }
  if (+b.hoMachDon) {
    const n = addNum(b.hoMachDon, 1, 99999);
    ace.hoMachDon = (ace.hoMachDon | 0) + n;
    kq.push(`+${n} điểm Hộ Mạch Đơn (tổng ${ace.hoMachDon})`);
  }
  if (+b.tienVan) {
    const van = addNum(b.tienVan, 0, 1000000);
    h.gold = Math.min(DO.NOI.TIEN_MAX || 2e10, (h.gold || 0) + van * 10000);
    kq.push(`+${van} vạn lượng`);
  }
  // Đồng bộ 1:1 Xu = Tiền Đồng thành 1 loại tiền tệ thống nhất duy nhất (h.xu)
  const tdAmt = (+b.tienDong || 0) + (+b.xu || 0);
  if (tdAmt > 0) {
    const n = addNum(tdAmt, 1, 10000000);
    h.xu = (h.xu | 0) + n;
    kq.push(`+${n.toLocaleString("vi-VN")} Tiền Đồng`);
  }

  return { ok: 1, msg: kq.length ? "Đã thêm: " + kq.join(" · ") : "Chưa nhập số điểm nào." };
}

// 2. Tra cứu danh mục trang bị & vật phẩm theo nhóm
function danhMuc(b) {
  const nhom = String((b && b.nhom) || "all");
  const loai = b && b.loai !== undefined && b.loai !== null ? String(b.loai).trim() : "";
  const qRaw = String((b && b.q) || "").trim();
  const qf = fold(qRaw);
  const words = qf ? qf.split(/\s+/).filter(Boolean) : [];
  const fac = b && b.fac !== "" && b.fac != null ? Number(b.fac) : -1;
  const page = Math.max(0, (b && b.page) | 0);
  const per = 40;

  let entries = [];
  if (nhom === "all") {
    entries = allIndex();
  } else {
    let keys = [];
    if (nhom === "xanh" || nhom === "tim") {
      for (const [k, x] of DO.NOI.BY.entries()) {
        if (x && !x.ace && !x.thuoc && !x.phu && !x.ktc && x.gr === "xanh") keys.push(k);
      }
    } else if (nhom === "ngua") {
      const cat = (DO.NOI.ACE_ITEMS && DO.NOI.ACE_ITEMS.catalog) || {};
      const seen = new Set();
      for (const k of cat.ngua || []) {
        if (!seen.has(k)) { seen.add(k); keys.push(k); }
      }
      for (const [k, x] of DO.NOI.BY.entries()) {
        if (x && x.t === 10 && !seen.has(k)) { seen.add(k); keys.push(k); }
      }
    } else if (nhom === "vp") {
      const cat = (DO.NOI.ACE_ITEMS && DO.NOI.ACE_ITEMS.catalog) || {};
      const pinned = ["ace:ms:4903", "ace:ms:1266", "ace:ms:4904", "ace:ms:4917", "ace:ms:4918", "ace:ms:4922", "ace:ms:4923", "ace:ms:4947", "ace:ms:4905", "ace:qk:2045", "ace:qk:2054"];
      const seen = new Set(["ace:qk:417"]); // Tiền Đồng đã đồng bộ thành tiền tệ thống nhất (h.xu)
      for (const k of [...pinned, ...(cat.ms || []), ...(cat.qk || [])]) {
        if (!seen.has(k)) { seen.add(k); keys.push(k); }
      }
    } else {
      const cat = (DO.NOI.ACE_ITEMS && DO.NOI.ACE_ITEMS.catalog) || {};
      keys = cat[nhom] || [];
    }
    for (const k of keys) {
      const x = DO.NOI.BY.get(k);
      if (x) entries.push({ k, x, fn: fold(x.n), fk: fold(k) });
    }
  }

  const matched = [];
  for (const e of entries) {
    const { k, x, fn, fk } = e;
    if (fac >= 0 && x.f != null && x.f >= 0 && x.f !== fac) continue;
    if (loai !== "") {
      if (loai === "vp") { if (x.t != null) continue; }
      else if (x.t !== Number(loai)) continue;
    }
    let rank = 0;
    if (qf) {
      const hitExact = fn === qf || fk === qf;
      const hitStart = !hitExact && (fn.startsWith(qf) || fk.startsWith(qf));
      const hitSub = !hitExact && !hitStart && (fn.includes(qf) || fk.includes(qf));
      const hitWords = !hitExact && !hitStart && !hitSub && words.every((w) => fn.includes(w) || fk.includes(w));
      if (!hitExact && !hitStart && !hitSub && !hitWords) continue;
      rank = hitExact ? 0 : hitStart ? 1 : hitSub ? 2 : 3;
    }
    matched.push({ e, rank });
  }

  if (qf) {
    matched.sort((a, b) =>
      (a.rank - b.rank)
      || (a.e.fn.length - b.e.fn.length)
      || String(a.e.x.n || "").localeCompare(String(b.e.x.n || ""), "vi")
    );
  }

  const total = matched.length;
  const ds = matched.slice(page * per, (page + 1) * per).map(({ e: { x } }) => ({
    k: x.k,
    n: x.n,
    t: x.t,
    lv: x.lv || 1,
    s: x.s ?? -1,
    f: x.f ?? -1,
    gr: x.gr,
    ic: x.ic || "",
    mc: Array.isArray(x.magic) ? x.magic.length : 0,
  }));
  return { ok: 1, total, page, per, ds };
}

// 3. Phát trang bị / vật phẩm vào túi nhân vật
function phatDo(h, b) {
  const k = String((b && b.k) || "");
  const x = DO.NOI.BY.get(k);
  if (!x) return { ok: 0, msg: `Không tìm thấy vật phẩm ${k}` };

  h.bag = h.bag || [];
  h.uN = h.uN | 0;

  // Đồng bộ Xu = Tiền Đồng: nếu phát Tiền Đồng (ace:qk:417) thì cộng thẳng vào số dư Tiền Đồng thống nhất (h.xu)
  if (k === "ace:qk:417") {
    const n = CLAMP(Math.floor(+b.n) || 1, 1, 10000000);
    h.xu = (h.xu | 0) + n;
    return { ok: 1, msg: `Đã nhận +${n.toLocaleString("vi-VN")} Tiền Đồng (số dư: ${h.xu.toLocaleString("vi-VN")})` };
  }

  // Nếu phát Hộ Mạch Đơn (ace:ms:3203) thì cộng thẳng vào điểm tích lũy h.ace.hoMachDon
  if (k === "ace:ms:3203") {
    const n = CLAMP(Math.floor(+b.n) || 1, 1, 99999);
    if (!h.ace) h.ace = {};
    h.ace.hoMachDon = (h.ace.hoMachDon | 0) + n;
    return { ok: 1, msg: `Đã nhận +${n.toLocaleString("vi-VN")} điểm Hộ Mạch Đơn (tổng: ${h.ace.hoMachDon.toLocaleString("vi-VN")})` };
  }

  const n = CLAMP(Math.floor(+b.n) || 1, 1, 9999);

  // Lễ bao (mỗi hộp có số viên riêng, không xếp chồng như thuốc)
  if (x.ktc && x.dung && x.dung.loai === "leBao") {
    let added = 0;
    for (let i = 0; i < n; i++) {
      const it = { u: ++h.uN, k: x.k, n: x.dung.vien || 1 };
      if (!DO.NOI.vaoTui(h, it)) break;
      added++;
    }
    if (!added) return { ok: 0, msg: "Hành trang không đủ chỗ trống!" };
    return { ok: 1, msg: added < n ? `Đã nhận ${added}/${n} × ${x.n} (hành trang đã đầy)` : `Đã nhận ${added} × ${x.n}` };
  }

  // Vật phẩm stack tối đa 9999 / 1 ô (magicscript / questkey / thuốc / phù / ktc / xoyo / p5)
  if (x.ktc || x.thuoc || x.phu) {
    try {
      DO.NOI.themChong(h, x, n, 0, false);
      DO.NOI.donChong(h, x.k);
    } catch (e) {
      return { ok: 0, msg: e.message || "Hành trang không đủ chỗ trống!" };
    }
    return { ok: 1, msg: `Đã nhận ${n} × ${x.n}` };
  }

  // Trang bị ACEV5 (HK thường, HKMP, Bạch Kim, Tuyệt Đỉnh, Ấn, Phi Phong, Trang Sức, Mặt Nạ, Ngựa MEL)
  if (x.ace) {
    if (b.mac && x.t != null && DO.SLOT_OF[x.t]) {
      h.equip = h.equip || {};
      const own = DO.SLOT_OF[x.t];
      let slot = own;
      if (own === "Ring1") {
        if (!h.equip.Ring1) slot = "Ring1";
        else if (!h.equip.Ring2) slot = "Ring2";
        else slot = h._ringLast === "Ring1" ? "Ring2" : "Ring1";
      }
      const old = h.equip[slot];
      if (old && !catDoVaoKho(h, old, false)) return { ok: 0, msg: "Hành trang và rương đều đầy, không thể thay món đang mặc!" };
      const it = taoMonAce(h, x, b);
      delete it.x; delete it.y;
      h.equip[slot] = it;
      if (own === "Ring1") h._ringLast = slot;
      DO.chuan(h);
      try { require("./p5.js").tinhCs(h); } catch {}
      return { ok: 1, msg: `Đã mặc luôn: ${x.n} (bỏ qua ĐK)` };
    }
    const baseD = Array.isArray(x.magic) ? x.magic : [];
    let added = 0;
    for (let i = 0; i < n; i++) {
      const it = taoMonAce(h, x, b);
      if (!DO.NOI.vaoTui(h, it)) break;
      added++;
    }
    if (!added) return { ok: 0, msg: "Hành trang không đủ chỗ trống!" };
    return {
      ok: 1,
      msg: n === 1
        ? `Đã nhận trang bị: ${x.n} (${baseD.length} dòng)`
        : added < n
          ? `Đã nhận ${added}/${n} × ${x.n} (hành trang đã đầy)`
          : `Đã nhận ${added} × ${x.n} (${baseD.length} dòng)`,
    };
  }

  // Đồ Xanh hoặc Đồ Tím từ bảng gốc (hỗ trợ dòng tự chọn b.d hoặc gieo chuẩn theo loại/cấp/hệ)
  const isTim = b.nhom === "tim" || !!b.tim;
  const fixedS = x.t === 10 && x.s >= 0 && x.s <= 4 ? x.s : null;
  const pickS = () => fixedS ?? ((b.he != null && b.he !== "" && +b.he >= 0 && +b.he <= 4)
    ? (+b.he | 0)
    : Math.floor(Math.random() * 5));
  const dong = CLAMP(Math.floor(+b.dong ?? 6), 0, 6);
  const customD = Array.isArray(b.d)
    ? b.d
        .filter((e) => Array.isArray(e) && DO.NOI.KEYS.has(e[0]) && Number.isFinite(+e[1]))
        .slice(0, 6)
        .map(([dk, dv]) => [dk, Math.round(+dv)])
    : null;
  if (b.mac && x.t != null && DO.SLOT_OF[x.t]) {
    h.equip = h.equip || {};
    const own = DO.SLOT_OF[x.t];
    let slot = own;
    if (own === "Ring1") {
      if (!h.equip.Ring1) slot = "Ring1";
      else if (!h.equip.Ring2) slot = "Ring2";
      else slot = h._ringLast === "Ring1" ? "Ring2" : "Ring1";
    }
    const old = h.equip[slot];
    if (old && !catDoVaoKho(h, old, false)) return { ok: 0, msg: "Hành trang và rương đều đầy, không thể thay món đang mặc!" };
    const s = pickS();
    const d = customD ? customD.map((r) => [...r]) : (dong > 0 ? DO.NOI.gieoDong(x.t, DO.NOI.capDo(x.k), s, dong) : []);
    const it = { u: ++h.uN, k: x.k, s, d, m: x.lv || 1, ...(isTim ? { tim: 1 } : {}) };
    h.equip[slot] = it;
    if (own === "Ring1") h._ringLast = slot;
    DO.chuan(h);
    try { require("./p5.js").tinhCs(h); } catch {}
    return { ok: 1, msg: `Đã mặc luôn: ${x.n} (bỏ qua ĐK)` };
  }
  let added = 0;
  let lastDCount = customD ? customD.length : dong;
  for (let i = 0; i < n; i++) {
    const s = pickS();
    if (isTim) {
      const d = customD ? customD.map((r) => [...r]) : (dong > 0 ? DO.NOI.gieoDong(x.t, DO.NOI.capDo(x.k), s, dong) : []);
      lastDCount = d.length;
      if (!DO.NOI.vaoTui(h, { u: ++h.uN, k: x.k, s, d, tim: 1, m: x.lv || 1 })) break;
      added++;
    } else if (customD) {
      if (!DO.NOI.vaoTui(h, { u: ++h.uN, k: x.k, s, d: customD.map((r) => [...r]), m: x.lv || 1 })) break;
      added++;
    } else {
      try {
        const ds = DO.taoQua(h, { mon: [{ k: x.k, n: 1, dong, he: s }], ng: "GM ACE Test" });
        if (!ds || !ds.length) break;
        added++;
      } catch {
        break;
      }
    }
  }
  if (!added) return { ok: 0, msg: "Hành trang không đủ chỗ trống!" };
  const label = isTim ? "Đồ Tím" : "Đồ Xanh";
  return {
    ok: 1,
    msg: n === 1
      ? `Đã nhận ${label}: ${x.n} (${lastDCount} dòng)`
      : added < n
        ? `Đã nhận ${added}/${n} × ${x.n} (hành trang đã đầy)`
        : `Đã nhận ${added} × ${x.n}`,
  };
}

// 4. Mở nhanh hoạt động ngay lập tức (dành cho chơi 1 mình / 2-3 người không cần đợi giờ)
function moNhanh(tk, b) {
  const hd = String((b && b.hd) || "");
  if (hd === "tong-kim") {
    try {
      const r = TKM.quanTri({ viec: "moTran", baoDanh: 1, danh: 30, soai1: 10, soai2: 20, soBot: 24, vaoMuon: 1 }, tk);
      return { ok: 1, msg: "Đã mở nhanh trận Tống Kim (1 phút báo danh, 30 phút chiến đấu, 24 bot)!", r };
    } catch (e) {
      return { ok: 0, msg: "Lỗi mở Tống Kim: " + e.message };
    }
  }
  if (hd === "boss-tg") {
    try {
      const BTG = require("./boss-tg");
      if (typeof BTG.moNhanh === "function") BTG.moNhanh();
      else if (typeof BTG.sinh === "function") BTG.sinh();
      return { ok: 1, msg: "Đã kích hoạt triệu hồi Boss Hoàng Kim ngay lập tức!" };
    } catch (e) {
      return { ok: 0, msg: "Boss TG: " + e.message };
    }
  }
  return { ok: 1, msg: `Đã gửi lệnh mở nhanh hoạt động: ${hd}` };
}

// 5. Tẩy Tủy nhanh (Tiềm năng / Kỹ năng / Cả hai) — giữ nguyên chiêu sách luyện 90/120 & skMin chuẩn tay-tuy.js
function tayTuyNhanh(h, b) {
  const loai = String((b && b.loai) || "all");
  const kq = [];
  if (loai === "tn" || loai === "all") {
    const a = h.attr || {};
    const tra = ["str", "dex", "vit", "eng"].reduce((t, k) => t + (a[k] | 0), 0);
    h.attr = { str: 0, dex: 0, vit: 0, eng: 0 };
    h.pts = Math.max(0, ((h.lvl || 1) - 1) * 5 + (h.ttk | 0) * 5 + (h.tiemNangThem | 0));
    kq.push(`Tiềm năng (+${tra} điểm)`);
  }
  if (loai === "kn" || loai === "all") {
    const cu = Object.values(h.skills || {}).reduce((t, v) => t + (v | 0), 0);
    const moi = Object.fromEntries([
      ...Object.entries(h.skMin || {}).filter(([, v]) => (v | 0) > 0).map(([k, v]) => [k, v | 0]),
      ...Object.entries(h.skills || {}).filter(([id, v]) => typeof DO.laLuyen === "function" && DO.laLuyen(id) && (v | 0) > 0),
    ]);
    h.skills = moi;
    const giu = Object.values(moi).reduce((t, v) => t + (v | 0), 0);
    const tra = Math.max(0, cu - giu);
    h.skPts = Math.max(0, ((h.lvl || 1) - 1) + (h.mt | 0) + (h.kyNangThem | 0));
    kq.push(`Kỹ năng (+${tra} điểm)`);
  }
  if (!kq.length) return { ok: 0, msg: "Loại tẩy tủy không hợp lệ (tn / kn / all)." };
  const tay = {};
  if (loai === "tn" || loai === "all") tay.attr = h.attr;
  if (loai === "kn" || loai === "all") tay.skills = h.skills;
  return { ok: 1, tay, msg: "Tẩy Tủy nhanh thành công: " + kq.join(" · ") };
}

// 6. Danh sách bộ đồ Hoàng Kim / HKMP / Bạch Kim theo môn phái
function danhBo(b) {
  const fac = b && b.fac !== "" && b.fac != null ? Number(b.fac) : -1;
  const loaiBo = String((b && b.loaiBo) || "");
  const chung = b && b.chung !== undefined && b.chung !== null && b.chung !== ""
    ? ((b.chung === 0 || b.chung === "0" || b.chung === false) ? 0 : 1)
    : (fac >= 0 ? 0 : 1);
  const qf = fold((b && b.q) || "");
  const words = qf ? qf.split(/\s+/).filter(Boolean) : [];
  const page = Math.max(0, (b && b.page) | 0);
  const per = 100;

  let list = suiteIndex().filter((s) => {
    if (loaiBo === "hk" && s.loaiBo !== "hk" && !s.hkAlias) return false;
    if (loaiBo === "bk" && s.loaiBo !== "bk") return false;
    if (fac >= 0 && !s.facs.includes(fac) && !(chung && s.chung)) return false;
    if (words.length && !words.every((w) => s.fn.includes(w))) return false;
    return true;
  });

  if (fac >= 0) {
    list = list.slice().sort((a, b) =>
      (a.chung === b.chung ? 0 : a.chung ? 1 : -1) ||
      ((a.tierRank ?? 99) - (b.tierRank ?? 99)) ||
      (a.loaiBo === b.loaiBo ? 0 : a.loaiBo === "hk" ? -1 : 1) ||
      ((GR_ORDER[a.gr] ?? 9) - (GR_ORDER[b.gr] ?? 9)) ||
      (a.sid - b.sid)
    );
  }

  const total = list.length;
  const ds = list.slice(page * per, (page + 1) * per).map((s) => ({
    sk: s.sk,
    ten: s.ten,
    gr: s.gr,
    loaiBo: s.loaiBo,
    facs: s.facs,
    chung: s.chung,
    lvMin: s.lvMin,
    lvMax: s.lvMax,
    n: s.n,
    ic: s.ic,
    items: s.items.map((x) => ({ k: x.k, n: x.n, t: x.t, lv: x.lv || 1, ic: x.ic || "" })),
  }));
  return { ok: 1, total, page, per, ds };
}

// 7. Nhận cả bộ vào rương / vào túi / mặc luôn (bỏ qua điều kiện)
function phatBo(h, b) {
  const sk = String((b && b.sk) || "");
  const S = suiteIndex().find((s) => s.sk === sk);
  if (!S) return { ok: 0, msg: `Không tìm thấy bộ đồ ${sk}` };
  const dich = String((b && b.dich) || "ruong");
  h.bag = h.bag || [];
  h.ruong = h.ruong || [];
  h.equip = h.equip || {};
  h.uN = h.uN | 0;

  if (dich === "mac") {
    let ringIdx = 0, mac = 0, inKho = 0, fail = 0;
    for (const x of S.items) {
      const own = DO.SLOT_OF[x.t];
      const it = taoMonAce(h, x, b);
      if (!own) {
        if (catDoVaoKho(h, it, false)) inKho++; else fail++;
        continue;
      }
      const slot = own === "Ring1" ? (ringIdx++ === 0 ? "Ring1" : "Ring2") : own;
      const old = h.equip[slot];
      if (old && !catDoVaoKho(h, old, false)) { fail++; continue; }
      delete it.x; delete it.y;
      h.equip[slot] = it;
      mac++;
    }
    DO.chuan(h);
    try { require("./p5.js").tinhCs(h); } catch {}
    const parts = [`Đã mặc bộ ${S.ten}: ${mac}/${S.items.length} món (bỏ qua ĐK)`];
    if (inKho) parts.push(`${inKho} món cất vào túi/rương`);
    if (fail) parts.push(`${fail} món không mặc được (túi + rương đầy)`);
    return { ok: mac > 0 ? 1 : 0, msg: parts.join(" · ") };
  }

  if (dich === "tui") {
    let added = 0;
    for (const x of S.items) {
      if (DO.NOI.vaoTui(h, taoMonAce(h, x, b))) added++;
    }
    DO.chuan(h);
    return {
      ok: added > 0 ? 1 : 0,
      msg: added < S.items.length
        ? `Đã nhận ${added}/${S.items.length} món bộ ${S.ten} vào hành trang (hành trang đã đầy)`
        : `Đã nhận đủ bộ ${S.ten} (${added} món) vào hành trang`,
    };
  }

  // Mặc định: vào rương (tràn sang rương phụ -> hành trang)
  let inRuong = 0, inTui = 0, fail = 0;
  for (const x of S.items) {
    const res = catDoVaoKho(h, taoMonAce(h, x, b), true);
    if (res === "ruong") inRuong++;
    else if (res === "tui") inTui++;
    else fail++;
  }
  DO.chuan(h);
  const parts = [];
  if (inRuong) parts.push(`${inRuong} món vào rương`);
  if (inTui) parts.push(`${inTui} món vào hành trang`);
  if (fail) parts.push(`${fail} món không đủ chỗ`);
  return {
    ok: (inRuong + inTui) > 0 ? 1 : 0,
    msg: `Bộ ${S.ten} (${S.items.length} món): ${parts.join(", ") || "hết chỗ trống"}`,
  };
}

// 8. Bật / tắt chế độ GM mặc trang bị bỏ qua điều kiện
function boDk(h, b) {
  const ace = damBaoAce(h);
  ace.gmBoDk = b && b.on ? 1 : 0;
  return { ok: 1, msg: ace.gmBoDk ? "Đã bật: Mặc trang bị bỏ qua điều kiện (GM)" : "Đã tắt: Mặc trang bị bỏ qua điều kiện" };
}

function lam(tk, h, b) {
  const viec = String((b && b.viec) || "");
  if (viec === "them-diem") return themDiem(h, b);
  if (viec === "danh-muc") return danhMuc(b);
  if (viec === "danh-bo") return danhBo(b);
  if (viec === "phat-do") return phatDo(h, b);
  if (viec === "phat-bo") return phatBo(h, b);
  if (viec === "bo-dk") return boDk(h, b);
  if (viec === "mo-nhanh") return moNhanh(tk, b);
  if (viec === "tay-tuy") return tayTuyNhanh(h, b);
  return { ok: 0, msg: "Không rõ lệnh ace-test." };
}

module.exports = { lam, suiteIndex, taoMonAce };
