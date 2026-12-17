// Biên dịch 1:1 CLIEN_ACEV5/settings/item/004/magicattriblevel.txt -> assets/data/ace-magicattriblevel.json
// Dùng chung cho:
//   1) Hệ thống Khảm nạm Đồ Tím 6 dòng (may-chu/kham-nam.js): kiểm tra thuộc tính hợp lệ theo loại đồ/ngũ hành & gieo giá trị theo cấp dòng 1..10.
//   2) Tooltip hiện khung [MIN–MAX] từng dòng opt (src/game/itemtip.js) cho Đồ Xanh & Đồ Tím.
import fs from "node:fs";
import path from "node:path";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const SRC = "D:/PROJECT/ACE_WEB/CLIEN_ACEV5/settings/item/004/magicattriblevel.txt";
const ATTR_JSON = "D:/PROJECT/JXOFFLINE/assets/data/attr.json";
const OUT = "D:/PROJECT/JXOFFLINE/assets/data/ace-magicattriblevel.json";

const attrData = JSON.parse(fs.readFileSync(ATTR_JSON, "utf8"));
const idToKey = {};
for (const [id, info] of Object.entries(attrData.attrs || {})) {
  if (info && info.key) idToKey[Number(id)] = info.key;
}

const raw = tcvn3BufToUtf8(fs.readFileSync(SRC));
const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
const header = lines[0].split("\t").map((s) => s.trim());
const col = (name) => header.indexOf(name);

const cNAME = col("NAME");
const cPRE = col("PREFIX");
const cSER = col("SERIES");
const cLV = col("LEVEL");
const cID = col("MAGIC_ID");
const cP1MIN = col("MAG_P1_MIN"), cP1MAX = col("MAG_P1_MAX");
const cP2MIN = col("MAG_P2_MIN"), cP2MAX = col("MAG_P2_MAX");
const cP3MIN = col("MAG_P3_MIN"), cP3MAX = col("MAG_P3_MAX");
const cBASE = col("BASE_VALUE");

// Ánh xạ cột trang bị sang DetailType (0..9)
const EQ_COLS = {
  0: ["SWORD", "BLADE", "WAND", "SPEAR", "HAMMER", "DUALBLADES"].map(col),
  1: ["DARTS", "KNIFE", "CROSSBOW"].map(col),
  2: ["ARMOR"].map(col),
  3: ["RING"].map(col),
  4: ["NECKLACE", "AMULET"].map(col),
  5: ["BOOT"].map(col),
  6: ["BELT"].map(col),
  7: ["HELM"].map(col),
  8: ["CUFF"].map(col),
  9: ["SACHET", "PENDANT"].map(col),
};
const SER_COLS = ["METAL", "WOOD", "WATER", "FIRE", "EARTH"].map(col);

const num = (a, i) => (i >= 0 && a[i] !== undefined && a[i] !== "" ? Number(a[i]) || 0 : 0);

const byKey = {};
const byId = {};
let rowCount = 0;

for (let i = 1; i < lines.length; i++) {
  const a = lines[i].split("\t");
  const magicId = num(a, cID);
  const lv = num(a, cLV);
  if (!magicId || !lv) continue;
  const key = idToKey[magicId];
  if (!key) continue;

  const pre = num(a, cPRE); // 1 = hiện (dòng 1,3,5), 0 = ẩn (dòng 2,4,6)
  const se = a[cSER] !== undefined && a[cSER].trim() !== "" ? Number(a[cSER]) : -1;
  const p1 = [num(a, cP1MIN), num(a, cP1MAX)];
  const p2 = [num(a, cP2MIN), num(a, cP2MAX)];
  const p3 = [num(a, cP3MIN), num(a, cP3MAX)];
  const baseVal = num(a, cBASE);

  let eqMask = 0;
  for (let t = 0; t <= 9; t++) {
    if (EQ_COLS[t].some((idx) => num(a, idx) > 0)) eqMask |= (1 << t);
  }
  const ser = SER_COLS.map((idx) => (num(a, idx) > 0 ? 1 : 0));

  if (!byKey[key]) {
    byKey[key] = {
      id: magicId,
      name: (a[cNAME] || "").trim(),
      pre,
      se,
      eqMask: 0,
      ser: [0, 0, 0, 0, 0],
      minAll: p1[0],
      maxAll: p1[1],
      levels: [],
    };
    byId[magicId] = key;
  }
  const rec = byKey[key];
  rec.eqMask |= eqMask;
  for (let s = 0; s < 5; s++) if (ser[s]) rec.ser[s] = 1;
  if (p1[0] < rec.minAll) rec.minAll = p1[0];
  if (p1[1] > rec.maxAll) rec.maxAll = p1[1];
  rec.levels.push({ lv, se, p1, p2, p3, baseVal, eqMask });
  rowCount++;
}

for (const rec of Object.values(byKey)) {
  rec.levels.sort((x, y) => x.lv - y.lv);
}

const out = {
  format: "jx-ace-magicattriblevel",
  version: 1,
  built: new Date().toISOString(),
  source: "CLIEN_ACEV5/settings/item/004/magicattriblevel.txt",
  rowCount,
  attrCount: Object.keys(byKey).length,
  byId,
  byKey,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`Built ${OUT}: ${out.attrCount} attrs, ${out.rowCount} level rows (${fs.statSync(OUT).size} bytes)`);
