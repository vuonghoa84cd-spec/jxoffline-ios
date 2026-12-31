// Kho đồ dùng chung (assets/web/item — tools/build-item-pack.mjs) + bảng đồ client (assets/data/do-goc.json — cong-cu/dung-do-goc.js) +
// đổi tên "kỹ năng hệ X" -> sát thương nội công (assets/data/attr.json serDmg). Nạp 1 lần lúc khởi động (main.js boot): chỉ số nhân vật
// cần đồ đang mặc. Câu chữ ô xem món: src/game/itemtip.js.
//   await ItemDB.load(); ItemDB.item(k); ItemDB.base(k); await ItemDB.text(k) -> [cơ bản, thuộc tính, yêu cầu] (công cụ thử)
// Món (từ 25/10, máy chủ quyết — may-chu/do.js): { u, k, s, d, m } — u = mã món trong nhân vật, k = khóa kho đồ, s = ngũ hành món,
// d = [[khóa thuộc tính client, số], …] theo vị trí dòng (bảng client magicattrib.txt; dòng 2, 4, 6 là dòng ẩn — soKich), m = cấp quái
// đã rơi ra món. ItemDB.base(k) = bảng đồ client (do-goc.json: cấp đồ cl, câu mô tả, thuộc tính cơ bản, yêu cầu).
// hero.equip = { ô: món }, hero.bag = [món], hero.looks = kiểu dáng các
// món đang mặc (src/char/jx-char.js NONE khi trống), hero.ranged = đang cầm ám khí (món loại 1 "Vũ khí tầm xa" — đòn thường bắn đạn bay
// tầm 320, src/game/world.js). Mặc / tháo / bán: hỏi máy chủ (main.js doItem); wear / unwear ở đây chỉ còn cho công cụ thử.
// Thuốc (25/10): món { u, k: "potion:<dòng>", n: số bình } — bảng assets/data/thuoc.json (cong-cu/dung-thuoc.js): ItemDB.item(k) =
// { n, intro, ic, c, gia, hp: [hồi mỗi nửa giây, số lần], mp, thuoc: 1 }; ItemDB.shops[Sale của script NPC] = hàng của cửa hàng.

const BASE = "assets/web/item/";
// Hình dự phòng (rà soát 13/12): ~560 món ACEV5 chỉ có icon dạng "spr:..." chưa đổi ra PNG -> trước đây ô túi / cửa hàng hiện ảnh vỡ và
// trình duyệt gọi 404 liên tục. Giờ: icon "spr:" dùng hình "?" của client; ảnh icon nào tải lỗi cũng tự đổi sang hình này (1 lần).
export const ICON_THIEU = "item/unknownitem.png";
if (typeof document !== "undefined" && !globalThis.__vlIconDp) {
  globalThis.__vlIconDp = 1;
  document.addEventListener("error", (e) => {
    const t = e.target;
    if (t && t.tagName === "IMG" && !t.dataset.dp && /\/assets\/web\/icon\//.test(t.src) && !t.src.endsWith(ICON_THIEU)) { t.dataset.dp = "1"; t.src = "assets/web/icon/" + ICON_THIEU; }
  }, true);
}
// loại món (cột 2 bảng đồ client, items.json types) -> ô trang bị của trang Trang bị (玩家装备与人物状态_装备.ini)
export const SLOT_OF = { 0: "Weapon", 1: "Weapon", 2: "Cloth", 3: "Ring1", 4: "Necklace", 5: "Shoes", 6: "Sash", 7: "Cap", 8: "Bangle", 9: "Pendant", 10: "Horse", 11: "Mask", 12: "Mantle", 13: "Signet", 14: "Shipin", 15: "Shipin" };
export const GROUP_COL = {
  "Đồ xanh": "#8fb8ff", "Đồ tím": "#d88cff", "Hoàng Kim": "#ffd54a", "Hoàng Kim môn phái": "#ffd54a",
  "Bạch Kim": "#8ef4ff", "Tuyệt Đỉnh": "#ff6a45", "Ấn": "#ffd54a", "Phi Phong": "#ffd54a",
  "Trang Sức": "#ffd54a", "Mặt Nạ": "#ffd54a", "Ngựa": "#ffe082", "Vật phẩm": "#b8f2b0",
};
const ACE_GROUP_NAME = {
  hk: "Hoàng Kim", hkmp: "Hoàng Kim môn phái", bachkim: "Bạch Kim", tuyetdinh: "Tuyệt Đỉnh",
  an: "Ấn", phiphong: "Phi Phong", trangsuc: "Trang Sức", matna: "Mặt Nạ", ngua: "Ngựa", vp: "Vật phẩm",
};
const WHITE = "#ffffff";
// dòng xanh (khóa thuộc tính client) -> chỉ số cộng (equipStats). Anh 30/10 "các dòng chỉ số của đồ xanh đều phải có tác dụng như client":
// cả 41 loại dòng của đồ S1 (dong-xanh.json) đều có tác dụng theo engine (KNpcAttribModify): hồi nội lực / thể lực mỗi nửa giây, hút sinh lực /
// nội lực chỉ ở đòn ngoại công (hutSinh / hutNoi), "Kỹ năng hệ X" hiện là sát thương nội công (MAGIC_LINE — cộng vào chiêu nội công), chuyển
// hóa sát thương thành nội lực (World.hit), độc của đồ mất dần theo nhịp (World.docDon), không thể phá hủy (máy chủ may-chu/do.js hao).
const STAT_LINE = { lifemax_v: "life", lifemax_yan_v: "life", lifemax_p: "lifePct", lifemax_yan_p: "lifePct", manamax_v: "mana", manamax_yan_v: "mana", manamax_p: "manaPct", staminamax_v: "stamina", lifereplenish_v: "lifeRegen", lifereplenish_p: "lifeRegenPct", strength_v: "str",
  manareplenish_v: "manaRegen", manareplenish_p: "manaRegenPct", staminareplenish_v: "stRegen", stealmanaenhance_p: "hutNoi",
  rangedamagereturn_p: "rangeReturnPct", sorbdamage_yan_p: "sorb",
  dexterity_v: "dex", vitality_v: "vit", energy_v: "eng", allres_p: "resAll", allres_yan_p: "resAll", allresmax_p: "resMax", fastwalkrun_p: "moveSpeed", attackspeed_v: "atkSpeed",
  // tốc độ đánh nội công (thi pháp — chiêu nội công + bùa nhanh theo, anh 25/10); dòng (Dương) cộng như thường
  castspeed_v: "castSpeed", attackspeed_yan_v: "atkSpeed", castspeed_yan_v: "castSpeed",
  meleedamagereturn_v: "thorns", addphysicsdamage_v: "dmgAdd", addphysicsdamage_p: "dmgPct", lucky_v: "luck",
  steallifeenhance_p: "hutSinh", attackratingenhance_v: "ar", attackratingenhance_p: "arPct", ignoredefense_p: "ignoreDef", damage2addmana_p: "dmg2mana",
  adddefense_v: "def", adddefense_p: "defPct", deadlystrikeenhance_p: "crit", enhancehit_rate: "crit", skill_enhance: "skillPct",
  // Kinh Mạch 1:1 ACEV5 (Nhâm Mạch Hóa giải sát thương, Đới Mạch xuyên hấp thụ, Dương Duy Mạch cường hóa/kháng ngũ hành, giảm hồi chiêu, kháng trọng kích)
  block_rate: "blockRate", addblockrate: "blockRate", enhancehiteffect_rate: "critFx", anti_enhancehit_rate: "critResist", // Phần 5 Kinh mạch mở rộng: hiệu quả trọng kích (rules.js × (2 + critFx/100))
  counterblock_p: "blockRate", critical_resist_p: "critResist",
  anti_sorbdamage_yan_p: "antiSorb", five_elements_enhance_v: "feEnhance", normal_reserve7: "feEnhance", five_elements_resist_v: "feResist", reduceskillcd2: "reduceCd", expenhance_p: "expPct",
  fireenhance_p: "skillPct", lightingenhance_p: "skillPct", poisonenhance_p: "skillPct", coldenhance_p: "skillPct", physicsenhance_p: "dmgPct",
  // chống trạng thái (anh 29/10 lần 4 — có tác dụng khi quái có võ công, cau-hinh.json quaiVoCong): Thời gian phục hồi (giật), làm chậm, choáng, trúng độc
  fasthitrecover_v: "tgph", fasthitrecover_yan_v: "tgph", freezetimereduce_p: "tglc", stuntimereduce_p: "tgc", poisontimereduce_p: "tgtd",
  // Phần 5 (13/12 — dòng của Văn Cương, Tinh Thần Thạch, Thiên Cang Phù, Danh Hiệp, Huyền Kim): vocong.js p5TrangThai / misHitHero / giatHero.
  // Gây choáng % / gây thụ thương % lên quái (mỗi đòn trúng), kéo dài thời gian choáng / thụ thương gây ra %, kháng choáng % / kháng thụ thương %
  // (trừ thẳng vào tỉ lệ quái làm choáng / giật). Nội lực tối đa (Dương) như manamax_p.
  manamax_yan_p: "manaPct", do_stun_p: "doStun", anti_do_stun_p: "khangChoang", do_hurt_p: "doHurt", p5_gayThuong_rate: "doHurt",
  anti_do_hurt_p: "khangGiat", p5_khangThuong_rate: "khangGiat", anti_stuntimereduce_p: "tgChoang", p5_thoiGianThuong_p: "tgGiat", anti_hitrecover: "tgGiat",
  anti_block_rate: "antiBlock", anti_poisontimereduce_p: "tgDoc", anti_freezetimereduce_p: "tgCham",
  addphysicsmagic_p: "physMagicPct", enhancehit_effect: "critFx", returnres_p: "returnRes" };
// Map khóa thuộc tính -> ID dòng của bảng "Thuộc tính khác" trong F3 (win.json other.sec.AttribList)
const OTHER_ID_OF_KEY = {
  poisontimereduce_p: 108, freezetimereduce_p: 106, stuntimereduce_p: 110,
  poisonres_p: 164, lifereplenish_p: 190, manareplenish_p: 248,
  enhancehit_rate: 227, deadlystrikeenhance_p: 227,
  damage_reduce_v: 237, counterblock_p: 226, ignore_counterblock_p: 270,
  critical_resist_p: 271,
};
const RES_LINE = { poisonres_p: "poison", fireres_p: "fire", coldres_p: "cold", lightingres_p: "light", physicsres_p: "phys",
  poisonres_yan_p: "poison", fireres_yan_p: "fire", coldres_yan_p: "cold", lightingres_yan_p: "light", physicsres_yan_p: "phys" };
const ELEM_LINE = { addpoisondamage_v: "poison", poisondamage_v: "poison", addcolddamage_v: "cold", addfiredamage_v: "fire", addlightingdamage_v: "light" };
// sát thương nội công: dòng "Kỹ năng hệ X" của vũ khí hiện thành dòng nội công (attr.json serDmg — như bản 2) -> cộng vào mỗi đòn của chiêu nội
// công (vocong.js elemOf / poisonOf / skDamage — engine m_CurrentMagic…Damage, m_CurrentPhysicsMagicDamageV)
const MAGIC_LINE = { addphysicsmagic_v: "physics", addcoldmagic_v: "cold", addfiremagic_v: "fire", addlightingmagic_v: "light", addpoisonmagic_v: "poison" };
const BO_QUA_KHANG = { anti_physicsres_yan_p: "phys", anti_poisonres_yan_p: "poison", anti_coldres_yan_p: "cold", anti_fireres_yan_p: "fire", anti_lightingres_yan_p: "light" };

// Anh chốt 24/10: game còn 10 phái cũ — Hoa Sơn, Võ Hồn, Tiêu Dao bỏ hẳn (kho đồ không còn đồ của 3 phái, kể cả Đao thuẫn / Thuẫn đao /
// Cầm — tools/lib/phai.js). Món không còn trong kho: máy chủ bỏ khi nạp nhân vật (may-chu/do.js chuan).

const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });
// Tệp dữ liệu lớn (ace-items 8 MB): mạng điện thoại / tunnel rớt giữa chừng thì trước đây cả phiên mất hết đồ ACEV5 (ô túi trống — anh Khoai 13/12:
// mất Cẩm Nang Đồng Hành, Thần Hành Phù). Giờ thử lại 2 lần, lần cuối bỏ "?v=" để service worker trả bản đã cất nếu mạng vẫn lỗi.
const nghi = (ms) => new Promise((r) => setTimeout(r, ms));
const jsonBen = (u) => json(u)
  .catch((e) => { console.warn("[itemdb] tải lại", u, e && e.message); return nghi(1500).then(() => json(u)); })
  .catch(() => nghi(3000).then(() => json(u.split("?")[0])));
const P5_MON = {
  "ace:ms:4890": { intro: "Lệnh bài GM Test Server — mở nhanh mọi tính năng phần 5 (Thành Tựu, Thú cưng, Môn Khách, Kinh mạch, Phi phong sao, Huyền Kim, Nung luyện, Danh Hiệp, Bộ lệnh bài, Trùng sinh 6–7), nhận gói vật phẩm / Xu thử nghiệm.", dung: { loai: "p5", hd: "gmt", viec: "mo" } },
  // Huyền Kim (phần 5 — JX9 fantasygoldequip; may-chu/huyen-bach-kim.js) — dùng: cất vào túi Huyền Kim / mở Khoáng Thạch
  "ace:ms:3151": { intro: "Huyền Kim cấp 1 (giá trị 1) — nguyên liệu nâng cấp trang bị Huyền Kim. 3 viên cùng cấp ghép thành 1 viên cấp cao hơn.", dung: { loai: "p5", hd: "hbk", viec: "mo" } },
  "ace:ms:3152": { intro: "Huyền Kim Chi Tinh cấp 1 — chế trang bị bộ Phong Vân cấp 1 thành Huyền Kim.", dung: { loai: "p5", hd: "hbk", viec: "mo" } },
  "ace:ms:3153": { dung: { loai: "p5", hd: "hbk", viec: "cat" } }, "ace:ms:3154": { dung: { loai: "p5", hd: "hbk", viec: "cat" } },
  "ace:ms:3155": { dung: { loai: "p5", hd: "hbk", viec: "cat" } }, "ace:ms:3156": { dung: { loai: "p5", hd: "hbk", viec: "cat" } },
  "ace:ms:2312": { dung: { loai: "p5", hd: "hbk", viec: "mo" } },
  // Long Mạch / Tàng Bảo Đồ (XOYO task/lord/compass.lua, treasure_head.lua — may-chu/hang-ngay-xoyo.js hd "lmh")
  "ace:ms:1247": { dung: { loai: "p5", hd: "lmh", viec: "laBan" } }, "ace:ms:4073": { dung: { loai: "p5", hd: "lmh", viec: "tbd" } },
  "ace:ms:4074": { dung: { loai: "p5", hd: "lmh", viec: "laBanKb" } }, "ace:ms:902": { dung: { loai: "p5", hd: "lmh", viec: "ruongCu" } },
  "ace:ms:1308": { dung: { loai: "p5", hd: "hbk", viec: "mo" } }, "ace:ms:1309": { dung: { loai: "p5", hd: "hbk", viec: "mo" } },
  "ace:ms:1310": { dung: { loai: "p5", hd: "hbk", viec: "mo" } }, "ace:ms:398": { dung: { loai: "p5", hd: "hbk", viec: "mo" } },
  "ace:ms:2127": { dung: { loai: "p5", hd: "hbk", viec: "mo" } }, "ace:ms:2160": { dung: { loai: "p5", hd: "hbk", viec: "mo" } },
  "ace:ms:2161": { dung: { loai: "p5", hd: "hbk", viec: "mo" } }, "ace:ms:2162": { dung: { loai: "p5", hd: "hbk", viec: "mo" } },
  "ace:ms:3557": { intro: "Nộp cho Tuyệt Đỉnh Vũ Đế để tiến hành Trùng Sinh 6", dung: { loai: "p5", hd: "ts", viec: "mo" } },
  "ace:ms:3558": { intro: "Dùng thay số lần còn thiếu của nhiệm vụ Trùng Sinh 6 (Tuyệt Đỉnh Vũ Đế)", dung: { loai: "p5", hd: "ts", viec: "mo" } },
  "ace:ms:4476": { n: "Ngọc Trùng Sinh 7", intro: "Nộp cho Tuyệt Đỉnh Vũ Đế để tiến hành Trùng Sinh 7", dung: { loai: "p5", hd: "ts", viec: "mo" } },
  "ace:ms:4477": { n: "Bí quyết Trùng Sinh 7 – Hoàn chỉnh bản", intro: "Cùng Ngọc Trùng Sinh 7 nộp cho Tuyệt Đỉnh Vũ Đế để tiến hành Trùng Sinh 7", dung: { loai: "p5", hd: "ts", viec: "mo" } },
  "ace:ms:4479": { n: "Bí quyết Trùng Sinh 7 – Phong Hiệt", intro: "Gom đủ 7 trang bí quyết rồi hợp thành Hoàn chỉnh bản ở Tuyệt Đỉnh Vũ Đế", dung: { loai: "p5", hd: "ts", viec: "mo" } },
  "ace:ms:4487": { n: "Võ Lâm Truyền Nhân Tín Phong", intro: "Chuột phải ở bãi luyện công ngoài thành: gọi Bắc Đẩu Lão Nhân (Trùng Sinh 7)", dung: { loai: "tinPhong" } },
  // Bạn Đồng Hành (phần 5 — JX9 petsys; máy chủ may-chu/thu-cung.js)
  "ace:ms:3453": { intro: "Sử dụng nhận được bạn đồng hành cấp 1 (cần cấp 80 trở lên)", dung: { loai: "p5", hd: "tc", viec: "tao" } },
  "ace:ms:3454": { intro: "Thuốc thăng cấp bạn đồng hành", dung: { loai: "p5", hd: "tc", viec: "mo" } },
  "ace:ms:3455": { intro: "Phím phải sử dụng, nâng cao điểm tăng trưởng của bạn đồng hành", dung: { loai: "p5", hd: "tc", viec: "an", k: "ace:ms:3455" } },
  "ace:ms:3456": { intro: "Phím phải sử dụng, nâng cao điểm tăng trưởng của bạn đồng hành", dung: { loai: "p5", hd: "tc", viec: "an", k: "ace:ms:3456" } },
  "ace:ms:3457": { intro: "Phím phải sử dụng, nâng cao điểm tăng trưởng của bạn đồng hành", dung: { loai: "p5", hd: "tc", viec: "an", k: "ace:ms:3457" } },
  "ace:ms:3458": { intro: "Phím phải sử dụng, nâng cao điểm tăng trưởng của bạn đồng hành", dung: { loai: "p5", hd: "tc", viec: "an", k: "ace:ms:3458" } },
  // Phi phong nâng sao (phần 5 — máy chủ may-chu/phi-phong-p5.js): mở / ghép nguyên liệu
  "ace:ms:2369": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4867": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:2353": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4868": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:2352": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4869": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:2351": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4870": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:2350": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4871": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:2349": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4872": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:2357": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4873": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:2370": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4874": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:3393": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:2371": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4875": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:2372": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4876": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4877": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:4878": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:ms:30160": { dung: { loai: "p5", hd: "lb", viec: "mo" } },
  "ace:pvl:nd": { dung: { loai: "p5", hd: "lb", viec: "mo" } }, // lệnh bài bộ (phần 5 — may-chu/lenh-bai.js)
  "ace:ms:4546": { dung: { loai: "p5", hd: "pp", viec: "mo" } },
  "ace:ms:4547": { dung: { loai: "p5", hd: "pp", viec: "mo" } },
  "ace:ms:4549": { dung: { loai: "p5", hd: "pp", viec: "mo" } },
  "ace:ms:4550": { dung: { loai: "p5", hd: "pp", viec: "nguyenThach" } },
  "ace:ms:4551": { dung: { loai: "p5", hd: "pp", viec: "mo" } },
  "ace:ms:4552": { dung: { loai: "p5", hd: "pp", viec: "khoang" } },
  "ace:ms:4553": { dung: { loai: "p5", hd: "pp", viec: "mo" } },
  "ace:ms:4548": { dung: { loai: "p5", hd: "pp", viec: "manh" } },
  "ace:ms:4832": { dung: { loai: "p5", hd: "pp", viec: "mo" } },
  "ace:ms:30028": { dung: { loai: "p5", hd: "pp", viec: "ruongDa" } },
  "ace:ms:3507": { dung: { loai: "p5", hd: "nl", viec: "mo" } },
  "ace:ms:4203": { dung: { loai: "p5", hd: "lm", viec: "mo" } },
  ...Object.fromEntries([4480, 4481, 4482, 4483, 4484, 4485, 4486].map((p, i) => [`ace:ms:${p}`, { n: `Bí quyết Trùng Sinh 7 – Trang ${i + 1}`, intro: "Trang bí quyết Trùng Sinh 7 — gom đủ 7 trang cùng Phong Hiệt", dung: { loai: "p5", hd: "ts", viec: "mo" } }])),
};
// Nung luyện (phần 5 — may-chu/nung-luyen.js): Văn Tinh / quặng dùng mở cửa sổ dung luyện
for (let p = 3560; p <= 3911; p++) if (p !== 3810 && p !== 3811) P5_MON["ace:ms:" + p] = { ...(P5_MON["ace:ms:" + p] || {}), dung: { loai: "p5", hd: "nl", viec: "tuiVc" } };
for (const p of [3810, 3811, 4535, 4536, 4537, 4538]) P5_MON["ace:ms:" + p] = { ...(P5_MON["ace:ms:" + p] || {}), dung: { loai: "p5", hd: "nl", viec: "moQuang" } };
const KIM_O_HINH = { "ace:pe:3401": 27, "ace:pe:3251": 28, "ace:pe:3431": 22, "ace:pe:3461": 22, "ace:pe:3451": 33, "ace:pe:3331": 29 };
export const ItemDB = {
  pack: null, by: null, ace: null, meridian: null, titles: null, magicLvl: null, ktc: { the: [], buff: {}, bua: { hieu: {}, mon: {} } }, _bd: new Map(), goc: null, serDmg: {}, shops: {}, _text: null, _p: null, _pt: null,
  vuKhi: null, // độ bền + giá gốc vũ khí theo cấp đồ (máy chủ gửi: luat().vuKhi — cau-hinh.json doBen.vuKhi; main.js đặt lúc vào game)
  load() {
    // vat-pham.json (cong-cu/dung-tap-hoa.js): Thổ Địa Phù + hàng Tạp hóa Ba Lăng (shops[38] = [{ k, gia, s }]); thuốc: shops[39] = [khóa]
    return (this._p = this._p || Promise.all([json(BASE + "items.json?v=3501"), json("assets/data/do-goc.json?v=3501"), json("assets/data/attr.json"), json("assets/data/thuoc.json"), json("assets/data/vat-pham.json").catch(() => ({ items: {}, shops: {} })),
      jsonBen("assets/data/ky-tran-cac.json?v=3501").catch(() => ({ items: {}, the: [], buff: {} })),
      jsonBen("assets/data/ace-items.json?v=3701").catch(() => ({ items: {}, base: {}, catalog: {} })),
      json("assets/data/ace-meridian.json?v=1032").catch(() => ({ meridians: [] })),
      json("assets/data/ace-hoiquan.json?v=1026").catch(() => ({ shops: {} })),
      json("assets/data/ace-titles.json?v=1031").catch(() => ({ titles: [], gfx: {} })),
      json("assets/data/ace-magicattriblevel.json?v=1037").catch(() => ({ byKey: {}, byId: {} })),
      json("assets/data/dong-xanh.json?v=3501").catch(() => ({ rows: [] })),
      jsonBen("assets/data/xoyo-items.json?v=1211").catch(() => ({ items: {} })),
      jsonBen("assets/data/p5-items.json?v=1713").catch(() => ({ items: {} })),
      json("assets/data/hinh-xoyo-hk.json?v=3501").catch(() => ({ items: {} }))]).then(([p, g, attr, th, vp, ktc, ace, mer, hq, tt, ml, dx, xi, p5i, hxk]) => {
      this.dx = dx || { rows: [] };
      this.pack = p; this.by = new Map(p.items.map((x) => [x.k, x]));
      for (const [k, x] of Object.entries(th.items)) this.by.set(k, { ...x, k, thuoc: 1 });
      for (const [k, x] of Object.entries(vp.items)) this.by.set(k, { ...x, k });
      // Kỳ Trân Các (anh 27/10 — cong-cu/dung-ky-tran-cac.js): món (ktc: 1, dung = công dụng | null) + thẻ hàng (Xu) + trạng thái vật phẩm
      for (const [k, x] of Object.entries(ktc.items)) this.by.set(k, { ...x, k, tuKtc: 1 }); // tuKtc: món của bảng Kỳ Trân Các (cả thuốc trong lễ bao) — windows.js _khongBan
      // Toàn bộ trang bị & vật phẩm ACEV5 (Hoàng Kim, HKMP, Bạch Kim, Tuyệt Đỉnh, Ấn, Phi Phong, Trang Sức, Mặt Nạ, Ngựa, Cẩm Nang, Tiền Đồng...)
      this.ace = ace || { items: {}, base: {}, catalog: {} };
      this.meridian = mer || { meridians: [] };
      this.hoiquan = hq || { shops: {} };
      this.titles = tt || { titles: [], gfx: {} };
      this.magicLvl = ml || { byKey: {}, byId: {} };
      for (const [k, x] of Object.entries(this.ace.items || {})) this.by.set(k, x.ic && x.ic.startsWith("spr:") ? { ...x, k, ic: ICON_THIEU, icSpr: x.ic } : { ...x, k });
      // Bộ Kim Ô bạch kim (ace:pe:3xxx) trỏ mã hình 45-48 = song triền thủ, bản nào cũng không có hình -> mặc vào không thấy vũ khí.
      // Đổi sang mã hình cùng loại vũ khí (anh Khoai 11/12): trượng/côn -> 27/28, kiếm -> 22, đao -> 33, uyên ương đao -> 29
      for (const [k, id] of Object.entries(KIM_O_HINH)) { const x = this.by.get(k); if (x) this.by.set(k, { ...x, id }); }
      // vật phẩm Trùng Sinh 6 – 7 (dữ liệu gốc tên "(Việt Nam Chiếm Vị)", lời giới thiệu lỗi mã — may-chu/trung-sinh-p5.js sửa cùng)
      for (const [k, o] of Object.entries(P5_MON)) { const x = this.by.get(k); if (x) this.by.set(k, { ...x, ...o }); }
      // thẻ ngoại trang XOYO + phiếu Điểm Quà (khóa "xoyo:<P>" — không đè món sẵn có; may-chu/xoyo-ngoaitrang.js)
      for (const [k, x] of Object.entries((xi && xi.items) || {})) if (!this.by.has(k)) this.by.set(k, { ...x, k });
      // vật phẩm Phần 5 lấy từ XOYO / JX9 (khóa "p5:<nhóm>:<id>" — tools/xoyo-pipeline/p5_items_build.py; may-chu/p5-vat.js)
      for (const [k, x] of Object.entries((p5i && p5i.items) || {})) if (!this.by.has(k)) this.by.set(k, { ...x, k });
      // hình mặc XOYO 13 bộ Hoàng Kim (xh = 5000 + dòng npcres — GIỐNG may-chu/do.js kieuDang); id giữ nguyên cho loại vũ khí / bộ động tác
      for (const [k, xh] of Object.entries((hxk && hxk.items) || {})) { const x = this.by.get(k); if (x) this.by.set(k, { ...x, xh }); }
      this.ktc = { the: ktc.the || [], buff: { ...(ktc.buff || {}), ...((this.ace && this.ace.buffs) || {}) }, bua: ktc.bua || { hieu: {}, mon: {} } };
      this.goc = { ...g.items, ...(this.ace.base || {}) }; this.serDmg = attr.serDmg || {}; this.shops = { ...th.shops, ...vp.shops };
      // Nạp 6 Cửa hàng Hội Quán Võ Lâm (191..196) từ ace-hoiquan.json
      for (const [sid, sh] of Object.entries(this.hoiquan.shops || {})) {
        if (sh && Array.isArray(sh.items)) this.shops[+sid] = sh.items;
      }
      // cửa hàng phúc duyên (Thần bí Thương Nhân Liễu Ất — Sale 93 của client; giá = điểm phúc duyên — anh 31/10 khuya lần 2): GW.openShop(93, "pd")
      if (ktc.phucDuyen && ktc.phucDuyen.length) this.shops[93] = ktc.phucDuyen.map((o) => ({ k: o.k, gia: o.gia }));
      return p;
    }).catch((e) => { this._p = null; throw e; }));
  },
  item(k) { return (this.by && this.by.get(k)) || null; },
  // trạng thái vật phẩm k của hero.buff (máy chủ đếm): Kỳ Trân Các (ktc.buff) hoặc bùa Phong Hỏa "ph:<hiệu quả>:<trị số>" (may-chu/do.js nhatBua —
  // ktc.bua.hieu: { ten, n, attrs, pt, ic }) -> { n, d, ic, attrs } | null. Trạng thái Tống Kim (tk…): ky-tran-cac.json chưa có thì bản dự phòng TK_BUFF
  buffDef(k) {
    const T = this.ktc.buff[k]; if (T) return T;
    if (TK_BUFF[k]) return TK_BUFF[k];
    if (this._bd.has(k)) return this._bd.get(k);
    const m = /^ph:(\w+):(\d+)$/.exec(k), H = m && this.ktc.bua.hieu[m[1]];
    if (!H) return null;
    const v = +m[2], o = { n: H.ten, d: `${H.n} +${v}${H.pt ? "%" : ""} (bùa Phong Hỏa)`, ic: H.ic, attrs: Object.fromEntries(H.attrs.map((a) => [a, [v]])) };
    this._bd.set(k, o);
    return o;
  },
  base(k) { return (this.goc && this.goc[k]) || {}; },
  skillName(id) { return (this.ace && this.ace.skillNames && this.ace.skillNames[id]) || ""; },
  suiteOf(x) { return (x && x.suiteKey && this.ace && this.ace.suites && this.ace.suites[x.suiteKey]) || null; },
  // Tra khung [MIN–MAX] 1:1 cho từng dòng opt:
  //   - Trang bị ACE (HK / HKMP / Bạch Kim / Tuyệt Đỉnh / Ấn / Phi Phong / Trang Sức / Mặt Nạ / Ngựa): lấy trực tiếp [p1Min, p1Max] từ x.magic
  //   - Trang bị Xanh / Đồ Tím: tra ace-magicattriblevel.json (magicattriblevel.txt 1:1) theo khóa thuộc tính, ngũ hành & giá trị hiện tại
  magicRange(x, it, idx, k, v) {
    if (x && Array.isArray(x.magic)) {
      const m = (x.magic[idx] && x.magic[idx][0] === k) ? x.magic[idx] : x.magic.find((r) => r && r[0] === k);
      if (m && Number.isFinite(m[2]) && Number.isFinite(m[3])) {
        const mn = Math.min(m[2], m[3]), mx = Math.max(m[2], m[3]);
        return { min: mn, max: mx, fixed: mn === mx, ace: 1 };
      }
    }
    // Đồ xanh rơi / chế (máy chủ do.js gieoDong, bảng dong-xanh.json): cấp dòng ≤ min(10, cấp đồ + capDong.cong) và lấy hàng cấp cao nhất ≤ cấp
    // dòng -> khoảng thật của dòng trên món này = [p1 nhỏ nhất của hàng cấp thấp nhất, p1 lớn nhất của hàng cấp cao nhất được phép]. Giá trị vượt
    // trần (chế tạo Tuyệt Đỉnh gieo cấp 10, khảm thủy tinh cộng thêm) thì mở trần tới cấp chứa giá trị, còn cao hơn nữa là "vượt" (over)
    const dxr = this.dx && this.dx.rows;
    const bx = x && x.k != null ? x : (it && this.item(it.k)) || {};
    if (dxr && dxr.length && Number.isInteger(bx.t)) {
      const se = it && it.s != null ? (it.s | 0) : -1, t = bx.t;
      const rows = dxr.filter((r) => r.k === k && r.w[t] > 0 && (r.pre || se < 0 || r.se === se));
      if (rows.length) {
        const cl = (this.base(bx.k).cl | 0) || 1, top = Math.min(10, cl + (this.capDongCong ?? 3)), val = Number(v) || 0;
        const lo = (r) => Math.min(r.p[0][0], r.p[0][1]), hi = (r) => Math.max(r.p[0][0], r.p[0][1]);
        const lvMin = Math.min(...rows.map((r) => r.lv));
        let ok = rows.filter((r) => r.lv <= Math.max(top, lvMin));
        let mx = Math.max(...ok.map(hi));
        if (val > mx) { const len = rows.filter((r) => hi(r) >= val).sort((a, b2) => a.lv - b2.lv)[0]; if (len) { ok = rows.filter((r) => r.lv <= len.lv); mx = hi(len); } }
        const mn = Math.min(...ok.map(lo)), lvTop = Math.max(...ok.map((r) => r.lv));
        const tier = ok.filter((r) => val >= lo(r) && val <= hi(r)).sort((a, b2) => b2.lv - a.lv)[0];
        return { min: mn, max: mx, maxAll: mx, lv: tier ? tier.lv : 0, lvTop, fixed: mn === mx, over: val > mx, ace: 0, dx: 1 };
      }
    }
    const rec = this.magicLvl && this.magicLvl.byKey && this.magicLvl.byKey[k];
    if (!rec || !Array.isArray(rec.levels) || !rec.levels.length) return null;
    const se = it && it.s != null ? (it.s | 0) : -1;
    const pool = rec.levels.filter((r) => r.se < 0 || se < 0 || r.se === se);
    const list = pool.length ? pool : rec.levels;
    const val = Number(v) || 0;
    let chosen = list.find((r) => val >= Math.min(r.p1[0], r.p1[1]) && val <= Math.max(r.p1[0], r.p1[1]));
    if (!chosen) {
      chosen = list[0];
      let bestD = Infinity;
      for (const r of list) {
        const mid = (r.p1[0] + r.p1[1]) * 0.5;
        const d0 = Math.abs(val - mid);
        if (d0 < bestD) { bestD = d0; chosen = r; }
      }
    }
    const mn = Math.min(chosen.p1[0], chosen.p1[1]);
    const mx = Math.max(chosen.p1[0], chosen.p1[1]);
    const maxAll = Math.max(...list.map((r) => Math.max(r.p1[0], r.p1[1])));
    return { min: mn, max: mx, maxAll, lv: chosen.lv, fixed: mn === mx && maxAll === mx, ace: 0 };
  },
  group(x) { return (x && x.ace && ACE_GROUP_NAME[x.gr]) || (this.pack && this.pack.groups[x.gr]) || ""; },
  type(x) { return (this.pack && this.pack.types[x.t]) || ""; },
  color(x) { return GROUP_COL[this.group(x)] || WHITE; },
  async text(k) {
    if (!this._text) this._text = await (this._pt = this._pt || fetch(BASE + "text.json").then((r) => { if (!r.ok) throw new Error("text.json " + r.status); return r.json(); }).then((j) => j.text).catch((e) => { this._pt = null; throw e; }));
    return this._text[k] || [];
  },
};

// Dòng ẩn (dòng 2, 4, 6 — "thuộc tính âm" của client, G_ITEM_21 "Cần %s của %s và %s để kích thuộc tính âm"): kích bởi ngũ hành nhân
// vật + 2 ô trang bị liên kết (cặp ô theo bản 2 SOURCE2/js/stats.js ACTIVATED_BY), hệ X kích món hệ Y khi X sinh Y (Kim sinh Thủy, Thủy
// sinh Mộc, Mộc sinh Hỏa, Hỏa sinh Thổ, Thổ sinh Kim). GIỐNG may-chu/do.js (máy chủ tính may mắn) — sửa thì sửa cả 2.
export const KICH = { Cap: ["Cloth", "Necklace"], Cloth: ["Ring2", "Sash"], Sash: ["Pendant", "Bangle"], Weapon: ["Necklace", "Cloth"], Shoes: ["Weapon", "Cap"],
  Bangle: ["Shoes", "Ring1"], Necklace: ["Sash", "Ring2"], Ring1: ["Weapon", "Cap"], Ring2: ["Bangle", "Pendant"], Pendant: ["Shoes", "Ring1"] };
export const SINH = [2, 3, 1, 4, 0]; // 0 Kim -> 2 Thủy, 1 Mộc -> 3 Hỏa, 2 Thủy -> 1 Mộc, 3 Hỏa -> 4 Thổ, 4 Thổ -> 0 Kim
// Đếm số món thuộc cùng bộ (suiteKey) đang mặc trên người
export function demBo(hero, suiteKey) {
  if (!hero || !suiteKey) return { n: 0, mac: new Set(), macT: new Set() };
  const mac = new Set(), macT = new Set();
  for (const it of Object.values(hero.equip || {})) {
    if (!it || !it.k || it.ben === 0) continue;
    const x = ItemDB.item(it.k);
    if (x && x.suiteKey === suiteKey) { mac.add(it.k); macT.add(x.t); }
  }
  return { n: mac.size, mac, macT };
}

const ALWAYS_ACTIVE_SLOTS = new Set(["Horse", "Mask", "Mantle", "Signet", "Shipin"]);
// Cache chữ ký trang bị để tránh cấp phát Map/Set hàng trăm lần mỗi khung hình (tối ưu FPS kể cả khi chưa xuất chiêu)
const _eqSigOf = (hero) => {
  const eq = hero && hero.equip;
  if (!eq) return "";
  const titleId = (hero.ace && (hero.ace.titleId | 0)) || 0;
  const xbLen = (hero.ace && Array.isArray(hero.ace.xb) && hero.ace.xb.length) || 0;
  let s = (hero.rideOff ? "0|" : "1|") + titleId + "|" + xbLen + "|";
  for (const sl in eq) {
    const it = eq[sl];
    if (it && it.k) s += sl + ":" + it.k + ":" + (it.u || 0) + ":" + (it.ben === 0 ? 0 : 1) + ";";
  }
  return s;
};
const _kichCache = new WeakMap();
// Kiểm tra kích hoạt toàn thân: mặc >=1 món Tuyệt Đỉnh HOẶC mặc đủ >=1 bộ bất kỳ -> kích hoạt TẤT CẢ các dòng của MỌI món đồ đang mặc
export function coKichToanThan(hero) {
  if (!hero || !hero.equip) return false;
  const sig = _eqSigOf(hero);
  const c = _kichCache.get(hero);
  if (c && c.sig === sig) return c.val;
  let val = false;
  const bySuite = new Map();
  for (const it of Object.values(hero.equip)) {
    if (!it || !it.k || it.ben === 0) continue;
    const x = ItemDB.item(it.k);
    if (!x) continue;
    if (x.gr === "tuyetdinh") { val = true; break; }
    if (x.suiteKey) {
      if (!bySuite.has(x.suiteKey)) bySuite.set(x.suiteKey, new Set());
      bySuite.get(x.suiteKey).add(it.k);
    }
  }
  if (!val) {
    for (const [sk, setK] of bySuite.entries()) {
      const su = ItemDB.ace && ItemDB.ace.suites && ItemDB.ace.suites[sk];
      const act = (su && su.act) || 5;
      if (setK.size >= act) { val = true; break; }
    }
  }
  _kichCache.set(hero, { sig, val });
  return val;
}

// số dòng ẩn được kích của món it đang mặc ở ô slot:
// - Ấn, Phi Phong, Trang Sức, Mặt Nạ, Ngựa: LUÔN kích hoạt toàn bộ dòng (3)
// - Mặc >=1 món Tuyệt Đỉnh HOẶC mặc đủ >=1 bộ bất kỳ: kích hoạt TẤT CẢ các dòng của MỌI món đang mặc (3)
// - Còn lại: món thuộc bộ kích theo số món cùng bộ; đồ xanh/tím kích theo Ngũ Hành 2 ô
export function soKich(hero, slot, it) {
  if (!it) return 0;
  if (ALWAYS_ACTIVE_SLOTS.has(slot)) return 3;
  if (coKichToanThan(hero)) return 3;
  const x = ItemDB.item(it.k);
  if (x && x.suiteKey) {
    const su = ItemDB.suiteOf(x);
    const act = (su && su.act) || 5;
    const m2 = act >= 6 ? 4 : Math.min(3, act);
    const { n } = demBo(hero, x.suiteKey);
    if (n >= act) return 3;
    if (n >= m2) return 2;
    if (n >= 2) return 1;
    return 0;
  }
  if (it.s == null) return 0;
  let n = SINH[hero.series] === it.s ? 1 : 0;
  for (const o of KICH[slot] || []) { const x2 = (hero.equip || {})[o]; if (x2 && x2 !== it && x2.s != null && SINH[x2.s] === it.s) n++; }
  return n;
}
// dòng i (0 = dòng 1) có tác dụng: dòng 1, 3, 5 luôn có; dòng ẩn thứ j (dòng 2, 4, 6) khi j < số lần được kích
export const coTacDung = (i, kich) => i % 2 === 0 || (i - 1) / 2 < kich;
// Tống Kim (anh 06/11 — đặc tả đợt 2): trạng thái vật phẩm chỉ có tác dụng trong chiến trường (World.bonus bỏ qua ngoài trận; máy chủ cũng xóa khi rời
// trận). Bản dự phòng khi ky-tran-cac.json chưa có — dòng thuộc tính đúng chiêu trạng thái client (settings\skills.txt): hoàn 488 / 493 / 473 / 487 /
// 479 / 496, Chiến cổ 491, Lệnh Bài 492 (3 phút; Chiến cổ / Lệnh Bài cho cả người cùng phe đứng gần — tongkim.js dungDoi)
const HOAN_TK = "item/medecine/obj-potion15.png";
export const TK_BUFF = {
  tkTruongMenh: { n: "Tống Kim Trường Mệnh hoàn", d: "Sinh lực tối đa +500", attrs: { lifemax_v: [500] }, ic: HOAN_TK, tk: 1 },
  tkGiaBao: { n: "Tống Kim Gia Bào hoàn", d: "Tốc độ di chuyển +20%", attrs: { fastwalkrun_p: [20] }, ic: HOAN_TK, tk: 1 },
  tkPhoPhong: { n: "Tống Kim Phổ Phòng hoàn", d: "Kháng vật lý +50%", attrs: { physicsres_p: [50] }, ic: HOAN_TK, tk: 1 },
  tkNgoaiPho: { n: "Tống Kim Ngoại Phổ hoàn", d: "Sát thương vật lý ngoại công +50%", attrs: { addphysicsdamage_p: [50] }, ic: HOAN_TK, tk: 1 },
  tkNoiPho: { n: "Tống Kim Nội Phổ hoàn", d: "Sát thương vật lý nội công +100", attrs: { addphysicsmagic_v: [100] }, ic: HOAN_TK, tk: 1 },
  tkPhiToc: { n: "Tống Kim Phi Tốc hoàn", d: "Tốc độ đánh ngoại công + nội công +50", attrs: { attackspeed_v: [50], castspeed_v: [50] }, ic: HOAN_TK, tk: 1 },
  tkChienCo: { n: "Chiến cổ", d: "Sinh lực tối đa +30%, kháng tất cả +30%", attrs: { lifemax_p: [30], allres_p: [30] }, ic: "item/songjin/wardrum.png", tk: 1 },
  tkLenhBai: { n: "Lệnh Bài", d: "Tốc độ di chuyển +30%, tốc độ đánh ngoại công + nội công +50", attrs: { fastwalkrun_p: [30], attackspeed_v: [50], castspeed_v: [50] }, ic: "item/songjin/token.png", tk: 1 },
};
// khóa trạng thái của Tống Kim (tk + chữ hoa, hoặc ky-tran-cac.json đánh dấu tk)
// "hoàn" = trạng thái vật phẩm có chỉ số chiến đấu (hoàn Tống Kim + hoàn Kỳ Trân Các) — trong trận Tống Kim tối đa luat().tkHoan giây, trọng thương thì mất
// (anh 17/11 — may-chu/tong-kim.js hoanTran, do.js laHoan). Chiến cổ / Lệnh Bài (đồng đội), bùa Phong Hỏa không tính
export const laHoan = (k) => typeof k === "string" && k !== "tkChienCo" && k !== "tkLenhBai" && !k.startsWith("ph:") && !!(ItemDB.buffDef(k) || {}).attrs;
export const laBuffTk = (k) => typeof k === "string" && (/^tk[A-Z]/.test(k) || !!((ItemDB.ktc.buff || {})[k] || {}).tk);
// món chỉ dùng trong chiến trường Tống Kim (client checkmapid.lua "Vật phẩm này chỉ có thể sử dụng ở Chiến trường Tống Kim"): hàng Quân Nhu quan trừ Hồn
// Thạch — 6 hoàn, Chiến cổ, Lệnh Bài, Càn Khôn Tạo Hóa Đan; món mới đánh dấu dung.tk (cong-cu/dung-ky-tran-cac.js)
const TK_MON = new Set(["ms:156", "ms:157", "ms:178", "ms:181", "ms:186", "ms:187", "ms:190", "ms:191", "ms:215", "ms:216", "ms:217"]);
export const laVatTk = (k) => { const x = ItemDB.item(k); return TK_MON.has(k) || !!(x && x.dung && (x.dung.tk || laBuffTk(x.dung.buff))); };
export const isPotion = (it) => !!(it && (ItemDB.item(it.k) || {}).thuoc);
export const isPhu = (it) => !!(it && (ItemDB.item(it.k) || {}).phu); // Thổ Địa Phù (về thành)
export const isKtc = (it) => !!(it && (ItemDB.item(it.k) || {}).ktc); // món Kỳ Trân Các (chồng n món; lễ bao: con = số viên còn)
// độ bền (anh 26/10 "sửa đồ" — may-chu/do.js): tối đa = thuộc tính cơ bản durability_v của bảng đồ client (0 = món không có độ bền); vũ khí
// (client 8.1 không có): bảng ItemDB.vuKhi theo cấp đồ. Còn = it.ben (không có = đầy). Giá sửa GIỐNG may-chu/do.js giaSua (engine
// KItem::GetRepairPrice; L = luat().sua { gia, dong })
const laVuKhi = (k) => { const x = ItemDB.item(k); return !!x && !x.thuoc && (x.t === 0 || x.t === 1); };
export const benMax = (k) => {
  if (ItemDB.vuKhi && laVuKhi(k)) return (ItemDB.vuKhi.ben || [])[(ItemDB.base(k).cl || 1) - 1] || 0;
  const b = (ItemDB.base(k).base || []).find((x) => x[0] === "durability_v"); return b ? b[1] : 0;
};
const giaGoc = (k) => (ItemDB.vuKhi && laVuKhi(k) ? (ItemDB.vuKhi.gia || [])[(ItemDB.base(k).cl || 1) - 1] || 0 : ItemDB.base(k).price || 0);
export const benCua = (it) => (it.ben == null ? benMax(it.k) : it.ben);
export function giaSua(it, L = { gia: 50, dong: 16 }) {
  const mx = benMax(it.k), cur = benCua(it);
  if (!mx || cur >= mx) return 0;
  return Math.floor((Math.floor((Math.floor(giaGoc(it.k) * L.gia / 100) * (mx - cur)) / mx) * (L.dong + (it.d || []).length)) / L.dong);
}
// nhân vật mặc được món này không (đủ yêu cầu — GIỐNG may-chu/do.js yeuCau): túi đồ tô nền xanh / đỏ sậm như client (thuốc: xanh). Sức mạnh /
// thân pháp: cả dòng xanh của đồ đang mặc (diemCo). Không xét ngũ hành / môn phái (anh 04/11 bỏ giới hạn — mang đồ thoải mái hơn)
export function canWear(hero, it) {
  if (isPotion(it)) return true;
  if (hero && hero.ace && hero.ace.gmBoDk) return true;
  const g = ItemDB.base(it.k);
  if ((hero.lvl || 1) < (g.lv || 1) || (g.reborn && ((hero.ace && hero.ace.trungSinh) | 0) < (g.reborn | 0))) return false;
  if (g.sex && g.sex !== hero.sex) return false;
  if (g.ser != null && g.ser >= 0 && (hero.series | 0) !== g.ser) return false;
  if (g.fac != null && g.fac >= 0 && (hero.fac == null || Number(hero.fac) !== g.fac)) return false;
  if (g.str || g.dex || g.vit || g.eng) {
    const c = diemCo(hero);
    if ((g.str && c.str < g.str) || (g.dex && c.dex < g.dex) || (g.vit && c.vit < g.vit) || (g.eng && c.eng < g.eng)) return false;
  }
  return true;
}
// ô món sẽ vào khi mặc (nhẫn: Ring1, Ring1 có rồi mà Ring2 trống thì Ring2 — như máy chủ)
export function slotFor(hero, it) {
  const x = ItemDB.item(it.k); let s = x && SLOT_OF[x.t];
  if (s === "Ring1" && hero.equip && hero.equip.Ring1 && !hero.equip.Ring2) s = "Ring2";
  return s || null;
}

const _skBonCache = new WeakMap();
// Tổng cấp kỹ năng cộng thêm từ trang bị đang mặc (allskill_v: p3=0 -> cộng tất cả kỹ năng, p3>0 -> cộng đúng kỹ năng có SkillId = p3)
export function equipSkillBonus(hero) {
  if (!hero || !hero.equip) return { all: 0, by: {} };
  const sig = _eqSigOf(hero);
  const c = _skBonCache.get(hero);
  if (c && c.sig === sig) return c.res;
  const res = { all: 0, by: {} };
  for (const [slot, it] of Object.entries(hero.equip)) {
    if (!it || !it.k || (slot === "Horse" && hero.rideOff) || it.ben === 0) continue;
    const x = ItemDB.item(it.k);
    const kich = soKich(hero, slot, it);
    for (const [i, entry] of (it.d || []).entries()) {
      if (!coTacDung(i, kich)) continue;
      const k = entry[0], v = entry[1];
      const p3 = entry[2] != null ? entry[2] : (x && x.magic && x.magic[i] ? x.magic[i][5] : 0);
      if (k === "allskill_v" && v > 0) {
        if (p3 > 0) res.by[p3] = (res.by[p3] || 0) + (v | 0);
        else res.all += (v | 0);
      }
    }
  }
  const titleId = hero && hero.ace && (hero.ace.titleId | 0);
  const tList = ItemDB.titles && ItemDB.titles.titles;
  if (titleId && Array.isArray(tList)) {
    const td = tList.find((x) => x.id === titleId);
    if (td && td.attrs && td.attrs.allSkill > 0) res.all += td.attrs.allSkill | 0;
  }
  for (const r of (hero && hero.ace && Array.isArray(hero.ace.xb) && hero.ace.xb) || []) {
    if (!Array.isArray(r) || r[0] !== "allskill_v" || !((r[1] | 0) > 0)) continue;
    const p3 = r[2] | 0;
    if (p3 > 0) res.by[p3] = (res.by[p3] || 0) + (r[1] | 0);
    else res.all += r[1] | 0;
  }
  _skBonCache.set(hero, { sig, res });
  return res;
}

// Chỉ số cộng từ đồ đang mặc: chỉ số gốc (do-goc.json) + dòng xanh có tác dụng (dòng ẩn chưa kích thì không). Ngựa chỉ tính khi đang
// cưỡi. Trả về B cho rules.heroStats.
export function equipStats(hero, riding) {
  const B = { str: 0, dex: 0, vit: 0, eng: 0, life: 0, lifePct: 0, mana: 0, manaPct: 0, stamina: 0, res: { fire: 0, cold: 0, light: 0, poison: 0, phys: 0 }, resAll: 0, resMax: 0,
    wdmg: null, dmgAdd: 0, dmgPct: 0, skillPct: 0, crit: 0, elem: { poison: 0, cold: 0, fire: 0, light: 0 }, atkSpeed: 0, castSpeed: 0, moveSpeed: 0, ar: 0, arPct: 0, def: 0, defPct: 0,
    lifeRegen: 0, lifeRegenPct: 0, lifeSteal: 0, thorns: 0, luck: 0, ignoreDef: 0, tgph: 0, tglc: 0, tgc: 0, tgtd: 0, dmg2mana: 0, manaRegen: 0, manaRegenPct: 0, stRegen: 0, hutSinh: 0, hutNoi: 0,
    sorb: 0, rangeReturnPct: 0, doStun: 0, khangChoang: 0, doHurt: 0, khangGiat: 0, tgChoang: 0, tgGiat: 0,
    antiBlock: 0, tgDoc: 0, tgCham: 0,
    blockRate: 0, critResist: 0, critFx: 0, antiSorb: 0, feEnhance: 0, feResist: 0, reduceCd: 0, expPct: 0, physMagicPct: 0, returnRes: 0, boQua: { phys: 0, poison: 0, cold: 0, fire: 0, light: 0 }, vsSeries: {}, fromSeries: {},
    elemMagic: { physics: 0, cold: 0, fire: 0, light: 0, poison: 0 }, other: {} };
  const applyAttr = (k, v, aid = 0) => {
    if (!Number.isFinite(v) || !v) return;
    const bq = BO_QUA_KHANG[k];
    if (bq) { B.boQua[bq] += v; return; }
    if (k === "anti_allres_yan_p" || k === "anti_maxres_p") { for (const rk in B.boQua) B.boQua[rk] += v; return; }
    const vs = /^me2(metal|wood|water|fire|earth)damage_p$/.exec(k), fr = /^(metal|wood|water|fire|earth)2medamage_p$/.exec(k);
    if (vs || fr) { const i = ["metal", "wood", "water", "fire", "earth"].indexOf((vs || fr)[1]), o = vs ? B.vsSeries : B.fromSeries; o[i] = (o[i] || 0) + v; return; }
    if (RES_LINE[k]) B.res[RES_LINE[k]] += v;
    else if (ELEM_LINE[k]) B.elem[ELEM_LINE[k]] += v;
    else if (STAT_LINE[k]) B[STAT_LINE[k]] += v;
    else if (MAGIC_LINE[k] || MAGIC_LINE[ItemDB.serDmg[k]]) B.elemMagic[MAGIC_LINE[k] || MAGIC_LINE[ItemDB.serDmg[k]]] += v;
    const oid = aid || OTHER_ID_OF_KEY[k] || 0;
    if (oid) B.other[oid] = (B.other[oid] || 0) + v;
  };
  for (const [slot, it] of Object.entries(hero.equip || {})) {
    if (!it || !it.k || (slot === "Horse" && !riding) || it.ben === 0) continue; // độ bền 0: không còn tác dụng (may-chu/do.js)
    const g = ItemDB.base(it.k);
    if (slot === "Weapon" && g.dmg) B.wdmg = g.dmg.slice();
    B.arPct += g.arPct || 0; B.def += g.def || 0; B.moveSpeed += g.move || 0; B.stamina += g.stamina || 0;
    B.life += g.life || 0; B.resAll += g.resAll || 0; B.lifeRegen += g.lifeRegen || 0;
    // Áp toàn bộ thuộc tính cơ bản (base array) của trang bị ACEV5 (tốc chạy ngựa fastwalkrun_p, sinh lực, thể lực, kháng, phòng thủ, tấn công...)
    // Với ace:hr/mk/mt/sg/sp (loadSpecialEquip đã chép base vào it.d) thì không cộng trùng 2 lần
    const dupBase = /^ace:(hr|mk|mt|sg|sp):/.test(it.k);
    for (const b of g.base || []) {
      const bk = b[0], bv = b[1];
      if (bk === "physicsarmor_v") B.def += bv;
      else if (bk === "weapondamagemin_v" || bk === "weapondamagemax_v") {
        if (slot === "Weapon") { B.wdmg = B.wdmg || [0, 0]; if (bk === "weapondamagemin_v") B.wdmg[0] = bv; else B.wdmg[1] = bv; }
      } else if (bk === "attackrating_v") B.ar += bv;
      else if (!dupBase) applyAttr(bk, bv, 0);
    }
    const kich = soKich(hero, slot, it);
    for (const [i, [k, v]] of (it.d || []).entries()) {
      if (!coTacDung(i, kich)) continue;
      applyAttr(k, v, 0);
    }
  }
  // Cộng toàn bộ chỉ số từ 8 Kinh Mạch đã đả thông (hero.ace.meridian)
  const mLv = hero && hero.ace && Array.isArray(hero.ace.meridian) ? hero.ace.meridian : null;
  const mList = ItemDB.meridian && ItemDB.meridian.meridians;
  if (mLv && Array.isArray(mList)) {
    for (let i = 0; i < mList.length; i++) {
      const lv = mLv[i] | 0;
      if (lv <= 0) continue;
      for (const nd of mList[i].nodes || []) {
        if (nd.lv > lv) break;
        for (const a of nd.attrs || []) applyAttr(a.k, a.v, a.aid);
      }
    }
  }
  // Cộng toàn bộ chỉ số từ Danh Hiệu / Vòng Sáng đang mang (hero.ace.titleId)
  const titleId = hero && hero.ace && (hero.ace.titleId | 0);
  const tList = ItemDB.titles && ItemDB.titles.titles;
  if (titleId && Array.isArray(tList)) {
    const td = tList.find((x) => x.id === titleId);
    const A = td && td.attrs;
    if (A) {
      if (A.hpMax) applyAttr("lifemax_v", A.hpMax, 0);
      if (A.hpPct) applyAttr("lifemax_p", A.hpPct, 0);
      if (A.mpMax) applyAttr("manamax_v", A.mpMax, 0);
      if (A.mpPct) applyAttr("manamax_p", A.mpPct, 0);
      if (A.allRes) applyAttr("allres_p", A.allRes, 0);
      if (A.physRes) applyAttr("physicsres_p", A.physRes, 0);
      if (A.poisonRes) applyAttr("poisonres_p", A.poisonRes, 0);
      if (A.coldRes) applyAttr("coldres_p", A.coldRes, 0);
      if (A.fireRes) applyAttr("fireres_p", A.fireRes, 0);
      if (A.lightRes) applyAttr("lightingres_p", A.lightRes, 0);
      if (A.runPct) applyAttr("fastwalkrun_p", A.runPct, 0);
      if (A.atkSpeed) applyAttr("attackspeed_v", A.atkSpeed, 0);
      if (A.castSpeed) applyAttr("castspeed_v", A.castSpeed, 0);
      if (A.physPct) applyAttr("addphysicsdamage_p", A.physPct, 0);
      if (A.physMag) applyAttr("addphysicsmagic_v", A.physMag, 0);
      if (A.hitRec) applyAttr("fasthitrecover_v", A.hitRec, 0);
      if (A.luck) applyAttr("lucky_v", A.luck, 0);
      if (A.allSkill) applyAttr("allskill_v", A.allSkill, 0);
      if (A.crit) applyAttr("enhancehit_rate", A.crit, 227);
      if (A.block) applyAttr("block_rate", A.block, 226);
      if (A.skillEnh) applyAttr("skill_enhance", A.skillEnh, 243);
    }
  }
  // Ngoại trang XOYO (tab XOYO riêng — máy chủ tính bậc: may-chu/xoyo-ngoaitrang.js tinh): bậc Mị Lực -> sinh lực / nội lực tối đa;
  // bậc Danh Vọng -> kháng hút % + tăng hiệu quả kỹ năng % (bỏ qua kháng tính % của XOYO: bản Node chưa có chỉ số này — chỉ hiện ở tab)
  const xcs = hero && hero.xoyoNt && hero.xoyoNt.cs;
  if (xcs) {
    applyAttr("lifemax_v", xcs.hp | 0, 0);
    applyAttr("manamax_v", xcs.mp | 0, 0);
    applyAttr("anti_sorbdamage_yan_p", xcs.khangHut | 0, 0);
    applyAttr("skill_enhance", xcs.kyNang | 0, 243);
    if (xcs.boQuaKhang) applyAttr("anti_allres_yan_p", xcs.boQuaKhang | 0, 0);
  }
  // huân chương XOYO đang đeo (settings/transmog/medal.txt skillid -> script/skill/transmog/transmog.lua): [khóa, trị]
  const xmd = hero && hero.xoyoNt && hero.xoyoNt.lk && hero.xoyoNt.lk.medal;
  if (xmd && Array.isArray(xmd.attr)) for (const [k, v] of xmd.attr) applyAttr(k, +v || 0, k === "skill_enhance" ? 243 : k === "block_rate" ? 226 : 0);
  // Phần 5 (anh Khoai 11/12 — máy chủ may-chu/p5.js tinhCs -> hero.ace.xb [[khóa, trị, mã phụ?]]): Trùng Sinh 6 – 7, Thành Tựu, Danh Hiệp…
  // bỏ qua kháng (anti_*res_yan_p) -> B.boQua (rules.js heroDamage, vocong.js khangBq)
  for (const r of (hero && hero.ace && Array.isArray(hero.ace.xb) && hero.ace.xb) || []) {
    if (!Array.isArray(r)) continue;
    applyAttr(r[0], +r[1] || 0, r[2] | 0);
  }
  return B;
}
// sức mạnh / thân pháp / sinh khí / nội công đang có = điểm gốc + điểm đã cộng + dòng xanh có tác dụng của đồ đang mặc — yêu cầu của món so với
// số này như client (engine KItemList::EnoughAttrib so với m_nCurStrength…, đã cộng đồ đang mặc; tháo đồ không bắt tháo món khác — anh 30/10
// "các dòng sinh khí sức mạnh thân pháp trên trang bị không cộng vào chỉ số như trên client"). GIỐNG may-chu/do.js diemCo
export function diemCo(hero) {
  const B = equipStats(hero, !hero.rideOff), s = hero.start || {}, a = hero.attr || {};
  return { str: (s.str || 0) + (a.str || 0) + B.str, dex: (s.dex || 0) + (a.dex || 0) + B.dex, vit: (s.vit || 0) + (a.vit || 0) + B.vit, eng: (s.eng || 0) + (a.eng || 0) + B.eng };
}

// loại vũ khí đang cầm cho giới hạn vũ khí của võ công (skills.txt EqtLimit): −1 tay không (cả triền thủ — vũ khí quyền, p 6), 0 kiếm,
// 1 đao, 2 côn, 3 thương, 4 chùy, 5 song đao (p của món cận chiến), 100 + p ám khí (0 phi tiêu, 1 phi đao, 2 tụ tiễn)
export function weaponKind(hero) {
  const w = hero.equip && hero.equip.Weapon, x = w && ItemDB.item(w.k);
  if (!x) return -1;
  if (x.t === 1) return 100 + (x.p | 0);
  return (x.p | 0) === 6 ? -1 : x.p | 0;
}

// đang cầm ám khí (vũ khí tầm xa) -> đòn thường bắn đạn bay, sát thương theo Thân pháp
export function syncRanged(hero) {
  const w = hero.equip && hero.equip.Weapon, x = w && ItemDB.item(w.k);
  if (x && x.t === 1) hero.ranged = true; else delete hero.ranged;
}

// kiểu dáng đang hiện: đồ đang mặc, xuống ngựa (nút Lên xuống ngựa) thì bỏ ngựa
export const looksOf = (hero) => {
  const L = { ...(hero.looks || {}) };
  const w = hero.equip && hero.equip.Weapon, wx = w && ItemDB.item(w.k);
  if (wx && wx.id > 0) L.weapon = wx.xh || wx.id;
  // Ưu tiên ngoại trang đã đổi tại Cẩm Tú Nương (không bị đè bởi vũ khí đang mặc)
  const nt = hero && hero.ace && hero.ace.ngoaiTrang;
  if (nt && typeof nt === "object") {
    if (nt.weapon > 0) L.weapon = nt.weapon | 0;
    if (nt.helm > 0) L.helm = nt.helm | 0;
    if (nt.armor > 0) L.armor = nt.armor | 0;
    if (nt.mantle != null) L.mantle = nt.mantle | 0;
  }
  // ngoại trang XOYO đang mặc (tab XOYO — máy chủ gửi hero.xoyoNt.lk): đè sau cùng; ngựa chỉ đổi hình khi đang cưỡi ngựa thật
  const xl = hero && hero.xoyoNt && hero.xoyoNt.lk;
  if (xl) { if (xl.armor > 0) L.armor = xl.armor; if (xl.helm > 0) L.helm = xl.helm; if (xl.horse > 0 && L.horse > 0) L.horse = xl.horse; }
  if (hero.rideOff) L.horse = 0;
  return L;
};

// Công cụ thử: mặc món k (from = chỉ số món trong túi, hoặc null = món mới không dòng). Món cũ ở ô đó trả vào túi. Trả về ô đã mặc
// hoặc null nếu món không mặc được. main.js gửi kết quả lên máy chủ (tài khoản quản trị).
export function wear(hero, k, from = null) {
  const x = ItemDB.item(k); if (!x) return null;
  let slot = SLOT_OF[x.t]; if (!slot) return null;
  hero.equip = hero.equip || {};
  if (slot === "Ring1" && hero.equip.Ring1 && !hero.equip.Ring2) slot = "Ring2";
  const old = hero.equip[slot];
  let it = { k, d: [] };
  if (from != null && hero.bag && hero.bag[from] && hero.bag[from].k === k) it = hero.bag.splice(from, 1)[0];
  if (old) (hero.bag = hero.bag || []).push(old);
  hero.equip[slot] = it;
  hero.looks = hero.looks || {};
  const ox = old && ItemDB.item(old.k);
  if (ox && ox.g) delete hero.looks[ox.g];
  if (x.g) hero.looks[x.g] = x.xh || x.id;
  syncRanged(hero);
  return slot;
}
// Công cụ thử: tháo món ở ô slot về túi
export function unwear(hero, slot) {
  const it = hero.equip && hero.equip[slot]; if (!it) return null;
  delete hero.equip[slot];
  const x = ItemDB.item(it.k);
  if (x && x.g && hero.looks) delete hero.looks[x.g];
  (hero.bag = hero.bag || []).push(it);
  syncRanged(hero);
  return it.k;
}
