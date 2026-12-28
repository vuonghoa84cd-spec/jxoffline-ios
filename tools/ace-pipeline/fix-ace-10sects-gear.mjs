// Kiểm toán & sửa lỗi trang bị toàn bộ 10 phái cũ (0..9) + giữ nguyên bản sửa Hoa Sơn (10):
//   1. Sửa toàn bộ thuộc tính ma pháp bị map nhầm t168..t172 (nội sát 5 hệ -> *skill_v):
//        metalskill_v (t168 内普伤) -> addphysicsmagic_v
//        woodskill_v  (t169 内冰伤) -> addcoldmagic_v
//        waterskill_v (t170 内火伤) -> addfiremagic_v
//        fireskill_v  (t171 内电伤) -> addlightingmagic_v
//        earthskill_v (t172 内毒伤) -> addpoisonmagic_v
//   2. Bổ sung hào quang vũ khí (haoQuang m & f) trong jxchar-xoyo.json cho toàn bộ vũ khí cận chiến
//      XOYO (5106, 5123..5125, 5136..5158 Tinh Sương, 5161..5186 Nguyệt Khuyết, 5193..5201 Nhật Diệu)
//      đang thiếu cả rweaponFx lẫn haoQuang.
//   3. Khôi phục nhẫn thứ 2 (Hạ Giới, t === 3) bị thiếu trong ace.suites[sk].items cho các bộ 2 nhẫn
//      của 10 phái cũ để tooltip bộ & GM Tools hiển thị đủ 10/10 món.
// Chạy: node tools/ace-pipeline/fix-ace-10sects-gear.mjs (idempotent)

import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/PROJECT/JXOFFLINE";
const ACE_JSON = path.join(ROOT, "assets/data/ace-items.json");
const XOYO_JSON = path.join(ROOT, "assets/web/jxchar/jxchar-xoyo.json");

const ace = JSON.parse(fs.readFileSync(ACE_JSON, "utf8"));
const xoyo = JSON.parse(fs.readFileSync(XOYO_JSON, "utf8"));

// ---- 1. Sửa map nhầm 5 thuộc tính nội sát t168..t172 ----
const REMAP = {
  metalskill_v: "addphysicsmagic_v",
  woodskill_v: "addcoldmagic_v",
  waterskill_v: "addfiremagic_v",
  fireskill_v: "addlightingmagic_v",
  earthskill_v: "addpoisonmagic_v",
};
const remappedCounts = {};
let itemsTouched = 0;
for (const it of Object.values(ace.items || {})) {
  if (!it || !Array.isArray(it.magic)) continue;
  let changed = false;
  for (const m of it.magic) {
    const newKey = REMAP[m[0]];
    if (!newKey) continue;
    // Chỉ remap nội sát (>= 5 điểm); nếu thực sự có +1..+3 kỹ năng thì giữ nguyên
    const maxMag = Math.max(Math.abs(m[1] || 0), Math.abs(m[2] || 0), Math.abs(m[3] || 0));
    if (maxMag >= 5) {
      remappedCounts[m[0]] = (remappedCounts[m[0]] || 0) + 1;
      m[0] = newKey;
      changed = true;
    }
  }
  if (changed) itemsTouched++;
}

// ---- 2. Bổ sung hào quang vũ khí XOYO thiếu rweaponFx & haoQuang ----
const TPL_BY_WA = {
  1: 45,  // triền thủ / quyền
  2: 58,  // kiếm
  5: 53,  // đao
  8: 51,  // thương
  11: 49, // côn / bổng
  14: 58, // song đao
  17: 61, // chùy
};
function glowColorForXh(xh) {
  if (xh <= 5109) return 0xff4000; // Minh Phụng (đỏ cam)
  if (xh <= 5135) return 0xffc020; // Đằng Long (vàng kim)
  if (xh <= 5160) return 0x66ddff; // Tinh Sương (lam băng)
  if (xh <= 5188) return 0xb98cff; // Nguyệt Khuyết (tím ánh trăng)
  return 0xffd54a;                 // Nhật Diệu (vàng rực)
}

const candidateXhs = [
  5106, 5123, 5124, 5125,
  5136, 5137, 5138, 5139, 5140, 5141, 5142, 5143, 5144, 5145, 5146, 5147, 5148, 5149, 5150, 5151, 5152, 5153, 5154, 5157, 5158,
  5161, 5168, 5171, 5173, 5174, 5175, 5176, 5186,
  5193, 5196, 5198, 5199, 5200, 5201,
];
let glowAdded = 0;
for (const xh of candidateXhs) {
  const k = String(xh);
  const wA = xoyo.wAssoc && xoyo.wAssoc[k];
  const tpl = TPL_BY_WA[wA];
  if (!tpl) continue; // skip ám khí (wA=20)
  const col = glowColorForXh(xh);
  for (const sx of ["m", "f"]) {
    const hasWpn = !!(xoyo.sex[sx].rows.rweapon && xoyo.sex[sx].rows.rweapon[k]);
    const hasFx = !!(xoyo.sex[sx].rows.rweaponFx && xoyo.sex[sx].rows.rweaponFx[k]);
    xoyo.haoQuang[sx] = xoyo.haoQuang[sx] || {};
    if (hasWpn && !hasFx && !xoyo.haoQuang[sx][k]) {
      xoyo.haoQuang[sx][k] = [tpl, col];
      glowAdded++;
    }
  }
}

// ---- 3. Khôi phục nhẫn thứ 2 (t === 3) bị thiếu trong ace.suites[sk].items ----
const BAD_RING_PREFIX = /^\[(Định thời|Hạn Thời|Liên đấu|Hoàn Mỹ|Cực phẩm|Tinh Chế|Phỏng chế|Giờ Ngọ|Tống Kim|Hạn chế thời gian|Không hạn chế)/i;
const cleanSetPart = (s) => String(s || "").replace(/^\[[^\]]+\]\s*/, "").replace(/^Đồ phổ Hoàng Kim\s*-\s*/i, "").trim();
const idNumOf = (k) => Number(String(k || "").split(":").pop()) || 0;

const bySuite = new Map();
for (const x of Object.values(ace.items || {})) {
  if (!x || !x.suiteKey) continue;
  let arr = bySuite.get(x.suiteKey);
  if (!arr) { arr = []; bySuite.set(x.suiteKey, arr); }
  arr.push(x);
}

let ringsRestored = 0;
for (const [sk, su] of Object.entries(ace.suites || {})) {
  if (!su || !Array.isArray(su.items)) continue;
  const list = su.items.map((o) => ace.items[o.k]).filter(Boolean);
  const rings = list.filter((x) => x.t === 3);
  if (rings.length !== 1) continue;
  const r0 = rings[0];
  const r0Clean = cleanSetPart(r0.n).toLowerCase();
  const baseIsBad = BAD_RING_PREFIX.test(String(r0.n || ""));
  const r0Id = idNumOf(r0.k);
  const cands = (bySuite.get(sk) || []).filter((x) =>
    x.t === 3 && x.k !== r0.k && x.gr === r0.gr &&
    (baseIsBad || !BAD_RING_PREFIX.test(String(x.n || ""))) &&
    cleanSetPart(x.n).toLowerCase() !== r0Clean
  );
  if (!cands.length) continue;
  cands.sort((a, b) => Math.abs(idNumOf(a.k) - r0Id) - Math.abs(idNumOf(b.k) - r0Id));
  const r2 = cands[0];
  su.items.push({ k: r2.k, n: r2.n, t: r2.t });
  ringsRestored++;
}

fs.writeFileSync(ACE_JSON, JSON.stringify(ace), "utf8");
fs.writeFileSync(XOYO_JSON, JSON.stringify(xoyo), "utf8");

console.log("10-sect gear fix complete!");
console.log(`  Items with inner elemental magic fixed: ${itemsTouched}`);
console.log("  Remapped counts:", remappedCounts);
console.log(`  Weapon haoQuang entries added (M+F): ${glowAdded}`);
console.log(`  2nd rings restored into ace.suites: ${ringsRestored}`);
