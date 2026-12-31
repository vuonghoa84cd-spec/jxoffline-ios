// Idempotent v38 fixer:
//   Part 1: Fix 40 Hoa Sơn Nguyệt Khuyết icons (row-shift bug 5900..5919 -> 5954..5973)
//           + 231 classic 10-sect Nguyệt Khuyết icons (ace:pv:*). 0 MB .pak delta (all 80/80 in existing paks!).
//   Part 2: Fix 14-faction skill data in vocong.json & skills.json:
//           - MI 580 (1985 Trừ Gian Diệt Nịnh), MI 575 (1734 Trường Anh Huy Xích)
//           - MI 645 (2136/2140), MI 647 (2142) AoE range=1
//           - MI 536 (2818 + spr 1247988a5c cx=160,cy=160), MI 529 (2823), MI 538 (2833) AoE range=1
//           - MI 96 (302), MI 328 (1066), MI 356 (1094), MI 358 (1096), MI 370 (1108) loop=0
//           - Remove exact-duplicate non-_yan keys on 1980, 1982, 1970, 2122, 2123
// Run: node tools/jxrust-pipeline/fix-v38-all-icons-and-skills.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import * as lib from "./lib-jxrust.mjs";

const require = createRequire(import.meta.url);
const ROOT = "D:/PROJECT/JXOFFLINE";
const ICON_ROOT = path.join(ROOT, "assets/web/icon");
const ACE_PATH = path.join(ROOT, "assets/data/ace-items.json");
const VC_PATH = path.join(ROOT, "assets/web/vocong/vocong.json");
const SK_PATH = path.join(ROOT, "assets/web/skill/skills.json");

const ace = JSON.parse(fs.readFileSync(ACE_PATH, "utf8"));
const vc = JSON.parse(fs.readFileSync(VC_PATH, "utf8"));
const skData = JSON.parse(fs.readFileSync(SK_PATH, "utf8"));

// =====================================================================
// PART 1: FIX 271 REMAINING EQUIPMENT ICONS (0 MB .pak)
// =====================================================================
process.env.VL_PAK_DIR = path.join(ROOT, "ios-paks");
const PAK = require(path.join(ROOT, "may-chu/pak.js"));
PAK.reload();

const srv = lib.openGoi(path.join(lib.JXRUST_ROOT, "goi/server-1.goi"));
const patches = [
  "0-dong-chi-so-moi.tsv",
  "1-bach-kim-cong-10.tsv",
  "2-tieu-dao-chi-so-an.tsv",
  "3-hinh-mac.tsv",
  "4-ten-va-mo-ta.tsv",
  "9-cap-yeu-cau.tsv",
  "9-ngu-hanh-mon.tsv",
  "9-so-thuoc-tinh.tsv",
];
const geRows = lib.parseTsvBuf(srv.read("\\settings\\item\\goldequip.txt"), "latin1");
lib.applyTsvPatches(geRows, /goldequip\.txt$/i, patches);
const peRows = lib.parseTsvBuf(srv.read("\\settings\\item\\platinaequip.txt"), "latin1");
lib.applyTsvPatches(peRows, /platinaequip\.txt$/i, patches);
const geUtf = lib.parseTsvBuf(Buffer.from(lib.tcvn3Str(srv.read("\\settings\\item\\goldequip.txt")), "utf8"), "utf8");
const peUtf = lib.parseTsvBuf(Buffer.from(lib.tcvn3Str(srv.read("\\settings\\item\\platinaequip.txt")), "utf8"), "utf8");

const fold = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();

const byFold = new Map();
for (let i = 1; i < geRows.length; i++) {
  const n = geUtf[i]?.[0] || "";
  const img = (geRows[i]?.[4] || "").trim();
  if (n && img) byFold.set(fold(n), img);
}
for (let i = 1; i < peRows.length; i++) {
  const n = peUtf[i]?.[0] || "";
  const img = (peRows[i]?.[4] || "").trim();
  if (n && img && !byFold.has(fold(n))) byFold.set(fold(n), img);
}

const normIcon = (raw) =>
  String(raw || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^spr\//i, "")
    .replace(/\.spr$/i, ".png");

let hsFixed = 0, pvFixed = 0;
const usedIcons = new Set();
const notInPak = new Set();
const missMatch = [];

for (const [k, it] of Object.entries(ace.items || {})) {
  if (!it) continue;
  if (/^ace:[gp]e:hs:59\d\d$/.test(k)) {
    const cleanN = fold(it.n).replace(/^\[huyen kim\]\s*/, "");
    const raw = byFold.get(cleanN);
    if (!raw) { missMatch.push({ k, n: it.n }); continue; }
    const rel = normIcon(raw);
    if (!fs.existsSync(path.join(ICON_ROOT, rel))) { missMatch.push({ k, n: it.n, missingDisk: rel }); continue; }
    if (!PAK.has("assets/web/icon/" + rel)) notInPak.add(rel);
    if ((it.ic || "").toLowerCase() !== rel.toLowerCase()) {
      it.ic = rel;
      hsFixed++;
    }
    usedIcons.add(rel);
  } else if (k.startsWith("ace:pv:")) {
    const raw = byFold.get(fold(it.n));
    if (!raw) continue;
    const rel = normIcon(raw);
    if ((it.ic || "").toLowerCase() === rel.toLowerCase()) continue;
    if (!fs.existsSync(path.join(ICON_ROOT, rel))) { missMatch.push({ k, n: it.n, missingDisk: rel }); continue; }
    if (!PAK.has("assets/web/icon/" + rel)) { notInPak.add(rel); continue; }
    it.ic = rel;
    pvFixed++;
    usedIcons.add(rel);
  }
}

// Post-fix audit: missing files on disk & slot anomalies on Hoa Sơn
let missingDiskAll = 0;
for (const [, it] of Object.entries(ace.items || {})) {
  if (it?.ic && !fs.existsSync(path.join(ICON_ROOT, it.ic))) missingDiskAll++;
}
let hsSlotBad = 0;
for (const [k, it] of Object.entries(ace.items || {})) {
  if (!/^ace:[gp]e:hs:/.test(k)) continue;
  const b = path.basename(it.ic || "").toLowerCase();
  const bad =
    (it.t === 7 && !/cap|hat|helm|guan|mao|crown|hair/i.test(b)) ||
    (it.t === 2 && !/cloth|armor|robe|yi|jia|pao/i.test(b)) ||
    (it.t === 0 && !/sword|blade|weapon|jian|dao/i.test(b)) ||
    (it.t === 5 && !/shoe|boot/i.test(b)) ||
    (it.t === 6 && !/sash|belt|waist/i.test(b)) ||
    (it.t === 8 && !/bangle|wrist|glove/i.test(b)) ||
    (it.t === 3 && !/ring/i.test(b)) ||
    (it.t === 4 && !/neck|lian/i.test(b)) ||
    (it.t === 9 && !/waist|jade|pendant|pei|zhui|nang/i.test(b));
  if (bad) { hsSlotBad++; console.log("  HS_SLOT_BAD:", k, it.t, it.n, it.ic); }
}

fs.writeFileSync(ACE_PATH, JSON.stringify(ace), "utf8");
console.log("=== PART 1: ICONS ===");
console.log({ hsFixed, pvFixed, uniqueIcons: usedIcons.size, notInPak: notInPak.size, missMatch: missMatch.length, missingDiskAll, hsSlotBad });
if (notInPak.size) console.log("  NOT_IN_PAK:", [...notInPak]);
if (missMatch.length) console.log("  MISS_MATCH:", missMatch.slice(0, 10));

// =====================================================================
// PART 2: FIX 14-FACTION SKILL DATA (vocong.json + skills.json)
// =====================================================================
let vcChanges = 0, skChanges = 0;

// 2a. Vũ Hồn Đao (f=11)
if (vc.mi[580]) {
  vc.mi[580].loop = 0;
  if (vc.mi[580].a?.[1]) vc.mi[580].a[1].interval = 1;
  vcChanges++;
}
if (vc.mi[575]) {
  vc.mi[575].loop = 0;
  vc.mi[575].life = 20;
  vcChanges++;
}

// 2b. Tiêu Dao Cầm (f=12) — restore PC 2x2 AoE
for (const mid of [645, 647]) {
  if (vc.mi[mid]) { vc.mi[mid].range = 1; vcChanges++; }
}

// 2c. Dương Môn Cung & Thương (f=13) — restore AoE + center 1247988a5c
for (const mid of [536, 529, 538]) {
  if (vc.mi[mid]) { vc.mi[mid].range = 1; vcChanges++; }
}
if (vc.spr["1247988a5c"]) {
  vc.spr["1247988a5c"].cx = 160;
  vc.spr["1247988a5c"].cy = 160;
  vcChanges++;
}

// 2d. 10 Phái Cũ (f=0..9) — truncated stationary loop animations -> loop=0
for (const mid of [96, 328, 356, 358, 370]) {
  if (vc.mi[mid]) { vc.mi[mid].loop = 0; vcChanges++; }
}

// 2e. Remove exact-duplicate non-_yan keys on 1980, 1982, 1970, 2122, 2123
const sk = skData.skills;
const DUPE_CLEAN = [
  [1980, "attackspeed_v", "attackspeed_yan_v"],
  [1982, "fasthitrecover_v", "fasthitrecover_yan_v"],
  [1970, "attackspeed_v", "attackspeed_yan_v"],
  [1970, "castspeed_v", "castspeed_yan_v"],
  [2122, "lifemax_v", "lifemax_yan_v"],
  [2123, "lifemax_p", "lifemax_yan_p"],
];
for (const [id, baseK, yanK] of DUPE_CLEAN) {
  const s = sk[id];
  if (s?.lv?.[baseK] && s?.lv?.[yanK] && JSON.stringify(s.lv[baseK]) === JSON.stringify(s.lv[yanK])) {
    delete s.lv[baseK];
    if (Array.isArray(s.lvKeys)) s.lvKeys = s.lvKeys.filter((k) => k !== baseK);
    skChanges++;
    console.log(`  Removed exact dupe ${id}.lv.${baseK} (kept ${yanK})`);
  }
}

fs.writeFileSync(VC_PATH, JSON.stringify(vc), "utf8");
fs.writeFileSync(SK_PATH, JSON.stringify(skData), "utf8");
console.log("=== PART 2: SKILLS ===", { vcChanges, skChanges });
