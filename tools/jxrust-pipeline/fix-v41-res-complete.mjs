// Idempotent v41 res cleanup:
// 1. Replace ALL remaining broken male head slots (ma_hd_120..125 on 15258..15263,
//    ma_hd_154/179 on 15284..15287 & 5221) across ALL 85 actions with matching ma_hd_209_*
// 2. Strip polluted @npcres/xoyo/man/ma_hd_120_* and ma_hr_120_* Bow-action placeholders (75..84)
//    from all non-120 sets (15265..15283 in jxchar-3factions.json, 25xxx in jxchar-high7.json)
// 3. Verify m.15258 Bow (75..84) alignment (ma_bd_120_rn08 240x240 vs ma_hd_209_rn08 320x320@0.75)
// Run: node tools/jxrust-pipeline/fix-v41-res-complete.mjs
import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/PROJECT/JXOFFLINE/assets/web/jxchar";
const BASE_PATH = path.join(ROOT, "jxchar.json");
const XOYO_PATH = path.join(ROOT, "jxchar-xoyo.json");
const F3_PATH = path.join(ROOT, "jxchar-3factions.json");
const H7_PATH = path.join(ROOT, "jxchar-high7.json");

const base = JSON.parse(fs.readFileSync(BASE_PATH, "utf8"));
const xoyo = JSON.parse(fs.readFileSync(XOYO_PATH, "utf8"));
const f3 = JSON.parse(fs.readFileSync(F3_PATH, "utf8"));
const h7 = JSON.parse(fs.readFileSync(H7_PATH, "utf8"));

const acts = [...base.acts, ...(f3.extraActs || [])];
console.log(`Total acts: ${acts.length} (base=${base.acts.length}, extra=${(f3.extraActs || []).length})`);

// Build index of ma_hd_209_* entries in f3.files (using row 15264 as canonical source)
const hd209ByAct = new Array(acts.length).fill(0);
const row15264 = f3.sex.m.rows.head["15264"];
for (let ai = 0; ai < acts.length; ai++) {
  if (row15264 && row15264[ai]) hd209ByAct[ai] = row15264[ai];
}
console.log(`Canonical ma_hd_209 actions available in f3: ${hd209ByAct.filter(Boolean).length}/${acts.length}`);

// Helper: find or append a file tuple in a patch JSON
function ensureFile(px, tuple) {
  const key = JSON.stringify(tuple);
  for (let i = 0; i < px.files.length; i++) {
    if (JSON.stringify(px.files[i]) === key) return i + 1;
  }
  px.files.push(tuple);
  return px.files.length;
}

// 1. Replace remaining ma_hd_120..125 (15258..15263) and ma_hd_154/179 (15284..15287) in f3
let f3HeadReplaced = 0;
const targetBadIds = ["15258", "15259", "15260", "15261", "15262", "15263", "15284", "15285", "15286", "15287"];
for (const id of targetBadIds) {
  const arr = f3.sex.m.rows.head[id];
  if (!arr) continue;
  for (let ai = 0; ai < arr.length; ai++) {
    const fi = arr[ai];
    if (!fi) continue;
    const fn = f3.files[fi - 1]?.[0] || "";
    if (/_hd_(120|121|122|123|124|125|154|179)_/i.test(fn)) {
      const rep = hd209ByAct[ai];
      if (rep) {
        arr[ai] = rep;
        f3HeadReplaced++;
      } else {
        console.log(`  WARN: no ma_hd_209 for act ${ai} (${acts[ai]}), keeping ${fn} on m.${id}`);
      }
    }
  }
}

// 2. Replace remaining ma_hd_154/179 on xoyo m.head[5221] (GuqinWStand1, GuqinWRun)
let xoyoHeadReplaced = 0;
const x5221 = xoyo.sex?.m?.rows?.head?.["5221"];
if (x5221) {
  for (let ai = 0; ai < x5221.length; ai++) {
    const fi = x5221[ai];
    if (!fi) continue;
    const fn = xoyo.files[fi - 1]?.[0] || "";
    if (/_hd_(154|179)_/i.test(fn)) {
      const repF3Fi = hd209ByAct[ai];
      if (repF3Fi) {
        // Check if xoyo already has this sprite with prefix '^spr3/' or in xoyo files; otherwise use '^spr3/' + fn
        const srcTuple = f3.files[repF3Fi - 1];
        const xoyoFn = srcTuple[0].startsWith("@") || srcTuple[0].startsWith("^") ? srcTuple[0] : `^${f3.prefix || "spr3/"}${srcTuple[0]}`;
        const newTuple = [xoyoFn, ...srcTuple.slice(1)];
        x5221[ai] = ensureFile(xoyo, newTuple);
        xoyoHeadReplaced++;
      }
    }
  }
}

// 3. Strip polluted @npcres/xoyo/man/ma_hd_120_* & ma_hr_120_* placeholders from ALL non-120 rows in f3 & h7
function stripPolluted120(px, label) {
  let strippedHd = 0, strippedHr = 0;
  for (const s of ["m", "f"]) {
    const rows = px.sex?.[s]?.rows;
    if (!rows) continue;
    for (const part of ["head", "hair"]) {
      const pRows = rows[part];
      if (!pRows) continue;
      for (const [id, arr] of Object.entries(pRows)) {
        // Keep hair on 15258 (its body IS ma_bd_120_*). All other rows must NOT carry ma_hd_120 / ma_hr_120 placeholders.
        if (s === "m" && id === "15258" && part === "hair") continue;
        // Check if this row's own body FreeStand1/FreeStand2 is _bd_120_
        const bdArr = rows.body?.[id];
        const bdF1 = bdArr?.[2] ? px.files[bdArr[2] - 1]?.[0] || "" : "";
        const bdF2 = bdArr?.[3] ? px.files[bdArr[3] - 1]?.[0] || "" : "";
        const isTrue120 = /_bd_120_/i.test(bdF1) || /_bd_120_/i.test(bdF2);
        if (isTrue120) continue;
        for (let ai = 0; ai < arr.length; ai++) {
          const fi = arr[ai];
          if (!fi) continue;
          const fn = px.files[fi - 1]?.[0] || "";
          if (part === "head" && /_hd_120_/i.test(fn)) {
            arr[ai] = 0;
            strippedHd++;
          } else if (part === "hair" && /_hr_120_/i.test(fn)) {
            arr[ai] = 0;
            strippedHr++;
          }
        }
      }
    }
  }
  console.log(`[${label}] stripped polluted 120 placeholders: head=${strippedHd}, hair=${strippedHr}`);
  return strippedHd + strippedHr;
}

const sF3 = stripPolluted120(f3, "jxchar-3factions");
const sH7 = stripPolluted120(h7, "jxchar-high7");

// 4. Also check if any row in f3/h7/xoyo has hair=0 on Bow/Guqin/SwordShield/DoubleW while having RangeWRun hair (already handled by jx-char.js same-pose fallback, log stats)
console.log(`Replaced head slots: f3=${f3HeadReplaced}, xoyo=${xoyoHeadReplaced}`);

// 5. Inspect m.15258 Bow (75..84) tuples
const b15258 = f3.sex.m.rows.body["15258"];
const hd15258 = f3.sex.m.rows.head["15258"];
const hr15258 = f3.sex.m.rows.hair["15258"];
console.log("m.15258 Bow(78) after fix:");
console.log("  body:", JSON.stringify(f3.files[b15258[78] - 1]));
console.log("  head:", JSON.stringify(f3.files[hd15258[78] - 1]));
console.log("  hair:", JSON.stringify(f3.files[hr15258[78] - 1]));

if (f3HeadReplaced > 0 || sF3 > 0) {
  fs.writeFileSync(F3_PATH, JSON.stringify(f3));
  console.log("Saved", F3_PATH);
}
if (xoyoHeadReplaced > 0) {
  fs.writeFileSync(XOYO_PATH, JSON.stringify(xoyo));
  console.log("Saved", XOYO_PATH);
}
if (sH7 > 0) {
  fs.writeFileSync(H7_PATH, JSON.stringify(h7));
  console.log("Saved", H7_PATH);
}
