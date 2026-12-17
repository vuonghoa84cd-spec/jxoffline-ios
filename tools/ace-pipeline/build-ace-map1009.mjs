// Dựng bản đồ Khu vực câu cá (Map 1009 — 特殊用地\河滨战场, PC maplist "Khu vực câu cá") 1:1 từ PAK của CLIEN_ACEV5 + NPC/điểm câu của
// script/global/pgaming/cauca (addnpccauca.lua, cancau.lua GccPos, map/mapcauca.lua cổng, settings/task/dailytask/gather_pos.txt Giun Đất).
// Bản sao của build-ace-map1010.mjs, khác: Region_C.dat đọc từ PAK (đường dẫn GBK, băm g_FileName2Id với ký tự có dấu — signed char),
// vùng 32x32 region (71..102), NPC lấy từ bộ câu cá. Chạy: node build-ace-map1009.mjs (đổi gốc bằng biến VL_ROOT / CLIENT_ROOT / CAUCA_DIR / GATHER_POS)
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const VL_ROOT = process.env.VL_ROOT || "d:/PROJECT/JXOFFLINE";
const CLIENT_ROOT = process.env.CLIENT_ROOT || "d:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const EXTRACT_ROOT = process.env.JXSER_ROOT || "C:/Users/empty/.gemini/antigravity/brain/cd730b39-c322-4ac0-8c83-87d73d7ac9fe/scratch/hq_extract/jxser/server1";
const CAUCA_DIR = process.env.CAUCA_DIR || path.join(EXTRACT_ROOT, "script/global/pgaming/cauca");
const GATHER_POS = process.env.GATHER_POS || path.join(EXTRACT_ROOT, "settings/task/dailytask/gather_pos.txt");
const GBK = (b) => Buffer.from(b).toString("latin1");
const MAP_REL = "maps\\" + GBK([0xcc, 0xd8, 0xca, 0xe2, 0xd3, 0xc3, 0xb5, 0xd8]) + "\\" + GBK([0xba, 0xd3, 0xb1, 0xf5, 0xd5, 0xbd, 0xb3, 0xa1]); // 特殊用地\河滨战场
const RD = (f) => { const b = fs.readFileSync(f); return /[\u00c0-\u1ef9]/.test(b.toString("utf8")) ? b.toString("utf8") : tcvn3BufToUtf8(b); }; // bản đã đổi UTF-8 hoặc TCVN3 gốc

const RX0 = 71, RY0 = 71, RX1 = 102, RY1 = 102;
const REG_W = RX1 - RX0 + 1; // 32
const REG_H = RY1 - RY0 + 1; // 32
const SCALE = 0.75;
const COS30 = 0.8660254037844386;
const MAP_W = REG_W * 384;   // 8448
const MAP_H = REG_H * 384;   // 6144
const TILE = 768;
const NX = MAP_W / TILE;     // 11
const NY = MAP_H / TILE;     // 8
const GW = REG_W * 16;       // 352
const GH = REG_H * 32;       // 512
const CW = 24, CH = 12;

const OUT_DIR = path.join(VL_ROOT, "assets/web/map/full/1009");
const OBJ_DIR = path.join(OUT_DIR, "o");
fs.mkdirSync(OBJ_DIR, { recursive: true });
// mini.jpg: chép sau khi nạp PAK (河滨战场24.jpg — phủ rect .wor 69,70..101,100, 32 điểm / region). Sau khi chạy phải cắt về rect 71..102:
// python: Image.open(mini).crop((64, 32, 1088, 1056)) -> 1024x1024 (đã làm 11/12)

// --- 1. PAK reader (g_FileName2Id + UCL NRV2B/2D) ---
function gFileName2Id(p) {
  let s = p.replace(/\//g, "\\");
  if (!s.startsWith("\\")) s = "\\" + s;
  const b = Buffer.from(s, "latin1");
  let id = 0;
  for (let i = 0; i < b.length; i++) {
    let c = b[i]; if (c >= 65 && c <= 90) c += 32; if (c > 127) c -= 256; // engine: tolower ASCII + char có dấu (GBK > 127 âm)
    id = (id + (i + 1) * c) % 0x8000000b;
    id = Math.imul(id, 0xffffffef) >>> 0;
  }
  return (id ^ 0x12345678) >>> 0;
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
function readFromClient(paks, relPath) {
  const norm = relPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const loose = path.join(CLIENT_ROOT, norm);
  if (fs.existsSync(loose)) return fs.readFileSync(loose);
  const id = gFileName2Id("\\" + norm.replace(/\//g, "\\"));
  for (const pk of paks) {
    const e = pk.map.get(id);
    if (!e) continue;
    const method = (e.csize >>> 24) & 0xff, rawLen = e.csize & 0x00ffffff;
    if (rawLen === 0 || e.size === 0 || e.size > 16 * 1024 * 1024) continue;
    const buf = Buffer.alloc(rawLen);
    fs.readSync(pk.fd, buf, 0, rawLen, e.off);
    if (method === 0) return buf;
    if (method === 1) return uclDecompress(buf, e.size, false);
    if (method === 2) return uclDecompress(buf, e.size, true);
    if (method === 0x20 || method === 0x10) {
      let out = uclDecompress(buf, e.size, false);
      if (out.length >= 4 && out.toString("ascii", 0, 4) === "SPR\0") return out;
      return uclDecompress(buf, e.size, true);
    }
  }
  return null;
}

// --- 2. SPR decoder + 0.75 downscaler + PNG encoder ---
const sprCache = new Map(); // rawPathLower -> { h, frames: Map<fi, frame> } | null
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

// --- 3. Load PAKs & parse all 22x16 Region_C.dat (+ server Region_S.dat fallback for obs) ---
const paks = loadPaks();
console.log("Loaded", paks.length, "PAKs from package.ini");
{ const mj = readFromClient(paks, MAP_REL + "24.jpg"); if (mj) fs.writeFileSync(path.join(OUT_DIR, "mini.jpg"), mj); else console.warn("thiếu mini map"); }

const totalCells = GW * GH;
const obsBytes = new Uint8Array(Math.ceil(totalCells / 8));
const nhayBytes = new Uint8Array(Math.ceil(totalCells / 8));
const anBytes = new Uint8Array(Math.ceil(totalCells / 8));
anBytes.fill(0xff);

// Ground canvas: 8448 x 6144 RGB (155 MB — fits effortlessly in Node v24)
const groundRgb = new Uint8Array(MAP_W * MAP_H * 3);
function blitGround(rgba, sw, sh, dx, dy, opaque = false) {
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
}

const scaledCache = new Map(); // "path#frame" -> { w, h, ox, oy, rgba } | null
function getScaledFrame(rawPath, frameIdx) {
  const k = rawPath.toLowerCase() + "#" + (frameIdx | 0);
  if (scaledCache.has(k)) return scaledCache.get(k);
  const f = getSprFrame(paks, rawPath, frameIdx);
  if (!f || !f.w || !f.h) { scaledCache.set(k, null); return null; }
  const s = scaleRgba075(f.rgba, f.w, f.h);
  const out = { w: s.w, h: s.h, ox: Math.round(f.ox * SCALE), oy: Math.round(f.oy * SCALE), rgba: s.rgba };
  scaledCache.set(k, out);
  return out;
}

const coverObjs = []; // { x, y, nm, fr, order, layer }
const buildinObjs = [];
const thieuReg = []; // region không có trong PAK (1 ô nước giữa hồ): vá bằng region bên trái nếu 4 phía đều có
let regCLoaded = 0, obsLoaded = 0, walkableCells = 0, blockedCells = 0, missingSpr = 0;

for (let ry = RY0; ry <= RY1; ry++) {
  const vName = "v_" + String(ry).padStart(3, "0");
  for (let rx = RX0; rx <= RX1; rx++) {
    const rName = String(rx).padStart(3, "0");
    const cBuf = readFromClient(paks, MAP_REL + "\\" + vName + "\\" + rName + "_region_c.dat");
    const sBuf = null; // Region_S.dat chỉ có trong maps.pak của máy chủ (không có bản giải nén) — lớp vật cản của Region_C giống nhau

    const parseSections = (b) => {
      if (!b || b.length < 52) return null;
      const n = b.readUInt32LE(0);
      if (n < 1 || n > 16) return null;
      const head = 4 + n * 8;
      const sec = [];
      for (let i = 0; i < n; i++) sec.push({ off: head + b.readUInt32LE(4 + i * 8), len: b.readUInt32LE(8 + i * 8) });
      return sec;
    };
    const cSec = parseSections(cBuf);
    const sSec = parseSections(sBuf);

    // 3a. Obstacles: KRegion.cpp:589 -> column-major nTempTable[cx][cy] at sec[0].off (52)!
    let obsBuf = null, obsOff = 0;
    if (sSec && sSec[0] && sSec[0].len === 2048 && sSec[0].off + 2048 <= sBuf.length) { obsBuf = sBuf; obsOff = sSec[0].off; obsLoaded++; }
    else if (cSec && cSec[0] && cSec[0].len === 2048 && cSec[0].off + 2048 <= cBuf.length) { obsBuf = cBuf; obsOff = cSec[0].off; obsLoaded++; }

    const gx0 = (rx - RX0) * 16, gy0 = (ry - RY0) * 32;
    for (let cy = 0; cy < 32; cy++) {
      for (let cx = 0; cx < 16; cx++) {
        // region có Region_C nhưng mục vật cản dài 0 (196 region: mặt hồ / rìa bản đồ — máy chủ cũng không có Region_S cho chúng): engine không
        // nạp region đó nên không đi vào được -> chặn cả region (đã thử coi là đi được: đi trên mặt nước — sai)
        let blocked = 1, nhay = 0;
        if (obsBuf) {
          // COLUMN-MAJOR: nTempTable[cx][cy] = cx * 32 + cy
          const val = obsBuf.readInt32LE(obsOff + (cx * 32 + cy) * 4);
          const kind = val & 0x0f;
          blocked = kind !== 0 ? 1 : 0;
          if (kind === 3 || kind === 4) nhay = 1;
        }
        const idx = (gy0 + cy) * GW + (gx0 + cx);
        if (blocked) { obsBytes[idx >> 3] |= (1 << (idx & 7)); blockedCells++; }
        else walkableCells++;
        if (nhay) nhayBytes[idx >> 3] |= (1 << (idx & 7));
      }
    }

    if (!cBuf || !cSec) { thieuReg.push([rx, ry]); continue; }
    regCLoaded++;
    const regWebX = (rx - RX0) * 384;
    const regWebY = (ry - RY0) * 384;

    // 3b. Ground.dat (sec[4]): KSPRCrunode + KSPRCoverGroundObj
    const g = cSec[4];
    if (g && g.len >= 12 && g.off + g.len <= cBuf.length) {
      const nG = cBuf.readUInt32LE(g.off), nO = cBuf.readUInt32LE(g.off + 4), oOff = cBuf.readUInt32LE(g.off + 8);
      let p = g.off + 12;
      for (let i = 0; i < nG && p + 8 <= g.off + g.len; i++) {
        const h = cBuf.readUInt16LE(p), v = cBuf.readUInt16LE(p + 2), fr = cBuf.readUInt16LE(p + 4), L = cBuf.readUInt16LE(p + 6);
        const nm = cBuf.toString("latin1", p + 8, p + 8 + L).split("\0")[0];
        p += 8 + L;
        const sf = getScaledFrame(nm, fr);
        if (sf) blitGround(sf.rgba, sf.w, sf.h, regWebX + h * 24, regWebY + v * 24, true);
        else missingSpr++;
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

    // 3c. BuildinObj.Dat (sec[5]): 228-byte KBuildinObj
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

// Vẽ toàn bộ CoverGroundObj theo đúng thứ tự (ord, layer) lên nền
coverObjs.sort((a, b) => (a.ord - b.ord) || (a.layer - b.layer));
for (const co of coverObjs) {
  const sf = getScaledFrame(co.nm, co.fr);
  if (!sf) { missingSpr++; continue; }
  const wx = Math.round((co.x - RX0 * 512) * SCALE);
  const wy = Math.round((co.y / 2 - RY0 * 512) * SCALE);
  blitGround(sf.rgba, sf.w, sf.h, wx, wy, false);
}

// Phân loại BuildinObj: vật nằm ngang (PLANETYPE_H) vẽ thẳng xuống nền; vật đứng (nhà/cây/tường) xuất sang objects.json + o/*.png
const objImgIndex = new Map(); // "nm#fr" -> idx
const objImgs = [];
const objList = [];
const seenBio = new Set();

for (const b of buildinObjs) {
  const dedup = `${b.x1}_${b.y1}_${b.z1}_${b.fr}_${b.nm.toLowerCase()}`;
  if (seenBio.has(dedup)) continue;
  seenBio.add(dedup);
  const sf = getScaledFrame(b.nm, b.fr);
  if (!sf) { missingSpr++; continue; }
  const wx = Math.round((b.x1 - RX0 * 512) * SCALE);
  const wy = Math.round((b.y1 / 2 - b.z1 * COS30 - RY0 * 512) * SCALE);
  const planeType = b.props & 0x03;
  if (planeType <= 1) {
    // Nằm phẳng trên đất -> vẽ thẳng lên nền
    blitGround(sf.rgba, sf.w, sf.h, wx, wy, false);
    continue;
  }
  const ik = b.nm.toLowerCase() + "#" + b.fr;
  let idx = objImgIndex.get(ik);
  if (idx == null) {
    idx = objImgs.length;
    objImgIndex.set(ik, idx);
    const fname = `o/${idx}.png`;
    fs.writeFileSync(path.join(OUT_DIR, fname), encodePng(sf.w, sf.h, sf.rgba, 4));
    objImgs.push([fname, sf.w, sf.h]);
  }
  const ax = +((b.ox1 - RX0 * 512) * SCALE).toFixed(1);
  const ay = +((b.oy1 / 2 - RY0 * 512) * SCALE).toFixed(1);
  const sortManner = b.props & 0x300;
  if (sortManner === 0x100 && (b.ox2 || b.oy2)) {
    const bx = +((b.ox2 - RX0 * 512) * SCALE).toFixed(1);
    const by = +((b.oy2 / 2 - RY0 * 512) * SCALE).toFixed(1);
    objList.push([idx, wx, wy, ax, ay, bx, by]);
  } else {
    objList.push([idx, wx, wy, ax, ay]);
  }
}

{
  // region không có nền (thiếu trong PAK hoặc Ground.dat rỗng — 1 ô nước giữa hồ): 4 phía đều có nền thì vá bằng region bên trái
  const den = (rx, ry) => { const X = (rx - RX0) * 384 + 192, Y = (ry - RY0) * 384 + 192, q = (Y * MAP_W + X) * 3; return !groundRgb[q] && !groundRgb[q + 1] && !groundRgb[q + 2]; };
  for (let ry = RY0 + 1; ry < RY1; ry++) for (let rx = RX0 + 1; rx < RX1; rx++) {
    if (!den(rx, ry) || den(rx - 1, ry) || den(rx + 1, ry) || den(rx, ry - 1) || den(rx, ry + 1)) continue;
    const X = (rx - RX0) * 384, Y = (ry - RY0) * 384;
    for (let y = 0; y < 384; y++) groundRgb.copyWithin(((Y + y) * MAP_W + X) * 3, ((Y + y) * MAP_W + X - 384) * 3, ((Y + y) * MAP_W + X) * 3);
    console.log("vá region không nền", rx, ry);
  }
}
// Xuất các ô nền 768x768 PNG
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
for (const pk of paks) { try { fs.closeSync(pk.fd); } catch {} }
console.log(`Rendered ${NX}x${NY} crisp 768x768 tiles + ${objImgs.length} unique object PNGs (${objList.length} placements) | regC=${regCLoaded}, obs=${obsLoaded}, walk=${walkableCells}, block=${blockedCells}, missSpr=${missingSpr}`);

// --- 4. Kiểm tra ô đi được cho điểm vào ---
function isWalkableWeb(wx, wy) {
  const cx = Math.floor(wx / CW), cy = Math.floor(wy / CH);
  if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return false;
  const idx = cy * GW + cx;
  return ((obsBytes[idx >> 3] >> (idx & 7)) & 1) === 0;
}
function nearestWalkableWeb(wx, wy) {
  if (isWalkableWeb(wx, wy)) return [Math.round(wx), Math.round(wy)];
  for (let r = 1; r <= 20; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = wx + dx * CW, ny = wy + dy * CH;
        if (isWalkableWeb(nx, ny)) return [Math.round(nx), Math.round(ny)];
      }
    }
  }
  return [Math.round(wx), Math.round(wy)];
}

// --- 5. NPC + điểm câu + Giun Đất + cổng (PC script/global/pgaming/cauca) ---
const npcJson = JSON.parse(fs.readFileSync(path.join(VL_ROOT, "assets/web/npc/npc.json"), "utf8"));
const validNpcRes = new Set(Object.keys(npcJson.types || {}));
const npcResById = {};
{
  const lines = fs.readFileSync(path.join(CLIENT_ROOT, "settings/npcs.txt"), "latin1").split(/\r?\n/);
  for (let i = 1; i < lines.length; i++) {
    const c = lines[i].split("\t");
    const res = (c[11] || "").trim();
    if (res && validNpcRes.has(res)) npcResById[i - 1] = res;
  }
}
const toWeb = (tx, ty) => [+((tx * 32 - RX0 * 512) * SCALE).toFixed(1), +(((ty * 32 - RY0 * 1024) / 2) * SCALE).toFixed(1)];
const talk = [];
const SC = { "hieuthuoc.lua": "cc:hieuthuoc", "ruongchuado1.lua": "hq:ruong", "ruongchuado2.lua": "hq:ruong", "xaphu.lua": "cc:xaphu" };
{
  const txt = RD(path.join(CAUCA_DIR, "addnpccauca.lua"));
  for (const m of txt.matchAll(/\{\s*(\d+)\s*,\s*\d+\s*,\s*\d+\s*,\s*1009\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*\d+\s*,\s*"([^"]+)"\s*,\s*\d+\s*,\s*"([^"]+)"\s*\}/g)) {
    const base = m[5].split(/[\\/]+/).pop().toLowerCase();
    talk.push({ name: m[4].trim(), res: npcResById[+m[1]] || "passerby001", kind: "talk", x: +m[2] * 32, y: +m[3] * 32, script: SC[base] || "hq:info" });
  }
}
// Giun Đất (gather_pos.txt mã bản đồ 1009, NpcRes = mã NPC 1353): bắt 5 giây, ẩn 10 giây sau khi bắt (giundat.lua)
const giun = [];
for (const l of fs.readFileSync(GATHER_POS, "utf8").split(/\r?\n/)) {
  const c = l.split("\t"); if (c[0] !== "1009") continue;
  giun.push([+c[1], +c[2]]);
}
const giunRes = npcResById[1353] || "passerby245";
// điểm câu GccPos (cancau.lua — điểm ảnh × 32 của bản đồ, như luoidanhca.lua)
const gcc = [...RD(path.join(CAUCA_DIR, "cancau.lua")).match(/GccPos\s*=\s*\{([\s\S]*?)\n\}/)[1].matchAll(/\{(\d+),(\d+)\}/g)].map((m) => [+m[1] / 32, +m[2] / 32]);
// cổng ra / vào khu an toàn (map/mapcauca.lua -> map/congN.lua: SetPos ngoài = bật chiến đấu + PK, SetPos trong = phi chiến đấu)
const cong = [];
for (let i = 1; i <= 10; i++) {
  const f = path.join(CAUCA_DIR, "map", `cong${i}.lua`); if (!fs.existsSync(f)) continue;
  const p = [...RD(f).matchAll(/SetPos\((\d+),\s*(\d+)\)/g)].map((m) => [+m[1], +m[2]]);
  if (p.length >= 2) cong.push({ ngoai: p[0], trong: p[1] });
}
const rawVao = toWeb(1213, 3076 + 6); // cạnh Xa phu (1213,3076) — NewWorld(1009, ...) của Vọng Giang Khách: dùng vị trí xa phu bãi 1
const vao = nearestWalkableWeb(rawVao[0], rawVao[1]);
const vao2 = nearestWalkableWeb(...toWeb(1549, 2498 + 6));
console.log("NPC", talk.length, "giun", giun.length, "gcc", gcc.length, "cong", cong.length, "vao", vao, vao2);

// --- 6. Cập nhật map.json + mapnpcs.json + assets/data/cauca-1009.json ---
const mapEntry = {
  name: "Khu vực câu cá", w: MAP_W, h: MAP_H,
  tiles: { dir: "full/1009/", size: TILE, nx: NX, ny: NY, n: NX * NY, ext: ".png" },
  objects: "full/1009/objects.json", jmo: "1009", zones: [1009],
  mini: { file: "full/1009/mini.jpg", w: 1024, h: 1024 },
  client: { id: 1009, path: "\u7279\u6b8a\u7528\u5730\\\u6cb3\u6ee8\u6218\u573a", rect: [RX0, RY0, RX1, RY1], region: [RX0, RY0] },
  giu: [vao, vao2],
};
const jmoEntry = { gw: GW, gh: GH, cw: CW, ch: CH, obs: Buffer.from(obsBytes).toString("base64"), nhay: Buffer.from(nhayBytes).toString("base64"), an: Buffer.from(anBytes).toString("base64") };
const mapJsonPath = path.join(VL_ROOT, "assets/web/map/map.json");
const mapJson = JSON.parse(fs.readFileSync(mapJsonPath, "utf8"));
mapJson.maps["1009"] = mapEntry;
mapJson.jmo["1009"] = jmoEntry;
const zObj = { id: 1009, n: "Khu vực câu cá", map: "1009", jmo: "1009", kind: "thành", vao, hoiSinh: vao };
const zIdx = mapJson.zones.findIndex((z) => z.id === 1009);
if (zIdx >= 0) mapJson.zones[zIdx] = zObj; else mapJson.zones.push(zObj);
fs.writeFileSync(mapJsonPath, JSON.stringify(mapJson));
const mapNpcsPath = path.join(VL_ROOT, "assets/data/mapnpcs.json");
const mapNpcs = JSON.parse(fs.readFileSync(mapNpcsPath, "utf8"));
for (const [i, g] of giun.entries()) talk.push({ name: "Giun Đất", res: giunRes, kind: "talk", x: g[0] * 32, y: g[1] * 32, script: "cc:giun:" + i });
mapNpcs.maps["1009"] = { talk, mobs: [] };
fs.writeFileSync(mapNpcsPath, JSON.stringify(mapNpcs));
fs.writeFileSync(path.join(VL_ROOT, "assets/data/cauca-1009.json"), JSON.stringify({ format: "cauca-1009", nguon: "script/global/pgaming/cauca + gather_pos.txt", toaDo: "ô bản đồ PC (điểm ảnh / 32)", gcc, giun, cong, banKinh: 10, vao, vao2 }));
console.log("Saved map.json, mapnpcs.json, cauca-1009.json");
