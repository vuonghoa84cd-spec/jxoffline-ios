// Web Worker giải mã binary .spr của JX1 & dựng shelf-atlas ImageBitmap trên luồng nền (zero-copy Transferable).
// Không chặn main thread khi đổi bản đồ đông NPC (Hội Quán 49 NPC), Boss HK hoặc nạp trang bị HKMP/Bạch Kim mới.
const ATLAS_W = 2048;
const IS_LE = new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 4;

function decodeSpr(ab) {
  const b = new Uint8Array(ab), v = new DataView(ab);
  if (b.length < 32 || b[0] !== 83 || b[1] !== 80 || b[2] !== 82 || b[3] !== 0) throw new Error("không phải SPR");
  const h = {
    w: v.getUint16(4, true), h: v.getUint16(6, true),
    cx: v.getInt16(8, true), cy: v.getInt16(10, true),
    frames: v.getUint16(12, true), colors: v.getUint16(14, true),
    dirs: v.getUint16(16, true), interval: v.getUint16(18, true),
  };
  const pal = 32, tab = 32 + h.colors * 3, data0 = tab + h.frames * 8;
  const pal32 = IS_LE ? new Uint32Array(h.colors) : null;
  if (pal32) {
    for (let c = 0, s = pal; c < h.colors; c++, s += 3) pal32[c] = b[s] | (b[s + 1] << 8) | (b[s + 2] << 16);
  }
  const frames = new Array(h.frames);
  const colors = h.colors;
  for (let i = 0; i < h.frames; i++) {
    const off = data0 + v.getUint32(tab + i * 8, true), len = v.getUint32(tab + i * 8 + 4, true), end = off + len;
    if (end > b.length) throw new Error(`SPR cụt (khung ${i})`);
    const w = v.getUint16(off, true), fh = v.getUint16(off + 2, true), ox = v.getInt16(off + 4, true), oy = v.getInt16(off + 6, true);
    const total = w * fh;
    const rgba = new Uint8ClampedArray(total * 4);
    const u32 = pal32 ? new Uint32Array(rgba.buffer) : null;
    let p = off + 8, px = 0;
    if (u32) {
      while (px < total) {
        if (p + 2 > end) throw new Error(`khung ${i}: RLE cụt`);
        const n = b[p++], a = b[p++];
        if (a === 0) { px += n; continue; }
        if (p + n > end) throw new Error(`khung ${i}: RLE cụt`);
        const aShift = a << 24;
        for (let k = 0; k < n; k++) {
          const c = b[p++];
          if (c >= colors) throw new Error(`khung ${i}: màu ngoài bảng`);
          u32[px++] = pal32[c] | aShift;
        }
      }
    } else {
      while (px < total) {
        if (p + 2 > end) throw new Error(`khung ${i}: RLE cụt`);
        const n = b[p++], a = b[p++];
        if (a === 0) { px += n; continue; }
        if (p + n > end) throw new Error(`khung ${i}: RLE cụt`);
        for (let k = 0; k < n; k++) {
          const c = b[p++];
          if (c >= colors) throw new Error(`khung ${i}: màu ngoài bảng`);
          const q = px++ * 4, s = pal + c * 3;
          rgba[q] = b[s]; rgba[q + 1] = b[s + 1]; rgba[q + 2] = b[s + 2]; rgba[q + 3] = a;
        }
      }
    }
    if (px !== total || p !== end) throw new Error(`khung ${i}: RLE lệch`);
    frames[i] = { w, h: fh, ox, oy, rgba };
  }
  return { h, frames };
}

self.onmessage = (e) => {
  const { id, ab, per } = e.data;
  try {
    const spr = decodeSpr(ab);
    const p = per || Math.floor(spr.h.frames / spr.h.dirs) || 1;
    let x = 0, y = 0, shelf = 0, W = 1;
    const rects = spr.frames.map((f, i) => {
      if (x > 0 && (x + f.w > ATLAS_W || i % p === 0)) { y += shelf; x = 0; shelf = 0; }
      const r = { x, y, w: f.w, h: f.h, ox: f.ox, oy: f.oy };
      x += f.w; shelf = Math.max(shelf, f.h); W = Math.max(W, x);
      return r;
    });
    const H = Math.max(1, y + shelf);
    if (typeof OffscreenCanvas !== "undefined") {
      const cv = new OffscreenCanvas(W, H);
      const g = cv.getContext("2d");
      if (g && typeof cv.transferToImageBitmap === "function") {
        for (let i = 0; i < spr.frames.length; i++) {
          const f = spr.frames[i];
          if (f.w && f.h) g.putImageData(new ImageData(f.rgba, f.w, f.h), rects[i].x, rects[i].y);
        }
        const bitmap = cv.transferToImageBitmap();
        self.postMessage({ id, ok: 1, bitmap, rects }, [bitmap]);
        return;
      }
    }
    // Dự phòng cho trình duyệt không có OffscreenCanvas 2D trong Worker: trả raw RGBA zero-copy
    const xfer = spr.frames.map((f) => f.rgba.buffer);
    self.postMessage({ id, ok: 1, spr, rects, per: p }, xfer);
  } catch (err) {
    self.postMessage({ id, ok: 0, err: String((err && err.message) || err) });
  }
};
