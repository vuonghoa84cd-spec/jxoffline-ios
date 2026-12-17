// Port toàn bộ 14 map Tu Luyện Cốc (1011..1024 — cấp 10..180) & Huyền Cơ Các (1025) 1:1 từ CLIEN_ACEV5 + Jxser_ACEV5:
// - shiliantang (updatejx03.pak): render 1 lần ra full/shiliantang/, dùng chung cho cả 14 tầng Tu Luyện Cốc (1011..1024)
// - feilonggu (CLIEN_ACEV5 + Jxser_ACEV5.tgz): render ra full/1025/ cho Huyền Cơ Các (1025)
// - Quái từng tầng từ settings/global/mel/tuluyencap{10..180}.txt & huyencocac.txt + bổ sung monsters.json (1521..1524, 1605)
// Chạy: d:\PROJECT\JXOFFLINE\node\node.exe d:\PROJECT\JXOFFLINE\tools\ace-pipeline\build-ace-tuluyen.mjs

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import cp from "node:child_process";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const VL_ROOT = "d:/PROJECT/JXOFFLINE";
const CLIENT_ROOT = "d:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const TGZ = "d:/PROJECT/ACE_WEB/Jxser_ACEV5.tgz";
const SCALE = 0.75;
const COS30 = 0.8660254037844386;
const TILE = 768;
const CW = 24, CH = 12;

// --- 1. PAK reader (signed-byte hash hỗ trợ cả đường dẫn GBK) ---
function gFileName2IdBytes(buf) {
  let id = 0;
  for (let i = 0; i < buf.length; i++) {
    const c = buf[i] > 127 ? buf[i] - 256 : buf[i];
    id = (id + (i + 1) * c) % 0x8000000b;
    if (id < 0) id += 0x8000000b;
    id = Math.imul(id, 0xffffffef) >>> 0;
  }
  return (id ^ 0x12345678) >>> 0;
}
function gFileName2Id(p) {
  const buf = Buffer.from(p, "latin1");
  for (let i = 0; i < buf.length; i++) if (buf[i] >= 0x41 && buf[i] <= 0x5a) buf[i] += 32;
  return gFileName2IdBytes(buf);
}
function uclDecompress(src, dstLen, is2D = false) {
  const dst = Buffer.alloc(dstLen);
  let ilen = 0, olen = 0, bb = 0, bc = 0, lastMOff = 1, guard = 0, maxGuard = dstLen * 8 + 1024;
  const getBit = () => {
    if (bc === 0) { if (ilen >= src.length) return -1; bb = src[ilen++]; bc = 8; }
    bc--; return (bb >>> bc) & 1;
  };
  while (ilen < src.length && olen < dstLen && ++guard < maxGuard) {
    let bit;
    while ((bit = getBit()) === 1) {
      if (ilen >= src.length || olen >= dstLen) return dst;
      dst[olen++] = src[ilen++];
    }
    if (bit < 0) break;
    let mOff = 1;
    if (!is2D) {
      let loops = 0;
      for (;;) {
        const b1 = getBit(); if (b1 < 0 || ++loops > 32) return dst;
        mOff = mOff * 2 + b1;
        const b2 = getBit(); if (b2 < 0 || b2 === 1) break;
      }
      if (mOff === 2) mOff = lastMOff;
      else {
        if (ilen >= src.length) break;
        mOff = (mOff - 3) * 256 + src[ilen++] + 1;
        if (mOff === 0xffffffff || mOff <= 0) break;
        lastMOff = mOff;
      }
      const ml1 = getBit(), ml2 = getBit();
      if (ml1 < 0 || ml2 < 0) break;
      let mLen = ml1 * 2 + ml2;
      if (mLen === 0) {
        mLen++; let l2 = 0;
        do { const b1 = getBit(); if (b1 < 0 || ++l2 > 32) return dst; mLen = mLen * 2 + b1; } while (getBit() === 0);
        mLen += 2;
      }
      mLen += (mOff > 0xd00 ? 1 : 0);
      for (let i = 0; i <= mLen && olen < dstLen; i++) { dst[olen] = olen >= mOff ? dst[olen - mOff] : 0; olen++; }
    } else {
      let loops = 0;
      for (;;) {
        const b1 = getBit(); if (b1 < 0 || ++loops > 32) return dst;
        mOff = mOff * 2 + b1;
        const b2 = getBit(); if (b2 < 0 || b2 === 1) break;
        const b3 = getBit(); if (b3 < 0) return dst;
        mOff = (mOff - 1) * 2 + b3;
      }
      let mLen;
      if (mOff === 2) { mOff = lastMOff; mLen = getBit(); if (mLen < 0) break; }
      else {
        if (ilen >= src.length) break;
        mOff = (mOff - 3) * 256 + src[ilen++];
        if (mOff === 0xffffffff || mOff <= 0) break;
        mLen = (mOff ^ 0xffffffff) & 1;
        mOff = (mOff >>> 1) + 1;
        lastMOff = mOff;
      }
      const ml2 = getBit(); if (ml2 < 0) break;
      mLen = mLen * 2 + ml2;
      if (mLen === 0) {
        mLen++; let l2 = 0;
        do { const b1 = getBit(); if (b1 < 0 || ++l2 > 32) return dst; mLen = mLen * 2 + b1; } while (getBit() === 0);
        mLen += 2;
      }
      mLen += (mOff > 0x500 ? 1 : 0);
      for (let i = 0; i <= mLen && olen < dstLen; i++) { dst[olen] = olen >= mOff ? dst[olen - mOff] : 0; olen++; }
    }
  }
  return dst;
}
function loadPaks() {
  const ini = fs.readFileSync(path.join(CLIENT_ROOT, "package.ini"), "latin1");
  const paks = [];
  for (const line of ini.split(/\r?\n/)) {
    const m = /^\d+=(.+\.pak)\s*$/i.exec(line.trim());
    if (!m) continue;
    const full = path.join(CLIENT_ROOT, "data", m[1]);
    if (!fs.existsSync(full)) continue;
    const fd = fs.openSync(full, "r");
    const hdr = Buffer.alloc(32);
    fs.readSync(fd, hdr, 0, 32, 0);
    if (hdr.toString("ascii", 0, 4) !== "PACK") { fs.closeSync(fd); continue; }
    const count = hdr.readUInt32LE(4), indexOff = hdr.readUInt32LE(8);
    const idxBuf = Buffer.alloc(count * 16);
    fs.readSync(fd, idxBuf, 0, count * 16, indexOff);
    const map = new Map();
    for (let i = 0; i < count; i++) {
      const o = i * 16;
      map.set(idxBuf.readUInt32LE(o), { off: idxBuf.readUInt32LE(o + 4), size: idxBuf.readUInt32LE(o + 8), csize: idxBuf.readUInt32LE(o + 12) });
    }
    paks.push({ name: m[1], fd, map });
  }
  return paks;
}
function readPakEntry(pk, e) {
  const method = (e.csize >>> 24) & 0xff, rawLen = e.csize & 0x00ffffff;
  if (rawLen === 0 || e.size === 0 || e.size > 16 * 1024 * 1024) return null;
  const buf = Buffer.alloc(rawLen);
  fs.readSync(pk.fd, buf, 0, rawLen, e.off);
  if (method === 0) return buf;
  if (method === 1) return uclDecompress(buf, e.size, false);
  if (method === 2) return uclDecompress(buf, e.size, true);
  if (method === 0x20 || method === 0x10 || method === 0x21) {
    let out = uclDecompress(buf, e.size, false);
    if (out.length >= 4 && out.toString("ascii", 0, 4) === "SPR\0") return out;
    return out;
  }
  if (method === 0x22) return uclDecompress(buf, e.size, true);
  return null;
}
function readFromClient(paks, relPath) {
  const norm = relPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const loose = path.join(CLIENT_ROOT, norm);
  if (fs.existsSync(loose)) return fs.readFileSync(loose);
  const id = gFileName2Id("\\" + norm.replace(/\//g, "\\"));
  for (const pk of paks) {
    const e = pk.map.get(id);
    if (e) { const out = readPakEntry(pk, e); if (out) return out; }
  }
  return null;
}
function readFromClientBytes(paks, pathBytes) {
  const id = gFileName2IdBytes(pathBytes);
  for (const pk of paks) {
    const e = pk.map.get(id);
    if (e) { const out = readPakEntry(pk, e); if (out) return out; }
  }
  return null;
}

// --- 2. SPR decoder + PNG encoder ---
const sprCache = new Map();
function getSprFrame(paks, rawPath, frameIdx) {
  if (!rawPath) return null;
  const key = rawPath.toLowerCase();
  let s = sprCache.get(key);
  if (s === undefined) {
    let buf = readFromClient(paks, rawPath);
    if (!buf && !/^\\?spr\\/i.test(rawPath)) buf = readFromClient(paks, "spr\\" + rawPath.replace(/^\\+/, ""));
    if (!buf || buf.length < 32 || buf.toString("ascii", 0, 4) !== "SPR\0") {
      sprCache.set(key, null);
      return null;
    }
    const h = {
      w: buf.readUInt16LE(4), h: buf.readUInt16LE(6),
      cx: buf.readInt16LE(8), cy: buf.readInt16LE(10),
      frames: buf.readUInt16LE(12), colors: buf.readUInt16LE(14),
    };
    s = { buf, h, pal: 32, tab: 32 + h.colors * 3, data0: 32 + h.colors * 3 + h.frames * 8, frames: new Map() };
    sprCache.set(key, s);
  }
  if (!s) return null;
  const fi = Math.max(0, Math.min(s.h.frames - 1, frameIdx | 0));
  if (s.frames.has(fi)) return s.frames.get(fi);
  const b = s.buf, off = s.data0 + b.readUInt32LE(s.tab + fi * 8), len = b.readUInt32LE(s.tab + fi * 8 + 4), end = off + len;
  if (end > b.length || len < 8) { s.frames.set(fi, null); return null; }
  const w = b.readUInt16LE(off), h = b.readUInt16LE(off + 2), ox = b.readInt16LE(off + 4), oy = b.readInt16LE(off + 6);
  const rgba = new Uint8Array(w * h * 4), total = w * h;
  let p = off + 8, px = 0;
  while (px < total && p + 2 <= end) {
    const n = b[p++], a = b[p++];
    if (a === 0) { px += n; continue; }
    if (p + n > end) break;
    for (let k = 0; k < n && px < total; k++) {
      const c = b[p++];
      const q = px++ * 4, sp = s.pal + Math.min(c, s.h.colors - 1) * 3;
      rgba[q] = b[sp]; rgba[q + 1] = b[sp + 1]; rgba[q + 2] = b[sp + 2]; rgba[q + 3] = a;
    }
  }
  const f = { w, h, ox, oy, rgba, sw: s.h.w, sh: s.h.h };
  s.frames.set(fi, f);
  return f;
}
function scaleRgba075(src, sw, sh) {
  const dw = Math.max(1, Math.round(sw * SCALE)), dh = Math.max(1, Math.round(sh * SCALE));
  const dst = new Uint8Array(dw * dh * 4);
  for (let y = 0; y < dh; y++) {
    const syf = (y + 0.5) / SCALE - 0.5;
    const y0 = Math.max(0, Math.min(sh - 1, Math.floor(syf))), y1 = Math.min(sh - 1, y0 + 1);
    const fy = Math.max(0, syf - y0), iy = 1 - fy;
    for (let x = 0; x < dw; x++) {
      const sxf = (x + 0.5) / SCALE - 0.5;
      const x0 = Math.max(0, Math.min(sw - 1, Math.floor(sxf))), x1 = Math.min(sw - 1, x0 + 1);
      const fx = Math.max(0, sxf - x0), ix = 1 - fx;
      const p00 = (y0 * sw + x0) * 4, p10 = (y0 * sw + x1) * 4, p01 = (y1 * sw + x0) * 4, p11 = (y1 * sw + x1) * 4;
      const w00 = ix * iy, w10 = fx * iy, w01 = ix * fy, w11 = fx * fy;
      const a00 = src[p00 + 3] * w00, a10 = src[p10 + 3] * w10, a01 = src[p01 + 3] * w01, a11 = src[p11 + 3] * w11;
      const aSum = a00 + a10 + a01 + a11;
      const q = (y * dw + x) * 4;
      if (aSum > 0.5) {
        dst[q]     = Math.round((src[p00] * a00 + src[p10] * a10 + src[p01] * a01 + src[p11] * a11) / aSum);
        dst[q + 1] = Math.round((src[p00 + 1] * a00 + src[p10 + 1] * a10 + src[p01 + 1] * a01 + src[p11 + 1] * a11) / aSum);
        dst[q + 2] = Math.round((src[p00 + 2] * a00 + src[p10 + 2] * a10 + src[p01 + 2] * a01 + src[p11 + 2] * a11) / aSum);
        dst[q + 3] = Math.min(255, Math.round(aSum));
      }
    }
  }
  return { w: dw, h: dh, rgba: dst };
}
const CRC_TAB = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TAB[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TAB[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function encodePng(w, h, pixels, channels = 4) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = channels === 4 ? 6 : 2;
  const rowBytes = w * channels;
  const raw = Buffer.alloc((rowBytes + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (rowBytes + 1)] = 0;
    const srcOff = y * rowBytes;
    for (let i = 0; i < rowBytes; i++) raw[y * (rowBytes + 1) + 1 + i] = pixels[srcOff + i];
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

const scaledCache = new Map();
function getScaledFrame(paks, rawPath, frameIdx) {
  const k = rawPath.toLowerCase() + "#" + (frameIdx | 0);
  if (scaledCache.has(k)) return scaledCache.get(k);
  const f = getSprFrame(paks, rawPath, frameIdx);
  if (!f || !f.w || !f.h) { scaledCache.set(k, null); return null; }
  const s = scaleRgba075(f.rgba, f.w, f.h);
  const out = { w: s.w, h: s.h, ox: Math.round(f.ox * SCALE), oy: Math.round(f.oy * SCALE), rgba: s.rgba };
  scaledCache.set(k, out);
  return out;
}

// --- 3. Render 1 map hoàn chỉnh ---
function renderMap(paks, cfg) {
  const { dirName, rx0, ry0, rx1, ry1, getRegC, getRegS, miniBuf, anFill = 0x00, safeFn = null } = cfg;
  const regW = rx1 - rx0 + 1, regH = ry1 - ry0 + 1;
  // Padding sao cho MAP_W, MAP_H chia hết TILE (768 = 2 * 384)
  const padW = regW % 2 ? regW + 1 : regW;
  const padH = regH % 2 ? regH + 1 : regH;
  const MAP_W = padW * 384, MAP_H = padH * 384;
  const NX = MAP_W / TILE, NY = MAP_H / TILE;
  const GW = padW * 16, GH = padH * 32;

  const OUT_DIR = path.join(VL_ROOT, "assets/web/map/full", dirName);
  const OBJ_DIR = path.join(OUT_DIR, "o");
  fs.mkdirSync(OBJ_DIR, { recursive: true });
  if (miniBuf) fs.writeFileSync(path.join(OUT_DIR, "mini.jpg"), miniBuf);

  const totalCells = GW * GH;
  const obsBytes = new Uint8Array(Math.ceil(totalCells / 8));
  obsBytes.fill(0xff); // mặc định chặn hết (kể cả ô ngoài oval & cột pad) — chỉ mở ô đi được trong region đã nạp
  const nhayBytes = new Uint8Array(Math.ceil(totalCells / 8));
  const anBytes = new Uint8Array(Math.ceil(totalCells / 8));
  anBytes.fill(anFill);
  if (safeFn) {
    for (let cy = 0; cy < GH; cy++) {
      for (let cx = 0; cx < GW; cx++) {
        if (safeFn((cx + 0.5) * CW, (cy + 0.5) * CH)) {
          const idx = cy * GW + cx;
          anBytes[idx >> 3] |= (1 << (idx & 7));
        }
      }
    }
  }

  const groundRgb = new Uint8Array(MAP_W * MAP_H * 3);
  const blitGround = (rgba, sw, sh, dx, dy, opaque = false) => {
    for (let y = 0; y < sh; y++) {
      const ty = dy + y;
      if (ty < 0 || ty >= MAP_H) continue;
      const rowOut = ty * MAP_W * 3, rowIn = y * sw * 4;
      for (let x = 0; x < sw; x++) {
        const tx = dx + x;
        if (tx < 0 || tx >= MAP_W) continue;
        const si = rowIn + x * 4, a = rgba[si + 3];
        if (a === 0) continue;
        const di = rowOut + tx * 3;
        if (opaque || a === 255) {
          groundRgb[di] = rgba[si]; groundRgb[di + 1] = rgba[si + 1]; groundRgb[di + 2] = rgba[si + 2];
        } else {
          const ia = 255 - a;
          groundRgb[di]     = (rgba[si] * a + groundRgb[di] * ia) >> 8;
          groundRgb[di + 1] = (rgba[si + 1] * a + groundRgb[di + 1] * ia) >> 8;
          groundRgb[di + 2] = (rgba[si + 2] * a + groundRgb[di + 2] * ia) >> 8;
        }
      }
    }
  };

  const coverObjs = [], buildinObjs = [];
  let regCLoaded = 0, obsLoaded = 0, walkable = 0, blocked = 0;
  const parseSections = (b) => {
    if (!b || b.length < 52) return null;
    const n = b.readUInt32LE(0);
    if (n < 1 || n > 16) return null;
    const head = 4 + n * 8, sec = [];
    for (let i = 0; i < n; i++) sec.push({ off: head + b.readUInt32LE(4 + i * 8), len: b.readUInt32LE(8 + i * 8) });
    return sec;
  };

  for (let ry = ry0; ry <= ry1; ry++) {
    for (let rx = rx0; rx <= rx1; rx++) {
      const cBuf = getRegC(rx, ry), sBuf = getRegS ? getRegS(rx, ry) : null;
      const cSec = parseSections(cBuf), sSec = parseSections(sBuf);
      let obsBuf = null, obsOff = 0;
      if (sSec && sSec[0] && sSec[0].len === 2048 && sSec[0].off + 2048 <= sBuf.length) { obsBuf = sBuf; obsOff = sSec[0].off; obsLoaded++; }
      else if (cSec && cSec[0] && cSec[0].len === 2048 && cSec[0].off + 2048 <= cBuf.length) { obsBuf = cBuf; obsOff = cSec[0].off; obsLoaded++; }

      const gx0 = (rx - rx0) * 16, gy0 = (ry - ry0) * 32;
      const regExists = !!(cBuf || sBuf);
      for (let cy = 0; cy < 32; cy++) {
        for (let cx = 0; cx < 16; cx++) {
          let blk = 1, nhay = 0;
          if (obsBuf) {
            const val = obsBuf.readInt32LE(obsOff + (cx * 32 + cy) * 4);
            const kind = val & 0x0f;
            blk = kind !== 0 ? 1 : 0;
            if (kind === 3 || kind === 4) nhay = 1;
          } else if (regExists) {
            // JX1 KRegion: region tồn tại nhưng section obstacle len=0 nghĩa là KHÔNG có vật cản (đi tự do)
            blk = 0;
          }
          const idx = (gy0 + cy) * GW + (gx0 + cx);
          if (blk) { obsBytes[idx >> 3] |= (1 << (idx & 7)); blocked++; }
          else { obsBytes[idx >> 3] &= ~(1 << (idx & 7)); walkable++; }
          if (nhay) nhayBytes[idx >> 3] |= (1 << (idx & 7));
        }
      }
      if (!cBuf || !cSec) continue;
      regCLoaded++;
      const regWebX = (rx - rx0) * 384, regWebY = (ry - ry0) * 384;
      const g = cSec[4];
      if (g && g.len >= 12 && g.off + g.len <= cBuf.length) {
        const nG = cBuf.readUInt32LE(g.off), nO = cBuf.readUInt32LE(g.off + 4), oOff = cBuf.readUInt32LE(g.off + 8);
        let p = g.off + 12;
        for (let i = 0; i < nG && p + 8 <= g.off + g.len; i++) {
          const h = cBuf.readUInt16LE(p), v = cBuf.readUInt16LE(p + 2), fr = cBuf.readUInt16LE(p + 4), L = cBuf.readUInt16LE(p + 6);
          const nm = cBuf.toString("latin1", p + 8, p + 8 + L).split("\0")[0];
          p += 8 + L;
          const sf = getScaledFrame(paks, nm, fr);
          if (sf) {
            blitGround(sf.rgba, sf.w, sf.h, regWebX + h * 24, regWebY + v * 24, true);
          } else if (/regiontiledefault\.spr/i.test(nm)) {
            // Ô nền mặc định (ngoài rìa hẻm núi): lấp đất đá tối mịn thay vì hố đen #000000
            const dx0 = regWebX + h * 24, dy0 = regWebY + v * 24;
            for (let py = 0; py < 96; py++) {
              const ty = dy0 + py;
              if (ty < 0 || ty >= MAP_H) continue;
              const rowOut = ty * MAP_W * 3;
              for (let px = 0; px < 96; px++) {
                const tx = dx0 + px;
                if (tx < 0 || tx >= MAP_W) continue;
                const di = rowOut + tx * 3;
                if (groundRgb[di] || groundRgb[di + 1] || groundRgb[di + 2]) continue;
                const n = ((tx * 37 + ty * 17) ^ (tx * ty)) & 7;
                groundRgb[di] = 24 + n;
                groundRgb[di + 1] = 21 + n;
                groundRgb[di + 2] = 18 + (n >> 1);
              }
            }
          }
        }
        let q = g.off + oOff;
        for (let i = 0; i < nO && q + 146 <= g.off + g.len; i++) {
          const x = cBuf.readInt32LE(q), y = cBuf.readInt32LE(q + 4);
          const nm = cBuf.toString("latin1", q + 8, q + 136).split("\0")[0];
          const fr = cBuf.readUInt16LE(q + 140), ord = cBuf[q + 143], layer = cBuf.readInt16LE(q + 144);
          q += 146;
          coverObjs.push({ x, y, nm, fr, ord, layer });
        }
      }
      const o = cSec[5];
      if (o && o.len >= 16 && o.off + o.len <= cBuf.length) {
        const nb = cBuf.readUInt32LE(o.off);
        let q = o.off + 16;
        for (let i = 0; i < nb && q + 228 <= o.off + o.len; i++) {
          const props = cBuf.readUInt32LE(q);
          const x1 = cBuf.readInt32LE(q + 4), y1 = cBuf.readInt32LE(q + 8), z1 = cBuf.readInt32LE(q + 12);
          const nm = cBuf.toString("latin1", q + 56, q + 184).split("\0")[0];
          const fr = cBuf.readUInt16LE(q + 188);
          const ox1 = cBuf.readInt32LE(q + 196), oy1 = cBuf.readInt32LE(q + 200);
          const ox2 = cBuf.readInt32LE(q + 208), oy2 = cBuf.readInt32LE(q + 212);
          q += 228;
          buildinObjs.push({ props, x1, y1, z1, nm, fr, ox1, oy1, ox2, oy2 });
        }
      }
    }
  }
  coverObjs.sort((a, b) => (a.ord - b.ord) || (a.layer - b.layer));
  for (const co of coverObjs) {
    const sf = getScaledFrame(paks, co.nm, co.fr);
    if (!sf) continue;
    blitGround(sf.rgba, sf.w, sf.h, Math.round((co.x - rx0 * 512) * SCALE), Math.round((co.y / 2 - ry0 * 512) * SCALE), false);
  }
  const objImgIndex = new Map(), objImgs = [], objList = [], seenBio = new Set();
  for (const b of buildinObjs) {
    const dedup = `${b.x1}_${b.y1}_${b.z1}_${b.fr}_${b.nm.toLowerCase()}`;
    if (seenBio.has(dedup)) continue;
    seenBio.add(dedup);
    const sf = getScaledFrame(paks, b.nm, b.fr);
    if (!sf) continue;
    const wx = Math.round((b.x1 - rx0 * 512) * SCALE), wy = Math.round((b.y1 / 2 - b.z1 * COS30 - ry0 * 512) * SCALE);
    if ((b.props & 0x03) <= 1) { blitGround(sf.rgba, sf.w, sf.h, wx, wy, false); continue; }
    const ik = b.nm.toLowerCase() + "#" + b.fr;
    let idx = objImgIndex.get(ik);
    if (idx == null) {
      idx = objImgs.length; objImgIndex.set(ik, idx);
      const fname = `o/${idx}.png`;
      fs.writeFileSync(path.join(OUT_DIR, fname), encodePng(sf.w, sf.h, sf.rgba, 4));
      objImgs.push([fname, sf.w, sf.h]);
    }
    const ax = +((b.ox1 - rx0 * 512) * SCALE).toFixed(1), ay = +((b.oy1 / 2 - ry0 * 512) * SCALE).toFixed(1);
    if ((b.props & 0x300) === 0x100 && (b.ox2 || b.oy2)) {
      objList.push([idx, wx, wy, ax, ay, +((b.ox2 - rx0 * 512) * SCALE).toFixed(1), +((b.oy2 / 2 - ry0 * 512) * SCALE).toFixed(1)]);
    } else objList.push([idx, wx, wy, ax, ay]);
  }
  const tileBuf = new Uint8Array(TILE * TILE * 3);
  for (let ty = 0; ty < NY; ty++) {
    for (let tx = 0; tx < NX; tx++) {
      for (let y = 0; y < TILE; y++) {
        const srcOff = ((ty * TILE + y) * MAP_W + tx * TILE) * 3;
        tileBuf.set(groundRgb.subarray(srcOff, srcOff + TILE * 3), y * TILE * 3);
      }
      fs.writeFileSync(path.join(OUT_DIR, `${tx}_${ty}.png`), encodePng(TILE, TILE, tileBuf, 3));
    }
  }
  fs.writeFileSync(path.join(OUT_DIR, "objects.json"), JSON.stringify({ imgs: objImgs, objs: objList }));
  const isWalk = (wx, wy) => {
    const cx = Math.floor(wx / CW), cy = Math.floor(wy / CH);
    if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return false;
    const idx = cy * GW + cx;
    return ((obsBytes[idx >> 3] >> (idx & 7)) & 1) === 0;
  };
  const nearestWalk = (wx, wy) => {
    if (isWalk(wx, wy)) return [Math.round(wx), Math.round(wy)];
    for (let r = 1; r <= 20; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = wx + dx * CW, ny = wy + dy * CH;
        if (isWalk(nx, ny)) return [Math.round(nx), Math.round(ny)];
      }
    }
    return [Math.round(wx), Math.round(wy)];
  };
  console.log(`[${dirName}] ${NX}x${NY} tiles (${MAP_W}x${MAP_H}), ${objImgs.length} objs | regC=${regCLoaded}, obs=${obsLoaded}, walk=${walkable}, block=${blocked}`);
  return {
    w: MAP_W, h: MAP_H,
    tiles: { dir: `full/${dirName}/`, size: TILE, nx: NX, ny: NY, n: NX * NY, ext: ".png" },
    objects: `full/${dirName}/objects.json`,
    mini: miniBuf ? { file: `full/${dirName}/mini.jpg`, w: regW * 32, h: regH * 32 } : null,
    jmo: { gw: GW, gh: GH, cw: CW, ch: CH, obs: Buffer.from(obsBytes).toString("base64"), nhay: Buffer.from(nhayBytes).toString("base64"), an: Buffer.from(anBytes).toString("base64") },
    nearestWalk,
  };
}

const paks = loadPaks();
console.log("Loaded", paks.length, "PAKs");

// --- 4. Port Tu Luyện Cốc (shiliantang: 1011..1024) ---
const gbkSpecial = Buffer.from("ccd8cae2d3c3b5d8", "hex"); // 特殊用地
const worBuf = readFromClientBytes(paks, Buffer.concat([Buffer.from("\\maps\\"), gbkSpecial, Buffer.from("\\shiliantang.wor")]));
const worTxt = worBuf ? worBuf.toString("latin1") : "";
const rectM = /rect=(\d+),(\d+),(\d+),(\d+)/i.exec(worTxt);
if (!rectM) throw new Error("Không đọc được shiliantang.wor!");
const [sx0, sy0, sx1, sy1] = rectM.slice(1).map(Number);
const sMini = readFromClientBytes(paks, Buffer.concat([Buffer.from("\\maps\\"), gbkSpecial, Buffer.from("\\shiliantang24.jpg")]));
const sRendered = renderMap(paks, {
  dirName: "shiliantang",
  rx0: sx0, ry0: sy0, rx1: sx1, ry1: sy1,
  miniBuf: sMini,
  anFill: 0x00,
  getRegC: (rx, ry) => {
    const p = `\\shiliantang\\v_${String(ry).padStart(3, "0")}\\${String(rx).padStart(3, "0")}_region_c.dat`;
    return readFromClientBytes(paks, Buffer.concat([Buffer.from("\\maps\\"), gbkSpecial, Buffer.from(p)]));
  },
});

const TU_LUYEN_TIERS = [
  { id: 1011, cap: 10,  npcId: 12,   npcLv: 15, file: "tuluyencap10.txt",  tenQuai: "Tu Luyện Quái 10",  normalDrop: "\\settings\\droprate\\npcdroprate10.ini",  goldenDrop: "\\settings\\droprate\\goldennpc\\golden_lv40.ini" },
  { id: 1012, cap: 20,  npcId: 6,    npcLv: 25, file: "tuluyencap20.txt",  tenQuai: "Tu Luyện Quái 20",  normalDrop: "\\settings\\droprate\\npcdroprate20.ini",  goldenDrop: "\\settings\\droprate\\goldennpc\\golden_lv40.ini" },
  { id: 1013, cap: 30,  npcId: 1,    npcLv: 35, file: "tuluyencap30.txt",  tenQuai: "Tu Luyện Quái 30",  normalDrop: "\\settings\\droprate\\npcdroprate30.ini",  goldenDrop: "\\settings\\droprate\\goldennpc\\golden_lv40.ini" },
  { id: 1014, cap: 40,  npcId: 10,   npcLv: 45, file: "tuluyencap40.txt",  tenQuai: "Tu Luyện Quái 40",  normalDrop: "\\settings\\droprate\\npcdroprate40.ini",  goldenDrop: "\\settings\\droprate\\goldennpc\\golden_lv40.ini" },
  { id: 1015, cap: 50,  npcId: 15,   npcLv: 55, file: "tuluyencap50.txt",  tenQuai: "Tu Luyện Quái 50",  normalDrop: "\\settings\\droprate\\npcdroprate50.ini",  goldenDrop: "\\settings\\droprate\\goldennpc\\golden_lv40.ini" },
  { id: 1016, cap: 60,  npcId: 17,   npcLv: 65, file: "tuluyencap60.txt",  tenQuai: "Tu Luyện Quái 60",  normalDrop: "\\settings\\droprate\\npcdroprate60.ini",  goldenDrop: "\\settings\\droprate\\goldennpc\\golden_lv60.ini" },
  { id: 1017, cap: 70,  npcId: 18,   npcLv: 75, file: "tuluyencap70.txt",  tenQuai: "Tu Luyện Quái 70",  normalDrop: "\\settings\\droprate\\npcdroprate70.ini",  goldenDrop: "\\settings\\droprate\\goldennpc\\golden_lv70.ini" },
  { id: 1018, cap: 80,  npcId: 13,   npcLv: 85, file: "tuluyencap80.txt",  tenQuai: "Tu Luyện Quái 80",  normalDrop: "\\settings\\droprate\\npcdroprate80.ini",  goldenDrop: "\\settings\\droprate\\goldennpc\\80_01234droprate.ini" },
  { id: 1019, cap: 90,  npcId: 600,  npcLv: 95, file: "tuluyencap90.txt",  tenQuai: "Tu Luyện Quái 90",  normalDrop: "\\settings\\droprate\\npcdroprate90.ini",  goldenDrop: "\\settings\\droprate\\goldennpc\\90_01234droprate.ini" },
  { id: 1020, cap: 100, npcId: 600,  npcLv: 95, file: "tuluyencap100.txt", tenQuai: "Tu Luyện Quái 100", normalDrop: "\\settings\\droprate\\npcdroprate90.ini",  goldenDrop: "\\settings\\droprate\\goldennpc\\90_01234droprate.ini" },
  { id: 1021, cap: 120, npcId: 1521, npcLv: 95, file: "tuluyencap120.txt", tenQuai: "Tu Luyện Quái 120", normalDrop: "\\settings\\droprate\\npcdroprate110.ini", goldenDrop: "\\settings\\droprate\\goldennpc\\90_01234droprate.ini" },
  { id: 1022, cap: 140, npcId: 1522, npcLv: 95, file: "tuluyencap140.txt", tenQuai: "Tu Luyện Quái 140", normalDrop: "\\settings\\droprate\\npcdroprate110.ini", goldenDrop: "\\settings\\droprate\\goldennpc\\90_01234droprate.ini" },
  { id: 1023, cap: 160, npcId: 1523, npcLv: 95, file: "tuluyencap160.txt", tenQuai: "Tu Luyện Quái 160", normalDrop: "\\settings\\droprate\\npcdroprate119.ini", goldenDrop: "\\settings\\droprate\\goldennpc\\90_01234droprate.ini" },
  { id: 1024, cap: 180, npcId: 1524, npcLv: 95, file: "tuluyencap180.txt", tenQuai: "Tu Luyện Quái 180", normalDrop: "\\settings\\droprate\\npcdroprate119.ini", goldenDrop: "\\settings\\droprate\\goldennpc\\90_01234droprate.ini" },
];

const toWeb = (tx, ty, rx0, ry0) => [Math.round((tx * 32 - rx0 * 512) * SCALE), Math.round(((ty * 32 - ry0 * 1024) / 2) * SCALE)];
const toClient = (tx, ty) => [tx * 32, ty * 32];
const sVao = sRendered.nearestWalk(...toWeb(1651, 3168, sx0, sy0));
const sCenter = sRendered.nearestWalk(...toWeb(1607, 3212, sx0, sy0));

// --- 5. Port Huyền Cơ Các (1025 — map_kiemthe/feilonggu) ---
const fgWor = fs.readFileSync(path.join(CLIENT_ROOT, "maps/map_kiemthe/feilonggu.wor"), "latin1");
const fgRect = /rect=(\d+),(\d+),(\d+),(\d+)/i.exec(fgWor);
const [fx0, fy0, fx1, fy1] = fgRect.slice(1).map(Number);
const fgMini = fs.readFileSync(path.join(CLIENT_ROOT, "maps/map_kiemthe/feilonggu24.jpg"));
const fgRendered = renderMap(paks, {
  dirName: "1025",
  rx0: fx0, ry0: fy0, rx1: fx1, ry1: fy1,
  miniBuf: fgMini,
  anFill: 0x00,
  safeFn: (wx, wy) => wx < 840 && wy > 1240, // khu NPC cửa vào an toàn (SetFightState 0), vượt cầu đánh Boss (SetFightState 1)
  getRegC: (rx, ry) => {
    const p = path.join(CLIENT_ROOT, `maps/map_kiemthe/feilonggu/v_${String(ry).padStart(3, "0")}/${String(rx).padStart(3, "0")}_Region_C.dat`);
    return fs.existsSync(p) ? fs.readFileSync(p) : null;
  },
  getRegS: (rx, ry) => {
    const p = `./jxser/server1/maps/map_kiemthe/feilonggu/v_${String(ry).padStart(3, "0")}/${String(rx).padStart(3, "0")}_region_s.dat`;
    try { return cp.execFileSync("tar", ["-xOzf", TGZ, p], { stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; }
  },
});
const fgVao = fgRendered.nearestWalk(...toWeb(1576, 3226, fx0, fy0));
const fgBoss = fgRendered.nearestWalk(...toWeb(1624, 3189, fx0, fy0));

for (const pk of paks) { try { fs.closeSync(pk.fd); } catch {} }

// --- 6. Bổ sung monsters.json cho 1521..1524, 1605 ---
const monsPath = path.join(VL_ROOT, "assets/data/monsters.json");
const monsJson = JSON.parse(fs.readFileSync(monsPath, "utf8"));
const EXTRA_MONS = {
  1521: { n: "Tu Luyện Quái 120", img: "img/m/enemy128.png", anim: "enemy128", s: 0 },
  1522: { n: "Tu Luyện Quái 140", img: "img/m/enemy021.png", anim: "enemy021", s: 1 },
  1523: { n: "Tu Luyện Quái 160", img: "img/m/enemy036.png", anim: "enemy036", s: 3 },
  1524: { n: "Tu Luyện Quái 180", img: "img/m/enemy029.png", anim: "enemy029", s: 4 },
  1605: { n: "Huyền Tinh Cơ Quan", img: "img/m/enemy179.png", anim: "enemy179", s: 2 },
};
for (const [id, info] of Object.entries(EXTRA_MONS)) {
  if (!monsJson.mons[id]) {
    monsJson.mons[id] = {
      n: info.n, img: info.img, sz: [53, 80, 26, 80], ranged: 0, sk: [153, 153, 153, 153],
      spd: 18, run: 6, rmax: [75, 75, 75, 75, 90], anim: info.anim, tr: 3, hr: 50, vis: 400, lr: [0, 0.05], s: info.s,
    };
  }
}
fs.writeFileSync(monsPath, JSON.stringify(monsJson));

const mobStatsPath = path.join(VL_ROOT, "assets/data/mobstats.json");
const mobStatsJson = JSON.parse(fs.readFileSync(mobStatsPath, "utf8"));
// Chuẩn PC settings/npcs.txt (newnpc.lua): 600 = Life 32000 / Exp 1500; 1521..1524 = Life 100k..400k / Exp 3000..6000
const base600 = mobStatsJson.mobs["600"];
if (base600) {
  const baseLifeArr = mobStatsJson.pool[base600.s[0].life];
  const baseExpArr = mobStatsJson.pool[base600.s[0].exp];
  const addPool = (arr) => {
    const key = arr.join(",");
    const exist = mobStatsJson.pool.findIndex((p) => p.join(",") === key);
    if (exist >= 0) return exist;
    mobStatsJson.pool.push(arr);
    return mobStatsJson.pool.length - 1;
  };
  const PC_SCALES = {
    1521: { lifeK: 100000 / 32000, expK: 3000 / 1500 },
    1522: { lifeK: 200000 / 32000, expK: 4000 / 1500 },
    1523: { lifeK: 300000 / 32000, expK: 5000 / 1500 },
    1524: { lifeK: 400000 / 32000, expK: 6000 / 1500 },
    1605: { lifeK: 200000 / 32000, expK: 8000 / 1500 },
  };
  for (const [id, sc] of Object.entries(PC_SCALES)) {
    const lifeIdx = addPool(baseLifeArr.map((v) => Math.round(v * sc.lifeK)));
    const expIdx = addPool(baseExpArr.map((v) => Math.round(v * sc.expK)));
    const cloned = JSON.parse(JSON.stringify(base600));
    for (const sObj of cloned.s) { sObj.life = lifeIdx; sObj.exp = expIdx; }
    mobStatsJson.mobs[id] = cloned;
  }
}
fs.writeFileSync(mobStatsPath, JSON.stringify(mobStatsJson));

// --- 7. Cập nhật map.json, mapnpcs.json, maplist.json ---
const mapJsonPath = path.join(VL_ROOT, "assets/web/map/map.json");
const mapJson = JSON.parse(fs.readFileSync(mapJsonPath, "utf8"));
const mapNpcsPath = path.join(VL_ROOT, "assets/data/mapnpcs.json");
const mapNpcs = JSON.parse(fs.readFileSync(mapNpcsPath, "utf8"));
const mapListPath = path.join(VL_ROOT, "assets/data/maplist.json");
const mapList = JSON.parse(fs.readFileSync(mapListPath, "utf8"));

const readMelTxt = (fn) => {
  const raw = tcvn3BufToUtf8(cp.execFileSync("tar", ["-xOzf", TGZ, `./jxser/server1/settings/global/mel/${fn}`]));
  return raw.split(/\r?\n/).slice(1).filter(Boolean).map((l) => l.split("\t")).filter((c) => +c[0] && +c[1] && +c[2]);
};

mapJson.jmo.shiliantang = sRendered.jmo;
for (const t of TU_LUYEN_TIERS) {
  const key = String(t.id);
  const name = `Tu Luyện ${t.cap}`;
  mapJson.maps[key] = {
    name, w: sRendered.w, h: sRendered.h,
    tiles: sRendered.tiles, objects: sRendered.objects, jmo: "shiliantang",
    zones: [t.id], mini: sRendered.mini,
    client: { id: t.id, path: "特殊用地\\shiliantang", rect: [sx0, sy0, sx1, sy1], region: [sx0, sy0] },
    giu: [sVao, sCenter],
  };
  const zObj = { id: t.id, n: name, map: key, jmo: "shiliantang", lo: t.npcLv, hi: t.npcLv, capVao: t.cap, kind: "chính", m: [t.npcId], boss: t.npcId, vao: sVao, hoiSinh: sVao };
  const zi = mapJson.zones.findIndex((z) => z.id === t.id);
  if (zi >= 0) mapJson.zones[zi] = zObj; else mapJson.zones.push(zObj);

  const rows = readMelTxt(t.file);
  const mobs = [];
  for (const r of rows) {
    const px = +r[1], py = +r[2];
    // Chuẩn PC taobaitrain.lua: nCount = 50, phân bổ quanh (px, py) ±5 ô
    for (let j = 0; j < 50; j++) {
      const ang = (j * 2.399963229728653); // góc vàng trải đều quanh bãi
      const rad = Math.sqrt((j + 0.5) / 50) * 5.5;
      const ox = Math.round(px + Math.cos(ang) * rad);
      const oy = Math.round(py + Math.sin(ang) * rad);
      const [cx, cy] = toClient(ox, oy);
      mobs.push([t.npcId, cx, cy]);
    }
  }
  const [xpx, xpy] = toClient(1651, 3168);
  mapNpcs.maps[key] = {
    talk: [{ id: 235, res: "passerby002", name: "Xa Phu Tu Luyện", x: xpx, y: xpy, kind: "talk", script: "hq:xaphu" }],
    mobs,
  };
  mapList.maps[key] = {
    name, type: "Field", seriesAuto: true, series: [20, 20, 20, 20, 20],
    autoLevel: [t.npcLv, t.npcLv],
    golden: { n: 20000, type: 15, drop: t.goldenDrop },
    drop: t.normalDrop,
  };
}

// Map 1025 Huyền Cơ Các (Boss Huyền Tinh Cơ Quan — isBoss=2, rơi đồ + kinh nghiệm cao)
mapJson.jmo["1025"] = fgRendered.jmo;
mapJson.maps["1025"] = {
  name: "Huyền Cơ Các", w: fgRendered.w, h: fgRendered.h,
  tiles: fgRendered.tiles, objects: fgRendered.objects, jmo: "1025",
  zones: [1025], mini: fgRendered.mini,
  client: { id: 1025, path: "map_kiemthe\\feilonggu", rect: [fx0, fy0, fx1, fy1], region: [fx0, fy0] },
  giu: [fgVao, fgBoss],
};
const z1025 = { id: 1025, n: "Huyền Cơ Các", map: "1025", jmo: "1025", lo: 95, hi: 95, kind: "chính", m: [1605], boss: 1605, vao: fgVao, hoiSinh: fgVao };
const z1025i = mapJson.zones.findIndex((z) => z.id === 1025);
if (z1025i >= 0) mapJson.zones[z1025i] = z1025; else mapJson.zones.push(z1025);

const fgRows = readMelTxt("huyencocac.txt");
const fgMobs = [];
for (const r of fgRows) {
  const px = +r[1], py = +r[2];
  for (const [dx, dy] of [[0, 0], [-3, -2], [3, -2], [-2, 3], [2, 3]]) {
    const [cx, cy] = toClient(px + dx, py + dy);
    fgMobs.push([1605, cx, cy]);
  }
}
mapNpcs.maps["1025"] = {
  talk: [
    { id: 203, res: "passerby063_2", name: "Huyền Cơ Linh Y", x: 1575 * 32, y: 3213 * 32, kind: "talk", script: "hq:linhy" },
    { id: 95,  res: "passerby002",   name: "Huyền Cơ Lão Nhân", x: 1574 * 32, y: 3232 * 32, kind: "talk", script: "hq:huyenco" },
    { id: 625, res: "passerby011",   name: "Huyền Cơ Thủ Khố", x: 1588 * 32, y: 3227 * 32, kind: "talk", script: "hq:ruong" },
  ],
  mobs: fgMobs,
};
mapList.maps["1025"] = {
  name: "Huyền Cơ Các", type: "Field", seriesAuto: true, series: [20, 20, 20, 20, 20],
  autoLevel: [95, 95],
  golden: { n: 1000000, type: 15, drop: "\\settings\\droprate\\goldennpc\\goldendroprate_mobeicaoyuan.ini" },
  drop: "\\settings\\droprate\\npcdroprate90.ini",
};

fs.writeFileSync(mapJsonPath, JSON.stringify(mapJson));
fs.writeFileSync(mapNpcsPath, JSON.stringify(mapNpcs));
fs.writeFileSync(mapListPath, JSON.stringify(mapList));
console.log("Done! Ported 14 Tu Luyen Coc maps (1011..1024) + Huyen Co Cac (1025).");
