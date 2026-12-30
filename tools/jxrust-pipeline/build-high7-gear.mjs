// Extract the 7 missing high-tier HKMP & Bạch Kim sets for the 11 existing factions (f=0..10):
//   Diệu Dương (454..478), Anh Hào (479..503), Thiên Mệnh (504..528),
//   Nghĩa Hiệp (680..704), Tuấn Kiệt (710..734), Hùng Chủ (735..759), Chiến Thần (760..784).
// 7 tiers × 25 routes = 175 HKMP suites (1,750 items) + 175 BKMP suites (1,750 items) = 3,500 items.
// Read-only from JXRUST. Uses RES_ID_OFFSET = 25000 (zero collision with base <5000, xoyo 5000+, 3-factions 15000+).
// Run: node tools/jxrust-pipeline/build-high7-gear.mjs (idempotent)
import fs from "node:fs";
import path from "node:path";
import * as lib from "./lib-jxrust.mjs";

const NODE_ROOT = lib.NODE_ROOT;
const ACE_JSON = path.join(NODE_ROOT, "assets/data/ace-items.json");
const HXK_JSON = path.join(NODE_ROOT, "assets/data/hinh-xoyo-hk.json");
const ATTR_JSON = path.join(NODE_ROOT, "assets/data/attr.json");
const ICON_ROOT = path.join(NODE_ROOT, "assets/web/icon");

const RES_ID_OFFSET = 25000;

const TIER_BLOCKS = [
  { name: "Diệu Dương", start: 454, end: 478 },
  { name: "Anh Hào", start: 479, end: 503 },
  { name: "Thiên Mệnh", start: 504, end: 528 },
  { name: "Nghĩa Hiệp", start: 680, end: 704 },
  { name: "Tuấn Kiệt", start: 710, end: 734 },
  { name: "Hùng Chủ", start: 735, end: 759 },
  { name: "Chiến Thần", start: 760, end: 784 },
];

// Exact 25-route faction mapping matching JXRUST goldequip/platinaequip order
const ROUTE_FAC = [
  0, 0, 0, // Thiếu Lâm (Triền Thủ, Côn, Đao)
  1, 1, 1, // Thiên Vương (Chùy, Thương, Đao)
  4, 4,    // Nga My (Kiếm, Triền Thủ)
  5, 5,    // Thúy Yên (Đao, Song Đao)
  3, 3,    // Ngũ Độc (Triền Thủ, Huyết Nhẫn)
  2, 2, 2, // Đường Môn (Phi Đao, Tụ Tiễn, Phi Tiêu)
  6, 6,    // Cái Bang (Triền Thủ, Trượng)
  7, 7,    // Thiên Nhẫn (Thương, Đao)
  8, 8,    // Võ Đang (Kiếm nội, Kiếm ngoại)
  9, 9,    // Côn Lôn (Đao, Kiếm)
  10, 10,  // Hoa Sơn (Kiếm, Khí)
];

const FAC_NAMES = {
  0: "Thiếu Lâm",
  1: "Thiên Vương",
  2: "Đường Môn",
  3: "Ngũ Độc",
  4: "Nga My",
  5: "Thúy Yên",
  6: "Cái Bang",
  7: "Thiên Nhẫn",
  8: "Võ Đang",
  9: "Côn Lôn",
  10: "Hoa Sơn",
};

function infoOfGroup(gid) {
  for (const b of TIER_BLOCKS) {
    if (gid >= b.start && gid <= b.end) {
      const idx = gid - b.start;
      const f = ROUTE_FAC[idx];
      if (f == null) return null;
      return { id: f, tier: b.name, label: FAC_NAMES[f] };
    }
  }
  return null;
}

const PATCH_FILES = [
  "0-dong-chi-so-moi.tsv",
  "1-bach-kim-cong-10.tsv",
  "2-tieu-dao-chi-so-an.tsv",
  "3-hinh-mac.tsv",
  "4-ten-va-mo-ta.tsv",
  "9-cap-yeu-cau.tsv",
  "9-ngu-hanh-mon.tsv",
  "9-so-thuoc-tinh.tsv",
];

const srv = lib.openGoi(path.join(lib.JXRUST_ROOT, "goi/server-1.goi"));
const paks = lib.loadJxrustPaks({ includeAceFallback: true });

function loadPatchedTable(goiPath, matchRe) {
  const rawBuf = srv.read(goiPath);
  if (!rawBuf) throw new Error("Missing in server-1.goi: " + goiPath);
  const rawRows = lib.parseTsvBuf(rawBuf, "latin1");
  const patched = lib.applyTsvPatches(rawRows, matchRe, PATCH_FILES);
  const utfRows = rawRows.map((row) =>
    row.map((cell) => (cell ? lib.tcvn3Str(Buffer.from(cell, "latin1")) : ""))
  );
  return { rawRows, utfRows, patched };
}

const magTbl = loadPatchedTable("\\settings\\item\\magicattrib_ge.txt", /magicattrib_ge\.txt$/i);
const geTbl = loadPatchedTable("\\settings\\item\\goldequip.txt", /goldequip\.txt$/i);
const peTbl = loadPatchedTable("\\settings\\item\\platinaequip.txt", /platinaequip\.txt$/i);
const gerTbl = loadPatchedTable("\\settings\\item\\goldequipres.txt", /goldequipres\.txt$/i);
const perTbl = loadPatchedTable("\\settings\\item\\platinaequipres.txt", /platinaequipres\.txt$/i);
console.log(
  `Patches applied: mag=${magTbl.patched} ge=${geTbl.patched} pe=${peTbl.patched} ger=${gerTbl.patched} per=${perTbl.patched}`
);

const ace = JSON.parse(fs.readFileSync(ACE_JSON, "utf8"));
const hxk = JSON.parse(fs.readFileSync(HXK_JSON, "utf8"));
const attrJson = JSON.parse(fs.readFileSync(ATTR_JSON, "utf8"));
const ATTR_BY_ID = attrJson.attrs || {};

hxk.items = hxk.items || {};
ace.suites = ace.suites || {};
ace.items = ace.items || {};
ace.base = ace.base || {};
ace.catalog = ace.catalog || {};

const num = (v) => {
  if (v == null || v === "") return 0;
  const n = Number(String(v).replace(/%$/, "").trim());
  return Number.isFinite(n) ? n : 0;
};

const INNER_ELEM_FIX = {
  168: "addphysicsmagic_v",
  169: "addcoldmagic_v",
  170: "addfiremagic_v",
  171: "addlightingmagic_v",
  172: "addpoisonmagic_v",
};

const geMagic = {};
for (let i = 1; i < magTbl.rawRows.length; i++) {
  const cols = magTbl.rawRows[i];
  if (!cols || cols.length < 7) continue;
  const attrId = num(cols[4]);
  const info = ATTR_BY_ID[attrId];
  if (!info || !info.key) continue;
  const mn = num(cols[5]), mx = num(cols[6]);
  const key =
    INNER_ELEM_FIX[attrId] && Math.max(Math.abs(mn), Math.abs(mx)) >= 50
      ? INNER_ELEM_FIX[attrId]
      : info.key;
  geMagic[i] = [key, mx, mn, mx, num(cols[7]), num(cols[9])];
}

let iconsExtracted = 0;
const iconsMissing = [];
function resolveIconRel(rawSprPath) {
  const norm = String(rawSprPath || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^spr\//i, "");
  if (!norm) return "";
  const asPng = norm.replace(/\.spr$/i, ".png");
  const dst = path.join(ICON_ROOT, asPng);
  if (fs.existsSync(dst)) return asPng;
  const buf = lib.readSprCascade(paks, Buffer.from(rawSprPath || "", "latin1"));
  if (buf) {
    const png = lib.sprFrame0ToPng(buf);
    if (png) {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.writeFileSync(dst, png);
      iconsExtracted++;
      return asPng;
    }
  }
  const dir = path.dirname(dst);
  if (fs.existsSync(dir)) {
    const fb = fs.readdirSync(dir).find((f) => /\.png$/i.test(f));
    if (fb) {
      iconsMissing.push(asPng + " -> fb:" + fb);
      return path.posix.join(path.posix.dirname(asPng), fb);
    }
  }
  iconsMissing.push(asPng);
  return asPng;
}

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

function readMagicList(cols, colIndices) {
  const out = [];
  for (const c of colIndices) {
    const mid = num(cols[c]);
    if (mid && geMagic[mid]) out.push([...geMagic[mid]]);
  }
  return out;
}

const LOOK_G_OF_T = { 0: "weapon", 1: "weapon", 2: "armor", 7: "helm" };
const MELEE_ID_OF_P = { 0: 21, 1: 23, 2: 27, 3: 31, 4: 35, 5: 29, 6: 45 };
const fallbackId = (t, p) => {
  if (t === 0) return MELEE_ID_OF_P[p] || 21;
  if (t === 1) return 20;
  if (t === 2) return 6;
  if (t === 7) return 6;
  return 0;
};

const hkmpSet = new Set(ace.catalog.hkmp || []);
const bkSet = new Set(ace.catalog.bachkim || []);
const gSuites = new Map();
const pSuites = new Map();
let hkCount = 0, bkCount = 0, xhMapped = 0;

// Clean any prior h7 keys only if re-running idempotently
const existingCheck = Object.keys(ace.items).filter(
  (k) => !k.startsWith("ace:ge:h7:") && !k.startsWith("ace:pe:h7:")
);
const nonH7Set = new Set(existingCheck);

// A) GoldEquip (HKMP)
for (let row = 1; row < geTbl.rawRows.length; row++) {
  const cols = geTbl.rawRows[row];
  const ucols = geTbl.utfRows[row];
  if (!cols || cols.length < 55) continue;
  const gid = num(cols[51]);
  const fInfo = infoOfGroup(gid);
  if (!fInfo) continue;

  const name = (ucols[0] || "").trim();
  if (!name) continue;
  const t = num(cols[2]), p = num(cols[3]);
  const w = Math.max(1, num(cols[6]) || 1), h = Math.max(1, num(cols[7]) || 1);
  const ser = cols[9] !== "" ? num(cols[9]) : -1;
  const price = num(cols[10]), cl = num(cols[11]) || 10;
  const { base, req, reqObj } = parseBaseAndReq(cols);
  const magic = readMagicList(cols, [45, 46, 47, 48, 49, 50]);
  const expand = readMagicList(cols, [55, 56]);
  const ic = resolveIconRel(cols[4]);
  const resId = gerTbl.rawRows[row] ? num(gerTbl.rawRows[row][1]) : 0;
  const xh = resId > 0 && LOOK_G_OF_T[t] ? RES_ID_OFFSET + resId : 0;
  const idFb = fallbackId(t, p);

  const gk = `ace:ge:h7:${row}`;
  if (nonH7Set.has(gk)) throw new Error("Collision on " + gk);
  const gSuiteKey = `g:${gid}`;
  ace.items[gk] = {
    k: gk,
    n: name,
    t,
    p,
    gr: "hkmp",
    lv: reqObj.lv || 1,
    s: ser >= 0 && ser <= 4 ? ser : -1,
    f: fInfo.id,
    x: reqObj.sex != null ? reqObj.sex : -1,
    ...(LOOK_G_OF_T[t] ? { g: LOOK_G_OF_T[t] } : {}),
    ...(idFb ? { id: idFb } : {}),
    ...(xh > 0 ? { xh } : {}),
    ic,
    c: [w, h],
    suite: gid,
    suiteKey: gSuiteKey,
    ace: 1,
    magic,
    ...(expand.length ? { expand } : {}),
  };
  ace.base[gk] = {
    cl,
    price,
    intro: `<enter>Trang Bị<enter><color=yellow>Hoàng Kim Môn Phái ${fInfo.label}<color>`,
    base,
    req,
    ...reqObj,
  };
  hkmpSet.add(gk);
  if (xh > 0) { hxk.items[gk] = xh; xhMapped++; }
  if (!gSuites.has(gSuiteKey)) gSuites.set(gSuiteKey, { id: gid, act: 7, items: [] });
  gSuites.get(gSuiteKey).items.push({ k: gk, n: name, t });
  hkCount++;
}

// B) PlatinaEquip (BKMP +10)
for (let row = 1; row < peTbl.rawRows.length; row++) {
  const cols = peTbl.rawRows[row];
  const ucols = peTbl.utfRows[row];
  if (!cols || cols.length < 61) continue;
  const gid = num(cols[57]);
  const fInfo = infoOfGroup(gid);
  if (!fInfo) continue;

  const rawName = (ucols[0] || "").trim();
  if (!rawName) continue;
  const name = rawName.startsWith("[") ? rawName : `[Bạch Kim] ${rawName}`;
  const t = num(cols[2]), p = num(cols[3]);
  const w = Math.max(1, num(cols[6]) || 1), h = Math.max(1, num(cols[7]) || 1);
  const ser = cols[9] !== "" ? num(cols[9]) : -1;
  const price = num(cols[10]), cl = num(cols[11]) || 10;
  const { base, req, reqObj } = parseBaseAndReq(cols);
  const magic = [45, 47, 49, 51, 53, 55]
    .map((c0) => {
      const m10 = num(cols[c0 + 1]);
      const m0 = num(cols[c0]);
      const mid = m10 || m0;
      return mid && geMagic[mid] ? [...geMagic[mid]] : null;
    })
    .filter(Boolean);
  const expand = readMagicList(cols, [61, 62]);
  const ic = resolveIconRel(cols[4]);
  const resId = perTbl.rawRows[row] ? num(perTbl.rawRows[row][1]) : 0;
  const xh = resId > 0 && LOOK_G_OF_T[t] ? RES_ID_OFFSET + resId : 0;
  const idFb = fallbackId(t, p);

  const pk = `ace:pe:h7:${row}`;
  if (nonH7Set.has(pk)) throw new Error("Collision on " + pk);
  const pSuiteKey = `p:${gid}`;
  ace.items[pk] = {
    k: pk,
    n: name,
    t,
    p,
    gr: "bachkim",
    lv: reqObj.lv || 1,
    s: ser >= 0 && ser <= 4 ? ser : -1,
    f: fInfo.id,
    x: reqObj.sex != null ? reqObj.sex : -1,
    ...(LOOK_G_OF_T[t] ? { g: LOOK_G_OF_T[t] } : {}),
    ...(idFb ? { id: idFb } : {}),
    ...(xh > 0 ? { xh } : {}),
    ic,
    c: [w, h],
    suite: gid,
    suiteKey: pSuiteKey,
    ace: 1,
    magic,
    ...(expand.length ? { expand } : {}),
  };
  ace.base[pk] = {
    cl,
    price,
    intro: `<enter>Trang Bị<enter><color=cyan>Bạch Kim Môn Phái ${fInfo.label}<color>`,
    base,
    req,
    ...reqObj,
  };
  bkSet.add(pk);
  if (xh > 0) { hxk.items[pk] = xh; xhMapped++; }
  if (!pSuites.has(pSuiteKey)) pSuites.set(pSuiteKey, { id: gid, act: 7, items: [] });
  pSuites.get(pSuiteKey).items.push({ k: pk, n: name, t });
  bkCount++;
}

for (const [k, v] of gSuites.entries()) ace.suites[k] = v;
for (const [k, v] of pSuites.entries()) ace.suites[k] = v;
ace.catalog.hkmp = [...hkmpSet];
ace.catalog.bachkim = [...bkSet];

if (hkCount !== 1750 || bkCount !== 1750 || gSuites.size !== 175 || pSuites.size !== 175) {
  throw new Error(
    `Unexpected counts: hk=${hkCount} (exp 1750), bk=${bkCount} (exp 1750), gSuites=${gSuites.size} (exp 175), pSuites=${pSuites.size} (exp 175)`
  );
}

fs.writeFileSync(ACE_JSON, JSON.stringify(ace), "utf8");
fs.writeFileSync(HXK_JSON, JSON.stringify(hxk), "utf8");
lib.closePaks(paks);

console.log("\n=== High-7 Gear Extraction Complete ===");
console.log(`  HKMP suites: ${gSuites.size}, items: ${hkCount}`);
console.log(`  BKMP suites: ${pSuites.size}, items: ${bkCount}`);
console.log(`  Res IDs mapped (offset ${RES_ID_OFFSET}): ${xhMapped}`);
console.log(`  Icons PNG extracted: ${iconsExtracted}, missing/fallback: ${iconsMissing.length}`);
if (iconsMissing.length) console.log("  Sample missing icons:", iconsMissing.slice(0, 10));
