// Trích xuất & biên dịch 1:1 toàn bộ 25 kỹ năng 150 + chiêu con + đạn (missles.txt) + sprite gốc (.spr từ *.pak)
// của CLIEN_ACEV5 vào assets/web/vocong/vocong.json và assets/web/vocong/spr/*.spr
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const CLIENT_ROOT = "D:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const NODE_ROOT = "D:/PROJECT/JXOFFLINE";
const VC_JSON = path.join(NODE_ROOT, "assets/web/vocong/vocong.json");
const VC_BAK = path.join(NODE_ROOT, "assets/web/vocong/vocong.json.bak_pre_150");
const VC_SPR_DIR = path.join(NODE_ROOT, "assets/web/vocong/spr");
const SK_JSON = path.join(NODE_ROOT, "assets/web/skill/skills.json");

if (!fs.existsSync(VC_BAK)) fs.copyFileSync(VC_JSON, VC_BAK);
fs.mkdirSync(VC_SPR_DIR, { recursive: true });

// --- 1. PAK reader (tái dùng chuẩn build-ace-titles.mjs + quét thêm dmjx*.pak) ---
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

// --- 2. Đọc skills.txt & missles.txt từ CLIEN_ACEV5 ---
const skLines = fs.readFileSync(path.join(CLIENT_ROOT, "settings/skills.txt"), "latin1").split(/\r?\n/);
const shdr = skLines[0].split("\t");
const si = (n) => shdr.indexOf(n);
const pcSk = new Map();
for (let i = 1; i < skLines.length; i++) {
  if (!skLines[i]) continue;
  const c = skLines[i].split("\t");
  const id = parseInt(c[si("SkillId")], 10);
  if (id) pcSk.set(id, c);
}

const miLines = fs.readFileSync(path.join(CLIENT_ROOT, "settings/missles.txt"), "latin1").split(/\r?\n/);
const mhdr = miLines[0].split("\t");
const mi = (n) => mhdr.indexOf(n);
const pcMi = new Map();
for (let i = 1; i < miLines.length; i++) {
  if (!miLines[i]) continue;
  const c = miLines[i].split("\t");
  const id = parseInt(c[mi("MissleId")], 10);
  if (id) pcMi.set(id, c);
}

const vc = JSON.parse(fs.readFileSync(VC_BAK, "utf8"));
const skData = JSON.parse(fs.readFileSync(SK_JSON, "utf8"));
const paks = loadPaks();

// Bảng tra cứu spr đã có theo đường dẫn chuẩn hóa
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

let sprExtracted = 0, sprReused = 0, sprMissing = [];
function ensureSpr(rawPath) {
  if (!rawPath || !rawPath.trim()) return null;
  const normKey = rawPath.trim().toLowerCase();
  if (sprByPath.has(normKey)) { sprReused++; return sprByPath.get(normKey); }
  const buf = readClientSpr(paks, rawPath.trim());
  if (!buf) {
    // Fallback cho PreCastSpr Thiên Nhẫn mag_tr_09_* không có trong pak client -> dùng mag_tr_16 có sẵn trong bak_pre_150
    if (/mag_tr_09_/i.test(normKey) && vc.spr["c4a06abc32"]) { sprReused++; return "c4a06abc32"; }
    sprMissing.push(rawPath.trim());
    return null;
  }
  const hash = crypto.createHash("sha1").update(normKey).digest("hex").slice(0, 10);
  const outFile = path.join(VC_SPR_DIR, hash + ".spr");
  if (!fs.existsSync(outFile)) fs.writeFileSync(outFile, buf);
  const w = buf.readUInt16LE(4), h = buf.readUInt16LE(6);
  const cx = buf.readInt16LE(8), cy = buf.readInt16LE(10);
  const n = buf.readUInt16LE(12), dirs = Math.max(1, buf.readUInt16LE(16));
  const interval = buf.readUInt16LE(18) || 1;
  const fn = rawPath.trim();
  const matteVal = /em_150_luifenghuixue_d\.spr$/i.test(fn) ? 5
    : /em_150_zhange_zd\.spr$/i.test(fn) ? 4
    : /(em_150_jiane_ice|em_150_jiane_zd|em_150_fue_zd)\.spr$/i.test(fn) ? 3
    : (detectSprBlend(buf) === "add" ? 1 : 0);
  vc.spr[hash] = { from: fn, w, h, cx, cy, n, dirs, interval, blend: "alpha", ...(matteVal ? { matte: matteVal } : {}) };
  sprByPath.set(normKey, hash);
  sprExtracted++;
  return hash;
}

const parseAnimInfo = (str) => {
  const clean = String(str || "").replace(/^["'\s]+|["'\s]+$/g, "");
  const p = clean.split(",").map((x) => parseInt(x.trim(), 10) || 0);
  return { n: p[0] || 0, dirs: Math.max(1, p[1] || 1), interval: Math.max(1, p[2] || 1) };
};

let miAdded = 0, skAdded = 0;
function compileMissile(mid) {
  if (!mid || vc.mi[mid]) return;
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

  // 1073 Thời Thặng Lục Long (mis 335): dùng sprite rồng vàng 150 gốc đầy đủ động tác (\spr\skill\150\gb\gb_150_shishengliulong_c.spr) trong updatejx08/09.pak thay cho bản rút gọn 1 khung/hướng gb_150_zhanggai_zd.spr
  if (mid === 335) {
    const h = ensureSpr("\\spr\\skill\\150\\gb\\gb_150_shishengliulong_c.spr");
    if (h) {
      const sp = vc.spr[h];
      a[1] = { spr: h, n: sp.n, dirs: sp.dirs || 16, interval: 1 };
    }
  }
  // Bổ sung hiệu ứng nổ trúng cho 1069 Vô Ảnh Xuyên (mis 331) để luôn có nổ kể cả dưới cấp 10
  if (mid === 331 && !a[3]) {
    const h = ensureSpr("\\spr\\skill\\1502\\tm\\tm_150_daotang_bz.spr");
    if (h) {
      const sp = vc.spr[h];
      a[3] = { spr: h, n: sp.n, dirs: sp.dirs || 1, interval: 1 };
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
    life: mid === 360 ? 16 : Math.max(1, num("LifeTime", 16)),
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
    a,
    b,
    snd: [null, null, null, null],
  };
  miAdded++;
}

const visitedSk = new Set();
function compileSkill(id) {
  if (!id || visitedSk.has(id)) return;
  visitedSk.add(id);
  const c = pcSk.get(id);
  if (!c) return;
  const num = (col, def = 0) => { const idx = si(col); return idx >= 0 && c[idx] !== "" && c[idx] != null ? parseInt(c[idx], 10) || 0 : def; };
  const str = (col) => { const idx = si(col); return idx >= 0 ? (c[idx] || "").trim() : ""; };

  const style = num("SkillStyle", 0);
  const childId = num("ChildSkillId", 0);
  const startId = num("StartSkillId", 0);
  const flyId = num("FlySkillId", 0);
  const colId = num("CollidSkillId", 0);
  const vanId = num("VanishedSkillId", 0);

  const ev = {};
  if (startId) { ev.start = startId; compileSkill(startId); }
  if (flyId) { ev.fly = flyId; compileSkill(flyId); }
  if (colId) { ev.collide = colId; compileSkill(colId); }
  if (vanId) { ev.vanish = vanId; compileSkill(vanId); }
  // Biên dịch thêm mọi chiêu tầng phụ được khai trong skills.json (skill_startevent / flyevent / collideevent / vanishedevent — vd 1072 của Thời Thặng Lục Long!)
  const nsk0 = skData.skills[id];
  if (nsk0 && nsk0.lv) {
    for (const [ek, evName] of [["skill_startevent", "start"], ["skill_flyevent", "fly"], ["skill_collideevent", "collide"], ["skill_vanishedevent", "vanish"]]) {
      const arr = nsk0.lv[ek];
      const subId = Array.isArray(arr) && arr.length ? (arr[arr.length - 1]?.[2] | 0) : 0;
      if (subId) {
        if (!ev[evName]) ev[evName] = subId;
        compileSkill(subId);
      }
    }
  }

  let mis = 0, kid = 0;
  if (style === 0 && childId) {
    mis = childId;
    compileMissile(mis);
  } else if (childId) {
    kid = childId;
    compileSkill(kid);
  }

  const pre = ensureSpr(str("PreCastSpr"));
  const nsk = skData.skills[id];
  const flyT = num("FlyEventTime", 0);
  const entry = {
    n: (nsk && nsk.n ? nsk.n.trim() : str("SkillName")) || `Skill #${id}`,
    style,
    form: id === 1063 || id === 1074 ? 2 : num("MisslesForm", 1), // 1063: 3 đao tỏa quạt; 1074 Bổng Huýnh: 1/2/3/4 tia tỏa quạt + mỗi tia nối đuôi 3 bổng liên tiếp
    gen: id === 1074 ? 0 : num("MslsGenerate", 0),
    genData: id === 1074 ? 4 : num("MslsGenerateData", 0),
    ...(id === 1074 ? { chain: 3 } : {}),
    ...(mis ? { mis } : {}),
    ...(kid ? { kid } : {}),
    num: id === 1063 ? 3 : id === 1074 ? 4 : Math.max(1, num("ChildSkillNum", 1)),
    kidLv: num("ChildSkillLevel", -1),
    base: num("BaseSkill", 1),
    anim: num("CharAnimId", 11),
    melee: num("IsMelee", 0),
    wait: num("WaitTime", 0),
    tpc: num("TimePerCast", 0),
    radius: num("AttackRadius", 400),
    useAR: num("IsUseAR", 0),
    byMis: num("ByMissle", 1),
    lr: num("LRSkill", 0),
    aura: num("IsAura", 0),
    shadow: num("MaxShadowNum", 0),
    ev,
    ...(flyT > 0 ? { flyT } : {}),
    evLv: num("EventSkillLevel", 0),
    doHurt: num("DoHurt", 0),
    p: id === 1063 || id === 1074 ? [4, 0] : id === 1098 ? [0, 16] : [num("Param1", 0), num("Param2", 0)],
    tgt: {
      only: num("TargetOnly", 0),
      enemy: num("TargetEnemy", 1),
      ally: num("TargetAlly", 0),
      self: num("TargetSelf", 0),
    },
    phys: num("IsPhysical", 0),
    series: nsk ? nsk.series : num("SkillSeries", -1),
    pre: pre || null,
    snd: [null, null],
    state: num("StateSpecialId", 0),
  };

  vc.sk[id] = entry;
  skAdded++;
}

// Biên dịch toàn bộ 25 chiêu 150 + chiêu con của cả 10 môn phái
const ids150 = [];
for (const f of Object.values(skData.factions)) {
  for (const id of f.books?.[150] || []) ids150.push(id);
}
for (const id of ids150) compileSkill(id);

fs.writeFileSync(VC_JSON, JSON.stringify(vc), "utf8");

console.log(`Compiled Lv150 1:1 from CLIEN_ACEV5!`);
console.log(`  Skills & sub-skills added to vocong.json: ${skAdded}`);
console.log(`  Missiles added to vocong.json: ${miAdded}`);
console.log(`  Sprites extracted from .pak: ${sprExtracted} (reused: ${sprReused}, missing: ${sprMissing.length})`);
if (sprMissing.length) console.log("  Missing spr:", sprMissing);
// Print Cai Bang 1073 & 1074 compiled entries
for (const id of [1073, 1074, 1101, 1103]) {
  const s = vc.sk[id], m = s && s.mis ? vc.mi[s.mis] : null;
  console.log(`  [${id}] ${s?.n}: form=${s?.form} num=${s?.num} mis=${s?.mis} ev=${JSON.stringify(s?.ev)} -> move=${m?.move} spd=${m?.speed} life=${m?.life} spr=${m?.a?.map(x => x?.spr).filter(Boolean).join(',')}`);
}
