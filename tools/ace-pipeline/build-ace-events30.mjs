// Build 30 Events Tiểu Âu (EVENT2026 V25.6) chuẩn 100% Item ID PC -> assets/data/ace-events30.json
// + gắn thuộc tính `dung` cho toàn bộ vật phẩm 30 Event trong assets/data/ace-items.json
import fs from "fs";
import path from "path";

const ROOT = path.resolve("D:/PROJECT/JXOFFLINE");
const ACE_PATH = path.join(ROOT, "assets/data/ace-items.json");
const OUT_PATH = path.join(ROOT, "assets/data/ace-events30.json");

const ace = JSON.parse(fs.readFileSync(ACE_PATH, "utf8"));
ace.items = ace.items || {};
ace.base = ace.base || {};

// Dọn các ID ace:ev:* tự sinh ở lần build trước (trừ e30_luu chưa có trong PC)
for (const k of Object.keys(ace.items)) {
  if (k.startsWith("ace:ev:") && k !== "ace:ev:e30_luu") {
    delete ace.items[k];
    delete ace.base[k];
  }
}

function ensureItem(k, n, ic, intro) {
  if (!ace.items[k]) {
    const m = /^ace:(ms|qk|ms0):(\d+)$/.exec(k);
    ace.items[k] = {
      k, n,
      g: 6, d: m && m[1] === "ms0" ? 0 : 1, p: m ? +m[2] : 0,
      gr: "vp", ktc: 1, stack: 1, ic,
      c: [1, 1], intro: intro || n, price: 100, ace: 1,
    };
    ace.base[k] = { intro: intro || n };
  }
  return k;
}

function setDung(k, dung, intro) {
  const it = ace.items[k];
  if (!it) throw new Error("Missing item in ace-items.json: " + k);
  it.ktc = 1;
  it.dung = dung;
  if (intro) {
    it.intro = intro;
    ace.base[k] = ace.base[k] || {};
    ace.base[k].intro = intro;
  }
  return k;
}

function nop(k, ev, tin) {
  return setDung(k, { loai: "evNop", ev, tin });
}

// Bổ sung 3 món PC còn thiếu trong ace-items.json + Hộp Quà Tân Thủ
if (ace.items["ace:ev:e30_luu"]) ace.items["ace:ev:e30_luu"].ic = "item/vietnam/leaguematch/icon_league_copper.png";
ensureItem("ace:ms:1754", 'Chữ "3"', "obj/item/caipiao.png", 'Mảnh chữ "3" trong sự kiện Sinh nhật VLTK 3 tuổi 2008.');
ensureItem("ace:ms0:20", "Hoa hồng (20/11)", "item/questkey/flower.png", "Nguyên liệu ghép Bí kíp gia truyền (Nhà giáo Việt Nam 2007).");
ensureItem("ace:ev:e30_luu", "Lệnh bài Hàn thiết (lưu trữ)", "item/vietnam/leaguematch/icon_league_copper.png", "Mang tới Lễ Quan đổi sang Lệnh bài vinh dự Hàn thiết.");

// Hộp Quà Tân Thủ
ensureItem(
  "ace:ms:tanthu_hop",
  "Hộp Quà Tân Thủ",
  "item/script/item_goldenbox.png",
  "Quà hỗ trợ tân thủ: chứa đầy đủ vật phẩm tân thủ + 1 Vũ Khí Xanh cấp 1 tự chọn loại theo ngũ hành nhân vật (Tốc độ đánh ngoại công +30, nội công +30)."
);
setDung("ace:ms:tanthu_hop", { loai: "hopTanThu" });

// Hộp Quà Tiểu Âu (6,1,1502) — mở ra vật phẩm của Event đang bật
setDung("ace:ms:1502", { loai: "evTieuAuBox" }, "Hộp Quà Tiểu Âu: mở ra nguyên liệu / hộp quà tương ứng với Sự Kiện 30 đang hoạt động.");

// Các nguyên liệu dùng chung nhiều Event
const K_MATDO = nop("ace:ms:196", 7, "Mật Đồ Thần Bí: mang tới Lễ Quan tham gia Sự Kiện #7 hoặc #10.");
const K_PDL = "ace:ms:122"; // Đã có chức năng riêng (Phúc Duyên Lộ Tiểu), không ghi đè dung
const K_HT2 = nop("ace:ms:147", 18, "Huyền Tinh Khoáng Thạch (cấp 2): mang tới Lễ Quan tham gia Sự Kiện #18 / #26.");
const K_THUYTINH = "ace:qk:238"; // Lam Thủy Tinh (dùng chung khảm/tẩy tủy)
const K_TT_TU = "ace:qk:239";    // Tử Thủy Tinh
const K_TT_LUC = "ace:qk:240";   // Lục Thủy Tinh
const K_PDTT = nop("ace:ms:1835", 12, "Phúc Duyên Tinh Thạch: mang tới Lễ Quan tham gia Sự Kiện #12 hoặc #28.");
const K_NGUHOA = "ace:pot:15";   // Ngũ Hoa Ngọc Lộ Hoàn (yn_chunjie_make1: AddItem(1,3,0,0,5,0))
const K_THB = setDung("ace:ms:1027", { loai: "evDung", ev: 4, gold: 100000, giveItems: [["ace:ms:11", 1]] }, "Tiểu Hồng bao: dùng nhận 10 vạn lượng + 1 Pháo Hoa (chuẩn tet05_reward.lua).");
const K_DHB = setDung("ace:ms:1028", { loai: "evDung", ev: 4, gold: 100000, giveItems: [["ace:ms:11", 1], ["ace:ms:15", 1]] }, "Đại Hồng bao: dùng nhận 10 vạn lượng + 1 Pháo Hoa + 1 Phi Phong (chuẩn tet05_reward.lua).");

const EVENTS = [];

// 1. Sinh nhật Võ Lâm 1 tuổi 2006
{
  const sua = nop("ace:qk:975", 1, "Sữa tươi: mang tới Lễ Quan -> Event #1 làm Bánh Sinh Nhật Thượng Hạng.");
  const bot = nop("ace:qk:976", 1, "Bột tinh: mang tới Lễ Quan -> Event #1 làm Bánh Sinh Nhật.");
  const duong = nop("ace:qk:977", 1, "Đường tinh: mang tới Lễ Quan -> Event #1 làm Bánh Sinh Nhật.");
  const trung = nop("ace:qk:978", 1, "Trứng gà: mang tới Lễ Quan -> Event #1 làm Bánh Sinh Nhật Thượng Hạng.");
  const hop = setDung("ace:ms:1099", { loai: "evBox", ev: 1, drops: [[sua, 3], [bot, 47], [duong, 47], [trung, 3]] }, "Hộp quà Sinh nhật: mở nhận Sữa tươi / Bột tinh / Đường tinh / Trứng gà.");
  const banh1 = setDung("ace:ms:1100", { loai: "evDung", ev: 1, exp: 200000, capKey: "e1_exp", capExp: 50000000 }, "Bánh sinh nhật: dùng nhận 200.000 EXP (tối đa 50M EXP).");
  const banh2 = setDung("ace:ms:1101", { loai: "evDung", ev: 1, exp: 1000000, capKey: "e1_exp", capExp: 50000000 }, "Bánh Sinh nhật thượng hạng: dùng nhận 1.000.000 EXP (tối đa 50M EXP).");
  // 4 cây Nến Sinh Nhật chuẩn birthday1_candle.lua (1095..1098)
  const nen1 = setDung("ace:ms:1095", { loai: "evDung", ev: 1, x2Min: 10 }, "Nến Vui vẻ: thắp sáng nhận x2 EXP trong 10 phút.");
  const nen2 = setDung("ace:ms:1096", { loai: "evDung", ev: 1, x2Min: 20 }, "Nến Bình an: thắp sáng nhận x2 EXP trong 20 phút.");
  const nen3 = setDung("ace:ms:1097", { loai: "evDung", ev: 1, x2Min: 30 }, "Nến May mắn: thắp sáng nhận x2 EXP trong 30 phút.");
  const nen4 = setDung("ace:ms:1098", { loai: "evDung", ev: 1, x2Min: 30, x2Team: 1 }, "Nến Hạnh phúc: thắp sáng nhận x2 EXP trong 30 phút cho toàn tổ đội.");
  EVENTS.push({
    id: 1, name: "Sinh nhật Võ Lâm 1 tuổi 2006", minLv: 1,
    desc: "Đánh quái rơi Hộp Quà Sinh Nhật -> Mở lấy nguyên liệu -> Làm Bánh Sinh Nhật (200K / 1M EXP, tối đa 50M EXP) & thắp 4 loại Nến (x2 EXP 10/20/30p).",
    boxDrops: [[hop, 100]],
    drops: [[sua, 3], [bot, 47], [duong, 47], [trung, 3]],
    testKit: [[bot, 20], [duong, 20], [sua, 4], [trung, 4], [hop, 5], [nen1, 1], [nen2, 1], [nen3, 1], [nen4, 1]],
    recipes: [
      { id: "e1_r1", ten: "Làm Bánh Sinh Nhật (5 Bột tinh + 5 Đường tinh)", can: [[bot, 5], [duong, 5]], nhan: [[banh1, 1]] },
      { id: "e1_r2", ten: "Làm Bánh Sinh Nhật Thượng Hạng (5 Bột + 5 Đường + 2 Sữa + 2 Trứng)", can: [[bot, 5], [duong, 5], [sua, 2], [trung, 2]], nhan: [[banh2, 1]] },
    ],
  });
}

// 2. Quốc Khánh Việt Nam 2006
{
  const qua = setDung("ace:ms:1155", {
    loai: "evNop", ev: 2, rid: "e2_r1",
    tin: "Quà Quốc Khánh (Event #2): mang tới Lễ Quan (hoặc bấm dùng khi Event #2 đang bật) để đổi 20.000 lượng.",
  });
  EVENTS.push({
    id: 2, name: "Quốc Khánh Việt Nam 2006", minLv: 50,
    desc: "Cấp 50+: Thu thập Quà Quốc Khánh đổi 20.000 lượng/lần (tối đa 10 lần/ngày, 50 lần/Event).",
    boxDrops: [[qua, 100]],
    drops: [[qua, 100]],
    testKit: [[qua, 15]],
    recipes: [
      { id: "e2_r1", ten: "Đổi 1 Quà Quốc Khánh -> 20.000 lượng", minLv: 50, can: [[qua, 1]], goldNhan: 20000, limitDay: 10, limitTotal: 50 },
    ],
  });
}

// 3. Quốc Khánh Việt Nam 2007
{
  const sao = nop("ace:ms:1494", 3, "Ngôi sao chiến thắng: mang 10 sao + 15 vạn tới Lễ Quan -> Event #3 đổi Hộp Quà Quốc Khánh.");
  const hc = setDung("ace:ms:1496", { loai: "evDung", ev: 3, minLv: 50, exp: 2091945, capKey: "e3_exp", capExp: 400000000 }, "Huy chương Quốc Khánh: Cấp 50+ dùng nhận 2.091.945 EXP (tối đa 400M EXP).");
  const hop = setDung("ace:ms:1495", { loai: "evBox", ev: 3, drops: [[hc, 100]] }, "Quà Quốc Khánh (2007): mở nhận chắc chắn 1 Huy chương Quốc Khánh.");
  EVENTS.push({
    id: 3, name: "Quốc Khánh Việt Nam 2007", minLv: 50,
    desc: "10 Ngôi sao chiến thắng + 150.000 lượng -> Hộp Quà Quốc Khánh -> Huy chương Quốc Khánh (2.091.945 EXP, tối đa 50 hộp/ngày, 400M EXP).",
    boxDrops: [[sao, 100]],
    drops: [[sao, 100]],
    testKit: [[sao, 30]],
    recipes: [
      { id: "e3_r1", ten: "Đổi Quà Quốc Khánh (10 Ngôi sao + 15 vạn lượng)", can: [[sao, 10]], gold: 150000, nhan: [[hop, 1]], limitDay: 50 },
    ],
  });
}

// 4. Tết Mâm Ngũ Quả 2005
{
  const q1 = nop("ace:qk:951", 4, "Mãng cầu: mang tới Lễ Quan -> Event #4.");
  const q2 = nop("ace:qk:952", 4, "Dừa: mang tới Lễ Quan -> Event #4.");
  const q3 = nop("ace:qk:953", 4, "Đu đủ: mang tới Lễ Quan -> Event #4.");
  const q4 = nop("ace:qk:954", 4, "Xoài: mang tới Lễ Quan -> Event #4.");
  const q5 = nop("ace:qk:955", 4, "Sung: mang tới Lễ Quan -> Event #4.");
  // Chuẩn PC event/yn_chunjie/event.lua & tet05_reward.lua: 1023..1028 + ngẫu nhiên 3 loại Thủy Tinh (238..240)
  const b1 = setDung("ace:ms:1023", { loai: "evDung", ev: 4, expRand: [10000, 15000, 20000], capKey: "e4_exp", capExp: 300000000 }, "Bánh chưng Thập cẩm: dùng nhận ngẫu nhiên 10K/15K/20K EXP.");
  const b2 = setDung("ace:ms:1024", { loai: "evDung", ev: 4, hpMpBuffMin: 10 }, "Bánh tét nhân đậu: dùng tăng Sinh lực & Nội lực trong 10 phút.");
  const b3 = setDung("ace:ms:1025", { loai: "evDung", ev: 4, exp: 500000, capKey: "e4_exp", capExp: 300000000 }, "Bánh tét thập cẩm: dùng nhận 500.000 EXP.");
  const b4 = setDung("ace:ms:1026", { loai: "evDung", ev: 4, exp: 3000000, capKey: "e4_exp", capExp: 300000000 }, "Bánh Chưng thượng hạng: dùng nhận 3.000.000 EXP.");
  EVENTS.push({
    id: 4, name: "Tết Mâm Ngũ Quả 2005", minLv: 1,
    desc: "Thu thập 5 loại quả (Mãng cầu 50%, Dừa 25%, Đu đủ 12%, Xoài 8%, Sung 5%) -> làm bánh (1023..1026) hoặc ghép Mâm Ngũ Quả nhận Thủy Tinh ngẫu nhiên + 50% Tiểu/Đại Hồng bao.",
    boxDrops: [[q1, 50], [q2, 25], [q3, 12], [q4, 8], [q5, 5]],
    drops: [[q1, 50], [q2, 25], [q3, 12], [q4, 8], [q5, 5]],
    testKit: [[q1, 10], [q2, 10], [q3, 10], [q4, 10], [q5, 10]],
    recipes: [
      { id: "e4_r1", ten: "5 Mãng cầu -> Ngũ Hoa Ngọc Lộ Hoàn", can: [[q1, 5]], nhan: [[K_NGUHOA, 1]] },
      { id: "e4_r2", ten: "5 Dừa -> Bánh chưng Thập cẩm (10K-20K EXP)", can: [[q2, 5]], nhan: [[b1, 1]] },
      { id: "e4_r3", ten: "5 Đu đủ -> Bánh tét nhân đậu (+HP/MP 10p)", can: [[q3, 5]], nhan: [[b2, 1]] },
      { id: "e4_r4", ten: "5 Xoài -> Bánh tét thập cẩm (500K EXP)", can: [[q4, 5]], nhan: [[b3, 1]] },
      { id: "e4_r5", ten: "5 Sung -> Bánh Chưng thượng hạng (3M EXP)", can: [[q5, 5]], nhan: [[b4, 1]] },
      { id: "e4_r6", ten: "Ghép Mâm Ngũ Quả (mỗi loại x5) -> Thủy Tinh (Lam/Tử/Lục) + 50% Hồng Bao", can: [[q1, 5], [q2, 5], [q3, 5], [q4, 5], [q5, 5]], nhanRand: [[K_THUYTINH, 1], [K_TT_TU, 1], [K_TT_LUC, 1]], bonus: [[K_THB, 25], [K_DHB, 25]] },
    ],
  });
}

// 5. Vu Lan 2006
{
  const lh = [
    nop("ace:ms:1126", 5, "Kim Liên hoa: mang tới Lễ Quan -> Event #5 kết Vòng Liên Hoa."),
    nop("ace:ms:1127", 5, "Mộc Liên Hoa: mang tới Lễ Quan -> Event #5 kết Vòng Liên Hoa."),
    nop("ace:ms:1128", 5, "Thủy Liên Hoa: mang tới Lễ Quan -> Event #5 kết Vòng Liên Hoa."),
    nop("ace:ms:1129", 5, "Hỏa Liên Hoa: mang tới Lễ Quan -> Event #5 kết Vòng Liên Hoa."),
    nop("ace:ms:1130", 5, "Thổ Liên Hoa: mang tới Lễ Quan -> Event #5 kết Vòng Liên Hoa."),
  ];
  const vong = [
    nop("ace:ms:1131", 5, "Vòng Kim Liên Hoa: mang tới Lễ Quan -> Event #5 dâng vòng nhận 500K EXP."),
    nop("ace:ms:1132", 5, "Vòng Mộc Liên Hoa: mang tới Lễ Quan -> Event #5 dâng vòng nhận 500K EXP."),
    nop("ace:ms:1133", 5, "Vòng Thủy Liên Hoa: mang tới Lễ Quan -> Event #5 dâng vòng nhận 500K EXP."),
    nop("ace:ms:1134", 5, "Vòng Hỏa Liên Hoa: mang tới Lễ Quan -> Event #5 dâng vòng nhận 500K EXP."),
    nop("ace:ms:1135", 5, "Vòng Thổ Liên Hoa: mang tới Lễ Quan -> Event #5 dâng vòng nhận 500K EXP."),
  ];
  const lixi = setDung("ace:ms:1136", { loai: "evDung", ev: 5, exp: 500000 }, "Bao lì xì (Vu Lan): mở nhận 500.000 EXP.");
  const heTen = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];
  EVENTS.push({
    id: 5, name: "Vu Lan 2006", minLv: 30,
    desc: "Cấp 30+: 9 Liên Hoa cùng loại + 1 vạn -> 1 Vòng Liên Hoa (2/loại/ngày). Dâng 1 vòng = 500K EXP; dâng đủ 5 vòng = 1M EXP + Bao lì xì.",
    boxDrops: lh.map((k) => [k, 20]),
    drops: lh.map((k) => [k, 20]),
    testKit: lh.map((k) => [k, 18]),
    recipes: [
      ...lh.map((k, i) => ({ id: `e5_k${i}`, ten: `Kết Vòng ${heTen[i]} Liên Hoa (9 hoa + 1 vạn)`, minLv: 30, can: [[k, 9]], gold: 10000, nhan: [[vong[i], 1]], limitDay: 2 })),
      ...vong.map((k, i) => ({ id: `e5_d${i}`, ten: `Dâng Vòng ${heTen[i]} Liên Hoa -> 500.000 EXP`, minLv: 30, can: [[k, 1]], expNhan: 500000, limitTotal: 24 })),
      { id: "e5_d5", ten: "Dâng đủ bộ 5 Vòng Liên Hoa -> 1.000.000 EXP + Bao lì xì", minLv: 30, can: vong.map((k) => [k, 1]), expNhan: 1000000, nhan: [[lixi, 1]], limitTotal: 12 },
    ],
  });
}

// 6. Sinh nhật VLTK 3 tuổi 2008
{
  const c = [
    nop("ace:ms:1752", 6, 'Chữ "Mừng": mang tới Lễ Quan -> Event #6.'),
    nop("ace:ms:1753", 6, 'Chữ "VLTK": mang tới Lễ Quan -> Event #6.'),
    nop("ace:ms:1754", 6, 'Chữ "3": mang tới Lễ Quan -> Event #6.'),
    nop("ace:ms:1755", 6, 'Chữ "Tuổi": mang tới Lễ Quan -> Event #6.'),
    nop("ace:ms:1756", 6, 'Chữ "Phong": mang tới Lễ Quan -> Event #6.'),
    nop("ace:ms:1757", 6, 'Chữ "Hỏa": mang tới Lễ Quan -> Event #6.'),
    nop("ace:ms:1758", 6, 'Chữ "Liên": mang tới Lễ Quan -> Event #6.'),
    nop("ace:ms:1759", 6, 'Chữ "Thành": mang tới Lễ Quan -> Event #6.'),
  ];
  const lebao = nop("ace:ms:1760", 6, "Đại Hỷ Lễ Bao: mang tới Lễ Quan -> Event #6 ghép Bánh Kem Cát Tường.");
  const tuiX = setDung("ace:ms:1748", { loai: "evBox", ev: 6, drops: c.map((k, i) => [k, i < 4 ? 15 : 10]) }, "Túi Đại Hỷ Xuân: mở nhận ngẫu nhiên 1 mảnh chữ kỷ niệm 3 tuổi.");
  const tuiH = setDung("ace:ms:1749", { loai: "evBox", ev: 6, drops: c.map((k, i) => [k, i < 4 ? 10 : 15]) }, "Túi Đại Hỷ Hạ: mở nhận ngẫu nhiên 1 mảnh chữ kỷ niệm 3 tuổi.");
  const tuiT = setDung("ace:ms:1750", { loai: "evBox", ev: 6, drops: c.map((k) => [k, 12.5]) }, "Túi Đại Hỷ Thu: mở nhận ngẫu nhiên 1 mảnh chữ kỷ niệm 3 tuổi.");
  const tuiD = setDung("ace:ms:1751", { loai: "evBox", ev: 6, drops: c.map((k) => [k, 12.5]) }, "Túi Đại Hỷ Đông: mở nhận ngẫu nhiên 1 mảnh chữ kỷ niệm 3 tuổi.");
  const bk1 = setDung("ace:ms:1761", { loai: "evDung", ev: 6, minLv: 50, exp: 1500000, capKey: "e6_exp", capExp: 1500000000 }, "Bánh Kem Như ý: Cấp 50+ dùng nhận 1.500.000 EXP.");
  const bk2 = setDung("ace:ms:1762", { loai: "evDung", ev: 6, minLv: 50, exp: 3000000, capKey: "e6_exp", capExp: 1500000000 }, "Bánh Kem Cát Tường: Cấp 50+ dùng nhận 3.000.000 EXP.");
  EVENTS.push({
    id: 6, name: "Sinh nhật VLTK 3 tuổi 2008", minLv: 50,
    desc: "Cấp 50+: Mở Túi Đại Hỷ Xuân/Hạ/Thu/Đông lấy 8 mảnh chữ -> Đổi Phong-Hỏa-Liên-Thành (2M EXP) hoặc Bánh Kem Như ý (1.5M) / Cát Tường (3M).",
    boxDrops: [[tuiX, 24.5], [tuiH, 24.5], [tuiT, 24.5], [tuiD, 24.5], [lebao, 2]],
    drops: [[tuiX, 24.5], [tuiH, 24.5], [tuiT, 24.5], [tuiD, 24.5], [lebao, 2]],
    testKit: [...c.map((k) => [k, 6]), [lebao, 2], [tuiX, 4]],
    recipes: [
      { id: "e6_r1", ten: "Phong + Hỏa + Liên + Thành + 3 vạn -> 2.000.000 EXP", minLv: 50, can: [[c[4], 1], [c[5], 1], [c[6], 1], [c[7], 1]], gold: 30000, expNhan: 2000000, limitTotal: 100 },
      { id: "e6_r2", ten: "3 bộ Mừng-VLTK-3-Tuổi + 10 vạn -> Bánh Kem Như ý", minLv: 50, can: [[c[0], 3], [c[1], 3], [c[2], 3], [c[3], 3]], gold: 100000, nhan: [[bk1, 1]] },
      { id: "e6_r3", ten: "3 bộ Mừng-VLTK-3-Tuổi + 1 Đại Hỷ Lễ Bao -> Bánh Kem Cát Tường", minLv: 50, can: [[c[0], 3], [c[1], 3], [c[2], 3], [c[3], 3], [lebao, 1]], nhan: [[bk2, 1]] },
    ],
  });
}

// 7. Thu thập Mật đồ thần bí 2007
{
  const kt = nop("ace:ms:1376", 7, "Kim Thạch: mang tới Lễ Quan -> Event #7 ghép Hoàng Kim Bảo Hạp.");
  const rb = setDung("ace:ms:1378", { loai: "evDung", ev: 7, exp: 1000000 }, "Rương bạc: mở nhận 1.000.000 EXP.");
  const hk = setDung("ace:ms:1377", { loai: "evDung", ev: 7, exp: 3000000 }, "Hoàng Kim Bảo Hạp: mở nhận 3.000.000 EXP.");
  EVENTS.push({
    id: 7, name: "Thu thập Mật đồ thần bí 2007", minLv: 50,
    desc: "Cấp 50+: 10 Mật đồ -> Rương bạc (1M EXP); 10 Mật đồ + 1 Kim Thạch -> Hoàng Kim Bảo Hạp (3M EXP).",
    boxDrops: [[K_MATDO, 98], [kt, 2]],
    drops: [[K_MATDO, 98], [kt, 2]],
    testKit: [[K_MATDO, 30], [kt, 3]],
    recipes: [
      { id: "e7_r1", ten: "10 Mật đồ thần bí -> Rương bạc (1M EXP)", minLv: 50, can: [[K_MATDO, 10]], nhan: [[rb, 1]] },
      { id: "e7_r2", ten: "10 Mật đồ thần bí + 1 Kim Thạch -> Hoàng Kim Bảo Hạp (3M EXP)", minLv: 50, can: [[K_MATDO, 10], [kt, 1]], nhan: [[hk, 1]] },
    ],
  });
}

// 8. Sinh nhật VLTK 2 tuổi 2007
{
  const hoa = nop("ace:ms:1438", 8, "Hoa hồng đỏ: mang tới Lễ Quan -> Event #8 đổi Hộp quà.");
  const no = nop("ace:ms:1437", 8, "Nơ đỏ: mang tới Lễ Quan -> Event #8 đổi Hộp quà xanh.");
  const giay = nop("ace:ms:1436", 8, "Giấy gói hoa: mang tới Lễ Quan -> Event #8 đổi Hộp quà vàng.");
  const b1 = setDung("ace:ms:1442", { loai: "evDung", ev: 8, exp: 200000, capKey: "e8_exp", capExp: 400000000 }, "Bánh bông lan: dùng nhận 200.000 EXP.");
  const b2 = setDung("ace:ms:1443", { loai: "evDung", ev: 8, exp: 500000, capKey: "e8_exp", capExp: 400000000 }, "Bánh kem: dùng nhận 500.000 EXP.");
  const b3 = setDung("ace:ms:1444", { loai: "evDung", ev: 8, exp: 1000000, capKey: "e8_exp", capExp: 400000000 }, "Bánh kem đặc biệt: dùng nhận 1.000.000 EXP.");
  const h1 = setDung("ace:ms:1439", { loai: "evBox", ev: 8, drops: [[b1, 100]] }, "Hộp quà trắng: mở nhận Bánh bông lan.");
  const h2 = setDung("ace:ms:1441", { loai: "evBox", ev: 8, drops: [[b2, 100]] }, "Hộp quà xanh: mở nhận Bánh kem.");
  const h3 = setDung("ace:ms:1440", { loai: "evBox", ev: 8, drops: [[b3, 100]] }, "Hộp quà vàng: mở nhận Bánh kem đặc biệt.");
  EVENTS.push({
    id: 8, name: "Sinh nhật VLTK 2 tuổi 2007", minLv: 1,
    desc: "Hoa hồng đỏ (98%), Nơ đỏ (1%), Giấy gói hoa (1%) -> đổi 3 loại Hộp quà -> mở lấy Bánh nhận 200K / 500K / 1M EXP (tối đa 400M EXP).",
    boxDrops: [[hoa, 98], [no, 1], [giay, 1]],
    drops: [[hoa, 98], [no, 1], [giay, 1]],
    testKit: [[hoa, 30], [no, 2], [giay, 2]],
    recipes: [
      { id: "e8_r1", ten: "10 Hoa hồng đỏ -> Hộp quà trắng (200K EXP)", can: [[hoa, 10]], nhan: [[h1, 1]] },
      { id: "e8_r2", ten: "10 Hoa hồng đỏ + 1 Nơ đỏ -> Hộp quà xanh (500K EXP)", can: [[hoa, 10], [no, 1]], nhan: [[h2, 1]] },
      { id: "e8_r3", ten: "10 Hoa hồng đỏ + 1 Giấy gói hoa -> Hộp quà vàng (1M EXP)", can: [[hoa, 10], [giay, 1]], nhan: [[h3, 1]] },
    ],
  });
}

// 9. Quốc tế Phụ nữ 8/3/2009
{
  const son = nop("ace:ms:1960", 9, "Thỏi Son: mang tới Lễ Quan -> Event #9 đổi 8 điểm trang sức.");
  const kep = nop("ace:ms:1961", 9, "Kẹp Tóc: mang tới Lễ Quan -> Event #9 đổi 1 điểm trang sức.");
  const guong = nop("ace:ms:1962", 9, "Gương: mang tới Lễ Quan -> Event #9 đổi 4 điểm trang sức.");
  const luoc = nop("ace:ms:1963", 9, "Lược: mang tới Lễ Quan -> Event #9 đổi 2 điểm trang sức.");
  const hop = setDung("ace:ms:1959", { loai: "evBox", ev: 9, drops: [[son, 10], [kep, 40], [guong, 20], [luoc, 30]] }, "Hộp Trang Sức: mở nhận Thỏi Son / Kẹp Tóc / Gương / Lược.");
  const thiep = setDung("ace:ms:1958", { loai: "evDung", ev: 9, minLv: 50, exp: 2000000, capKey: "e9_thiep", capExp: 300000000 }, "Thiệp Hoa Hồng: Cấp 50+ dùng nhận 2.000.000 EXP (tối đa 300M EXP).");
  const ts1 = setDung("ace:ms:1964", { loai: "evDung", ev: 9, minLv: 50, exp: 1000000, capKey: "e9_ts", capExp: 800000000, bonusChance: 10, bonusItem: thiep }, "Dây chuyền (8/3): Cấp 50+ dùng nhận 1M EXP + 10% Thiệp Hoa Hồng.");
  setDung("ace:ms:1965", { loai: "evDung", ev: 9, minLv: 50, exp: 1000000, capKey: "e9_ts", capExp: 800000000, bonusChance: 10, bonusItem: thiep });
  setDung("ace:ms:1966", { loai: "evDung", ev: 9, minLv: 50, exp: 1000000, capKey: "e9_ts", capExp: 800000000, bonusChance: 10, bonusItem: thiep });
  setDung("ace:ms:1967", { loai: "evDung", ev: 9, minLv: 50, exp: 1000000, capKey: "e9_ts", capExp: 800000000, bonusChance: 10, bonusItem: thiep });
  const ts2 = setDung("ace:ms:1968", { loai: "evDung", ev: 9, minLv: 50, exp: 3000000, capKey: "e9_ts", capExp: 800000000, bonusChance: 30, bonusItem: thiep }, "Khăn Quàng Cổ (8/3): Cấp 50+ dùng nhận 3M EXP + 30% Thiệp Hoa Hồng.");
  setDung("ace:ms:1969", { loai: "evDung", ev: 9, minLv: 50, exp: 3000000, capKey: "e9_ts", capExp: 800000000, bonusChance: 30, bonusItem: thiep });
  EVENTS.push({
    id: 9, name: "Quốc tế Phụ nữ 8/3/2009", minLv: 50,
    desc: "Cấp 50+: Mở Hộp Trang Sức -> đổi thành điểm -> đổi Trang Sức 10 điểm (1M EXP) / 35 điểm (3M EXP) + tỷ lệ nhận Thiệp Hoa Hồng (2M EXP).",
    boxDrops: [[hop, 100]],
    drops: [[hop, 100]],
    testKit: [[hop, 10], [son, 5], [guong, 5]],
    recipes: [
      { id: "e9_p1", ten: "Đổi 1 Thỏi Son -> +8 điểm 8/3", minLv: 50, can: [[son, 1]], evDiemNhan: 8 },
      { id: "e9_p2", ten: "Đổi 1 Gương -> +4 điểm 8/3", minLv: 50, can: [[guong, 1]], evDiemNhan: 4 },
      { id: "e9_p3", ten: "Đổi 1 Lược -> +2 điểm 8/3", minLv: 50, can: [[luoc, 1]], evDiemNhan: 2 },
      { id: "e9_p4", ten: "Đổi 1 Kẹp Tóc -> +1 điểm 8/3", minLv: 50, can: [[kep, 1]], evDiemNhan: 1 },
      { id: "e9_b1", ten: "Đổi Dây chuyền (10 điểm + 2 vạn)", minLv: 50, evDiemCan: 10, gold: 20000, nhan: [[ts1, 1]] },
      { id: "e9_b2", ten: "Đổi Khăn Quàng Cổ (35 điểm + 6 vạn)", minLv: 50, evDiemCan: 35, gold: 60000, nhan: [[ts2, 1]] },
    ],
  });
}

// 10. Quốc Khánh 2008 - Dưỡng Sinh Bí Phổ
{
  const bp = setDung("ace:ms:1791", { loai: "evDung", ev: 10, minLv: 50, exp: 1500000, dv: 1, capKey: "e10_exp", capExp: 800000000 }, "Dưỡng sinh bí phổ: Cấp 50+ dùng nhận 1.500.000 EXP + 1 Danh vọng.");
  EVENTS.push({
    id: 10, name: "Quốc Khánh 2008 - Dưỡng Sinh Bí Phổ", minLv: 50,
    desc: "Cấp 50+: 5 Mật đồ thần bí + 1 Phúc Duyên Lộ (Tiểu) + 1 vạn lượng -> Dưỡng sinh bí phổ (1.5M EXP + 1 Danh vọng).",
    boxDrops: [[K_MATDO, 98], [K_PDL, 2]],
    drops: [[K_MATDO, 98], [K_PDL, 2]],
    testKit: [[K_MATDO, 20], [K_PDL, 4]],
    recipes: [
      { id: "e10_r1", ten: "Hợp thành Dưỡng sinh bí phổ (5 Mật đồ + 1 Phúc Duyên Lộ + 1 vạn)", minLv: 50, can: [[K_MATDO, 5], [K_PDL, 1]], gold: 10000, nhan: [[bp, 1]] },
    ],
  });
}

// 11. Trung Thu 2007
{
  const bot = nop("ace:ms:1503", 11, "Túi bột: mang tới Lễ Quan -> Event #11 làm Bánh Trung Thu.");
  const duong = nop("ace:ms:1504", 11, "Túi đường: mang tới Lễ Quan -> Event #11 làm Bánh Trung Thu.");
  const trung = nop("ace:ms:1505", 11, "Túi trứng: mang tới Lễ Quan -> Event #11 làm Bánh Trung Thu.");
  const daux = nop("ace:ms:1506", 11, "Túi đậu xanh: mang tới Lễ Quan -> Event #11 làm Bánh đậu xanh.");
  const sen = nop("ace:ms:1507", 11, "Túi hạt sen: mang tới Lễ Quan -> Event #11 làm Bánh hạt sen.");
  const ga = nop("ace:ms:1508", 11, "Túi thịt gà: mang tới Lễ Quan -> Event #11 làm Bánh Trung Thu gà nướng.");
  const thit = nop("ace:ms:1509", 11, "Túi thịt heo: mang tới Lễ Quan -> Event #11 làm Bánh Trung Thu heo quay.");
  const b1 = setDung("ace:ms:1510", { loai: "evDung", ev: 11, exp: 500000 }, "Bánh đậu xanh: dùng nhận 500.000 EXP.");
  const b2 = setDung("ace:ms:1511", { loai: "evDung", ev: 11, exp: 1000000 }, "Bánh hạt sen: dùng nhận 1.000.000 EXP.");
  const b3 = setDung("ace:ms:1512", { loai: "evDung", ev: 11, exp: 2000000 }, "Bánh Trung Thu gà nướng: dùng nhận 2.000.000 EXP.");
  const b4 = setDung("ace:ms:1513", { loai: "evDung", ev: 11, exp: 3000000 }, "Bánh Trung Thu heo quay: dùng nhận 3.000.000 EXP.");
  const hop = setDung("ace:ms:1514", { loai: "evDung", ev: 11, exp: 8000000 }, "Hộp bánh Trung Thu: mở nhận 8.000.000 EXP.");
  EVENTS.push({
    id: 11, name: "Trung Thu 2007", minLv: 1,
    desc: "Thu thập 7 nguyên liệu -> làm 4 loại Bánh Trung Thu (500K/1M/2M/3M EXP) -> ghép Hộp bánh Trung Thu (8M EXP).",
    boxDrops: [[bot, 30], [duong, 30], [trung, 30], [daux, 5], [sen, 2], [ga, 1.5], [thit, 1.5]],
    drops: [[bot, 30], [duong, 30], [trung, 30], [daux, 5], [sen, 2], [ga, 1.5], [thit, 1.5]],
    testKit: [[bot, 15], [duong, 15], [trung, 15], [daux, 2], [sen, 2], [ga, 2], [thit, 2]],
    recipes: [
      { id: "e11_r1", ten: "Làm Bánh đậu xanh (2 Bột+2 Đường+2 Trứng+1 Đậu xanh+5 vạn)", can: [[bot, 2], [duong, 2], [trung, 2], [daux, 1]], gold: 50000, nhan: [[b1, 1]] },
      { id: "e11_r2", ten: "Làm Bánh hạt sen (2 Bột+2 Đường+2 Trứng+1 Hạt sen+10 vạn)", can: [[bot, 2], [duong, 2], [trung, 2], [sen, 1]], gold: 100000, nhan: [[b2, 1]] },
      { id: "e11_r3", ten: "Làm Bánh gà nướng (3 Bột+3 Đường+3 Trứng+1 Thịt gà+15 vạn)", can: [[bot, 3], [duong, 3], [trung, 3], [ga, 1]], gold: 150000, nhan: [[b3, 1]] },
      { id: "e11_r4", ten: "Làm Bánh heo quay (4 Bột+4 Đường+4 Trứng+1 Thịt heo+20 vạn)", can: [[bot, 4], [duong, 4], [trung, 4], [thit, 1]], gold: 200000, nhan: [[b4, 1]] },
      { id: "e11_r5", ten: "Ghép Hộp bánh Trung Thu (đủ 4 bánh + 30 vạn -> 8M EXP)", can: [[b1, 1], [b2, 1], [b3, 1], [b4, 1]], gold: 300000, nhan: [[hop, 1]] },
    ],
  });
}

// 12. Nhà giáo Việt Nam 2008
{
  const bk = setDung("ace:ms:1834", { loai: "evDung", ev: 12, exp: 1000000, capKey: "e12_exp", capExp: 800000000 }, "Bí Kíp Gia Truyền (2008): dùng nhận 1.000.000 EXP (tối đa 800M EXP).");
  EVENTS.push({
    id: 12, name: "Nhà giáo Việt Nam 2008", minLv: 1,
    desc: "1 Mật đồ thần bí + 1 Phúc Duyên Tinh Thạch + 4 vạn lượng -> Bí Kíp Gia Truyền (1M EXP, tối đa 800M EXP).",
    boxDrops: [[K_MATDO, 98], [K_PDTT, 2]],
    drops: [[K_MATDO, 98], [K_PDTT, 2]],
    testKit: [[K_MATDO, 10], [K_PDTT, 5]],
    recipes: [
      { id: "e12_r1", ten: "Đổi Bí Kíp Gia Truyền (1 Mật đồ + 1 Phúc Duyên Tinh Thạch + 4 vạn)", can: [[K_MATDO, 1], [K_PDTT, 1]], gold: 40000, nhan: [[bk, 1]] },
    ],
  });
}

// 13. Nhà giáo Việt Nam 2007
{
  const c1 = nop("ace:ms:1599", 13, "Tôn: mang tới Lễ Quan -> Event #13.");
  const c2 = nop("ace:ms:1600", 13, "Sư: mang tới Lễ Quan -> Event #13.");
  const c3 = nop("ace:ms:1601", 13, "Trọng: mang tới Lễ Quan -> Event #13.");
  const c4 = nop("ace:ms:1602", 13, "Đạo: mang tới Lễ Quan -> Event #13.");
  const hoa = nop("ace:ms0:20", 13, "Hoa hồng: mang tới Lễ Quan -> Event #13.");
  const hop = setDung("ace:ms:1598", { loai: "evBox", ev: 13, drops: [[c1, 10], [c2, 10], [c3, 10], [c4, 10], [hoa, 60]] }, "Hộp quà ngày Nhà giáo Việt Nam: mở nhận Tôn/Sư/Trọng/Đạo hoặc Hoa hồng.");
  const bk = setDung("ace:ms:1603", { loai: "evDung", ev: 13, exp: 2000000, capKey: "e13_exp", capExp: 500000000 }, "Bí kíp gia truyền (2007): dùng nhận 2.000.000 EXP (tối đa 500M EXP).");
  EVENTS.push({
    id: 13, name: "Nhà giáo Việt Nam 2007", minLv: 1,
    desc: "Mở Hộp quà ngày Nhà giáo Việt Nam lấy Tôn-Sư-Trọng-Đạo + 15 Hoa hồng -> Bí kíp gia truyền (2M EXP, tối đa 500M EXP).",
    boxDrops: [[hop, 100]],
    drops: [[hop, 100]],
    testKit: [[c1, 2], [c2, 2], [c3, 2], [c4, 2], [hoa, 30], [hop, 5]],
    recipes: [
      { id: "e13_r1", ten: "Ghép Bí kíp gia truyền (Tôn+Sư+Trọng+Đạo + 15 Hoa hồng)", can: [[c1, 1], [c2, 1], [c3, 1], [c4, 1], [hoa, 15]], nhan: [[bk, 1]] },
    ],
  });
}

// 14. Nhà giáo Việt Nam 2006
{
  const c1 = nop("ace:ms:1289", 14, 'Chữ "Nhất": mang tới Lễ Quan -> Event #14.');
  const c2 = nop("ace:ms:1290", 14, 'Chữ "Tự": mang tới Lễ Quan -> Event #14.');
  const c3 = nop("ace:ms:1291", 14, 'Chữ "Vi": mang tới Lễ Quan -> Event #14.');
  const c4 = nop("ace:ms:1292", 14, 'Chữ "Sư": mang tới Lễ Quan -> Event #14.');
  const t1 = nop("ace:ms:1293", 14, "Thẻ Ân Sư: mang tới Lễ Quan -> Event #14 đổi 400K / 1M / 3M EXP.");
  const t2 = nop("ace:ms:1295", 14, "Thẻ Cao Đồ: mang tới Lễ Quan -> Event #14 đổi 400K / 1M / 3M EXP.");
  EVENTS.push({
    id: 14, name: "Nhà giáo Việt Nam 2006", minLv: 1,
    desc: "Thu thập Nhất-Tự-Vi-Sư -> Thẻ Ân Sư + Thẻ Cao Đồ -> đổi 400K / 1M / 3M EXP (tối đa 50M EXP).",
    boxDrops: [[c1, 25], [c2, 25], [c3, 25], [c4, 25]],
    drops: [[c1, 25], [c2, 25], [c3, 25], [c4, 25]],
    testKit: [[c1, 5], [c2, 5], [c3, 5], [c4, 5]],
    recipes: [
      { id: "e14_r0", ten: "Ghép Nhất + Tự + Vi + Sư -> Thẻ Ân Sư + Thẻ Cao Đồ", can: [[c1, 1], [c2, 1], [c3, 1], [c4, 1]], nhan: [[t1, 1], [t2, 1]] },
      { id: "e14_r1", ten: "Đổi 1 Thẻ Ân Sư -> 400.000 EXP", can: [[t1, 1]], expNhan: 400000, capKey: "e14_exp", capExp: 50000000 },
      { id: "e14_r2", ten: "Đổi 2 Thẻ Ân Sư -> 1.000.000 EXP", can: [[t1, 2]], expNhan: 1000000, capKey: "e14_exp", capExp: 50000000 },
      { id: "e14_r3", ten: "Đổi 5 Thẻ Ân Sư -> 3.000.000 EXP", can: [[t1, 5]], expNhan: 3000000, capKey: "e14_exp", capExp: 50000000 },
      { id: "e14_r4", ten: "Đổi 1 Thẻ Cao Đồ -> 400.000 EXP", can: [[t2, 1]], expNhan: 400000, capKey: "e14_exp", capExp: 50000000 },
      { id: "e14_r5", ten: "Đổi 2 Thẻ Cao Đồ -> 1.000.000 EXP", can: [[t2, 2]], expNhan: 1000000, capKey: "e14_exp", capExp: 50000000 },
      { id: "e14_r6", ten: "Đổi 5 Thẻ Cao Đồ -> 3.000.000 EXP", can: [[t2, 5]], expNhan: 3000000, capKey: "e14_exp", capExp: 50000000 },
    ],
  });
}

// 15. Giải phóng miền Nam 2007
{
  const ctl = nop("ace:ms:1411", 15, "Công trạng lệnh: mang tới Lễ Quan -> Event #15 đổi Túi quà may mắn.");
  const hctk = nop("ace:ms:1412", 15, "Huy chương Tống Kim: mang tới Lễ Quan -> Event #15 đổi Túi quà may mắn.");
  const hoa = setDung("ace:ms:1414", { loai: "evDung", ev: 15, exp: 1500000 }, "Bông hoa chiến công: dùng nhận 1.500.000 EXP.");
  const tui = setDung("ace:ms:1413", { loai: "evBox", ev: 15, drops: [[hoa, 100]] }, "Túi quà may mắn: mở nhận Bông hoa chiến công.");
  EVENTS.push({
    id: 15, name: "Giải phóng miền Nam 2007", minLv: 1,
    desc: "1 Công trạng lệnh (98%) + 1 Huy chương Tống Kim (2%) -> Túi quà may mắn -> Bông hoa chiến công (1.5M EXP, tối đa 50 lần/ngày).",
    boxDrops: [[ctl, 98], [hctk, 2]],
    drops: [[ctl, 98], [hctk, 2]],
    testKit: [[ctl, 10], [hctk, 5]],
    recipes: [
      { id: "e15_r1", ten: "Đổi Túi quà may mắn (1 Công trạng lệnh + 1 Huy chương TK)", can: [[ctl, 1], [hctk, 1]], nhan: [[tui, 1]], limitDay: 50 },
    ],
  });
}

// 16. Tết Nguyên Đán 2008
{
  const la = nop("ace:ms:1653", 16, "Lá bánh: mang tới Lễ Quan -> Event #16 gói Bánh chưng.");
  const gao = nop("ace:ms:1654", 16, "Gạo nếp: mang tới Lễ Quan -> Event #16 gói Bánh chưng.");
  const dau = nop("ace:ms:1655", 16, "Đậu xanh: mang tới Lễ Quan -> Event #16 gói Bánh chưng.");
  const thit = nop("ace:ms:1656", 16, "Thịt heo: mang tới Lễ Quan -> Event #16 gói Bánh chưng.");
  const bq1 = nop("ace:ms:1660", 16, "Bí quyết làm bánh chưng thượng hạng: mang tới Lễ Quan -> Event #16.");
  const bq2 = nop("ace:ms:1661", 16, "Bí quyết làm bánh chưng hảo hạng: mang tới Lễ Quan -> Event #16.");
  const tui = setDung("ace:ms:1652", { loai: "evBox", ev: 16, drops: [[la, 38], [gao, 29], [dau, 19], [thit, 10], [bq1, 2], [bq2, 2]] }, "Túi mừng xuân: mở lấy nguyên liệu và bí quyết gói Bánh chưng.");
  const bc1 = setDung("ace:ms:1664", { loai: "evDung", ev: 16, exp: 500000, capKey: "e16_exp", capExp: 2000000000 }, "Bánh chưng thường: dùng nhận 500.000 EXP.");
  const bc2 = setDung("ace:ms:1663", { loai: "evDung", ev: 16, exp: 1500000, capKey: "e16_exp", capExp: 2000000000 }, "Bánh chưng hảo hạng: dùng nhận 1.500.000 EXP.");
  const bc3 = setDung("ace:ms:1662", { loai: "evDung", ev: 16, exp: 2000000, capKey: "e16_exp", capExp: 2000000000 }, "Bánh chưng thượng hạng: dùng nhận 2.000.000 EXP.");
  EVENTS.push({
    id: 16, name: "Tết Nguyên Đán 2008", minLv: 1,
    desc: "Mở Túi mừng xuân -> gói Bánh chưng thường (500K), hảo hạng (1.5M), thượng hạng (2M EXP, tối đa 2 tỷ EXP).",
    boxDrops: [[tui, 100]],
    drops: [[tui, 100]],
    testKit: [[la, 12], [gao, 9], [dau, 6], [thit, 3], [bq1, 1], [bq2, 1], [tui, 5]],
    recipes: [
      { id: "e16_r1", ten: "Gói Bánh chưng thường (4 Lá+3 Gạo+2 Đậu+1 Thịt + 2 vạn)", can: [[la, 4], [gao, 3], [dau, 2], [thit, 1]], gold: 20000, nhan: [[bc1, 1]] },
      { id: "e16_r2", ten: "Gói Bánh chưng hảo hạng (4 Lá+3 Gạo+2 Đậu+1 Thịt + 1 BQ Hảo hạng)", can: [[la, 4], [gao, 3], [dau, 2], [thit, 1], [bq2, 1]], nhan: [[bc2, 1]] },
      { id: "e16_r3", ten: "Gói Bánh chưng thượng hạng (4 Lá+3 Gạo+2 Đậu+1 Thịt + 1 BQ Thượng hạng)", can: [[la, 4], [gao, 3], [dau, 2], [thit, 1], [bq1, 1]], nhan: [[bc3, 1]] },
    ],
  });
}

// 17. Triệu Hồi Mãnh Tướng 2007
{
  const mt = nop("ace:ms:1477", 17, "Võ Lâm Mật Thư: mang tới Lễ Quan -> Event #17 nâng cấp Mộc/Đồng/Ngân/Kim/Ngọc Bài.");
  const b1 = setDung("ace:ms:1478", { loai: "evDung", ev: 17, summonBoss: 1 }, "Mộc Bài: dùng triệu hồi Mãnh Tướng bậc 1 (chuẩn mengjiang_token.lua).");
  const b2 = setDung("ace:ms:1479", { loai: "evDung", ev: 17, summonBoss: 2 }, "Đồng Bài: dùng triệu hồi Mãnh Tướng bậc 2 (chuẩn mengjiang_token.lua).");
  const b3 = setDung("ace:ms:1480", { loai: "evDung", ev: 17, summonBoss: 3 }, "Ngân Bài: dùng triệu hồi Mãnh Tướng bậc 3 (chuẩn mengjiang_token.lua).");
  const b4 = setDung("ace:ms:1481", { loai: "evDung", ev: 17, summonBoss: 4 }, "Kim Bài: dùng triệu hồi Mãnh Tướng bậc 4 (chuẩn mengjiang_token.lua).");
  const b5 = setDung("ace:ms:1482", { loai: "evDung", ev: 17, summonBoss: 5 }, "Ngọc Bài: dùng triệu hồi cả 5 Mãnh Tướng (chuẩn mengjiang_token.lua).");
  EVENTS.push({
    id: 17, name: "Triệu Hồi Mãnh Tướng 2007", minLv: 1,
    desc: "Nâng cấp 5 Võ Lâm Mật Thư -> Mộc (30%) -> Đồng (25%) -> Ngân (50%) -> Kim (90%) -> Ngọc Bài (100%). Thất bại hoàn lại 1 nguyên liệu.",
    boxDrops: [[mt, 100]],
    drops: [[mt, 100]],
    testKit: [[mt, 25], [b1, 5]],
    recipes: [
      { id: "e17_r1", ten: "Nâng Mộc Bài (5 Mật Thư + 5K lượng · 30%)", can: [[mt, 5]], gold: 5000, nhan: [[b1, 1]], rate: 30, failKeep: [mt, 1] },
      { id: "e17_r2", ten: "Nâng Đồng Bài (5 Mộc Bài + 1 vạn · 25%)", can: [[b1, 5]], gold: 10000, nhan: [[b2, 1]], rate: 25, failKeep: [b1, 1] },
      { id: "e17_r3", ten: "Nâng Ngân Bài (5 Đồng Bài + 2 vạn · 50%)", can: [[b2, 5]], gold: 20000, nhan: [[b3, 1]], rate: 50, failKeep: [b2, 1] },
      { id: "e17_r4", ten: "Nâng Kim Bài (5 Ngân Bài + 3 vạn · 90%)", can: [[b3, 5]], gold: 30000, nhan: [[b4, 1]], rate: 90, failKeep: [b3, 1] },
      { id: "e17_r5", ten: "Nâng Ngọc Bài (5 Kim Bài + 100 vạn · 100%)", can: [[b4, 5]], gold: 1000000, nhan: [[b5, 1]], rate: 100 },
    ],
  });
}

// 18. Quốc Khánh 2009
{
  const mtb = nop("ace:ms:2097", 18, "Chiếc mũ tai bèo: mang tới Lễ Quan -> Event #18 ghép Mũ hòa bình.");
  const m1 = setDung("ace:ms:2098", { loai: "evDung", ev: 18, exp: 1000000, capKey: "e18_hb", capExp: 1000000000 }, "Chiếc mũ hòa bình: dùng nhận 1.000.000 EXP.");
  const m2 = setDung("ace:ms:2099", { loai: "evDung", ev: 18, exp: 15000000, capKey: "e18_tdhp", capExp: 1000000000 }, "Chiếc mũ tự do: dùng nhận 15.000.000 EXP.");
  const m3 = setDung("ace:ms:2100", { loai: "evDung", ev: 18, exp: 30000000, capKey: "e18_tdhp", capExp: 1000000000 }, "Chiếc mũ hạnh phúc: dùng nhận 30.000.000 EXP.");
  EVENTS.push({
    id: 18, name: "Quốc Khánh 2009", minLv: 1,
    desc: "Mũ tai bèo (96%), Huyền Tinh 2 (2%), Thủy Tinh (2%) -> Mũ hòa bình (1M) -> nâng Mũ tự do (15M) / Mũ hạnh phúc (30M EXP).",
    boxDrops: [[mtb, 96], [K_HT2, 2], [K_THUYTINH, 2]],
    drops: [[mtb, 96], [K_HT2, 2], [K_THUYTINH, 2]],
    testKit: [[mtb, 15], [K_HT2, 3], [K_THUYTINH, 3]],
    recipes: [
      { id: "e18_r1", ten: "Ghép Mũ hòa bình (5 Mũ tai bèo + 1 HT2 + 6 vạn)", can: [[mtb, 5], [K_HT2, 1]], gold: 60000, nhan: [[m1, 1]] },
      { id: "e18_r2", ten: "Nâng Mũ (1 Mũ hòa bình + 1 Thủy Tinh -> 95% Tự do / 5% Hạnh phúc)", can: [[m1, 1], [K_THUYTINH, 1]], nhanRand: [[m2, 95], [m3, 5]] },
      { id: "e18_r3", ten: "Nâng Mũ hạnh phúc (1 Mũ hòa bình + 2 Thủy Tinh -> 100%)", can: [[m1, 1], [K_THUYTINH, 2]], nhan: [[m3, 1]] },
    ],
  });
}

// 19. Tết Dương lịch 2009 - Phúc Lộc Thọ
{
  const phuc = nop("ace:ms:1912", 19, "Chữ Phúc: mang tới Lễ Quan -> Event #19.");
  const loc = nop("ace:ms:1913", 19, "Chữ Lộc: mang tới Lễ Quan -> Event #19.");
  const tho = nop("ace:ms:1914", 19, "Chữ Thọ: mang tới Lễ Quan -> Event #19.");
  const lbc = nop("ace:ms:1891", 19, "Lục Bảo Châu: mang tới Lễ Quan -> Event #19 ghép Phát Tài Hồng Bao.");
  const lam = setDung("ace:ms:1884", { loai: "evBox", ev: 19, drops: [[phuc, 50], [tho, 50]] }, "Lam Bảo Rương: mở nhận 50% Phúc / 50% Thọ.");
  const hong = setDung("ace:ms:1885", { loai: "evBox", ev: 19, drops: [[loc, 100]] }, "Hồng Bảo Rương: mở nhận 100% Lộc.");
  const hb1 = setDung("ace:ms:1892", { loai: "evDung", ev: 19, exp: 1000000, capKey: "e19_exp", capExp: 1500000000 }, "Thịnh Vượng Hồng Bao: mở nhận 1.000.000 EXP.");
  const hb2 = setDung("ace:ms:1893", { loai: "evDung", ev: 19, exp: 3000000, capKey: "e19_exp", capExp: 1500000000 }, "Phát Tài Hồng Bao: mở nhận 3.000.000 EXP.");
  EVENTS.push({
    id: 19, name: "Tết Dương lịch 2009 - Phúc Lộc Thọ", minLv: 1,
    desc: "Mở Lam/Hồng Bảo Rương gom Phúc-Lộc-Thọ + Lục Bảo Châu -> Thịnh Vượng Hồng Bao (1M) / Phát Tài Hồng Bao (3M EXP).",
    boxDrops: [[lam, 49], [hong, 49], [lbc, 2]],
    drops: [[lam, 49], [hong, 49], [lbc, 2]],
    testKit: [[phuc, 6], [loc, 6], [tho, 6], [lbc, 2]],
    recipes: [
      { id: "e19_r1", ten: "Đổi Thịnh Vượng Hồng Bao (3 Phúc+3 Lộc+3 Thọ + 8 vạn)", can: [[phuc, 3], [loc, 3], [tho, 3]], gold: 80000, nhan: [[hb1, 1]] },
      { id: "e19_r2", ten: "Đổi Phát Tài Hồng Bao (2 Phúc+2 Lộc+2 Thọ + 1 Lục Bảo Châu)", can: [[phuc, 2], [loc, 2], [tho, 2], [lbc, 1]], nhan: [[hb2, 1]] },
    ],
  });
}

// 20. Tết Nguyên Đán 2007
{
  const p1 = nop("ace:ms:1351", 20, "Pháo tiểu: mang tới Lễ Quan -> Event #20 ghép Pháo.");
  const p2 = nop("ace:ms:1352", 20, "Pháo trung: mang tới Lễ Quan -> Event #20 ghép Pháo.");
  const p3 = nop("ace:ms:1353", 20, "Pháo đại: mang tới Lễ Quan -> Event #20 ghép Phong pháo đại.");
  const lixi = setDung("ace:ms:1350", { loai: "evBox", ev: 20, drops: [[p1, 80], [p2, 16], [p3, 4]] }, "Bao lì xì: mở lấy Pháo tiểu (80%), Pháo trung (16%), Pháo đại (4%).");
  const pp1a = setDung("ace:ms:1357", { loai: "evDung", ev: 20, exp: 150000, capKey: "e20_exp", capExp: 500000000 }, "Phong pháo tiểu thường: dùng nhận 150.000 EXP.");
  const pp1b = setDung("ace:ms:1354", { loai: "evDung", ev: 20, exp: 150000, capKey: "e20_exp", capExp: 500000000 }, "Phong pháo tiểu đặc biệt: dùng nhận 150.000 EXP.");
  const pp2a = setDung("ace:ms:1358", { loai: "evDung", ev: 20, exp: 1000000, capKey: "e20_exp", capExp: 500000000 }, "Phong pháo trung thường: dùng nhận 1.000.000 EXP.");
  const pp2b = setDung("ace:ms:1355", { loai: "evDung", ev: 20, exp: 1200000, capKey: "e20_exp", capExp: 500000000 }, "Phong pháo trung đặc biệt: dùng nhận 1.200.000 EXP.");
  const pp3a = setDung("ace:ms:1359", { loai: "evDung", ev: 20, exp: 8000000, capKey: "e20_exp", capExp: 500000000 }, "Phong pháo đại thường: dùng nhận 8.000.000 EXP.");
  const pp3b = setDung("ace:ms:1356", { loai: "evDung", ev: 20, exp: 30000000, capKey: "e20_exp", capExp: 500000000 }, "Phong pháo đại đặc biệt: dùng nhận 30.000.000 EXP.");
  EVENTS.push({
    id: 20, name: "Tết Nguyên Đán 2007", minLv: 1,
    desc: "Mở Bao lì xì lấy Pháo tiểu/trung/đại -> ghép Phong pháo nhận 150K đến 30M EXP (tối đa 500M EXP).",
    boxDrops: [[lixi, 100]],
    drops: [[lixi, 100]],
    testKit: [[p1, 20], [p2, 15], [p3, 10], [lixi, 5]],
    recipes: [
      { id: "e20_r1", ten: "3 Pháo tiểu -> 1 Pháo trung (50%, xịt mất 1)", can: [[p1, 3]], nhan: [[p2, 1]], rate: 50, failKeep: [p1, 2] },
      { id: "e20_r2", ten: "10 Pháo tiểu + 2 Pháo trung + 1K -> Phong pháo tiểu (20% ĐB)", can: [[p1, 10], [p2, 2]], gold: 1000, nhanRand: [[pp1b, 20], [pp1a, 80]] },
      { id: "e20_r3", ten: "3 Pháo trung -> 1 Pháo đại (50%, xịt mất 1)", can: [[p2, 3]], nhan: [[p3, 1]], rate: 50, failKeep: [p2, 2] },
      { id: "e20_r4", ten: "10 Pháo trung + 2 Pháo đại + 3K -> Phong pháo trung (20% ĐB)", can: [[p2, 10], [p3, 2]], gold: 3000, nhanRand: [[pp2b, 20], [pp2a, 80]] },
      { id: "e20_r5", ten: "100 Pháo đại + 5K -> Phong pháo đại (15% ĐB 30M EXP)", can: [[p3, 100]], gold: 5000, nhanRand: [[pp3b, 15], [pp3a, 85]] },
    ],
  });
}

// 21. Giáng Sinh 2007
{
  const bt = [
    nop("ace:ms:1628", 21, "Kim Băng Tinh: mang tới Lễ Quan -> Event #21 ghép Tuyết Nhân."),
    nop("ace:ms:1629", 21, "Mộc Băng Tinh: mang tới Lễ Quan -> Event #21 ghép Tuyết Nhân."),
    nop("ace:ms:1630", 21, "Thủy Băng Tinh: mang tới Lễ Quan -> Event #21 ghép Tuyết Nhân."),
    nop("ace:ms:1631", 21, "Hỏa Băng Tinh: mang tới Lễ Quan -> Event #21 ghép Tuyết Nhân."),
    nop("ace:ms:1632", 21, "Thổ Băng Tinh: mang tới Lễ Quan -> Event #21 ghép Tuyết Nhân."),
  ];
  const ngusac = nop("ace:ms:1633", 21, "Ngũ Sắc Băng Tinh: mang tới Lễ Quan -> Event #21 ghép Hoàng Tuyết Nhân.");
  const hop = setDung("ace:ms:1627", { loai: "evBox", ev: 21, drops: [[bt[0], 10], [bt[1], 15], [bt[2], 20], [bt[3], 25], [bt[4], 30]] }, "Hộp quà giáng sinh (2007): mở nhận 5 loại Băng Tinh.");
  const t1 = setDung("ace:ms:1634", { loai: "evDung", ev: 21, exp: 1000000 }, "Hoàng Tuyết Nhân: dùng nhận 1.000.000 EXP.");
  const t2 = setDung("ace:ms:1635", { loai: "evDung", ev: 21, exp: 1000000 }, "Tử Tuyết Nhân: dùng nhận 1.000.000 EXP.");
  const t3 = setDung("ace:ms:1636", { loai: "evDung", ev: 21, exp: 1000000 }, "Lục Tuyết Nhân: dùng nhận 1.000.000 EXP.");
  const baseBT = [[bt[0], 2], [bt[1], 3], [bt[2], 4], [bt[3], 5], [bt[4], 6]];
  EVENTS.push({
    id: 21, name: "Giáng Sinh 2007", minLv: 1,
    desc: "Mở Hộp quà giáng sinh lấy 5 Băng Tinh + Ngũ Sắc Băng Tinh -> ghép Hoàng / Tử / Lục Tuyết Nhân (1M EXP).",
    boxDrops: [[hop, 98], [ngusac, 2]],
    drops: [[hop, 98], [ngusac, 2]],
    testKit: [[bt[0], 4], [bt[1], 6], [bt[2], 8], [bt[3], 10], [bt[4], 12], [ngusac, 2]],
    recipes: [
      { id: "e21_r1", ten: "Ghép Hoàng Tuyết Nhân (2K+3M+4Thủy+5Hỏa+6Thổ + 1 Ngũ Sắc)", can: [...baseBT, [ngusac, 1]], nhan: [[t1, 1]] },
      { id: "e21_r2", ten: "Ghép Tử Tuyết Nhân (2K+3M+4Thủy+5Hỏa+6Thổ)", can: baseBT, nhan: [[t2, 1]] },
      { id: "e21_r3", ten: "Ghép Lục Tuyết Nhân (2K+3M+4Thủy+5Hỏa+6Thổ + 10 vạn)", can: baseBT, gold: 100000, nhan: [[t3, 1]] },
    ],
  });
}

// 22. Quốc tế Phụ nữ 8/3/2008
{
  const hong = nop("ace:ms:1679", 22, "Cành hoa hồng: mang tới Lễ Quan -> Event #22 gói Bó hoa hồng.");
  const cuc = nop("ace:ms:1680", 22, "Cành hoa cúc: mang tới Lễ Quan -> Event #22 gói Bó hoa cúc.");
  const bo1 = setDung("ace:ms:1681", { loai: "evDung", ev: 22, expPctNext: 0.001 }, "Bó hoa hồng: dùng nhận EXP = 0.1% EXP lên cấp kế tiếp.");
  const bo2 = setDung("ace:ms:1682", { loai: "evDung", ev: 22, genderExp: [1000000, 1500000] }, "Bó hoa cúc: dùng nhận 1.000.000 (Nam) hoặc 1.500.000 (Nữ) EXP.");
  EVENTS.push({
    id: 22, name: "Quốc tế Phụ nữ 8/3/2008", minLv: 1,
    desc: "Thu thập Cành hoa hồng (50%) / Cành hoa cúc (50%) -> gói Bó hoa hồng (0.1% cấp) / Bó hoa cúc (1M / 1.5M EXP).",
    boxDrops: [[hong, 50], [cuc, 50]],
    drops: [[hong, 50], [cuc, 50]],
    testKit: [[hong, 20], [cuc, 20]],
    recipes: [
      { id: "e22_r1", ten: "Gói Bó hoa hồng (10 Cành hoa hồng + 10 vạn)", can: [[hong, 10]], gold: 100000, nhan: [[bo1, 1]] },
      { id: "e22_r2", ten: "Gói Bó hoa cúc (10 Cành hoa cúc + 5 vạn)", can: [[cuc, 10]], gold: 50000, nhan: [[bo2, 1]] },
    ],
  });
}

// 23. Giải phóng miền Nam 2009
{
  const gao = nop("ace:ms:2010", 23, "Bao gạo: mang tới Lễ Quan -> Event #23 nấu Bầu rượu.");
  const nuoc = nop("ace:ms:2011", 23, "Nước tinh khiết: mang tới Lễ Quan -> Event #23 nấu Bầu rượu.");
  const men = nop("ace:ms:2012", 23, "Men rượu: mang tới Lễ Quan -> Event #23 nấu Bầu rượu.");
  const tui = setDung("ace:ms:2009", { loai: "evBox", ev: 23, drops: [[gao, 35], [nuoc, 50], [men, 15]] }, "Túi mừng chiến thắng: mở lấy Bao gạo / Nước tinh khiết / Men rượu.");
  const ruou = setDung("ace:ms:2013", { loai: "evDung", ev: 23, exp: 1500000 }, "Bầu rượu: dùng nhận 1.500.000 EXP.");
  EVENTS.push({
    id: 23, name: "Giải phóng miền Nam 2009", minLv: 1,
    desc: "Mở Túi mừng chiến thắng -> 2 Bao gạo + 3 Nước tinh khiết + 1 Men rượu + 3 vạn -> Bầu rượu (1.5M EXP).",
    boxDrops: [[tui, 100]],
    drops: [[tui, 100]],
    testKit: [[gao, 6], [nuoc, 9], [men, 3], [tui, 5]],
    recipes: [
      { id: "e23_r1", ten: "Nấu Bầu rượu (2 Bao gạo + 3 Nước + 1 Men + 3 vạn)", can: [[gao, 2], [nuoc, 3], [men, 1]], gold: 30000, nhan: [[ruou, 1]] },
    ],
  });
}

// 24. Trung Thu 2006
{
  const g1 = nop("ace:ms:1221", 24, "Giấy kiếng vàng: mang tới Lễ Quan -> Event #24.");
  const g2 = nop("ace:ms:1222", 24, "Giấy kiếng lam: mang tới Lễ Quan -> Event #24.");
  const g3 = nop("ace:ms:1223", 24, "Giấy kiếng lục: mang tới Lễ Quan -> Event #24.");
  const g4 = nop("ace:ms:1224", 24, "Giấy kiếng đỏ: mang tới Lễ Quan -> Event #24.");
  const g5 = nop("ace:ms:1225", 24, "Giấy kiếng cam: mang tới Lễ Quan -> Event #24.");
  const tre = nop("ace:ms:1226", 24, "Thanh tre: mang tới Lễ Quan -> Event #24.");
  const coi = nop("ace:ms:1227", 24, "Dây cói: mang tới Lễ Quan -> Event #24.");
  const nen = nop("ace:ms:1228", 24, "Nến: mang tới Lễ Quan -> Event #24.");
  const hop = setDung("ace:ms:1220", { loai: "evBox", ev: 24, drops: [[g1, 26.35], [g2, 10], [g3, 3], [g4, 0.5], [g5, 0.15], [tre, 20], [coi, 20], [nen, 20]] }, "Hộp vật liệu lồng đèn: mở nhận 1 trong 8 vật liệu lồng đèn.");
  const den = setDung("ace:ms:1246", { loai: "evDung", ev: 24, x2Min: 60 }, "Lồng đèn kéo quân: dùng nhận hiệu ứng x2 EXP trong 60 phút.");
  EVENTS.push({
    id: 24, name: "Trung Thu 2006", minLv: 1,
    desc: "Mở Hộp vật liệu lồng đèn gom đủ 8 món + 5.000 lượng -> Lồng đèn kéo quân (x2 EXP 60 phút).",
    boxDrops: [[hop, 100]],
    drops: [[hop, 100]],
    testKit: [[g1, 2], [g2, 2], [g3, 2], [g4, 2], [g5, 2], [tre, 2], [coi, 2], [nen, 2]],
    recipes: [
      { id: "e24_r1", ten: "Ghép Lồng đèn kéo quân (đủ 8 vật liệu + 5K lượng -> x2 EXP 60p)", can: [[g1, 1], [g2, 1], [g3, 1], [g4, 1], [g5, 1], [tre, 1], [coi, 1], [nen, 1]], gold: 5000, nhan: [[den, 1]] },
    ],
  });
}

// 25. Giáng Sinh 2006
{
  const tuyet = nop("ace:ms:1312", 25, "Hoa tuyết: mang tới Lễ Quan -> Event #25.");
  const carot = nop("ace:ms:1313", 25, "Cà rốt: mang tới Lễ Quan -> Event #25.");
  const thong = nop("ace:ms:1314", 25, "Cành thông: mang tới Lễ Quan -> Event #25.");
  const non = nop("ace:ms:1315", 25, "Nón giáng sinh: mang tới Lễ Quan -> Event #25.");
  const kx = nop("ace:ms:1316", 25, "Khăn choàng (xanh): mang tới Lễ Quan -> Event #25.");
  const kd = nop("ace:ms:1317", 25, "Khăn choàng (đỏ): mang tới Lễ Quan -> Event #25.");
  const hop = setDung("ace:ms:1311", { loai: "evBox", ev: 25, drops: [[tuyet, 20], [carot, 20], [thong, 20], [non, 18], [kx, 11], [kd, 11]] }, "Hộp quà giáng sinh (2006): mở lấy nguyên liệu làm Người Tuyết.");
  // Chuẩn PC event_extra_11_20.lua & batch18_item.lua: 1322 (30p), 1323 (60p), 1324 (60p toàn đội)
  const nt1 = setDung("ace:ms:1322", { loai: "evDung", ev: 25, x2Min: 30 }, "Người tuyết choàng khăn xanh (thường): dùng nhận x2 EXP trong 30 phút.");
  const nt2 = setDung("ace:ms:1323", { loai: "evDung", ev: 25, x2Min: 60 }, "Người tuyết choàng khăn đỏ (thường): dùng nhận x2 EXP trong 60 phút.");
  const nt3 = setDung("ace:ms:1324", { loai: "evDung", ev: 25, x2Min: 60, x2Team: 1 }, "Người tuyết thường: dùng nhận x2 EXP trong 60 phút cho toàn tổ đội.");
  const baseNT = [[tuyet, 5], [thong, 2], [carot, 1], [non, 1]];
  EVENTS.push({
    id: 25, name: "Giáng Sinh 2006", minLv: 1,
    desc: "Mở Hộp quà giáng sinh 2006 -> ghép 3 loại Người Tuyết thường (1322/1323/1324) nhận x2 EXP 30p / 60p / 60p toàn đội.",
    boxDrops: [[hop, 100]],
    drops: [[hop, 100]],
    testKit: [[tuyet, 15], [thong, 6], [carot, 3], [non, 3], [kx, 2], [kd, 2]],
    recipes: [
      { id: "e25_r1", ten: "Người Tuyết Khăn Xanh (5 Tuyết+2 Thông+1 Cà rốt+1 Nón+1 Khăn xanh -> x2 30p)", can: [...baseNT, [kx, 1]], nhan: [[nt1, 1]] },
      { id: "e25_r2", ten: "Người Tuyết Khăn Đỏ (5 Tuyết+2 Thông+1 Cà rốt+1 Nón+1 Khăn đỏ -> x2 60p)", can: [...baseNT, [kd, 1]], nhan: [[nt2, 1]] },
      { id: "e25_r3", ten: "Người Tuyết Thường (5 Tuyết+2 Thông+1 Cà rốt+1 Nón -> x2 60p toàn đội)", can: baseNT, nhan: [[nt3, 1]] },
    ],
  });
}

// 26. Trung Thu 2008
{
  const nen = nop("ace:ms:1800", 26, "Nến thưởng nguyệt: mang tới Lễ Quan -> Event #26 làm Bánh Thưởng Nguyệt.");
  const d1 = nop("ace:ms:1796", 26, "Lồng đèn bươm bướm: mang tới Lễ Quan -> Event #26.");
  const d2 = nop("ace:ms:1797", 26, "Lồng đèn ngôi sao: mang tới Lễ Quan -> Event #26.");
  const d3 = nop("ace:ms:1798", 26, "Lồng đèn ống: mang tới Lễ Quan -> Event #26.");
  const d4 = nop("ace:ms:1799", 26, "Lồng đèn tròn: mang tới Lễ Quan -> Event #26.");
  const hvd = setDung("ace:ms:1794", { loai: "evBox", ev: 26, drops: [[d1, 1], [d2, 33], [d3, 33], [d4, 33]] }, "Hộp Vân Du: mở nhận Ngôi sao/Ống/Tròn (33%), Bươm bướm (1%).");
  const htv = setDung("ace:ms:1795", { loai: "evBox", ev: 26, drops: [[d1, 97], [d2, 1], [d3, 1], [d4, 1]] }, "Hộp Tiên Vũ: mở nhận Bươm bướm (97%), Ngôi sao/Ống/Tròn (1%).");
  const b1 = setDung("ace:ms:1801", { loai: "evDung", ev: 26, exp: 500000 }, "Bánh trung thu Vọng Nguyệt: dùng nhận 500.000 EXP.");
  const b2 = setDung("ace:ms:1802", { loai: "evDung", ev: 26, exp: 1000000 }, "Bánh trung thu Kiến Nguyệt: dùng nhận 1.000.000 EXP.");
  const b3 = setDung("ace:ms:1803", { loai: "evDung", ev: 26, exp: 3000000 }, "Bánh trung thu Thưởng Nguyệt: dùng nhận 3.000.000 EXP.");
  const baseLD = [[d1, 2], [d2, 2], [d3, 2], [d4, 2]];
  EVENTS.push({
    id: 26, name: "Trung Thu 2008", minLv: 1,
    desc: "Mở Hộp Vân Du / Tiên Vũ gom 4 loại Lồng đèn x2 + HT2 / Phúc Duyên Lộ / Nến -> Bánh 500K / 1M / 3M EXP.",
    boxDrops: [[hvd, 47], [htv, 47], [K_HT2, 2], [K_PDL, 2], [nen, 2]],
    drops: [[hvd, 47], [htv, 47], [K_HT2, 2], [K_PDL, 2], [nen, 2]],
    testKit: [[d1, 6], [d2, 6], [d3, 6], [d4, 6], [K_HT2, 2], [K_PDL, 2], [nen, 2]],
    recipes: [
      { id: "e26_r1", ten: "Làm Bánh Vọng Nguyệt (4 Lồng đèn x2 + 1 HT2 -> 500K EXP)", can: [...baseLD, [K_HT2, 1]], nhan: [[b1, 1]] },
      { id: "e26_r2", ten: "Làm Bánh Kiến Nguyệt (4 Lồng đèn x2 + 1 Phúc Duyên Lộ + 3 vạn -> 1M EXP)", can: [...baseLD, [K_PDL, 1]], gold: 30000, nhan: [[b2, 1]] },
      { id: "e26_r3", ten: "Làm Bánh Thưởng Nguyệt (4 Lồng đèn x2 + 1 Nến -> 3M EXP)", can: [...baseLD, [nen, 1]], nhan: [[b3, 1]] },
    ],
  });
}

// 27. Sinh nhật Võ Lâm 4 tuổi 2009
{
  const c1 = nop("ace:ms:2062", 27, "Chữ Hùng: mang tới Lễ Quan -> Event #27.");
  const c2 = nop("ace:ms:2063", 27, "Chữ Bá: mang tới Lễ Quan -> Event #27.");
  const c3 = nop("ace:ms:2064", 27, "Chữ Thiên: mang tới Lễ Quan -> Event #27.");
  const c4 = nop("ace:ms:2065", 27, "Chữ Hạ: mang tới Lễ Quan -> Event #27.");
  const dc = nop("ace:ms:2067", 27, "Đồng Cổ: mang tới Lễ Quan -> Event #27 ghép Tân Bản Cổ.");
  const ruong = setDung("ace:ms:2061", { loai: "evBox", ev: 27, drops: [[c1, 25], [c2, 25], [c3, 25], [c4, 25]] }, "Thiên Tứ Bảo Rương: mở nhận Hùng / Bá / Thiên / Hạ.");
  const tbc = setDung("ace:ms:2068", { loai: "evDung", ev: 27, exp: 1500000 }, "Tân Bản Cổ: dùng nhận 1.500.000 EXP.");
  EVENTS.push({
    id: 27, name: "Sinh nhật Võ Lâm 4 tuổi 2009", minLv: 1,
    desc: "Mở Thiên Tứ Bảo Rương lấy Hùng-Bá-Thiên-Hạ + 1 Đồng Cổ -> Tân Bản Cổ (1.5M EXP).",
    boxDrops: [[ruong, 98], [dc, 2]],
    drops: [[ruong, 98], [dc, 2]],
    testKit: [[c1, 3], [c2, 3], [c3, 3], [c4, 3], [dc, 3]],
    recipes: [
      { id: "e27_r1", ten: "Ghép Tân Bản Cổ (Hùng+Bá+Thiên+Hạ + 1 Đồng Cổ -> 1.5M EXP)", can: [[c1, 1], [c2, 1], [c3, 1], [c4, 1], [dc, 1]], nhan: [[tbc, 1]] },
    ],
  });
}

// 28. Giáng Sinh 2008
{
  const nen = nop("ace:ms:1843", 28, "Nến Giáng Sinh: mang tới Lễ Quan -> Event #28.");
  const chuong = nop("ace:ms:1844", 28, "Chuông Giáng Sinh: mang tới Lễ Quan -> Event #28.");
  const vo = nop("ace:ms:1845", 28, "Vớ Giáng Sinh: mang tới Lễ Quan -> Event #28.");
  const thiep = nop("ace:ms:1846", 28, "Thiệp Giáng Sinh: mang tới Lễ Quan -> Event #28.");
  const sao = nop("ace:ms:1847", 28, "Ngôi Sao Giáng Sinh: mang tới Lễ Quan -> Event #28.");
  const hx = setDung("ace:ms:1841", { loai: "evBox", ev: 28, drops: [[nen, 25], [chuong, 25], [vo, 25], [thiep, 25]] }, "Hộp Quà Xanh (GS 2008): mở nhận Nến/Chuông/Vớ/Thiệp.");
  const hd = setDung("ace:ms:1842", { loai: "evBox", ev: 28, drops: [[sao, 100]] }, "Hộp Quà Đỏ (GS 2008): mở nhận Ngôi Sao Giáng Sinh.");
  const b1 = setDung("ace:ms:1848", { loai: "evDung", ev: 28, exp: 500000 }, "Bánh Kem Dâu: dùng nhận 500.000 EXP.");
  const b2 = setDung("ace:ms:1849", { loai: "evDung", ev: 28, exp: 1000000 }, "Bánh Kem Socola: dùng nhận 1.000.000 EXP.");
  EVENTS.push({
    id: 28, name: "Giáng Sinh 2008", minLv: 1,
    desc: "Mở Hộp Quà Xanh/Đỏ + Phúc Duyên Tinh Thạch -> Bánh Kem Dâu (500K EXP) / Bánh Kem Socola (1M EXP).",
    boxDrops: [[hx, 49], [hd, 49], [K_PDTT, 2]],
    drops: [[hx, 49], [hd, 49], [K_PDTT, 2]],
    testKit: [[nen, 5], [chuong, 5], [vo, 5], [thiep, 5], [sao, 5], [K_PDTT, 6]],
    recipes: [
      { id: "e28_r1", ten: "Làm Bánh Kem Dâu (3 Nến+3 Chuông+3 Vớ+3 Thiệp+3 PDTT+2 vạn)", can: [[nen, 3], [chuong, 3], [vo, 3], [thiep, 3], [K_PDTT, 3]], gold: 20000, nhan: [[b1, 1]] },
      { id: "e28_r2", ten: "Làm Bánh Kem Socola (1 Nến+1 Chuông+1 Vớ+1 Thiệp+3 Sao+3 PDTT+2 vạn)", can: [[nen, 1], [chuong, 1], [vo, 1], [thiep, 1], [sao, 3], [K_PDTT, 3]], gold: 20000, nhan: [[b2, 1]] },
    ],
  });
}

// 29. Lễ Tình Nhân 2008
{
  const khan = setDung("ace:ms:1666", { loai: "evNop", ev: 29, rid: "e29_r1", tin: "Khăn Uyên Ương (Event #29): mang tới Lễ Quan (hoặc bấm dùng) đổi 990K EXP (10 cái = 9.99M EXP)." });
  const tram = setDung("ace:ms:1667", { loai: "evNop", ev: 29, rid: "e29_r3", tin: "Hồ điệp trâm (Event #29): mang tới Lễ Quan (hoặc bấm dùng) đổi 990K EXP (10 cái = 9.99M EXP)." });
  EVENTS.push({
    id: 29, name: "Lễ Tình Nhân 2008", minLv: 1,
    desc: "Khăn Uyên Ương (50%) / Hồ điệp trâm (50%) -> đổi tại Lễ Quan: 1 món = 990K EXP, 10 món = 9.990.000 EXP.",
    boxDrops: [[khan, 50], [tram, 50]],
    drops: [[khan, 50], [tram, 50]],
    testKit: [[khan, 12], [tram, 12]],
    recipes: [
      { id: "e29_r1", ten: "Đổi 1 Khăn Uyên Ương -> 990.000 EXP", can: [[khan, 1]], expNhan: 990000 },
      { id: "e29_r2", ten: "Đổi 10 Khăn Uyên Ương -> 9.990.000 EXP", can: [[khan, 10]], expNhan: 9990000 },
      { id: "e29_r3", ten: "Đổi 1 Hồ điệp trâm -> 990.000 EXP", can: [[tram, 1]], expNhan: 990000 },
      { id: "e29_r4", ten: "Đổi 10 Hồ điệp trâm -> 9.990.000 EXP", can: [[tram, 10]], expNhan: 9990000 },
    ],
  });
}

// 30. Phong Hỏa Anh Hùng Lệnh 2007
{
  const luu = nop("ace:ev:e30_luu", 30, "Lệnh bài Hàn thiết (lưu trữ): mang tới Lễ Quan -> Event #30 đổi Lệnh bài vinh dự Hàn thiết.");
  const mh = nop("ace:qk:1121", 30, "Địch Quốc Mật Hàm: mang tới Lễ Quan -> Event #30 đổi 25 Lệnh bài Hàn thiết lưu trữ.");
  const goc = setDung("ace:ms:1257", { loai: "aceVinhDu", diem: 10 }, "Lệnh bài vinh dự Hàn thiết: dùng nhận +10 điểm Vinh dự Võ Lâm Liên Đấu.");
  EVENTS.push({
    id: 30, name: "Phong Hỏa Anh Hùng Lệnh 2007", minLv: 1,
    desc: "Lệnh bài Hàn thiết lưu trữ (98%) / Địch Quốc Mật Hàm (2%) -> đổi Lệnh bài vinh dự Hàn thiết (+10 điểm Vinh dự/lệnh).",
    boxDrops: [[luu, 98], [mh, 2]],
    drops: [[luu, 98], [mh, 2]],
    testKit: [[luu, 25], [mh, 2]],
    recipes: [
      { id: "e30_r0", ten: "Đổi 1 Địch Quốc Mật Hàm -> 25 Lệnh bài Hàn thiết lưu trữ", can: [[mh, 1]], nhan: [[luu, 25]] },
      { id: "e30_r1", ten: "Đổi 1 Lệnh bài lưu trữ -> 1 Lệnh bài vinh dự Hàn thiết", can: [[luu, 1]], nhan: [[goc, 1]] },
      { id: "e30_r2", ten: "Đổi 5 Lệnh bài lưu trữ -> 5 Lệnh bài vinh dự Hàn thiết", can: [[luu, 5]], nhan: [[goc, 5]] },
      { id: "e30_r3", ten: "Đổi 10 Lệnh bài lưu trữ -> 10 Lệnh bài vinh dự Hàn thiết", can: [[luu, 10]], nhan: [[goc, 10]] },
      { id: "e30_r4", ten: "Đổi 25 Lệnh bài lưu trữ -> 25 Lệnh bài vinh dự Hàn thiết", can: [[luu, 25]], nhan: [[goc, 25]] },
    ],
  });
}

fs.writeFileSync(OUT_PATH, JSON.stringify({ version: "V25.6", count: EVENTS.length, events: EVENTS }, null, 2), "utf8");
fs.writeFileSync(ACE_PATH, JSON.stringify(ace), "utf8");
console.log(`Built ${EVENTS.length} PC-mapped events -> ${OUT_PATH}`);
