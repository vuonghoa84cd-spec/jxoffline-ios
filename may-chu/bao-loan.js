// Hành Hiệp Giang Hồ & Boss Bạo Loạn (nhánh dev 53b81753 — 15 động 1031..1045, 75 quái, 41 boss 10 phái + Huyết Ma Thiên Tôn)
// - Nhiệm vụ Hành Hiệp Giang Hồ (Lãnh Ngạo Thần): 5 mốc cấp (100/120/140/160/180), diệt 1.000 con đúng map & đúng loại -> 2/4/6/8/10 triệu EXP
// - Boss Bạo Loạn 3 tầng:
//   * Tầng 1: 15 Đội Trưởng (20M máu, sống 40p) tự ra mỗi 2 giờ lúc giờ lẻ :30 -> rơi Bạo Loạn Lệnh (ace:ms:5621)
//   * Tầng 2: Nộp 10 Bạo Loạn Lệnh ở Thiên Cơ Lão Nhân -> gọi 5 Trưởng Lão (70M máu, sống 30p) -> rơi Huyết Lệnh (ace:ms:5622) + 2 lượt Kho chung
//   * Tầng 3: Nộp 70 Huyết Lệnh ở Thiên Cơ Lão Nhân -> gọi 1 Huyết Ma Thiên Tôn (150M máu, sống 30p) -> 4 lượt Kho chung + đồ hiếm
"use strict";

const fs = require("fs");
const path = require("path");
const GV = require("./gio-vn.js");

const ROOT = path.join(__dirname, "..");
const DATA_PATH = path.join(ROOT, "assets/data/bao-loan.json");
const DATA = (() => {
  try { return JSON.parse(fs.readFileSync(DATA_PATH, "utf8")); }
  catch { return { moc: [], maps: [], bosses: [], khoChung: [], soQuai: 1000 }; }
})();

const MAP_BY_ID = new Map((DATA.maps || []).map((m) => [m.id, m]));
const MOC_BY_CAP = new Map((DATA.moc || []).map((m) => [m.moc, m]));
const DOI_TRUONG = (DATA.bosses || []).filter((b) => b.tang === 1);
const TRUONG_LAO = (DATA.bosses || []).filter((b) => b.tang === 2);
const HUYET_MA = (DATA.bosses || []).find((b) => b.tang === 3) || { id: 2304, ten: "Huyết Ma Thiên Tôn", tang: 3, phai: "Tự do", he: -1 };

const GOC = {
  bat: true,
  gio: ["01:30", "03:30", "05:30", "07:30", "09:30", "11:30", "13:30", "15:30", "17:30", "19:30", "21:30", "23:30"],
  soQuai: DATA.soQuai || 1000,
  banKinh: 30,
  lenhTruongLao: 10,
  lenhTrumCuoi: 70,
  songDoiTruong: 40,
  songPhut: { 1: 40, 2: 30, 3: 30 },
  mau: { 1: 20000000, 2: 70000000, 3: 150000000 },
  exp: { 1: 3000000, 2: 10000000, 3: 30000000 },
  diemHK: { 1: 1, 2: 5, 3: 10 },
  luotKhoChung: { 1: 0, 2: 2, 3: 4 },
  doTim: 2,     // Cfg_BaoLoan_DoTim — trang bị tím Đội Trưởng rơi
  dungCum: 20,  // Cfg_BaoLoan_DungCum — giây dừng ở mỗi khu khi đi tuần
  xu: { 1: 5, 2: 15, 3: 30 },
  tiLe: { tl5001_1: 15, tl5001_2: 30, tlHkmp_2: 25, tl5001_3: 50, tl4915_3: 50, tlHkmp_3: 35, tl4904_3: 15, tl4959_3: 15, daiTinhNgoc_3: 50 },
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const CF = tron(GOC, (() => { try { return require("./do.js").NOI.CFG.baoLoan || {}; } catch { return {}; } })());
const C = () => {
  let cfg = {};
  try { cfg = require("./do.js").NOI.CFG.baoLoan || {}; } catch {}
  const c = tron(GOC, cfg);
  c.bat = CF.bat !== false;
  if (Array.isArray(CF.gio)) c.gio = CF.gio;
  if (Array.isArray(CF.thu)) c.thu = CF.thu; else delete c.thu;
  c.songDoiTruong = Math.max(5, (+CF.songDoiTruong || c.songDoiTruong || 40));
  c.songPhut = { ...c.songPhut, 1: c.songDoiTruong };
  return c;
};

const RUONG_4 = ["ace:ms:4922", "ace:ms:4923", "ace:ms:4927", "ace:ms:4926"]; // Định Quốc, An Bang, Hồng Ảnh, Động Sát
const RUONG_5 = [...RUONG_4, "ace:ms:4925"]; // + Kim Quang
const RUONG_HKMP = ["ace:ms:4879", "ace:ms:4880", "ace:ms:4881", "ace:ms:4882", "ace:ms:4883", "ace:ms:4884", "ace:ms:4885", "ace:ms:4886", "ace:ms:4887", "ace:ms:4888"];
const HE_TEN = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function tgBao(msg) { try { require("./the-gioi").thongBao(msg); } catch {} }
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Boss sống trên bản đồ thật qua hệ boss máu chung (may-chu/boss-tg.js goiBL — trình duyệt vẽ / đánh như Boss Hoàng Kim, máu chung máy chủ giữ)
const BTG = () => require("./boss-tg.js");
let LAST_WAVE_KEY = "";
const DATA_MAPS = DATA.maps || [];
// hình từng boss theo ảnh tài liệu (assets/data/hh-hinh.json — so khung đứng NPC của client); boss chưa có hình trong client giữ hình mẫu cùng phái
const HINH_BOSS = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "assets/data/hh-hinh.json"), "utf8")).boss || {}; } catch { return {}; } })();
const hinhBoss = (id) => (HINH_BOSS[id] ? { hinh: HINH_BOSS[id] } : {});
// mẫu chỉ số + chiêu theo phái (mẫu Boss Hoàng Kim cấp 95 của client — src/game/bosstg.js BOSS_PHAI); hình riêng từng boss chưa có trong CLIEN_ACEV5 (NPC 2264..2304
// là NPC mới của nhánh dev) -> dùng hình mẫu boss cùng phái
const TPL_PHAI = [[566, "shaolin"], [748, "tianwang"], [741, "tangmen"], [742, "wudu"], [568, "emei"], [744, "cuiyan"], [745, "gaibang"], [565, "tianren"], [746, "wudang"], [747, "kunlun"]];
const TPL_HM = 1358;
const capMap = (m) => (MOC_BY_CAP.get(m.moc) || {}).capQuai || 119;
// chỗ trên bản đồ web của động m (build-ace-hh-dong.mjs ghi m.web — cả 15 động đã có bản đồ PC thật; thiếu m.web -> điểm vào của zone)
const ZN = () => require("./do.js").NOI.ZONES;
function choCum(m, idx) {
  const W = m.web, c = m.cum && m.cum[idx];
  if (W && W.cum && W.cum[idx]) return { x: W.cum[idx][0], y: W.cum[idx][1], X: c ? c.gx : 0, Y: c ? c.gy : 0 };
  const Z = ZN().get(m.id), v = (Z && Z.vao) || [0, 0];
  return { x: v[0], y: v[1], X: c ? c.gx : 0, Y: c ? c.gy : 0 };
}
function tuanCua(m) {
  const W = m.web; if (!W || !W.duong || !W.duong.length) return null;
  const pts = W.duong.map((p) => [p[0], p[1], p[2] | 0]), vong = Math.max(1, W.vong | 0);
  let L = 0; for (let i = vong; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  L += Math.hypot(pts[vong - 1][0] - pts[pts.length - 1][0], pts[vong - 1][1] - pts[pts.length - 1][1]);
  const cf = C();
  const giay = Math.max(60, (W.giay || 300) - 5 * (cf.dungCum || 20)); // tài liệu: một vòng tuần mất m.giay giây (gồm 5 lần dừng 20 giây)
  return { pts, vong, v: Math.max(20, L / giay) };
}
const tenBai = (id) => (ZN().get(id) || {}).n || `map ${id}`;

// Tự ra đợt Đội Trưởng theo lịch CF.gio (mặc định mỗi 2 giờ lúc giờ lẻ :30; F10 → Lịch hoạt động sửa trực tiếp)
function kiemLich() {
  if (!CF.bat) return;
  const now = Date.now(), v = GV.vn(now);
  if (!GV.thuOk(CF, now)) return;
  const L = Array.isArray(CF.gio) ? CF.gio : GOC.gio;
  for (const hm of L) {
    if (!GV.hopLe(hm)) continue;
    const luc = GV.lucCua(v.ngay, hm);
    if (now >= luc && now - luc < 120000) {
      const key = `${v.ngay}_${hm}`;
      if (LAST_WAVE_KEY !== key) { LAST_WAVE_KEY = key; try { goiDotDoiTruong("Đợt tự động"); } catch (e) { console.error("Bạo Loạn:", e.message); } }
      break;
    }
  }
}
setInterval(kiemLich, 15000).unref();

// 15 Đội Trưởng, mỗi động 1 con (bốc 15 trong 30, không trùng), xuất phát ở cổng rồi đi tuần qua 5 khu
function goiDotDoiTruong(nguon = "Đợt định kỳ") {
  const cf = C(), picked = shuffle(DOI_TRUONG).slice(0, DATA_MAPS.length), ds = [];
  DATA_MAPS.forEach((m, i) => {
    const bs = picked[i]; if (!bs) return;
    const W = m.web, st = W && W.cong ? { x: W.cong[0], y: W.cong[1] } : choCum(m, 0), tp = TPL_PHAI[bs.phaiIdx] || TPL_PHAI[0];
    ds.push({ tpl: tp[0], phaiKey: tp[1], ten: bs.ten, he: bs.he, lv: capMap(m), bai: m.id, x: st.x, y: st.y, X: m.tdc[0], Y: m.tdc[1], mau: cf.mau[1], songMs: cf.songPhut[1] * 60000,
      tuan: tuanCua(m), bl: { tang: 1, id: bs.id }, ...hinhBoss(bs.id) });
  });
  const moi = BTG().goiBL(ds);
  tgBao(`[Boss Bạo Loạn] ${moi.length} Đội Trưởng Bạo Loạn vừa xuất hiện tại 15 hang động Hành Hiệp (${nguon}, tồn tại ${cf.songPhut[1]} phút)!`);
  return moi;
}

// 5 Trưởng Lão khác phái, mỗi mốc cấp 1 con, đứng ở tâm một khu ngẫu nhiên của một động ngẫu nhiên thuộc mốc đó
function goiDotTruongLao(nguoiGoi = "GM") {
  const cf = C(), picked = shuffle(TRUONG_LAO).slice(0, 5), ds = [];
  (DATA.moc || []).forEach((mc, i) => {
    const bs = picked[i]; if (!bs) return;
    const L = DATA_MAPS.filter((m) => m.moc === mc.moc), m = L[ri(0, L.length - 1)] || DATA_MAPS[0], c = choCum(m, ri(0, 4)), tp = TPL_PHAI[bs.phaiIdx] || TPL_PHAI[0];
    ds.push({ tpl: tp[0], phaiKey: tp[1], ten: bs.ten, he: bs.he, lv: 119, bai: m.id, x: c.x, y: c.y, X: c.X, Y: c.Y, mau: cf.mau[2], songMs: cf.songPhut[2] * 60000, bl: { tang: 2, id: bs.id }, ...hinhBoss(bs.id) });
  });
  const moi = BTG().goiBL(ds);
  tgBao(`[Boss Bạo Loạn] ${nguoiGoi} đã triệu hồi 5 Trưởng Lão Bạo Loạn: ${moi.map((b) => `${b.ten} (${tenBai(b.bai)} ${b.X}/${b.Y})`).join(" · ")}!`);
  return moi;
}

// Huyết Ma Thiên Tôn: tâm một khu ở động ngẫu nhiên, hệ ngẫu nhiên mỗi lần ra
function goiBossHuyetMa(nguoiGoi = "GM") {
  const cf = C(), m = DATA_MAPS[ri(0, DATA_MAPS.length - 1)], c = choCum(m, ri(0, 4)), he = ri(0, 4);
  const [b] = BTG().goiBL([{ tpl: TPL_HM, ten: HUYET_MA.ten, he, lv: 119, bai: m.id, x: c.x, y: c.y, X: c.X, Y: c.Y, mau: cf.mau[3], songMs: cf.songPhut[3] * 60000, bl: { tang: 3, id: HUYET_MA.id }, ...hinhBoss(HUYET_MA.id) }]);
  tgBao(`[Boss Bạo Loạn] ${nguoiGoi} đã triệu hồi ${HUYET_MA.ten} (hệ ${HE_TEN[he]}) tại ${tenBai(m.id)} (${c.X}/${c.Y})!`);
  return { ...b, he };
}

function demVat(h, k) {
  let n = 0;
  for (const it of h.bag || []) if (it && it.k === k) n += (it.n | 0) || 1;
  return n;
}

function truVat(h, k, count) {
  if (count <= 0) return true;
  if (demVat(h, k) < count) return false;
  let need = count;
  for (let i = (h.bag || []).length - 1; i >= 0 && need > 0; i--) {
    const it = h.bag[i];
    if (!it || it.k !== k) continue;
    const st = (it.n | 0) || 1;
    if (st <= need) { need -= st; h.bag.splice(i, 1); }
    else { it.n = st - need; need = 0; }
  }
  return true;
}

// người chơi đang online (the-gioi.js dangChoi) — thưởng boss chia cho đồng đội ĐANG ONLINE (tài liệu: "chia đủ cho mọi thành viên đội đang online,
// không xét khoảng cách"); đếm quái chung: đồng đội online cùng động, cách người giết ≤ 30 ô (demQuai)
const dangChoi = (tk) => { try { return require("./the-gioi").dangChoi(tk) || null; } catch { return null; } };
function themVat(N, h, k, qty = 1) {
  if (k === "ace:qk:417") { h.xu = (h.xu | 0) + qty; return true; }
  const def = N.BY && N.BY.get(k);
  if (N.themChong && def) {
    try { N.themChong(h, def, qty, 0, false); return true; } catch { return false; }
  }
  return false;
}

// =====================================================================================================================
// 1. NHIỆM VỤ HÀNH HIỆP GIANG HỒ (Lãnh Ngạo Thần)
// =====================================================================================================================
function nhanNv(h, b, tkTen) {
  const moc = b && (b.moc | 0);
  const mc = MOC_BY_CAP.get(moc);
  if (!mc) return { ok: 0, msg: "Mốc cấp Hành Hiệp không hợp lệ (100 / 120 / 140 / 160 / 180)." };
  if ((h.lvl || 1) < moc) return { ok: 0, msg: `Cần đạt cấp ${moc} trở lên để nhận mốc Hành Hiệp cấp ${moc}!` };
  h.ace = h.ace || {};
  if (h.ace.hanhHiep) return { ok: 0, msg: `Bạn đang làm nhiệm vụ Hành Hiệp (${h.ace.hanhHiep.mapTen} — ${h.ace.hanhHiep.quaiTen} ${h.ace.hanhHiep.dem}/${h.ace.hanhHiep.can}). Hãy trả hoặc hủy trước!` };

  const mapsOfMoc = DATA.maps.filter((m) => m.moc === moc);
  const m = mapsOfMoc[ri(0, mapsOfMoc.length - 1)];
  const loaiIdx = ri(0, m.loai.length - 1);
  const loai = m.loai[loaiIdx];
  const quest = {
    moc,
    mapId: m.id,
    mapTen: m.ten,
    loaiIdx,
    quaiId: loai.id,
    quaiTen: loai.ten,
    he: loai.he,
    dem: 0,
    can: C().soQuai,
    thuong: mc.exp,
  };

  // Nhận cả đội nếu b.doi = 1 và là đội trưởng
  let doiCount = 0;
  if (b && b.doi && tkTen) {
    try {
      const TD = require("./to-doi");
      const DL = require("./du-lieu");
      const grp = TD && TD.thanhVien ? TD.thanhVien(tkTen) : null;
      if (!grp || !grp.tv || grp.tv.length < 2) return { ok: 0, msg: "Nhận cả đội cần tổ đội từ 2 người trở lên!" };
      if (grp.truong !== tkTen) return { ok: 0, msg: "Chỉ đội trưởng mới có thể nhận Hành Hiệp cho cả đội!" };
      const members = [];
      for (const tv of grp.tv) {
        if (tv === tkTen) continue;
        const mtk = DL.docTk(tv);
        const mh = mtk && (mtk.nv || []).find((x) => x);
        if (!mh) continue;
        if ((mh.lvl || 1) < moc) return { ok: 0, msg: `Thành viên ${mh.name} chưa đủ cấp ${moc} để nhận mốc này!` };
        if (mh.ace && mh.ace.hanhHiep) return { ok: 0, msg: `Thành viên ${mh.name} đang làm nhiệm vụ Hành Hiệp khác!` };
        members.push({ mtk, mh });
      }
      for (const { mtk, mh } of members) {
        mh.ace = mh.ace || {};
        mh.ace.hanhHiep = { ...quest };
        DL.ghiTk(mtk);
        doiCount++;
      }
    } catch {}
  }

  h.ace.hanhHiep = quest;
  return {
    ok: 1,
    msg: `Đã nhận Hành Hiệp mốc ${moc}${doiCount ? ` (cùng ${doiCount} đồng đội)` : ""}: diệt ${quest.can} ${quest.quaiTen} tại ${quest.mapTen} (map ${quest.mapId}) — thưởng ${(quest.thuong / 1e6).toLocaleString("vi-VN")} triệu EXP!`,
    hh: quest,
  };
}

// Đếm quái Hành Hiệp khi giết quái tại map 1031..1045 (gọi từ do.js gietQuai — kiểm tra đúng map + đúng loại quái/ngũ hành q.he)
function demQuai(h, zoneId, count = 1, tkTen = "", se = null) {
  if (!h || !h.ace || !h.ace.hanhHiep) return 0;
  const q = h.ace.hanhHiep;
  if ((zoneId | 0) !== (q.mapId | 0)) return 0;
  if (q.he != null && se != null && (se | 0) !== (q.he | 0)) return 0;
  if ((q.dem | 0) >= (q.can | 0)) return 0;
  const add = Math.max(1, count | 0);
  q.dem = Math.min(q.can, (q.dem | 0) + add);

  // Cộng chung cho đồng đội có cùng nhiệm vụ trên cùng map
  if (tkTen) {
    try {
      const TD = require("./to-doi");
      const DL = require("./du-lieu");
      const grp = TD && TD.thanhVien ? TD.thanhVien(tkTen) : null;
      const ke = dangChoi(tkTen);
      if (grp && Array.isArray(grp.tv) && grp.tv.length > 1) {
        for (const tv of grp.tv) {
          if (tv === tkTen) continue;
          const o = dangChoi(tv);
          if (!o || (o.zone | 0) !== (zoneId | 0)) continue; // đồng đội phải đang online và đứng cùng động
          // tài liệu: cách con quái tối đa 30 ô (Cfg_HanhHiep_BanKinh; 1 ô = 32 điểm ảnh PC × 0,75 = 24 đơn vị web) — máy chủ không giữ chỗ con quái,
          // lấy chỗ người giết (nhịp gần nhất) làm tâm
          if (ke && Math.hypot((o.x || 0) - (ke.x || 0), (o.y || 0) - (ke.y || 0)) > C().banKinh * 24) continue;
          const mtk = DL.docTk(tv);
          if (!mtk || !Array.isArray(mtk.nv)) continue;
          let dirty = false;
          for (const mh of mtk.nv) {
            const mq = mh && mh.ace && mh.ace.hanhHiep;
            if (mq && mq.mapId === q.mapId && mq.loaiIdx === q.loaiIdx && mq.dem < mq.can) {
              mq.dem = Math.min(mq.can, (mq.dem | 0) + add);
              dirty = true;
            }
          }
          if (dirty) DL.ghiTk(mtk);
        }
      }
    } catch {}
  }
  return q.dem;
}

function traNv(DO, h) {
  const N = DO.NOI;
  const q = h && h.ace && h.ace.hanhHiep;
  if (!q) return { ok: 0, msg: "Bạn chưa nhận nhiệm vụ Hành Hiệp Giang Hồ." };
  if ((q.dem | 0) < (q.can | 0)) return { ok: 0, msg: `Chưa đủ số quái: mới diệt ${q.dem | 0}/${q.can} ${q.quaiTen} tại ${q.mapTen}!` };
  const mocIdx = Math.max(0, Math.min(4, Math.floor(((q.moc | 0) - 100) / 20)));
  const expPct = isFinite(N.need(h.lvl || 1)) ? Math.round(N.need(h.lvl || 1) * (0.06 + mocIdx * 0.015)) : 0;
  const exp = Math.max(q.thuong || 2000000, expPct);
  const bac = 500000 + mocIdx * 250000, xu = 5 + mocIdx, klh = 15 + mocIdx * 4, tdThach = mocIdx >= 2 ? mocIdx + 1 : 0;
  delete h.ace.hanhHiep;
  h.ace.hhXong = (h.ace.hhXong | 0) + 1;
  const hom = N.ngayVN ? N.ngayVN(Date.now()) : new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const hhN = (h.ace.hanhHiepNgay = h.ace.hanhHiepNgay && h.ace.hanhHiepNgay.ngay === hom ? h.ace.hanhHiepNgay : { ngay: hom, dem: 0 });
  hhN.dem = (hhN.dem | 0) + 1;
  try { require("./hoat-dong-ngay.js").ghi(h, "bl"); } catch {}
  h.exp = (h.exp || 0) + exp;
  h.gold = (h.gold || 0) + bac;
  h.xu = (h.xu | 0) + xu;
  const dvAdd = 30 + (Math.max(1, q.moc | 0) - 1) * 10;
  h.danhVong = (h.danhVong | 0) + dvAdd;
  h.ace.danhVong = h.danhVong;
  if (N.lenCap) N.lenCap(h);
  const V = require("./p5-vat.js");
  V.them(h, "ace:qk:2045", klh);
  if (tdThach > 0) V.them(h, "ace:ms:4959", tdThach);
  let kmMsg = "";
  try { const km = require("./kinh-mach.js").congKinhMach(h, "baoloan"); if (km && km.msg) kmMsg = ` (${km.msg})`; } catch {}
  try { require("./p5.js").phat(h, "bl", { tra: 1 }); } catch {}
  return { ok: 1, msg: `Hoàn thành Hành Hiệp (mốc ${q.moc}): +${exp.toLocaleString("vi-VN")} EXP, +${Math.round(bac / 10000)} vạn bạc, +${xu} Xu, +${klh} Kim Loại Hiếm, +${dvAdd} Danh Vọng${tdThach ? `, +${tdThach} Tuyệt Đỉnh Thạch` : ""}${kmMsg}! (Tổng ${h.ace.hhXong} lượt)` };
}

function huyNv(h) {
  if (!h || !h.ace || !h.ace.hanhHiep) return { ok: 0, msg: "Bạn không có nhiệm vụ Hành Hiệp nào đang làm." };
  const q = h.ace.hanhHiep;
  delete h.ace.hanhHiep;
  return { ok: 1, msg: `Đã hủy nhiệm vụ Hành Hiệp (${q.mapTen} — ${q.dem}/${q.can}).` };
}

// =====================================================================================================================
// 2. BOSS BẠO LOẠN 3 TẦNG (Triệu hồi & Đánh hạ + Chia thưởng 1:1)
// =====================================================================================================================
function nopLenhGoi(h, tang) {
  const cf = C();
  if (tang === 2) {
    const can = cf.lenhTruongLao;
    if (demVat(h, "ace:ms:5621") < can) return { ok: 0, msg: `Cần ${can} Bạo Loạn Lệnh để triệu hồi 5 Trưởng Lão Bạo Loạn (đang có ${demVat(h, "ace:ms:5621")}).` };
    truVat(h, "ace:ms:5621", can);
    const ds = goiDotTruongLao(h.name);
    try { require("./p5.js").phat(h, "bl", { lenh: 1 }); } catch {} // phần 5
    return { ok: 1, msg: `Đã nộp ${can} Bạo Loạn Lệnh và triệu hồi 5 Trưởng Lão Bạo Loạn (${ds.map((b) => `${b.ten} - ${tenBai(b.bai)}`).join(", ")})!` };
  }
  if (tang === 3) {
    const can = cf.lenhTrumCuoi;
    if (demVat(h, "ace:ms:5622") < can) return { ok: 0, msg: `Cần ${can} Huyết Lệnh để triệu hồi Huyết Ma Thiên Tôn (đang có ${demVat(h, "ace:ms:5622")}).` };
    truVat(h, "ace:ms:5622", can);
    const b = goiBossHuyetMa(h.name);
    try { require("./p5.js").phat(h, "bl", { lenh: 1 }); } catch {} // phần 5
    return { ok: 1, msg: `Đã nộp ${can} Huyết Lệnh và triệu hồi ${b.ten} (hệ ${HE_TEN[b.he]}) tại ${tenBai(b.bai)} (${b.X}/${b.Y})!` };
  }
  return { ok: 0, msg: "Tầng boss không hợp lệ." };
}

// Boss Bạo Loạn chết (boss-tg.js chet -> đây): kinh nghiệm + Điểm Hoàng Kim chia đủ cho mọi thành viên đội ĐANG ONLINE của người kết liễu (không xét
// khoảng cách); vật phẩm cho người kết liễu (mỗi dòng tung tỉ lệ riêng). Trả [{ tk, r }] — boss-tg.js đưa vào hàng chờ, nhịp sau của người đó nhận
// (nhanThuong: r.kn, r.dhk, r.mon, r.xu). Khác tài liệu: đồ vào thẳng túi (web không có rơi đất cho boss máu chung)
function chetBL(B, keKich) {
  const DO = require("./do.js"), N = DO.NOI, cf = C(), tang = B.bl.tang, exp = cf.exp[tang], dhk = cf.diemHK[tang], xuCong = (cf.xu && cf.xu[tang]) || 0, tl = cf.tiLe || {}, mon = [], ten = [];
  const tenK = (k) => ((N.BY.get(k) || {}).n || k).trim();
  let xu = 0;
  const give = (k, n = 1, them = {}) => { if (k === "ace:qk:417") xu += n; else mon.push({ k, n, ...them }); ten.push(`${n > 1 ? n + "× " : ""}${tenK(k)}${them.tim ? " (tím)" : ""}`); };
  if (tang === 1) {
    give("ace:ms:5621", 1);
    const L = [...N.BY.values()].filter((x) => x.t >= 0 && x.t <= 9 && !x.ace && !x.ktc && !x.thuoc && !x.phu && N.capDo(x.k) === 10);
    for (let i = 0; i < (cf.doTim | 0); i++) give(L[ri(0, L.length - 1)].k, 1, { tim: 1, dong: 0, lo: 6, he: ri(0, 4) });
    if (Math.random() * 100 < (tl.tl5001_1 ?? 15)) give("ace:ms:5001", 1);
    give("ace:ms:1257", 2);
    give("ace:ms:3507", 2);
    xu += xuCong;
  } else if (tang === 2) {
    give("ace:ms:5622", 1);
    give("ace:ms:4914", 1);
    give(RUONG_4[ri(0, RUONG_4.length - 1)], 1);
    for (let i = 0; i < cf.luotKhoChung[2]; i++) give(DATA.khoChung[ri(0, DATA.khoChung.length - 1)], 1);
    if (Math.random() * 100 < (tl.tl5001_2 ?? 30)) give("ace:ms:5001", 1);
    if (Math.random() * 100 < (tl.tlHkmp_2 ?? 25)) give(RUONG_HKMP[ri(0, RUONG_HKMP.length - 1)], 1);
    give("ace:ms:1256", 2);
    give("ace:ms:4549", 3);
    xu += xuCong;
  } else {
    give("ace:ms:4889", 1);
    give("ace:ms:4914", 1);
    give(RUONG_5[ri(0, RUONG_5.length - 1)], 1);
    for (let i = 0; i < cf.luotKhoChung[3]; i++) give(DATA.khoChung[ri(0, DATA.khoChung.length - 1)], 1);
    if (Math.random() * 100 < (tl.tl5001_3 ?? 50)) give("ace:ms:5001", 1);
    if (Math.random() * 100 < (tl.tl4915_3 ?? 50)) give("ace:ms:4915", 1);
    if (Math.random() * 100 < (tl.tlHkmp_3 ?? 35)) give(RUONG_HKMP[ri(0, RUONG_HKMP.length - 1)], 1);
    if (Math.random() * 100 < (tl.tl4904_3 ?? 15)) give("ace:ms:4904", 1);
    if (Math.random() * 100 < (tl.tl4959_3 ?? 15)) give("ace:ms:4959", 1);
    if ((tl.daiTinhNgoc_3 | 0) > 0) give("ace:ms:4832", tl.daiTinhNgoc_3 | 0);
    give("ace:ms:1255", 2);
    if (Math.random() < 0.2) give("ace:ms:3557", 1);
    if (Math.random() < 0.1) give("ace:ms:4476", 1);
    if (Math.random() < 0.15) give(["ace:ms:4877", "ace:ms:4878", "ace:pvl:nd"][ri(0, 2)], 1);
    xu += xuCong;
  }
  const dv = tang === 3 ? 120 : tang === 2 ? 80 : 50;
  const out = [];
  const nguoiKich = keKich && dangChoi(keKich);
  let tv = keKich ? [keKich] : [];
  try { const grp = require("./to-doi").thanhVien(keKich); if (grp && Array.isArray(grp.tv) && grp.tv.length > 1) tv = grp.tv; } catch {}
  for (const tk of tv) {
    const o = dangChoi(tk); if (!o) continue;
    out.push({ tk, r: { tenNv: o.name, kn: exp, dhk, dv, blKm: tang === 3 ? 4 : tang === 2 ? 2 : 1, xsk: [["bl", { boss: ["", "doiTruong", "truongLao", "huyetMa"][tang] || "" }]], ...(tk === keKich ? { mon, xu } : {}) } });
  }
  tgBao(`[Boss Bạo Loạn] ${nguoiKich ? nguoiKich.name : "Một đại hiệp"} đã tiêu diệt ${B.ten} tại ${tenBai(B.bai)}! Nhận ${ten.join(", ")}${xu ? `, ${xu} Xu` : ""}.`);
  return out;
}

function trangThai(h) {
  const now = Date.now();
  let L = []; try { L = BTG().dsBL(); } catch {}
  return {
    ok: 1,
    hh: (h && h.ace && h.ace.hanhHiep) || null,
    hhXong: (h && h.ace && h.ace.hhXong) | 0,
    diemHK: (h && h.ace && h.ace.diemHK) | 0,
    bll: h ? demVat(h, "ace:ms:5621") : 0,
    hl: h ? demVat(h, "ace:ms:5622") : 0,
    live: L.map((b) => ({ uid: b.u, ten: b.ten, tang: b.bl.tang, he: b.he, mapId: b.bai, mapTen: tenBai(b.bai), gx: b.X, gy: b.Y, x: b.x, y: b.y,
      mau: Math.max(0, Math.ceil(b.mau)), mauMax: b.mauMax, conPhut: Math.max(1, Math.ceil((b.het - now) / 60000)) })),
    moc: DATA.moc,
    maps: DATA_MAPS.map((m) => ({ id: m.id, moc: m.moc, ten: m.ten })),
  };
}

function lam(DO, h, b, tk) {
  const viec = String((b && b.viec) || "trangthai");
  const tkTen = tk ? tk.ten : "";
  if (viec === "trangthai") return trangThai(h);
  if (viec === "nhan") return { ...nhanNv(h, b, tkTen), ...trangThai(h) };
  if (viec === "tra") return { ...traNv(DO, h), ...trangThai(h) };
  if (viec === "huy") return { ...huyNv(h), ...trangThai(h) };
  if (viec === "goi_tl") return { ...nopLenhGoi(h, 2), ...trangThai(h) };
  if (viec === "goi_hm") return { ...nopLenhGoi(h, 3), ...trangThai(h) };
  if (viec === "danh") return { ok: 0, msg: "Boss Bạo Loạn đã xuất hiện thật trên bản đồ — hãy tới động đó để đánh.", ...trangThai(h) };

  // Menu GM (chỉ Admin)
  if (viec.startsWith("gm_")) {
    if (!tk || !tk.admin) return { ok: 0, msg: "Chỉ tài khoản Quản trị (GM) mới dùng được chức năng này." };
    if (viec === "gm_dot") { const ds = goiDotDoiTruong(`GM ${h.name}`); return { ok: 1, msg: `GM: đã gọi ngay ${ds.length} Đội Trưởng Bạo Loạn tại 15 hang động!`, ...trangThai(h) }; }
    if (viec === "gm_tl") { goiDotTruongLao(`GM ${h.name}`); return { ok: 1, msg: "GM: đã gọi ngay 5 Trưởng Lão Bạo Loạn!", ...trangThai(h) }; }
    if (viec === "gm_hm") { const hm = goiBossHuyetMa(`GM ${h.name}`); return { ok: 1, msg: `GM: đã gọi ngay ${hm.ten} tại ${tenBai(hm.bai)} (${hm.X}/${hm.Y})!`, ...trangThai(h) }; }
    if (viec === "gm_lenh") {
      themVat(DO.NOI, h, "ace:ms:5621", 10);
      themVat(DO.NOI, h, "ace:ms:5622", 70);
      return { ok: 1, msg: "GM: đã nhận 10 Bạo Loạn Lệnh + 70 Huyết Lệnh!", ...trangThai(h) };
    }
    if (viec === "gm_xoa") { const n = BTG().xoaBL(); return { ok: 1, msg: `GM: đã xóa toàn bộ ${n} Boss Bạo Loạn đang sống.`, ...trangThai(h) }; }
  }
  return { ok: 0, msg: "Tác vụ Hành Hiệp / Bạo Loạn không hợp lệ." };
}

module.exports = { CF, C, DATA, lam, trangThai, demQuai, chetBL, goiDotDoiTruong, goiDotTruongLao, goiBossHuyetMa };
