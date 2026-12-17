// Trùng Sinh 6 – 7 (anh Khoai 11/12/2026 — phần 5, mục 14). Nguồn chuẩn JX 9.0 (jxser_v9, chỉ đọc):
//   settings/task/metempsychosis/translife.txt (dòng LEVEL 200 — Node chỉ cho trùng sinh ở cấp 200: TS6 MAGICPOINT 20 / PROP 100 / RESIST 0 /
//     SKILLLIMIT 0; TS7 20 / 100 / 0 / 1), script/task/metempsychosis/task_head.lua (NTRANSLIFE_MAX 7), translife_6.lua, translife_7.lua,
//     translife_7_config.lua, item/wulinren_xinfeng.lua, item/fengye.lua, npc/npc_beidou.lua, npc/npcdeath_beidou_boss.lua, global/translife.lua,
//     skill/wuzhuanjineng.lua (Càn Khôn Vô Lượng 6 / 7 chuyển: chí mạng 4 / 5), skill/7zhuanjineng.lua + settings/skills.txt 1556–1581.
// TS6 (translife_6.lua):
//   - nhận 6 nhiệm vụ khi đã Trùng Sinh 5 và cấp ≥ 150 (tbTaskLimit {5, 150}); mỗi nhiệm vụ đếm sự kiện sau khi nhận; đủ số thì nộp. Thiếu thì
//     nộp Phục Sinh Hoàn (ace:ms:3558) thay — chỉ khi CHƯA đủ (đủ rồi mà dùng hoàn: TASK_DONT_NEED_ITEM).
//   - Bảng JX9 -> Node (Node không có cây Thiên Lộc / bảo rương Tống Kim, Vượt Ải: thay bằng hoạt động Node có — ghi rõ ở báo cáo):
//       Trồng cây Thiên Lộc 800 (30 hoàn)          -> Hoàn thành nhiệm vụ Dã Tẩu 800 lần (30 hoàn)
//       Tống Kim ≥ 4000 điểm, 40 trận (200)         -> giữ (điểm trận của Node)
//       Viêm Đế qua ải 6, 60 lần (200)              -> giữ
//       Vượt Ải qua ải 20, 60 lần (200)             -> giữ (Node 28 ải)
//       Phong Lăng Độ có diệt Thủy tặc, 60 (200)   -> cập bờ Bắc có hạ Thủy tặc trên thuyền
//       Mở bảo rương bằng Chìa khóa vàng 2000 (1500)-> mở Viêm Đế Bí Bảo bằng Chìa khóa vàng (Node chỉ có rương này)
//   - Trùng sinh: Trùng Sinh 5, cấp 200, xong cả 6, 1 Ngọc Chuyển Sinh (ace:ms:3557), cởi hết trang bị (như lần 1–5 của Node). Không mất tiền.
//   - Thưởng: +100 tiềm năng, +20 điểm kỹ năng vĩnh viễn; Càn Khôn Vô Lượng (6 chuyển) = chí mạng 4 % (JX9 đổi 1343 -> 1344).
// TS7 (translife_7.lua):
//   1. Hỏi Võ Lâm Truyền Nhân: nhận "Võ Lâm Truyền Nhân Tín Phong" (ace:ms:4487).
//   2. Dùng Tín Phong ngoài vùng an toàn ở bản đồ cho phép (g_tbMapWhiteList) -> gọi Bắc Đẩu Lão Nhân (chiến đấu, cấp 95, 10 phút; 10 phút mới
//      gọi lại). Hạ được (chỉ người gọi / đồng đội) -> hiện Bắc Đẩu Lão Nhân (đối thoại) 5 phút; nói chuyện: nộp Tín Phong, nhận "Phong Hiệt" (4479).
//   3. Sau khi có Phong Hiệt: hoạt động rơi 7 trang bí quyết (4480–4486): Tống Kim ≥ 3000 điểm 10 %, Viêm Đế qua ải 10 5 %, Vượt Ải ải cuối 5 %,
//      Phong Lăng Độ 5 %, Kiếm Gia Mê Cung 5 % (Node: Ngũ Hành Trận), Long Môn Tiêu Cục 5 %, cây Thiên Lộc 0,5 % (Node: Dã Tẩu).
//   4. Phong Hiệt + 7 trang -> "Bí quyết Trùng Sinh 7 – Hoàn chỉnh bản" (4477) (JX9: dùng Phong Hiệt; Node: ở hội thoại này).
//   5. Trùng sinh: Trùng Sinh 6 cấp 200, 1 "7 Chuyển Chuyển Sinh Ngọc" (4476) + 1 Hoàn chỉnh bản, chọn 1 thuộc tính bỏ qua kháng:
//      Dung Kim (bỏ qua kháng vật lý 20 %), Phá Mộc (độc 30 %), Hủ Thủy (băng 30 %), Khư Hỏa (hỏa 30 %), Liệt Thổ (lôi 30 %).
//   - Thưởng: +100 tiềm năng, +20 điểm kỹ năng, +1 giới hạn cấp kỹ năng; Càn Khôn Vô Lượng 7 chuyển (chí mạng 5 %, thay 4 %); kỹ năng "… Chi Hộ"
//     theo hệ lúc trùng sinh: sinh lực tối đa +L %, tăng hiệu quả kỹ năng, chí mạng theo cấp L (TB_SKILL_LEVEL_UP: cấp 150 -> 2 … 190 -> 10,
//     200 -> 20). Phần "… Chi Nộ" (nguyền kẻ đánh mình: giảm hồi máu / tăng thời gian trúng độc…) và bùa tự phát "giảm sát thương từ hệ khắc"
//     của "… Chi Hộ" là hiệu ứng phản đòn khi bị đánh — game Node chưa có cơ chế autoreplyskill nên CHƯA làm (ghi ở báo cáo).
// Thao tác: /api/viem-de { hd: "ts", viec } (viem-de.js MAY.dangKy) — mở từ Tuyệt Đỉnh Vũ Đế (Hội Quán) dòng "Trùng Sinh 6 – 7".
"use strict";
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const HQ = () => require("./hoi-quan.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, R, Y, soVn } = M;
const dong = ["Đóng", null];

const NGOC6 = "ace:ms:3557", HOAN = "ace:ms:3558", NGOC7 = "ace:ms:4476", HOAN_CHINH = "ace:ms:4477", PHONG_HIET = "ace:ms:4479", TIN_PHONG = "ace:ms:4487";
const TRANG = ["ace:ms:4480", "ace:ms:4481", "ace:ms:4482", "ace:ms:4483", "ace:ms:4484", "ace:ms:4485", "ace:ms:4486"];
const TEN_MON = { [NGOC6]: "Ngọc Chuyển Sinh", [HOAN]: "Phục Sinh Hoàn", [NGOC7]: "Ngọc Trùng Sinh 7", [HOAN_CHINH]: "Bí quyết Trùng Sinh 7 – Hoàn chỉnh bản",
  [PHONG_HIET]: "Bí quyết Trùng Sinh 7 – Phong Hiệt", [TIN_PHONG]: "Võ Lâm Truyền Nhân Tín Phong" };
TRANG.forEach((k, i) => { TEN_MON[k] = `Bí quyết Trùng Sinh 7 – Trang ${i + 1}`; });
// tên trong ace-items.json là "… (Việt Nam Chiếm Vị)": đặt lại tên hiển thị (trình duyệt: src/game/itemdb.js P5_MON)
for (const [k, n] of Object.entries(TEN_MON)) { const x = N.BY.get(k); if (x && k !== NGOC6 && k !== HOAN) x.n = n; }

const GOC = {
  // lấy Ngọc / Phục Sinh Hoàn (JX9 VNG bán ở Kỳ Trân Các ngoài máy chủ — Node chưa có nguồn): đổi ở đây bằng Xu, số chỉnh ở cau-hinh.json p5.trungSinh
  gia: { [NGOC6]: 200, [NGOC7]: 300, [HOAN]: 1 },
  ts6: { capNhan: 150, cap: 200, prop: 100, kyNang: 20, resist: 0, skillCap: 0 },
  ts7: { cap: 200, prop: 100, kyNang: 20, resist: 0, skillCap: 1 },
  nv6: [
    { ma: "dt", ten: "Hoàn thành nhiệm vụ Dã Tẩu (thay trồng cây Thiên Lộc)", can: 800, hoan: 30 },
    { ma: "tk", ten: "Tống Kim đạt từ 4000 điểm", can: 40, hoan: 200, diem: 4000 },
    { ma: "vd", ten: "Viêm Đế: vượt qua ải 6", can: 60, hoan: 200, ai: 6 },
    { ma: "va", ten: "Vượt Ải: vượt qua ải 20", can: 60, hoan: 200, ai: 20 },
    { ma: "pld", ten: "Phong Lăng Độ: cập bờ Bắc có hạ Thủy tặc", can: 60, hoan: 200 },
    { ma: "ruong", ten: "Mở Viêm Đế Bí Bảo bằng Chìa khóa vàng", can: 2000, hoan: 1500 },
  ],
  // trang rơi: [mã sự kiện, kiểm tra, tỉ lệ %]
  trang: { tk: 10, vd: 5, va: 5, pld: 5, nht: 5, lm: 5, dt: 0.5 },
  tk7Diem: 3000,
  bacDau: { phut: 10, choGoi: 10, noiPhut: 5, lv: 95, mau: 10000000, banDo: [], toiThieuGiay: 15 }, // banDo [] = mọi bãi luyện công (JX9 g_tbMapWhiteList là 7 thành + thôn — ngoại thành của JX nằm chung bản đồ thành; Node tách bãi riêng)
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(tron(GOC, (N.CFG.p5 && N.CFG.p5.trungSinh) || {}), N.CFG.trungSinh || {}); // F10 → Cấu hình → trungSinh (đọc lúc dùng); p5.trungSinh cũ vẫn nhận

const BO_QUA = [
  { ten: "Dung Kim", chu: "bỏ qua kháng vật lý +20%", k: "anti_physicsres_yan_p", v: 20 },
  { ten: "Phá Mộc", chu: "bỏ qua kháng độc +30%", k: "anti_poisonres_yan_p", v: 30 },
  { ten: "Hủ Thủy", chu: "bỏ qua kháng băng +30%", k: "anti_coldres_yan_p", v: 30 },
  { ten: "Khư Hỏa", chu: "bỏ qua kháng hỏa +30%", k: "anti_fireres_yan_p", v: 30 },
  { ten: "Liệt Thổ", chu: "bỏ qua kháng lôi +30%", k: "anti_lightingres_yan_p", v: 30 },
];
const HE = ["Kim Cang", "Bích Mộc", "Hàn Băng", "Viêm Dương", "Lôi Đình"];
// Link() của JX: nội suy tuyến tính giữa các điểm [cấp, trị]
function link(L, pts) {
  if (L <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (L <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + ((vb - va) * (L - a)) / (b - a); }
  const [a, va] = pts[pts.length - 2], [b, vb] = pts[pts.length - 1]; return vb + ((vb - va) * (L - b)) / (b - a);
}
// TB_SKILL_LEVEL_UP (translife_7_config.lua): cấp nhân vật -> cấp kỹ năng 7 chuyển
const capKn7 = (lv) => (lv >= 190 ? Math.min(20, lv - 180) : lv >= 150 ? 2 + Math.floor((lv - 150) / 5) : 1);
// skill_190_*_buff (7zhuanjineng.lua) — dòng chỉ số bị động
const HO = {
  lifemax_yan_p: [[1, 1], [25, 25], [26, 27], [27, 30], [30, 30]],
  enhancehit_rate: [[1, 0], [21, 0], [22, 1], [28, 7], [30, 7]],
  skill_enhance: [[1, 5], [2, 10], [12, 30], [13, 33], [14, 35], [15, 38], [16, 40], [17, 43], [18, 45], [19, 48], [20, 50], [25, 65], [26, 70], [28, 80], [30, 80]],
};

const tenMon = (k) => TEN_MON[k] || (N.BY.get(k) || {}).n || k;
const dem = (h, k) => HQ().demVat(h, k);
const tru = (h, k, n) => HQ().truVat(h, k, n);
const cho = (h, k, n = 1) => { const r = HQ().phatItem(h, k, n); if (!r.ok) loi(r.msg || "Hành trang không đủ chỗ trống!"); };
const tsCua = (h) => (h.ace && h.ace.trungSinh) | 0;
function tt(h) {
  const S = P5.p5(h);
  const T = (S.ts = S.ts && typeof S.ts === "object" ? S.ts : {});
  T.nv6 = T.nv6 && typeof T.nv6 === "object" ? T.nv6 : {}; // mã -> -1 xong | 0 chưa nhận | 1 + số đã làm
  T.b7 = T.b7 && typeof T.b7 === "object" ? T.b7 : {}; // nhan, tinPhong, giet, phongHiet, hop, xong
  return T;
}

// ---------- sự kiện ----------
function nghe(h, loai, d) {
  const ts = tsCua(h); if (ts < 5 || ts >= 7) return [];
  const T = tt(h), cf = C(), tin = [];
  if (ts === 5) {
    const dung = (ma) => {
      const v = T.nv6[ma] | 0, nv = cf.nv6.find((x) => x.ma === ma);
      if (!nv || v < 1 || v - 1 >= nv.can) return;
      T.nv6[ma] = v + 1;
      if (v === nv.can) tin.push(`Nhiệm vụ Trùng Sinh 6 "${nv.ten}" đã đủ ${nv.can}/${nv.can} — về gặp Tuyệt Đỉnh Vũ Đế nộp nhiệm vụ.`);
    };
    const nvTk = cf.nv6.find((x) => x.ma === "tk"), nvVd = cf.nv6.find((x) => x.ma === "vd"), nvVa = cf.nv6.find((x) => x.ma === "va");
    if (loai === "dt") dung("dt");
    if (loai === "tk" && (d.diem | 0) >= (nvTk ? nvTk.diem : 4000)) dung("tk");
    if (loai === "vd" && d.ai && (d.ai | 0) === (nvVd ? nvVd.ai : 6)) dung("vd");
    if (loai === "va" && d.dot && (d.dot | 0) === (nvVa ? nvVa.ai : 20)) dung("va");
    if (loai === "pld" && d.thuyTac) dung("pld");
    if (loai === "ruong" && d.vang) dung("ruong");
  }
  if (ts === 6 && T.b7.phongHiet && !T.b7.xong) {
    const tl = cf.trang;
    const roi = (i) => { try { cho(h, TRANG[i], 1); tin.push(`Nhận được ${tenMon(TRANG[i])}.`); } catch (e) { tin.push(`Hành trang đầy, mất ${tenMon(TRANG[i])}.`); } };
    const may = (p) => Math.random() * 100 < (+p || 0);
    if (loai === "tk" && (d.diem | 0) >= cf.tk7Diem && may(tl.tk)) roi(0);
    if (loai === "vd" && (d.ai | 0) === 10 && may(tl.vd)) roi(1);
    if (loai === "va" && d.dot && d.tong && (d.dot | 0) === (d.tong | 0) && may(tl.va)) roi(2);
    if (loai === "pld" && may(tl.pld)) roi(3);
    if (loai === "nht" && d.xong && may(tl.nht)) roi(4);
    if (loai === "lm" && may(tl.lm)) roi(5);
    if (loai === "dt" && may(tl.dt)) roi(6);
  }
  return tin;
}
P5.dangKy("trungSinh", nghe);
// chỉ số vĩnh viễn của trùng sinh 6 / 7 (thay cho kỹ năng 1344 / 1576 / 1571–1575 / 1577–1581 của JX9)
P5.nguonCs("trungSinh", (h) => {
  const ts = tsCua(h); if (ts < 6) return [];
  const T = tt(h), out = [["enhancehit_rate", ts >= 7 ? 5 : 4, 227]];
  if (ts >= 7) {
    const L = capKn7(h.lvl | 0);
    for (const [k, pts] of Object.entries(HO)) { const v = Math.floor(link(L, pts)); if (v) out.push([k, v, k === "enhancehit_rate" ? 227 : k === "skill_enhance" ? 243 : 0]); }
    const b = BO_QUA[T.chon7 | 0]; if (b && T.chon7 != null) out.push([b.k, b.v]);
  }
  return out;
});

// ---------- hội thoại ----------
function mo(h) {
  const ts = tsCua(h), T = tt(h), cf = C();
  if (ts < 5) return say(`Trùng Sinh 6 – 7 dành cho người đã ${R("Trùng Sinh 5")}. Ngươi mới trùng sinh ${Y(ts)} lần — hãy tu luyện Bắc Đẩu Trường Sinh Thuật ở chỗ ta trước.`, [dong]);
  if (ts >= 7) return say(`Ngươi đã hoàn thành ${Y("Trùng Sinh 7")}. ${T.chon7 != null ? `Thuộc tính đã chọn: ${Y(BO_QUA[T.chon7].ten)} (${BO_QUA[T.chon7].chu}).` : ""} Kỹ năng ${Y((HE[T.he7 | 0] || "") + " Chi Hộ")} cấp ${Y(capKn7(h.lvl | 0))} (tăng theo cấp nhân vật).`, [["Mua vật phẩm trùng sinh", "mua"], dong]);
  if (ts === 5) {
    const xong = cf.nv6.filter((x) => (T.nv6[x.ma] | 0) === -1).length;
    return say(`Muốn tiến hành lần trùng sinh thứ 6, phải đạt các điều kiện dưới đây trước:<enter>${Y(`(1) Đạt đến trùng sinh 5 cấp ${cf.ts6.cap}.`)}<enter>${Y(`(2) Hoàn thành 6 nhiệm vụ trùng sinh 6 (đã xong ${xong}/6).`)}<enter>${Y("(3) 1 Ngọc Chuyển Sinh.")}<enter>Nhận nhiệm vụ từ cấp ${cf.ts6.capNhan}.`,
      [["Nhận nhiệm vụ", "dsNhan"], ["Nộp nhiệm vụ", "dsNop"], ["Sử dụng Phục Sinh Hoàn hoàn thành nhiệm vụ", "dsHoan"], ["Kiểm tra tình hình nhiệm vụ", "xem6"], ["Bắt đầu trùng sinh 6", "ts6"], ["Mua vật phẩm trùng sinh", "mua"], dong]);
  }
  const b = T.b7, buoc = [b.nhan, b.giet, b.phongHiet, b.hop].filter(Boolean).length;
  return say(`Muốn tiến hành Trùng sinh 7 cần đạt cấp ${cf.ts7.cap} Trùng sinh 6, mang ${Y("Ngọc Trùng Sinh 7")} và ${Y("Bí quyết Trùng Sinh 7 – Hoàn chỉnh bản")}.<enter>Tiến độ: ${Y(buoc + "/4")} — ${b.nhan ? "đã nhận thư" : "chưa nhận thư Võ Lâm Truyền Nhân"}${b.giet ? ", đã hạ Bắc Đẩu Lão Nhân" : ""}${b.phongHiet ? ", có Phong Hiệt" : ""}${b.hop ? ", đã hợp thành bí quyết" : ""}.`,
    [["Gặp Võ Lâm Truyền Nhân", "vltn"], ["Phương pháp thu thập bí quyết", "cach7"], ["Hợp thành bí quyết Trùng sinh 7", "hop7"], ["Bắt đầu Trùng sinh 7", "chon7"], ["Mua vật phẩm trùng sinh", "mua"], dong]);
}
const tienDo = (T, nv) => { const v = T.nv6[nv.ma] | 0; return v === -1 ? "đã hoàn thành" : v === 0 ? "chưa nhận" : `${Math.min(nv.can, v - 1)}/${nv.can}`; };
function ds(h, viec) {
  const T = tt(h), cf = C();
  const nhan = { dsNhan: "Chọn nhiệm vụ ngươi muốn nhận:", dsNop: "Chọn nhiệm vụ ngươi muốn nộp:", dsHoan: "Ngươi muốn dùng Phục Sinh Hoàn hoàn thành nhiệm vụ nào?" }[viec];
  const v = { dsNhan: "nhan6", dsNop: "nop6", dsHoan: "hoan6" }[viec];
  return say(nhan, [...cf.nv6.map((nv, i) => [`${nv.ten} (${tienDo(T, nv)}${viec === "dsHoan" ? ` — ${nv.hoan} hoàn` : ""})`, v, i]), ["Trở lại", "mo"], dong]);
}
function nhan6(h, i) {
  const T = tt(h), cf = C(), nv = cf.nv6[i | 0]; if (!nv) loi("Nhiệm vụ không rõ");
  const v = T.nv6[nv.ma] | 0;
  if (v === -1) return say("Ngươi đã hoàn thành nhiệm vụ này, không cần nhận lại nữa.", [["Trở lại", "dsNhan"], dong]);
  if (tsCua(h) !== 5 || (h.lvl | 0) < cf.ts6.capNhan) return say(`Nhận nhiệm vụ trùng sinh 6 cần 5 trùng sinh cấp ${cf.ts6.capNhan} trở lên!`, [dong]);
  if (v >= 1) return say("Ngươi đã nhận nhiệm vụ này, không cần nhận lại nữa.", [["Trở lại", "dsNhan"], dong]);
  T.nv6[nv.ma] = 1;
  return { tin: [`Ngươi nhận rồi ${nv.ten}.`], ...ds(h, "dsNhan") };
}
function nop6(h, i, hoan) {
  const T = tt(h), cf = C(), nv = cf.nv6[i | 0]; if (!nv) loi("Nhiệm vụ không rõ");
  const v = T.nv6[nv.ma] | 0, n = v - 1;
  if (v === -1) return say("Ngươi đã hoàn thành nhiệm vụ này.", [["Trở lại", "mo"], dong]);
  if (v === 0) return say("Ngươi vẫn chưa nhận nhiệm vụ này.", [["Trở lại", "mo"], dong]);
  if (!hoan && n < nv.can) return say(`Ngươi vẫn chưa đạt đến yêu cầu của nhiệm vụ này (${n}/${nv.can}).`, [["Trở lại", "mo"], dong]);
  if (hoan && n >= nv.can) return say("Ngươi đã đạt đến yêu cầu của nhiệm vụ này, không cần sử dụng Phục Sinh Hoàn nộp nhiệm vụ.", [["Trở lại", "mo"], dong]);
  if (hoan) { if (dem(h, HOAN) < nv.hoan) return say(`Phục Sinh Hoàn của ngươi không đủ, hoàn thành nhiệm vụ này cần ${nv.hoan} cái Phục Sinh Hoàn.`, [["Trở lại", "mo"], dong]); tru(h, HOAN, nv.hoan); }
  T.nv6[nv.ma] = -1;
  return { tin: [`Ngươi hoàn thành rồi ${nv.ten}.`], ...mo(h) };
}
function xem6(h) {
  const T = tt(h), cf = C();
  return say(`Tiến độ nhiệm vụ trùng sinh 6 của ngươi như sau:<enter>${cf.nv6.map((nv) => `${nv.ten}: ${Y(tienDo(T, nv))}`).join("<enter>")}`, [["Trở lại", "mo"], dong]);
}
function dieuKienChung(h, lan) {
  const cf = C(), c = lan === 6 ? cf.ts6 : cf.ts7;
  if (tsCua(h) !== lan - 1) loi(`Đại hiệp nào có trùng sinh ${lan - 1} cấp ${c.cap} có thể tiến hành trùng sinh ${lan}.`);
  if ((h.lvl | 0) < c.cap) loi(`Đại hiệp nào có trùng sinh ${lan - 1} cấp ${c.cap} có thể tiến hành trùng sinh ${lan}.`);
  const mac = Object.keys(h.equip || {}).filter((k) => h.equip[k] && h.equip[k].k).length;
  if (mac) loi(`Tu luyện Bắc Đẩu Trường Sinh Thuật cần phải cởi bỏ tất cả trang bị trên người (đang mặc ${mac} món).`);
  { const mk = require("./mon-khach").chanTs(h); if (mk) loi(mk); } // Môn Khách
  return c;
}
function lamTs(h, lan, c) {
  const reset = HQ().apTs(h, { lan, prop: c.prop, resist: c.resist, skillCap: c.skillCap, kyNang: c.kyNang });
  P5.tinhCs(h);
  return reset;
}
function ts6(h) {
  const T = tt(h), cf = C();
  if (tsCua(h) >= 6) loi("Ngươi đã tiến hành trùng sinh 6 rồi.");
  const c = dieuKienChung(h, 6);
  const chua = cf.nv6.filter((nv) => (T.nv6[nv.ma] | 0) !== -1).length;
  if (chua) return say(`Ngươi vẫn còn ${R(chua)} cái nhiệm vụ trùng sinh 6 chưa hoàn thành, hoàn thành xong đến lại đi.`, [["Trở lại", "mo"], dong]);
  if (dem(h, NGOC6) < 1) return say("Cần 1 miếng Ngọc Chuyển Sinh mới có thể tiến hành trùng sinh 6, đem theo rồi hãy đến tìm ta.", [["Mua vật phẩm trùng sinh", "mua"], dong]);
  tru(h, NGOC6, 1);
  const resetTs = lamTs(h, 6, c);
  return { resetTs, tin: [`Trùng Sinh 6 thành công: về cấp 1, +${c.prop} tiềm năng, +${c.kyNang} điểm kỹ năng vĩnh viễn, Càn Khôn Vô Lượng (6 chuyển): chí mạng +4%.`],
    ...say(`Chúc mừng đại hiệp đã hoàn thành ${Y("Trùng Sinh 6")}! Muốn tiến tới Trùng Sinh 7 thì tìm Võ Lâm Truyền Nhân.`, [dong]) };
}
// ---------- TS7 ----------
function vltn(h) {
  const T = tt(h), b = T.b7;
  if (tsCua(h) !== 6) return say("Sự xuất hiện của tôi không có liên quan đến bạn.", [dong]);
  const opts = [];
  if (!b.giet) opts.push(["Tiếp nhận", "nhan7"]);
  else opts.push(["Trở về (gặp Bắc Đẩu Lão Nhân)", "bacDauNoi"]);
  return say("Nghe nói Bắc Đẩu Lão Nhân đang giữ bí quyết Trùng sinh 7. Đại hiệp có hứng thú không?", [...opts, ["Hủy bỏ", "mo"]]);
}
function nhan7(h) {
  const T = tt(h), b = T.b7;
  if (tsCua(h) !== 6) return say("Sự xuất hiện của tôi không có liên quan đến bạn.", [dong]);
  if (b.giet) return say("Đại hiệp đã đánh bại Boss Bắc Đẩu Lão Nhân, không cần nhận bức thư lần nữa!", [dong]);
  if (dem(h, TIN_PHONG) > 0) return say("Trên người đại hiệp đã có đạo cụ nhiệm vụ này rồi, tiếp tục cố gắng nhé!!", [dong]);
  cho(h, TIN_PHONG, 1); b.nhan = 1;
  return { tin: [`Đại hiệp đã nhận được ${tenMon(TIN_PHONG)}, đến ngoài thành mở ra xem, cố gắng nhé!`],
    ...say(`Bức thư này, đại hiệp cần phải bảo quản kỹ, ${Y("đến bên ngoài thành")} (ngoài vùng an toàn của thành thị / thôn trấn) dùng (chuột phải) Tín Phong trong hành trang thì Bắc Đẩu Lão Nhân sẽ hiện ra!`, [dong]) };
}
// gọi boss: trình duyệt báo z + đang ở vùng chiến đấu (an: 0)
function goiBd(h, b) {
  const T = tt(h), cf = C().bacDau;
  if (tsCua(h) !== 6 || !T.b7.nhan) loi("Đại hiệp vẫn chưa tiếp nhận nhiệm vụ từ Võ Lâm Truyền Nhân!");
  if (T.b7.giet) loi("Đại hiệp đã đánh bại Boss Bắc Đẩu Lão Nhân rồi.");
  if (dem(h, TIN_PHONG) < 1) loi("Đại hiệp không mang chỉ dẫn của Võ Lâm Truyền Nhân.");
  const z = b.z | 0, Z = N.ZONES.get(z);
  const ngoai = Z && Array.isArray(Z.m) && Z.m.length > 0 && !M.laKb(z) && !/thành|thôn/.test(String(Z.kind || ""));
  if (!ngoai || (cf.banDo.length && !cf.banDo.includes(z))) loi("Hãy mở Tín Phong ở bãi luyện công ngoài thành (ngoài vùng an toàn, không phải phó bản).");
  const t = Date.now(), qua = T.bdLuc ? (t - T.bdLuc) / 1000 : Infinity;
  if (qua < cf.choGoi * 60) loi(`Thời gian đại hiệp triệu hồi boss quá ngắn, vẫn còn dư ${Math.ceil(cf.choGoi * 60 - qua)} giây để mở lần kế tiếp.`);
  T.bdLuc = t; T.bd = { z, luc: t, het: t + cf.phut * 60000 };
  return { tin: ["Bắc Đẩu Lão Nhân: Ta là ai? Tại sao ta lại ở đây?", "Bắc Đẩu Lão Nhân: Từ ngày mà tu luyện bí quyết trùng sinh đến nay, ta không nhớ ta là ai!"],
    bacDau: { lv: cf.lv, mau: cf.mau, het: T.bd.het } };
}
function bdChet(h) {
  const T = tt(h), cf = C().bacDau, D = T.bd, t = Date.now();
  if (!D || t > D.het + 30000) loi("Boss này không thuộc về Đại hiệp.");
  if (t - D.luc < cf.toiThieuGiay * 1000) loi("Bắc Đẩu Lão Nhân chưa thể bị hạ nhanh như vậy.");
  T.b7.giet = 1; T.bd = null; T.noi = t + cf.noiPhut * 60000;
  return { tin: ["Đã đánh bại Bắc Đẩu Lão Nhân! Hãy nói chuyện với Bắc Đẩu Lão Nhân (còn " + cf.noiPhut + " phút)."], bacDauNoi: { het: T.noi } };
}
// nói chuyện Bắc Đẩu Lão Nhân (đối thoại) — OnReplyTask
function bacDauNoi(h) {
  const T = tt(h), b = T.b7;
  if (!b.giet) return say("Đại hiệp vẫn chưa đánh bại Boss Bắc Đẩu Lão Nhân!", [dong]);
  if (b.phongHiet) return say("Đại hiệp đã nhận đạo cụ này rồi!!", [dong]);
  if (dem(h, PHONG_HIET) > 0 || dem(h, TIN_PHONG) < 1) return say("Trên người của đại hiệp đã có trang bìa mật thư Trùng sinh 7 rồi, hoặc đã bỏ mất bức thư của Võ Lâm Truyền Nhân.", [dong]);
  tru(h, TIN_PHONG, 1); cho(h, PHONG_HIET, 1); b.phongHiet = 1; T.noi = 0;
  return { tin: [`Nhận được ${tenMon(PHONG_HIET)}.`], ...say("Ta chỉ giữ một mảnh bí quyết Trùng sinh, hy vọng Kim Sơn Chưởng Môn biết. Hãy nhanh tiếp nhận bí quyết này đi.", [["Phương pháp thu thập", "cach7"], dong]) };
}
const cach7 = () => say(`Phương pháp thu thập 7 trang bí quyết Trùng Sinh 7 (sau khi có Phong Hiệt):<enter>Trang 1: Tống Kim đạt ${C().tk7Diem} điểm trở lên<enter>Trang 2: Viêm Đế vượt qua ải 10<enter>Trang 3: Vượt Ải vượt qua ải cuối<enter>Trang 4: Phong Lăng Độ cập bờ Bắc<enter>Trang 5: phá Ngũ Hành Trận (thay Kiếm Gia Mê Cung)<enter>Trang 6: giao tiêu Long Môn Tiêu Cục<enter>Trang 7: hoàn thành nhiệm vụ Dã Tẩu (thay cây Thiên Lộc)<enter>Đủ Phong Hiệt + 7 trang thì hợp thành Hoàn chỉnh bản.`, [["Trở lại", "mo"], dong]);
function hop7(h) {
  const T = tt(h);
  const thieu = [PHONG_HIET, ...TRANG].filter((k) => dem(h, k) < 1);
  if (thieu.length) return say(`Đại hiệp, đạo cụ trên người đại hiệp không đủ để hợp thành [bí quyết Trùng sinh 7 - bản hoàn chỉnh], vẫn cần phải nỗ lực!!<enter>Còn thiếu: ${thieu.map((k) => R(tenMon(k))).join(", ")}.`, [["Trở lại", "mo"], dong]);
  for (const k of [PHONG_HIET, ...TRANG]) tru(h, k, 1);
  cho(h, HOAN_CHINH, 1); T.b7.hop = 1;
  return { tin: [`Hợp thành ${tenMon(HOAN_CHINH)}.`], ...say("Chúc mừng đại hiệp, có thể đến Kim Sơn Chưởng Môn (Tuyệt Đỉnh Vũ Đế) nghe tin tức!!", [["Trở lại", "mo"], dong]) };
}
function kiem7(h) {
  const T = tt(h), b = T.b7, cf = C();
  dieuKienChung(h, 7);
  if (dem(h, NGOC7) < 1) loi(`Lần Trùng sinh 7 này cần 1 cái ${tenMon(NGOC7)}, hãy chuẩn bị kỹ càng rồi đến nhé.`);
  if (dem(h, HOAN_CHINH) < 1) loi(`Lần Trùng sinh 7 này cần 1 cái ${tenMon(HOAN_CHINH)}, hãy chuẩn bị kỹ càng rồi đến nhé.`);
  if (!b.nhan) loi("Đại hiệp vẫn chưa tiếp nhận nhiệm vụ từ Võ Lâm Truyền Nhân!");
  if (!b.giet) loi("Đại hiệp vẫn chưa đánh bại Boss Bắc Đẩu Lão Nhân!");
  if (!b.phongHiet) loi("Đại hiệp vẫn chưa nhận được trang bìa Trùng sinh 7 từ Bắc Đẩu Lão Nhân!");
  if (!b.hop) loi("Đại hiệp vẫn chưa hợp thành đạo cụ bản hoàn chỉnh bí quyết Trùng sinh 7!");
  return cf.ts7;
}
function chon7(h) {
  kiem7(h);
  return say("Hãy lựa chọn thuộc tính mà đại hiệp cần tăng trong lần trùng sinh này:", [...BO_QUA.map((x, i) => [`${x.ten}, ${x.chu}`, "xn7", i]), ["Kết thúc đối thoại!", null]]);
}
const xn7 = (h, i) => { const x = BO_QUA[i | 0]; if (!x) loi("Lựa chọn không rõ"); return say(`Chắc chắn chọn cái này không? ${Y(x.ten + ", " + x.chu)}`, [["Xác nhận", "ts7", i | 0], ["Lựa chọn lại từ đầu", "chon7"]]); };
function ts7(h, i) {
  const x = BO_QUA[i | 0]; if (!x) loi("Lựa chọn không rõ");
  const c = kiem7(h), T = tt(h);
  tru(h, NGOC7, 1); tru(h, HOAN_CHINH, 1);
  T.b7.xong = 1; T.chon7 = i | 0; T.he7 = (h.series | 0) % 5;
  const resetTs = lamTs(h, 7, c);
  return { resetTs, tin: [`Đại hiệp, trùng sinh 7 hoàn thành, năng lực đạt được thăng cấp: +${c.prop} tiềm năng, +${c.kyNang} điểm kỹ năng, +${c.skillCap} giới hạn cấp kỹ năng, ${x.ten} (${x.chu}), ${HE[T.he7]} Chi Hộ, Càn Khôn Vô Lượng (7 chuyển).`],
    ...say(`Chúc mừng đại hiệp đã hoàn thành ${Y("Trùng Sinh 7")}!`, [dong]) };
}
function mua(h, i) {
  const g = C().gia, ds = Object.entries(g);
  if (i == null) return say(`Đổi vật phẩm trùng sinh bằng Xu (đang có ${Y(h.xu | 0)} Xu):`, [...ds.map(([k, xu], j) => [`${tenMon(k)} — ${xu} Xu`, "mua", j]), ["Trở lại", "mo"], dong]);
  const [k, xu] = ds[i | 0] || []; if (!k) loi("Vật phẩm không rõ");
  if ((h.xu | 0) < xu) loi(`Cần ${xu} Xu`);
  cho(h, k, 1); h.xu -= xu;
  return { tin: [`Đổi ${xu} Xu lấy 1 ${tenMon(k)}.`], ...mua(h) };
}

const K = {
  ten: "ts", tde: "Trùng Sinh 6 – 7", dang: () => null,
  lam(h, b) {
    let r;
    switch (b.viec) {
      case "mo": r = mo(h); break;
      case "dsNhan": case "dsNop": case "dsHoan": r = ds(h, b.viec); break;
      case "nhan6": r = nhan6(h, b.n); break;
      case "nop6": r = nop6(h, b.n, false); break;
      case "hoan6": r = nop6(h, b.n, true); break;
      case "xem6": r = xem6(h); break;
      case "ts6": r = ts6(h); break;
      case "vltn": r = vltn(h); break;
      case "nhan7": r = nhan7(h); break;
      case "goiBd": r = goiBd(h, b); break;
      case "bdChet": r = bdChet(h); break;
      case "bacDauNoi": r = bacDauNoi(h); break;
      case "cach7": r = cach7(); break;
      case "hop7": r = hop7(h); break;
      case "chon7": r = chon7(h); break;
      case "xn7": r = xn7(h, b.n); break;
      case "ts7": r = ts7(h, b.n); break;
      case "mua": r = mua(h, b.n); break;
      default: loi("Việc không rõ");
    }
    return { ten: b.viec === "bacDauNoi" ? "Bắc Đẩu Lão Nhân" : ["vltn", "nhan7"].includes(b.viec) ? "Võ Lâm Truyền Nhân" : "Tuyệt Đỉnh Vũ Đế", ...r };
  },
};
M.dangKy(K);
module.exports = { K, tt, nghe, capKn7, link, BO_QUA, get CF() { return C(); }, _thu: { HO } };
