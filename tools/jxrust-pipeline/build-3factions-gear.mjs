// Extract & normalize ALL 3-faction gear from read-only JXRUST into JXOFFLINE:
//   - Base weapons (40 items): melee p=7 (Đao Thuẫn), melee p=8 (Đao Vũ Hồn), range p=3 (Cổ Cầm), range p=4 (Cung) -> assets/web/item/items.json
//   - HKMP sets (104 sets × 10 = 1,040 items): g:785..818 (Dương Môn, f=13), g:819..852 (Tiêu Dao, f=12), g:853..888 (Vũ Hồn, f=11)
//   - BKMP sets (104 sets × 10 = 1,040 items): p:785..818, p:819..852, p:853..888 (+10 stats from platinaequip.txt + 1-bach-kim-cong-10.tsv)
//   - Fixes t168..t172 inner-element magic mapping -> add{physics,cold,fire,lighting,poison}magic_v
//   - Maps XOYO/JXRUST res IDs (offset 15000 for 3-faction res rows) into assets/data/hinh-xoyo-hk.json
//   - Adds all 3-faction skill names into ace-items.json skillNames
//   - Extracts all missing item icon PNGs from JXRUST/ACE paks
// Run: node tools/jxrust-pipeline/build-3factions-gear.mjs (idempotent)
import fs from "node:fs";
import path from "node:path";
import * as lib from "./lib-jxrust.mjs";

const NODE_ROOT = lib.NODE_ROOT;
const ACE_JSON = path.join(NODE_ROOT, "assets/data/ace-items.json");
const ITEMS_JSON = path.join(NODE_ROOT, "assets/web/item/items.json");
const HXK_JSON = path.join(NODE_ROOT, "assets/data/hinh-xoyo-hk.json");
const ATTR_JSON = path.join(NODE_ROOT, "assets/data/attr.json");
const SK_JSON = path.join(NODE_ROOT, "assets/web/skill/skills.json");
const ICON_ROOT = path.join(NODE_ROOT, "assets/web/icon");

const RES_ID_OFFSET = 15000; // jxchar-3factions.json offset (zero collision with jxchar <5000 or xoyo 5000+)

// ---- 1. Open JXRUST archives & load tables with in-memory TSV patches ----
const srv = lib.openGoi(path.join(lib.JXRUST_ROOT, "goi/server-1.goi"));
const paks = lib.loadJxrustPaks({ includeAceFallback: true });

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
const mwTbl = loadPatchedTable("\\settings\\item\\meleeweapon.txt", /meleeweapon\.txt$/i);
const rwTbl = loadPatchedTable("\\settings\\item\\rangeweapon.txt", /rangeweapon\.txt$/i);
const mrTbl = loadPatchedTable("\\settings\\item\\meleeres.txt", /meleeres\.txt$/i);
const rrTbl = loadPatchedTable("\\settings\\item\\rangeres.txt", /rangeres\.txt$/i);

console.log(
  `Patches applied: mag=${magTbl.patched} ge=${geTbl.patched} pe=${peTbl.patched} ger=${gerTbl.patched} per=${perTbl.patched}`
);

// ---- 2. Load target JSONs ----
const ace = JSON.parse(fs.readFileSync(ACE_JSON, "utf8"));
const webItems = JSON.parse(fs.readFileSync(ITEMS_JSON, "utf8"));
const hxk = JSON.parse(fs.readFileSync(HXK_JSON, "utf8"));
const attrJson = JSON.parse(fs.readFileSync(ATTR_JSON, "utf8"));
const skJson = JSON.parse(fs.readFileSync(SK_JSON, "utf8"));

const ATTR_BY_ID = attrJson.attrs || {};
hxk.items = hxk.items || {};
ace.skillNames = ace.skillNames || {};
ace.suites = ace.suites || {};
ace.items = ace.items || {};
ace.base = ace.base || {};
ace.catalog = ace.catalog || {};

// Ensure extra attribute labels exist in attr.json (used by item tooltips)
const EXTRA_ATTRS = {
  addphysicsmagic_p: { key: "addphysicsmagic_p", fmt: "Vật công nội công +%d%" },
  enhancehit_effect: { key: "enhancehit_effect", fmt: "Sát thương trọng kích +%d%" },
  returnres_p: { key: "returnres_p", fmt: "Kháng phản đòn +%d%" },
};
for (const [k, def] of Object.entries(EXTRA_ATTRS)) {
  if (!Object.values(ATTR_BY_ID).some((a) => a && a.key === k)) {
    // Only add under a safe high key if missing by numeric id later
    attrJson.extra = attrJson.extra || {};
    attrJson.extra[k] = def.fmt;
  }
}

// ---- 3. Add all 3-faction skill names into ace.skillNames ----
let skNamesAdded = 0;
for (const fid of [11, 12, 13]) {
  const f = skJson.factions.find((x) => x.id === fid);
  if (!f) continue;
  for (const sid of f.skills || []) {
    const s = skJson.skills[sid];
    if (s && s.n) {
      ace.skillNames[String(sid)] = s.n;
      skNamesAdded++;
    }
  }
}
// Also include any sub-skills referenced by equip lines in 11/12/13 ranges
for (const [sid, s] of Object.entries(skJson.skills || {})) {
  const n = Number(sid);
  if ((n >= 1733 && n <= 1992) || (n >= 2114 && n <= 2143) || (n >= 2801 && n <= 2843)) {
    if (s && s.n && !ace.skillNames[sid]) {
      ace.skillNames[sid] = s.n;
      skNamesAdded++;
    }
  }
}

// ---- 4. Magic attribute parser (CRITICAL: fix t168..t172 inner element mapping!) ----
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
  // Inner-element damage (168..172) has large magnitudes (>= 50), whereas +skill is small (1..5)
  const key =
    INNER_ELEM_FIX[attrId] && Math.max(Math.abs(mn), Math.abs(mx)) >= 50
      ? INNER_ELEM_FIX[attrId]
      : info.key;
  geMagic[i] = [key, mx, mn, mx, num(cols[7]), num(cols[9])];
}

// ---- 5. Icon extractor helper ----
let iconsExtracted = 0;
const iconsMissing = [];
function resolveIconRel(rawSprPath, fallbackDir = null) {
  const norm = String(rawSprPath || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^spr\//i, "");
  if (!norm) return "";
  const asPng = norm.replace(/\.spr$/i, ".png");
  const dst = path.join(ICON_ROOT, asPng);
  if (fs.existsSync(dst)) return asPng;
  // Try basename match across existing assets/web/icon/item/equip/** first (avoids novice fallbacks)
  const baseName = path.basename(asPng).toLowerCase();
  const findExistingByBase = (rootDir, target) => {
    if (!fs.existsSync(rootDir)) return null;
    for (const ent of fs.readdirSync(rootDir, { withFileTypes: true })) {
      const p = path.join(rootDir, ent.name);
      if (ent.isDirectory()) {
        const hit = findExistingByBase(p, target);
        if (hit) return hit;
      } else if (ent.name.toLowerCase() === target) {
        return path.relative(ICON_ROOT, p).replace(/\\/g, "/");
      }
    }
    return null;
  };
  const sibling = findExistingByBase(path.join(ICON_ROOT, "item/equip"), baseName);
  if (sibling) return sibling;
  const rawStr = String(rawSprPath || "");
  const tryPaths = [rawStr, rawStr.toLowerCase()];
  if (/\\weapon\\/i.test(rawStr)) {
    tryPaths.push(rawStr.replace(/\\weapon\\/i, "\\closeweapon\\"));
    tryPaths.push(rawStr.replace(/\\weapon\\/i, "\\closeweapon\\").toLowerCase());
  }
  if (/\\closeweapon\\/i.test(rawStr)) {
    tryPaths.push(rawStr.replace(/\\closeweapon\\/i, "\\weapon\\"));
    tryPaths.push(rawStr.replace(/\\closeweapon\\/i, "\\weapon\\").toLowerCase());
  }
  let buf = null;
  for (const tp of tryPaths) {
    buf = lib.readSprCascade(paks, Buffer.from(tp, "latin1"));
    if (buf) break;
  }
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
  if (fallbackDir) {
    const fdir = path.join(ICON_ROOT, fallbackDir);
    if (fs.existsSync(fdir)) {
      const fb = fs.readdirSync(fdir).find((f) => /\.png$/i.test(f));
      if (fb) {
        iconsMissing.push(asPng + " -> fb:" + fallbackDir + "/" + fb);
        return path.posix.join(fallbackDir, fb);
      }
    }
  }
  iconsMissing.push(asPng);
  return asPng;
}

// ---- 6. Import 40 Base Weapons (melee p=7,8 & range p=3,4) into items.json ----
const webItemMap = new Map(webItems.items.map((it) => [it.k, it]));
let baseWeaponsAdded = 0;

function importBaseWeapons(tbl, resTbl, kind, validP, keyPrefix, lnLabel) {
  for (let i = 1; i < tbl.rawRows.length; i++) {
    const r = tbl.rawRows[i];
    const ru = tbl.utfRows[i];
    if (!r || r.length < 12) continue;
    const t = num(r[2]), p = num(r[3]);
    if (t !== kind || !validP.has(p)) continue;
    const k = `${keyPrefix}:${i}`;
    const name = (ru[0] || "").trim();
    const lv = Math.max(1, num(r[11]) || 1);
    const w = Math.max(1, num(r[6]) || 1), h = Math.max(1, num(r[7]) || 1);
    const resRow = resTbl.rawRows[kind === 0 ? i + 1 : i];
    const rawResId = resRow ? num(resRow[1]) : 0;
    const xh = rawResId > 0 ? RES_ID_OFFSET + rawResId : 0;
    const ic = resolveIconRel(r[4], kind === 0 ? "item/equip/closeweapon" : "item/equip/rangeweapon");
    const itemObj = {
      k,
      n: name,
      t,
      p,
      gr: "xanh",
      sv: 7,
      lv,
      s: -1,
      f: -1,
      x: -1,
      g: "weapon",
      id: kind === 0 ? (p === 7 ? 2 : 5) : 20, // safe fallback if xh ever missing
      ...(xh > 0 ? { xh } : {}),
      ic,
      c: [w, h],
      ln: lnLabel,
    };
    // Parse basic weapon damage/req into ace.base so equipStats reads dmg properly
    const base = [];
    for (let c = 12; c <= 30; c += 3) {
      const aid = num(r[c]);
      if (!aid) continue;
      const info = ATTR_BY_ID[aid];
      const mn = num(r[c + 1]), mx = num(r[c + 2]);
      if (info && info.key && (mn || mx)) base.push([info.key, mx || mn, mn]);
    }
    const req = [], reqObj = {};
    for (let c = 33; c <= 43; c += 2) {
      const rt = num(r[c]), rv = num(r[c + 1]);
      if (!rt) continue;
      const info = ATTR_BY_ID[rt];
      if (info && info.key) req.push([info.key, rv]);
      if (rt === 32) reqObj.str = rv;
      else if (rt === 33) reqObj.dex = rv;
      else if (rt === 34) reqObj.vit = rv;
      else if (rt === 35) reqObj.eng = rv;
      else if (rt === 36) reqObj.lv = rv;
    }
    if (base.length || req.length) {
      ace.base[k] = { cl: lv, price: num(r[10]), intro: "", base, req, ...reqObj };
    }
    if (webItemMap.has(k)) {
      const idx = webItems.items.findIndex((it) => it.k === k);
      webItems.items[idx] = itemObj;
    } else {
      webItems.items.push(itemObj);
      webItemMap.set(k, itemObj);
    }
    if (xh > 0) hxk.items[k] = xh;
    baseWeaponsAdded++;
  }
}

importBaseWeapons(mwTbl, mrTbl, 0, new Set([7, 8]), "meleeweapon", "Vũ khí cận chiến");
importBaseWeapons(rwTbl, rrTbl, 1, new Set([3, 4]), "rangeweapon", "Vũ khí tầm xa");

// ---- 7. Helper to parse Gold/Platina base & requirements ----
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

function facOfGroup(g) {
  if (g >= 785 && g <= 818) return { id: 13, prefix: "ym", label: "Dương Môn" };
  if (g >= 819 && g <= 852) return { id: 12, prefix: "xy", label: "Tiêu Dao" };
  if (g >= 853 && g <= 888) return { id: 11, prefix: "wh", label: "Vũ Hồn" };
  return null;
}

const LOOK_G_OF_T = { 0: "weapon", 1: "weapon", 2: "armor", 7: "helm" };
const LOOK_ID_OF_T = { 0: 21, 1: 20, 2: 6, 7: 6 };

const hkmpSet = new Set(ace.catalog.hkmp || []);
const bkSet = new Set(ace.catalog.bachkim || []);

// ---- 8. Import HKMP (g:785..888) & BKMP (p:785..888) ----
const gSuites = new Map();
const pSuites = new Map();
let hkCount = 0, bkCount = 0, xhMapped = 0;

function readMagicList(cols, colIndices) {
  const out = [];
  for (const c of colIndices) {
    const mid = num(cols[c]);
    if (mid && geMagic[mid]) out.push([...geMagic[mid]]);
  }
  return out;
}

// A) GoldEquip (HKMP)
for (let row = 1; row < geTbl.rawRows.length; row++) {
  const cols = geTbl.rawRows[row];
  const ucols = geTbl.utfRows[row];
  if (!cols || cols.length < 55) continue;
  const gid = num(cols[51]);
  const fInfo = facOfGroup(gid);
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

  const gk = `ace:ge:${fInfo.prefix}:${row}`;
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
    ...(LOOK_ID_OF_T[t] ? { id: LOOK_ID_OF_T[t] } : {}),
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
  const fInfo = facOfGroup(gid);
  if (!fInfo) continue;

  const rawName = (ucols[0] || "").trim();
  if (!rawName) continue;
  const name = rawName.startsWith("[") ? rawName : `[Bạch Kim] ${rawName}`;
  const t = num(cols[2]), p = num(cols[3]);
  const w = Math.max(1, num(cols[6]) || 1), h = Math.max(1, num(cols[7]) || 1);
  const ser = cols[9] !== "" ? num(cols[9]) : -1;
  const price = num(cols[10]), cl = num(cols[11]) || 10;
  const { base, req, reqObj } = parseBaseAndReq(cols);
  // Use +10 magic columns (46, 48, 50, 52, 54, 56), fallback to _0 (45, 47...) if blank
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

  const pk = `ace:pe:${fInfo.prefix}:${row}`;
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
    ...(LOOK_ID_OF_T[t] ? { id: LOOK_ID_OF_T[t] } : {}),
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

// ---- 9. Save updated JSONs ----
fs.writeFileSync(ACE_JSON, JSON.stringify(ace), "utf8");
fs.writeFileSync(ITEMS_JSON, JSON.stringify(webItems), "utf8");
fs.writeFileSync(HXK_JSON, JSON.stringify(hxk), "utf8");
fs.writeFileSync(ATTR_JSON, JSON.stringify(attrJson), "utf8");

lib.closePaks(paks);

console.log("\n=== 3-Factions Gear Extraction Complete ===");
console.log(`  Skill names added: ${skNamesAdded}`);
console.log(`  Base weapons added/updated (items.json): ${baseWeaponsAdded}`);
console.log(`  HKMP suites: ${gSuites.size}, items: ${hkCount}`);
console.log(`  BKMP suites: ${pSuites.size}, items: ${bkCount}`);
console.log(`  XOYO/JXRUST res IDs mapped (offset ${RES_ID_OFFSET}): ${xhMapped}`);
console.log(`  Icons PNG extracted: ${iconsExtracted}, missing/fallback: ${iconsMissing.length}`);
if (iconsMissing.length) console.log("  Sample missing icons:", iconsMissing.slice(0, 10));
