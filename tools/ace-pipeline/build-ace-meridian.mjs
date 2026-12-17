// Biên dịch 1:1 hệ thống Kinh Mạch từ CLIEN_ACEV5/settings/meridian/ + magicattrib_ge.txt + prototype.lua
// Xuất ra assets/data/ace-meridian.json
import fs from "node:fs";
import path from "node:path";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const CLIENT_DIR = "d:/PROJECT/ACE_WEB/CLIEN_ACEV5/settings";
const VL_ROOT = "d:/PROJECT/JXOFFLINE";
const ATTR_BY_ID = JSON.parse(fs.readFileSync(path.join(VL_ROOT, "assets/data/attr.json"), "utf8")).attrs || {};

const num = (v) => {
  const n = Number(String(v ?? "").replace(/%$/, "").trim());
  return Number.isFinite(n) ? n : 0;
};

// 1. Đọc magicattrib_ge.txt để lấy thuộc tính thực của từng huyệt vị
const geMag = {};
{
  const lines = tcvn3BufToUtf8(fs.readFileSync(path.join(CLIENT_DIR, "item/004/magicattrib_ge.txt"))).split(/\r?\n/);
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i] || !lines[i].trim()) continue;
    const c = lines[i].split("\t");
    const aid = num(c[4]);
    const info = ATTR_BY_ID[aid];
    if (!info || !info.key) continue;
    geMag[i] = { aid, key: info.key, val: num(c[6]) || num(c[5]), vi: info.vi || "" };
  }
}

// 2. Đọc meridian.txt (8 kinh mạch)
const meridians = [];
{
  const lines = tcvn3BufToUtf8(fs.readFileSync(path.join(CLIENT_DIR, "meridian/meridian.txt"))).split(/\r?\n/);
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i] || !lines[i].trim()) continue;
    const c = lines[i].split("\t");
    const id = num(c[0]);
    if (!id) continue;
    meridians.push({ id, name: (c[1] || "").trim(), taskId: num(c[2]), nodes: [] });
  }
}
const byId = Object.fromEntries(meridians.map((m) => [m.id, m]));

// 3. Đọc meridian_level.txt (128 huyệt vị)
const RATES = [100, 100, 95, 95, 90, 90, 85, 85, 80, 80, 75, 75, 70, 65, 60, 55]; // prototype.lua
const COSTS = [200, 400, 700, 1000]; // prototype.lua (Chân Nguyên; Hộ Mạch Đơn = cost / 10)
{
  const lines = tcvn3BufToUtf8(fs.readFileSync(path.join(CLIENT_DIR, "meridian/meridian_level.txt"))).split(/\r?\n/);
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i] || !lines[i].trim()) continue;
    const c = lines[i].split("\t");
    const mId = num(c[1]), lv = num(c[2]);
    if (!byId[mId] || lv < 1 || lv > 16) continue;
    const attrs = [];
    for (const colIdx of [6, 7, 8]) {
      const magId = num(c[colIdx]);
      if (magId && geMag[magId]) {
        const m = geMag[magId];
        attrs.push({ aid: m.aid, k: m.key, v: m.val });
      }
    }
    const costCN = COSTS[Math.floor((lv - 1) / 4)] || 1000;
    byId[mId].nodes.push({
      lv,
      name: (c[0] || "").trim(),
      desc: (c[5] || "").trim(),
      rate: RATES[lv - 1] ?? 55,
      costCN,
      costHMD: Math.round(costCN / 10),
      attrs,
    });
  }
}
for (const m of meridians) m.nodes.sort((a, b) => a.lv - b.lv);

const out = {
  format: "ace-v5-meridian",
  version: 1,
  built: new Date().toISOString(),
  maxCN: 1000000,
  hmdKey: "ace:ms:3203",
  rates: RATES,
  costs: COSTS,
  meridians,
};

const outPath = path.join(VL_ROOT, "assets/data/ace-meridian.json");
fs.writeFileSync(outPath, JSON.stringify(out));
console.log("Wrote", outPath, "meridians:", meridians.length, "total nodes:", meridians.reduce((s, m) => s + m.nodes.length, 0));
console.log("Sample node 1 of Doc Mach:", JSON.stringify(meridians[0].nodes[0]));
console.log("Sample node 13 of Doc Mach:", JSON.stringify(meridians[0].nodes[12]));
