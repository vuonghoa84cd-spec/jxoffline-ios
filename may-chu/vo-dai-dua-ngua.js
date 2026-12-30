// Lấp 3 vỏ rỗng (đề xuất 10 — bài phân tích 17/12, anh Khoai 19:05 "làm tất cả đi"): Lôi Đài, Tỉ thí, Đua ngựa.
// Bản gốc Võ Lâm Idle đã gỡ cả 3 (may-chu/loi-dai.js, ti-thi.js, dua-ngua.js chỉ còn vỏ cho các tệp khác gọi — GIỮ NGUYÊN các vỏ đó).
// Làm lại GỌN trên bộ máy phòng của viem-de.js (MAY), không đụng sân / API cũ:
//   - Lôi Đài Công Bình Tử ("ldx"): võ đài 1 người, 10 trận liên tiếp, mỗi trận 1 cao thủ (tên + môn phái), trận sau mạnh hơn. Thua (tử trận) là dừng,
//     thắng trận nào nhận thưởng trận đó, thắng đủ 10 trận thưởng lớn + báo cả máy chủ. Ghi thành tích cao nhất.
//   - Tỉ thí ("tth"): chọn 1 nhân vật thật trên bảng xếp hạng gần cấp mình, đấu với "bóng" của người đó (cấp, môn phái, tên như thật — máy chủ điều
//     khiển; game chưa có PvP thời gian thực giữa 2 trình duyệt). Thắng được thưởng nhỏ, ghi số trận thắng.
//   - Đua ngựa — Truy Phong Đại Loạn Đấu ("dnx"): đường đua thật (bản đồ 863, assets/data/dua-ngua.json — vạch xuất phát, 5 mốc, đích). Cưỡi ngựa chạy
//     qua 5 mốc theo thứ tự rồi về đích; máy chủ dò vị trí (the-gioi.js dangChoi) mỗi giây. Đua cùng 7 kỵ sĩ máy (thời gian theo tốc độ ngẫu nhiên);
//     xếp hạng theo thời gian về đích, hạng 1–3 thưởng thêm. Đạo cụ trên đường đua (hộp đạo cụ JX9 racegame) chưa làm.
// Số thưởng / số trận là của em đặt — cau-hinh.json voDai / tiThiBong / duaNguaX.
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const DL = require("./du-lieu.js");
const TG = () => require("./the-gioi.js");
const MT = require("./mau-tin.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, dong, R, Y, soVn } = M;
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const docJ = (f) => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", f), "utf8")); } catch { return null; } };
const PHAI = ["Thiếu Lâm", "Thiên Vương", "Đường Môn", "Ngũ Độc", "Nga My", "Thúy Yên", "Cái Bang", "Thiên Nhẫn", "Võ Đang", "Côn Lôn", "Hoa Sơn", "Vũ Hồn", "Tiêu Dao", "Dương Môn"];
const TEN_BOT = (() => { const d = docJ("assets/data/ten-bot.json") || {}; const L = [...(d.chung || []), ...(d.nam || []), ...(d.nu || [])].filter((t) => /^[0-9A-Za-z\u00c0-\u024f\u1e00-\u1eff ]{2,16}$/.test(t)); return L.length ? L : ["Vô Danh", "Lãng Khách", "Kiếm Sĩ"]; })();
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const VE = { z: 1010, at: [4748, 3350] };
// hình cao thủ (quái người của game)
const HINH = [1070, 1071, 1119, 1120, 641, 635, 1073, 634, 640];

// trạng thái chung: h.ace.p5.vd2 = { ngay, ldx: {luot, dang, cao}, tth: {luot, dang, thang}, dnx: {luot, dang, tot, hang1} }
function tt(h, ma) {
  const P = P5.p5(h), S = (P.vd2 = P.vd2 && typeof P.vd2 === "object" ? P.vd2 : {}), ngay = N.ngayVN(Date.now());
  if (S.ngay !== ngay) { S.ngay = ngay; for (const k of ["ldx", "tth", "dnx"]) if (S[k]) S[k].luot = 0; }
  const X = (S[ma] = S[ma] && typeof S[ma] === "object" ? S[ma] : {}); X.luot |= 0; return X;
}
const dangCua = (h, ma) => { const S = h.ace && h.ace.p5 && h.ace.p5.vd2; return (S && S[ma] && S[ma].dang) || null; };

// khung chung cho 1 kịch bản 1 người
function khung(ma, D) {
  const K = {
    ten: ma, tde: D.tde, kind: D.kind, get bai() { return D.bai; },
    dang: (h) => dangCua(h, ma),
    tomTat(h) { const S = tt(h, ma); return { luot: S.luot, toiDa: D.C().luotNgay }; },
    sinh: (P) => D.sinh(P), chet() {}, het: (P) => D.het(P), tt: (P) => D.tt(P), ...(D.tick ? { tick: (P, t) => D.tick(P, t) } : {}), ...(D.hetGio ? { hetGio: (P) => D.hetGio(P) } : {}),
    nhan(h, r, kq) { if (D.nhan) D.nhan(h, r, kq); if (r.xong || r.thua) { const S = tt(h, ma); if (S.dang) S.dang.ket = r.xong ? { xong: 1 } : { thua: 1 }; } try { require("./hoat-dong-ngay.js").ghi(h); } catch {} },
    roi(h) { const S = tt(h, ma), X = M.dangChung(S.dang); if (X && X.P) M.roiPhong(X.P, X.tk); delete S.dang; },
    lam(h, b, tk) {
      switch (b.viec) {
        case "mo": return { ten: D.npc, ...D.mo(h, tk) };
        case "veBt": { const X = M.dangChung(tt(h, ma).dang); return X && X.P && !X.ket ? { di: { z: D.bai, at: D.vao } } : { ten: D.npc, ...D.mo(h, tk) }; }
        case "ra": return ra(h, false);
        case "chet": return ra(h, true);
        case "xem": return {};
        default: { const r = D.viec(h, b, tk); return r && r.say ? { ten: D.npc, ...r } : r; }
      }
    },
  };
  function ra(h, chet) {
    const S = tt(h, ma), X = M.dangChung(S.dang);
    if (!X) return { di: chet ? { ...VE, hoiSinh: 1 } : VE };
    if (chet && X.P && !X.ket && D.thuaChet) D.thuaChet(X.P, X.tk);
    K.roi(h);
    return { tin: [chet ? `Bị đánh bại — rời ${D.tde}.` : `Rời ${D.tde}.`], di: chet ? { ...VE, hoiSinh: 1 } : VE };
  }
  // vào phòng 1 người
  K.vao1 = (h, tk, them) => {
    const S = tt(h, ma), cf = D.C();
    if (M.banCho(h)) loi(`Đang ở trong ${M.banCho(h)}`);
    if ((h.lvl | 0) < cf.capVao) loi(`Cần đạt cấp ${cf.capVao}`);
    if (S.luot >= cf.luotNgay) loi(`Hôm nay đã hết ${cf.luotNgay} lượt`);
    const t = Date.now(), bd = t + cf.chuanBi * 1000;
    const P = M.taoPhong(K, { bai: D.bai, ds: [{ a: tk.ten, ten: h.name, hA: h }], bd, sinh: bd, han: cf.han, ai: 1, pha: "de", hs: 1, lv: Math.min(200, Math.max(cf.lvToiThieu || 1, h.lvl | 0)), ...them });
    S.luot++; S.dang = { phong: P.id, tk: tk.ten, luc: t };
    M.sinhPha(P);
    return P;
  };
  M.dangKy(K);
  return K;
}

// ================= Lôi Đài Công Bình Tử =================
const CLD = () => tron({ capVao: 60, luotNgay: 3, han: 900, chuanBi: 8, nghi: 5, tran: 10, lvToiThieu: 60, mau: 10, mauTran: 3, st: 1.3, stTran: 0.07,
  thuong: { kn: 1500000, tien: 50000, xuDu: 10, rxDu: 2 } }, N.CFG.voDai || {});
const VDAI = { tam: [2310, 1095], vao: [2310, 1150] }; // sàn đấu c209 (như Anh Hùng Tháp)
const LD = khung("ldx", {
  tde: "Lôi Đài Công Bình Tử", kind: "võ đài", bai: 2096, vao: VDAI.vao, npc: "Công Bình Tử", C: CLD,
  sinh(P) {
    const cf = CLD(), k = P.ai, fac = Math.floor(Math.random() * 10), s = M.chiSoLv(P.lv, cf.mau + cf.mauTran * (k - 1), cf.st + cf.stTran * (k - 1));
    P.dt = `${rnd(TEN_BOT)} (${PHAI[fac]})`;
    M.themQ(P, 0, { tpl: rnd(HINH), lv: P.lv, he: Math.floor(fac / 2), ten: `Trận ${k} — ${P.dt}`, loai: "boss", boss: 1, x: VDAI.tam[0], y: VDAI.tam[1] - 20, ...s });
  },
  het(P) {
    const cf = CLD(), k = P.ai, t = Date.now(), cuoi = k >= cf.tran;
    for (const tk of P.trong) M.choThuong(tk, { kb: "ldx", tran: k, kn: cf.thuong.kn * k, knCap: 1, tien: cf.thuong.tien * k, tin: [`Thắng trận ${k}/${cf.tran} trước ${P.dt}!`] });
    if (!cuoi) { P.ai = k + 1; P.sinh = t + cf.nghi * 1000; M.sinhPha(P); return; }
    const giay = Math.floor((t - P.bd) / 1000); P.ket = { xong: 1, giay }; P.doi = true;
    for (const tk of P.trong) M.choThuong(tk, { kb: "ldx", xong: 1, tran: k, rx: cf.thuong.rxDu | 0, rxTen: "Thưởng thắng 10 trận Lôi Đài", xu: cf.thuong.xuDu | 0, xuCong: 1, xsk: [["ld", { xong: 1 }]], tin: [`Thắng liền ${cf.tran} trận Lôi Đài! Nhận ${cf.thuong.xuDu} Xu.`] });
    try { TG().thongBao(`${MT.ten(P.truong.ten)} đã thắng liền ${cf.tran} trận ở Lôi Đài Công Bình Tử.`); } catch {}
  },
  thuaChet(P, tk) { if (!P.ket) { P.ket = { thua: 1 }; P.doi = true; } },
  tt(P) { return { tde: "Lôi Đài", tong: CLD().tran, nhan: `Trận ${P.ai}/${CLD().tran}${P.dt ? ` — ${P.dt}` : ""}`, xongTin: "Thắng cả Lôi Đài!", thuaTin: "Hết giờ — Lôi Đài kết thúc" }; },
  nhan(h, r, kq) {
    if (r.tien > 0) h.gold = (+h.gold || 0) + r.tien;
    if (r.tran > 0) { const S = tt(h, "ldx"); S.cao = Math.max(S.cao | 0, r.tran); }
  },
  mo(h) {
    const S = tt(h, "ldx"), cf = CLD(), X = M.dangChung(S.dang), o = [];
    if (X && !X.ket) o.push(["Trở lại võ đài", "veBt"]); else o.push(["Lên võ đài", "vao"]);
    o.push(["Ta chỉ ghé qua", null]);
    return say(`Công Bình Tử: Lên võ đài đấu liền ${R(cf.tran + " trận")} với cao thủ các phái, trận sau mạnh hơn trận trước. Bị đánh bại là dừng, thắng trận nào nhận thưởng trận đó. Cấp ${R(cf.capVao)} trở lên, mỗi ngày ${Y(cf.luotNgay)} lượt (hôm nay ${S.luot}). Thành tích cao nhất: ${Y((S.cao | 0) + " trận")}.`, o);
  },
  viec(h, b, tk) {
    if (b.viec === "vao") { LD.vao1(h, tk, {}); return { tin: ["Lên võ đài — trận 1 bắt đầu sau vài giây."], di: { z: 2096, at: VDAI.vao } }; }
    loi("Việc không rõ");
  },
});

// ================= Tỉ thí (bóng nhân vật thật) =================
const CTT = () => tron({ capVao: 30, luotNgay: 5, han: 300, chuanBi: 6, mau: 14, st: 1.4, lech: 15, thuong: { kn: 2000000, tien: 80000 } }, N.CFG.tiThiBong || {});
const TT = khung("tth", {
  tde: "Tỉ thí", kind: "tỉ thí", bai: 2097, vao: VDAI.vao, npc: "Võ Lâm Tỉ Thí Quan", C: CTT,
  sinh(P) {
    const cf = CTT(), d = P.doi2, s = M.chiSoLv(d.lvl, cf.mau, cf.st);
    M.themQ(P, 0, { tpl: rnd(HINH), lv: d.lvl, he: ([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 2, 3, 4, 0][d.fac | 0] ?? 0), ten: `Bóng ${d.n} (${PHAI[d.fac] || "Vô phái"})`, loai: "boss", boss: 1, x: VDAI.tam[0], y: VDAI.tam[1] - 20, ...s });
  },
  het(P) {
    const cf = CTT(); P.ket = { xong: 1 }; P.doi = true;
    for (const tk of P.trong) M.choThuong(tk, { kb: "tth", xong: 1, kn: cf.thuong.kn, knCap: 1, tien: cf.thuong.tien, xsk: [["tt2", { thang: 1 }]], tin: [`Tỉ thí thắng bóng của ${P.doi2.n}!`] });
  },
  thuaChet(P) { if (!P.ket) { P.ket = { thua: 1 }; P.doi = true; } },
  tt(P) { return { tde: "Tỉ thí", tong: 1, nhan: `Đấu với bóng ${P.doi2.n} (cấp ${P.doi2.lvl})`, xongTin: "Tỉ thí thắng!", thuaTin: "Hết giờ — hòa" }; },
  nhan(h, r) { if (r.tien > 0) h.gold = (+h.gold || 0) + r.tien; if (r.xong) { const S = tt(h, "tth"); S.thang = (S.thang | 0) + 1; } },
  mo(h) {
    const S = tt(h, "tth"), cf = CTT(), X = M.dangChung(S.dang);
    if (X && !X.ket) return say("Đang tỉ thí dở.", [["Trở lại sân", "veBt"], dong]);
    const L = dsDoi(h).slice(0, 8);
    const o = L.map((x, i) => [`${x.n} — cấp ${x.lvl}, ${PHAI[x.fac] || "chưa vào phái"}`, "chon", i]);
    o.push(["Ta chỉ ghé qua", null]);
    return say(`Võ Lâm Tỉ Thí Quan: Muốn tỉ thí với ai? Ta dựng ${R("bóng")} của người đó (cùng cấp, cùng phái) để ngươi đấu. Hôm nay ${Y(S.luot + "/" + cf.luotNgay)} lượt, đã thắng ${Y(S.thang | 0)} trận.${L.length ? "" : "<enter>Chưa có ai gần cấp ngươi trên bảng xếp hạng."}`, o);
  },
  viec(h, b, tk) {
    if (b.viec === "chon") {
      const d = dsDoi(h)[b.n | 0]; if (!d) loi("Không tìm thấy người này");
      TT.vao1(h, tk, { doi2: { n: d.n, lvl: Math.max(1, Math.min(200, d.lvl | 0)), fac: d.fac == null ? -1 : d.fac | 0 } });
      return { tin: [`Tỉ thí với bóng của ${d.n} — bắt đầu sau vài giây.`], di: { z: 2097, at: VDAI.vao } };
    }
    loi("Việc không rõ");
  },
});
function dsDoi(h) {
  let L = []; try { L = require("./xep-hang.js").ds(); } catch {}
  const cf = CTT(), lv = h.lvl | 0;
  return L.filter((x) => x.n !== h.name && Math.abs((x.lvl | 0) - lv) <= cf.lech).sort((a, b) => Math.abs(a.lvl - lv) - Math.abs(b.lvl - lv));
}

// ================= Đua ngựa — Truy Phong Đại Loạn Đấu =================
const DN = docJ("assets/data/dua-ngua.json") || {};
const CDN = () => tron({ capVao: 20, luotNgay: 3, han: 420, chuanBi: 10, gan: 280, bot: 7, botToc: [190, 300],
  thuong: { kn: 2000000, tien: 100000, hang: [[3, 3000000], [2, 2000000], [1, 1000000]] } }, N.CFG.duaNguaX || {});
const DIEM = [...(DN.moc || []), ...(DN.dich ? [DN.dich] : [])];
const kc = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) * 2);
const DUA = khung("dnx", {
  tde: "Truy Phong Đại Loạn Đấu", kind: "trường đua", bai: 8632, vao: DN.diemXP || [3708, 9534], npc: "Truy Phong Sứ Giả", C: CDN,
  sinh(P) { // không có quái: đếm mốc bằng vị trí (tick)
    if (!P.bot) { const cf = CDN(), dai = +DN.doDaiWeb || 18000; P.bot = Array.from({ length: cf.bot }, () => ({ ten: rnd(TEN_BOT), giay: Math.round(dai / (cf.botToc[0] + Math.random() * (cf.botToc[1] - cf.botToc[0]))) })); P.moc = {}; P.ve = {}; P.tickLuc = 0; }
  },
  het() {},
  tick(P, t) {
    if (t - (P.tickLuc || 0) < 800 || t < P.bd) return; P.tickLuc = t;
    const cf = CDN();
    for (const tk of P.trong) {
      if (P.ve[tk]) continue;
      const p = TG().dangChoi(tk); if (!p || (p.zone | 0) !== P.bai) continue;
      const i = P.moc[tk] | 0, d = DIEM[i]; if (!d) continue;
      if (kc(p.x, p.y, d[0], d[1]) > cf.gan) continue;
      P.moc[tk] = i + 1; P.doi = true;
      if (i + 1 < DIEM.length) { M.choThuong(tk, { kb: "dnx", tin: [`Qua mốc ${i + 1}/${DIEM.length - 1}!`] }); continue; }
      const giay = Math.round((t - P.bd) / 100) / 10; P.ve[tk] = giay;
      const hang = 1 + P.bot.filter((b) => b.giay < giay).length + Object.entries(P.ve).filter(([a, g]) => a !== tk && g < giay).length;
      const th = cf.thuong, H = (th.hang || []).find(([h]) => h === 4 - hang) || null; // [xu, kn] theo hạng 1..3
      const bang = [...P.bot.map((b) => [b.ten, b.giay]), ...Object.entries(P.ve).map(([a, g]) => [M.tenTv(P, a) || a, g])].sort((a, b) => a[1] - b[1]).slice(0, 5).map(([n, g], k) => `${k + 1}. ${n} ${g}s`).join(" · ");
      M.choThuong(tk, { kb: "dnx", xong: 1, giay, hang, kn: th.kn + (H ? H[1] : 0), knCap: 1, tien: th.tien, xu: H ? H[0] : 0, xuCong: 1, xsk: [["dn", { xong: 1, hang }]],
        tin: [`Về đích sau ${giay} giây — hạng ${hang}/${P.bot.length + P.tv.length}!${H ? ` Thưởng hạng ${hang}: ${H[0]} Xu.` : ""}`, `Bảng: ${bang}`] });
      if (hang === 1) try { TG().thongBao(`${MT.ten(M.tenTv(P, tk) || tk)} về nhất Truy Phong Đại Loạn Đấu (${giay} giây).`); } catch {}
    }
    if (P.trong.size && [...P.trong].every((a) => P.ve[a] != null)) { P.ket = { xong: 1 }; P.doi = true; }
  },
  tt(P) { const tk = [...P.trong][0], i = (P.moc && P.moc[tk]) | 0; return { tde: "Đua ngựa", khongQuai: 1, tong: DIEM.length, nhan: i >= DIEM.length ? "Đã về đích" : i === DIEM.length - 1 ? "Phóng về đích!" : `Tới mốc ${i + 1}/${DIEM.length - 1}`, xongTin: "Đã về đích!", thuaTin: "Hết giờ — chưa về đích" }; },
  nhan(h, r) {
    if (r.tien > 0) h.gold = (+h.gold || 0) + r.tien;
    if (r.xong) { const S = tt(h, "dnx"); if (!(S.tot > 0) || r.giay < S.tot) S.tot = r.giay; if (r.hang === 1) S.hang1 = (S.hang1 | 0) + 1; }
  },
  mo(h) {
    const S = tt(h, "dnx"), cf = CDN(), X = M.dangChung(S.dang), o = [];
    if (X && !X.ket) o.push(["Trở lại đường đua", "veBt"]); else o.push(["Báo danh đua", "vao"]);
    o.push(["Ta chỉ ghé qua", null]);
    return say(`Truy Phong Sứ Giả: Truy Phong Đại Loạn Đấu! Cưỡi ngựa từ vạch xuất phát qua ${R((DIEM.length - 1) + " mốc")} theo thứ tự rồi về ${R("đích")}, đua cùng ${cf.bot} kỵ sĩ khác. Hạng 1–3 có thêm Xu. Cấp ${R(cf.capVao)} trở lên, mỗi ngày ${Y(cf.luotNgay)} lượt (hôm nay ${S.luot}). Kỷ lục: ${Y(S.tot ? S.tot + " giây" : "chưa có")}, về nhất ${Y(S.hang1 | 0)} lần.`, o);
  },
  viec(h, b, tk) {
    if (b.viec === "vao") { DUA.vao1(h, tk, {}); return { tin: [`Vào vạch xuất phát — còn ${CDN().chuanBi} giây! Lên ngựa đi.`, `Mốc 1 ở hướng Bắc của vạch xuất phát.`], di: { z: 8632, at: DN.diemXP || [3708, 9534] } }; }
    loi("Việc không rõ");
  },
});

// Kiếm Hiệp Bảo Điển
try {
  const L = require("./hoat-dong-ngay.js").HD, homNay = (h) => { const S = h.ace && h.ace.p5 && h.ace.p5.vd2; return S && S.ngay === N.ngayVN(Date.now()) ? S : null; };
  for (const [ma, ten] of [["ldx", "Lôi Đài Công Bình Tử"], ["tth", "Tỉ thí"], ["dnx", "Đua ngựa"]]) if (!L.some((y) => y[0] === ma)) L.push([ma, ten, (h) => { const S = homNay(h); return S && S[ma] ? S[ma].luot | 0 : 0; }, [[1, 5, 1]], null]);
} catch (e) { console.error("[vo-dai-dua-ngua] không gắn được vào Kiếm Hiệp Bảo Điển:", e.message); }

module.exports = { LD, TT, DUA, DIEM, tt };
