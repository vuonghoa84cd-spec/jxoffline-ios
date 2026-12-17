// Biên dịch toàn bộ 17 Cửa hàng Hội Quán Võ Lâm (191..196, 200..205, 207, 210..213) 1:1 từ Jxser_ACEV5.tgz
// Nguồn: syncfiles/settings/buysell.txt + goods.txt + script/global/mel/shop/cuahanghoiquan.lua & partner_books.lua
// Chạy: d:\PROJECT\JXOFFLINE\node\node.exe d:\PROJECT\JXOFFLINE\tools\ace-pipeline\build-ace-hoiquan.mjs

import fs from "node:fs";
import path from "node:path";
import cp from "node:child_process";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const TGZ = "d:/PROJECT/ACE_WEB/Jxser_ACEV5.tgz";
const VL_ROOT = "d:/PROJECT/JXOFFLINE";
const ACE_ITEMS = JSON.parse(fs.readFileSync(path.join(VL_ROOT, "assets/data/ace-items.json"), "utf8"));

const readTgz = (p) => tcvn3BufToUtf8(cp.execFileSync("tar", ["-xOzf", TGZ, p], { maxBuffer: 64 * 1024 * 1024 }));
const bsLines = readTgz("./jxser/gateway/s3relay/relaysetting/syncfiles/settings/buysell.txt").split(/\r?\n/);
const gdLines = readTgz("./jxser/gateway/s3relay/relaysetting/syncfiles/settings/goods.txt").split(/\r?\n/);

// Index nhanh cho g === 0 (special equip & gold equip)
const byPrefixDP = new Map();
for (const it of Object.values(ACE_ITEMS.items)) {
  const pref = it.k.split(":")[1];
  if (pref === "hr" || pref === "mk" || pref === "mt" || pref === "sg" || pref === "sp") {
    const key = `${it.t}:${it.p}`;
    if (!byPrefixDP.has(key)) byPrefixDP.set(key, it.k);
  }
}

function resolveItemKey(g, d, p, lv) {
  if (g === 6 && d === 1) {
    const k = `ace:ms:${p}`;
    return ACE_ITEMS.items[k] ? k : null;
  }
  if (g === 4) {
    const k = `ace:qk:${d}`;
    return ACE_ITEMS.items[k] ? k : null;
  }
  if (g === 1) {
    for (const it of Object.values(ACE_ITEMS.items)) {
      if (it.k.startsWith("ace:pot:") && it.d === d && it.p === p) return it.k;
    }
  }
  if (g === 0 && d === 10) {
    const line = p * 10 + Math.max(1, lv);
    const k = `ace:hr:${line}`;
    if (ACE_ITEMS.items[k]) return k;
    return byPrefixDP.get(`10:${p}`) || null;
  }
  if (g === 0 && (d === 11 || d === 12 || d === 13 || d === 14)) {
    return byPrefixDP.get(`${d}:${p}`) || null;
  }
  // Đồ Hoàng Kim trong goods.txt (g=16: Hoàng Kim / Bạch Kim / Tuyệt Đỉnh theo cột d)
  if (g === 16 && ACE_ITEMS.items[`ace:ge:${d}`]) return `ace:ge:${d}`;
  if ((g === 0 || g === 16) && ACE_ITEMS.items[`ace:ge:${p}`]) return `ace:ge:${p}`;
  if (g === 0 && ACE_ITEMS.items[`ace:ge:${d}`]) return `ace:ge:${d}`;
  return null;
}

const SHOP_META = {
  191: { name: "Cửa hàng Tiền Vạn (Ngân Linh Nhi)", currency: "gold", col: 5 },
  192: { name: "Cửa hàng Phúc Duyên (Hồng Duyên Muội)", currency: "pd", col: 6 },
  193: { name: "Cửa hàng Vinh Dự (Ngự Vinh Thần)", currency: "vd", col: 14 },
  194: { name: "Cửa hàng Tống Kim (Thiết Huyết Tướng)", currency: "tk", col: 8 },
  195: { name: "Cửa hàng Chiến Mã (Thiết Mã Hùng)", currency: "gold", col: 5 },
  196: { name: "Cửa hàng Bí Kíp (Vạn Pháp Vô Danh)", currency: "gold", col: 5 },
  200: { name: "Thử Nghiệm — Phi Phong (Lãnh Ngạo Thần)", currency: "gold", col: 5 },
  201: { name: "Thử Nghiệm — Ấn (Lãnh Ngạo Thần)", currency: "gold", col: 5 },
  202: { name: "Thử Nghiệm — Trang Sức (Lãnh Ngạo Thần)", currency: "gold", col: 5 },
  203: { name: "Thử Nghiệm — Mặt Nạ (Lãnh Ngạo Thần)", currency: "gold", col: 5 },
  204: { name: "Thử Nghiệm — Ngựa (Lãnh Ngạo Thần)", currency: "gold", col: 5 },
  205: { name: "Thử Nghiệm — Vật Phẩm (Lãnh Ngạo Thần)", currency: "gold", col: 5 },
  207: { name: "Cửa Hàng Tuyệt Đỉnh (Lãnh Ngạo Thần)", currency: "gold", col: 5 },
  210: { name: "Thợ Rèn (Trầm Hải Thiết Sư)", currency: "gold", col: 5 },
  211: { name: "Tạp Hóa (Hải Nguyệt Tẩu)", currency: "gold", col: 5 },
  212: { name: "Dược Điếm (Hàn Hải Linh Y)", currency: "gold", col: 5 },
  213: { name: "Sách Kỹ Năng Đồng Hành (Vạn Pháp Vô Danh)", currency: "gold", col: 5 },
};

const shops = {};
for (const [sidStr, meta] of Object.entries(SHOP_META)) {
  const sid = +sidStr;
  const gids = (bsLines[sid] || "").split("\t").map((x) => +x.trim()).filter((n) => n > 0);
  const list = [];
  for (const gid of gids) {
    const c = (gdLines[gid] || "").split("\t");
    if (c.length < 5) continue;
    const g = +c[0] | 0, d = +c[1] | 0, p = +c[2] | 0, s = +c[3] | 0, lv = +c[4] | 0;
    const k = resolveItemKey(g, d, p, lv);
    if (!k) continue;
    let gia = +(c[meta.col] || 0) || 0;
    if (!gia) {
      for (let i = 5; i < c.length; i++) {
        const v = +c[i];
        if (v > 0) { gia = v; break; }
      }
    }
    if (!gia) gia = meta.currency === "gold" ? 100000 : 100;
    list.push({ k, gia, ...(s >= 0 && s <= 4 ? { s } : {}) });
  }
  if (list.length) shops[sid] = { id: sid, ...meta, items: list };
}

const outHq = {
  format: "ace-v5-hoiquan",
  version: 2,
  built: new Date().toISOString(),
  mapId: 1010,
  mapName: "Hội Quán Võ Lâm",
  shops,
};
fs.writeFileSync(path.join(VL_ROOT, "assets/data/ace-hoiquan.json"), JSON.stringify(outHq, null, 2));
console.log("Wrote ace-hoiquan.json. Shops:", Object.fromEntries(Object.entries(shops).map(([k, v]) => [k, v.items.length])));
