// Thú cưng — Bạn Đồng Hành (anh Khoai 11/12/2026 — phần 5, mục 4). Nguồn chuẩn JX 9.0 (jxser_v9, chỉ đọc):
//   script/petsys/*.lua (head, common, petcard, levelup, feed, transferexp, summon, feature, name, delete, lang), settings/petsys/levelup.txt,
//   pet_skill_def.txt, feature.txt, activitysys/config/44 (điểm thăng cấp mỗi ngày), vng_event/item/pet (Nhân Sinh Đơn / Thần Hoàn).
// Luật JX9:
//   - Tạo: dùng "Thiệp đồng hành" (6,1,3453) khi Trùng Sinh 2 cấp ≥ 150 (hoặc TS ≥ 3); mỗi nhân vật 1 bạn đồng hành; hình ngẫu nhiên nhóm 1;
//     kỹ năng ngẫu nhiên 1 trong 4 (Tăng Trọng Kích 30 %, Tăng Kỹ Năng Công Kích 10 %, Tăng Kháng Tất Cả 30 %, Hóa Giải Sát Thương 30 %).
//   - 3 loại điểm (cộng dồn, thăng cấp KHÔNG trừ, xóa bạn đồng hành vẫn giữ):
//       Thăng cấp: +1 mỗi hoạt động / ngày (8 hoạt động — common.lua EVENT_LIST); Tăng trưởng: cho ăn Táo / Mía / Bắp / Khoai lang +2
//       (mỗi loại 4 lần / ngày, +1.000.000 kinh nghiệm); Tu luyện: truyền 50 triệu kinh nghiệm (cần có ≥ 60 triệu), 25 lần / ngày, +1.
//   - Thăng cấp (levelup.txt, tối đa cấp 20): đủ 3 loại điểm theo bảng + tiêu Thuốc tăng trưởng (6,1,3454) theo bảng, tỉ lệ thành công theo bảng.
//     Lên cấp 2: thuộc tính khởi điểm (sức / thân / sinh / nội 5–10, sinh lực / nội lực 200–250); các cấp khác cộng thêm 1–5 / 10–50.
//   - Kỹ năng theo cấp (pet_skill_def.txt): từ cấp 10 trọng kích; 11 tăng kỹ năng 5 % …; 12 kháng tất cả 3 % …; cấp 20: 2 / 20 / 12 / 4.
//   - Đổi ngoại hình: 5 tiền đồng, chọn trong nhóm hình theo cấp (cấp 1–10: nhóm 1, 11–20: nhóm 2). Đổi tên: 5 tiền đồng.
//   - Gọi ra chỉ ở 7 thành + thôn (MapList), rời bản đồ đó thì tự thu về.
// Bản Node:
//   - Thuộc tính + kỹ năng bạn đồng hành cộng vào chủ (nguồn chỉ số p5 "thuCung"), như bạn đồng hành JX9.
//   - 8 hoạt động lấy điểm thăng cấp: Tống Kim ≥ 3000 điểm, Vượt Ải qua ải 10, Viêm Đế qua ải 6, Dã Tẩu 10 lần (giữ); Trồng 5 cây Thiên Lộc ->
//     Phong Lăng Độ cập bờ; Tín Sứ -> Long Môn Tiêu Cục giao tiêu; Năng động 40 (giữ); Kiếm Gia Mê Cung ải 2 -> Anh Hùng Tháp qua tầng 2.
//   - Trái cây (JX9 rơi từ cây Thiên Lộc): Node không có cây -> mỗi lần cập bờ Phong Lăng Độ / xong Dã Tẩu được 1 trái ngẫu nhiên (≤ 5 trái / ngày).
//   - Thiệp đồng hành / Thuốc tăng trưởng (JX9 bán ở Kỳ Trân Các) và "tiền đồng": đổi bằng Xu — cau-hinh.json p5.thuCung.
//   - Hình: NPC JX9 feature.txt (npcs.txt NpcResType: boss018 Cổ Bách …) — trình duyệt vẽ đi theo người (src/game/hdxoyo.js ThuCung).
// Thao tác: /api/viem-de { hd: "tc", viec } — mở từ dòng "Bạn Đồng Hành" ở bảng nhiệm vụ / dùng Thiệp đồng hành, trái cây.
"use strict";
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const HQ = () => require("./hoi-quan.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, soVn } = M;
const dong = ["Đóng", null];
const THIEP = "ace:ms:3453", THUOC = "ace:ms:3454";
const TRAI = { "ace:ms:3455": "Trái táo", "ace:ms:3456": "Mía", "ace:ms:3457": "Bắp", "ace:ms:3458": "Khoai lang" };

const GOC = {
  gia: { [THIEP]: 100, [THUOC]: 10 }, // Xu
  doiHinh: 5, doiTen: 5, doiKn: 20, // Xu
  capToiDa: 20, buocHinh: 5, minTs: 0, minCap: 80,
  traiNgay: 8, traiDiem: 2, traiKn: 1000000, traiRoiNgay: 15,
  truyenCan: 20000000, truyenTru: 10000000, truyenNgay: 25,
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" ? { ...a[k], ...v } : v; return o; };
const C = () => tron(tron(GOC, (N.CFG.p5 && N.CFG.p5.thuCung) || {}), N.CFG.thuCung || {}); // F10 → Cấu hình → thuCung (đọc lúc dùng); p5.thuCung cũ vẫn nhận

// bảng solo 20–30 ngày: [thăng cấp, tăng trưởng, tu luyện, thuốc, tỉ lệ %] để lên cấp i+1 (dòng 0 = cấp 1)
const BANG = [[0, 0, 0, 0, 0],
  [8, 16, 25, 1, 100], [16, 32, 50, 1, 100], [24, 48, 75, 1, 100], [32, 64, 100, 1, 95], [40, 80, 125, 2, 95],
  [48, 96, 150, 2, 95], [56, 112, 175, 2, 90], [64, 128, 200, 2, 90], [76, 152, 240, 3, 90], [88, 176, 280, 3, 85],
  [100, 200, 320, 3, 85], [112, 224, 360, 4, 85], [124, 248, 400, 4, 80], [136, 272, 440, 4, 80], [152, 304, 480, 5, 80],
  [168, 336, 520, 5, 80], [184, 368, 560, 5, 75], [200, 400, 600, 6, 75], [220, 440, 650, 6, 75]];
// trị từng cấp 1..20 của 4 kỹ năng (scale ngay từ cấp 1)
const KN = [
  { ten: "Tăng Trọng Kích", k: "enhancehit_rate", aid: 227, tl: 30, v: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 5], dv: "%" },
  { ten: "Tăng Kỹ Năng Công Kích", k: "skill_enhance", aid: 243, tl: 10, v: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22], dv: "%" },
  { ten: "Tăng Kháng Tất Cả", k: "allres_p", aid: 0, tl: 30, v: [1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 12, 14], dv: "%" },
  { ten: "Hóa Giải Sát Thương", k: "block_rate", aid: 226, tl: 30, v: [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6], dv: "%" },
];
// settings/petsys/feature.txt (nhóm, tên, npc JX9) + npcs.txt NpcResType
const HINH = [
  [1, "Cổ Bách", 566, "boss018"], [1, "Bạch Doanh Doanh", 742, "boss007"], [1, "Yên Hiểu Trái", 744, "boss023"], [1, "Hà Nhân Ngã", 745, "boss013"],
  [1, "Tuyền Cơ Tử", 747, "boss017"], [1, "Lận Hạo Thiên", 2185, "boss130"], [2, "Huyền Giác Đại Sư", 740, "boss003"], [2, "Đường Bất Nhiễm", 741, "boss019"],
  [2, "Hà Linh Phiêu", 568, "boss002"], [2, "Đạo Thanh Chân Nhân", 562, "boss001"], [2, "Gia Luật Tị Ly", 563, "boss011"], [2, "Nam Cung Tuyệt", 2184, "boss132"],
  [3, "Vương Tá", 739, "boss024"], [3, "Lam Y Y", 582, "boss008"], [3, "Chung Linh Tú", 567, "boss005"], [3, "Mạnh Thương Lương", 583, "boss012"],
  [3, "Thanh Liên Tử", 477, "enemy067"], [4, "Huyền Nan Đại Sư", 1365, "boss003"], [4, "Đường Phi Yến", 1366, "boss037"], [4, "Thanh Tuyệt Sư Thái", 1468, "boss004"],
  [4, "Đoan Mộc Duệ", 565, "boss015"], [4, "Từ Đại Nhạc", 1367, "boss026"],
];
const HINH_BY = new Map(HINH.map((x) => [x[2], x]));
// thuộc tính (levelup.lua): sức, thân, sinh, nội, sinh lực, nội lực
const AT = [["strength_v", "Sức mạnh"], ["dexterity_v", "Thân pháp"], ["vitality_v", "Sinh khí"], ["energy_v", "Nội công"], ["lifemax_v", "Sinh lực"], ["manamax_v", "Nội lực"]];
const AT_LEN = [[1, 5], [1, 5], [1, 5], [1, 5], [10, 50], [10, 50]];
const AT_DAU = [[5, 10], [5, 10], [5, 10], [5, 10], [200, 250], [200, 250]];
// 8 hoạt động lấy điểm thăng cấp (common.lua EVENT_LIST — bit 1..8)
const HD = [
  { ten: "Tống Kim đạt 3000 điểm tích lũy" }, { ten: "Vượt Ải: qua ải thứ 10" }, { ten: "Viêm Đế: qua ải thứ 6" },
  { ten: "Phong Lăng Độ: cập bờ (thay trồng 5 cây Thiên Lộc)" }, { ten: "Long Môn Tiêu Cục: giao tiêu (thay nhiệm vụ Tín Sứ)" },
  { ten: "Năng động đạt 40 điểm" }, { ten: "Dã Tẩu: xong 10 nhiệm vụ (không cần liên tục)" }, { ten: "Anh Hùng Tháp: qua tầng 2 (thay Kiếm Gia Mê Cung ải 2)" },
];
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const ngay = () => N.ngayVN(Date.now());

function tt(h) {
  const S = P5.p5(h);
  const T = (S.tc = S.tc && typeof S.tc === "object" ? S.tc : {});
  T.diem = T.diem && typeof T.diem === "object" ? T.diem : { tc: 0, tt: 0, tl: 0 };
  if (T.ngay !== ngay()) { T.ngay = ngay(); T.hd = 0; T.an = {}; T.truyen = 0; T.dt = 0; T.trai = 0; }
  T.an = T.an || {};
  return T;
}
const co = (T) => !!(T.pet && T.pet.cap > 0);
const tenMon = (k) => TRAI[k] || (k === THIEP ? "Thiệp đồng hành" : k === THUOC ? "Thuốc tăng trưởng" : ((N.BY.get(k) || {}).n || k).trim());
const dem = (h, k) => HQ().demVat(h, k);
const tru = (h, k, n) => HQ().truVat(h, k, n);
function cho(h, k, n) { const r = HQ().phatItem(h, k, n); if (!r.ok) loi(r.msg || "Hành trang không đủ chỗ trống!"); }

// ---------- chỉ số cộng cho chủ ----------
P5.nguonCs("thuCung", (h) => {
  const T = h.ace && h.ace.p5 && h.ace.p5.tc, p = T && T.pet; if (!p || !(p.cap > 0)) return [];
  const out = AT.map(([k], i) => [k, (p.at && p.at[i]) | 0]);
  const s = KN[(p.kn | 0) - 1]; if (s) { const v = s.v[Math.min(20, p.cap) - 1] | 0; if (v) out.push([s.k, v, s.aid]); }
  return out;
});

// ---------- điểm thăng cấp từ hoạt động (activitysys/config/44) ----------
function xongHd(h, i, tin) {
  const T = tt(h); if (!co(T)) return;
  if (T.hd & (1 << i)) return;
  T.hd |= 1 << i; T.diem.tc = (T.diem.tc | 0) + 1;
  tin.push(`Bạn Đồng Hành: ${HD[i].ten} — +1 điểm thăng cấp (${T.diem.tc}).`);
}
function roiTrai(h, tin) {
  const T = tt(h), c = C(); if (!co(T) || (T.trai | 0) >= c.traiRoiNgay) return;
  const ks = Object.keys(TRAI), k = ks[rnd(0, ks.length - 1)];
  try { cho(h, k, 1); T.trai = (T.trai | 0) + 1; tin.push(`Nhận được 1 ${TRAI[k]} (thức ăn Bạn Đồng Hành).`); } catch {}
}
P5.dangKy("thuCung", (h, loai, d) => {
  const T = tt(h); if (!co(T)) return [];
  const tin = [];
  if (loai === "tk" && (d.diem | 0) >= 3000) xongHd(h, 0, tin);
  if (loai === "va" && (d.dot | 0) >= 10) xongHd(h, 1, tin);
  if (loai === "vd" && (d.ai | 0) >= 6) xongHd(h, 2, tin);
  if (loai === "pld") { xongHd(h, 3, tin); roiTrai(h, tin); }
  if (loai === "lm") xongHd(h, 4, tin);
  if (loai === "hdn" && (d.nd | 0) >= 40) xongHd(h, 5, tin);
  if (loai === "dt") { T.dt = (T.dt | 0) + 1; if (T.dt >= 10) xongHd(h, 6, tin); roiTrai(h, tin); }
  if (loai === "aht" && (d.tang | 0) >= 2) xongHd(h, 7, tin);
  return tin;
});
// Năng động: đọc thẳng điểm hôm nay (hoat-dong-ngay.js) ở nhịp
function nhip(h) {
  const T = h && h.ace && h.ace.p5 && h.ace.p5.tc; if (!T || !co(T)) return;
  try { const S = h.hdNgay; if (S && S.ngay === ngay() && (S.nd | 0) >= 40 && !(tt(h).hd & 32)) { const tin = []; xongHd(h, 5, tin); P5.baoTin(h, tin); } } catch {}
}

// ---------- thao tác ----------
const hinhCua = (id) => HINH_BY.get(id) || HINH[0];
function veTc(T) {
  const p = T.pet; if (!p) return null;
  const x = hinhCua(p.hinh);
  return { ten: p.ten, cap: p.cap, hinh: x[3], goi: p.goi ? 1 : 0 };
}
const dkTaoChu = (c) => (c.minTs > 0 ? `Trùng Sinh ${c.minTs} cấp ${c.minCap} trở lên` : `cấp ${c.minCap} trở lên`);
function thongTin(h) {
  const T = tt(h), p = T.pet, c = C(), d = T.diem;
  const diem = `Điểm thăng cấp ${Y(d.tc | 0)} · tăng trưởng ${Y(d.tt | 0)} · tu luyện ${Y(d.tl | 0)}`;
  if (!co(T)) return `Ngươi chưa có bạn đồng hành. Dùng ${Y("Thiệp đồng hành")} (cần ${dkTaoChu(c)}) để nhận.<enter>${diem}`;
  const s = KN[(p.kn | 0) - 1], v = s ? s.v[Math.min(20, p.cap) - 1] | 0 : 0, nx = BANG[p.cap];
  return `${Y(p.ten)} — cấp ${Y(p.cap)}/${c.capToiDa} (${hinhCua(p.hinh)[1]})${p.goi ? " · đang theo" : ""}<enter>`
    + `${AT.map(([, t], i) => `${t} +${(p.at && p.at[i]) | 0}`).join(", ")}<enter>`
    + `Kỹ năng: ${s ? `${s.ten}${v ? ` +${v}${s.dv}` : " (chưa có tác dụng ở cấp này)"}` : "—"}<enter>${diem}`
    + (nx && p.cap < c.capToiDa ? `<enter>Lên cấp ${p.cap + 1}: cần ${nx[0]} / ${nx[1]} / ${nx[2]} điểm, ${nx[3]} Thuốc tăng trưởng, thành công ${nx[4]}%` : "");
}
function mo(h) {
  const T = tt(h), c = C();
  const opts = [];
  if (co(T)) {
    opts.push([T.pet.goi ? "Thu hồi bạn đồng hành" : "Gọi bạn đồng hành", "goi"], ["Thăng cấp", "lenHoi"], ["Truyền kinh nghiệm (điểm tu luyện)", "truyenHoi"],
      [`Đổi kỹ năng (${c.doiKn} Xu)`, "doiKn"], [`Đổi ngoại hình (${c.doiHinh} Xu)`, "hinh"], [`Đổi tên (${c.doiTen} Xu)`, "tenHoi"], ["Hoạt động hôm nay", "hd"], ["Thả bạn đồng hành", "xoaHoi"]);
  }
  opts.push(["Đổi Thiệp đồng hành / Thuốc tăng trưởng (Xu)", "mua"], dong);
  return { tc: veTc(T), ...say(thongTin(h), opts) };
}
function tao(h) {
  const T = tt(h), c = C(), ts = (h.ace && h.ace.trungSinh) | 0;
  if (ts < c.minTs || (ts === c.minTs && (h.lvl | 0) < c.minCap)) loi(`Cần đạt đến ${dkTaoChu(c)} mới có thể tạo bạn đồng hành`);
  if (co(T)) loi("Đã có 1 bạn đồng hành rồi, đại hiệp không thể sở hữu 2 bạn đồng hành");
  if (dem(h, THIEP) < 1) loi("Cần 1 Thiệp đồng hành");
  tru(h, THIEP, 1);
  const nhom = HINH.filter((x) => x[0] === 1), x = nhom[rnd(0, nhom.length - 1)];
  let r = Math.random() * 100, kn = 1; for (let i = 0; i < KN.length; i++) { r -= KN[i].tl; if (r < 0) { kn = i + 1; break; } }
  T.pet = { ten: x[1], hinh: x[2], res: x[3], cap: 1, kn, at: [0, 0, 0, 0, 0, 0], goi: 1 };
  P5.tinhCs(h);
  return { tin: [`Chúc mừng đại hiệp nhận được Bạn Đồng Hành ${KN[kn - 1].ten} — ${x[1]}.`], ...mo(h) };
}
function lenHoi(h) {
  const T = tt(h), p = T.pet, c = C(); if (!co(T)) loi("Chưa có bạn đồng hành");
  if (p.cap + 1 > c.capToiDa) return say("Đẳng cấp đã đến giới hạn", [["Trở lại", "mo"], dong]);
  const nx = BANG[p.cap], d = T.diem;
  if ((d.tc | 0) < nx[0] || (d.tt | 0) < nx[1] || (d.tl | 0) < nx[2]) return say(`Nâng lên 1 cấp cần ${nx[0]} điểm thăng cấp ${nx[1]} điểm tăng trưởng ${nx[2]} điểm tu luyện (đang có ${d.tc | 0} / ${d.tt | 0} / ${d.tl | 0}).`, [["Trở lại", "mo"], dong]);
  if (dem(h, THUOC) < nx[3]) return say(`Thăng cấp cần tiêu hao ${nx[3]} thuốc tăng trưởng (đang có ${dem(h, THUOC)}).`, [["Đổi Thuốc tăng trưởng", "mua"], ["Trở lại", "mo"], dong]);
  return say(`Tiêu hao ${nx[3]} thuốc tăng trưởng, có ${nx[4]}% xác suất thăng cấp, xác nhận thăng cấp?`, [["Sử dụng", "len"], ["Hủy bỏ", "mo"]]);
}
function len(h) {
  const T = tt(h), p = T.pet, c = C(); if (!co(T)) loi("Chưa có bạn đồng hành");
  if (p.cap + 1 > c.capToiDa) loi("Đẳng cấp đã đến giới hạn");
  const nx = BANG[p.cap], d = T.diem;
  if ((d.tc | 0) < nx[0] || (d.tt | 0) < nx[1] || (d.tl | 0) < nx[2]) loi("Chưa đủ điểm");
  if (dem(h, THUOC) < nx[3]) loi(`Thăng cấp cần tiêu hao ${nx[3]} thuốc tăng trưởng`);
  tru(h, THUOC, nx[3]);
  if (Math.random() * 100 >= nx[4]) return { tin: ["Nâng cấp thất bại"], ...mo(h) };
  p.cap++;
  const B = p.cap === 2 ? AT_DAU : AT_LEN, them = B.map(([a, b]) => rnd(a, b));
  p.at = (p.at || [0, 0, 0, 0, 0, 0]).map((v, i) => (v | 0) + them[i]);
  P5.tinhCs(h);
  return { tin: [`Chúc mừng đại hiệp đạt đến cấp ${p.cap}: ${AT.map(([, t], i) => `${t} +${them[i]}`).join(", ")}.`], ...mo(h) };
}
function an(h, k) {
  const T = tt(h), c = C();
  if (!TRAI[k]) loi("Không phải thức ăn");
  if (!co(T)) loi("Ngươi vẫn chưa có bạn đồng hành, không thể cho ăn");
  if ((T.an[k] | 0) >= c.traiNgay) loi(`Hôm nay không thể cho ăn ${TRAI[k]} nữa rồi`);
  if (dem(h, k) < 1) loi(`Không có ${TRAI[k]}`);
  tru(h, k, 1); T.an[k] = (T.an[k] | 0) + 1; T.diem.tt = (T.diem.tt | 0) + c.traiDiem;
  h.exp = (h.exp || 0) + c.traiKn; const lc = N.lenCap(h);
  return { tin: [`Cho ăn ${TRAI[k]}: +${c.traiDiem} điểm tăng trưởng (${T.diem.tt}), +${soVn(c.traiKn)} kinh nghiệm${lc ? ` — lên ${lc} cấp` : ""}. Hôm nay còn ${c.traiNgay - T.an[k]} lần.`] };
}
function truyen(h, xn) {
  const T = tt(h), c = C(); if (!co(T)) loi("Chưa có bạn đồng hành");
  const chu = `Chỉ có kinh nghiệm lớn hơn ${soVn(c.truyenCan)} mới có thể tăng điểm tu luyện cho bạn đồng hành, mỗi ngày chỉ tăng được ${c.truyenNgay} lần`;
  if ((h.exp || 0) < c.truyenCan || (T.truyen | 0) >= c.truyenNgay) return say(`${chu} (hôm nay đã truyền ${T.truyen | 0} lần).`, [["Trở lại", "mo"], dong]);
  if (!xn) return say(`Truyền ${soVn(c.truyenTru)} kinh nghiệm cho bạn đồng hành, nhận 1 điểm tu luyện (hôm nay ${T.truyen | 0}/${c.truyenNgay})?`, [["Truyền", "truyen"], ["Trở lại", "mo"]]);
  h.exp -= c.truyenTru; T.truyen = (T.truyen | 0) + 1; T.diem.tl = (T.diem.tl | 0) + 1;
  return { tin: [`Truyền ${soVn(c.truyenTru)} kinh nghiệm: điểm tu luyện ${T.diem.tl}.`], ...truyen(h, 0) };
}
function goi(h) {
  const T = tt(h); if (!co(T)) loi("Chưa có bạn đồng hành");
  if (T.pet.goi) { T.pet.goi = 0; return { tin: ["Đã thu hồi bạn đồng hành."], ...mo(h) }; }
  T.pet.goi = 1;
  return { tin: ["Bạn đồng hành đã ở bên cạnh bạn."], ...mo(h) };
}
function doiKn(h, n) {
  const T = tt(h), p = T.pet, c = C(); if (!co(T)) loi("Chưa có bạn đồng hành");
  const cur = p.kn | 0;
  if (n == null) return say(`Chọn kỹ năng mới cho bạn đồng hành (${c.doiKn} Xu, đang có ${h.xu | 0} Xu):`,
    [...KN.map((s, i) => [s.ten, "doiKn", i + 1]).filter(([, , id]) => id !== cur), ["Trở lại", "mo"], dong]);
  const id = n | 0, s = KN[id - 1];
  if (!s) loi("Kỹ năng không rõ");
  if (id === cur) loi("Bạn đồng hành đang dùng kỹ năng này rồi");
  if ((h.xu | 0) < c.doiKn) loi(`Không đủ ${c.doiKn} Xu`);
  h.xu -= c.doiKn; p.kn = id;
  P5.tinhCs(h);
  return { tin: [`Đổi kỹ năng thành công: ${s.ten}.`], ...mo(h) };
}
function hinh(h, b) {
  const T = tt(h), c = C(); if (!co(T)) loi("Chưa có bạn đồng hành");
  const toiDa = Math.ceil(T.pet.cap / c.buocHinh);
  if (b.n == null) return say(`Chọn ngoại quan tương ứng với đẳng cấp (${c.doiHinh} Xu, đang có ${h.xu | 0} Xu):`, [...HINH.filter((x) => x[0] <= toiDa).map((x) => [`${(x[0] - 1) * c.buocHinh + 1} - ${x[0] * c.buocHinh}: ${x[1]}`, "hinh", x[2]]), ["Trở lại", "mo"], dong]);
  const x = HINH_BY.get(b.n | 0); if (!x || x[0] > toiDa) loi("Ngoại hình chưa mở");
  if ((h.xu | 0) < c.doiHinh) loi(`Không đủ ${c.doiHinh} Xu`);
  h.xu -= c.doiHinh; T.pet.hinh = x[2]; T.pet.res = x[3];
  return { tin: ["Ngoại quan của bạn đồng hành đổi thành công."], ...mo(h) };
}
function doiTen(h, t) {
  const T = tt(h), c = C(); if (!co(T)) loi("Chưa có bạn đồng hành");
  const ten = String(t || "").replace(/[\u0000-\u001f<>]/g, "").trim();
  if (ten.length < 2 || ten.length > 16) loi("Tên dài 2–16 ký tự");
  if ((h.xu | 0) < c.doiTen) loi(`Không đủ ${c.doiTen} Xu`);
  h.xu -= c.doiTen; T.pet.ten = ten;
  return { tin: ["Thay đổi thành công tên của bạn đồng hành"], ...mo(h) };
}
function hd(h) {
  const T = tt(h);
  return say(`Mỗi hoạt động +1 điểm thăng cấp mỗi ngày:<enter>${HD.map((x, i) => `${T.hd & (1 << i) ? "✔" : "○"} ${x.ten}`).join("<enter>")}<enter>Dã Tẩu hôm nay: ${T.dt | 0}/10 · trái cây nhận hôm nay: ${T.trai | 0}/${C().traiRoiNgay}`, [["Trở lại", "mo"], dong]);
}
function mua(h, i) {
  const g = C().gia, ds = Object.entries(g);
  if (i == null) return say(`Đổi bằng Xu (đang có ${Y(h.xu | 0)} Xu):`, [...ds.map(([k, xu], j) => [`${tenMon(k)} — ${xu} Xu`, "mua", j]), ["Trở lại", "mo"], dong]);
  const [k, xu] = ds[i | 0] || []; if (!k) loi("Vật phẩm không rõ");
  if ((h.xu | 0) < xu) loi(`Cần ${xu} Xu`);
  cho(h, k, 1); h.xu -= xu;
  return { tin: [`Đổi ${xu} Xu lấy 1 ${tenMon(k)}.`], ...mua(h) };
}

const stripHtml = (s) => String(s || "").replace(/<color=?\w*>/g, "").replace(/<enter>/g, " · ");
function uiData(h) {
  const T = tt(h), p = T.pet, c = C(), ts = (h.ace && h.ace.trungSinh) | 0, hasPet = co(T);
  const s = hasPet ? KN[(p.kn | 0) - 1] : null, v = s ? s.v[Math.min(20, p.cap) - 1] | 0 : 0;
  const nx = hasPet && p.cap < c.capToiDa ? BANG[p.cap] : null;
  const hinhToiDa = hasPet ? Math.ceil(p.cap / c.buocHinh) : 1;
  return {
    co: hasPet, minTs: c.minTs, minCap: c.minCap, buocHinh: c.buocHinh, ts, lvl: h.lvl | 0,
    xu: h.xu | 0, exp: h.exp || 0,
    diem: { tc: T.diem.tc | 0, tt: T.diem.tt | 0, tl: T.diem.tl | 0 },
    thiep: dem(h, THIEP), thuoc: dem(h, THUOC),
    pet: hasPet ? {
      ten: p.ten, cap: p.cap, capToiDa: c.capToiDa,
      hinh: p.hinh, hinhTen: hinhCua(p.hinh)[1], res: p.res, goi: p.goi ? 1 : 0,
      at: AT.map(([, tenAt], i) => ({ ten: tenAt, v: (p.at && p.at[i]) | 0 })),
      kn: s ? { ten: s.ten, v, dv: s.dv } : null,
    } : null,
    knId: hasPet ? (p.kn | 0) : 0,
    knDs: KN.map((sk, i) => ({ id: i + 1, ten: sk.ten, v: sk.v[Math.min(20, hasPet ? p.cap : 1) - 1] | 0, dv: sk.dv })),
    next: nx ? { tc: nx[0], tt: nx[1], tl: nx[2], thuoc: nx[3], rate: nx[4] } : null,
    trai: Object.entries(TRAI).map(([k, t]) => ({ k, ten: t, co: dem(h, k), daAn: T.an[k] | 0, maxAn: c.traiNgay })),
    truyen: { da: T.truyen | 0, max: c.truyenNgay, can: c.truyenCan, tru: c.truyenTru },
    hd: HD.map((x, i) => ({ ten: x.ten, xong: !!(T.hd & (1 << i)) })),
    dt: T.dt | 0, traiRoi: T.trai | 0, traiRoiMax: c.traiRoiNgay,
    hinhDs: HINH.map(([nhom, t, id, res]) => ({ nhom, ten: t, id, res, mo: nhom <= hinhToiDa, capTu: (nhom - 1) * c.buocHinh + 1, capDen: nhom * c.buocHinh })),
    doiHinh: c.doiHinh, doiTen: c.doiTen, doiKn: c.doiKn,
    shop: Object.entries(c.gia).map(([k, gia], i) => ({ i, k, ten: tenMon(k), gia, co: dem(h, k) })),
  };
}
function _lam(h, b) {
  switch (b.viec) {
    case "mo": case "thoai": return mo(h);
    case "tao": return tao(h);
    case "lenHoi": return lenHoi(h);
    case "len": return len(h);
    case "an": return { ...an(h, b.k), tc: veTc(tt(h)) };
    case "truyenHoi": return truyen(h, 0);
    case "truyen": return truyen(h, 1);
    case "goi": return goi(h, b);
    case "doiKn": return doiKn(h, b.n);
    case "hinh": return hinh(h, b);
    case "tenHoi": return { hoiTen: { hd: "tc", viec: "ten", tieuDe: "Nhập tên mới" } };
    case "ten": return doiTen(h, b.t);
    case "hd": return hd(h);
    case "xoaHoi": return say("Sau khi thả, đại hiệp sẽ mất bạn đồng hành, nhưng điểm thăng cấp, tăng trưởng, tu luyện sẽ được bảo lưu, có thả không?", [["Thả", "xoa"], ["Hủy bỏ", "mo"]]);
    case "xoa": { const T = tt(h); delete T.pet; P5.tinhCs(h); return { tin: ["Đã thả bạn đồng hành."], ...mo(h) }; }
    case "mua": return mua(h, b.n);
    default: loi("Việc không rõ");
  }
}
const K = {
  ten: "tc", tde: "Bạn Đồng Hành", dang: () => null,
  lam(h, b) {
    if (b.ui) {
      if (b.viec === "mo") {
        const T = tt(h);
        return { ten: T.pet ? T.pet.ten : "Bạn Đồng Hành", tc: veTc(T), tcUi: uiData(h) };
      }
      const r = _lam(h, b);
      const T = tt(h);
      const msg = r.msg || (!r.tin && r.say ? stripHtml(r.say.text) : "");
      return { ten: T.pet ? T.pet.ten : "Bạn Đồng Hành", tc: veTc(T), ...(msg ? { msg } : {}), ...(r.tin ? { tin: r.tin } : {}), tcUi: uiData(h) };
    }
    if (b.viec === "mo") {
      const T = tt(h);
      return { ten: T.pet ? T.pet.ten : "Bạn Đồng Hành", tc: veTc(T), moUi: "tc", tcUi: uiData(h) };
    }
    const r = _lam(h, b);
    const T = tt(h);
    return { ten: T.pet ? T.pet.ten : "Bạn Đồng Hành", tc: veTc(T), ...r };
  },
};
M.dangKy(K);
module.exports = { K, C, tt, nhip, veTc, uiData, _thu: { BANG, KN, HINH } };
