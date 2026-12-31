// Extract ONLY genuinely new character/weapon/armor/helm/effect SPRs for the 7 missing high tiers
// (Diệu Dương, Anh Hào, Thiên Mệnh, Nghĩa Hiệp, Tuấn Kiệt, Hùng Chủ, Chiến Thần) of the 11 existing factions (f=0..10).
// Strict reuse priority so ZERO existing SPRs are duplicated:
//   1. assets/web/jxchar/spr/npcres/<rel>.spr       -> "@npcres/<rel>"      (jxchar_1..4.pak)
//   2. assets/web/jxchar/spr/npcres/xoyo/<rel>.spr  -> "@npcres/xoyo/<rel>" (jxchar_1..4.pak)
//   3. assets/web/jxchar/spr3/<rel>.spr             -> "^spr3/<rel>"        (z_factions3_1..2.pak)
//   4. assets/web/jxchar/spr4/<rel>.spr             -> "<rel>"              (new z_high7_*.pak)
// Output:
//   - assets/web/jxchar/spr4/<rel>.spr
//   - assets/web/jxchar/jxchar-high7.json (format: "vl-jxchar-xoyo", idOffset: 25000, prefix: "spr4/")
// Run AFTER build-high7-gear.mjs: node tools/jxrust-pipeline/build-high7-charres.mjs
import fs from "node:fs";
import path from "node:path";
import * as lib from "./lib-jxrust.mjs";

const NODE_ROOT = lib.NODE_ROOT;
const JXCHAR_DIR = path.join(NODE_ROOT, "assets/web/jxchar");
const SPR3_DIR = path.join(JXCHAR_DIR, "spr3");
const SPR4_DIR = path.join(JXCHAR_DIR, "spr4");
const OUT_JSON = path.join(JXCHAR_DIR, "jxchar-high7.json");
const BASE_JXCHAR = JSON.parse(fs.readFileSync(path.join(JXCHAR_DIR, "jxchar.json"), "utf8"));
const ACE_JSON = JSON.parse(fs.readFileSync(path.join(NODE_ROOT, "assets/data/ace-items.json"), "utf8"));

const RES_ID_OFFSET = 25000;
const EXTRA_ACTS = [
  "BowWStand1", "BowWStand2", "BowWWalk", "BowWRun", "BowWWound",
  "BowWDie", "BowWPuncture", "BowWCut", "BowWMagic", "RideBowShoot",
];
const ALL_ACTS = [...BASE_JXCHAR.acts, ...EXTRA_ACTS]; // 85 exact action names matching JXRUST npcres!
const LOGICAL = BASE_JXCHAR.sex.m.assoc.logical;

fs.mkdirSync(SPR4_DIR, { recursive: true });

// ---- 1. Collect unique raw res IDs PER GENDER (skip unused opposite gender for Thiếu Lâm / Nga My / Thúy Yên!) ----
const need = {
  m: { helm: new Set(), armor: new Set(), weapon: new Set() },
  f: { helm: new Set(), armor: new Set(), weapon: new Set() },
};
const weaponMeta = new Map(); // xhStr -> { t, p, f, suite }

for (const [k, it] of Object.entries(ACE_JSON.items || {})) {
  if (!k.startsWith("ace:ge:h7:") && !k.startsWith("ace:pe:h7:")) continue;
  if (!it || !it.xh || it.xh < RES_ID_OFFSET) continue;
  const rawId = it.xh - RES_ID_OFFSET;
  if (rawId <= 0) continue;
  const grp = it.t === 7 ? "helm" : it.t === 2 ? "armor" : (it.t === 0 || it.t === 1) ? "weapon" : null;
  if (!grp) continue;
  const sexes = it.f === 0 ? ["m"] : (it.f === 4 || it.f === 5) ? ["f"] : ["m", "f"];
  for (const sx of sexes) need[sx][grp].add(rawId);
  if (grp === "weapon") {
    const xhStr = String(it.xh);
    if (!weaponMeta.has(xhStr)) weaponMeta.set(xhStr, { t: it.t, p: it.p, f: it.f, suite: it.suite || 0, n: it.n || "" });
  }
}
console.log(
  `Unique res IDs needed: m=(helm:${need.m.helm.size}, armor:${need.m.armor.size}, wep:${need.m.weapon.size}) ` +
  `f=(helm:${need.f.helm.size}, armor:${need.f.armor.size}, wep:${need.f.weapon.size})`
);

// ---- 2. Open JXRUST client-1.goi & pak cascade (read-only!) ----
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

const refBuf = cli.readByGb("\\Settings\\npcres\\男主角右手武器.txt");
const refHdr = lib.parseTsvBuf(refBuf, "latin1")[0].map((h) => h.trim());
const CANON_ACT_COLS = ALL_ACTS.map((a) => refHdr.indexOf(a));
if (CANON_ACT_COLS.some((i) => i < 0)) {
  throw new Error("Missing act columns in 男主角右手武器.txt");
}

// ---- 3. File dedup & strict reuse across base / xoyo / spr3 / spr4 ----
const files = [];
const fileIdxByKey = new Map();
let bytesWritten = 0, sprCopied = 0, sprReusedBase = 0, sprReusedSpr3 = 0, sprReusedSpr4 = 0, sprMissing = 0;
const missingSample = [];

function parseSprHeader(buf) {
  if (!buf || buf.length < 32 || buf.toString("ascii", 0, 4) !== "SPR\0") return null;
  const frames = buf.readUInt16LE(12);
  let dirs = buf.readUInt16LE(16) || 1;
  let perDir = Math.max(1, Math.round(frames / dirs));
  if (dirs === 1 && frames >= 16 && frames % 8 === 0) { dirs = 8; perDir = frames / 8; }
  return [frames, dirs, perDir];
}

function registerFile(key, entry) {
  files.push(entry);
  const idx = files.length;
  fileIdxByKey.set(key, idx);
  return idx;
}

function ensureCharSpr(sub, rawName) {
  const clean = String(rawName || "").trim();
  if (!clean || !/\.spr$/i.test(clean)) return 0;
  const relNorm = `${sub}/${clean.replace(/\\/g, "/").replace(/^\/+/, "")}`;
  const relKey = relNorm.replace(/\.spr$/i, "").toLowerCase();
  if (fileIdxByKey.has(relKey)) return fileIdxByKey.get(relKey);

  // 1) Base jxchar_1..4.pak (npcres / xoyo)
  const baseCandidates = [
    [path.join(JXCHAR_DIR, "spr/npcres", relKey + ".spr"), `@npcres/${relKey}`],
    [path.join(JXCHAR_DIR, "spr/npcres/xoyo", relKey + ".spr"), `@npcres/xoyo/${relKey}`],
  ];
  for (const [bp, tag] of baseCandidates) {
    if (fs.existsSync(bp)) {
      const h = parseSprHeader(fs.readFileSync(bp));
      if (h) {
        sprReusedBase++;
        return registerFile(relKey, [tag, h[0], h[1], h[2]]);
      }
    }
  }

  // 2) z_factions3_1..2.pak (spr3/)
  const sp3 = path.join(SPR3_DIR, relKey + ".spr");
  if (fs.existsSync(sp3)) {
    const h = parseSprHeader(fs.readFileSync(sp3));
    if (h) {
      sprReusedSpr3++;
      return registerFile(relKey, [`^spr3/${relKey}`, h[0], h[1], h[2], 160, 202, 0.75]);
    }
  }

  // 3) Already extracted in spr4/ (idempotent re-run)
  const sp4 = path.join(SPR4_DIR, relKey + ".spr");
  if (fs.existsSync(sp4)) {
    const h = parseSprHeader(fs.readFileSync(sp4));
    if (h) {
      sprReusedSpr4++;
      return registerFile(relKey, [relKey, h[0], h[1], h[2], 160, 202, 0.75]);
    }
  }

  // 4) Extract genuinely new SPR from read-only JXRUST/VIBE paks -> spr4/
  const sprPath = `\\spr\\npcres\\${relKey.replace(/\//g, "\\")}.spr`;
  const buf = lib.readSprCascade(paks, Buffer.from(sprPath, "latin1"));
  const h = parseSprHeader(buf);
  if (h) {
    fs.mkdirSync(path.dirname(sp4), { recursive: true });
    fs.writeFileSync(sp4, buf);
    bytesWritten += buf.length;
    sprCopied++;
    return registerFile(relKey, [relKey, h[0], h[1], h[2], 160, 202, 0.75]);
  }

  sprMissing++;
  if (missingSample.length < 15) missingSample.push(relNorm);
  return 0;
}

// ---- 4. Load real 14-action weapon assoc tables from JXRUST ----
// JXRUST looks.rs: rawId from gold/platina/weapon tables is 1-based into npcres rows (rows[rawId - 1]).
const actIndexOf = (name) => {
  const n = String(name || "").trim();
  const alias = (n === "JumpFly" || n === "JunpFly") ? "Jump" : n;
  const i = ALL_ACTS.indexOf(n);
  if (i >= 0) return i;
  return ALL_ACTS.indexOf(alias);
};
const loadAssoc = (gbPath, wantIds, fallbackIdx) => {
  const buf = cli.readByGb(gbPath);
  if (!buf) {
    console.warn("WARN: missing assoc table in client-1.goi:", gbPath);
    return {};
  }
  const rows = lib.parseTsvBuf(buf, "latin1");
  const hdr = rows[0].map((h) => h.trim());
  const logCols = LOGICAL.map((l) => hdr.indexOf(l));
  const out = {};
  for (const rawId of wantIds) {
    const row = rows[rawId - 1];
    if (!row) continue;
    const vec = logCols.map((ci) => {
      const aName = ci >= 0 ? row[ci] : "";
      const idx = actIndexOf(aName);
      return idx >= 0 ? idx : fallbackIdx;
    });
    out[String(RES_ID_OFFSET + rawId)] = vec;
  }
  return out;
};

const assocByXh = {
  m: {
    walk: loadAssoc("\\Settings\\npcres\\男主角未骑马关联表.txt", need.m.weapon, 5),
    ride: loadAssoc("\\Settings\\npcres\\男主角骑马关联表.txt", need.m.weapon, 65),
  },
  f: {
    walk: loadAssoc("\\Settings\\npcres\\女主角未骑马关联表.txt", need.f.weapon, 5),
    ride: loadAssoc("\\Settings\\npcres\\女主角骑马关联表.txt", need.f.weapon, 65),
  },
};
console.log(
  `Real assocByXh populated: m.walk=${Object.keys(assocByXh.m.walk).length} m.ride=${Object.keys(assocByXh.m.ride).length} f.walk=${Object.keys(assocByXh.f.walk).length} f.ride=${Object.keys(assocByXh.f.ride).length}`
);

// Fallback wAssoc (classic weapon id matching silhouette & animations)
const W_ASSOC_MELEE = { 0: 2, 1: 5, 2: 11, 3: 8, 4: 17, 5: 14, 6: 1 };
const wAssoc = {};
for (const [xhStr, wm] of weaponMeta.entries()) {
  wAssoc[xhStr] = wm.t === 1 ? 20 : (W_ASSOC_MELEE[wm.p] || 2);
}

// ---- 5. Build part row maps with STRICTLY ISOLATED Ride* vs Foot fill pass ----
const outSex = { m: { rows: {} }, f: { rows: {} } };
const haoQuang = { m: {}, f: {} };
const NPC_PATCHES = ["5-dau-nam.tsv", "9-vang-sang-vu-khi.tsv"];

for (const tblDef of TABLES) {
  const rawBuf = cli.readByGb(tblDef.gb);
  if (!rawBuf) continue;
  const rows = lib.parseTsvBuf(rawBuf, "latin1");
  if (tblDef.sex === "m" && tblDef.part === "head") {
    lib.applyTsvPatches(rows, /Í·²¿\.txt$/i, ["5-dau-nam.tsv"]);
  }
  const hdr = rows[0].map((h) => h.trim());
  const actCols = ALL_ACTS.map((a, i) => {
    const idx = hdr.indexOf(a);
    return idx >= 0 ? idx : CANON_ACT_COLS[i];
  });
  const ids = [...need[tblDef.sex][tblDef.group]].sort((a, b) => a - b);
  const dst = (outSex[tblDef.sex].rows[tblDef.part] = {});
  let populated = 0;

  for (const rawId of ids) {
    const row = rows[rawId - 1];
    if (!row) continue;
    const arr = new Array(ALL_ACTS.length).fill(0);
    let hasAny = false;
    for (let ai = 0; ai < ALL_ACTS.length; ai++) {
      const ci = actCols[ai];
      if (ci < 0 || !row[ci]) continue;
      const fi = ensureCharSpr(tblDef.sub, row[ci]);
      if (fi) { arr[ai] = fi; hasAny = true; }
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
  console.log(`  ${tblDef.sex}.${tblDef.part.padEnd(10)}: ${populated}/${ids.length} rows populated`);
}

// ---- 6. Fill weapon glow (haoQuang) for any weapon lacking native *_effect SPR ----
const TIER_COLOR = {
  "Diệu Dương": 0xff8833,
  "Anh Hào": 0xffd54f,
  "Thiên Mệnh": 0xc77dff,
  "Nghĩa Hiệp": 0x52ffb8,
  "Tuấn Kiệt": 0x5ce1ff,
  "Hùng Chủ": 0xff5577,
  "Chiến Thần": 0xff3b2f,
};
const colorOf = (name) => {
  for (const [t, c] of Object.entries(TIER_COLOR)) if (name.includes(t)) return c;
  return 0xffd54f;
};
for (const [xhStr, wm] of weaponMeta.entries()) {
  const color = colorOf(wm.n);
  for (const sx of ["m", "f"]) {
    const rw = outSex[sx].rows.rweapon || {};
    const lw = outSex[sx].rows.lweapon || {};
    const rfx = outSex[sx].rows.rweaponFx || {};
    const lfx = outSex[sx].rows.lweaponFx || {};
    if (!rw[xhStr] && !lw[xhStr]) continue;
    if (rfx[xhStr] || lfx[xhStr]) continue;
    let tpl = 0;
    if (wm.t === 1) tpl = wm.n.includes("Chiến Thần") ? 48 : wm.n.includes("Hùng Chủ") ? 47 : wm.n.includes("Thiên Mệnh") ? 46 : 45;
    else if (wm.p === 0) tpl = 58;
    else if (wm.p === 1) tpl = sx === "f" ? 55 : 53;
    else if (wm.p === 2) tpl = 49;
    else if (wm.p === 3) tpl = 51;
    else if (wm.p === 4) tpl = 61;
    else if (wm.p === 5) tpl = 62;
    else if (wm.p === 6) tpl = sx === "f" ? 46 : 45;
    if (tpl) haoQuang[sx][xhStr] = [tpl, color];
  }
}

const out = {
  format: "vl-jxchar-xoyo",
  version: 1,
  idOffset: RES_ID_OFFSET,
  prefix: "spr4/",
  note: "7 high-tier sets (Dieu Duong -> Chien Than) for 11 factions (f=0..10), reusing base/xoyo/spr3 SPRs",
  assocByXh,
  files,
  sex: outSex,
  wAssoc,
  thay: { m: {}, f: {} },
  haoQuang,
};

fs.writeFileSync(OUT_JSON, JSON.stringify(out), "utf8");
lib.closePaks(paks);

console.log("\n=== High-7 CharRes Complete ===");
console.log(`  Unique SPR entries registered: ${files.length}`);
console.log(`  Reused from base (jxchar_1..4): ${sprReusedBase}`);
console.log(`  Reused from spr3 (z_factions3): ${sprReusedSpr3}`);
console.log(`  Reused from spr4 (existing):    ${sprReusedSpr4}`);
console.log(`  NEW SPRs extracted to spr4/:    ${sprCopied} (${(bytesWritten / 1048576).toFixed(1)} MB raw)`);
console.log(`  Missing in paks:                ${sprMissing}`);
if (missingSample.length) console.log("  Sample missing:", missingSample);
console.log(`  Output JSON: ${OUT_JSON} (${(fs.statSync(OUT_JSON).size / 1048576).toFixed(2)} MB)`);
