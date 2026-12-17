// Kinh mạch mở rộng (phần 5 — anh Khoai 11/12/2026 23:03, hạng mục 6 / mục 11 bảng phần 5).
// Nguồn XOYO (Ui/uiactivityguide/functioninfo.ini [经脉拓展] [经脉系统调整] [门派进阶技能] + settings/meridian/meridian_level.txt mạch 9–12
// + settings/item/004/magicattrib_ge.txt) — dữ liệu assets/data/kinh-mach-mr.json:
//   - 4 kinh mạch mới: Thủ Tam Âm (9), Thủ Tam Dương (10), Túc Tam Âm (11), Túc Tam Dương (12); mỗi mạch 12 huyệt (dòng 13–16 "占位" bỏ).
//   - Mở: 8 kinh mạch gốc đầy (XOYO 14 tầng; Node: 16 tầng — kinh-mach.js). Bỏ điều kiện "máy chủ mở 601 ngày" (bản offline).
//   - Xung huyệt theo thứ tự, KHÔNG thất bại (tl 10000), tốn Huyền Nguyên + Định Mạch Đan theo bảng (100…12800 / 10…1280).
//   - Chân–Huyền hỗ đổi (sau khi mở): 5 Chân Nguyên -> 1 Huyền Nguyên (XOYO: 5 Chân Nguyên Đan = 1 Huyền Nguyên Đan; Node không có
//     Chân Nguyên của Node là điểm), 5 Hộ Mạch Đơn -> 1 Định Mạch Đan. Huyền Nguyên mỗi ngày đổi tối đa C().hnNgay (0 = không giới hạn —
//     XOYO "mỗi ngày dùng Huyền Nguyên Đan có giới hạn", không có số).
//   - Khí Doanh Đan Điền: 8 mạch gốc đầy -> tiêu Chân Nguyên + Hộ Mạch Đơn (chưa mở mạch mới) hoặc Huyền Nguyên + Định Mạch Đan (đã mở) để có
//     1 / 7 / 30 ngày "Ngũ hành tương khắc chi lực": sát thương lên hệ mình khắc +d %, sát thương đến từ hệ đó −d %. Gia hạn cộng dồn, còn > 30 ngày
//     thì không gia hạn. XOYO không ghi d và giá -> mặc định của em (cau-hinh.json p5.kinhMachMr): d = 10, giá bên dưới.
//   - Kỹ năng tiến giai môn phái (bị động): cấp = cấp thấp nhất của 8 mạch gốc (0–16). XOYO không có bảng số của kỹ năng -> mặc định của em:
//     mỗi cấp +1 % Tăng công kích kỹ năng, +1 % Sinh lực tối đa (cau-hinh p5.kinhMachMr.tienGiai). Cần đã vào môn phái.
// Chỉ số: p5.js nguonCs("kinhMachMr") -> h.ace.xb (client itemdb.js equipStats; me2X / X2me, anti_allres_yan_p, enhancehiteffect_rate đã nối).
// Trạng thái h.ace.p5.kmr = { mo (0/1), lv: [4] (huyệt đã xung của mạch 9–12), hn (Huyền Nguyên), dmd (Định Mạch Đan), kd (hết hạn khí doanh, ms),
//   ngay, hnNgay (đã đổi hôm nay) }
// Vật phẩm THẬT (12/12 tối, p5-items.json, hình XOYO): p5:km:4962 Huyền Nguyên Đan (1 Huyền Nguyên), p5:km:4964 Đại Huyền Nguyên Đan (100),
//   p5:km:4963 Định Mạch Đan, p5:km:4134 Chân Nguyên Đan (JX9: +1 Chân Nguyên). Đổi ra là vật phẩm; xung huyệt / khí doanh tiêu kho tạm T.hn / T.dmd
//   (số ảo bản trước, dùng Đại Huyền Nguyên Đan, hoặc khi hành trang đầy) trước rồi tới Huyền Nguyên Đan / Định Mạch Đan trong hành trang.
// Thao tác: /api/viem-de { hd: "kmr", viec } — dòng "Kinh mạch mở rộng" ở bảng nhiệm vụ (src/game/hdxoyo.js).
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const KM = require("./kinh-mach.js");
const V = require("./p5-vat.js");
const HND = "p5:km:4962", DHND = "p5:km:4964", DMD = "p5:km:4963", CND = "p5:km:4134";
const hnCo = (h, T) => V.co(h, HND, T, "hn"), dmdCo = (h, T) => V.co(h, DMD, T, "dmd");
const hnBot = (h, T, n) => { V.bot(h, HND, n, T, "hn"); T.hn = T.hn | 0; }, dmdBot = (h, T, n) => { V.bot(h, DMD, n, T, "dmd"); T.dmd = T.dmd | 0; };

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, soVn } = M;
const dong = ["Đóng", null];
const D = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/kinh-mach-mr.json"), "utf8")); } catch { return { mach: [] }; } })();
const GOC = {
  day: 16, // tầng "đầy" của 8 mạch gốc (Node kinh-mach.js)
  doiCn: 5, doiHmd: 5, hnNgay: 0,
  // Khí Doanh Đan Điền theo XOYO Ui/ui3_1024/玩家装备与人物状态_经脉.ini [BreathCosts]: 1/7/30 ngày, Pill 150/1000/4000, Soul 15/100/400,
  // AttributeAdd=15 (sát thương lên hệ bị khắc +15%), AttributeMinus=30 (sát thương nhận từ hệ đó −30%) — 14/12 thay số tự đặt cũ (d 10, 2000/20...)
  kd: { d: 15, tang: 15, giam: 30, maxNgay: 30, goi: [ // [ngày, chưa mở: Chân Nguyên, Hộ Mạch Đơn | đã mở: Huyền Nguyên, Định Mạch Đan]
    { ngay: 1, cn: 150, hmd: 15, hn: 150, dmd: 15 },
    { ngay: 7, cn: 1000, hmd: 100, hn: 1000, dmd: 100 },
    { ngay: 30, cn: 4000, hmd: 400, hn: 4000, dmd: 400 }] },
  tienGiai: [["skill_enhance", 1], ["lifemax_yan_p", 1]],
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(tron(GOC, (N.CFG.p5 && N.CFG.p5.kinhMachMr) || {}), N.CFG.kinhMachMr || {}); // F10 → Cấu hình → kinhMachMr (đọc lúc dùng); p5.kinhMachMr cũ vẫn nhận
const HE = ["metal", "wood", "water", "fire", "earth"], HE_VI = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];
const KHAC = { 0: 1, 1: 4, 4: 2, 2: 3, 3: 0 }; // Kim khắc Mộc, Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim
const NGAY = 86400e3;
const kdTang = () => { const c = C().kd; return c.tang != null ? +c.tang : +c.d; }, kdGiam = () => { const c = C().kd; return c.giam != null ? +c.giam : +c.d; };

function tt(h) {
  const S = P5.p5(h);
  const T = (S.kmr = S.kmr && typeof S.kmr === "object" ? S.kmr : {});
  if (!Array.isArray(T.lv) || T.lv.length !== 4) T.lv = [0, 0, 0, 0];
  T.lv = T.lv.map((x) => Math.max(0, Math.min(12, x | 0)));
  T.hn = Math.max(0, T.hn | 0); T.dmd = Math.max(0, T.dmd | 0); T.mo = T.mo ? 1 : 0; T.kd = +T.kd || 0;
  if (T.ngay !== N.ngayVN(Date.now())) { T.ngay = N.ngayVN(Date.now()); T.hnNgay = 0; }
  return T;
}
const goc = (h) => { const a = (h.ace && Array.isArray(h.ace.meridian) && h.ace.meridian) || []; return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => a[i] | 0); };
const gocDay = (h) => goc(h).every((x) => x >= C().day);
const coPhai = (h) => h && h.fac != null && h.fac !== "";
const tienGiaiLv = (h) => (coPhai(h) ? Math.min(...goc(h)) : 0);
const kdCon = (T) => Math.max(0, T.kd - Date.now());
const cn = (h) => (h.ace && h.ace.chanNguyen) | 0;
const hmd = (h) => (h.ace && h.ace.hoMachDon) | 0;
const ngayGio = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 16).replace("T", " ");

// ---------- chỉ số ----------
P5.nguonCs("kinhMachMr", (h) => {
  const T = (((h || {}).ace || {}).p5 || {}).kmr, r = [];
  if (T && T.mo && Array.isArray(T.lv)) D.mach.forEach((m, i) => { for (const x of m.huyet.slice(0, T.lv[i] | 0)) r.push([x.k, x.v]); });
  if (T && T.kd > Date.now()) {
    const s = (h.series | 0) in KHAC ? h.series | 0 : 0, k = HE[KHAC[s]];
    r.push([`me2${k}damage_p`, kdTang()], [`${k}2medamage_p`, kdGiam()]);
  }
  const L = tienGiaiLv(h);
  if (L > 0) for (const [k, v] of C().tienGiai) r.push([k, v * L]);
  return r;
});

// ---------- hộp thoại ----------
function thongTin(h) {
  const T = tt(h), g = goc(h), L = tienGiaiLv(h);
  const ds = [`8 kinh mạch gốc: ${g.join(" / ")} (đầy = ${C().day})`,
    `Kỹ năng tiến giai môn phái: cấp ${Y(L)}${coPhai(h) ? "" : " (chưa vào môn phái)"}`,
    `Chân Nguyên: ${soVn(cn(h))} · Hộ Mạch Đơn: ${soVn(hmd(h))}`];
  if (T.mo) ds.push(`Huyền Nguyên: ${Y(soVn(hnCo(h, T)))} · Định Mạch Đan: ${Y(soVn(dmdCo(h, T)))}`,
    ...D.mach.map((m, i) => `${m.ten}: ${T.lv[i]}/12`));
  ds.push(kdCon(T) > 0 ? `Khí Doanh Đan Điền còn đến ${ngayGio(T.kd)}` : "Khí Doanh Đan Điền: chưa có");
  return ds.join("<enter>");
}
function mo(h) {
  const T = tt(h), o = [];
  if (!T.mo) o.push(["Mở kinh mạch mở rộng", "moHoi"]);
  else {
    D.mach.forEach((m, i) => { if (T.lv[i] < 12) o.push([`Xung huyệt ${m.ten} (${m.huyet[T.lv[i]].ten})`, "xungHoi", String(i)]); });
    o.push(["Chân–Huyền hỗ đổi", "doi"]);
  }
  o.push(["Khí Doanh Đan Điền", "kd"], ["Xem thuộc tính đã có", "xem"], ["Giới thiệu", "gt"], dong);
  return say(`Kinh mạch mở rộng<enter>${thongTin(h)}`, o);
}
const GT = ["Kinh mạch mở rộng có 4 mạch: Thủ Tam Âm, Thủ Tam Dương, Túc Tam Âm, Túc Tam Dương, mỗi mạch 12 huyệt, xung theo thứ tự để nhận thuộc tính.",
  "Cần 8 kinh mạch gốc đầy 16 tầng mới mở được. Xung huyệt tốn Huyền Nguyên và Định Mạch Đan, không bao giờ thất bại.",
  "Chân–Huyền hỗ đổi: 5 Chân Nguyên đổi 1 Huyền Nguyên, 5 Hộ Mạch Đơn đổi 1 Định Mạch Đan (sau khi mở kinh mạch mở rộng).",
  "Khí Doanh Đan Điền: 8 mạch gốc đầy thì có thể tiêu Chân Nguyên + Hộ Mạch Đơn (chưa mở mạch mới) hoặc Huyền Nguyên + Định Mạch Đan (đã mở) để có 1 / 7 / 30 ngày Ngũ hành tương khắc chi lực: tăng sát thương lên hệ mình khắc và giảm sát thương đến từ hệ đó. Còn hơn 30 ngày thì không gia hạn được.",
  "Kỹ năng tiến giai môn phái (bị động): cấp bằng cấp thấp nhất của 8 kinh mạch gốc."];

function moHoi(h) {
  if (!gocDay(h)) return say(`Cần cả 8 kinh mạch gốc đạt ${C().day} tầng (hiện ${goc(h).join(" / ")}).`, [["Trở lại", "mo"]]);
  return say("Mở 4 kinh mạch mới (Thủ Tam Âm, Thủ Tam Dương, Túc Tam Âm, Túc Tam Dương)?", [["Mở", "moKm"], ["Trở lại", "mo"]]);
}
function moKm(h) {
  const T = tt(h);
  if (T.mo) loi("Đã mở kinh mạch mở rộng");
  if (!gocDay(h)) loi(`Cần cả 8 kinh mạch gốc đạt ${C().day} tầng`);
  T.mo = 1; P5.tinhCs(h);
  return { ...mo(h), msg: "Đã mở kinh mạch mở rộng" };
}

function huyet(i) { const m = D.mach[i | 0]; if (!m) loi("Kinh mạch không rõ"); return m; }
function xungHoi(h, n) {
  const T = tt(h), i = n | 0, m = huyet(i), lv = T.lv[i];
  if (!T.mo) loi("Chưa mở kinh mạch mở rộng");
  if (lv >= 12) return say(`${m.ten} đã xung đủ 12 huyệt.`, [["Trở lại", "mo"]]);
  const x = m.huyet[lv];
  return say(`${m.ten} — huyệt ${lv + 1}: ${Y(x.ten)}<enter>Thuộc tính: ${x.desc}<enter>Cần ${Y(soVn(x.hn))} Huyền Nguyên + ${Y(soVn(x.dmd))} Định Mạch Đan (có ${soVn(hnCo(h, T))} / ${soVn(dmdCo(h, T))}). Xung huyệt không thất bại.`,
    [["Xung huyệt", "xung", String(i)], ["Trở lại", "mo"]]);
}
function xung(h, n) {
  const T = tt(h), i = n | 0, m = huyet(i), lv = T.lv[i];
  if (!T.mo) loi("Chưa mở kinh mạch mở rộng");
  if (lv >= 12) loi(`${m.ten} đã đủ 12 huyệt`);
  const x = m.huyet[lv];
  if (hnCo(h, T) < x.hn) loi(`Thiếu Huyền Nguyên (cần ${soVn(x.hn)}, có ${soVn(hnCo(h, T))})`);
  if (dmdCo(h, T) < x.dmd) loi(`Thiếu Định Mạch Đan (cần ${soVn(x.dmd)}, có ${soVn(dmdCo(h, T))})`);
  hnBot(h, T, x.hn); dmdBot(h, T, x.dmd); T.lv[i] = lv + 1; P5.tinhCs(h);
  return { ...xungHoi(h, i), msg: `Xung thông ${m.ten} — ${x.ten}: ${x.desc}` };
}

function doi(h) {
  const T = tt(h), c = C();
  if (!T.mo) return say("Mở kinh mạch mở rộng rồi mới hỗ đổi Chân–Huyền được.", [["Trở lại", "mo"]]);
  const o = [];
  for (const q of [1, 10, 100, 1000]) if (cn(h) >= q * c.doiCn) o.push([`${soVn(q * c.doiCn)} Chân Nguyên -> ${soVn(q)} Huyền Nguyên`, "doiCn", String(q)]);
  for (const q of [1, 10, 100]) if (hmd(h) >= q * c.doiHmd) o.push([`${soVn(q * c.doiHmd)} Hộ Mạch Đơn -> ${soVn(q)} Định Mạch Đan`, "doiHmd", String(q)]);
  o.push(["Trở lại", "mo"]);
  const han = c.hnNgay > 0 ? `<enter>Hôm nay đã đổi ${soVn(T.hnNgay)}/${soVn(c.hnNgay)} Huyền Nguyên.` : "";
  return say(`Chân–Huyền hỗ đổi: ${c.doiCn} Chân Nguyên = 1 Huyền Nguyên, ${c.doiHmd} Hộ Mạch Đơn = 1 Định Mạch Đan.<enter>Có ${soVn(cn(h))} Chân Nguyên, ${soVn(hmd(h))} Hộ Mạch Đơn.${han}`, o);
}
function doiCn(h, n) {
  const T = tt(h), c = C(), q = Math.max(1, Math.min(1e6, n | 0));
  if (!T.mo) loi("Chưa mở kinh mạch mở rộng");
  if (c.hnNgay > 0 && T.hnNgay + q > c.hnNgay) loi(`Hôm nay chỉ đổi thêm được ${soVn(Math.max(0, c.hnNgay - T.hnNgay))} Huyền Nguyên`);
  if (cn(h) < q * c.doiCn) loi("Không đủ Chân Nguyên");
  h.ace.chanNguyen = cn(h) - q * c.doiCn; T.hnNgay += q; const v = V.them(h, HND, q, T, "hn");
  return { ...doi(h), msg: `Đổi ${soVn(q * c.doiCn)} Chân Nguyên lấy ${soVn(q)} ${V.ten(HND)}${v < q ? ` (hành trang đầy — ${soVn(q - v)} vào kho Huyền Nguyên)` : ""}` };
}
function doiHmd(h, n) {
  const T = tt(h), c = C(), q = Math.max(1, Math.min(1e6, n | 0));
  if (!T.mo) loi("Chưa mở kinh mạch mở rộng");
  if (hmd(h) < q * c.doiHmd) loi("Không đủ Hộ Mạch Đơn");
  h.ace.hoMachDon = hmd(h) - q * c.doiHmd; const v = V.them(h, DMD, q, T, "dmd");
  return { ...doi(h), msg: `Đổi ${soVn(q * c.doiHmd)} Hộ Mạch Đơn lấy ${soVn(q)} ${V.ten(DMD)}${v < q ? ` (hành trang đầy — ${soVn(q - v)} vào kho)` : ""}` };
}

function kd(h) {
  const T = tt(h), c = C().kd, s = (h.series | 0) in KHAC ? h.series | 0 : 0, k = KHAC[s];
  const hieu = `Hệ ${HE_VI[s]}: sát thương lên hệ ${HE_VI[k]} +${kdTang()}%, sát thương đến từ hệ ${HE_VI[k]} −${kdGiam()}%.`;
  if (!gocDay(h)) return say(`Khí Doanh Đan Điền cần cả 8 kinh mạch gốc đạt ${C().day} tầng (hiện ${goc(h).join(" / ")}).<enter>${hieu}`, [["Trở lại", "mo"]]);
  const o = c.goi.map((g, i) => [`${g.ngay} ngày: ${T.mo ? `${soVn(g.hn)} Huyền Nguyên + ${soVn(g.dmd)} Định Mạch Đan` : `${soVn(g.cn)} Chân Nguyên + ${soVn(g.hmd)} Hộ Mạch Đơn`}`, "kdMua", String(i)]);
  o.push(["Trở lại", "mo"]);
  return say(`Khí Doanh Đan Điền — Ngũ hành tương khắc chi lực<enter>${hieu}<enter>${kdCon(T) > 0 ? `Còn đến ${ngayGio(T.kd)}.` : "Chưa có."} Còn quá ${c.maxNgay} ngày thì không gia hạn được.`, o);
}
function kdMua(h, n) {
  const T = tt(h), c = C().kd, g = c.goi[n | 0];
  if (!g) loi("Gói không rõ");
  if (!gocDay(h)) loi(`Cần cả 8 kinh mạch gốc đạt ${C().day} tầng`);
  if (kdCon(T) > c.maxNgay * NGAY) loi(`Thời gian còn hơn ${c.maxNgay} ngày, không gia hạn được`);
  if (T.mo) {
    if (hnCo(h, T) < g.hn) loi("Không đủ Huyền Nguyên"); if (dmdCo(h, T) < g.dmd) loi("Không đủ Định Mạch Đan");
    hnBot(h, T, g.hn); dmdBot(h, T, g.dmd);
  } else {
    if (cn(h) < g.cn) loi("Không đủ Chân Nguyên"); if (hmd(h) < g.hmd) loi("Không đủ Hộ Mạch Đơn");
    h.ace.chanNguyen = cn(h) - g.cn; h.ace.hoMachDon = hmd(h) - g.hmd;
  }
  T.kd = Math.max(Date.now(), T.kd) + g.ngay * NGAY; P5.tinhCs(h);
  return { ...kd(h), msg: `Khí Doanh Đan Điền +${g.ngay} ngày (đến ${ngayGio(T.kd)})` };
}

// dùng vật phẩm (itemdb.js — dung { loai: "p5", hd: "kmr", viec: "dungVat", n: id }): Đại Huyền Nguyên Đan / Chân Nguyên Đan nạp điểm;
// Huyền Nguyên Đan / Định Mạch Đan dùng thẳng khi xung huyệt nên chỉ mở cửa sổ.
function dungVat(h, n) {
  const T = tt(h);
  if (+n === 4964) { const q = V.demTui(h, DHND); if (!q) loi(`Không có ${V.ten(DHND)}`); V.truTui(h, DHND, q); T.hn = (T.hn | 0) + q * 100; return { tin: [`Dùng ${q} ${V.ten(DHND)}: + ${soVn(q * 100)} Huyền Nguyên.`], ...moUi(h) }; }
  if (+n === 4134) { const q = V.demTui(h, CND); if (!q) loi(`Không có ${V.ten(CND)}`); V.truTui(h, CND, q); h.ace.chanNguyen = cn(h) + q; return { tin: [`Dùng ${q} ${V.ten(CND)}: + ${soVn(q)} Chân Nguyên.`], ...moUi(h) }; }
  return moUi(h);
}
function xem(h) {
  const T = tt(h), cong = new Map();
  if (T.mo) D.mach.forEach((m, i) => { for (const x of m.huyet.slice(0, T.lv[i])) { const a = cong.get(x.k) || { v: 0, d: x.desc }; a.v += x.v; cong.set(x.k, a); } });
  const ds = [...cong.values()].map((a) => a.d.replace(/[+-]?\d+/, (s) => (s[0] === "+" ? "+" : "") + a.v));
  const L = tienGiaiLv(h);
  if (L > 0) ds.push(`Tiến giai cấp ${L}: ` + C().tienGiai.map(([k, v]) => `${k === "skill_enhance" ? "Tăng công kích kỹ năng" : k === "lifemax_yan_p" ? "Sinh lực tối đa" : k} +${v * L}%`).join(", "));
  if (kdCon(T) > 0) { const s = (h.series | 0) in KHAC ? h.series | 0 : 0; ds.push(`Khí doanh: sát thương lên hệ ${HE_VI[KHAC[s]]} +${kdTang()}%, nhận từ hệ đó −${kdGiam()}%`); }
  return say(ds.length ? ds.join("<enter>") : "Chưa có thuộc tính nào.", [["Trở lại", "mo"]]);
}

// ---------- khung giao diện kiểu XOYO (src/game/kinhmachmr.js — trang 经脉 của 玩家装备与人物状态, anh Khoai 14/12) ----------
function uiData(h) {
  const T = tt(h), c = C(), s = (h.series | 0) in KHAC ? h.series | 0 : 0;
  const bang = []; const cong = new Map();
  if (T.mo) D.mach.forEach((m, i) => { for (const x of m.huyet.slice(0, T.lv[i])) { const a = cong.get(x.k) || { v: 0, d: x.desc }; a.v += x.v; cong.set(x.k, a); } });
  for (const a of cong.values()) bang.push(a.d.replace(/[+-]?\d+/, (q) => (q[0] === "+" ? "+" : "") + a.v));
  const L = tienGiaiLv(h);
  return {
    mo: T.mo, lv: T.lv, goc: goc(h), day: c.day, gocDay: gocDay(h), L, fac: coPhai(h),
    hn: hnCo(h, T), dmd: dmdCo(h, T), cn: cn(h), hmd: hmd(h), kd: T.kd, kdGoi: c.kd.goi, maxNgay: c.kd.maxNgay,
    he: HE_VI[s], heKhac: HE_VI[KHAC[s]], tang: kdTang(), giam: kdGiam(),
    doiCn: c.doiCn, doiHmd: c.doiHmd, hnNgay: T.hnNgay | 0, hnNgayMax: c.hnNgay | 0,
    tg: L > 0 ? c.tienGiai.map(([k, v]) => `${k === "skill_enhance" ? "Tăng công kích kỹ năng" : k === "lifemax_yan_p" ? "Sinh lực tối đa" : k} +${v * L}%`) : [],
    bang, mach: D.mach.map((m) => ({ ten: m.ten, huyet: m.huyet.map((x) => ({ ten: x.ten, desc: x.desc, hn: x.hn, dmd: x.dmd })) })),
  };
}
const moUi = (h) => ({ moUi: "kmr", kmr: uiData(h) });

const K = {
  ten: "kmr", tde: "Kinh mạch mở rộng", dang: () => null,
  lam(h, b) {
    if (b.ui) { const r = b.viec === "mo" ? {} : K._lam(h, b); return { ...(r && r.msg ? { msg: r.msg } : {}), ...(r && r.tin ? { tin: r.tin } : {}), kmr: uiData(h) }; }
    if (b.viec === "mo") return moUi(h);
    return K._lam(h, b);
  },
  _lam(h, b) {
    switch (b.viec) {
      case "thoai": return mo(h); // hộp thoại cũ
      case "gt": return { talk: GT };
      case "moHoi": return moHoi(h);
      case "moKm": return moKm(h);
      case "xungHoi": return xungHoi(h, b.n);
      case "xung": return xung(h, b.n);
      case "doi": return doi(h);
      case "doiCn": return doiCn(h, b.n);
      case "doiHmd": return doiHmd(h, b.n);
      case "kd": return kd(h);
      case "kdMua": return kdMua(h, b.n);
      case "xem": return xem(h);
      case "dungVat": return dungVat(h, b.n);
      default: loi("Việc không rõ");
    }
  },
};
M.dangKy(K);
module.exports = { K, tt, C, D, tienGiaiLv };
