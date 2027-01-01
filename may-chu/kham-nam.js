// Hệ thống Khảm nạm 1:1 ACEV5 (Thợ rèn Ba Lăng / Biện Kinh & Trầm Hải Thiết Sư Hội Quán)
// 1. Đồ Tím 6 dòng chuẩn script/item/compound/*.lua + settings/item/004/magicattriblevel.txt:
//    - Ép nâng cấp Huyền Tinh (xuanjing_compound.lua, phí 1.000 lượng): 3 Huyền Tinh cấp N -> 1 Huyền Tinh cấp N+1 (1..10)
//    - Chế tạo Phôi Đồ Tím (equip_compound.lua, phí 10.000 lượng): Trang bị Trắng/Xanh + Huyền Tinh -> Phôi Đồ Tím (1..6 lỗ trống)
//    - Trích thuộc tính Đồ Xanh (magic_distill.lua, phí 5.000 lượng): Đồ Xanh + Nguyên Khoáng (ace:ms:149..154) + Huyền Tinh -> Khoáng Thạch Thuộc Tính (ace:ms:200..205)
//    - Khảm thuộc tính vào Phôi Đồ Tím (equip_enchase.lua, phí 10.000 lượng): Phôi Đồ Tím + Khoáng Thạch (200..205) + Huyền Tinh (+ tùy chọn Thủy Tinh) -> khảm dòng 1..6 chuẩn magicattriblevel.txt
// 2. Khảm nạm Thủy Tinh lên Đồ Xanh (Lam / Tử / Lục Thủy Tinh + Tinh Hồng Bảo Thạch)
"use strict";

const fs = require("fs");
const path = require("path");

const DA = {
  lam:  ["qk:238", "ace:qk:238"],
  tu:   ["qk:239", "ace:qk:239"],
  luc:  ["qk:240", "ace:qk:240"],
  thbt: ["qk:353", "ace:qk:353"],
};
const HT_KEY = "ace:ms:147";
// Nguyên khoáng (chưa trích) ứng với dòng 1..6: Hiện 1, Ẩn 1, Hiện 2, Ẩn 2, Hiện 3, Ẩn 3
const NK_KEYS = [null, "ace:ms:149", "ace:ms:150", "ace:ms:151", "ace:ms:152", "ace:ms:153", "ace:ms:154"];
// Khoáng thạch đã trích ứng với dòng 1..6
const KT_KEYS = [null, "ace:ms:200", "ace:ms:201", "ace:ms:202", "ace:ms:203", "ace:ms:204", "ace:ms:205"];
const POS_LABEL = [null, "Hiện 1", "Ẩn 1", "Hiện 2", "Ẩn 2", "Hiện 3", "Ẩn 3"];
const HE_TEN = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];

const COST_EP_HT = 1000;      // xuanjing_compound.lua
const COST_PHOI_TIM = 10000;  // equip_compound.lua
const COST_TRICH = 5000;      // magic_distill.lua
const COST_KHAM_TIM = 10000;  // equip_enchase.lua

const loi = (m, code = 400) => { const e = new Error(m); e.code = code; throw e; };
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const MAGIC_LVL = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/ace-magicattriblevel.json"), "utf8"));
  } catch {
    return { byId: {}, byKey: {} };
  }
})();

function cf() {
  let cfg = {};
  try { cfg = require("./do.js").NOI.CFG.khamNam || {}; } catch {}
  return {
    bat: cfg.bat !== false,
    phi: cfg.phi != null ? +cfg.phi : 50000,
    phiCap: cfg.phiCap != null ? +cfg.phiCap : 50000,
    phiEpHt: cfg.phiEpHt != null ? +cfg.phiEpHt : COST_EP_HT,
    phiPhoiTim: cfg.phiPhoiTim != null ? +cfg.phiPhoiTim : COST_PHOI_TIM,
    phiTrich: cfg.phiTrich != null ? +cfg.phiTrich : COST_TRICH,
    phiKhamTim: cfg.phiKhamTim != null ? +cfg.phiKhamTim : COST_KHAM_TIM,
    da: { lam: "qk:238", tu: "qk:239", luc: "qk:240", thbt: "qk:353", ht: HT_KEY },
    kep: {}, luc: {}, hoanLinh: {}, hoanHinh: {}, hoanTinh: {},
    tu: [100, 100, 100, 100, 100, 100, 100, 100, 100, 100],
  };
}
const luat = () => cf();

function demKey(h, ks) {
  let n = 0;
  for (const o of h.bag || []) if (o && ks.includes(o.k)) n += (o.n || 1);
  return n;
}
function demDa(h, loai) { return demKey(h, DA[loai] || []); }

function truKey(h, ks, sl = 1, pred = null) {
  let have = 0;
  for (const o of h.bag || []) if (o && ks.includes(o.k) && (!pred || pred(o))) have += (o.n || 1);
  if (have < sl) return false;
  let need = sl;
  for (let i = (h.bag || []).length - 1; i >= 0 && need > 0; i--) {
    const o = h.bag[i];
    if (!o || !ks.includes(o.k) || (pred && !pred(o))) continue;
    const st = o.n || 1;
    if (st <= need) { need -= st; h.bag.splice(i, 1); }
    else { o.n = st - need; need = 0; }
  }
  return true;
}
function truDa(h, loai, sl = 1) { return truKey(h, DA[loai] || [], sl); }

function xoaItemByU(h, u) {
  const idx = (h.bag || []).findIndex((o) => o && (o.u | 0) === (u | 0));
  if (idx < 0) return null;
  const o = h.bag[idx];
  if ((o.n || 1) > 1) { o.n -= 1; return o; }
  h.bag.splice(idx, 1);
  return o;
}

function laTrangBiCoBan(it, BY) {
  if (!it || !it.k) return false;
  if (/^ace:(ge|pe|ms|qk|pot|ev):/.test(it.k)) return false;
  if (/^(ms|qk|potion|townportal):/.test(it.k)) return false;
  const x = BY && BY.get(it.k);
  if (!x || x.thuoc || x.phu || x.ktc) return false;
  return x.t >= 0 && x.t <= 9; // vũ khí, áo, nhẫn, dây chuyền, giày, đai, mũ, bao tay, ngọc bội
}

function laDoXanh(it, BY) {
  if (!it || it.tim) return false;
  if (BY && !laTrangBiCoBan(it, BY)) return false;
  if (!BY && (/^ace:(ge|pe|ms|qk|pot|ev):/.test(it.k) || /^(ms|qk|potion|townportal):/.test(it.k))) return false;
  return Array.isArray(it.d) && it.d.length > 0;
}

function laPhoiTim(it) {
  return !!(it && it.tim && Array.isArray(it.d));
}

function lvHt(o) {
  return clamp((o && o.lv | 0) || 1, 1, 10);
}

function themItemVaoTui(h, DO, itObj) {
  const N = DO.NOI;
  itObj.u = ++h.uN;
  const ok = N.vaoTui ? N.vaoTui(h, itObj) : false;
  if (!ok) {
    h.uN--;
    N.loi("Hành trang không đủ chỗ trống!");
  }
  return itObj;
}

// ---------- 1. Ép nâng cấp Huyền Tinh (xuanjing_compound.lua) ----------
function epHuyenTinh(h, b) {
  const DO = require("./do.js");
  const lv = clamp((b && b.lv | 0) || 1, 1, 9);
  const dungDa = b && b.daPhu && ["lam", "tu", "luc", "thbt"].includes(String(b.daPhu)) ? String(b.daPhu) : null;
  const phiEpHt = cf().phiEpHt;
  if ((h.gold || 0) < phiEpHt) loi(`Cần ${phiEpHt.toLocaleString("vi-VN")} lượng phí ép Huyền Tinh!`);

  // Đếm Huyền Tinh cấp lv
  const pred = (o) => lvHt(o) === lv;
  let have = 0;
  for (const o of h.bag || []) if (o && o.k === HT_KEY && pred(o)) have += (o.n || 1);
  if (have < 3) loi(`Cần ít nhất 3 viên Huyền Tinh cấp ${lv} trong hành trang (đang có ${have})!`);
  if (dungDa && demDa(h, dungDa) < 1) loi("Không có đá phụ đã chọn trong hành trang!");

  // Tỷ lệ chuẩn theo cấp (cấp thấp 100%, cấp cao giảm dần; đá phụ +15% tỷ lệ)
  const BASE_RATES = [0, 100, 100, 95, 90, 85, 80, 75, 70, 65];
  const rate = Math.min(100, (BASE_RATES[lv] || 65) + (dungDa ? 15 : 0));

  const kbhMax = Math.max(0, ...(h.bag || []).filter((o) => o && o.k === HT_KEY && pred(o) && (o.kbh | 0)).map((o) => o.kbh | 0));
  const newLv = lv + 1;
  const win = Math.random() * 100 < rate;
  const outLv = win ? newLv : lv;
  const exist = !kbhMax ? (h.bag || []).find((o) => o && o.k === HT_KEY && lvHt(o) === outLv && !o.kbh && (o.n || 1) < 9999) : null;
  if (!exist && DO.NOI.oTrong && DO.NOI.oTrong(h) < 1) loi("Hành trang không đủ chỗ trống!");

  truKey(h, [HT_KEY], 3, pred);
  if (dungDa) truDa(h, dungDa, 1);
  h.gold -= phiEpHt;

  if (exist) exist.n = (exist.n || 1) + 1;
  else themItemVaoTui(h, DO, { k: HT_KEY, n: 1, lv: outLv, ...(kbhMax ? { kbh: kbhMax } : {}) });
  if (win) return { ok: 1, win: 1, loai: "ep-ht", lv: newLv, rate, msg: `Ép Huyền Tinh thành công (${rate}%): nhận 1 Huyền Tinh cấp ${newLv}!` };
  return { ok: 1, win: 0, loai: "ep-ht", lv, rate, msg: `Ép Huyền Tinh thất bại (${rate}%) — hoàn lại 1 viên Huyền Tinh cấp ${lv}.` };
}

// ---------- 2. Chế tạo Phôi Đồ Tím (equip_compound.lua) ----------
function chePhoiTim(h, b) {
  const DO = require("./do.js"), N = DO.NOI;
  const u = b && (b.u | 0);
  const htU = b && (b.htU | 0);
  const it = (h.bag || []).find((o) => o && (o.u | 0) === u);
  if (!it) loi("Không tìm thấy trang bị trong hành trang!");
  if (it.tim) loi("Trang bị này đã là Phôi Đồ Tím rồi!");
  if (!laTrangBiCoBan(it, N.BY)) loi("Chỉ có thể chế Phôi Đồ Tím từ trang bị Trắng hoặc Xanh (vũ khí, áo, mũ, đai, giày, bao tay, nhẫn, dây chuyền, ngọc bội)!");
  const phiPhoi = cf().phiPhoiTim;
  if ((h.gold || 0) < phiPhoi) loi(`Cần ${phiPhoi.toLocaleString("vi-VN")} lượng phí chế Phôi Đồ Tím!`);

  const ht = (h.bag || []).find((o) => o && o.k === HT_KEY && (htU ? (o.u | 0) === htU : true));
  if (!ht) loi("Cần 1 Huyền Tinh Khoáng Thạch trong hành trang!");
  const lv = lvHt(ht);

  // Số lỗ 1..6 dựa theo cấp Huyền Tinh (1:1 theo giá trị nguồn -> cấp cao ra nhiều lỗ hơn, HT 10 chắc 6 lỗ)
  const SLOT_RANGE = {
    1: [1, 2], 2: [1, 3], 3: [2, 4], 4: [2, 4], 5: [3, 5],
    6: [3, 5], 7: [4, 6], 8: [4, 6], 9: [5, 6], 10: [6, 6],
  };
  const [minLo, maxLo] = SLOT_RANGE[lv] || [1, 3];
  const lo = ri(minLo, maxLo);

  xoaItemByU(h, ht.u);
  h.gold -= phiPhoi;
  it.tim = 1;
  it.lo = lo;
  it.d = [];
  const tenMon = ((N.BY && N.BY.get(it.k) && N.BY.get(it.k).n) || it.k).trim();
  return {
    ok: 1, loai: "phoi-tim", u: it.u, lo,
    msg: `Chế tạo Phôi Đồ Tím thành công: ${tenMon} (${lo} dòng trống · hệ ${HE_TEN[it.s | 0] || "?"}) bằng Huyền Tinh cấp ${lv}!`,
  };
}

// ---------- 3. Trích thuộc tính từ Đồ Xanh -> Khoáng Thạch (magic_distill.lua) ----------
function trichThuocTinh(h, b) {
  const DO = require("./do.js"), N = DO.NOI;
  const u = b && (b.u | 0);
  const pos = clamp((b && b.pos | 0) || 1, 1, 6); // vị trí dòng 1..6 trên đồ xanh
  const htU = b && (b.htU | 0);
  const it = (h.bag || []).find((o) => o && (o.u | 0) === u);
  if (!it) loi("Không tìm thấy trang bị xanh trong hành trang!");
  if (!laDoXanh(it, N.BY)) loi("Chỉ có thể trích thuộc tính từ trang bị Xanh!");
  if (!it.d[pos - 1]) loi(`Trang bị này không có dòng thứ ${pos}!`);
  const phiTrich = cf().phiTrich;
  if ((h.gold || 0) < phiTrich) loi(`Cần ${phiTrich.toLocaleString("vi-VN")} lượng phí trích thuộc tính!`);

  const nkKey = NK_KEYS[pos];
  if (demKey(h, [nkKey]) < 1) loi(`Cần 1 Nguyên Khoáng dòng ${pos} (${POS_LABEL[pos]} — ${nkKey}) trong hành trang!`);

  const ht = (h.bag || []).find((o) => o && o.k === HT_KEY && (htU ? (o.u | 0) === htU : true));
  if (!ht) loi("Cần 1 Huyền Tinh Khoáng Thạch để trích thuộc tính!");
  const htLv = lvHt(ht);

  const row = it.d[pos - 1];
  const attrKey = row[0];
  const meta = MAGIC_LVL.byKey && MAGIC_LVL.byKey[attrKey];
  if (!meta) loi(`Thuộc tính "${attrKey}" không nằm trong bảng magicattriblevel.txt, không thể trích sang khoáng thạch!`);

  const equipSeries = it.s | 0;
  // Kiểm tra ngũ hành (dòng ẩn 2/4/6 phải hợp ngũ hành của thuộc tính)
  if (pos % 2 === 0 && meta.se >= 0 && meta.se !== equipSeries) {
    loi(`Thuộc tính dòng ${pos} không khớp ngũ hành ${HE_TEN[equipSeries]}!`);
  }

  // Tính cấp Khoáng Thạch kết quả (1..10) theo cấp Huyền Tinh & độ cao giá trị dòng gốc
  const val = Number(row[1]) || 0;
  let estLv = 1;
  for (const lvRow of meta.levels || []) {
    if (val >= lvRow.p1[0]) estLv = lvRow.lv;
  }
  const outLv = clamp(Math.round((htLv * 0.65) + (estLv * 0.35) + ri(-1, 1)), 1, 10);

  const kbhOut = Math.max(it.kbh | 0, ht.kbh | 0);
  // Tiêu thụ: Đồ Xanh + Nguyên Khoáng + Huyền Tinh + Tiền (1:1 magic_distill.lua)
  xoaItemByU(h, it.u);
  truKey(h, [nkKey], 1);
  xoaItemByU(h, ht.u);
  h.gold -= phiTrich;

  const ktKey = KT_KEYS[pos];
  const ktItem = themItemVaoTui(h, DO, {
    k: ktKey,
    n: 1,
    lv: outLv,
    ...(kbhOut ? { kbh: kbhOut } : {}),
    op: {
      pos,
      key: attrKey,
      id: meta.id,
      ten: meta.name || attrKey,
      s: pos % 2 === 0 ? equipSeries : -1,
      lv: outLv,
    },
  });

  const heText = pos % 2 === 0 ? ` · hệ ${HE_TEN[equipSeries]}` : "";
  return {
    ok: 1, loai: "trich-dong", u: ktItem.u, op: ktItem.op,
    msg: `Trích thuộc tính thành công: nhận Khoáng Thạch [${POS_LABEL[pos]}] cấp ${outLv} — ${meta.name || attrKey}${heText}!`,
  };
}

// ---------- 4. Khảm Khoáng Thạch vào Phôi Đồ Tím (equip_enchase.lua) ----------
function khamDoTim(h, b) {
  const DO = require("./do.js"), N = DO.NOI;
  const u = b && (b.u | 0);
  const ktU = b && (b.ktU | 0);
  const htU = b && (b.htU | 0);
  const dungDa = b && b.daPhu && ["lam", "tu", "luc", "thbt"].includes(String(b.daPhu)) ? String(b.daPhu) : null;

  const it = (h.bag || []).find((o) => o && (o.u | 0) === u);
  if (!it) loi("Không tìm thấy Phôi Đồ Tím trong hành trang!");
  if (!laPhoiTim(it)) loi("Trang bị đã chọn không phải là Phôi Đồ Tím!");
  const maxLo = clamp((it.lo | 0) || 6, 1, 6);
  const pos = (it.d || []).length + 1;
  if (pos > maxLo) loi(`Đồ Tím này đã khảm đầy ${maxLo}/${maxLo} dòng!`);
  const phiKhamTim = cf().phiKhamTim;
  if ((h.gold || 0) < phiKhamTim) loi(`Cần ${phiKhamTim.toLocaleString("vi-VN")} lượng phí khảm Đồ Tím!`);

  const kt = (h.bag || []).find((o) => o && (o.u | 0) === ktU);
  if (!kt || !kt.op || !KT_KEYS.includes(kt.k)) loi("Không tìm thấy Khoáng Thạch Thuộc Tính hợp lệ!");
  if ((kt.op.pos | 0) !== pos) {
    loi(`Phải khảm tuần tự! Lỗ tiếp theo là dòng ${pos} (${POS_LABEL[pos]}), nhưng khoáng đã chọn dành cho dòng ${kt.op.pos} (${POS_LABEL[kt.op.pos] || "?"}).`);
  }

  // Kiểm tra ngũ hành cho dòng chẵn (2, 4, 6)
  const equipSeries = it.s | 0;
  if (pos % 2 === 0 && kt.op.s >= 0 && kt.op.s !== equipSeries) {
    loi(`Dòng ẩn ${pos} yêu cầu Khoáng Thạch hệ ${HE_TEN[equipSeries]} (khoáng đang là hệ ${HE_TEN[kt.op.s] || "?"})!`);
  }

  // Kiểm tra không trùng thuộc tính đã khảm trước đó
  if (it.d.some((row) => row[0] === kt.op.key)) {
    loi(`Đồ Tím này đã có thuộc tính "${kt.op.ten || kt.op.key}" rồi, không thể khảm trùng!`);
  }

  // Kiểm tra bảng magicattriblevel.txt: thuộc tính có hợp lệ với loại trang bị & ngũ hành không
  const meta = MAGIC_LVL.byKey && MAGIC_LVL.byKey[kt.op.key];
  if (!meta) loi(`Không có dữ liệu magicattriblevel cho "${kt.op.key}"!`);
  const x = N.BY && N.BY.get(it.k);
  const detailType = x ? (x.t | 0) : -1;
  if (detailType >= 0 && detailType <= 9 && meta.eqMask && !(meta.eqMask & (1 << detailType))) {
    loi(`Thuộc tính "${meta.name || kt.op.key}" không thể khảm lên loại trang bị này!`);
  }
  if (meta.se >= 0 && meta.se !== equipSeries) {
    loi(`Thuộc tính "${meta.name || kt.op.key}" chỉ dành cho trang bị hệ ${HE_TEN[meta.se]}!`);
  }

  const ht = (h.bag || []).find((o) => o && o.k === HT_KEY && (htU ? (o.u | 0) === htU : true));
  if (!ht) loi("Cần 1 Huyền Tinh Khoáng Thạch để khảm Đồ Tím!");
  if (dungDa && demDa(h, dungDa) < 1) loi("Không có đá phụ đã chọn trong hành trang!");

  const htLv = lvHt(ht);
  const ktLv = clamp((kt.op.lv | 0) || (kt.lv | 0) || 1, 1, 10);
  // Chọn cấp dòng kết quả (1..10) dựa theo cấp Huyền Tinh + cấp Khoáng Thạch + Đá phụ
  const bonus = dungDa ? 1 : 0;
  const targetLv = clamp(Math.round(htLv * 0.55 + ktLv * 0.45) + bonus + ri(-1, 0), 1, 10);

  // Tìm đúng dòng level trong magicattriblevel.txt (khớp ngũ hành nếu có phân hệ)
  const cands = (meta.levels || []).filter((r) => (r.se < 0 || r.se === equipSeries));
  const pool = cands.length ? cands : (meta.levels || []);
  let chosen = pool.find((r) => r.lv === targetLv) || pool[pool.length - 1];
  if (!chosen) loi("Không tìm thấy mốc cấp thuộc tính trong magicattriblevel.txt!");

  const p1Min = chosen.p1[0], p1Max = chosen.p1[1];
  const val = p1Max >= p1Min ? ri(p1Min, p1Max) : p1Min;
  const p3 = chosen.p3 && chosen.p3[0] > 0 ? ri(chosen.p3[0], Math.max(chosen.p3[0], chosen.p3[1])) : 0;

  // Tiêu thụ Khoáng Thạch + Huyền Tinh + Đá phụ + Tiền
  xoaItemByU(h, kt.u);
  xoaItemByU(h, ht.u);
  if (dungDa) truDa(h, dungDa, 1);
  h.gold -= phiKhamTim;

  it.d.push(p3 > 0 ? [kt.op.key, val, p3] : [kt.op.key, val]);
  const tenMon = ((x && x.n) || it.k).trim();
  return {
    ok: 1, loai: "kham-tim", u: it.u, pos, val, lv: chosen.lv, min: p1Min, max: p1Max,
    msg: `Khảm Đồ Tím thành công lên ${tenMon} — Dòng ${pos} (${POS_LABEL[pos]}): ${meta.name || kt.op.key} = ${val} [cấp ${chosen.lv}: ${p1Min}–${p1Max}] (${it.d.length}/${maxLo} dòng)!`,
  };
}

// ---------- 5. Khảm nạm Thủy Tinh lên Đồ Xanh (giữ nguyên) ----------
function kham(h, b) {
  const DO = require("./do.js"), N = DO.NOI;
  const u = b && (b.u | 0);
  let loai = String((b && b.loai) || "");
  if (!loai && b && b.da != null) {
    if (typeof b.da === "number" || /^\d+$/.test(String(b.da))) {
      const daObj = (h.bag || []).find((o) => o && (o.u | 0) === (b.da | 0));
      if (daObj) {
        if (DA.lam.includes(daObj.k)) loai = "lam";
        else if (DA.tu.includes(daObj.k)) loai = "tu";
        else if (DA.luc.includes(daObj.k)) loai = "luc";
        else if (DA.thbt.includes(daObj.k)) loai = "thbt";
      }
    } else loai = String(b.da);
  }
  const it = (h.bag || []).find((o) => o && (o.u | 0) === u);
  if (!it) loi("Không tìm thấy trang bị này trong hành trang!");
  if (!laDoXanh(it, N.BY)) loi("Chỉ có thể khảm nạm Thủy tinh lên trang bị xanh (có dòng thuộc tính) trong hành trang!");

  const phi = cf().phi;
  if ((h.gold || 0) < phi) loi(`Cần ${phi.toLocaleString("vi-VN")} lượng phí khảm nạm!`);
  const tenMon = ((N.BY && N.BY.get(it.k) && N.BY.get(it.k).n) || it.k).trim();

  if (loai === "lam" || loai === "he") {
    let he = Math.max(0, Math.min(4, b.he != null ? (b.he | 0) : (b.oKham != null ? (b.oKham | 0) : (((it.s | 0) + 1) % 5))));
    if ((it.s | 0) === he && b.he == null) he = ((it.s | 0) + 1) % 5;
    if ((it.s | 0) === he) loi(`${tenMon} đã thuộc hệ ${HE_TEN[he]} rồi!`);
    if (!truDa(h, "lam", 1)) loi("Cần 1 Lam Thủy Tinh trong hành trang!");
    h.gold -= phi;
    const heCu = HE_TEN[it.s | 0] || "?";
    it.s = he;
    return { ok: 1, loai: "lam", u: it.u, msg: `Khảm Lam Thủy Tinh thành công: ${tenMon} đổi từ hệ ${heCu} sang hệ ${HE_TEN[he]} (-${phi.toLocaleString("vi-VN")} lượng)!` };
  }

  if (loai === "tu" || loai === "luc" || loai === "cap" || loai === "linh") {
    const MAX_TT_LAN = 3;
    const daLan = it.knLan | 0;
    if (daLan >= MAX_TT_LAN) loi(`${tenMon} đã đạt giới hạn khảm Thủy tinh tối đa (${MAX_TT_LAN}/${MAX_TT_LAN} lần)!`);
    const daK = (loai === "tu" || loai === "cap") ? "tu" : "luc";
    const tenDa = daK === "tu" ? "Tử Thủy Tinh" : "Lục Thủy Tinh";
    const getCap = (row) => {
      const m = MAGIC_LVL.byKey && MAGIC_LVL.byKey[row[0]];
      const ov = Math.abs(Number(row[1]) || 1);
      if (m && Number(m.maxAll) > 0) return Number(m.maxAll);
      return Math.max(ov * 2, 100);
    };
    const elig = it.d.map((r, i) => ({ i, r, cap: getCap(r) })).filter((x) => Math.abs(Number(x.r[1]) || 0) < x.cap);
    if (!elig.length) loi(`Mọi dòng thuộc tính của ${tenMon} đều đã đạt mức tối đa!`);
    if (!truDa(h, daK, 1)) loi(`Cần 1 ${tenDa} trong hành trang!`);
    h.gold -= phi;
    const pick = elig[Math.floor(Math.random() * elig.length)];
    const idx = pick.i, row = pick.r, capVal = pick.cap;
    const oldVal = Number(row[1]) || 1;
    const pct = daK === "tu" ? (0.15 + Math.random() * 0.10) : (0.10 + Math.random() * 0.10);
    const add = Math.max(1, Math.round(Math.abs(oldVal) * pct));
    const rawNew = oldVal >= 0 ? oldVal + add : oldVal - add;
    const newVal = oldVal >= 0 ? Math.min(capVal, rawNew) : Math.max(-capVal, rawNew);
    it.d[idx] = row.length >= 3 ? [row[0], newVal, row[2]] : [row[0], newVal];
    it.knLan = daLan + 1;
    return { ok: 1, loai: daK, u: it.u, msg: `Khảm ${tenDa} thành công lên ${tenMon}: dòng ${idx + 1} (${row[0]}) tăng từ ${oldVal} → ${newVal} (lần ${it.knLan}/${MAX_TT_LAN}, tối đa ${capVal})!` };
  }

  if (loai === "thbt" || loai === "gieo") {
    if (!truDa(h, "thbt", 1)) loi("Cần 1 Tinh Hồng Bảo Thạch trong hành trang!");
    h.gold -= phi;
    const cap = Math.max(1, Math.min(10, (it.m | 0) || 5));
    const xg = N.BY && N.BY.get(it.k);
    if (N.gieoDong && xg && Number.isInteger(xg.t)) { // gieoDong(loại món, cấp đồ, ngũ hành, số dòng) — trước đây truyền nhầm thứ tự nên không gieo được gì
      const moi = N.gieoDong(xg.t, N.capDo ? N.capDo(it.k) : cap, it.s | 0, it.d.length);
      if (Array.isArray(moi) && moi.length) it.d = moi;
    }
    return { ok: 1, loai: "thbt", u: it.u, msg: `Dùng Tinh Hồng Bảo Thạch gieo lại dòng xanh cho ${tenMon} (${it.d.length} dòng mới)!` };
  }

  loi("Loại khảm nạm không hợp lệ (lam / tu / luc / thbt).");
}

function trangThai(h) {
  const DO = require("./do.js"), N = DO.NOI;
  const tenOf = (k) => ((N.BY && N.BY.get(k) && N.BY.get(k).n) || k).trim();
  const dsDo = (h.bag || []).filter((o) => laDoXanh(o, N.BY)).map((o) => ({
    u: o.u, k: o.k, ten: tenOf(o.k), s: o.s | 0, soDong: (o.d || []).length,
    dong: (o.d || []).map((r, i) => ({ pos: i + 1, key: r[0], val: r[1], ten: (MAGIC_LVL.byKey[r[0]] && MAGIC_LVL.byKey[r[0]].name) || r[0], ok: !!MAGIC_LVL.byKey[r[0]] })),
  }));
  const dsPhoi = (h.bag || []).filter((o) => !o.tim && laTrangBiCoBan(o, N.BY)).map((o) => ({
    u: o.u, k: o.k, ten: tenOf(o.k), s: o.s | 0, soDong: (o.d || []).length,
  }));
  const dsTim = (h.bag || []).filter(laPhoiTim).map((o) => ({
    u: o.u, k: o.k, ten: tenOf(o.k), s: o.s | 0,
    daKham: (o.d || []).length, lo: clamp((o.lo | 0) || 6, 1, 6),
    nextPos: (o.d || []).length + 1,
  }));
  const dsHt = (h.bag || []).filter((o) => o && o.k === HT_KEY).map((o) => ({
    u: o.u, lv: lvHt(o), n: o.n || 1,
  })).sort((a, b) => b.lv - a.lv);
  const nkCount = {};
  for (let p = 1; p <= 6; p++) nkCount[p] = demKey(h, [NK_KEYS[p]]);
  const dsKt = (h.bag || []).filter((o) => o && o.op && KT_KEYS.includes(o.k)).map((o) => ({
    u: o.u, k: o.k, ten: tenOf(o.k), op: o.op,
  }));
  return {
    ok: 1,
    khamNam: cf(),
    da: { lam: demDa(h, "lam"), tu: demDa(h, "tu"), luc: demDa(h, "luc"), thbt: demDa(h, "thbt") },
    dsDo, dsPhoi, dsTim, dsHt, nkCount, dsKt,
  };
}

function lam(h, b, tk) {
  const viec = String((b && b.viec) || "tt");
  if (viec === "tt" || viec === "xem") return trangThai(h);
  if (!cf().bat) loi("Tính năng Khảm nạm đang tạm đóng.");
  if (viec === "kham") return { ...kham(h, b), khamNam: cf() };
  if (viec === "ep-ht") return { ...epHuyenTinh(h, b), khamNam: cf() };
  if (viec === "phoi-tim") return { ...chePhoiTim(h, b), khamNam: cf() };
  if (viec === "trich-dong") return { ...trichThuocTinh(h, b), khamNam: cf() };
  if (viec === "kham-tim") return { ...khamDoTim(h, b), khamNam: cf() };
  loi("Tác vụ Khảm nạm không hợp lệ.");
}

const rong = () => null, mang = () => [];
module.exports = {
  lam, luat, cf, kham, epHuyenTinh, chePhoiTim, trichThuocTinh, khamDoTim,
  quanTri: () => ({ ok: 1, cf: cf() }),
  TEN_MAY: "", muaHl: () => loi("Dùng Thủy Tinh hoặc Tinh Hồng Bảo Thạch trực tiếp."), muaDb: () => loi("Không hỗ trợ."),
  hoanHinh: rong, hoanTinh: rong, vuKhiCung: mang, doiGioi: rong, capKe: rong,
  gieo: () => ({ d: [], meta: [] }), kep: rong, VAI_TRO: {},
};
