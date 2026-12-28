// Nâng cấp / chế tác ở Hội Quán Võ Lâm (map 1010) — công thức 1:1 script PC ACEV5 (Jxser_ACEV5 server1/script/global/mel/…):
//   Thiên Diện Quân  feature/upgrade/matnamayman|matnakinhnghiem|matnahoiquan|matnadienquan.lua
//   Tuyệt Đỉnh Vũ Đế  matnatuyetdinh|tuyetdinhtrangsuc|tuyetdinhphiphong|tuyetdinhgioichi|tuyetdinhvukhi.lua
//   Điêu Long Sư      nangcaptrangsuc.lua         Ngũ Nguyên Sư  nangcapan|hoandoian|hoandoiantuyetdinh.lua
//   Trấn Vũ Tướng     nangcapphiphong.lua         Kim Câu Thánh  nangcapngua|tudaithanma|hoandoithanma.lua
//   Thiết Mã Hùng     npc/hoiquanvolam/thietmahung.lua (Phi Vân HK)
//   Chân Vũ Tôn       feature/exchange/tinvathoangkim.lua (Tín Vật, Rương Kim Quang) + hoangkimlenh.lua (phân tách HKMP)
//   Chưởng môn 10 phái nangcapantuyetdinh.lua + tuyetdinhhoangkimmonphai.lua (pgaming/npc/chuongmoncacphai/*.lua)
// Hai kiểu như PC:
//   "giao" = g_GiveItemUI / GiveItemUI: người chơi đặt món vào khung Giao vật phẩm (b.ds = mã u các món), máy chủ đếm theo tên / (g,d,p)
//            như OnConfirm của PC; món lạ trong khung -> "Vật phẩm … không hợp lệ!". Khác PC duy nhất: PC xóa MỌI món trong khung (đặt thừa
//            là mất), ở đây chỉ trừ đúng số công thức cần, phần thừa của chồng giữ lại trong túi.
//   "tui"  = CalcEquiproomItemCount / ConsumeEquiproomItem: đếm thẳng trong hành trang, bấm "Chắc chắn rồi" là làm.
// POST /api/hoi-quan { viec: "nc_ds" } -> lời thoại + tiêu đề khung của mọi công thức (client dựng hội thoại); { viec: "nc", id, ds?, chon? } -> làm.
"use strict";

const fs = require("fs");
const path = require("path");

const DATA = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/hq-nangcap.json"), "utf8")); }
  catch { return { vuKhi: {}, hkmp: {} }; }
})();

const V = (n) => (n / 10000).toLocaleString("vi-VN"); // lượng -> "x vạn"
const PHAI = ["Thiếu Lâm", "Thiên Vương", "Đường Môn", "Ngũ Độc", "Nga My", "Thúy Yên", "Cái Bang", "Thiên Nhẫn", "Võ Đang", "Côn Lôn"]; // = hero.fac 0..9 (Ngũ Nguyên Sư có đúng 10 bộ ấn cố định)
// Vật phẩm theo (g,d,p) của PC -> mã web
const KLH = "ace:qk:2045", KLHK = "ace:qk:2051", LHCM = "ace:qk:2052", KHUON = "ace:qk:2053", TDTT = "ace:qk:2054", TOLUA = "ace:qk:2055",
  AKT = "ace:qk:2056", TSKT = "ace:qk:2057", MVG = "ace:qk:2058", LVTM = "ace:qk:2059", CTMN = "ace:qk:2064", PHOI = "ace:qk:2065",
  VLL = "ace:ms:4905", TKL = "ace:ms:4906", PHL = "ace:ms:4907", HKL = "ace:ms:4908", BDTM = "ace:ms:4894", TDTHACH = "ace:ms:4959";
const TINVAT = { hc: "ace:qk:2060", nt: "ace:qk:2061", dq: "ace:qk:2062", ab: "ace:qk:2063" };

module.exports = function taoNangCap({ N, phatItem, demVat, truVat, tenVat }) {
  const tenK = (k) => { const x = N.BY.get(k); return String((x && x.n) || "").trim(); };
  // Món đặt theo TÊN như PC (GetItemName): chỉ trang bị ace:ge / ace:pe, bỏ bản Tuyệt Đỉnh HKMP 905..1066 (cùng tên với bản HK)
  const laTen = (ten) => (it) => {
    if (!it || typeof it.k !== "string" || tenK(it.k) !== ten) return false;
    const m = /^ace:ge:(\d+)$/.exec(it.k);
    if (m && +m[1] >= 905 && +m[1] <= 1066) return false;
    return /^ace:(ge|pe|mt|sp|sg|mk|hr):/.test(it.k);
  };
  const laK = (...ks) => (it) => !!it && ks.includes(it.k);
  const so = (it) => (it.n | 0) || 1;

  // ---------- bảng công thức ----------
  // giao: mon = [{ ten, test, n, mon: 1 (đếm theo món) | 0 (đếm theo chồng) }]; tui: can = [{ k | ks, n, ten }]
  const C = {};
  const them = (id, o) => { C[id] = { id, ...o }; };
  const vat = (k, n, ten) => ({ ten: ten || tenK(k), test: laK(k), n });
  const mon = (ten, n = 1) => ({ ten, test: laTen(ten), n, mon: 1 });

  // Thiên Diện Quân — 4 mặt nạ (thiendienquan.lua)
  const DS = ["Động Sát Bạch Kim Điêu Long Giới", "Động Sát Bạch Ngọc Càn Khôn Bội", "Động Sát Bạch Kim Tú Phụng Giới", "Động Sát Phỉ Thúy Ngọc Hạng Khuyên"];
  const HA = ["Hồng ảnh Thẩm Viên Uyển", "Hồng ảnh Kiếm Bài", "Hồng ảnh Mục Túc", "Hồng ảnh Tụ Chiêu"];
  them("mn_mm", { kieu: "giao", ra: "ace:ge:1114", gold: 20000000,
    loi: "Ngươi muốn nâng cấp <color=gold>Mặt Nạ May Mắn<color>?<enter>Cần có:<enter><color=green>- Bộ trang bị Động Sát<enter>- Phôi Mặt Nạ<enter>- 5 Tuyệt Đỉnh Tri Thức<enter>- 2000 vạn lượng <color>",
    nut: "Ta mang đủ lễ vật, nâng cấp ngay", huy: "Kết thúc", tieuDe: "Nâng Cấp Mặt Nạ May Mắn", note: "Bỏ vào:<enter>- Bộ trang bị Động Sát<enter>- Phôi Mặt Nạ<enter>- 5 Tuyệt Đỉnh Tri Thức",
    mon: [...DS.map((t) => mon(t)), vat(PHOI, 1), vat(TDTT, 5)], thieuTien: "Bạn không mang đủ <color=gold>2000 vạn lượng<color>!",
    xong: "Nâng cấp thành công <color=gold>Mặt Nạ May Mắn<color>!" });
  them("mn_kn", { kieu: "giao", ra: "ace:ge:1115", gold: 20000000,
    loi: "<enter>Ngươi muốn nâng cấp <color=gold>Mặt Nạ Kinh Nghiệm<color>?<enter>Cần có:<enter><color=green>- Bộ trang bị Hồng ảnh<enter>- Phôi Mặt Nạ<enter>- 5 Tuyệt Đỉnh Tri Thức<enter>- 2000 vạn lượng<color>",
    nut: "Ta mang đủ lễ vật, nâng cấp ngay", huy: "Kết thúc", tieuDe: "Nâng Cấp Mặt Nạ Kinh Nghiệm", note: "Bỏ vào:<enter>- Bộ trang bị Hồng ảnh<enter>- Phôi Mặt Nạ<enter>- 5 Tuyệt Đỉnh Tri Thức",
    mon: [...HA.map((t) => mon(t)), vat(PHOI, 1), vat(TDTT, 5)], thieuTien: "Bạn không mang đủ <color=gold>2000 vạn lượng<color>!",
    xong: "Nâng cấp thành công <color=gold>Mặt Nạ Kinh Nghiệm<color>!" });
  them("mn_hq", { kieu: "giao", ra: "ace:ge:1116", gold: 50000000,
    loi: "Ngươi muốn chế tạo <color=gold>Mặt Nạ Hội Quán<color>?<enter>Cần có:<enter><color=green>- Mặt Nạ May Mắn<enter>- Mặt Nạ Kinh Nghiệm<enter>- Phôi Mặt Nạ<enter>- 10 Tuyệt Đỉnh Tri Thức<enter>- 500 Võ Lâm Lệnh<enter>- 100 Tống Kim Lệnh<enter>- 500 Phong Hỏa Lệnh<enter>- 5000 vạn lượng Ngân lượng<color>",
    nut: "Ta mang đủ lễ vật, nâng cấp ngay", huy: "Kết thúc", tieuDe: "Nâng Cấp Mặt Nạ Hội Quán", note: "Bỏ vào:<enter>- Mặt Nạ May Mắn<enter>- Mặt Nạ Kinh Nghiệm<enter>- Phôi Mặt Nạ<enter>- 10 Tuyệt Đỉnh Tri Thức<enter>- 500 Võ Lâm Lệnh<enter>- 100 Tống Kim Lệnh<enter>- 500 Phong Hỏa Lệnh",
    mon: [mon("Mặt Nạ May Mắn"), mon("Mặt Nạ Kinh Nghiệm"), vat(PHOI, 1), vat(TDTT, 10), vat(VLL, 500), vat(TKL, 100), vat(PHL, 500)], thieuTien: "Bạn không mang đủ <color=gold>5000 vạn lượng<color>!",
    xong: "Chế tạo thành công <color=gold>Mặt Nạ Hội Quán<color>!" });
  them("mn_dq", { kieu: "giao", ra: "ace:ge:1117", gold: 100000000,
    loi: "<enter>Nâng cấp <color=gold>Mặt Nạ Diện Quân<color> cần có:<enter><color=green>- Mặt Nạ Hội Quán<enter>- Phôi Mặt Nạ<enter>- 20 Tuyệt Đỉnh Tri Thức<enter>- 800 Võ Lâm Lệnh<enter>- 200 Tống Kim Lệnh<enter>- 800 Phong Hỏa Lệnh<enter>- 10.000 vạn lượng<color>",
    nut: "Ta mang đủ lễ vật, nâng cấp ngay", huy: "Kết thúc", tieuDe: "Nâng Cấp Mặt Nạ Diện Quân", note: "Bỏ vào:<enter>- Mặt Nạ Hội Quán<enter>- Phôi Mặt Nạ<enter>- 20 Tuyệt Đỉnh Tri Thức<enter>- 800 Võ Lâm Lệnh<enter>- 200 Tống Kim Lệnh<enter>- 800 Phong Hỏa Lệnh",
    mon: [mon("Mặt Nạ Hội Quán"), vat(PHOI, 1), vat(TDTT, 20), vat(VLL, 800), vat(TKL, 200), vat(PHL, 800)], thieuTien: "Bạn không mang đủ <color=gold>10.000 vạn lượng<color>!",
    xong: "Nâng cấp thành công <color=gold>Mặt Nạ Diện Quân<color>!" });

  // Tuyệt Đỉnh Vũ Đế (tuyetdinhvude.lua)
  them("mn_td", { kieu: "giao", ra: "ace:ge:1118", gold: 200000000,
    loi: "Chế tạo <color=gold>Mặt Nạ Tuyệt Đỉnh<color> cần có:<enter><color=green>- Mặt Nạ Diện Quân<enter>- Công Thức Mặt Nạ<enter>- Phôi Mặt Nạ<enter>- Kim Loại Hoàng Kim<enter>- 50 Tuyệt Đỉnh Tri Thức<enter>- 50 Hoàng Kim Lệnh<enter>- 20.000 vạn lượng<color>",
    nut: "Ta mang đủ lễ vật, chế tạo ngay", huy: "Kết thúc", tieuDe: "Chế Tạo Mặt Nạ Tuyệt Đỉnh", note: "Bỏ vào:<enter>- Mặt Nạ Diện Quân<enter>- Công Thức Mặt Nạ<enter>- Phôi Mặt Nạ<enter>- Kim Loại Hoàng Kim<enter>- 50 Tuyệt Đỉnh Tri Thức<enter>- 50 Hoàng Kim Lệnh",
    mon: [mon("Mặt Nạ Diện Quân"), vat(CTMN, 1), vat(PHOI, 1), vat(KLHK, 1), vat(TDTT, 50), vat(HKL, 50)], thieuTien: "Bạn không mang đủ <color=gold>20.000 vạn lượng<color>!",
    xong: "Chế tạo thành công bảo vật <color=gold>Mặt Nạ Tuyệt Đỉnh<color>!" });
  [ // tuyetdinhtrangsuc.lua tbPath: ra, tên, món cấp trước, KLH, TDTT, TSKT, HKL, tiền
    [1109, "Tuyệt Đỉnh Trang Sức Hoàng Kim Sơ Cấp", "Võ Lâm Hoàng Kim Trang Sức", 100, 10, 100, 10],
    [1110, "Tuyệt Đỉnh Trang Sức Hoàng Kim Trung Cấp", "Tuyệt Đỉnh Trang Sức Hoàng Kim Sơ Cấp", 200, 20, 150, 20],
    [1111, "Tuyệt Đỉnh Trang Sức Hoàng Kim Cao Cấp", "Tuyệt Đỉnh Trang Sức Hoàng Kim Trung Cấp", 300, 30, 200, 30],
    [1112, "Tuyệt Đỉnh Trang Sức Hoàng Kim Hoàn Mỹ", "Tuyệt Đỉnh Trang Sức Hoàng Kim Cao Cấp", 500, 50, 200, 50],
  ].forEach(([ra, ten, tu, klh, tdtt, tskt, hkl], i) => them(`tdts_${i + 1}`, { kieu: "giao", ra: `ace:ge:${ra}`, gold: 50000000, menu: `Nâng cấp ${ten}`,
    loi: `Nâng cấp lên: <color=green>${ten}<color><enter>Nguyên liệu cần:<enter>- <color=yellow>${tu}<color>: 1 cái<enter>- Kim Loại Hiếm: <color=gold>${klh} cái<color><enter>- Tuyệt Đỉnh Tri Thức: <color=gold>${tdtt} cái<color><enter>- Trang Sức Kinh Thư: <color=gold>${tskt} cái<color><enter>- Hoàng Kim Lệnh: <color=gold>${hkl} cái<color><enter>- Ngân lượng: <color=gold>5000 vạn<color>`,
    nut: "Ta đã mang đủ, nâng cấp ngay", huy: "Để ta suy nghĩ lại", tieuDe: `Nâng Cấp: ${ten}`, note: `Bỏ vào:<enter>- ${tu}<enter>- ${klh} Kim Loại Hiếm<enter>- ${tdtt} Tuyệt Đỉnh Tri Thức<enter>- ${tskt} Trang Sức Kinh Thư<enter>- ${hkl} Hoàng Kim Lệnh`,
    mon: [mon(tu), vat(KLH, klh), vat(TDTT, tdtt), vat(TSKT, tskt), vat(HKL, hkl)], gop: "Không đủ nguyên liệu hoặc ngân lượng!", xong: `Nâng cấp thành công <color=yellow>${ten}<color>!` }));
  them("tdpp", { kieu: "giao", ra: "ace:ge:1113", gold: 200000000,
    loi: "Ngươi muốn đạt đến cảnh giới tối cao của Phi Phong: <color=gold>Tuyệt Đỉnh Vô Cực<color>? Cần có:<enter><color=green>- Phi Phong Vô Cực (Cấp 10)<enter>- Tơ Lụa Hoàng Kim<enter>- 3 Kim Loại Hoàng Kim<enter>- 500 Kim Loại Hiếm<enter>- 50 Tuyệt Đỉnh Tri Thức<enter>- 100 Hoàng Kim Lệnh<enter>- 20.000 vạn lượng<color>",
    nut: "Ta mang đủ lễ vật, chế tạo ngay", huy: "Kết thúc", tieuDe: "Chế Tạo Phi Phong Tuyệt Đỉnh", note: "Bỏ vào:<enter>- Phi Phong Vô Cực<enter>- Tơ Lụa Hoàng Kim<enter>- 3 Kim loại Hoàng Kim<enter>- 50 Tuyệt Đỉnh Tri Thức<enter>- 500 Kim Loại Hiếm<enter>- 100 Hoàng Kim Lệnh",
    mon: [mon("Phi Phong Vô Cực"), vat(TOLUA, 1), vat(KLHK, 3), vat(KLH, 500), vat(TDTT, 50), vat(HKL, 100)], thieuTien: "Bạn không mang đủ <color=gold>20.000 vạn lượng<color>!",
    xong: "Chế tạo thành công <color=gold>Tuyệt Đỉnh Phi Phong Vô Cực<color>!" });
  them("tdgc", { kieu: "giao", ra: "ace:ge:1142", gold: 100000000,
    loi: "<enter>Rèn đúc <color=gold>Tuyệt Đỉnh Giới Chỉ<color> thế gian vô song cần có<enter><color=green>- Cặp nhẫn Ngự Vinh & Hồng Duyên<enter>- 500 Kim Loại Hiếm<enter>- 2 Kim Loại Hoàng Kim<enter>- 50 Tuyệt Đỉnh Tri Thức<enter>- Khuôn Đúc Tuyệt Đỉnh Giới Chỉ<enter>- 10.000 vạn lượng<color>",
    nut: "Tiến hành nâng cấp Nhẫn", huy: "Kết thúc", tieuDe: "Nâng Cấp Tuyệt Đỉnh Nhẫn", note: "Bỏ vào:<enter>- Cặp nhẫn Uyên Ương<enter>- 500 Kim Loại Hiếm<enter>- 2 Kim Loại Hoàng Kim<enter>- 50 Tuyệt Đỉnh Tri Thức<enter>- Khuôn Đúc Tuyệt Đỉnh Giới Chỉ",
    mon: [mon("Ngự Vinh Thần Chỉ Hoàn"), mon("Hồng Duyên Muội Giới Chỉ"), vat(KHUON, 1), vat(KLH, 500), vat(KLHK, 2), vat(TDTT, 50)], thieuTien: "Hành trang của bạn không đủ <color=gold>10.000 vạn lượng<color>!",
    xong: "Rèn đúc thành công <color=gold>Tuyệt Đỉnh Giới Chỉ<color>!" });
  // tuyetdinhvukhi.lua: trọn bộ 5 món HKMP của hệ + bí kíp hệ + 500 KLH + 50 TDTT + 50 TĐ Thạch + 10.000 vạn
  for (const [phai, ds] of Object.entries(DATA.vuKhi || {})) ds.forEach((o, i) => them(`tdvk:${phai}:${i}`, { kieu: "giao", ra: o.k, gold: 100000000, phai, he: o.he,
    loi: `<enter>Vũ khí: <color=yellow>${o.ten}<color> yêu cầu:<enter>- <color=green>Trọn bộ Hoàng Kim Môn Phái hệ ${o.he}<color><enter>  <color=orange>(Lưu ý không cần Trấn Bang Chi Bảo)<color><enter>- <color=green>Bí Kíp ${phai} hệ ${o.he}<color><enter>- <color=green>500 Kim Loại Hiếm<color><enter>- <color=green>50 Tuyệt Đỉnh Tri Thức<color><enter>- <color=green>50 Tuyệt Đỉnh Thạch<color><enter>- <color=green>10000 vạn lượng Ngân lượng.<color>`,
    nut: "Ta đã mang đủ, nâng cấp thôi nào!", huy: "Quay lại", tieuDe: `Nâng Cấp: ${o.ten}`, note: "Bỏ vào:<enter>- Bộ Hoàng Kim Môn Phái<enter>- Bí kíp theo hệ<enter>- 500 Kim Loại Hiếm<enter>- 50 Tuyệt Đỉnh Tri Thức<enter>- 50 Tuyệt Đỉnh Thạch",
    mon: [...o.bo.map((t) => ({ ...mon(t), thieu: "Bạn phải bỏ vào đủ trọn bộ <color=yellow>Hoàng Kim Môn Phái<color> hệ này!<enter>Lưu ý: Không cần <color=orange>Trấn Bang Chi Bảo<color>" })),
      vat(`ace:ms:${o.bk[2]}`, 1), vat(KLH, 500), vat(TDTT, 50), vat(TDTHACH, 50)], gop: "Không đủ nguyên liệu hoặc ngân lượng!", xong: `Nâng cấp thành công <color=yellow>${o.ten}<color>!` }));

  // Điêu Long Sư (nangcaptrangsuc.lua) — kiểu "tui"
  [[1, "Sơ Cấp", "Trang Sức Tân Thủ", "ace:sp:1", "ace:sp:2", 10, 10, 1000000], [2, "Trung Cấp", "Võ Lâm Trang Sức - Sơ Cấp", "ace:sp:2", "ace:sp:6", 50, 50, 5000000], [3, "Cao Cấp", "Võ Lâm Trang Sức - Trung Cấp", "ace:sp:6", "ace:sp:10", 100, 100, 10000000]]
    .forEach(([t, cap, tuTen, tu, ra, klh, tskt, gold]) => them(`ts_${t}`, { kieu: "tui", ra, gold, menu: `Nâng cấp Võ Lâm Trang Sức - ${cap}`,
      loi: `Để nâng cấp <color=Green>Võ Lâm Trang Sức - ${cap}<color><enter>Nguyên liệu cần có:<enter><color=Green>- ${tuTen}<enter>- ${klh} Kim Loại Hiếm<enter>- ${tskt} Trang Sức Kinh Thư<enter>- ${V(gold)} vạn lượng<color><enter><color=Yellow>Lưu ý mang đủ vật phẩm!<color>`,
      nut: "Chắc chắn rồi", huy: "Quay lại",
      can: [{ k: KLH, n: klh, msg: `Hành trang không đủ ${klh} Kim Loại Hiếm.` }, { k: tu, n: 1, msg: "Bạn không có Trang Sức yêu cầu trong hành trang." }, { k: TSKT, n: tskt, msg: `Hành trang không đủ ${tskt} Trang Sức Kinh Thư.` }],
      thieuTien: `Không đủ ${V(gold)} vạn lượng.`, xong: `<color=green>Nâng cấp thành công:<color> <color=yellow>Võ Lâm Trang Sức - ${cap}<color>` }));
  them("ts_hk", { kieu: "tui", ra: "ace:ge:1098", gold: 50000000,
    loi: "Để nâng cấp <color=Yellow>Võ Lâm Trang Sức Hoàng Kim<color> cần có:<enter><color=Green>- Võ Lâm Trang Sức - Cao Cấp<enter>- Kim Loại Hoàng Kim<enter>- 500 Kim Loại Hiếm<enter>- 100 Trang Sức Kinh Thư<enter>- 10 Hoàng Kim Lệnh<enter>- 5000 vạn lượng<color><enter><color=Yellow>Lưu ý mang đủ vật phẩm!<color>",
    nut: "Chắc chắn rồi", huy: "Để tôi suy nghĩ đã.",
    can: [{ k: KLHK, n: 1, msg: "Đùa ta à, không có Kim Loại Hoàng Kim làm sao ta ép được Võ Lâm Trang Sức Hoàng Kim" }, { k: KLH, n: 500, msg: "Hãy xem lại hành trang không đủ 500 Kim Loại Hiếm." },
      { k: TSKT, n: 100, msg: "Hãy xem lại hành trang không đủ 100 Trang Sức Kinh Thư." }, { k: HKL, n: 10, msg: "Hãy xem lại hành trang không đủ 10 Hoàng Kim Lệnh." }, { k: "ace:sp:10", n: 1, msg: "Hãy xem lại hành trang không có Võ Lâm Trang Sức - Cao Cấp." }],
    thieuTien: "Hãy xem lại hành trang bạn không có đủ 5000 vạn lượng.", xong: "<color=green>Nâng cấp thành công nhận<color> <color=yellow>Võ Lâm Trang Sức Hoàng Kim<color>" });

  // Ngũ Nguyên Sư (nangcapan.lua) — ấn Sơ/Trung/Cao: ace:sg:(phái 1..10)*10 + cấp; Tân Thủ = ace:sg:1
  PHAI.forEach((ten, f) => {
    const s = f + 1;
    [[1, "Sơ Cấp", "ấn Tân Thủ", "ace:sg:1", 100, 10, 10000000], [5, "Trung Cấp", `${ten} ấn - Sơ Cấp`, `ace:sg:${s * 10 + 1}`, 200, 20, 20000000], [10, "Cao Cấp", `${ten} ấn - Trung Cấp`, `ace:sg:${s * 10 + 5}`, 300, 30, 30000000]]
      .forEach(([t, cap, tuTen, tu, klh, akt, gold]) => them(`an_${s}_${t}`, { kieu: "tui", ra: `ace:sg:${s * 10 + t}`, gold, menu: `Nâng cấp ${ten} ấn - ${cap}`,
        loi: `Để nâng cấp <color=Green>${ten} ấn - ${cap}<color><enter>Nguyên liệu cần có:<enter><color=Green>- ${tuTen}<enter>- ${klh} Kim Loại Hiếm<enter>- ${akt} ấn Kinh Thư<enter>- ${V(gold)} vạn lượng<color><enter><color=Yellow>Lưu ý trong hành trang có đủ vật phẩm!<color>`,
        nut: "Chắc chắn rồi", huy: "Để tôi suy nghĩ đã",
        can: [{ k: KLH, n: klh, msg: `Hành trang không đủ ${klh} Kim Loại Hiếm.` }, { k: tu, n: 1, msg: `Bạn không có ${t === 1 ? "ấn Tân Thủ" : "ấn cấp trước"} trong hành trang.` }, { k: AKT, n: akt, msg: `Hành trang không đủ ${akt} ấn Kinh Thư.` }],
        thieuTien: `Không đủ ${V(gold)} vạn lượng.`, xong: `<color=green>Nâng cấp thành công:<color> <color=yellow>${ten} ấn - ${cap}<color>` }));
    // Ấn Hoàng Kim (TB_UPGRADE_AN_HK): Ấn Cao Cấp + Tinh Phù theo hệ + 500 KLH + 50 AKT + 10 HKL + 5000 vạn
    const phu = [["ace:qk:2046", "Kim Tinh Phù"], ["ace:qk:2047", "Mộc Tinh Phù"], ["ace:qk:2048", "Thủy Tinh Phù"], ["ace:qk:2049", "Hỏa Tinh Phù"], ["ace:qk:2050", "Thổ Tinh Phù"]][f >> 1];
    them(`anhk_${s}`, { kieu: "tui", ra: `ace:ge:${1088 + f}`, gold: 50000000, menu: `Nâng cấp ${ten} Hoàng Kim ấn`,
      loi: `Để nâng cấp <color=Yellow>${ten} Hoàng Kim ấn<color> cần có:<enter><color=Green>- 1 ấn ${ten} (Cao Cấp)<enter>- 1 ${phu[1]}<enter>- 500 Kim Loại Hiếm<enter>- 50 ấn Kinh Thư<enter>- 10 Hoàng Kim Lệnh<enter>- 5000 vạn lượng<color><enter><color=Yellow>Lưu ý hãy mang đủ vật phẩm<color>`,
      nut: "Tiến hành nâng cấp", huy: "Quay lại",
      can: [{ k: KLH, n: 500, msg: "Hành trang không đủ 500 Kim Loại Hiếm." }, { k: phu[0], n: 1, msg: `Bạn không có ${phu[1]} trong hành trang.` }, { k: AKT, n: 50, msg: "Hành trang không đủ 50 ấn Kinh Thư." },
        { k: HKL, n: 10, msg: "Hành trang không đủ 10 Hoàng Kim Lệnh." }, { k: `ace:sg:${s * 10 + 10}`, n: 1, msg: `Bạn không có ấn ${ten} Cao Cấp trong hành trang.` }],
      thieuTien: "Không đủ 5000 vạn lượng.", xong: `<color=green>Nâng cấp thành công:<color> <color=yellow>${ten} Hoàng Kim ấn<color>` });
    // Chưởng môn: Ấn Tuyệt Đỉnh (nangcapantuyetdinh.lua)
    const anHK = `${ten} Hoàng Kim ấn`, anTD = `Tuyệt Đỉnh ${ten} Hoàng Kim ấn`;
    them(`cm_an:${f}`, { kieu: "giao", ra: `ace:ge:${1099 + f}`, gold: 100000000,
      loi: `Nâng cấp <color=yellow>${anHK}<color> lên <color=green>${anTD}<color> cần có<enter>- Kim Loại Hiếm: <color=gold>500 cái<color><enter>- Tuyệt Đỉnh Tri Thức: <color=gold>50 quyển<color><enter>- Hoàng Kim Lệnh: <color=gold>50 cái<color><enter>- Ngân lượng: <color=gold>10000 vạn<color><enter>Ngươi muốn nâng cấp chưa?`,
      nut: "Ta đã mang đủ, nâng cấp ngay", huy: "Để ta suy nghĩ lại", tieuDe: `Nâng Cấp: ${anHK}`, note: "Đặt vào:<enter>- ấn Hoàng Kim<enter>- 500 Kim Loại Hiếm<enter>- 50 Tuyệt Đỉnh Tri Thức<enter>- 50 Hoàng Kim Lệnh.",
      mon: [mon(anHK), vat(KLH, 500), vat(TDTT, 50), vat(HKL, 50)], la: "Vật phẩm <color=red>%s<color> không phải nguyên liệu nâng cấp!", gop: "Không đủ nguyên liệu yêu cầu!", thieuTien: "Không đủ ngân lượng!",
      xong: `Chúc mừng bạn nâng cấp thành công <color=yellow>${anTD}<color>!` });
  });
  // Hoán đổi Ấn HK / Ấn TĐ / Thần Mã: đặt 1 món + 500 Tiền Đồng + 5000 vạn -> chọn món muốn nhận (hoandoian.lua, hoandoiantuyetdinh.lua, hoandoithanma.lua)
  const hoanDoi = (id, ten, nhom, tieuDe, note, loi, chonLoi, xong) => them(id, { kieu: "giao", gold: 50000000, xu: 500, nhom, tieuDe, note, loi, chonLoi, xong,
    nut: `Đặt ${ten} vào`, huy: "Kết Thúc Đối Thoại", chon: nhom.map(([k, t]) => [k, t]), mot: 1 });
  hoanDoi("hd_anhk", "ấn Hoàng Kim", PHAI.map((t, f) => [`ace:ge:${1088 + f}`, `${t} Hoàng Kim ấn`]), "Đổi qua ấn Hoàng Kim khác", "Chỉ cần bỏ ấn Hoàng Kim<enter>Không cần bỏ Tiền Đồng",
    "Đặt vào ấn Hoàng Kim mà ngươi đang sở hữu<enter><enter><color=Green>Chỉ bỏ ấn Hoàng Kim!<color> <color=Red>Không bỏ Tiền Đồng!<color><enter><enter><color=Gold>Cần 500 Tiền Đồng và 5000 vạn đấy nhé!<color>",
    "<color=green>Chọn loại ấn mà ngươi muốn sở hữu:<color>", "Đổi ấn Hoàng Kim thành công");
  hoanDoi("hd_antd", "Tuyệt Đỉnh ấn", PHAI.map((t, f) => [`ace:ge:${1099 + f}`, `Tuyệt Đỉnh ${t} Hoàng Kim ấn`]), "Đổi Tuyệt Đỉnh ấn khác", "Chỉ bỏ Tuyệt Đỉnh ấn vào khung",
    "Ngươi muốn hoán đổi Tuyệt Đỉnh ấn sang môn phái khác?<enter><enter><color=Green>Chỉ bỏ Tuyệt Đỉnh ấn vào khung!<color><enter><enter><color=Gold>Cần 500 Tiền Đồng và 5000 vạn Ngân lượng.<color>",
    "<color=green>Chọn loại Tuyệt Đỉnh ấn muốn đổi:<color>", "đã hoán đổi Tuyệt Đỉnh ấn thành công!");
  hoanDoi("hd_thanma", "Thần Mã", [["ace:ge:1074", "Hỏa Viêm Thần Mã"], ["ace:ge:1075", "Hắc Tinh Thần Mã"], ["ace:ge:1076", "Hắc Hóa Thần Mã"], ["ace:ge:1077", "Giao Phong Thần Mã"]],
    "Đổi qua Thần Mã khác", "Chỉ cần bỏ Thần Mã<enter>Không cần bỏ Tiền Đồng",
    "Đặt vào Thần Mã mà ngươi đang sở hữu<enter><enter><color=Green>Chỉ bỏ Thần Mã!<color> <color=Red>Không bỏ Tiền Đồng!<color><enter><enter><color=Gold>Cần 500 Tiền Đồng và 5000 vạn đấy nhé!<color>",
    "<color=green>Chọn loại Thần Mã mà ngươi muốn sở hữu:<color>", "Đổi Thần Mã thành công");

  // Trấn Vũ Tướng (nangcapphiphong.lua)
  ["Phi Phong Lăng Vân", "Phi Phong Tuyệt Thế", "Phi Phong Phá Quân", "Phi Phong Ngạo Tuyết", "Phi Phong Kình Lôi", "Phi Phong Ngự Phong", "Phi Phong Phệ Quang", "Phi Phong Khấp Thần", "Phi Phong Kình Thiên", "Phi Phong Vô Cực"]
    .forEach((ten, i, A) => { if (!i) return; const lv = i + 1, mvg = lv * 10, klh = lv * 100, gold = lv * 10000000, tu = A[i - 1];
      them(`pp_${lv}`, { kieu: "giao", ra: `ace:ge:${1077 + lv}`, gold, menu: `Nâng cấp ${ten}`,
        loi: `Nâng cấp lên: <color=green>${ten} (Cấp ${lv})<color><enter>Nguyên liệu cần:<enter>- <color=yellow>${tu} (Cấp ${lv - 1})<color>: 1 cái<enter>- Mảnh Vải Gấm: <color=gold>${mvg} mảnh<color><enter>- Kim Loại Hiếm: <color=gold>${klh} cái<color><enter>- Ngân lượng: <color=gold>${V(gold)} vạn<color>`,
        nut: "Ta đã mang đủ, nâng cấp ngay", huy: "Để ta suy nghĩ lại", tieuDe: `Nâng Cấp: ${ten}`, note: `Bỏ vào:<enter>- 1 ${tu}<enter>- ${mvg} Mảnh Vải Gấm<enter>- ${klh} Kim Loại Hiếm`,
        mon: [mon(tu), vat(MVG, mvg), vat(KLH, klh)], gop: "Không đủ nguyên liệu hoặc ngân lượng!", xong: `Nâng cấp thành công <color=yellow>${ten}<color>!` }); });

  // Kim Câu Thánh (nangcapngua.lua + tudaithanma.lua)
  [["Phi Vân Hoàng Kim", "Bôn Tiêu Hoàng Kim", 10], ["Bôn Tiêu Hoàng Kim", "Phiên Vũ Hoàng Kim", 20], ["Phiên Vũ Hoàng Kim", "Xích Long Câu Hoàng Kim", 30],
    ["Xích Long Câu Hoàng Kim", "Du Huy Hoàng Kim", 40], ["Du Huy Hoàng Kim", "Siêu Quang Hoàng Kim", 50], ["Siêu Quang Hoàng Kim", "Hãn Huyết Long Câu Hoàng Kim", 100]]
    .forEach(([tu, ra, n], i) => them(`ngua_${i + 1}`, { kieu: "giao", ra: `ace:ge:${1068 + i}`, gold: n * 1000000, menu: `Nâng cấp ${ra}`,
      loi: `Nâng cấp: <color=yellow>${tu}<color> lên <color=green>${ra}<color><enter>Yêu cầu nguyên liệu:<enter>- Bắc Đẩu Thuần Mã Thuật: <color=gold>${n} cái<color><enter>- Linh Hồn Chiến Mã: <color=gold>${n} linh hồn<color><enter>- Ngân lượng: <color=gold>${V(n * 1000000)} vạn<color><enter><enter>Ngươi đã mang đủ nguyên liệu chưa?`,
      nut: "Ta đã mang đủ, nâng cấp ngay", huy: "Để ta kiểm tra lại", tieuDe: `Nâng cấp: ${ra}`, note: `Yêu cầu:<enter>${tu}<enter>${n} Bắc Đẩu Thuần Mã Thuật<enter>${n} Linh Hồn Chiến Mã Hoàng Kim<enter>${V(n * 1000000)} vạn.`,
      mon: [{ ...mon(tu), thieu: `Bạn phải bỏ vào đúng loại Chiến Mã <color=yellow>${tu}<color>!` }, vat(BDTM, n), vat(LHCM, n)], la: "Chiến Mã <color=red>%s<color> không hợp lệ!",
      gop: `Không đủ nguyên liệu! Cần ${n} Bắc Đẩu Thuần Mã Thuật và ${n} Linh Hồn Chiến Mã Hoàng Kim.`, thieuTien: "Không đủ ngân lượng!", xong: `Chúc mừng đã nâng cấp thành công <color=yellow>${ra}<color>!` }));
  them("thanma", { kieu: "giao", ngauNhien: ["ace:ge:1074", "ace:ge:1075", "ace:ge:1076", "ace:ge:1077"], gold: 200000000,
    loi: "Nâng cấp:<enter><color=yellow>Hãn Huyết Long Câu Hoàng Kim<color> lên <color=pink>Tứ Đại Thần Mã<color><enter>Yêu cầu nguyên liệu:<enter>- Bắc Đẩu Thuần Mã Thuật: <color=gold>200 cái<color><enter>- Linh Hồn Chiến Mã: <color=gold>200 cái<color><enter>- Hoàng Kim Lệnh: <color=gold>50 cái<color><enter>- Linh Vật Thần Mã: <color=gold>1 cái<color><enter>- Ngân lượng: <color=gold>20000 vạn<color><enter><enter>Tỉ lệ thành công: <color=green>100% (Ngẫu nhiên 1 trong 4)<color>",
    nut: "Ta đã mang đủ, nâng ngay", huy: "Để ta suy nghĩ lại", tieuDe: "Nâng cấp Tứ Đại Thần Mã", note: "Yêu cầu:<enter>Hãn Huyết Long Câu Hoàng Kim<enter>200 Bắc Đẩu Thuần Mã Thuật<enter>200 Linh Hồn Chiến Mã<enter>50 Hoàng Kim Lệnh<enter>1 Linh Vật Thần Mã<enter>20000 vạn",
    mon: [{ ...mon("Hãn Huyết Long Câu Hoàng Kim"), thieu: "Bạn phải bỏ vào một con <color=yellow>Hãn Huyết Long Câu Hoàng Kim<color>!" }, vat(BDTM, 200), vat(LHCM, 200), vat(HKL, 50), vat(LVTM, 1)],
    gop: "Không đủ nguyên liệu yêu cầu!", thieuTien: "Không đủ ngân lượng!", xong: "Chúc mừng đã nâng cấp thành công <color=red>%s<color>!" });
  // Thiết Mã Hùng — Phi Vân HK (thietmahung.lua): ngựa (0,10,5,6..10) = ace:hr:56..60
  them("phivan", { kieu: "tui", ra: "ace:ge:1067",
    loi: "Để sở hữu <color=Yellow>Phi Vân Hoàng Kim<color> cần có:<enter><color=orange>- Ô Van Đạp Tuyết<enter>- Xích Thố<enter>- Tuyệt ảnh<enter>- Đích Lô<enter>- Chiếu Dạ Ngọc Sư Tử<enter>- 10 Linh Hồn Chiến Mã<enter>- Bắc Đẩu Thuần Mã Thuật<color>",
    nut: "Ta đã mang đến đủ rồi!", huy: "Để tôi suy nghĩ đã.",
    can: [["ace:hr:56", "Ô Vân Đạp Tuyết"], ["ace:hr:57", "Xích Thố"], ["ace:hr:58", "Tuyệt ảnh"], ["ace:hr:59", "Đích Lô"], ["ace:hr:60", "Chiếu Dạ Ngọc Sư Tử"]]
      .map(([k, t]) => ({ ks: [k, k.slice(4)], n: 1, msg: `Đùa ta à?<enter><color=green>Tuyệt Thế Danh Mã<color> <color=orange>${t}<color> đâu?` }))
      .concat([{ k: LHCM, n: 10, msg: "Đùa ta à?<enter>Sao không có <color=green>10 Linh Hồn Chiến Mã<color>?" }, { k: BDTM, n: 1, msg: "Đùa ta à?<enter>Sao không có <color=green>Bắc Đẩu Thuần Mã Thuật<color>?" }]),
    xong: "<color=green>Chúc mừng bạn đã nhận được chiến mã<color> <color=yellow>Phi Vân Hoàng Kim<color>" });

  // Chân Vũ Tôn — Tín Vật Hoàng Kim (đúng số món của bộ) + Rương Kim Quang (tinvathoangkim.lua)
  [["hc", "Hiệp Cốt", ["Hiệp Cốt Thiết Huyết Sam", "Hiệp Cốt Đa Tình Hoàn", "Hiệp Cốt Đan Tâm Giới", "Hiệp Cốt Tình ý Kết"]],
    ["nt", "Nhu Tình", ["Nhu Tình Cân Quốc Nghê Thường", "Nhu Tình Thục Nữ Hạng Liên", "Nhu Tình Phụng Nghi Giới Chỉ", "Nhu Tình Tuệ Tâm Ngọc Bội"]],
    ["dq", "Định Quốc", ["Định Quốc Thanh Sa Trường Sam", "Định Quốc Ô Sa Phát Quán", "Định Quốc Xích Quyên Nhuyễn Ngoa", "Định Quốc Tử Đằng Hộ Uyển", "Định Quốc Ngân Tàm Yêu Đái"]],
    ["ab", "An Bang", ["An Bang Băng Tinh Thạch Hạng Liên", "An Bang Cúc Hoa Thạch Chỉ Hoàn", "An Bang Điền Hoàng Thạch Ngọc Bội", "An Bang Kê Huyết Thạch Giới Chỉ"]]]
    .forEach(([id, ten, bo]) => them(`tv_${id}`, { kieu: "giao", ra: TINVAT[id], gold: 5000000, xu: 50, menu: `Đổi Tín Vật ${ten}`, boDung: bo.length,
      loi: `Đặt vào bộ trang bị ${ten}<enter><enter><color=Green>Chỉ bỏ bộ ${ten}!<color> <color=Red>Không bỏ Tiền Đồng!<color><enter><enter><color=Gold>Cần 50 Tiền Đồng và 500 vạn đấy nhé!<color>`,
      nut: `Đặt bộ trang bị ${ten} vào`, huy: "Kết Thúc Đối Thoại", tieuDe: `Đổi Tín Vật ${ten}`, note: `Chỉ cần bỏ bộ ${ten}<enter>Không cần bỏ Tiền Đồng`,
      mon: bo.map((t) => ({ ...mon(t), thieu: `Xin kiểm tra kỹ, trang bị bạn đưa ta không đúng bộ ${ten}!` })), la: `Xin kiểm tra kỹ, trang bị bạn đưa ta không đúng bộ ${ten}!`,
      thieuTien: "Không đủ 500 vạn lượng.<enter>Tiền đâu sao không đủ!", thieuXu: "Khách quan đang trêu chọc tiểu nhân hay thật sự người có đủ 50 Tiền Đồng không?",
      xong: `Đổi Tín Vật ${ten} thành công` }));
  them("kimquang", { kieu: "giao", ra: "ace:ms:4925", gold: 50000000,
    loi: "Ngươi muốn chế tạo <color=yellow>Rương Kim Quang<color>?<enter>Yêu cầu lễ vật:<enter>- <color=yellow>Kế Nghiệp Bôn Lôi Toàn Long Thương<color><enter>- <color=green>4 Tín Vật (Hiệp Cốt, Nhu Tình, Định Quốc, An Bang)<enter>- 20 Tuyệt Đỉnh Tri Thức<enter>- 5000 vạn lượng Ngân lượng<color>",
    nut: "Ta mang đủ lễ vật, chế tạo ngay", huy: "Để ta suy nghĩ lại", tieuDe: "Chế Tạo Kim Quang", note: "Bỏ vào:<enter>- Thương Kế Nghiệp<enter>- 4 loại Tín vật<enter>- 20 Tuyệt Đỉnh Tri Thức",
    mon: [{ ...mon("Kế Nghiệp Bôn Lôi Toàn Long Thương"), thieu: "Bạn phải bỏ vào <color=yellow>Kế Nghiệp Bôn Lôi Toàn Long Thương<color>!" },
      ...Object.values(TINVAT).map((k) => ({ ...vat(k, 1), thieu: `Bạn thiếu <color=yellow>${tenK(k)}<color>!` })), { ...vat(TDTT, 20), thieu: "Bạn thiếu <color=yellow>Tuyệt Đỉnh Tri Thức<color>. Cần có 20 cái!" }],
    thieuTien: "Bạn không mang đủ <color=gold>5000 vạn lượng<color>!", xong: "Chế tạo <color=yellow>Rương Kim Quang<color> thành công!" });
  // Phân tách đồ HKMP (hoangkimlenh.lua HKMPRac): đúng 5 món HKMP / Trấn Bang Chi Bảo + 50 Tiền Đồng -> 3 LB Boss HK Chỉ Định
  const laHkmp = (it) => {
    if (!it || typeof it.k !== "string" || !it.k.startsWith("ace:ge:")) return false;
    const x = N.BY.get(it.k);
    return !!(x && (x.gr === "hkmp" || x.gr === "tbcb" || (x.n && x.n.includes("Trấn Bang Chi Bảo"))));
  };
  them("phantach", { kieu: "giao", ra: "ace:ms:4915", raN: 3, xu: 50, boDung: 5,
    loi: "Đặt vào 5 món Trang Bị<enter><color=yellow>Hoàng Kim Môn Phái<color> hoặc <color=yellow>Trấn Bang Chi Bảo<color><enter>Đổi lấy <color=green>3 Lệnh Bài Boss Hoàng Kim Chỉ Định<color>",
    nut: "Được thôi!", huy: "Kết Thúc Đối Thoại", tieuDe: "Đổi Hoàng Kim Lệnh", note: "Đặt vào 5 món trang bị<enter>Hoàng Kim Môn Phái<enter>hoặc<enter>Trấn Bang Chi Bảo",
    mon: [{ ten: "trang bị Hoàng Kim Môn Phái / Trấn Bang Chi Bảo", test: laHkmp, n: 5, mon: 1 }], la: "Xin kiểm tra kỹ, trang bị bạn đưa ta không phù hợp yêu cầu!",
    thieuXu: "Khách quan đang trêu chọc tiểu nhân hay thật sự người có đủ 50 Tiền Đồng không?", xong: "Đổi trang bị Thành Công" });

  // Chưởng môn — Trang bị Tuyệt Đỉnh Hoàng Kim (tuyetdinhhoangkimmonphai.lua): món HKMP + bí kíp hệ + 50 TDTT + 20 HKL + 2000 vạn -> bản TĐ của món đó
  for (const [phai, ds] of Object.entries(DATA.hkmp || {})) ds.forEach((o, i) => o.mon.forEach((m, j) => them(`cm_hk:${phai}:${i}:${j}`, { kieu: "giao", ra: m.ra, gold: 20000000, phai, he: o.he, menu: `Nâng cấp: ${m.ten}`,
    loi: `Món đồ: <color=yellow>${m.ten}<color><enter>Yêu cầu:<enter>- <color=green>Bí Kíp ${phai} hệ ${o.he}<color><enter>- <color=green>50 Tuyệt Đỉnh Tri Thức<color><enter>- <color=green>20 Hoàng Kim Lệnh<color><enter>- <color=green>2000 vạn lượng Ngân lượng.<color>`,
    nut: "Ta đã mang đủ, nâng cấp thôi nào!", huy: "Quay lại", tieuDe: `Nâng Cấp: ${m.ten}`, note: "Bỏ vào:<enter>- Trang bị Hoàng Kim<enter>- Bí Kíp theo hệ Trang Bị<enter>- 50 Tuyệt Đỉnh Tri Thức<enter>- 20 Hoàng Kim Lệnh",
    mon: [{ ten: m.ten, test: laK(m.tu), n: 1, mon: 1, thieu: `Vật phẩm này không phải <color=yellow>${m.ten}<color>!` }, vat(`ace:ms:${o.bk[2]}`, 1), vat(TDTT, 50), vat(HKL, 20)],
    gop: "Không đủ nguyên liệu hoặc ngân lượng!", xong: `Nâng cấp thành công <color=yellow>Tuyệt Đỉnh ${m.ten}<color>!` })));

  // ---------- thực hiện ----------
  const fmt = (s, a) => String(s || "").replace("%s", a);
  const sao = (h) => ({ bag: JSON.parse(JSON.stringify(h.bag || [])), gold: h.gold, xu: h.xu, uN: h.uN });
  const traLai = (h, s) => { h.bag = s.bag; h.gold = s.gold; h.xu = s.xu; h.uN = s.uN; };
  const tienDu = (h, c) => {
    if (c.gold && (h.gold || 0) < c.gold) return c.thieuTien || `Không đủ ${V(c.gold)} vạn lượng.`;
    if (c.xu && (h.xu | 0) < c.xu) return c.thieuXu || `Không đủ ${c.xu} Tiền Đồng (đang có ${h.xu | 0}).`;
    return null;
  };
  const traTien = (h, c) => { if (c.gold) h.gold -= c.gold; if (c.xu) h.xu = (h.xu | 0) - c.xu; };
  const phat = (h, c, chon) => {
    const k = chon || (c.ngauNhien ? c.ngauNhien[Math.floor(Math.random() * c.ngauNhien.length)] : c.ra);
    let r = null;
    for (let i = 0; i < (c.raN || 1); i++) { r = phatItem(h, k, 1); if (!r.ok) return r; }
    return { ok: 1, k, ten: (c.raN > 1 ? `${c.raN} × ` : "") + r.x.n };
  };

  function lamTui(h, c) {
    for (const v of c.can) {
      const co = v.ks ? Math.max(...v.ks.map((k) => demVat(h, k))) : demVat(h, v.k);
      if (co < v.n) return { ok: 0, msg: v.msg, say: 1 };
    }
    const t = tienDu(h, c); if (t) return { ok: 0, msg: t, say: 1 };
    const s = sao(h);
    traTien(h, c);
    for (const v of c.can) { if (v.ks) { const k = v.ks.find((x) => demVat(h, x) >= v.n); truVat(h, k, v.n); } else truVat(h, v.k, v.n); }
    const r = phat(h, c);
    if (!r.ok) { traLai(h, s); return r; }
    return { ok: 1, msg: fmt(c.xong, r.ten) };
  }

  function lamGiao(h, c, b) {
    const ds = Array.isArray(b && b.ds) ? [...new Set(b.ds.map((u) => +u).filter((u) => u > 0))] : [];
    if (!ds.length) return { ok: 0, msg: "Hãy đặt vật phẩm vào khung." };
    const mons = ds.map((u) => (h.bag || []).find((o) => o && o.u === u));
    if (mons.some((o) => !o)) return { ok: 0, msg: "Vật phẩm trong khung không còn ở hành trang, hãy đặt lại." };
    if (c.mot && mons.length !== 1) return { ok: 0, msg: "Xin kiểm tra kỹ, trang bị bạn đưa ta không phù hợp yêu cầu!", say: 1 };
    if (c.boDung && mons.length !== c.boDung) return { ok: 0, msg: c.la || `Xin kiểm tra kỹ, trang bị bạn đưa ta không phù hợp yêu cầu (Cần ${c.boDung} món)!`, say: 1 };
    // Hoán đổi: 1 món thuộc nhóm + món muốn nhận
    if (c.nhom) {
      if (!c.nhom.some(([k]) => k === mons[0].k)) return { ok: 0, msg: c.id === "hd_antd" ? "Vật phẩm này không phải Tuyệt Đỉnh ấn!" : "Xin kiểm tra kỹ, trang bị bạn đưa ta không phù hợp yêu cầu!", say: 1 };
      const chon = String((b && b.chon) || "");
      if (!c.nhom.some(([k]) => k === chon)) return { ok: 0, msg: "Hãy chọn món muốn nhận." };
      const t = tienDu(h, c); if (t) return { ok: 0, msg: t, say: 1 };
      const s = sao(h);
      h.bag.splice(h.bag.indexOf(mons[0]), 1);
      traTien(h, c);
      const r = phat(h, c, chon);
      if (!r.ok) { traLai(h, s); return r; }
      return { ok: 1, msg: `Chúc Mừng ${h.name || ""} ${c.xong}: nhận ${r.ten}` };
    }
    // gán từng món trong khung cho dòng công thức đầu tiên khớp (như chuỗi if/elseif của OnConfirm)
    const dem = c.mon.map(() => []);
    for (const it of mons) {
      let i = c.mon.findIndex((v, j) => v.test(it) && (!v.mon || dem[j].length < v.n));
      if (i < 0) i = c.mon.findIndex((v) => v.test(it)); // món thừa cùng loại: để trong khung, không trừ
      if (i < 0) return { ok: 0, msg: fmt(c.la || "Vật phẩm <color=red>%s<color> không hợp lệ!", tenK(it.k) || it.k), say: 1 };
      dem[i].push(it);
    }
    for (let i = 0; i < c.mon.length; i++) {
      const v = c.mon[i], co = v.mon ? dem[i].length : dem[i].reduce((s, it) => s + so(it), 0);
      if (co < v.n) return { ok: 0, msg: v.thieu || c.gop || (v.mon ? `Bạn phải bỏ vào <color=yellow>${v.ten}<color>!` : `Bạn thiếu <color=yellow>${v.ten}<color> (Cần ${v.n} cái)!`), say: 1 };
    }
    const t = tienDu(h, c); if (t) return { ok: 0, msg: t, say: 1 };
    const s = sao(h);
    for (let i = 0; i < c.mon.length; i++) {
      let can = c.mon[i].n;
      for (const it of dem[i]) {
        if (can <= 0) break;
        const lay = c.mon[i].mon ? so(it) : Math.min(can, so(it));
        if (lay >= so(it)) h.bag.splice(h.bag.indexOf(it), 1); else it.n = so(it) - lay;
        can -= c.mon[i].mon ? 1 : lay;
      }
    }
    traTien(h, c);
    const r = phat(h, c);
    if (!r.ok) { traLai(h, s); return r; }
    return { ok: 1, msg: fmt(c.xong, r.ten) };
  }

  function lam(h, b) {
    const c = C[String((b && b.id) || "")];
    if (!c) return { ok: 0, msg: "Công thức nâng cấp không tồn tại." };
    h.bag = h.bag || [];
    return c.kieu === "tui" ? lamTui(h, c) : lamGiao(h, c, b);
  }
  // lời thoại cho client (không gửi hàm test)
  function danhSach() {
    const out = {};
    for (const [id, c] of Object.entries(C)) out[id] = { kieu: c.kieu, loi: c.loi, nut: c.nut, huy: c.huy, tieuDe: c.tieuDe, note: c.note, menu: c.menu, chonLoi: c.chonLoi, chon: c.chon, phai: c.phai, he: c.he };
    return out;
  }
  return { lam, danhSach, C, DATA };
};
