// Đổi icon .spr của ace-items.json (ic "spr:...", ~1.241 món: Giun Đất, đồ Hoàng Kim, vật phẩm sự kiện...) ra PNG trong assets/web/icon:
// đọc SPR từ CLIEN_ACEV5 (file rời hoặc PAK, băm g_FileName2Id signed char cho tên GBK), khung 0 -> PNG RGBA. Tên GBK bị build-ace-items đọc
// qua TCVN3 thành chữ lạ: dò lại tên gốc từ các bảng settings/item/004/*.txt (latin1). Ghi assets/web/icon/spr-map.json (spr -> png) để
// build-ace-items.mjs dùng lại, rồi sửa ic trong ace-items.json. Chạy: node build-ace-icons-spr.mjs (VL_ROOT / CLIENT_ROOT đổi gốc)
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const VL_ROOT = process.env.VL_ROOT || "d:/PROJECT/JXOFFLINE";
const CLIENT_ROOT = process.env.CLIENT_ROOT || "d:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const SCALE = 0.75;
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
  const ten = ini.split(/\r?\n/).map((l) => (/^\d+=(.+\.pak)\s*$/i.exec(l.trim()) || [])[1]).filter(Boolean);
  // thêm các .pak có trong data/ mà package.ini không nạp (dmjx01..06 ... — icon vật phẩm sự kiện nằm ở đó), xếp sau cùng
  for (const f of fs.readdirSync(path.join(CLIENT_ROOT, "data"))) if (/\.pak$/i.test(f) && !ten.some((t) => t.toLowerCase() === f.toLowerCase())) ten.push(f);
  for (const tp of ten) {
    const m = [0, tp];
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
  const lc = LOOSE().get(norm.trim().toLowerCase()); if (lc) return fs.readFileSync(lc); // ổ phân biệt hoa thường: tra không phân biệt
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


let _loose = null;
function LOOSE() {
  if (_loose) return _loose; _loose = new Map();
  const di = (d, rel) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const r = rel + e.name; if (e.isDirectory()) di(path.join(d, e.name), r + "/"); else if (/\.spr$/i.test(e.name)) _loose.set(r.toLowerCase(), path.join(d, e.name)); } };
  try { di(path.join(CLIENT_ROOT, "spr"), "spr/"); } catch {}
  return _loose;
}
const paks = loadPaks();
const ITEM_DIR = path.join(CLIENT_ROOT, "settings/item/004");
const raw = new Map(); // tên đã qua TCVN3 (như ace-items) -> tên gốc latin1
for (const f of fs.readdirSync(ITEM_DIR).filter((f) => /\.txt$/i.test(f))) {
  const t = fs.readFileSync(path.join(ITEM_DIR, f), "latin1");
  for (const m of t.matchAll(/\\?spr\\[^\t"\r\n]+?\.spr/gi)) {
    const r = m[0].replace(/^\\+/, "");
    const dec = tcvn3BufToUtf8(Buffer.from(r, "latin1")).replace(/\\/g, "/");
    if (!raw.has(dec)) raw.set(dec, r);
  }
}
const ICON = path.join(VL_ROOT, "assets/web/icon");
const mapPath = path.join(ICON, "spr-map.json");
const sprMap = fs.existsSync(mapPath) ? JSON.parse(fs.readFileSync(mapPath, "utf8")) : {};
const aPath = path.join(VL_ROOT, "assets/data/ace-items.json");
const A = JSON.parse(fs.readFileSync(aPath, "utf8"));
let ok = 0, miss = 0; const thieu = new Set();
for (const x of Object.values(A.items)) {
  if (typeof x.ic !== "string" || !x.ic.startsWith("spr:")) continue;
  const norm = x.ic.slice(4);
  if (sprMap[norm]) { x.ic = sprMap[norm]; ok++; continue; }
  const r = raw.get(norm) || norm.trim().replace(/\//g, "\\");
  const f = getSprFrame(paks, r, 0);
  if (!f || !f.w || !f.h) { miss++; thieu.add(norm); continue; }
  const ascii = /^[\x20-\x7e]+$/.test(norm);
  const rel = ascii ? norm.replace(/^spr\//i, "").replace(/\.spr$/i, ".png").toLowerCase() : "item/ace-gbk/" + crypto.createHash("md5").update(r, "latin1").digest("hex").slice(0, 12) + ".png";
  fs.mkdirSync(path.dirname(path.join(ICON, rel)), { recursive: true });
  fs.writeFileSync(path.join(ICON, rel), encodePng(f.w, f.h, f.rgba, 4));
  sprMap[norm] = rel; x.ic = rel; ok++;
}
fs.writeFileSync(mapPath, JSON.stringify(sprMap));
fs.writeFileSync(aPath, JSON.stringify(A));
console.log("icon đổi được", ok, "| không tìm thấy spr", miss, [...thieu].slice(0, 15));
