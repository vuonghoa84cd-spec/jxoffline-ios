// Extract & compile 3 factions from read-only JXRUST into JXOFFLINE:
//   11: Vũ Hồn phái  (wuhuntang, Hỏa series: 3, Chính camp: 1)
//   12: Tiêu Dao phái (xiaoyao,  Thổ series: 4, Trung lập camp: 3)
//   13: Dương Môn phái (yangmen, Kim series: 0, Trung lập camp: 3)
// Updates (idempotent):
//   - assets/web/skill/skills.json
//   - assets/web/skill/tip.json
//   - assets/web/vocong/vocong.json + assets/web/vocong/spr/*.spr
//   - assets/web/icon/skill-icons.json + assets/web/icon/skill/{wh,xy,ym}_*.png
//   - assets/data/luyen-ky-nang.json
//   - assets/data/ky-tran-cac.json
//   - assets/data/npcdialog.json
//   - assets/data/npc-them.json
// Run: node tools/jxrust-pipeline/build-3factions-skills.mjs
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import * as lib from "./lib-jxrust.mjs";

const NODE_ROOT = lib.NODE_ROOT;
const SK_JSON = path.join(NODE_ROOT, "assets/web/skill/skills.json");
const TIP_JSON = path.join(NODE_ROOT, "assets/web/skill/tip.json");
const VC_JSON = path.join(NODE_ROOT, "assets/web/vocong/vocong.json");
const VC_SPR_DIR = path.join(NODE_ROOT, "assets/web/vocong/spr");
const ICON_JSON = path.join(NODE_ROOT, "assets/web/icon/skill-icons.json");
const ICON_DIR = path.join(NODE_ROOT, "assets/web/icon/skill");
const LKN_JSON = path.join(NODE_ROOT, "assets/data/luyen-ky-nang.json");
const KTC_JSON = path.join(NODE_ROOT, "assets/data/ky-tran-cac.json");
const DLG_JSON = path.join(NODE_ROOT, "assets/data/npcdialog.json");
const NPCTHEM_JSON = path.join(NODE_ROOT, "assets/data/npc-them.json");

fs.mkdirSync(VC_SPR_DIR, { recursive: true });
fs.mkdirSync(ICON_DIR, { recursive: true });

// ---- 1. Faction definitions (XOYO standard confirmed by doi-chieu.md) ----
const FACTIONS = [
  {
    id: 11, key: "wuhuntang", prefix: "wh", n: "Vũ Hồn phái", series: 3, camp: 1, campVi: "chính phái",
    npcName: "Vũ Hồn Đệ Tử", npcTpl: 171, npcRes: "enemy169", npcX: 51820, npcY: 101860,
    scriptTag: "wuhun", luaFile: "wuhuntang.lua",
    // From factionhead.lua [12] + magicscript.txt + 9-luyen-chieu.tsv
    tiers: {
      "10": [1733, 1734, 1964, 1975],
      "20": [1976],
      "30": [1965, 1977],
      "40": [1963, 1979],
      "50": [1980],
      "60": [1971, 1981, 1982],
    },
    books: {
      "90": [1967, 1983],
      "120": [1984],
      "150": [1969, 1985],
    },
    bookItems: [
      ["ms:wh90t", "Vũ Hồn Thuẫn Phổ - Trấn Biên Thùy", 1967, 80, 25, "Bí kíp cấp 90 phái Vũ Hồn (nhánh Thuẫn Pháp), học tuyệt kỹ Trấn Biên Thùy."],
      ["ms:wh90d", "Vũ Hồn Đao Phổ - Khát Ẩm Hung Nô Huyết", 1983, 80, 25, "Bí kíp cấp 90 phái Vũ Hồn (nhánh Đao Pháp), học tuyệt kỹ Khát Ẩm Hung Nô Huyết."],
      ["ms:wh120", "Bí Kíp Cấp 120 Vũ Hồn - Trung Vu Lưu Phong", 1984, 120, 35, "Bí kíp kỹ năng cấp 120 phái Vũ Hồn, học tâm pháp Trung Vu Lưu Phong."],
      ["ms:wh150t", "Sách Kỹ Năng 150 - Huy Sư Diệt Lỗ", 1969, 150, 50, "Sách kỹ năng cấp 150 phái Vũ Hồn (nhánh Thuẫn Pháp), học tuyệt học Huy Sư Diệt Lỗ."],
      ["ms:wh150d", "Sách Kỹ Năng 150 - Trừ Gian Diệt Nịnh", 1985, 150, 50, "Sách kỹ năng cấp 150 phái Vũ Hồn (nhánh Đao Pháp), học tuyệt học Trừ Gian Diệt Nịnh."],
    ],
    talkIntro: "Vũ Hồn Đường ta lấy trung nghĩa báo quốc làm tôn chỉ, sở trường Thuẫn Đao cương mãnh và Đao pháp hỏa diễm. Bản đường thu nạp đệ tử hệ Hỏa chính trực.",
    talkJoinMsg: "Hoan nghênh bạn gia nhập Vũ Hồn phái! Học được Đoạt Cờ, Trường Anh Huy Xích, Vũ Hồn Thuẫn Pháp, Vũ Hồn Đao Pháp.",
    talkMember: "Đồng môn huynh đệ, hôm nay luyện binh tinh tiến đến đâu rồi?",
    talkOther: "Thì ra là bằng hữu từ quý phái. Vũ Hồn Đường ta luôn trọng nghĩa khinh tài, hẹn ngày luận võ!",
    talkFromOther: "Các hạ là đệ tử Vũ Hồn phái! Nghe danh đao thuẫn Vũ Hồn oai phong lẫm liệt đã lâu.",
  },
  {
    id: 12, key: "xiaoyao", prefix: "xy", n: "Tiêu Dao phái", series: 4, camp: 3, campVi: "trung lập",
    npcName: "Tiêu Dao Đệ Tử", npcTpl: 171, npcRes: "enemy169", npcX: 51820, npcY: 102000,
    scriptTag: "xiaoyao", luaFile: "xiaoyao.lua",
    tiers: {
      "10": [2114, 2115, 2136, 2137],
      "20": [2116],
      "30": [2118, 2138],
      "40": [2120, 2140],
      "50": [2121, 2122, 2123],
    },
    books: {
      "90": [2124, 2141],
      "120": [2127],
      "150": [2129, 2142],
    },
    bookItems: [
      ["ms:xy90c", "Tiêu Dao Cầm Phổ - Cao Sơn Lưu Thủy", 2141, 80, 25, "Bí kíp cấp 90 phái Tiêu Dao (nhánh Cầm). Dùng để học Cao Sơn Lưu Thủy."],
      ["ms:xy90k", "Tiêu Dao Kiếm Phổ - Kiếm Quyết Phù Vân", 2124, 80, 25, "Bí kíp cấp 90 phái Tiêu Dao (nhánh Kiếm). Dùng để học Kiếm Quyết Phù Vân."],
      ["ms:xy120", "Bí Kíp Cấp 120 Tiêu Dao - Ăn Uống No Say", 2127, 120, 35, "Bí kíp cấp 120 phái Tiêu Dao. Dùng để học Ăn Uống No Say."],
      ["ms:xy150c", "Sách Kỹ Năng 150 - Mai Hoa Tam Lộng", 2142, 150, 50, "Sách kỹ năng cấp 150 phái Tiêu Dao (nhánh Cầm). Dùng để học Mai Hoa Tam Lộng."],
      ["ms:xy150k", "Sách Kỹ Năng 150 - Thập Bộ Nhất Sát", 2129, 150, 50, "Sách kỹ năng cấp 150 phái Tiêu Dao (nhánh Kiếm). Dùng để học Thập Bộ Nhất Sát."],
    ],
    talkIntro: "Tiêu Dao phái ta tiêu sái tự tại giữa trời đất, sở trường Kiếm pháp lôi đình và Cổ Cầm huyền ảo. Bản phái thu nạp đệ tử hệ Thổ phóng khoáng.",
    talkJoinMsg: "Hoan nghênh bạn gia nhập Tiêu Dao phái! Học được Ngô Câu Sương Tuyết, Tùy Ý Khúc, Tiêu Dao Kiếm Pháp, Tiêu Dao Cầm Pháp.",
    talkMember: "Đạo hữu Tiêu Dao, cầm âm kiếm ý hôm nay đã đạt đến cảnh giới nào?",
    talkOther: "Té ra là cố nhân quý phái. Mời ngồi thưởng trà nghe một khúc Tiêu Dao du!",
    talkFromOther: "Các hạ là đệ tử Tiêu Dao phái! Cầm kiếm song tuyệt, phong thái xuất trần.",
  },
  {
    id: 13, key: "yangmen", prefix: "ym", n: "Dương Môn phái", series: 0, camp: 3, campVi: "trung lập",
    npcName: "Dương Môn Đệ Tử", npcTpl: 171, npcRes: "enemy169", npcX: 51820, npcY: 102140,
    scriptTag: "yangmen", luaFile: "yangmen.lua",
    tiers: {
      "10": [2801, 2802, 2803, 2804],
      "20": [2805],
      "30": [2806, 2807],
      "40": [2808, 2809],
      "50": [2810, 2811],
      "60": [2812, 2813, 2814],
    },
    books: {
      "90": [2815, 2816, 2817],
      "120": [2822],
      "150": [2818, 2819],
    },
    bookItems: [
      ["ms:ym90c", "Dương Môn Cung Phổ - Tinh Lạc Tiễn", 2815, 80, 25, "Bí kíp cấp 90 phái Dương Môn (nhánh Cung Tiễn), học tuyệt kỹ Tinh Lạc Tiễn."],
      ["ms:ym90t", "Dương Môn Thương Phổ - Đảo Hải Thương", 2816, 80, 25, "Bí kíp cấp 90 phái Dương Môn (nhánh Thương Kỵ), học tuyệt kỹ Đảo Hải Thương."],
      ["ms:ym90b", "Dương Môn Mật Tịch - Bích Nguyệt Lưu Quang", 2817, 80, 25, "Bí kíp bổ trợ cấp 90 phái Dương Môn, học tuyệt kỹ Bích Nguyệt Lưu Quang."],
      ["ms:ym120", "Bí Kíp Cấp 120 Dương Môn - Ngạo Huyết Chiến Ý", 2822, 120, 35, "Bí kíp kỹ năng cấp 120 phái Dương Môn, học tâm pháp Ngạo Huyết Chiến Ý."],
      ["ms:ym150c", "Sách Kỹ Năng 150 - Bá Vương Tường Phượng", 2818, 150, 50, "Sách kỹ năng cấp 150 phái Dương Môn (nhánh Cung Tiễn), học tuyệt học Bá Vương Tường Phượng."],
      ["ms:ym150t", "Sách Kỹ Năng 150 - Bôn Lang Thương", 2819, 150, 50, "Sách kỹ năng cấp 150 phái Dương Môn (nhánh Thương Kỵ), học tuyệt học Bôn Lang Thương."],
    ],
    talkIntro: "Dương Môn ta trấn thủ biên cương bao đời, nổi tiếng với Dương Gia Thương Kỵ xung phong trên ngựa và Cung Tiễn nội công bá đạo. Bản môn thu nạp đệ tử hệ Kim trung nghĩa.",
    talkJoinMsg: "Hoan nghênh bạn gia nhập Dương Môn phái! Học được Lưu Vân Tiễn, Thiên Hoành Thương, Dương Môn Cung Pháp, Dương Môn Thương Pháp.",
    talkMember: "Tướng sĩ Dương Môn, thương mã cung tiễn đã chuẩn bị sẵn sàng chưa?",
    talkOther: "Té ra là hào kiệt quý phái. Có dịp xin mời ghé Thiên Ba Dương Phủ đàm đạo!",
    talkFromOther: "Các hạ là đệ tử Dương Môn phái! Uy danh Dương Gia Tướng chấn động giang hồ.",
  },
];

// Clean Vietnamese names override (keeps proper capitalization for key skills)
const CLEAN_NAMES = {
  1733: "Đoạt Cờ",
  1965: "Thỉnh Anh Đề Nhuệ Lữ",
  1983: "Khát Ẩm Hung Nô Huyết",
  1991: "Trung Vũ Lưu Phong BUFF",
  2120: "Ỷ Kiếm Phất Thiên",
  2136: "Tùy Ý Khúc",
  2822: "Ngạo Huyết Chiến Ý",
  2830: "Ngạo Huyết Chiến Ý (TT)",
};

const learnableSet = new Set();
const facBySkill = new Map();
for (const f of FACTIONS) {
  const allL = [
    ...Object.values(f.tiers).flat(),
    ...Object.values(f.books).flat(),
  ];
  f.learnable = Array.from(new Set(allL));
  for (const id of f.learnable) {
    learnableSet.add(id);
    facBySkill.set(id, f);
  }
}

// ---- 2. Open JXRUST archives & load tables with in-memory TSV patches ----
const srv = lib.openGoi(path.join(lib.JXRUST_ROOT, "goi/server-1.goi"));
const paks = lib.loadJxrustPaks({ includeAceFallback: true });

const skRawRows = lib.parseTsvBuf(srv.read("\\settings\\skills.txt"), "latin1");
const skUtfRows = lib.parseTsvBuf(Buffer.from(lib.tcvn3Str(srv.read("\\settings\\skills.txt")), "utf8"), "utf8");
const skPatches = ["0-dong-chi-so-moi.tsv", "9-xoyo-chieu.tsv", "9-chieu-tu-danh.tsv", "9-luyen-chieu.tsv"];
const nSkPatch = lib.applyTsvPatches(skRawRows, /skills\.txt$/i, skPatches);

const miRawRows = lib.parseTsvBuf(srv.read("\\settings\\missles.txt"), "latin1");
const miUtfRows = lib.parseTsvBuf(Buffer.from(lib.tcvn3Str(srv.read("\\settings\\missles.txt")), "utf8"), "utf8");
const nMiPatch = lib.applyTsvPatches(miRawRows, /missles\.txt$/i, skPatches);
console.log(`Applied in-memory TSV patches: skills=${nSkPatch}, missles=${nMiPatch}`);

const shdr = skRawRows[0];
const si = (n) => shdr.indexOf(n);
const pcSkRaw = new Map(), pcSkUtf = new Map();
for (let i = 1; i < skRawRows.length; i++) {
  const id = parseInt(skRawRows[i]?.[si("SkillId")], 10);
  if (id) {
    pcSkRaw.set(id, skRawRows[i]);
    pcSkUtf.set(id, skUtfRows[i] || skRawRows[i]);
  }
}

const mhdr = miRawRows[0];
const mci = (n) => mhdr.indexOf(n);
const pcMiRaw = new Map(), pcMiUtf = new Map();
for (let i = 1; i < miRawRows.length; i++) {
  const id = parseInt(miRawRows[i]?.[mci("MissleId")], 10);
  if (id) {
    pcMiRaw.set(id, miRawRows[i]);
    pcMiUtf.set(id, miUtfRows[i] || miRawRows[i]);
  }
}

// Parse base + XOYO overlay Lua tables for all 3 sects
const luaTables = {};
for (const f of FACTIONS) {
  const base = srv.read(`\\script\\skill\\${f.luaFile}`).toString("latin1");
  const over = fs.readFileSync(path.join(lib.JXRUST_CHIEU, f.luaFile), "utf8");
  luaTables[f.key] = lib.evalLuaSkillTable(base, over);
  console.log(`Lua [${f.key}] skills: ${Object.keys(luaTables[f.key]).length}`);
}

// ---- 3. Load target JSONs ----
const skData = JSON.parse(fs.readFileSync(SK_JSON, "utf8"));
const tipData = JSON.parse(fs.readFileSync(TIP_JSON, "utf8"));
const vc = JSON.parse(fs.readFileSync(VC_JSON, "utf8"));
const iconData = JSON.parse(fs.readFileSync(ICON_JSON, "utf8"));
const lknData = JSON.parse(fs.readFileSync(LKN_JSON, "utf8"));
const ktcData = JSON.parse(fs.readFileSync(KTC_JSON, "utf8"));
const dlgData = JSON.parse(fs.readFileSync(DLG_JSON, "utf8"));
const npcThem = JSON.parse(fs.readFileSync(NPCTHEM_JSON, "utf8"));

const sprByPath = new Map();
for (const [h, meta] of Object.entries(vc.spr || {})) {
  if (meta && meta.from) sprByPath.set(meta.from.toLowerCase(), h);
}

let sprAdded = 0, sprReused = 0;
const sprMissing = [];
function ensureSprRaw(rawStr) {
  if (!rawStr || !rawStr.trim()) return null;
  const trimmed = rawStr.trim();
  const keyBuf = Buffer.from(trimmed, "latin1");
  const keyHex = keyBuf.toString("hex");
  const normKey = trimmed.toLowerCase();
  if (sprByPath.has(normKey)) { sprReused++; return sprByPath.get(normKey); }
  const buf = lib.readSprCascade(paks, keyBuf);
  if (!buf) { sprMissing.push(trimmed); return null; }
  const hash = crypto.createHash("sha1").update(keyHex).digest("hex").slice(0, 10);
  const outFile = path.join(VC_SPR_DIR, hash + ".spr");
  if (!fs.existsSync(outFile)) fs.writeFileSync(outFile, buf);
  const w = buf.readUInt16LE(4), h = buf.readUInt16LE(6);
  const cx = buf.readInt16LE(8), cy = buf.readInt16LE(10);
  const n = buf.readUInt16LE(12), dirs = Math.max(1, buf.readUInt16LE(16));
  const interval = buf.readUInt16LE(18) || 1;
  const matteVal = lib.detectSprBlend(buf) === "add" ? 1 : 0;
  vc.spr[hash] = { from: normKey, w, h, cx, cy, n, dirs, interval, blend: "alpha", ...(matteVal ? { matte: matteVal } : {}) };
  sprByPath.set(normKey, hash);
  sprAdded++;
  return hash;
}

const parseAnimInfo = (str) => {
  const clean = String(str || "").replace(/^["'\s]+|["'\s]+$/g, "");
  const p = clean.split(",").map((x) => parseInt(x.trim(), 10) || 0);
  return { n: p[0] || 0, dirs: Math.max(1, p[1] || 1), interval: Math.max(1, p[2] || 1) };
};

let miAdded = 0;
function compileMissile(mid, force = false) {
  if (!mid) return;
  if (!force && vc.mi[mid]) return;
  const c = pcMiRaw.get(mid);
  const cu = pcMiUtf.get(mid) || c;
  if (!c) return;
  const num = (col, def = 0) => { const idx = mci(col); return idx >= 0 && c[idx] !== "" && c[idx] != null ? parseInt(c[idx], 10) || 0 : def; };
  const str = (col) => { const idx = mci(col); return idx >= 0 ? (c[idx] || "").trim() : ""; };
  const strUtf = (col) => { const idx = mci(col); return idx >= 0 ? (cu[idx] || "").trim() : ""; };
  const a = [null, null, null, null], b = [null, null, null, null];
  for (let k = 1; k <= 4; k++) {
    const fA = str("AnimFile" + k);
    if (fA) {
      const h = ensureSprRaw(fA);
      if (h) {
        const info = parseAnimInfo(str("AnimFileInfo" + k));
        const sp = vc.spr[h];
        const rawN = sp.n || info.n || 1;
        const dirs = (info.dirs > 1 && rawN >= info.dirs && rawN % info.dirs === 0) ? info.dirs : (sp.dirs || 1);
        const n = (info.n >= dirs && info.n <= rawN) ? info.n : rawN;
        a[k - 1] = { spr: h, n, dirs, interval: info.interval || 1 };
      }
    }
    const fB = str("AnimFileB" + k);
    if (fB) {
      const h = ensureSprRaw(fB);
      if (h) {
        const info = parseAnimInfo(str("AnimFileInfoB" + k));
        const sp = vc.spr[h];
        const rawN = sp.n || info.n || 1;
        const dirs = (info.dirs > 1 && rawN >= info.dirs && rawN % info.dirs === 0) ? info.dirs : (sp.dirs || 1);
        const n = (info.n >= dirs && info.n <= rawN) ? info.n : rawN;
        b[k - 1] = { spr: h, n, dirs, interval: info.interval || 1 };
      }
    }
  }
  const obj = {
    n: strUtf("MissleName") || `Missle #${mid}`,
    move: num("MoveKind", 1),
    follow: num("FollowKind", 0),
    colFollow: num("ColFollowTarget", 0),
    h: num("MissleHeight", 10),
    colR: Math.max(1, num("CollidRange", 1)),
    range: num("IsRangeDmg", 0),
    dmgR: Math.max(1, num("DmgRange", 1)),
    dmgInt: num("DmgInterval", num("DamageInterval", 0)),
    life: Math.max(1, num("LifeTime", 16)),
    speed: num("Speed", 24),
    zs: num("Zspeed", num("ZSpeed", 0)),
    za: num("Zacc", num("ZAcc", 0)),
    loop: num("LoopPlay", 0),
    subLoop: num("SubLoop", 0),
    subStart: num("SubStart", 0),
    subStop: num("SubStop", 0),
    destroy: num("AutoExplode", 0) ? 0 : 1,
    colVanish: num("ColVanish", 1),
    slow: 0,
    friend: num("CanColFriend", 0),
    explode: num("AutoExplode", 0),
    miss: 0,
    p: [num("Param1", 0), num("Param2", 0), num("Param3", 0)],
    multi: num("MultiShow", 0),
    a, b,
    snd: [null, null, null, null],
  };
  // Special fan-homing trajectories for Yangmen 150x Bá Vương Tường Phượng (536) & Huyễn Thần Vũ Tiễn (539)
  if (mid === 536) {
    obj.colVanish = 0;
    obj.life = Math.max(obj.life, 36);
    obj.speed = Math.max(obj.speed, 30);
    obj.star = 1;
    obj.turnT = 4.6;
    obj.turnSpd = 40;
    obj.pierceT = 2.5;
  } else if (mid === 539) {
    obj.colVanish = 0;
    obj.life = Math.max(obj.life, 32);
    obj.star = 1;
    obj.turnT = 4.0;
    obj.turnSpd = 38;
    obj.pierceT = 2.2;
  }
  vc.mi[mid] = obj;
  miAdded++;
}

// ---- 4. Collect ALL skill IDs for the 3 sects (including any referenced sub-skills) ----
const allSkillsByFac = new Map();
const collectedIds = new Set();
const queue = [];

function enqueue(id, fac) {
  id = parseInt(id, 10);
  if (!id || !pcSkRaw.has(id) || collectedIds.has(id)) return;
  collectedIds.add(id);
  allSkillsByFac.set(id, fac);
  queue.push(id);
}

for (const f of FACTIONS) {
  for (const id of f.learnable) enqueue(id, f);
  for (const [id, r] of pcSkRaw.entries()) {
    const sc = (r[si("LvlSetScript")] || "").toLowerCase();
    if (sc.includes(f.scriptTag)) enqueue(id, f);
  }
}

while (queue.length) {
  const id = queue.shift();
  const fac = allSkillsByFac.get(id);
  const r = pcSkRaw.get(id);
  for (const col of ["StartSkillId", "FlySkillId", "CollidSkillId", "VanishedSkillId"]) {
    const ref = parseInt(r[si(col)], 10);
    if (ref > 0 && pcSkRaw.has(ref)) enqueue(ref, fac);
  }
  const ch = parseInt(r[si("ChildSkillId")], 10);
  if (ch > 0 && parseInt(r[si("SkillStyle")], 10) === 1 && pcSkRaw.has(ch)) enqueue(ch, fac);
}

// ---- 5. Compile skills -> skills.json, tip.json, vocong.json, icon PNGs ----
let skCompiled = 0, iconsOk = 0;
const iconMiss = [];

// Also ensure any skill ID encoded inside autoattackskill / autoreplyskill / autocastskill is compiled!
const attrSubRefs = [];
for (const id of [...collectedIds]) {
  const fac = allSkillsByFac.get(id);
  const r = pcSkRaw.get(id);
  const luaTbl = luaTables[fac.key];
  for (let i = 1; i <= 20; i++) {
    const attrKey = (r[si("LvlSetting" + i)] || "").trim();
    const luaKey = (r[si("LvlData" + i)] || "").trim();
    if (!attrKey || !luaKey || !["autoattackskill", "autoreplyskill", "autocastskill", "autorescueskill"].includes(attrKey)) continue;
    const spec = luaTbl[luaKey]?.[attrKey];
    if (Array.isArray(spec)) {
      const vals = lib.evalAttrLevels(spec, 5);
      const subId = Math.floor((vals[0]?.[0] || 0) / 256);
      if (subId > 0 && pcSkRaw.has(subId)) attrSubRefs.push([subId, fac]);
    }
  }
}
for (const [subId, fac] of attrSubRefs) enqueue(subId, fac);

// Compile all collected skill IDs
const sortedIds = [...collectedIds].sort((a, b) => a - b);
for (const id of sortedIds) {
  const fac = allSkillsByFac.get(id);
  const c = pcSkRaw.get(id);
  const cu = pcSkUtf.get(id) || c;
  const num = (col, def = 0) => { const idx = si(col); return idx >= 0 && c[idx] !== "" && c[idx] != null ? parseInt(c[idx], 10) || 0 : def; };
  const str = (col) => { const idx = si(col); return idx >= 0 ? (c[idx] || "").trim() : ""; };
  const strUtf = (col) => { const idx = si(col); return idx >= 0 ? (cu[idx] || "").trim() : ""; };
  const luaTbl = luaTables[fac.key];

  const req = Math.max(0, num("ReqLevel", 0));
  const max = Math.max(1, num("MaxLevel", 20));
  const evalMax = max + 10;
  const style = num("SkillStyle", 0);
  const eqt = num("EqtLimit", -2);
  const phys = num("IsPhysical", 0);
  const exp = num("IsExpSkill", 0);
  const aura = num("IsAura", 0);
  const lr = num("LRSkill", style === 3 ? 3 : 0);
  const name = CLEAN_NAMES[id] || strUtf("SkillName") || `Kỹ năng #${id}`;
  const rawDesc = strUtf("SkillDesc").replace(/<enter>/gi, "\n");
  const prop = strUtf("Property") || (style === 3 ? "Hỗ trợ bị động" : style === 2 ? "Hỗ trợ chủ động" : phys ? "Công kích ngoại công" : "Công kích nội công");

  // Build lv map from LvlSetting1..20 / LvlData1..20
  const lv = {};
  const luaKeys = new Set();
  for (let i = 1; i <= 20; i++) {
    const attrKey = str("LvlSetting" + i);
    const luaKey = str("LvlData" + i);
    if (!attrKey || !luaKey) continue;
    luaKeys.add(luaKey);
    const tbl = luaTbl[luaKey];
    if (!tbl || !tbl[attrKey]) continue;
    const vals = lib.evalAttrLevels(tbl[attrKey], evalMax);
    if (vals.length) lv[attrKey] = vals;
  }
  // Also import any real numeric attribute present in referenced Lua skill tables
  // (recovers Skills.txt _v/_p naming mismatches such as 2137 addlightingmagic_p, 2123 addlightingmagic_v, 1965 sorbdamage_p)
  const SKIP_EXTRA_ATTR = /^(cost_sp|special_point_base|special_point_add)$/;
  for (const luaKey of luaKeys) {
    const tbl = luaTbl[luaKey];
    if (!tbl) continue;
    for (const [ak, spec] of Object.entries(tbl)) {
      if (lv[ak] || SKIP_EXTRA_ATTR.test(ak)) continue;
      if (!spec || typeof spec !== "object") continue;
      const vals = lib.evalAttrLevels(spec, evalMax);
      if (vals.length) lv[ak] = vals;
    }
  }
  // Drop cost_sp / special_point_base / special_point_add gating per XOYO/JXRUST decision
  // (keep metadata intact? No, drop cost_sp so vocong never blocks casting waiting for Nộ/Âm Luật!)
  delete lv.cost_sp;
  delete lv.special_point_base;
  delete lv.special_point_add;

  // Normalize series: match faction XOYO series for active attack skills, -1 for passive/neutral
  let series = num("Series", fac.series);
  if (style === 3) series = -1;
  else if (series !== fac.series) series = fac.series;

  const startId = num("StartSkillId", 0);
  const flyId = num("FlySkillId", 0);
  const colId = num("CollidSkillId", 0);
  const vanId = num("VanishedSkillId", 0);
  const childId = num("ChildSkillId", 0);
  const isSelfBuff = style === 2 && !num("TargetEnemy", 0);
  const tgt = {
    only: num("TargetOnly", 0),
    enemy: num("TargetEnemy", style === 0 ? 1 : 0),
    ally: num("TargetAlly", 0),
    self: num("TargetSelf", isSelfBuff ? 1 : 0),
  };

  let form = num("MisslesForm", style === 3 ? 7 : 1);
  let numMis = Math.max(0, num("ChildSkillNum", style === 0 ? 1 : 0));
  let gen = num("MslsGenerate", 0);
  let genData = num("MslsGenerateData", 0);
  let p1 = num("Param1", 0), p2 = num("Param2", 0);
  let tpc = num("TimePerCast", 0);
  const tpcHorse = num("TimePerCastOnHorse", 0);
  const radius = Math.max(0, num("AttackRadius", style === 0 ? 400 : 0));
  const wait = num("WaitTime", 0);

  // Yangmen 2818 Bá Vương Tường Phượng fan-spread homing
  if (id === 2818) {
    form = 2;
    if (numMis < 4) numMis = 5;
  }

  skData.skills[id] = {
    id,
    n: name,
    prop,
    desc: rawDesc,
    series,
    req,
    max,
    style,
    attrib: num("Attrib", style === 3 ? 504 : 501),
    eqt,
    horse: num("HorseLimit", 0),
    melee: num("IsMelee", 0),
    phys,
    aura,
    radius,
    anim: num("CharAnimId", style === 3 ? 14 : 10),
    wait,
    target: tgt,
    missileN: numMis,
    missileLevel: num("ChildSkillLevel", -1),
    base: num("BaseSkill", style === 0 ? 1 : 0),
    exp,
    cost: { type: num("SkillCostType", 0), v: num("CostValue", 0) },
    state: num("StateSpecialId", 0),
    sub: { child: childId, start: startId, fly: flyId, collide: colId, vanish: vanId },
    script: `\\script\\skill\\${fac.luaFile}`,
    lv,
    lvKeys: Object.keys(lv),
  };

  if (learnableSet.has(id)) {
    tipData.names = tipData.names || {};
    tipData.desc = tipData.desc || {};
    tipData.names[id] = name;
    tipData.desc[id] = rawDesc;
  }

  const ev = {};
  if (startId && collectedIds.has(startId)) ev.start = startId;
  if (flyId && collectedIds.has(flyId)) ev.fly = flyId;
  if (colId && collectedIds.has(colId)) ev.collide = colId;
  if (vanId && collectedIds.has(vanId)) ev.vanish = vanId;

  let mis = 0, kid = 0;
  if (style === 0 && childId && pcMiRaw.has(childId)) {
    mis = childId;
    compileMissile(mis, midForce(mis));
  } else if (style === 1 && childId && pcSkRaw.has(childId)) {
    kid = childId;
  } else if (childId && style !== 3 && !isSelfBuff) {
    if (pcMiRaw.has(childId)) { mis = childId; compileMissile(mis, midForce(mis)); }
    else if (pcSkRaw.has(childId)) kid = childId;
  }

  const pre = ensureSprRaw(str("PreCastSpr"));
  const flyT = num("FlyEventTime", 0);
  vc.sk[id] = {
    n: name,
    style,
    form,
    gen,
    genData,
    ...(mis ? { mis } : {}),
    ...(kid ? { kid } : {}),
    num: Math.max(style === 0 ? 1 : 0, numMis),
    kidLv: num("ChildSkillLevel", -1),
    base: num("BaseSkill", style === 0 ? 1 : 0),
    anim: num("CharAnimId", style === 3 ? 14 : 10),
    melee: num("IsMelee", 0),
    wait,
    tpc,
    ...(tpcHorse ? { tpcHorse } : {}),
    ...(flyT > 0 ? { flyT } : {}),
    radius,
    useAR: num("IsUseAR", 0),
    byMis: num("ByMissle", style === 0 ? 1 : 0),
    lr,
    aura,
    shadow: num("MaxShadowNum", 0),
    ev,
    evLv: num("EventSkillLevel", 0),
    doHurt: num("DoHurt", 0),
    p: [p1, p2],
    tgt,
    phys,
    series,
    pre: pre || null,
    snd: [null, null],
    state: num("StateSpecialId", 0),
  };

  // Extract icon PNG for learnable skills
  const iconSpr = str("SkillIcon");
  if (iconSpr && learnableSet.has(id)) {
    const buf = lib.readSprCascade(paks, Buffer.from(iconSpr, "latin1"));
    const png = lib.sprFrame0ToPng(buf);
    if (png) {
      const fn = `${fac.prefix}_${id}.png`;
      fs.writeFileSync(path.join(ICON_DIR, fn), png);
      iconData.skills[String(id)] = `skill/${fn}`;
      iconsOk++;
    } else {
      iconMiss.push(`${id}:${fac.key}`);
    }
  }
  skCompiled++;
}

function midForce(mid) {
  return mid >= 500;
}

// Import missing StateSpecialId entries (e.g. 234, 238, 240, 243, 322, 323, 330) from JXRUST 状态图形对照表.txt
const cli = lib.openGoi(path.join(lib.JXRUST_ROOT, "goi/client-1.goi"));
const stRows = lib.parseTsvBuf(cli.readByGb("\\Settings\\npcres\\状态图形对照表.txt"), "latin1");
let stAdded = 0;
vc.st = vc.st || {};
for (const id of sortedIds) {
  const stId = vc.sk[id]?.state | 0;
  if (!stId || vc.st[stId]) continue;
  const r = stRows[stId];
  if (!r || !r[1]) continue;
  const h = ensureSprRaw(r[1]);
  if (!h) continue;
  const partRaw = lib.decodeGb18030(Buffer.from(r[2] || "", "latin1"));
  const part = /Head|头顶/i.test(partRaw) ? "Head" : /Foot|脚底/i.test(partRaw) ? "Foot" : "Body";
  vc.st[stId] = {
    spr: h,
    part,
    n: parseInt(r[6], 10) || vc.spr[h].n,
    dirs: Math.max(1, parseInt(r[7], 10) || 1),
    behind: [parseInt(r[4], 10) || 0, parseInt(r[5], 10) || 0],
  };
  stAdded++;
}
console.log(`  State VFX entries added to vc.st: ${stAdded}`);

// Attach visible VFX sprites to empty Dương Môn / Vũ Hồn sub-missiles & extend ultra-short lifetimes.
// Note: 537 (2806 Huyễn Thần Quyết emitter) MUST stay invisible and follow the caster (followCaster=1):
// hero already glows with state 330 (huanshenjue.spr), and fly:2833 (538) fires 10 golden arrows from hero's live position.
if (vc.mi[537]) {
  vc.mi[537].followCaster = 1;
  vc.mi[537].colVanish = 0;
  vc.mi[537].a = [null, null, null, null];
}
// Dương Môn 2805/2823 Long Diệu Xung Phong: dùng được cả đi bộ lẫn cưỡi ngựa + bóng mờ khi lướt
for (const id of [2805, 2823]) {
  if (skData.skills[id]) skData.skills[id].horse = 0;
}
if (vc.sk[2805]) vc.sk[2805].shadow = 1;
// Dương Môn 2830 (bùa phụ Ngạo Huyết Chiến Ý TT): bỏ autoattackskill trùng lặp (đã thuộc bị động 2822)
if (skData.skills[2830]?.lv?.autoattackskill) {
  delete skData.skills[2830].lv.autoattackskill;
  if (Array.isArray(skData.skills[2830].lvKeys)) skData.skills[2830].lvKeys = skData.skills[2830].lvKeys.filter((k) => k !== "autoattackskill");
}
// Dương Môn 538 (Huyễn Thần Quyết Liên kích): khớp JXRUST IsDamageFriend=0
if (vc.mi[538]) vc.mi[538].friend = 0;
// Dương Môn 531/532 (Long Cương Quyết): không mất sớm khi quái đứng sát, đủ thời gian nổ vùng dmgR=7
for (const mid of [531, 532]) {
  if (vc.mi[mid]) { vc.mi[mid].colVanish = 0; vc.mi[mid].life = Math.max(vc.mi[mid].life || 0, 12); }
}
const hasAnyAnim = (mi) => mi && Array.isArray(mi.a) && (mi.a[0] || mi.a[1]);
for (const [dstId, srcId, patchCol, minLife] of [
  [532, 529, false, 0],
  [538, 539, true, 0],
  [531, 529, false, 12],
]) {
  const dst = vc.mi[dstId], src = vc.mi[srcId];
  if (dst && src && !hasAnyAnim(dst) && src.a?.some(Boolean)) {
    dst.a = src.a.map((x) => (x ? { ...x } : null));
    if (patchCol) dst.colVanish = 0;
    if (minLife) dst.life = Math.max(dst.life || 0, minLife);
  }
}
if (vc.mi[528] && vc.mi[529]?.a?.[1] && !vc.mi[528].a?.[1]) {
  vc.mi[528].a[1] = { ...vc.mi[529].a[1] };
  vc.mi[528].life = Math.max(vc.mi[528].life || 0, 10);
}
if (vc.mi[576] && vc.mi[576].a?.[3] && !vc.mi[576].a?.[1]) {
  vc.mi[576].a[1] = { ...vc.mi[576].a[3] };
}
for (const mid of [578, 579, 580]) {
  if (vc.mi[mid]) vc.mi[mid].life = Math.max(vc.mi[mid].life || 0, 10);
}
if (skData.skills[1967]?.lv?.missle_lifetime_v) {
  skData.skills[1967].lv.missle_lifetime_v = skData.skills[1967].lv.missle_lifetime_v.map(() => [12, 0, 0]);
}
if (skData.skills[1967]?.lv?.skill_attackradius) {
  skData.skills[1967].lv.skill_attackradius = skData.skills[1967].lv.skill_attackradius.map(() => [260, 0, 0]);
  skData.skills[1967].radius = 260;
}
if (vc.mi[540]) {
  vc.mi[540].range = 1; vc.mi[540].colR = 3; vc.mi[540].colVanish = 0; vc.mi[540].loop = 0;
  vc.mi[540].life = Math.max(vc.mi[540].life || 0, 12);
  if (vc.mi[540].a?.[1]) vc.mi[540].a[1].interval = 1;
}
if (skData.skills[1963]?.lv?.missle_lifetime_v) {
  skData.skills[1963].lv.missle_lifetime_v = skData.skills[1963].lv.missle_lifetime_v.map(() => [10, 0, 0]);
}
if (skData.skills[1963]?.lv?.skill_attackradius) {
  skData.skills[1963].lv.skill_attackradius = skData.skills[1963].lv.skill_attackradius.map(() => [180, 0, 0]);
  skData.skills[1963].radius = 180;
}
if (vc.mi[523]) {
  vc.mi[523].range = 1;
  if (vc.mi[523].a?.[1]) vc.mi[523].a[1].interval = 1;
}
if (vc.mi[543]) { vc.mi[543].life = 20; vc.mi[543].loop = 0; }
if (vc.mi[541]) { vc.mi[541].range = 1; vc.mi[541].colR = 2; vc.mi[541].life = 12; }
if (vc.mi[542]) { vc.mi[542].range = 1; }
if (vc.spr["67b5fc4cf5"]) { vc.spr["67b5fc4cf5"].cx = 69; vc.spr["67b5fc4cf5"].cy = 60; }
if (skData.skills[1971]?.lv?.lifemax_p && skData.skills[1971]?.lv?.lifemax_yan_p) {
  delete skData.skills[1971].lv.lifemax_p;
  if (Array.isArray(skData.skills[1971].lvKeys)) skData.skills[1971].lvKeys = skData.skills[1971].lvKeys.filter((k) => k !== "lifemax_p");
}
// v38 3-faction overrides (Vũ Hồn Đao, Tiêu Dao Cầm, Dương Môn Cung/Thương, exact-dupe cleanup)
if (vc.mi[580]) { vc.mi[580].loop = 0; if (vc.mi[580].a?.[1]) vc.mi[580].a[1].interval = 1; }
if (vc.mi[575]) { vc.mi[575].loop = 0; vc.mi[575].life = 20; }
for (const mid of [645, 647, 536, 529, 538]) if (vc.mi[mid]) vc.mi[mid].range = 1;
if (vc.spr["1247988a5c"]) { vc.spr["1247988a5c"].cx = 160; vc.spr["1247988a5c"].cy = 160; }
for (const [id, bk, yk] of [[1980,"attackspeed_v","attackspeed_yan_v"],[1982,"fasthitrecover_v","fasthitrecover_yan_v"],[1970,"attackspeed_v","attackspeed_yan_v"],[1970,"castspeed_v","castspeed_yan_v"],[2122,"lifemax_v","lifemax_yan_v"],[2123,"lifemax_p","lifemax_yan_p"]]) {
  const s = skData.skills[id];
  if (s?.lv?.[bk] && s?.lv?.[yk] && JSON.stringify(s.lv[bk]) === JSON.stringify(s.lv[yk])) {
    delete s.lv[bk];
    if (Array.isArray(s.lvKeys)) s.lvKeys = s.lvKeys.filter((k) => k !== bk);
  }
}

// Update tip.learn & tooltip templates
tipData.learn = Array.from(new Set([...(tipData.learn || []).map(Number), ...learnableSet]));
tipData.magic = tipData.magic || {};
tipData.magic.addphysicsmagic_p = "Vật công nội công: #d1+%";
tipData.magic.addlightingmagic_p = "Lôi sát nội công: #d1+%";
tipData.magic.addcoldmagic_p = "Băng sát nội công: #d1+%";
tipData.magic.addfiremagic_p = "Hỏa sát nội công: #d1+%";
tipData.magic.addpoisonmagic_p = "Độc sát nội công: #d1+%";
tipData.magic.add_damage_p = "Tăng sát thương kỹ năng: #d1+%";
tipData.magic.autocastskill = "Mỗi <color=orange>#d8-<color> giây tự động thi triển <color=water>#l4-<color> cấp <color=orange>#d7-";
tipData.magic.enhancehit_effect = "Sát thương trọng kích: #d1+%";
tipData.magic.returnres_p = "Kháng phản đòn: #d1+%";

// Upsert factions 11, 12, 13 in skills.json
for (const f of FACTIONS) {
  const entry = {
    id: f.id,
    key: f.key,
    n: f.n,
    series: f.series,
    skills: f.learnable,
    camp: f.camp,
    campVi: f.campVi,
    tiers: f.tiers,
    books: f.books,
  };
  const idx = skData.factions.findIndex((x) => x.id === f.id || x.key === f.key);
  if (idx >= 0) skData.factions[idx] = entry;
  else skData.factions.push(entry);
}
skData.factions.sort((a, b) => a.id - b.id);

// ---- 6. Luyện kỹ năng curves from magic_level_exp.txt + 9-luyen-chieu.tsv ----
const mleRows = lib.parseTsvBuf(srv.read("\\settings\\npc\\player\\magic_level_exp.txt"), "latin1");
lib.applyTsvPatches(mleRows, /magic_level_exp\.txt$/i, ["9-luyen-chieu.tsv"]);
lknData.ky = lknData.ky || {};
lknData.ten = lknData.ten || {};
let lknCount = 0;
for (let i = 1; i < mleRows.length; i++) {
  const r = mleRows[i];
  const id = parseInt(r?.[0], 10);
  if (!id || !collectedIds.has(id)) continue;
  const curve = [];
  for (let c = 3; c < r.length; c++) {
    const v = parseInt(r[c], 10);
    if (!Number.isFinite(v) || v <= 0) break;
    curve.push(v);
  }
  if (curve.length) {
    lknData.ky[String(id)] = curve;
    lknData.ten[String(id)] = skData.skills[id]?.n || `Kỹ năng #${id}`;
    lknCount++;
  }
}
// Ensure 2822 (Dương Môn 120x Ngạo Huyết Chiến Ý) has the standard 120x curve if not listed separately
if (!lknData.ky["2822"] && lknData.ky["1984"]) {
  lknData.ky["2822"] = [...lknData.ky["1984"]];
  lknData.ten["2822"] = skData.skills[2822]?.n || "Ngạo Huyết Chiến Ý";
  lknCount++;
}

// ---- 7. Kỳ Trân Các: skill books 90 / 120 / 150 for 3 sects ----
const biKipTab = ktcData.the && ktcData.the.find((t) => /bí kíp/i.test(t.n || ""));
let booksAdded = 0;
for (const f of FACTIONS) {
  for (const [bk, name, chieu, cap, gia, intro] of f.bookItems) {
    ktcData.items[bk] = {
      n: name,
      intro,
      ic: "item/questkey/obj_item_lection.png",
      c: [1, 1],
      o: 341,
      ktc: 1,
      dung: { loai: "sach", chieu, lv: 1, phai: f.id, cap },
    };
    if (biKipTab && !biKipTab.hang.some((x) => x.k === bk)) {
      const trIdx = biKipTab.hang.findIndex((x) => x.trangMoi);
      if (trIdx >= 0) biKipTab.hang.splice(trIdx, 0, { k: bk, gia });
      else biKipTab.hang.push({ k: bk, gia });
    }
    booksAdded++;
  }
}

// ---- 8. NPC dialogs + Ba Lăng Huyện (map 53) tiếp dẫn NPCs ----
const SER_NAME = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];
const allNpcKeys = [...Object.keys(dlgData.npcs), ...FACTIONS.map((f) => f.key)];
const uniqNpcKeys = Array.from(new Set(allNpcKeys));
for (const f of FACTIONS) {
  const other = {};
  const nodes = {
    "eligible:default_talk": { t: "talk", text: [f.talkIntro], next: "eligible:enroll_select" },
    "eligible:enroll_select": {
      t: "say",
      text: [`Các hạ có muốn bái nhập ${f.n} của chúng ta không?`],
      opts: [[`Gia nhập ${f.n}`, "eligible:go"], ["Để ta suy nghĩ kỹ lại xem", ""]],
    },
    "eligible:go": {
      t: "act",
      acts: [
        ["SetRevPos", 53, 19],
        ["SetFaction", f.key],
        ["SetCamp", f.camp],
        ["SetCurCamp", f.camp],
        ["SetRank", 31],
        ["learn", 10],
        ["Msg2Player", f.talkJoinMsg],
        ["AddNote", `gia nhập ${f.n}`],
        ["Msg2Faction", f.key, `{TEN} từ hôm nay gia nhập ${f.n}. Xin bái kiến các vị sư huynh sư tỷ!`, "{TEN}"],
      ],
    },
    "low:default_talk": { t: "talk", text: [`Các hạ tuy có tư chất hệ ${SER_NAME[f.series]}, nhưng hãy rèn luyện đạt cấp 10 rồi quay lại bái nhập ${f.n}.`], next: "" },
    "otherSeries:default_talk": { t: "talk", text: [`${f.n} ta chỉ thu nạp đệ tử mang ngũ hành hệ ${SER_NAME[f.series]}. (Nếu muốn đổi sang ${f.n}, hãy dùng Tín vật môn phái tại Lãnh Ngạo Thần.)`], next: "" },
    "member:default_talk": { t: "say", text: [f.talkMember], opts: [["Nhờ sư huynh chỉ điểm thêm", ""], ["Cáo từ", ""]] },
  };
  for (const ok of uniqNpcKeys) {
    if (ok === f.key) continue;
    other[ok] = `o_${ok}:default_talk`;
    nodes[`o_${ok}:default_talk`] = { t: "talk", text: [f.talkOther], next: "" };
    const nObj = dlgData.npcs[ok];
    if (nObj && nObj.cases && nObj.cases.other) {
      nObj.cases.other[f.key] = `o_${f.key}:default_talk`;
      nObj.nodes[`o_${f.key}:default_talk`] = { t: "talk", text: [f.talkFromOther], next: "" };
    }
  }
  dlgData.npcs[f.key] = {
    fac: f.id,
    name: f.npcName,
    tpl: f.npcTpl,
    res: f.npcRes,
    kind: 3,
    tplName: `Đệ tử ${f.n}`,
    cases: { eligible: "eligible:default_talk", low: "low:default_talk", otherSeries: "otherSeries:default_talk", member: "member:default_talk", other },
    nodes,
  };
}

npcThem.maps = npcThem.maps || {};
const newKeys = new Set(FACTIONS.map((f) => f.key));
npcThem.maps["53"] = (npcThem.maps["53"] || []).filter((n) => n && !newKeys.has(n.dlg));
for (const f of FACTIONS) {
  npcThem.maps["53"].push({ tpl: f.npcTpl, res: f.npcRes, name: f.npcName, x: f.npcX, y: f.npcY, dlg: f.key, kind: "talk" });
}

// ---- 9. Save JSONs ----
fs.writeFileSync(SK_JSON, JSON.stringify(skData), "utf8");
fs.writeFileSync(TIP_JSON, JSON.stringify(tipData), "utf8");
fs.writeFileSync(VC_JSON, JSON.stringify(vc), "utf8");
fs.writeFileSync(ICON_JSON, JSON.stringify(iconData), "utf8");
fs.writeFileSync(LKN_JSON, JSON.stringify(lknData), "utf8");
fs.writeFileSync(KTC_JSON, JSON.stringify(ktcData), "utf8");
fs.writeFileSync(DLG_JSON, JSON.stringify(dlgData), "utf8");
fs.writeFileSync(NPCTHEM_JSON, JSON.stringify(npcThem), "utf8");

lib.closePaks(paks);
console.log("\n=== 3-Factions Skills Extraction Complete ===");
console.log(`  Factions: ${FACTIONS.map((f) => `${f.id}:${f.key}(learn=${f.learnable.length})`).join(", ")}`);
console.log(`  Total skills compiled: ${skCompiled} (learnable=${learnableSet.size})`);
console.log(`  Missiles added/updated: ${miAdded}`);
console.log(`  Missile SPRs added: ${sprAdded}, reused: ${sprReused}, missing: ${sprMissing.length}`);
console.log(`  Icons PNG extracted: ${iconsOk}/${learnableSet.size}, missing: ${iconMiss.length}`);
if (iconMiss.length) console.log("  Missing icons:", iconMiss);
console.log(`  luyen-ky-nang curves added: ${lknCount}`);
console.log(`  ky-tran-cac books added: ${booksAdded}`);
