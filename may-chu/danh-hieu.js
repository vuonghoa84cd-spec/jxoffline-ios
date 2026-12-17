"use strict";
const fs = require("fs");
const path = require("path");

const TITLES_PATH = path.join(__dirname, "..", "assets/data/ace-titles.json");
const DATA = (() => {
  try { return JSON.parse(fs.readFileSync(TITLES_PATH, "utf8")); }
  catch { return { titles: [], gfx: {} }; }
})();
const BY_ID = new Map((DATA.titles || []).map((t) => [t.id | 0, t]));

// Lộ trình Danh hiệu 6 bậc theo Danh Vọng (mọi danh hiệu có thuộc tính ngoài Thành Tựu & Trùng Sinh)
const TIER_DEFS = [
  { bac: 1, ten: "Bậc 1 · Nhập Môn", muc: [
    [183, 500], [208, 600], [362, 800], [3002, 800],
  ]},
  { bac: 2, ten: "Bậc 2 · Cao Thủ", muc: [
    [184, 1500], [209, 1500], [203, 1800], [207, 1800], [105, 2000], [106, 2000], [199, 2000], [300, 2500],
  ]},
  { bac: 3, ten: "Bậc 3 · Hào Kiệt", muc: [
    [202, 4000], [206, 4000], [210, 4500], [185, 5000], [3012, 5000], [201, 5500], [205, 5500], [198, 6000],
  ]},
  { bac: 4, ten: "Bậc 4 · Tông Sư", muc: [
    [186, 8000], [211, 8500], [3005, 9000], [3004, 10000], [200, 11000], [204, 12000],
    [327, 12000], [328, 12000], [329, 12000], [330, 12000], [331, 12000], [332, 12000], [335, 14000],
  ]},
  { bac: 5, ten: "Bậc 5 · Chí Tôn", muc: [
    [187, 18000], [3010, 20000], [3011, 20000], [3001, 24000],
  ]},
  { bac: 6, ten: "Bậc 6 · Đỉnh Phong", muc: [
    [3003, 32000], [3008, 38000], [3000, 42000], [3009, 45000],
  ]},
];

const LADDER_MAP = new Map();
const LADDER_LIST = [];
for (const td of TIER_DEFS) {
  for (const [id, cost] of td.muc) {
    LADDER_MAP.set(id, { id, bac: td.bac, bacTen: td.ten, cost });
    LADDER_LIST.push({ id, bac: td.bac, bacTen: td.ten, cost });
  }
}

function giaCua(tOrId) {
  const id = typeof tOrId === "object" ? (tOrId.id | 0) : (tOrId | 0);
  if (!id) return { loai: "none", cost: 0, bac: 0, bacTen: "" };
  if (id >= 5001 && id <= 5005) return { loai: "ts", reqTs: id - 5000, cost: 0, bac: 0, bacTen: "Trùng Sinh" };
  if (id >= 5101 && id <= 5105) return { loai: "tt", cost: 0, bac: 0, bacTen: "Thành Tựu" };
  const row = LADDER_MAP.get(id);
  if (row) return { loai: "dv", cost: row.cost, bac: row.bac, bacTen: row.bacTen };
  const t = typeof tOrId === "object" ? tOrId : BY_ID.get(id);
  if (!t) return { loai: "unknown", cost: 0, bac: 0, bacTen: "" };
  const hasAttrs = !!(t.attrs && Object.keys(t.attrs).length > 0);
  if (hasAttrs) return { loai: "dv", cost: 1500, bac: 2, bacTen: "Bậc 2 · Cao Thủ" };
  if (t.gfx) return { loai: "dv", cost: 300, bac: 0, bacTen: "Vòng Sáng Trang Trí" };
  return { loai: "free", cost: 0, bac: 0, bacTen: "Danh Hiệu Chữ" };
}

function ensureStore(h) {
  if (!h) return [];
  h.ace = h.ace || {};
  if (!Array.isArray(h.ace.dhSoHuu)) h.ace.dhSoHuu = [];
  // Giữ tương thích nhân vật cũ: danh hiệu đang mang trước bản cập nhật tự động được tính là đã sở hữu
  const cur = h.ace.titleId | 0;
  if (cur > 0 && !h.ace.dhSoHuu.includes(cur)) h.ace.dhSoHuu.push(cur);
  h.danhVong = Math.max(0, h.danhVong | 0);
  h.ace.danhVong = h.danhVong;
  return h.ace.dhSoHuu;
}

function ttDhOf(h) {
  const a = h && h.ace && h.ace.p5 && h.ace.p5.tt && h.ace.p5.tt.dh;
  if (Array.isArray(a)) return a;
  const b = h && h.thanhTuu && h.thanhTuu.dh;
  return Array.isArray(b) ? b : [];
}

function daMoKhoa(h, id) {
  id = id | 0;
  if (!id) return true;
  const g = giaCua(id);
  if (g.loai === "free") return true;
  if (g.loai === "ts") return ((h && h.ace && h.ace.trungSinh) | 0) >= g.reqTs;
  if (g.loai === "tt") return ttDhOf(h).includes(id);
  const own = ensureStore(h);
  return own.includes(id);
}

function trangThai(h) {
  const own = ensureStore(h);
  const dv = Math.max(0, h ? (h.danhVong | 0) : 0);
  const curId = (h && h.ace && h.ace.titleId) | 0;
  const loTrinh = LADDER_LIST.map((x) => ({
    ...x,
    owned: daMoKhoa(h, x.id),
    du: dv >= x.cost,
  }));
  return {
    ok: 1,
    dv,
    curId,
    soHuu: [...own],
    loTrinh,
    tsCap: (h && h.ace && h.ace.trungSinh) | 0,
    ttDh: [...ttDhOf(h)],
  };
}

function lam(h, b) {
  if (!h) return { ok: 0, msg: "Chưa có nhân vật." };
  ensureStore(h);
  const viec = String((b && b.viec) || "trangthai");
  if (viec === "trangthai") return trangThai(h);

  const id = (b && b.id) | 0;
  if (viec === "doi") {
    const t = BY_ID.get(id);
    if (!t) return { ok: 0, msg: "Không tìm thấy danh hiệu này." };
    const g = giaCua(t);
    if (g.loai === "ts") return { ok: 0, msg: `Danh hiệu "${t.name}" tự mở khóa khi Trùng Sinh lần ${g.reqTs}.` };
    if (g.loai === "tt") return { ok: 0, msg: `Danh hiệu "${t.name}" mở khóa qua Thành Tựu.` };
    if (daMoKhoa(h, id)) {
      if (b.mang) h.ace.titleId = id;
      return { ok: 1, msg: `Bạn đã sở hữu danh hiệu "${t.name}".`, ...trangThai(h) };
    }
    const dv = h.danhVong | 0;
    if (dv < g.cost) {
      return { ...trangThai(h), ok: 0, msg: `Không đủ Danh Vọng: cần ${g.cost.toLocaleString("vi-VN")} (đang có ${dv.toLocaleString("vi-VN")}).` };
    }
    h.danhVong = dv - g.cost;
    h.ace.danhVong = h.danhVong;
    h.ace.dhSoHuu.push(id);
    if (b.mang !== false) h.ace.titleId = id;
    return {
      ok: 1,
      msg: `Đổi thành công danh hiệu "${t.name}" (-${g.cost.toLocaleString("vi-VN")} Danh Vọng${b.mang !== false ? ", đã trang bị" : ""})!`,
      ...trangThai(h),
    };
  }

  if (viec === "chon") {
    if (id === 0) {
      h.ace.titleId = 0;
      return { ok: 1, msg: "Đã gỡ danh hiệu.", ...trangThai(h) };
    }
    const t = BY_ID.get(id);
    if (!t) return { ok: 0, msg: "Không tìm thấy danh hiệu này." };
    if (!daMoKhoa(h, id)) {
      const g = giaCua(t);
      if (g.loai === "ts") return { ok: 0, msg: `Cần Trùng Sinh lần ${g.reqTs} để dùng danh hiệu "${t.name}".` };
      if (g.loai === "tt") return { ok: 0, msg: `Cần hoàn thành Thành Tựu tương ứng để dùng "${t.name}".` };
      return { ok: 0, msg: `Chưa mở khóa "${t.name}" (cần đổi bằng ${g.cost.toLocaleString("vi-VN")} Danh Vọng).` };
    }
    h.ace.titleId = id;
    return { ok: 1, msg: `Đã chọn danh hiệu: ${t.name}`, ...trangThai(h) };
  }

  return { ok: 0, msg: "Thao tác danh hiệu không hợp lệ." };
}

module.exports = { lam, trangThai, daMoKhoa, giaCua, TIER_DEFS, LADDER_LIST };
