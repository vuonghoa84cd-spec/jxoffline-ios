// Hoạt động hằng ngày + Điểm năng động + Hành Hiệp Lệnh + Tìm lại thưởng (anh Khoai 11/12/2026: "đồng ý làm 10 thứ bạn đề xuất" — mục 1).
// Luật theo XOYO (Ui/uiactivityguide): activitydetail.ini (mỗi hoạt động "活跃度奖励" — lần đầu / mấy lần đầu mỗi ngày được bao nhiêu điểm năng động),
// functioninfo.ini [行侠令介绍] (Hành Hiệp Lệnh: mỗi hoạt động mỗi ngày được tối đa vài lệnh, mỗi ngày tối đa 25; mỗi ngày gặp Lễ quan nhận 2 lệnh;
// đổi đồ ở tạp hóa), [奖励找回] (Tìm lại thưởng: hôm trước chưa tham gia hoạt động nào thì hôm sau trả bạc lấy thưởng thường, trả vàng (Xu) lấy thưởng
// hoàn mỹ; cộng dồn tối đa vài ngày; không tính năng động / lệnh, không trừ lượt hôm nay).
// Bản mình: đọc thẳng tiến độ hôm nay của từng hoạt động đã có (h.daTau, h.satThu, h.vuotAi, h.ace.pldNgay, h.mc, h.viemDe, h.anhHungThap,
// h.nguHanhTran, h.mocNhanHang, h.longMon) — không phải sửa từng tệp hoạt động. Năng động / lệnh cộng khi người chơi mở bảng (NPC Long Nhi ở Biện Kinh
// / Ba Lăng huyện, hoặc dòng "Hoạt động hằng ngày" ở bảng nhiệm vụ). Mốc năng động 20 / 50 / 80 / 100 mở rương.
// Thao tác qua /api/viem-de { hd: "hdn" } (viem-de.js MAY.dangKy).
"use strict";
const DO = require("./do.js");
const VDE = require("./viem-de.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { soVn, van } = M;
const hom = () => N.ngayVN(Date.now());
const la = (o, k = "ngay") => o && typeof o === "object" && o[k] === hom();

// [mã, tên, đếm hôm nay (h) -> số, mốc: [[lần thứ, năng động, lệnh]], tìm lại: { kn (thường), tien (lượng), knHM (hoàn mỹ), xu }]
const HD = [
  ["dt", "Dã Tẩu", (h) => (la(h.daTau) ? h.daTau.xongNgay | 0 : 0), [[10, 10, 2]], { kn: 3000000, tien: 100000, knHM: 6000000, xu: 2 }],
  ["st", "Sát thủ", (h) => (la(h.satThu) ? h.satThu.dem | 0 : 0), [[1, 5, 1], [2, 0, 1], [3, 0, 1]], { kn: 1500000, tien: 50000, knHM: 3000000, xu: 1 }],
  ["va", "Vượt Ải (thách thức thời gian)", (h) => (la(h.vuotAi) ? h.vuotAi.luot | 0 : 0), [[1, 10, 2], [2, 10, 0]], { kn: 3000000, tien: 100000, knHM: 6000000, xu: 2 }],
  ["pld", "Phong Lăng Độ", (h) => (h.ace && h.ace.pldNgay && h.ace.pldNgay.d === hom() ? h.ace.pldNgay.n | 0 : 0), [[1, 10, 2], [2, 10, 0]], { kn: 3000000, tien: 100000, knHM: 6000000, xu: 2 }],
  ["mc", "Võ Lâm Minh Chủ (hằng ngày)", (h) => (la(h.mc) ? Object.values(h.mc.xong || {}).filter(Boolean).length : 0), [[3, 5, 1]], { kn: 1000000, tien: 50000, knHM: 2000000, xu: 1 }],
  ["vd", "Viêm Đế Bảo Tàng", (h) => (la(h.viemDe) ? h.viemDe.luot | 0 : 0), [[1, 15, 2]], { kn: 5000000, tien: 200000, knHM: 10000000, xu: 3 }],
  ["aht", "Anh Hùng Tháp", (h) => (h.anhHungThap && h.anhHungThap.vaoNgay === hom() ? 1 : 0), [[1, 10, 2]], null],
  ["nht", "Ngũ Hành Trận", (h) => (la(h.nguHanhTran) ? h.nguHanhTran.luot | 0 : 0), [[1, 15, 3]], { kn: 4000000, tien: 150000, knHM: 8000000, xu: 2 }],
  ["mnh", "Mộc Nhân Hạng (lĩnh kinh nghiệm)", (h) => (h.mocNhanHang && h.mocNhanHang.nhanNgay === hom() ? 1 : 0), [[1, 10, 2]], { kn: 2000000, tien: 80000, knHM: 4000000, xu: 1 }],
  ["lmtc", "Long Môn Tiêu Cục", (h) => (la(h.longMon) ? h.longMon.xong | 0 : 0), [[1, 10, 2]], { kn: 3000000, tien: 100000, knHM: 6000000, xu: 2 }],
  ["tk", "Tống Kim", (h) => (la(h.ace && h.ace.daily, "date") ? (h.ace.daily.tk >= 3000 ? 1 : 0) : 0), [[1, 15, 3]], null],
  ["btg", "Boss Hoàng Kim", (h) => (la(h.ace && h.ace.daily, "date") ? h.ace.daily.btg | 0 : 0), [[1, 10, 2]], null],
  ["ph", "Phong Hỏa Liên Thành", (h) => (la(h.ace && h.ace.daily, "date") ? h.ace.daily.phlt | 0 : 0), [[1, 10, 2]], null],
  ["sn", "Săn Nhím Béo Phì", (h) => (la(h.ace && h.ace.daily, "date") ? h.ace.daily.sn | 0 : 0), [[1, 5, 1]], null],
  ["bl", "Hành Hiệp / Bạo Loạn", (h) => (la(h.ace && h.ace.hanhHiepNgay) ? h.ace.hanhHiepNgay.dem | 0 : 0), [[1, 10, 2]], null],
];
const GOC = {
  hhlNgay: 25, hhlDiemDanh: 2, timLaiNgay: 3,
  moc: [
    { nd: 20, kn: 2000000, knPct: 0.02, xu: 2, pd: 50, dv: 30, do: [["p5:dh:5563", 2]] },
    { nd: 50, kn: 4000000, knPct: 0.03, xu: 4, rx: 1, pd: 100, dv: 50, do: [["p5:dh:5562", 1]] },
    { nd: 80, kn: 6000000, knPct: 0.04, xu: 6, rx: 1, pd: 150, dv: 80, do: [["ace:ms:4551", 3]] },
    { nd: 100, kn: 10000000, knPct: 0.06, xu: 10, rx: 2, pd: 250, dv: 120, do: [["p5:dh:6872", 1], ["p5:dh:5600", 1]] },
  ],
  doi: [
    { ten: "5 Ngũ Hoa Ngọc Lộ Hoàn", hhl: 2, mon: "potion:15", n: 5 },
    { ten: "1.000.000 kinh nghiệm", hhl: 3, kn: 1000000 },
    { ten: "1 Bảo rương đồ xanh", hhl: 8, rx: 1 },
    { ten: "3 Xu", hhl: 8, xu: 3 },
    { ten: "200 Chân Nguyên + 20 Hộ Mạch Đơn", hhl: 6, cn: 200, hmd: 20 },
    { ten: "3 Tinh Hỏa Than", hhl: 5, mon: "ace:ms:4551", n: 3 },
    { ten: "1 Huyền Hỏa Than", hhl: 6, mon: "ace:ms:3507", n: 1 },
    { ten: "1 Danh Hiệp Giản Lục", hhl: 8, mon: "p5:dh:5562", n: 1 },
    { ten: "1 Danh Sĩ Giản Lục", hhl: 12, mon: "p5:dh:6872", n: 1 },
    { ten: "1 Phù Văn Bảo Hạp", hhl: 12, mon: "p5:dh:5600", n: 1 },
    { ten: "5 Đại Tinh Ngọc", hhl: 5, mon: "ace:ms:4832", n: 5 },
    { ten: "1 Hóa Linh Châu", hhl: 10, mon: "p5:pp:5017", n: 1 },
  ],
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(GOC, N.CFG.hoatDongNgay || {});

// h.hdNgay = { ngay, nd (năng động đã cộng), hhlNgay (lệnh đã cộng hôm nay), da: { mã: lần đã tính }, moc: [mốc đã nhận], diemDanh, hhl (lệnh đang có — giữ),
//   lich: { ngày: { mã: số } } (3 ngày gần nhất), batDau (ngày đầu thấy nhân vật), tl: { "ngày|mã": 1 } (đã tìm lại) }
const ngayTruoc = (n) => N.ngayVN(Date.now() - n * 864e5);
function tt(h) {
  const S = (h.hdNgay = h.hdNgay && typeof h.hdNgay === "object" ? h.hdNgay : {}), ngay = hom();
  if (!S.batDau) S.batDau = ngay;
  if (S.ngay !== ngay) { S.ngay = ngay; S.nd = 0; S.hhlNgay = 0; S.da = {}; S.moc = []; S.diemDanh = 0; }
  S.hhl |= 0; S.lich = S.lich || {}; S.tl = S.tl || {}; S.da = S.da || {}; S.moc = S.moc || [];
  const giu = new Set([...Array(C().timLaiNgay + 1)].map((_, i) => ngayTruoc(i)));
  for (const d of Object.keys(S.lich)) if (!giu.has(d)) delete S.lich[d];
  for (const k of Object.keys(S.tl)) if (!giu.has(k.split("|")[0])) delete S.tl[k];
  return S;
}
// cộng năng động / lệnh theo tiến độ hôm nay; ghi lịch hôm nay. Trả câu báo
function capNhat(h) {
  const S = tt(h), cf = C(), tin = [], L = (S.lich[S.ngay] = S.lich[S.ngay] || {});
  for (const [ma, ten, dem, mocs] of HD) {
    let n = 0; try { n = dem(h) | 0; } catch { n = 0; }
    L[ma] = Math.max(L[ma] | 0, n);
    const da = S.da[ma] | 0;
    for (let i = 0; i < mocs.length; i++) {
      const [lan, nd, hl] = mocs[i]; if (i < da || n < lan) continue;
      S.da[ma] = i + 1;
      if (nd) { S.nd += nd; tin.push(`${ten}: +${nd} năng động.`); }
      if (hl) { const c = Math.max(0, Math.min(hl, cf.hhlNgay - S.hhlNgay)); if (c) { S.hhl += c; S.hhlNgay += c; tin.push(`${ten}: +${c} Hành Hiệp Lệnh.`); } }
    }
  }
  return tin;
}
// gọi từ hoạt động lúc vừa xong 1 mốc (vd moc-nhan-hang.js nhanKn): cộng ngay
function ghi(h) { try { return capNhat(h); } catch { return []; } }

function bang(h) {
  const S = tt(h), cf = C();
  const hd = HD.map(([ma, ten, dem, mocs]) => { let n = 0; try { n = dem(h) | 0; } catch {} const tong = mocs.reduce((t, m) => t + m[1], 0), hl = mocs.reduce((t, m) => t + m[2], 0);
    return { ma, ten, n, can: mocs[mocs.length - 1][0], nd: tong, ndDa: mocs.slice(0, S.da[ma] | 0).reduce((t, m) => t + m[1], 0), hhl: hl }; });
  // tìm lại: ngày trước (tối đa timLaiNgay ngày, không trước ngày đầu thấy nhân vật) chưa tham gia
  const tl = [];
  for (let i = 1; i <= cf.timLaiNgay; i++) {
    const d = ngayTruoc(i); if (d < S.batDau) continue;
    for (const [ma, ten, , , T] of HD) if (T && !((S.lich[d] || {})[ma] > 0) && !S.tl[`${d}|${ma}`]) tl.push({ d, ma, ten, kn: T.kn, tien: T.tien, knHM: T.knHM, xu: T.xu });
  }
  return { nd: S.nd, hhl: S.hhl, hhlNgay: S.hhlNgay, hhlToiDa: cf.hhlNgay, diemDanh: S.diemDanh ? 1 : 0, hhlDiemDanh: cf.hhlDiemDanh, moc: cf.moc.map((m, i) => ({ ...m, da: S.moc.includes(i) ? 1 : 0 })), hd, tl,
    doi: cf.doi.map((d) => ({ ten: d.ten, hhl: d.hhl })) };
}
function nhanMoc(h, i) {
  const S = tt(h), m = C().moc[i | 0]; if (!m) loi("Mốc không rõ");
  if (S.moc.includes(i | 0)) loi("Đã nhận mốc này");
  if (S.nd < m.nd) loi(`Cần ${m.nd} điểm năng động`);
  S.moc.push(i | 0);
  try { require("./p5.js").phat(h, "hdn", { moc: 1, nd: S.nd | 0 }); } catch {} // phần 5: thành tựu năng động
  const tin = [`Rương năng động ${m.nd}:`];
  const need = N.need(h.lvl || 1);
  const kn = Math.max(m.kn || 0, m.knPct && isFinite(need) ? Math.round(need * m.knPct) : 0);
  if (kn > 0) { h.exp = (h.exp || 0) + kn; const len = N.lenCap(h); tin.push(`${soVn(kn)} kinh nghiệm${len ? ` (lên ${len} cấp)` : ""}`); }
  if (m.xu) { h.xu = (h.xu | 0) + m.xu; tin.push(`${m.xu} Xu`); }
  const pd = (m.pd ?? (GOC.moc[i | 0] && GOC.moc[i | 0].pd)) | 0;
  const dv = (m.dv ?? (GOC.moc[i | 0] && GOC.moc[i | 0].dv)) | 0;
  if (pd) { h.pd = h.pd || { bat: 1, diem: 0, tich: 0, ngay: 0, lan: 0 }; h.pd.bat = 1; h.pd.diem = (h.pd.diem | 0) + pd; tin.push(`+${pd} Phúc Duyên`); }
  if (dv) { h.danhVong = (h.danhVong | 0) + dv; h.ace = h.ace || {}; h.ace.danhVong = h.danhVong; tin.push(`+${dv} Danh Vọng`); }
  if (m.rx) tin.push(DO.choRuongXanh(h, m.rx));
  if (Array.isArray(m.do)) {
    const V = require("./p5-vat.js");
    for (const [k, n] of m.do) { V.them(h, k, n || 1); tin.push(`${n || 1} ${V.ten(k)}`); }
  }
  try { const km = require("./kinh-mach.js").congKinhMach(h, "hdn"); if (km && km.msg) tin.push(km.msg); } catch {}
  return [tin.join(" ")];
}
function diemDanh(h) {
  const S = tt(h), cf = C(); if (S.diemDanh) loi("Hôm nay đã nhận");
  const c = Math.max(0, Math.min(cf.hhlDiemDanh, cf.hhlNgay - S.hhlNgay)); S.diemDanh = 1; S.hhl += c; S.hhlNgay += c;
  return [`Điểm danh: +${c} Hành Hiệp Lệnh.`];
}
function doi(h, i) {
  const S = tt(h), d = C().doi[i | 0]; if (!d) loi("Món không rõ");
  if (S.hhl < d.hhl) loi(`Cần ${d.hhl} Hành Hiệp Lệnh`);
  if (d.mon) {
    if (d.mon.startsWith("p5:")) require("./p5-vat.js").them(h, d.mon, d.n || 1);
    else { const x = N.BY.get(d.mon); if (!x) loi("Vật phẩm không rõ"); N.themChong(h, x, d.n || 1); }
  }
  S.hhl -= d.hhl;
  const tin = [`Đổi ${d.hhl} Hành Hiệp Lệnh lấy ${d.ten}.`];
  if (d.kn) { h.exp = (h.exp || 0) + d.kn; N.lenCap(h); }
  if (d.xu) h.xu = (h.xu | 0) + d.xu;
  if (d.cn || d.hmd) {
    try { const km = require("./kinh-mach.js").addKinhMach(h, d.cn | 0, d.hmd | 0); if (km && km.msg) tin.push(km.msg); } catch {}
  }
  if (d.rx) tin.push(DO.choRuongXanh(h, d.rx));
  return tin;
}
function timLai(h, b) {
  const S = tt(h), x = bang(h).tl.find((o) => o.d === b.d && o.ma === b.ma); if (!x) loi("Không còn gì để tìm lại");
  const hm = !!b.hm;
  if (hm) { if ((h.xu | 0) < x.xu) loi(`Cần ${x.xu} Xu`); h.xu -= x.xu; }
  else { if ((h.gold || 0) < x.tien) loi(`Cần ${van(x.tien)}`); h.gold -= x.tien; }
  S.tl[`${x.d}|${x.ma}`] = 1;
  const kn = hm ? x.knHM : x.kn; h.exp = (h.exp || 0) + kn; const len = N.lenCap(h);
  return [`Tìm lại thưởng ${x.ten} ngày ${x.d.split("-").reverse().join("/")}${hm ? " (hoàn mỹ)" : ""}: ${soVn(kn)} kinh nghiệm${len ? ` — lên ${len} cấp` : ""}.`];
}
function tomTat(h) {
  const S = h.hdNgay && h.hdNgay.ngay === hom() ? h.hdNgay : null;
  return { hd: { nd: S ? S.nd | 0 : 0, hhl: (h.hdNgay && h.hdNgay.hhl) | 0 }, lm: require("./long-mon.js").tomTat(h) };
}

const K = {
  ten: "hdn", tde: "Hoạt động hằng ngày", dang: () => null,
  lam(h, b) {
    let tin = [];
    switch (b.viec) {
      case "mo": case "xem": tin = capNhat(h); break;
      case "nhanMoc": capNhat(h); tin = nhanMoc(h, b.n); break;
      case "diemDanh": tin = diemDanh(h); break;
      case "doi": tin = doi(h, b.n); break;
      case "timLai": tin = timLai(h, b); break;
      default: loi("Việc không rõ");
    }
    return { tin, moUi: "hdn", hdn: bang(h) };
  },
};
M.dangKy(K);
module.exports = { K, ghi, capNhat, bang, tomTat, tt, HD, get CF() { return C(); } };
