// Pipeline nạp bổ sung 15 Sự Kiện Cổ Điển JxCER (CGPT — Hồi Ức Võ Lâm) vào assets/data/ace-events30.json
// Chạy SAU build-ace-events30.mjs: giữ nguyên 100% Event #1..#30 (Tiểu Âu) và nối tiếp Event #31..#45.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "../..");
const ACE_PATH = path.join(ROOT, "assets/data/ace-items.json");
const EV_PATH = path.join(ROOT, "assets/data/ace-events30.json");

const ace = JSON.parse(fs.readFileSync(ACE_PATH, "utf8"));
const evPack = JSON.parse(fs.readFileSync(EV_PATH, "utf8"));
const items = ace.items;

function ensureItem(k, name, intro, ic = "item/script/item_giftbox.png") {
  if (!items[k]) {
    items[k] = { k, n: name, g: 6, d: 1, p: 0, gr: "vp", ktc: 1, stack: 9999, ic, c: [1, 1], intro: intro || name, ace: 1 };
  }
  return k;
}

function setDung(k, dung, intro, fallbackName) {
  if (!items[k]) ensureItem(k, fallbackName || k, intro);
  const it = items[k];
  it.dung = dung;
  it.ktc = 1;
  if (!it.stack || it.stack < 99) it.stack = 9999;
  if (intro) {
    it.intro = intro;
    ace.base = ace.base || {};
    ace.base[k] = { ...(ace.base[k] || {}), intro };
  }
  return k;
}

function nop(k, evId, tin, fallbackName) {
  return setDung(k, { loai: "evNop", ev: evId, tin }, tin, fallbackName);
}

// Giữ nguyên Event #1..#30, thay thế phần mở rộng >= 31 (idempotent khi chạy lại)
const baseEvents = (evPack.events || []).filter((e) => e.id <= 30);
const EXTRA = [];

// 31. Hàn thực 2007 - Bánh chay (JxCER #10 — cookies_2007)
{
  const tui = nop("ace:ms:1393", 31, "Túi hàng hóa: mang 20 túi + 10 vạn lượng tới Lễ Quan -> Event #31 đổi Bao nguyên liệu.");
  const b1 = setDung("ace:ms:1395", { loai: "evDung", ev: 31, exp: 800000, capKey: "e31_exp", capExp: 300000000 }, "Bánh chay đặc biệt: dùng nhận 800.000 EXP (tối đa 300M EXP).");
  const b2 = setDung("ace:ms:1396", { loai: "evDung", ev: 31, exp: 500000, capKey: "e31_exp", capExp: 300000000 }, "Bánh chay thường: dùng nhận 500.000 EXP (tối đa 300M EXP).");
  const b3 = setDung("ace:ms:1397", { loai: "evDung", ev: 31, exp: 300000, capKey: "e31_exp", capExp: 300000000 }, "Bánh chay chưa chín: dùng nhận 300.000 EXP (tối đa 300M EXP).");
  const bao = setDung("ace:ms:1394", { loai: "evBox", ev: 31, drops: [[b1, 25], [b2, 50], [b3, 25]] }, "Bao nguyên liệu làm bánh: mở nấu ra Bánh chay đặc biệt / thường / chưa chín.");
  EXTRA.push({
    id: 31, name: "Hàn thực 2007 - Bánh chay", minLv: 50,
    desc: "Săn Túi hàng hóa -> đổi Bao nguyên liệu (20 túi + 10 vạn) -> nấu Bánh chay nhận 300K / 500K / 800K EXP (tối đa 300M EXP).",
    boxDrops: [[tui, 100]],
    drops: [[tui, 100]],
    testKit: [[tui, 40], [bao, 5]],
    recipes: [
      { id: "e31_r1", ten: "Đổi Bao nguyên liệu (20 Túi hàng hóa + 10 vạn lượng)", minLv: 50, can: [[tui, 20]], gold: 100000, nhan: [[bao, 1]] },
    ],
  });
}

// 32. Kỷ niệm Kiếm Hiệp 3 năm - Đào Vạn Thọ (JxCER #15 — anniversary_2006)
{
  const bot = nop("ace:ms:1175", 32, "Bột gạo: mang tới Lễ Quan -> Event #32 làm Đào Vạn Thọ.");
  const duong = nop("ace:ms:1176", 32, "Đường cát: mang tới Lễ Quan -> Event #32 làm Đào Vạn Thọ.");
  const dau = nop("ace:ms:1177", 32, "Đậu xanh: mang tới Lễ Quan -> Event #32 làm Đào Vạn Thọ đậu xanh.");
  const tao = nop("ace:ms:1178", 32, "Táo đỏ: mang tới Lễ Quan -> Event #32 làm Đào Vạn Thọ nhân táo.");
  const d1 = setDung("ace:ms:1179", { loai: "evDung", ev: 32, minLv: 80, exp: 3000000, capKey: "e32_exp", capExp: 100000000 }, "Đào vạn thọ đậu xanh: cấp 80+ dùng nhận 3.000.000 EXP (tối đa 100M EXP).");
  const d2 = setDung("ace:ms:1180", { loai: "evDung", ev: 32, minLv: 80, exp: 3000000, capKey: "e32_exp", capExp: 100000000 }, "Đào vạn thọ nhân táo: cấp 80+ dùng nhận 3.000.000 EXP (tối đa 100M EXP).");
  EXTRA.push({
    id: 32, name: "Kỷ niệm Kiếm Hiệp 3 năm - Đào Vạn Thọ", minLv: 80,
    desc: "Cấp 80+: Thu thập Bột gạo (40%), Đường cát (40%), Đậu xanh (10%), Táo đỏ (10%) -> làm Đào Vạn Thọ nhận 3M EXP (tối đa 3 lần/ngày, 100M EXP).",
    boxDrops: [[bot, 40], [duong, 40], [dau, 10], [tao, 10]],
    drops: [[bot, 40], [duong, 40], [dau, 10], [tao, 10]],
    testKit: [[bot, 10], [duong, 10], [dau, 3], [tao, 3]],
    recipes: [
      { id: "e32_r1", ten: "Làm Đào vạn thọ đậu xanh (2 Bột + 2 Đường + 1 Đậu xanh)", minLv: 80, can: [[bot, 2], [duong, 2], [dau, 1]], nhan: [[d1, 1]], limitDay: 3 },
      { id: "e32_r2", ten: "Làm Đào vạn thọ nhân táo (2 Bột + 2 Đường + 1 Táo đỏ)", minLv: 80, can: [[bot, 2], [duong, 2], [tao, 1]], nhan: [[d2, 1]], limitDay: 3 },
    ],
  });
}

// 33. Tết 2008 - Hái lộc đầu xuân (JxCER #22 — cailu_2008)
{
  const phuc = nop("ace:ms:1657", 33, "Chữ Phúc (Hái lộc 2008): mang tới Lễ Quan -> Event #33.");
  const loc = nop("ace:ms:1658", 33, "Chữ Lộc (Hái lộc 2008): mang tới Lễ Quan -> Event #33.");
  const tho = nop("ace:ms:1659", 33, "Chữ Thọ (Hái lộc 2008): mang tới Lễ Quan -> Event #33.");
  EXTRA.push({
    id: 33, name: "Tết 2008 - Hái lộc đầu xuân", minLv: 50,
    desc: "Thu thập bộ chữ Phúc - Lộc - Thọ + 9.999 lượng -> treo bộ chữ nhận 500K–2M EXP + Phúc Duyên Trung (75%) / Đại (20%) / Tiên Thảo Lộ (5%), tối đa 20 lần/ngày.",
    boxDrops: [[phuc, 34], [loc, 33], [tho, 33]],
    drops: [[phuc, 34], [loc, 33], [tho, 33]],
    testKit: [[phuc, 5], [loc, 5], [tho, 5]],
    recipes: [
      {
        id: "e33_r1", ten: "Treo bộ Phúc-Lộc-Thọ (1 Phúc+1 Lộc+1 Thọ + 9.999 lượng -> EXP + Quà)",
        minLv: 50, can: [[phuc, 1], [loc, 1], [tho, 1]], gold: 9999,
        expNhan: 1000000, limitDay: 20,
        nhanRand: [["ace:ms:123", 75], ["ace:ms:124", 20], ["ace:ms:71", 5]],
      },
    ],
  });
}

// 34. Bắc Đẩu luyện đan 2008 (JxCER #31 — beidou_2008)
{
  const tct = nop("ace:ms:1672", 34, "Bắc Đẩu Truyền Công Thuật: mang tới Lễ Quan -> Event #34 luyện Bạch Chân Đơn.");
  const ttt = nop("ace:ms:1673", 34, "Thất Tinh Thảo: mang tới Lễ Quan -> Event #34 luyện Bạch Chân Đơn.");
  const dan = setDung("ace:ms:30572", { loai: "evDung", ev: 34, minLv: 50, exp: 1000000 }, "Bạch Chân Đơn: dùng nhận 1.000.000 EXP.", "Bạch Chân Đơn");
  EXTRA.push({
    id: 34, name: "Bắc Đẩu luyện đan 2008", minLv: 50,
    desc: "Săn Bắc Đẩu Truyền Công Thuật (50%) & Thất Tinh Thảo (50%) -> luyện Bạch Chân Đơn nhận 1.000.000 EXP.",
    boxDrops: [[tct, 50], [ttt, 50]],
    drops: [[tct, 50], [ttt, 50]],
    testKit: [[tct, 10], [ttt, 10]],
    recipes: [
      { id: "e34_r1", ten: "Luyện Bạch Chân Đơn (1 Truyền Công Thuật + 1 Thất Tinh Thảo)", minLv: 50, can: [[tct, 1], [ttt, 1]], nhan: [[dan, 1]] },
    ],
  });
}

// 35. Tây Sơn Cư 10 năm 2005 (JxCER #32 — commemorations)
{
  EXTRA.push({
    id: 35, name: "Tây Sơn Cư 10 năm 2005", minLv: 50,
    desc: "Sự kiện kỷ niệm 10 năm Tây Sơn Cư: nhân vật cấp 50+ nhận trực tiếp quà kỷ niệm 500.000 EXP (1 lần duy nhất).",
    boxDrops: [["ace:ms:11", 100]],
    drops: [["ace:ms:11", 100]],
    testKit: [["ace:ms:11", 1]],
    recipes: [
      { id: "e35_r1", ten: "Nhận quà kỷ niệm Tây Sơn Cư (+500.000 EXP · 1 lần)", minLv: 50, expNhan: 500000, limitTotal: 1 },
    ],
  });
}

// 36. 30/4/2008 - Lá cờ chiến thắng (JxCER #33 — commemorations)
{
  const c1 = nop("ace:ms:1735", 36, "Mảnh cờ 1: mang tới Lễ Quan -> Event #36 ghép Lá cờ chiến thắng.");
  const c2 = nop("ace:ms:1736", 36, "Mảnh cờ 2: mang tới Lễ Quan -> Event #36 ghép Lá cờ chiến thắng.");
  const c3 = nop("ace:ms:1737", 36, "Mảnh cờ 3: mang tới Lễ Quan -> Event #36 ghép Lá cờ chiến thắng.");
  const c4 = nop("ace:ms:1738", 36, "Mảnh cờ 4: mang tới Lễ Quan -> Event #36 ghép Lá cờ chiến thắng.");
  EXTRA.push({
    id: 36, name: "30/4/2008 - Lá cờ chiến thắng", minLv: 50,
    desc: "Thu thập 4 loại Mảnh cờ (50% / 30% / 15% / 5%) -> ghép Lá cờ chiến thắng (+3 vạn lượng) nhận 2.000.000 EXP.",
    boxDrops: [[c1, 50], [c2, 30], [c3, 15], [c4, 5]],
    drops: [[c1, 50], [c2, 30], [c3, 15], [c4, 5]],
    testKit: [[c1, 20], [c2, 12], [c3, 6], [c4, 2]],
    recipes: [
      { id: "e36_r1", ten: "Ghép Lá cờ chiến thắng (10 Mảnh 1 + 6 Mảnh 2 + 3 Mảnh 3 + 1 Mảnh 4 + 3 vạn -> 2M EXP)", minLv: 50, can: [[c1, 10], [c2, 6], [c3, 3], [c4, 1]], gold: 30000, expNhan: 2000000 },
    ],
  });
}

// 37. Quốc khánh Kiếm Hiệp 2006 (JxCER #24 — kiembiep_nationalday_2006)
{
  EXTRA.push({
    id: 37, name: "Quốc khánh Kiếm Hiệp 2006", minLv: 50,
    desc: "Nhận quà kinh nghiệm Quốc khánh 3 mốc: Mốc 1 (5M EXP), Mốc 2 (10M EXP), Mốc 3 (15M EXP) — mỗi mốc 1 lần.",
    boxDrops: [["ace:ms:11", 100]],
    drops: [["ace:ms:11", 100]],
    testKit: [["ace:ms:11", 1]],
    recipes: [
      { id: "e37_r1", ten: "Nhận quà Quốc khánh đợt 1 (+5.000.000 EXP)", minLv: 50, expNhan: 5000000, limitTotal: 1 },
      { id: "e37_r2", ten: "Nhận quà Quốc khánh đợt 2 (+10.000.000 EXP)", minLv: 50, expNhan: 10000000, limitTotal: 1 },
      { id: "e37_r3", ten: "Nhận quà Quốc khánh đợt 3 (+15.000.000 EXP)", minLv: 50, expNhan: 15000000, limitTotal: 1 },
    ],
  });
}

// 38. 30/4/2009 - Chinh phục Fansipan (JxCER #44 — fansipan_2009)
{
  const ta = nop("ace:ms:2018", 38, "Túi thức ăn: nộp tại Lễ Quan -> Event #38 (+10m độ cao Fansipan).");
  const nu = nop("ace:ms:2019", 38, "Bình nước: nộp tại Lễ Quan -> Event #38 (+30m độ cao Fansipan).");
  const yt = nop("ace:ms:2017", 38, "Túi Y Tế: nộp tại Lễ Quan -> Event #38 (+60m độ cao Fansipan).");
  const vd = nop("ace:ms:2016", 38, "Túi vật dụng cá nhân: nộp tại Lễ Quan -> Event #38 (+260m độ cao Fansipan).");
  EXTRA.push({
    id: 38, name: "30/4/2009 - Chinh phục Fansipan", minLv: 50,
    desc: "Săn Túi thức ăn (55%), Bình nước (35%), Túi Y Tế (8%), Túi vật dụng (2%) -> nộp tích độ cao chinh phục đỉnh Fansipan 3.143m nhận EXP theo mốc (tối đa 500M EXP).",
    boxDrops: [[ta, 55], [nu, 35], [yt, 8], [vd, 2]],
    drops: [[ta, 55], [nu, 35], [yt, 8], [vd, 2]],
    testKit: [[ta, 20], [nu, 20], [yt, 5], [vd, 2]],
    recipes: [
      { id: "e38_r1", ten: "Nộp 1 Túi thức ăn (+10m · +500K EXP)", minLv: 50, can: [[ta, 1]], evDiemNhan: 10, expNhan: 500000, capKey: "e38_exp", capExp: 500000000 },
      { id: "e38_r2", ten: "Nộp 1 Bình nước (+30m · +1.5M EXP)", minLv: 50, can: [[nu, 1]], evDiemNhan: 30, expNhan: 1500000, capKey: "e38_exp", capExp: 500000000 },
      { id: "e38_r3", ten: "Nộp 1 Túi Y Tế (+60m · +3M EXP)", minLv: 50, can: [[yt, 1]], evDiemNhan: 60, expNhan: 3000000, capKey: "e38_exp", capExp: 500000000 },
      { id: "e38_r4", ten: "Nộp 1 Túi vật dụng cá nhân (+260m · +10M EXP)", minLv: 50, can: [[vd, 1]], evDiemNhan: 260, expNhan: 10000000, capKey: "e38_exp", capExp: 500000000 },
      { id: "e38_m1", ten: "Nhận thưởng mốc 500m (+20M EXP)", minLv: 50, evDiemCan: 500, expNhan: 20000000, limitTotal: 1 },
      { id: "e38_m2", ten: "Nhận thưởng mốc 1.500m (+50M EXP)", minLv: 50, evDiemCan: 1500, expNhan: 50000000, limitTotal: 1 },
      { id: "e38_m3", ten: "Nhận thưởng đỉnh Fansipan 3.143m (+150M EXP)", minLv: 50, evDiemCan: 3143, expNhan: 150000000, limitTotal: 1 },
    ],
  });
}

// 39. 30/4/2010 - Chiến sĩ (JxCER #58 — soldier_2010_tools)
{
  const kc = nop("ace:ms:2300", 39, "Hộp Kim Chỉ: mang tới Lễ Quan -> Event #39 may Mũ/Giày Chiến sĩ.");
  const vai = nop("ace:ms:2301", 39, "Cuộn Vải: mang tới Lễ Quan -> Event #39 may Mũ Chiến sĩ.");
  const vaihh = nop("ace:ms:2302", 39, "Cuộn Vải Hảo Hạng: mang tới Lễ Quan -> Event #39 may Giày Chiến sĩ.");
  const tui = setDung("ace:ms:2299", { loai: "evBox", ev: 39, drops: [[kc, 70], [vai, 25], [vaihh, 5]] }, "Túi Dụng Cụ: mở nhận Hộp Kim Chỉ (70%), Cuộn Vải (25%), Cuộn Vải Hảo Hạng (5%).");
  const mu = setDung("ace:ms:2304", { loai: "evDung", ev: 39, minLv: 50, exp: 800000, capKey: "e39_hat", capExp: 500000000 }, "Mũ Chiến sĩ: dùng nhận 800.000 EXP (tối đa 500M EXP).");
  const giay = setDung("ace:ms:2305", { loai: "evDung", ev: 39, minLv: 50, exp: 2000000, capKey: "e39_shoes", capExp: 4000000000 }, "Giày Chiến sĩ: dùng nhận 2.000.000 EXP (tối đa 4 tỷ EXP).");
  EXTRA.push({
    id: 39, name: "30/4/2010 - Chiến sĩ", minLv: 50,
    desc: "Săn Túi Dụng Cụ -> mở lấy Hộp Kim Chỉ + Cuộn Vải -> ghép Mũ Chiến sĩ (800K EXP) & Giày Chiến sĩ (2M EXP).",
    boxDrops: [[tui, 100]],
    drops: [[tui, 100]],
    testKit: [[tui, 10], [kc, 10], [vai, 5], [vaihh, 5]],
    recipes: [
      { id: "e39_r1", ten: "May Mũ Chiến sĩ (2 Hộp Kim Chỉ + 1 Cuộn Vải -> 800K EXP)", minLv: 50, can: [[kc, 2], [vai, 1]], nhan: [[mu, 1]] },
      { id: "e39_r2", ten: "May Giày Chiến sĩ (2 Hộp Kim Chỉ + 1 Cuộn Vải Hảo Hạng -> 2M EXP)", minLv: 50, can: [[kc, 2], [vaihh, 1]], nhan: [[giay, 1]] },
    ],
  });
}

// 40. Ngũ Sắc Kết Tinh 2010 - Tam sắc (JxCER #59 — nskt_2010_threecolors)
{
  const moc = nop("ace:ms:30070", 40, "Kết Tinh Mộc: mang tới Lễ Quan -> Event #40 hợp thành Tam Sắc Kết Tinh.");
  const hoa = nop("ace:ms:30072", 40, "Kết Tinh Hỏa: mang tới Lễ Quan -> Event #40 hợp thành Tam Sắc Kết Tinh.");
  const tho = nop("ace:ms:30073", 40, "Kết Tinh Thổ: mang tới Lễ Quan -> Event #40 hợp thành Tam Sắc Kết Tinh.");
  const tam = setDung("ace:ms:30077", { loai: "evDung", ev: 40, minLv: 50, expRand: [1000000, 1000000, 1000000, 1000000, 1000000, 1000000, 1000000, 2000000, 2000000, 3000000], capKey: "e40_exp", capExp: 8000000000 }, "Kết Tinh Tam Sắc: dùng nhận 1M (70%) / 2M (20%) / 3M (10%) EXP (tối đa 8 tỷ EXP).");
  EXTRA.push({
    id: 40, name: "Ngũ Sắc Kết Tinh 2010 - Tam sắc", minLv: 50,
    desc: "Săn Kết Tinh Mộc / Hỏa / Thổ -> ghép Kết Tinh Tam Sắc nhận ngẫu nhiên 1M (70%) / 2M (20%) / 3M (10%) EXP (trần 8 tỷ EXP).",
    boxDrops: [[moc, 34], [hoa, 33], [tho, 33]],
    drops: [[moc, 34], [hoa, 33], [tho, 33]],
    testKit: [[moc, 10], [hoa, 10], [tho, 10]],
    recipes: [
      { id: "e40_r1", ten: "Hợp thành Kết Tinh Tam Sắc (1 Mộc + 1 Hỏa + 1 Thổ)", minLv: 50, can: [[moc, 1], [hoa, 1], [tho, 1]], nhan: [[tam, 1]] },
    ],
  });
}

// 41. World Cup 2010 - Bóng da & Bóng Hoàng Kim (JxCER #60 — worldcup_2010)
{
  const ruot = nop("ace:ms:2361", 41, "Ruột cao su: mang tới Lễ Quan -> Event #41 ghép Bóng World Cup.");
  const deo = nop("ace:ms:2362", 41, "Chất dẻo: mang tới Lễ Quan -> Event #41 ghép Bóng World Cup.");
  const vo = nop("ace:ms:2358", 41, "Vỏ bóng hoàng kim: mua tại Lễ Quan (3 vạn) -> Event #41 ghép Bóng Hoàng Kim.");
  const tui = setDung("ace:ms:2360", { loai: "evBox", ev: 41, drops: [[ruot, 50], [deo, 50]] }, "Túi nguyên liệu World Cup: mở nhận 50% Ruột cao su / 50% Chất dẻo.");
  const bda = setDung("ace:ms:2363", { loai: "evDung", ev: 41, minLv: 50, exp: 1000000, capKey: "e41_da", capExp: 500000000 }, "Bóng da: dùng nhận 1.000.000 EXP (tối đa 500M EXP).");
  const bhk = setDung("ace:ms:2364", { loai: "evDung", ev: 41, minLv: 50, exp: 2000000, capKey: "e41_hk", capExp: 8000000000 }, "Bóng Hoàng Kim: dùng nhận 2.000.000 EXP (tối đa 8 tỷ EXP).");
  EXTRA.push({
    id: 41, name: "World Cup 2010 - Bóng da & Bóng Hoàng Kim", minLv: 50,
    desc: "Mở Túi nguyên liệu lấy Ruột cao su & Chất dẻo -> ghép Bóng da (1M EXP) hoặc thêm Vỏ bóng hoàng kim (mua 3 vạn) -> Bóng Hoàng Kim (2M EXP).",
    boxDrops: [[tui, 100]],
    drops: [[tui, 100]],
    testKit: [[tui, 10], [ruot, 5], [deo, 5], [vo, 5]],
    recipes: [
      { id: "e41_r0", ten: "Mua 1 Vỏ bóng hoàng kim (30.000 lượng)", minLv: 50, gold: 30000, nhan: [[vo, 1]] },
      { id: "e41_r1", ten: "Ghép Bóng da (1 Ruột cao su + 1 Chất dẻo -> 1M EXP)", minLv: 50, can: [[ruot, 1], [deo, 1]], nhan: [[bda, 1]] },
      { id: "e41_r2", ten: "Ghép Bóng Hoàng Kim (1 Ruột cao su + 1 Chất dẻo + 1 Vỏ bóng HK -> 2M EXP)", minLv: 50, can: [[ruot, 1], [deo, 1], [vo, 1]], nhan: [[bhk, 1]] },
    ],
  });
}

// 42. Thất Thành Đại Chiến 2010 - Tiểu Tự Khung (JxCER #61 — seven_city_2010_words)
{
  const w1 = nop("ace:ms:2405", 42, "Chữ Thất: mang tới Lễ Quan -> Event #42 ghép Tiểu Tự Khung.");
  const w2 = nop("ace:ms:2406", 42, "Chữ Thành: mang tới Lễ Quan -> Event #42 ghép Tiểu Tự Khung.");
  const w3 = nop("ace:ms:2407", 42, "Chữ Đại: mang tới Lễ Quan -> Event #42 ghép Tiểu Tự Khung.");
  const w4 = nop("ace:ms:2408", 42, "Chữ Chiến: mang tới Lễ Quan -> Event #42 ghép Tiểu Tự Khung.");
  const b1 = setDung("ace:ms:2403", { loai: "evBox", ev: 42, drops: [[w1, 35], [w2, 35], [w3, 15], [w4, 15]] }, "Đại Hỷ Bảo Hạp: mở nhận chữ Thất (35%), Thành (35%), Đại (15%), Chiến (15%).");
  const b2 = setDung("ace:ms:2404", { loai: "evBox", ev: 42, drops: [[w1, 15], [w2, 15], [w3, 35], [w4, 35]] }, "Đại Cát Bảo Hạp: mở nhận chữ Thất (15%), Thành (15%), Đại (35%), Chiến (35%).");
  const ttk = setDung("ace:ms:2418", { loai: "evDung", ev: 42, minLv: 50, exp: 3000000, capKey: "e42_exp", capExp: 3000000000 }, "Tiểu Tự Khung: dùng nhận 3.000.000 EXP (tối đa 3 tỷ EXP).");
  EXTRA.push({
    id: 42, name: "Thất Thành Đại Chiến 2010 - Tiểu Tự Khung", minLv: 50,
    desc: "Mở Đại Hỷ (60%) / Đại Cát Bảo Hạp (30%) & Phúc Duyên Lộ Tiểu (10%) gom 4 chữ Thất-Thành-Đại-Chiến + 1 PDL Tiểu + 1 vạn -> Tiểu Tự Khung (3M EXP).",
    boxDrops: [[b1, 60], [b2, 30], ["ace:ms:122", 10]],
    drops: [[b1, 60], [b2, 30], ["ace:ms:122", 10]],
    testKit: [[b1, 5], [b2, 5], [w1, 3], [w2, 3], [w3, 3], [w4, 3], ["ace:ms:122", 3]],
    recipes: [
      { id: "e42_r1", ten: "Ghép Tiểu Tự Khung (Thất+Thành+Đại+Chiến + 1 PDL Tiểu + 1 vạn -> 3M EXP)", minLv: 50, can: [[w1, 1], [w2, 1], [w3, 1], [w4, 1], ["ace:ms:122", 1]], gold: 10000, nhan: [[ttk, 1]] },
    ],
  });
}

// 43. Trung thu 2010 - Lồng đèn bươm bướm (JxCER #48 — midautumn_2010_lantern)
{
  const sen = nop("ace:ms:2496", 43, "Bánh hạt sen (2010): mang tới Lễ Quan -> Event #43 ghép Lồng đèn bươm bướm.");
  const dau = nop("ace:ms:2497", 43, "Bánh đậu xanh (2010): mang tới Lễ Quan -> Event #43 ghép Lồng đèn bươm bướm.");
  const khoai = nop("ace:ms:2498", 43, "Bánh khoai môn (2010): mang tới Lễ Quan -> Event #43 ghép Lồng đèn bươm bướm.");
  const den = setDung("ace:ms:2502", { loai: "evDung", ev: 43, minLv: 50, exp: 1000000, capKey: "e43_exp", capExp: 1000000000 }, "Lồng đèn bươm bướm (2010): dùng nhận 1.000.000 EXP (tối đa 1 tỷ EXP).", "Lồng đèn bươm bướm");
  EXTRA.push({
    id: 43, name: "Trung thu 2010 - Lồng đèn bươm bướm", minLv: 50,
    desc: "Săn 3 loại bánh Trung thu (Hạt sen 45%, Đậu xanh 45%, Khoai môn 10%) -> ghép Lồng đèn bươm bướm nhận 1.000.000 EXP (tối đa 1 tỷ EXP).",
    boxDrops: [[sen, 45], [dau, 45], [khoai, 10]],
    drops: [[sen, 45], [dau, 45], [khoai, 10]],
    testKit: [[sen, 5], [dau, 5], [khoai, 5]],
    recipes: [
      { id: "e43_r1", ten: "Ghép Lồng đèn bươm bướm (1 Hạt sen + 1 Đậu xanh + 1 Khoai môn -> 1M EXP)", minLv: 50, can: [[sen, 1], [dau, 1], [khoai, 1]], nhan: [[den, 1]] },
    ],
  });
}

// 44. Nhà giáo 2010 - Báo đáp ân sư (JxCER #54 — teachers_2010_wine)
{
  const ruou = nop("ace:ms:2572", 44, "Đỗ Khang Tửu: mang tới Lễ Quan -> Event #44 đổi Tây Hồ Long Tỉnh Trà + 500K EXP.");
  const tra = nop("ace:ms:2573", 44, "Tây Hồ Long Tỉnh Trà: mang tới Lễ Quan -> Event #44 ghép Tơ Tằm Hương Bao.");
  const to = nop("ace:ms:2574", 44, "Tơ Tằm: mua/nhận tại Lễ Quan -> Event #44 ghép Tơ Tằm Hương Bao.");
  const hb = setDung("ace:ms:2577", { loai: "evDung", ev: 44, minLv: 50, exp: 2000000, capKey: "e44_exp", capExp: 1000000000 }, "Tơ Tằm Hương Bao: mở nhận 2.000.000 EXP (tối đa 1 tỷ EXP).", "Tơ Tằm Hương Bao");
  EXTRA.push({
    id: 44, name: "Nhà giáo 2010 - Báo đáp ân sư", minLv: 50,
    desc: "Săn Đỗ Khang Tửu -> đổi Tây Hồ Long Tỉnh Trà (+500K EXP) -> kết hợp Tơ Tằm (mua 2 vạn) ghép Tơ Tằm Hương Bao (2M EXP).",
    boxDrops: [[ruou, 100]],
    drops: [[ruou, 100]],
    testKit: [[ruou, 10], [tra, 5], [to, 5]],
    recipes: [
      { id: "e44_r1", ten: "Dâng 1 Đỗ Khang Tửu -> 1 Tây Hồ Long Tỉnh Trà + 500K EXP", minLv: 50, can: [[ruou, 1]], nhan: [[tra, 1]], expNhan: 500000 },
      { id: "e44_r2", ten: "Mua 1 Tơ Tằm (20.000 lượng)", minLv: 50, gold: 20000, nhan: [[to, 1]] },
      { id: "e44_r3", ten: "Ghép Tơ Tằm Hương Bao (1 Trà + 1 Tơ Tằm -> 2M EXP)", minLv: 50, can: [[tra, 1], [to, 1]], nhan: [[hb, 1]] },
    ],
  });
}

// 45. Nguyên đán 2006 & 2007 - Quà Tân Niên (JxCER #55 & #56)
{
  EXTRA.push({
    id: 45, name: "Nguyên đán 2006-2007 - Quà Tân Niên", minLv: 50,
    desc: "Sự kiện chúc mừng năm mới dương lịch: nhận quà EXP theo 3 mức thưởng đầu năm (1M / 3M / 5M EXP, mỗi mức 1 lần).",
    boxDrops: [["ace:ms:11", 100]],
    drops: [["ace:ms:11", 100]],
    testKit: [["ace:ms:11", 1]],
    recipes: [
      { id: "e45_r1", ten: "Quà Tân Niên mức 1 (+1.000.000 EXP)", minLv: 50, expNhan: 1000000, limitTotal: 1 },
      { id: "e45_r2", ten: "Quà Tân Niên mức 2 (+3.000.000 EXP)", minLv: 50, expNhan: 3000000, limitTotal: 1 },
      { id: "e45_r3", ten: "Quà Tân Niên mức 3 (+5.000.000 EXP)", minLv: 50, expNhan: 5000000, limitTotal: 1 },
    ],
  });
}

// 46. Quốc tế Lao động 2005 - Sát Thủ Huyền Giản (JxCER #12 — laborday_2005)
{
  const stl = nop("ace:ms:399", 46, "Sát Thủ Lệnh (Event #46): gom 5 lệnh tới Lễ Quan hợp thành Sát Thủ Huyền Giản.");
  const stg = setDung("ace:ev:e46_huyengian", { loai: "evDung", ev: 46, minLv: 50, summonBoss: 1, exp: 1500000 }, "Sát Thủ Huyền Giản: dùng triệu hồi Boss Sát Thủ & nhận 1.500.000 EXP.", "Sát Thủ Huyền Giản");
  EXTRA.push({
    id: 46, name: "Quốc tế Lao động 2005 - Sát Thủ Huyền Giản", minLv: 50,
    desc: "Thu thập 5 Sát Thủ Lệnh -> hợp thành Sát Thủ Huyền Giản (gọi Boss Sát Thủ + 1.5M EXP).",
    boxDrops: [[stl, 100]],
    drops: [[stl, 100]],
    testKit: [[stl, 10]],
    recipes: [
      { id: "e46_r1", ten: "Hợp thành Sát Thủ Huyền Giản (5 Sát Thủ Lệnh)", minLv: 50, can: [[stl, 5]], nhan: [[stg, 1]] },
    ],
  });
}

// 47. Trung thu 2005 - Minh Nguyệt Trấn (JxCER #04 — midautumn_2005)
{
  const m1 = nop("ace:qk:520", 47, "Bột mì (Minh Nguyệt Trấn): mang tới Lễ Quan -> Event #47 làm bánh Trung thu 2005.");
  const m2 = nop("ace:qk:521", 47, "Đường cát (Minh Nguyệt Trấn): mang tới Lễ Quan -> Event #47.");
  const m3 = nop("ace:qk:522", 47, "Trứng (Minh Nguyệt Trấn): mang tới Lễ Quan -> Event #47.");
  const m4 = nop("ace:qk:523", 47, "Bột sen (Minh Nguyệt Trấn): mang tới Lễ Quan -> Event #47.");
  const m5 = nop("ace:qk:524", 47, "Đậu xanh (Minh Nguyệt Trấn): mang tới Lễ Quan -> Event #47.");
  const m6 = nop("ace:qk:525", 47, "Hạnh nhân (Minh Nguyệt Trấn): mang tới Lễ Quan -> Event #47.");
  const m7 = nop("ace:qk:526", 47, "Đậu phộng (Minh Nguyệt Trấn): mang tới Lễ Quan -> Event #47.");
  const m8 = nop("ace:qk:527", 47, "Cơm dừa (Minh Nguyệt Trấn): mang tới Lễ Quan -> Event #47.");
  const b1 = setDung("ace:ms:892", { loai: "evDung", ev: 47, expRand: [200000, 300000, 400000], capKey: "e47_exp", capExp: 100000000 }, "Bánh Trung thu hạt sen: dùng nhận ngẫu nhiên 200K / 300K / 400K EXP.");
  const b2 = setDung("ace:ms:894", { loai: "evDung", ev: 47, expRand: [500000, 1000000, 1500000], capKey: "e47_exp", capExp: 100000000 }, "Bánh Trung thu sen trứng: dùng nhận ngẫu nhiên 500K / 1M / 1.5M EXP.");
  EXTRA.push({
    id: 47, name: "Trung thu 2005 - Minh Nguyệt Trấn", minLv: 1,
    desc: "Thu thập 8 loại nguyên liệu làm bánh -> ghép Bánh Trung thu hạt sen (200K–400K EXP) & Bánh sen trứng (500K–1.5M EXP, trần 100M EXP).",
    boxDrops: [[m1, 13], [m2, 13], [m3, 13], [m4, 13], [m5, 12], [m6, 12], [m7, 12], [m8, 12]],
    drops: [[m1, 13], [m2, 13], [m3, 13], [m4, 13], [m5, 12], [m6, 12], [m7, 12], [m8, 12]],
    testKit: [[m1, 4], [m2, 4], [m3, 4], [m4, 4], [m5, 4], [m6, 4], [m7, 4], [m8, 4]],
    recipes: [
      { id: "e47_r1", ten: "Làm Bánh Trung thu hạt sen (Bột mì+Đường+Bột sen+Đậu xanh)", can: [[m1, 1], [m2, 1], [m4, 1], [m5, 1]], nhan: [[b1, 1]] },
      { id: "e47_r2", ten: "Làm Bánh Trung thu sen trứng (Đủ 8 nguyên liệu -> 500K-1.5M EXP)", can: [[m1, 1], [m2, 1], [m3, 1], [m4, 1], [m5, 1], [m6, 1], [m7, 1], [m8, 1]], nhan: [[b2, 1]] },
    ],
  });
}

// 48. Lễ tình nhân 2006 - Lễ vật tình nhân (JxCER #53 — valentine_2006_gift)
{
  const lv = setDung("ace:ev:e48_levat", { loai: "evDung", ev: 48, minLv: 50, exp: 1000000, giveItems: [["ace:ms:20", 1]] }, "Lễ vật tình nhân 2006: mở nhận 1.000.000 EXP + 1 Hoa Hồng lưu niệm.", "Lễ vật tình nhân 2006");
  EXTRA.push({
    id: 48, name: "Lễ tình nhân 2006 - Lễ vật tình nhân", minLv: 50,
    desc: "Cấp 50+: Nhận Lễ vật tình nhân nguyên bản 2006 (1 lần duy nhất, kèm Hoa Hồng & 1M EXP).",
    boxDrops: [["ace:ms:20", 100]],
    drops: [["ace:ms:20", 100]],
    testKit: [[lv, 1]],
    recipes: [
      { id: "e48_r1", ten: "Nhận Lễ vật tình nhân 2006 (1 lần duy nhất)", minLv: 50, nhan: [[lv, 1]], limitTotal: 1 },
    ],
  });
}

// 49. Valentine 2007 - Hoa hồng (JxCER #08 — valentine_2007)
{
  const hat = nop("ace:ms:1361", 49, "Hạt Hoa Hồng Nhân: mang tới Lễ Quan -> Event #49 trồng và thu hoạch Hoa hồng.");
  const h1 = setDung("ace:ms:1364", { loai: "evDung", ev: 49, minLv: 80, exp: 500000, capKey: "e49_exp", capExp: 100000000 }, "Nụ hoa hồng đỏ: cấp 80+ dùng nhận 500.000 EXP (tối đa 100M EXP).");
  const h2 = setDung("ace:ms:1363", { loai: "evDung", ev: 49, minLv: 80, exp: 1000000, capKey: "e49_exp", capExp: 100000000 }, "Hoa hồng đỏ thường: cấp 80+ dùng nhận 1.000.000 EXP (tối đa 100M EXP).");
  const h3 = setDung("ace:ms:1362", { loai: "evDung", ev: 49, minLv: 80, exp: 1500000, capKey: "e49_exp", capExp: 100000000 }, "Hoa hồng đỏ đặc biệt: cấp 80+ dùng nhận 1.500.000 EXP (tối đa 100M EXP).");
  EXTRA.push({
    id: 49, name: "Valentine 2007 - Hoa hồng", minLv: 80,
    desc: "Cấp 80+: Săn Hạt Hoa Hồng Nhân -> trồng & chăm sóc thu Nụ hoa (500K) / Hoa thường (1M) / Hoa đặc biệt (1.5M EXP, trần 100M EXP).",
    boxDrops: [[hat, 100]],
    drops: [[hat, 100]],
    testKit: [[hat, 10]],
    recipes: [
      { id: "e49_r1", ten: "Trồng & thu hoạch Hoa hồng (1 Hạt Hoa Hồng + 1 vạn lượng)", minLv: 80, can: [[hat, 1]], gold: 10000, nhanRand: [[h1, 30], [h2, 50], [h3, 20]], limitDay: 10 },
    ],
  });
}

// 50. Giáng sinh 2007 - Tìm thiếu nữ (JxCER #23 — xmas_girls_2007)
{
  const thiep = nop("ace:ev:e50_thiep", 50, "Thiệp Băng Nhi: mang tới Lễ Quan -> Event #50 gọi Cây Noel nhận thưởng.", "Thiệp Băng Nhi");
  EXTRA.push({
    id: 50, name: "Giáng sinh 2007 - Tìm thiếu nữ", minLv: 50,
    desc: "Thu thập Thiệp Băng Nhi (3 tỷ muội) -> triệu hồi Cây Noel nhận 1M EXP/lần (tối đa 10M EXP).",
    boxDrops: [[thiep, 100]],
    drops: [[thiep, 100]],
    testKit: [[thiep, 9]],
    recipes: [
      { id: "e50_r1", ten: "Gặp 3 tỷ muội & gọi Cây Noel (3 Thiệp Băng Nhi -> +1M EXP)", minLv: 50, can: [[thiep, 3]], expNhan: 1000000, capKey: "e50_exp", capExp: 10000000 },
    ],
  });
}

// 51. 30/4/2008 - Diệt sơn tặc Thiết Ngưu (JxCER #34 — bandit_2008)
{
  const boi = nop("ace:ms:1733", 51, "Thiết Ngưu Lang Nha Bội: mang tới Lễ Quan -> Event #51 đổi Thủy Tinh / Tinh Hồng Bảo Thạch.");
  EXTRA.push({
    id: 51, name: "30/4/2008 - Diệt sơn tặc Thiết Ngưu", minLv: 90,
    desc: "Cấp 90+: Săn Thiết Ngưu Lang Nha Bội -> đổi Thủy Tinh (Lam/Tử/Lục), Tinh Hồng Bảo Thạch hoặc Huyền Tinh cấp 2.",
    boxDrops: [[boi, 100]],
    drops: [[boi, 100]],
    testKit: [[boi, 10]],
    recipes: [
      { id: "e51_r1", ten: "Đổi thưởng Diệt Sơn Tặc (3 Lang Nha Bội -> Thủy Tinh / THBT / HT2 + 2M EXP)", minLv: 90, can: [[boi, 3]], expNhan: 2000000, nhanRand: [["ace:qk:238", 25], ["ace:qk:239", 25], ["ace:qk:240", 25], ["ace:qk:353", 15], ["ace:ms:147", 10]], limitDay: 5 },
    ],
  });
}

// 52. Ươm mầm may mắn 2008 (JxCER #29 — luckplanting_2008)
{
  const mam = nop("ace:ev:e52_mam", 52, "Cây Mầm May Mắn: mang tới Lễ Quan -> Event #52 trồng & thu hoạch EXP.", "Cây Mầm May Mắn");
  const qua = setDung("ace:ev:e52_qua", { loai: "evDung", ev: 52, minLv: 80, expRand: [500000, 1000000, 1500000, 2000000], capKey: "e52_exp", capExp: 100000000 }, "Quả May Mắn 2008: dùng nhận ngẫu nhiên 500K / 1M / 1.5M / 2M EXP.", "Quả May Mắn 2008");
  EXTRA.push({
    id: 52, name: "Ươm mầm may mắn 2008", minLv: 80,
    desc: "Cấp 80+: Săn Cây Mầm May Mắn -> trồng & thu hoạch Quả May Mắn (500K–2M EXP, tối đa 5 lần/ngày).",
    boxDrops: [[mam, 100]],
    drops: [[mam, 100]],
    testKit: [[mam, 5]],
    recipes: [
      { id: "e52_r1", ten: "Trồng & thu hoạch Cây Mầm May Mắn (1 Cây Mầm -> Quả May Mắn)", minLv: 80, can: [[mam, 1]], nhan: [[qua, 1]], limitDay: 5 },
    ],
  });
}

// 53. Tứ hải giai huynh đệ 2008 (JxCER #30 — allbrother_2008)
{
  const lb = nop("ace:ev:e53_lenhbai", 53, "Lệnh Bài Giao Hảo: gom 8 lệnh mang tới Lễ Quan -> Event #53 đổi thưởng.", "Lệnh Bài Giao Hảo");
  EXTRA.push({
    id: 53, name: "Tứ hải giai huynh đệ 2008", minLv: 50,
    desc: "Thu thập 8 Lệnh Bài Giao Hảo -> đổi thưởng Tứ Hải (5M / 8M / 9M / 12M EXP theo bậc).",
    boxDrops: [[lb, 100]],
    drops: [[lb, 100]],
    testKit: [[lb, 16]],
    recipes: [
      { id: "e53_r1", ten: "Đổi 4 Lệnh Bài Giao Hảo (+5.000.000 EXP)", minLv: 50, can: [[lb, 4]], expNhan: 5000000, limitDay: 5 },
      { id: "e53_r2", ten: "Đổi đủ bộ 8 Lệnh Bài Giao Hảo (+12.000.000 EXP)", minLv: 50, can: [[lb, 8]], expNhan: 12000000, limitDay: 3 },
    ],
  });
}

// 54. Tết 2009 - Phúc Lộc Thọ (Tìm 3 vị thần) (JxCER #50 — fulushou_2009)
{
  const an = nop("ace:ev:e54_anthan", 54, "Ấn Phúc Lộc Thọ: mang tới Lễ Quan -> Event #54 bái kiến 3 vị thần nhận EXP.", "Ấn Phúc Lộc Thọ");
  EXTRA.push({
    id: 54, name: "Tết 2009 - Phúc Lộc Thọ (Tìm 3 vị thần)", minLv: 50,
    desc: "Thu thập Ấn Phúc Lộc Thọ (Phượng Tường · Lâm An · Biện Kinh) -> dâng lễ nhận 10M EXP/lần (tối đa 360M EXP).",
    boxDrops: [[an, 100]],
    drops: [[an, 100]],
    testKit: [[an, 9]],
    recipes: [
      { id: "e54_r1", ten: "Bái kiến 3 vị thần Phúc-Lộc-Thọ (3 Ấn -> +10.000.000 EXP)", minLv: 50, can: [[an, 3]], expNhan: 10000000, capKey: "e54_exp", capExp: 360000000 },
    ],
  });
}

// 55. Valentine 2009 - Cây tình nhân (JxCER #39 — valentine_2009)
{
  const mam = nop("ace:ev:e55_cay", 55, "Mầm Cây Tình Nhân: mang tới Lễ Quan -> Event #55 trồng & tưới cây hái hoa.", "Mầm Cây Tình Nhân");
  EXTRA.push({
    id: 55, name: "Valentine 2009 - Cây tình nhân", minLv: 50,
    desc: "Thu thập Mầm Cây Tình Nhân -> trồng & tưới nước hái hoa nhận 2.000.000 EXP/lần (tối đa 54M EXP).",
    boxDrops: [[mam, 100]],
    drops: [[mam, 100]],
    testKit: [[mam, 5]],
    recipes: [
      { id: "e55_r1", ten: "Trồng & hái hoa Cây Tình Nhân (1 Mầm -> +2.000.000 EXP)", minLv: 50, can: [[mam, 1]], expNhan: 2000000, capKey: "e55_exp", capExp: 54000000, limitDay: 5 },
    ],
  });
}

// 56. Nhà giáo 2009 - Đố hoa đăng (JxCER #49 — teachers_2009_quiz)
{
  const den = nop("ace:ev:e56_hoadang", 56, "Hoa Đăng Tri Thức: mang tới Lễ Quan -> Event #56 giải đố nhận EXP.", "Hoa Đăng Tri Thức");
  EXTRA.push({
    id: 56, name: "Nhà giáo 2009 - Đố hoa đăng", minLv: 50,
    desc: "Thu thập Hoa Đăng Tri Thức -> giải đố hoa đăng nhận 500K EXP/đèn hoặc chuỗi 3 câu đúng nhận 3.000.000 EXP.",
    boxDrops: [[den, 100]],
    drops: [[den, 100]],
    testKit: [[den, 9]],
    recipes: [
      { id: "e56_r1", ten: "Giải 1 Hoa Đăng (+500.000 EXP)", minLv: 50, can: [[den, 1]], expNhan: 500000, limitDay: 10 },
      { id: "e56_r2", ten: "Giải chuỗi 3 Hoa Đăng liên tiếp (+3.000.000 EXP)", minLv: 50, can: [[den, 3]], expNhan: 3000000, limitDay: 3 },
    ],
  });
}

// 57. Giáng sinh 2009 - Trang trí cây thông (JxCER #43 — xmas_2009_tree)
{
  const tao = nop("ace:ev:e57_tao", 57, "Quả Táo Noel: mang tới Lễ Quan -> Event #57 trang trí cây thông.", "Quả Táo Noel");
  const chuong = nop("ace:ev:e57_chuong", 57, "Chuông Vàng Noel: mang tới Lễ Quan -> Event #57 trang trí cây thông.", "Chuông Vàng Noel");
  const sao = nop("ace:ev:e57_sao", 57, "Ngôi Sao Đỉnh Thông: mang tới Lễ Quan -> Event #57 trang trí cây thông.", "Ngôi Sao Đỉnh Thông");
  EXTRA.push({
    id: 57, name: "Giáng sinh 2009 - Trang trí cây thông", minLv: 50,
    desc: "Săn Quả Táo (50%), Chuông Vàng (35%), Ngôi Sao (15%) -> trang trí cây thông Noel nhận 10M / 15M / 20M EXP.",
    boxDrops: [[tao, 50], [chuong, 35], [sao, 15]],
    drops: [[tao, 50], [chuong, 35], [sao, 15]],
    testKit: [[tao, 6], [chuong, 4], [sao, 2]],
    recipes: [
      { id: "e57_r1", ten: "Trang trí cơ bản (2 Táo + 1 Chuông -> +10.000.000 EXP)", minLv: 50, can: [[tao, 2], [chuong, 1]], expNhan: 10000000, limitDay: 5 },
      { id: "e57_r2", ten: "Trang trí hoàn hảo (2 Táo + 2 Chuông + 1 Sao -> +20.000.000 EXP)", minLv: 50, can: [[tao, 2], [chuong, 2], [sao, 1]], expNhan: 20000000, limitDay: 3 },
    ],
  });
}

// 58. Tết 2010 - Cây mai ngày Tết (JxCER #42 — tet_plum_2010)
{
  const mai = nop("ace:ev:e58_mai", 58, "Cành Mai Vàng: mang tới Lễ Quan -> Event #58 chăm sóc cây mai nhận 10M–30M EXP.", "Cành Mai Vàng");
  EXTRA.push({
    id: 58, name: "Tết 2010 - Cây mai ngày Tết", minLv: 50,
    desc: "Thu thập Cành Mai Vàng -> chăm sóc cây mai qua 5 giai đoạn nhận 10M / 20M / 30M EXP.",
    boxDrops: [[mai, 100]],
    drops: [[mai, 100]],
    testKit: [[mai, 10]],
    recipes: [
      { id: "e58_r1", ten: "Chăm sóc Cây Mai bậc 1 (2 Cành Mai -> +10.000.000 EXP)", minLv: 50, can: [[mai, 2]], expNhan: 10000000, limitDay: 5 },
      { id: "e58_r2", ten: "Chăm sóc Cây Mai đại cát (5 Cành Mai -> +30.000.000 EXP)", minLv: 50, can: [[mai, 5]], expNhan: 30000000, limitDay: 2 },
    ],
  });
}

// 59. 30/4/2010 - Đơm mầm hạnh phúc (JxCER #45 — happiness_2010)
{
  const mam = nop("ace:ev:e59_thientue", 59, "Mầm Thiên Tuế: mang tới Lễ Quan -> Event #59 chăm sóc đạt 304 điểm hạnh phúc.", "Mầm Thiên Tuế");
  EXTRA.push({
    id: 59, name: "30/4/2010 - Đơm mầm hạnh phúc", minLv: 50,
    desc: "Săn Mầm Thiên Tuế -> chăm cây tích điểm hạnh phúc (mỗi mầm +38 điểm + 1M EXP), đạt 304 điểm nhận thưởng đại lễ +30M EXP.",
    boxDrops: [[mam, 100]],
    drops: [[mam, 100]],
    testKit: [[mam, 8]],
    recipes: [
      { id: "e59_r1", ten: "Chăm sóc Cây Thiên Tuế (1 Mầm -> +38 điểm · +1M EXP)", minLv: 50, can: [[mam, 1]], evDiemNhan: 38, expNhan: 1000000 },
      { id: "e59_m1", ten: "Nhận thưởng mốc 304 điểm Hạnh Phúc (+30.000.000 EXP)", minLv: 50, evDiemCan: 304, expNhan: 30000000, limitTotal: 1 },
    ],
  });
}

// 60. Đả Hổ 2010 - Hoa Sen Cận (JxCER #47 — beat_tiger_2010)
{
  const sen = setDung("ace:ev:e60_hoasen", { loai: "evDung", ev: 60, minLv: 50, summonBoss: 3, exp: 20000000, capKey: "e60_exp", capExp: 1400000000 }, "Hoa Sen Cận: triệu hồi Sát Huyết Lão Hổ & nhận 20.000.000 EXP (tối đa 70 lần = 1.4 tỷ EXP).", "Hoa Sen Cận");
  const dau = nop("ace:ev:e60_hohuyet", 60, "Hổ Phù Săn Hổ: mang 5 Hổ Phù tới Lễ Quan -> Event #60 đổi Hoa Sen Cận.", "Hổ Phù Săn Hổ");
  EXTRA.push({
    id: 60, name: "Đả Hổ 2010 - Hoa Sen Cận", minLv: 50,
    desc: "Săn Hổ Phù -> đổi Hoa Sen Cận (triệu hồi Sát Huyết Lão Hổ + 20.000.000 EXP, tối đa 2 lần/ngày, 70 lần/Event).",
    boxDrops: [[dau, 100]],
    drops: [[dau, 100]],
    testKit: [[dau, 10], [sen, 2]],
    recipes: [
      { id: "e60_r1", ten: "Đổi Hoa Sen Cận (5 Hổ Phù -> gọi Sát Huyết Lão Hổ + 20M EXP)", minLv: 50, can: [[dau, 5]], nhan: [[sen, 1]], limitDay: 2, limitTotal: 70 },
    ],
  });
}

// 61. Thần Toán Tử 2010 (JxCER #57 — shensuanzi_2010)
{
  const the = nop("ace:ev:e61_thantoan", 61, "Thẻ Thần Toán Tử: mang tới Lễ Quan -> Event #61 vượt vòng tính nhẩm nhận EXP.", "Thẻ Thần Toán Tử");
  EXTRA.push({
    id: 61, name: "Thần Toán Tử 2010", minLv: 50,
    desc: "Thu thập Thẻ Thần Toán Tử -> vượt 10 vòng tính nhẩm (vòng thường +2M EXP, vượt 5 vòng +6M EXP, toàn thắng 10 vòng +8M EXP).",
    boxDrops: [[the, 100]],
    drops: [[the, 100]],
    testKit: [[the, 10]],
    recipes: [
      { id: "e61_r1", ten: "Vượt vòng Thần Toán Tử (1 Thẻ -> +2.000.000 EXP)", minLv: 50, can: [[the, 1]], expNhan: 2000000, limitDay: 10 },
      { id: "e61_r2", ten: "Vượt mốc 5 vòng liên tiếp (3 Thẻ -> +6.000.000 EXP)", minLv: 50, can: [[the, 3]], expNhan: 6000000, limitDay: 3 },
      { id: "e61_r3", ten: "Toàn thắng 10 vòng Thần Toán Tử (5 Thẻ -> +8.000.000 EXP)", minLv: 50, can: [[the, 5]], expNhan: 8000000, limitDay: 1 },
    ],
  });
}

const allEvents = [...baseEvents, ...EXTRA];
fs.writeFileSync(EV_PATH, JSON.stringify({ version: "V25.6+JxCER", count: allEvents.length, events: allEvents }, null, 2), "utf8");
fs.writeFileSync(ACE_PATH, JSON.stringify(ace), "utf8");
console.log(`Merged ${baseEvents.length} Tiểu Âu + ${EXTRA.length} JxCER = ${allEvents.length} total events -> ${EV_PATH}`);
