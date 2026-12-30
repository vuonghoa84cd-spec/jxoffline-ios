// Idempotent fixer for old 10 sects' weapon types, weapon res IDs, Đường Môn wAssoc,
// and empty 150x sub-missile VFX sprites.
// Updates:
//   - assets/data/ace-items.json (16 Nguyệt Khuyết weapons p, swapped names 2960/2961)
//   - assets/data/hinh-xoyo-hk.json (Tử Mãng / Kim Ô Côn Lôn sword xh 5036 -> 5038)
//   - assets/web/jxchar/jxchar-xoyo.json (Bạch Hổ / Đằng Long Đường Môn wAssoc 1 -> 20)
//   - assets/web/vocong/vocong.json (empty 150x sub-missiles 362, 370, 376)
// Run: node tools/jxrust-pipeline/fix-14sects-weapons-and-vfx.mjs
import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/PROJECT/JXOFFLINE";
const ACE_PATH = path.join(ROOT, "assets/data/ace-items.json");
const HINH_PATH = path.join(ROOT, "assets/data/hinh-xoyo-hk.json");
const XOYO_PATH = path.join(ROOT, "assets/web/jxchar/jxchar-xoyo.json");
const VC_PATH = path.join(ROOT, "assets/web/vocong/vocong.json");

const ace = JSON.parse(fs.readFileSync(ACE_PATH, "utf8"));
const hinh = JSON.parse(fs.readFileSync(HINH_PATH, "utf8"));
const xoyo = JSON.parse(fs.readFileSync(XOYO_PATH, "utf8"));
const vc = JSON.parse(fs.readFileSync(VC_PATH, "utf8"));

let aceFixed = 0, hinhFixed = 0, assocFixed = 0, vfxFixed = 0;

// 1. Fix ParticularType `p` on 16 Nguyệt Khuyết weapons mistakenly set to p=0 (Sword)
const NK_P_FIX = {
  // Triền Thủ (p=6)
  "ace:pv:5676": 6, "ace:pv:5746": 6, "ace:pv:5776": 6, "ace:pv:5826": 6,
  // Côn / Trượng (p=2)
  "ace:pv:5686": 2, "ace:pv:5836": 2,
  // Đao / Huyết Nhẫn (p=1)
  "ace:pv:5696": 1, "ace:pv:5726": 1, "ace:pv:5756": 1, "ace:pv:5786": 1, "ace:pv:5856": 1, "ace:pv:5886": 1,
  // Chùy (p=4)
  "ace:pv:5706": 4,
  // Thương (p=3)
  "ace:pv:5716": 3, "ace:pv:5846": 3,
  // Song Đao / Uyên Ương Đao (p=5)
  "ace:pv:5766": 5,
  // Đường Môn Nguyệt Khuyết Phi Đao (p=1) & Tụ Tiễn (p=2)
  "ace:pv:5796": 1,
  "ace:pv:5806": 2,
};
for (const [k, newP] of Object.entries(NK_P_FIX)) {
  const it = ace.items?.[k];
  if (it && it.p !== newP) {
    console.log(`  ace p fix: ${k} (${it.n}) p: ${it.p} -> ${newP}`);
    it.p = newP;
    aceFixed++;
  }
}

// 2. Fix swapped names on Minh Phượng Cửu Thiên armor (2960, t=2) vs blade (2961, t=0 p=1 xh=5106)
if (ace.items?.["ace:pe:2960"] && ace.items["ace:pe:2960"].t === 2 && ace.items["ace:pe:2960"].n !== "Minh Phượng Cửu Thiên Đạo Bào") {
  console.log(`  ace name fix: ace:pe:2960 "${ace.items["ace:pe:2960"].n}" -> "Minh Phượng Cửu Thiên Đạo Bào"`);
  ace.items["ace:pe:2960"].n = "Minh Phượng Cửu Thiên Đạo Bào";
  aceFixed++;
}
if (ace.items?.["ace:pe:2961"] && ace.items["ace:pe:2961"].t === 0 && ace.items["ace:pe:2961"].n !== "Minh Phượng Cửu Thiên Hàn Thiết") {
  console.log(`  ace name fix: ace:pe:2961 "${ace.items["ace:pe:2961"].n}" -> "Minh Phượng Cửu Thiên Hàn Thiết"`);
  ace.items["ace:pe:2961"].n = "Minh Phượng Cửu Thiên Hàn Thiết";
  aceFixed++;
}

// 3. Fix Côn Lôn swords wrongly mapped to blade xh=5036 -> sword xh=5038
for (const k of ["ace:pe:2051", "ace:pe:2281", "ace:pe:3461"]) {
  if (hinh.items?.[k] === 5036 && ace.items?.[k]?.p === 0) {
    console.log(`  hinh xh fix: ${k} (${ace.items[k].n}) xh: 5036 -> 5038`);
    hinh.items[k] = 5038;
    hinhFixed++;
  }
}

// 4. Fix xoyo wAssoc & shared xh=5047 conflict on old 10 sects
//   - 5106 (Minh Phượng Cửu Thiên Hàn Thiết, p=1 blade) had wAssoc=2 (sword) -> 5 (blade)
//   - 5001 (21 Thanh Câu Đường Môn throwing weapons) had wAssoc=undefined -> 20 (DartThrow)
//   - 5047 is shared by Bạch Hổ Độc Sa Triền Thủ (p=6 fist) & Đường Môn throwing (t=1):
//     keep wAssoc["5047"]=1 for fist, remap t===1 items pointing to 5047 -> 5001 (wAssoc=20)
//   - 5123..5125 (Đằng Long Đường Môn throwing weapons) -> 20 (DartThrow)
xoyo.wAssoc = xoyo.wAssoc || {};
for (const [xh, target] of [
  ["5106", 5],
  ["5001", 20],
  ["5047", 1],
  ["5123", 20],
  ["5124", 20],
  ["5125", 20],
]) {
  if (xoyo.wAssoc[xh] !== target) {
    console.log(`  xoyo wAssoc fix: ${xh}: ${xoyo.wAssoc[xh]} -> ${target}`);
    xoyo.wAssoc[xh] = target;
    assocFixed++;
  }
}
for (const [k, xh] of Object.entries(hinh.items || {})) {
  if (xh === 5047 && ace.items?.[k]?.t === 1) {
    console.log(`  hinh shared-xh fix: ${k} (${ace.items[k].n}) xh: 5047 -> 5001`);
    hinh.items[k] = 5001;
    hinhFixed++;
  }
}

// 4b. Map classic Đường Môn HKMP/BK weapons (xh=20) to xh=5001 in hinh-xoyo-hk.json (so blue throwing weapons stay plain)
//     and add hand/aura glow (templates 45..48 — all 23 acts incl. DartThrow/FreeStand/Ride*) to all Đường Môn HKMP/BK/Tuyệt Đỉnh!
let glowFixed = 0;
for (const [k, it] of Object.entries(ace.items || {})) {
  if (!it || it.f !== 2 || (it.t !== 0 && it.t !== 1) || it.gr === "xanh" || it.gr === "trang") continue;
  if (!hinh.items[k] && (it.xh || it.id) === 20) {
    hinh.items[k] = 5001;
    hinhFixed++;
  }
}
xoyo.haoQuang = xoyo.haoQuang || { m: {}, f: {} };
const DM_GLOW = {
  "5001": [45, 0x66ff99], // HKMP / Thanh Câu (emerald)
  "5097": [46, 0xffaa44], // Minh Phượng (gold fire)
  "5098": [46, 0xffaa44],
  "5099": [46, 0xffaa44],
  "5148": [47, 0x66ddff], // Tinh Sương (frost cyan)
  "5149": [47, 0x66ddff],
  "5150": [47, 0x66ddff],
  "5173": [47, 0xc77dff], // Nguyệt Khuyết (violet)
  "5174": [47, 0xc77dff],
  "5175": [47, 0xc77dff],
  "5198": [48, 0xff4466], // Tuyệt Đỉnh (crimson)
  "5199": [48, 0xff4466],
  "5200": [48, 0xff4466],
};
for (const sx of ["m", "f"]) {
  xoyo.haoQuang[sx] = xoyo.haoQuang[sx] || {};
  for (const [xh, spec] of Object.entries(DM_GLOW)) {
    const cur = xoyo.haoQuang[sx][xh];
    if (!cur || cur[0] !== spec[0] || cur[1] !== spec[1]) {
      xoyo.haoQuang[sx][xh] = spec;
      glowFixed++;
    }
  }
}

// 5. Attach visible VFX sprites to empty 150x sub-missiles (old 10 sects)
const hasAnyAnim = (mi) => mi && Array.isArray(mi.a) && mi.a.some(Boolean);
for (const [dstId, srcId] of [
  [362, 327], // 1102 Thúy Yên 150x sub-skill <- 1065 Thủy Anh Man Tú
  [370, 342], // 1108 Côn Lôn 150x Phong Minh Ngọc Toái <- 1080 Cửu Thiên Cương Phong
  [376, 375], // 1115 Nga My 150x Minh Tâm Kiến Tính <- 1114 Ngọc Tuyền Tâm Kinh
]) {
  const dst = vc.mi?.[dstId], src = vc.mi?.[srcId];
  if (dst && src && !hasAnyAnim(dst) && hasAnyAnim(src)) {
    dst.a = src.a.map((x) => (x ? { ...x } : null));
    console.log(`  vc missile VFX fix: ${dstId} <- ${srcId} (${dst.a.find(Boolean)?.spr})`);
    vfxFixed++;
  }
}

if (aceFixed) fs.writeFileSync(ACE_PATH, JSON.stringify(ace), "utf8");
if (hinhFixed) fs.writeFileSync(HINH_PATH, JSON.stringify(hinh), "utf8");
if (assocFixed || glowFixed) fs.writeFileSync(XOYO_PATH, JSON.stringify(xoyo), "utf8");
if (vfxFixed) fs.writeFileSync(VC_PATH, JSON.stringify(vc), "utf8");

console.log(`=== fix-14sects-weapons-and-vfx done: ace=${aceFixed}, hinh=${hinhFixed}, wAssoc=${assocFixed}, glow=${glowFixed}, vfx=${vfxFixed} ===`);
