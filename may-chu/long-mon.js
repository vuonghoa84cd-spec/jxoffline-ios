// Long Môn Tiêu Cục (龙门镖局 — XOYO; anh Khoai 11/12/2026: "đồng ý làm 10 thứ bạn đề xuất" — mục 3). XOYO chỉ có script client, luật lấy từ
// Ui/uiactivityguide/functioninfo.ini [龙门镖局] + activitydetail.ini [龙门镖局]:
//   - Cấp 120 trở lên nhận tiêu ở chưởng quầy Lục Tam Cân (XOYO: Long Môn trấn; bản mình: Biện Kinh), mở 10:00–23:00.
//   - Tiêu 3 loại: thấp (1–3 sao), trung (4–6 sao), cao (7–9 sao); sao càng cao đường càng xa, càng khó, thưởng càng lớn (7–9 sao có đồ giao dịch được).
//   - Mỗi ngày 5 lần đổi tiêu miễn phí; hết thì cần "Hoán Tiêu Bằng Chứng" (bản mình chưa có vật phẩm này: trả lượng — cau-hinh.json longMon.giaDoi).
//   - Nói chuyện với Lục Tam Cân để tới ngay chỗ xe tiêu (1 vạn lượng, chờ 30 giây).
//   - 30 phút đưa xe tiêu tới đích, nói chuyện với Tiêu sư ở đích nhận thưởng + "Hộ Tiêu Lệnh" (đổi đồ). Xe tiêu bị phá: lĩnh một phần thưởng;
//     quá giờ: chỉ được một phần kinh nghiệm.
//   - Xe tiêu tự theo người áp tiêu; xa quá (750) / chết / rời bản đồ thì xe đứng lại. Người áp tiêu ở gần thì xe không mất máu.
// Bản mình (1 người — không có người chơi cướp tiêu): đường tiêu là đường đua Truy Phong (bản đồ c863 — assets/data/dua-ngua.json "duong", đã dò đi
// được), zone 8631 "Long Môn tiêu lộ". Sơn tặc phục kích ở vài điểm dọc đường (thấp 1, trung 2, cao 3 ổ; 9 sao ổ cuối có đầu lĩnh): tới gần là
// sơn tặc xông ra, xe đứng lại tới khi dẹp xong; sơn tặc ở cạnh xe mà người ở xa thì xe mất máu. Xe, Tiêu sư, sơn tặc do trình duyệt dựng
// (src/game/hdxoyo.js LongMon); máy chủ giữ nhiệm vụ, thời hạn, kiểm vị trí lúc giao tiêu, phát thưởng.
// Hội thoại / thao tác qua /api/viem-de { hd: "lmtc" }.
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const TG = () => require("./the-gioi.js");
const VDE = require("./viem-de.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, dong, R, Y, soVn, van } = M;
const DN = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/dua-ngua.json"), "utf8")); } catch { return null; } })();

const GOC = {
  capVao: 120, gio: [10, 23], moMoiLuc: false, luotNgay: 5, doiMienPhi: 5, giaDoi: 50000, giaToiXe: 10000, choToiXe: 30, han: 1800,
  bai: 8631, ve: { z: 37, at: [16300, 10870] },
  loai: [
    { ten: "Tiêu thấp", sao: [1, 2, 3], tl: [50, 35, 15], moc: 1, phuc: 1, quai: [559, 561, 560], lv: 100 },
    { ten: "Tiêu trung", sao: [4, 5, 6], tl: [50, 35, 15], moc: 3, phuc: 2, quai: [536, 535, 538], lv: 135 },
    { ten: "Tiêu cao", sao: [7, 8, 9], tl: [50, 35, 15], moc: 5, phuc: 3, quai: [596, 595, 594], lv: 160, dauLinh: 594 },
  ],
  thuong: { knSao: 1200000, knPctSao: 0.01, tienSao: 40000, hoTieuSao: 1, xu7: 4, xu8: 6, xu9: 10, rxCao: 1, rx9: 2, phanHong: 0.3, phanQuaGio: 0.3 },
  doi: [
    { ten: "5 Ngũ Hoa Ngọc Lộ Hoàn", diem: 3, mon: "potion:15", n: 5 },
    { ten: "2.000.000 kinh nghiệm", diem: 6, kn: 2000000 },
    { ten: "1 Bảo rương đồ xanh", diem: 12, rx: 1 },
    { ten: "3 Xu", diem: 10, xu: 3 },
    { ten: "200 Chân Nguyên + 20 Hộ Mạch Đơn", diem: 8, cn: 200, hmd: 20 },
    { ten: "3 Tinh Hỏa Than", diem: 6, mon: "ace:ms:4551", n: 3 },
    { ten: "10 Đại Tinh Ngọc", diem: 6, mon: "ace:ms:4832", n: 10 },
    { ten: "1 Danh Hiệp Giản Lục", diem: 10, mon: "p5:dh:5562", n: 1 },
    { ten: "1 Hóa Linh Châu", diem: 15, mon: "p5:pp:5017", n: 1 },
  ],
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(GOC, N.CFG.longMon || {});
const saoChu = (s) => "★".repeat(s);

// h.longMon = { ngay, luot (đã nhận), xong (đã giao thành công), doi (đã đổi tiêu), loai, sao (tiêu đang chào), hoTieu (Hộ Tiêu Lệnh — giữ qua ngày), toiLuc, dang }
function tt(h) {
  const S = (h.longMon = h.longMon && typeof h.longMon === "object" ? h.longMon : {}), ngay = N.ngayVN(Date.now());
  if (S.ngay !== ngay) { S.ngay = ngay; S.luot = 0; S.xong = 0; S.doi = 0; }
  for (const k of ["luot", "xong", "doi", "hoTieu"]) S[k] = S[k] | 0;
  if (Array.isArray(h.bag)) {
    for (let i = h.bag.length - 1; i >= 0; i--) {
      const it = h.bag[i];
      if (it && it.k === "ace:ms:4203") { S.hoTieu += Math.max(1, it.n | 0); h.bag.splice(i, 1); }
    }
  }
  return S;
}
function dangMo(cf) { if (cf.moMoiLuc) return true; const d = new Date(Date.now() + 7 * 3600e3), g = d.getUTCHours() + d.getUTCMinutes() / 60; return g >= cf.gio[0] && g < cf.gio[1]; }
const bocSao = (L) => { const tong = L.tl.reduce((t, x) => t + x, 0); let p = Math.random() * tong; for (let i = 0; i < L.sao.length; i++) { p -= L.tl[i]; if (p <= 0) return L.sao[i]; } return L.sao[0]; };

// đường tiêu: từ điểm xuất phát đường đua tới mốc thứ L.moc (5 = đích); ổ phục kích chia đều dọc đường
function duongTieu(L) {
  const D = DN.duong, moc = L.moc >= DN.moc.length ? DN.dich : DN.moc[L.moc] || DN.dich; // mốc 0..4 dọc đường đua; 5 = đích
  let iB = D.length - 1, d0 = Infinity;
  D.forEach((p, i) => { const d = Math.hypot(p[0] - moc[0], p[1] - moc[1]); if (d < d0) { d0 = d; iB = i; } });
  iB = Math.max(20, iB);
  const phuc = [];
  for (let k = 1; k <= L.phuc; k++) phuc.push(D[Math.round((iB * k) / (L.phuc + 1))]);
  let dai = 0; for (let i = 1; i <= iB; i++) dai += Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]);
  return { a: D[0], b: D[iB], phuc, dai: Math.round(dai) };
}
function tomTat(h) {
  const S = tt(h), cf = C(), D = S.dang;
  return { luot: S.luot, toiDa: cf.luotNgay, xong: S.xong, hoTieu: S.hoTieu,
    dang: D ? { sao: D.sao, z: D.z, a: D.a, b: D.b, phuc: D.phuc, quai: D.quai, lv: D.lv, dauLinh: D.dauLinh || 0, luc: D.luc, han: D.han, xe: D.xe || null, id: D.id } : null };
}

function mo(h) {
  const S = tt(h), cf = C(), opts = [];
  if (S.dang) {
    const con = Math.max(0, S.dang.han - (Date.now() - S.dang.luc) / 1000);
    opts.push([`Tới chỗ xe tiêu (${van(cf.giaToiXe)})`, "toiXe"], ["Hủy tiêu", "huy"]);
    return say(`Ngươi đang áp tiêu ${Y(saoChu(S.dang.sao))}, còn ${R(Math.floor(con / 60) + " phút")}. Đưa xe tới Tiêu sư ở cuối tiêu lộ là xong.`, [...opts, ["Đổi Hộ Tiêu Lệnh", "doiDs"], ["Ta đi ngay", null]]);
  }
  if (S.loai != null && S.sao) opts.push([`Nhận ${cf.loai[S.loai].ten} ${saoChu(S.sao)}`, "nhan"], [`Đổi tiêu khác (${S.doi < cf.doiMienPhi ? `miễn phí ${cf.doiMienPhi - S.doi} lần` : van(cf.giaDoi)})`, "doiTieu"]);
  cf.loai.forEach((L, i) => opts.push([`Hỏi ${L.ten} (${L.sao[0]}–${L.sao[L.sao.length - 1]} sao)`, "hoi", i]));
  opts.push(["Đổi Hộ Tiêu Lệnh", "doiDs"], ["Luật áp tiêu", "luat"], ["Ta chỉ ghé qua", null]);
  return say(`Long Môn Tiêu Cục nhận tiêu ${Y(cf.gio[0] + ":00–" + cf.gio[1] + ":00")}${cf.moMoiLuc ? " (đang mở cả ngày để thử)" : ""}. Hôm nay ngươi đã áp ${Y(S.luot + "/" + cf.luotNgay)} chuyến, giao thành công ${Y(S.xong)}. Hộ Tiêu Lệnh: ${Y(S.hoTieu)}.${S.loai != null && S.sao ? ` Tiêu đang chờ: ${Y(cf.loai[S.loai].ten + " " + saoChu(S.sao))}.` : ""}`, opts);
}
const luat = () => { const cf = C(); return say(`Nhận tiêu xong ta đưa ngươi tới đầu ${Y("Long Môn tiêu lộ")}. Xe tiêu đi theo ngươi; xa quá thì xe đứng lại. Dọc đường có ${R("sơn tặc phục kích")} — dẹp xong xe mới đi tiếp; sơn tặc đứng cạnh xe mà ngươi ở xa thì xe mất máu, xe vỡ chỉ được ${Math.round(cf.thuong.phanHong * 100)}% thưởng. Có ${R(cf.han / 60 + " phút")} để tới Tiêu sư ở cuối đường. Mỗi ngày đổi tiêu miễn phí ${cf.doiMienPhi} lần.`, [["Quay lại", "mo"], dong]); };
function hoi(h, i) {
  const S = tt(h), cf = C(), L = cf.loai[i | 0]; if (!L) return mo(h);
  if (S.dang) return mo(h);
  S.loai = i | 0; S.sao = bocSao(L);
  return mo(h);
}
function doiTieu(h) {
  const S = tt(h), cf = C(); if (S.loai == null || S.dang) return mo(h);
  if (S.doi >= cf.doiMienPhi) { if ((h.gold || 0) < cf.giaDoi) return say(`Đổi tiêu cần ${R(van(cf.giaDoi))}.`, [["Quay lại", "mo"], dong]); h.gold -= cf.giaDoi; }
  S.doi++; S.sao = bocSao(cf.loai[S.loai]);
  return { tin: [`Đổi được tiêu ${saoChu(S.sao)}.`], ...mo(h) };
}
function nhan(h) {
  const S = tt(h), cf = C();
  if (!DN) return { talk: ["Tiêu lộ chưa mở."] };
  if ((h.lvl | 0) < cf.capVao) return say(`Cần cấp ${R(cf.capVao)} trở lên mới áp tiêu được.`, [dong]);
  if (!dangMo(cf)) return say(`Tiêu cục chỉ nhận tiêu từ ${cf.gio[0]}:00 tới ${cf.gio[1]}:00.`, [dong]);
  if (S.dang) return mo(h);
  if (S.luot >= cf.luotNgay) return say(`Hôm nay ngươi đã áp đủ ${cf.luotNgay} chuyến.`, [dong]);
  const bc = M.banCho(h); if (bc) return say(`Ngươi đang ở trong ${bc}.`, [dong]);
  const L = cf.loai[S.loai]; if (!L || !S.sao) return mo(h);
  const r = duongTieu(L), t = Date.now();
  S.dang = { id: t, sao: S.sao, loai: S.loai, z: cf.bai, a: r.a, b: r.b, phuc: r.phuc, dai: r.dai, quai: L.quai, lv: L.lv, dauLinh: S.sao === 9 ? L.dauLinh || 0 : 0, luc: t, han: cf.han };
  S.luot++; delete S.sao; delete S.loai;
  return { tin: [`Nhận tiêu ${saoChu(S.dang.sao)} — đưa xe tới Tiêu sư cuối Long Môn tiêu lộ trong ${cf.han / 60} phút.`], di: { z: cf.bai, at: r.a } };
}
// thưởng theo sao × phần (1 = đủ)
function phatThuong(h, S, D, phan, tin) {
  const T = C().thuong, s = D.sao, knBase = Math.round(T.knSao * s * (s >= 7 ? 1.5 : 1) * phan), need = N.need(h.lvl || 1);
  const kn = Math.max(knBase, isFinite(need) ? Math.round(need * (+T.knPctSao || 0.01) * s * phan) : 0), tien = Math.round(T.tienSao * s * phan);
  h.exp = (h.exp || 0) + kn; const len = N.lenCap(h);
  if (tien > 0) h.gold = (h.gold || 0) + tien;
  let xu = 0;
  if (phan >= 1) {
    xu = s === 9 ? (T.xu9 | 0) : s === 8 ? (T.xu8 | 0) : s >= 7 ? (T.xu7 | 0) : 0;
    if (xu > 0) h.xu = (h.xu | 0) + xu;
  }
  tin.push(`Nhận ${soVn(kn)} kinh nghiệm${tien ? `, ${van(tien)}` : ""}${xu ? `, ${xu} Xu` : ""}${len ? ` — lên ${len} cấp` : ""}.`);
  if (phan >= 1) {
    const ht = (T.hoTieuSao | 0) * s; S.hoTieu += ht; tin.push(`Nhận ${ht} Hộ Tiêu Lệnh (đang có ${S.hoTieu}).`);
    const pdLm = s >= 8 ? 150 : s >= 5 ? 80 : 40;
    h.pd = h.pd || { bat: 1, diem: 0, tich: 0, ngay: 0, lan: 0 }; h.pd.bat = 1; h.pd.diem = (h.pd.diem | 0) + pdLm;
    h.danhVong = (h.danhVong | 0) + 50; h.ace = h.ace || {}; h.ace.danhVong = h.danhVong;
    tin.push(`Thưởng vận tiêu: +${pdLm} Phúc Duyên, +50 Danh Vọng.`);
    const rx = s === 9 ? T.rx9 | 0 : s >= 7 ? T.rxCao | 0 : 0; if (rx) tin.push(DO.choRuongXanh(h, rx));
    try { const km = require("./kinh-mach.js").congKinhMach(h, "lmtc", Math.max(0.5, s / 5)); if (km && km.msg) tin.push(km.msg); } catch {}
    if (s >= 7) {
      try {
        const V = require("./p5-vat.js");
        V.them(h, "ace:ms:4551", 2);
        const them = ["2 Tinh Hỏa Than"];
        if (s === 9) { V.them(h, "ace:ms:3507", 1); them.push("1 Huyền Hỏa Than"); }
        tin.push(`Thưởng tiêu ${s}★: ${them.join(", ")}.`);
      } catch {}
    }
  }
}
function giao(h, tk, b) {
  const S = tt(h), cf = C(), D = S.dang; if (!D) return { talk: ["Ngươi không có tiêu nào để giao."] };
  const p = TG().dangChoi(tk), t = Date.now();
  if (p && p.zone !== D.z) return { talk: ["Hãy đưa xe tiêu tới đây rồi nói chuyện với ta."] };
  if (p && Math.hypot(p.x - D.b[0], p.y - D.b[1]) > 600) return { talk: ["Ngươi còn ở xa quá, xe tiêu đâu?"] };
  if (!(b && b.gan)) return { talk: ["Xe tiêu chưa tới nơi. Đưa xe tới sát chỗ ta rồi hẵng nói chuyện."] };
  const toiThieu = (D.dai || 0) / 600; // đi nhanh nhất ~ 600 điểm ảnh / giây
  if ((t - D.luc) / 1000 < toiThieu) return { talk: ["Nhanh vậy sao? Xe tiêu đâu?"] };
  const tin = [], qua = (t - D.luc) / 1000 > D.han;
  tin.push(qua ? `Quá giờ áp tiêu ${saoChu(D.sao)} — chỉ lĩnh được một phần kinh nghiệm.` : `Giao tiêu ${saoChu(D.sao)} thành công!`);
  if (qua) phatThuong(h, S, D, C().thuong.phanQuaGio, tin); else { phatThuong(h, S, D, 1, tin); S.xong++; try { require("./hoat-dong-ngay.js").ghi(h, "lmtc"); } catch {} try { require("./p5.js").phat(h, "lm", { sao: D.sao }); } catch {} }
  if (!qua && D.sao >= 8) TG().thongBao(`${h.name} đã áp tiêu ${saoChu(D.sao)} tới nơi an toàn — Long Môn Tiêu Cục trọng thưởng!`);
  delete S.dang;
  return { tin, say: { text: `Tiêu tới nơi rồi. Vất vả cho các hạ!`, opts: [["Về Biện Kinh", "ve"], ["Ở lại", null]] } };
}
function hong(h) {
  const S = tt(h), D = S.dang; if (!D) return {};
  const tin = [`Xe tiêu ${saoChu(D.sao)} bị sơn tặc phá — nhặt lại tiêu kỳ, lĩnh một phần thưởng.`];
  phatThuong(h, S, D, C().thuong.phanHong, tin); delete S.dang;
  return { tin, lmHong: 1 };
}
function huy(h) { const S = tt(h); if (!S.dang) return mo(h); delete S.dang; return { tin: ["Đã hủy chuyến tiêu."], ...mo(h) }; }
function toiXe(h) {
  const S = tt(h), cf = C(), D = S.dang; if (!D) return mo(h);
  const t = Date.now(); if (t - (S.toiLuc || 0) < cf.choToiXe * 1000) return say(`Chờ thêm ${Math.ceil((cf.choToiXe * 1000 - (t - S.toiLuc)) / 1000)} giây nữa.`, [dong]);
  if ((h.gold || 0) < cf.giaToiXe) return say(`Cần ${R(van(cf.giaToiXe))}.`, [dong]);
  h.gold -= cf.giaToiXe; S.toiLuc = t;
  return { tin: [`Tới chỗ xe tiêu (${van(cf.giaToiXe)}).`], di: { z: D.z, at: D.xe || D.a } };
}
function doiDs(h) { const S = tt(h); return say(`Hộ Tiêu Lệnh: ${Y(S.hoTieu)}. Đổi gì?`, [...C().doi.map((d, i) => [`${d.ten} — ${d.diem} lệnh`, "doi", i]), ["Quay lại", "mo"], dong]); }
function doi(h, i) {
  const S = tt(h), d = C().doi[i | 0]; if (!d) return doiDs(h);
  if (S.hoTieu < d.diem) return say(`Cần ${R(d.diem)} Hộ Tiêu Lệnh.`, [["Quay lại", "doiDs"], dong]);
  if (d.mon) {
    if (d.mon.startsWith("p5:")) require("./p5-vat.js").them(h, d.mon, d.n || 1);
    else { const x = N.BY.get(d.mon); if (!x) loi("Vật phẩm không rõ"); N.themChong(h, x, d.n || 1); }
  }
  S.hoTieu -= d.diem;
  const tin = [`Đổi ${d.diem} Hộ Tiêu Lệnh lấy ${d.ten}.`];
  if (d.kn) { h.exp = (h.exp || 0) + d.kn; N.lenCap(h); }
  if (d.xu) h.xu = (h.xu | 0) + d.xu;
  if (d.cn || d.hmd) {
    try { const km = require("./kinh-mach.js").addKinhMach(h, d.cn | 0, d.hmd | 0); if (km && km.msg) tin.push(km.msg); } catch {}
  }
  if (d.rx) tin.push(DO.choRuongXanh(h, d.rx));
  return { tin, ...doiDs(h) };
}

const K = {
  ten: "lmtc", tde: "Long Môn Tiêu Cục", dang: () => null,
  lam(h, b, tk) {
    switch (b.viec) {
      case "mo": return mo(h);
      case "luat": return luat();
      case "hoi": return hoi(h, b.n);
      case "doiTieu": return doiTieu(h);
      case "nhan": return nhan(h);
      case "giao": return giao(h, tk.ten, b);
      case "hong": return hong(h);
      case "huy": return huy(h);
      case "toiXe": return toiXe(h);
      case "xe": { const S = tt(h); if (S.dang && Array.isArray(b.at)) S.dang.xe = [Math.round(+b.at[0] || 0), Math.round(+b.at[1] || 0)]; return {}; }
      case "ve": return { di: C().ve };
      case "doiDs": return doiDs(h);
      case "doi": return doi(h, b.n);
      case "xem": return {};
      default: loi("Việc không rõ");
    }
  },
};
M.dangKy(K);
module.exports = { K, tt, tomTat, dangMo, duongTieu, get CF() { return C(); } };
