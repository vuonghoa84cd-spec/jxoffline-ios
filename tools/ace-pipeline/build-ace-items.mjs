// Biên dịch toàn bộ bảng trang bị & vật phẩm từ CLIEN_ACEV5/settings/item/004/
// thành assets/data/ace-items.json (UTF-8 chuẩn, 1:1 với ACEV5).
// Chạy: d:\PROJECT\JXOFFLINE\node\node.exe d:\PROJECT\JXOFFLINE\tools\ace-pipeline\build-ace-items.mjs

import fs from "node:fs";
import path from "node:path";
import { tcvn3BufToUtf8, cleanJxText } from "./tcvn3.mjs";

const ACE_ITEM_DIR = "d:/PROJECT/ACE_WEB/CLIEN_ACEV5/settings/item/004";
const VL_ROOT = "d:/PROJECT/JXOFFLINE";
const ATTR_JSON = JSON.parse(fs.readFileSync(path.join(VL_ROOT, "assets/data/attr.json"), "utf8"));
const ATTR_BY_ID = ATTR_JSON.attrs || {};

function readTsv(file) {
  const txt = tcvn3BufToUtf8(fs.readFileSync(path.join(ACE_ITEM_DIR, file)));
  const lines = txt.split(/\r?\n/);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i] || !lines[i].trim()) continue;
    rows.push({ line: i, cols: lines[i].split("\t") });
  }
  return rows;
}

const num = (v) => {
  if (v == null || v === "") return 0;
  const s = String(v).replace(/%$/, "").trim();
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};

// Map đường dẫn \spr\item\... -> đường dẫn tương đối icon PNG (nếu có sẵn trong assets/web/icon) hoặc giữ nguyên đường dẫn .spr
const ICON_ROOT = path.join(VL_ROOT, "assets/web/icon");
const SPR_ROOT = "d:/PROJECT/ACE_WEB/CLIEN_ACEV5";
const SPR_MAP = (() => { try { return JSON.parse(fs.readFileSync(path.join(ICON_ROOT, "spr-map.json"), "utf8")); } catch { return {}; } })();
function resolveIcon(sprPath) {
  if (!sprPath) return "";
  const norm = sprPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const noSpr = norm.replace(/^spr\//i, "");
  const asPng = noSpr.replace(/\.spr$/i, ".png");
  if (fs.existsSync(path.join(ICON_ROOT, asPng))) return asPng;
  // icon đã đổi từ SPR (build-ace-icons-spr.mjs — gồm cả tên GBK) -> PNG; chưa có thì giữ đường dẫn spr (chạy build-ace-icons-spr.mjs sau)
  const dec = norm.replace(/\\/g, "/");
  if (SPR_MAP[dec]) return SPR_MAP[dec];
  return "spr:" + norm;
}

// 1. Đọc magicattrib_ge.txt (1-based index = line number)
const geMagic = {};
for (const { line, cols } of readTsv("magicattrib_ge.txt")) {
  const attrId = num(cols[4]);
  const attrInfo = ATTR_BY_ID[attrId];
  if (!attrInfo || !attrInfo.key) continue;
  geMagic[line] = {
    k: attrInfo.key,
    min: num(cols[5]),
    max: num(cols[6]),
    p2: num(cols[7]),
    p2max: num(cols[8]),
    p3: num(cols[9]),
    p3max: num(cols[10]),
  };
}

// 2. Parse BaseAttrib (cols 13..33) & RequireAttrib (cols 34..45) — giữ đúng mảng req [[key, val]] như JXOFFLINE + field tra cứu nhanh
function parseBaseAndReq(cols) {
  const base = [];
  for (let i = 13; i <= 31; i += 3) {
    const id = num(cols[i]);
    if (!id) continue;
    const info = ATTR_BY_ID[id];
    const mn = num(cols[i + 1]), mx = num(cols[i + 2]);
    if (info && info.key && (mn || mx)) base.push([info.key, mx || mn, mn]);
  }
  const reqObj = {};
  const req = [];
  for (let i = 34; i <= 44; i += 2) {
    const rt = num(cols[i]), rv = num(cols[i + 1]);
    if (!rt) continue;
    const info = ATTR_BY_ID[rt];
    if (info && info.key) req.push([info.key, rv]);
    if (rt === 32) reqObj.str = rv;
    else if (rt === 33) reqObj.dex = rv;
    else if (rt === 34) reqObj.vit = rv;
    else if (rt === 35) reqObj.eng = rv;
    else if (rt === 36) reqObj.lv = rv;
    else if (rt === 37) reqObj.ser = rv;
    else if (rt === 38) reqObj.sex = rv === 1 ? "f" : "m";
    else if (rt === 39) reqObj.fac = rv;
  }
  return { base, req, reqObj };
}

function resolveMagicList(ids) {
  const out = [];
  for (const id of ids) {
    const m = geMagic[id];
    if (!m) continue;
    // lưu [key, maxVal, minVal, maxVal, p2, p3]
    out.push([m.k, m.max, m.min, m.max, m.p2, m.p3]);
  }
  return out;
}

const items = {};     // k -> item metadata (tương thích ItemDB.by)
const baseMap = {};   // k -> base/req/intro (tương thích ItemDB.goc)
const catalog = {     // phân loại cho GM Tool — không bỏ sót bất kỳ món nào trong item/004
  hk: [], hkmp: [], bachkim: [], tuyetdinh: [],
  an: [], phiphong: [], trangsuc: [], matna: [], ngua: [],
  thuocmel: [], ms: [], qk: [],
};

// Map DetailType 10..14 -> nhóm chuyên biệt để không bỏ sót Ấn/Phi Phong/Trang Sức/Mặt Nạ/Ngựa nằm trong goldequip & platinaequip
const SPECIAL_CAT_OF_T = { 10: "ngua", 11: "matna", 12: "phiphong", 13: "an", 14: "trangsuc" };

// Đọc suite_activate_count.txt (số món cần mặc để kích toàn bộ dòng ẩn của mỗi bộ Hoàng Kim / Bạch Kim)
const suiteActCount = {};
for (const { cols } of readTsv("suite_activate_count.txt")) {
  const sn = num(cols[0]), ac = num(cols[1]);
  if (sn > 0 && ac > 0) suiteActCount[sn] = ac;
}
const suites = {}; // suiteKey ("g:1" | "p:1") -> { id, act, items: [{ k, n, t }] }
function addSuiteItem(suiteKey, suiteId, k, n, t) {
  if (!suiteId) return;
  if (!suites[suiteKey]) suites[suiteKey] = { id: suiteId, act: suiteActCount[suiteId] || 0, items: [], _types: new Set() };
  // Chỉ hiển thị 1 món đại diện chuẩn cho mỗi ô trang bị trong bộ (tránh trùng bản [Định thời] / bản sao)
  if (!suites[suiteKey]._types.has(t)) {
    suites[suiteKey]._types.add(t);
    suites[suiteKey].items.push({ k, n, t });
  }
}
const skillNames = {};
{
  const skTxt = tcvn3BufToUtf8(fs.readFileSync("d:/PROJECT/ACE_WEB/CLIEN_ACEV5/settings/skills.txt"));
  for (const line of skTxt.split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue;
    const c = line.split("\t");
    const name = (c[0] || "").trim();
    const id = num(c[2]);
    if (id > 0 && name) skillNames[id] = name;
  }
}

const SKIP_NAME = /^(không sử dụng|chưa mở|test|reserve|\s*)$/i;
function isValidName(n) {
  return n && n.length > 1 && !SKIP_NAME.test(n.trim());
}

// Map DetailType -> trường g trong h.looks để hiển thị hình mặc đồ & cưỡi ngựa trên nhân vật (kieuDang)
// Quy tắc JX1 PC: *res.txt cột 1 (cols[1]) là PartResID (1-based, dòng 1 là trống) -> jxchar.json dùng id = cols[1] - 1
const LOOK_G_OF_T = { 0: "weapon", 1: "weapon", 2: "armor", 7: "helm", 10: "horse", 12: "mantle" };
const loadResCol1 = (file) => {
  const m = {};
  for (const { line, cols } of readTsv(file)) {
    const v = num(cols[1]);
    if (v > 0) m[line] = v;
  }
  return m;
};
const horseResByLine = loadResCol1("horseres.txt");
const meleeResByLine = loadResCol1("meleeres.txt");
const armorResByLine = loadResCol1("armorres.txt");
const helmResByLine = loadResCol1("helmres.txt");
const goldResByLine = loadResCol1("goldequipres.txt");
const platResByLine = loadResCol1("platinaequipres.txt");

// Map NpcTemplateId -> NpcResType (chỉ giữ type có thật trong assets/web/npc/npc.json) cho Mặt nạ (t === 11)
const NPC_JSON = JSON.parse(fs.readFileSync(path.join(VL_ROOT, "assets/web/npc/npc.json"), "utf8"));
const VALID_NPC_TYPES = new Set(Object.keys(NPC_JSON.types || {}));
const NPC_RES_BY_TPL = {};
{
  const npcLines = fs.readFileSync("d:/PROJECT/ACE_WEB/CLIEN_ACEV5/settings/npcs.txt", "latin1").split(/\r?\n/);
  for (let i = 1; i < npcLines.length; i++) {
    const c = npcLines[i].split("\t");
    const res = (c[11] || "").trim();
    if (res && VALID_NPC_TYPES.has(res)) NPC_RES_BY_TPL[i - 1] = res;
  }
}
function resolveMaskRes(t, cols) {
  if (t !== 11) return "";
  const tplId = num(cols[14]);
  return tplId > 0 ? (NPC_RES_BY_TPL[tplId] || "") : "";
}

// Map ParticularType (p) & tên ngựa ACEV5 -> hàng 1-based chính xác trong jxchar.json (horsef/horsem/horseb)
// ĐÃ ĐỐI CHIẾU 1:1 PC npcres (Ä-Ö÷½Ç¦íÖ-.txt) vs jxchar.json: horseres.txt cột 1 trừ 1 (row 1 = trống -> Xích Thố = 1, Chiếu Dạ = 2, Đích Lô = 3...).
const HORSE_RES_BY_P = {
  6: 11, 7: 12, 8: 13, 9: 14, 10: 14, 11: 16, 12: 16, 13: 18,
  14: 19, 15: 20, 16: 21, 17: 22, 18: 23,
  19: 13, 20: 11, 21: 12,
  22: 24, 23: 25, 24: 26, 25: 27, 26: 28, 27: 29, 28: 30, 29: 31,
  33: 32, 34: 33, 35: 34, 36: 35,
};
function horseResByName(name) {
  if (/hỏa viêm|lam lân thần lộc/i.test(name)) return 32;
  if (/hắc tinh|kinh lôi/i.test(name)) return 33;
  if (/hắc h[oỏó]a/i.test(name)) return 34;
  if (/giao phong/i.test(name)) return 35;
  if (/hãn huyết long câu/i.test(name)) return 23;
  if (/long tinh hắc hổ/i.test(name)) return 22;
  if (/kim t[iì]nh bạch hổ/i.test(name)) return 21;
  if (/hỏa t[iì]nh kim hổ/i.test(name)) return 20;
  if (/kim tinh hổ vương/i.test(name)) return 19;
  if (/siêu quang/i.test(name)) return 18;
  if (/đằng vụ|du huy/i.test(name)) return 16;
  if (/tuyệt địa|xích long câu/i.test(name)) return 14;
  if (/phi vân|phong vân bạch mã/i.test(name)) return 13;
  if (/phiên vũ|phong vân thần mã/i.test(name)) return 12;
  if (/bôn tiêu|phong vân chiến mã/i.test(name)) return 11;
  if (/tuyệt ảnh/i.test(name)) return 10;
  if (/hoàng mã|hoàng phiêu|phi hoàng/i.test(name)) return 9;
  if (/bạch mã|ngọc hoa thông|túc sương/i.test(name)) return 8;
  if (/hồng mã|hồng ly|hãn huyết mã|xích ký/i.test(name)) return 7;
  if (/ô vân/i.test(name)) return 6;
  if (/thanh mã|thanh thông|tử lưu|hoa lưu/i.test(name)) return 5;
  if (/hắc mã|hắc kỳ|ô chùy/i.test(name)) return 4;
  if (/đích lô/i.test(name)) return 3;
  if (/chiếu dạ/i.test(name)) return 2;
  if (/xích thố/i.test(name)) return 1;
  if (/dương sa/i.test(name)) return 28;
  if (/ngự phong/i.test(name)) return 29;
  if (/truy điện/i.test(name)) return 30;
  if (/lưu tinh/i.test(name)) return 31;
  if (/sư tử|bạch sư/i.test(name)) return 24;
  if (/lạc đà/i.test(name)) return 25;
  if (/dương đà/i.test(name)) return 26;
  if (/hươu đốm/i.test(name)) return 27;
  return 0;
}
function isGarbledHorseName(name) {
  return /^201[34]|°ì|±Ú|ÂƠ|áờ/.test(name);
}

// Quy đổi Res ID chuẩn 1:1 cho từng loại trang bị (t, p, cl, rawPartId từ *res.txt cột 1, name, isTD)
// Chú ý: jxchar.json có đủ 20 frame kiếm cho ID 37 (nữ fm_rw_034), 38 (nam ma_rw_034 / nữ fm_rw_035); ID 34, 35, 40, 42, 43 thiếu frame hoặc > 54 không có trong gói
const MELEE_TD_BY_P = { 0: 22, 1: 33, 2: 41, 3: 39, 4: 44, 5: 30, 6: 45 }; // Kiếm(22) / Đao(33) / Côn(41) / Thương(39) / Chùy(44) / Song Đao(30) / Triền Thủ(45)
const MELEE_DEF_BY_P = { 0: 22, 1: 24, 2: 28, 3: 26, 4: 32, 5: 30, 6: 1 };
const INCOMPLETE_WEAPON_RES = new Set([34, 35, 40, 42, 43, 49, 50, 51, 52, 53, 54]);
function resolveLookId(t, p, cl, rawPart, name, isTD = false, horseLine = 0) {
  if (t === 1) return 20; // Ám khí (tiêu / phi đao / tụ tiễn)
  if (t === 0) {
    if (isTD) {
      if (p === 0) {
        if (/tam nga/i.test(name)) return 37;
        if (/thiên địa|nhân kiếm|lôi động/i.test(name)) return 38;
      }
      return MELEE_TD_BY_P[p] || 22;
    }
    let wid = rawPart > 1 ? rawPart - 1 : 0;
    if (!wid && p === 0) {
      if (/vô gian ỷ thiên/i.test(name)) wid = 37;
      else if (/lăng nhạc|cập phong/i.test(name)) wid = 38;
    }
    if (!wid) {
      const mr = meleeResByLine[p * 10 + Math.min(10, Math.max(1, cl)) + 1] || meleeResByLine[p * 10 + 2] || 0;
      wid = mr > 1 ? mr - 1 : 0;
    }
    if (!wid || wid > 54 || INCOMPLETE_WEAPON_RES.has(wid)) return MELEE_TD_BY_P[p] || MELEE_DEF_BY_P[p] || 22;
    return wid;
  }
  if (t === 10) {
    const byName = horseResByName(name);
    if (byName > 0) return byName;
    if (HORSE_RES_BY_P[p]) return HORSE_RES_BY_P[p];
    // horseres.txt: dòng 1 là trống, item dòng L ở horse.txt tương ứng dòng L + 1 ở horseres.txt; jx_id = col1 - 1
    const raw = (horseLine > 0 ? horseResByLine[horseLine + 1] : 0)
      || horseResByLine[p * 10 + Math.min(10, Math.max(1, cl)) + 1]
      || horseResByLine[p * 10 + 2] || 0;
    const hr = raw > 1 ? raw - 1 : 0;
    if (hr === 15) return 14;
    if (hr === 17) return 16;
    return hr > 0 ? hr : 9;
  }
  if (t === 2) {
    if (rawPart > 1) return rawPart - 1;
    const ar = armorResByLine[p * 10 + Math.min(10, Math.max(1, cl)) + 1] || armorResByLine[p * 10 + 2] || 0;
    return ar > 1 ? ar - 1 : 19;
  }
  if (t === 7) {
    if (rawPart > 1) return rawPart - 1;
    const hr = helmResByLine[p * 10 + Math.min(10, Math.max(1, cl)) + 1] || helmResByLine[p * 10 + 2] || 0;
    return hr > 1 ? hr - 1 : 19;
  }
  if (t === 12) return 1; // Phi Phong trong jxchar.json
  return 0;
}

// 3. goldequip.txt (Hoàng Kim thường, HKMP, Tuyệt Đỉnh)
for (const { line, cols } of readTsv("goldequip.txt")) {
  const name = (cols[0] || "").trim();
  if (!isValidName(name)) continue;
  const t = num(cols[2]), p = num(cols[3]);
  const w = Math.max(1, num(cols[6]) || 1), h = Math.max(1, num(cols[7]) || 1);
  const intro = (cols[8] || "").trim();
  const ser = cols[9] !== "" ? num(cols[9]) : -1;
  const price = num(cols[10]), cl = num(cols[11]) || 10;
  const { base, req, reqObj } = parseBaseAndReq(cols);
  const magIds = [46, 47, 48, 49, 50, 51].map((i) => num(cols[i])).filter(Boolean);
  const magic = resolveMagicList(magIds);
  const suite = num(cols[52]);
  const suiteKey = suite > 0 ? `g:${suite}` : "";
  const isTD = /tuyệt đỉnh/i.test(name);
  const isMP = !isTD && (reqObj.fac != null || /hoàng kim môn phái/i.test(intro) || (suite >= 1 && suite <= 40));
  const gr = isTD ? "tuyetdinh" : (isMP ? "hkmp" : "hk");
  const k = `ace:ge:${line}`;
  const lookId = resolveLookId(t, p, cl, goldResByLine[line] || 0, name, isTD, 0);
  items[k] = {
    k, n: name, t, p, gr, lv: reqObj.lv || 1, s: ser >= 0 && ser <= 4 ? ser : -1,
    f: reqObj.fac != null ? reqObj.fac : -1, x: reqObj.sex != null ? reqObj.sex : -1,
    ...(LOOK_G_OF_T[t] ? { g: LOOK_G_OF_T[t] } : {}),
    ...(lookId > 0 ? { id: lookId } : {}), ic: resolveIcon(cols[4]), c: [w, h],
    suite, ...(suiteKey ? { suiteKey } : {}), ace: 1, magic,
  };
  if (suiteKey) addSuiteItem(suiteKey, suite, k, name, t);
  baseMap[k] = { cl, price, intro, base, req, ...reqObj };
  catalog[gr].push(k);
  const spCat = SPECIAL_CAT_OF_T[t];
  if (spCat && spCat !== gr) catalog[spCat].push(k);
}

// 4. platinaequip.txt (Bạch Kim Môn Phái)
for (const { line, cols } of readTsv("platinaequip.txt")) {
  const name = (cols[0] || "").trim();
  if (!isValidName(name)) continue;
  const t = num(cols[2]), p = num(cols[3]);
  const w = Math.max(1, num(cols[6]) || 1), h = Math.max(1, num(cols[7]) || 1);
  const intro = (cols[8] || "").trim();
  const ser = cols[9] !== "" ? num(cols[9]) : -1;
  const price = num(cols[10]), cl = num(cols[11]) || 10;
  const { base, req, reqObj } = parseBaseAndReq(cols);
  const magIds = [46, 48, 50, 52, 54, 56].map((i) => num(cols[i])).filter(Boolean);
  const magic = resolveMagicList(magIds);
  const suite = num(cols[58]);
  const suiteKey = suite > 0 ? `p:${suite}` : "";
  const k = `ace:pe:${line}`;
  const lookId = resolveLookId(t, p, cl, platResByLine[line] || 0, name, false, 0);
  const maskRes = resolveMaskRes(t, cols);
  items[k] = {
    k, n: name, t, p, gr: "bachkim", lv: reqObj.lv || 1, s: ser >= 0 && ser <= 4 ? ser : -1,
    f: reqObj.fac != null ? reqObj.fac : -1, x: reqObj.sex != null ? reqObj.sex : -1,
    ...(LOOK_G_OF_T[t] ? { g: LOOK_G_OF_T[t] } : {}),
    ...(lookId > 0 ? { id: lookId } : {}),
    ...(maskRes ? { maskRes } : {}),
    ic: resolveIcon(cols[4]), c: [w, h],
    suite, ...(suiteKey ? { suiteKey } : {}), ace: 1, magic,
  };
  if (suiteKey) addSuiteItem(suiteKey, suite, k, name, t);
  baseMap[k] = { cl, price, intro, base, req, ...reqObj };
  catalog.bachkim.push(k);
  const spCat = SPECIAL_CAT_OF_T[t];
  if (spCat && !(spCat === "ngua" && isGarbledHorseName(name))) catalog[spCat].push(k);
}

// 5. Các ô đặc biệt: horse (10), mask (11), mantle (12), signet (13), shipin (14)
function loadSpecialEquip(file, prefix, catKey, defaultDetail) {
  for (const { line, cols } of readTsv(file)) {
    const name = (cols[0] || "").trim();
    if (!isValidName(name)) continue;
    const t = cols[2] !== "" ? num(cols[2]) : defaultDetail;
    const p = num(cols[3]);
    const w = Math.max(1, num(cols[6]) || 1), h = Math.max(1, num(cols[7]) || 1);
    const intro = (cols[8] || "").trim();
    const ser = cols[9] !== "" ? num(cols[9]) : -1;
    const price = num(cols[10]), cl = num(cols[11]) || 1;
    const { base, req, reqObj } = parseBaseAndReq(cols);
    const k = `ace:${prefix}:${line}`;
    // Base attributes trên ngựa/ấn/phi phong/trang sức/mặt nạ hiển thị như dòng thuộc tính chính
    const magic = base.map(([ak, mx, mn]) => [ak, mx, mn, mx, 0, 0]);
    const gr = /tuyệt đỉnh/i.test(name) ? "tuyetdinh" : catKey;
    const resId = resolveLookId(t, p, cl, 0, name, gr === "tuyetdinh", t === 10 ? line : 0);
    const maskRes = resolveMaskRes(t, cols);
    items[k] = {
      k, n: name, t, p, gr, lv: reqObj.lv || 1, s: ser >= 0 && ser <= 4 ? ser : -1,
      f: reqObj.fac != null ? reqObj.fac : -1, x: reqObj.sex != null ? reqObj.sex : -1,
      ...(LOOK_G_OF_T[t] ? { g: LOOK_G_OF_T[t] } : {}),
      ...(resId > 0 ? { id: resId } : {}),
      ...(maskRes ? { maskRes } : {}),
      ic: resolveIcon(cols[4]), c: [w, h], ace: 1, magic,
    };
    baseMap[k] = { cl, price, intro, base, req, ...reqObj };
    catalog[catKey].push(k);
    if (gr === "tuyetdinh" && catKey !== "tuyetdinh") catalog.tuyetdinh.push(k);
  }
}

loadSpecialEquip("horse.txt", "hr", "ngua", 10);
loadSpecialEquip("mask.txt", "mk", "matna", 11);
loadSpecialEquip("mantle.txt", "mt", "phiphong", 12);
loadSpecialEquip("signet.txt", "sg", "an", 13);
loadSpecialEquip("shipin.txt", "sp", "trangsuc", 14);

// 6. magicscript.txt (6,1,P) — bao gồm Cẩm Nang Đồng Hành (4903), Hộ Mạch Đơn (3203), Thần Hành Phù (1266), Võ Lâm Lệnh (4905), Rương HK...
const KTC_ORIG = (() => { try { return JSON.parse(fs.readFileSync(path.join(VL_ROOT, "assets/data/ky-tran-cac.json"), "utf8")); } catch { return { items: {} }; } })();
const REAL_MS_POTIONS = new Set([
  7, 8, 9, 10, 71, 113, 125, 191, 192, 193, 194, 195,
  220, 221, 222, 223, 224, 229, 230, 231, 232, 233,
  1181, 1401, 1765, 4912, 4913, 4916,
  4928, 4929, 4930, 4931, 4932, 4933, 4934, 4935, 4936, 4937, 4938, 4939, 4940, 4941, 4942, 4943, 4944,
]);
const seenMs = new Set();
for (const { line, cols } of readTsv("magicscript.txt")) {
  const name = (cols[0] || "").trim();
  const genre = num(cols[1]), detail = num(cols[2]), part = num(cols[3]);
  if (!isValidName(name) || !part || seenMs.has(part)) continue;
  seenMs.add(part);
  const w = Math.max(1, num(cols[6]) || 1), h = Math.max(1, num(cols[7]) || 1);
  const intro = (cols[8] || "").trim();
  const price = num(cols[10]);
  const stack = Math.max(1, num(cols[11]) || 1);
  const k = `ace:ms:${part}`;
  // Kế thừa công dụng 1:1 từ ky-tran-cac.json (Sách 90/120/150, Võ Lâm Mật Tịch, Tẩy Tủy Kinh, Đại Thành Bí Kíp, Mã bài, Phúc Duyên Lộ, Kim Tê...)
  const orig = KTC_ORIG.items && KTC_ORIG.items[`ms:${part}`];
  items[k] = {
    k, n: name, g: genre, d: detail, p: part, gr: "vp", ktc: 1, stack,
    ic: resolveIcon(cols[4]), c: [w, h], intro, price, ace: 1,
    ...(orig && orig.dung ? { dung: orig.dung } : {}),
  };
  catalog.ms.push(k);
  if (REAL_MS_POTIONS.has(part)) {
    catalog.thuocmel.push(k);
  }
}

// 6b. potion.txt (1,D,P) — toàn bộ thuốc cơ bản trong item/004/potion.txt
// Cột 13..21: 3 cặp (attrId, val, frames): 153 = hồi Sinh lực, 154 = hồi Nội lực, 155 = hồi Thể lực; khác = hoàn buff 5 phút
const POT_BUFF_BY_LINE = {
  26: { id: "ace:pot26", d: "Sinh lực tối đa +500", giay: 300, attrs: { lifemax_v: [500] } },
  27: { id: "ace:pot27", d: "Tốc độ di chuyển +20%", giay: 300, attrs: { fastwalkrun_p: [20] } },
  28: { id: "ace:pot28", d: "Sát thương vật lý +100", giay: 300, attrs: { addphysicsdamage_v: [100] } },
  29: { id: "ace:pot29", d: "Độ chính xác +500", giay: 300, attrs: { attackratingenhance_v: [500] } },
  30: { id: "ace:pot30", d: "Độ chính xác +500", giay: 300, attrs: { attackratingenhance_v: [500] } },
  31: { id: "ace:pot31", d: "Tốc độ đánh +50%", giay: 300, attrs: { attackspeed_v: [50] } },
  32: { id: "ace:pot32", d: "Phòng thủ vật lý +50%", giay: 300, attrs: { physicsres_p: [50] } },
  33: { id: "ace:pot33", d: "Kháng Lôi +50%", giay: 300, attrs: { lightingres_p: [50] } },
  34: { id: "ace:pot34", d: "Kháng Hỏa +50%", giay: 300, attrs: { fireres_p: [50] } },
  35: { id: "ace:pot35", d: "Kháng Độc +50%", giay: 300, attrs: { poisonres_p: [50] } },
};
const buffs = {};
for (const { line, cols } of readTsv("potion.txt")) {
  const name = (cols[0] || "").trim();
  if (!isValidName(name)) continue;
  const w = Math.max(1, num(cols[6]) || 1), h = Math.max(1, num(cols[7]) || 1);
  const intro = (cols[8] || "").trim();
  const price = num(cols[10]);
  const ic = resolveIcon(cols[4]);
  const k = `ace:pot:${line}`;
  const pb = POT_BUFF_BY_LINE[line];
  if (pb) {
    buffs[pb.id] = { n: name, d: pb.d, ic: ic && !ic.startsWith("spr:") ? ic : "item/medecine/obj-potion04.png", attrs: pb.attrs };
    items[k] = {
      k, n: name, g: 1, d: num(cols[2]), p: num(cols[3]), gr: "vp", ktc: 1, stack: 999,
      ic, c: [w, h], intro, price, ace: 1, dung: { loai: "trangThai", buff: pb.id, giay: pb.giay, lamMoi: 1 },
    };
  } else {
    let hp = null, mp = null;
    for (let slot = 0; slot < 3; slot++) {
      const aid = num(cols[13 + slot * 3]), val = num(cols[14 + slot * 3]), frm = num(cols[15 + slot * 3]);
      const ticks = Math.max(1, Math.round((frm || 100) / 10));
      if (aid === 153 && val > 0) hp = [val, ticks];
      else if (aid === 154 && val > 0) mp = [val, ticks];
    }
    if (!hp && !mp) {
      if (/sinh lực|khí huyết|hồi thiên|hoàn hồn|bánh chưng|đùi gà/i.test(name + " " + intro)) hp = [500, 10];
      if (/nội lực|ngưng thần|đại bổ|hoàn thần|thừa tiên|thất khiếu|ngũ hoa|hồi thiên tái tạo/i.test(name + " " + intro)) mp = [500, 10];
      if (!hp && !mp) hp = [300, 10];
    }
    items[k] = {
      k, n: name, g: 1, d: num(cols[2]), p: num(cols[3]), gr: "vp", thuoc: 1, stack: 999,
      ...(hp ? { hp } : {}), ...(mp ? { mp } : {}),
      ic, c: [w, h], intro, price, ace: 1,
    };
  }
  catalog.thuocmel.push(k);
}

// 7. questkey.txt (4,P) — bao gồm Tiền Đồng (417), Kim Loại Hiếm (2045), Tuyệt Đỉnh Tri Thức (2054)...
const seenQk = new Set();
for (const { line, cols } of readTsv("questkey.txt")) {
  const name = (cols[0] || "").trim();
  const genre = num(cols[1]), part = num(cols[2]);
  if (!isValidName(name) || !part || seenQk.has(part)) continue;
  seenQk.add(part);
  const w = Math.max(1, num(cols[5]) || 1), h = Math.max(1, num(cols[6]) || 1);
  const intro = (cols[7] || "").trim();
  const stack = Math.max(1, num(cols[9]) || 9999);
  const k = `ace:qk:${part}`;
  items[k] = {
    k, n: name, g: genre, p: part, gr: "vp", ktc: 1, stack,
    ic: resolveIcon(cols[3]), c: [w, h], intro, ace: 1,
  };
  catalog.qk.push(k);
}

// 8. Gắn cờ đặc biệt cho các item cốt lõi ACEV5
if (items["ace:ms:4903"]) {
  items["ace:ms:4903"].dung = { loai: "camNang" };
  items["ace:ms:4903"].stack = 1;
}
if (items["ace:qk:417"]) {
  items["ace:qk:417"].tienDong = 1;
  items["ace:qk:417"].stack = 9999;
}
if (items["ace:ms:3203"]) {
  items["ace:ms:3203"].hoMachDon = 1;
  items["ace:ms:3203"].stack = 9999;
  if (!items["ace:ms:3203"].ic || items["ace:ms:3203"].ic.startsWith("spr:")) {
    items["ace:ms:3203"].ic = "item/medecine/obj-potion05.png";
  }
}

// 8b. Gắn công dụng 1:1 ACEV5 cho toàn bộ thuốc buff MEL (hoiquanlinhduoclo.lua, hoiquanthaoduocdon.lua, hoiquanthuoc.lua, tienthaolo.lua, tuyetdinhtiendon.lua, quehoatuudacbiet.lua...)
const MS_BUFFS = {
  1181: { id: "ace:hqLdl", d: "Kinh nghiệm đánh quái ×10 (Hội Quán Linh Dược Lộ — 8 giờ)", giay: 28800, kinhNghiem: 10, attrs: { expenhance_p: [900] } },
  4912: { id: "ace:tdtd", d: "Kinh nghiệm đánh quái ×15 (Tuyệt Đỉnh Tiên Đơn — 8 giờ, dùng chung với Tiên Thảo Lộ & Linh Dược Lộ)", giay: 28800, kinhNghiem: 15, attrs: { expenhance_p: [1400] } },
  4913: { id: "ace:qhtDb", d: "May mắn +20 (Quế Hoa Tửu Đặc Biệt — 8 giờ)", giay: 28800, mayMan: 20, attrs: { lucky_v: [20] } },
  4916: { id: "ace:hqTdd", d: "Hồi 50 Sinh lực & 50 Nội lực mỗi 0,5 giây (7 ngày)", giay: 604800, attrs: { lifereplenish_v: [50], manareplenish_v: [50] } },
  4928: { id: "ace:hq4928", d: "Tốc độ xuất chiêu ngoại & nội +20%", giay: 2700, attrs: { attackspeed_v: [20], castspeed_v: [20] } },
  4929: { id: "ace:hq4929", d: "Phòng thủ vật lý +30%", giay: 2700, attrs: { physicsres_p: [30] } },
  4930: { id: "ace:hq4930", d: "Kháng độc +30%", giay: 2700, attrs: { poisonres_p: [30] } },
  4931: { id: "ace:hq4931", d: "Kháng băng +30%", giay: 2700, attrs: { coldres_p: [30] } },
  4932: { id: "ace:hq4932", d: "Kháng hỏa +30%", giay: 2700, attrs: { fireres_p: [30] } },
  4933: { id: "ace:hq4933", d: "Kháng lôi +30%", giay: 2700, attrs: { lightingres_p: [30] } },
  4934: { id: "ace:hq4934", d: "Thời gian phục hồi +40%", giay: 2700, attrs: { fasthitrecover_v: [40] } },
  4935: { id: "ace:hq4935", d: "Giảm thời gian choáng 40%", giay: 2700, attrs: { stuntimereduce_p: [40] } },
  4936: { id: "ace:hq4936", d: "Giảm thời gian trúng độc 40%", giay: 2700, attrs: { poisontimereduce_p: [40] } },
  4937: { id: "ace:hq4937", d: "Giảm thời gian làm chậm 40%", giay: 2700, attrs: { freezetimereduce_p: [40] } },
  4938: { id: "ace:hq4938", d: "Sát thương vật lý ngoại +50%, nội +100", giay: 2700, attrs: { addphysicsdamage_p: [50], addphysicsmagic_v: [100] } },
  4939: { id: "ace:hq4939", d: "Độc sát ngoại +10, nội +10", giay: 2700, attrs: { addpoisondamage_v: [10], addpoisonmagic_v: [10] } },
  4940: { id: "ace:hq4940", d: "Băng sát ngoại +100, nội +100", giay: 2700, attrs: { addcolddamage_v: [100], addcoldmagic_v: [100] } },
  4941: { id: "ace:hq4941", d: "Hỏa sát ngoại +100, nội +100", giay: 2700, attrs: { addfiredamage_v: [100], addfiremagic_v: [100] } },
  4942: { id: "ace:hq4942", d: "Lôi sát ngoại +100, nội +100", giay: 2700, attrs: { addlightingdamage_v: [100], addlightingmagic_v: [100] } },
  4943: { id: "ace:hq4943", d: "Sinh lực tối đa +1000", giay: 2700, attrs: { lifemax_v: [1000] } },
  4944: { id: "ace:hq4944", d: "Nội lực tối đa +1000", giay: 2700, attrs: { manamax_v: [1000] } },
  71:   { id: "ace:ttl", d: "Kinh nghiệm đánh quái ×5 (Tiên Thảo Lộ — 8 giờ)", giay: 28800, kinhNghiem: 5, attrs: { expenhance_p: [400] } },
  1765: { id: "ace:ttlDb", d: "Kinh nghiệm đánh quái ×2 (Tiên Thảo Lộ đặc biệt — 8 giờ)", giay: 28800, kinhNghiem: 2, attrs: { expenhance_p: [100] } },
  113:  { id: "ace:tth", d: "Kinh nghiệm đánh quái +50% (1 giờ)", giay: 3600, kinhNghiem: 1.5, attrs: { expenhance_p: [50] } },
  1401: { id: "ace:ltttl", d: "Kinh nghiệm ×2 (24 giờ)", giay: 86400, kinhNghiem: 2, attrs: { expenhance_p: [100] } },
  125:  { id: "ace:qht", d: "May mắn +20 (Quế Hoa Tửu — 30 phút)", giay: 1800, mayMan: 20, attrs: { lucky_v: [20] } },
  7:    { id: "ace:ms7", d: "Kháng băng +50% (5 phút)", giay: 300, attrs: { coldres_p: [50] } },
  8:    { id: "ace:ms8", d: "Kháng lôi +50% (5 phút)", giay: 300, attrs: { lightingres_p: [50] } },
  9:    { id: "ace:ms9", d: "Kháng hỏa +50% (5 phút)", giay: 300, attrs: { fireres_p: [50] } },
  10:   { id: "ace:ms10", d: "Kháng độc +50% (5 phút)", giay: 300, attrs: { poisonres_p: [50] } },
  191:  { id: "ace:ms191", d: "Phòng thủ vật lý +50% (3 phút)", giay: 180, attrs: { physicsres_p: [50] } },
  192:  { id: "ace:ms192", d: "Kháng băng +50% (3 phút)", giay: 180, attrs: { coldres_p: [50] } },
  193:  { id: "ace:ms193", d: "Kháng lôi +50% (3 phút)", giay: 180, attrs: { lightingres_p: [50] } },
  194:  { id: "ace:ms194", d: "Kháng hỏa +50% (3 phút)", giay: 180, attrs: { fireres_p: [50] } },
  195:  { id: "ace:ms195", d: "Kháng độc +50% (3 phút)", giay: 180, attrs: { poisonres_p: [50] } },
  220:  { id: "ace:ms220", d: "Phòng thủ vật lý +30% (10 phút)", giay: 600, attrs: { physicsres_p: [30] } },
  221:  { id: "ace:ms221", d: "Kháng độc +30% (10 phút)", giay: 600, attrs: { poisonres_p: [30] } },
  222:  { id: "ace:ms222", d: "Kháng băng +30% (10 phút)", giay: 600, attrs: { coldres_p: [30] } },
  223:  { id: "ace:ms223", d: "Kháng hỏa +30% (10 phút)", giay: 600, attrs: { fireres_p: [30] } },
  224:  { id: "ace:ms224", d: "Kháng lôi +30% (10 phút)", giay: 600, attrs: { lightingres_p: [30] } },
  229:  { id: "ace:ms229", d: "Sát thương vật lý ngoại +50%, nội +100 (10 phút)", giay: 600, attrs: { addphysicsdamage_p: [50], addphysicsmagic_v: [100] } },
  230:  { id: "ace:ms230", d: "Độc sát +10 (10 phút)", giay: 600, attrs: { addpoisondamage_v: [10], addpoisonmagic_v: [10] } },
  231:  { id: "ace:ms231", d: "Băng sát +100 (10 phút)", giay: 600, attrs: { addcolddamage_v: [100], addcoldmagic_v: [100] } },
  232:  { id: "ace:ms232", d: "Hỏa sát +100 (10 phút)", giay: 600, attrs: { addfiredamage_v: [100], addfiremagic_v: [100] } },
  233:  { id: "ace:ms233", d: "Lôi sát +100 (10 phút)", giay: 600, attrs: { addlightingdamage_v: [100], addlightingmagic_v: [100] } },
};
for (const [part, cfg] of Object.entries(MS_BUFFS)) {
  const k = `ace:ms:${part}`;
  const it = items[k];
  if (!it) continue;
  it.stack = Math.max(it.stack || 1, 999);
  it.dung = { loai: "trangThai", buff: cfg.id, giay: cfg.giay, lamMoi: 1 };
  const ic = it.ic && !it.ic.startsWith("spr:") ? it.ic : "item/medecine/obj-potion04.png";
  buffs[cfg.id] = {
    n: it.n, d: cfg.d, ic, attrs: cfg.attrs,
    ...(cfg.kinhNghiem ? { kinhNghiem: cfg.kinhNghiem } : {}),
    ...(cfg.mayMan ? { mayMan: cfg.mayMan } : {}),
  };
}

// 8c. Gắn công dụng 1:1 cho vật phẩm đặc thù ACEV5 (Thần Hành Phù, Rương Hoàng Kim, Tín Vật Tống Kim, Lễ Bao, Lệnh Bài, Nguyên liệu...)
if (items["ace:ms:1266"]) { items["ace:ms:1266"].dung = { loai: "thanHanhPhu" }; items["ace:ms:1266"].stack = 1; }
if (items["ace:ms:4917"]) items["ace:ms:4917"].dung = { loai: "aceTinVatTK", diem: 2000, maxNgay: 10000 };
if (items["ace:ms:4947"]) items["ace:ms:4947"].dung = { loai: "aceVanBao" };
// Hành Hiệp Lộ Bao (script/global/mel/item/hanhhieplobao.lua): 10.000/ngày, 6% Kim Loại Hiếm (2 hoặc 4), 55% EXP theo cấp, 39% ngân lượng
if (items["ace:ms:4909"]) items["ace:ms:4909"].dung = { loai: "aceHanhHiep" };
// Lễ Bao Dã Tẩu Tiểu / Trung / Đại (lebaodatautieu/trung/dai.lua): 30% Kim Loại Hiếm, 30% Tiền Đồng, 30% điểm Tống Kim, 10% Hoàng Kim Lệnh
if (items["ace:ms:4960"]) items["ace:ms:4960"].dung = { loai: "aceLeBaoDT", ten: "Lễ Bao Dã Tẩu (Tiểu)", klh: 50, td: 100, tk: 30000, hkl: 5 };
if (items["ace:ms:4961"]) items["ace:ms:4961"].dung = { loai: "aceLeBaoDT", ten: "Lễ Bao Dã Tẩu (Trung)", klh: 100, td: 200, tk: 60000, hkl: 10 };
if (items["ace:ms:4962"]) items["ace:ms:4962"].dung = { loai: "aceLeBaoDT", ten: "Lễ Bao Dã Tẩu (Đại)", klh: 200, td: 400, tk: 100000, hkl: 20 };
// Cá câu được (pgaming/cauca/item.lua): Cá mập 1 triệu EXP + phanthuongcamap / Tôm 2 triệu EXP + phanthuongtom — thuong: [món, số, tỉ trọng] (do.js aceCa)
if (items["ace:ms:4895"]) items["ace:ms:4895"].dung = { loai: "aceCauCa", cu: "luoi", max: 5 }; // luoidanhca.lua MAXCOUNT = 5 (client chặn dùng -> cauCa)
if (items["ace:ms:4896"]) items["ace:ms:4896"].dung = { loai: "aceCauCa", cu: "cancau", han: 120 }; // canthulaonhan.lua nExpiredTime = 120
if (items["ace:ms:4897"]) items["ace:ms:4897"].dung = { loai: "aceHuongDan", tin: "Giun Đất: mồi câu cá. Ra Đảo Câu Cá (Vọng Giang Khách), đứng ở bến câu rồi bấm dùng Cần Câu Trúc — mỗi lần câu tốn 1 Giun Đất." };
if (items["ace:ms:4898"]) items["ace:ms:4898"].dung = {"loai": "aceCa", "exp": 1000000, "thuong": [["ace:ms:124", 1, 50], ["ace:ms:4905", 1, 50]]};
if (items["ace:ms:4902"]) items["ace:ms:4902"].dung = {"loai": "aceCa", "exp": 2000000, "thuong": [["ace:ms:4905", 2, 30], ["ace:qk:2045", 5, 9], ["ace:ms:124", 2, 40], ["ace:ms:4906", 1, 10], ["ace:ms:4907", 1, 10], ["ace:ms:4908", 1, 1]]};
// 4 Lệnh bài vinh dự (script/missions/leaguematch/item/honour.lua: Hoàng Kim 500 / Bạch Ngân 100 / Thanh Đồng 50 / Hàn Thiết 10)
const VINH_DU = { 1254: 500, 1255: 100, 1256: 50, 1257: 10 };
for (const [part, diem] of Object.entries(VINH_DU)) {
  if (items[`ace:ms:${part}`]) items[`ace:ms:${part}`].dung = { loai: "aceVinhDu", diem };
}

// 10 Rương Hoàng Kim nguyên bộ 1:1 theo script/global/mel/item/ruong*.lua
const RUONG_BO = {
  4918: { ten: "Kim Phong", ids: [177, 178, 179, 180, 181, 182, 183, 184, 185] },
  4919: { ten: "Thiên Hoàng", ids: [168, 169, 170, 171, 172, 173, 174, 175, 176] },
  4920: { ten: "Hiệp Cốt", ids: [186, 187, 188, 189] },
  4921: { ten: "Nhu Tình", ids: [190, 191, 192, 193] },
  4922: { ten: "Định Quốc", ids: [159, 160, 161, 162, 163] },
  4923: { ten: "An Bang", ids: [164, 165, 166, 167] },
  4924: { ten: "Vinh Diệu", ids: [214, 215] },
  4925: { ten: "Kim Quang", ids: [194, 195, 196, 197, 198, 199, 200, 201, 202, 203] },
  4926: { ten: "Động Sát", ids: [143, 144, 145, 146] },
  4927: { ten: "Hồng Ảnh", ids: [204, 205, 206, 207] },
};
for (const [part, cfg] of Object.entries(RUONG_BO)) {
  if (items[`ace:ms:${part}`]) items[`ace:ms:${part}`].dung = { loai: "aceRuongBo", ten: cfg.ten, ids: cfg.ids };
}
// Bảo Rương Trấn Bang 1:1 theo script/global/mel/item/ruongtranbang.lua (đủ 22 món, cần Chìa Khóa Hoàng Kim ace:ms:4889)
if (items["ace:ms:4904"]) {
  items["ace:ms:4904"].dung = {
    loai: "aceRuongNgauNhien",
    ten: "Trấn Bang Chi Bảo",
    chia: "ace:ms:4889",
    ids: [769, 771, 776, 793, 796, 801, 808, 811, 816, 829, 834, 843, 854, 855, 868, 874, 876, 881, 888, 891, 898, 901],
  };
}
// 10 Bảo Rương Hoàng Kim Môn Phái 1:1 theo script/global/mel/item/ruonghoangkim.lua (cần gia nhập phái + Chìa Khóa Hoàng Kim ace:ms:4889)
const RUONG_HKMP = {
  4879: { ten: "Thiên Vương", ids: [16, 17, 21, 22, 26, 27, 18, 23, 28, 19, 24, 29, 20, 25, 30] },
  4880: { ten: "Ngũ Độc", ids: [57, 61, 66, 56, 62, 67, 58, 63, 68, 59, 64, 69, 60, 65, 70] },
  4881: { ten: "Thúy Yên", ids: [46, 47, 51, 52, 48, 53, 49, 54, 50, 55] },
  4882: { ten: "Côn Lôn", ids: [126, 127, 131, 132, 137, 128, 133, 136, 129, 134, 138, 130, 135, 139, 140] },
  4883: { ten: "Thiên Nhẫn", ids: [101, 102, 106, 107, 111, 112, 103, 108, 113, 104, 109, 114, 105, 110, 115] },
  4884: { ten: "Thiếu Lâm", ids: [1, 2, 6, 7, 11, 12, 3, 8, 13, 4, 9, 14, 5, 10, 15] },
  4885: { ten: "Đường Môn", ids: [71, 76, 77, 81, 86, 87, 72, 73, 78, 79, 88, 89, 84, 85, 74, 75, 80, 82, 83, 90] },
  4886: { ten: "Nga My", ids: [31, 32, 36, 37, 41, 42, 33, 38, 43, 34, 39, 45, 35, 40, 44] },
  4887: { ten: "Võ Đang", ids: [116, 117, 121, 122, 118, 123, 119, 125, 120, 124] },
  4888: { ten: "Cái Bang", ids: [91, 92, 96, 93, 97, 94, 95, 98, 99, 100] },
};
for (const [part, cfg] of Object.entries(RUONG_HKMP)) {
  if (items[`ace:ms:${part}`]) {
    items[`ace:ms:${part}`].dung = { loai: "aceRuongNgauNhien", ten: `Hoàng Kim ${cfg.ten}`, chia: "ace:ms:4889", canPhai: 1, ids: cfg.ids };
  }
}

// Vật phẩm nguyên liệu / lệnh bài trao đổi NPC (chuột phải hiện đúng hướng dẫn 1:1 theo script gốc, không tiêu hao)
const HUONG_DAN = {
  3203: "Hộ Mạch Đơn: dùng để đả thông Kinh Mạch (mở F3 → Kinh Mạch hoặc bấm F6).",
  4889: "Chìa Khóa Hoàng Kim: dùng để mở Bảo Rương Hoàng Kim Môn Phái và Bảo Rương Trấn Bang.",
  4905: "Võ Lâm Lệnh: mang gặp Vũ Tuyệt Thần tại Hội Quán Võ Lâm để đổi vật phẩm.",
  4906: "Tống Kim Lệnh: mang gặp Thiên Diện Quân tại Hội Quán Võ Lâm để nâng cấp Mặt Nạ.",
  4907: "Phong Hỏa Lệnh: mang gặp Thiên Diện Quân nâng cấp Mặt Nạ hoặc Ngự Phong Hỏa trao đổi vật phẩm tại Hội Quán Võ Lâm.",
  4908: "Hoàng Kim Lệnh: mang gặp Chân Vũ Tôn tại Hội Quán Võ Lâm để nâng cấp hoặc trao đổi vật phẩm quý giá.",
  4914: "Lệnh Bài Boss Hoàng Kim Ngẫu Nhiên: dùng tại bản đồ luyện công để triệu hồi Boss Hoàng Kim ngẫu nhiên (đang đồng bộ hệ thống Boss MEL).",
  4915: "Lệnh Bài Boss Hoàng Kim Chỉ Định: dùng tại bản đồ luyện công để triệu hồi Boss Hoàng Kim theo chọn (đang đồng bộ hệ thống Boss MEL).",
  4945: "Lệnh Bài Sát Thủ: chỉ sử dụng được bên trong Huyền Cơ Các (bản đồ 1025).",
  4946: "Lệnh Bài Quái Vật: lệnh tạo/xóa bãi quái luyện công (có thể dùng tab Quái trong Công cụ thử ~).",
  4958: "Lệnh Bài Thần Bí: cần 40 cái mang gặp Thiên Cơ Lão Nhân để triệu hồi Boss Đại Hoàng Kim hoặc Tuyệt Đỉnh Vũ Đế để thách đấu.",
  4959: "Tuyệt Đỉnh Thạch: nguyên liệu chế tác Tuyệt Đỉnh Vũ Khí tại Tuyệt Đỉnh Vũ Đế (Hội Quán Võ Lâm).",
};
for (let p = 4948; p <= 4957; p++) HUONG_DAN[p] = "Thạch Chuyển Hóa: nguyên liệu chuyển đổi chủng loại vũ khí tại NPC Hội Quán Võ Lâm.";
for (const [part, tin] of Object.entries(HUONG_DAN)) {
  if (items[`ace:ms:${part}`]) items[`ace:ms:${part}`].dung = { loai: "aceHuongDan", tin };
}

// Chuẩn hóa act (số món kích hoạt đủ bộ) = min(act, số món thực tế trong bộ) hoặc số món thực tế nếu không có trong suite_activate_count.txt
for (const s of Object.values(suites)) {
  const n = s.items.length;
  s.act = s.act > 0 ? Math.min(s.act, n) : n;
  delete s._types;
}

const out = {
  format: "ace-v5-items",
  version: 4,
  built: new Date().toISOString(),
  source: "CLIEN_ACEV5/settings/item/004",
  counts: Object.fromEntries(Object.entries(catalog).map(([k, v]) => [k, v.length])),
  skillNames,
  suites,
  buffs,
  catalog,
  items,
  base: baseMap,
};

const outPath = path.join(VL_ROOT, "assets/data/ace-items.json");
fs.writeFileSync(outPath, JSON.stringify(out));
console.log("Wrote", outPath, "size MB:", (fs.statSync(outPath).size / 1048576).toFixed(2));
console.log("Counts:", out.counts);
console.log("Verify Cam Nang:", items["ace:ms:4903"]?.n, items["ace:ms:4903"]?.ic);
console.log("Verify Tien Dong:", items["ace:qk:417"]?.n, items["ace:qk:417"]?.ic);
console.log("Verify Ho Mach Don:", items["ace:ms:3203"]?.n, items["ace:ms:3203"]?.ic);
console.log("Verify sample HKMP:", items["ace:ge:1"]?.n, "magic lines:", items["ace:ge:1"]?.magic?.length);
console.log("Verify sample Bach Kim:", items["ace:pe:1"]?.n, "magic lines:", items["ace:pe:1"]?.magic?.length);
