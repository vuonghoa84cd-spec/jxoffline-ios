// Nền chung cho Phần 5 (anh Khoai 11/12/2026 23:03 — "làm 1,2,3,4,7,8,9,10,11,13,14": Trùng sinh 6–7, Chuyển linh, Thành Tựu, Thú cưng,
// Môn Khách, Phi phong nâng sao, Kinh mạch mở rộng, Bộ lệnh bài, Huyền Kim/Bạch Kim, Nung luyện, Danh Hiệp).
//  1. Bộ sự kiện chung: hoạt động báo phat(h, loai, d) -> mọi hệ đăng ký (dangKy) nghe; câu báo dồn vào h.ace.p5Tin, nhịp (api.js) gửi
//     trình duyệt (j.p5Tin) rồi xóa. Hoạt động phòng (Vượt Ải / Viêm Đế / Anh Hùng Tháp / Ngũ Hành Trận) gửi kèm thưởng: r.xsk = [[loai, d]]
//     (viem-de.js / vuot-ai.js nhanPhong gọi phatDs).
//     Loại: "va" {dot, tong} | {xong, giay} — Vượt Ải; "vd" {ai} | {boss, ten, no} | {xong} — Viêm Đế; "tk" {diem, hang} — xong Tống Kim;
//     "pld" {} — lên bờ Phong Lăng Độ; "lm" {sao} — giao tiêu Long Môn; "dt" {} — xong Dã Tẩu; "st" {cap} — xong Sát thủ; "aht" {tang};
//     "nht" {xong}; "ruong" {k} — mở rương hoạt động; "lv" {lvl}; "ts" {lan}.
//  2. Chỉ số cộng thêm chung: mỗi hệ khai nguồn chỉ số nguonCs(ten, fn(h) -> [[khóa, trị, mã phụ]]) -> tinhCs(h) ghi h.ace.xb (cộng dồn
//     theo khóa) — trình duyệt cộng ở src/game/itemdb.js equipStats (cùng chỗ kinh mạch / danh hiệu), máy chủ cộng sức / thân / sinh / nội ở
//     do.js diemCo. Khóa dùng đúng tên thuộc tính JX (lifemax_v, allres_p, enhancehit_rate…) như dòng trang bị.
"use strict";

const NGHE = [];
const NGUON = new Map();
function dangKy(ten, fn) { NGHE.push([ten, fn]); }
function nguonCs(ten, fn) { NGUON.set(ten, fn); }
const p5 = (h) => { h.ace = h.ace || {}; const S = (h.ace.p5 = h.ace.p5 && typeof h.ace.p5 === "object" ? h.ace.p5 : {}); return S; };
function baoTin(h, tin) {
  if (!h || !tin || !tin.length) return;
  h.ace = h.ace || {};
  h.ace.p5Tin = [...(Array.isArray(h.ace.p5Tin) ? h.ace.p5Tin : []), ...tin.map(String)].slice(-30);
}
function phat(h, loai, d, opt = {}) {
  if (!h) return [];
  const tin = [];
  for (const [ten, f] of NGHE) {
    try { const r = f(h, loai, d || {}); if (Array.isArray(r) && r.length) tin.push(...r); }
    catch (e) { console.error(`[p5] ${ten} lỗi khi nghe ${loai}:`, e && e.message); }
  }
  if (!opt.noTinh) tinhCs(h);
  baoTin(h, tin);
  return tin;
}
function phatDs(h, ds) {
  if (!h) return [];
  const tin = [];
  for (const x of Array.isArray(ds) ? ds : []) if (Array.isArray(x)) tin.push(...phat(h, x[0], x[1], { noTinh: true }));
  tinhCs(h);
  return tin;
}
function tinhCs(h) {
  if (!h) return [];
  const m = new Map();
  for (const [ten, f] of NGUON) {
    let ds = [];
    try { ds = f(h) || []; } catch (e) { console.error(`[p5] nguồn chỉ số ${ten} lỗi:`, e && e.message); }
    for (const r of ds) {
      if (!Array.isArray(r) || typeof r[0] !== "string") continue;
      const v = +r[1] || 0; if (!v) continue;
      const k = r[0] + "|" + (r[2] | 0);
      m.set(k, (m.get(k) || 0) + v);
    }
  }
  h.ace = h.ace || {};
  h.ace.xb = [...m].map(([k, v]) => { const [a, b] = k.split("|"); return b !== "0" ? [a, v, +b] : [a, v]; });
  return h.ace.xb;
}
function layTin(h) {
  const t = h && h.ace && h.ace.p5Tin;
  if (!Array.isArray(t) || !t.length) return null;
  h.ace.p5Tin = [];
  return t;
}
module.exports = { dangKy, nguonCs, phat, phatDs, tinhCs, layTin, baoTin, p5 };
