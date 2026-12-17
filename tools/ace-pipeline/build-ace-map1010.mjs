// Dựng bản đồ Hội Quán Võ Lâm (Map 1010 — map_kiemthe/changgemen) 1:1 từ CLIEN_ACEV5 + Jxser_ACEV5:
// - Render toàn bộ lớp nền (Ground.dat: KSPRCrunode + KSPRCoverGroundObj + vật nằm ngang) từ Region_C.dat + map_element + PAKs
//   thành 11x8 ô ảnh sắc nét 768x768 PNG tại assets/web/map/full/1010/{tx}_{ty}.png (8448x6144, scale=0.75)
// - Trích xuất toàn bộ lớp vật che (BuildinObj.Dat: nhà, tường, cây, tre, cầu, bia đá...) ra full/1010/o/*.png + objects.json
// - Dựng lưới vật cản chuẩn 1:1 (column-major nTempTable[cx][cy], offset=52 theo KRegion.cpp:589) + nhay + an
// - Trích xuất toàn bộ 49 NPC bản PC từ hoiquannpc.lua + hoiquanvolam/*.lua đúng tọa độ PC & đúng chức năng ACEV5
// Chạy: d:\PROJECT\JXOFFLINE\node\node.exe d:\PROJECT\JXOFFLINE\tools\ace-pipeline\build-ace-map1010.mjs

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const VL_ROOT = "d:/PROJECT/JXOFFLINE";
const CLIENT_ROOT = "d:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const CLIEN_MAP_DIR = path.join(CLIENT_ROOT, "maps/map_kiemthe");
const CLIEN_REG_DIR = path.join(CLIEN_MAP_DIR, "changgemen");
const EXTRACT_ROOT = "C:/Users/empty/.gemini/antigravity/brain/cd730b39-c322-4ac0-8c83-87d73d7ac9fe/scratch/hq_extract/jxser/server1";
const SERVER_REG_DIR = path.join(EXTRACT_ROOT, "maps/map_kiemthe/changgemen");
const HQ_NPC_LUA = path.join(EXTRACT_ROOT, "script/global/mel/npc/hoiquannpc.lua");
const HQ_DIR = path.join(EXTRACT_ROOT, "script/global/mel/npc/hoiquanvolam");

const RX0 = 93, RY0 = 97, RX1 = 114, RY1 = 112;
const REG_W = RX1 - RX0 + 1; // 22
const REG_H = RY1 - RY0 + 1; // 16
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

const OUT_DIR = path.join(VL_ROOT, "assets/web/map/full/1010");
const OBJ_DIR = path.join(OUT_DIR, "o");
fs.mkdirSync(OBJ_DIR, { recursive: true });
fs.copyFileSync(path.join(CLIEN_MAP_DIR, "changgemen24.jpg"), path.join(OUT_DIR, "mini.jpg"));

// --- 1. PAK reader (g_FileName2Id + UCL NRV2B/2D) ---
function gFileName2Id(p) {
  let s = p.replace(/\//g, "\\").toLowerCase();
  if (!s.startsWith("\\")) s = "\\" + s;
  let id = 0;
  for (let i = 0; i < s.length; i++) {
    id = (id + (i + 1) * s.charCodeAt(i)) % 0x8000000b;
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
let regCLoaded = 0, obsLoaded = 0, walkableCells = 0, blockedCells = 0, missingSpr = 0;

for (let ry = RY0; ry <= RY1; ry++) {
  const vName = "v_" + String(ry).padStart(3, "0");
  for (let rx = RX0; rx <= RX1; rx++) {
    const rName = String(rx).padStart(3, "0");
    const cPath = path.join(CLIEN_REG_DIR, vName, rName + "_Region_C.dat");
    const sPath = path.join(SERVER_REG_DIR, vName, rName + "_region_s.dat");
    const cBuf = fs.existsSync(cPath) ? fs.readFileSync(cPath) : null;
    const sBuf = fs.existsSync(sPath) ? fs.readFileSync(sPath) : null;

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

    if (!cBuf || !cSec) continue;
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

// Xuất 11x8 ô nền 768x768 PNG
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

// --- 5. Map toàn bộ 49 NPC bản PC đúng script tính năng ACEV5 ---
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

const SCRIPT_MAP = {
  "nganlinhnhi.lua": "hq:shop:191",
  "hongduyenmuoi.lua": "hq:shop:192",
  "nguvinhthan.lua": "hq:shop:193",
  "thiethuyettuong.lua": "hq:shop:194",
  "thietmahung.lua": "hq:shop:195",
  "vanphapvodanh.lua": "hq:shop:196",
  "vutuyetthan.lua": "hq:vutuyetthan",
  "tuyetdinhvude.lua": "hq:tuyetdinhvude",
  "camtunuong.lua": "hq:camtunuong",
  "thiencolaonhan.lua": "hq:thiencolaonhan",
  "xaphu.lua": "hq:xaphu",
  "ruongchuado.lua": "hq:ruong",
  "ruongchuado2.lua": "hq:ruong",
  "hanhailinhy.lua": "hq:linhy",
  "hainguyettau.lua": "hq:taphoa",
  "tramhaithietsu.lua": "hq:thoren",
  "volamtruyennhan.lua": "hq:volamtruyennhan",
  "chanvuton.lua": "hq:chanvuton",
  "kimcauthanh.lua": "hq:kimcauthanh",
  "thiendienquan.lua": "hq:thiendienquan",
  "dieulongsu.lua": "hq:dieulongsu",
  "ngunguyensu.lua": "hq:ngunguyensu",
  "tranvutuong.lua": "hq:tranvutuong",
  "lanhngaothan.lua": "hq:lanhngaothan",
};
const PHAI_MAP = {
  thieulam: "hq:phai:shaolin", thienvuong: "hq:phai:tianwang", duongmon: "hq:phai:tangmen",
  ngudoc: "hq:phai:wudu", ngamy: "hq:phai:emei", thuyyen: "hq:phai:cuiyan",
  caibang: "hq:phai:gaibang", thiennhan: "hq:phai:tianren", vodang: "hq:phai:wudang", conlon: "hq:phai:kunlun",
};

const talk = [];
const seenPos = new Set();
function pushNpc(npcId, tx, ty, name, scriptKey, kind = "talk") {
  const x = tx * 32, y = ty * 32;
  const wx = (x - RX0 * 512) * SCALE, wy = ((y - RY0 * 1024) / 2) * SCALE;
  if (wx < 0 || wx > MAP_W || wy < 0 || wy > MAP_H) return;
  const posKey = `${tx}_${ty}_${name}`;
  if (seenPos.has(posKey)) return;
  seenPos.add(posKey);
  talk.push({ name, res: npcResById[npcId] || "passerby001", kind, x, y, script: scriptKey });
}

{
  const txt = tcvn3BufToUtf8(fs.readFileSync(HQ_NPC_LUA));
  const re = /\{\s*(\d+)\s*,\s*\d+\s*,\s*\d+\s*,\s*1010\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*\d+\s*,\s*"([^"]+)"\s*,\s*\d+\s*,\s*"([^"]+)"\s*\}/g;
  let m;
  while ((m = re.exec(txt)) !== null) {
    const npcId = +m[1], tx = +m[2], ty = +m[3], name = m[4].trim(), luaPath = m[5].toLowerCase();
    let sc = "hq:info";
    if (luaPath.includes("seasonnpc")) sc = "hq:datau";
    else if (luaPath.includes("nieshichen")) sc = "hq:nhiepthitran";
    else if (luaPath.includes("lequan")) sc = "hq:lequan";
    else if (luaPath.includes("tientrang")) sc = "hq:tientrang";
    else if (luaPath.includes("south_boatman")) sc = "hq:phonglangdo";
    else {
      const base = luaPath.split(/[\\/]/).pop();
      if (SCRIPT_MAP[base]) sc = SCRIPT_MAP[base];
      else {
        const pm = /chuongmoncacphai[\\/]+([a-z]+)\.lua/.exec(luaPath);
        if (pm && PHAI_MAP[pm[1]]) sc = PHAI_MAP[pm[1]];
      }
    }
    pushNpc(npcId, tx, ty, name, sc);
  }
}
{
  const files = fs.readdirSync(HQ_DIR).filter((f) => f.endsWith(".lua")).sort();
  for (const fn of files) {
    if (fn === "xaphu2.lua" || fn === "ruongchuado3.lua") continue;
    const txt = tcvn3BufToUtf8(fs.readFileSync(path.join(HQ_DIR, fn)));
    if (!/\b1010\b/.test(txt)) continue;
    const idM = /local\s+npcID\s*=\s*\(?(\d+)\)?/.exec(txt);
    const nameM = /local\s+npcName\s*=\s*"([^"]+)"/.exec(txt);
    if (!idM || !nameM) continue;
    const tblM = /tb_npc_hotro\s*=\s*\{([\s\S]*?)\n\s*\}/.exec(txt);
    if (!tblM) continue;
    const coords = [...tblM[1].matchAll(/\{\s*(\d+)\s*,\s*(\d+)\s*\}/g)];
    const sc = SCRIPT_MAP[fn] || "hq:info";
    for (const c of coords) pushNpc(+idM[1], +c[1], +c[2], nameM[1].trim(), sc);
  }
}

const rawVaoX = (1654 * 32 - RX0 * 512) * SCALE;
const rawVaoY = ((3365 * 32 - RY0 * 1024) / 2) * SCALE;
const vao = nearestWalkableWeb(rawVaoX, rawVaoY);
console.log("Spawn point verified walkable:", vao, "| Total NPCs:", talk.length);

// --- 6. Cập nhật map.json + full/index.json + mapnpcs.json ---
const mapEntry = {
  name: "Hội Quán Võ Lâm",
  w: MAP_W,
  h: MAP_H,
  tiles: { dir: "full/1010/", size: TILE, nx: NX, ny: NY, n: NX * NY, ext: ".png" },
  objects: "full/1010/objects.json",
  jmo: "1010",
  zones: [1010],
  mini: { file: "full/1010/mini.jpg", w: 704, h: 512 },
  client: { id: 1010, path: "map_kiemthe\\changgemen", rect: [RX0, RY0, RX1, RY1], region: [RX0, RY0] },
  giu: [vao],
};
const jmoEntry = {
  gw: GW,
  gh: GH,
  cw: CW,
  ch: CH,
  obs: Buffer.from(obsBytes).toString("base64"),
  nhay: Buffer.from(nhayBytes).toString("base64"),
  an: Buffer.from(anBytes).toString("base64"),
};
const mapJsonPath = path.join(VL_ROOT, "assets/web/map/map.json");
const mapJson = JSON.parse(fs.readFileSync(mapJsonPath, "utf8"));
mapJson.maps["1010"] = mapEntry;
mapJson.jmo["1010"] = jmoEntry;
const zIdx = mapJson.zones.findIndex((z) => z.id === 1010);
const zObj = { id: 1010, n: "Hội Quán Võ Lâm", map: "1010", jmo: "1010", kind: "thành", vao, hoiSinh: vao };
if (zIdx >= 0) mapJson.zones[zIdx] = zObj; else mapJson.zones.push(zObj);
fs.writeFileSync(mapJsonPath, JSON.stringify(mapJson));

const mapNpcsPath = path.join(VL_ROOT, "assets/data/mapnpcs.json");
const mapNpcs = JSON.parse(fs.readFileSync(mapNpcsPath, "utf8"));
mapNpcs.maps["1010"] = { talk, mobs: [] };
fs.writeFileSync(mapNpcsPath, JSON.stringify(mapNpcs));
console.log("Saved map.json & mapnpcs.json successfully!");
