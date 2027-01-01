// Hệ thống Hội Quán Võ Lâm (Map 1010) 1:1 ACEV5:
// - Toàn bộ 14+ Cửa hàng Hội Quán từ buysell.txt/goods.txt (191..196, 200..205, 210..213)
// - Vũ Tuyệt Thần (volamlenh.lua), Ngự Phong Hỏa (phonghoalenh.lua), Chân Vũ Tôn (hoangkimlenh.lua + tinvathoangkim.lua)
// - Thiết Mã Hùng (Phi Vân HK), Kim Câu Thánh (nangcapngua.lua + tudaithanma.lua)
// - Thiên Diện Quân (4 Mặt Nạ HQ), Điêu Long Sư, Ngũ Nguyên Sư, Trấn Vũ Tướng
// - Tuyệt Đỉnh Vũ Đế (5 món Tuyệt Đỉnh + Trùng Sinh), Cẩm Tú Nương (ngoại trang Nón/Áo/Vũ khí/Phi Phong)
// - Hoán Danh Tiên Tử (đổi tên 50 Tiền Đồng), Lãnh Ngạo Thần (nhiệm vụ ngày + shop), Ngư Lão Ông (câu cá)
// POST /api/hoi-quan { o, viec, ... }
"use strict";

const fs = require("fs");
const path = require("path");
const DO = require("./do");

const ROOT = path.join(__dirname, "..");
const HQ_DATA = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, "assets/data/ace-hoiquan.json"), "utf8")); }
  catch { return { shops: {} }; }
})();

const N = DO.NOI;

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
    const have = (it.n | 0) || 1;
    if (have <= need) { need -= have; h.bag.splice(i, 1); }
    else { it.n = have - need; need = 0; }
  }
  return need === 0;
}
function tenVat(k) {
  const x = N.BY.get(k);
  return (x && x.n) || k;
}
function phatItem(h, k, n = 1) {
  const x = N.BY.get(k);
  if (!x) return { ok: 0, msg: `Không tìm thấy vật phẩm ${k}` };
  h.bag = h.bag || [];
  h.uN = h.uN | 0;
  if (k === "ace:ms:3203") {
    if (!h.ace) h.ace = {};
    h.ace.hoMachDon = (h.ace.hoMachDon | 0) + (n | 0);
    return { ok: 1, x };
  }
  if (x.ktc || x.thuoc || x.phu) {
    try { N.themChong(h, x, n, 0, false); N.donChong(h, x.k); }
    catch (e) { return { ok: 0, msg: e.message || "Hành trang không đủ chỗ trống!" }; }
    return { ok: 1, x };
  }
  const s = x.s >= 0 && x.s <= 4 ? x.s : Math.floor(Math.random() * 5);
  const d = Array.isArray(x.magic) ? x.magic.map((m) => (m[5] > 0 ? [m[0], m[1], m[5]] : [m[0], m[1]])) : [];
  const it = { u: ++h.uN, k: x.k, s, d, m: x.lv || 1 };
  // gắn nguồn "qua" (rà soát 13/12 — trước đây mọi món Hội Quán / Phần 5 phát ra bị ghi "không rõ nguồn" trong nhật ký F10)
  try { require("./nguon-mon").gan(it, "qua", "", h.name); } catch {}
  if (!N.vaoTui(h, it)) return { ok: 0, msg: "Hành trang không đủ chỗ trống!" };
  return { ok: 1, x };
}

// Nâng cấp / chế tác chuẩn PC ACEV5 (khung Giao vật phẩm + công thức 1:1 script mel) — may-chu/hq-nangcap.js
const NC = require("./hq-nangcap")({ N, phatItem, demVat, truVat, tenVat });
// Các lệnh cũ (công thức sai so với PC) — đã thay bằng viec "nc"; giữ thông báo để client cũ không làm sai
const VIEC_CU = new Set(["nangcap", "nangcapngua", "hoandoithanma", "tdvd_vukhi", "chm_nangcap", "nangcap_pp", "ngunguyensu", "dieulongsu"]);

// 1. Mua hàng từ toàn bộ Cửa hàng Hội Quán (191..196, 200..205, 207, 210..213)
const ADMIN_SHOPS = new Set([200, 201, 202, 203, 204, 205, 207]);
function muaShop(h, b, tk) {
  const sid = +(b && b.shop) | 0;
  if (ADMIN_SHOPS.has(sid) && !(tk && tk.admin)) return { ok: 0, msg: "Chỉ tài khoản quản trị mới được vào cửa hàng này." };
  const shop = HQ_DATA.shops && HQ_DATA.shops[sid];
  if (!shop) return { ok: 0, msg: `Cửa hàng Hội Quán #${sid} không tồn tại.` };
  const k = String((b && b.k) || "");
  const n = Math.max(1, Math.min(99, (b && b.n | 0) || 1));
  const row = (shop.items || []).find((o) => o.k === k);
  if (!row) return { ok: 0, msg: "Món này không bán ở cửa hàng này." };
  const tong = row.gia * n;
  const cur = shop.currency;
  h.ace = h.ace || {};

  if (cur === "gold") {
    if ((h.gold || 0) < tong) return { ok: 0, msg: `Không đủ ngân lượng (cần ${tong.toLocaleString("vi-VN")} lượng).` };
  } else if (cur === "pd") {
    const co = (h.pd && h.pd.diem) | 0;
    if (co < tong) return { ok: 0, msg: `Không đủ điểm Phúc Duyên (cần ${tong}, đang có ${co}).` };
  } else if (cur === "vd") {
    const co = h.ace.vinhDu | 0;
    if (co < tong) return { ok: 0, msg: `Không đủ điểm Vinh Dự (cần ${tong}, đang có ${co}).` };
  } else if (cur === "tk") {
    const co = h.diemTk | 0;
    if (co < tong) return { ok: 0, msg: `Không đủ điểm Tống Kim (cần ${tong.toLocaleString("vi-VN")}, đang có ${co.toLocaleString("vi-VN")}).` };
  }

  const rowDef = N.BY.get(k);
  const stackable = !!(rowDef && (rowDef.ktc || rowDef.thuoc || rowDef.phu));
  if (!stackable && N.oTrong(h) < n) return { ok: 0, msg: `Hành trang cần tối thiểu ${n} ô trống!` };
  let r = null;
  if (stackable) {
    r = phatItem(h, k, n);
    if (!r.ok) return r;
  } else {
    for (let i = 0; i < n; i++) {
      r = phatItem(h, k, 1);
      if (!r.ok) return r;
    }
  }

  if (cur === "gold") h.gold -= tong;
  else if (cur === "pd") { h.pd = h.pd || { bat: 1, diem: 0, giay: 0, tich: 0 }; h.pd.bat = 1; h.pd.diem -= tong; }
  else if (cur === "vd") h.ace.vinhDu = (h.ace.vinhDu | 0) - tong;
  else if (cur === "tk") { h.diemTk = (h.diemTk | 0) - tong; h.ace.diemTK = h.diemTk; }

  const donVi = { gold: "lượng", pd: "điểm Phúc Duyên", vd: "điểm Vinh Dự", tk: "điểm Tống Kim" }[cur] || "";
  return { ok: 1, msg: `Đã mua ${n} × ${r.x.n} (-${tong.toLocaleString("vi-VN")} ${donVi})!` };
}

// 2. Vũ Tuyệt Thần — 1:1 exchange/volamlenh.lua (Võ Lâm Lệnh = ace:ms:4905)
function doiVuTuyetThan(h, b) {
  const chon = String((b && b.chon) || "");
  const BANG = {
    ttk:  { can: 100, k: "ace:ms:22",   n: 1 },
    vlmt: { can: 100, k: "ace:ms:26",   n: 1 },
    lbb:  { can: 100, k: "ace:ms:4914", n: 1 },
    pplv: { can: 200, k: "ace:ge:1078", n: 1 },
    rDQ:  { can: 300, k: "ace:ms:4922", n: 1 },
    rAB:  { can: 500, k: "ace:ms:4923", n: 1 },
  };
  const cfg = BANG[chon];
  if (!cfg) return { ok: 0, msg: "Mục đổi Võ Lâm Lệnh không hợp lệ." };
  const co = demVat(h, "ace:ms:4905");
  // ttk / vlmt / lbb: PC hỏi số lượng (AskClientForNumber "100/1") — đổi nhiều lần một lượt; Không đủ -> "Không Đủ Võ Lâm Lệnh"
  const so = ["ttk", "vlmt", "lbb"].includes(chon) ? Math.max(1, (b && b.n) | 0) : 1;
  if (co < cfg.can * so) return { ok: 0, say: 1, msg: so > 1 || ["ttk", "vlmt", "lbb"].includes(chon) ? "Không Đủ Võ Lâm Lệnh" : "Bạn vẫn chưa đủ Võ Lâm Lệnh, hãy cố gắng thu thập thêm" };
  if (so > 1 && N.oTrong(h) < so) return { ok: 0, say: 1, msg: "Không đủ rương chứa đồ" };
  let x = null;
  for (let i = 0; i < so; i++) { const r = phatItem(h, cfg.k, cfg.n); if (!r.ok) { if (!i) return r; break; } x = r.x; truVat(h, "ace:ms:4905", cfg.can); }
  return { ok: 1, msg: `Vũ Tuyệt Thần: đổi thành công ${so > 1 ? so + " " : ""}${x.n} (-${cfg.can * so} Võ Lâm Lệnh)!` };
}

// 3. Ngự Phong Hỏa — 1:1 exchange/phonghoalenh.lua (Phong Hỏa Lệnh = ace:ms:4907)
function doiPhongHoaLenh(h, b) {
  const chon = String((b && b.chon) || "");
  const BANG = {
    ldl:  { can: 100,   k: "ace:ms:1181", n: 1 },
    rDS:  { can: 500,   k: "ace:ms:4926", n: 1 },
    rHA:  { can: 500,   k: "ace:ms:4927", n: 1 },
    tolua:{ can: 10000, k: "ace:qk:2055", n: 1 },
    lvtm: { can: 10000, k: "ace:qk:2059", n: 1 },
    ctmn: { can: 10000, k: "ace:qk:2064", n: 1 },
    kduc: { can: 10000, k: "ace:qk:2053", n: 1 },
  };
  const cfg = BANG[chon];
  if (!cfg) return { ok: 0, msg: "Mục đổi Phong Hỏa Lệnh không hợp lệ." };
  const co = demVat(h, "ace:ms:4907");
  if (co < cfg.can) return { ok: 0, msg: `Cần ${cfg.can.toLocaleString("vi-VN")} Phong Hỏa Lệnh (đang có ${co.toLocaleString("vi-VN")}).` };
  const r = phatItem(h, cfg.k, cfg.n);
  if (!r.ok) return r;
  truVat(h, "ace:ms:4907", cfg.can);
  return { ok: 1, msg: `Ngự Phong Hỏa: đổi thành công ${r.x.n} (-${cfg.can.toLocaleString("vi-VN")} Phong Hỏa Lệnh)!` };
}

// 4. Chân Vũ Tôn — 1:1 exchange/hoangkimlenh.lua + tinvathoangkim.lua (Hoàng Kim Lệnh = ace:ms:4908)
function chanVuTon(h, b) {
  const chon = String((b && b.chon) || "");
  const BANG = {
    lbb:     { hkl: 5,   k: "ace:ms:4914" },
    tbcb:    { hkl: 150, k: "ace:ms:4904" }, // hoangkimlenh.lua SoLuong_HKLTB
    hk_tv:   { hkl: 100,  k: "ace:ms:4879" },
    hk_nd:   { hkl: 100,  k: "ace:ms:4880" },
    hk_ty:   { hkl: 100,  k: "ace:ms:4881" },
    hk_cl:   { hkl: 100,  k: "ace:ms:4882" },
    hk_tn:   { hkl: 100,  k: "ace:ms:4883" },
    hk_tl:   { hkl: 100,  k: "ace:ms:4884" },
    hk_dm:   { hkl: 100,  k: "ace:ms:4885" },
    hk_nm:   { hkl: 100,  k: "ace:ms:4886" },
    hk_vd:   { hkl: 100,  k: "ace:ms:4887" },
    hk_cb:   { hkl: 100,  k: "ace:ms:4888" },
  };
  const cfg = BANG[chon];
  if (!cfg) return { ok: 0, msg: "Lựa chọn Chân Vũ Tôn không hợp lệ." };
  if (cfg.hkl) {
    const co = demVat(h, "ace:ms:4908");
    if (co < cfg.hkl) return { ok: 0, msg: `Cần ${cfg.hkl} Hoàng Kim Lệnh (đang có ${co}).` };
  }
  if (cfg.xu && (h.xu | 0) < cfg.xu) return { ok: 0, msg: `Cần ${cfg.xu} Tiền Đồng (đang có ${h.xu | 0}).` };
  const r = phatItem(h, cfg.k, 1);
  if (!r.ok) return r;
  if (cfg.hkl) truVat(h, "ace:ms:4908", cfg.hkl);
  if (cfg.xu) h.xu = (h.xu | 0) - cfg.xu;
  const cost = cfg.hkl ? `-${cfg.hkl} Hoàng Kim Lệnh` : `-${cfg.xu} Tiền Đồng`;
  return { ok: 1, msg: `Chân Vũ Tôn: đổi thành công ${r.x.n} (${cost})!` };
}

// 5. Thiết Mã Hùng (Phi Vân HK) + Kim Câu Thánh (1:1 upgrade/nangcapngua.lua + tudaithanma.lua + hoandoithanma.lua)
function nangCapNgua(h, b) {
  const chon = String((b && b.chon) || "");
  if (chon === "pv") {
    // thietmahung.lua: 5 con ngựa 80 (hr:56..60) + 10 Linh Hồn Chiến Mã + 1 Bắc Đẩu Thuần Mã Thuật
    const N80 = [56, 57, 58, 59, 60];
    const hasHorse = (id) => demVat(h, `hr:${id}`) >= 1 || demVat(h, `ace:hr:${id}`) >= 1;
    const missing = N80.filter((id) => !hasHorse(id));
    if (missing.length) return { ok: 0, msg: "Cần đủ 5 chiến mã cấp 80 (Chiếu Dạ, Ô Vân, Đích Lô, Xích Thố, Tuyệt Ảnh) trong hành trang!" };
    if (demVat(h, "ace:qk:2052") < 10) return { ok: 0, msg: `Cần 10 Linh Hồn Chiến Mã (đang có ${demVat(h, "ace:qk:2052")}).` };
    if (demVat(h, "ace:ms:4894") < 1) return { ok: 0, msg: "Cần 1 Bắc Đẩu Thuần Mã Thuật." };
    const r = phatItem(h, "ace:ge:1067", 1);
    if (!r.ok) return r;
    for (const id of N80) {
      if (!truVat(h, `ace:hr:${id}`, 1)) truVat(h, `hr:${id}`, 1);
    }
    truVat(h, "ace:qk:2052", 10);
    truVat(h, "ace:ms:4894", 1);
    return { ok: 1, msg: `Thiết Mã Hùng: chúc mừng nhận được chiến mã ${r.x.n}!` };
  }
  if (chon === "tm") {
    // tudaithanma.lua: Hãn Huyết Long Câu HK + 200 BĐ + 200 LH + 50 HKL + 1 LVTM + 20.000 vạn -> ngẫu nhiên 1 trong 4 Thần Mã
    if (demVat(h, "ace:ge:1073") < 1) return { ok: 0, msg: `Cần mang theo ${tenVat("ace:ge:1073")} trong hành trang!` };
    if (demVat(h, "ace:ms:4894") < 200) return { ok: 0, msg: `Cần 200 Bắc Đẩu Thuần Mã Thuật (đang có ${demVat(h, "ace:ms:4894")}).` };
    if (demVat(h, "ace:qk:2052") < 200) return { ok: 0, msg: `Cần 200 Linh Hồn Chiến Mã (đang có ${demVat(h, "ace:qk:2052")}).` };
    if (demVat(h, "ace:ms:4908") < 50) return { ok: 0, msg: `Cần 50 Hoàng Kim Lệnh (đang có ${demVat(h, "ace:ms:4908")}).` };
    if (demVat(h, "ace:qk:2059") < 1) return { ok: 0, msg: `Cần 1 Linh Vật Thần Mã (đang có ${demVat(h, "ace:qk:2059")}).` };
    if ((h.gold || 0) < 200000000) return { ok: 0, msg: "Cần 20.000 vạn lượng." };
    const pool = ["ace:ge:1074", "ace:ge:1075", "ace:ge:1076", "ace:ge:1077"];
    const target = pool[Math.floor(Math.random() * pool.length)];
    const r = phatItem(h, target, 1);
    if (!r.ok) return r;
    truVat(h, "ace:ge:1073", 1);
    truVat(h, "ace:ms:4894", 200);
    truVat(h, "ace:qk:2052", 200);
    truVat(h, "ace:ms:4908", 50);
    truVat(h, "ace:qk:2059", 1);
    h.gold -= 200000000;
    return { ok: 1, msg: `Kim Câu Thánh: nâng cấp thành công Tứ Đại Thần Mã — nhận ${r.x.n}!` };
  }
  const PATH = {
    bt:  { from: "ace:ge:1067", to: "ace:ge:1068", bd: 10,  lh: 10,  gold: 10000000 },
    phv: { from: "ace:ge:1068", to: "ace:ge:1069", bd: 20,  lh: 20,  gold: 20000000 },
    xlc: { from: "ace:ge:1069", to: "ace:ge:1070", bd: 30,  lh: 30,  gold: 30000000 },
    dh:  { from: "ace:ge:1070", to: "ace:ge:1071", bd: 40,  lh: 40,  gold: 40000000 },
    sq:  { from: "ace:ge:1071", to: "ace:ge:1072", bd: 50,  lh: 50,  gold: 50000000 },
    hh:  { from: "ace:ge:1072", to: "ace:ge:1073", bd: 100, lh: 100, gold: 100000000 },
  };
  const cfg = PATH[chon];
  if (!cfg) return { ok: 0, msg: "Mục nâng cấp ngựa không hợp lệ." };
  if (cfg.from && demVat(h, cfg.from) < 1) return { ok: 0, msg: `Cần mang theo ${tenVat(cfg.from)} trong hành trang để nâng cấp!` };
  if (cfg.bd && demVat(h, "ace:ms:4894") < cfg.bd) return { ok: 0, msg: `Cần ${cfg.bd} Bắc Đẩu Thuần Mã Thuật (đang có ${demVat(h, "ace:ms:4894")}).` };
  if (cfg.lh && demVat(h, "ace:qk:2052") < cfg.lh) return { ok: 0, msg: `Cần ${cfg.lh} Linh Hồn Chiến Mã (đang có ${demVat(h, "ace:qk:2052")}).` };
  if (cfg.lvtm && demVat(h, "ace:qk:2059") < cfg.lvtm) return { ok: 0, msg: `Cần ${cfg.lvtm} Linh Vật Thần Mã (đang có ${demVat(h, "ace:qk:2059")}).` };
  if ((h.gold || 0) < cfg.gold) return { ok: 0, msg: `Cần ${(cfg.gold / 10000).toLocaleString("vi-VN")} vạn lượng.` };

  if (N.oTrong(h) < 1) return { ok: 0, msg: "Hành trang không đủ chỗ trống!" };
  const r = phatItem(h, cfg.to, 1);
  if (!r.ok) return r;
  if (cfg.from) truVat(h, cfg.from, 1);
  if (cfg.bd) truVat(h, "ace:ms:4894", cfg.bd);
  if (cfg.lh) truVat(h, "ace:qk:2052", cfg.lh);
  if (cfg.lvtm) truVat(h, "ace:qk:2059", cfg.lvtm);
  h.gold -= cfg.gold;
  return { ok: 1, msg: `Nâng cấp chiến mã thành công: nhận ${r.x.n}!` };
}

// 5b. Hoán đổi Tứ Đại Thần Mã (hoandoithanma.lua: 1 Thần Mã + 500 Tiền Đồng + 5.000 vạn -> chọn Thần Mã khác)
function hoanDoiThanMa(h, b) {
  const TARGETS = { hv: "ace:ge:1074", ht: "ace:ge:1075", hho: "ace:ge:1076", gp: "ace:ge:1077" };
  const to = TARGETS[String((b && b.chon) || "")];
  if (!to) return { ok: 0, msg: "Loại Thần Mã muốn đổi không hợp lệ." };
  const tmList = Object.values(TARGETS);
  const srcKey = tmList.find((k) => demVat(h, k) >= 1 && k !== to) || tmList.find((k) => demVat(h, k) >= 1);
  if (!srcKey) return { ok: 0, msg: "Cần mang theo 1 trong Tứ Đại Thần Mã trong hành trang để hoán đổi!" };
  if ((h.gold || 0) < 50000000) return { ok: 0, msg: "Không đủ 5.000 vạn lượng." };
  if ((h.xu | 0) < 500) return { ok: 0, msg: `Không đủ 500 Tiền Đồng (đang có ${h.xu | 0}).` };
  const r = phatItem(h, to, 1);
  if (!r.ok) return r;
  truVat(h, srcKey, 1);
  h.xu = (h.xu | 0) - 500;
  h.gold -= 50000000;
  return { ok: 1, msg: `Kim Câu Thánh: đã hoán đổi thành ${r.x.n} (-500 Tiền Đồng, -5.000 vạn)!` };
}

// 6. Thiên Diện Quân / Điêu Long Sư / Ngũ Nguyên Sư / Trấn Vũ Tướng — nguyên liệu chuẩn ACEV5
function nangCap(h, b) {
  const chon = String((b && b.chon) || "");
  const BANG = {
    mn_mm:  { k: "ace:ge:1114", tdtt: 5,  gold: 20000000 },
    mn_kn:  { k: "ace:ge:1115", tdtt: 5,  gold: 20000000 },
    mn_hq:  { k: "ace:ge:1116", tdtt: 10, gold: 30000000 },
    mn_dq:  { k: "ace:ge:1117", tdtt: 15, gold: 50000000 },
    ts_hk:  { k: "ace:ge:1098", tdtt: 5,  gold: 50000000 },
    pp_hk:  { k: "ace:ge:1078", tdtt: 5,  gold: 50000000 },
    an_hk:  { k: "ace:sg:1",    tdtt: 5,  gold: 50000000 },
  };
  const cfg = BANG[chon];
  if (!cfg) return { ok: 0, msg: "Mục nâng cấp không hợp lệ." };
  if (cfg.tdtt && demVat(h, "ace:qk:2054") < cfg.tdtt) return { ok: 0, msg: `Cần ${cfg.tdtt} Tuyệt Đỉnh Tri Thức (đang có ${demVat(h, "ace:qk:2054")}).` };
  if (cfg.gold && (h.gold || 0) < cfg.gold) return { ok: 0, msg: `Cần ${(cfg.gold / 10000).toLocaleString("vi-VN")} vạn lượng.` };
  const r = phatItem(h, cfg.k, 1);
  if (!r.ok) return r;
  if (cfg.tdtt) truVat(h, "ace:qk:2054", cfg.tdtt);
  if (cfg.gold) h.gold -= cfg.gold;
  return { ok: 1, msg: `Nâng cấp thành công ${r.x.n} (-${cfg.tdtt} Tuyệt Đỉnh Tri Thức, -${cfg.gold / 10000} vạn)!` };
}

// 7. Tuyệt Đỉnh Vũ Đế: chế tác Tuyệt Đỉnh + Trùng Sinh Nhân Vật 1:1 PC ACEV5
// Nguồn chuẩn PC: settings/task/metempsychosis/translife.txt + script/task/metempsychosis/task_head.lua + task_func.lua + script/global/translife.lua + vongsangchuyensinh.lua
const TS_MAX = 5;
const TS_CONFIG = [
  // lan 1..5 (ứng với LEVEL = 200 trong translife.txt + TB_LEVEL_LIMIT = {200,200,200,200,200})
  { lan: 1, reqLv: 200, gold: 100000000, prop: 50, resist: 5, skillCap: 1, titleId: 5001, items: [] },
  { lan: 2, reqLv: 200, gold: 100000000, prop: 50, resist: 1, skillCap: 1, titleId: 5002, items: [] },
  { lan: 3, reqLv: 200, gold: 100000000, prop: 50, resist: 1, skillCap: 1, titleId: 5003, items: [] },
  {
    lan: 4, reqLv: 200, gold: 100000000, prop: 50, resist: 2, skillCap: 1, titleId: 5004,
    items: [
      ["ace:ms:4905", 100, "Võ Lâm Lệnh"],
      ["ace:ms:4906", 50,  "Tống Kim Lệnh"],
      ["ace:ms:4907", 100, "Phong Hỏa Lệnh"],
      ["ace:ms:4908", 20,  "Hoàng Kim Lệnh"],
      ["ace:qk:2054", 20,  "Tuyệt Đỉnh Tri Thức"],
    ],
  },
  { lan: 5, reqLv: 200, gold: 100000000, prop: 50, resist: 1, skillCap: 1, titleId: 5005, items: [] },
];

// Trùng sinh: ghi lần, cộng thưởng vĩnh viễn, tẩy tiềm năng / kỹ năng, về cấp 1 (dùng chung cho lần 1–5 ở đây và lần 6–7 — may-chu/trung-sinh-p5.js,
// anh Khoai 11/12/2026 phần 5). cfg = { lan, prop, resist, skillCap, kyNang? (điểm kỹ năng vĩnh viễn — MAGICPOINT của translife.txt JX9) }
function apTs(h, cfg) {
  h.ace = h.ace || {};
    const oldLv = h.lvl || 1;
    // Ghi nhận Trùng Sinh & cộng thưởng vĩnh viễn theo translife.txt
    h.ace.trungSinh = cfg.lan;
    h.ace.tsProp = (h.ace.tsProp | 0) + cfg.prop;
    h.ace.tsMaxRes = (h.ace.tsMaxRes | 0) + cfg.resist;
    h.ace.tsSkillCap = (h.ace.tsSkillCap | 0) + cfg.skillCap;
    h.ace.tsLastAt = Date.now();
    h.ace.tsHistory = Array.isArray(h.ace.tsHistory) ? h.ace.tsHistory : [];
    h.ace.tsHistory.push({ lan: cfg.lan, lv: oldLv, at: h.ace.tsLastAt, prop: cfg.prop, resist: cfg.resist, skillCap: cfg.skillCap, ...(cfg.kyNang ? { kyNang: cfg.kyNang } : {}) });
    h.tiemNangThem = (h.tiemNangThem | 0) + cfg.prop;
    if (cfg.kyNang) h.kyNangThem = (h.kyNangThem | 0) + (cfg.kyNang | 0);

    // zhuansheng_clear_prop: tẩy toàn bộ điểm tiềm năng đã cộng về gốc, hoàn trả tổng điểm vĩnh viễn
    h.attr = { str: 0, dex: 0, vit: 0, eng: 0 };
    h.pts = h.tiemNangThem | 0;

    // zhuansheng_clear_skill: tẩy điểm kỹ năng tự cộng, giữ Khinh công (210) & chiêu luyện / sách (skMin)
    const min = h.skMin || {};
    const newSk = {};
    for (const [sid, slv] of Object.entries(h.skills || {})) {
      if (+sid === 210 || +sid === 400 || (DO.laLuyen && DO.laLuyen(sid))) {
        newSk[sid] = slv;
      } else if ((min[sid] | 0) > 0) {
        newSk[sid] = min[sid] | 0;
      }
    }
    h.skills = newSk;
    h.skPts = Math.max(h.mt | 0, h.kyNangThem | 0);

    // ST_LevelUp(nBaseLevel - n_level): đưa nhân vật về cấp 1, EXP = 0 chuẩn translife.lua
    h.lvl = 1;
    h.exp = 0;

  try { require("./p5.js").phat(h, "ts", { lan: cfg.lan }); } catch {}
  return { attr: h.attr, pts: h.pts, skills: h.skills, skPts: h.skPts, skMin: h.skMin || {} };
}
function cheTuyetDinh(h, b) {
  const chon = String((b && b.chon) || "");
  if (chon === "vongsang_ts") {
    const lan = (b && b.lan) | 0;
    const curTS = (h.ace && h.ace.trungSinh) | 0;
    if (lan < 1 || lan > TS_MAX) return { ok: 0, msg: "Vòng sáng Chuyển Sinh không hợp lệ (chỉ từ lần 1 đến lần 5)." };
    if (curTS < lan) return { ok: 0, msg: `Bạn chưa đạt Chuyển Sinh lần ${lan} để nhận vòng sáng này (hiện lần ${curTS}).` };
    const titleId = 5000 + lan;
    h.ace = h.ace || {};
    if ((h.ace.titleId | 0) === titleId) {
      return { ok: 0, msg: `Bạn đang sử dụng Vòng sáng Chuyển Sinh lần ${lan}, không thể nhận thêm lần nữa.` };
    }
    h.ace.titleId = titleId;
    return { ok: 1, msg: `Đã kích hoạt Vòng sáng Chuyển Sinh lần ${lan}!` };
  }
  if (chon === "trungsinh") {
    h.ace = h.ace || {};
    const curTS = h.ace.trungSinh | 0;
    if (curTS >= TS_MAX) {
      return { ok: 0, msg: (h.ace.trungSinh | 0) >= 7 ? "Ngươi đã hoàn thành Trùng Sinh 7, không thể trùng sinh thêm." : "Bắc Đẩu Trường Sinh Thuật - Tâm Pháp Thiên nhiều nhất chỉ có thể tu luyện 5 tầng, ngươi đã học đủ rồi. Trùng Sinh 6 – 7: chọn \"Trùng Sinh 6 – 7\" ở Tuyệt Đỉnh Vũ Đế." };
    }
    const cfg = TS_CONFIG[curTS];
    if ((h.lvl || 1) < cfg.reqLv) {
      return { ok: 0, msg: `Tại lần chuyển sinh thứ (${cfg.lan}), đẳng cấp chí ít cũng phải ${cfg.reqLv} (hiện cấp ${h.lvl || 1})!` };
    }
    // TB_TRANSLIFE_ERRORMSG[1]: bắt buộc cởi bỏ toàn bộ trang bị trên người
    const worn = Object.keys(h.equip || {}).filter((k) => h.equip[k] && h.equip[k].k);
    if (worn.length > 0) {
      return { ok: 0, msg: `Trùng Sinh cần phải cởi bỏ tất cả trang bị trên người (đang mặc ${worn.length} món).` };
    }
    // Kiểm tra ngân lượng (10.000 vạn cho TS1/2/3/5; 20.000 vạn cho TS4)
    if ((h.gold || 0) < cfg.gold) {
      return { ok: 0, msg: `Chuyển sinh lần ${cfg.lan} cần ${(cfg.gold / 10000).toLocaleString("vi-VN")} vạn lượng (hiện có ${Math.floor((h.gold || 0) / 10000).toLocaleString("vi-VN")} vạn).` };
    }
    // Kiểm tra vật phẩm riêng cho TS4 (TBITEMNEED_4)
    for (const [ik, qty, ten] of cfg.items) {
      const have = demVat(h, ik);
      if (have < qty) {
        return { ok: 0, msg: `Chuyển sinh lần ${cfg.lan} cần ${qty} ${ten} (đang có ${have}/${qty}).` };
      }
    }

    { const mk = require("./mon-khach").chanTs(h); if (mk) return { ok: 0, msg: mk }; } // phần 5: Môn Khách
    // Trừ chi phí
    h.gold = Math.max(0, (h.gold || 0) - cfg.gold);
    for (const [ik, qty] of cfg.items) truVat(h, ik, qty);

    apTs(h, cfg);
    // Tự kích hoạt Vòng sáng Chuyển Sinh tương ứng (5001..5005)
    h.ace.titleId = cfg.titleId;

    return {
      ok: 1,
      resetTs: { attr: h.attr, pts: h.pts, skills: h.skills, skPts: h.skPts, skMin: h.skMin || {} },
      msg: `Lĩnh hội <Bắc Đẩu Trường Sinh Thuật - Tâm Pháp Thiên>! Trùng Sinh lần ${cfg.lan}/${TS_MAX} thành công: về cấp 1, +${cfg.prop} Tiềm năng vĩnh viễn, +${cfg.resist}% Kháng tối đa (tổng +${h.ace.tsMaxRes}%), +${cfg.skillCap} giới hạn cấp kỹ năng (tổng +${h.ace.tsSkillCap})!`,
    };
  }
  const BANG = {
    matna:    { k: "ace:ge:1118", thach: 5, triThuc: 10 },
    phiphong: { k: "ace:ge:1113", thach: 5, triThuc: 10 },
    trangsuc: { k: "ace:ge:1112", thach: 5, triThuc: 10 },
    gioichi:  { k: "ace:ge:1142", thach: 5, triThuc: 10 },
  };
  const cfg = BANG[chon];
  if (!cfg) return { ok: 0, msg: "Mục chế tác Tuyệt Đỉnh không hợp lệ." };
  if (demVat(h, "ace:ms:4959") < cfg.thach) return { ok: 0, msg: `Cần ${cfg.thach} Tuyệt Đỉnh Thạch (đang có ${demVat(h, "ace:ms:4959")}).` };
  if (demVat(h, "ace:qk:2054") < cfg.triThuc) return { ok: 0, msg: `Cần ${cfg.triThuc} Tuyệt Đỉnh Tri Thức (đang có ${demVat(h, "ace:qk:2054")}).` };
  const r = phatItem(h, cfg.k, 1);
  if (!r.ok) return r;
  truVat(h, "ace:ms:4959", cfg.thach);
  truVat(h, "ace:qk:2054", cfg.triThuc);
  return { ok: 1, msg: `Tuyệt Đỉnh Vũ Đế: chế tác thành công ${r.x.n}!` };
}

// 8. Cẩm Tú Nương — Ngoại trang Vũ Khí / Nón / Áo / Phi Phong (20 Tiền Đồng/lần, hỗ trợ chọn đúng mã b.id khớp jxchar.json)
const WEAPON_LOOKS = Array.from({ length: 62 }, (_, i) => i + 1); // 49–50 (Côn Kim / Hỏa) có hình từ 13/12 (tools/xoyo-pipeline/vk_bosung2.py)
const HELM_LOOKS = [...Array.from({ length: 28 }, (_, i) => i + 1), 34, 36, 37];
const ARMOR_LOOKS = Array.from({ length: 54 }, (_, i) => i + 1);
const MANTLE_LOOKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
function camTuNuong(h, b) {
  const chon = String((b && b.chon) || "");
  h.looks = h.looks || {};
  h.ace = h.ace || {};
  if (chon === "restore") {
    if (h.equip && h.equip.Cloth) delete h.equip.Cloth.pp;
    delete h.ace.ngoaiTrang;
    h.looks = DO.NOI.kieuDang ? DO.NOI.kieuDang(h) : {};
    return { ok: 1, msg: "Cẩm Tú Nương: đã khôi phục ngoại hình trang bị ban đầu!" };
  }
  const gia = 20;
  if ((h.xu | 0) < gia) return { ok: 0, msg: `Cần ${gia} Tiền Đồng để thay đổi ngoại trang (đang có ${h.xu | 0}).` };
  h.ace.ngoaiTrang = h.ace.ngoaiTrang || {};
  const want = b && b.id != null ? (b.id | 0) : null;

  const pickNext = (list, cur) => {
    if (want != null) return list.includes(want) ? want : null;
    const idx = list.indexOf(cur);
    return list[(idx + 1) % list.length];
  };

  if (chon === "weapon") {
    const cur = (h.ace.ngoaiTrang.weapon || h.looks.weapon) | 0;
    const next = pickNext(WEAPON_LOOKS, cur);
    if (next == null) return { ok: 0, msg: "Mã ngoại hình Vũ Khí không hợp lệ." };
    h.ace.ngoaiTrang.weapon = next;
    h.looks.weapon = next;
    h.xu -= gia;
    return { ok: 1, msg: `Cẩm Tú Nương: đã đổi ngoại hình Vũ Khí #${next} (-${gia} Tiền Đồng)!` };
  }
  if (chon === "pp" || chon === "mantle") {
    const ao = h.equip && h.equip.Cloth;
    const cur = (h.ace.ngoaiTrang.mantle ?? (ao && ao.pp) ?? h.looks.mantle ?? 0) | 0;
    const next = pickNext(MANTLE_LOOKS, cur);
    if (next == null) return { ok: 0, msg: "Mã ngoại hình Phi Phong không hợp lệ." };
    if (ao) ao.pp = next;
    h.ace.ngoaiTrang.mantle = next;
    h.looks.mantle = next;
    h.xu -= gia;
    return { ok: 1, msg: next ? `Cẩm Tú Nương: đã đổi ngoại trang Phi Phong #${next} (-${gia} Tiền Đồng)!` : `Cẩm Tú Nương: đã ẩn Phi Phong (-${gia} Tiền Đồng)!` };
  }
  if (chon === "helm") {
    const cur = (h.ace.ngoaiTrang.helm || h.looks.helm) | 0;
    const next = pickNext(HELM_LOOKS, cur);
    if (next == null) return { ok: 0, msg: "Mã ngoại hình Nón không hợp lệ." };
    h.ace.ngoaiTrang.helm = next;
    h.looks.helm = next;
    h.xu -= gia;
    return { ok: 1, msg: `Cẩm Tú Nương: đã đổi ngoại hình Nón #${next} (-${gia} Tiền Đồng)!` };
  }
  if (chon === "armor") {
    const cur = (h.ace.ngoaiTrang.armor || h.looks.armor) | 0;
    const next = pickNext(ARMOR_LOOKS, cur);
    if (next == null) return { ok: 0, msg: "Mã ngoại hình Áo không hợp lệ." };
    h.ace.ngoaiTrang.armor = next;
    h.looks.armor = next;
    h.xu -= gia;
    return { ok: 1, msg: `Cẩm Tú Nương: đã đổi ngoại hình Áo #${next} (-${gia} Tiền Đồng)!` };
  }
  return { ok: 0, msg: "Lựa chọn ngoại trang không hợp lệ." };
}

// 9. Hoán Danh Tiên Tử — 1:1 doitennhanvat.lua (50 Tiền Đồng)
function doiTen(h, b) {
  const ten = String((b && b.ten) || "").trim().slice(0, 16);
  if (ten.length < 2) return { ok: 0, msg: "Tên nhân vật mới phải từ 2 đến 16 ký tự." };
  if ((h.xu | 0) < 50) return { ok: 0, msg: `Cần 50 Tiền Đồng để đổi tên (đang có ${h.xu | 0}).` };
  h.xu -= 50;
  const cu = h.name;
  h.name = ten;
  return { ok: 1, msg: `Hoán Danh Tiên Tử: đã đổi tên từ "${cu}" thành "${ten}" (-50 Tiền Đồng)!` };
}

// 10. Lãnh Ngạo Thần — Nhiệm vụ mỗi ngày (1:1 nhiemvumoingay.lua)
function dailyOf(h) {
  const ngay = N.ngayVN ? N.ngayVN(Date.now()) : new Date().toISOString().slice(0, 10);
  h.ace = h.ace || {};
  const d = h.ace.daily;
  if (!d || d.date !== ngay) {
    h.ace.daily = { date: ngay, tk: 0, phlt: 0, pld: 0, st: 0, btg: 0, sn: 0, claimed: 0 };
  }
  const stNow = h.satThu && h.satThu.ngay === ngay ? (h.satThu.dem | 0) : 0;
  if (stNow > (h.ace.daily.st | 0)) h.ace.daily.st = stNow;
  return h.ace.daily;
}
function ghiDaily(h, loai, val = 1) {
  if (!h) return;
  const d = dailyOf(h);
  if (loai === "tk") d.tk = (d.tk | 0) + (val | 0);
  else if (loai === "phlt") d.phlt = (d.phlt | 0) + (val | 0);
  else if (loai === "pld") d.pld = (d.pld | 0) + (val | 0);
  else if (loai === "st") d.st = (d.st | 0) + (val | 0);
  else if (loai === "btg") d.btg = (d.btg | 0) + (val | 0);
  else if (loai === "sn") d.sn = (d.sn | 0) + (val | 0);
}
function nhiemVuNgay(h, b) {
  const d = dailyOf(h);
  const okAll = (d.tk | 0) >= 3000 && (d.phlt | 0) >= 1 && (d.pld | 0) >= 1 && (d.st | 0) >= 20;
  if (b && b.chon === "nhan") {
    if (d.claimed) return { ok: 0, msg: "Bạn đã nhận phần thưởng trong ngày rồi!", daily: d };
    if (!okAll) return { ok: 0, msg: "Chưa đủ điều kiện nhận thưởng Nhiệm Vụ Mỗi Ngày!", daily: d };
    if (N.oTrong(h) < 4) return { ok: 0, msg: "Hành trang cần tối thiểu 4 ô trống để nhận thưởng Nhiệm Vụ Mỗi Ngày!", daily: d };
    d.claimed = 1;
    h.xu = (h.xu | 0) + 20;
    phatItem(h, "ace:qk:2045", 10);
    phatItem(h, "ace:ms:4907", 10);
    phatItem(h, "ace:ms:4905", 10);
    phatItem(h, N.BY.has("ace:ms:124") ? "ace:ms:124" : "ms:124", 20);
    h.diemTk = (h.diemTk | 0) + 10000;
    h.ace.diemTK = h.diemTk;
    return { ok: 1, daily: d, msg: "Nhận thưởng Nhiệm Vụ Mỗi Ngày thành công (+20 Tiền Đồng, 10 Kim Loại Hiếm, 10 PHL, 10 VLL, 20 Phúc Duyên Đại, +10.000 điểm Tống Kim)!" };
  }
  return { ok: 1, daily: d, canClaim: okAll && !d.claimed };
}

// 11. Ngư Lão Ông (canthulaonhan.lua): Bán Cần câu trúc (20 vạn) & Lưới đánh cá (5 Tiền Đồng)
// Câu cá — port 1:1 global/pgaming/cauca (ACEV5): Ngư Lão Ông (npc/canthulaonhan.lua) bán Cần câu trúc 20 vạn lượng / Lưới đánh cá 5 Tiền Đồng mỗi
// cái; cancau.lua: 6h00–23h00, có môn phái, còn Giun Đất, trống 6 ô, thanh "Đang câu cá..." 5 giây (progressconfig.txt 21) -> trừ 1 giun, 70% được
// Cá mập (6,1,4898); luoidanhca.lua: thanh "Đang bủa lưới..." 3 giây (22) -> 70% Tôm (6,1,4902), mỗi lưới dùng 5 lần (MAXCOUNT); giundat.lua: cấp ≥ 50,
// có môn phái, thanh "Đang đào giun..." 5 giây (20) -> 1 Giun Đất. Ăn cá (item.lua): do.js dung "aceCa".
// Bản đồ câu cá 1009 (Khu vực câu cá — tools/ace-pipeline/build-ace-map1009.mjs -> assets/data/cauca-1009.json): câu / bủa lưới phải ở 1009 và đứng
// gần 1 trong 240 điểm GccPos (GetNearstPos — bán kính banKinh ô bản đồ PC); Giun Đất là 52 NPC (gather_pos.txt), bắt xong NPC đó ẩn 10 giây (HideNpc).
// Khác PC: chưa có trạng thái chiến đấu / PK qua cổng (map/congN.lua). Cần câu có hạn 120 phút (it.het), lưới đếm lần dùng trên chồng (it.dl).
const CAU = { cancau: { k: "ace:ms:4896", giay: 5, tieuDe: "Đang câu cá...", ra: "ace:ms:4898" }, luoi: { k: "ace:ms:4895", giay: 3, tieuDe: "Đang bủa lưới...", ra: "ace:ms:4902" }, giun: { giay: 5, tieuDe: "Đang đào giun..." } };
let CC = null; // assets/data/cauca-1009.json — nạp khi cần (dựng bản đồ xong mới có)
const ccData = () => { if (CC) return CC; try { CC = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/data/cauca-1009.json"), "utf8")); } catch { CC = { gcc: [], giun: [], banKinh: 10 }; } return CC; };
const GIUN_AN = new Map(); // chỉ số NPC Giun Đất -> lúc bị bắt (ẩn 10 giây với mọi người như HideNpc)
const gioVN = () => { const d = new Date(Date.now() + 7 * 3600e3); return d.getUTCHours() * 100 + d.getUTCMinutes(); };
function cauCa(h, b) {
  const chon = String((b && b.chon) || "");
  h.ace = h.ace || {};
  if (chon === "cancau") {
    if ((h.gold || 0) < 200000) return { ok: 0, say: 1, msg: "Mua cần câu trúc cần phải có 200000 ngân lượng, hãy chuẩn bị kỹ rồi quay lại" };
    // canthulaonhan.lua: GiveAwardByList({6,1,4896}, nExpiredTime = 120) — cần câu có hạn 120 phút, không xếp chồng
    const x = N.BY.get("ace:ms:4896"), it = { u: ++h.uN, k: "ace:ms:4896", n: 1, het: Date.now() + 120 * 60000 };
    if (!x || !N.vaoTui(h, it)) { h.uN--; return { ok: 0, say: 1, msg: "Không đủ rương chứa đồ" }; }
    h.gold -= 200000;
    return { ok: 1, msg: "Đã mua 1 Cần Câu Trúc (-20 vạn lượng) — hạn dùng 120 phút." };
  }
  if (chon === "luoi") {
    const n = Math.max(0, Math.min(Math.floor((h.xu | 0) / 5), (b && b.n) | 0));
    if (n <= 0) return { ok: 0, say: 1, msg: "Trên người các hạ không có Tiền Đồng, chắc các hạ đang trêu chọc ta phải không?" };
    const r = phatItem(h, "ace:ms:4895", n);
    if (!r.ok) return { ok: 0, say: 1, msg: "Không đủ rương chứa đồ" };
    h.xu = (h.xu | 0) - n * 5;
    return { ok: 1, msg: `Đã mua ${n} Lưới Đánh Cá (-${n * 5} Tiền Đồng).` };
  }
  // bắt đầu (thanh tiến trình ở trình duyệt) — "bat" { loai: cancau | luoi | giun }; xong — "xong"
  if (chon === "bat" || chon === "xong") {
    const loai = String((b && b.loai) || ""), C = CAU[loai];
    if (!C) return { ok: 0, msg: "Thao tác câu cá không hợp lệ." };
    if (h.fac == null || h.fac < 0) return { ok: 0, say: 1, msg: loai === "giun" ? "Bạn chưa gia nhập <color=yellow> Môn Phái <color> không thể bắt giun" : "Bạn chưa gia nhập <color=yellow> Môn Phái <color> không thể câu cá" };
    const cc = ccData(), o1009 = h.zone == null || (h.zone | 0) === 1009, bx = Number(b && b.x), by = Number(b && b.y);
    if (loai === "giun") {
      const gi = (b && b.giun) | 0, g = cc.giun[gi];
      if (!o1009 || !g) return { ok: 0, msg: "Hãy đến Khu vực câu cá tìm Giun Đất." };
      if (Number.isFinite(bx) && Math.hypot(bx - g[0], by - g[1]) > 12) return { ok: 0, msg: "Đứng quá xa Giun Đất." };
      if ((h.lvl | 0) < 50) return { ok: 0, say: 1, msg: "<color=yellow>Đẳng cấp 50 trở lên <color> mới bắt giun." };
      if (N.oTrong(h) < 1) return { ok: 0, say: 1, msg: "Hãy Để Trống Tối Thiểu 1 Ô Rồi hãy bắt giun" };
    } else {
      const g = gioVN();
      if (g < 600 || g > 2300) return { ok: 0, say: 1, msg: "Thời gian này không tốt để câu cá, hãy quay lại sau <enter><color=yellow>6h00 - 23h00<color> hằng ngày" };
      if (!o1009) return { ok: 0, msg: "Khu vực này không thể câu cá." };
      const hetCan = (h.bag || []).filter((o) => o && o.k === C.k && o.het && +o.het <= Date.now());
      for (const o of hetCan) h.bag.splice(h.bag.indexOf(o), 1); // cần câu quá 120 phút: biến mất (như PC)
      if (demVat(h, C.k) < 1) return { ok: 0, msg: hetCan.length ? `${tenVat(C.k)} đã hết hạn sử dụng — mua cần mới ở Ngư Lão Ông.` : `Không có ${tenVat(C.k)} trong hành trang.` };
      if (loai === "cancau" && demVat(h, "ace:ms:4897") < 1) return { ok: 0, say: 1, msg: "Mồi câu đã hết, hãy đi đào giun đất để tiếp tục!" };
      if (N.oTrong(h) < 6) return { ok: 0, say: 1, msg: "Xin hãy sắp xếp lại hành trang! Nhớ để trống 6 ô trở lên nhé!" };
      const r = cc.banKinh || 10;
      if (!Number.isFinite(bx) || !cc.gcc.some(([x, y]) => Math.abs(x - bx) <= r && Math.abs(y - by) <= r)) return { ok: 0, say: 1, msg: "Bạn đứng cách khu vực câu cá quá xa, hãy đến những nơi chỉ định trên bản đồ để câu cá" };
    }
    const t = Date.now();
    if (chon === "bat") {
      if (loai === "giun" && t - (GIUN_AN.get((b && b.giun) | 0) || 0) < 10000) return { ok: 0, msg: "Giun Đất này vừa bị bắt, hãy tìm con khác." };
      h.ace.cauDang = { loai, luc: t, giun: (b && b.giun) | 0 };
      return { ok: 1, giay: C.giay, tieuDe: C.tieuDe };
    }
    const D = h.ace.cauDang;
    delete h.ace.cauDang;
    if (!D || D.loai !== loai || t - D.luc < C.giay * 1000 - 600 || (loai === "giun" && (D.giun !== ((b && b.giun) | 0) || t - (GIUN_AN.get(D.giun) || 0) < 10000))) return { ok: 0, msg: loai === "giun" ? "Thu thập đã bị gián đoạn." : loai === "luoi" ? "Bủa lưới gián đoạn" : "Câu cá gián đoạn" };
    if (loai === "giun") {
      const r = phatItem(h, "ace:ms:4897", 1);
      if (r.ok) GIUN_AN.set(D.giun, t);
      return r.ok ? { ok: 1, msg: "Bắt được 1 Giun Đất.", an: D.giun, cd: 10 } : r;
    }
    if (loai === "cancau") truVat(h, "ace:ms:4897", 1);
    let tin = "";
    if (loai === "luoi") { // mỗi lưới dùng 5 lần (luoidanhca.lua DemSoLan / MAXCOUNT): đếm trên chính chồng lưới (it.dl), đủ 5 lần thì mất 1 lưới
      const L = (h.bag || []).filter((o) => o && o.k === C.k), it = L.sort((a, b) => (b.dl | 0) - (a.dl | 0))[0];
      if (h.ace.luoiDung != null) { if (it && !it.dl && h.ace.luoiDung > 0) it.dl = h.ace.luoiDung | 0; delete h.ace.luoiDung; } // số đếm cũ (chung) -> sang lưới
      it.dl = (it.dl | 0) + 1;
      if (it.dl >= 5) { delete it.dl; it.n = (it.n | 0 || 1) - 1; if (it.n <= 0) h.bag.splice(h.bag.indexOf(it), 1); tin = " (Lưới Đánh Cá đã hỏng)"; }
      else tin = ` (Lưới Đánh Cá còn sử dụng ${5 - it.dl} lần)`;
    }
    if (Math.random() * 100 < 70) {
      const r = phatItem(h, C.ra, 1);
      if (!r.ok) return r;
      return { ok: 1, msg: `Đây rồi, đây rồi! Được 1 ${tenVat(C.ra)}.${tin}`, ca: 1 };
    }
    return { ok: 1, msg: `Thật đáng tiếc, không có con cá nào!${tin}` };
  }
  return { ok: 0, msg: "Lựa chọn không hợp lệ." };
}

// 11b. Thanh Thủy Tiểu Tiên (hoandoidoxanh.lua): Hoán đổi Vũ Khí Xanh & Chế tạo Trang Bị Xanh
const TT_STONES = {
  "ace:ms:4948": { n: "Thạch Chuyển Hoá (Kiếm)", t: 0, p: 0 },
  "ace:ms:4949": { n: "Thạch Chuyển Hoá (Đao)", t: 0, p: 1 },
  "ace:ms:4950": { n: "Thạch Chuyển Hoá (Bổng)", t: 0, p: 2 },
  "ace:ms:4951": { n: "Thạch Chuyển Hoá (Kích)", t: 0, p: 3 },
  "ace:ms:4952": { n: "Thạch Chuyển Hoá (Chùy)", t: 0, p: 4 },
  "ace:ms:4953": { n: "Thạch Chuyển Hoá (Song Đao)", t: 0, p: 5 },
  "ace:ms:4954": { n: "Thạch Chuyển Hoá (Phi Tiêu)", t: 1, p: 0 },
  "ace:ms:4955": { n: "Thạch Chuyển Hoá (Phi Đao)", t: 1, p: 1 },
  "ace:ms:4956": { n: "Thạch Chuyển Hoá (Tụ Tiễn)", t: 1, p: 2 },
  "ace:ms:4957": { n: "Thạch Chuyển Hoá (Triền Thủ)", t: 0, p: 6 },
};
function thanhThuy(h, b) {
  h.ace = h.ace || {};
  h.bag = h.bag || [];
  h.uN = h.uN | 0;
  const buoc = String((b && b.buoc) || "");
  if (buoc === "nop_trithuc") {
    const have = demVat(h, "ace:qk:2054");
    if (have <= 0) return { ok: 0, msg: "Ngươi không có Tuyệt Đỉnh Tri Thức trong hành trang!" };
    const sl = b.sl === "all" ? have : Math.max(1, Math.min(have, (b.sl | 0) || 1));
    if (!truVat(h, "ace:qk:2054", sl)) return { ok: 0, msg: "Không đủ Tuyệt Đỉnh Tri Thức." };
    h.ace.cheTaoXanh = (h.ace.cheTaoXanh | 0) + sl;
    return { ok: 1, msg: `Đã đổi thành công ${sl} Tuyệt Đỉnh Tri Thức lấy ${sl} lần chế tạo (hiện có ${h.ace.cheTaoXanh} lần).` };
  }
  if (buoc === "hoandoi") { // hoandoidoxanh.lua ITEMBLUE_DoChangeForm: khung Giao vật phẩm — đúng 1 Thạch Chuyển Hoá + đúng 1 vũ khí xanh
    const us = Array.isArray(b && b.u) ? b.u.map((x) => x | 0) : [(b && b.wepU) | 0, -1];
    const L = us.map((u) => (h.bag || []).find((it) => it && (it.u | 0) === u)).filter(Boolean);
    if (Array.isArray(b && b.u) && L.length > 2) return { ok: 0, say: 1, msg: "Chỉ cần bỏ vào 1 viên thạch chuyển hoá và vũ khí xanh cần chuyển." };
    const da = Array.isArray(b && b.u) ? L.filter((it) => TT_STONES[it.k]) : (TT_STONES[b && b.stoneK] && demVat(h, b.stoneK) > 0 ? [{ k: b.stoneK }] : []);
    const laVk = (it) => { const x = N.BY.get(it.k); return x && (x.t === 0 || x.t === 1) && !x.hk && !x.bk && (!x.gr || x.gr === "xanh") && !TT_STONES[it.k]; };
    const vk = L.filter(laVk);
    if (da.length !== 1) return { ok: 0, say: 1, msg: "Ngươi cần bỏ vào đúng 1 viên thạch chuyển hoá." };
    if (vk.length !== 1) return { ok: 0, say: 1, msg: "Ngươi cần bỏ vào đúng 1 vũ khí xanh cần chuyển đổi." };
    if (N.oTrong(h) < 1) return { ok: 0, say: 1, msg: "Hành trang không có đủ khoảng trống 2 x 4 " };
    const st = TT_STONES[da[0].k], cur = vk[0], curDef = N.BY.get(cur.k), cl = N.capDo ? N.capDo(cur.k) : curDef.lv || 1;
    // AddItemEx(..., loại đích, nLevel, nSeries, ...): cùng cấp đồ, giữ ngũ hành + toàn bộ dòng
    let best = null, bestDiff = 999;
    for (const def of N.BY.values()) {
      if (def.t !== st.t || def.p !== st.p || def.hk || def.bk || def.ace || (def.gr && def.gr !== "xanh" && def.gr !== curDef.gr)) continue;
      const diff = Math.abs((N.capDo ? N.capDo(def.k) : def.lv || 1) - cl);
      if (diff < bestDiff) { bestDiff = diff; best = def; }
    }
    if (!best) return { ok: 0, msg: "Không tìm thấy vũ khí xanh đích tương ứng." };
    if (!truVat(h, da[0].k, 1)) return { ok: 0, msg: `Không đủ ${st.n}.` };
    const oldName = curDef.n;
    cur.k = best.k;
    return { ok: 1, say: 1, msg: `${h.name} đã chuyển đổi thành công vũ khí: <color=cyan>${oldName}<color> sang vũ khí: <color=yellow>${best.n}<color>` };
  }
  if (buoc === "chetao") {
    const cnt = h.ace.cheTaoXanh | 0;
    if (cnt <= 0) return { ok: 0, msg: "Hiện tại số lần chế tạo của ngươi là: 0. Hãy đổi Tuyệt Đỉnh Tri Thức trước." };
    const k = String((b && b.k) || "");
    const x = N.BY.get(k);
    const BLOCK_GR = new Set(["hk", "hkmp", "bachkim", "tuyetdinh", "an", "phiphong", "trangsuc", "matna", "ngua", "vp"]);
    if (!x || x.hk || x.bk || x.ktc || x.thuoc || x.phu || (x.gr && BLOCK_GR.has(x.gr))) return { ok: 0, msg: "Trang bị xanh không tồn tại." };
    const s = Math.max(0, Math.min(4, (b && b.s != null) ? (b.s | 0) : Math.floor(Math.random() * 5)));
    const d = N.gieoDong ? N.gieoDong(x.t, 10, s, 6, 250) : [];
    const it = { u: ++h.uN, k: x.k, s, d, m: 10 };
    if (!N.vaoTui(h, it)) return { ok: 0, msg: "Hành trang không đủ chỗ trống!" };
    h.ace.cheTaoXanh = cnt - 1;
    const HE = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];
    return { ok: 1, msg: `Chế tạo thành công ${x.n} (cấp 10 · hệ ${HE[s]} · 6 dòng VIP). Còn ${h.ace.cheTaoXanh} lần chế tạo.` };
  }
  return { ok: 0, msg: "Không rõ thao tác tại Thanh Thủy Tiểu Tiên." };
}

// 12. Tuyệt Đỉnh Vũ Đế — Thách đấu Boss Tuyệt Đỉnh Vũ Đế (1875) + Nâng cấp Tuyệt Đỉnh Vũ Khí (tuyetdinhvukhi.lua)
function bossTdvd(h) {
  const md = demVat(h, "ace:ms:196"), lb = demVat(h, "ace:ms:4958"), tt = demVat(h, "ace:qk:2054");
  if (md < 400) return { ok: 0, msg: `Cần 400 Mật Đồ Thần Bí để thách đấu Tuyệt Đỉnh Vũ Đế (đang có ${md}).` };
  if (lb < 60) return { ok: 0, msg: `Cần 60 Lệnh Bài Thần Bí (đang có ${lb}).` };
  if (tt < 10) return { ok: 0, msg: `Cần 10 Tuyệt Đỉnh Tri Thức (đang có ${tt}).` };
  const BTG = require("./boss-tg");
  try {
    const res = BTG.goi({ custom: { tpl: 1875, ten: "Tuyệt Đỉnh Vũ Đế", he: 0 } });
    truVat(h, "ace:ms:196", 400);
    truVat(h, "ace:ms:4958", 60);
    truVat(h, "ace:qk:2054", 10);
    const ds = (res && res.ds) || [], b = ds[ds.length - 1];
    const noi = b ? `${DO.tenBai(b.bai)} (${b.X}/${b.Y})` : "ngoài thành";
    return { ok: 1, msg: `Tuyệt Đỉnh Vũ Đế đã xuất hiện tại ${noi}!` };
  } catch (e) {
    return { ok: 0, msg: e.message || "Không thể triệu hồi Boss Tuyệt Đỉnh Vũ Đế." };
  }
}

function tdvdVuKhi(h, b) {
  const k = String((b && b.k) || "");
  if (!/^ace:ge:(111[9]|11[23]\d|114[01])$/.test(k)) return { ok: 0, msg: "Món Tuyệt Đỉnh Vũ Khí không hợp lệ." };
  if (demVat(h, "ace:qk:2045") < 500) return { ok: 0, msg: `Cần 500 Kim Loại Hiếm (đang có ${demVat(h, "ace:qk:2045")}).` };
  if (demVat(h, "ace:qk:2054") < 50) return { ok: 0, msg: `Cần 50 Tuyệt Đỉnh Tri Thức (đang có ${demVat(h, "ace:qk:2054")}).` };
  if (demVat(h, "ace:ms:4959") < 50) return { ok: 0, msg: `Cần 50 Tuyệt Đỉnh Thạch (đang có ${demVat(h, "ace:ms:4959")}).` };
  if ((h.gold || 0) < 100000000) return { ok: 0, msg: "Cần 10.000 vạn lượng." };
  const r = phatItem(h, k, 1);
  if (!r.ok) return r;
  truVat(h, "ace:qk:2045", 500);
  truVat(h, "ace:qk:2054", 50);
  truVat(h, "ace:ms:4959", 50);
  h.gold -= 100000000;
  return { ok: 1, msg: `Chế tác thành công ${r.x.n}!` };
}

// 13. Chưởng Môn 10 phái — Nâng cấp Ấn Tuyệt Đỉnh (nangcapantuyetdinh.lua) & Rương HKMP Tuyệt Đỉnh
function chmNangCap(h, b) {
  const loai = String((b && b.loai) || "");
  const fid = h.fac != null ? (h.fac | 0) : -1;
  if (fid < 0 || fid > 9) return { ok: 0, msg: "Đại hiệp chưa gia nhập môn phái!" };
  if (loai === "an") {
    const k = `ace:ge:${1099 + fid}`;
    if (demVat(h, "ace:qk:2045") < 500) return { ok: 0, msg: `Cần 500 Kim Loại Hiếm (đang có ${demVat(h, "ace:qk:2045")}).` };
    if (demVat(h, "ace:qk:2054") < 50) return { ok: 0, msg: `Cần 50 Tuyệt Đỉnh Tri Thức (đang có ${demVat(h, "ace:qk:2054")}).` };
    if (demVat(h, "ace:ms:4959") < 50) return { ok: 0, msg: `Cần 50 Tuyệt Đỉnh Thạch (đang có ${demVat(h, "ace:ms:4959")}).` };
    if ((h.gold || 0) < 100000000) return { ok: 0, msg: "Cần 10.000 vạn lượng." };
    const r = phatItem(h, k, 1);
    if (!r.ok) return r;
    truVat(h, "ace:qk:2045", 500); truVat(h, "ace:qk:2054", 50); truVat(h, "ace:ms:4959", 50); h.gold -= 100000000;
    return { ok: 1, msg: `Chưởng Môn: nâng cấp thành công ${r.x.n}!` };
  }
  if (loai === "hkmp") {
    const RUONG_BY_FAC = { 0: "ace:ms:4884", 1: "ace:ms:4879", 2: "ace:ms:4885", 3: "ace:ms:4880", 4: "ace:ms:4886", 5: "ace:ms:4881", 6: "ace:ms:4888", 7: "ace:ms:4883", 8: "ace:ms:4887", 9: "ace:ms:4882" };
    if (demVat(h, "ace:qk:2054") < 50) return { ok: 0, msg: `Cần 50 Tuyệt Đỉnh Tri Thức (đang có ${demVat(h, "ace:qk:2054")}).` };
    if (demVat(h, "ace:ms:4908") < 20) return { ok: 0, msg: `Cần 20 Hoàng Kim Lệnh (đang có ${demVat(h, "ace:ms:4908")}).` };
    if ((h.gold || 0) < 20000000) return { ok: 0, msg: "Cần 2.000 vạn lượng." };
    const r = phatItem(h, RUONG_BY_FAC[fid], 1);
    if (!r.ok) return r;
    truVat(h, "ace:qk:2054", 50); truVat(h, "ace:ms:4908", 20); h.gold -= 20000000;
    return { ok: 1, msg: `Chưởng Môn: nhận thành công ${r.x.n}!` };
  }
  return { ok: 0, msg: "Mục nâng cấp Chưởng Môn không hợp lệ." };
}

// 14. Lãnh Ngạo Thần — Thử nghiệm máy chủ (thunghiemmaychu.lua, chỉ GM/Admin)
function lanhNgaoThanTest(h, b, tk) {
  if (!tk || !tk.admin) return { ok: 0, msg: "Chỉ tài khoản Thử nghiệm (GM) mới sử dụng được tính năng này." };
  const chon = String((b && b.chon) || "");
  h.ace = h.ace || {}; h.pd = h.pd || { bat: 1, diem: 0, giay: 0, tich: 0 }; h.pd.bat = 1;
  if (chon === "gold") { h.gold = (h.gold || 0) + 100000000; return { ok: 1, msg: "Thử nghiệm: +10.000 vạn lượng!" }; }
  if (chon === "xu")   { h.xu = (h.xu | 0) + 1000; return { ok: 1, msg: "Thử nghiệm: +1.000 Tiền Đồng!" }; }
  if (chon === "pd")   { h.pd.diem = (h.pd.diem | 0) + 1000; return { ok: 1, msg: "Thử nghiệm: +1.000 điểm Phúc Duyên!" }; }
  if (chon === "tk")   { h.diemTk = (h.diemTk | 0) + 100000; h.ace.diemTK = h.diemTk; return { ok: 1, msg: "Thử nghiệm: +100.000 điểm Tống Kim!" }; }
  if (chon === "vd")   { h.ace.vinhDu = (h.ace.vinhDu | 0) + 1000; return { ok: 1, msg: "Thử nghiệm: +1.000 điểm Vinh Dự!" }; }
  const MAT = { klh: "ace:qk:2045", vll: "ace:ms:4905", tkl: "ace:ms:4906", phl: "ace:ms:4907", hkl: "ace:ms:4908", tdtt: "ace:qk:2054", tdt: "ace:ms:4959" };
  if (MAT[chon]) {
    const r = phatItem(h, MAT[chon], 100);
    if (!r.ok) return r;
    return { ok: 1, msg: `Thử nghiệm: nhận 100 × ${r.x.n}!` };
  }
  return { ok: 0, msg: "Mục thử nghiệm không hợp lệ." };
}

// 15. Tiền Trang (tientrang.lua): Đổi Tiền Vạn <-> Tiền Đồng (đồng bộ tỷ giá & hạn mức với Tiền Trang chính do.js) + Đổi Thần Bí Đồ Chí
function tienTrang(h, b, tk) {
  const chon = String((b && b.chon) || "");
  const DO = require("./do.js");
  const T = (DO.LUAT && DO.LUAT.tienTrang) || {};
  const giaMua = Math.max(1, +T.luongMotXu || 500000);
  const giaBan = Math.max(1, +T.luongBanXu || 250000);
  const hanBan = Math.max(0, T.banXuNgay != null ? (T.banXuNgay | 0) : 10);
  const V2X = { v1: 1, v10: 10, v100: 100 };
  const X2V = { x1: 1, x5: 5, x10: 10, x100: 100 };
  if (V2X[chon]) {
    const xu = V2X[chon], gold = xu * giaMua;
    if ((h.gold || 0) < gold) return { ok: 0, msg: `Hãy xem lại hành trang không đủ ngân lượng (cần ${(gold / 10000).toLocaleString("vi-VN")} vạn).` };
    h.gold -= gold;
    h.xu = (h.xu | 0) + xu;
    return { ok: 1, msg: `Giao dịch thành công nhận ${xu} Tiền Đồng (-${(gold / 10000).toLocaleString("vi-VN")} vạn)!` };
  }
  if (X2V[chon]) {
    const xu = X2V[chon], gold = xu * giaBan;
    const hom = (DO.NOI && DO.NOI.ngayVN) ? DO.NOI.ngayVN(Date.now()) : new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const store = tk && typeof tk === "object" ? tk : (h.ace = h.ace || {});
    const rec = store.banXu && store.banXu.ngay === hom ? store.banXu : { ngay: hom, n: 0 };
    const con = Math.max(0, hanBan - (rec.n | 0));
    if (xu > con) return { ok: 0, msg: `Đã vượt hạn mức đổi Tiền Đồng ra ngân lượng hôm nay (còn ${con}/${hanBan} Tiền Đồng).` };
    if ((h.xu | 0) < xu) return { ok: 0, msg: `Hãy xem lại hành trang không đủ ${xu} Tiền Đồng.` };
    h.xu = (h.xu | 0) - xu;
    h.gold = (h.gold || 0) + gold;
    rec.n = (rec.n | 0) + xu;
    store.banXu = rec;
    return { ok: 1, msg: `Giao dịch thành công nhận ${(gold / 10000).toLocaleString("vi-VN")} vạn lượng (-${xu} Tiền Đồng, hôm nay còn ${hanBan - rec.n}/${hanBan})!` };
  }
  if (chon === "tbdc") {
    const have = demVat(h, "ace:ms:196");
    if (have <= 1000) return { ok: 0, msg: `Số Thần Bí Đồ Chí (Mật Đồ Thần Bí) của bạn phải lớn hơn 1.000 mới có thể quy đổi (hiện có ${have}).` };
    const excess = have - 1000;
    truVat(h, "ace:ms:196", excess);
    h.gold = (h.gold || 0) + excess * 1000;
    return { ok: 1, msg: `Đã quy đổi ${excess} Thần Bí Đồ Chí dư nhận ${(excess * 1000).toLocaleString("vi-VN")} lượng (còn lại 1.000)!` };
  }
  return { ok: 0, msg: "Lựa chọn Tiền Trang không hợp lệ." };
}

// 16. Thiên Cơ Lão Nhân (thiencolaonhan.lua): Triệu hồi Boss Tiểu HK (200 Mật Đồ) / Đại HK (40 Lệnh Bài TB)
function trieuHoiBoss(h, b) {
  const chon = String((b && b.chon) || "");
  const BTG = require("./boss-tg");
  if (chon === "tieu") {
    const co = demVat(h, "ace:ms:196");
    if (co < 200) return { ok: 0, msg: `Mang đến 200 Mật Đồ Thần Bí ta mới có thể giúp ngươi tìm vị trí Boss Tiểu Hoàng Kim (đang có ${co}).` };
    try {
      const res = BTG.goi({ cap: "tieu" });
      truVat(h, "ace:ms:196", 200);
      const ds = (res && res.ds) || [], bs = ds[ds.length - 1];
      const noi = bs ? `${DO.tenBai(bs.bai)} (${bs.X}/${bs.Y})` : "bản đồ ngoài thành";
      return { ok: 1, msg: `Tốt lắm! Boss Tiểu Hoàng Kim đã hiện thân tại ${noi}!` };
    } catch (e) {
      return { ok: 0, msg: e.message || "Không thể triệu hồi Boss Tiểu Hoàng Kim." };
    }
  }
  if (chon === "dai") {
    const co = demVat(h, "ace:ms:4958");
    if (co < 40) return { ok: 0, msg: `Mang đến 40 Lệnh Bài Thần Bí ta mới có thể giúp ngươi triệu hồi Boss Đại Hoàng Kim (đang có ${co}).` };
    try {
      const res = BTG.goi({ cap: "dai" });
      truVat(h, "ace:ms:4958", 40);
      const ds = (res && res.ds) || [], bs = ds[ds.length - 1];
      const noi = bs ? `${DO.tenBai(bs.bai)} (${bs.X}/${bs.Y})` : "bản đồ ngoài thành";
      return { ok: 1, msg: `Ta đã triệu hồi Boss Đại Hoàng Kim tại ${noi}! Hãy mau đi tiêu diệt!` };
    } catch (e) {
      return { ok: 0, msg: e.message || "Không thể triệu hồi Boss Đại Hoàng Kim." };
    }
  }
  return { ok: 0, msg: "Lựa chọn triệu hồi không hợp lệ." };
}

// 17. Lễ Quan (lequan.lua): Nhận lại Cẩm Nang Đồng Hành
function leQuan(h, b) {
  const chon = String((b && b.chon) || "");
  if (chon === "camnang") {
    if (demVat(h, "ace:ms:4903") >= 1) return { ok: 0, msg: "Trong hành trang đã có Cẩm Nang Đồng Hành rồi." };
    const r = phatItem(h, "ace:ms:4903", 1);
    if (!r.ok) return r;
    return { ok: 1, msg: "Lễ Quan: đã nhận lại Cẩm Nang Đồng Hành!" };
  }
  return { ok: 0, msg: "Mục Lễ Quan không hợp lệ." };
}

// 18. Trấn Vũ Tướng (nangcapphiphong.lua): Nâng cấp Phi Phong cấp 2..10 (1079..1087)
function nangCapPhiPhong(h, b) {
  const lv = (b && b.lv | 0);
  const PATH = {
    2:  { to: "ace:ge:1079", from: ["ace:ge:1078", "ace:mt:1"], mvg: 20,  klh: 200,  gold: 20000000 },
    3:  { to: "ace:ge:1080", from: ["ace:ge:1079"],              mvg: 30,  klh: 300,  gold: 30000000 },
    4:  { to: "ace:ge:1081", from: ["ace:ge:1080"],              mvg: 40,  klh: 400,  gold: 40000000 },
    5:  { to: "ace:ge:1082", from: ["ace:ge:1081"],              mvg: 50,  klh: 500,  gold: 50000000 },
    6:  { to: "ace:ge:1083", from: ["ace:ge:1082"],              mvg: 60,  klh: 600,  gold: 60000000 },
    7:  { to: "ace:ge:1084", from: ["ace:ge:1083"],              mvg: 70,  klh: 700,  gold: 70000000 },
    8:  { to: "ace:ge:1085", from: ["ace:ge:1084"],              mvg: 80,  klh: 800,  gold: 80000000 },
    9:  { to: "ace:ge:1086", from: ["ace:ge:1085"],              mvg: 90,  klh: 900,  gold: 90000000 },
    10: { to: "ace:ge:1087", from: ["ace:ge:1086"],              mvg: 100, klh: 1000, gold: 100000000 },
  };
  const cfg = PATH[lv];
  if (!cfg) return { ok: 0, msg: "Cấp Phi Phong không hợp lệ." };
  const fromKey = cfg.from.find((k) => demVat(h, k) >= 1);
  if (!fromKey) return { ok: 0, msg: `Cần mang theo ${tenVat(cfg.from[0])} (cấp ${lv - 1}) trong hành trang!` };
  if (demVat(h, "ace:qk:2058") < cfg.mvg) return { ok: 0, msg: `Cần ${cfg.mvg} Mảnh Vải Gấm (đang có ${demVat(h, "ace:qk:2058")}).` };
  if (demVat(h, "ace:qk:2045") < cfg.klh) return { ok: 0, msg: `Cần ${cfg.klh} Kim Loại Hiếm (đang có ${demVat(h, "ace:qk:2045")}).` };
  if ((h.gold || 0) < cfg.gold) return { ok: 0, msg: `Cần ${(cfg.gold / 10000).toLocaleString("vi-VN")} vạn lượng.` };
  const r = phatItem(h, cfg.to, 1);
  if (!r.ok) return r;
  truVat(h, fromKey, 1);
  truVat(h, "ace:qk:2058", cfg.mvg);
  truVat(h, "ace:qk:2045", cfg.klh);
  h.gold -= cfg.gold;
  return { ok: 1, msg: `Trấn Vũ Tướng: nâng cấp thành công ${r.x.n}!` };
}

// 19. Ngũ Nguyên Sư (nangcapan.lua + hoandoian.lua + hoandoiantuyetdinh.lua)
function nguNguyenSu(h, b) {
  const mode = String((b && b.mode) || "");
  if (mode === "nangcap") {
    const sect = (b && b.sect | 0); // 1..10
    const tier = (b && b.tier | 0); // 1, 5, 10
    if (sect < 1 || sect > 10) return { ok: 0, msg: "Môn phái Ấn không hợp lệ." };
    const CFG = {
      1:  { from: "ace:sg:1",                  to: `ace:sg:${sect * 10 + 1}`,  klh: 100, akt: 10, gold: 10000000 },
      5:  { from: `ace:sg:${sect * 10 + 1}`,   to: `ace:sg:${sect * 10 + 5}`,  klh: 200, akt: 20, gold: 20000000 },
      10: { from: `ace:sg:${sect * 10 + 5}`,   to: `ace:sg:${sect * 10 + 10}`, klh: 300, akt: 30, gold: 30000000 },
    }[tier];
    if (!CFG) return { ok: 0, msg: "Cấp Ấn không hợp lệ." };
    if (demVat(h, CFG.from) < 1) return { ok: 0, msg: `Cần mang theo ${tenVat(CFG.from)} trong hành trang!` };
    if (demVat(h, "ace:qk:2045") < CFG.klh) return { ok: 0, msg: `Cần ${CFG.klh} Kim Loại Hiếm (đang có ${demVat(h, "ace:qk:2045")}).` };
    if (demVat(h, "ace:qk:2056") < CFG.akt) return { ok: 0, msg: `Cần ${CFG.akt} Ấn Kinh Thư (đang có ${demVat(h, "ace:qk:2056")}).` };
    if ((h.gold || 0) < CFG.gold) return { ok: 0, msg: `Cần ${CFG.gold / 10000} vạn lượng.` };
    const r = phatItem(h, CFG.to, 1);
    if (!r.ok) return r;
    truVat(h, CFG.from, 1);
    truVat(h, "ace:qk:2045", CFG.klh);
    truVat(h, "ace:qk:2056", CFG.akt);
    h.gold -= CFG.gold;
    return { ok: 1, msg: `Ngũ Nguyên Sư: nâng cấp thành công ${r.x.n}!` };
  }
  if (mode === "hoandoi_hk" || mode === "hoandoi_td") {
    const base = mode === "hoandoi_hk" ? 1088 : 1099;
    const targetFac = (b && b.fac | 0);
    if (targetFac < 0 || targetFac > 9) return { ok: 0, msg: "Môn phái muốn đổi không hợp lệ." };
    const toKey = `ace:ge:${base + targetFac}`;
    const pool = Array.from({ length: 10 }, (_, i) => `ace:ge:${base + i}`);
    const srcKey = pool.find((k) => demVat(h, k) >= 1 && k !== toKey) || pool.find((k) => demVat(h, k) >= 1);
    if (!srcKey) return { ok: 0, msg: `Cần mang theo 1 ${mode === "hoandoi_hk" ? "Ấn Hoàng Kim" : "Ấn Tuyệt Đỉnh"} trong hành trang để hoán đổi!` };
    if ((h.gold || 0) < 50000000) return { ok: 0, msg: "Không đủ 5.000 vạn lượng." };
    if ((h.xu | 0) < 500) return { ok: 0, msg: `Không đủ 500 Tiền Đồng (đang có ${h.xu | 0}).` };
    const r = phatItem(h, toKey, 1);
    if (!r.ok) return r;
    truVat(h, srcKey, 1);
    h.xu = (h.xu | 0) - 500;
    h.gold -= 50000000;
    return { ok: 1, msg: `Ngũ Nguyên Sư: hoán đổi thành công ${r.x.n} (-500 Tiền Đồng, -5.000 vạn)!` };
  }
  return { ok: 0, msg: "Lựa chọn Ngũ Nguyên Sư không hợp lệ." };
}

// 20. Điêu Long Sư (nangcaptrangsuc.lua): Nâng cấp Trang Sức Sơ / Trung / Cao (ace:sp:2, 6, 10)
function dieuLongSu(h, b) {
  const tier = (b && b.tier | 0);
  const CFG = {
    1: { from: "ace:sp:1", to: "ace:sp:2",  klh: 10,  tskt: 10,  gold: 1000000 },
    2: { from: "ace:sp:2", to: "ace:sp:6",  klh: 50,  tskt: 50,  gold: 5000000 },
    3: { from: "ace:sp:6", to: "ace:sp:10", klh: 100, tskt: 100, gold: 10000000 },
  }[tier];
  if (!CFG) return { ok: 0, msg: "Cấp Trang Sức không hợp lệ." };
  if (demVat(h, CFG.from) < 1) return { ok: 0, msg: `Cần mang theo ${tenVat(CFG.from)} trong hành trang!` };
  if (demVat(h, "ace:qk:2045") < CFG.klh) return { ok: 0, msg: `Cần ${CFG.klh} Kim Loại Hiếm (đang có ${demVat(h, "ace:qk:2045")}).` };
  if (demVat(h, "ace:qk:2057") < CFG.tskt) return { ok: 0, msg: `Cần ${CFG.tskt} Trang Sức Kinh Thư (đang có ${demVat(h, "ace:qk:2057")}).` };
  if ((h.gold || 0) < CFG.gold) return { ok: 0, msg: `Cần ${CFG.gold / 10000} vạn lượng.` };
  const r = phatItem(h, CFG.to, 1);
  if (!r.ok) return r;
  truVat(h, CFG.from, 1);
  truVat(h, "ace:qk:2045", CFG.klh);
  truVat(h, "ace:qk:2057", CFG.tskt);
  h.gold -= CFG.gold;
  return { ok: 1, msg: `Điêu Long Sư: nâng cấp thành công ${r.x.n}!` };
}

function lam(h, b, tk) {
  const viec = String((b && b.viec) || "");
  if (VIEC_CU.has(viec) || (viec === "tuyetdinh" && !["trungsinh", "vongsang_ts"].includes(String(b && b.chon))) || (viec === "chanvuton" && String(b && b.chon) === "hkmp_lbb"))
    return { ok: 0, msg: "Chức năng này đã đổi sang công thức chuẩn PC — hãy tải lại trang (F5) rồi nói chuyện lại với NPC." };
  if (viec === "mua") return muaShop(h, b, tk);
  if (viec === "vutuyetthan") return doiVuTuyetThan(h, b);
  if (viec === "phonghoalenh") return doiPhongHoaLenh(h, b);
  if (viec === "chanvuton") return chanVuTon(h, b);
  if (viec === "nc_ds") return { ok: 1, nc: NC.danhSach() };
  if (viec === "nc") return NC.lam(h, b);
  if (viec === "nangcap") return nangCap(h, b);
  if (viec === "tuyetdinh") return cheTuyetDinh(h, b);
  if (viec === "tdvd_vukhi") return tdvdVuKhi(h, b);
  if (viec === "boss_tdvd") return bossTdvd(h);
  if (viec === "chm_nangcap") return chmNangCap(h, b);
  if (viec === "lanhngaothan_test") {
    if (!(tk && tk.admin)) return { ok: 0, msg: "Chỉ tài khoản quản trị mới được dùng tính năng thử nghiệm." };
    return lanhNgaoThanTest(h, b, tk);
  }
  if (viec === "camtunuong") return camTuNuong(h, b);
  if (viec === "doiten") return doiTen(h, b);
  if (viec === "nhiemvungay") return nhiemVuNgay(h, b);
  if (viec === "cauca") return cauCa(h, b);
  if (viec === "thanhthuy") return thanhThuy(h, b);
  if (viec === "tientrang") return tienTrang(h, b, tk);
  if (viec === "trieuhoi_boss") return trieuHoiBoss(h, b);
  if (viec === "lequan") return leQuan(h, b);
  if (viec === "nangcap_pp") return nangCapPhiPhong(h, b);
  if (viec === "ngunguyensu") return nguNguyenSu(h, b);
  if (viec === "dieulongsu") return dieuLongSu(h, b);
  return { ok: 0, msg: "Không rõ lệnh Hội Quán." };
}

module.exports = { lam, HQ_DATA, ghiDaily, apTs, TS_CONFIG, demVat, truVat, phatItem };
