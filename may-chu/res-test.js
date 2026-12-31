// Kiểm tra Res (5 chế độ: trang bị 14 phái đủ 10 món / ngựa / phi phong / danh hiệu / vòng sáng)
// Gắn 2 vật phẩm mũi tên (res:prev / res:next) vào phím tắt 1–9 để lùi / tiến nhanh, không tiêu hao.
// Trạng thái lưu tại h.ace.resTest (tránh thêm khóa cấp cao ngoài GIU -> kiem-giu.js OK).
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do");
const AGM = require("./ace-gm");
const XNT = require("./xoyo-ngoaitrang");

const GOC = path.join(__dirname, "..");
const doc = (f, md) => { try { return JSON.parse(fs.readFileSync(path.join(GOC, f), "utf8")); } catch { return md; } };

const PHAI = [
  "Thiếu Lâm", "Thiên Vương", "Đường Môn", "Ngũ Độc", "Nga My", "Thúy Yên", "Cái Bang",
  "Thiên Nhẫn", "Võ Đang", "Côn Lôn", "Hoa Sơn", "Vũ Hồn", "Tiêu Dao", "Dương Môn",
];

const GEAR_SLOTS = ["Cap", "Cloth", "Weapon", "Necklace", "Ring1", "Ring2", "Sash", "Bangle", "Pendant", "Shoes"];
const GR_ORDER = { hkmp: 0, hk: 1, tuyetdinh: 2, bachkim: 3 };
const RES_KEYS = ["res:prev", "res:next"];

const MANTLE_NAMES = [
  "Gỡ Phi Phong",
  "Phi Phong Lăng Vân",
  "Phi Phong Tuyệt Thế",
  "Phi Phong Phá Quân",
  "Phi Phong Ngạo Tuyết",
  "Phi Phong Kình Lôi",
  "Phi Phong Ngự Phong",
  "Phi Phong Phệ Quang",
  "Phi Phong Khấp Thần",
  "Phi Phong Kình Thiên",
  "Phi Phong Vô Cực",
  "Phi Phong Chí Tôn",
];

const MODE_LABEL = {
  equip: "Trang bị",
  horse: "Ngựa",
  mantle: "Phi phong",
  title: "Danh hiệu",
  halo: "Vòng sáng",
};

let HORSE_CACHE = null;
let MANTLE_CACHE = null;
let TITLE_CACHE = null;
let HALO_CACHE = null;

function ensureCfg(h) {
  h.ace = h.ace || {};
  const cur = h.ace.resTest;
  if (!cur || typeof cur !== "object") {
    h.ace.resTest = { mode: "equip", fac: -2, loaiBo: "", idx: -1 };
  }
  const rt = h.ace.resTest;
  if (!MODE_LABEL[rt.mode]) rt.mode = "equip";
  if (typeof rt.fac !== "number" || !Number.isFinite(rt.fac)) rt.fac = -2;
  if (rt.loaiBo !== "hk" && rt.loaiBo !== "bk") rt.loaiBo = "";
  if (typeof rt.idx !== "number" || !Number.isFinite(rt.idx)) rt.idx = -1;
  return rt;
}

function getEquipList(h, rt) {
  const all = AGM.suiteIndex().filter((s) => s.facs && s.facs.length > 0);
  let f = rt.fac | 0;
  if (f === -2) {
    const hf = (h && h.fac != null && h.fac !== "" && Number.isInteger(+h.fac) && +h.fac >= 0 && +h.fac <= 13) ? (+h.fac | 0) : -1;
    f = hf;
  }
  let list = all.filter((s) => {
    if (loaiMatch(s, rt.loaiBo) === false) return false;
    if (f >= 0) return s.facs.includes(f);
    return true;
  });
  // Dự phòng: nếu phái hiện tại không có bộ khớp lọc -> trả toàn bộ 14 phái
  if (!list.length) list = all.filter((s) => loaiMatch(s, rt.loaiBo));
  list = list.slice().sort((a, b) => {
    if (f < 0 && (a.facs[0] !== b.facs[0])) return a.facs[0] - b.facs[0];
    return ((a.tierRank ?? 99) - (b.tierRank ?? 99))
      || (a.loaiBo === b.loaiBo ? 0 : a.loaiBo === "hk" ? -1 : 1)
      || ((GR_ORDER[a.gr] ?? 9) - (GR_ORDER[b.gr] ?? 9))
      || (a.sid - b.sid)
      || String(a.ten).localeCompare(String(b.ten), "vi");
  });
  return list;
}
function loaiMatch(s, loaiBo) {
  if (!loaiBo) return true;
  if (loaiBo === "hk") return s.loaiBo === "hk" || !!s.hkAlias;
  return s.loaiBo === loaiBo;
}

function getHorseList() {
  if (HORSE_CACHE) return HORSE_CACHE;
  const seen = new Set();
  const classic = [];
  const cat = (DO.NOI.ACE_ITEMS && DO.NOI.ACE_ITEMS.catalog) || {};
  const addKey = (k) => {
    const x = DO.NOI.BY.get(k);
    if (!x || x.t !== 10) return;
    const res = (x.xh || x.id) | 0;
    if (!res || seen.has(res)) return;
    seen.add(res);
    classic.push({ kind: "classic", k: x.k, n: x.n || `Ngựa #${res}`, res });
  };
  for (const k of cat.ngua || []) addKey(k);
  for (const [k, x] of DO.NOI.BY.entries()) if (x && x.t === 10) addKey(k);
  classic.sort((a, b) => a.res - b.res);

  const xntData = doc("assets/data/xoyo-ngoaitrang.json", { horses: [] });
  const xoyo = (xntData.horses || [])
    .filter((n) => n && n.id > 0)
    .map((n) => ({ kind: "xoyo", id: n.id | 0, n: n.n || n.cn || `Ngựa XOYO #${n.id}`, look: n.look | 0 }))
    .sort((a, b) => a.id - b.id);

  HORSE_CACHE = [...classic, ...xoyo];
  return HORSE_CACHE;
}

function getMantleList() {
  if (MANTLE_CACHE) return MANTLE_CACHE;
  const out = [];
  for (let id = 1; id <= 11; id++) {
    const k = `ace:ge:${1077 + id}`;
    const has = DO.NOI.BY.has(k);
    out.push({ id, k: has ? k : null, n: MANTLE_NAMES[id] || `Phi Phong #${id}` });
  }
  out.push({ id: 0, k: null, n: MANTLE_NAMES[0] });
  MANTLE_CACHE = out;
  return MANTLE_CACHE;
}

function getTitleList() {
  if (TITLE_CACHE) return TITLE_CACHE;
  const td = doc("assets/data/ace-titles.json", { titles: [] });
  const out = (td.titles || [])
    .filter((t) => t && t.id > 0)
    .map((t) => ({ id: t.id | 0, name: t.name || `Danh hiệu #${t.id}`, gfx: t.gfx | 0 }))
    .sort((a, b) => a.id - b.id);
  out.push({ id: 0, name: "Gỡ Danh Hiệu", gfx: 0 });
  TITLE_CACHE = out;
  return TITLE_CACHE;
}

function getHaloList() {
  if (HALO_CACHE) return HALO_CACHE;
  const xntData = doc("assets/data/xoyo-ngoaitrang.json", { halos: [] });
  const xoyo = (xntData.halos || [])
    .filter((hl) => hl && hl.id > 0)
    .map((hl) => ({
      kind: "xoyo",
      id: hl.id | 0,
      n: hl.n || hl.cn || `Vòng sáng XOYO #${hl.id}`,
      pos: (hl.gfx && hl.gfx.pos) || "",
    }))
    .sort((a, b) => a.id - b.id);

  const td = doc("assets/data/ace-titles.json", { titles: [] });
  const seenGfx = new Set();
  const titleGfx = [];
  const sortedTitles = (td.titles || []).filter((t) => t && t.id > 0 && t.gfx > 0).sort((a, b) => (a.gfx - b.gfx) || (a.id - b.id));
  for (const t of sortedTitles) {
    const g = t.gfx | 0;
    if (seenGfx.has(g)) continue;
    seenGfx.add(g);
    titleGfx.push({ kind: "title", id: t.id | 0, gfx: g, n: t.name || `Vòng sáng DH #${g}` });
  }

  HALO_CACHE = [...xoyo, ...titleGfx, { kind: "off", n: "Tắt Vòng Sáng" }];
  return HALO_CACHE;
}

function listOf(h, rt) {
  if (rt.mode === "horse") return getHorseList();
  if (rt.mode === "mantle") return getMantleList();
  if (rt.mode === "title") return getTitleList();
  if (rt.mode === "halo") return getHaloList();
  return getEquipList(h, rt);
}

function labelOf(mode, entry) {
  if (!entry) return "—";
  if (mode === "equip") return `${entry.ten} (${PHAI[entry.facs[0]] || "?"} · ${entry.n} món)`;
  if (mode === "horse") return entry.kind === "xoyo" ? `[XOYO] ${entry.n} (Look:${entry.look})` : `${entry.n} (Res:${entry.res})`;
  if (mode === "mantle") return `${entry.n} (Mantle:${entry.id})`;
  if (mode === "title") return entry.id ? `${entry.name} (ID:${entry.id}${entry.gfx ? ` · GFX:${entry.gfx}` : ""})` : entry.name;
  if (mode === "halo") {
    if (entry.kind === "off") return entry.n;
    if (entry.kind === "xoyo") return `[XOYO] ${entry.n} (Halo:${entry.id}${entry.pos ? ` · ${entry.pos}` : ""})`;
    return `[DH] ${entry.n} (GFX:${entry.gfx})`;
  }
  return "—";
}

function facNameOf(h, rt) {
  if (rt.fac === -1) return "Tất cả 14 phái";
  if (rt.fac >= 0 && rt.fac <= 13) return PHAI[rt.fac];
  const hf = (h && h.fac != null && h.fac !== "" && Number.isInteger(+h.fac) && +h.fac >= 0 && +h.fac <= 13) ? (+h.fac | 0) : -1;
  return hf >= 0 ? `Phái hiện tại (${PHAI[hf]})` : "Tất cả 14 phái";
}

function info(h) {
  const rt = ensureCfg(h);
  const list = listOf(h, rt);
  const idx = (rt.idx >= 0 && rt.idx < list.length) ? rt.idx : -1;
  return {
    mode: rt.mode,
    modeLabel: MODE_LABEL[rt.mode] || rt.mode,
    fac: rt.fac,
    facName: facNameOf(h, rt),
    loaiBo: rt.loaiBo,
    idx,
    total: list.length,
    curLabel: idx >= 0 ? labelOf(rt.mode, list[idx]) : "Chưa chọn (bấm Tiến/Lùi)",
  };
}

function giveItems(h) {
  h.bag = h.bag || [];
  h.uN = h.uN | 0;
  const added = [];
  const skipped = [];
  for (const k of RES_KEYS) {
    if (h.bag.some((it) => it && it.k === k)) {
      skipped.push((DO.NOI.BY.get(k) || {}).n || k);
      continue;
    }
    const it = { u: ++h.uN, k, n: 1 };
    if (DO.NOI.vaoTui(h, it)) added.push((DO.NOI.BY.get(k) || {}).n || k);
    else h.uN--;
  }
  if (!added.length && skipped.length === RES_KEYS.length) {
    return { ok: 1, msg: "Đã có đủ 2 vật phẩm mũi tên trong hành trang (gắn vào phím tắt 1–9 để dùng).", resTest: info(h) };
  }
  if (!added.length) {
    return { ok: 0, msg: "Hành trang không đủ chỗ trống để nhận 2 vật phẩm mũi tên!", resTest: info(h) };
  }
  return {
    ok: 1,
    msg: `Đã nhận: ${added.join(" · ")}${skipped.length ? " (món kia đã có)" : ""}. Gắn vào phím tắt 1–9 để lướt res!`,
    resTest: info(h),
  };
}

function setConfig(h, b = {}) {
  const rt = ensureCfg(h);
  if (b.mode && MODE_LABEL[b.mode]) rt.mode = b.mode;
  if (b.fac !== undefined && b.fac !== null && b.fac !== "") {
    const f = Number(b.fac);
    if (Number.isFinite(f) && f >= -2 && f <= 13) rt.fac = f | 0;
  }
  if (b.loaiBo !== undefined && b.loaiBo !== null) {
    rt.loaiBo = (b.loaiBo === "hk" || b.loaiBo === "bk") ? b.loaiBo : "";
  }
  rt.idx = -1;
  if (b.apply) {
    return step(h, 1);
  }
  const inf = info(h);
  return {
    ok: 1,
    msg: `Chế độ Res: ${inf.modeLabel}${inf.mode === "equip" ? ` · ${inf.facName}${inf.loaiBo ? ` (${inf.loaiBo.toUpperCase()})` : ""}` : ""} (${inf.total} mục).`,
    resTest: inf,
  };
}

function ensureOwnedTitle(h, id) {
  h.ace = h.ace || {};
  if (!Array.isArray(h.ace.dhSoHuu)) h.ace.dhSoHuu = [];
  if (id > 0 && !h.ace.dhSoHuu.includes(id)) h.ace.dhSoHuu.push(id);
}

function applyEquipSuite(h, S) {
  h.equip = h.equip || {};
  for (const sl of GEAR_SLOTS) delete h.equip[sl];
  let ringIdx = 0;
  let aId = 0, hId = 0, wId = 0;
  let count = 0;
  for (const x of S.items) {
    const own = DO.SLOT_OF[x.t];
    if (!own) continue;
    const slot = own === "Ring1" ? (ringIdx++ === 0 ? "Ring1" : "Ring2") : own;
    const it = AGM.taoMonAce(h, x, { maxOpt: true });
    delete it.x; delete it.y;
    h.equip[slot] = it;
    count++;
    const rid = (x.xh || x.id) | 0;
    if (x.t === 2) aId = rid;
    else if (x.t === 7) hId = rid;
    else if (x.t === 0 || x.t === 1) wId = rid;
  }
  // Bỏ đè ngoại trang áo / mũ / vũ khí để nhìn đúng res thật của bộ trang bị
  if (h.ace && h.ace.ngoaiTrang) {
    delete h.ace.ngoaiTrang.armor;
    delete h.ace.ngoaiTrang.helm;
    delete h.ace.ngoaiTrang.weapon;
  }
  if (h.xoyoNt && h.xoyoNt.mac) {
    delete h.xoyoNt.mac.body;
    delete h.xoyoNt.mac.head;
  }
  DO.chuan(h);
  try { require("./p5").tinhCs(h); } catch {}
  return { count, aId, hId, wId };
}

function step(h, dir = 1) {
  const rt = ensureCfg(h);
  const d = dir < 0 ? -1 : 1;
  const list = listOf(h, rt);
  if (!list.length) return { ok: 0, msg: "Danh sách Res trống!", resTest: info(h) };

  const total = list.length;
  const nextIdx = rt.idx < 0 ? (d > 0 ? 0 : total - 1) : (rt.idx + d + total) % total;
  rt.idx = nextIdx;
  const entry = list[nextIdx];
  const posStr = `${nextIdx + 1}/${total}`;

  if (rt.mode === "equip") {
    const r = applyEquipSuite(h, entry);
    const fn = PHAI[entry.facs[0]] || "?";
    const tag = entry.loaiBo === "bk" ? "BK" : "HK";
    return {
      ok: 1,
      msg: `[Trang bị ${posStr} · ${fn} ${tag}] ${entry.ten} (${r.count} món · A:${r.aId} H:${r.hId} W:${r.wId})`,
      resTest: info(h),
    };
  }

  if (rt.mode === "horse") {
    h.equip = h.equip || {};
    const S = XNT.chuan(h);
    if (entry.kind === "classic") {
      const x = DO.NOI.BY.get(entry.k);
      if (x) {
        const it = x.ace ? AGM.taoMonAce(h, x, { maxOpt: true }) : { u: ++h.uN, k: x.k, s: x.s >= 0 ? x.s : 0, d: [], m: x.lv || 1 };
        delete it.x; delete it.y;
        h.equip.Horse = it;
      }
      delete S.mac.horse;
      delete S.an.horse;
      DO.chuan(h);
      return { ok: 1, rideOn: 1, msg: `[Ngựa ${posStr}] ${entry.n} (Res:${entry.res})`, resTest: info(h) };
    }
    // XOYO horse: cần có ngựa nền ở ô Horse để L.horse > 0
    if (!h.equip.Horse) {
      const baseHorse = getHorseList().find((c) => c.kind === "classic");
      if (baseHorse) {
        const bx = DO.NOI.BY.get(baseHorse.k);
        if (bx) {
          const it = bx.ace ? AGM.taoMonAce(h, bx, { maxOpt: true }) : { u: ++h.uN, k: bx.k, s: bx.s >= 0 ? bx.s : 0, d: [], m: bx.lv || 1 };
          delete it.x; delete it.y;
          h.equip.Horse = it;
        }
      }
    }
    S.ngua[entry.id] = 0;
    S.mac.horse = entry.id;
    delete S.an.horse;
    DO.chuan(h);
    return { ok: 1, rideOn: 1, msg: `[Ngựa XOYO ${posStr}] ${entry.n} (Look:${entry.look})`, resTest: info(h) };
  }

  if (rt.mode === "mantle") {
    h.ace = h.ace || {};
    h.ace.ngoaiTrang = h.ace.ngoaiTrang || {};
    h.equip = h.equip || {};
    h.ace.ngoaiTrang.mantle = entry.id;
    if (entry.id > 0 && entry.k) {
      const x = DO.NOI.BY.get(entry.k);
      if (x) {
        const it = AGM.taoMonAce(h, x, { maxOpt: true });
        delete it.x; delete it.y;
        h.equip.Mantle = it;
      }
    } else if (entry.id === 0) {
      delete h.equip.Mantle;
    }
    DO.chuan(h);
    return { ok: 1, msg: `[Phi phong ${posStr}] ${entry.n} (Mantle:${entry.id})`, resTest: info(h) };
  }

  if (rt.mode === "title") {
    const S = XNT.chuan(h);
    delete S.mac.halo;
    ensureOwnedTitle(h, entry.id);
    h.ace.titleId = entry.id;
    return {
      ok: 1,
      msg: entry.id
        ? `[Danh hiệu ${posStr}] ${entry.name} (ID:${entry.id}${entry.gfx ? ` · GFX:${entry.gfx}` : ""})`
        : `[Danh hiệu ${posStr}] ${entry.name}`,
      resTest: info(h),
    };
  }

  if (rt.mode === "halo") {
    const S = XNT.chuan(h);
    if (entry.kind === "xoyo") {
      S.halo[entry.id] = 0;
      S.mac.halo = entry.id;
      delete S.an.halo;
      h.ace.titleId = 0;
      return { ok: 1, msg: `[Vòng sáng XOYO ${posStr}] ${entry.n} (Halo:${entry.id}${entry.pos ? ` · ${entry.pos}` : ""})`, resTest: info(h) };
    }
    if (entry.kind === "title") {
      delete S.mac.halo;
      ensureOwnedTitle(h, entry.id);
      h.ace.titleId = entry.id;
      return { ok: 1, msg: `[Vòng sáng DH ${posStr}] ${entry.n} (GFX:${entry.gfx})`, resTest: info(h) };
    }
    delete S.mac.halo;
    h.ace.titleId = 0;
    return { ok: 1, msg: `[Vòng sáng ${posStr}] ${entry.n}`, resTest: info(h) };
  }

  return { ok: 0, msg: "Chế độ kiểm tra Res không hợp lệ.", resTest: info(h) };
}

module.exports = { PHAI, info, giveItems, setConfig, step, getEquipList, getHorseList, getMantleList, getTitleList, getHaloList };
