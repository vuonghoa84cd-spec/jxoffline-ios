// Trích xuất & biên dịch 1:1 môn phái Hoa Sơn (id: 10, key: "huashan", Hệ Thủy series: 2)
// từ D:/PROJECT/ACE_WEB/CLIEN_ACEV5/data/_slistcache.pak & *.pak + script/skill/huashan.lua
// Cập nhật:
//   - assets/web/skill/skills.json   (faction 10 + 47 skills/sub-skills)
//   - assets/web/skill/tip.json      (names + desc cho 20 chiêu học được)
//   - assets/web/vocong/vocong.json  (sk + mi + spr)
//   - assets/web/vocong/spr/*.spr    (sprite đạn & hiệu ứng chiêu gốc)
//   - assets/web/icon/skill/hs_*.png (PNG decode từ .spr gốc)
//   - assets/web/icon/skill-icons.json
//   - assets/data/luyen-ky-nang.json (90x/120x/150x exp curves)
//   - assets/data/ky-tran-cac.json   (sách 90x + 150x Hoa Sơn)
//   - assets/data/npcdialog.json     (npcs.huashan + other.huashan trên 10 phái cũ)
//   - assets/data/npc-them.json      (Hoa Sơn Đệ Tử tại Ba Lăng huyện — dlg: "huashan")
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";

const CLIENT_ROOT = "D:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const NODE_ROOT = "D:/PROJECT/JXOFFLINE";
const SK_JSON = path.join(NODE_ROOT, "assets/web/skill/skills.json");
const TIP_JSON = path.join(NODE_ROOT, "assets/web/skill/tip.json");
const VC_JSON = path.join(NODE_ROOT, "assets/web/vocong/vocong.json");
const VC_SPR_DIR = path.join(NODE_ROOT, "assets/web/vocong/spr");
const ICON_JSON = path.join(NODE_ROOT, "assets/web/icon/skill-icons.json");
const ICON_DIR = path.join(NODE_ROOT, "assets/web/icon/skill");
const LKN_JSON = path.join(NODE_ROOT, "assets/data/luyen-ky-nang.json");
const KTC_JSON = path.join(NODE_ROOT, "assets/data/ky-tran-cac.json");
const DLG_JSON = path.join(NODE_ROOT, "assets/data/npcdialog.json");
const NPCTHEM_JSON = path.join(NODE_ROOT, "assets/data/npc-them.json");

fs.mkdirSync(VC_SPR_DIR, { recursive: true });
fs.mkdirSync(ICON_DIR, { recursive: true });

// ---- 1. Tái dùng PAK / UCL reader chuẩn build-ace-skill150.mjs ----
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

// ---- 2. Minimal pure-Node SPR frame-0 -> PNG encoder (zero deps) ----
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
  const tb = Buffer.from(type, "ascii");
  const body = Buffer.concat([tb, data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePngRgba(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0; // filter none
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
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
    if (alp === 0) {
      px += cnt;
      while (px >= fw && fw > 0) { px -= fw; py++; }
      continue;
    }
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

// ---- 3. Minimal Lua SKILLS table evaluator for huashan.lua ----
function SkillExpFunc(Exp0, a, Level, Time, Range) {
  return Math.floor(Exp0 * Math.pow(a, Level - 1) * Time * Range / 2);
}
function Line(x, x1, y1, x2, y2) {
  if (x2 === x1) return y2;
  return (y2 - y1) * (x - x1) / (x2 - x1) + y1;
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
function stripLuaComments(src) {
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
function parseLuaSkills(luaSrc) {
  const clean = stripLuaComments(luaSrc);
  const start = clean.indexOf("SKILLS={");
  if (start < 0) throw new Error("Cannot find SKILLS={ in huashan.lua");
  // Find matching '}'
  let depth = 0, end = -1, inStr = null;
  for (let i = clean.indexOf("{", start); i < clean.length; i++) {
    const ch = clean[i];
    if (inStr) { if (ch === "\\") i++; else if (ch === inStr) inStr = null; }
    else if (ch === '"' || ch === "'") inStr = ch;
    else if (ch === "{") depth++;
    else if (ch === "}") { depth--; if (depth === 0) { end = i; break; } }
  }
  const body = clean.slice(clean.indexOf("{", start), end + 1);
  // Extract each top-level entry under SKILLS = { name = { ... } }
  const out = {};
  const re = /\n\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*\{/g;
  // Walk braces manually at depth 1 inside body
  let pos = 1;
  while (pos < body.length) {
    const m = /^\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*\{/.exec(body.slice(pos));
    if (!m) { pos++; continue; }
    const skName = m[1];
    const bStart = pos + m[0].length - 1;
    let d = 0, bEnd = -1;
    for (let i = bStart; i < body.length; i++) {
      if (body[i] === "{") d++;
      else if (body[i] === "}") { d--; if (d === 0) { bEnd = i; break; } }
    }
    if (bEnd < 0) break;
    const skBlock = body.slice(bStart + 1, bEnd);
    const attrs = {};
    let ap = 0;
    while (ap < skBlock.length) {
      const am = /^\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*/.exec(skBlock.slice(ap));
      if (!am) { ap++; continue; }
      const attrName = am[1];
      const vStart = ap + am[0].length;
      if (skBlock.slice(vStart).startsWith("function")) {
        // Skip lua function block up to matching end (only used for skill_desc / dynamic expr)
        const fnEnd = skBlock.indexOf("\n\t\tend", vStart);
        ap = fnEnd >= 0 ? fnEnd + 6 : vStart + 8;
        continue;
      }
      if (skBlock[vStart] === "{") {
        let d2 = 0, vEnd = -1;
        for (let i = vStart; i < skBlock.length; i++) {
          if (skBlock[i] === "{") d2++;
          else if (skBlock[i] === "}") { d2--; if (d2 === 0) { vEnd = i; break; } }
        }
        if (vEnd < 0) break;
        const luaTbl = skBlock.slice(vStart, vEnd + 1);
        // Convert Lua table literal into JS object/array expression
        let jsExpr = luaTbl
          .replace(/\[(\d+)\]\s*=/g, '"$1":')
          .replace(/\{/g, "[")
          .replace(/\}/g, "]");
        // If object literal keys exist ("1":), wrap outer as object
        if (/^\[(\s*"\d+":)/.test(jsExpr)) {
          jsExpr = "{" + jsExpr.slice(1, -1) + "}";
        }
        try {
          const val = new Function("SkillExpFunc", "Line", "Conic", "Extrac", "Link", "floor", "return (" + jsExpr + ");")(
            SkillExpFunc, Line, Conic, Extrac, Link, Math.floor
          );
          attrs[attrName] = val;
        } catch {
          // ignore non-numeric lua sub-table (e.g. string comments)
        }
        ap = vEnd + 1;
      } else {
        ap = vStart + 1;
      }
    }
    out[skName] = attrs;
    pos = bEnd + 1;
  }
  return out;
}
function evalAttrLevels(val, maxLv) {
  const arr = [];
  const pTbl = Array.isArray(val) ? [val[0], val[1], val[2]] : [val && val["1"], val && val["2"], val && val["3"]];
  for (let lv = 1; lv <= maxLv; lv++) {
    const p1 = pTbl[0] && pTbl[0].length ? Math.floor(Link(lv, pTbl[0])) : 0;
    const p2 = pTbl[1] && pTbl[1].length ? Math.floor(Link(lv, pTbl[1])) : 0;
    const p3 = pTbl[2] && pTbl[2].length ? Math.floor(Link(lv, pTbl[2])) : 0;
    arr.push([p1, p2, p3]);
  }
  return arr;
}

// ---- 4. Danh sách chuẩn 20 chiêu học được + tên tiếng Việt & mô tả ----
const HS_META = {
  // Kiếm Tông (Ngoại công — Kiếm)
  1347: { n: "Bạch Hồng Quán Nhật", prop: "Công kích ngoại công", desc: "Chiêu thức nhập môn Kiếm Tông Hoa Sơn, đâm kiếm băng sát xuyên thấu mục tiêu phía trước." },
  1349: { n: "Kiếm Tông Tổng Quyết", prop: "Hỗ trợ bị động", desc: "Tâm pháp căn bản Kiếm Tông Hoa Sơn, tăng sát thương vật lý, tốc độ đánh và sinh lực tối đa. Trừ sạch nội lực (toàn bộ chiêu Kiếm Tông không tốn nội lực)." },
  1350: { n: "Dưỡng Ngô Kiếm Pháp", prop: "Hỗ trợ bị động", desc: "Kiếm pháp tâm quyết cấp 20 Hoa Sơn, tăng mạnh tỷ lệ chí mạng." },
  1351: { n: "Kim Nhạn Hoành Không", prop: "Công kích ngoại công", desc: "Chiêu thức cấp 30 Kiếm Tông Hoa Sơn, phóng 3 kiếm khí băng hàn xuyên thấu mục tiêu." },
  1354: { n: "Hi Di Kiếm Pháp", prop: "Hỗ trợ bị động", desc: "Kiếm pháp thượng thừa Hoa Sơn, tăng mạnh ngoại công vật lý." },
  1355: { n: "Thiên Thân Đảo Huyền", prop: "Công kích ngoại công", desc: "Tuyệt kỹ cấp 50 Kiếm Tông Hoa Sơn, gọi 4 đạo kiếm ảnh xoay quanh tấn công mục tiêu." },
  1358: { n: "Huyễn Nhãn Vân Yên", prop: "Hỗ trợ bị động", desc: "Trấn phái tâm pháp Hoa Sơn, tăng băng sát ngoại/nội công, sinh lực tối đa và tốc độ di chuyển." },
  1360: { n: "Thương Tùng Nghênh Khách", prop: "Công kích ngoại công", desc: "Tuyệt kỹ cấp 60 Kiếm Tông Hoa Sơn, phóng liên hoàn luồng 18 đạo kiếm khí tam sắc (lam – lục – ngọc) dày đặc xuyên thấu mục tiêu." },
  1363: { n: "Thái Nhạc Tam Thanh Phong", prop: "Công kích ngoại công", desc: "Chiêu thức phản kích của Đoạt Mệnh Liên Hoàn Tam Tiên Kiếm, phóng 3 đạo kiếm khí băng sát hội tụ xuyên mục tiêu." },
  1364: { n: "Đoạt Mệnh Liên Hoàn Tam Tiên Kiếm", prop: "Hỗ trợ chủ động", desc: "Tuyệt kỹ cấp 90 Kiếm Tông Hoa Sơn (bùa 10 phút). Giảm sạch nội lực; trong thời gian tác dụng khi bị công kích có tỉ lệ tự động phóng Thái Nhạc Tam Thanh Phong (3 kiếm) phản kích địch. Đánh Bạch Hồng, Kim Nhạn, Thiên Thân, Thương Tùng giúp giảm thời gian hồi." },
  1365: { n: "Tử Hà Kiếm Khí", prop: "Hỗ trợ bị động", desc: "Tâm pháp cấp 120 Hoa Sơn, tự động hộ thể hồi phục sinh lực khi nguy cấp." },
  1368: { n: "Độc Cô Cửu Kiếm", prop: "Công kích ngoại công", desc: "Chiêu thức xuất chiêu của Cửu Kiếm Hợp Nhất, phóng 4–9 đạo kiếm khí hội tụ xuyên tâm mục tiêu gây sát thương chí tử cực đại." },
  1369: { n: "Cửu Kiếm Hợp Nhất", prop: "Hỗ trợ chủ động", desc: "Tuyệt học cấp 150 Kiếm Tông Hoa Sơn (bùa 10 phút). Giảm sạch nội lực; trong thời gian tác dụng khi tấn công có tỉ lệ tự động phóng Độc Cô Cửu Kiếm (4–9 kiếm) xuyên mục tiêu. Đánh Bạch Hồng, Kim Nhạn, Thiên Thân, Thương Tùng giúp giảm thời gian hồi." },
  1370: { n: "Hạo Nhiên Chi Khí", prop: "Hỗ trợ bị động", desc: "Tâm pháp cấp 120 Hoa Sơn, tăng tỷ lệ hóa giải sát thương (đỡ đòn) khi chiến đấu." },
  // Khí Tông (Nội công — Kiếm)
  1372: { n: "Thanh Vân Tống Sảng", prop: "Công kích nội công", desc: "Chiêu thức nhập môn Khí Tông Hoa Sơn, phóng kiếm khí băng hàn nội công." },
  1374: { n: "Long Nhiễu Thân", prop: "Hỗ trợ bị động", desc: "Tâm pháp Khí Tông Hoa Sơn, tăng nội lực tối đa và tốc độ hồi phục nội lực." },
  1375: { n: "Hải Nạp Bách Xuyên", prop: "Hỗ trợ bị động", desc: "Khí công Hoa Sơn, chuyển hóa một phần sát thương nhận vào thành nội lực." },
  1376: { n: "Long Huyền Kiếm Khí", prop: "Công kích nội công", desc: "Chiêu thức cấp 30 Khí Tông Hoa Sơn, ngưng tụ kiếm khí xoay quanh gây băng sát nội công." },
  1378: { n: "Khí Chấn Sơn Hà", prop: "Hỗ trợ bị động", desc: "Tâm pháp Khí Tông, phản hồi sát thương cận chiến và tầm xa thành nội lực." },
  1379: { n: "Khí Quán Trường Hồng", prop: "Hỗ trợ bị động", desc: "Nội công cao cấp Hoa Sơn, tăng mạnh uy lực chiêu thức theo nội lực." },
  1380: { n: "Ma Vân Kiếm Khí", prop: "Công kích nội công", desc: "Tuyệt kỹ cấp 60 Khí Tông Hoa Sơn, phát động mây kiếm băng sát diện rộng." },
  1382: { n: "Phách Thạch Phá Ngọc", prop: "Công kích nội công", desc: "Tuyệt kỹ cấp 90 Khí Tông Hoa Sơn, 3 đạo khí kình nội công xuyên phá mục tiêu." },
  1384: { n: "Thần Quang Toàn Nhiễu", prop: "Công kích nội công", desc: "Tuyệt học cấp 150 Khí Tông Hoa Sơn, bùng nổ thần quang kiếm khí toàn diện phạm vi lớn." },
  // Sub-skills
  1348: { n: "Vân Chương Hà Úy" },
  1352: { n: "Hữu Phượng Lai Nghi" },
  1353: { n: "Kim Nhạn Hoành Không 2" },
  1356: { n: "Thiên Thân Đảo Huyền 2" },
  1357: { n: "Cao Sơn Lưu Thủy" },
  1359: { n: "Huyễn Nhãn Vân Yên 2" },
  1361: { n: "Thương Tùng Nghênh Khách 2" },
  1362: { n: "Thương Tùng Nghênh Khách 3" },
  1366: { n: "Lạc Nhạn Kinh Hồng" },
  1367: { n: "Tử Hà Kiếm Khí 3" },
  1371: { n: "Hạo Nhiên Chi Khí 2" },
  1373: { n: "Thanh Phong Chiếm Vị" },
  1377: { n: "Long Huyền Kiếm Khí 2" },
  1381: { n: "Kiếm Khí Vô Cấp" },
  1383: { n: "Phách Thạch Phá Ngọc 2" },
  1385: { n: "Thần Quang Toàn Nhiễu 2" },
  1410: { n: "Thương Tùng Nghênh Khách 4" },
  1411: { n: "Vô Cực Kiếm Khí Bạo" },
  1412: { n: "Long Huyền Kiếm Khí Bạo" },
  1413: { n: "Ma Vân Kiếm Khí Bạo" },
  1414: { n: "Bạch Vân Xuất Tụ" },
  1419: { n: "Thất Sát Khí Trường 2" },
  1420: { n: "Kiếm Pháp - Thái Nhạc Tam Thanh Phong" },
  1421: { n: "Kiếm Pháp - Độc Cô Cửu Kiếm" },
};
const LEARNABLE_IDS = [1347, 1349, 1372, 1374, 1350, 1375, 1351, 1376, 1354, 1378, 1355, 1379, 1358, 1360, 1380, 1364, 1382, 1365, 1370, 1369, 1384];
const KIEM_TONG_IDS = new Set([1347, 1351, 1355, 1360, 1363, 1364, 1368, 1369]);
const ALL_HS_IDS = Object.keys(HS_META).map(Number).sort((a, b) => a - b);
const TIERS = {
  "10": [1347, 1349, 1372, 1374],
  "20": [1350, 1375],
  "30": [1351, 1376],
  "40": [1354, 1378],
  "50": [1355, 1379],
  "60": [1358, 1360, 1380],
};
const BOOKS = {
  "90": [1364, 1382],
  "120": [1365, 1370],
  "150": [1369, 1384],
};

// ---- 5. Đọc dữ liệu nguồn từ _slistcache.pak (ưu tiên loose script/skill/huashan.lua đã chỉnh chuẩn) ----
const paks = loadPaks();
const pkSl = paks.find((p) => p.name.toLowerCase() === "_slistcache.pak");
if (!pkSl) throw new Error("Missing _slistcache.pak in CLIEN_ACEV5/data");

const skBuf = readPakEntry(pkSl, pkSl.map.get(gFileName2Id("\\settings\\skills.txt")));
const miBuf = readPakEntry(pkSl, pkSl.map.get(gFileName2Id("\\settings\\missles.txt")));
const looseLuaPath = path.join(CLIENT_ROOT, "script/skill/huashan.lua");
const luaBuf = readPakEntry(pkSl, pkSl.map.get(gFileName2Id("\\script\\skill\\huashan.lua")));
const luaSrc = fs.existsSync(looseLuaPath)
  ? fs.readFileSync(looseLuaPath, "latin1")
  : luaBuf.toString("latin1");
const luaSkills = parseLuaSkills(luaSrc);
console.log("Parsed huashan.lua skills:", Object.keys(luaSkills).length);

const skLines = skBuf.toString("latin1").split(/\r?\n/);
const shdr = skLines[0].split("\t");
const si = (n) => shdr.indexOf(n);
const pcSk = new Map();
for (let i = 1; i < skLines.length; i++) {
  if (!skLines[i]) continue;
  const c = skLines[i].split("\t");
  const id = parseInt(c[si("SkillId")], 10);
  if (id) pcSk.set(id, c);
}

const miLines = miBuf.toString("latin1").split(/\r?\n/);
const mhdr = miLines[0].split("\t");
const mi = (n) => mhdr.indexOf(n);
const pcMi = new Map();
for (let i = 1; i < miLines.length; i++) {
  if (!miLines[i]) continue;
  const c = miLines[i].split("\t");
  const id = parseInt(c[mi("MissleId")], 10);
  if (id) pcMi.set(id, c);
}

// ---- 6. Load target JSONs ----
const skData = JSON.parse(fs.readFileSync(SK_JSON, "utf8"));
const tipData = JSON.parse(fs.readFileSync(TIP_JSON, "utf8"));
const vc = JSON.parse(fs.readFileSync(VC_JSON, "utf8"));
const iconData = JSON.parse(fs.readFileSync(ICON_JSON, "utf8"));
const lknData = JSON.parse(fs.readFileSync(LKN_JSON, "utf8"));
const ktcData = JSON.parse(fs.readFileSync(KTC_JSON, "utf8"));
const dlgData = JSON.parse(fs.readFileSync(DLG_JSON, "utf8"));
const npcThem = JSON.parse(fs.readFileSync(NPCTHEM_JSON, "utf8"));

const sprByPath = new Map();
for (const [h, meta] of Object.entries(vc.spr || {})) {
  if (meta && meta.from) sprByPath.set(meta.from.toLowerCase(), h);
}

function detectSprBlend(buf) {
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

let sprAdded = 0, sprReused = 0, sprMissing = [];
const sprNewFiles = [];
function ensureSpr(rawPath) {
  if (!rawPath || !rawPath.trim()) return null;
  const normKey = rawPath.trim().toLowerCase();
  if (sprByPath.has(normKey)) { sprReused++; return sprByPath.get(normKey); }
  const buf = readClientSpr(paks, rawPath.trim());
  if (!buf) { sprMissing.push(rawPath.trim()); return null; }
  const hash = crypto.createHash("sha1").update(normKey).digest("hex").slice(0, 10);
  const outFile = path.join(VC_SPR_DIR, hash + ".spr");
  if (!fs.existsSync(outFile)) { fs.writeFileSync(outFile, buf); sprNewFiles.push(outFile); }
  const w = buf.readUInt16LE(4), h = buf.readUInt16LE(6);
  const cx = buf.readInt16LE(8), cy = buf.readInt16LE(10);
  const n = buf.readUInt16LE(12), dirs = Math.max(1, buf.readUInt16LE(16));
  const interval = buf.readUInt16LE(18) || 1;
  const matteVal = detectSprBlend(buf) === "add" ? 1 : 0;
  vc.spr[hash] = { from: rawPath.trim(), w, h, cx, cy, n, dirs, interval, blend: "alpha", ...(matteVal ? { matte: matteVal } : {}) };
  sprByPath.set(normKey, hash);
  sprAdded++;
  return hash;
}

const parseAnimInfo = (str) => {
  const clean = String(str || "").replace(/^["'\s]+|["'\s]+$/g, "");
  const p = clean.split(",").map((x) => parseInt(x.trim(), 10) || 0);
  return { n: p[0] || 0, dirs: Math.max(1, p[1] || 1), interval: Math.max(1, p[2] || 1) };
};

let miAdded = 0;
function compileMissile(mid, force = false) {
  if (!mid) return;
  if (!force && vc.mi[mid]) return;
  const c = pcMi.get(mid);
  if (!c) return;
  const num = (col, def = 0) => { const idx = mi(col); return idx >= 0 && c[idx] !== "" && c[idx] != null ? parseInt(c[idx], 10) || 0 : def; };
  const str = (col) => { const idx = mi(col); return idx >= 0 ? (c[idx] || "").trim() : ""; };
  const a = [null, null, null, null], b = [null, null, null, null];
  for (let k = 1; k <= 4; k++) {
    const fA = str("AnimFile" + k);
    if (fA) {
      const h = ensureSpr(fA);
      if (h) {
        const info = parseAnimInfo(str("AnimFileInfo" + k));
        const sp = vc.spr[h];
        const dirs = sp.dirs || info.dirs || 1;
        const n = info.n >= dirs ? info.n : sp.n;
        a[k - 1] = { spr: h, n, dirs, interval: info.interval || 1 };
      }
    }
    const fB = str("AnimFileB" + k);
    if (fB) {
      const h = ensureSpr(fB);
      if (h) {
        const info = parseAnimInfo(str("AnimFileInfoB" + k));
        const sp = vc.spr[h];
        const dirs = sp.dirs || info.dirs || 1;
        const n = info.n >= dirs ? info.n : sp.n;
        b[k - 1] = { spr: h, n, dirs, interval: info.interval || 1 };
      }
    }
  }
  vc.mi[mid] = {
    n: str("MissleName") || `Missle #${mid}`,
    move: num("MoveKind", 1),
    follow: num("FollowKind", 0),
    colFollow: num("ColFollowTarget", 0),
    h: num("MissleHeight", 10),
    colR: Math.max(1, num("CollidRange", 1)),
    range: num("IsRangeDmg", 0),
    dmgR: Math.max(1, num("DmgRange", 1)),
    dmgInt: num("DmgInterval", num("DamageInterval", 0)),
    life: Math.max(1, num("LifeTime", 16)),
    speed: num("Speed", 24),
    zs: num("Zspeed", num("ZSpeed", 0)),
    za: num("Zacc", num("ZAcc", 0)),
    loop: num("LoopPlay", 0),
    subLoop: num("SubLoop", 0),
    subStart: num("SubStart", 0),
    subStop: num("SubStop", 0),
    destroy: num("AutoExplode", 0) ? 0 : 1,
    colVanish: num("ColVanish", 1),
    slow: 0,
    friend: num("CanColFriend", 0),
    explode: num("AutoExplode", 0),
    miss: 0,
    p: [num("Param1", 0), num("Param2", 0), num("Param3", 0)],
    multi: num("MultiShow", 0),
    a, b,
    snd: [null, null, null, null],
  };
  miAdded++;
}

// ---- 7. Compile all Hoa Sơn skills -> skills.json, vocong.json, tip.json, icon PNGs ----
// Force-compile core Hoa Sơn missiles 412..429 (including 423 Ma Vân Kiếm Khí!)
for (let mid = 412; mid <= 429; mid++) compileMissile(mid, true);
// Per-missile fixes for clean visuals & official combat feel
if (vc.mi[413]) { vc.mi[413].colVanish = 0; vc.mi[413].dmgInt = 6; } // Kim Nhạn Hoành Không: xuyên mượt
if (vc.mi[414]) { vc.mi[414].colVanish = 0; vc.mi[414].life = 32; vc.mi[414].dmgInt = 8; vc.mi[414].dmgR = 2; vc.mi[414].colR = 2; vc.mi[414].range = 1; } // Thiên Thân Đảo Huyền: 4 kiếm ảnh xoay quanh
for (const mid of [415, 416, 417]) {
  if (vc.mi[mid]) { vc.mi[mid].colVanish = 0; vc.mi[mid].dmgInt = 10; vc.mi[mid].range = 0; vc.mi[mid].colR = 1; }
}
// Dedicated piercing tier-2 missiles (colVanish: 0 so procs always render & strike cleanly)
if (vc.mi[418]) {
  // 1363 Thái Nhạc Tam Thanh Phong / 1368 Độc Cô Cửu Kiếm: tỏa ra -> uốn cong hội tụ -> xuyên thẳng qua người quái (1 hit/đạn/mục tiêu)
  vc.mi[418].colVanish = 0;
  vc.mi[418].dmgInt = 0;
  vc.mi[418].life = 32;
  vc.mi[430] = {
    ...structuredClone(vc.mi[418]),
    n: "Đoạt Mệnh Liên Hoàn Tam Tiên Kiếm",
    move: 1,
    colVanish: 0,
    range: 1,
    dmgR: 2,
    dmgInt: 8,
    life: 22,
    speed: 32,
  };
  vc.mi[431] = {
    ...structuredClone(vc.mi[418]),
    n: "Cửu Kiếm Hợp Nhất",
    move: 1,
    colVanish: 0,
    range: 1,
    dmgR: 2,
    dmgInt: 12,
    life: 12,
    speed: 20,
  };
  // 9x Thái Nhạc Tam Thanh Phong (1363 — 3 kiếm) & 15x Độc Cô Cửu Kiếm (1368 — 9 kiếm): tỏa ra -> bẻ góc sắc hội tụ thẳng -> xuyên nhẹ
  vc.mi[418].life = 38;
  vc.mi[418].speed = 32;
  vc.mi[418].star = 1;
  vc.mi[418].turnT = 4.2;
  vc.mi[418].turnSpd = 42;
  vc.mi[418].pierceT = 2.5;
  vc.mi[432] = {
    ...structuredClone(vc.mi[418]),
    n: "Độc Cô Cửu Kiếm",
    move: 5,
    colVanish: 0,
    dmgInt: 0,
    life: 38,
    speed: 32,
    star: 1,
    turnT: 5.2,
    turnSpd: 42,
    pierceT: 2.5,
  };
}
if (vc.mi[421]) { vc.mi[421].life = 54; vc.mi[421].dmgInt = 9; vc.mi[421].dmgR = 5; vc.mi[421].colR = 5; vc.mi[421].range = 1; vc.mi[421].colVanish = 0; } // Long Huyền: 3s AoE
if (vc.mi[423]) { vc.mi[423].life = 54; vc.mi[423].dmgInt = 9; vc.mi[423].dmgR = 5; vc.mi[423].colR = 5; vc.mi[423].range = 1; vc.mi[423].colVanish = 0; } // Ma Vân: 3s AoE
for (const mid of [420, 422, 424]) {
  if (vc.mi[mid]) { vc.mi[mid].life = 28; vc.mi[mid].dmgInt = 14; vc.mi[mid].dmgR = 5; vc.mi[mid].colR = 5; vc.mi[mid].range = 1; vc.mi[mid].colVanish = 0; }
}
if (vc.mi[425]) {
  // Thần Quang Toàn Nhiễu 150x: gắn sprite xoáy khí + bùng nổ thực từ 420 & 424 (gốc bị trống!)
  vc.mi[425].move = 0;
  vc.mi[425].speed = 0;
  vc.mi[425].life = 36;
  vc.mi[425].range = 1;
  vc.mi[425].colR = 5;
  vc.mi[425].dmgR = 5;
  vc.mi[425].dmgInt = 9;
  vc.mi[425].colVanish = 0;
  vc.mi[425].explode = 1;
  if (vc.mi[420] && vc.mi[420].a[1]) vc.mi[425].a[1] = { ...vc.mi[420].a[1] };
  if (vc.mi[424] && vc.mi[424].a[1]) vc.mi[425].a[2] = { ...vc.mi[424].a[1] };
}

const iconNewFiles = [];
const scaleRange = (arr, k) => arr.map(([p1, p2, p3]) => [Math.round(p1 * k), p2, Math.round(p3 * k)]);
let skCount = 0, iconsOk = 0;

for (const id of ALL_HS_IDS) {
  const c = pcSk.get(id);
  if (!c) { console.warn("Missing skill row in _slistcache.pak:", id); continue; }
  const num = (col, def = 0) => { const idx = si(col); return idx >= 0 && c[idx] !== "" && c[idx] != null ? parseInt(c[idx], 10) || 0 : def; };
  const str = (col) => { const idx = si(col); return idx >= 0 ? (c[idx] || "").trim() : ""; };
  const meta = HS_META[id];
  let req = num("ReqLevel", 10);
  const max = [1368, 1369, 1384].includes(id) ? 26 : id === 1358 ? 30 : Math.max(1, num("MaxLevel", 20));
  const evalMax = max + 6;
  let style = num("SkillStyle", 0);
  let eqt = num("EqtLimit", -2);
  let exp = num("IsExpSkill", 0);
  if ([1363, 1364, 1382, 1365, 1370, 1368, 1369, 1384].includes(id)) exp = 1;
  if (id === 1350) req = 20;
  if (id === 1358) { style = 3; eqt = -2; } // Huyễn Nhãn Vân Yên: passive clean in skillB
  if (id === 1364) { req = 90; style = 2; eqt = -2; }
  if (id === 1365) { req = 120; style = 3; eqt = -2; }
  if (id === 1366) { style = 2; eqt = -2; } // Lạc Nhạn Kinh Hồng: self-heal buff
  if (id === 1369) { req = 150; style = 2; eqt = -2; }
  if (id === 1370) { req = 120; style = 3; eqt = -2; }

  // Build lv map from LvlSetting1..20 / LvlData1..20 via huashan.lua
  const lv = {};
  for (let i = 1; i <= 20; i++) {
    const attrKey = str("LvlSetting" + i);
    let luaKey = str("LvlData" + i);
    if (!attrKey || !luaKey) continue;
    if (luaKey === "qingfeng_songshuang" && !luaSkills[luaKey]) luaKey = "wuji_jianqi1";
    const tbl = luaSkills[luaKey];
    if (!tbl || !tbl[attrKey]) continue;
    lv[attrKey] = evalAttrLevels(tbl[attrKey], evalMax);
  }

  // Exact per-skill Lua fixes & balancing (authentic Kingsoft VNG Hoa Sơn Kiếm Tông)
  if (id === 1349) {
    // Khôi phục trừ sạch nội lực gốc của Kiếm Tông Tổng Quyết (tính năng gốc); bỏ attackspeed_yan_v trùng lặp
    delete lv.attackspeed_yan_v;
    lv.manareplenish_v = evalAttrLevels([[[1, -10000], [20, -10000]], [[1, -1], [2, -1]]], evalMax);
    lv.manareplenish_p = evalAttrLevels([[[1, -200], [20, -200]], [[1, -1], [2, -1]]], evalMax);
    if (luaSkills.jianzong_zongjue && luaSkills.jianzong_zongjue.lifemax_yan_p) {
      lv.lifemax_yan_p = evalAttrLevels(luaSkills.jianzong_zongjue.lifemax_yan_p, evalMax);
    } else if (!lv.lifemax_yan_p) {
      lv.lifemax_yan_p = evalAttrLevels([[[1, 10], [25, 30], [36, 30]], [[1, -1], [2, -1]]], evalMax);
    }
  }
  const RCD_LUA = { 1347: "baihong_guanri", 1351: "jinyan_hengkong", 1355: "tianshen_daoxuan", 1360: "cangsong_yingke" };
  if (RCD_LUA[id] && luaSkills[RCD_LUA[id]]) {
    const rt = luaSkills[RCD_LUA[id]];
    if (rt.reduceskillcd1) lv.reduceskillcd1 = evalAttrLevels(rt.reduceskillcd1, evalMax);
    if (rt.reduceskillcd2) lv.reduceskillcd2 = evalAttrLevels(rt.reduceskillcd2, evalMax);
  }
  if (id === 1358 && luaSkills.huanyan_yunyan && luaSkills.huanyan_yunyan.addcolddamage_v) {
    // Bổ sung addcolddamage_v cho Kiếm Tông ngoại công (có trong loose huashan.lua)
    lv.addcolddamage_v = evalAttrLevels(luaSkills.huanyan_yunyan.addcolddamage_v, evalMax);
    if (luaSkills.huanyan_yunyan.addcoldmagic_v) {
      lv.addcoldmagic_v = evalAttrLevels(luaSkills.huanyan_yunyan.addcoldmagic_v, evalMax);
    }
  }
  if ([1360, 1361, 1362].includes(id)) {
    lv.physicsenhance_p = evalAttrLevels([[[1, 15], [20, 55], [26, 70], [32, 85]]], evalMax);
    lv.colddamage_v = evalAttrLevels([[[1, 15], [20, 70], [26, 100]], [[1, 0], [2, 0]], [[1, 20], [20, 95], [26, 135]]], evalMax);
    lv.seriesdamage_p = evalAttrLevels([[[1, 10], [20, 35], [26, 45]]], evalMax);
  }
  if (id === 1363) {
    // Chiêu phóng tự động của bùa 1364 — giữ nguyên sát thương gốc duoming_lianhuan, không tốn nội lực, không gắn event tầng 2
    delete lv.skill_cost_v;
    delete lv.skill_startevent;
    delete lv.skill_showevent;
    delete lv.skill_eventskilllevel;
  }
  if (id === 1364) {
    // Bùa chủ động 9x gốc (duoming_start): 10 phút, trừ sạch nội lực, khi bị công kích có tỉ lệ 1%->3% phóng 1363 (hồi gốc 15s, giảm bởi reduceskillcd)
    delete lv.skill_cost_v;
    delete lv.skill_startevent;
    lv.autoreplyskill = evalAttrLevels([[[1, 1363 * 256 + 1], [20, 1363 * 256 + 20], [21, 1363 * 256 + 21]], [[1, 10 * 60 * 18], [20, 10 * 60 * 18]], [[1, 15 * 18 * 256 + 1], [20, 15 * 18 * 256 + 3], [31, 15 * 18 * 256 + 3], [32, 15 * 18 * 256 + 3]]], evalMax);
    lv.manareplenish_v = evalAttrLevels([[[1, -10000], [20, -10000]], [[1, 10 * 60 * 18], [2, 10 * 60 * 18]]], evalMax);
    lv.manareplenish_p = evalAttrLevels([[[1, -200], [20, -200]], [[1, 10 * 60 * 18], [2, 10 * 60 * 18]]], evalMax);
    lv.skill_eventskilllevel = Array.from({ length: evalMax }, (_, i) => [i + 1, 0, 0]);
    lv.skill_showevent = Array.from({ length: evalMax }, () => [1, 0, 0]);
    if (luaSkills.duoming_lianhuan && luaSkills.duoming_lianhuan.addskilldamage1) {
      lv.addskilldamage1 = evalAttrLevels(luaSkills.duoming_lianhuan.addskilldamage1, evalMax);
    }
  }
  if (id === 1368) {
    // Chiêu phóng tự động của bùa 1369 — giữ nguyên sát thương gốc jiujian_heyi (4->9 kiếm), không tốn nội lực, không gắn event tầng 2
    delete lv.skill_cost_v;
    delete lv.skill_startevent;
    delete lv.skill_showevent;
    delete lv.skill_eventskilllevel;
  }
  if (id === 1369) {
    // Bùa chủ động 15x gốc (jiujian_start): 10 phút, trừ sạch nội lực, khi tấn công có tỉ lệ 1%->5% phóng 1368 (hồi gốc 15s, giảm bởi reduceskillcd)
    delete lv.skill_cost_v;
    delete lv.skill_startevent;
    lv.autoattackskill = evalAttrLevels([[[1, 1368 * 256 + 1], [20, 1368 * 256 + 20], [21, 1368 * 256 + 21]], [[1, 10 * 60 * 18], [20, 10 * 60 * 18]], [[1, 15 * 18 * 256 + 1], [20, 15 * 18 * 256 + 5], [31, 15 * 18 * 256 + 5], [32, 15 * 18 * 256 + 5]]], evalMax);
    lv.manareplenish_v = evalAttrLevels([[[1, -10000], [20, -10000]], [[1, 10 * 60 * 18], [2, 10 * 60 * 18]]], evalMax);
    lv.manareplenish_p = evalAttrLevels([[[1, -200], [20, -200]], [[1, 10 * 60 * 18], [2, 10 * 60 * 18]]], evalMax);
    lv.skill_eventskilllevel = Array.from({ length: evalMax }, (_, i) => [i + 1, 0, 0]);
    lv.skill_showevent = Array.from({ length: evalMax }, () => [1, 0, 0]);
  }
  if (KIEM_TONG_IDS.has(id)) delete lv.skill_cost_v;
  if (id === 1370) {
    lv.addblockrate = evalAttrLevels([[[1, 6], [20, 30], [26, 36]], [[1, -1], [26, -1]], [[1, 0], [26, 0]]], evalMax);
  }
  if (id === 1376) {
    lv.addskilldamage2 = evalAttrLevels([[[1, 1384], [2, 1384]], [[1, 0], [2, 0]], [[1, 1], [20, 50], [26, 60]]], evalMax);
    lv.skill_cost_v = evalAttrLevels([[[1, 25], [20, 85], [26, 105]]], evalMax);
  }
  if (id === 1380) {
    lv.addskilldamage2 = evalAttrLevels([[[1, 1384], [2, 1384]], [[1, 0], [2, 0]], [[1, 1], [20, 60], [26, 70]]], evalMax);
    lv.skill_cost_v = evalAttrLevels([[[1, 35], [20, 110], [26, 135]]], evalMax);
  }
  if (id === 1382) {
    lv.addskilldamage1 = evalAttrLevels([[[1, 1384], [2, 1384]], [[1, 0], [2, 0]], [[1, 1], [20, 70], [26, 80]]], evalMax);
  }
  if (id === 1384) {
    lv.colddamage_v = evalAttrLevels([[[1, 160], [20, 2200], [26, 3200]], [[1, 0], [2, 0]], [[1, 220], [20, 2800], [26, 4000]]], evalMax);
    lv.seriesdamage_p = evalAttrLevels([[[1, 30], [20, 80], [26, 95]]], evalMax);
    lv.skill_cost_v = evalAttrLevels([[[1, 50], [20, 120], [26, 150]]], evalMax);
  }
  if ([1412, 1413].includes(id)) {
    lv.stun_p = evalAttrLevels([[[1, 25], [20, 60], [26, 70]], [[1, 18], [20, 54], [26, 60]], [[1, 0], [26, 0]]], evalMax);
  }

  // Ensure Khí Tông active skills deal direct cold damage + seriesdamage_p immediately
  const lx2 = luaSkills.longxuan2;
  if (lx2 && lx2.colddamage_v) {
    const lxCold = evalAttrLevels(lx2.colddamage_v, evalMax);
    const lxSer = lx2.seriesdamage_p ? evalAttrLevels(lx2.seriesdamage_p, evalMax) : null;
    if (id === 1372 && !lv.colddamage_v && luaSkills.wuji_jianqi1 && luaSkills.wuji_jianqi1.colddamage_v) {
      lv.colddamage_v = evalAttrLevels(luaSkills.wuji_jianqi1.colddamage_v, evalMax);
      if (!lv.seriesdamage_p) lv.seriesdamage_p = evalAttrLevels([[[1, 15], [20, 45]]], evalMax);
    } else if (id === 1376 && !lv.colddamage_v) {
      lv.colddamage_v = scaleRange(lxCold, 0.75);
      if (lxSer && !lv.seriesdamage_p) lv.seriesdamage_p = lxSer;
    } else if (id === 1380 && !lv.colddamage_v) {
      lv.colddamage_v = scaleRange(lxCold, 1.0);
      if (lxSer && !lv.seriesdamage_p) lv.seriesdamage_p = lxSer;
    }
  }
  // Only add fallback skill_cost_v for Khí Tông active skills (Kiếm Tông skills cost 0 MP)
  if (LEARNABLE_IDS.includes(id) && style === 0 && !KIEM_TONG_IDS.has(id) && !lv.skill_cost_v) {
    const baseMana = req >= 150 ? 45 : req >= 90 ? 35 : req >= 60 ? 25 : req >= 30 ? 18 : 12;
    lv.skill_cost_v = evalAttrLevels([[[1, baseMana], [20, baseMana + 25]]], evalMax);
  }

  let startId = num("StartSkillId", 0);
  const flyId = num("FlySkillId", 0);
  const colId = num("CollidSkillId", 0);
  let vanId = num("VanishedSkillId", 0);
  let childId = num("ChildSkillId", 0);
  const series = id === 1358 || style === 3 ? -1 : 2;
  let radius = Math.max(0, num("AttackRadius", style === 0 ? 400 : 0));
  let numMis = Math.max(0, num("ChildSkillNum", style === 0 ? 1 : 0));
  let form = num("MisslesForm", style === 3 ? 7 : 1);
  let p1 = num("Param1", 0), p2 = num("Param2", 0);
  let wait = num("WaitTime", 0);
  let gen = num("MslsGenerate", 0);
  let genData = num("MslsGenerateData", 0);
  let evDelay = 0;
  let tpc = num("TimePerCast", 0);
  let lr = num("LRSkill", style === 3 ? 3 : 0);
  let phys = num("IsPhysical", 0);

  // Per-skill clean routing, forms & event chains
  if (id === 1351) { startId = 0; p1 = 18; p2 = 0; }
  if (id === 1355) { startId = 0; form = 3; numMis = 4; p1 = 1; p2 = 36; }
  if (id === 1360) { startId = 1361; form = 0; numMis = 6; p1 = 8;  p2 = 0; gen = 4; genData = 15; wait = 0; evDelay = 2; childId = 415; }
  if (id === 1361) { startId = 1362; form = 0; numMis = 6; p1 = 5;  p2 = 0; gen = 4; genData = 15; wait = 0; evDelay = 2; childId = 416; }
  if (id === 1362) { startId = 0;    form = 0; numMis = 6; p1 = 10; p2 = 0; gen = 4; genData = 15; wait = 0; childId = 417; }
  if (id === 1363) { startId = 0; p1 = 8; p2 = 0; gen = 0; genData = 0; childId = 418; form = 2; numMis = 3; phys = 1; radius = 480; }
  if (id === 1364) { style = 2; lr = 2; req = 90; eqt = -2; childId = 0; startId = 1420; form = 7; numMis = 0; gen = 0; genData = 0; }
  if (id === 1366) { childId = 0; startId = 0; }
  if (id === 1368) { startId = 0; childId = 432; form = 3; numMis = 9; p1 = 0; p2 = 0; gen = 0; genData = 0; phys = 1; radius = 480; }
  if (id === 1369) { style = 2; lr = 2; req = 150; eqt = -2; childId = 0; startId = 1421; form = 7; numMis = 0; gen = 0; genData = 0; }
  if (id === 1370) { lr = 3; }
  if (id === 1376) { startId = 0; vanId = 1412; form = 6; numMis = 1; childId = 421; }
  if (id === 1380) { startId = 0; vanId = 1413; form = 6; numMis = 1; childId = 423; tpc = 18; }
  if (id === 1384) { startId = 0; vanId = 1413; form = 6; numMis = 1; childId = 425; tpc = 18; }
  if ([1411, 1412, 1413].includes(id)) { form = 6; numMis = 1; }

  const isSelfBuff = [1364, 1366, 1369].includes(id);
  const tgt = {
    only: num("TargetOnly", 0),
    enemy: isSelfBuff ? 0 : (style === 0 ? 1 : num("TargetEnemy", 0)),
    ally: num("TargetAlly", 0),
    self: isSelfBuff ? 1 : (style === 3 ? 0 : num("TargetSelf", 0)),
  };

  skData.skills[id] = {
    id,
    n: meta.n,
    prop: meta.prop || (style === 3 ? "Hỗ trợ bị động" : style === 2 ? "Hỗ trợ chủ động" : "Công kích nội công"),
    desc: meta.desc || "",
    series,
    req,
    max,
    style,
    attrib: id === 1358 ? 504 : num("Attrib", style === 3 ? 504 : 501),
    eqt,
    horse: num("HorseLimit", 0),
    melee: num("IsMelee", 0),
    phys,
    aura: 0,
    radius,
    anim: num("CharAnimId", style === 3 ? 14 : 10),
    wait,
    target: { enemy: tgt.enemy, ally: tgt.ally, self: tgt.self, only: tgt.only },
    missileN: numMis,
    missileLevel: num("ChildSkillLevel", -1),
    base: num("BaseSkill", style === 0 ? 1 : 0),
    exp,
    cost: { type: num("SkillCostType", 0), v: num("CostValue", 0) },
    state: num("StateSpecialId", 0),
    sub: { child: childId, start: startId, fly: flyId, collide: colId, vanish: vanId },
    script: "\\script\\skill\\huashan.lua",
    lv,
    lvKeys: Object.keys(lv),
  };

  if (LEARNABLE_IDS.includes(id)) {
    tipData.names = tipData.names || {};
    tipData.desc = tipData.desc || {};
    tipData.names[id] = meta.n;
    tipData.desc[id] = meta.desc || "";
  }

  // Compile vocong entry + missile + sprite (do NOT put dummy 1420/1421 into vc.sk[1364/1369].ev.start; keep only in skills.json sub.start for tooltip)
  const ev = {};
  if (startId && HS_META[startId] && startId !== 1420 && startId !== 1421) ev.start = startId;
  if (flyId && HS_META[flyId]) ev.fly = flyId;
  if (colId && HS_META[colId]) ev.collide = colId;
  if (vanId && HS_META[vanId]) ev.vanish = vanId;
  let mis = 0, kid = 0;
  if (style === 0 && childId) { mis = childId; if (mis !== 430 && mis !== 431 && mis !== 432) compileMissile(mis, false); }
  else if (childId && style !== 3 && !isSelfBuff) { kid = childId; }
  const pre = ensureSpr(str("PreCastSpr"));
  vc.sk[id] = {
    n: meta.n,
    style,
    form,
    gen,
    genData,
    ...(mis ? { mis } : {}),
    ...(kid ? { kid } : {}),
    num: Math.max(style === 0 ? 1 : 0, numMis),
    kidLv: num("ChildSkillLevel", -1),
    base: num("BaseSkill", style === 0 ? 1 : 0),
    anim: num("CharAnimId", style === 3 ? 14 : 10),
    melee: num("IsMelee", 0),
    wait,
    tpc,
    radius,
    useAR: num("IsUseAR", 0),
    byMis: num("ByMissle", style === 0 ? 1 : 0),
    lr,
    aura: 0,
    shadow: num("MaxShadowNum", 0),
    ev,
    ...(evDelay ? { evDelay } : {}),
    evLv: num("EventSkillLevel", 0),
    doHurt: num("DoHurt", 0),
    p: [p1, p2],
    tgt,
    phys,
    series,
    pre: pre || null,
    snd: [null, null],
    state: num("StateSpecialId", 0),
  };

  // Extract icon PNG from SkillIcon SPR (1370 falls back to 1365 icon if blank)
  let iconSpr = str("SkillIcon");
  if (!iconSpr && id === 1370 && pcSk.get(1365)) {
    iconSpr = (pcSk.get(1365)[si("SkillIcon")] || "").trim();
  }
  if (iconSpr && LEARNABLE_IDS.includes(id)) {
    const buf = readClientSpr(paks, iconSpr);
    const png = sprFrame0ToPng(buf);
    if (png) {
      const fn = `hs_${id}.png`;
      fs.writeFileSync(path.join(ICON_DIR, fn), png);
      iconData.skills[String(id)] = `skill/${fn}`;
      iconNewFiles.push(`assets/web/icon/skill/${fn}`);
      iconsOk++;
    } else {
      console.warn("Missing icon PNG for skill", id, iconSpr);
    }
  }
  skCount++;
}

// Ensure tip.learn includes exactly the 21 learnable Hoa Sơn skills (remove 1363/1368 sub-skills, keep 1364/1369 buffs)
tipData.learn = Array.from(new Set([...(tipData.learn || []).map(Number).filter((x) => x !== 1363 && x !== 1368), ...LEARNABLE_IDS]));
iconData.skills["1363"] = "skill/hs_1364.png";
iconData.skills["1368"] = "skill/hs_1369.png";
tipData.magic = tipData.magic || {};
tipData.magic.autorescueskill = "Khi sinh lực dưới 25%, có <color=orange>#d9-%<color> tỉ lệ tự động thi triển <color=water>#l4-<color> cấp <color=orange>#d7-";
tipData.magic.autoattackskill = "Khi xuất chiêu tấn công, có <color=orange>#d9-%<color> tỉ lệ tự động thi triển <color=water>#l4-<color> cấp <color=orange>#d7-";
tipData.magic.frozen_action = "Đóng băng kẻ địch tại chỗ: #f2 giây";
tipData.magic.addblockrate = "Tỷ lệ hóa giải sát thương (đỡ đòn): #d1+%";

// Upsert Hoa Sơn faction entry (id: 10)
const hsFac = {
  id: 10,
  key: "huashan",
  n: "Hoa Sơn phái",
  series: 2,
  skills: LEARNABLE_IDS,
  camp: 3,
  campVi: "trung lập",
  tiers: TIERS,
  books: BOOKS,
};
const fIdx = skData.factions.findIndex((f) => f.id === 10 || f.key === "huashan");
if (fIdx >= 0) skData.factions[fIdx] = hsFac;
else skData.factions.push(hsFac);

// ---- 8. Luyện kỹ năng curves (90x / 120x / 150x) ----
const curve90 = lknData.ky["328"] || lknData.ky["318"] || Object.values(lknData.ky)[0];
const curve120 = lknData.ky["712"] || curve90.map((v) => Math.round(v * 2));
const curve150 = lknData.ky["1061"] || curve90.map((v) => Math.round(v * 1.6));
lknData.ky["1364"] = [...curve90];
delete lknData.ky["1363"];
lknData.ky["1382"] = [...curve90];
lknData.ky["1365"] = [...curve120];
lknData.ky["1370"] = [...curve120];
lknData.ky["1369"] = [...curve150];
delete lknData.ky["1368"];
lknData.ky["1384"] = [...curve150];
lknData.ten = lknData.ten || {};
lknData.ten["1364"] = "Đoạt Mệnh Liên Hoàn Tam Tiên Kiếm";
delete lknData.ten["1363"];
lknData.ten["1382"] = "Phách Thạch Phá Ngọc";
lknData.ten["1365"] = "Tử Hà Kiếm Khí";
lknData.ten["1370"] = "Hạo Nhiên Chi Khí";
lknData.ten["1369"] = "Cửu Kiếm Hợp Nhất";
delete lknData.ten["1368"];
lknData.ten["1384"] = "Thần Quang Toàn Nhiễu";

// ---- 9. Kỳ Trân Các: thêm sách 90x / 120x / 150x Hoa Sơn (gỡ bản trùng 1363/1368) ----
const hsBooks = [
  ["ms:hs90k", { n: "Hoa Sơn Kiếm Tông Mật Tịch (90)", intro: "Bí kíp Kiếm Tông Hoa Sơn, lĩnh hội tuyệt kỹ <Đoạt Mệnh Liên Hoàn Tam Tiên Kiếm>.", ic: "item/questkey/obj_item_lection.png", c: [1, 1], o: 341, ktc: 1, dung: { loai: "sach", chieu: 1364, lv: 1, phai: 10, cap: 80 } }, 25],
  ["ms:hs90q", { n: "Hoa Sơn Khí Tông Mật Tịch (90)", intro: "Bí kíp Khí Tông Hoa Sơn, lĩnh hội tuyệt kỹ <Phách Thạch Phá Ngọc>.", ic: "item/questkey/obj_item_lection.png", c: [1, 1], o: 341, ktc: 1, dung: { loai: "sach", chieu: 1382, lv: 1, phai: 10, cap: 80 } }, 25],
  ["ms:hs120b", { n: "Hạo Nhiên Chi Khí Mật Tịch (120)", intro: "Tâm pháp 120 Hoa Sơn, lĩnh hội <Hạo Nhiên Chi Khí>.", ic: "item/questkey/obj_item_lection.png", c: [1, 1], o: 341, ktc: 1, dung: { loai: "sach", chieu: 1370, lv: 1, phai: 10, cap: 120 } }, 35],
  ["ms:hs150k", { n: "Cửu Kiếm Hợp Nhất Mật Tịch (150)", intro: "Tuyệt học 150 Kiếm Tông Hoa Sơn, lĩnh hội <Cửu Kiếm Hợp Nhất>.", ic: "item/questkey/obj_item_lection.png", c: [1, 1], o: 341, ktc: 1, dung: { loai: "sach", chieu: 1369, lv: 1, phai: 10, cap: 150 } }, 50],
  ["ms:hs150q", { n: "Thần Quang Toàn Nhiễu Mật Tịch (150)", intro: "Tuyệt học 150 Khí Tông Hoa Sơn, lĩnh hội <Thần Quang Toàn Nhiễu>.", ic: "item/questkey/obj_item_lection.png", c: [1, 1], o: 341, ktc: 1, dung: { loai: "sach", chieu: 1384, lv: 1, phai: 10, cap: 150 } }, 50],
];
const biKipTab = ktcData.the && ktcData.the.find((t) => /bí kíp/i.test(t.n || ""));
for (const oldBk of ["ms:hs90k2", "ms:hs150k2"]) {
  delete ktcData.items[oldBk];
  if (biKipTab) biKipTab.hang = biKipTab.hang.filter((x) => x.k !== oldBk);
}
for (const [bk, bObj, gia] of hsBooks) {
  ktcData.items[bk] = bObj;
  if (biKipTab && !biKipTab.hang.some((x) => x.k === bk)) {
    const trIdx = biKipTab.hang.findIndex((x) => x.trangMoi);
    if (trIdx >= 0) biKipTab.hang.splice(trIdx, 0, { k: bk, gia });
    else biKipTab.hang.push({ k: bk, gia });
  }
}

// ---- 10. NPC Tiếp dẫn Hoa Sơn tại Ba Lăng huyện (map 53) ----
const existingFacKeys = Object.keys(dlgData.npcs).filter((k) => k !== "huashan");
const hsOther = {};
const hsNodes = {
  "eligible:default_talk": {
    t: "talk",
    text: ["Hoa Sơn phái ta nổi danh thiên hạ với Kiếm Tông tinh diệu và Khí Tông hùng hậu. Nay giang hồ loạn lạc, bản phái rộng cửa thu nạp đệ tử hệ Thủy tài đức."],
    next: "eligible:enroll_select",
  },
  "eligible:enroll_select": {
    t: "say",
    text: ["Các hạ có muốn bái nhập Hoa Sơn phái của chúng ta không?"],
    opts: [
      ["Gia nhập Hoa Sơn phái", "eligible:go"],
      ["Để ta suy nghĩ kỹ lại xem", ""],
    ],
  },
  "eligible:go": {
    t: "act",
    acts: [
      ["SetRevPos", 53, 19],
      ["SetFaction", "huashan"],
      ["SetCamp", 3],
      ["SetCurCamp", 3],
      ["SetRank", 31],
      ["learn", 10],
      ["Msg2Player", "Hoan nghênh bạn gia nhập Hoa Sơn phái! Học được Bạch Hồng Quán Nhật, Kiếm Tông Tổng Quyết, Thanh Vân Tống Sảng, Long Nhiễu Thân."],
      ["AddNote", "gia nhập Hoa Sơn phái"],
      ["Msg2Faction", "huashan", "{TEN} từ hôm nay gia nhập Hoa Sơn phái. Xin bái kiến các vị sư huynh sư tỷ!", "{TEN}"],
    ],
  },
  "low:default_talk": {
    t: "talk",
    text: ["Các hạ tuy có tư chất hệ Thủy, nhưng hãy rèn luyện đạt cấp 10 rồi quay lại bái nhập Hoa Sơn phái."],
    next: "",
  },
  "otherSeries:default_talk": {
    t: "talk",
    text: ["Hoa Sơn phái ta chỉ thu nạp đệ tử mang ngũ hành hệ Thủy. (Nếu muốn đổi sang Hoa Sơn phái, hãy dùng Tín vật môn phái tại Lãnh Ngạo Thần.)"],
    next: "",
  },
  "member:default_talk": {
    t: "say",
    text: ["Đồng môn sư đệ / sư muội, kiếm ý hôm nay đã tinh tiến thêm chưa?"],
    opts: [
      ["Nhờ sư huynh chỉ điểm thêm", ""],
      ["Cáo từ", ""],
    ],
  },
};
for (const fk of existingFacKeys) {
  hsOther[fk] = `o_${fk}:default_talk`;
  hsNodes[`o_${fk}:default_talk`] = {
    t: "talk",
    text: ["Thì ra là đồng đạo từ quý phái ghé thăm. Kiếm tông khí tông vốn đồng nguyên, hẹn ngày luận kiếm trên đỉnh Hoa Sơn!"],
    next: "",
  };
  const nObj = dlgData.npcs[fk];
  if (nObj && nObj.cases && nObj.cases.other) {
    nObj.cases.other.huashan = "o_huashan:default_talk";
    nObj.nodes["o_huashan:default_talk"] = {
      t: "talk",
      text: ["Các hạ là đệ tử Hoa Sơn phái! Nghe danh Độc Cô Cửu Kiếm đã lâu, hẹn ngày so tài cùng bản phái."],
      next: "",
    };
  }
}
dlgData.npcs.huashan = {
  fac: 10,
  name: "Hoa Sơn Đệ Tử",
  tpl: 171,
  res: "enemy169",
  kind: 3,
  tplName: "Đệ tử Hoa Sơn phái",
  cases: {
    eligible: "eligible:default_talk",
    low: "low:default_talk",
    otherSeries: "otherSeries:default_talk",
    member: "member:default_talk",
    other: hsOther,
  },
  nodes: hsNodes,
};

npcThem.maps = npcThem.maps || {};
npcThem.maps["53"] = (npcThem.maps["53"] || []).filter((n) => n && n.dlg !== "huashan");
npcThem.maps["53"].push({
  tpl: 171,
  res: "enemy169",
  name: "Hoa Sơn Đệ Tử",
  x: 52280,
  y: 102120,
  dlg: "huashan",
  kind: "talk",
});

// ---- 11. Write all JSONs ----
fs.writeFileSync(SK_JSON, JSON.stringify(skData), "utf8");
fs.writeFileSync(TIP_JSON, JSON.stringify(tipData), "utf8");
fs.writeFileSync(VC_JSON, JSON.stringify(vc), "utf8");
fs.writeFileSync(ICON_JSON, JSON.stringify(iconData), "utf8");
fs.writeFileSync(LKN_JSON, JSON.stringify(lknData), "utf8");
fs.writeFileSync(KTC_JSON, JSON.stringify(ktcData), "utf8");
fs.writeFileSync(DLG_JSON, JSON.stringify(dlgData), "utf8");
fs.writeFileSync(NPCTHEM_JSON, JSON.stringify(npcThem), "utf8");

for (const p of paks) fs.closeSync(p.fd);

console.log("Hoa Sơn extraction complete!");
console.log(`  Skills compiled: ${skCount} (learnable: ${LEARNABLE_IDS.length})`);
console.log(`  Missiles added: ${miAdded}`);
console.log(`  Missile SPRs added: ${sprAdded} (reused: ${sprReused}, missing: ${sprMissing.length})`);
if (sprMissing.length) console.log("  Missing SPRs:", sprMissing);
console.log(`  Icons PNG generated: ${iconsOk}/${LEARNABLE_IDS.length}`);
console.log("  New vocong spr files:", sprNewFiles.map((p) => path.relative(NODE_ROOT, p).replace(/\\/g, "/")));
console.log("  New icon files:", iconNewFiles.length);
