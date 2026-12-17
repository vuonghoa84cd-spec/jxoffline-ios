// Giải nén icon .spr còn thiếu của ACEV5 (ưu tiên file loose trong CLIEN_ACEV5, sau đó đọc từ data/*.pak)
// và chuyển frame 0 của .spr sang .png lưu vào assets/web/icon/.
// Chạy: d:\PROJECT\JXOFFLINE\node\node.exe d:\PROJECT\JXOFFLINE\tools\ace-pipeline\extract-ace-icons.mjs

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const CLIENT_ROOT = "d:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const VL_ROOT = "d:/PROJECT/JXOFFLINE";
const ICON_ROOT = path.join(VL_ROOT, "assets/web/icon");

// --- 1. JX1 PAK Hash (g_FileName2Id) ---
function gFileName2Id(p) {
  let s = p.replace(/\//g, "\\").toLowerCase();
  if (!s.startsWith("\\")) s = "\\" + s;
  let id = 0;
  for (let i = 0; i < s.length; i++) {
    id = (id + (i + 1) * s.charCodeAt(i)) % 0x8000000b;
    id = (Math.imul(id, 0xffffffef)) >>> 0;
  }
  return (id ^ 0x12345678) >>> 0;
}

// --- 2. UCL NRV2B / NRV2D Decompressor (dùng trong .pak của JX1) ---
function uclDecompress(src, dstLen, is2D = false) {
  const dst = Buffer.alloc(dstLen);
  let ilen = 0, olen = 0, bb = 0, bc = 0, lastMOff = 1, guard = 0, maxGuard = dstLen * 8 + 1024;
  const getBit = () => {
    if (bc === 0) {
      if (ilen >= src.length) return -1;
      bb = src[ilen++];
      bc = 8;
    }
    bc--;
    return (bb >>> bc) & 1;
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
      if (mOff === 2) {
        mOff = lastMOff;
      } else {
        if (ilen >= src.length) break;
        mOff = (mOff - 3) * 256 + src[ilen++] + 1;
        if (mOff === 0xffffffff || mOff <= 0) break;
        lastMOff = mOff;
      }
      const ml1 = getBit(), ml2 = getBit();
      if (ml1 < 0 || ml2 < 0) break;
      let mLen = ml1 * 2 + ml2;
      if (mLen === 0) {
        mLen++;
        let l2 = 0;
        do {
          const b1 = getBit(); if (b1 < 0 || ++l2 > 32) return dst;
          mLen = mLen * 2 + b1;
        } while (getBit() === 0);
        mLen += 2;
      }
      mLen += (mOff > 0xd00 ? 1 : 0);
      for (let i = 0; i <= mLen && olen < dstLen; i++) {
        dst[olen] = olen >= mOff ? dst[olen - mOff] : 0;
        olen++;
      }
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
      if (mOff === 2) {
        mOff = lastMOff;
        mLen = getBit(); if (mLen < 0) break;
      } else {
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
        mLen++;
        let l2 = 0;
        do {
          const b1 = getBit(); if (b1 < 0 || ++l2 > 32) return dst;
          mLen = mLen * 2 + b1;
        } while (getBit() === 0);
        mLen += 2;
      }
      mLen += (mOff > 0x500 ? 1 : 0);
      for (let i = 0; i <= mLen && olen < dstLen; i++) {
        dst[olen] = olen >= mOff ? dst[olen - mOff] : 0;
        olen++;
      }
    }
  }
  return dst;
}

// --- 3. Load PAK index từ package.ini ---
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
    const count = hdr.readUInt32LE(4);
    const indexOff = hdr.readUInt32LE(8);
    const idxBuf = Buffer.alloc(count * 16);
    fs.readSync(fd, idxBuf, 0, count * 16, indexOff);
    const map = new Map();
    for (let i = 0; i < count; i++) {
      const o = i * 16;
      const id = idxBuf.readUInt32LE(o);
      const off = idxBuf.readUInt32LE(o + 4);
      const size = idxBuf.readUInt32LE(o + 8);
      const csize = idxBuf.readUInt32LE(o + 12);
      map.set(id, { off, size, csize });
    }
    paks.push({ name: m[1], fd, map });
  }
  return paks;
}

function readFromPaks(paks, relPath) {
  const id = gFileName2Id(relPath);
  for (const pk of paks) {
    const e = pk.map.get(id);
    if (!e) continue;
    const method = (e.csize >>> 24) & 0xff;
    const rawLen = e.csize & 0x00ffffff;
    if (rawLen === 0 || e.size === 0 || e.size > 16 * 1024 * 1024) continue;
    const buf = Buffer.alloc(rawLen);
    fs.readSync(pk.fd, buf, 0, rawLen, e.off);
    if (method === 0) return buf;
    if (method === 1 || method === 0x20 || method === 0x21) return uclDecompress(buf, e.size, false);
    if (method === 2 || method === 0x22) return uclDecompress(buf, e.size, true);
  }
  return null;
}

// --- 4. Decode SPR frame 0 -> RGBA ---
function decodeSprFrame0(buf) {
  if (!buf || buf.length < 32 || buf.toString("ascii", 0, 4) !== "SPR\0") return null;
  const frames = buf.readUInt16LE(12);
  const colors = buf.readUInt16LE(14);
  if (!frames || !colors || colors > 256) return null;
  const palOff = 32;
  const pal = new Uint8Array(colors * 3);
  for (let i = 0; i < colors; i++) {
    pal[i * 3] = buf[palOff + i * 3];
    pal[i * 3 + 1] = buf[palOff + i * 3 + 1];
    pal[i * 3 + 2] = buf[palOff + i * 3 + 2];
  }
  const tblOff = palOff + colors * 3;
  const fOff = buf.readUInt32LE(tblOff);
  const dataStart = tblOff + frames * 8 + fOff;
  if (dataStart + 8 > buf.length) return null;
  const fw = buf.readUInt16LE(dataStart);
  const fh = buf.readUInt16LE(dataStart + 2);
  if (!fw || !fh || fw > 512 || fh > 512) return null;
  const rgba = Buffer.alloc(fw * fh * 4);
  let pos = dataStart + 8, px = 0, total = fw * fh;
  while (px < total && pos + 1 < buf.length) {
    const cnt = buf[pos++];
    const alpha = buf[pos++];
    if (alpha === 0) {
      px += cnt;
    } else {
      for (let i = 0; i < cnt && px < total && pos < buf.length; i++, px++) {
        const ci = buf[pos++];
        const o = px * 4;
        rgba[o] = pal[ci * 3];
        rgba[o + 1] = pal[ci * 3 + 1];
        rgba[o + 2] = pal[ci * 3 + 2];
        rgba[o + 3] = alpha;
      }
    }
  }
  return { w: fw, h: fh, rgba };
}

// --- 5. Minimal PNG Encoder (RGBA -> PNG Buffer) ---
const CRC_TBL = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TBL[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TBL[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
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
function encodePng(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0;
    rgba.copy(raw, y * (1 + w * 4) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
}

// --- Main ---
const ace = JSON.parse(fs.readFileSync(path.join(VL_ROOT, "assets/data/ace-items.json"), "utf8"));
const needed = new Set();
for (const it of Object.values(ace.items)) {
  if (it.ic && it.ic.startsWith("spr:")) needed.add(it.ic.slice(4));
}

console.log("Loading PAK index from CLIEN_ACEV5...");
const paks = loadPaks();
console.log("Loaded", paks.length, "PAK files.");

let okLoose = 0, okPak = 0, fail = 0;
for (const rel of needed) {
  const noSpr = rel.replace(/^spr\//i, "");
  const outPng = path.join(ICON_ROOT, noSpr.replace(/\.spr$/i, ".png"));
  if (fs.existsSync(outPng)) { okLoose++; continue; }
  let buf = null, fromLoose = false;
  const loosePath = path.join(CLIENT_ROOT, rel);
  if (fs.existsSync(loosePath)) {
    buf = fs.readFileSync(loosePath);
    fromLoose = true;
  } else {
    buf = readFromPaks(paks, rel);
  }
  const img = decodeSprFrame0(buf);
  if (!img) { fail++; continue; }
  fs.mkdirSync(path.dirname(outPng), { recursive: true });
  fs.writeFileSync(outPng, encodePng(img.w, img.h, img.rgba));
  if (fromLoose) okLoose++; else okPak++;
}
for (const pk of paks) fs.closeSync(pk.fd);
console.log("Done! Extracted icons:", { okLoose, okPak, fail, total: needed.size });
