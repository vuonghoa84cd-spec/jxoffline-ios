// Đổi môn phái (Tín vật môn phái ms:1670 / ace:ms:1670 — NPC môn phái & Lễ Quan / Lãnh Ngạo Thần)
// - Đổi sang 1 trong 10 môn phái, tự cập nhật ngũ hành nhân vật, giữ nguyên cấp kỹ năng 90/120
// - Yêu cầu mặc định: cấp 120+, 1 Tín vật môn phái, hồi 7 ngày/lần
"use strict";

const TIN_VAT = "ms:1670";
const TIN_VAT_KEYS = ["ms:1670", "ace:ms:1670"];
const PHAI = [
  { id: 0, key: "shaolin",   ten: "Thiếu Lâm",  he: 0, gioi: null },
  { id: 1, key: "tianwang",  ten: "Thiên Vương", he: 0, gioi: null },
  { id: 2, key: "tangmen",   ten: "Đường Môn",  he: 1, gioi: null },
  { id: 3, key: "wudu",      ten: "Ngũ Độc",    he: 1, gioi: null },
  { id: 4, key: "emei",      ten: "Nga My",     he: 2, gioi: null },
  { id: 5, key: "cuiyan",    ten: "Thúy Yên",   he: 2, gioi: null },
  { id: 6, key: "gaibang",   ten: "Cái Bang",   he: 3, gioi: null },
  { id: 7, key: "tianren",   ten: "Thiên Nhẫn", he: 3, gioi: null },
  { id: 8, key: "wudang",    ten: "Võ Đang",    he: 4, gioi: null },
  { id: 9, key: "kunlun",    ten: "Côn Lôn",    he: 4, gioi: null },
  { id: 10, key: "huashan",   ten: "Hoa Sơn",    he: 2, gioi: null },
  { id: 11, key: "wuhuntang", ten: "Vũ Hồn",     he: 3, gioi: null },
  { id: 12, key: "xiaoyao",   ten: "Tiêu Dao",   he: 4, gioi: null },
  { id: 13, key: "yangmen",   ten: "Dương Môn",  he: 0, gioi: null },
];
const HE_TEN = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];

const loi = (m, code = 400) => { const e = new Error(m); e.code = code; throw e; };

function cf() {
  try {
    const c = (require("./do.js").NOI.CFG || {}).doiPhai || {};
    return { cap: Math.max(10, (+c.cap) || 120), ngay: Math.max(0, c.ngay != null ? +c.ngay : 7) };
  } catch { return { cap: 120, ngay: 7 }; }
}

function demTinVat(h) {
  return (h.bag || []).reduce((s, o) => s + (o && TIN_VAT_KEYS.includes(o.k) ? ((o.n | 0) || 1) : 0), 0);
}

function timTinVat(h) {
  return (h.bag || []).find((o) => o && TIN_VAT_KEYS.includes(o.k) && (o.n || 1) >= 1) || null;
}

function truTinVat(h) {
  const it = timTinVat(h);
  if (!it) return false;
  it.n = (it.n || 1) - 1;
  if (it.n <= 0) { const idx = h.bag.indexOf(it); if (idx >= 0) h.bag.splice(idx, 1); }
  return true;
}

function tomTat(h) {
  if (!h) return null;
  const C = cf();
  const msCon = h.dpLuc ? Math.max(0, (h.dpLuc + C.ngay * 86400000) - Date.now()) : 0;
  return {
    cap: C.cap,
    ngay: C.ngay,
    coTinVat: !!timTinVat(h),
    conGio: Math.ceil(msCon / 3600000),
    dpV: h.dpV | 0,
  };
}

function lam(h, b, key, tkTen) {
  const viec = String((b && b.viec) || "xem");
  const C = cf();
  if (viec === "xem" || viec === "tt") {
    const cu = PHAI.find((p) => String(p.id) === String(h.fac) || p.key === String(h.fac) || p.key === String(h.facKey));
    return {
      ok: 1,
      dp: tomTat(h),
      ds: PHAI,
      dsPhai: PHAI,
      hienTai: cu ? cu.ten : (h.fac || "Chưa gia nhập"),
      coTinVat: demTinVat(h),
      soLan: h.dpV | 0,
      cap: C.cap,
    };
  }

  if (viec === "doi" || viec === "nhap" || viec === "roi") {
    const lvl = (h.lvl | 0) || (h.lv | 0) || 1;
    if (lvl < C.cap) loi(`Cần đạt cấp ${C.cap} trở lên mới có thể đổi môn phái!`);
    const msCon = h.dpLuc ? Math.max(0, (h.dpLuc + C.ngay * 86400000) - Date.now()) : 0;
    if (msCon > 0) loi(`Còn ${Math.ceil(msCon / 3600000)} giờ nữa mới có thể đổi môn phái tiếp!`);

    const target = PHAI.find((p) => String(p.id) === String(b.phai) || p.key === String(b.phai));
    if (!target) loi("Môn phái muốn đổi sang không hợp lệ.");
    if (h.fac != null && (String(h.fac) === String(target.id) || String(h.fac) === target.key)) {
      loi(`Bạn đang thuộc môn phái ${target.ten} rồi!`);
    }
    if (target.gioi && h.sex && h.sex !== target.gioi) {
      loi(`${target.ten} chỉ nhận đệ tử giới tính ${target.gioi === "m" ? "nam" : "nữ"}!`);
    }
    if (!timTinVat(h)) loi("Cần có 1 Tín vật môn phái (ms:1670) trong hành trang!");

    truTinVat(h);
    const cu = PHAI.find((p) => String(p.id) === String(h.fac) || p.key === String(h.fac));
    h.fac = typeof h.fac === "string" ? target.key : target.id;
    h.facKey = target.key;
    h.series = target.he;
    h.dpV = (h.dpV | 0) + 1;
    h.dpLuc = Date.now();
    delete h.doiPhai;

    return {
      ok: 1,
      dp: tomTat(h),
      phai: { fac: h.fac, facKey: h.facKey, series: h.series, dpV: h.dpV },
      msg: `Đổi môn phái thành công${cu ? ` từ ${cu.ten}` : ""} sang ${target.ten} (hệ ${HE_TEN[target.he]})! Cấp chiêu 90/120 được bảo lưu.`,
    };
  }
  loi("Tác vụ Đổi môn phái không hợp lệ.");
}

module.exports = { lam, tomTat, TIN_VAT, PHAI };
