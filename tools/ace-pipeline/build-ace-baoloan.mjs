// Pipeline nạp dữ liệu Hành Hiệp Giang Hồ & Boss Bạo Loạn (15 động 1031..1045, 75 quái, 41 boss 10 phái, lệnh bài & kho chung)
// Sau khi chạy lại: node build-ace-hh-dong.mjs (gắn 15 động vào bản đồ thật + quái / đường tuần theo tài liệu — file này ghi đè map.json zones 1031..1045)
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "../..");
const SRC_DATA = "C:/Users/empty/Downloads/Hành Hiệp và Bạo Loạn (Copy)/data.js";
const OUT_BL = path.join(ROOT, "assets/data/bao-loan.json");
const MAP_PATH = path.join(ROOT, "assets/web/map/map.json");
const ACE_PATH = path.join(ROOT, "assets/data/ace-items.json");

const code = fs.readFileSync(SRC_DATA, "utf8");
const ctx = {};
vm.runInNewContext(code + "; globalThis.__D = D;", ctx);
const D = ctx.__D;

const MOC = [
  { moc: 100, capQuai: 105, mau: 50000, exp: 2000000 },
  { moc: 120, capQuai: 119, mau: 100000, exp: 4000000 },
  { moc: 140, capQuai: 119, mau: 200000, exp: 6000000 },
  { moc: 160, capQuai: 119, mau: 300000, exp: 8000000 },
  { moc: 180, capQuai: 119, mau: 400000, exp: 10000000 },
];
const PHAI = ["Thiếu Lâm", "Thiên Vương", "Đường Môn", "Ngũ Độc", "Nga My", "Thúy Yên", "Cái Bang", "Thiên Nhẫn", "Võ Đang", "Côn Lôn"];

const maps = D.map.map((m) => ({
  id: m.id,
  moc: m.moc,
  ten: m.ten,
  tdc: m.tdc,
  dai: m.dai || 0,
  loai: m.loai.map(([id, ten], idx) => ({ id, ten, he: idx })),
  cum: m.cum.map(([he, x, y, gx, gy]) => ({ he, x, y, gx, gy })),
  duong: m.duong,
}));

const bosses = D.boss.map(([id, ten]) => {
  if (id === 2304) return { id, ten, tang: 3, phaiIdx: -1, phai: "Tự do", he: -1 };
  if (id >= 2294) {
    const p = id - 2294;
    return { id, ten, tang: 2, phaiIdx: p, phai: PHAI[p], he: p >> 1 };
  }
  const p = Math.floor((id - 2264) / 3);
  return { id, ten, tang: 1, phaiIdx: p, phai: PHAI[p], he: p >> 1 };
});

// Kho chung 15 món (cơ hội bằng nhau 1/15 — chuẩn bảng Kho chung)
const KHO_CHUNG = [
  "ace:ms:4909", // Hành Hiệp Lộ Bao
  "ace:ms:3",    // Đại Lực Hoàn
  "ace:ms:6",    // Phi Tốc Hoàn
  "ace:ms:124",  // Phúc Duyên Lộ (Đại)
  "ace:ms:2424", // Đại Thành Bí Kíp 90
  "ace:qk:417",  // Tiền Đồng
  "ace:qk:2052", // Linh Hồn Chiến Mã
  "ace:qk:2045", // Kim Loại Hiếm
  "ace:qk:2054", // Tuyệt Đỉnh Tri Thức
  "ace:qk:2056", // Ấn Kinh Thư
  "ace:qk:2057", // Trang Sức Kinh Thư
  "ace:qk:2058", // Mảnh Vải Gấm
  "ace:ms:71",   // Tiên Thảo Lộ
  "ace:ms:72",   // Thiên Sơn Bảo Lộ
  "ace:ms:73",   // Bách Quả Lộ
];

const blOut = {
  version: "53b81753",
  built: new Date().toISOString(),
  soQuai: 1000,
  banKinh: 30,
  moc: MOC,
  maps,
  bosses,
  khoChung: KHO_CHUNG,
};
fs.writeFileSync(OUT_BL, JSON.stringify(blOut, null, 2), "utf8");
console.log(`Wrote ${OUT_BL}: ${maps.length} maps, ${bosses.length} bosses`);

// 2. Đăng ký 15 hang động 1031..1045 vào assets/web/map/map.json (mượn địa hình động có sẵn để vẽ mượt không thiếu tài nguyên)
const mapData = JSON.parse(fs.readFileSync(MAP_PATH, "utf8"));
const zones = Array.isArray(mapData) ? mapData : mapData.zones;
const templates = [
  zones.find((z) => z.id === 93),
  zones.find((z) => z.id === 75),
  zones.find((z) => z.id === 201),
  zones.find((z) => z.id === 205),
  zones.find((z) => z.id === 340),
  zones.find((z) => z.id === 1020),
  zones.find((z) => z.id === 1021),
  zones.find((z) => z.id === 1022),
  zones.find((z) => z.id === 1023),
  zones.find((z) => z.id === 1024),
].filter(Boolean);

for (let i = 0; i < maps.length; i++) {
  const m = maps[i];
  const mc = MOC.find((x) => x.moc === m.moc) || MOC[0];
  const tpl = templates[i % templates.length];
  const zObj = {
    id: m.id,
    n: m.ten,
    map: tpl.map,
    jmo: tpl.jmo,
    lo: mc.capQuai,
    hi: mc.capQuai,
    capVao: m.moc,
    kind: "chính",
    hanhHiep: 1,
    m: tpl.m ? tpl.m.slice() : [600],
    boss: tpl.boss || 600,
    vao: tpl.vao ? tpl.vao.slice() : [2376, 768],
    hoiSinh: tpl.hoiSinh ? tpl.hoiSinh.slice() : [2376, 768],
  };
  const idx = zones.findIndex((z) => z.id === m.id);
  if (idx >= 0) zones[idx] = zObj;
  else zones.push(zObj);
}
fs.writeFileSync(MAP_PATH, JSON.stringify(mapData), "utf8");
console.log(`Updated ${MAP_PATH}: total ${zones.length} zones (added/updated 1031..1045)`);

// 3. Bổ sung vật phẩm Bạo Loạn & Kho chung vào assets/data/ace-items.json
const ace = JSON.parse(fs.readFileSync(ACE_PATH, "utf8"));
const items = ace.items;
const ensure = (k, n, intro, ic, dung) => {
  if (!items[k]) {
    items[k] = { k, n, g: 6, d: 1, p: 0, gr: "vp", ktc: 1, stack: 9999, ic, c: [1, 1], intro, ace: 1 };
  }
  if (ic && !/^item\/script\/item_/.test(ic)) items[k].ic = ic; // icon cắt từ tấm vatpham.webp của tài liệu (mel/baoloan/*)
  if (dung) items[k].dung = dung;
  items[k].ktc = 1;
  if (!items[k].stack || items[k].stack < 99) items[k].stack = 9999;
  if (intro) {
    items[k].intro = intro;
    ace.base = ace.base || {};
    ace.base[k] = { ...(ace.base[k] || {}), intro };
  }
};

ensure("ace:ms:5621", "Bạo Loạn Lệnh", "Thu được khi hạ Đội Trưởng Bạo Loạn. Nộp 10 Bạo Loạn Lệnh cho Thiên Cơ Lão Nhân để triệu hồi 5 Trưởng Lão Bạo Loạn.", "mel/baoloan/baoloanlenh.png", { loai: "aceHuongDan", tin: "Bạo Loạn Lệnh: nộp 10 lệnh cho Thiên Cơ Lão Nhân (Hội Quán Võ Lâm) để triệu hồi 5 Trưởng Lão Bạo Loạn." });
ensure("ace:ms:5622", "Huyết Lệnh", "Thu được khi hạ Trưởng Lão Bạo Loạn. Nộp 70 Huyết Lệnh cho Thiên Cơ Lão Nhân để triệu hồi Huyết Ma Thiên Tôn.", "mel/baoloan/huyetlenh.png", { loai: "aceHuongDan", tin: "Huyết Lệnh: nộp 70 lệnh cho Thiên Cơ Lão Nhân (Hội Quán Võ Lâm) để triệu hồi Huyết Ma Thiên Tôn." });
ensure("ace:ms:5001", "Văn Cương cấp 2", "Văn Cương cấp 2 hiếm rơi từ Boss Bạo Loạn (ngẫu nhiên 1 trong 55 loại).", "mel/baoloan/vancuong2.png", { loai: "aceHuongDan", tin: "Văn Cương cấp 2: bảo vật quý rơi từ Boss Bạo Loạn (dùng nâng cấp/khảm trang bị)." });
ensure("ace:ms:2424", "Đại Thành Bí Kíp 90", "Sách quý tăng cấp kỹ năng 90.", "item/script/item_book.png", items["ace:ms:2424"]?.dung || { loai: "kinhNghiem", kn: 5000000 });
ensure("ace:ms:5562", "Linh Hồn Chiến Mã", "Nguyên liệu nâng cấp chiến mã (Kho chung Boss Bạo Loạn).", "item/script/item_giftbox.png", { loai: "aceHuongDan", tin: "Linh Hồn Chiến Mã: vật phẩm Kho chung Boss Bạo Loạn, dùng nâng cấp Ngựa tại Hội Quán Võ Lâm." });
ensure("ace:ms:5553", "Ấn Kinh Thư", "Nguyên liệu nâng cấp Ấn (Kho chung Boss Bạo Loạn).", "item/script/item_book.png", { loai: "aceHuongDan", tin: "Ấn Kinh Thư: vật phẩm Kho chung Boss Bạo Loạn, dùng nâng cấp Ấn tại Hội Quán Võ Lâm." });
ensure("ace:ms:5554", "Trang Sức Kinh Thư", "Nguyên liệu nâng cấp Trang Sức (Kho chung Boss Bạo Loạn).", "item/script/item_book.png", { loai: "aceHuongDan", tin: "Trang Sức Kinh Thư: vật phẩm Kho chung Boss Bạo Loạn, dùng nâng cấp Trang Sức tại Hội Quán Võ Lâm." });
ensure("ace:ms:5555", "Mảnh Vải Gấm", "Nguyên liệu nâng cấp Phi Phong (Kho chung Boss Bạo Loạn).", "item/script/item_giftbox.png", { loai: "aceHuongDan", tin: "Mảnh Vải Gấm: vật phẩm Kho chung Boss Bạo Loạn, dùng nâng cấp Phi Phong tại Hội Quán Võ Lâm." });

// món kho chung cũ (ms:5562/5553/5554/5555 — bản tạm) dùng icon của món thật ACE (qk:2052/2056/2057/2058); kho chung nay rơi món thật
for (const [a, b] of [["5562", "2052"], ["5553", "2056"], ["5554", "2057"], ["5555", "2058"]]) if (items["ace:ms:" + a] && items["ace:qk:" + b]) items["ace:ms:" + a].ic = items["ace:qk:" + b].ic;
fs.writeFileSync(ACE_PATH, JSON.stringify(ace), "utf8");
console.log("Updated ace-items.json with Bạo Loạn tokens & Kho chung items");
