// Dựng 1 bản đồ hang động PC (CLIEN_ACEV5) thành bản đồ ô 768 cho web — dùng cho 15 động Hành Hiệp Giang Hồ (1031..1045). Tách từ
// build-ace-map1009.mjs: rect lấy từ <path>.wor, mini map = <path>24.jpg (phủ đúng rect .wor), vật cản Region_C (mục dài 0 = chặn).
// Chạy: MAP_ID=<mã bản đồ PC> KEY=<khóa map.json, vd hh71> NAME="<tên>" node build-ace-mapcave.mjs (VL_ROOT / CLIENT_ROOT như build-ace-map1009)
// Chỉ ghi map.json maps[KEY] + jmo[KEY] (không sửa zones) — bao-loan.js / build-ace-baoloan.mjs gắn zone 1031..1045 vào KEY.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const VL_ROOT = process.env.VL_ROOT || "d:/PROJECT/JXOFFLINE";
const CLIENT_ROOT = process.env.CLIENT_ROOT || "d:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const MAP_ID = +process.env.MAP_ID, KEY = process.env.KEY || "hh" + MAP_ID, NAME = process.env.NAME || "Bản đồ " + MAP_ID;
const SCALE = 0.75;
const COS30 = 0.8660254037844386;
const TILE = 768;
const CW = 24, CH = 12;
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
// đường dẫn GBK của bản đồ trong settings/maplist.ini
const MAP_PATH = (() => { for (const ln of fs.readFileSync(path.join(CLIENT_ROOT, "settings/maplist.ini"), "latin1").split(/\r?\n/)) { const m = /^(\d+)=(.+)$/.exec(ln.trim()); if (m && +m[1] === MAP_ID) return m[2]; } throw new Error("Không có bản đồ " + MAP_ID + " trong maplist.ini"); })();
const MAP_REL = "maps\\" + MAP_PATH;
const worTxt = (readFromClient(paks, MAP_REL + ".wor") || Buffer.alloc(0)).toString("latin1");
const rectM = /rect=(-?\d+),(-?\d+),(-?\d+),(-?\d+)/i.exec(worTxt);
if (!rectM) throw new Error("Không đọc được " + MAP_REL + ".wor");
const [RX0, RY0, RX1, RY1] = rectM.slice(1).map(Number);
const REG_W = RX1 - RX0 + 1, REG_H = RY1 - RY0 + 1;
const MAP_W = REG_W * 384, MAP_H = REG_H * 384;
const NX = Math.ceil(MAP_W / TILE), NY = Math.ceil(MAP_H / TILE);
const GW = REG_W * 16, GH = REG_H * 32;
const OUT_DIR = path.join(VL_ROOT, "assets/web/map/full/" + KEY);
const OBJ_DIR = path.join(OUT_DIR, "o");
fs.mkdirSync(OBJ_DIR, { recursive: true });
console.log("Map", MAP_ID, new TextDecoder("gbk").decode(Buffer.from(MAP_PATH, "latin1")), "rect", RX0, RY0, RX1, RY1);
let MINI = null;
{ const mj = readFromClient(paks, MAP_REL + "24.jpg"); if (mj) { fs.writeFileSync(path.join(OUT_DIR, "mini.jpg"), mj); MINI = { w: mj.readUInt16BE(mj.indexOf(Buffer.from([0xff, 0xc0])) + 7), h: mj.readUInt16BE(mj.indexOf(Buffer.from([0xff, 0xc0])) + 5) }; } else console.warn("thiếu mini map"); }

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
        else { missingSpr++; (globalThis.__ms ||= new Set()).add(nm + "#" + fr); }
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

if (process.env.VA === "1") {
  // region không có nền (thiếu trong PAK hoặc Ground.dat rỗng — 1 ô nước giữa hồ): 4 phía đều có nền thì vá bằng region bên trái (hang động: tắt — vùng đen là vách)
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
    tileBuf.fill(0); // ô rìa (bản đồ không chia hết 768): phần thừa để đen
    const cw = Math.min(TILE, MAP_W - tx * TILE);
    for (let y = 0; y < TILE && ty * TILE + y < MAP_H; y++) {
      const srcOff = ((ty * TILE + y) * MAP_W + tx * TILE) * 3;
      tileBuf.set(groundRgb.subarray(srcOff, srcOff + cw * 3), y * TILE * 3);
    }
    fs.writeFileSync(path.join(OUT_DIR, `${tx}_${ty}.png`), encodePng(TILE, TILE, tileBuf, 3));
  }
}
fs.writeFileSync(path.join(OUT_DIR, "objects.json"), JSON.stringify({ imgs: objImgs, objs: objList }));
for (const pk of paks) { try { fs.closeSync(pk.fd); } catch {} }
console.log(`Rendered ${NX}x${NY} crisp 768x768 tiles + ${objImgs.length} unique object PNGs (${objList.length} placements) | regC=${regCLoaded}, obs=${obsLoaded}, walk=${walkableCells}, block=${blockedCells}, missSpr=${missingSpr}`);

if (process.env.DBG) { console.log([...(globalThis.__ms || [])].slice(0, 12).map((s) => new TextDecoder("gbk").decode(Buffer.from(s, "latin1"))).join("\n"), (globalThis.__ms || new Set()).size); process.exit(0); }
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

// --- 5. Ghi map.json (maps[KEY] + jmo[KEY]) ---
const mapEntry = {
  name: NAME, w: MAP_W, h: MAP_H,
  tiles: { dir: `full/${KEY}/`, size: TILE, nx: NX, ny: NY, n: NX * NY, ext: ".png" },
  objects: `full/${KEY}/objects.json`, jmo: KEY, zones: [],
  ...(MINI ? { mini: { file: `full/${KEY}/mini.jpg`, w: MINI.w, h: MINI.h } } : {}),
  client: { id: MAP_ID, path: new TextDecoder("gbk").decode(Buffer.from(MAP_PATH, "latin1")), rect: [RX0, RY0, RX1, RY1], region: [RX0, RY0] },
};
const jmoEntry = { gw: GW, gh: GH, cw: CW, ch: CH, obs: Buffer.from(obsBytes).toString("base64"), nhay: Buffer.from(nhayBytes).toString("base64")}; // hang động: không có khu an toàn (1009 / thành mới có jmo.an)
const mapJsonPath = path.join(VL_ROOT, "assets/web/map/map.json");
const mapJson = JSON.parse(fs.readFileSync(mapJsonPath, "utf8"));
mapEntry.zones = (mapJson.maps[KEY] && mapJson.maps[KEY].zones) || [];
mapJson.maps[KEY] = mapEntry;
mapJson.jmo[KEY] = jmoEntry;
fs.writeFileSync(mapJsonPath, JSON.stringify(mapJson));
// điểm đi được (tọa độ web) — để đặt quái / cổng: ghi kèm walk.json nhỏ cho build-ace-baoloan.mjs
fs.writeFileSync(path.join(OUT_DIR, "info.json"), JSON.stringify({ id: MAP_ID, key: KEY, rect: [RX0, RY0, RX1, RY1], w: MAP_W, h: MAP_H, gw: GW, gh: GH, mini: MINI }));
console.log("Saved map.json", KEY, MAP_W, "x", MAP_H);
if (process.env.DBG) console.log([...(globalThis.__ms||[])].slice(0,15).map(s=>new TextDecoder("gbk").decode(Buffer.from(s,"latin1"))).join("\n"), (globalThis.__ms||new Set()).size);
