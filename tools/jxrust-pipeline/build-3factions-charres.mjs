// Extract ONLY the referenced character/weapon/armor/helm/effect/shadow SPRs for the 3 new factions
// (Vũ Hồn, Tiêu Dao, Dương Môn) from read-only JXRUST into:
//   - assets/web/jxchar/spr3/<rel>.spr   (raw Kingsoft SPR\0, scaled 0.75x via meta anchor [160, 202, 0.75])
//   - assets/web/jxchar/jxchar-3factions.json (format: "vl-jxchar-xoyo", idOffset: 15000, prefix: "spr3/")
// Includes:
//   - ALL 85 actions (75 base jxchar.json acts + 10 BowW*/RideBowShoot acts at indices 75..84)
//   - Real walk & ride 14-action weapon assoc tables (assocByXh) directly from JXRUST
//   - BowW*/RideBowShoot shadows (extraShadow) from JXRUST shadow table
//   - Starter helm/armor #19 sparse act patches (patchRows) for GuqinW*/SwordShieldW*/ShieldSwordW*/BowW*
// Applies in-memory JXRUST patches: 5-dau-nam.tsv & 9-vang-sang-vu-khi.tsv.
// Run AFTER build-3factions-gear.mjs.
// Run: node tools/jxrust-pipeline/build-3factions-charres.mjs
import fs from "node:fs";
import path from "node:path";
import * as lib from "./lib-jxrust.mjs";

const NODE_ROOT = lib.NODE_ROOT;
const JXCHAR_DIR = path.join(NODE_ROOT, "assets/web/jxchar");
const SPR3_DIR = path.join(JXCHAR_DIR, "spr3");
const OUT_JSON = path.join(JXCHAR_DIR, "jxchar-3factions.json");
const BASE_JXCHAR = JSON.parse(fs.readFileSync(path.join(JXCHAR_DIR, "jxchar.json"), "utf8"));
const ACE_JSON = JSON.parse(fs.readFileSync(path.join(NODE_ROOT, "assets/data/ace-items.json"), "utf8"));
const ITEMS_JSON = JSON.parse(fs.readFileSync(path.join(NODE_ROOT, "assets/web/item/items.json"), "utf8"));

const RES_ID_OFFSET = 15000;
const EXTRA_ACTS = [
  "BowWStand1", "BowWStand2", "BowWWalk", "BowWRun", "BowWWound",
  "BowWDie", "BowWPuncture", "BowWCut", "BowWMagic", "RideBowShoot",
];
const ALL_ACTS = [...BASE_JXCHAR.acts, ...EXTRA_ACTS]; // 85 exact action names matching JXRUST npcres!
const LOGICAL = BASE_JXCHAR.sex.m.assoc.logical; // 14 logical action names

// Base action names that starter armor/helm #19 lacks in jxchar.json (need patching from JXRUST)
const PATCH_BASE_IDS = [19];
const PATCH_ACT_RE = /^(GuqinW|SwordShieldW|ShieldSwordW|BowW|RideBowShoot)/;
const PATCH_ACT_INDICES = ALL_ACTS.map((a, i) => (PATCH_ACT_RE.test(a) ? i : -1)).filter((i) => i >= 0);

fs.mkdirSync(SPR3_DIR, { recursive: true });

// ---- 1. Collect unique raw res IDs needed per part group ----
const need = { helm: new Set(), armor: new Set(), weapon: new Set([278, 387, 417, 418]) };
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

// ---- 2. Open JXRUST client-1.goi & load npcres tables ----
const cli = lib.openGoi(path.join(lib.JXRUST_ROOT, "goi/client-1.goi"));
const paks = lib.loadJxrustPaks({ includeAceFallback: true });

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

// Canonical 86-column act index map from 男主角右手武器.txt (matches 85/85 ALL_ACTS!)
const refBuf = cli.readByGb("\\Settings\\npcres\\男主角右手武器.txt");
const refHdr = lib.parseTsvBuf(refBuf, "latin1")[0].map((h) => h.trim());
const CANON_ACT_COLS = ALL_ACTS.map((a) => refHdr.indexOf(a));
const canonHits = CANON_ACT_COLS.filter((i) => i >= 0).length;
console.log(`Canonical actCols resolved: ${canonHits}/${ALL_ACTS.length} (hdrLen=${refHdr.length})`);
if (canonHits < ALL_ACTS.length) {
  throw new Error("Missing act columns in 男主角右手武器.txt: " + ALL_ACTS.filter((_, i) => CANON_ACT_COLS[i] < 0));
}

// ---- 3. File deduplication & SPR extraction ----
const files = []; // [relNoExt, totalFrames, dirs, perDir, ax?, ay?, scale?]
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
  const baseCandidates = [
    [path.join(JXCHAR_DIR, "spr/npcres", relKey + ".spr"), `npcres/${relKey}`],
    [path.join(JXCHAR_DIR, "spr/npcres/xoyo", relKey + ".spr"), `npcres/xoyo/${relKey}`],
  ];
  for (const [bp, reuseTag] of baseCandidates) {
    if (fs.existsSync(bp)) {
      const buf = fs.readFileSync(bp);
      if (buf.length >= 32 && buf.toString("ascii", 0, 4) === "SPR\0") {
        const n = Math.max(1, buf.readUInt16LE(12));
        let dirs = Math.max(1, buf.readUInt16LE(16));
        let perDir = Math.max(1, Math.floor(n / dirs));
        if (dirs === 1 && n >= 16 && n % 8 === 0) { dirs = 8; perDir = n / 8; }
        files.push([`@${reuseTag}`, n, dirs, perDir]);
        const fi = files.length;
        fileIdxByKey.set(relKey, fi);
        sprReused++;
        return fi;
      }
    }
  }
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
  let dirs = Math.max(1, buf.readUInt16LE(16));
  let perDir = Math.max(1, Math.floor(n / dirs));
  if (dirs === 1 && n >= 16 && n % 8 === 0) { dirs = 8; perDir = n / 8; }
  let entry;
  if (W >= 300) {
    const scale = 240 / W;
    entry = [relKey, n, dirs, perDir, Math.round(W / 2), Math.round(151.5 / scale), Number(scale.toFixed(4))];
  } else {
    entry = [relKey, n, dirs, perDir];
  }
  files.push(entry);
  const fi = files.length;
  fileIdxByKey.set(relKey, fi);
  return fi;
}

// ---- 4. Extract real walk/ride 14-action weapon assoc tables from JXRUST ----
const assocByXh = { m: { walk: {}, ride: {} }, f: { walk: {}, ride: {} } };
const wAssoc = {};
const actIndexOf = (name) => {
  const n = String(name || "").trim();
  const alias = n === "JumpFly" ? "JunpFly" : n;
  const i = ALL_ACTS.indexOf(n);
  if (i >= 0) return i;
  return ALL_ACTS.indexOf(alias);
};

for (const [sx, wGb, rGb] of [
  ["m", "\\Settings\\npcres\\男主角未骑马关联表.txt", "\\Settings\\npcres\\男主角骑马关联表.txt"],
  ["f", "\\Settings\\npcres\\女主角未骑马关联表.txt", "\\Settings\\npcres\\女主角骑马关联表.txt"],
]) {
  const wRows = lib.parseTsvBuf(cli.readByGb(wGb), "latin1");
  const rRows = lib.parseTsvBuf(cli.readByGb(rGb), "latin1");
  const wHdr = wRows[0].map((h) => h.trim());
  const rHdr = rRows[0].map((h) => h.trim());
  const wCols = LOGICAL.map((l) => wHdr.indexOf(l === "JunpFly" ? "JunpFly" : l));
  const rCols = LOGICAL.map((l) => rHdr.indexOf(l === "JunpFly" ? "JunpFly" : l));
  for (const wid of need.weapon) {
    const xhStr = String(RES_ID_OFFSET + wid);
    // JXRUST looks.rs: rawId from gold/platina/weapon tables is 1-based into npcres rows (rows[rawId - 1])
    const wr = wRows[wid - 1];
    const rr = rRows[wid - 1];
    if (wr) {
      assocByXh[sx].walk[xhStr] = wCols.map((ci) => {
        const aName = ci >= 0 ? wr[ci] : "";
        const idx = actIndexOf(aName);
        return idx >= 0 ? idx : 5; // MeleeWStand fallback
      });
    }
    if (rr) {
      assocByXh[sx].ride[xhStr] = rCols.map((ci) => {
        const aName = ci >= 0 ? rr[ci] : "";
        const idx = actIndexOf(aName);
        return idx >= 0 ? idx : 65; // RideStand fallback
      });
    }
    // Keep wAssoc as fallback for legacy code paths
    if (!wAssoc[xhStr]) {
      if (wid === 417 || wid === 418) wAssoc[xhStr] = 5;
      else if (wid === 278 || wid === 387) wAssoc[xhStr] = 20;
      else wAssoc[xhStr] = 2;
    }
  }
}
console.log(
  `Real assocByXh populated: m.walk=${Object.keys(assocByXh.m.walk).length} m.ride=${Object.keys(assocByXh.m.ride).length} f.walk=${Object.keys(assocByXh.f.walk).length} f.ride=${Object.keys(assocByXh.f.ride).length}`
);

// ---- 5. Extract BowW*/RideBowShoot shadow SPRs ----
const extraShadow = { m: new Array(EXTRA_ACTS.length).fill(0), f: new Array(EXTRA_ACTS.length).fill(0) };
const shRows = lib.parseTsvBuf(cli.readByGb("\\Settings\\npcres\\主角动作阴影对应表.txt"), "latin1");
const shHdr = shRows[0].map((h) => h.trim());
for (let i = 0; i < EXTRA_ACTS.length; i++) {
  const ci = shHdr.indexOf(EXTRA_ACTS[i]);
  if (ci < 0) continue;
  if (shRows[1]?.[ci]) extraShadow.m[i] = ensureCharSpr("man", shRows[1][ci]);
  if (shRows[2]?.[ci]) extraShadow.f[i] = ensureCharSpr("woman", shRows[2][ci]);
}
console.log("Bow extraShadow m:", extraShadow.m, "f:", extraShadow.f);

// ---- 6. Build rows for needed 3-faction res IDs + starter #19 sparse patches ----
const outSex = { m: { rows: {} }, f: { rows: {} } };
const patchRows = { m: {}, f: {} };
const haoQuang = { m: {}, f: {} };

for (const tblDef of TABLES) {
  const buf = cli.readByGb(tblDef.gb);
  if (!buf) {
    console.warn("WARN: missing table in client-1.goi:", tblDef.gb);
    continue;
  }
  const rows = lib.parseTsvBuf(buf, "latin1");
  if (tblDef.sex === "m" && tblDef.part === "head") {
    lib.applyTsvPatches(rows, /Í·²¿\.txt$/i, ["5-dau-nam.tsv"]);
  }
  const hdr = rows[0].map((h) => h.trim());
  const localCols = ALL_ACTS.map((a) => hdr.indexOf(a));
  const localHits = localCols.filter((i) => i >= 0).length;
  const actCols = localHits >= ALL_ACTS.length ? localCols : CANON_ACT_COLS;
  const ids = [...need[tblDef.group]].sort((a, b) => a - b);
  const dst = (outSex[tblDef.sex].rows[tblDef.part] = {});
  let populated = 0;

  for (const rawId of ids) {
    // JXRUST looks.rs: rawId maps to 1-based TSV row index rawId - 1 (5-dau-nam.tsv patches dong=258 => rawId 259)
    const row = rows[rawId - 1];
    if (!row) continue;
    const arr = new Array(ALL_ACTS.length).fill(0);
    let hasAny = false;
    for (let ai = 0; ai < ALL_ACTS.length; ai++) {
      const ci = actCols[ai];
      if (ci < 0 || !row[ci]) continue;
      const fi = ensureCharSpr(tblDef.sub, row[ci]);
      if (fi) {
        arr[ai] = fi;
        hasAny = true;
      }
    }
    if (hasAny) {
      // Drop placeholder-only hair rows (all entries _hr_(141|144|120)_ when rawId is not that family)
      if (tblDef.part === "hair") {
        const nonZero = arr.filter(Boolean).map((fi) => String(files[fi - 1]?.[0] || "").split("/").pop());
        if (nonZero.length && nonZero.every((fn) => /_hr_(141|144|120)_/i.test(fn))) {
          const bdArr = (outSex[tblDef.sex].rows.body || {})[String(RES_ID_OFFSET + rawId)];
          const f1 = bdArr ? String(files[(bdArr[2] || 0) - 1]?.[0] || "") : "";
          const f2 = bdArr ? String(files[(bdArr[3] || 0) - 1]?.[0] || "") : "";
          if (!/_bd_(141|144|120)_/i.test(f1) && !/_bd_(141|144|120)_/i.test(f2)) continue;
        }
      }
      // Same-motion fill pass for armor/helm/hand rows (prevents freezing on Stand when e.g. m.head lacks Free/Melee/Ride acts)
      // IMPORTANT: keep Ride* and on-foot pools strictly isolated! Filling Ride* with on-foot _st01/_wk05 draws the helm ~35px too low
      // (buried in chest on horseback) even when the row already has a real horseback _ha03.spr at RideBowShoot.
      if ((tblDef.group === "helm" || tblDef.group === "armor") && !tblDef.fx) {
        const isRideAct = (name) => /^Ride/.test(name);
        const motionOf = (name) => {
          if (/Die/.test(name)) return "die";
          if (/Wound/.test(name)) return "wound";
          if (/Sit/.test(name)) return "sit";
          if (/Jump|Junp/.test(name)) return "jump";
          if (/Run/.test(name)) return "run";
          if (/Walk/.test(name)) return "walk";
          if (/Magic|Throw|Shoot/.test(name)) return "magic";
          if (/Attack|Cut|Puncture|Chop|Pull|Pound/.test(name)) return "atk";
          return "stand";
        };
        const byMotionFoot = {}, byMotionRide = {};
        let anyFoot = 0, anyRide = 0;
        for (let ai = 0; ai < ALL_ACTS.length; ai++) {
          if (!arr[ai]) continue;
          const act = ALL_ACTS[ai], m = motionOf(act);
          if (isRideAct(act)) {
            if (!byMotionRide[m]) byMotionRide[m] = arr[ai];
            if (!anyRide) anyRide = arr[ai];
          } else {
            if (!byMotionFoot[m]) byMotionFoot[m] = arr[ai];
            if (!anyFoot) anyFoot = arr[ai];
          }
        }
        const motionFb = {
          run: ["run", "walk", "stand"],
          walk: ["walk", "run", "stand"],
          atk: ["atk", "magic", "stand"],
          magic: ["magic", "atk", "stand"],
          wound: ["wound", "stand"],
          die: ["die", "wound", "stand"],
          sit: ["sit", "stand"],
          jump: ["jump", "run", "walk", "stand"],
          stand: ["stand"],
        };
        for (let ai = 0; ai < ALL_ACTS.length; ai++) {
          if (arr[ai]) continue;
          const act = ALL_ACTS[ai], m = motionOf(act), ride = isRideAct(act);
          const pool = ride ? byMotionRide : byMotionFoot;
          const anySame = ride ? anyRide : anyFoot;
          const anyOther = ride ? anyFoot : anyRide;
          let pick = 0;
          for (const k of motionFb[m] || ["stand"]) {
            if (pool[k]) { pick = pool[k]; break; }
          }
          arr[ai] = pick || anySame || anyOther;
        }
      }
      dst[String(RES_ID_OFFSET + rawId)] = arr;
      populated++;
    }
  }

  // Patch starter helm/armor #19 with missing GuqinW*/SwordShieldW*/ShieldSwordW*/BowW* SPRs!
  if ((tblDef.group === "helm" || tblDef.group === "armor") && !tblDef.fx) {
    let pCount = 0;
    for (const baseId of PATCH_BASE_IDS) {
      // Note: jxchar.json #19 == row 20 in npcres (1-based off by 1) — verify row 20 vs 19:
      // In client npcres, row index `baseId` matches existing `rows[baseId]` in jxchar.json (e.g. #19 = Bố Cân / Áo vải thô)
      const row = rows[baseId];
      if (!row) continue;
      const sparse = {};
      for (const ai of PATCH_ACT_INDICES) {
        const ci = actCols[ai];
        if (ci < 0 || !row[ci]) continue;
        const fi = ensureCharSpr(tblDef.sub, row[ci]);
        if (fi) { sparse[ai] = fi; pCount++; }
      }
      if (Object.keys(sparse).length) {
        patchRows[tblDef.sex][tblDef.part] = patchRows[tblDef.sex][tblDef.part] || {};
        patchRows[tblDef.sex][tblDef.part][String(baseId)] = sparse;
      }
    }
    if (pCount) console.log(`    patched ${tblDef.sex}.${tblDef.part}[19]: +${pCount} pose SPRs`);
  }

  console.log(`  ${tblDef.sex}.${tblDef.part.padEnd(10)}: ${populated}/${ids.length} rows populated (acts=${ALL_ACTS.length})`);
}

// Native-silhouette weapon glow mapping for 3-faction HKMP/BK weapons lacking native _effect SPRs.
// Every template below exists natively in jxchar-3factions.json with exact matching weapon silhouette & acts (ZERO new .spr files!).
const EXACT_GLOW_MAP = {
  "15387": [15388, 0xffd266], // Thanh Câu Dương Môn Cung (lweaponFx Bow)
  "15394": [15395, 0xffdd66], // Thanh Câu Dương Môn Thương (rweaponFx Spear)
  "15401": [15403, 0x77ddff], // Thanh Câu Tiêu Dao Cầm (rweaponFx Guqin)
  "15402": [15403, 0xb388ff], // Kim Ô Tiêu Dao Cầm (rweaponFx Guqin)
  "15409": [15411, 0x77eeff], // Thanh Câu Tiêu Dao Kiếm (rweaponFx Sword)
  "15410": [15411, 0x99ccff], // Kim Ô Tiêu Dao Kiếm (rweaponFx Sword)
  "15417": [15425, 0xffc857], // Thanh Câu Vũ Hồn Đao Thuẫn (dual rweaponFx + lweaponFx)
  "15418": [15426, 0xffc857], // Thanh Câu Vũ Hồn Thuẫn Đao (dual rweaponFx + lweaponFx)
  "15419": [15425, 0xff8844], // Kim Ô Vũ Hồn Đao Thuẫn
  "15420": [15426, 0xff8844], // Kim Ô Vũ Hồn Thuẫn Đao
  "15421": [15425, 0x66e0ff], // Nguyệt Khuyết Vũ Hồn Đao Thuẫn
  "15422": [15426, 0x66e0ff], // Nguyệt Khuyết Vũ Hồn Thuẫn Đao
  "15423": [15425, 0xff5555], // Diệu Dương Vũ Hồn Đao Thuẫn
  "15424": [15426, 0xff5555], // Diệu Dương Vũ Hồn Thuẫn Đao
};
for (const [xhStr, [tpl, color]] of Object.entries(EXACT_GLOW_MAP)) {
  for (const sx of ["m", "f"]) {
    const hasW = (outSex[sx].rows.rweapon && outSex[sx].rows.rweapon[xhStr]) || (outSex[sx].rows.lweapon && outSex[sx].rows.lweapon[xhStr]);
    const hasTpl = (outSex[sx].rows.rweaponFx && outSex[sx].rows.rweaponFx[tpl]) || (outSex[sx].rows.lweaponFx && outSex[sx].rows.lweaponFx[tpl]);
    if (hasW && hasTpl) haoQuang[sx][xhStr] = [tpl, color];
  }
}

const out = {
  format: "vl-jxchar-xoyo",
  version: 2,
  idOffset: RES_ID_OFFSET,
  prefix: "spr3/",
  note: "3-faction char res extracted read-only from JXRUST (85 acts, real assocByXh, Bow shadows, starter #19 pose patches)",
  extraActs: EXTRA_ACTS,
  extraShadow,
  patchRows,
  assocByXh,
  files,
  sex: outSex,
  wAssoc,
  thay: { m: {}, f: {} },
  haoQuang,
};

fs.writeFileSync(OUT_JSON, JSON.stringify(out), "utf8");
lib.closePaks(paks);

console.log("\n=== 3-Factions CharRes v2 Complete ===");
console.log(`  Unique SPR files registered: ${files.length}`);
console.log(`  SPRs copied: ${sprCopied} (${(bytesWritten / 1048576).toFixed(1)} MB)`);
console.log(`  SPRs reused: ${sprReused}`);
console.log(`  SPRs missing: ${sprMissing}`);
if (missingSample.length) console.log("  Sample missing SPRs:", missingSample);
console.log(`  Output JSON: ${OUT_JSON} (${(fs.statSync(OUT_JSON).size / 1048576).toFixed(2)} MB)`);
