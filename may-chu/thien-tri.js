// Thiên Trì Mật Cảnh — soát lại 5a (17/12, anh Khoai "làm tiếp 4 phó bản"): làm lại theo đúng server Lua JX 9.0
// (jxser_v9/server1/script/missions/tianchimijing + settings/maps/tianchimijing), trên 4 bản đồ gốc lấy từ gói XOYO
// (特殊用地\tianchimijing1–4 — dựng bằng tools/ace-pipeline/build-ace-mapcave.mjs, bản sửa đọc tệp băm _unnamed). Vị trí quái / bẫy / rương / NPC:
// assets/data/thien-tri.json (sinh bằng _claude-tmp/thientri/gen.py từ các tệp TRAPX/TRAPY gốc).
//   Tầng 1 (bản đồ 935, mê cung): vào ở 1 trong 9 cụm điểm ngẫu nhiên (floor1_enternpc.lua — cần 1 Thiên Trì Mật Lệnh). Quái Sĩ Trưởng / Ngũ Trưởng /
//     A Lý Hỹ / Sĩ Tốt / Cơ quan đặt đúng chỗ (monster1–4, skillwood). Cấm Khinh công (SetAForbitSkill 210) tới khi đem đủ Đao + Thương + Kiếm
//     (8 Rương Binh Khí — box.lua: bốc 1 trong 3, rương ẩn 180 giây) cho Ân Thế Cao Nhân (floor1_masterhand.lua) -> nhảy qua vực sang phần sau
//     của mê cung. 12 bẫy A1…G2 đưa sang "front" của bẫy cặp (a1trap.lua…). Bẫy to_floor2 -> tầng 2. Rời tầng 1: mất Đao / Thương / Kiếm,
//     khóa lại Khinh công (playerfloor1.lua OnLeaveMap).
//   Tầng 2 (936, tầng nghỉ — không đánh nhau): Chủ dược điếm, Thợ rèn, Rương chứa đồ, Người tiếp dẫn Mật Cảnh tầng 3 (tofloor3npc.lua — luật,
//     sang tầng 3, nhận thưởng vượt tầng 2 = vnextaward.lua: 2 lần / ngày, cần đã qua Ân Thế Cao Nhân, rời Mật Cảnh).
//   Tầng 3 (937–946 = 10 gian cùng bản đồ tianchimijing3; Node 1 gian): Mãnh An / Mưu Khắc / Bồ Lí Diễn đứng đúng chỗ, mỗi con +50.000
//     kinh nghiệm (monsterdeath.lua). Bẫy exit -> tầng 4.
//   Tầng 4 (947): mỗi ngày Hoàng Nhan Quảng Dương xuất hiện 1 lần vào giờ ngẫu nhiên 8:00–19:59 (bosstimer.lua), hạ được: đội người hạ
//     20 triệu kinh nghiệm + bảng rơi bossdeath.lua; bẫy qua lại khu an toàn / khu đánh (safetofight / fighttosafe — tới điểm gần nhất).
//     Người chỉ dẫn tầng 4: rời Mật Cảnh.
//   Thiên Trì Bí Bảo (tianchimijingbox.lua): mở bằng Chìa khóa Như Ý (kinh nghiệm 1–5 triệu) hoặc Chìa khóa vàng (bảng đồ).
// KHÁC GỐC: không có bản đồ 934 / Tương Dương -> người tiếp dẫn đứng ở Hội Quán, rời Mật Cảnh về Hội Quán, chết thì về thành như mọi bãi;
// Mật Lệnh JX9 chỉ có từ sự kiện -> mỗi ngày nhận 1 cái miễn phí ở người tiếp dẫn (thêm thì mua Xu — cau-hinh.json thienTri.lenhXu, 0 = không bán);
// vào theo đội: mỗi người tự vào (không kéo cả đội); món Node chưa có bỏ qua (Tu chân yếu quyết, Lễ bao Cống Hiến / Kiến Thiết / Chiến Bị,
// Xích Lân tự chọn hệ phái); Chân Nguyên Đơn (trung / đại) = 5 / 10 Chân Nguyên Đan; Huyết Long Đằng mọi cấp = Huyết Long Đằng của Node.
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const DL = require("./du-lieu.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, R, soVn } = M;
const TG = () => require("./the-gioi.js");
const V = () => require("./p5-vat.js");
const dong = ["Kết thúc đối thoại", null];
const D = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/thien-tri.json"), "utf8"));
const Z1 = D.zone.t1, Z2 = D.zone.t2, Z3 = D.zone.t3, Z4 = D.zone.t4, ZS = new Set([Z1, Z2, Z3, Z4]);
const LENH = "p5:tt:30194", BI_BAO = "p5:tt:30193", VK = ["ace:ms:2592", "ace:ms:2593", "ace:ms:2594"];
const KHOA_NY = "ace:ms:2744", KHOA_VANG = "ace:ms:30106", CNDAN = "p5:km:4134";
const VE = { z: 1010, at: [3360, 2656] }; // rời Mật Cảnh: về Hội Quán, cạnh người tiếp dẫn

const GOC = {
  cap: 90, lenhNgay: 1, lenhXu: 0, ruongGiay: 180, t3Kn: 50000,
  t2: { ngay: 2, kn: 20000000 },
  boss: { tu: 8, den: 19, tpl: 566, lv: 95, he: 3, hinh: "enemy221", mau: 30000000, songPhut: 360, kn: 20000000, tam: 640 },
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(GOC, N.CFG.thienTri || {});
const hom = () => N.ngayVN(Date.now());
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const tenK = (k) => { const x = N.BY.get(k); return x ? String(x.n || k).trim() : k; };
function kn(h, n) { if (!(n > 0)) return ""; h.exp = (h.exp || 0) + n; const len = N.lenCap(h); return `${soVn(n)} điểm kinh nghiệm${len ? ` (lên ${len} cấp)` : ""}`; }
function mon(h, k, n) { try { V().them(h, k, n); return `${n} ${tenK(k)}`; } catch { return ""; } }
const noi = (a) => a.filter(Boolean).join(", ");

// h.ace.p5.tt = { ngay, lenh (đã nhận Mật Lệnh hôm nay), kc (Ân Thế Cao Nhân đã cho dùng Khinh công), co (cờ thưởng vượt tầng 2 — vnextaward
// SetAwardFlag), t2 (số lần nhận thưởng tầng 2 hôm nay), rb { số rương: lúc mở } }
function tt(h) {
  const P = P5.p5(h), S = (P.tt = P.tt && typeof P.tt === "object" ? P.tt : {});
  if (S.ngay !== hom()) { S.ngay = hom(); S.lenh = 0; S.t2 = 0; }
  S.rb = S.rb && typeof S.rb === "object" ? S.rb : {};
  return S;
}
const choi = (tk) => { try { return TG().dangChoi(tk); } catch { return null; } };
const gan = (c, p, r) => !!c && !!p && Math.hypot(c.x - p[0], (c.y - p[1]) * 2) <= r;

// ---------- người tiếp dẫn (floor1_enternpc.lua) ----------
function moVao(h) {
  return say("Vị tiểu hiệp này, ta phát hiện trong đầm nước này có một đường mật đạo, trong mật đạo này bày bố rất nhiều cơ quan cạm bẫy, cần phải luyện tập Khinh Công đại hiệp mới có thể đi qua được, nghe đồn rằng ở đoạn cuối của mật đạo có vô số Bảo Tàng",
    [["Ta muốn tìm hiểu một chút", "hieu"], ["Nhận Thiên Trì Mật Lệnh", "lenh"], dong]);
}
const hieu = () => say("Chỗ mật đạo này hình như không có đáy, những người từ chỗ này đi vào từ trước đến nay cũng chưa có một ai mà ra được, nghe đồn rằng ở trong mật đạo này ẩn nấp rất nhiều người Kim, bọn họ rất là tàn ác, tiểu hiệp ngươi tốt nhất là tìm thêm vài người cùng nhau tổ đội để đi vào.",
  [["Đi vào mật đạo", "vao1"], ["Hay là thôi nhé", null]]);
const vao1 = () => say("Thiếu hiệp ngươi xác định vượt mật đạo một mình ư ?", [["Đúng rồi.", "vao"], ["Để ta suy nghĩ đã", null]]);
function vao(h) {
  const c = C();
  if ((h.lvl | 0) < c.cap) return say(`Mật đạo này hung hiểm lắm, đạt ${Y("cấp " + c.cap)} rồi hãy tới.`, [dong]);
  if (M.demMon(h, LENH) < 1) return { talk: [`Chỉ cần giao cho ta 1 cái ${R("Thiên Trì Mật Lệnh")} ta sẽ chỉ cho ngươi lối vào.`] };
  M.boMon(h, LENH, 1);
  const S = tt(h); S.kc = 0; S.co = 0;
  const p = rnd(rnd(D.t1.vao));
  return { di: { z: Z1, at: p }, tin: ["Đi vào Thiên Trì Mật Cảnh tầng 1 — trong mê cung cấm Khinh công, hãy tìm Rương Binh Khí."] };
}
function lenh(h) {
  const S = tt(h), c = C();
  if ((S.lenh | 0) < c.lenhNgay) { S.lenh = (S.lenh | 0) + 1; return { ...say(`Đây là ${Y("Thiên Trì Mật Lệnh")} hôm nay của ngươi.`, [["Đi vào mật đạo", "vao1"], dong]), tin: [`Nhận ${mon(h, LENH, 1)}.`] }; }
  if (!(c.lenhXu > 0)) return say("Hôm nay ngươi đã nhận Thiên Trì Mật Lệnh rồi, mai hãy quay lại.", [dong]);
  return say(`Hôm nay ngươi đã nhận rồi. Muốn thêm 1 Thiên Trì Mật Lệnh thì trả ${Y(c.lenhXu + " Xu")}.`, [["Mua 1 Thiên Trì Mật Lệnh", "lenhMua"], dong]);
}
function lenhMua(h) {
  const c = C(); if (!(c.lenhXu > 0)) loi("Không bán Thiên Trì Mật Lệnh");
  if ((h.xu | 0) < c.lenhXu) return say(`Ngươi không đủ ${c.lenhXu} Xu.`, [dong]);
  h.xu -= c.lenhXu; return { ...say("Cầm lấy.", [["Đi vào mật đạo", "vao1"], dong]), tin: [`Nhận ${mon(h, LENH, 1)} (−${c.lenhXu} Xu).`] };
}

// ---------- tầng 1: Rương Binh Khí (box.lua), Ân Thế Cao Nhân (floor1_masterhand.lua) ----------
function ruong(h, tk, n) {
  const i = n | 0, p = D.t1.ruong[i]; if (!p) loi("Rương không rõ");
  const c = choi(tk); if (!c || c.zone !== Z1 || !gan(c, p, 220)) return { tin: ["Đứng gần rương hơn."] };
  const S = tt(h), t = Date.now(), con = (S.rb[i] || 0) + C().ruongGiay * 1000 - t;
  if (con > 0) return { tin: [`Rương trống — ${Math.ceil(con / 1000)} giây nữa mới có đồ.`], ttRuong: [i, Math.ceil(con / 1000)] };
  S.rb[i] = t;
  const k = rnd(VK); V().them(h, k, 1); return { tin: [`Nhận được từ trong rương đạo cụ: ${tenK(k).replace(/\.+$/, "")}.`], ttRuong: [i, C().ruongGiay] };
}
const cao = () => say("Con đường này đứt đoạn, duy nhất chỉ có Khinh Công mới đi qua được, muốn nhận được năng lực sử dụng Khinh Công, thì hãy đi tìm Đao, Thương, Kiếm bị thất lạc của ta mang đến đây, những loại binh khí này có ở trong Rương Binh Khí trên mặt đất.",
  [["Ta đã tìm được rồi", "caoDoi"], ["Để ta suy nghĩ đã", null]]);
function caoDoi(h, tk) {
  const c = choi(tk); if (c && c.zone !== Z1) loi("Ân Thế Cao Nhân ở tầng 1 Thiên Trì Mật Cảnh");
  if (VK.some((k) => M.demMon(h, k) < 1)) return { talk: ["Ân Thế Cao Nhân: Ngươi đem đến những thứ mà ta không cần đến, ngươi muốn lừa gạt ta ư ?"] };
  for (const k of VK) M.boMon(h, k, 1);
  const S = tt(h); S.kc = 1; S.co = 1;
  // vực sau Ân Thế Cao Nhân là vách không nhảy được trên bản đồ dựng (lớp nhảy của vùng thiếu) -> đưa sang điểm truyền tống của ông như TransPlayer gốc
  return { ...say("Ha ha, tốt tốt, quả nhiên là đao binh của ta, rõ rồi, Khinh Công là sử dụng như vầy! (ngươi có thể sử dụng Khinh Công rồi)", [["Đa tạ đại hiệp", null]]), ttKc: 1, ttDi: D.t1.caoTrap[0] };
}
// rời tầng 1 (trình duyệt báo khi đổi bản đồ): mất Đao / Thương / Kiếm, khóa lại Khinh công
function roiT1(h, tk) {
  const c = choi(tk); if (c && c.zone === Z1) return { ttKc: tt(h).kc ? 1 : 0 };
  const S = tt(h); S.kc = 0;
  for (const k of VK) { const n = M.demMon(h, k); if (n > 0) M.boMon(h, k, n); }
  return { ttKc: 0 };
}

// ---------- tầng 2: Người tiếp dẫn Mật Cảnh tầng 3 (tofloor3npc.lua + vnextaward.lua) ----------
const t2 = () => say("Tiểu hiệp không ngờ ngươi lại có thể vượt được đến nơi này, đây là tầng 2 của Thiên Trì Mật Cảnh, ta có thể giúp ngươi đi vào Mật Cảnh tầng 3, có điều ngươi phải cẩn thận nhé, Mật Cảnh tầng 3 vô cùng nguy hiểm.",
  [["Giới thiệu quy tắc đi vào Thiên Trì Mật Cảnh tầng 3", "t2Luat"], ["Ta muốn đi Thiên Trì Mật Cảnh tầng 3", "t3"], ["Ta muốn nhận phần thưởng vượt qua tầng 2", "t2Thuong"],
    ["Thiên Trì Mật Cảnh đáng sợ quá, ta muốn rời khỏi Thiên Trì Mật Cảnh", "ra"], dong]);
const t2Luat = () => say("Bên trong Mật Cảnh tầng 3 cất giấu rất nhiều kho báu, tiểu hiệp ngươi tốt nhất nên tìm vài người cùng tổ đội với ngươi đi vào Mật Cảnh tầng 3, bên trong Mật Cảnh tầng 3 có 10 gian Mật Phòng, ta có thể đưa ngươi vào một gian Mật Phòng tùy ý. Trong Mật Phòng không cho phép mở <Cẩm Nang Hồi Thiên Tái Tạo> và những loại túi thuốc khác, hiệu quả đặc biệt của Tiên Thảo Lộ và những đạo cụ tăng kinh nghiệm cũng vô hiệu.",
  [["Trở về", "t2"]]);
function t3(h, tk) {
  const c = choi(tk); if (c && c.zone !== Z2) loi("Người tiếp dẫn ở tầng 2");
  return { di: { z: Z3, at: rnd(D.t3.vao) }, tin: ["Vào Mật Phòng — Thiên Trì Mật Cảnh tầng 3."] };
}
// bảng thưởng ngày (vnextaward tbAward_Daily — bốc 1 dòng theo nRate)
const T2_NGAY = [["ace:ms:3203", 5, 20], [CNDAN, 5, 20], ["ace:ms:3", 1, 5], ["ace:ms:6", 1, 5], ["ace:ms:2", 1, 5], ["ace:ms:3328", 1, 0.25], [null, 2000000, 43.95], ["ace:ms:3811", 1, 0.6], ["ace:ms:3810", 1, 0.2]];
function boc(bang) { // [k, n, nRate] — k null = kinh nghiệm n
  const tong = bang.reduce((s, r) => s + r[2], 0); let x = Math.random() * Math.max(100, tong);
  for (const r of bang) { if ((x -= r[2]) < 0) return r; } return null;
}
function t2Thuong(h) {
  const S = tt(h), c = C();
  if ((S.t2 | 0) >= c.t2.ngay) return { talk: [`Hôm nay ngươi đã nhận ${c.t2.ngay} lần phần thưởng này, không thể nhận thêm.`] };
  if (!S.co) return { talk: ["Ngươi không đủ điều kiện nhận thưởng."] };
  S.t2 = (S.t2 | 0) + 1; S.co = 0;
  const ra = [kn(h, c.t2.kn), mon(h, BI_BAO, 3), mon(h, CNDAN, 10)]; // 20 triệu + Tu chân yếu quyết (Node chưa có) + 3 Thiên Trì Bí Bảo; 2 Chân Nguyên Đơn (trung) = 10 Chân Nguyên Đan
  const r = boc(T2_NGAY); if (r) ra.push(r[0] ? mon(h, r[0], r[1]) : kn(h, r[1]));
  return { ...say("Đây là phần thưởng vượt qua tầng 2 của ngươi.", [dong]), tin: [`Thưởng vượt tầng 2 Thiên Trì Mật Cảnh: ${noi(ra)}.`] };
}
const ra = () => ({ di: VE, tin: ["Rời khỏi Thiên Trì Mật Cảnh."] });
// tầng 4: Người chỉ dẫn (wagoner.lua)
const t4 = () => say("Mỗi ngày Hoàn Nhan Quảng Dương đều luyện công ở đây, ông ta cất giữ một số lượng lớn kho báu, dục đồ Đông Sơn tái khởi, tái độ công Tống, tiểu hiệp ngươi nhất định phải đánh bại hắn.",
  [["Chỗ này đáng sợ quá, ta muốn rời khỏi nơi quỷ quái này", "ra"], dong]);

// ---------- Thiên Trì Bí Bảo (tianchimijingbox.lua) ----------
const BB_NY = [[null, 1000000, 52], [null, 2000000, 30], [null, 3000000, 10], [null, 4000000, 5], [null, 5000000, 3]];
const BB_VANG = [[CNDAN, 50, 10], [CNDAN, 100, 5], ["ace:ms:215", 10, 10], ["ace:ms:3203", 10, 5], ["ace:ms:3203", 50, 10],
  ["ace:ms:3328", 1, 1], ["ace:ms:3328", 1, 1], ["ace:ms:3328", 1, 1], ["ace:ms:3328", 1, 2], ["ace:ms:3328", 1, 0.1], ["ace:ms:3328", 1, 1],
  ["ace:pe:3499", 1, 0.01], ["ace:pe:4856", 1, 0.01], ["ace:pe:4857", 1, 0.01], ["ace:pe:3501", 1, 0.01], ["ace:pe:4860", 1, 0.01], ["ace:pe:4861", 1, 0.01], ["ace:pe:4862", 1, 0.005],
  ["ace:ms:3454", 1, 0.3], ["ace:ms:2219", 1, 0.2], ["ace:pe:3474", 1, 0.05], ["ace:pe:3478", 1, 0.05], ["ace:pe:3477", 1, 0.05],
  ["ace:ms:4452", 1, 0.16], ["ace:ms:4453", 1, 0.08], ["ace:ms:4457", 1, 0.24], ["ace:ms:4456", 1, 0.24], ["ace:ms:4458", 1, 0.24], ["ace:ms:4454", 1, 0.24], ["ace:ms:4455", 1, 0.24],
  ["ace:ms:4459", 1, 0.24], ["ace:ms:4460", 1, 0.24], ["ace:ms:2371", 1, 0.23], ["ace:ms:907", 1, 1], ["ace:ms:2126", 1, 0.2], ["ace:ms:3810", 1, 0.4],
  [null, 4000000, 23.635], [null, 5000000, 12], [null, 6000000, 7], [null, 8000000, 4], [null, 10000000, 2]];
function biBao(h) {
  if (M.demMon(h, BI_BAO) < 1) return { talk: ["Không tìm thấy Thiên Trì Bí Bảo"] };
  const a = M.demMon(h, KHOA_NY), b = M.demMon(h, KHOA_VANG);
  if (!a && !b) return say("Cần phải có Chìa Khóa Vàng hoặc Chìa Khóa Như ý mới có thể mở được Thiên Trì Bí Bảo", [["Đóng", null]]);
  return say("Sử dụng chìa khóa để mở rương:", [...(a ? [["Sử dụng Chìa khóa như ý", "biBao1"]] : []), ...(b ? [["Sử dụng Chìa khóa vàng", "biBao2"]] : []), ["Đóng", null]]);
}
function moBiBao(h, vang) {
  const khoa = vang ? KHOA_VANG : KHOA_NY;
  if (M.demMon(h, khoa) < 1) return say("Cần phải có Chìa Khóa Vàng hoặc Chìa Khóa Như ý mới có thể mở được Thiên Trì Bí Bảo", [["Đóng", null]]);
  if (M.demMon(h, BI_BAO) < 1) return say("Không tìm thấy Thiên Trì Bí Bảo", [["Đóng", null]]);
  M.boMon(h, khoa, 1); M.boMon(h, BI_BAO, 1);
  const r = boc(vang ? BB_VANG : BB_NY);
  const nhan = r ? (r[0] ? mon(h, r[0], r[1]) : kn(h, r[1])) : "";
  if (r && r[0] && vang) try { TG().thongBao(`Chúc mừng cao thủ ${h.name} đã nhận được ${tenK(r[0])} từ Thiên Trì Bí Bảo`); } catch {}
  return { tin: [nhan ? `Mở Thiên Trì Bí Bảo: nhận ${nhan}.` : "Mở Thiên Trì Bí Bảo: rương trống."] };
}

// ---------- tầng 3: mỗi con +50.000 kinh nghiệm (do.js gietQuai gọi) ----------
function giet(h, Z, id) { return Z && Z.id === Z3 ? C().t3Kn : 0; }

// ---------- tầng 4: Hoàng Nhan Quảng Dương (bosstimer.lua, bossdeath.lua) — máu chung qua boss-tg.js ----------
const TEP = path.join(DL.ROOT, "thien-tri.json");
let LICH = (() => { try { return JSON.parse(fs.readFileSync(TEP, "utf8")); } catch { return {}; } })();
const ghiLich = () => { try { fs.writeFileSync(TEP, JSON.stringify(LICH)); } catch {} };
const phutVN = () => Math.floor(((Date.now() / 60000) + 7 * 60) % 1440);
function lich() {
  const d = hom(), c = C().boss;
  if (LICH.ngay !== d) { const tu = Math.max(0, c.tu | 0), den = Math.max(tu, c.den | 0); LICH = { ngay: d, phut: (tu + Math.floor(Math.random() * (den - tu + 1))) * 60 + Math.floor(Math.random() * 60), goi: 0 }; ghiLich(); }
  return LICH;
}
function goiBoss() {
  const c = C().boss, p = D.t4.boss, L = lich(); L.goi = 1; ghiLich();
  const BTG = require("./boss-tg.js");
  BTG.goiBL([{ tpl: c.tpl, ten: "Hoàng Nhan Quảng Dương", he: c.he, lv: c.lv, bai: Z4, x: p[0], y: p[1], X: 1618, Y: 3297, mau: c.mau, songMs: c.songPhut * 60000, tt: 1, hinh: c.hinh }]);
  try { TG().thongBao("Hoàng Nhan Quảng Dương đã xuất hiện ở tầng 4 Thiên Trì Mật Cảnh!"); } catch {}
}
setInterval(() => { try { const L = lich(); if (!L.goi && phutVN() >= L.phut) goiBoss(); } catch (e) { console.error("Thiên Trì boss:", e.message); } }, 30000).unref();
// bảng rơi bossdeath.lua tbAwardForNew: mỗi dòng xét riêng theo nRate (%) — cho người kết liễu
const BOSS_ROI = [[CNDAN, 50, 90], [CNDAN, 100, 90], ["ace:ms:215", 10, 90], ["ace:ms:3203", 10, 90], ["ace:ms:3203", 50, 90],
  ["ace:ms:3328", 1, 20], ["ace:ms:3328", 1, 20], ["ace:ms:3328", 1, 20], ["ace:ms:3328", 1, 20], ["ace:ms:3328", 1, 5], ["ace:ms:3328", 1, 20],
  ["ace:pe:3499", 1, 0.1], ["ace:pe:4856", 1, 0.1], ["ace:pe:4857", 1, 0.1], ["ace:pe:3501", 1, 0.1], ["ace:pe:4860", 1, 0.1], ["ace:pe:4861", 1, 0.1], ["ace:pe:4862", 1, 0.05],
  ["ace:ms:3454", 1, 10], ["ace:ms:2219", 1, 2], ["ace:pe:3474", 1, 20], ["ace:pe:3478", 1, 5], ["ace:pe:3477", 1, 10],
  ["ace:ms:4452", 1, 7.2], ["ace:ms:4453", 1, 3.2], ["ace:ms:4457", 1, 7.2], ["ace:ms:4456", 1, 7.2], ["ace:ms:4458", 1, 7.2], ["ace:ms:4454", 1, 7.2], ["ace:ms:4455", 1, 7.2],
  ["ace:ms:4459", 1, 7.2], ["ace:ms:4460", 1, 7.2], ["ace:ms:2371", 1, 7.87], ["ace:ms:907", 1, 50], ["ace:ms:2126", 1, 15], ["ace:ms:3810", 1, 11.5]];
// boss-tg.js chet gọi: trả [{ tk, r }] — người kết liễu: đồ rơi; đội người kết liễu (ai có sát thương): 20 triệu kinh nghiệm
function chetBoss(b, keKich, xep) {
  const c = C().boss, ds = [], mon = [];
  for (const [k, n, tl] of BOSS_ROI) if (Math.random() * 100 < tl) { const o = mon.find((x) => x.k === k); if (o) o.n += n; else mon.push({ k, n }); }
  let doi = null;
  try { doi = keKich ? require("./to-doi.js").thanhVien(keKich) : null; } catch {}
  const tkDoi = new Set(doi && doi.tv ? doi.tv : []);
  for (const [tk, x] of xep) {
    const kich = tk === keKich;
    if (!kich && !tkDoi.has(tk)) continue;
    ds.push({ tk, r: { kn: c.kn, mon: kich ? mon : [], tt: 1, tenNv: x.ten } });
  }
  try { const x = keKich && b.dmg.get(keKich); if (x) TG().thongBao(`Tổ đội của ${x.ten} đã tiêu diệt thành công boss Hoàng Nhan Quảng Dương ở tầng 4 Thiên Trì Mật Cảnh!`); } catch {}
  return ds;
}

// ---------- đăng ký: /api/viem-de { hd: "ttmc", viec } ----------
M.dangKy({ ten: "ttmc", tde: "Thiên Trì Mật Cảnh", dang: () => null, lam: (h, b, tk) => {
  switch (b.viec) {
    case "mo": return moVao(h);
    case "hieu": return hieu();
    case "vao1": return vao1();
    case "vao": return vao(h);
    case "lenh": return lenh(h);
    case "lenhMua": return lenhMua(h);
    case "ruong": return ruong(h, tk, b.n);
    case "cao": return cao();
    case "caoDoi": return caoDoi(h, tk);
    case "roiT1": return roiT1(h, tk);
    case "t2": return t2();
    case "t2Luat": return t2Luat();
    case "t3": return t3(h, tk);
    case "t2Thuong": return t2Thuong(h);
    case "t4": return t4();
    case "ra": { const c = choi(tk); if (c && !ZS.has(c.zone)) loi("Ngươi không ở trong Thiên Trì Mật Cảnh"); return ra(); }
    case "biBao": return biBao(h);
    case "biBao1": return moBiBao(h, false);
    case "biBao2": return moBiBao(h, true);
    case "trangThai": { const S = tt(h); return { ttKc: S.kc ? 1 : 0, ttRb: S.rb }; }
    default: loi("Việc không rõ");
  }
} });

module.exports = { D, ZS, giet, chetBoss, goiBoss, lich, get CF() { return C(); }, _thu: { tt, boc, T2_NGAY, BB_VANG, BOSS_ROI } };
