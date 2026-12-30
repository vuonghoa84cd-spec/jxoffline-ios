// Extract ONLY the referenced character/weapon/armor/helm/effect SPRs for the 3 new factions
// (Vũ Hồn, Tiêu Dao, Dương Môn) from read-only JXRUST into:
//   - assets/web/jxchar/spr3/<rel>.spr   (raw Kingsoft SPR\0, scaled 0.75x via meta anchor [160, 202, 0.75])
//   - assets/web/jxchar/jxchar-3factions.json (format: "vl-jxchar-xoyo", idOffset: 15000, prefix: "spr3/")
// Applies in-memory JXRUST patches: 5-dau-nam.tsv & 9-vang-sang-vu-khi.tsv.
// Run AFTER build-3factions-gear.mjs.
// Run: node tools/jxrust-pipeline/build-3factions-charres.mjs
import fs from "node:fs";
import path from "node:path";
import * as lib from "./lib-jxrust.mjs";

const NODE_ROOT = lib.NODE_ROOT;
const HXK_JSON = path.join(NODE_ROOT, "assets/data/hinh-xoyo-hk.json");
const JXCHAR_DIR = path.join(NODE_ROOT, "assets/web/jxchar");
const SPR3_DIR = path.join(JXCHAR_DIR, "spr3");
const OUT_JSON = path.join(JXCHAR_DIR, "jxchar-3factions.json");
const BASE_JXCHAR = JSON.parse(fs.readFileSync(path.join(JXCHAR_DIR, "jxchar.json"), "utf8"));
const ACE_JSON = JSON.parse(fs.readFileSync(path.join(NODE_ROOT, "assets/data/ace-items.json"), "utf8"));
const ITEMS_JSON = JSON.parse(fs.readFileSync(path.join(NODE_ROOT, "assets/web/item/items.json"), "utf8"));

const RES_ID_OFFSET = 15000;
const ACTS = BASE_JXCHAR.acts; // 75 exact action column names matching JXRUST npcres!

fs.mkdirSync(SPR3_DIR, { recursive: true });

// ---- 1. Collect unique raw res IDs needed per part group ----
const need = { helm: new Set(), armor: new Set(), weapon: new Set() };
const addRes = (t, xh) => {
  if (!xh || xh < RES_ID_OFFSET) return;
  const rawId = xh - RES_ID_OFFSET;
  if (rawId <= 0) return;
  if (t === 7) need.helm.add(rawId);
  else if (t === 2) need.armor.add(rawId);
  else if (t === 0 || t === 1) need.weapon.add(rawId);
};

for (const it of Object.values(ACE_JSON.items || {})) {
  if (it && it.f >= 11 && it.f <= 13 && it.xh >= RES_ID_OFFSET) addRes(it.t, it.xh);
}
for (const it of ITEMS_JSON.items || []) {
  if (it && it.xh >= RES_ID_OFFSET) addRes(it.t, it.xh);
}
console.log(
  `Unique JXRUST res IDs needed: helm=${need.helm.size}, armor=${need.armor.size}, weapon=${need.weapon.size}`
);

// ---- 2. Open JXRUST client-1.goi & load patched npcres tables ----
const cli = lib.openGoi(path.join(lib.JXRUST_ROOT, "goi/client-1.goi"));
const paks = lib.loadJxrustPaks({ includeAceFallback: true });

const PATCH_FILES = ["5-dau-nam.tsv", "9-vang-sang-vu-khi.tsv"];
const TABLES = [
  { sex: "m", part: "head", group: "helm", gb: "\\Settings\\npcres\\男主角头部.txt", sub: "man", fx: false },
  { sex: "m", part: "hair", group: "helm", gb: "\\Settings\\npcres\\男主角发型.txt", sub: "man", fx: false },
  { sex: "m", part: "shoulder", group: "armor", gb: "\\Settings\\npcres\\男主角肩膀.txt", sub: "man", fx: false },
  { sex: "m", part: "body", group: "armor", gb: "\\Settings\\npcres\\男主角躯体.txt", sub: "man", fx: false },
  { sex: "m", part: "lhand", group: "armor", gb: "\\Settings\\npcres\\男主角左手.txt", sub: "man", fx: false },
  { sex: "m", part: "rhand", group: "armor", gb: "\\Settings\\npcres\\男主角右手.txt", sub: "man", fx: false },
  { sex: "m", part: "lweapon", group: "weapon", gb: "\\Settings\\npcres\\男主角左手武器.txt", sub: "man", fx: false },
  { sex: "m", part: "rweapon", group: "weapon", gb: "\\Settings\\npcres\\男主角右手武器.txt", sub: "man", fx: false },
  { sex: "m", part: "lweaponFx", group: "weapon", gb: "\\Settings\\npcres\\男主角左手武器_effect.txt", sub: "man", fx: true },
  { sex: "m", part: "rweaponFx", group: "weapon", gb: "\\Settings\\npcres\\男主角右手武器_effect.txt", sub: "man", fx: true },
  { sex: "f", part: "head", group: "helm", gb: "\\Settings\\npcres\\女主角头部.txt", sub: "woman", fx: false },
  { sex: "f", part: "hair", group: "helm", gb: "\\Settings\\npcres\\女主角发型.txt", sub: "woman", fx: false },
  { sex: "f", part: "shoulder", group: "armor", gb: "\\Settings\\npcres\\女主角肩膀.txt", sub: "woman", fx: false },
  { sex: "f", part: "body", group: "armor", gb: "\\Settings\\npcres\\女主角躯体.txt", sub: "woman", fx: false },
  { sex: "f", part: "lhand", group: "armor", gb: "\\Settings\\npcres\\女主角左手.txt", sub: "woman", fx: false },
  { sex: "f", part: "rhand", group: "armor", gb: "\\Settings\\npcres\\女主角右手.txt", sub: "woman", fx: false },
  { sex: "f", part: "lweapon", group: "weapon", gb: "\\Settings\\npcres\\女主角左手武器.txt", sub: "woman", fx: false },
  { sex: "f", part: "rweapon", group: "weapon", gb: "\\Settings\\npcres\\女主角右手武器.txt", sub: "woman", fx: false },
  { sex: "f", part: "lweaponFx", group: "weapon", gb: "\\Settings\\npcres\\女主角左手武器_effect.txt", sub: "woman", fx: true },
  { sex: "f", part: "rweaponFx", group: "weapon", gb: "\\Settings\\npcres\\女主角右手武器_effect.txt", sub: "woman", fx: true },
];

// ---- 3. File deduplication & SPR extraction ----
const files = []; // [relNoExt, totalFrames, dirs, perDir, ax, ay, scale]
const fileIdxByKey = new Map(); // lower relNoExt -> 1-based index in `files`
let bytesWritten = 0, sprCopied = 0, sprReused = 0, sprMissing = 0;
const missingSample = [];

function ensureCharSpr(sub, rawName) {
  const clean = String(rawName || "").trim();
  if (!clean || !/\.spr$/i.test(clean)) return 0;
  const relNorm = `${sub}/${clean.replace(/\\/g, "/").replace(/^\/+/, "")}`;
  const relKey = relNorm.replace(/\.spr$/i, "").toLowerCase();
  if (fileIdxByKey.has(relKey)) {
    sprReused++;
    return fileIdxByKey.get(relKey);
  }
  // Check if identical SPR already exists in base jxchar (saves hundreds of MB in delta pak!)
  const baseCandidates = [
    [path.join(JXCHAR_DIR, "spr/npcres", relKey + ".spr"), `npcres/${relKey}`],
    [path.join(JXCHAR_DIR, "spr/npcres/xoyo", relKey + ".spr"), `npcres/xoyo/${relKey}`],
  ];
  for (const [bp, reuseTag] of baseCandidates) {
    if (fs.existsSync(bp)) {
      const buf = fs.readFileSync(bp);
      if (buf.length >= 32 && buf.toString("ascii", 0, 4) === "SPR\0") {
        const n = Math.max(1, buf.readUInt16LE(12));
        const dirs = Math.max(1, buf.readUInt16LE(16));
        const perDir = Math.max(1, Math.floor(n / dirs));
        files.push([`@${reuseTag}`, n, dirs, perDir]);
        const fi = files.length;
        fileIdxByKey.set(relKey, fi);
        sprReused++;
        return fi;
      }
    }
  }
  // Try loose JXRUST fixed SPR, then JXRUST paks (man/ or woman/ or bare path)
  const buf =
    lib.readSprCascade(paks, `\\spr\\npcres\\${sub}\\${clean.toLowerCase()}`) ||
    lib.readSprCascade(paks, `\\spr\\npcres\\${clean.toLowerCase()}`);
  if (!buf) {
    sprMissing++;
    if (missingSample.length < 15) missingSample.push(`${sub}/${clean}`);
    return 0;
  }
  const outRel = relKey + ".spr";
  const outPath = path.join(SPR3_DIR, outRel);
  if (!fs.existsSync(outPath)) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, buf);
    bytesWritten += buf.length;
    sprCopied++;
  } else {
    sprReused++;
  }
  const W = buf.readUInt16LE(4);
  const n = Math.max(1, buf.readUInt16LE(12));
  const dirs = Math.max(1, buf.readUInt16LE(16));
  const perDir = Math.max(1, Math.floor(n / dirs));
  // Standard Kingsoft SPRs in JXRUST are 320x320 (scale 0.75 -> 240x240 matching jxchar.json anchor [120, 151.5])
  let entry;
  if (W >= 300) {
    const scale = 240 / W;
    entry = [relKey, n, dirs, perDir, Math.round(W / 2), Math.round(151.5 / scale), Number(scale.toFixed(4))];
  } else {
    entry = [relKey, n, dirs, perDir];
  }
  files.push(entry);
  const fi = files.length; // 1-based!
  fileIdxByKey.set(relKey, fi);
  return fi;
}

// ---- 4. Build rows for every needed res ID & extract fx colors from _effect info tables ----
const outSex = { m: { rows: {} }, f: { rows: {} } };
const wAssoc = {};
const haoQuang = { m: {}, f: {} };

// Map each raw weapon res ID -> closest base weapon action row in jxchar.json (1=bare, 2=sword, 5=blade, 8=spear, 11=hammer, 14=double, 17=staff, 20=ranged)
for (const wid of need.weapon) {
  const xh = RES_ID_OFFSET + wid;
  // Defaults: spear/polearm/bow/lyre/blade all map cleanly to standard JxChar assoc rows
  if (wid === 417 || wid === 418) wAssoc[String(xh)] = 5; // Wuhun blade/shield -> blade/shield assoc
  else if (wid === 278 || wid === 387) wAssoc[String(xh)] = 20; // Xiaoyao lyre / Yangmen bow -> ranged assoc
  else wAssoc[String(xh)] = 2; // generic fallback (refined below from item ParticularType!)
}
// Refine wAssoc from actual item ParticularType in ace-items.json
for (const it of Object.values(ACE_JSON.items || {})) {
  if (!it || it.xh < RES_ID_OFFSET || (it.t !== 0 && it.t !== 1)) continue;
  const key = String(it.xh);
  if (it.t === 1) wAssoc[key] = 20; // range (lyre / bow)
  else if (it.p === 0) wAssoc[key] = 2; // sword
  else if (it.p === 3) wAssoc[key] = 8; // spear
  else if (it.p === 7 || it.p === 8) wAssoc[key] = 5; // Wuhun blade / shield
}

// Preload `9-vang-sang-vu-khi.tsv` filename match helper
function patchNpcRes(rows, gbPath) {
  const baseName = gbPath.split("\\").pop().replace(/\.txt$/i, "");
  // Match raw filename suffix inside TSV (`tep` column is latin1/GBK)
  return lib.applyTsvPatches(
    rows,
    new RegExp(baseName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
    PATCH_FILES
  );
}

// Canonical 86-column act index map from 男主角右手武器.txt (matches 75/75 jxchar.json acts;
// female & head tables use identical column order with Chinese GBK header strings!)
const refBuf = cli.readByGb("\\Settings\\npcres\\男主角右手武器.txt");
const refHdr = lib.parseTsvBuf(refBuf, "latin1")[0].map((h) => h.trim());
const CANON_ACT_COLS = ACTS.map((a) => refHdr.indexOf(a));
const canonHits = CANON_ACT_COLS.filter((i) => i >= 0).length;
console.log(`Canonical actCols resolved from 男主角右手武器.txt: ${canonHits}/${ACTS.length} (hdrLen=${refHdr.length})`);

for (const tblDef of TABLES) {
  const buf = cli.readByGb(tblDef.gb);
  if (!buf) {
    console.warn("WARN: missing table in client-1.goi:", tblDef.gb);
    continue;
  }
  const rows = lib.parseTsvBuf(buf, "latin1");
  // Patch male head (5-dau-nam.tsv) and weapon effects (9-vang-sang-vu-khi.tsv)
  if (tblDef.sex === "m" && tblDef.part === "head") {
    lib.applyTsvPatches(rows, /Í·²¿\.txt$/i, ["5-dau-nam.tsv"]);
  }
  const hdr = rows[0].map((h) => h.trim());
  const localCols = ACTS.map((a) => hdr.indexOf(a));
  const localHits = localCols.filter((i) => i >= 0).length;
  // Use canonical indices when table has same column width (86) and fewer English header matches
  const actCols = localHits >= ACTS.length ? localCols : CANON_ACT_COLS;
  const ids = [...need[tblDef.group]].sort((a, b) => a - b);
  const dst = (outSex[tblDef.sex].rows[tblDef.part] = {});
  let populated = 0;

  for (const rawId of ids) {
    // Row index in npcres txt: 1-based data row matches goldequipres/meleeres/rangeres partId
    const row = rows[rawId];
    if (!row) continue;
    const arr = new Array(ACTS.length).fill(0);
    let hasAny = false;
    for (let ai = 0; ai < ACTS.length; ai++) {
      const ci = actCols[ai];
      if (ci < 0 || !row[ci]) continue;
      const fi = ensureCharSpr(tblDef.sub, row[ci]);
      if (fi) {
        arr[ai] = fi;
        hasAny = true;
      }
    }
    if (hasAny) {
      dst[String(RES_ID_OFFSET + rawId)] = arr;
      populated++;
    }
  }
  console.log(`  ${tblDef.sex}.${tblDef.part.padEnd(10)}: ${populated}/${ids.length} rows populated (hdr=${hdr.length}, mode=${localHits >= ACTS.length ? "local" : "canon"})`);
}

// Add soft fallback weapon glow for 3-sect HK/BK weapons that have no native _effect SPR (tiers >= Thanh Câu)
for (const it of Object.values(ACE_JSON.items || {})) {
  if (!it || it.f < 11 || it.f > 13 || !it.xh || it.xh < RES_ID_OFFSET) continue;
  if (it.t !== 0 && it.t !== 1) continue;
  const xhStr = String(it.xh);
  const color = it.f === 11 ? 0xff7744 : it.f === 12 ? 0x88eeff : 0xffdd66; // Hỏa / Thổ-Lôi / Kim
  const tpl = it.t === 1 ? 61 : it.p === 0 ? 58 : it.p === 3 ? 51 : 49;
  for (const sx of ["m", "f"]) {
    const rw = outSex[sx].rows.rweapon || {};
    const fx = outSex[sx].rows.rweaponFx || {};
    if (rw[xhStr] && !fx[xhStr]) haoQuang[sx][xhStr] = [tpl, color];
  }
}

const out = {
  format: "vl-jxchar-xoyo",
  version: 1,
  idOffset: RES_ID_OFFSET,
  prefix: "spr3/",
  note: "3-faction char res extracted read-only from JXRUST (Vũ Hồn, Tiêu Dao, Dương Môn)",
  files,
  sex: outSex,
  wAssoc,
  thay: { m: {}, f: {} },
  haoQuang,
};

fs.writeFileSync(OUT_JSON, JSON.stringify(out), "utf8");
lib.closePaks(paks);

console.log("\n=== 3-Factions CharRes Extraction Complete ===");
console.log(`  Unique SPR files registered: ${files.length}`);
console.log(`  SPRs copied: ${sprCopied} (${(bytesWritten / 1048576).toFixed(1)} MB)`);
console.log(`  SPRs reused: ${sprReused}`);
console.log(`  SPRs missing: ${sprMissing}`);
if (missingSample.length) console.log("  Sample missing SPRs:", missingSample);
console.log(`  Output JSON: ${OUT_JSON} (${(fs.statSync(OUT_JSON).size / 1048576).toFixed(2)} MB)`);
