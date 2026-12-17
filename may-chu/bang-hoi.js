// Bang hội (du-lieu/bang-hoi.json — lập bang bằng Nhạc Vương Kiếm qk:195 + 100 vạn lượng)
// - Lập bang, xin gia nhập, duyệt/từ chối, đuổi, chuyển chức Bang chủ, rời bang, giải tán bang
// - Cống hiến Ngân lượng / Kim Loại Hiếm tăng cấp Bang + điểm cống hiến cá nhân -> đổi thưởng EXP / KLH / Tiên Thảo Lộ
"use strict";

const fs = require("fs");
const path = require("path");
const D = require("./du-lieu");

const TEP = path.join(D.ROOT, "bang-hoi.json");
const VAN = 10000;
const GOC = {
  bat: true, phiLap: 100 * VAN, phiDoiTen: 50 * VAN, capLap: 60, maxTv: 50, diemDanhCh: 50,
  doiThuong: { expCh: 100, exp: 5000000, ttlCh: 200, cnCh: 150, cn: 200, hmdCh: 150, hmd: 15, thtCh: 100, tht: 3, hhtCh: 200, hht: 2, dtnCh: 250, dtn: 5, bltcCh: 400, bltc: 1 },
};
const C = () => {
  let cfg = {};
  try { cfg = require("./do.js").NOI.CFG.bangHoi || {}; } catch {}
  return { ...GOC, ...cfg, doiThuong: { ...GOC.doiThuong, ...(cfg.doiThuong || {}) } };
};
const shopBh = (c = C()) => {
  const d = c.doiThuong;
  return [
    { id: "exp", ten: `Kinh nghiệm (+${(d.exp | 0).toLocaleString("vi-VN")})`, ch: d.expCh | 0, mo: `+${(d.exp | 0).toLocaleString("vi-VN")} EXP trực tiếp` },
    { id: "ttl", ten: "Tiên Thảo Lộ ×1", ch: d.ttlCh | 0, mo: "Nhân đôi kinh nghiệm khi luyện công" },
    { id: "cn", ten: `Chân Nguyên (+${d.cn | 0})`, ch: d.cnCh | 0, mo: `+${d.cn | 0} điểm Chân Nguyên` },
    { id: "hmd", ten: `Hộ Mạch Đơn (+${d.hmd | 0})`, ch: d.hmdCh | 0, mo: `+${d.hmd | 0} điểm Hộ Mạch Đơn` },
    { id: "tht", ten: `Tinh Hỏa Than ×${d.tht | 0}`, ch: d.thtCh | 0, mo: "Mở Tinh Ngọc Nguyên Thạch" },
    { id: "hht", ten: `Huyền Hỏa Than ×${d.hht | 0}`, ch: d.hhtCh | 0, mo: "Mở Tinh Tinh Khoáng / thí luyện" },
    { id: "dtn", ten: `Đại Tinh Ngọc ×${d.dtn | 0}`, ch: d.dtnCh | 0, mo: "Tăng sao Phi Phong cao cấp" },
    { id: "bltc", ten: `Bách Luyện Thành Cương ×${d.bltc | 0}`, ch: d.bltcCh | 0, mo: "Đột phá Phi Phong Vô Cực / Huyền Kim" },
  ];
};
const TEN_CV = { 0: "Bang chúng", 1: "Đội trưởng", 2: "Đường chủ", 3: "Trưởng lão", 4: "Bang chủ" };
const TEN_PHE = { 0: "Chính phái", 1: "Tà phái", 2: "Trung lập" };
const MOC_CAP = [0, 2000, 8000, 20000, 50000];
const PHUC_LOI = {
  1: [["lifemax_v", 500], ["skill_enhance", 2], ["lucky_v", 2], ["expenhance_p", 5]],
  2: [["lifemax_v", 1200], ["skill_enhance", 4], ["allres_p", 3], ["lucky_v", 4], ["expenhance_p", 10]],
  3: [["lifemax_v", 2500], ["skill_enhance", 7], ["allres_p", 6], ["lucky_v", 6], ["expenhance_p", 15]],
  4: [["lifemax_v", 4500], ["skill_enhance", 11], ["allres_p", 10], ["lucky_v", 8], ["expenhance_p", 20]],
  5: [["lifemax_v", 8000], ["skill_enhance", 15], ["allres_p", 15], ["lucky_v", 10], ["expenhance_p", 25]],
};
const SHOP_BH = [
  { id: "exp", ten: "Kinh nghiệm (+5.000.000)", ch: 100, mo: "+5.000.000 EXP trực tiếp" },
  { id: "ttl", ten: "Tiên Thảo Lộ ×1", ch: 200, mo: "Nhân đôi kinh nghiệm khi luyện công" },
  { id: "cn", ten: "Chân Nguyên (+200)", ch: 150, mo: "+200 điểm Chân Nguyên" },
  { id: "hmd", ten: "Hộ Mạch Đơn (+15)", ch: 150, mo: "+15 điểm Hộ Mạch Đơn" },
  { id: "tht", ten: "Tinh Hỏa Than ×3", ch: 100, mo: "Mở Tinh Ngọc Nguyên Thạch" },
  { id: "hht", ten: "Huyền Hỏa Than ×2", ch: 200, mo: "Mở Tinh Tinh Khoáng / thí luyện" },
  { id: "dtn", ten: "Đại Tinh Ngọc ×5", ch: 250, mo: "Tăng sao Phi Phong cao cấp" },
  { id: "bltc", ten: "Bách Luyện Thành Cương ×1", ch: 400, mo: "Đột phá Phi Phong Vô Cực / Huyền Kim" },
];
try {
  require("./p5.js").nguonCs("bangHoi", (h) => PHUC_LOI[(h && h.bhCap) | 0] || []);
} catch {}

let kiemTenCam = () => null;
const loi = (m, code = 400) => { const e = new Error(m); e.code = code; throw e; };

let ST = (() => {
  try {
    const j = JSON.parse(fs.readFileSync(TEP, "utf8"));
    if (j && Array.isArray(j.ds)) return j;
  } catch {}
  return { nextId: 1, ds: [] };
})();

function ghi() {
  try {
    fs.mkdirSync(D.ROOT, { recursive: true });
    const tmp = TEP + "." + process.pid + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(ST, null, 2), "utf8");
    fs.renameSync(tmp, TEP);
  } catch (e) { console.error("Ghi bang-hoi.json lỗi:", e.message); }
}

const bangTheoId = (id) => ST.ds.find((b) => (b.id | 0) === (id | 0)) || null;
const keyOf = (tkTen, o) => `${tkTen}|${o | 0}`;
const cuaNv = (tkTen, o) => {
  const k = keyOf(tkTen, o);
  return ST.ds.find((b) => (b.tv || []).some((m) => m.k === k)) || null;
};
const idCua = (tkTen, o) => { const b = cuaNv(tkTen, o); return b ? b.id : null; };
const capCua = (tkTen, o) => { const b = cuaNv(tkTen, o); return b ? (b.cap || 1) : 0; };
const ngayHomNay = () => { try { return require("./do.js").NOI.ngayVN(Date.now()); } catch { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); } };
function syncP5Bang(tkTen, o, h) {
  if (!h) return;
  h.bhCap = capCua(tkTen, o);
  try { require("./p5.js").tinhCs(h); } catch {}
}

function xemBang(b, k) {
  if (!b) return null;
  const me = (b.tv || []).find((m) => m.k === k) || null;
  const cvCode = me ? (me.cv === 4 ? "chu" : me.cv === 3 ? "lao" : me.cv >= 1 ? "doi" : "de") : null;
  const don = (me && me.cv >= 3 ? (b.cho || []) : []).map((d) => ({ ...d, cap: d.lvl || 1 }));
  const hom = ngayHomNay();
  return {
    id: b.id, ten: b.ten, phe: b.phe | 0, pheTen: TEN_PHE[b.phe | 0] || "Trung lập",
    cap: b.cap || 1, quy: b.quy || 0, congHienTong: b.ch || 0,
    chuTen: ((b.tv || []).find((m) => m.cv === 4) || {}).ten || "?",
    soTv: (b.tv || []).length, maxTv: C().maxTv,
    cv: me ? me.cv : -1, chCaNhan: me ? (me.ch | 0) : 0,
    daDiemDanh: me ? me.ddNgay === hom : false,
    diemDanhCh: C().diemDanhCh,
    mocCap: MOC_CAP,
    phucLoi: PHUC_LOI,
    shop: shopBh(),
    toi: me ? { cv: cvCode, cvSo: me.cv, cvTen: TEN_CV[me.cv] || "Bang chúng", ch: me.ch | 0, cong: me.ch | 0 } : null,
    tv: (b.tv || []).map((m) => ({ k: m.k, tk: m.tk, ten: m.ten, cv: m.cv, cvTen: TEN_CV[m.cv] || "Bang chúng", ch: m.ch | 0 })),
    cho: don,
    don,
  };
}

function timKiem(h) {
  return (h.bag || []).find((o) => o && (o.k === "qk:195" || o.k === "ace:qk:195") && (o.n || 1) >= 1) || null;
}

function capBangTuCh(ch) {
  if (ch >= 50000) return 5;
  if (ch >= 20000) return 4;
  if (ch >= 8000) return 3;
  if (ch >= 2000) return 2;
  return 1;
}

function lam(tk, h, o, b, qt = false) {
  const cf = C();
  const viec = String((b && b.viec) || "xem");
  const k = keyOf(tk.ten, o);
  const myBang = cuaNv(tk.ten, o);

  if (viec === "xem") return { ok: 1, bh: xemBang(myBang, k), phucLoi: PHUC_LOI, shop: shopBh(cf), mocCap: MOC_CAP, ds: ST.ds.map((x) => { const chu = ((x.tv || []).find((m) => m.cv === 4) || {}).ten || "?"; return { id: x.id, ten: x.ten, pheTen: TEN_PHE[x.phe | 0], cap: x.cap || 1, soTv: (x.tv || []).length, ch: x.ch || 0, chu, chuTen: chu }; }) };
  if (viec === "ds") return { ok: 1, phucLoi: PHUC_LOI, shop: shopBh(cf), mocCap: MOC_CAP, ds: ST.ds.map((x) => { const chu = ((x.tv || []).find((m) => m.cv === 4) || {}).ten || "?"; return { id: x.id, ten: x.ten, pheTen: TEN_PHE[x.phe | 0], cap: x.cap || 1, soTv: (x.tv || []).length, ch: x.ch || 0, chu, chuTen: chu }; }) };
  if (!cf.bat) loi("Hệ thống Bang hội đang tạm đóng.");

  if (viec === "lap") {
    if (myBang) loi(`Bạn đã thuộc bang hội "${myBang.ten}" rồi!`);
    const ten = String((b && b.ten) || "").trim();
    if (ten.length < 2 || ten.length > 20) loi("Tên bang hội phải dài từ 2 đến 20 ký tự!");
    const cam = kiemTenCam(ten);
    if (cam) loi(`Tên bang hội không hợp lệ: ${cam}`);
    if (ST.ds.some((x) => x.ten.toLowerCase() === ten.toLowerCase())) loi(`Tên bang hội "${ten}" đã tồn tại!`);
    const boQua = qt && b && b.qt;
    if (!boQua) {
      if ((h.lvl || 1) < cf.capLap) loi(`Cần đạt cấp ${cf.capLap} trở lên để lập bang hội!`);
      if ((h.gold || 0) < cf.phiLap) loi(`Cần ${(cf.phiLap / VAN)} vạn lượng để lập bang hội!`);
      const kiem = timKiem(h);
      if (!kiem) loi("Cần có 1 Nhạc Vương Kiếm (qk:195) trong hành trang để lập bang hội!");
      kiem.n = (kiem.n || 1) - 1;
      if (kiem.n <= 0) h.bag.splice(h.bag.indexOf(kiem), 1);
      h.gold -= cf.phiLap;
    }
    const phe = Math.max(0, Math.min(2, (b && b.phe) | 0));
    const nb = {
      id: ST.nextId++, ten, phe, cap: 1, quy: 0, ch: 0, luc: Date.now(),
      tv: [{ k, tk: tk.ten, ten: h.name, cv: 4, ch: 0, luc: Date.now() }],
      cho: [],
    };
    ST.ds.push(nb);
    ghi();
    syncP5Bang(tk.ten, o, h);
    try { require("./the-gioi").thongBao(`[Bang hội] ${h.name} đã kiến lập bang hội "${ten}" (${TEN_PHE[phe]})!`); } catch {}
    return { ok: 1, doi: 1, bh: xemBang(nb, k), msg: `Kiến lập bang hội "${ten}" thành công!` };
  }

  if (viec === "xin") {
    if (myBang) loi(`Bạn đã thuộc bang hội "${myBang.ten}" rồi!`);
    const target = bangTheoId(b && b.id);
    if (!target) loi("Không tìm thấy bang hội này!");
    if ((target.tv || []).length >= cf.maxTv) loi("Bang hội đã đủ thành viên!");
    target.cho = target.cho || [];
    if (target.cho.some((c) => c.k === k)) loi("Bạn đã gửi đơn xin gia nhập bang này rồi!");
    target.cho.push({ k, tk: tk.ten, ten: h.name, lvl: h.lvl || 1, luc: Date.now() });
    ghi();
    return { ok: 1, msg: `Đã gửi đơn xin gia nhập bang "${target.ten}". Chờ Bang chủ duyệt!` };
  }

  if (viec === "duyet") {
    if (!myBang) loi("Bạn chưa có bang hội!");
    const me = myBang.tv.find((m) => m.k === k);
    if (!me || me.cv < 3) loi("Chỉ Bang chủ hoặc Trưởng lão mới được duyệt đơn!");
    const idx = (myBang.cho || []).findIndex((c) => c.k === b.k || c.ten === b.ten);
    if (idx < 0) loi("Không tìm thấy đơn xin gia nhập này!");
    const don = myBang.cho.splice(idx, 1)[0];
    if (b.ok) {
      if (myBang.tv.length >= cf.maxTv) loi("Bang hội đã đủ thành viên!");
      if (ST.ds.some((x) => x.tv.some((m) => m.k === don.k))) { ghi(); loi(`${don.ten} đã gia nhập bang khác rồi!`); }
      myBang.tv.push({ k: don.k, tk: don.tk, ten: don.ten, cv: 0, ch: 0, luc: Date.now() });
      ghi();
      return { ok: 1, bh: xemBang(myBang, k), msg: `Đã duyệt ${don.ten} vào bang "${myBang.ten}"!` };
    }
    ghi();
    return { ok: 1, bh: xemBang(myBang, k), msg: `Đã từ chối đơn của ${don.ten}.` };
  }

  if (viec === "roi") {
    if (!myBang) loi("Bạn chưa có bang hội!");
    const me = myBang.tv.find((m) => m.k === k);
    if (me && me.cv === 4) loi("Bang chủ không thể rời bang trực tiếp — hãy chuyển chức hoặc giải tán bang!");
    myBang.tv = myBang.tv.filter((m) => m.k !== k);
    ghi();
    syncP5Bang(tk.ten, o, h);
    return { ok: 1, doi: 1, bh: null, msg: `Bạn đã rời khỏi bang hội "${myBang.ten}".` };
  }

  if (viec === "giaiTan") {
    if (!myBang) loi("Bạn chưa có bang hội!");
    const me = myBang.tv.find((m) => m.k === k);
    if (!me || me.cv !== 4) loi("Chỉ Bang chủ mới được giải tán bang!");
    ST.ds = ST.ds.filter((x) => x.id !== myBang.id);
    ghi();
    syncP5Bang(tk.ten, o, h);
    return { ok: 1, doi: 1, bh: null, msg: `Đã giải tán bang hội "${myBang.ten}".` };
  }

  if (viec === "diemDanh") {
    if (!myBang) loi("Bạn chưa có bang hội!");
    const me = myBang.tv.find((m) => m.k === k);
    const hom = ngayHomNay();
    if (me.ddNgay === hom) loi("Hôm nay bạn đã điểm danh bang hội rồi!");
    me.ddNgay = hom;
    me.ch = (me.ch | 0) + cf.diemDanhCh;
    myBang.ch = (myBang.ch || 0) + cf.diemDanhCh;
    myBang.cap = capBangTuCh(myBang.ch);
    ghi();
    syncP5Bang(tk.ten, o, h);
    return { ok: 1, doi: 1, bh: xemBang(myBang, k), msg: `Điểm danh bang "${myBang.ten}" thành công: +${cf.diemDanhCh} điểm cống hiến (cấp bang: ${myBang.cap})!` };
  }

  if (viec === "doiTen") {
    if (!myBang) loi("Bạn chưa có bang hội!");
    const me = myBang.tv.find((m) => m.k === k);
    if (!me || me.cv !== 4) loi("Chỉ Bang chủ mới được đổi tên bang!");
    const ten = String((b && b.ten) || "").trim();
    if (ten.length < 2 || ten.length > 20) loi("Tên bang hội phải dài từ 2 đến 20 ký tự!");
    const cam = kiemTenCam(ten);
    if (cam) loi(`Tên bang hội không hợp lệ: ${cam}`);
    if (ST.ds.some((x) => x.id !== myBang.id && x.ten.toLowerCase() === ten.toLowerCase())) loi(`Tên bang hội "${ten}" đã tồn tại!`);
    if ((h.gold || 0) < cf.phiDoiTen) loi(`Cần ${cf.phiDoiTen / VAN} vạn lượng để đổi tên bang hội!`);
    h.gold -= cf.phiDoiTen;
    const cu = myBang.ten;
    myBang.ten = ten;
    ghi();
    return { ok: 1, doi: 1, bh: xemBang(myBang, k), msg: `Đã đổi tên bang "${cu}" thành "${ten}".` };
  }

  if (viec === "duoi") {
    if (!myBang) loi("Bạn chưa có bang hội!");
    const me = myBang.tv.find((m) => m.k === k);
    if (!me || me.cv < 3) loi("Chỉ Bang chủ hoặc Trưởng lão mới được trục xuất thành viên!");
    const tkKey = String((b && b.k) || "");
    const target = myBang.tv.find((m) => m.k === tkKey);
    if (!target) loi("Không tìm thấy thành viên này trong bang!");
    if (target.k === k) loi("Không thể tự trục xuất bản thân!");
    if (target.cv >= me.cv) loi("Không thể trục xuất người có chức vụ bằng hoặc cao hơn!");
    myBang.tv = myBang.tv.filter((m) => m.k !== tkKey);
    ghi();
    return { ok: 1, bh: xemBang(myBang, k), msg: `Đã mời ${target.ten} rời khỏi bang.` };
  }

  if (viec === "chuyenChu") {
    if (!myBang) loi("Bạn chưa có bang hội!");
    const me = myBang.tv.find((m) => m.k === k);
    if (!me || me.cv !== 4) loi("Chỉ Bang chủ mới được chuyển chức Bang chủ!");
    const tkKey = String((b && b.k) || "");
    const target = myBang.tv.find((m) => m.k === tkKey);
    if (!target || target.k === k) loi("Hãy chọn thành viên khác để chuyển chức Bang chủ!");
    me.cv = 3;
    target.cv = 4;
    ghi();
    return { ok: 1, bh: xemBang(myBang, k), msg: `Đã chuyển chức Bang chủ cho ${target.ten}.` };
  }

  if (viec === "congHien") {
    if (!myBang) loi("Bạn chưa có bang hội!");
    const me = myBang.tv.find((m) => m.k === k);
    const loai = String((b && b.loai) || "gold");
    const so = Math.max(1, Math.min(1000, (b && b.so) | 0 || 10));
    if (loai === "gold") {
      const tien = so * VAN;
      if ((h.gold || 0) < tien) loi(`Không đủ ${so} vạn lượng để cống hiến!`);
      h.gold -= tien;
      myBang.quy = (myBang.quy || 0) + tien;
      myBang.ch = (myBang.ch || 0) + so;
      me.ch = (me.ch | 0) + so;
      myBang.cap = capBangTuCh(myBang.ch);
      ghi();
      syncP5Bang(tk.ten, o, h);
      return { ok: 1, doi: 1, bh: xemBang(myBang, k), msg: `Cống hiến ${so} vạn lượng cho bang "${myBang.ten}": +${so} điểm cống hiến (tổng cá nhân: ${me.ch}, cấp bang: ${myBang.cap})!` };
    }
    if (loai === "klh") {
      const co = (h.bag || []).filter((x) => x && x.k === "ace:qk:2045").reduce((s, x) => s + (x.n || 1), 0);
      if (co < so) loi(`Không đủ ${so} Kim Loại Hiếm (đang có ${co})!`);
      let need = so;
      for (let i = h.bag.length - 1; i >= 0 && need > 0; i--) {
        if (h.bag[i].k !== "ace:qk:2045") continue;
        const n = h.bag[i].n || 1;
        if (n <= need) { need -= n; h.bag.splice(i, 1); } else { h.bag[i].n = n - need; need = 0; }
      }
      const diem = so * 20;
      myBang.ch = (myBang.ch || 0) + diem;
      me.ch = (me.ch | 0) + diem;
      myBang.cap = capBangTuCh(myBang.ch);
      ghi();
      syncP5Bang(tk.ten, o, h);
      return { ok: 1, doi: 1, bh: xemBang(myBang, k), msg: `Cống hiến ${so} Kim Loại Hiếm cho bang "${myBang.ten}": +${diem} điểm cống hiến (cấp bang: ${myBang.cap})!` };
    }
    loi("Loại cống hiến không hợp lệ.");
  }

  if (viec === "doiThuong") {
    if (!myBang) loi("Bạn chưa có bang hội!");
    const me = myBang.tv.find((m) => m.k === k);
    const chon = String((b && b.chon) || "");
    const DO = require("./do.js"), N = DO.NOI, dt = cf.doiThuong;
    if (chon === "exp") {
      const can = dt.expCh | 0, val = dt.exp | 0;
      if ((me.ch | 0) < can) loi(`Cần ${can} điểm cống hiến (đang có ${me.ch | 0}).`);
      me.ch -= can;
      h.exp = (h.exp || 0) + val;
      if (N.lenCap) N.lenCap(h);
      ghi();
      return { ok: 1, doi: 1, bh: xemBang(myBang, k), msg: `Đổi ${can} điểm cống hiến bang: nhận +${val.toLocaleString("vi-VN")} EXP (còn ${me.ch} điểm)!` };
    }
    if (chon === "ttl") {
      const can = dt.ttlCh | 0;
      if ((me.ch | 0) < can) loi(`Cần ${can} điểm cống hiến (đang có ${me.ch | 0}).`);
      const def = N.BY.get("ace:ms:71") || N.BY.get("ms:71");
      if (!def) loi("Không tìm thấy Tiên Thảo Lộ!");
      N.themChong(h, def, 1, 0, false);
      me.ch -= can;
      ghi();
      return { ok: 1, doi: 1, bh: xemBang(myBang, k), msg: `Đổi ${can} điểm cống hiến bang: nhận 1 Tiên Thảo Lộ (còn ${me.ch} điểm)!` };
    }
    if (chon === "cn") {
      const can = dt.cnCh | 0, val = dt.cn | 0;
      if ((me.ch | 0) < can) loi(`Cần ${can} điểm cống hiến (đang có ${me.ch | 0}).`);
      me.ch -= can;
      h.ace = h.ace || {};
      h.ace.chanNguyen = (h.ace.chanNguyen | 0) + val;
      ghi();
      return { ok: 1, doi: 1, bh: xemBang(myBang, k), msg: `Đổi ${can} điểm cống hiến bang: nhận +${val} Chân Nguyên (còn ${me.ch} điểm)!` };
    }
    if (chon === "hmd") {
      const can = dt.hmdCh | 0, val = dt.hmd | 0;
      if ((me.ch | 0) < can) loi(`Cần ${can} điểm cống hiến (đang có ${me.ch | 0}).`);
      me.ch -= can;
      h.ace = h.ace || {};
      h.ace.hoMachDon = (h.ace.hoMachDon | 0) + val;
      ghi();
      return { ok: 1, doi: 1, bh: xemBang(myBang, k), msg: `Đổi ${can} điểm cống hiến bang: nhận +${val} Hộ Mạch Đơn (còn ${me.ch} điểm)!` };
    }
    const ITEM_SHOP = {
      tht: { gia: dt.thtCh | 0, k: "ace:ms:4551", n: dt.tht | 0, ten: "Tinh Hỏa Than" },
      hht: { gia: dt.hhtCh | 0, k: "ace:ms:3507", n: dt.hht | 0, ten: "Huyền Hỏa Than" },
      dtn: { gia: dt.dtnCh | 0, k: "ace:ms:4832", n: dt.dtn | 0, ten: "Đại Tinh Ngọc" },
      bltc: { gia: dt.bltcCh | 0, k: "ace:ms:4549", n: dt.bltc | 0, ten: "Bách Luyện Thành Cương" },
    }[chon];
    if (ITEM_SHOP) {
      if ((me.ch | 0) < ITEM_SHOP.gia) loi(`Cần ${ITEM_SHOP.gia} điểm cống hiến (đang có ${me.ch | 0}).`);
      const def = N.BY.get(ITEM_SHOP.k);
      if (!def) loi(`Không tìm thấy ${ITEM_SHOP.ten}!`);
      N.themChong(h, def, ITEM_SHOP.n, 0, false);
      me.ch -= ITEM_SHOP.gia;
      ghi();
      return { ok: 1, doi: 1, bh: xemBang(myBang, k), msg: `Đổi ${ITEM_SHOP.gia} điểm cống hiến bang: nhận ${ITEM_SHOP.n} ${ITEM_SHOP.ten} (còn ${me.ch} điểm)!` };
    }
    loi("Mục đổi thưởng bang không hợp lệ.");
  }

  loi("Tác vụ Bang hội không hợp lệ.");
}

function nhip(tkTen, o) {
  const b = cuaNv(tkTen, o);
  if (!b) return {};
  const me = b.tv.find((m) => m.k === keyOf(tkTen, o));
  const cvCode = me ? (me.cv === 4 ? "chu" : me.cv === 3 ? "lao" : me.cv >= 1 ? "doi" : "de") : "de";
  return { bhMinh: { id: b.id, ten: b.ten, cv: cvCode, cap: b.cap || 1, v: 1 } };
}

function dsXepHang() {
  return ST.ds.slice().sort((a, b) => (b.ch || 0) - (a.ch || 0)).slice(0, 20).map((b) => ({
    id: b.id, ten: b.ten, cap: b.cap || 1, soTv: (b.tv || []).length, ch: b.ch || 0,
    chuTen: ((b.tv || []).find((m) => m.cv === 4) || {}).ten || "?",
  }));
}

const rong = () => null;
module.exports = {
  lam, nhip, idCua, capCua, cuaNv, bangTheoId, dsXepHang, C, get CF() { return C(); }, TEN_CV, TEN_PHE, VAN, PHUC_LOI, get SHOP_BH() { return shopBh(); }, MOC_CAP,
  ganKiemTen: (fn) => { if (typeof fn === "function") kiemTenCam = fn; },
  nhan: rong, datKhu: rong,
  xoaNv: (tkTen, o) => {
    const b = cuaNv(tkTen, o);
    if (!b) return null;
    const me = b.tv.find((m) => m.k === keyOf(tkTen, o));
    if (me && me.cv === 4) return "Bang chủ không thể xóa nhân vật khi chưa giải tán bang hội";
    b.tv = b.tv.filter((m) => m.k !== keyOf(tkTen, o));
    ghi();
    return null;
  },
  xoaTk: () => [], khoaKho: rong, quanTri: () => ({ ok: 1, ds: dsXepHang() }), xa: rong,
  cong: (tkTen, o, n = 1, _ng, gt) => {
    const val = typeof n === "string" ? (gt > 0 ? gt | 0 : 1) : (n | 0);
    if (val <= 0) return;
    const b = cuaNv(tkTen, o); if (!b) return;
    const me = b.tv.find((m) => m.k === keyOf(tkTen, o));
    if (me) { me.ch = (me.ch | 0) + val; b.ch = (b.ch | 0) + val; b.cap = capBangTuCh(b.ch); ghi(); }
  },
  quai: () => null, nhanCho: rong, chanRtb: rong, teDanNay: rong,
};
