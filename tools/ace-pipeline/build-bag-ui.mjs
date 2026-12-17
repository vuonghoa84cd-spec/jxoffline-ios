// Dựng ảnh nền PNG chuẩn JX1 cho F4 (20×10 = 606×474) và Túi hành trang mở rộng (7×10 = 242×417)
// bằng cách giữ nguyên viền trái/phải, tiêu đề, khung đáy của ảnh gốc và lặp đúng từng ô lưới 28×28px.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const IMG_DIR = "D:/PROJECT/JXOFFLINE/assets/ui/win/img";
const WIN_JSON = "D:/PROJECT/JXOFFLINE/assets/ui/win/win.json";

// ---- Pure-Node 8-bit RGBA PNG decoder / encoder ----
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function decodePng(filePath) {
  const buf = fs.readFileSync(filePath);
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  const idats = [];
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    if (type === "IDAT") idats.push(buf.subarray(off + 8, off + 8 + len));
    off += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idats));
  const stride = w * 4;
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const srcRow = y * (stride + 1) + 1;
    const dstRow = y * stride;
    for (let x = 0; x < stride; x++) {
      const v = raw[srcRow + x];
      const a = x >= 4 ? rgba[dstRow + x - 4] : 0;
      const b = y > 0 ? rgba[dstRow - stride + x] : 0;
      const c = x >= 4 && y > 0 ? rgba[dstRow - stride + x - 4] : 0;
      let out = v;
      if (f === 1) out = (v + a) & 0xff;
      else if (f === 2) out = (v + b) & 0xff;
      else if (f === 3) out = (v + ((a + b) >> 1)) & 0xff;
      else if (f === 4) out = (v + paeth(a, b, c)) & 0xff;
      rgba[dstRow + x] = out;
    }
  }
  return { w, h, rgba };
}

function encodePng(w, h, rgba) {
  const stride = w * 4;
  const raw = Buffer.alloc(h * (stride + 1));
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const chunk = (type, data) => {
    const t = Buffer.from(type, "ascii");
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function blit(dst, src, sx, sy, sw, sh, dx, dy) {
  for (let y = 0; y < sh; y++) {
    const sy0 = sy + y, dy0 = dy + y;
    if (sy0 < 0 || sy0 >= src.h || dy0 < 0 || dy0 >= dst.h) continue;
    for (let x = 0; x < sw; x++) {
      const sx0 = sx + x, dx0 = dx + x;
      if (sx0 < 0 || sx0 >= src.w || dx0 < 0 || dx0 >= dst.w) continue;
      const si = (sy0 * src.w + sx0) * 4;
      const di = (dy0 * dst.w + dx0) * 4;
      dst.rgba[di] = src.rgba[si];
      dst.rgba[di + 1] = src.rgba[si + 1];
      dst.rgba[di + 2] = src.rgba[si + 2];
      dst.rgba[di + 3] = src.rgba[si + 3];
    }
  }
}

function buildExpandedBag(srcName, dstName, cols, gridY, gridH, cleanBottom = false) {
  const src = decodePng(path.join(IMG_DIR, srcName));
  const LEFT = 24;
  const RIGHT = src.w - (LEFT + 6 * 28); // 214 - 192 = 22
  const newW = LEFT + cols * 28 + RIGHT;
  const dst = { w: newW, h: src.h, rgba: Buffer.alloc(newW * src.h * 4) };
  const centerShift = Math.round((newW - src.w) / 2);

  // 1. Vùng tiêu đề trên (y = 0..gridY-1)
  // Lặp dải gấm sạch (x = 34..46, nằm gọn giữa hoa văn tròn và chữ "H")
  for (let x = 34; x < newW - 34; x += 12) {
    const cw = Math.min(12, newW - 34 - x);
    blit(dst, src, 34, 0, cw, gridY, x, 0);
  }
  blit(dst, src, 0, 0, 34, gridY, 0, 0);
  blit(dst, src, src.w - 34, 0, 34, gridY, newW - 34, 0);
  // Dán cụm chữ tiêu đề gốc (x = 48..166) vào đúng chính giữa
  blit(dst, src, 48, 0, 118, gridY, 48 + centerShift, 0);

  // 2. Vùng lưới ô đồ (y = gridY..gridY+gridH-1)
  blit(dst, src, 0, gridY, LEFT, gridH, 0, gridY);
  for (let c = 0; c < cols; c++) {
    const srcCol = c % 6;
    blit(dst, src, LEFT + srcCol * 28, gridY, 28, gridH, LEFT + c * 28, gridY);
  }
  blit(dst, src, src.w - RIGHT, gridY, RIGHT, gridH, newW - RIGHT, gridY);

  // 3. Vùng đáy dưới lưới (y = gridY+gridH..h-1)
  const botY = gridY + gridH;
  const botH = src.h - botY;
  const stripY = Math.max(botY, src.h - 60);
  const plainH = stripY - botY;
  if (plainH > 0) {
    // Nền xám phẳng giữa 2 viền ngoài 6px (không dính ô nút đen ở mép)
    for (let y = 0; y < plainH; y++) {
      const sy = botY + (y % 20);
      for (let x = 6; x < newW - 6; x += 14) {
        const cw = Math.min(14, newW - 6 - x);
        blit(dst, src, 6, sy, cw, 1, x, botY + y);
      }
    }
    blit(dst, src, 0, botY, 6, plainH, 0, botY);
    blit(dst, src, src.w - 6, botY, 6, plainH, newW - 6, botY);
  }
  // Dải gấm + hoa văn viền đáy liền mạch từ 22px đến newW-22px (không hở trắng)
  for (let x = 22; x < newW - 22; x += 12) {
    const cw = Math.min(12, newW - 22 - x);
    blit(dst, src, 36, stripY, cw, src.h - stripY, x, stripY);
  }
  blit(dst, src, 0, stripY, 22, src.h - stripY, 0, stripY);
  blit(dst, src, src.w - 22, stripY, 22, src.h - stripY, newW - 22, stripY);
  // Dán cụm đáy gốc (tiền / tiền đồng / cụm nút) vào giữa — bỏ qua khi cleanBottom = true để không lộ 3 ô đen & hoa văn nút cũ
  if (!cleanBottom) blit(dst, src, 6, botY, src.w - 12, botH, 6 + centerShift, botY);

  fs.writeFileSync(path.join(IMG_DIR, dstName), encodePng(dst.w, dst.h, dst.rgba));
  console.log(`Built ${dstName}: ${dst.w}x${dst.h} (cols=${cols}, centerShift=+${centerShift})`);
  return { w: dst.w, h: dst.h, centerShift };
}

// 1. F4 (items): 20x10 = 606x474 (cleanBottom = true: bỏ hoàn toàn 3 ô đen bày bán & khung nút cũ ở đáy)
const f4 = buildExpandedBag("daojumianban_e0caefad.png", "daojumianban_20x10.png", 20, 72, 280, true);
// 2. Túi hành trang mở rộng (tumau): 7x10 = 242x417
const tm = buildExpandedBag("x_0fe7525b.png", "tumau_7x10.png", 7, 72, 280);

// Cập nhật win.json trỏ sang 2 ảnh mới + căn giữa cụm đáy theo centerShift
const win = JSON.parse(fs.readFileSync(WIN_JSON, "utf8"));

// Items (F4)
const it = win.windows.items.sec;
it.Main.w = f4.w;
it.Main.h = f4.h;
it.Main.x = 398;
it.Main.startPos = [398, 20];
it.Main.img = { file: "img/daojumianban_20x10.png", w: f4.w, h: f4.h, n: 1 };
it.ItemBox = { ...it.ItemBox, x: 24, y: 72, w: 20 * 28, h: 10 * 28, hUnits: 20, vUnits: 10 };
// Tọa độ gốc các nút/nhãn đáy (ở bản 214px) + centerShift (196px)
const ORIG_ITEMS_X = {
  CloseBtn: 142, GetMoneyBtn: 7, Money: 53, MoneyIcon: 25,
  GoldCoin: 53, Energy: 53, EnergyIcon: 25, OpenStatus: 70,
  MakeAdvBtn: 6, MarkPriceBtn: 75, MakeStallBtn: 144,
};
for (const [k, ox] of Object.entries(ORIG_ITEMS_X)) {
  if (it[k]) it[k].x = ox + f4.centerShift;
}

// Tumau (Túi hành trang mở rộng 7x10)
const tms = win.windows.tumau.sec;
tms.Main.w = tm.w;
tms.Main.img = { file: "img/tumau_7x10.png", w: tm.w, h: tm.h, n: 1 };
tms.ItemBox = { ...tms.ItemBox, x: 24, y: 72, w: 7 * 28, h: 10 * 28, hUnits: 7, vUnits: 10 };
if (tms.CloseBtn) tms.CloseBtn.x = 70 + tm.centerShift;
if (tms.TextBtn) tms.TextBtn.x = 53 + tm.centerShift;

fs.writeFileSync(WIN_JSON, JSON.stringify(win, null, 2), "utf8");
console.log("Updated win.json with native expanded bag PNGs.");
