// Gói hằng ngày nhỏ theo XOYO (đề xuất 8 — bài phân tích 17/12, anh Khoai 19:05 "làm tất cả đi"). Luật lấy từ XOYO Ui/uiactivityguide/functioninfo.ini:
//   [龙儿日常] Long Nhi hằng ngày: cấp ≥ 120, mỗi ngày nhận 3 việc ngẫu nhiên — 1 giết quái ở 1 bãi, 1 nói chuyện với 1 NPC, 1 thu thập ở 1 bãi; thưởng
//              Hành Hiệp Lệnh… (XOYO: NPC nói chuyện là Bạch Dực / Tiêu Trấn / Nạp Lan Thanh Thành của Tín sứ — Node không có, dùng 3 NPC mới bên dưới)
//   [墨石老人任务] Mặc Thạch Lão Nhân: mỗi tuần tối đa 140 việc, mỗi việc +10 Thần Cơ, mỗi 20 việc (1 vòng) +20, đủ 7 vòng +100; Thần Cơ đổi đồ
//              (XOYO: "đổi được Văn Cương cấp 1" — món khóa). Việc = giết quái ở 1 bãi hợp cấp (XOYO có nhiều kiểu — Node làm 1 kiểu)
//   [龙脉任务] Long Mạch: Triều Đình Chiêu Mộ Sứ giao, tới bãi, dùng la bàn dò hướng rồi đào; tối đa 5 lần / ngày, xong 3 lần được 1 Tàng Bảo Đồ;
//              đào có lúc ra Rương thần bí (XOYO cần Chìa Long Mạch ở Kỳ Trân Các — Node: mở bằng 1 Xu)
//   Đào kho báu (dig_treasure_2024): dùng Tàng Bảo Đồ -> chỉ 1 chỗ ở 1 bãi, tới nơi đào ra kho báu
//   [猜灯谜] Đoán đèn lồng: 19:30–20:00 hoa đăng xuất hiện, đáp đúng 3 câu liên tiếp thì được thưởng (Node: Hoa Đăng ở Hội Quán, 1 lần thưởng / ngày)
// Trạng thái: h.ace.p5.hnx (h.ace trong GIU). Giết quái: do.js gietQuai gọi giet(h, Z, cho) mỗi con hợp lệ. Vị trí người chơi: the-gioi.js dangChoi
// (nhịp trình duyệt gửi). Số thưởng là của em đặt (XOYO chỉ có luật phía máy khách) — chỉnh ở cau-hinh.json hangNgayXoyo.
"use strict";
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, R, soVn } = M;
const TG = () => require("./the-gioi.js");
const XHD = () => require("./hoat-dong-ngay.js");
const V = () => require("./p5-vat.js");
const dong = ["Đóng", null];

const GOC = {
  macThach: { tuan: 140, vong: 20, tc: 10, tcVong: 20, tcHet: 100, kn: 1500000, cap: 120, gia: 100 },
  longMach: { cap: 90, ngay: 5, du: 3, gan: 170, xa: [700, 1500], tlRuong: 0.2, kn: 2000000, tien: 80000, ruong: { tien: 300000, kn: 3000000, xu: 1 } },
  khoBau: { gan: 170, kn: 4000000, tien: 500000, tlXu: 0.3, xu: 3, mon: [["ace:ms:4551", 2]] },
  denLong: { tu: 19.5, den: 20, moMoiLuc: false, kn: 5000000, tien: 200000, xu: 2, hhl: 2, choSai: 8 },
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" ? tron(a[k], v) : v; return o; };
const C = () => tron(GOC, N.CFG.hangNgayXoyo || {});
const hom = () => N.ngayVN(Date.now());
const tuan = () => M.tuanVN(Date.now());
const gioVN = () => (((Date.now() / 3600000) + 7) % 24);
const tenBai = (z) => (N.ZONES.get(z | 0) || {}).n || `bãi ${z}`;
const rnd = (a) => a[Math.floor(Math.random() * a.length)];

function tt(h) {
  const P = P5.p5(h), S = (P.hnx = P.hnx && typeof P.hnx === "object" ? P.hnx : {});
  const d = hom(), w = tuan();
  if (S.ngay !== d) { S.ngay = d; S.lmN = 0; S.lmXong = 0; S.dl = { xong: 0, chuoi: 0 }; S.mtHom = 0; }
  if (S.tuan !== w) { S.tuan = w; S.mtN = 0; }
  if (S.mt && !S.mt.loai) S.mt = null; // việc kiểu cũ (trước khi làm lại theo XOYO)
  S.tc |= 0; S.tbd |= 0; S.dl = S.dl || { xong: 0, chuoi: 0 };
  return S;
}
// bãi train hợp cấp: 4 bãi cao nhất nhân vật vào được (không bãi bản sao "goc")
function baiHopCap(h) {
  const ds = [...N.ZONES.values()].filter((Z) => N.FARM.has(Z.kind) && !Z.goc && Z.m && Z.m.length && (h.lvl | 0) >= N.capVao(Z)).sort((a, b) => b.lo - a.lo || b.hi - a.hi);
  return ds.slice(0, 4);
}
function kn(h, n) { if (!(n > 0)) return ""; h.exp = (h.exp || 0) + n; const len = N.lenCap(h); return `${soVn(n)} kinh nghiệm${len ? ` (lên ${len} cấp)` : ""}`; }
function tien(h, n) { if (!(n > 0)) return ""; h.gold = (+h.gold || 0) + n; return `${soVn(n)} lượng`; }
function xu(h, n) { if (!(n > 0)) return ""; h.xu = (h.xu | 0) + n; return `${n} Xu`; }
function hhl(h, n) { if (!(n > 0)) return ""; try { const S = XHD().tt(h), c = Math.max(0, Math.min(n, XHD().CF.hhlNgay - S.hhlNgay)); S.hhl += c; S.hhlNgay += c; return c ? `${c} Hành Hiệp Lệnh` : "Hành Hiệp Lệnh hôm nay đã đủ"; } catch { return ""; } }
function mon(h, k, n) { try { V().them(h, k, n); return `${n} ${V().ten(k)}`; } catch { const x = N.BY.get(k); if (x) { N.themChong(h, x, n); return `${n} ${x.n || k}`; } return ""; } }
const ghiHd = (h, tin) => { try { tin.push(...XHD().ghi(h)); } catch {} return tin; };
const noi = (a) => a.filter(Boolean).join(", ");

// ---------- điểm đào (Long Mạch / kho báu): chỗ quái từng chết ở bãi đó (chắc chắn đi được) ----------
const DIEM = new Map(); // zone -> [[x, y], …] (tối đa 300, mới đè cũ)
function ghiDiem(z, x, y) { if (!(x > 0 && y > 0)) return; let L = DIEM.get(z); if (!L) DIEM.set(z, (L = [])); if (L.length < 300) L.push([x, y]); else L[Math.floor(Math.random() * 300)] = [x, y]; }
const HUONG = ["Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc", "Bắc", "Đông Bắc"];
function huong(dx, dy) { const a = Math.atan2(dy * 2, dx); return HUONG[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; }
const kc = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) * 2); // như ldist (bản đồ nghiêng 2:1)
// la bàn: D = { z, x?, y? } -> câu báo + gần đủ để đào?
function laBan(D, tk, gan, xa) {
  const p = TG().dangChoi(tk.ten);
  if (!p || (p.zone | 0) !== (D.z | 0)) return { cau: `La bàn không có phản ứng. Hãy tới ${Y(tenBai(D.z))} rồi dùng lại.`, gan: false };
  if (D.x == null) {
    const L = (DIEM.get(D.z | 0) || []).filter(([x, y]) => { const d = kc(p.x, p.y, x, y); return d >= xa[0] && d <= xa[1]; });
    if (L.length) [D.x, D.y] = rnd(L);
    else { const a = Math.random() * Math.PI * 2, r = xa[0] + Math.random() * (xa[1] - xa[0]); D.x = Math.max(32, Math.round(p.x + Math.cos(a) * r)); D.y = Math.max(32, Math.round(p.y + (Math.sin(a) * r) / 2)); D.uoc = 1; }
  }
  const d = kc(p.x, p.y, D.x, D.y);
  if (d <= gan) return { cau: `Kim la bàn rung mạnh — ${Y("ngay dưới chân")}! Có thể đào được rồi.`, gan: true };
  const buoc = Math.round(d / 10) * 10;
  return { cau: `Kim la bàn chỉ về hướng ${Y(huong(D.x - p.x, D.y - p.y))}, cách khoảng ${Y(soVn(buoc))} bước.${D.uoc && d < 400 ? "<enter>(Chỗ này khó đi thì quanh quẩn gần đó rồi dùng lại — la bàn tìm chỗ khác)" : ""}`, gan: false };
}

// ---------- giết quái (do.js gietQuai) ----------
function giet(h, Z, cho, id) {
  if (!h || !Z) return;
  if (cho) ghiDiem(Z.id | 0, cho.x, cho.y);
  const P = h.ace && h.ace.p5 && h.ace.p5.hnx; if (!P) return;
  const mt = P.mt; if (mt && mt.loai === "quai" && mt.z === (Z.id | 0) && (id | 0) === mt.id && mt.n < mt.can) mt.n++;
}

// ---------- Mặc Thạch Lão Nhân (XOYO 墨石老人 — bảng việc gốc settings\task\moshi\type_N.txt trong gói XOYO, lấy theo băm tên tệp) ----------
// XOYO: cấp ≥ 120, cả ngày; mỗi lần 1 việc ngẫu nhiên trong các loại: 1 hỏi thăm NPC, 6 nộp "lệnh" của hoạt động khác, 7 mua / tìm 1 món,
// 8 hái 2 cây thuốc, 9 diệt 2 con quái chỉ định (loại 2–5 không có trong gói). Mỗi tuần tối đa 140 việc, mỗi việc +10 Thần Cơ, 20 việc là 1 vòng
// +20, đủ 7 vòng +100; Thần Cơ đổi Văn Cương phẩm cấp 1 các loại (món khóa). 2 việc đầu mỗi ngày +5 năng động (activitydetail.ini).
// Bản mình chỉ giữ những dòng có NPC / bản đồ / quái / vật phẩm trong game (bản đồ Lâm An, Thành Đô… chưa có): dòng bỏ ghi ở MT_BO.
const MT_CHAO = [ // type_1: [NPC, nơi đứng trong game]
  ["Hoàng Thành Ty Đề Điểm Quan", "Hội Quán Võ Lâm"], ["Triều Đình Chiêu Mộ Sứ", "Hội Quán Võ Lâm"], ["Võ Lâm Truyền Nhân", "Biện Kinh, Hội Quán Võ Lâm"],
  ["Nhiếp Thí Trần", "Ba Lăng huyện, Hội Quán Võ Lâm"], ["Bình Bình cô nương", "Hội Quán Võ Lâm"],
];
const MT_LENH = [ // type_6: [mã sự kiện, tên lệnh, việc]
  ["st", "Sát Thủ Chi Lệnh", "Nhiếp Thí Trần ở các thành dường như cần giúp, làm xong 1 nhiệm vụ Sát thủ sẽ có"],
  ["mc", "Hiệp Nghĩa Chi Lệnh", "Long Nhi / Hắc Bạch Sứ Giả dường như cần giúp, làm xong 1 nhiệm vụ Võ Lâm Minh Chủ sẽ có"],
  ["lm", "Long Mạch Chi Lệnh", "Triều Đình Chiêu Mộ Sứ dường như cần giúp, tìm xong 1 long mạch sẽ có"],
];
const MT_VAT = [ // type_7: [khóa, tên, gợi ý]
  ["boot:2", "Bố Ngoa", "tiệm tạp hóa"], ["boot:3", "Thiên tầng bố Ngoa", "tiệm tạp hóa"], ["boot:4", "Cát Ngoa", "tiệm tạp hóa"], ["boot:1", "Thảo Ngoa", "tiệm tạp hóa"],
  ["belt:1", "Ngưu Bì Yêu Đái", "tiệm tạp hóa"], ["belt:2", "Lang Bì Yêu Đái", "tiệm tạp hóa"], ["cuff:1", "Thanh Đồng Thủ Trạc", "tiệm tạp hóa"],
  ["potion:1", "Kim Sáng Dược (tiểu)", "dược điếm"], ["potion:2", "Kim Sáng Dược (trung)", "dược điếm"], ["potion:3", "Kim Sáng Dược (đại)", "dược điếm"],
  ["potion:6", "Ngưng Thần đan (tiểu)", "dược điếm"], ["potion:7", "Ngưng Thần đan (trung)", "dược điếm"], ["potion:8", "Ngưng Thần đan (đại)", "dược điếm"],
  ["meleeweapon:1", "Thiết Trủy thủ", "thợ rèn"], ["meleeweapon:2", "Cang Kiếm", "thợ rèn"], ["meleeweapon:21", "Thiêu Hỏa Côn", "thợ rèn"],
  ["ms:147:1", "Huyền Tinh Khoáng Thạch cấp 1", "đánh Tống Kim, long mạch hoặc giết quái ngoài dã ngoại đều có thể có"],
  ["ace:ms:197", "Thưởng Thiện lệnh", "giết quái ngoài dã ngoại có thể có"], ["ace:ms:198", "Phạt ác lệnh", "giết quái ngoài dã ngoại có thể có"],
  ["*trang", "1 món trang bị trắng hoặc xanh", "giết quái ngoài dã ngoại có thể có"],
];
const MT_HAI = { ten: "Cúc Trường Thảo", z: 37, noi: "Biện Kinh", xy: [214, 214], can: 2, hoi: 60 }; // type_8 dòng 2 (Biện Kinh 214,214) — 6 dòng kia ở thành chưa có
const MT_QUAI = [ // type_9: [id quái, tên, bãi, lời]
  [601, "Sãn Vũ", 321, "Sãn Vũ ở Trường Bạch sơn Nam gần đây chặn cướp người qua đường, thật vô pháp vô thiên, ngươi đi trừng trị 2 tên Sãn Vũ giúp ta"],
  [707, "Thần Tý", 336, "Thần Tý ở Phong Lăng độ gần đây cản trở thuyền qua sông, thật to gan, ngươi đi dẹp 2 tên Thần Tý để răn đe bọn còn lại"],
  [588, "Bôn Lôi", 319, "Bôn Lôi ở Lâm Du Quan gần đây càng lúc càng quá quắt, ngươi đi thu thập 2 tên Bôn Lôi giúp ta"],
  [20, "Nhãn Kính Mãng xà", 167, "Điểm Thương sơn gần đây rắn độc tràn lan, cắn bị thương rất nhiều người qua đường, ngươi đi giết 2 con Nhãn Kính Mãng xà"],
  [147, "Đao khách", 93, "Đao khách ở Tiến Cúc động tưởng biết chút võ mèo cào đã ức hiếp lương dân, ngươi đi trừng trị 2 tên, cảnh cáo bọn chúng"],
];
const MT_BO = "Chưa có trong game: hỏi thăm Linh Phán / Chưởng Đăng Cung Nữ / Trường Ca Môn / Thí Luyện Đường / Võ Lâm Liên Đấu quan viên, lệnh Tín sứ, Cẩm hài / Tú hài / Nga My thích, hái thuốc ở 6 thành khác, Ác Ni (Trường Giang Nguyên Đầu), Tuyết Báo (Vũ Di sơn)";
const laTrang = (o) => o && /^(meleeweapon|rangeweapon|armor|helm|boot|belt|cuff|ring|amulet|pendant):/.test(o.k) && !o.khoa && !o.dang;
function mtDem(h, T) {
  if (T.loai === "vat") return T.k === "*trang" ? (h.bag || []).filter(laTrang).length : M.demMon(h, T.k);
  return T.n | 0;
}
function mtDong(h, T) {
  const n = Math.min(mtDem(h, T), T.can), d = `(${n}/${T.can})`;
  if (T.loai === "chao") return `Thay Mặc Thạch Lão Nhân hỏi thăm ${Y(T.npc)} — ${T.noi} ${T.n ? "<color=green>(đã hỏi thăm)<color>" : ""}`;
  if (T.loai === "lenh") return `${T.viec} ${R(T.ten)}, lão cần vật này làm bằng ${T.n ? "<color=green>(đã có)<color>" : ""}`;
  if (T.loai === "vat") return `Giúp Mặc Thạch Lão Nhân mua / tìm ${Y(T.ten)} (${T.goi}) ${d}`;
  if (T.loai === "hai") return `Tới ${T.noi} (${MT_HAI.xy.join(",")}) hái ${T.can} cây ${Y(MT_HAI.ten)} ${d}`;
  return `${T.loi} ${d}`;
}
function mtMo(h, tin = []) {
  const S = tt(h), c = C().macThach, T = S.mt, o = [];
  const vong = Math.floor((S.mtN | 0) / c.vong);
  if (T && mtDem(h, T) >= T.can) o.push(["Hoàn thành việc", "mtGiao"]);
  else if (!T && (S.mtN | 0) < c.tuan) o.push(["Nhận việc", "mtNhan"]);
  if (T) o.push(["Bỏ việc này", "mtBo"]);
  o.push(["Cửa hàng Thần Cơ", "mtShop"], dong);
  const viec = T ? `Việc đang làm: ${mtDong(h, T)}` : "Chưa nhận việc.";
  return { ...say(`Mặc Thạch Lão Nhân: Lão có nhiều việc vặt cần người giúp.<enter>Tuần này đã làm ${Y(`${S.mtN | 0}/${c.tuan}`)} việc (vòng ${vong}/7) · Thần Cơ: ${Y(S.tc)}<enter>${viec}`, o), tin };
}
function mtNhan(h) {
  const S = tt(h), c = C().macThach; if ((h.lvl | 0) < c.cap) loi(`Đại hiệp cần đạt cấp ${c.cap} mới giúp được lão`);
  if (S.mt) loi("Đang có việc"); if ((S.mtN | 0) >= c.tuan) loi(`Tuần này đã làm đủ ${c.tuan} việc`);
  const loai = rnd(["chao", "lenh", "vat", "hai", "quai"]);
  let T;
  if (loai === "chao") { const [npc, noi] = rnd(MT_CHAO); T = { loai, npc, noi, can: 1, n: 0 }; }
  else if (loai === "lenh") { const [ma, ten, viec] = rnd(MT_LENH); T = { loai, ma, ten, viec, can: 1, n: 0 }; }
  else if (loai === "vat") { const [k, ten, goi] = rnd(MT_VAT); T = { loai, k, ten, goi, can: 1 }; }
  else if (loai === "hai") T = { loai, noi: MT_HAI.noi, can: MT_HAI.can, n: 0 };
  else { const [id, ten, z, l] = rnd(MT_QUAI); T = { loai, id, ten, z, tb: tenBai(z), loi: `${l} (${tenBai(z)})`, can: 2, n: 0 }; }
  T.mo = mtDong(h, T).replace(/<[^>]+>/g, "").replace(/\s*\(\d+\/\d+\)\s*$/, "").trim();
  S.mt = T;
  return mtMo(h, [`Nhận việc Mặc Thạch: ${mtDong(h, T).replace(/<[^>]+>/g, "")}`]);
}
function mtGiao(h) {
  const S = tt(h), c = C().macThach, T = S.mt; if (!T || mtDem(h, T) < T.can) loi("Việc chưa xong");
  if (T.loai === "vat") {
    if (T.k === "*trang") { const o = (h.bag || []).find(laTrang); h.bag.splice(h.bag.indexOf(o), 1); }
    else M.boMon(h, T.k, 1);
  }
  S.mt = null; S.mtN = (S.mtN | 0) + 1; S.mtHom = (S.mtHom | 0) + 1;
  let tc = c.tc; if (S.mtN % c.vong === 0) tc += c.tcVong; if (S.mtN === c.tuan) tc += c.tcHet;
  S.tc += tc;
  try { P5.phat(h, "hnx", { mt: 1 }); } catch {}
  return mtMo(h, ghiHd(h, [`Xong việc Mặc Thạch (${S.mtN}/${c.tuan}): +${tc} Thần Cơ, ${kn(h, M.knCap(h, c.kn))}.`]));
}
function mtShop(h, trang = 0) {
  const S = tt(h), c = C().macThach, L = mtHang(), tu = (trang | 0) * 8, ds = L.slice(tu, tu + 8);
  const o = ds.map(([k, t], i) => [`${t} — ${c.gia} Thần Cơ`, "mtDoi", tu + i]);
  if (tu + 8 < L.length) o.push(["Trang sau", "mtShop2", (trang | 0) + 1]);
  if (tu > 0) o.push(["Trang trước", "mtShop2", (trang | 0) - 1]);
  o.push(["Trở lại", "mtMo"], dong);
  return say(`Cửa hàng Thần Cơ — Văn Cương phẩm cấp 1 (món khóa). Đang có ${Y(S.tc)} Thần Cơ.`, o);
}
let _hang = null;
function mtHang() {
  if (_hang) return _hang;
  try { const vc = require("../assets/data/nung-luyen.json").vc; _hang = Object.entries(vc).filter(([, x]) => x.lv === 1).map(([id, x]) => [`p5:vc:${id}`, x.n]); }
  catch { _hang = [["p5:vc:1", "Thương Long Văn Cương- Giáp [Cấp 1]"]]; }
  return _hang;
}
function mtDoi(h, i) {
  const S = tt(h), c = C().macThach, x = mtHang()[i | 0]; if (!x) loi("Món không rõ");
  if (S.tc < c.gia) loi(`Cần ${c.gia} Thần Cơ`);
  const t = mon(h, x[0], 1); if (!t) loi("Không đổi được (hành trang đầy?)");
  S.tc -= c.gia;
  return { ...mtShop(h, Math.floor((i | 0) / 8)), tin: [`Đổi ${c.gia} Thần Cơ lấy ${t}.`] };
}
// hỏi thăm (trình duyệt gọi trước khi mở hội thoại NPC đó — main.js onTalk)
function mtChao(h, ten) {
  const S = tt(h), T = S.mt; if (!T || T.loai !== "chao" || T.n || T.npc !== String(ten)) loi("Không có việc hỏi thăm");
  T.n = 1;
  return { talk: [`${T.npc}: Mặc Thạch Lão Nhân vẫn khỏe chứ? Đa tạ đại hiệp đã ghé hỏi thăm, nhờ đại hiệp gửi lời ta cảm tạ lão.`], tin: ["Đã hỏi thăm thay Mặc Thạch Lão Nhân — về gặp lão để hoàn thành việc."] };
}
// hái Cúc Trường Thảo (cây ở Biện Kinh — npc-them.json vd "mtl", vdViec "hai")
const MT_CD = new Map(); // tk:cây -> lúc hái lại được
function mtHai(h, tk, cay) {
  const S = tt(h), T = S.mt;
  if (!T || T.loai !== "hai") loi(`Đây là ${MT_HAI.ten}, Mặc Thạch Lão Nhân nhờ thì mới cần hái`);
  if ((T.n | 0) >= T.can) loi("Ngươi đã thu thập đủ rồi!");
  const k = `${tk.ten}:${cay | 0}`, t = MT_CD.get(k) || 0; if (Date.now() < t) loi("Cây này vừa bị hái, chờ chút nữa mọc lại");
  MT_CD.set(k, Date.now() + MT_HAI.hoi * 1000);
  T.n = (T.n | 0) + 1;
  return { tin: [`Hái được 1 ${MT_HAI.ten} (${T.n}/${T.can})`] };
}
// nộp lệnh: sự kiện từ hoạt động khác (p5.js phat — sát thủ "st", Minh Chủ "mc", Long Mạch "hnx" { lm })
function mtLenh(h, ma) { const P = h && h.ace && h.ace.p5 && h.ace.p5.hnx, T = P && P.mt; if (T && T.loai === "lenh" && T.ma === ma && !T.n) { T.n = 1; return [`Nhận được ${T.ten} — mang về cho Mặc Thạch Lão Nhân.`]; } return []; }
try { P5.dangKy("mac-thach", (h, loai, d) => (loai === "st" && !d.mk ? mtLenh(h, "st") : loai === "mc" ? mtLenh(h, "mc") : loai === "hnx" && d.lm ? mtLenh(h, "lm") : [])); } catch {}

// ---------- Long Mạch + Tàng Bảo Đồ ----------
function lmMo(h, tk, tin = []) {
  const S = tt(h), c = C().longMach, o = [];
  let cau = "";
  if (S.lm) {
    const r = laBan(S.lm, tk, c.gan, c.xa); cau = `Đang tìm long mạch ở ${Y(tenBai(S.lm.z))}.<enter>${r.cau}`;
    if (r.gan) o.push(["Đào long mạch", "lmDao"]); o.push(["Dùng la bàn lại", "lmMo"], ["Bỏ việc này", "lmBo"]);
  } else if (S.kb) {
    const r = laBan(S.kb, tk, C().khoBau.gan, c.xa); cau = `Tàng Bảo Đồ chỉ tới ${Y(tenBai(S.kb.z))}.<enter>${r.cau}`;
    if (r.gan) o.push(["Đào kho báu", "kbDao"]); o.push(["Xem lại bản đồ", "lmMo"]);
  } else {
    cau = `Triều đình đang tìm long mạch. Mỗi ngày nhận tối đa ${c.ngay} lần (hôm nay ${S.lmN | 0}), xong ${c.du} lần được 1 Tàng Bảo Đồ.`;
    if ((S.lmN | 0) < c.ngay) o.push(["Nhận việc tìm long mạch", "lmNhan"]);
    if (S.tbd > 0) o.push([`Dùng Tàng Bảo Đồ (còn ${S.tbd})`, "kbDung"]);
  }
  if (S.ruong > 0) o.push([`Mở Rương thần bí (còn ${S.ruong}, tốn 1 Xu)`, "moRuong"]);
  o.push(dong);
  return { ...say(`Triều Đình Chiêu Mộ Sứ: ${cau}<enter>Tàng Bảo Đồ: ${Y(S.tbd)} · Long mạch hôm nay: ${S.lmXong | 0}/${c.du}<enter><color=gray>(Đang làm thì bấm dòng nhiệm vụ ở góc trái để dùng la bàn ở bất cứ đâu)<color>`, o), tin };
}
function lmNhan(h, tk) {
  const S = tt(h), c = C().longMach; if ((h.lvl | 0) < c.cap) loi(`Cần đạt cấp ${c.cap}`);
  if (S.lm || S.kb) loi("Đang có việc đào dở"); if ((S.lmN | 0) >= c.ngay) loi(`Hôm nay đã nhận đủ ${c.ngay} lần`);
  const B = baiHopCap(h); if (!B.length) loi("Chưa có bãi hợp cấp");
  S.lmN = (S.lmN | 0) + 1; { const z = rnd(B).id; S.lm = { z, tb: tenBai(z) }; }
  return lmMo(h, tk, [`Nhận việc tìm long mạch ở ${tenBai(S.lm.z)}.`]);
}
function lmDao(h, tk) {
  const S = tt(h), c = C().longMach; if (!S.lm) loi("Chưa nhận việc");
  if (!laBan(S.lm, tk, c.gan, c.xa).gan) loi("Chưa tới chỗ long mạch");
  S.lm = null; S.lmXong = (S.lmXong | 0) + 1;
  const tin = [`Đào được long mạch: ${noi([kn(h, M.knCap(h, c.kn)), tien(h, c.tien)])}.`];
  if (S.lmXong === c.du) { S.tbd++; tin.push("Xong 3 lần long mạch hôm nay: nhận 1 Tàng Bảo Đồ."); }
  if (Math.random() < c.tlRuong) { S.ruong = (S.ruong | 0) + 1; tin.push("Đào ra 1 Rương thần bí! Mở bằng 1 Xu ở Triều Đình Chiêu Mộ Sứ."); }
  try { P5.phat(h, "hnx", { lm: 1 }); } catch {}
  return lmMo(h, tk, ghiHd(h, tin));
}
function moRuong(h, tk) {
  const S = tt(h), r = C().longMach.ruong; if (!(S.ruong > 0)) loi("Không có rương"); if ((h.xu | 0) < 1) loi("Cần 1 Xu");
  h.xu -= 1; S.ruong--;
  return lmMo(h, tk, [`Mở Rương thần bí: ${noi([kn(h, M.knCap(h, r.kn)), tien(h, r.tien), xu(h, r.xu > 1 ? r.xu : 0)])}.`]);
}
function kbDung(h, tk) {
  const S = tt(h); if (!(S.tbd > 0)) loi("Không có Tàng Bảo Đồ"); if (S.lm || S.kb) loi("Đang có việc đào dở");
  const B = baiHopCap(h); if (!B.length) loi("Chưa có bãi hợp cấp");
  S.tbd--; { const z = rnd(B).id; S.kb = { z, tb: tenBai(z) }; }
  return lmMo(h, tk, [`Mở Tàng Bảo Đồ: kho báu ở ${tenBai(S.kb.z)}.`]);
}
function kbDao(h, tk) {
  const S = tt(h), c = C().khoBau; if (!S.kb) loi("Chưa mở Tàng Bảo Đồ");
  if (!laBan(S.kb, tk, c.gan, C().longMach.xa).gan) loi("Chưa tới chỗ kho báu");
  S.kb = null;
  const t = [kn(h, M.knCap(h, c.kn)), tien(h, c.tien)];
  if (Math.random() < c.tlXu) t.push(xu(h, c.xu));
  for (const [k, n] of c.mon || []) t.push(mon(h, k, n));
  try { P5.phat(h, "hnx", { kb: 1 }); } catch {}
  return lmMo(h, tk, [`Đào được kho báu: ${noi(t)}.`]);
}

// ---------- Đoán đèn lồng ----------
const CAU = [
  ["Con gì đầu dê mình ốc?", ["Con dốc", "Con dê", "Con ốc sên"], 0],
  ["Cái gì càng lau càng ướt?", ["Cái khăn lau", "Cái bàn", "Cái chổi"], 0],
  ["Cái gì của bạn nhưng người khác dùng nhiều hơn bạn?", ["Cái tên", "Cái áo", "Cái bát"], 0],
  ["Con gì không có chân mà đi khắp nơi?", ["Con tàu", "Con rắn", "Con cá"], 0],
  ["Cái gì luôn đi lên mà không bao giờ đi xuống?", ["Tuổi tác", "Mặt trời", "Khói bếp"], 0],
  ["Cây gì không lá không hoa, sáng ra mới mọc tối về đã tan?", ["Cây nấm", "Bóng nắng", "Cây nến"], 1],
  ["Cái gì có răng mà không có miệng?", ["Cái lược", "Cái chén", "Cái quạt"], 0],
  ["Cái gì đầy nước mà không ướt?", ["Đám mây", "Quả dừa", "Cái giếng"], 1],
  ["Ngày lẫn đêm đứng một chân, không ăn mà lớn, gió vần vẫn tươi. Là gì?", ["Cái cây", "Cột đèn", "Con cò"], 0],
  ["Vừa bằng hạt đỗ, ăn giỗ cả làng. Là con gì?", ["Con ruồi", "Con kiến", "Con muỗi"], 0],
  ["Thân em xưa ở bụi tre, mùa đông xếp lại mùa hè mở ra. Là gì?", ["Cái quạt nan", "Cái nón", "Cái chiếu"], 0],
  ["Mình tròn mặt trắng, đi đêm không đèn, ai cũng nhìn lên. Là gì?", ["Mặt trăng", "Ngôi sao", "Đèn lồng"], 0],
  ["Không chân mà chạy rất nhanh, không cánh mà vượt muôn ngàn non xanh?", ["Con gió", "Dòng sông", "Đám mây"], 1],
  ["Cái gì càng chia càng nhiều?", ["Niềm vui", "Tiền bạc", "Cơm"], 0],
  ["Cái gì mà đi thì nằm, đứng cũng nằm, nằm cũng nằm?", ["Bàn chân", "Con rắn", "Cái thuyền"], 0],
  ["Võ Lâm Truyền Kỳ có bao nhiêu hệ ngũ hành?", ["5", "4", "6"], 0],
  ["Môn phái nào thuộc hệ Kim?", ["Thiếu Lâm", "Nga My", "Võ Đang"], 0],
  ["Ngũ hành tương sinh: Kim sinh gì?", ["Thủy", "Mộc", "Hỏa"], 0],
  ["Ngũ hành tương khắc: Thủy khắc gì?", ["Hỏa", "Kim", "Thổ"], 0],
  ["Ngũ hành tương sinh: Mộc sinh gì?", ["Hỏa", "Thổ", "Kim"], 0],
  ["Ngũ hành tương khắc: Mộc khắc gì?", ["Thổ", "Thủy", "Kim"], 0],
  ["Đường Môn thuộc hệ ngũ hành nào?", ["Mộc", "Thổ", "Hỏa"], 0],
  ["Côn Lôn thuộc hệ ngũ hành nào?", ["Thổ", "Kim", "Thủy"], 0],
  ["Thiên Nhẫn Giáo thuộc hệ ngũ hành nào?", ["Hỏa", "Mộc", "Kim"], 0],
  ["Nga My thuộc hệ ngũ hành nào?", ["Thủy", "Hỏa", "Thổ"], 0],
  ["Tống Kim là trận chiến giữa hai phe nào?", ["Tống và Kim", "Tống và Liêu", "Kim và Mông Cổ"], 0],
  ["Rằm tháng Giêng còn gọi là tết gì?", ["Tết Nguyên Tiêu", "Tết Đoan Ngọ", "Tết Trùng Cửu"], 0],
  ["Đèn lồng thường treo nhiều nhất vào dịp nào?", ["Trung Thu", "Thanh Minh", "Đông Chí"], 0],
  ["Một năm có mấy mùa?", ["4", "3", "5"], 0],
  ["Con gì ăn lửa uống nước?", ["Con tàu hơi nước", "Con rồng", "Con đom đóm"], 0],
];
const trong = (c) => C().denLong.moMoiLuc || (gioVN() >= c.tu && gioVN() < c.den);
function dlMo(h, tin = []) {
  const S = tt(h), c = C().denLong, D = S.dl, o = [];
  const gioCau = `${Math.floor(c.tu)}:${String(Math.round((c.tu % 1) * 60)).padStart(2, "0")}–${Math.floor(c.den)}:${String(Math.round((c.den % 1) * 60)).padStart(2, "0")}`;
  if (!trong(c)) { o.push(dong); return { ...say(`Hoa Đăng: Đèn lồng chỉ thắp mỗi tối ${Y(gioCau)}. Đại hiệp hãy quay lại lúc đó.`, o), tin }; }
  if (D.xong) { o.push(dong); return { ...say("Hoa Đăng: Hôm nay đại hiệp đã giải đủ câu đố rồi, mai lại tới nhé!", o), tin }; }
  if (D.cho && Date.now() < D.cho) { o.push(dong); return { ...say(`Hoa Đăng: Vừa đoán sai, chờ ${Math.ceil((D.cho - Date.now()) / 1000)} giây rồi đoán lại nhé.`, o), tin }; }
  // câu mới (không lặp câu vừa hỏi); đáp án đảo vị trí
  let q = Math.floor(Math.random() * CAU.length); if (q === D.q) q = (q + 1) % CAU.length;
  const [hoi, da, dung] = CAU[q], thu = da.map((t, i) => [t, i]).sort(() => Math.random() - 0.5);
  D.q = q; D.dung = thu.findIndex(([, i]) => i === dung);
  thu.forEach(([t], i) => o.push([t, "dlDap", i]));
  o.push(dong);
  return { ...say(`Hoa Đăng: Đáp đúng ${Y("3 câu liên tiếp")} sẽ có thưởng (đang đúng ${D.chuoi | 0}/3).<enter><color=yellow>${hoi}<color>`, o), tin };
}
function dlDap(h, n) {
  const S = tt(h), c = C().denLong, D = S.dl;
  if (!trong(c) || D.xong || D.dung == null) loi("Đèn lồng chưa có câu đố");
  const ok = (n | 0) === D.dung; D.dung = null;
  if (!ok) { D.chuoi = 0; D.cho = Date.now() + c.choSai * 1000; return dlMo(h, ["Đoán sai rồi! Phải đoán lại từ đầu."]); }
  D.chuoi = (D.chuoi | 0) + 1;
  if (D.chuoi < 3) return dlMo(h, [`Đúng rồi! (${D.chuoi}/3)`]);
  D.xong = 1;
  try { P5.phat(h, "hnx", { dl: 1 }); } catch {}
  return { ...say("Hoa Đăng: Giỏi lắm! Đây là phần thưởng của đại hiệp.", [dong]), tin: ghiHd(h, [`Đoán đèn lồng đúng 3 câu: ${noi([kn(h, M.knCap(h, c.kn)), tien(h, c.tien), xu(h, c.xu), hhl(h, c.hhl)])}.`]) };
}

// ---------- đăng ký NPC ----------
function K(ten, tde, lam) { M.dangKy({ ten, tde, dang: () => null, lam }); }
K("mtl", "Mặc Thạch Lão Nhân", (h, b, tk) => {
  switch (b.viec) {
    case "mo": case "mtMo": return mtMo(h);
    case "mtNhan": return mtNhan(h);
    case "mtGiao": return mtGiao(h);
    case "mtBo": { const S = tt(h); S.mt = null; return mtMo(h, ["Đã bỏ việc."]); }
    case "mtShop": return mtShop(h);
    case "mtShop2": return mtShop(h, b.n);
    case "chao": return mtChao(h, b.ten);
    case "hai": return mtHai(h, tk, b.n);
    case "mtDoi": return mtDoi(h, b.n);
    default: loi("Việc không rõ");
  }
});
K("lmh", "Triều Đình Chiêu Mộ Sứ", (h, b, tk) => {
  switch (b.viec) {
    case "mo": case "lmMo": return lmMo(h, tk);
    case "lmNhan": return lmNhan(h, tk);
    case "lmDao": return lmDao(h, tk);
    case "lmBo": { const S = tt(h); S.lm = null; return lmMo(h, tk, ["Đã bỏ việc tìm long mạch."]); }
    case "moRuong": return moRuong(h, tk);
    case "kbDung": return kbDung(h, tk);
    case "kbDao": return kbDao(h, tk);
    default: loi("Việc không rõ");
  }
});
K("ddl", "Hoa Đăng", (h, b) => {
  switch (b.viec) {
    case "mo": return dlMo(h);
    case "dlDap": return dlDap(h, b.n);
    default: loi("Việc không rõ");
  }
});

// ---------- Kiếm Hiệp Bảo Điển (hoat-dong-ngay.js HD): đếm lượt hôm nay ----------
const homNay = (h) => { const P = h.ace && h.ace.p5 && h.ace.p5.hnx; return P && P.ngay === hom() ? P : null; };
const HD_THEM = [
  ["mtl", "Mặc Thạch Lão Nhân", (h) => { const P = homNay(h); return P ? P.mtHom | 0 : 0; }, [[1, 5, 0], [2, 5, 0]], { kn: 1500000, tien: 50000, knHM: 3000000, xu: 1 }],
  ["lmh", "Long Mạch", (h) => { const P = homNay(h); return P ? P.lmXong | 0 : 0; }, [[3, 10, 2]], null],
  ["ddl", "Đoán đèn lồng", (h) => { const P = homNay(h); return P && P.dl ? P.dl.xong | 0 : 0; }, [[1, 5, 1]], null],
];
try { const L = XHD().HD; for (const x of HD_THEM) if (!L.some((y) => y[0] === x[0])) L.push(x); } catch (e) { console.error("[hang-ngay-xoyo] không gắn được vào Kiếm Hiệp Bảo Điển:", e.message); }

module.exports = { giet, tt, C, CAU, _thu: { laBan, DIEM, baiHopCap } };
