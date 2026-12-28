// Fix weapon res & hào quang across ALL 11 sects (HK / HKMP / BKMP / Tuyệt Đỉnh)
// Idempotent:
//   1. Twin inheritance for (suiteKey, t) items missing xh (92 Kim Ô / Bạch Hổ / Xích Lân / Minh Phượng [Bạch Kim] sets)
//   2. Tuyệt Đỉnh (ace:ge:1119..1141) -> 1-to-1 Nhật Diệu XOYO (5186..5208)
//   3. Bare-hand Triền Thủ xh=5001 (t=0, p=6) -> native glowing Triền Thủ (45..48)
//   4. Remaining melee (t=0) HK / HKMP Cổ Điển -> native glowing HKMP (45..62)
//      Remaining melee (t=0) Bạch Kim Cổ Điển -> upgraded Tử Mãng XOYO glowing res (5033..5044, 45..48)
import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/PROJECT/JXOFFLINE";
const ACE_PATH = path.join(ROOT, "assets/data/ace-items.json");
const HX_PATH = path.join(ROOT, "assets/data/hinh-xoyo-hk.json");
const JXC_PATH = path.join(ROOT, "assets/web/jxchar/jxchar.json");
const XOYO_PATH = path.join(ROOT, "assets/web/jxchar/jxchar-xoyo.json");

const ace = JSON.parse(fs.readFileSync(ACE_PATH, "utf8"));
const hx = JSON.parse(fs.readFileSync(HX_PATH, "utf8"));
const jxc = JSON.parse(fs.readFileSync(JXC_PATH, "utf8"));
const xoyo = JSON.parse(fs.readFileSync(XOYO_PATH, "utf8"));

hx.items = hx.items || {};
const stats = {
  twins: { weapon: 0, cloth: 0, cap: 0 },
  tuyetDinh: 0,
  trienThu5001: 0,
  hkClassic: 0,
  bkClassic: 0,
  skippedRanged: 0,
};

function nativeGlowRes(x) {
  const f = x.f, p = x.p | 0, n = String(x.n || "");
  if (p === 6) return f === 0 ? 45 : f === 4 ? 46 : f === 3 ? 47 : f === 6 ? 48 : 45;
  if (p === 2) return f === 6 ? 50 : 49;
  if (p === 3) return f === 7 ? 52 : 51;
  if (p === 1) return f === 3 ? 54 : f === 5 ? 55 : f === 7 ? 56 : f === 9 ? 57 : (/Toái|Toại/i.test(n) ? 56 : 53);
  if (p === 0) return (f === 4 || f === 10) ? 58 : f === 8 ? 59 : f === 9 ? 60 : (/Chúc Dung/i.test(n) ? 60 : /Thần Nông/i.test(n) ? 59 : 58);
  if (p === 4) return 61;
  if (p === 5) return 62;
  return 58;
}

function bkClassicRes(x) {
  const f = x.f, p = x.p | 0;
  if (p === 6) return nativeGlowRes(x);
  if (p === 2) return f === 6 ? 5042 : 5041;
  if (p === 3) return f === 7 ? 5040 : 5039;
  if (p === 1) return f === 3 ? 5035 : f === 5 ? 5034 : f === 7 ? 5036 : f === 9 ? 5036 : 5033;
  if (p === 0) return f === 4 ? 5037 : 5038;
  if (p === 4) return 5044;
  if (p === 5) return 5043;
  return nativeGlowRes(x);
}

// 1. Twin inheritance across (suiteKey, t) for t in {0, 1, 2, 7}
const bySkT = new Map();
for (const [k, x] of Object.entries(ace.items)) {
  if (!x || !x.suiteKey || ![0, 1, 2, 7].includes(x.t)) continue;
  const key = `${x.suiteKey}|${x.t}`;
  if (!bySkT.has(key)) bySkT.set(key, []);
  bySkT.get(key).push({ k, x });
}
for (const arr of bySkT.values()) {
  const donor = arr.find((e) => hx.items[e.k] != null);
  if (!donor) continue;
  const xh = hx.items[donor.k];
  for (const e of arr) {
    if (hx.items[e.k] != null) continue;
    hx.items[e.k] = xh;
    if (e.x.t === 0 || e.x.t === 1) stats.twins.weapon++;
    else if (e.x.t === 2) stats.twins.cloth++;
    else if (e.x.t === 7) stats.twins.cap++;
  }
}

// 2. Tuyệt Đỉnh (ace:ge:1119..1141) -> 1-to-1 Nhật Diệu XOYO (5186..5208)
const TD_MAP = {
  "ace:ge:1119": 5186, "ace:ge:1120": 5187, "ace:ge:1121": 5188,
  "ace:ge:1122": 5189, "ace:ge:1123": 5190, "ace:ge:1124": 5191,
  "ace:ge:1125": 5192, "ace:ge:1126": 5193, "ace:ge:1127": 5194,
  "ace:ge:1128": 5195, "ace:ge:1129": 5196, "ace:ge:1130": 5197,
  "ace:ge:1131": 5198, "ace:ge:1132": 5199, "ace:ge:1133": 5200,
  "ace:ge:1134": 5201, "ace:ge:1135": 5202, "ace:ge:1136": 5203,
  "ace:ge:1137": 5204, "ace:ge:1138": 5205, "ace:ge:1139": 5206,
  "ace:ge:1140": 5207, "ace:ge:1141": 5208,
};
for (const [k, xh] of Object.entries(TD_MAP)) {
  if (!ace.items[k]) throw new Error(`Missing Tuyệt Đỉnh item ${k}`);
  if (hx.items[k] !== xh) {
    hx.items[k] = xh;
    stats.tuyetDinh++;
  }
}

// Sanity helper: verify target res exists in either jxchar.json or jxchar-xoyo.json
const hasAnyRes = (id) => !!(
  (jxc.sex.m.rows.rweapon && jxc.sex.m.rows.rweapon[id]) ||
  (jxc.sex.f.rows.rweapon && jxc.sex.f.rows.rweapon[id]) ||
  (xoyo.sex.m.rows.rweapon && xoyo.sex.m.rows.rweapon[id]) ||
  (xoyo.sex.f.rows.rweapon && xoyo.sex.f.rows.rweapon[id])
);

// 3. Upgrade xh=5001 bare-hand Triền Thủ (t=0, p=6) & 4. Map remaining melee HK/HKMP/BKMP
for (const [k, x] of Object.entries(ace.items)) {
  if (!x || !["hk", "hkmp", "bachkim", "tuyetdinh"].includes(x.gr)) continue;
  if (x.t !== 0 && x.t !== 1) continue;

  // Upgrade bare-hand 5001 Triền Thủ to native glowing 45..48
  if (x.t === 0 && (x.p | 0) === 6 && hx.items[k] === 5001) {
    const id = nativeGlowRes(x);
    if (!hasAnyRes(id)) throw new Error(`Invalid native res ${id} for ${k}`);
    hx.items[k] = id;
    stats.trienThu5001++;
    continue;
  }

  // Already mapped
  if (hx.items[k] != null) continue;

  // Keep Đường Môn throwing weapons (t=1) authentic (no melee res override)
  if (x.t === 1) {
    stats.skippedRanged++;
    continue;
  }

  if (x.gr === "bachkim") {
    const xh = bkClassicRes(x);
    if (!hasAnyRes(xh)) throw new Error(`Invalid bkClassic res ${xh} for ${k}`);
    hx.items[k] = xh;
    stats.bkClassic++;
  } else if (x.gr === "hk" || x.gr === "hkmp") {
    const id = nativeGlowRes(x);
    if (!hasAnyRes(id)) throw new Error(`Invalid native res ${id} for ${k}`);
    hx.items[k] = id;
    stats.hkClassic++;
  }
}

fs.writeFileSync(HX_PATH, JSON.stringify(hx));
console.log("fix-all-weapons-res DONE:", JSON.stringify(stats, null, 2));
console.log("Total hinh-xoyo-hk entries:", Object.keys(hx.items).length);
