// Đồng bộ 100% lưới vật cản (obs) + vật cản khinh công (nhay) từ file Region_C.dat / Region_S.dat gốc PC (CLIEN_ACEV5 PAK)
// cho toàn bộ các map trong assets/web/map/map.json — bỏ hoàn toàn lưới vật cản cũ / lệch của bản web.
// Chạy: node D:\PROJECT\JXOFFLINE\tools\ace-pipeline\sync-pc-obstacles.mjs
import fs from "node:fs";
import path from "node:path";

const VL_ROOT = "D:/PROJECT/JXOFFLINE";
const CLIENT_ROOT = "D:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const MAP_JSON_PATH = path.join(VL_ROOT, "assets/web/map/map.json");

// Hash tên file theo engine JX1 C++ (signed char GBK/latin1 lowercase)
function gFileName2IdBytes(buf) {
  let id = 0;
  for (let i = 0; i < buf.length; i++) {
    let c = buf[i];
    if (c === 0x2f) c = 0x5c; // '/' -> '\'
    if (c >= 0x41 && c <= 0x5a) c += 32; // A-Z -> a-z
    if (c >= 128) c -= 256; // C++ signed char sign-extension!
    id = (id + (i + 1) * c) % 0x8000000b;
    if (id < 0) id += 0x8000000b;
    id = Math.imul(id, 0xffffffef) >>> 0;
  }
  return (id ^ 0x12345678) >>> 0;
}

function uclDecompress(src, dstLen, is2D = false) {
  const dst = Buffer.alloc(dstLen);
  let ilen = 0, olen = 0, bb = 0, bc = 0, lastMOff = 1, guard = 0, maxGuard = dstLen * 8 + 2048;
  const getBit = () => {
    if (bc === 0) { if (ilen >= src.length) return -1; bb = src[ilen++]; bc = 8; }
    bc--; return (bb >>> bc) & 1;
  };
  while (ilen < src.length && olen < dstLen && ++guard < maxGuard) {
    let b;
    while ((b = getBit()) === 1) {
      if (ilen >= src.length || olen >= dstLen) break;
      dst[olen++] = src[ilen++];
    }
    if (b < 0 || ilen >= src.length) break;
    let mOff = 1;
    for (;;) {
      const bit = getBit(); if (bit < 0) return dst;
      mOff = mOff * 2 + bit;
      const stop = getBit(); if (stop < 0) return dst;
      if (stop === 1) break;
      if (is2D) { const b2 = getBit(); if (b2 < 0) return dst; mOff = (mOff - 1) * 2 + b2; }
    }
    let mLen = 0;
    if (mOff === 2) {
      mOff = lastMOff;
      if (is2D) {
        const b1 = getBit(), b2 = getBit(); if (b1 < 0 || b2 < 0) break;
        mLen = b1 * 2 + b2;
      }
    } else {
      if (ilen >= src.length) break;
      mOff = (mOff - 3) * 256 + src[ilen++];
      if (mOff === 0xffffffff || mOff === -1) break;
      if (is2D) {
        const low = mOff & 1; mOff = (mOff >>> 1) + 1; lastMOff = mOff;
        const b2 = getBit(); if (b2 < 0) break;
        mLen = low * 2 + b2;
      } else {
        mOff += 1; lastMOff = mOff;
      }
    }
    if (!is2D) {
      const b1 = getBit(), b2 = getBit(); if (b1 < 0 || b2 < 0) break;
      mLen = b1 * 2 + b2;
    }
    if (mLen === 0) {
      mLen++;
      for (;;) {
        const bit = getBit(); if (bit < 0) return dst;
        mLen = mLen * 2 + bit;
        const stop = getBit(); if (stop < 0) return dst;
        if (stop === 1) break;
      }
      mLen += 2;
    }
    mLen += (is2D ? (mOff > 0x500 ? 1 : 0) : (mOff > 0xd00 ? 1 : 0));
    if (mOff <= 0 || mOff > olen) break;
    let mPos = olen - mOff;
    dst[olen++] = dst[mPos++];
    for (let i = 0; i < mLen && olen < dstLen; i++) dst[olen++] = dst[mPos++];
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

function readPakBytes(paks, relPathLatin1) {
  const norm = relPathLatin1.replace(/\//g, "\\").replace(/^\\+/, "");
  const loose = path.join(CLIENT_ROOT, norm.replace(/\\/g, "/"));
  try { if (fs.existsSync(loose)) return fs.readFileSync(loose); } catch {}
  const id = gFileName2IdBytes(Buffer.from("\\" + norm, "latin1"));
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
  }
  return null;
}

function parseSections(b) {
  if (!b || b.length < 52) return null;
  const n = b.readUInt32LE(0);
  if (n < 1 || n > 16) return null;
  const head = 4 + n * 8;
  const sec = [];
  for (let i = 0; i < n; i++) sec.push({ off: head + b.readUInt32LE(4 + i * 8), len: b.readUInt32LE(8 + i * 8) });
  return sec;
}

const paks = loadPaks();
console.log("Loaded PAKs:", paks.length);

// Đọc MapList.ini bằng latin1 để giữ nguyên 100% byte GBK đường dẫn map gốc PC
const mlBuf = readPakBytes(paks, "settings\\MapList.ini");
if (!mlBuf) throw new Error("Không đọc được settings\\MapList.ini từ CLIEN_ACEV5!");
const mapListGbk = new Map(); // id -> raw latin1 path (không có \ đầu/cuối)
for (const line of mlBuf.toString("latin1").split(/\r?\n/)) {
  const m = /^(\d+)\s*=\s*(.+?)\s*$/.exec(line.trim());
  if (m) mapListGbk.set(Number(m[1]), m[2].replace(/^\\+|\\+$/g, ""));
}
console.log("Parsed MapList.ini entries:", mapListGbk.size);

const mapJson = JSON.parse(fs.readFileSync(MAP_JSON_PATH, "utf8"));
let syncedMaps = 0, skippedMaps = 0, totalDiffCells = 0, totalNhayCells = 0;

for (const [k, m] of Object.entries(mapJson.maps || {})) {
  if (m.tiles) continue; // 16 map PC_TILES đã dùng Region_DAT chuẩn sẵn
  const c = m.client;
  if (!c || !c.id || !Array.isArray(c.region) || !m.jmo || !mapJson.jmo[m.jmo]) {
    skippedMaps++;
    continue;
  }
  const rawPath = mapListGbk.get(c.id);
  if (!rawPath) {
    console.log(`SKIP ${k} (id=${c.id}): không có trong MapList.ini`);
    skippedMaps++;
    continue;
  }

  const j = mapJson.jmo[m.jmo];
  const regW = Math.round(j.gw / 16);
  const regH = Math.round(j.gh / 32);
  const [rx0, ry0] = c.region;
  const totalCells = j.gw * j.gh;
  const obsBytes = new Uint8Array(Math.ceil(totalCells / 8));
  const nhayBytes = new Uint8Array(Math.ceil(totalCells / 8));

  let regFound = 0, regTotal = regW * regH, nhayCount = 0;
  for (let dy = 0; dy < regH; dy++) {
    const ry = ry0 + dy;
    const vName = "v_" + String(ry).padStart(3, "0");
    for (let dx = 0; dx < regW; dx++) {
      const rx = rx0 + dx;
      const rName = String(rx).padStart(3, "0");
      const sBuf = readPakBytes(paks, `maps\\${rawPath}\\${vName}\\${rName}_Region_S.dat`);
      const cBuf = sBuf ? null : readPakBytes(paks, `maps\\${rawPath}\\${vName}\\${rName}_Region_C.dat`);
      const buf = sBuf || cBuf;
      const sec = parseSections(buf);
      let obsBuf = null, obsOff = 0;
      if (sec && sec[0] && sec[0].len === 2048 && sec[0].off + 2048 <= buf.length) {
        obsBuf = buf; obsOff = sec[0].off; regFound++;
      }
      const gx0 = dx * 16, gy0 = dy * 32;
      for (let cy = 0; cy < 32; cy++) {
        for (let cx = 0; cx < 16; cx++) {
          let blocked = 1, nhay = 0;
          if (obsBuf) {
            const val = obsBuf.readInt32LE(obsOff + (cx * 32 + cy) * 4);
            const kind = val & 0x0f;
            blocked = kind !== 0 ? 1 : 0;
            if (kind === 3 || kind === 4) nhay = 1;
          }
          const idx = (gy0 + cy) * j.gw + (gx0 + cx);
          if (blocked) obsBytes[idx >> 3] |= (1 << (idx & 7));
          if (nhay) { nhayBytes[idx >> 3] |= (1 << (idx & 7)); nhayCount++; }
        }
      }
    }
  }

  if (regFound < Math.max(1, Math.floor(regTotal * 0.5))) {
    console.log(`WARN ${k} (id=${c.id}): only ${regFound}/${regTotal} region found in PAK — skipped`);
    skippedMaps++;
    continue;
  }

  // Tính số ô khác biệt so với lưới cũ của bản web
  const oldObs = Buffer.from(j.obs, "base64");
  let diff = 0;
  for (let i = 0; i < totalCells; i++) {
    const a = (oldObs[i >> 3] >> (i & 7)) & 1;
    const b = (obsBytes[i >> 3] >> (i & 7)) & 1;
    if (a !== b) diff++;
  }
  totalDiffCells += diff;
  totalNhayCells += nhayCount;

  j.obs = Buffer.from(obsBytes).toString("base64");
  if (nhayCount > 0) j.nhay = Buffer.from(nhayBytes).toString("base64");
  if (c.obs) { c.obs.same = 1; c.obs.pcSynced = true; }
  syncedMaps++;
  const pctDiff = ((diff * 100) / totalCells).toFixed(2);
  if (diff > 0 || nhayCount > 0) {
    console.log(`SYNC ${k.padEnd(6)} (id=${String(c.id).padEnd(3)}) | reg=${regFound}/${regTotal} | fixed=${diff} cells (${pctDiff}%) | nhay=${nhayCount}`);
  }
}

fs.writeFileSync(MAP_JSON_PATH, JSON.stringify(mapJson, null, 2), "utf8");
for (const pk of paks) fs.closeSync(pk.fd);
console.log(`\nDONE: syncedMaps=${syncedMaps}, skipped=${skippedMaps}, totalFixedCells=${totalDiffCells}, totalNhayCells=${totalNhayCells}`);
