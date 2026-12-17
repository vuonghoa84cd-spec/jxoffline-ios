// GM Tool Thử Nghiệm ACEV5 (1:1 theo thunghiemmaychu.lua + mở rộng đầy đủ điểm, trang bị, mở nhanh hoạt động)
// POST /api/quan-tri/ace-test { o, viec, ... }
"use strict";

const DO = require("./do");
const TKM = require("./tong-kim");

const CLAMP = (v, a, b) => Math.max(a, Math.min(b, v));
const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim();

let ALL_CACHE = null;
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
    h.kyNangThem = Math.max(0, (h.kyNangThem | 0) + n);
    h.skPts = Math.max(0, (h.skPts | 0) + n);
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
    const baseS = (b.he != null && b.he !== "" && +b.he >= 0 && +b.he <= 4)
      ? (+b.he | 0)
      : (x.s >= 0 && x.s <= 4 ? x.s : null);
    // Lấy đúng toàn bộ dòng thuộc tính từ ace-items.json (giữ cả p3 = SkillId cho allskill_v để hiện đúng tên kỹ năng & cộng cấp thật!)
    const baseD = Array.isArray(x.magic)
      ? x.magic.map((m) => {
          const val = b.maxOpt === false ? Math.floor((m[2] + m[3]) / 2) : m[1];
          return m[5] > 0 ? [m[0], val, m[5]] : [m[0], val];
        })
      : [];
    let added = 0;
    for (let i = 0; i < n; i++) {
      const s = baseS != null ? baseS : Math.floor(Math.random() * 5);
      const it = { u: ++h.uN, k: x.k, s, d: baseD.map((r) => [...r]), m: x.lv || 1 };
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

function lam(tk, h, b) {
  const viec = String((b && b.viec) || "");
  if (viec === "them-diem") return themDiem(h, b);
  if (viec === "danh-muc") return danhMuc(b);
  if (viec === "phat-do") return phatDo(h, b);
  if (viec === "mo-nhanh") return moNhanh(tk, b);
  if (viec === "tay-tuy") return tayTuyNhanh(h, b);
  return { ok: 0, msg: "Không rõ lệnh ace-test." };
}

module.exports = { lam };
