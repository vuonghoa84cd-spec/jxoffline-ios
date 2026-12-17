// Thành Tựu (anh Khoai 11/12/2026 — phần 5, mục 1). Nguồn chuẩn:
//  - JX 9.0 (jxser_v9): settings/achievement/achievements.txt (167 thành tựu: nhóm, tên, điểm, báo toàn máy chủ), script_data.txt (loại + tham
//    số), script/global/achievementsys/award.lua (phần thưởng từng thành tựu), head.lua (hoàn thành: cộng điểm, báo, lĩnh thưởng riêng).
//  - XOYO: script/global/achievementsys/attr.lua (thuộc tính thành tựu: kích hoạt 30 điểm, lên cấp 40/50/70/100, tối đa cấp 5, tối đa 3 nhánh),
//    settings bảng thuộc tính (43 loại × 5 cấp, 5 nhánh) + settings/item/004/magicattrib_ge.txt (số từng cấp).
//  - Dữ liệu đã dựng: assets/data/thanh-tuu.json (tools: /mnt/project-files/xoyo-jx9 tt*.py). Anh Khoai 11/12 23:17 chọn: giữ đủ 167 mục, nhóm
//    hoạt động Node chưa có (Liên Đấu, Thất Thành, Thành Bảo, Phù Ly, Mê Cung, Tư Quá Nhai, Cổ Tháp, Huyết Chiến) đổi sang hoạt động Node đang có —
//    giữ số mục, điểm, phần thưởng; mỗi mục đổi có "goc" = tên + điều kiện gốc JX9.
// Hoạt động báo qua may-chu/p5.js (phat). Điều kiện đọc trạng thái (cấp, tiền, bộ trang bị, bang, tổ đội) xét ở nhịp (api.js -> nhip).
// Thao tác: /api/viem-de { hd: "tt", viec } — mo / nhan (n = id | "het") / tt (n = loại thuộc tính) / dh (n = mã danh hiệu | 0).
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const HQ = () => require("./hoi-quan.js");
const TG = () => require("./the-gioi.js");
const MT = () => require("./mau-tin.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const D = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets", "data", "thanh-tuu.json"), "utf8"));
const BY_ID = new Map(D.ds.map((a) => [a.id, a]));
const THEO_E = new Map(); // sự kiện -> thành tựu nghe
for (const a of D.ds) if (a.dk.e) { const L = THEO_E.get(a.dk.e) || []; L.push(a); THEO_E.set(a.dk.e, L); }
const TAT = D.ds.filter((a) => a.dk.tat);
const POLL = D.ds.filter((a) => a.dk.lv || a.dk.tien != null || a.dk.tienAll != null || a.dk.bo || a.dk.bang || a.dk.ban);
const TT = D.thuocTinh, TT_BY = new Map(TT.ds.map((x) => [x.loai, x]));

const GOC = { bat: true, heSoDiem: 1, heSoThuong: 1 }; // F10 → Cấu hình → thanhTuu (đọc lúc dùng)
const C = () => ({ ...GOC, ...(N.CFG.thanhTuu || {}) });

const ngayVN = () => N.ngayVN(Date.now());
function tt(h) {
  const S = P5.p5(h);
  const T = (S.tt = S.tt && typeof S.tt === "object" ? S.tt : {});
  for (const k of ["xong", "nhan", "dem", "khac", "bo", "tt"]) T[k] = T[k] && typeof T[k] === "object" ? T[k] : {};
  T.ban = Array.isArray(T.ban) ? T.ban : [];
  T.diem = T.diem | 0; T.dung = T.dung | 0;
  return T;
}
const xong = (T, id) => !!T.xong[id];

// ---------- hoàn thành ----------
function datDuoc(h, T, a, tin) {
  if (xong(T, a.id) || !C().bat) return;
  const diem = Math.max(0, Math.round((a.diem | 0) * Math.max(0, +C().heSoDiem || 1)));
  T.xong[a.id] = Date.now(); T.diem += diem;
  tin.push(`Bạn hoàn thành thành tựu ${a.ten} (+${diem} điểm thành tựu)${a.thuong ? " — mở khung Thành Tựu để lĩnh thưởng" : ""}.`);
  if (a.bao) try { TG().thongBao(`Chúc mừng ${MT().ten(h.name)} hoàn thành thành tựu ${MT().thuong(a.ten)}`); } catch {}
}
function xetTat(h, T, tin) {
  let doi = true;
  while (doi) { doi = false; for (const a of TAT) if (!xong(T, a.id) && a.dk.tat.every((i) => xong(T, i))) { datDuoc(h, T, a, tin); doi = true; } }
}
// so điều kiện loc với dữ liệu sự kiện d: khóaMin (≥) / khóaMax (≤) / boss (tên, không phân biệt hoa thường) / còn lại bằng nhau
function khop(loc, d) {
  for (const [k, v] of Object.entries(loc || {})) {
    if (k.endsWith("Min")) { if (!((+d[k.slice(0, -3)] || 0) >= v)) return false; }
    else if (k.endsWith("Max")) { const x = d[k.slice(0, -3)]; if (x == null || !(+x <= v)) return false; }
    else if (k === "boss" && typeof v === "string" && d.ten != null) { if (String(d.ten).trim().toLowerCase() !== v.trim().toLowerCase()) return false; }
    else if (typeof v === "number") { if ((+d[k] || 0) !== v) return false; }
    else if (d[k] !== v) return false;
  }
  return true;
}
function nghe(h, loai, d) {
  const L = THEO_E.get(loai); if (!L) return [];
  const T = tt(h), tin = [];
  if (loai === "aht" && d.tang) { const n = ngayVN(); if (T.ahtNgay !== n) { T.ahtNgay = n; T.ahtSo = 0; } T.ahtSo = (T.ahtSo | 0) + 1; }
  if (loai === "mnh" && "trung" in d) T.chuoi = d.trung ? (T.chuoi | 0) + 1 : 0;
  for (const a of L || []) {
    if (xong(T, a.id)) continue;
    const k = a.dk;
    if (k.chuoi) { if ((T.chuoi | 0) >= k.chuoi) datDuoc(h, T, a, tin); continue; }
    if (k.ngay) { if (d.tang && (T.ahtSo | 0) >= k.ngay) datDuoc(h, T, a, tin); continue; }
    // Anh Hùng Tháp: sự kiện {tang, giay} (qua một tầng) và {hang} (xếp hạng tuần) — mục xét hạng chỉ nghe sự kiện hạng
    if (loai === "aht" && d.tang == null && !(k.loc && "hangMax" in k.loc)) continue;
    if (loai === "aht" && d.tang != null && k.loc && "hangMax" in k.loc) continue;
    if (!khop(k.loc, d)) continue;
    if (k.khac) {
      const v = d[k.khac]; if (v == null) continue;
      const S = (T.khac[a.id] = Array.isArray(T.khac[a.id]) ? T.khac[a.id] : []);
      if (!S.includes(v)) S.push(v);
      if (S.length >= k.n) datDuoc(h, T, a, tin);
      continue;
    }
    T.dem[a.id] = (T.dem[a.id] | 0) + 1;
    if (T.dem[a.id] >= (k.n || 1)) datDuoc(h, T, a, tin);
  }
  if (tin.length) xetTat(h, T, tin);
  return tin;
}
P5.dangKy("thanhTuu", nghe);

// ---------- xét trạng thái (nhịp) ----------
const BH = () => require("./bang-hoi.js");
const TD = () => require("./to-doi.js");
function nhip(h, tk, o) {
  if (!h) return null;
  const T = tt(h), t = Date.now();
  if (t - (T.luc || 0) < 10000) return null;
  T.luc = t;
  const tin = [], ts = (h.ace && h.ace.trungSinh) | 0, lv = h.lvl | 0;
  // bộ trang bị hoàng kim: ghi các bộ phận đã từng mặc (EquipGoldSuit — OnEquipItem)
  for (const it of Object.values(h.equip || {})) {
    const m = it && it.k && /^ace:pe:(\d+)$/.exec(it.k); if (!m) continue;
    for (const [bo, ds] of Object.entries(D.bo)) { const p = ds[m[1]]; if (p) { const S = (T.bo[bo] = Array.isArray(T.bo[bo]) ? T.bo[bo] : []); if (!S.includes(p)) S.push(p); } }
  }
  // tổ đội: người chơi khác từng cùng đội (thay Kết giao bằng hữu — Node chưa có bằng hữu)
  try { const d = tk && TD().thanhVien(tk); if (d) for (const a of d.tv) if (a !== tk && !T.ban.includes(a) && T.ban.length < 200) T.ban.push(a); } catch {}
  let bang = null;
  try { const b = BH().cuaNv(tk, o | 0); if (b) { const me = (b.tv || []).find((m) => m.tk === tk && m.ten === h.name); bang = { vao: 1, lap: !!me && (me.cv | 0) === 4 }; } } catch {}
  for (const a of POLL) {
    if (xong(T, a.id)) continue;
    const k = a.dk; let ok = false;
    if (k.lv) ok = ts > k.lv[0] || (ts === k.lv[0] && lv >= k.lv[1]);
    else if (k.tien != null) ok = (h.gold || 0) >= k.tien;
    else if (k.tienAll != null) ok = (h.gold || 0) + (+h.tienRuong || 0) >= k.tienAll;
    else if (k.bo) { const S = T.bo[k.bo] || []; ok = S.length >= 10; }
    else if (k.bang) ok = !!bang && (k.bang === "vao" || bang.lap);
    else if (k.ban) ok = T.ban.length >= k.ban;
    if (ok) datDuoc(h, T, a, tin);
  }
  if (tin.length) { xetTat(h, T, tin); P5.baoTin(h, tin); }
  return tin;
}

// ---------- thuộc tính thành tựu (XOYO attr.lua) ----------
const tongGia = (cap) => TT.gia.slice(0, cap).reduce((s, v) => s + v, 0);
P5.nguonCs("thanhTuu", (h) => {
  const T = tt(h), out = [];
  for (const [loai, cap] of Object.entries(T.tt)) {
    const x = TT_BY.get(+loai); if (!x || !x.co || !(cap > 0)) continue;
    const v = x.cap[Math.min(cap, 5) - 1];
    if (x.k === "anti_allres_yan_p") { for (const k of ["anti_physicsres_yan_p", "anti_poisonres_yan_p", "anti_coldres_yan_p", "anti_fireres_yan_p", "anti_lightingres_yan_p"]) out.push([k, v]); continue; }
    out.push([x.k, v, x.aid | 0]);
  }
  return out;
});
function nangTt(h, loai) {
  const T = tt(h), x = TT_BY.get(loai | 0); if (!x) loi("Thuộc tính không rõ");
  const cap = T.tt[x.loai] | 0;
  if (cap >= 5) loi("Thuộc tính thành tựu chỉ lên được cấp 5, thuộc tính này đã ở cấp cao nhất!");
  if (!cap) {
    const nhanh = new Set(Object.keys(T.tt).filter((k) => T.tt[k] > 0).map((k) => (TT_BY.get(+k) || {}).nhanh));
    if (!nhanh.has(x.nhanh) && nhanh.size >= TT.toiDaNhanh) loi("Thuộc tính thành tựu tối đa kích hoạt cùng lúc 3 nhánh — ngươi đã kích hoạt nhánh khác, thuộc tính nhánh này không kích hoạt được!");
  }
  const gia = TT.gia[cap];
  if (T.diem - T.dung < gia) loi(`Cần ${gia} điểm thành tựu (còn ${T.diem - T.dung}).`);
  T.dung += gia; T.tt[x.loai] = cap + 1;
  P5.tinhCs(h);
  return `${cap ? "Nâng" : "Kích hoạt"} ${x.ten} lên cấp ${cap + 1}: +${x.cap[cap]}${/_v$/.test(x.k) ? "" : "%"} (−${gia} điểm thành tựu)${x.co ? "" : " — bản Node chưa có tác dụng cho dòng này"}.`;
}

// ---------- lĩnh thưởng ----------
function linh(h, a) {
  const T = tt(h), r = a.thuong;
  if (!xong(T, a.id)) loi("Chưa hoàn thành thành tựu này");
  if (T.nhan[a.id]) loi("Đã lĩnh thưởng thành tựu này");
  const dvAdd = Math.max(100, Math.min(500, ((a.diem | 0) || 10) * 10));
  const capDv = () => { h.danhVong = (h.danhVong | 0) + dvAdd; h.ace = h.ace || {}; h.ace.danhVong = h.danhVong; };
  if (!r) { T.nhan[a.id] = 1; capDv(); return `+${dvAdd} Danh Vọng`; }
  if (r.dh) { T.dh = Array.isArray(T.dh) ? T.dh : []; if (!T.dh.includes(r.dh)) T.dh.push(r.dh); T.nhan[a.id] = 1; capDv(); return `danh hiệu ${r.ten} + ${dvAdd} Danh Vọng`; }
  const hsThuong = Math.max(0.1, +C().heSoThuong || 1);
  // JX9 award.lua: Chân Nguyên Đan (6,1,4134) — vật phẩm thật p5:km:4134 (p5-items.json), chuột phải nạp Chân Nguyên (kinh-mach-mr.js)
  if (r.cn) { const sl = Math.max(1, Math.round((r.cn | 0) * hsThuong)); const kq = HQ().phatItem(h, "p5:km:4134", sl); if (!kq.ok) loi(kq.msg || "Hành trang không đủ chỗ trống!"); T.nhan[a.id] = 1; capDv(); return `${sl} Chân Nguyên Đan + ${dvAdd} Danh Vọng`; }
  const sl = Math.max(1, Math.round(((r.n | 0) || 1) * hsThuong));
  const kq = HQ().phatItem(h, r.k, sl); if (!kq.ok) loi(kq.msg || "Hành trang không đủ chỗ trống!");
  T.nhan[a.id] = 1; capDv();
  return `${sl} ${(N.BY.get(r.k) || {}).n || r.k} + ${dvAdd} Danh Vọng`;
}
function trangThai(h) {
  const T = tt(h);
  return { diem: T.diem, dung: T.dung, xong: T.xong, nhan: T.nhan, dem: T.dem, khac: Object.fromEntries(Object.entries(T.khac).map(([k, v]) => [k, v.length])),
    bo: Object.fromEntries(Object.entries(T.bo).map(([k, v]) => [k, v.length])), ban: T.ban.length, chuoi: T.chuoi | 0, ahtSo: T.ahtNgay === ngayVN() ? T.ahtSo | 0 : 0, tt: T.tt, dh: T.dh || [] };
}
const K = {
  ten: "tt", tde: "Thành Tựu", dang: () => null,
  lam(h, b) {
    const ve = (tin) => ({ moUi: "tt", tt: trangThai(h), ...(tin ? { tin: [tin] } : {}) });
    switch (b.viec) {
      case "mo": return { ...ve(), ttDuLieu: b.du ? D : undefined };
      case "nhan": {
        const T = tt(h);
        const ds = b.n === "het" ? D.ds.filter((a) => xong(T, a.id) && !T.nhan[a.id]) : [BY_ID.get(b.n | 0)].filter(Boolean);
        if (!ds.length) loi("Không có thưởng để lĩnh");
        const ok = [];
        for (const a of ds) { try { const t = linh(h, a); if (t) ok.push(t); } catch (e) { if (!ok.length) throw e; break; } }
        return ve(ok.length ? `Lĩnh thưởng thành tựu: ${ok.join(", ")}.` : "Đã lĩnh.");
      }
      case "tt": return ve(nangTt(h, b.n));
      case "dh": {
        const T = tt(h), id = b.n | 0;
        if (id && !(T.dh || []).includes(id)) loi("Chưa có danh hiệu này");
        h.ace = h.ace || {}; h.ace.titleId = id;
        return ve(id ? `Mang danh hiệu ${D.danhHieu[id]}.` : "Bỏ danh hiệu.");
      }
      default: loi("Việc không rõ");
    }
  },
};
M.dangKy(K);
const CHAT = D.ds.filter((a) => a.dk.e === "chat");
function canChat(h, ch) { const T = tt(h); return CHAT.some((a) => !xong(T, a.id) && a.dk.loc && a.dk.loc.ch === ch); }
module.exports = { K, C, nghe, nhip, canChat, trangThai, tt, D, _thu: { khop } };
