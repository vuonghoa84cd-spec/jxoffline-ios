// Port toàn bộ 371 Danh Hiệu (playertitle.txt) + Hình ảnh / Hiệu ứng vòng sáng (.spr -> PNG spritesheet) + Thuộc tính từ CLIEN_ACEV5 + Jxser_ACEV5
// Xuất ra:
//   - assets/web/titles/g_{gfxId}.png  (spritesheet động cho từng vòng sáng / danh hiệu)
//   - assets/data/ace-titles.json      (danh sách toàn bộ danh hiệu + metadata hình ảnh + thuộc tính)
// Chạy: d:\PROJECT\JXOFFLINE\node\node.exe d:\PROJECT\JXOFFLINE\tools\ace-pipeline\build-ace-titles.mjs

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import cp from "node:child_process";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const VL_ROOT = "d:/PROJECT/JXOFFLINE";
const CLIENT_ROOT = "d:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const TGZ = "d:/PROJECT/ACE_WEB/Jxser_ACEV5.tgz";
const OUT_IMG_DIR = path.join(VL_ROOT, "assets/web/titles");
const OUT_JSON = path.join(VL_ROOT, "assets/data/ace-titles.json");
fs.mkdirSync(OUT_IMG_DIR, { recursive: true });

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
  for (let i = 0; i < buf.length; i++) {
    // Không hạ chữ hoa byte sau của ký tự GBK 2 byte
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
  if (method === 1 || method === 0x10 || method === 0x20 || method === 0x21) return uclDecompress(buf, e.size, false);
  if (method === 2 || method === 0x22) return uclDecompress(buf, e.size, true);
  return null;
}
function readClientSpr(paks, rawPath) {
  if (!rawPath || rawPath === "Special") return null;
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

// --- 2. PNG encoder ---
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
function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const rowBytes = w * 4;
  const raw = Buffer.alloc((rowBytes + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (rowBytes + 1)] = 0;
    raw.set(rgba.subarray(y * rowBytes, (y + 1) * rowBytes), y * (rowBytes + 1) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function decodeSprSheet(buf) {
  if (!buf || buf.length < 32 || buf.toString("ascii", 0, 4) !== "SPR\0") return null;
  const sw = buf.readUInt16LE(4), sh = buf.readUInt16LE(6);
  const cx = buf.readInt16LE(8), cy = buf.readInt16LE(10);
  const frames = buf.readUInt16LE(12), colors = buf.readUInt16LE(14);
  if (!sw || !sh || !frames || frames > 200) return null;
  const pal = 32, tab = 32 + colors * 3, data0 = tab + frames * 8;
  // Giảm tối đa số khung xuống <= 24 (lấy đều) nếu spr quá dài để nhẹ băng thông
  const step = frames > 24 ? Math.ceil(frames / 24) : 1;
  const pickIdx = [];
  for (let i = 0; i < frames; i += step) pickIdx.push(i);
  const n = pickIdx.length;
  const sheetW = sw * n, sheetH = sh;
  const out = new Uint8Array(sheetW * sheetH * 4);
  for (let fi = 0; fi < n; fi++) {
    const idx = pickIdx[fi];
    const off = data0 + buf.readUInt32LE(tab + idx * 8);
    const len = buf.readUInt32LE(tab + idx * 8 + 4);
    const end = off + len;
    if (end > buf.length || len < 8) continue;
    const fw = buf.readUInt16LE(off), fh = buf.readUInt16LE(off + 2);
    const ox = buf.readInt16LE(off + 4), oy = buf.readInt16LE(off + 6);
    let p = off + 8, px = 0, total = fw * fh;
    while (px < total && p + 2 <= end) {
      const cnt = buf[p++], a = buf[p++];
      if (a === 0) { px += cnt; continue; }
      if (p + cnt > end) break;
      for (let k = 0; k < cnt && px < total; k++) {
        const c = buf[p++];
        const lx = px % fw, ly = (px / fw) | 0;
        px++;
        const dx = ox + lx, dy = oy + ly;
        if (dx < 0 || dy < 0 || dx >= sw || dy >= sh) continue;
        const sp = pal + Math.min(c, colors - 1) * 3;
        const q = (dy * sheetW + fi * sw + dx) * 4;
        out[q] = buf[sp]; out[q + 1] = buf[sp + 1]; out[q + 2] = buf[sp + 2]; out[q + 3] = a;
      }
    }
  }
  return { w: sw, h: sh, cx, cy, n, step, png: encodePng(sheetW, sheetH, out) };
}

// --- 3. Đọc bảng trạng thái hình ảnh ×´Ì¬Í¼ÐÎ¶ÔÕÕ±í.txt ---
const paks = loadPaks();
console.log("Loaded", paks.length, "PAKs");

const stateTblPath = path.join(CLIENT_ROOT, "settings/npcres/×´Ì¬Í¼ÐÎ¶ÔÕÕ±í.txt");
const stateLines = fs.readFileSync(stateTblPath, "latin1").split(/\r?\n/).filter(Boolean).slice(1);
const stateGfx = new Map(); // id -> { spr, pos, ms }
for (const l of stateLines) {
  const c = l.split("\t");
  const m = /^Status(\d+)$/i.exec((c[0] || "").trim());
  if (!m) continue;
  const id = +m[1];
  const spr = (c[1] || "").trim();
  const pos = (c[2] || "Head").trim();
  const interval = +c[8] || 60;
  // interval trong JX1: đơn vị 1/18s hoặc ms (>25 thường là ms, <=25 là frame ticks * 55ms)
  const ms = interval > 25 ? interval : Math.max(40, interval * 55);
  stateGfx.set(id, { spr, pos, ms });
}
console.log("Parsed", stateGfx.size, "state graphics");

// --- 4. Đọc settings/skills.txt để lấy thuộc tính của ExtSkill / AuraSkill ---
const skBuf = cp.execFileSync("tar", ["-xOzf", TGZ, "./jxser/server1/settings/skills.txt"]);
const skLines = skBuf.toString("latin1").split(/\r?\n/).filter(Boolean);
const skHdr = skLines[0].split("\t");
const skCol = (name) => skHdr.indexOf(name);
const C_SKID = skCol("SkillId"), C_SKNAME = skCol("SkillName"), C_SKSTATE = skCol("StateSpecialId");
const C_PROPS = [];
for (let k = 1; k <= 20; k++) {
  const ci = skCol(`LvlSetting${k}`);
  if (ci >= 0) C_PROPS.push(ci);
}
const skillMap = new Map();
for (let i = 1; i < skLines.length; i++) {
  const c = skLines[i].split("\t");
  const sid = +c[C_SKID];
  if (!sid) continue;
  const props = [];
  for (const ci of C_PROPS) {
    const p = (c[ci] || "").trim();
    if (p) props.push(p);
  }
  skillMap.set(sid, {
    id: sid,
    name: tcvn3BufToUtf8(Buffer.from(c[C_SKNAME] || "", "latin1")).trim(),
    stateId: +c[C_SKSTATE] || 0,
    props,
  });
}

// Công thức thuộc tính từ skillstate.lua (chuẩn server1)
function evalSkillProps(sid, lv) {
  const sk = skillMap.get(sid);
  if (!sk) return { attrs: {}, stateId: 0 };
  const attrs = {};
  const add = (k, v) => { if (v) attrs[k] = (attrs[k] || 0) + v; };
  const L = Math.max(1, lv | 0);
  for (const p of sk.props) {
    switch (p) {
      case "attackspeed_v": add("atkSpeed", L * 2); break;
      case "castspeed_v": add("castSpeed", L * 2); break;
      case "fastwalkrun_p": add("runPct", L * 2); break;
      case "allres_p":
      case "allres_yan_p": add("allRes", L * 2); break;
      case "physicsres_p": add("physRes", L * 2); break;
      case "poisonres_p": add("poisonRes", L * 2); break;
      case "coldres_p": add("coldRes", L * 2); break;
      case "fireres_p": add("fireRes", L * 2); break;
      case "lightingres_p": add("lightRes", L * 2); break;
      case "lifemax_v":
      case "lifemax_yan_v": add("hpMax", L * 100); break;
      case "lifemax_p":
      case "lifemax_yan_p": add("hpPct", L * 5); break;
      case "manamax_v":
      case "manamax_yan_v": add("mpMax", L * 100); break;
      case "manamax_p":
      case "manamax_yan_p": add("mpPct", L * 5); break;
      case "addphysicsdamage_p": add("physPct", L * 20); break;
      case "addphysicsmagic_v": add("physMag", L * 10); break;
      case "fasthitrecover_v": add("hitRec", L * 2); break;
      case "lucky_v": add("luck", L * 2); break;
      case "allskill_v": add("allSkill", L); break;
      case "expenhance_p": add("expPct", L * 5); break;
      case "skill_enhance": add("skillEnh", L * 5); break;
      case "enhancehit_rate": add("crit", L * 2); break;
      case "block_rate": add("block", L * 2); break;
      default: break;
    }
  }
  return { attrs, stateId: sk.stateId };
}

// --- 5. Đọc settings/playertitle.txt ---
const ptBuf = cp.execFileSync("tar", ["-xOzf", TGZ, "./jxser/server1/settings/playertitle.txt"]);
const ptLines = ptBuf.toString("latin1").split(/\r?\n/).filter(Boolean).slice(1);

const gfxMeta = {}; // gfxId -> { file, w, h, cx, cy, n, ms, pos }
const titles = [];
let exportedGfx = 0, missingGfx = 0;

function ensureGfx(gfxId) {
  if (!gfxId || gfxId <= 0) return 0;
  if (gfxMeta[gfxId] !== undefined) return gfxMeta[gfxId] ? gfxId : 0;
  const info = stateGfx.get(gfxId);
  if (!info || !info.spr || info.spr === "Special") { gfxMeta[gfxId] = null; missingGfx++; return 0; }
  const sprBuf = readClientSpr(paks, info.spr);
  const sheet = decodeSprSheet(sprBuf);
  if (!sheet) { gfxMeta[gfxId] = null; missingGfx++; return 0; }
  const fname = `g_${gfxId}.png`;
  fs.writeFileSync(path.join(OUT_IMG_DIR, fname), sheet.png);
  gfxMeta[gfxId] = {
    file: fname,
    w: sheet.w,
    h: sheet.h,
    cx: sheet.cx,
    cy: sheet.cy,
    n: sheet.n,
    ms: info.ms * sheet.step,
    pos: info.pos || "Head",
  };
  exportedGfx++;
  return gfxId;
}

for (const l of ptLines) {
  const c = l.split("\t");
  const id = +c[1];
  if (!id) continue;
  const name = tcvn3BufToUtf8(Buffer.from(c[0] || "", "latin1")).replace(/\s+/g, " ").trim();
  if (!name) continue;
  let gfxId = +c[2] || 0;
  const auraSk = +c[4] || 0, auraLv = +c[5] || 0;
  const attrs = {};
  const mergeAttrs = (a) => { for (const [k, v] of Object.entries(a)) attrs[k] = (attrs[k] || 0) + v; };
  if (auraSk) {
    const ev = evalSkillProps(auraSk, auraLv);
    mergeAttrs(ev.attrs);
    if (!gfxId && ev.stateId) gfxId = ev.stateId;
  }
  for (let k = 0; k < 5; k++) {
    const sid = +c[6 + k * 2] || 0, slv = +c[7 + k * 2] || 0;
    if (sid) {
      const ev = evalSkillProps(sid, slv);
      mergeAttrs(ev.attrs);
      if (!gfxId && ev.stateId) gfxId = ev.stateId;
    }
  }
  const okGfx = ensureGfx(gfxId);
  const hasAttrs = Object.keys(attrs).length > 0;
  titles.push({
    id,
    name,
    ...(okGfx ? { gfx: okGfx } : {}),
    ...(hasAttrs ? { attrs } : {}),
  });
}

for (const pk of paks) { try { fs.closeSync(pk.fd); } catch {} }

// Lọc bỏ null khỏi gfxMeta
const cleanGfx = {};
for (const [k, v] of Object.entries(gfxMeta)) if (v) cleanGfx[k] = v;

fs.writeFileSync(OUT_JSON, JSON.stringify({
  format: "ace-v5-titles",
  version: 1,
  count: titles.length,
  gfx: cleanGfx,
  titles,
}));
console.log(`Done! Exported ${titles.length} titles, ${exportedGfx} animated SPR sheets (${missingGfx} missing/special).`);
