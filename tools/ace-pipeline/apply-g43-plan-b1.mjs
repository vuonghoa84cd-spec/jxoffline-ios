// G4.3 Phương án B1:
// - Đồng bộ toàn bộ chỉ số, hiệu ứng phụ và hỗ trợ chéo 9x của 10 môn phái (chiêu 10..90 + Trấn phái) từ CLIEN_ACEV5
// - Giữ nguyên tầm đánh & hình dạng/số tia đạn 9x cổ điển của Node (vocong.js)
// - Giữ nguyên chiêu 150 mạnh (MaxLv 27) + giữ nguyên các dòng addskilldamage hỗ trợ chiêu 150
// - Tinh chỉnh hệ số EXP bãi cấp 100–160 (×2 trong cau-hinh.json canBang.bai)
import fs from "node:fs";
import path from "node:path";

const PC_ROOT = "D:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const NODE_ROOT = "D:/PROJECT/JXOFFLINE";
const SKILLS_PATH = path.join(NODE_ROOT, "assets/web/skill/skills.json");
const SKILLS_BAK = path.join(NODE_ROOT, "assets/web/skill/skills.json.bak_pre_g43");
const CFG_PATH = path.join(NODE_ROOT, "cau-hinh.json");
const CFG_BAK = path.join(NODE_ROOT, "cau-hinh.json.bak_pre_g43");
const MAP_PATH = path.join(NODE_ROOT, "assets/web/map/map.json");

// Backup lần đầu (không ghi đè backup gốc nếu chạy lại)
if (!fs.existsSync(SKILLS_BAK)) fs.copyFileSync(SKILLS_PATH, SKILLS_BAK);
if (!fs.existsSync(CFG_BAK)) fs.copyFileSync(CFG_PATH, CFG_BAK);

const nodeData = JSON.parse(fs.readFileSync(SKILLS_BAK, "utf8"));
const mapData = JSON.parse(fs.readFileSync(MAP_PATH, "utf8"));

// Danh sách toàn bộ ID chiêu 150 (và chiêu con của chúng) để giữ nguyên sức mạnh 150 của Node
const lv150Ids = new Set();
for (const f of Object.values(nodeData.factions)) {
  for (const id of f.books?.[150] || []) {
    lv150Ids.add(id);
    const sk = nodeData.skills[id];
    if (sk && sk.sub) {
      for (const v of Object.values(sk.sub)) if (v) lv150Ids.add(v);
    }
    for (const [k, a] of Object.entries(sk?.lv || {})) {
      if (/^skill_(start|fly|collide|vanished)event$/.test(k) && Array.isArray(a) && a[a.length - 1]?.[2]) {
        lv150Ids.add(a[a.length - 1][2]);
      }
    }
  }
}
// Cũng thu thập mọi ID >= 1050 (toàn bộ họ chiêu 150 và đòn con 150)
const is150Target = (id) => lv150Ids.has(id) || id >= 1050;

// Các thuộc tính cơ chế đạn / tầm đánh / sự kiện / luyện cấp GIỮ NGUYÊN theo Node để bảo toàn hình dạng 9x cổ điển
const KEEP_NODE_KEYS = new Set([
  "skill_attackradius",
  "missle_speed_v",
  "missle_lifetime_v",
  "skill_misslenum_v",
  "skill_misslesform_v",
  "skill_param1_v",
  "skill_param2_v",
  "skill_collideevent",
  "skill_startevent",
  "skill_flyevent",
  "skill_vanishedevent",
  "skill_showevent",
  "skill_eventskilllevel",
  "skill_skillexp_v",
  "addskillexp1",
  "skill_appendskill",
  "autoattackskill",
]);

// Đọc PC skills.txt
const txtLines = fs.readFileSync(path.join(PC_ROOT, "settings/skills.txt"), "latin1").split(/\r?\n/);
const hdr = txtLines[0].split("\t");
const colIdx = (name) => hdr.indexOf(name);
const pcRows = new Map();
for (let i = 1; i < txtLines.length; i++) {
  if (!txtLines[i]) continue;
  const c = txtLines[i].split("\t");
  const id = parseInt(c[colIdx("SkillId")], 10);
  if (!id) continue;
  const lvSets = [];
  for (let k = 1; k <= 20; k++) {
    const s = (c[colIdx("LvlSetting" + k)] || "").trim();
    const d = (c[colIdx("LvlData" + k)] || "").trim();
    if (s) lvSets.push([s, d]);
  }
  pcRows.set(id, {
    id,
    max: parseInt(c[colIdx("MaxLevel")], 10) || 20,
    script: (c[colIdx("LvlSetScript")] || "").trim(),
    lvSets,
  });
}

// Hàm nội suy đường cong chuẩn Lua JX1
function Line(x, x1, y1, x2, y2) { return x2 === x1 ? y2 : ((y2 - y1) * (x - x1)) / (x2 - x1) + y1; }
function Conic(x, x1, y1, x2, y2) {
  if (x1 < 0 || x2 < 0) return 0;
  if (x2 === x1) return y2;
  return ((y2 - y1) * x * x) / (x2 * x2 - x1 * x1) - ((y2 - y1) * x1 * x1) / (x2 * x2 - x1 * x1) + y1;
}
function Extrac(x, x1, y1, x2, y2) {
  if (x1 < 0 || x2 < 0) return 0;
  if (x2 === x1) return y2;
  return ((y2 - y1) * Math.sqrt(x)) / (Math.sqrt(x2) - Math.sqrt(x1)) + y1 - ((y2 - y1) * Math.sqrt(x1)) / (Math.sqrt(x2) - Math.sqrt(x1));
}
function Link(x, points) {
  if (!Array.isArray(points) || !points.length) return 0;
  if (points.length === 1) return points[0][1];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1, fn1] = points[i];
    const [x2, y2] = points[i + 1];
    if (x >= x1 && x <= x2) return (typeof fn1 === "function" ? fn1 : Line)(x, x1, y1, x2, y2);
  }
  const last = points[points.length - 1], prev = points[points.length - 2];
  if (x < points[0][0]) return points[0][1];
  if (x > last[0]) return Line(x, prev[0], prev[1], last[0], last[1]);
  return last[1];
}

function parseLuaSkills(luaPath) {
  let raw = fs.readFileSync(luaPath, "latin1");
  const m = raw.match(/\bSKILLS\s*=\s*\{/);
  if (!m) return {};
  let body = raw.slice(m.index + m[0].length - 1);
  body = body.replace(/--\[\[[\s\S]*?\]\]/g, "").replace(/--[^\r\n]*/g, "");
  let depth = 0, end = -1, inStr = null;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (inStr) { if (ch === inStr && body[i - 1] !== "\\") inStr = null; continue; }
    if (ch === '"' || ch === "'") { inStr = ch; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  if (end < 0) return {};
  const tbl = body.slice(0, end);
  const tokens = [];
  let i = 0;
  while (i < tbl.length) {
    const c = tbl[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '"' || c === "'") {
      let s = "", q = c; i++;
      while (i < tbl.length && tbl[i] !== q) { if (tbl[i] === "\\") { s += tbl[i + 1] || ""; i += 2; } else { s += tbl[i++]; } }
      i++; tokens.push({ t: "str", v: s }); continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(tbl[i + 1]))) {
      let n = ""; while (i < tbl.length && /[0-9.eE]/.test(tbl[i])) n += tbl[i++];
      tokens.push({ t: "num", v: parseFloat(n) }); continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      let id = ""; while (i < tbl.length && /[a-zA-Z0-9_]/.test(tbl[i])) id += tbl[i++];
      tokens.push({ t: "id", v: id }); continue;
    }
    tokens.push({ t: "sym", v: c }); i++;
  }
  let pos = 0;
  const peek = (o = 0) => tokens[pos + o], next = () => tokens[pos++];
  const ENV = {
    Line, Conic, Extrac, Link,
    floor: Math.floor, ceil: Math.ceil, abs: Math.abs, sqrt: Math.sqrt,
    max: Math.max, min: Math.min, mod: (a, b) => a % b,
    SkillExpFunc: (e0, a, lv, t, r) => Math.floor(e0 * Math.pow(a, lv - 1) * t * r / 2),
  };
  const parseExpr = () => parseAdd();
  function parseAdd() {
    let l = parseMul();
    while (peek()?.t === "sym" && (peek().v === "+" || peek().v === "-")) { const op = next().v, r = parseMul(); l = op === "+" ? l + r : l - r; }
    return l;
  }
  function parseMul() {
    let l = parsePow();
    while (peek()?.t === "sym" && (peek().v === "*" || peek().v === "/")) { const op = next().v, r = parsePow(); l = op === "*" ? l * r : l / r; }
    return l;
  }
  function parsePow() {
    let l = parseUnary();
    while (peek()?.t === "sym" && peek().v === "^") { next(); l = Math.pow(l, parseUnary()); }
    return l;
  }
  function parseUnary() {
    if (peek()?.t === "sym" && peek().v === "-") { next(); return -parseUnary(); }
    if (peek()?.t === "sym" && peek().v === "+") { next(); return +parseUnary(); }
    return parsePrimary();
  }
  function parsePrimary() {
    const tk = peek(); if (!tk) return null;
    if (tk.t === "num" || tk.t === "str") { next(); return tk.v; }
    if (tk.t === "sym" && tk.v === "{") return parseTable();
    if (tk.t === "sym" && tk.v === "(") { next(); const v = parseExpr(); if (peek()?.v === ")") next(); return v; }
    if (tk.t === "id") {
      next();
      if (peek()?.t === "sym" && peek().v === "(") {
        next(); const args = [];
        while (peek() && !(peek().t === "sym" && peek().v === ")")) { args.push(parseExpr()); if (peek()?.v === ",") next(); }
        if (peek()?.v === ")") next();
        return typeof ENV[tk.v] === "function" ? ENV[tk.v](...args) : 0;
      }
      return tk.v in ENV ? ENV[tk.v] : tk.v;
    }
    next(); return null;
  }
  function parseTable() {
    next(); const obj = {}, arr = []; let isArr = true, idx = 1;
    while (peek() && !(peek().t === "sym" && peek().v === "}")) {
      if (peek().t === "sym" && peek().v === "[") {
        isArr = false; next(); const k = parseExpr(); if (peek()?.v === "]") next(); if (peek()?.v === "=") next();
        obj[k] = parseExpr();
      } else if (peek().t === "id" && peek(1)?.t === "sym" && peek(1).v === "=") {
        isArr = false; const k = next().v; next(); obj[k] = parseExpr();
      } else {
        const v = parseExpr(); arr.push(v); obj[idx++] = v;
      }
      if (peek()?.t === "sym" && (peek().v === "," || peek().v === ";")) next();
    }
    if (peek()?.v === "}") next();
    return isArr ? arr : obj;
  }
  return parseTable();
}

const luaCache = new Map();
function getLua(relPath) {
  const norm = relPath.replace(/^\\+/, "").replace(/\\/g, "/").toLowerCase();
  if (luaCache.has(norm)) return luaCache.get(norm);
  const full = path.join(PC_ROOT, norm);
  const res = fs.existsSync(full) ? parseLuaSkills(full) : {};
  luaCache.set(norm, res);
  return res;
}

function evalPcAttr(tbl, lv) {
  const evalOne = (p) => {
    if (p == null) return 0;
    if (typeof p === "number") return Math.floor(p);
    if (Array.isArray(p)) return p.length && Array.isArray(p[0]) ? Math.floor(Link(lv, p)) : Math.floor(p[0] || 0);
    return 0;
  };
  return Array.isArray(tbl) ? [evalOne(tbl[0]), evalOne(tbl[1]), evalOne(tbl[2])] : [evalOne(tbl[1]), evalOne(tbl[2]), evalOne(tbl[3])];
}

// Áp dụng Phương án B1 cho mọi chiêu 10..120 (trừ chiêu 150) của cả 10 phái
let updatedSkills = 0, updatedAttrs = 0, kept150Synergies = 0;

for (const f of Object.values(nodeData.factions)) {
  for (const id of f.skills) {
    if (lv150Ids.has(id)) continue; // Giữ nguyên 100% chiêu 150 của Node (MaxLv 27, sát thương mạnh)
    const nsk = nodeData.skills[id];
    const pr = pcRows.get(id);
    if (!nsk || !pr || !nsk.lv) continue;
    const lua = getLua(pr.script);
    const maxLen = Math.max((nsk.max || 20) + 1, (pr.max || 20) + 1);

    // 1. Giữ lại các dòng addskilldamage hỗ trợ chiêu 150 từ Node
    const node150Syns = [];
    for (const [k, a] of Object.entries(nsk.lv)) {
      if (/^addskilldamage\d+$/.test(k) && Array.isArray(a) && a[0] && is150Target(a[0][0] | 0)) {
        node150Syns.push(a);
      }
    }

    // 2. Tạo bảng lv mới: bắt đầu từ các khóa KEEP_NODE_KEYS đang có của Node
    const newLv = {};
    for (const [k, a] of Object.entries(nsk.lv)) {
      if (KEEP_NODE_KEYS.has(k)) newLv[k] = a;
    }

    // 3. Nạp toàn bộ thuộc tính chiến đấu / buff / bùa / hỗ trợ chéo 9x từ PC ACEV5
    const pcSynList = [];
    let changedThisSkill = false;
    for (const [attr, dataKey] of pr.lvSets) {
      if (KEEP_NODE_KEYS.has(attr)) continue;
      const entry = lua[dataKey];
      if (!entry || !entry[attr]) continue;
      const arr = [];
      for (let lv = 1; lv <= maxLen; lv++) {
        const row = evalPcAttr(entry[attr], lv);
        // Nếu Node có tham số phụ đặc biệt (vd p[1]=-1 cho bị động, p[2]=weaponType cho addphysicsdamage_p) mà PC để 0 ở p[1]/p[2]:
        // giữ p[1] của PC khi PC != 0; nếu attr là bị động và Node có p[1]==-1 còn PC p[1]==0 thì giữ -1
        const nRow = nsk.lv[attr]?.[Math.min(nsk.lv[attr].length, lv) - 1];
        if (nRow && nRow[1] === -1 && row[1] === 0 && !/^addskilldamage/.test(attr)) row[1] = -1;
        if (nRow && attr === "addphysicsdamage_p" && nRow[2] > 0 && row[2] === 0) row[2] = nRow[2];
        arr.push(row);
      }
      if (/^addskilldamage\d+$/.test(attr)) {
        pcSynList.push(arr);
      } else {
        newLv[attr] = arr;
      }
      updatedAttrs++;
      changedThisSkill = true;
    }

    // 4. Gộp hỗ trợ chéo: PC 9x trước + Node 150 sau (không trùng targetId)
    const seenSyn = new Set();
    let synIdx = 1;
    for (const arr of pcSynList) {
      const tid = arr[0]?.[0] | 0;
      if (!tid) continue;
      newLv["addskilldamage" + synIdx++] = arr;
      seenSyn.add(tid);
    }
    for (const arr of node150Syns) {
      const tid = arr[0]?.[0] | 0;
      if (!tid || seenSyn.has(tid)) continue;
      newLv["addskilldamage" + synIdx++] = arr;
      seenSyn.add(tid);
      kept150Synergies++;
    }

    if (changedThisSkill) {
      nsk.lv = newLv;
      nsk.lvKeys = Object.keys(newLv);
      updatedSkills++;
    }
  }
}

nodeData.note = (nodeData.note || "") + " | G4.3 Plan B1: synced 10-90/TranPhai stats+synergies from CLIEN_ACEV5, kept Node 9x range/missiles & 150 skills";
fs.writeFileSync(SKILLS_PATH, JSON.stringify(nodeData), "utf8");

// 5. Tinh chỉnh EXP bãi cấp 100–160 trong cau-hinh.json (×2 hệ số kinhNghiem riêng bãi)
const cfg = JSON.parse(fs.readFileSync(CFG_BAK, "utf8"));
let tunedZones = 0;
const zoneById = new Map((mapData.zones || []).map((z) => [z.id, z]));
if (cfg.canBang && cfg.canBang.bai) {
  for (const [zidStr, b] of Object.entries(cfg.canBang.bai)) {
    const z = zoneById.get(Number(zidStr));
    if (z && (z.lo || 0) >= 100 && typeof b.kinhNghiem === "number") {
      b.kinhNghiem = Math.round(b.kinhNghiem * 2 * 100) / 100;
      tunedZones++;
    }
  }
}
fs.writeFileSync(CFG_PATH, JSON.stringify(cfg, null, 2), "utf8");

console.log(`G4.3 Plan B1 applied!`);
console.log(`  Updated skills (10..120 & Tran Phai): ${updatedSkills}`);
console.log(`  Synced PC ACEV5 attributes: ${updatedAttrs}`);
console.log(`  Preserved Lv150 synergy links: ${kept150Synergies}`);
console.log(`  Tuned Lv100-160 farm zones EXP (x2): ${tunedZones}`);
