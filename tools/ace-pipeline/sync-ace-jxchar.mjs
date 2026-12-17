// Đồng bộ toàn bộ asset Res nhân vật còn thiếu (vũ khí HKMP/BK/Tuyệt Đỉnh, ngựa Siêu Quang/Hỏa Viêm/Hắc Tinh/Thần Mã,
// áo/nón/phi phong và hiệu ứng Fx) từ CLIEN_ACEV5 (file loose + data/*.pak) vào assets/web/jxchar/ và jxchar.json.
// Chạy: d:\PROJECT\JXOFFLINE\node\node.exe d:\PROJECT\JXOFFLINE\tools\ace-pipeline\sync-ace-jxchar.mjs

import fs from "node:fs";
import path from "node:path";

const CLIENT_ROOT = "d:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const NR_DIR = path.join(CLIENT_ROOT, "settings/npcres");
const ITEM_DIR = path.join(CLIENT_ROOT, "settings/item/004");
const VL_ROOT = "d:/PROJECT/JXOFFLINE";
const JXCHAR_DIR = path.join(VL_ROOT, "assets/web/jxchar");
const JXCHAR_JSON = path.join(JXCHAR_DIR, "jxchar.json");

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

// --- 2. UCL NRV2B / NRV2D Decompressor ---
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

function readFromClient(paks, relPath) {
  const norm = relPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const loose = path.join(CLIENT_ROOT, norm);
  if (fs.existsSync(loose)) return fs.readFileSync(loose);
  const id = gFileName2Id("\\" + norm.replace(/\//g, "\\"));
  for (const pk of paks) {
    const e = pk.map.get(id);
    if (!e) continue;
    const method = (e.csize >>> 24) & 0xff;
    const rawLen = e.csize & 0x00ffffff;
    if (rawLen === 0 || e.size === 0 || e.size > 16 * 1024 * 1024) continue;
    const buf = Buffer.alloc(rawLen);
    fs.readSync(pk.fd, buf, 0, rawLen, e.off);
    if (method === 0) return buf;
    if (method === 1) return uclDecompress(buf, e.size, false);
    if (method === 2) return uclDecompress(buf, e.size, true);
    if (method === 0x20 || method === 0x10) {
      let out = uclDecompress(buf, e.size, false);
      if (out.length >= 4 && out.toString("ascii", 0, 4) === "SPR\0") return out;
      out = uclDecompress(buf, e.size, true);
      if (out.length >= 4 && out.toString("ascii", 0, 4) === "SPR\0") return out;
      return out;
    }
  }
  return null;
}

// --- 3. Thu thập toàn bộ Res ID cần dùng bởi ACEV5 ---
const readTsv = (f) => fs.readFileSync(path.join(ITEM_DIR, f), "latin1").split(/\r?\n/).slice(1).map((l) => l.split("\t"));
const gres = readTsv("goldequipres.txt"), pres = readTsv("platinaequipres.txt"), hres = readTsv("horseres.txt");
const ge = readTsv("goldequip.txt"), pe = readTsv("platinaequip.txt");

const need = {
  helm: new Set(),
  armor: new Set(),
  weapon: new Set(),
  horse: new Set(),
  mantle: new Set(),
};
const G_OF_T = { 0: "weapon", 1: "weapon", 2: "armor", 7: "helm", 10: "horse", 12: "mantle" };
for (let i = 0; i < ge.length; i++) {
  const g = G_OF_T[+ge[i][2]];
  const r = +(gres[i] && gres[i][1]) || 0;
  if (g && r > 1) need[g].add(r - 1);
}
for (let i = 0; i < pe.length; i++) {
  const g = G_OF_T[+pe[i][2]];
  const r = +(pres[i] && pres[i][1]) || 0;
  if (g && r > 1) need[g].add(r - 1);
}
for (let i = 1; i <= 35; i++) need.horse.add(i);   // Toàn bộ 35 ngựa ACEV5 (kể cả Siêu Quang, Hỏa Viêm, Hắc Tinh, Hắc Hỏa, Giao Phong...)
for (let i = 1; i <= 21; i++) need.mantle.add(i);  // Toàn bộ 21 phi phong ACEV5

const PART_FILES = {
  m: {
    head: ["helm", "ÄÐÖ÷½ÇÍ·²¿.txt"],
    hair: ["helm", "ÄÐÖ÷½Ç·¢ÐÍ.txt"],
    shoulder: ["armor", "ÄÐÖ÷½Ç¼ç°ò.txt"],
    body: ["armor", "ÄÐÖ÷½ÇÇûÌå.txt"],
    lhand: ["armor", "ÄÐÖ÷½Ç×óÊÖ.txt"],
    rhand: ["armor", "ÄÐÖ÷½ÇÓÒÊÖ.txt"],
    lweapon: ["weapon", "ÄÐÖ÷½Ç×óÊÖÎäÆ÷.txt"],
    rweapon: ["weapon", "ÄÐÖ÷½ÇÓÒÊÖÎäÆ÷.txt"],
    lweaponFx: ["weapon", "ÄÐÖ÷½Ç×óÊÖÎäÆ÷_effect.txt"],
    rweaponFx: ["weapon", "ÄÐÖ÷½ÇÓÒÊÖÎäÆ÷_effect.txt"],
    horsef: ["horse", "ÄÐÖ÷½ÇÂíÇ°.txt"],
    horsem: ["horse", "ÄÐÖ÷½ÇÂíÖÐ.txt"],
    horseb: ["horse", "ÄÐÖ÷½ÇÂíºó.txt"],
    horsefFx: ["horse", "ÄÐÖ÷½ÇÂíÇ°_effect.txt"],
    horsemFx: ["horse", "ÄÐÖ÷½ÇÂíÖÐ_effect.txt"],
    horsebFx: ["horse", "ÄÐÖ÷½ÇÂíºó_effect.txt"],
    mantle: ["mantle", "ÄÐÖ÷½ÇÅû·ç.txt"],
  },
  f: {
    head: ["helm", "Å®Ö÷½ÇÍ·²¿.txt"],
    hair: ["helm", "Å®Ö÷½Ç·¢ÐÍ.txt"],
    shoulder: ["armor", "Å®Ö÷½Ç¼ç°ò.txt"],
    body: ["armor", "Å®Ö÷½ÇÇûÌå.txt"],
    lhand: ["armor", "Å®Ö÷½Ç×óÊÖ.txt"],
    rhand: ["armor", "Å®Ö÷½ÇÓÒÊÖ.txt"],
    lweapon: ["weapon", "Å®Ö÷½Ç×óÊÖÎäÆ÷.txt"],
    rweapon: ["weapon", "Å®Ö÷½ÇÓÒÊÖÎäÆ÷.txt"],
    lweaponFx: ["weapon", "Å®Ö÷½Ç×óÊÖÎäÆ÷_effect.txt"],
    rweaponFx: ["weapon", "Å®Ö÷½ÇÓÒÊÖÎäÆ÷_effect.txt"],
    horsef: ["horse", "Å®Ö÷½ÇÂíÇ°.txt"],
    horsem: ["horse", "Å®Ö÷½ÇÂíÖÐ.txt"],
    horseb: ["horse", "Å®Ö÷½ÇÂíºó.txt"],
    horsefFx: ["horse", "Å®Ö÷½ÇÂíÇ°_effect.txt"],
    horsemFx: ["horse", "Å®Ö÷½ÇÂíÖÐ_effect.txt"],
    horsebFx: ["horse", "Å®Ö÷½ÇÂíºó_effect.txt"],
    mantle: ["mantle", "Å®Ö÷½ÇÅû·ç.txt"],
  },
};

const jc = JSON.parse(fs.readFileSync(JXCHAR_JSON, "utf8"));
const paks = loadPaks();
console.log("Loaded", paks.length, "PAKs from package.ini");

const actIdx = new Map(jc.acts.map((a, i) => [a, i]));
const fileIdxByPath = new Map();
for (let i = 0; i < jc.files.length; i++) fileIdxByPath.set(jc.files[i][0].toLowerCase(), i + 1);

let extractedSpr = 0, reusedSpr = 0, missingSpr = 0, addedRows = 0;
const missingSamples = [];

function ensureSpr(subDir, sprName) {
  if (!sprName || !/\.spr$/i.test(sprName)) return 0;
  const cleanName = sprName.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  const relNoExt = (cleanName.includes("/") ? cleanName : `${subDir}/${cleanName}`).replace(/\.spr$/i, "").toLowerCase();
  const existing = fileIdxByPath.get(relNoExt);
  if (existing) { reusedSpr++; return existing; }

  let clientRel = `${jc.prefix}${relNoExt}.spr`;
  let dstFull = path.join(JXCHAR_DIR, clientRel);
  let finalRelNoExt = relNoExt;
  let buf = null;
  if (fs.existsSync(dstFull)) {
    buf = fs.readFileSync(dstFull);
  } else {
    buf = readFromClient(paks, clientRel);
    // Nữ cưỡi ngựa đặc biệt (Hỏa Viêm / Hắc Tinh / Hắc Hỏa / Giao Phong): client dùng chung SPR ở thư mục man/
    if (!buf && subDir === "woman" && !cleanName.includes("/")) {
      const altRelNoExt = `man/${cleanName.replace(/\.spr$/i, "").toLowerCase()}`;
      const altExisting = fileIdxByPath.get(altRelNoExt);
      if (altExisting) { reusedSpr++; return altExisting; }
      const altClientRel = `${jc.prefix}${altRelNoExt}.spr`;
      const altDst = path.join(JXCHAR_DIR, altClientRel);
      buf = fs.existsSync(altDst) ? fs.readFileSync(altDst) : readFromClient(paks, altClientRel);
      if (buf) { finalRelNoExt = altRelNoExt; clientRel = altClientRel; dstFull = altDst; }
    }
    if (!buf) {
      missingSpr++;
      if (missingSamples.length < 12) missingSamples.push(clientRel);
      return 0;
    }
    if (!fs.existsSync(dstFull)) {
      fs.mkdirSync(path.dirname(dstFull), { recursive: true });
      fs.writeFileSync(dstFull, buf);
      extractedSpr++;
    }
  }
  if (buf.length < 32 || buf.toString("ascii", 0, 4) !== "SPR\0") return 0;
  const w = buf.readUInt16LE(4);
  const frames = buf.readUInt16LE(12);
  let dirs = buf.readUInt16LE(16) || 1;
  if (dirs === 1 && frames >= 8 && frames % 8 === 0) dirs = 8;
  const fpd = Math.max(1, Math.floor(frames / dirs));
  const sc = jc.scale || 0.75;
  const entry = w >= 280
    ? [finalRelNoExt, frames, dirs, fpd, Math.round((jc.anchor[0] / sc) * 10) / 10, Math.round((jc.anchor[1] / sc) * 10) / 10, sc]
    : [finalRelNoExt, frames, dirs, fpd];
  const fi = jc.files.push(entry);
  fileIdxByPath.set(finalRelNoExt, fi);
  return fi;
}

for (const sex of ["m", "f"]) {
  const subDir = sex === "m" ? "man" : "woman";
  const S = jc.sex[sex];
  for (const [part, [grp, fn]] of Object.entries(PART_FILES[sex])) {
    const fp = path.join(NR_DIR, fn);
    if (!fs.existsSync(fp)) continue;
    const lines = fs.readFileSync(fp, "latin1").split(/\r?\n/);
    if (lines.length < 2) continue;
    const hdr = lines[0].split("\t").map((s) => s.trim());
    const colToAct = hdr.map((h) => actIdx.has(h) ? actIdx.get(h) : -1);
    const rowMap = (S.rows[part] = S.rows[part] || {});
    const skipped = (S.skipped && S.skipped[part]) ? new Set(S.skipped[part]) : null;

    for (const id of [...need[grp]].sort((a, b) => a - b)) {
      if (rowMap[id]) continue; // Đã có trong jxchar.json
      const rawLine = lines[id];
      if (!rawLine || !rawLine.trim()) continue;
      const cols = rawLine.split("\t");
      const arr = new Array(jc.acts.length).fill(0);
      let hit = 0;
      for (let c = 1; c < cols.length; c++) {
        const ai = colToAct[c];
        if (ai < 0) continue;
        const spr = (cols[c] || "").trim();
        if (!spr) continue;
        const fi = ensureSpr(subDir, spr);
        if (fi) { arr[ai] = fi; hit++; }
      }
      if (hit > 0) {
        rowMap[id] = arr;
        addedRows++;
        if (skipped) skipped.delete(id);
      }
    }
    if (skipped && S.skipped) S.skipped[part] = [...skipped].sort((a, b) => a - b);
  }
}

for (const pk of paks) { try { fs.closeSync(pk.fd); } catch {} }

fs.writeFileSync(JXCHAR_JSON, JSON.stringify(jc));
console.log("DONE! addedRows:", addedRows, "extractedSpr:", extractedSpr, "reusedSpr:", reusedSpr, "missingSpr:", missingSpr);
if (missingSamples.length) console.log("Missing SPR samples:", missingSamples);
for (const sex of ["m", "f"]) {
  const R = jc.sex[sex].rows;
  console.log(`SEX ${sex}:`, {
    head: Object.keys(R.head || {}).length,
    body: Object.keys(R.body || {}).length,
    rweapon: Object.keys(R.rweapon || {}).length,
    rweaponFx: Object.keys(R.rweaponFx || {}).length,
    horsef: Object.keys(R.horsef || {}).length,
    horsefFx: Object.keys(R.horsefFx || {}).length,
    mantle: Object.keys(R.mantle || {}).length,
  });
}
