// Shared read-only helper library for extracting assets/data from C:\Users\empty\Downloads\Other\JXRUST.
// STRICTLY READ-ONLY against JXRUST — all TSV and Lua overlays are applied in memory only.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { tcvn3BufToUtf8 } from "../ace-pipeline/tcvn3.mjs";

export const JXRUST_ROOT = "C:/Users/empty/Downloads/Other/JXRUST";
export const JXRUST_CHUNG = path.join(JXRUST_ROOT, "Source/chung");
export const JXRUST_SUA = path.join(JXRUST_CHUNG, "sua");
export const JXRUST_CHIEU = path.join(JXRUST_CHUNG, "chieu");
export const JXRUST_HINH = path.join(JXRUST_CHUNG, "hinh/Client");
export const ACE_CLIENT_ROOT = "D:/PROJECT/ACE_WEB/CLIEN_ACEV5";
export const VIBE_CLIENT_ROOT = "D:/4. GAMES/VLTKOFFLINE/JX_OFFLINE_VIBECODE/Client"; // STRICTLY READ-ONLY
export const NODE_ROOT = "D:/PROJECT/JXOFFLINE";

const GB_DEC = new TextDecoder("gb18030");
export function decodeGb18030(buf) {
  return GB_DEC.decode(buf);
}
export function tcvn3Str(buf) {
  return tcvn3BufToUtf8(buf);
}

// ---- 1. Kingsoft g_FileName2Id (hash raw GBK/Latin1 bytes BEFORE any encoding conversion!) ----
export function gFileName2IdBytes(buf) {
  let id = 0;
  for (let i = 0; i < buf.length; i++) {
    const c = buf[i] > 127 ? buf[i] - 256 : buf[i];
    id = (id + (i + 1) * c) % 0x8000000b;
    if (id < 0) id += 0x8000000b;
    id = Math.imul(id, 0xffffffef) >>> 0;
  }
  return (id ^ 0x12345678) >>> 0;
}

export function gFileName2IdFromBytes(rawBuf) {
  const buf = Buffer.from(rawBuf);
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] >= 0x81) { i++; continue; }
    if (buf[i] >= 0x41 && buf[i] <= 0x5a) buf[i] += 32;
    else if (buf[i] === 0x2f) buf[i] = 0x5c; // '/' -> '\\'
  }
  return gFileName2IdBytes(buf);
}

export function gFileName2Id(p) {
  let norm = String(p || "");
  if (!norm.startsWith("\\") && !norm.startsWith("/")) norm = "\\" + norm;
  return gFileName2IdFromBytes(Buffer.from(norm, "latin1"));
}

// ---- 2. JXRUST JXGOI1 (.goi) reader ----
export function openGoi(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.subarray(0, 8).toString("ascii") !== "JXGOI1\0\0") {
    throw new Error(`Not a valid JXGOI1 archive: ${filePath}`);
  }
  const count = buf.readUInt32LE(8);
  const idxOff = Number(buf.readBigUInt64LE(12));
  const namesOff = Number(buf.readBigUInt64LE(20));
  const byPath = new Map();
  const byGb = new Map();
  const byId = new Map();
  const rows = [];
  for (let i = 0; i < count; i++) {
    const o = idxOff + i * 28;
    const id = buf.readUInt32LE(o);
    const offset = Number(buf.readBigUInt64LE(o + 4));
    const size = buf.readUInt32LE(o + 12);
    const packed = buf.readUInt32LE(o + 16);
    const nameOff = buf.readUInt32LE(o + 20);
    const nameLen = buf.readUInt16LE(o + 24);
    const isZstd = buf[o + 26] !== 0;
    const nameBuf = buf.subarray(namesOff + nameOff, namesOff + nameOff + nameLen);
    const key = nameBuf.toString("latin1").toLowerCase();
    const gbName = decodeGb18030(nameBuf);
    const rec = { id, offset, size, packed, isZstd, nameBuf, key, gbName };
    rows.push(rec);
    byId.set(id, rec);
    byPath.set(key, rec);
    byGb.set(gbName.toLowerCase(), rec);
  }
  function decodeRec(rec) {
    if (!rec) return null;
    const raw = buf.subarray(rec.offset, rec.offset + rec.packed);
    return rec.isZstd ? zlib.zstdDecompressSync(raw) : Buffer.from(raw);
  }
  return {
    rows,
    read(p) {
      let norm = String(p || "").replace(/\//g, "\\").toLowerCase();
      if (!norm.startsWith("\\")) norm = "\\" + norm;
      return decodeRec(byPath.get(norm) || byGb.get(norm) || byId.get(gFileName2Id(norm)));
    },
    readByGb(gbPath) {
      let norm = String(gbPath || "").replace(/\//g, "\\").toLowerCase();
      if (!norm.startsWith("\\")) norm = "\\" + norm;
      return decodeRec(byGb.get(norm));
    },
    readByHex(hexName) {
      const nb = Buffer.from(hexName, "hex");
      const key = nb.toString("latin1").toLowerCase();
      return decodeRec(byPath.get(key));
    },
    has(p) {
      let norm = String(p || "").replace(/\//g, "\\").toLowerCase();
      if (!norm.startsWith("\\")) norm = "\\" + norm;
      return byPath.has(norm) || byGb.has(norm);
    },
    listByPrefix(prefix) {
      const p = prefix.replace(/\//g, "\\").toLowerCase();
      return rows.filter((r) => r.key.startsWith(p) || r.gbName.toLowerCase().startsWith(p));
    },
  };
}

// ---- 3. UCL NRV2B / NRV2D decompressor & Kingsoft PACK (.pak) reader ----
export function uclDecompress(src, dstLen, is2D = false) {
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

export function openKingsoftPak(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const fd = fs.openSync(filePath, "r");
  const hdr = Buffer.alloc(32);
  fs.readSync(fd, hdr, 0, 32, 0);
  if (hdr.toString("ascii", 0, 4) !== "PACK") { fs.closeSync(fd); return null; }
  const count = hdr.readUInt32LE(4);
  const indexOff = hdr.readUInt32LE(8);
  const idxBuf = Buffer.alloc(count * 16);
  fs.readSync(fd, idxBuf, 0, count * 16, indexOff);
  const map = new Map();
  for (let i = 0; i < count; i++) {
    const o = i * 16;
    map.set(idxBuf.readUInt32LE(o), {
      off: idxBuf.readUInt32LE(o + 4),
      size: idxBuf.readUInt32LE(o + 8),
      csize: idxBuf.readUInt32LE(o + 12),
    });
  }
  return { name: path.basename(filePath), path: filePath, fd, map, count };
}

export function readPakEntry(pk, e) {
  const method = (e.csize >>> 24) & 0xff;
  const rawLen = e.csize & 0x00ffffff;
  if (rawLen === 0 || e.size === 0 || e.size > 32 * 1024 * 1024) return null;
  const buf = Buffer.alloc(rawLen);
  fs.readSync(pk.fd, buf, 0, rawLen, e.off);
  if (method === 0) return buf;
  if (method === 1 || method === 0x10 || method === 0x20 || method === 0x21) {
    const out = uclDecompress(buf, e.size, false);
    if (method === 0x20 && out.length >= 4 && out.toString("ascii", 0, 4) !== "SPR\0") {
      const out2 = uclDecompress(buf, e.size, true);
      if (out2.length >= 4 && out2.toString("ascii", 0, 4) === "SPR\0") return out2;
    }
    return out;
  }
  if (method === 2 || method === 0x22) return uclDecompress(buf, e.size, true);
  return null;
}

export function loadJxrustPaks({ includeAceFallback = true } = {}) {
  const list = [
    path.join(JXRUST_ROOT, "goi/jx2026_yangmen.pak"),
    path.join(JXRUST_ROOT, "goi/jx2026_xiaoyao.pak"),
    path.join(JXRUST_ROOT, "goi/jx2026_wuhun.pak"),
    path.join(JXRUST_ROOT, "goi-hinh/jx2026_3sets.pak"),
    path.join(JXRUST_ROOT, "goi-hinh/jx2026_extra.pak"),
  ];
  const paks = [];
  for (const fp of list) {
    const pk = openKingsoftPak(fp);
    if (pk) paks.push(pk);
  }
  // Load read-only Vibe Client paks (contains Nghĩa Hiệp armors/weapons & updatejx17/vng00/jxck/jxcuukiem)
  const vibeDataDir = path.join(VIBE_CLIENT_ROOT, "data");
  if (fs.existsSync(vibeDataDir)) {
    const seenV = new Set();
    const prio = [
      "jx2026_yangmen.pak", "jx2026_xiaoyao.pak", "jx2026_wuhun.pak",
      "jx2026_3sets.pak", "jx2026_extra.pak", "updatejx17.pak",
      "vng00.pak", "jxck.pak", "jxcuukiem.pak", "update_ngua.pak", "update_ngua_2.pak",
    ];
    for (const fn of prio) {
      const fp = path.join(vibeDataDir, fn);
      if (fs.existsSync(fp) && !seenV.has(fn.toLowerCase())) {
        seenV.add(fn.toLowerCase());
        const pk = openKingsoftPak(fp);
        if (pk) paks.push(pk);
      }
    }
    for (const f of fs.readdirSync(vibeDataDir)) {
      if (/\.pak$/i.test(f) && !seenV.has(f.toLowerCase())) {
        seenV.add(f.toLowerCase());
        const pk = openKingsoftPak(path.join(vibeDataDir, f));
        if (pk) paks.push(pk);
      }
    }
  }
  if (includeAceFallback && fs.existsSync(path.join(ACE_CLIENT_ROOT, "data"))) {
    const seen = new Set();
    const iniPath = path.join(ACE_CLIENT_ROOT, "package.ini");
    if (fs.existsSync(iniPath)) {
      const ini = fs.readFileSync(iniPath, "latin1");
      for (const line of ini.split(/\r?\n/)) {
        const m = /^\d+=(.+\.pak)\s*$/i.exec(line.trim());
        if (m && !seen.has(m[1].toLowerCase())) {
          seen.add(m[1].toLowerCase());
          const pk = openKingsoftPak(path.join(ACE_CLIENT_ROOT, "data", m[1]));
          if (pk) paks.push(pk);
        }
      }
    }
    for (const f of fs.readdirSync(path.join(ACE_CLIENT_ROOT, "data"))) {
      if (/\.pak$/i.test(f) && !seen.has(f.toLowerCase())) {
        const pk = openKingsoftPak(path.join(ACE_CLIENT_ROOT, "data", f));
        if (pk) paks.push(pk);
      }
    }
  }
  return paks;
}

export function closePaks(paks) {
  for (const pk of paks) {
    try { fs.closeSync(pk.fd); } catch {}
  }
}

export function readSprCascade(paks, rawPathOrBuf, { requireSprMagic = true } = {}) {
  if (!rawPathOrBuf) return null;
  let rawBytes;
  if (Buffer.isBuffer(rawPathOrBuf)) rawBytes = rawPathOrBuf;
  else {
    const s = String(rawPathOrBuf).trim();
    if (!s || s === "Special") return null;
    rawBytes = Buffer.from(s, "latin1");
  }
  const str = rawBytes.toString("latin1");
  const normRel = str.replace(/\\/g, "/").replace(/^\/+/, "");

  // 1. Check JXRUST loose fixed SPRs first (Source/chung/hinh/Client/...)
  const loosePaths = [
    path.join(JXRUST_HINH, normRel),
    /^spr\//i.test(normRel) ? null : path.join(JXRUST_HINH, "spr", normRel),
  ].filter(Boolean);
  for (const lp of loosePaths) {
    if (fs.existsSync(lp)) {
      const b = fs.readFileSync(lp);
      if (!requireSprMagic || (b.length >= 32 && b.toString("ascii", 0, 4) === "SPR\0")) return b;
    }
  }

  // 2. Hash raw bytes directly (preserving GBK multibyte filenames!)
  const makeCandBytes = (prefix, body) => {
    const b = Buffer.concat([Buffer.from(prefix, "latin1"), body]);
    for (let i = 0; i < b.length; i++) {
      if (b[i] >= 0x81) { i++; continue; }
      if (b[i] === 0x2f) b[i] = 0x5c;
    }
    return b;
  };
  let body = rawBytes;
  while (body.length && (body[0] === 0x5c || body[0] === 0x2f)) body = body.subarray(1);
  const cands = [makeCandBytes("\\", body)];
  if (!/^spr[\\/]/i.test(body.subarray(0, 4).toString("latin1"))) {
    cands.push(makeCandBytes("\\spr\\", body));
  }
  // 3. Also try UTF-8 / latin1 exact bytes fallback without slash rewrite
  for (const cb of cands) {
    const id = gFileName2IdFromBytes(cb);
    for (const pk of paks) {
      const e = pk.map.get(id);
      if (!e) continue;
      const out = readPakEntry(pk, e);
      if (!out) continue;
      if (!requireSprMagic || (out.length >= 32 && out.toString("ascii", 0, 4) === "SPR\0")) return out;
    }
  }
  return null;
}

// ---- 4. In-memory TSV patch applicator (Source/chung/sua/*.tsv) ----
export function parseTsvBuf(buf, encoding = "latin1") {
  const txt = buf.toString(encoding);
  const lines = txt.split(/\r?\n/);
  // Trim trailing completely empty lines
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines.map((l) => l.split("\t"));
}

export function applyTsvPatches(rows, matchRe, tsvFiles) {
  let applied = 0;
  for (const fname of tsvFiles) {
    const fp = path.join(JXRUST_SUA, fname);
    if (!fs.existsSync(fp)) continue;
    const lines = fs.readFileSync(fp, "utf8").split(/\r?\n/);
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i]) continue;
      const cols = lines[i].split("\t");
      const tep = cols[0] || "";
      if (!matchRe.test(tep)) continue;
      const dong = parseInt(cols[1], 10);
      const cotStr = cols[2];
      const moi = cols[5] ?? "";
      if (!Number.isFinite(dong) || dong < 0) continue;
      if (cotStr === "*") {
        const newRow = moi.replace(/\u21e5/g, "\t").split("\t");
        rows[dong] = newRow;
        applied++;
      } else {
        const cot = parseInt(cotStr, 10);
        if (!Number.isFinite(cot) || cot < 0) continue;
        while (rows.length <= dong) rows.push([]);
        const row = rows[dong];
        while (row.length <= cot) row.push("");
        row[cot] = moi;
        applied++;
      }
    }
  }
  return applied;
}

// ---- 5. Pure-Node SPR frame-0 -> PNG encoder ----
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
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
export function encodePngRgba(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", zlib.deflateSync(raw, { level: 6 })), pngChunk("IEND", Buffer.alloc(0))]);
}
export function sprFrame0ToPng(buf) {
  if (!buf || buf.length < 32 || buf.toString("ascii", 0, 4) !== "SPR\0") return null;
  const W = buf.readUInt16LE(4), H = buf.readUInt16LE(6);
  const frames = buf.readUInt16LE(12), colors = buf.readUInt16LE(14);
  if (!W || !H || !frames) return null;
  const palOff = 32, tabOff = 32 + colors * 3, data0 = tabOff + frames * 8;
  const fOff = buf.readUInt32LE(tabOff), fLen = buf.readUInt32LE(tabOff + 4);
  const fp = data0 + fOff, end = Math.min(buf.length, fp + fLen);
  if (fp + 8 > end) return null;
  const fw = buf.readUInt16LE(fp), fh = buf.readUInt16LE(fp + 2);
  const fx = buf.readInt16LE(fp + 4), fy = buf.readInt16LE(fp + 6);
  const outW = Math.max(1, W), outH = Math.max(1, H);
  const rgba = Buffer.alloc(outW * outH * 4);
  let p = fp + 8, px = 0, py = 0;
  while (p + 2 <= end && py < fh) {
    const cnt = buf[p++], alp = buf[p++];
    if (alp === 0) { px += cnt; while (px >= fw && fw > 0) { px -= fw; py++; } continue; }
    for (let j = 0; j < cnt && p < end; j++) {
      const ci = buf[p++];
      if (ci < colors && py < fh) {
        const dx = fx + px, dy = fy + py;
        if (dx >= 0 && dx < outW && dy >= 0 && dy < outH) {
          const o = (dy * outW + dx) * 4;
          rgba[o] = buf[palOff + ci * 3];
          rgba[o + 1] = buf[palOff + ci * 3 + 1];
          rgba[o + 2] = buf[palOff + ci * 3 + 2];
          rgba[o + 3] = alp;
        }
      }
      px++;
      if (px >= fw) { px = 0; py++; }
    }
  }
  return encodePngRgba(outW, outH, rgba);
}

export function detectSprBlend(buf) {
  if (!buf || buf.length < 32 || buf.toString("ascii", 0, 4) !== "SPR\0") return "alpha";
  const frames = buf.readUInt16LE(12), colors = buf.readUInt16LE(14);
  const palOff = 32, tabOff = 32 + colors * 3, data0 = tabOff + frames * 8;
  let aFull = 0, aSemi = 0, darkOpaque = 0, blackZero = 0;
  const step = Math.max(1, Math.floor(frames / 6));
  for (let fi = 0; fi < frames; fi += step) {
    if (tabOff + fi * 8 + 8 > buf.length) break;
    const fOff = buf.readUInt32LE(tabOff + fi * 8);
    const fLen = buf.readUInt32LE(tabOff + fi * 8 + 4);
    let p = data0 + fOff + 8, end = Math.min(buf.length, data0 + fOff + fLen);
    while (p + 2 <= end) {
      const cnt = buf[p++], alp = buf[p++];
      if (alp === 0) continue;
      if (alp === 255) aFull += cnt; else aSemi += cnt;
      for (let j = 0; j < cnt && p < end; j++) {
        const ci = buf[p++];
        if (ci >= colors) continue;
        const r = buf[palOff + ci * 3], g = buf[palOff + ci * 3 + 1], b = buf[palOff + ci * 3 + 2];
        const mx = Math.max(r, g, b);
        if (alp >= 200 && mx < 35) darkOpaque++;
        if (alp >= 200 && mx < 10) blackZero++;
      }
    }
  }
  return (aFull > 0 && blackZero > 100 && darkOpaque / aFull > 0.12 && aSemi < aFull * 2.5) ? "add" : "alpha";
}

// ---- 6. Lua SKILLS table + overlay evaluator ----
function SkillExpFunc(Exp0, a, Level, Time, Range) {
  return Math.floor(Exp0 * Math.pow(a, Level - 1) * Time * Range / 2);
}
function Line(x, x1, y1, x2, y2) {
  if (x2 === x1) return y2;
  return (y2 - y1) * (x - x1) / (x2 - x1) + y1;
}
function LineWith8Byte(x, x1, y1, x2, y2) {
  const y1h = Math.floor(y1 / 256), y1l = y1 - y1h * 256;
  const y2h = Math.floor(y2 / 256), y2l = y2 - y2h * 256;
  return Math.floor(Line(x, x1, y1h, x2, y2h)) * 256 + Math.floor(Line(x, x1, y1l, x2, y2l));
}
function Conic(x, x1, y1, x2, y2) {
  if (x1 < 0 || x2 < 0) return 0;
  if (x2 === x1) return y2;
  return (y2 - y1) * (x * x - x1 * x1) / (x2 * x2 - x1 * x1) + y1;
}
function Extrac(x, x1, y1, x2, y2) {
  if (x1 < 0 || x2 < 0) return 0;
  if (x2 === x1) return y2;
  return (y2 - y1) * (Math.sqrt(Math.max(0, x)) - Math.sqrt(x1)) / (Math.sqrt(x2) - Math.sqrt(x1)) + y1;
}
function Link(x, points) {
  if (!Array.isArray(points) || !points.length) return 0;
  if (points.length === 1) return points[0][1];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (x === p[0]) return p[1];
    if (x < p[0]) {
      if (i === 0) return p[1];
      const p0 = points[i - 1];
      const fn = p[2] || p0[2] || Line;
      return fn(x, p0[0], p0[1], p[0], p[1]);
    }
  }
  const a = points[points.length - 2], b = points[points.length - 1];
  const fn = b[2] || a[2] || Line;
  return fn(x, a[0], a[1], b[0], b[1]);
}
export function stripLuaComments(src) {
  return src.split(/\r?\n/).map((line) => {
    let inStr = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inStr) { if (ch === "\\") i++; else if (ch === inStr) inStr = null; }
      else if (ch === '"' || ch === "'") inStr = ch;
      else if (ch === "-" && line[i + 1] === "-") return line.slice(0, i);
    }
    return line;
  }).join("\n");
}
function luaTableToJs(str) {
  let s = stripLuaComments(str);
  s = s.replace(/\^/g, "**");
  // Convert Lua table constructors `{ ... }` to JS `[...]` or `{...}` appropriately
  let out = "";
  const stack = [];
  let inStr = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      out += ch;
      if (ch === "\\" && i + 1 < s.length) { out += s[++i]; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; out += ch; continue; }
    if (ch === "{") {
      // Peek ahead until matching comma/brace at depth 0 to see if it has `key =`
      let d = 1, isObj = false;
      for (let j = i + 1; j < s.length && d > 0; j++) {
        const c2 = s[j];
        if (c2 === "{") d++;
        else if (c2 === "}") d--;
        else if (d === 1 && c2 === "=" && s[j - 1] !== "=" && s[j - 1] !== "~" && s[j - 1] !== "<" && s[j - 1] !== ">" && s[j + 1] !== "=") {
          isObj = true; break;
        } else if (d === 1 && c2 === ",") {
          break;
        }
      }
      stack.push(isObj ? "}" : "]");
      out += isObj ? "{" : "[";
    } else if (ch === "}") {
      out += stack.pop() || "}";
    } else if (ch === "=" && stack.length && stack[stack.length - 1] === "}" && s[i - 1] !== "=" && s[i + 1] !== "=" && s[i - 1] !== "~" && s[i - 1] !== "<" && s[i - 1] !== ">") {
      out += ":";
    } else {
      out += ch;
    }
  }
  return out;
}

export function evalLuaSkillTable(baseLuaSrc, overlayLuaSrc = "") {
  const cleanBase = stripLuaComments(baseLuaSrc);
  const start = cleanBase.search(/SKILLS\s*=\s*\{/);
  if (start < 0) throw new Error("Cannot find SKILLS={ in Lua script");
  const openIdx = cleanBase.indexOf("{", start);
  let depth = 0, endIdx = -1, inStr = null;
  for (let i = openIdx; i < cleanBase.length; i++) {
    const ch = cleanBase[i];
    if (inStr) { if (ch === "\\") i++; else if (ch === inStr) inStr = null; }
    else if (ch === '"' || ch === "'") inStr = ch;
    else if (ch === "{") depth++;
    else if (ch === "}") { depth--; if (depth === 0) { endIdx = i; break; } }
  }
  const body = cleanBase.slice(openIdx + 1, endIdx);
  const SKILLS = {};
  const evalExpr = (expr) => {
    const js = luaTableToJs(expr);
    return new Function("Line", "LineWith8Byte", "Conic", "Extrac", "Link", "SkillExpFunc", "floor", "sqrt", `return (${js});`)(
      Line, LineWith8Byte, Conic, Extrac, Link, SkillExpFunc, Math.floor, Math.sqrt
    );
  };
  // Scan top-level skill blocks: name = { ... }
  let i = 0;
  while (i < body.length) {
    const m = /([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*\{/.exec(body.slice(i));
    if (!m) break;
    const skName = m[1];
    const bStart = i + m.index + m[0].length - 1;
    let d = 0, bEnd = -1, sCh = null;
    for (let j = bStart; j < body.length; j++) {
      const ch = body[j];
      if (sCh) { if (ch === "\\") j++; else if (ch === sCh) sCh = null; }
      else if (ch === '"' || ch === "'") sCh = ch;
      else if (ch === "{") d++;
      else if (ch === "}") { d--; if (d === 0) { bEnd = j; break; } }
    }
    if (bEnd < 0) break;
    const inner = body.slice(bStart + 1, bEnd);
    const attrs = {};
    // Scan top-level attributes inside skill block: attr = { ... } (skip function(...) ... end)
    let k = 0;
    while (k < inner.length) {
      const am = /([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(\{|function\b)/.exec(inner.slice(k));
      if (!am) break;
      const aName = am[1];
      const tok = am[2];
      const aPos = k + am.index + am[0].length - tok.length;
      if (tok === "{") {
        let ad = 0, aEnd = -1, aStr = null;
        for (let j = aPos; j < inner.length; j++) {
          const ch = inner[j];
          if (aStr) { if (ch === "\\") j++; else if (ch === aStr) aStr = null; }
          else if (ch === '"' || ch === "'") aStr = ch;
          else if (ch === "{") ad++;
          else if (ch === "}") { ad--; if (ad === 0) { aEnd = j; break; } }
        }
        if (aEnd < 0) break;
        const expr = inner.slice(aPos, aEnd + 1);
        if (!/\bfunction\b/.test(expr)) {
          try { attrs[aName] = evalExpr(expr); } catch {}
        }
        k = aEnd + 1;
      } else {
        // Skip to matching `end`
        let fDepth = 0;
        const tokRe = /\b(function|if|for|while|repeat|end|until)\b/g;
        tokRe.lastIndex = aPos;
        let tm, fEnd = inner.length;
        while ((tm = tokRe.exec(inner))) {
          const w = tm[1];
          if (w === "function" || w === "if" || w === "for" || w === "while" || w === "repeat") fDepth++;
          else if (w === "end" || w === "until") { fDepth--; if (fDepth <= 0) { fEnd = tm.index + w.length; break; } }
        }
        k = fEnd;
      }
    }
    SKILLS[skName] = attrs;
    i = bEnd + 1;
  }
  // Apply overlay lines: SKILLS["name"]["attr"]={...}
  if (overlayLuaSrc) {
    const lines = stripLuaComments(overlayLuaSrc).split(/\r?\n/);
    for (const line of lines) {
      const m = /^\s*SKILLS\["([^"]+)"\]\["([^"]+)"\]\s*=\s*(\{.+\})\s*$/.exec(line);
      if (!m) continue;
      const [, skName, attr, expr] = m;
      SKILLS[skName] = SKILLS[skName] || {};
      SKILLS[skName][attr] = evalExpr(expr);
    }
  }
  return SKILLS;
}

export function evalAttrLevels(spec, maxLv = 30) {
  if (!spec || typeof spec !== "object") return [];
  const isArr = Array.isArray(spec);
  const getP = (idx) => (isArr ? spec[idx - 1] : (spec[idx] ?? spec[String(idx)]));
  const s1 = getP(1), s2 = getP(2), s3 = getP(3);
  if (!Array.isArray(s1) && !Array.isArray(s2) && !Array.isArray(s3)) return [];
  const evalParam = (pArr, lv) => {
    if (!Array.isArray(pArr) || !pArr.length) return 0;
    const pts = [];
    for (const entry of pArr) {
      if (Array.isArray(entry)) pts.push(entry);
    }
    if (!pts.length) return 0;
    return Math.round(Link(lv, pts));
  };
  const out = [];
  for (let lv = 1; lv <= maxLv; lv++) {
    out.push([evalParam(s1, lv), evalParam(s2, lv), evalParam(s3, lv)]);
  }
  return out;
}

// Convert numeric ID inside GBK skill lua path to normalized lowercase ASCII key
export function normSlash(p) {
  return String(p || "").replace(/\\/g, "/").replace(/^\/+/, "");
}
