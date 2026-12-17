// Trích xuất trực tiếp 5 sprite UI Thợ Rèn gốc PC từ CLIEN_ACEV5/spr/ui3/tho_ren/*.spr -> assets/ui/win/thoren/*.png
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const OUT_DIR = "D:/PROJECT/JXOFFLINE/assets/ui/win/thoren";
const FILES = [
  ["frame_all.png", "D:/PROJECT/ACE_WEB/CLIEN_ACEV5/spr/ui3/tho_ren/frame_all.spr"],
  ["frame_luyen_huyen_tinh.png", "D:/PROJECT/ACE_WEB/CLIEN_ACEV5/spr/ui3/tho_ren/frame_luyen_huyen_tinh.spr"],
  ["frame_lay_thuoc_tinh.png", "D:/PROJECT/ACE_WEB/CLIEN_ACEV5/spr/ui3/tho_ren/frame_lay_thuoc_tinh.spr"],
  ["frame_hop_thanh_do_pho.png", "D:/PROJECT/ACE_WEB/CLIEN_ACEV5/spr/ui3/tho_ren/frame_hop_thanh_do_pho.spr"],
  ["close_btn.png", "D:/PROJECT/ACE_WEB/CLIEN_ACEV5/spr/ui3/button/free_close_radius.spr"],
];

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function encodePng(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 6 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function decodeSprFrame0(buf) {
  if (buf.toString("ascii", 0, 4) !== "SPR\0") throw new Error("Not SPR");
  const wAll = buf.readUInt16LE(4), hAll = buf.readUInt16LE(6);
  const frames = buf.readUInt16LE(12), colors = buf.readUInt16LE(14);
  const pal = 32, tab = 32 + colors * 3, data0 = tab + frames * 8;
  const off = data0 + buf.readUInt32LE(tab), len = buf.readUInt32LE(tab + 4), end = off + len;
  const w = buf.readUInt16LE(off), h = buf.readUInt16LE(off + 2);
  const rgba = new Uint8Array(w * h * 4);
  let p = off + 8, px = 0, total = w * h;
  while (px < total && p < end) {
    const n = buf[p++], a = buf[p++];
    if (a === 0) { px += n; continue; }
    for (let k = 0; k < n && px < total; k++) {
      const c = buf[p++];
      const q = px++ * 4, s = pal + c * 3;
      rgba[q] = buf[s]; rgba[q + 1] = buf[s + 1]; rgba[q + 2] = buf[s + 2]; rgba[q + 3] = a;
    }
  }
  return { w, h, wAll, hAll, frames, rgba };
}

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const [name, src] of FILES) {
  const buf = fs.readFileSync(src);
  const f = decodeSprFrame0(buf);
  const outPath = path.join(OUT_DIR, name);
  fs.writeFileSync(outPath, encodePng(f.w, f.h, f.rgba));
  console.log(`${name}: ${f.w}x${f.h} (spr ${f.wAll}x${f.hAll}, ${f.frames} frames)`);
}
