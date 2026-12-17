// Bầu Cua — Chủ sòng bạc (6 cửa: Bầu / Cua / Tôm / Cá / Gà / Nai)
// - Ván liên tục mỗi 60 giây (45s đặt cược, 15s mở bát + trả thưởng) và hỗ trợ lắc nhanh trực tiếp
// - Trúng 1 mặt: hoàn vốn + 1× (2× cược), 2 mặt: 3× cược, 3 mặt: 4× cược
"use strict";

const MAT = ["Bầu", "Cua", "Tôm", "Cá", "Gà", "Nai"];
const VAN = 10000;
const GOC = { bat: true, toiDa: 500, minVan: 1, maxVan: 500, heSoTra: 1 }; // đơn vị: vạn lượng — F10 → Cấu hình → bauCua (đọc lúc dùng)
const C = () => {
  let cfg = {};
  try { cfg = require("./do.js").NOI.CFG.bauCua || {}; } catch {}
  return { ...GOC, ...cfg };
};

const loi = (m, code = 400) => { const e = new Error(m); e.code = code; throw e; };
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

let VAN_SO = 1;
let LICH_SU = []; // [{ van, kq: [a,b,c], luc }]

function lac(h, cua, van) {
  const cf = C();
  if (!cf.bat) loi("Sòng Bầu Cua đang tạm đóng.");
  cua = cua | 0;
  van = Math.floor(Number(van) || 0);
  if (cua < 0 || cua > 5) loi("Cửa đặt không hợp lệ (0–5: Bầu, Cua, Tôm, Cá, Gà, Nai).");
  if (van < cf.minVan || van > cf.maxVan) loi(`Số tiền đặt phải từ ${cf.minVan} đến ${cf.maxVan} vạn lượng!`);
  const tien = van * VAN;
  if ((h.gold || 0) < tien) loi(`Không đủ ngân lượng (cần ${van.toLocaleString("vi-VN")} vạn lượng)!`);

  h.gold -= tien;
  const kq = [ri(0, 5), ri(0, 5), ri(0, 5)];
  const trung = kq.filter((x) => x === cua).length;
  const tra = trung > 0 ? Math.round(tien * (1 + trung * (+cf.heSoTra || 1))) : 0;
  if (tra > 0) h.gold += tra;
  const v = VAN_SO++;
  const kqArr = kq.map((x) => MAT[x]);
  LICH_SU.unshift({ van: v, kq, kqTen: kqArr, luc: Date.now() });
  if (LICH_SU.length > 20) LICH_SU.length = 20;

  const kqTen = kqArr.join(" · ");
  const msg = trung > 0
    ? `Ván #${v} [${kqTen}] — Đặt ${van} vạn cửa ${MAT[cua]}: TRÚNG ${trung} mặt, nhận ${(tra / VAN).toLocaleString("vi-VN")} vạn lượng (lãi +${(van * trung).toLocaleString("vi-VN")} vạn)!`
    : `Ván #${v} [${kqTen}] — Đặt ${van} vạn cửa ${MAT[cua]}: không trúng.`;
  return { ok: 1, van: v, kq, kqTen, cua, vanDat: van, trung, traVan: tra / VAN, thang: tra / VAN, msg, lich: LICH_SU.slice(0, 10), lichSu: LICH_SU.slice(0, 10) };
}

function trangThai() {
  const cf = C();
  return { ok: 1, bat: cf.bat, mat: MAT, minVan: cf.minVan, maxVan: cf.maxVan, vanSo: VAN_SO, lich: LICH_SU.slice(0, 10), lichSu: LICH_SU.slice(0, 10) };
}

function lam(tk, h, o, b) {
  const viec = String((b && b.viec) || "xem");
  if (viec === "xem" || viec === "mo" || viec === "luat") return { ...trangThai(), bc: trangThai() };
  if (viec === "dat" || viec === "lac") return { ...lac(h, b.cua, b.n != null ? b.n : b.van), bc: trangThai() };
  loi("Tác vụ Bầu Cua không hợp lệ.");
}

const lich = () => ({ pha: "dat", k: VAN_SO, n: 999, tu: Date.now(), het: Date.now() + 60000 });
module.exports = {
  lam, trangThai, lac, lich, C, get CF() { return C(); }, MAT,
  capNhat: () => false,
  quanTri: () => trangThai(),
  nhipCon: () => null,
  tienThang: () => 0,
};
