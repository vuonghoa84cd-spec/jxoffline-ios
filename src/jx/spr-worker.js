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

const MATTE_NA = new Uint8Array(256), MATTE_KB = new Float32Array(256);
for (let m = 27; m < 256; m++) {
  const cov = (m - 26) / 229;
  MATTE_NA[m] = Math.round(255 * Math.pow(cov, 0.90));
  MATTE_KB[m] = 1 + 0.45 * (1 - cov);
}

let _sgM0 = new Float32Array(0), _sgTmp = new Float32Array(0), _sgB2 = new Float32Array(0), _sgB5 = new Float32Array(0);
function ensureSgBufs(sz) {
  if (_sgM0.length < sz) {
    _sgM0 = new Float32Array(sz);
    _sgTmp = new Float32Array(sz);
    _sgB2 = new Float32Array(sz);
    _sgB5 = new Float32Array(sz);
  }
}

function applyMatte(px, matteVal) {
  if (matteVal === 3) {
    for (let j = 0; j < px.length; j += 4) {
      const a = px[j + 3];
      if (!a) continue;
      const r = px[j], g = px[j + 1], b = px[j + 2];
      const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      if (mx < 14) { px[j] = px[j + 1] = px[j + 2] = px[j + 3] = 0; continue; }
      if (mx < 115) {
        const t = (mx - 14) / 101;
        px[j] = 225 + Math.round(t * 25);
        px[j + 1] = 242 + Math.round(t * 13);
        px[j + 2] = 255;
        px[j + 3] = Math.min(a, Math.round(t * 150));
      } else {
        px[j] = Math.min(255, Math.round(r * 1.15 + 22));
        px[j + 1] = Math.min(255, Math.round(g * 1.18 + 22));
        px[j + 2] = Math.min(255, Math.round(b * 1.32 + 34));
        px[j + 3] = a;
      }
    }
  } else if (matteVal === 5) {
    for (let j = 0; j < px.length; j += 4) {
      const a = px[j + 3];
      if (!a) continue;
      const r = px[j], g = px[j + 1], b = px[j + 2];
      const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      if (mx < 8) { px[j] = px[j + 1] = px[j + 2] = px[j + 3] = 0; continue; }
      px[j] = Math.min(255, Math.round(r * 1.45 + 52));
      px[j + 1] = Math.min(255, Math.round(g * 1.20 + 28));
      px[j + 2] = Math.min(255, Math.round(b * 1.48 + 68));
      px[j + 3] = Math.min(255, Math.round(a * 1.25));
    }
  } else if (matteVal === 4) {
    for (let j = 0; j < px.length; j += 4) {
      const a = px[j + 3];
      if (!a) continue;
      const r = px[j], g = px[j + 1], b = px[j + 2];
      const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      if (mx < 22) { px[j] = px[j + 1] = px[j + 2] = px[j + 3] = 0; continue; }
      const t = (mx - 22) / 233;
      const na = Math.min(a, Math.round(235 * Math.pow(t, 1.08)));
      const wMix = mx < 95 ? (1 - (mx - 22) / 73) * 0.65 : 0;
      const nr = (r * 1.12 + 28) * (1 - wMix) + 235 * wMix;
      const ng = (g * 1.12 + 28) * (1 - wMix) + 246 * wMix;
      const nb = (b * 1.08 + 25) * (1 - wMix) + 255 * wMix;
      px[j] = nr > 255 ? 255 : nr | 0;
      px[j + 1] = ng > 255 ? 255 : ng | 0;
      px[j + 2] = nb > 255 ? 255 : nb | 0;
      px[j + 3] = na;
    }
  } else if (matteVal === 1) {
    for (let j = 0; j < px.length; j += 4) {
      const a = px[j + 3];
      if (!a) continue;
      let nr = px[j], ng = px[j + 1], nb = px[j + 2];
      const mx = nr > ng ? (nr > nb ? nr : nb) : (ng > nb ? ng : nb);
      const ma = MATTE_NA[mx];
      if (!ma) { px[j] = px[j + 1] = px[j + 2] = px[j + 3] = 0; continue; }
      const kBoost = MATTE_KB[mx];
      nr *= kBoost; ng *= kBoost; nb *= kBoost;
      if (nr > nb + 20 && nr >= ng) { nr *= 1.05; ng = Math.min(nr, ng * 1.10 + 5); }
      px[j] = nr > 255 ? 255 : nr | 0;
      px[j + 1] = ng > 255 ? 255 : ng | 0;
      px[j + 2] = nb > 255 ? 255 : nb | 0;
      px[j + 3] = a < ma ? a : ma;
    }
  }
}

function decodeVcFrame(pal, raw, colors, matteVal) {
  const b = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
  const pBytes = pal instanceof Uint8Array ? pal : new Uint8Array(pal);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const w = v.getUint16(0, true), fh = v.getUint16(2, true);
  const ox = v.getInt16(4, true), oy = v.getInt16(6, true);
  const total = w * fh;
  const rgba = new Uint8ClampedArray(total * 4);
  const pal32 = IS_LE ? new Uint32Array(colors) : null;
  if (pal32) {
    for (let c = 0, s = 0; c < colors; c++, s += 3) pal32[c] = pBytes[s] | (pBytes[s + 1] << 8) | (pBytes[s + 2] << 16);
  }
  const u32 = pal32 ? new Uint32Array(rgba.buffer) : null;
  let p = 8, px = 0;
  const end = b.length;
  if (u32) {
    while (px < total) {
      if (p + 2 > end) throw new Error("vcFrame: RLE cụt");
      const n = b[p++], a = b[p++];
      if (a === 0) { px += n; continue; }
      if (p + n > end) throw new Error("vcFrame: RLE cụt");
      const aShift = a << 24;
      for (let k = 0; k < n; k++) {
        const c = b[p++];
        if (c >= colors) throw new Error("vcFrame: màu ngoài bảng");
        u32[px++] = pal32[c] | aShift;
      }
    }
  } else {
    while (px < total) {
      if (p + 2 > end) throw new Error("vcFrame: RLE cụt");
      const n = b[p++], a = b[p++];
      if (a === 0) { px += n; continue; }
      if (p + n > end) throw new Error("vcFrame: RLE cụt");
      for (let k = 0; k < n; k++) {
        const c = b[p++];
        if (c >= colors) throw new Error("vcFrame: màu ngoài bảng");
        const q = px++ * 4, s = c * 3;
        rgba[q] = pBytes[s]; rgba[q + 1] = pBytes[s + 1]; rgba[q + 2] = pBytes[s + 2]; rgba[q + 3] = a;
      }
    }
  }
  if (matteVal && total > 0) applyMatte(rgba, matteVal | 0);
  return { w, h: fh, ox, oy, rgba };
}

function blur1D(src, w, h, rad, horiz, dstArr) {
  const span = rad * 2 + 1;
  if (horiz) {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let dx = -rad; dx <= rad; dx++) {
        const x = dx < 0 ? 0 : dx >= w ? w - 1 : dx;
        sum += src[row + x];
      }
      for (let x = 0; x < w; x++) {
        dstArr[row + x] = sum / span;
        const xAdd = x + rad + 1, xSub = x - rad;
        sum += src[row + (xAdd >= w ? w - 1 : xAdd)] - src[row + (xSub < 0 ? 0 : xSub)];
      }
    }
  } else {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let dy = -rad; dy <= rad; dy++) {
        const y = dy < 0 ? 0 : dy >= h ? h - 1 : dy;
        sum += src[y * w + x];
      }
      for (let y = 0; y < h; y++) {
        dstArr[y * w + x] = sum / span;
        const yAdd = y + rad + 1, ySub = y - rad;
        sum += src[(yAdd >= h ? h - 1 : yAdd) * w + x] - src[(ySub < 0 ? 0 : ySub) * w + x];
      }
    }
  }
}

function buildSelfGlow(bitmap, rects, color) {
  const PAD = 6, MAX_W = 2048;
  let px = 0, py = 0, shelf = 0, W = 1;
  const paddedRects = rects.map((r) => {
    if (!r || !r.w || !r.h) return { x: 0, y: 0, w: 0, h: 0, ox: 0, oy: 0 };
    const pw = r.w + PAD * 2, ph = r.h + PAD * 2;
    if (px > 0 && px + pw > MAX_W) { py += shelf; px = 0; shelf = 0; }
    const pr = { x: px, y: py, w: pw, h: ph, ox: r.ox - PAD, oy: r.oy - PAD };
    px += pw; shelf = Math.max(shelf, ph); W = Math.max(W, px);
    return pr;
  });
  const H = Math.max(1, py + shelf);
  const srcW = bitmap.width, srcH = bitmap.height;
  const sc = new OffscreenCanvas(srcW, srcH);
  const sg = sc.getContext("2d", { willReadFrequently: true });
  sg.drawImage(bitmap, 0, 0);
  if (typeof bitmap.close === "function") try { bitmap.close(); } catch {}
  const srcData = sg.getImageData(0, 0, srcW, srcH).data;
  const dst = new OffscreenCanvas(W, H);
  const dg = dst.getContext("2d");
  const outImg = dg.createImageData(W, H), od = outImg.data;
  const col = color == null ? 0xeaf4ff : color;
  const cr = (col >> 16) & 255, cg = (col >> 8) & 255, cb = col & 255;

  for (let i = 0; i < rects.length; i++) {
    const r = rects[i], pr = paddedRects[i];
    if (!r || !r.w || !r.h) continue;
    const pw = pr.w, ph = pr.h, sz = pw * ph;
    ensureSgBufs(sz);
    const m0 = _sgM0, tmp = _sgTmp, b2 = _sgB2, b5 = _sgB5;
    m0.fill(0, 0, sz);
    for (let y = 0; y < r.h; y++) {
      const sRow = ((r.y + y) * srcW + r.x) * 4;
      const dRow = (y + PAD) * pw + PAD;
      for (let x = 0; x < r.w; x++) m0[dRow + x] = srcData[sRow + x * 4 + 3] / 255;
    }
    blur1D(m0, pw, ph, 2, true, tmp);
    blur1D(tmp, pw, ph, 2, false, b2);
    blur1D(m0, pw, ph, 5, true, tmp);
    blur1D(tmp, pw, ph, 5, false, b5);
    blur1D(b5, pw, ph, 5, true, tmp);
    blur1D(tmp, pw, ph, 5, false, b5);
    for (let y = 0; y < ph; y++) {
      const dRow = ((pr.y + y) * W + pr.x) * 4;
      const mRow = y * pw;
      for (let x = 0; x < pw; x++) {
        const idx = mRow + x;
        const outer = b5[idx], inner = b2[idx], orig = m0[idx];
        const glow = Math.min(1, outer * 1.15 + inner * 0.75);
        if (glow < 0.01) continue;
        const a = orig > 0.5 ? Math.min(1, glow * 0.20) : Math.min(1, glow * 0.88);
        const hot = Math.min(0.24, inner * 0.24);
        const o = dRow + x * 4;
        od[o] = Math.min(255, Math.round(cr * (1 - hot) + 255 * hot));
        od[o + 1] = Math.min(255, Math.round(cg * (1 - hot) + 255 * hot));
        od[o + 2] = Math.min(255, Math.round(cb * (1 - hot) + 255 * hot));
        od[o + 3] = Math.round(a * 255);
      }
    }
  }
  dg.putImageData(outImg, 0, 0);
  const outBitmap = dst.transferToImageBitmap();
  return { bitmap: outBitmap, rects: paddedRects };
}

let _vcCv = null, _vcCtx = null, _atCv = null, _atCtx = null;

self.onmessage = (e) => {
  const { id, cmd, ab, per, pal, raw, colors, matteVal, bitmap, rects, color } = e.data;
  try {
    if (cmd === "vcFrame") {
      const f = decodeVcFrame(pal, raw, colors, matteVal);
      if (f.w && f.h && typeof OffscreenCanvas !== "undefined") {
        if (!_vcCv) { _vcCv = new OffscreenCanvas(1, 1); _vcCtx = _vcCv.getContext("2d"); }
        if (_vcCtx && typeof _vcCv.transferToImageBitmap === "function") {
          _vcCv.width = f.w; _vcCv.height = f.h;
          _vcCtx.putImageData(new ImageData(f.rgba, f.w, f.h), 0, 0);
          const bmp = _vcCv.transferToImageBitmap();
          _vcCv.width = 1; _vcCv.height = 1;
          self.postMessage({ id, ok: 1, bitmap: bmp, w: f.w, h: f.h, ox: f.ox, oy: f.oy }, [bmp]);
          return;
        }
      }
      self.postMessage({ id, ok: 1, rgba: f.rgba.buffer, w: f.w, h: f.h, ox: f.ox, oy: f.oy }, [f.rgba.buffer]);
      return;
    }
    if (cmd === "selfGlow") {
      if (typeof OffscreenCanvas === "undefined" || !OffscreenCanvas.prototype.transferToImageBitmap) {
        if (bitmap && typeof bitmap.close === "function") try { bitmap.close(); } catch {}
        self.postMessage({ id, ok: 0, err: "no OffscreenCanvas" });
        return;
      }
      const res = buildSelfGlow(bitmap, rects, color);
      self.postMessage({ id, ok: 1, bitmap: res.bitmap, rects: res.rects }, [res.bitmap]);
      return;
    }
    const spr = decodeSpr(ab);
    const p = per || Math.floor(spr.h.frames / spr.h.dirs) || 1;
    let x = 0, y = 0, shelf = 0, W = 1;
    const rectsOut = spr.frames.map((f, i) => {
      if (x > 0 && (x + f.w > ATLAS_W || i % p === 0)) { y += shelf; x = 0; shelf = 0; }
      const r = { x, y, w: f.w, h: f.h, ox: f.ox, oy: f.oy };
      x += f.w; shelf = Math.max(shelf, f.h); W = Math.max(W, x);
      return r;
    });
    const H = Math.max(1, y + shelf);
    if (typeof OffscreenCanvas !== "undefined") {
      if (!_atCv) { _atCv = new OffscreenCanvas(1, 1); _atCtx = _atCv.getContext("2d"); }
      if (_atCtx && typeof _atCv.transferToImageBitmap === "function") {
        _atCv.width = W; _atCv.height = H;
        for (let i = 0; i < spr.frames.length; i++) {
          const f = spr.frames[i];
          if (f.w && f.h) _atCtx.putImageData(new ImageData(f.rgba, f.w, f.h), rectsOut[i].x, rectsOut[i].y);
        }
        const outBmp = _atCv.transferToImageBitmap();
        _atCv.width = 1; _atCv.height = 1;
        self.postMessage({ id, ok: 1, bitmap: outBmp, rects: rectsOut }, [outBmp]);
        return;
      }
    }
    const xfer = spr.frames.map((f) => f.rgba.buffer);
    self.postMessage({ id, ok: 1, spr, rects: rectsOut, per: p }, xfer);
  } catch (err) {
    if (bitmap && typeof bitmap.close === "function") try { bitmap.close(); } catch {}
    self.postMessage({ id, ok: 0, err: String((err && err.message) || err) });
  }
};
