// Trích xuất & chuẩn hóa TOÀN BỘ 48 bộ trang bị Hoa Sơn (24 HKMP g:* + 24 Bạch Kim/Huyền Kim p:*):
//   - Trích 3 icon PNG thiếu từ CLIEN_ACEV5 (.pak): obj-ma-cap75.png, obj-ma-cloth75.png, obj-sword68.png
//   - Sửa map mã 169 (原内冰点伤) -> addcoldmagic_v (KHÔNG phải woodskill_v!)
//   - Nạp đủ 21 tên chiêu Hoa Sơn vào ace-items.json skillNames
//   - Tạo đủ 24 bộ HKMP (ace:ge:hs:<rowId>, g:<sid>, 10/10 món) từ _slistcache.pak :: goldequip.txt
//   - Sửa 20 bộ Bạch Kim hiện có (p:346..p:365): sửa woodskill_v -> addcoldmagic_v, cập nhật icon chuẩn,
//     bơm đủ 6 dòng phép cho Đằng Long p:364/p:365 (+10% so với HKMP), thêm đủ 10/10 món (Hạ Giới)
//   - Thêm 4 bộ Bạch Kim thiếu: Tinh Sương (p:398, p:399) & Nguyệt Khuyết (p:423, p:424) (+10% so với HKMP)
//   - Map XOYO res (xh) cho TOÀN BỘ 48 bộ Hoa Sơn vào assets/data/hinh-xoyo-hk.json
//   - Thêm hào quang Tinh Sương (5155, 5156 -> [58, 0x66ddff]) vào assets/web/jxchar/jxchar-xoyo.json
// Chạy: node tools/ace-pipeline/build-ace-huashan-gear.mjs (idempotent)

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const CLIENT_ROOT = "D:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const NODE_ROOT = "D:/PROJECT/JXOFFLINE";
const ACE_JSON = path.join(NODE_ROOT, "assets/data/ace-items.json");
const HXK_JSON = path.join(NODE_ROOT, "assets/data/hinh-xoyo-hk.json");
const XOYO_JSON = path.join(NODE_ROOT, "assets/web/jxchar/jxchar-xoyo.json");
const ATTR_JSON = path.join(NODE_ROOT, "assets/data/attr.json");
const SK_JSON = path.join(NODE_ROOT, "assets/web/skill/skills.json");
const ICON_ROOT = path.join(NODE_ROOT, "assets/web/icon");

// ---- 1. PAK / UCL / SPR->PNG helpers ----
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
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] >= 0x81) { i++; continue; }
    if (buf[i] >= 0x41 && buf[i] <= 0x5a) buf[i] += 32;
  }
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
  const seen = new Set(), order = [];
  const ini = fs.readFileSync(path.join(CLIENT_ROOT, "package.ini"), "latin1");
  for (const line of ini.split(/\r?\n/)) {
    const m = /^\d+=(.+\.pak)\s*$/i.exec(line.trim());
    if (m && !seen.has(m[1].toLowerCase())) { seen.add(m[1].toLowerCase()); order.push(m[1]); }
  }
  const dataDir = path.join(CLIENT_ROOT, "data");
  for (const f of fs.readdirSync(dataDir)) {
    if (/\.pak$/i.test(f) && !seen.has(f.toLowerCase())) { seen.add(f.toLowerCase()); order.push(f); }
  }
  const paks = [];
  for (const name of order) {
    const full = path.join(dataDir, name);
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
    paks.push({ name, fd, map });
  }
  return paks;
}
function readPakEntry(pk, e) {
  const method = (e.csize >>> 24) & 0xff, rawLen = e.csize & 0x00ffffff;
  if (rawLen === 0 || e.size === 0 || e.size > 16 * 1024 * 1024) return null;
  const buf = Buffer.alloc(rawLen);
  fs.readSync(pk.fd, buf, 0, rawLen, e.off);
  if (method === 0) return buf;
  if (method === 1 || method === 0x10 || method === 0x20 || method === 0x21) return uclDecompress(buf, e.size, false);
  if (method === 2 || method === 0x22) return uclDecompress(buf, e.size, true);
  return null;
}
function readClientSpr(paks, rawPath) {
  if (!rawPath) return null;
  const norm = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const loose = path.join(CLIENT_ROOT, norm);
  if (fs.existsSync(loose)) return fs.readFileSync(loose);
  const cands = ["\\" + norm.replace(/\//g, "\\")];
  if (!/^spr\//i.test(norm)) cands.push("\\spr\\" + norm.replace(/\//g, "\\"));
  for (const c of cands) {
    const id = gFileName2Id(c);
    for (const pk of paks) {
      const e = pk.map.get(id);
      if (e) { const out = readPakEntry(pk, e); if (out && out.length >= 32 && out.toString("ascii", 0, 4) === "SPR\0") return out; }
    }
  }
  return null;
}
const CRC_TAB = new Uint32Array(256);
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); CRC_TAB[n] = c >>> 0; }
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC_TAB[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePngRgba(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", zlib.deflateSync(raw, { level: 6 })), pngChunk("IEND", Buffer.alloc(0))]);
}
function sprFrame0ToPng(buf) {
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

// ---- 2. Load source PAKs & target JSONs ----
const paks = loadPaks();
const pkSl = paks.find((p) => p.name.toLowerCase() === "_slistcache.pak");
if (!pkSl) throw new Error("Missing _slistcache.pak");

const ace = JSON.parse(fs.readFileSync(ACE_JSON, "utf8"));
const hxk = JSON.parse(fs.readFileSync(HXK_JSON, "utf8"));
const xoyo = JSON.parse(fs.readFileSync(XOYO_JSON, "utf8"));
const attrJson = JSON.parse(fs.readFileSync(ATTR_JSON, "utf8"));
const skJson = JSON.parse(fs.readFileSync(SK_JSON, "utf8"));
const ATTR_BY_ID = attrJson.attrs || {};

// ---- 3. Extract 3 missing Hoa Sơn icon PNGs ----
const extractedIcons = [];
for (const [sprPath, relOut] of [
  ["\\spr\\item\\equip\\cap\\obj-ma-cap75.spr", "item/equip/cap/obj-ma-cap75.png"],
  ["\\spr\\item\\equip\\armor\\obj-ma-cloth75.spr", "item/equip/armor/obj-ma-cloth75.png"],
  ["\\spr\\item\\equip\\closeweapon\\obj-sword68.spr", "item/equip/closeweapon/obj-sword68.png"],
]) {
  const dst = path.join(ICON_ROOT, relOut);
  const buf = readClientSpr(paks, sprPath);
  if (!buf) { console.warn("WARN: missing spr in CLIEN_ACEV5:", sprPath); continue; }
  const png = sprFrame0ToPng(buf);
  if (!png) { console.warn("WARN: failed to decode spr:", sprPath); continue; }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, png);
  extractedIcons.push(relOut);
}

function resolveIconRel(sprPath) {
  const norm = String(sprPath || "").replace(/\\/g, "/").replace(/^\/+/, "").replace(/^spr\//i, "");
  const asPng = norm.replace(/\.spr$/i, ".png");
  if (/obj-sword38\.png$/i.test(asPng)) return "item/equip/closeweapon/obj-sword32.png";
  const dst = path.join(ICON_ROOT, asPng);
  if (fs.existsSync(dst)) return asPng;
  // Auto-extract any missing icon SPR directly from CLIEN_ACEV5 paks!
  const buf = readClientSpr(paks, "\\" + norm.replace(/\//g, "\\"));
  if (buf) {
    const png = sprFrame0ToPng(buf);
    if (png) {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.writeFileSync(dst, png);
      if (!extractedIcons.includes(asPng)) extractedIcons.push(asPng);
      return asPng;
    }
  }
  // Safe fallback to nearest existing icon in same folder
  const dir = path.dirname(dst);
  if (fs.existsSync(dir)) {
    const fb = fs.readdirSync(dir).find((f) => /\.png$/i.test(f));
    if (fb) return path.posix.join(path.posix.dirname(asPng), fb);
  }
  return asPng;
}

// ---- 4. Parse _slistcache.pak :: magicattrib_ge.txt & goldequip.txt ----
const num = (v) => {
  if (v == null || v === "") return 0;
  const n = Number(String(v).replace(/%$/, "").trim());
  return Number.isFinite(n) ? n : 0;
};
const geMagic = {};
const loadMagic = (buf) => {
  const lines = buf.toString("latin1").split(/\r?\n/);
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const cols = lines[i].split("\t");
    const attrId = num(cols[4]);
    const info = ATTR_BY_ID[attrId];
    if (!info || !info.key) continue;
    const mn = num(cols[5]), mx = num(cols[6]);
    // CRITICAL FIX: attrId 169 with large values (>= 50) is 原内冰点伤 (Băng sát nội công), NOT woodskill_v!
    const key = (attrId === 169 && Math.max(Math.abs(mn), Math.abs(mx)) >= 50) ? "addcoldmagic_v" : info.key;
    geMagic[i] = [key, mx, mn, mx, num(cols[7]), num(cols[9])];
  }
};
const looseMag = path.join(CLIENT_ROOT, "settings/item/004/magicattrib_ge.txt");
if (fs.existsSync(looseMag)) loadMagic(fs.readFileSync(looseMag));
loadMagic(readPakEntry(pkSl, pkSl.map.get(gFileName2Id("\\settings\\item\\004\\magicattrib_ge.txt"))));

const geBuf = readPakEntry(pkSl, pkSl.map.get(gFileName2Id("\\settings\\item\\004\\goldequip.txt")));
const geUtfLines = tcvn3BufToUtf8(geBuf).split(/\r?\n/);
const geRawLines = geBuf.toString("latin1").split(/\r?\n/);

function parseBaseAndReq(cols) {
  const base = [];
  for (let i = 13; i <= 31; i += 3) {
    const id = num(cols[i]);
    if (!id) continue;
    const info = ATTR_BY_ID[id];
    const mn = num(cols[i + 1]), mx = num(cols[i + 2]);
    if (info && info.key && (mn || mx)) base.push([info.key, mx || mn, mn]);
  }
  const reqObj = {}, req = [];
  for (let i = 34; i <= 44; i += 2) {
    const rt = num(cols[i]), rv = num(cols[i + 1]);
    if (!rt) continue;
    const info = ATTR_BY_ID[rt];
    if (info && info.key) req.push([info.key, rv]);
    if (rt === 32) reqObj.str = rv;
    else if (rt === 33) reqObj.dex = rv;
    else if (rt === 34) reqObj.vit = rv;
    else if (rt === 35) reqObj.eng = rv;
    else if (rt === 36) reqObj.lv = rv;
    else if (rt === 37) reqObj.ser = rv;
    else if (rt === 38) reqObj.sex = rv === 1 ? "f" : "m";
    else if (rt === 39) reqObj.fac = rv;
  }
  return { base, req, reqObj };
}
function scaleMagicForBk(magList, pct = 1.1) {
  return magList.map(([k, v, mn, mx, p2, p3]) => {
    // Keep small skill_enhance / block_rate tidy (+1 minimum when scaling up if > 0)
    if (k === "block_rate") return [k, v, mn, mx, p2, p3];
    const s = (n) => (n === 0 ? 0 : (n > 0 ? Math.max(n, Math.round(n * pct)) : Math.round(n * pct)));
    return [k, s(v), s(mn), s(mx), p2, p3];
  });
}

// ---- 5. Canonical 24 Hoa Sơn suites (exact 10-row ranges from _slistcache.pak :: goldequip.txt) ----
const CANONICAL_SUITES = [
  [346, 4633, 4642, "hkmp", 5004, 5004, 5004], // Thanh Câu Phù Vân (Khí)
  [347, 4643, 4652, "hkmp", 5004, 5004, 5004], // Thanh Câu Trùng Vân (Kiếm)
  [348, 4653, 4662, "hkmp", 5005, 5005, 5021], // Vân Lộc Ngọc Ảnh (Khí)
  [349, 4663, 4672, "hkmp", 5005, 5005, 5021], // Vân Lộc Huyền Hư (Kiếm)
  [350, 4673, 4682, "hkmp", 5005, 5005, 5021], // Thương Lang Dật Chu (Khí)
  [351, 4683, 4692, "hkmp", 5005, 5005, 5021], // Thương Lang Hắc Trúc (Kiếm)
  [352, 4693, 4702, "hkmp", 5006, 5006, 5022], // Huyền Viên Dã Bình (Khí)
  [353, 4703, 4712, "hkmp", 5006, 5006, 5022], // Huyền Viên Sơn Minh (Kiếm)
  [354, 4713, 4722, "hkmp", 5006, 5006, 5038], // Tử Mãng Đông Ly (Khí)
  [355, 4723, 4732, "hkmp", 5006, 5006, 5038], // Tử Mãng Kết Lô (Kiếm)
  [356, 4733, 4742, "hkmp", 5006, 5006, 5038], // Kim Ô Minh Nguyệt (Khí)
  [357, 4743, 4752, "hkmp", 5006, 5006, 5038], // Kim Ô Nam Châu (Kiếm)
  [358, 4753, 4762, "hkmp", 5028, 5054, 5059], // Bạch Hổ Quân Cố (Khí)
  [359, 4763, 4772, "hkmp", 5028, 5054, 5059], // Bạch Hổ Tử Cầm (Kiếm)
  [360, 4773, 4782, "hkmp", 5028, 5054, 5059], // Xích Lân Kiêm Gia (Khí)
  [361, 4783, 4792, "hkmp", 5028, 5054, 5059], // Xích Lân Thái Vi (Kiếm)
  [362, 4793, 4802, "hkmp", 5037, 5063, 5105], // Minh Phụng Ô Ngọc (Khí)
  [363, 4803, 4812, "hkmp", 5037, 5063, 5104], // Minh Phụng Trạm Vũ (Kiếm)
  [364, 4813, 4822, "hkmp", 5037, 5063, 5130], // Đằng Long Tố Du (Kiếm)
  [365, 4823, 4832, "hkmp", 5037, 5063, 5131], // Đằng Long Y Thủy (Khí)
  [398, 5609, 5618, "hkmp", 5053, 5079, 5155], // Tinh Sương Hạo Thiên (Kiếm)
  [399, 5619, 5628, "hkmp", 5053, 5079, 5156], // Tinh Sương Thanh Hư (Khí)
  [423, 5900, 5909, "hkmp", 5101, 5101, 5180], // Nguyệt Khuyết Dật Ảnh (Kiếm)
  [424, 5910, 5919, "hkmp", 5101, 5101, 5181], // Nguyệt Khuyết Thanh Phong (Khí)
];

const LOOK_G_OF_T = { 0: "weapon", 2: "armor", 7: "helm" };
const LOOK_ID_OF_T = { 0: 21, 2: 6, 7: 6 };

const hkmpSet = new Set(ace.catalog.hkmp || []);
const bkSet = new Set(ace.catalog.bachkim || []);
hxk.items = hxk.items || {};

// Add Tinh Sương sword glow (5155, 5156) in jxchar-xoyo.json (both m & f)
for (const sx of ["m", "f"]) {
  xoyo.haoQuang[sx] = xoyo.haoQuang[sx] || {};
  xoyo.haoQuang[sx]["5155"] = [58, 0x66ddff];
  xoyo.haoQuang[sx]["5156"] = [58, 0x66ddff];
}

// ---- 6. Add all 21 Hoa Sơn skill names to ace.skillNames ----
ace.skillNames = ace.skillNames || {};
let hsSkNamesAdded = 0;
const hsFac = skJson.factions.find((f) => f.id === 10);
for (const sid of (hsFac ? hsFac.skills : [])) {
  const s = skJson.skills[sid];
  if (s && s.n) { ace.skillNames[String(sid)] = s.n; hsSkNamesAdded++; }
}

let hkmpCreated = 0, bkFixed = 0, bkCreated = 0, xhMapped = 0, woodFixed = 0;

for (const [sid, r0, rN, , xhHelm, xhArmor, xhWpn] of CANONICAL_SUITES) {
  const gSuiteKey = `g:${sid}`;
  const pSuiteKey = `p:${sid}`;
  const gSuiteItems = [];
  const pSuiteItems = [];

  for (let row = r0; row <= rN; row++) {
    const cols = (geUtfLines[row] || "").split("\t");
    const rawCols = (geRawLines[row] || "").split("\t");
    const name = (cols[0] || "").trim().replace(/Kiêm GiaHạng/g, "Kiêm Gia Hạng");
    if (!name) continue;
    const t = num(cols[2]), p = num(cols[3]);
    const w = Math.max(1, num(cols[6]) || 1), h = Math.max(1, num(cols[7]) || 1);
    const ser = cols[9] !== "" ? num(cols[9]) : -1;
    const price = num(cols[10]), cl = num(cols[11]) || 10;
    const { base, req, reqObj } = parseBaseAndReq(cols);
    const magIds = [46, 47, 48, 49, 50, 51].map((i) => num(cols[i])).filter(Boolean);
    const magic = magIds.map((id) => geMagic[id] ? [...geMagic[id]] : null).filter(Boolean);
    const ic = resolveIconRel(rawCols[4]);
    const xhVal = t === 7 ? xhHelm : t === 2 ? xhArmor : t === 0 ? xhWpn : 0;

    // A) HKMP (ace:ge:hs:<row>)
    const gk = `ace:ge:hs:${row}`;
    ace.items[gk] = {
      k: gk,
      n: name,
      t,
      p,
      gr: "hkmp",
      lv: reqObj.lv || 1,
      s: ser >= 0 && ser <= 4 ? ser : -1,
      f: 10,
      x: reqObj.sex != null ? reqObj.sex : -1,
      ...(LOOK_G_OF_T[t] ? { g: LOOK_G_OF_T[t] } : {}),
      ...(LOOK_ID_OF_T[t] ? { id: LOOK_ID_OF_T[t] } : {}),
      ic,
      c: [w, h],
      suite: sid,
      suiteKey: gSuiteKey,
      ace: 1,
      magic,
    };
    ace.base[gk] = {
      cl,
      price,
      intro: "<enter>Trang Bị<enter><color=yellow>Hoàng Kim Môn Phái Hoa Sơn<color>",
      base,
      req,
      ...reqObj,
    };
    hkmpSet.add(gk);
    gSuiteItems.push({ k: gk, n: name, t });
    if (xhVal > 0) { hxk.items[gk] = xhVal; xhMapped++; }
    hkmpCreated++;

    // B) Bạch Kim / Huyền Kim (existing ace:pe:4633..4832 or new ace:pe:hs:<row> for 398/399/423/424)
    const existingPk = `ace:pe:${row}`;
    if (sid <= 365 && ace.items[existingPk]) {
      const it = ace.items[existingPk];
      // Fix woodskill_v -> addcoldmagic_v
      if (Array.isArray(it.magic)) {
        for (const m of it.magic) {
          if (m[0] === "woodskill_v" && Math.max(Math.abs(m[1] || 0), Math.abs(m[3] || 0)) >= 50) {
            m[0] = "addcoldmagic_v";
            woodFixed++;
          }
        }
      }
      // Backfill empty magic on Đằng Long (364/365) from goldequip.txt (+10% BK parity)
      if (!it.magic || it.magic.length === 0) {
        it.magic = scaleMagicForBk(magic, 1.1);
      }
      // Update icons for Bạch Hổ / Xích Lân / Minh Phụng / Đằng Long to official tier progression
      if (sid >= 358 && sid <= 365 && ic) {
        it.ic = ic;
      }
      // Ensure suite & f=10
      it.f = 10;
      it.suite = sid;
      it.suiteKey = pSuiteKey;
      bkSet.add(existingPk);
      pSuiteItems.push({ k: existingPk, n: it.n, t: it.t });
      if (xhVal > 0) { hxk.items[existingPk] = xhVal; xhMapped++; }
      bkFixed++;
    } else {
      // Missing Tinh Sương (398/399) & Nguyệt Khuyết (423/424) Bạch Kim suites
      const pk = `ace:pe:hs:${row}`;
      const bkName = `[Huyền Kim] ${name}`;
      ace.items[pk] = {
        k: pk,
        n: bkName,
        t,
        p,
        gr: "bachkim",
        lv: reqObj.lv || 1,
        s: ser >= 0 && ser <= 4 ? ser : -1,
        f: 10,
        x: reqObj.sex != null ? reqObj.sex : -1,
        ...(LOOK_G_OF_T[t] ? { g: LOOK_G_OF_T[t] } : {}),
        ...(LOOK_ID_OF_T[t] ? { id: LOOK_ID_OF_T[t] } : {}),
        ic,
        c: [w, h],
        suite: sid,
        suiteKey: pSuiteKey,
        ace: 1,
        magic: scaleMagicForBk(magic, 1.1),
      };
      ace.base[pk] = {
        cl,
        price,
        intro: "<enter>Trang Bị<enter><color=cyan>Bạch Kim Môn Phái Hoa Sơn<color>",
        base,
        req,
        ...reqObj,
      };
      bkSet.add(pk);
      pSuiteItems.push({ k: pk, n: bkName, t });
      if (xhVal > 0) { hxk.items[pk] = xhVal; xhMapped++; }
      bkCreated++;
    }
  }

  // Write full 10/10 suite lists (both Thượng Giới & Hạ Giới rings included!)
  ace.suites[gSuiteKey] = { id: sid, act: 10, items: gSuiteItems };
  ace.suites[pSuiteKey] = { id: sid, act: 10, items: pSuiteItems };
}

ace.catalog.hkmp = [...hkmpSet];
ace.catalog.bachkim = [...bkSet];

// ---- 7. Save updated JSONs ----
fs.writeFileSync(ACE_JSON, JSON.stringify(ace), "utf8");
fs.writeFileSync(HXK_JSON, JSON.stringify(hxk), "utf8");
fs.writeFileSync(XOYO_JSON, JSON.stringify(xoyo), "utf8");

for (const p of paks) fs.closeSync(p.fd);

console.log("Hoa Sơn full gear build complete!");
console.log(`  Icons extracted: ${extractedIcons.length}`, extractedIcons);
console.log(`  Skill names added: ${hsSkNamesAdded}`);
console.log(`  HKMP items built (24 suites × 10): ${hkmpCreated}`);
console.log(`  BK existing fixed (20 suites × 10): ${bkFixed} (woodskill_v -> addcoldmagic_v: ${woodFixed})`);
console.log(`  BK new created (4 suites × 10): ${bkCreated}`);
console.log(`  XOYO xh entries mapped: ${xhMapped}`);
console.log(`  Total hinh-xoyo-hk entries: ${Object.keys(hxk.items).length}`);
console.log(`  Total ace.suites: ${Object.keys(ace.suites).length}`);
