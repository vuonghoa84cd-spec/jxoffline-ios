// Idempotent v37 fixer:
//   1. Fixes 104 3-faction Nghĩa Hiệp equipment icons (21 unique icons: 8 existing on disk + 13 extracted from read-only JXRUST paks)
//   2. Fixes Vũ Hồn Thuẫn skill data in assets/web/vocong/vocong.json & assets/web/skill/skills.json
//   3. Audits ALL items in ace-items.json for missing/broken icon paths
// Run: node tools/jxrust-pipeline/fix-v37-icons-and-vuhon.mjs
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import * as lib from "./lib-jxrust.mjs";

const ROOT = "D:/PROJECT/JXOFFLINE";
const ACE_PATH = path.join(ROOT, "assets/data/ace-items.json");
const VC_PATH = path.join(ROOT, "assets/web/vocong/vocong.json");
const SK_PATH = path.join(ROOT, "assets/web/skill/skills.json");
const ICON_ROOT = path.join(ROOT, "assets/web/icon");

const ace = JSON.parse(fs.readFileSync(ACE_PATH, "utf8"));
const vc = JSON.parse(fs.readFileSync(VC_PATH, "utf8"));
const skData = JSON.parse(fs.readFileSync(SK_PATH, "utf8"));

// =====================================================================
// PART 1: FIX 3-FACTION / H7 / HS EQUIPMENT ICONS
// =====================================================================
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

const paks = lib.loadJxrustPaks({ includeAceFallback: true });

// Index all existing PNG files under assets/web/icon/item/equip by lowercase basename
const existingByBase = new Map();
function walkPng(dir) {
  if (!fs.existsSync(dir)) return;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walkPng(p);
    else if (ent.name.toLowerCase().endsWith(".png")) {
      const rel = path.relative(ICON_ROOT, p).replace(/\\/g, "/");
      existingByBase.set(ent.name.toLowerCase(), rel);
    }
  }
}
walkPng(path.join(ICON_ROOT, "item/equip"));

let iconsFixed = 0;
let reusedSibling = 0;
let extractedCount = 0;
let failedIcons = [];
const newlyExtracted = [];
const extractedSet = new Set();

for (const [k, it] of Object.entries(ace.items || {})) {
  const m = /^ace:(ge|pe):(ym|xy|wh|h7|hs):(\d+)$/.exec(k);
  if (!m) continue;
  const tbl = m[1] === "pe" ? peRows : geRows;
  const row = tbl[Number(m[3])];
  if (!row) continue;
  const rawSpr = String(row[4] || "").trim();
  if (!rawSpr) continue;
  const norm = rawSpr.replace(/\\/g, "/").replace(/^\/+/, "").replace(/^spr\//i, "");
  const wantPng = norm.replace(/\.spr$/i, ".png");
  if ((it.ic || "").toLowerCase() === wantPng.toLowerCase()) {
    const fp = path.join(ICON_ROOT, it.ic);
    if (fs.existsSync(fp)) continue;
  }
  const wantFp = path.join(ICON_ROOT, wantPng);
  if (fs.existsSync(wantFp)) {
    it.ic = wantPng;
    iconsFixed++;
    continue;
  }
  const baseName = path.basename(wantPng).toLowerCase();
  const siblingRel = existingByBase.get(baseName);
  if (siblingRel) {
    it.ic = siblingRel;
    iconsFixed++;
    reusedSibling++;
    continue;
  }
  // Extract from JXRUST paks trying original, lowercase, and weapon<->closeweapon swap
  const tryPaths = [rawSpr, rawSpr.toLowerCase()];
  if (/\\weapon\\/i.test(rawSpr)) {
    tryPaths.push(rawSpr.replace(/\\weapon\\/i, "\\closeweapon\\"));
    tryPaths.push(rawSpr.replace(/\\weapon\\/i, "\\closeweapon\\").toLowerCase());
  }
  if (/\\closeweapon\\/i.test(rawSpr)) {
    tryPaths.push(rawSpr.replace(/\\closeweapon\\/i, "\\weapon\\"));
    tryPaths.push(rawSpr.replace(/\\closeweapon\\/i, "\\weapon\\").toLowerCase());
  }
  let buf = null;
  let foundPath = null;
  for (const tp of tryPaths) {
    buf = lib.readSprCascade(paks, Buffer.from(tp, "latin1"));
    if (buf) { foundPath = tp; break; }
  }
  if (!buf) {
    failedIcons.push({ k, n: it.n, wantPng, rawSpr });
    continue;
  }
  const png = lib.sprFrame0ToPng(buf);
  if (!png) {
    failedIcons.push({ k, n: it.n, wantPng, rawSpr, err: "sprFrame0ToPng failed" });
    continue;
  }
  fs.mkdirSync(path.dirname(wantFp), { recursive: true });
  fs.writeFileSync(wantFp, png);
  existingByBase.set(baseName, wantPng);
  it.ic = wantPng;
  iconsFixed++;
  extractedCount++;
  if (!extractedSet.has(wantPng)) {
    extractedSet.add(wantPng);
    newlyExtracted.push({ rel: wantPng, bytes: png.length, from: foundPath, sample: it.n });
  }
}

// Re-audit ALL ace:(ge|pe):(ym|xy|wh|h7|hs) items after fix
let postMismatch = 0;
let postMissingFile = 0;
for (const [k, it] of Object.entries(ace.items || {})) {
  const m = /^ace:(ge|pe):(ym|xy|wh|h7|hs):(\d+)$/.exec(k);
  if (!m) continue;
  const tbl = m[1] === "pe" ? peRows : geRows;
  const row = tbl[Number(m[3])];
  if (!row) continue;
  const rawSpr = String(row[4] || "").trim();
  if (!rawSpr) continue;
  const wantPng = rawSpr.replace(/\\/g, "/").replace(/^\/+/, "").replace(/^spr\//i, "").replace(/\.spr$/i, ".png");
  const baseWant = path.basename(wantPng).toLowerCase();
  const baseGot = path.basename(it.ic || "").toLowerCase();
  if (baseWant !== baseGot) postMismatch++;
  if (!it.ic || !fs.existsSync(path.join(ICON_ROOT, it.ic))) postMissingFile++;
}

// Audit ALL other items in ace-items.json for missing icon files on disk
let otherMissing = [];
for (const [k, it] of Object.entries(ace.items || {})) {
  if (!it || !it.ic) continue;
  if (!fs.existsSync(path.join(ICON_ROOT, it.ic))) {
    otherMissing.push({ k, n: it.n, ic: it.ic });
  }
}

fs.writeFileSync(ACE_PATH, JSON.stringify(ace), "utf8");
lib.closePaks(paks);

console.log("=== PART 1: ICON FIX SUMMARY ===");
console.log(`  Fixed items:       ${iconsFixed}`);
console.log(`  Reused sibling:    ${reusedSibling}`);
console.log(`  Extracted new PNG: ${extractedCount} (${newlyExtracted.length} unique)`);
console.log(`  Failed icons:      ${failedIcons.length}`);
console.log(`  Post mismatch:     ${postMismatch}`);
console.log(`  Post missing file: ${postMissingFile}`);
console.log(`  Other ace items missing file on disk: ${otherMissing.length}`);
if (failedIcons.length) console.log("  FAILED:", failedIcons);
if (otherMissing.length) console.log("  OTHER MISSING (first 15):", otherMissing.slice(0, 15));
console.log("  NEWLY EXTRACTED PNGs:");
let totalBytes = 0;
for (const x of newlyExtracted) {
  totalBytes += x.bytes;
  console.log(`    assets/web/icon/${x.rel} (${x.bytes} B) <- ${x.from} [${x.sample}]`);
}
console.log(`  Total new PNG bytes: ${totalBytes} (${(totalBytes / 1024).toFixed(1)} KB)`);

// Also write exact list for easy bash/workflow copy verification
fs.writeFileSync(
  "C:/Users/empty/.gemini/antigravity/brain/b4c24aaa-7f1c-4775-8265-e233d53e9578/scratch/v37_new_icons.json",
  JSON.stringify(newlyExtracted, null, 2),
  "utf8"
);

// =====================================================================
// PART 2: FIX VŨ HỒN THUẪN SKILLS (vocong.json + skills.json)
// =====================================================================
let vcChanges = 0, skChanges = 0;
const sk = skData.skills;

// 2a. SK 1967 (Trấn Biên Thùy, 9x Thuẫn, MI 540)
if (sk[1967]?.lv) {
  if (sk[1967].lv.skill_attackradius) {
    sk[1967].lv.skill_attackradius = sk[1967].lv.skill_attackradius.map(() => [260, 0, 0]);
    skChanges++;
  }
  if (sk[1967].lv.missle_lifetime_v) {
    sk[1967].lv.missle_lifetime_v = sk[1967].lv.missle_lifetime_v.map(() => [12, 0, 0]);
    skChanges++;
  }
  if (sk[1967].radius !== 260) { sk[1967].radius = 260; skChanges++; }
}
if (vc.mi[540]) {
  vc.mi[540].range = 1;
  vc.mi[540].colR = 3;
  vc.mi[540].colVanish = 0;
  vc.mi[540].loop = 0;
  vc.mi[540].life = Math.max(vc.mi[540].life || 0, 12);
  if (vc.mi[540].a?.[1]) vc.mi[540].a[1].interval = 1;
  vcChanges++;
}

// 2b. SK 1963 (Triều Thiên Khuyết, 4x Thuẫn, MI 523)
if (sk[1963]?.lv) {
  if (sk[1963].lv.missle_lifetime_v) {
    sk[1963].lv.missle_lifetime_v = sk[1963].lv.missle_lifetime_v.map(() => [10, 0, 0]);
    skChanges++;
  }
  if (sk[1963].lv.skill_attackradius) {
    sk[1963].lv.skill_attackradius = sk[1963].lv.skill_attackradius.map(() => [180, 0, 0]);
    skChanges++;
  }
  if (sk[1963].radius !== 180) { sk[1963].radius = 180; skChanges++; }
}
if (vc.mi[523]) {
  vc.mi[523].range = 1;
  if (vc.mi[523].a?.[1]) vc.mi[523].a[1].interval = 1;
  vcChanges++;
}

// 2c. SK 1733 (Đoạt Cờ, 1x Thuẫn, MI 543)
if (vc.mi[543]) {
  vc.mi[543].life = 20;
  vc.mi[543].loop = 0;
  vcChanges++;
}

// 2d. SK 1969 (Huy Sư Diệt Lỗ, 15x Thuẫn, MI 541) & 1970 (Kinh Đào Phách Ngạn, MI 542)
if (vc.mi[541]) {
  vc.mi[541].range = 1;
  vc.mi[541].colR = 2;
  vc.mi[541].life = 12;
  vcChanges++;
}
if (vc.mi[542]) {
  vc.mi[542].range = 1;
  vcChanges++;
}
if (vc.spr["67b5fc4cf5"]) {
  vc.spr["67b5fc4cf5"].cx = 69;
  vc.spr["67b5fc4cf5"].cy = 60;
  vcChanges++;
}

// 2e. SK 1971 (Trí Dũng Siêu Luân): remove duplicate lifemax_p (keep lifemax_yan_p + allres_p + autoreplyskill)
if (sk[1971]?.lv?.lifemax_p && sk[1971]?.lv?.lifemax_yan_p) {
  delete sk[1971].lv.lifemax_p;
  if (Array.isArray(sk[1971].lvKeys)) {
    sk[1971].lvKeys = sk[1971].lvKeys.filter((k) => k !== "lifemax_p");
  }
  skChanges++;
}

fs.writeFileSync(VC_PATH, JSON.stringify(vc), "utf8");
fs.writeFileSync(SK_PATH, JSON.stringify(skData), "utf8");

console.log("\n=== PART 2: VŨ HỒN THUẪN DATA PATCHES ===");
console.log(`  vcChanges=${vcChanges}, skChanges=${skChanges}`);
console.log("  SK 1967 radius:", sk[1967].radius, "L1:", sk[1967].lv.skill_attackradius[0], "life L1:", sk[1967].lv.missle_lifetime_v[0]);
console.log("  MI 540:", { range: vc.mi[540].range, colR: vc.mi[540].colR, colVanish: vc.mi[540].colVanish, loop: vc.mi[540].loop, life: vc.mi[540].life, a1int: vc.mi[540].a[1].interval });
console.log("  SK 1963 radius:", sk[1963].radius, "L1:", sk[1963].lv.skill_attackradius[0], "life L1:", sk[1963].lv.missle_lifetime_v[0]);
console.log("  MI 523:", { range: vc.mi[523].range, a1int: vc.mi[523].a[1].interval });
console.log("  MI 543:", { life: vc.mi[543].life, loop: vc.mi[543].loop });
console.log("  MI 541:", { range: vc.mi[541].range, colR: vc.mi[541].colR, life: vc.mi[541].life });
console.log("  MI 542:", { range: vc.mi[542].range }, "spr 67b5fc4cf5:", { cx: vc.spr["67b5fc4cf5"].cx, cy: vc.spr["67b5fc4cf5"].cy });
console.log("  SK 1971 lvKeys:", sk[1971].lvKeys);
