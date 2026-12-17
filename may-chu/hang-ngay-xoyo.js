// Gói hằng ngày nhỏ theo XOYO (đề xuất 8 — bài phân tích 17/12, anh Khoai 19:05 "làm tất cả đi"). Luật lấy từ XOYO Ui/uiactivityguide/functioninfo.ini:
//   [龙儿日常] Long Nhi hằng ngày: cấp ≥ 120, mỗi ngày nhận 3 việc ngẫu nhiên — 1 giết quái ở 1 bãi, 1 nói chuyện với 1 NPC, 1 thu thập ở 1 bãi; thưởng
//              Hành Hiệp Lệnh… (XOYO: NPC nói chuyện là Bạch Dực / Tiêu Trấn / Nạp Lan Thanh Thành của Tín sứ — Node không có, dùng 3 NPC mới bên dưới)
//   [墨石老人任务] Mặc Thạch Lão Nhân: mỗi tuần tối đa 140 việc, mỗi việc +10 Thần Cơ, mỗi 20 việc (1 vòng) +20, đủ 7 vòng +100; Thần Cơ đổi đồ
//              (XOYO: "đổi được Văn Cương cấp 1" — món khóa). Việc = giết quái ở 1 bãi hợp cấp (XOYO có nhiều kiểu — Node làm 1 kiểu)
//   [龙脉任务] Long Mạch + Tàng Bảo Đồ: làm lại 17/12 theo script XOYO task/lord + task/random/treasure_head (xem phần Long Mạch bên dưới)
//   [猜灯谜] Hoa Đăng: làm lại 17/12 theo JX9 script/event/great_night/lantern (xem phần Hoa Đăng bên dưới)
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
  longMach: { cap: 80, ngay: 5, du: 3, kn: 5000000, laBanGiay: 10, tlRuong: 0.2, ruongPhut: 30 },
  khoBau: { giamDinh: 300000 },
  denLong: { tu: 19.5, den: 20, moMoiLuc: false, cap: 20, ngayMax: 30 },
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
  S.tc |= 0;
  if (S.lm && S.lm.r == null) S.lm = null; if (S.kb) S.kb = null; // Long Mạch kiểu cũ (trước khi làm lại theo XOYO)
  if (S.tbd > 0) { try { V().them(h, "ace:ms:4073", S.tbd); } catch {} } delete S.tbd; // Tàng Bảo Đồ ảo cũ -> món thật
  S.dl = S.dl || { xong: 0, chuoi: 0 };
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

// ---------- giết quái (do.js gietQuai) ----------
function giet(h, Z, cho, id) {
  if (!h || !Z) return;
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

// ---------- Long Mạch + Tàng Bảo Đồ (XOYO script/task/lord/*.lua + script/task/random/treasure_head.lua; bảng vị trí / phần thưởng: assets/data/long-mach.json) ----------
// Triều Đình Chiêu Mộ Sứ (Biện Kinh: lời bên Kim; nơi khác: lời bên Tống): cấp ≥ 80, mỗi ngày 5 lần (bỏ việc cũng tính), giao Long Mạch Đồ chỉ
// "một nơi ở <bãi>" + cho mượn La Bàn. La Bàn: 10 giây / lần, ở sai bản đồ thì kim quay loạn, đúng bản đồ thì báu hướng (8 hướng) + khoảng cách
// (trượng = ô thế giới / 6), dưới 2 trượng là "ở gần". Đào trong sai số ±9 / ±12 ô thế giới -> Long Huyệt Thạch (80/15/5%), chỗ có cờ HaveRandom có
// lúc hiện Rương thần bí. Đem đá về nộp: 5.000.000 kinh nghiệm (StackExp), xong lần thứ 3 trong ngày -> 1 Tàng Bảo Đồ (CreateTreasureMap).
// Tàng Bảo Đồ: Phó Lôi Thư giám định 300.000 lượng -> Tàng bảo đồ xác định (chỉ chỗ); đào trong sai số ±6 / ±9 ô -> PayTreasure: 45% thêm
// 25 túi tiền 5.000–12.000; rồi 45% 1 món (trea_item) / 45% boss (Node: như XOYO khi ở trạng thái phi chiến đấu — ra món) / 10% Rương cũ (trea_oldbox).
const LMD = (() => { try { return JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "assets/data/long-mach.json"), "utf8")); } catch (e) { console.error("[hang-ngay-xoyo] long-mach.json:", e.message); return { lm: [], kb: [], vat: [], ruongCu: [], ruongTB: [] }; } })();
const LA_BAN = "ace:ms:1247", TBD = "ace:ms:4073", TBD_XD = "ace:ms:4074", RUONG_CU = "ace:ms:902";
const DA_TEN = ["", "Long Huyệt Thạch (lục)", "Long Huyệt Thạch (lam)", "Long Huyệt Thạch (tử)"];
const HUONG = ["Tây Nam", "Nam", "Đông Nam", "Đông", "Đông Bắc", "Bắc", "Tây Bắc", "Tây"]; // getDirection (treasure_head.lua)
const coVat = (h, k) => { try { return V().co(h, k); } catch { return 0; } };
const botVat = (h, k, n = 1) => { try { return V().bot(h, k, n); } catch { return 0; } };
function bocTl(L) { // countArrayRate: bốc 1 dòng theo tỉ lệ, bỏ dòng Node chưa có món
  const ok = L.filter((r) => r[1] > 0 && (r[0] === "tbd" || (r[0] && N.BY.get(r[0])))); let s = 0; for (const r of ok) s += r[1];
  let x = Math.random() * s; for (const r of ok) if ((x -= r[1]) < 0) return r; return ok[ok.length - 1] || null;
}
const ngauNhien = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
// vị trí người chơi (px web của bãi) — nhịp trình duyệt (the-gioi.js dangChoi)
const viTri = (tk) => { const p = tk && TG().dangChoi(tk.ten); return p ? { z: p.zone | 0, x: +p.x || 0, y: +p.y || 0 } : null; };
// la bàn XOYO: dx, dy theo ô thế giới (1 ô = 24 px ngang, 12 px dọc ở bản đồ web)
function doHuong(p, D) {
  const wx = (D.x - p.x) / 24, wy = (D.y - p.y) / 12, deg = (Math.atan2(-wy, wx) * 180) / Math.PI;
  let i = Math.floor(deg / 45 + 4.5); if (i === 0) i = 8;
  return { huong: HUONG[i - 1], truong: Math.floor(Math.floor(Math.hypot(wx, wy)) / 6) };
}
const trongSaiSo = (p, D, sx, sy) => p && p.z === (D.z | 0) && Math.abs(D.x - p.x) <= sx * 24 && Math.abs(D.y - p.y) <= sy * 12;
// Tàng bảo đồ xác định: mỗi tấm trong túi giữ 1 chỗ (S.kbXd) — tấm có được từ nơi khác thì bốc chỗ lúc dùng
function kbDs(h) {
  const S = tt(h), n = coVat(h, TBD_XD); S.kbXd = Array.isArray(S.kbXd) ? S.kbXd : [];
  while (S.kbXd.length > n) S.kbXd.shift();
  while (S.kbXd.length < n && LMD.kb.length) S.kbXd.push(rnd(LMD.kb)[0]);
  return S.kbXd.map((r) => LMD.kb.find((x) => x[0] === r)).filter(Boolean).map(([r, z, x, y, t]) => ({ r, z, x, y, t }));
}
const laKim = (tk) => { const p = viTri(tk); return p && p.z === 37; };
const LOI_KIM = "Từ sau trận Thái Thạch, anh hùng võ lâm Đại Kim ta tổn thất nặng nề, quốc khố cạn kiệt, binh lính thiếu thốn. Nam Tống tuy cách sông mà trị, thoi thóp sống qua ngày, nhưng thật ra ngày đêm mưu tính đánh lên đất Bắc màu mỡ. Gần đây mật thám của triều ta trong đất Tống lấy được vài tấm bản đồ bí ẩn, theo thư báo về, bản đồ liên quan tới long mạch nhà Tống. Ta muốn giao bản đồ cho ngươi, nếu đào đứt long mạch nhà Tống thì khí số Nam Tống tự tan. Dẫu không được thế, bản đồ có được chẳng dễ, trong đó hẳn còn giấu nhiều bảo vật. Vì nước tận trung, xin chớ chối từ.";
const LOI_TONG = "Từ sau trận Thái Thạch, anh hùng võ lâm Nam Tống ta tổn thất nặng nề, quốc khố cạn kiệt, binh lính thiếu thốn. Giặc Kim chiếm cứ phương Bắc, hổ rình mồi, nếu không sớm chuẩn bị thì Đại Tống ta sẽ không có ngày yên. Gần đây mật thám của triều ta trong đất Kim lấy được vài tấm bản đồ bí ẩn, theo thư báo về, bản đồ liên quan tới long mạch nước Kim. Ta muốn giao bản đồ cho ngươi, nếu đào đứt long mạch nước Kim thì khí số nhà Kim tự tan. Dẫu không được thế, bản đồ có được chẳng dễ, trong đó hẳn còn giấu nhiều bảo vật. Mọi sự nhờ cả vào ngươi.";
const sx = (h) => (h.sex === 1 || h.sex === "f" || h.gioi === 1 ? "cô nương" : "thiếu hiệp");
function ruongCon(S) { const t = Date.now(); S.ruong = (Array.isArray(S.ruong) ? S.ruong : []).filter((r) => r && r.het > t); return S.ruong; }

function lmMo(h, tk, tin = []) {
  const S = tt(h), c = C().longMach, o = [];
  if ((h.lvl | 0) < c.cap) return { ...say(`Triều Đình Chiêu Mộ Sứ: Vị ${sx(h)} này, nơi có long mạch đều là chốn hoang vu hiểm trở, không đủ tu vi thì khó mà đi được, hãy đợi tới ${Y(`cấp ${c.cap}`)} rồi quay lại!`, [dong]), tin };
  let cau;
  if (S.lm) {
    cau = `Long mạch ta nhờ ngươi tìm (${Y(S.lm.t)}) tới đâu rồi?${S.lm.da ? `<enter>(Đang mang ${Y(DA_TEN[S.lm.da])})` : ""}`;
    o.push(["Ta đã tìm được long mạch đó rồi", "lmGiao"], ["Năng lực có hạn, ta không tìm ra chỗ đó", "lmBo"]);
    if (!S.lm.da) o.push(["Dùng La Bàn dò phương vị", "laBan"]);
  } else if ((S.lmN | 0) >= c.ngay) {
    cau = `Ha ha, người trẻ tuổi, hôm nay ngươi đã dò ${Y(`${c.ngay} nơi`)} long mạch rồi, thứ cần cơ duyên này không thể cưỡng cầu quá, nghỉ ngơi đi thôi!`;
  } else {
    cau = `${laKim(tk) ? LOI_KIM : LOI_TONG}<enter>Vị ${sx(h)} này, theo thiên tượng ${Y(`hôm nay ngươi còn tìm được ${c.ngay - (S.lmN | 0)} nơi long mạch`)}, còn muốn giúp nữa không?`;
    o.push(["Ta nguyện đi tìm nơi có long mạch", "lmNhan1"]);
  }
  const R = ruongCon(S); if (R.length) o.push([`Mở Rương thần bí (còn ${R.length}, cần 1 Xu thay chìa Long Mạch)`, "moRuong"]);
  if (coVat(h, TBD_XD) > 0) o.push(["Dùng La Bàn dò Tàng Bảo Đồ", "laBanKb"]);
  o.push(dong);
  return { ...say(`Triều Đình Chiêu Mộ Sứ: ${cau}<enter><color=gray>Hôm nay: nhận ${S.lmN | 0}/${c.ngay} · xong ${S.lmXong | 0} (xong ${c.du} lần được 1 Tàng Bảo Đồ)<color>`, o), tin };
}
function lmNhan1(h) {
  return say(`Triều Đình Chiêu Mộ Sứ: Rất tốt! Rất tốt! Ta thích nhất những người trẻ chịu làm việc cho đất nước như ngươi! Giờ ta đưa ngươi một tấm Long Mạch Đồ vẽ địa thế long mạch ở một nơi, vì năm tháng đã lâu nên rách nát khó nhận ra. Nhưng không sao, ta có thể cho ngươi mượn 1 cái ${Y("La Bàn")}, cầm nó là đo được phương vị đại khái của nơi trên bản đồ. Khi tìm đúng ${Y("chỗ")}, hẳn đào được 1 viên ${Y("Long Huyệt Thạch")}, mang viên ${Y("Long Huyệt Thạch")} đó về gặp ta, ta còn ${Y("trọng thưởng")}.`,
    [["Nhận Long Mạch Đồ", "lmNhan"], ["Tạm thời chưa nhận", null]]);
}
function lmNhan(h, tk) {
  const S = tt(h), c = C().longMach;
  if ((h.lvl | 0) < c.cap) loi(`Cần đạt cấp ${c.cap}`); if (S.lm) loi("Đang có Long Mạch Đồ chưa xong");
  if ((S.lmN | 0) >= c.ngay) loi(`Hôm nay đã tìm đủ ${c.ngay} nơi long mạch`); if (!LMD.lm.length) loi("Chưa có dữ liệu long mạch");
  const [r, z, x, y, t] = rnd(LMD.lm); S.lm = { r, z, x, y, t, da: 0 };
  const tin = [`Nhận Long Mạch Đồ: ${t}.`];
  if (!coVat(h, LA_BAN)) { mon(h, LA_BAN, 1); tin.push("Ngươi nhận được 1 La Bàn từ Triều Đình Chiêu Mộ Sứ!"); }
  return { ...say(`Triều Đình Chiêu Mộ Sứ: Ngươi xem tấm tàn đồ có dấu vết long mạch này, hình như nó đánh dấu nơi này ở ${Y(t)}, nhưng vị trí cụ thể thì chưa chắc, phải xem bản lĩnh của ngươi.<enter><color=gray>(Tới ${t} rồi dùng La Bàn trong túi hoặc dòng nhiệm vụ "Long Mạch" để dò hướng)<color>`, [["Dùng La Bàn ngay", "laBan"], dong]), tin };
}
function lmBo(h, xacNhan) {
  const S = tt(h); if (!S.lm) loi("Chưa nhận Long Mạch Đồ");
  if (!xacNhan) return say(`Triều Đình Chiêu Mộ Sứ: Không tìm được sao? Ngươi chưa dùng ${Y("La Bàn")} ta đưa à? Nếu thật không được thì cũng đành, việc tìm long mạch là nhờ cơ duyên.`, [["Ta thật sự bất lực", "lmBo2"], ["Để ta thử lại", null]]);
  S.lm = null; S.lmN = (S.lmN | 0) + 1;
  return { ...say("Triều Đình Chiêu Mộ Sứ: Haizz, vậy ta không ép, mong ngươi gặp nhiều may mắn trên đường giang hồ!", [dong]), tin: ["Ngươi đã hủy lần tìm long mạch này!"] };
}
function lmGiao(h, tk) {
  const S = tt(h), c = C().longMach; if (!S.lm) loi("Chưa nhận Long Mạch Đồ");
  if (!S.lm.da) return say(`Triều Đình Chiêu Mộ Sứ: Ta chỉ cần viên ${Y(`Long Huyệt Thạch ở ${S.lm.t}`)} thôi, ngươi xem có phải đưa nhầm thứ khác không?`, [dong]);
  S.lm = null; S.lmN = (S.lmN | 0) + 1; S.lmXong = (S.lmXong | 0) + 1;
  const tin = [`Nộp Long Huyệt Thạch: ${noi([kn(h, c.kn)])}.`];
  if (S.lmXong === c.du) { mon(h, TBD, 1); tin.push(`Hôm nay đã xong ${c.du} lần long mạch: nhận 1 Tàng Bảo Đồ (mang tới Phó Lôi Thư ở Ba Lăng huyện để giám định).`); }
  try { P5.phat(h, "hnx", { lm: 1 }); } catch {}
  return lmMo(h, tk, ghiHd(h, tin));
}
// La Bàn (task_lord_compass.lua): dò Long Mạch Đồ hoặc Tàng bảo đồ xác định
function laBan(h, tk, loai) {
  const S = tt(h), c = C().longMach;
  if (!coVat(h, LA_BAN)) loi("Cần có La Bàn (Triều Đình Chiêu Mộ Sứ cho mượn khi nhận Long Mạch Đồ)");
  const t = Date.now(); if (t - (S.lbLuc || 0) < c.laBanGiay * 1000) loi(`Vì giới hạn canh giờ, La Bàn mỗi lần dùng phải cách nhau ${c.laBanGiay} giây`);
  const p = viTri(tk), KB = kbDs(h);
  let D = null, ten = "";
  if (loai !== "kb" && S.lm && !S.lm.da) { D = S.lm; ten = "long mạch"; }
  else if (KB.length) { D = (p && KB.find((k) => k.z === p.z)) || KB[0]; ten = "bảo tàng"; }
  if (!D) return say(S.lm && S.lm.da ? `Đã đào được ${DA_TEN[S.lm.da]}, mang về cho Triều Đình Chiêu Mộ Sứ.` : "Không có Long Mạch Đồ hay Tàng bảo đồ xác định nào để dò.", [dong]);
  S.lbLuc = t;
  const daoV = ten === "long mạch" ? "lmDao" : "kbDao", o = [[`Đào ở đây`, daoV], dong];
  if (!p || p.z !== (D.z | 0)) return say(`Nhìn kim La Bàn nhảy loạn xạ, ngươi ${Y(`hoàn toàn chưa tới bản đồ trên ${ten === "long mạch" ? "Long Mạch Đồ" : "Tàng Bảo Đồ"}`)}.<enter>(${D.t})`, [dong]);
  const { huong, truong } = doHuong(p, D);
  return say(truong >= 2 ? `Theo hướng La Bàn chỉ, nơi ${ten} này hẳn ở phía ${Y(huong)} của ngươi, cách chừng ${Y(truong)} trượng.` : `Theo hướng La Bàn chỉ, nơi ${ten} này ${Y("đã ở gần ngươi")}.`, o);
}
function lmDao(h, tk) {
  const S = tt(h), c = C().longMach; if (!S.lm) loi("Chưa nhận Long Mạch Đồ"); if (S.lm.da) loi("Đã đào được Long Huyệt Thạch rồi");
  const p = viTri(tk);
  if (!trongSaiSo(p, S.lm, 9, 12)) return { ...say("Ngươi cầm tấm Long Mạch Đồ đào bới khắp nơi, chẳng được gì…", [dong]), tin: ["Ngươi cầm tấm Long Mạch Đồ đào bới khắp nơi, chẳng được gì…"] };
  const x = ngauNhien(1, 100); S.lm.da = x <= 80 ? 1 : x <= 95 ? 2 : 3;
  const tin = [`Một tiếng nổ vang trời, ngươi đã đào trúng một nơi long mạch ở ${S.lm.t}!`, `Ngươi cảm thấy một con phi long bay vút lên bên cạnh, để lại trên người ngươi 1 viên ${DA_TEN[S.lm.da]}.`];
  if (Math.random() < c.tlRuong) { ruongCon(S).push({ het: Date.now() + c.ruongPhut * 60000 }); tin.push(`Đào ra 1 Rương thần bí! Rương chỉ còn ${c.ruongPhut} phút — mở ở Triều Đình Chiêu Mộ Sứ (1 Xu thay chìa Long Mạch).`); }
  return { ...say(`${tin.join("<enter>")}<enter>Mang ${Y(DA_TEN[S.lm.da])} về cho Triều Đình Chiêu Mộ Sứ.`, [dong]), tin };
}
function moRuong(h, tk) {
  const S = tt(h), R = ruongCon(S); if (!R.length) loi("Không có Rương thần bí (rương đã quá hạn)"); if ((h.xu | 0) < 1) loi("Cần 1 Xu");
  const r = bocTl(LMD.ruongTB); if (!r) loi("Rương trống");
  h.xu -= 1; R.shift();
  return lmMo(h, tk, [`Mở Rương thần bí: ${mon(h, r[0], 1)}.`]);
}
// Phó Lôi Thư (treasure_head.lua CheckTreasureMap): giám định 300.000 lượng
function ploMo(h) {
  const n = coVat(h, TBD), m = coVat(h, TBD_XD), c = C().khoBau, KB = kbDs(h);
  const o = []; if (n) o.push([`Giám định Tàng Bảo Đồ (${soVn(c.giamDinh)} lượng)`, "ploGd"]);
  if (KB.length) o.push(["Xem lại Tàng bảo đồ xác định", "ploXem"]);
  o.push(dong);
  return say(`Phó Lôi Thư: Lão già mắt kém này chỉ biết đọc mấy tấm Tàng Bảo Đồ cũ thôi. Mang tới đây, ${soVn(c.giamDinh)} lượng một tấm, lão xem cho.<enter><color=gray>Trong túi: Tàng Bảo Đồ ${n} · Tàng bảo đồ xác định ${m}<color>`, o);
}
function ploGd(h) {
  const c = C().khoBau; if (!coVat(h, TBD)) return say(`Phó Lôi Thư: Ngươi nhét cái gì cho ta vậy? Ta chỉ cần ${Y("một tấm Tàng Bảo Đồ")} thôi!`, [dong]);
  if ((+h.gold || 0) < c.giamDinh) return say("Phó Lôi Thư: Ha ha… người trẻ tuổi, mang không đủ tiền thì không sao, nhưng đừng lừa lão già này. Báu vật tuyệt thế có thể vì vậy mà vô duyên với ngươi đấy!", [dong]);
  if (!LMD.kb.length) loi("Chưa có dữ liệu kho báu");
  kbDs(h); botVat(h, TBD, 1); h.gold -= c.giamDinh; mon(h, TBD_XD, 1);
  const [r, z, , , t] = rnd(LMD.kb); tt(h).kbXd.push(r);
  return { ...say(`Phó Lôi Thư: Người trẻ tuổi, nghe kỹ đây, vị trí trên tấm Tàng Bảo Đồ này là: ${Y(t)} (${tenBai(z)}).<enter><color=gray>(Tới nơi dùng La Bàn dò hướng, tới đúng chỗ thì đào)<color>`, [["Giám định tấm khác", "ploGd"], dong]), tin: [`Ngươi trả cho Phó Lôi Thư ${soVn(c.giamDinh)} lượng bạc! Nhận 1 Tàng bảo đồ xác định.`] };
}
function ploXem(h) { const KB = kbDs(h); return say(`Tàng bảo đồ xác định:<enter>${KB.map((k, i) => `${i + 1}. ${Y(k.t)} (${tenBai(k.z)})`).join("<enter>") || "(không có)"}`, [dong]); }
// đào kho báu (MapCheckTreasurePos + PayTreasure)
function kbDao(h, tk) {
  const p = viTri(tk), KB = kbDs(h); if (!KB.length) loi("Không có Tàng bảo đồ xác định");
  const D = KB.find((k) => trongSaiSo(p, k, 6, 9));
  if (!D) return { ...say("Ngươi cầm Tàng Bảo Đồ đào bới khắp nơi, chẳng được gì… Xem lại La Bàn hoặc hỏi Phó Lôi Thư ở Ba Lăng huyện.", [dong]), tin: [] };
  const S = tt(h); S.kbXd.splice(S.kbXd.indexOf(D.r), 1); botVat(h, TBD_XD, 1);
  const tin = [];
  if (ngauNhien(1, 100) <= 45) { let t = 0; for (let i = 0; i < 25; i++) t += ngauNhien(5000, 12000); tin.push(`Ngươi đào được một đống tiền lớn: ${tien(h, t)}!`); }
  const k = ngauNhien(1, 100);
  if (k <= 90) { const r = bocTl(LMD.vat); if (r) tin.push(`Ngươi đào được ${mon(h, r[0], 1)}!`); } // 45% món + 45% boss (Node chưa gọi boss — như XOYO lúc phi chiến đấu: ra món)
  else { mon(h, RUONG_CU, 1); tin.push("Ngươi đào được 1 Rương cũ (Cổ cựu bảo tương)!"); try { TG().thongBao(`Người chơi ${h.name} dùng Tàng Bảo Đồ đào được 1 Rương cũ ở ${tenBai(D.z)}!`); } catch {} }
  try { P5.phat(h, "hnx", { kb: 1 }); } catch {}
  return { ...say(tin.join("<enter>"), [dong]), tin };
}
// Rương cũ (OpenOldBox)
function ruongCu(h) {
  if (!coVat(h, RUONG_CU)) loi("Không có Rương cũ");
  const r = bocTl(LMD.ruongCu); if (!r) loi("Rương trống");
  botVat(h, RUONG_CU, 1);
  const ra = r[0] === "tbd" ? mon(h, TBD, 1) : mon(h, r[0], 1);
  if (r[2]) try { TG().thongBao(`Người chơi ${h.name} mở Rương cũ được ${ra}!`); } catch {}
  return { ...say(`Mở Rương cũ: ngươi nhận được ${Y(ra)}!`, coVat(h, RUONG_CU) ? [["Mở rương nữa", "ruongCu"], dong] : [dong]), tin: [`Ngươi nhận được ${ra}!`] };
}

// ---------- Hoa Đăng — đoán đèn lồng (JX9 script/event/great_night/lantern/lantern.lua + create_lanterns.lua; XOYO functioninfo [猜灯谜]) ----------
// XOYO: mỗi tối 19:30–20:00 hoa đăng hiện ở MỘT bản đồ ngẫu nhiên trong Thanh Thành sơn / Vũ Di sơn / Điểm Thương sơn / Hoa Sơn; bấm hoa đăng để
// đoán, đúng 3 câu liên tiếp thì có thưởng. JX9: cấp ≥ 20, mỗi ngày tối đa 30 lần nhận thưởng; bấm vào thì hoa đăng tắt (mất với mọi người); sai thì
// hỏi câu khác và đếm lại từ đầu; thưởng bốc theo tbl_odds (kinh nghiệm ×10.000 hoặc 1 món). Câu đố: zhongqiudengmi.txt (126 câu tiếng Việt của VNG).
// Vị trí hoa đăng: *_lantern.txt (assets/data/hoa-dang.json — chỉ điểm trong bản đồ Node). Trình duyệt dựng NPC hoa đăng (hdxoyo.js HoaDang).
const HDD = (() => { try { return JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "assets/data/hoa-dang.json"), "utf8")); } catch (e) { console.error("[hang-ngay-xoyo] hoa-dang.json:", e.message); return { cau: [], den: {}, thuong: [] }; } })();
const HD_BAI = [21, 193, 167, 2].filter((z) => (HDD.den[z] || []).length);
const trong = (c) => c.moMoiLuc || (gioVN() >= c.tu && gioVN() < c.den);
// bản đồ tối nay: cùng 1 bản đồ cho mọi người (bốc theo ngày)
function baiDem() { const d = hom(); let s = 0; for (const ch of String(d)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return HD_BAI.length ? HD_BAI[s % HD_BAI.length] : 0; }
const DEN = { ngay: "", tat: new Set() }; // hoa đăng đã tắt hôm nay (id = bãi*1000 + chỉ số)
function denHom() { const d = hom(); if (DEN.ngay !== d) { DEN.ngay = d; DEN.tat = new Set(); } return DEN; }
function dsDen(z) {
  const c = C().denLong; if (!trong(c) || (z | 0) !== baiDem()) return [];
  const D = denHom(); return (HDD.den[z] || []).map(([x, y], i) => [z * 1000 + i, x, y]).filter(([id]) => !D.tat.has(id));
}
const gioChu = (g) => `${Math.floor(g)}:${String(Math.round((g % 1) * 60)).padStart(2, "0")}`;
// NPC Hoa Đăng Sứ ở Hội Quán (JX9 go_lanternplace): báo giờ + đưa tới bản đồ có hoa đăng tối nay
function dlMo(h, tin = []) {
  const c = C().denLong, z = baiDem(), S = tt(h);
  const cau = `Hoa đăng chỉ thắp mỗi tối ${Y(`${gioChu(c.tu)}–${gioChu(c.den)}`)}, tối nay ở ${Y(tenBai(z))}. Bấm vào hoa đăng để đoán câu đố, đúng ${Y("3 câu liên tiếp")} sẽ có thưởng (hôm nay đã nhận ${S.dl.xong | 0}/${c.ngayMax} lần).`;
  const o = trong(c) ? [[`Đến ${tenBai(z)} tham gia Hoa Đăng`, "dlDi"], dong] : [dong];
  return { ...say(`Hoa Đăng Sứ: ${cau}`, o), tin };
}
function dlDi(h) {
  const c = C().denLong; if (!trong(c)) loi(`Hoạt động Hoa đăng chỉ diễn ra từ ${gioChu(c.tu)} đến ${gioChu(c.den)}! Xin quay lại sau nhé!`);
  const z = baiDem(), L = HDD.den[z] || []; if (!L.length) loi("Tối nay không có hoa đăng");
  const [x, y] = rnd(L); return { di: { z, at: [x + 60, y + 30] }, tin: [`Đi tới ${tenBai(z)} đoán hoa đăng.`] };
}
function hoiCau(h, dau) {
  const S = tt(h), D = S.dl; if (!HDD.cau.length) loi("Chưa có câu đố");
  let q = Math.floor(Math.random() * HDD.cau.length); if (q === D.q) q = (q + 1) % HDD.cau.length;
  const [hoi, da, dung] = HDD.cau[q], thu = da.map((t, i) => [t, i]).sort(() => Math.random() - 0.5);
  D.q = q; D.dung = thu.findIndex(([, i]) => i === dung);
  return say(`${dau}<enter>${hoi}`, [...thu.map(([t], i) => [`${"ABCD"[i]}. ${t}`, "dlDap", i]), ["Hủy bỏ", "dlHuy"]]);
}
// bấm 1 hoa đăng (n = id)
function dlDen(h, tk, id) {
  const c = C().denLong, S = tt(h);
  const L = dsDen(Math.floor((id | 0) / 1000)); if (!L.some((r) => r[0] === (id | 0))) return { ...say("Hoa đăng này đã có người đoán rồi.", [dong]), tatDen: id | 0 };
  if ((h.lvl | 0) < c.cap) return say(`Đẳng cấp thấp hơn ${c.cap}, không thể tham gia hoạt động này.`, [dong]);
  if ((S.dl.xong | 0) >= c.ngayMax) return say(`Hôm nay bạn đã đoán đúng ${c.ngayMax} lần câu đố rồi! Nhường cơ hội cho người khác đi!`, [dong]);
  denHom().tat.add(id | 0); S.dl.chuoi = 0;
  return { ...hoiCau(h, "Câu đố như sau:"), tatDen: id | 0 };
}
function bocThuong() { const v = Math.random() * 100; let s = 0; for (const r of HDD.thuong) { s += r[0]; if (s >= v) return r; } return null; }
function dlDap(h, n) {
  const S = tt(h), c = C().denLong, D = S.dl;
  if (D.dung == null) loi("Không có câu đố đang hỏi");
  const ok = (n | 0) === D.dung; D.dung = null;
  if (!ok) { D.chuoi = 0; return hoiCau(h, "Sai rồi! Xin tiếp tục!"); }
  D.chuoi = (D.chuoi | 0) + 1;
  if (D.chuoi < 3) return hoiCau(h, "Thật xuất sắc! Xin tiếp tục!");
  D.chuoi = 0; const r = bocThuong();
  if (!r) return say("Ngươi đã đáp đúng liên tục 3 câu! Tiếc là lần này hoa đăng không có quà.", [dong]); // tbl_odds cộng 99% (get_odds_award trả -1)
  D.xong = (D.xong | 0) + 1;
  const tin = [`Ngươi đã đáp đúng liên tục 3 câu! ${r[1] ? `Bạn đạt được ${kn(h, r[1] * 10000)}` : `Bạn nhận được ${mon(h, r[2], 1)}`}.`];
  try { P5.phat(h, "hnx", { dl: 1 }); } catch {}
  return { ...say("Ngươi đã đáp đúng liên tục 3 câu! Xin nhận phần thưởng!", [dong]), tin: ghiHd(h, tin) };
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
    case "lmNhan1": return lmNhan1(h);
    case "lmNhan": return lmNhan(h, tk);
    case "lmDao": return lmDao(h, tk);
    case "lmGiao": return lmGiao(h, tk);
    case "lmBo": return lmBo(h, false);
    case "lmBo2": return lmBo(h, true);
    case "laBan": return laBan(h, tk);
    case "laBanKb": return laBan(h, tk, "kb");
    case "moRuong": return moRuong(h, tk);
    case "kbDao": return kbDao(h, tk);
    case "tbd": return say("Tấm Tàng Bảo Đồ này đã rách nát, hình như chỉ có ông lão <color=yellow>Phó Lôi Thư<color> ở <color=yellow>Ba Lăng huyện<color> mới đọc được.", [dong]);
    case "ruongCu": return ruongCu(h);
    case "ploi": return ploMo(h);
    case "ploGd": return ploGd(h);
    case "ploXem": return ploXem(h);
    default: loi("Việc không rõ");
  }
});
K("ddl", "Hoa Đăng Sứ", (h, b, tk) => {
  switch (b.viec) {
    case "mo": return dlMo(h);
    case "dlDi": return dlDi(h);
    case "ds": return { dsDen: dsDen(b.z) };
    case "den": return dlDen(h, tk, b.n);
    case "dlDap": return dlDap(h, b.n);
    case "dlHuy": { tt(h).dl.dung = null; return { tin: [] }; }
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

module.exports = { giet, tt, C, _thu: { HDD, dsDen, baiDem, LMD, doHuong, trongSaiSo, kbDs, bocTl } };
