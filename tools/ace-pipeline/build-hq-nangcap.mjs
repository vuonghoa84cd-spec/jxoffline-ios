// Dựng assets/data/hq-nangcap.json từ script PC ACEV5 (Jxser_ACEV5 -> server1/script/global/mel/feature/upgrade):
//  - tuyetdinhvukhi.lua            tbUltimateUpgrade.Data  (Tuyệt Đỉnh Vũ Đế: bộ HKMP 5 món + bí kíp -> vũ khí Tuyệt Đỉnh)
//  - tuyetdinhhoangkimmonphai.lua  tbHKUpgrade.Data        (Chưởng môn: món HKMP -> bản Tuyệt Đỉnh của đúng món)
// Cách dùng: node build-hq-nangcap.mjs <thư mục mel/feature/upgrade> (file .lua mã TCVN3 gốc)
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const SRC = process.argv[2];
if (!SRC) { console.error("Thiếu đường dẫn thư mục feature/upgrade"); process.exit(1); }
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

// Bộ đọc bảng Lua (chỉ literal: chuỗi, số, {…}, [“khóa”] = …, khóa = …)
function parseLuaTable(src, start) {
  let i = start;
  const ws = () => { for (;;) { while (/\s/.test(src[i])) i++; if (src[i] === "-" && src[i + 1] === "-") { while (src[i] !== "\n") i++; } else break; } };
  const val = () => {
    ws();
    const c = src[i];
    if (c === "{") return tbl();
    if (c === '"') { let s = ""; i++; while (src[i] !== '"') { if (src[i] === "\\") i++; s += src[i++]; } i++; return s; }
    const m = /^-?\d+(\.\d+)?/.exec(src.slice(i, i + 32));
    if (m) { i += m[0].length; return +m[0]; }
    throw new Error("Không đọc được giá trị tại " + i + ": " + src.slice(i, i + 40));
  };
  const tbl = () => {
    i++; // {
    const arr = [], obj = {};
    let isObj = false;
    for (;;) {
      ws();
      if (src[i] === "}") { i++; break; }
      let key = null;
      if (src[i] === "[") { i++; key = val(); ws(); i++; ws(); i++; } // ["x"] =
      else { const m = /^([A-Za-z_]\w*)\s*=(?!=)/.exec(src.slice(i, i + 64)); if (m) { key = m[1]; i += m[0].length; } }
      const v = val();
      if (key != null) { isObj = true; obj[key] = v; } else arr.push(v);
      ws();
      if (src[i] === "," || src[i] === ";") i++;
    }
    return isObj ? obj : arr;
  };
  ws();
  return val();
}
function readData(file, name) {
  const src = tcvn3BufToUtf8(fs.readFileSync(path.join(SRC, file)));
  const at = src.indexOf(name + " = {");
  if (at < 0) throw new Error(`Không thấy ${name} trong ${file}`);
  return parseLuaTable(src, src.indexOf("{", at));
}

const vk = readData("tuyetdinhvukhi.lua", "tbUltimateUpgrade.Data");
const hk = readData("tuyetdinhhoangkimmonphai.lua", "tbHKUpgrade.Data");
const out = {
  format: "ace-v5-hq-nangcap", version: 1, built: new Date().toISOString(),
  source: "Jxser_ACEV5 script/global/mel/feature/upgrade/{tuyetdinhvukhi,tuyetdinhhoangkimmonphai}.lua",
  // [phái] -> [{ he, bk: [g,d,p], k: "ace:ge:N", ten, bo: [5 tên món HKMP] }]
  vuKhi: Object.fromEntries(Object.entries(vk).map(([p, ds]) => [p, ds.map((o) => ({ he: o.szBranch, bk: o.SkillBook, k: `ace:ge:${o.TargetID}`, ten: o.TargetName, bo: o.SetItems }))])),
  // [phái] -> [{ he, bk, mon: [{ ten, tu: "ace:ge:HK", ra: "ace:ge:TĐ" }] }]
  hkmp: Object.fromEntries(Object.entries(hk).map(([p, ds]) => [p, ds.map((o) => ({ he: o.szBranch, bk: o.SkillBook, mon: o.Items.map(([ten, tu, ra]) => ({ ten, tu: `ace:ge:${tu}`, ra: `ace:ge:${ra}` })) }))])),
};
const dst = path.join(ROOT, "assets/data/hq-nangcap.json");
fs.writeFileSync(dst, JSON.stringify(out, null, 1));
const n1 = Object.values(out.vuKhi).flat().length, n2 = Object.values(out.hkmp).flat().reduce((s, o) => s + o.mon.length, 0);
console.log(`Đã ghi ${dst}: ${n1} vũ khí Tuyệt Đỉnh, ${n2} món HKMP -> Tuyệt Đỉnh`);
