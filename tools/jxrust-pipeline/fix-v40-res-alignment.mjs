// Fix v40 (0 MB .pak delta — JSON only):
//   1. jxchar-3factions.json: Fill mismatched/missing male head action slots for
//      Duong Mon (15258..15263, ma_hd_120..125) and Vu Hon (15284..15287, ma_hd_154/179)
//      using complete 85/85 ma_hd_209 (id 15264) for exact matching action suffixes.
//   2. jxchar-3factions.json, jxchar-high7.json, jxchar-xoyo.json: Purge placeholder-only
//      hair rows where ALL non-zero files match /_hr_(141|144|120)_/i while body is NOT
//      that sprite family.
//   3. jxchar-xoyo.json: Fix man/ma_rw_032_hr01 scale/anchor (320x320 SPR -> [160, 202, 0.75]).
// Idempotent: safe to re-run.
import fs from "node:fs";
import path from "node:path";

const JXBASE = "D:/PROJECT/JXOFFLINE/assets/web/jxchar";
const BASE_PATH = path.join(JXBASE, "jxchar.json");
const XOYO_PATH = path.join(JXBASE, "jxchar-xoyo.json");
const J3_PATH = path.join(JXBASE, "jxchar-3factions.json");
const J4_PATH = path.join(JXBASE, "jxchar-high7.json");

const base = JSON.parse(fs.readFileSync(BASE_PATH, "utf8"));
const xoyo = JSON.parse(fs.readFileSync(XOYO_PATH, "utf8"));
const j3 = JSON.parse(fs.readFileSync(J3_PATH, "utf8"));
const j4 = JSON.parse(fs.readFileSync(J4_PATH, "utf8"));

const sufOf = (files, fi) => {
  if (!fi) return "";
  const entry = files[fi - 1];
  const p = Array.isArray(entry) ? entry[0] : "";
  const b = p.split("/").pop();
  const m = b.match(/^(?:ma|fm)_[a-z]+_\d+_(.+)$/i);
  return m ? m[1].toLowerCase() : "";
};

const nameOf = (files, fi) => {
  if (!fi) return "";
  const entry = files[fi - 1];
  return Array.isArray(entry) ? String(entry[0] || "").split("/").pop() : "";
};

// 1. Fix incomplete male heads in jxchar-3factions.json using refHead 15264 (ma_hd_209, 85/85)
const refHead = j3.sex.m.rows.head["15264"];
if (!refHead) throw new Error("Missing reference head 15264 (ma_hd_209) in jxchar-3factions.json");
const FIX_HEAD_IDS = ["15258", "15259", "15260", "15261", "15262", "15263", "15284", "15285", "15286", "15287"];
let headSlotsFixed = 0;
let headSlotsKept = 0;
for (const id of FIX_HEAD_IDS) {
  const hd = j3.sex.m.rows.head[id];
  const bd = j3.sex.m.rows.body[id];
  if (!hd || !bd) {
    console.warn(`WARN: missing head/body for m.${id} in j3`);
    continue;
  }
  let replaced = 0;
  let kept = 0;
  for (let ai = 0; ai < bd.length; ai++) {
    const bSuf = sufOf(j3.files, bd[ai]);
    if (!bSuf) continue;
    const hSuf = sufOf(j3.files, hd[ai]);
    if (hd[ai] && hSuf === bSuf) {
      kept++;
      headSlotsKept++;
      continue;
    }
    const rFi = refHead[ai];
    const rSuf = sufOf(j3.files, rFi);
    if (rFi && rSuf === bSuf) {
      hd[ai] = rFi;
      replaced++;
      headSlotsFixed++;
    }
  }
  console.log(`[j3 m.head.${id}] kept=${kept} native, replaced=${replaced} mismatched/missing slots`);
}
console.log(`[j3 heads total] kept=${headSlotsKept}, replaced=${headSlotsFixed}`);

// 2. Purge placeholder-only hair rows across j3, j4, xoyo
const freeSt1Ai = base.acts.indexOf("FreeStand1");
const freeSt2Ai = base.acts.indexOf("FreeStand2");
if (freeSt1Ai < 0 || freeSt2Ai < 0) throw new Error("Missing FreeStand1/FreeStand2 in base.acts");

function purgePlaceholderHair(label, obj) {
  const deleted = [];
  for (const sx of ["m", "f"]) {
    const R = obj.sex?.[sx]?.rows;
    if (!R?.hair) continue;
    for (const [id, hrArr] of Object.entries(R.hair)) {
      if (!Array.isArray(hrArr)) continue;
      const nonZero = hrArr.filter(Boolean).map((fi) => nameOf(obj.files, fi)).filter(Boolean);
      if (!nonZero.length) continue;
      const allPh = nonZero.every((fn) => /_hr_(141|144|120)_/i.test(fn));
      if (!allPh) continue;
      const bdArr = R.body?.[id];
      const bd1 = bdArr ? nameOf(obj.files, bdArr[freeSt1Ai]) : "";
      const bd2 = bdArr ? nameOf(obj.files, bdArr[freeSt2Ai]) : "";
      const bodyIsPhFam = /_bd_(141|144|120)_/i.test(bd1) || /_bd_(141|144|120)_/i.test(bd2);
      if (!bodyIsPhFam) {
        delete R.hair[id];
        deleted.push(`${sx}.${id}`);
      }
    }
  }
  console.log(`[${label} hair purge] deleted ${deleted.length} rows:`, deleted.join(", "));
  return deleted;
}

purgePlaceholderHair("j3", j3);
purgePlaceholderHair("j4", j4);
purgePlaceholderHair("xoyo", xoyo);

// 3. Fix man/ma_rw_032_hr01 scale/anchor in jxchar-xoyo.json (320x320 SPR -> [160, 202, 0.75])
let rw032Fixed = 0;
for (let i = 0; i < xoyo.files.length; i++) {
  const f = xoyo.files[i];
  if (Array.isArray(f) && f[0] === "man/ma_rw_032_hr01") {
    if (f.length !== 7 || f[4] !== 160 || f[5] !== 202 || f[6] !== 0.75) {
      xoyo.files[i] = ["man/ma_rw_032_hr01", 80, 8, 10, 160, 202, 0.75];
      rw032Fixed++;
    }
  }
}
console.log(`[xoyo ma_rw_032_hr01] fixed=${rw032Fixed}`);

fs.writeFileSync(J3_PATH, JSON.stringify(j3), "utf8");
fs.writeFileSync(J4_PATH, JSON.stringify(j4), "utf8");
fs.writeFileSync(XOYO_PATH, JSON.stringify(xoyo), "utf8");
console.log("SAVED jxchar-3factions.json, jxchar-high7.json, jxchar-xoyo.json");
