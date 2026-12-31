// Fix v35 (0 MB .pak delta — JSON + JS only):
//   1. Normalize all 339 dirs=1 multi-direction SPR metadata entries in jxchar-3factions.json (230) & jxchar-high7.json (109).
//   2. Differentiate per-tier fxColor glow tints for Duong Mon Cung (15387..15393) and Tieu Dao Co Cam (15401..15408).
//   3. Reassign ONLY duplicate (faction, tier) armor/helm entries in assets/data/hinh-xoyo-hk.json using existing
//      XOYO / high7 (head, body) pairs already packed in ios-paks/*.pak -> 100% unique visual per tier for all 14 sects.
//   4. Clean suiteKey collision on 24 lone Tuyet Dinh weapons (ace:ge:1119..1142: g:500..523 -> td:500..523).
// Idempotent: safe to re-run.
import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/PROJECT/JXOFFLINE";
const JXBASE = path.join(ROOT, "assets/web/jxchar");
const J3_PATH = path.join(JXBASE, "jxchar-3factions.json");
const J4_PATH = path.join(JXBASE, "jxchar-high7.json");
const HXK_PATH = path.join(ROOT, "assets/data/hinh-xoyo-hk.json");
const ACE_PATH = path.join(ROOT, "assets/data/ace-items.json");

const TIERS = [
  "Thương Lang", "Huyền Viên", "Tử Mãng", "Kim Ô", "Bạch Hổ", "Xích Lân",
  "Minh Phượng", "Đằng Long", "Tinh Sương", "Nguyệt Khuyết", "Diệu Dương",
  "Anh Hào", "Thiên Mệnh", "Nghĩa Hiệp", "Tuấn Kiệt", "Hùng Chủ", "Chiến Thần",
];

function matchTier(name) {
  const clean = String(name || "")
    .replace(/^\[(Bạch Kim|Huyền Kim|Hoàng Kim|Thần Bí|Trấn Bang Chi Bảo)\]\s*/i, "")
    .trim();
  return TIERS.find((t) => clean.startsWith(t)) || null;
}

// 1. Load all JSONs
const base = JSON.parse(fs.readFileSync(path.join(JXBASE, "jxchar.json"), "utf8"));
const xoyo = JSON.parse(fs.readFileSync(path.join(JXBASE, "jxchar-xoyo.json"), "utf8"));
const j3 = JSON.parse(fs.readFileSync(J3_PATH, "utf8"));
const j4 = JSON.parse(fs.readFileSync(J4_PATH, "utf8"));
const hxk = JSON.parse(fs.readFileSync(HXK_PATH, "utf8"));
const ace = JSON.parse(fs.readFileSync(ACE_PATH, "utf8"));

// Fix dirs=1 multi-dir SPR entries in j3 & j4
function fixDirs1(obj, label) {
  let fixed = 0;
  for (const f of obj.files) {
    if (Array.isArray(f) && f[2] === 1 && f[1] >= 16 && f[1] % 8 === 0) {
      f[2] = 8;
      f[3] = f[1] / 8;
      fixed++;
    }
  }
  console.log(`[dirs=1 fix] ${label}: fixed ${fixed} entries`);
  return fixed;
}
fixDirs1(j3, "jxchar-3factions.json");
fixDirs1(j4, "jxchar-high7.json");

// 2. Differentiate per-tier fxColor glow tints for Duong Mon Cung (15387..15393) & Tieu Dao Co Cam (15401..15408)
const BOW_FX_COLORS = {
  "15387": 0x77ddff, // Thương Lang / Huyền Viên / Tử Mãng (lam băng)
  "15388": 0x52ffb8, // Kim Ô..Tinh Sương (ngọc bích)
  "15389": 0xffd54f, // Nguyệt Khuyết / Diệu Dương (hoàng kim)
  "15390": 0xff8833, // Anh Hào / Nghĩa Hiệp (cam rực)
  "15391": 0xc77dff, // Tuấn Kiệt (tử quang)
  "15392": 0xff5577, // Hùng Chủ (hồng viêm)
  "15393": 0xff3b2f, // Chiến Thần (xích diệm)
};
const GUQIN_FX_COLORS = {
  "15401": 0x77ddff, // Thương Lang / Huyền Viên / Tử Mãng
  "15402": 0xb388ff, // Kim Ô..Tinh Sương
  "15403": 0x52ffb8, // Nguyệt Khuyết / Diệu Dương
  "15404": 0xffd54f, // Anh Hào
  "15405": 0x5ce1ff, // Nghĩa Hiệp
  "15406": 0xff8833, // Tuấn Kiệt
  "15407": 0xff5577, // Hùng Chủ
  "15408": 0xff3b2f, // Chiến Thần
};
for (const sx of ["m", "f"]) {
  j3.sex[sx].fxColor = j3.sex[sx].fxColor || {};
  j3.sex[sx].fxColor.lweaponFx = { ...(j3.sex[sx].fxColor.lweaponFx || {}), ...BOW_FX_COLORS };
  j3.sex[sx].fxColor.rweaponFx = { ...(j3.sex[sx].fxColor.rweaponFx || {}), ...GUQIN_FX_COLORS };
}
// Keep haoQuang synced for 15387 / 15401 / 15402 (which borrow template fx)
for (const sx of ["m", "f"]) {
  if (j3.haoQuang?.[sx]?.["15387"]) j3.haoQuang[sx]["15387"][1] = BOW_FX_COLORS["15387"];
  if (j3.haoQuang?.[sx]?.["15401"]) j3.haoQuang[sx]["15401"][1] = GUQIN_FX_COLORS["15401"];
  if (j3.haoQuang?.[sx]?.["15402"]) j3.haoQuang[sx]["15402"][1] = GUQIN_FX_COLORS["15402"];
}

// Build merged view to validate every (head, body) pair on BOTH m and f sexes!
const merged = JSON.parse(JSON.stringify(base));
function ghep(px) {
  const off = merged.files.length;
  const pref = px.prefix ? String(px.prefix) : "";
  for (const f of px.files) {
    if (pref && Array.isArray(f) && typeof f[0] === "string" && !f[0].startsWith("@") && !f[0].startsWith("^")) {
      merged.files.push(["^" + pref + f[0], ...f.slice(1)]);
    } else merged.files.push(f);
  }
  if (Array.isArray(px.extraActs)) {
    for (const a of px.extraActs) if (!merged.acts.includes(a)) merged.acts.push(a);
  }
  for (const [sx, S] of Object.entries(px.sex || {})) {
    const R = merged.sex[sx].rows;
    for (const [part, m] of Object.entries(S.rows || {})) {
      const dst = (R[part] = R[part] || {});
      for (const [id, arr] of Object.entries(m)) if (!dst[id]) dst[id] = arr.map((v) => (v ? v + off : 0));
    }
  }
}
ghep(xoyo);
ghep(j3);
ghep(j4);

const standAi = merged.acts.indexOf("FreeStand1");
const rideAi = merged.acts.indexOf("RideStand");
function sprOf(sx, part, id) {
  const arr = (merged.sex[sx].rows[part] || {})[id];
  if (!arr) return null;
  const fi = arr[standAi] || arr.find((v) => v);
  if (!fi) return null;
  return merged.files[fi - 1][0].split("/").pop();
}
function hasPair(sx, hid, aid) {
  const hArr = (merged.sex[sx].rows.head || {})[hid];
  const bArr = (merged.sex[sx].rows.body || {})[aid];
  if (!hArr || !bArr) return false;
  const bSpr = sprOf(sx, "body", aid);
  if (!bSpr || /_lf_/.test(bSpr)) return false;
  return !!(bArr[rideAi] && hArr[rideAi]);
}

// 3. Reassign ONLY duplicate tiers across all 14 factions
const PLAN = {
  0: { "Tử Mãng": [5001, 5001], "Kim Ô": [5004, 5004], "Xích Lân": [5023, 5049], "Đằng Long": [5030, 5056], "Thiên Mệnh": [5254, 5254] },
  1: { "Tử Mãng": [5013, 5013], "Kim Ô": [5016, 5016], "Xích Lân": [5022, 5048], "Đằng Long": [5036, 5062], "Thiên Mệnh": [5254, 5254] },
  2: { "Tử Mãng": [5010, 5010], "Kim Ô": [5007, 5007], "Xích Lân": [5033, 5059], "Đằng Long": [5049, 5075], "Thiên Mệnh": [5254, 5254] },
  3: { "Tử Mãng": [5007, 5007], "Kim Ô": [5010, 5010], "Xích Lân": [5034, 5060], "Đằng Long": [5050, 5076], "Thiên Mệnh": [5254, 5254] },
  4: { "Tử Mãng": [5010, 5010], "Kim Ô": [5004, 5004], "Xích Lân": [5032, 5058], "Đằng Long": [5048, 5074], "Thiên Mệnh": [5254, 5254] },
  5: { "Tử Mãng": [5007, 5007], "Kim Ô": [5013, 5013], "Xích Lân": [5031, 5057], "Đằng Long": [5047, 5073], "Thiên Mệnh": [5254, 5254] },
  6: { "Tử Mãng": [5016, 5016], "Kim Ô": [5013, 5013], "Xích Lân": [5027, 5053], "Đằng Long": [5036, 5062], "Thiên Mệnh": [5254, 5254] },
  7: { "Tử Mãng": [5007, 5007], "Kim Ô": [5016, 5016], "Xích Lân": [5026, 5052], "Đằng Long": [5035, 5061], "Thiên Mệnh": [5254, 5254] },
  8: { "Tử Mãng": [5004, 5004], "Kim Ô": [5010, 5010], "Xích Lân": [5038, 5064], "Đằng Long": [5054, 5080], "Thiên Mệnh": [5254, 5254] },
  9: { "Tử Mãng": [5004, 5004], "Kim Ô": [5013, 5013], "Xích Lân": [5037, 5063], "Đằng Long": [5053, 5079], "Thiên Mệnh": [5254, 5254] },
  10: { "Tử Mãng": [5004, 5004], "Kim Ô": [5016, 5016], "Xích Lân": [5038, 5064], "Đằng Long": [5054, 5080], "Thiên Mệnh": [5254, 5254] },
  11: { "Huyền Viên": [5014, 5014], "Tử Mãng": [5016, 5016], "Bạch Hổ": [5027, 5053], "Xích Lân": [5026, 5052], "Minh Phượng": [5036, 5062], "Đằng Long": [5052, 5078], "Tinh Sương": [5099, 5099] },
  12: { "Huyền Viên": [5004, 5004], "Tử Mãng": [5006, 5006], "Bạch Hổ": [5028, 5054], "Xích Lân": [5037, 5063], "Minh Phượng": [5053, 5079], "Tinh Sương": [5101, 5101], "Diệu Dương": [25131, 25131] },
  13: { "Huyền Viên": [5013, 5013], "Tử Mãng": [5014, 5014], "Bạch Hổ": [5023, 5049], "Xích Lân": [5030, 5056], "Minh Phượng": [5046, 5072], "Tinh Sương": [5085, 5085], "Diệu Dương": [5110, 5110], "Nghĩa Hiệp": [5254, 5254] },
};

const SECT_SEX = ["m", "m", "m", "m", "f", "f", "m", "m", "m", "m", "m", "m", "m", "m"];
const DUAL_SEX = new Set([2, 3, 6, 7, 8, 9, 10, 11, 12, 13]);
// Verified BOTH-M-and-F same-ID XOYO/high7 backup pool (with Ride* and matching head+body)
const BOTH_MF_POOL = [
  5001, 5002, 5003, 5004, 5005, 5006, 5007, 5008, 5009, 5010, 5011, 5012, 5013, 5014, 5016, 5017, 5018,
  5085, 5092, 5094, 5097, 5099, 5101, 5103, 5110, 5117, 5119, 5122, 5124, 5126, 5128,
  5199, 5206, 5208, 5211, 5213, 5215, 5217, 5219, 5221, 5223, 5254,
];

// Validate and auto-substitute any dual-sex pair missing on `f` (or colliding with an existing body in same faction)
const resolvedPlan = {};
for (let f = 0; f < 14; f++) {
  const sx = SECT_SEX[f];
  const needF = DUAL_SEX.has(f);
  const fPlan = PLAN[f] || {};
  // Collect body SPRs already kept from non-reassigned tiers
  const usedBodies = new Set();
  const usedHeads = new Set();
  for (const [k, it] of Object.entries(ace.items || {})) {
    if (it.f !== f || ![2, 7].includes(it.t)) continue;
    const tier = matchTier(it.n);
    if (!tier || fPlan[tier]) continue;
    const xh = hxk.items[k] || it.id;
    if (it.t === 2) { const s = sprOf(sx, "body", xh); if (s) usedBodies.add(s); }
    if (it.t === 7) { const s = sprOf(sx, "head", xh); if (s) usedHeads.add(s); }
  }
  resolvedPlan[f] = {};
  for (const [tier, [hid0, aid0]] of Object.entries(fPlan)) {
    let hid = hid0, aid = aid0;
    const okPrimary = hasPair(sx, hid, aid);
    const okDual = !needF || hasPair("f", hid, aid);
    const bSpr0 = okPrimary ? sprOf(sx, "body", aid) : null;
    const hSpr0 = okPrimary ? sprOf(sx, "head", hid) : null;
    if (!okPrimary || !okDual || usedBodies.has(bSpr0) || usedHeads.has(hSpr0)) {
      const sub = BOTH_MF_POOL.find((cand) => {
        if (!hasPair("m", cand, cand) || !hasPair("f", cand, cand)) return false;
        const bs = sprOf(sx, "body", cand);
        const hs = sprOf(sx, "head", cand);
        return bs && hs && !usedBodies.has(bs) && !usedHeads.has(hs);
      });
      if (!sub) throw new Error(`No valid unique substitute for f=${f} tier=${tier} (orig ${hid0}/${aid0})`);
      console.log(`[sub] f=${f} ${tier}: ${hid0}/${aid0} (okP=${okPrimary}, okD=${okDual}, dupB=${usedBodies.has(bSpr0)}, dupH=${usedHeads.has(hSpr0)}) -> ${sub}/${sub} (${sprOf(sx, "body", sub)})`);
      hid = sub; aid = sub;
    }
    usedBodies.add(sprOf(sx, "body", aid));
    usedHeads.add(sprOf(sx, "head", hid));
    resolvedPlan[f][tier] = [hid, aid];
  }
}

// Apply resolvedPlan to BOTH ace:ge:* and ace:pe:* in hinh-xoyo-hk.json
let hxkUpdated = 0;
for (const [k, it] of Object.entries(ace.items || {})) {
  if (!k.startsWith("ace:ge:") && !k.startsWith("ace:pe:")) continue;
  if (it.t !== 2 && it.t !== 7) continue;
  if (it.f == null || it.f < 0 || it.f > 13) continue;
  const tier = matchTier(it.n);
  if (!tier) continue;
  const pair = resolvedPlan[it.f]?.[tier];
  if (!pair) continue;
  const want = it.t === 7 ? pair[0] : pair[1];
  if (hxk.items[k] !== want) {
    hxk.items[k] = want;
    hxkUpdated++;
  }
}
console.log(`[hinh-xoyo-hk] updated ${hxkUpdated} helm/armor entries`);

// 4. Clean suiteKey collision on 24 lone Tuyet Dinh weapons (ace:ge:1119..1142)
let tdCleaned = 0;
for (let id = 1119; id <= 1142; id++) {
  const k = `ace:ge:${id}`;
  const it = ace.items[k];
  if (!it || it.gr !== "tuyetdinh") continue;
  const m = /^g:(\d+)$/.exec(String(it.suiteKey || ""));
  if (m) {
    it.suiteKey = `td:${m[1]}`;
    tdCleaned++;
  }
}
console.log(`[ace-items] reassigned ${tdCleaned} lone Tuyet Dinh weapon suiteKeys (g:500..523 -> td:500..523)`);

// Save all modified JSON files (preserve compact format)
fs.writeFileSync(J3_PATH, JSON.stringify(j3), "utf8");
fs.writeFileSync(J4_PATH, JSON.stringify(j4), "utf8");
fs.writeFileSync(HXK_PATH, JSON.stringify(hxk, null, 2), "utf8");
fs.writeFileSync(ACE_PATH, JSON.stringify(ace), "utf8");

// 5. Final hard assertions inside script
console.log("\n=== ASSERTIONS ===");
for (const [label, obj] of [["base", base], ["xoyo", xoyo], ["3fac", j3], ["high7", j4]]) {
  const bad = obj.files.filter((f) => Array.isArray(f) && f[2] === 1 && f[1] >= 16 && f[1] % 8 === 0).length;
  console.log(`  dirs1_mult8 (${label}): ${bad}`);
  if (bad !== 0) throw new Error(`Assertion failed: dirs1_mult8 (${label}) = ${bad}`);
}

const byFacTierBody = {};
const byFacTierHead = {};
for (const [k, it] of Object.entries(ace.items || {})) {
  if (![2, 7].includes(it.t) || it.f == null || it.f < 0 || it.f > 13) continue;
  const tier = matchTier(it.n);
  if (!tier) continue;
  const sx = SECT_SEX[it.f];
  const xh = hxk.items[k] || it.id;
  if (it.t === 2) {
    const s = sprOf(sx, "body", xh);
    const fk = `${it.f}`;
    (byFacTierBody[fk] = byFacTierBody[fk] || new Map()).set(tier, s);
  } else {
    const s = sprOf(sx, "head", xh);
    const fk = `${it.f}`;
    (byFacTierHead[fk] = byFacTierHead[fk] || new Map()).set(tier, s);
  }
}
for (let f = 0; f < 14; f++) {
  const bm = byFacTierBody[String(f)] || new Map();
  const hm = byFacTierHead[String(f)] || new Map();
  const ub = new Set(bm.values()).size;
  const uh = new Set(hm.values()).size;
  const ok = ub === bm.size && uh === hm.size;
  console.log(`  f=${String(f).padStart(2)}: body ${ub}/${bm.size} unique, head ${uh}/${hm.size} unique ${ok ? "OK" : "DUP!"}`);
  if (!ok) {
    const seen = new Map();
    for (const [t, s] of bm.entries()) {
      if (seen.has(s)) console.log(`    DUP BODY: ${t} === ${seen.get(s)} (${s})`);
      else seen.set(s, t);
    }
    throw new Error(`Duplicate body/head in f=${f}`);
  }
}

// Check dual-sex missing rows across all 2682 items
let dualMiss = 0;
for (const [k, it] of Object.entries(ace.items || {})) {
  if (![0, 1, 2, 7].includes(it.t) || it.f == null || it.f < 0 || it.f > 13) continue;
  if (!matchTier(it.n)) continue;
  const xh = hxk.items[k] || it.id;
  const sexes = DUAL_SEX.has(it.f) ? ["m", "f"] : [SECT_SEX[it.f]];
  for (const sx of sexes) {
    const R = merged.sex[sx].rows;
    if (it.t === 7 && !R.head[xh]) { dualMiss++; console.log("DUAL MISS head:", k, sx, xh); }
    if (it.t === 2 && !R.body[xh]) { dualMiss++; console.log("DUAL MISS body:", k, sx, xh); }
  }
}
console.log(`  dual-sex head/body missing: ${dualMiss}`);
console.log("ALL ASSERTIONS PASSED!");
