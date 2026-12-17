// Phó bản 1 người / tổ đội theo JX 9.0 (đề xuất 9 — bài phân tích 17/12, anh Khoai 19:05 "làm tất cả đi"). Luật đọc từ server Lua JX9
// (jxser_v9/server1/script/missions):
//   - Thiên Trì Mật Cảnh (tianchimijing): vào 1 người hoặc cả đội (đội trưởng báo danh), 4 tầng — tầng 1 Sĩ Tốt / Ngũ Trưởng / Sĩ Trưởng + A Lý Hỹ,
//     tầng 2 là tầng nghỉ (Chủ dược điếm, Thợ rèn), tầng 3 gặp 1 trong 3 tướng Mãnh An / Mưu Khắc / Bồ Lí Diễn, tầng 4 Hoàng Nhan Quảng Dương.
//   - Kiếm Gia Mê Cung (maze): cấp 120+, tổ đội, 30 phút, mê cung nhiều phòng — mỗi phòng 1 nhiệm vụ ngẫu nhiên; chết + rớt mạng quá 3 lần
//     thì bị đưa ra (MAX_DEATHCOUNT = 3); cuối mê cung có BOSS Lãnh Băng của Kiếm Gia (Tuyết Linh Châu Hồn).
//   - Nguyệt Ca Đảo (yuegedao): Nguyệt Ca Võ Vệ, Nguyệt Ca Kiếm Thị, Kiếm Si / Kiếm Cuồng trên đảo, rồi Nguyệt Ca Mật Cốc gặp Nguyệt Ca Đảo Chủ.
//     Vào bằng Nguyệt Ca Lệnh.
//   - Ác Lang Cốc (elanggu): Ác Lang Bang có Hộ Thể Thần Công, đao kiếm thường không làm gì được — phải có Càn Khôn Phích Lịch Đơn mới hạ được
//     Ác Lang Tả Sứ. Vào bằng Ác Lang Lệnh.
// KHÁC GỐC (Node chưa có bản đồ + hình NPC JX9 của các phó bản này): dựng trên hang động thật của Hành Hiệp (bản đồ hh*, đường đi trong
// assets/data/bao-loan.json web.duong), quái mượn hình quái Node gần giống, tên theo JX9. Mỗi ngày 1 lượt miễn phí mỗi phó bản, thêm lượt bằng lệnh bài
// (Nguyệt Ca Lệnh / Ác Lang Lệnh — 2 phó bản kia JX9 không có vé thêm). Càn Khôn Phích Lịch Đơn: hạ hết bang chúng thì tự có (không cần mang theo).
// Số thưởng là của em đặt — cau-hinh.json phoBanJx9.
// Chạy trên bộ máy phòng của viem-de.js (MAY) như Ngũ Hành Trận.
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

// đường đi trong hang (px bản đồ web) theo bản đồ hh*
const HANG = (() => { try { const B = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/bao-loan.json"), "utf8")); const o = {}; for (const m of B.maps || []) if (m.web) o[m.web.map] = { vao: m.web.vao, duong: (m.web.duong || []).map((p) => [p[0], p[1]]) }; return o; } catch { return {}; } })();

// quái: [tpl Node, tên JX9, số con, loại de | tinh | boss]
const PB = {
  ttmc: { tde: "Thiên Trì Mật Cảnh", kind: "thiên trì", bai: 9351, map: "hh132", npc: "Ân Thế Cao Nhân", capVao: 90, lv: 120, han: 2400, doi: [1, 6], lenh: null,
    tang: [
      { ten: "Tầng 1", dot: [[[637, "Sĩ Tốt", 14, "de"], [640, "Ngũ Trưởng", 4, "tinh"]], [[641, "A Lý Hỹ", 1, "boss"], [640, "Sĩ Trưởng", 2, "tinh"]]] },
      { ten: "Tầng 2", nghi: "Tầng 2 là tầng nghỉ: Chủ dược điếm và Thợ rèn ở đây, các vị hồi phục rồi xuống tầng 3." },
      { ten: "Tầng 3", dot: [[[637, "Kim binh hộ vệ", 10, "de"]], [["ngau", [[641, "Mãnh An"], [635, "Mưu Khắc"], [1073, "Bồ Lí Diễn"]], 1, "boss"]]] },
      { ten: "Tầng 4", dot: [[[1119, "Hoàng Nhan Quảng Dương", 1, "boss"], [640, "Thân binh", 4, "tinh"]]] },
    ] },
  kgmc: { tde: "Kiếm Gia Mê Cung", kind: "kiếm gia mê cung", bai: 9481, map: "hh198", npc: "Kiếm Gia Sứ Giả", capVao: 120, lv: 140, han: 1800, doi: [1, 6], chetToiDa: 3, lenh: null,
    phong: 6, // số phòng (mỗi phòng 1 việc ngẫu nhiên), cuối là Lãnh Băng
    viec: [
      { ten: "Dọn sạch quái canh phòng", dot: [[[982, "Kiếm Gia môn đồ", 14, "de"]]] },
      { ten: "Hạ thủ lĩnh phòng", dot: [[[545, "Kiếm Gia hộ pháp", 1, "boss"], [982, "Kiếm Gia môn đồ", 4, "de"]]] },
      { ten: "Đẩy lui 2 đợt tấn công", dot: [[[982, "Kiếm Gia môn đồ", 8, "de"]], [[982, "Kiếm Gia môn đồ", 8, "de"], [545, "Kiếm Gia tinh anh", 2, "tinh"]]] },
      { ten: "Phá trận kiếm", dot: [[[545, "Kiếm trận tinh anh", 6, "tinh"]]] },
    ],
    cuoi: { ten: "Phòng cuối — Lãnh Băng", dot: [[[1120, "Lãnh Băng (Kiếm Gia)", 1, "boss"], [545, "Kiếm Gia tinh anh", 3, "tinh"]]] } },
  ncd: { tde: "Nguyệt Ca Đảo", kind: "nguyệt ca đảo", bai: 9681, map: "hh249", npc: "Thuyền Phu Nguyệt Ca Đảo", capVao: 120, lv: 150, han: 2100, doi: [1, 6], lenh: "ace:ms:2908",
    tang: [
      { ten: "Bờ đảo", dot: [[[711, "Nguyệt Ca Võ Vệ", 6, "de"], [712, "Nguyệt Ca Võ Vệ", 6, "de"], [713, "Nguyệt Ca Võ Vệ", 4, "de"]]] },
      { ten: "Rừng kiếm", dot: [[[982, "Nguyệt Ca Kiếm Thị", 10, "de"]], [[545, "Kiếm Si", 1, "boss"], [545, "Kiếm Cuồng", 1, "boss"]]] },
      { ten: "Nguyệt Ca Mật Cốc", dot: [[[1071, "Nguyệt Ca Đảo Chủ", 1, "boss"], [982, "Nguyệt Ca Kiếm Thị", 4, "tinh"]]] },
    ] },
  alc: { tde: "Ác Lang Cốc", kind: "ác lang cốc", bai: 9951, map: "hh71", npc: "Dẫn Giả Ác Lang Cốc", capVao: 90, lv: 110, han: 1200, doi: [1, 6], lenh: "ace:ms:3548",
    tang: [
      { ten: "Ác Lang Bang", dot: [[[985, "Ác Lang bang chúng", 12, "de"], [1296, "Bạch Lang", 4, "de"]]], sau: "Lục được Càn Khôn Phích Lịch Đơn từ bang chúng — Hộ Thể Thần Công của Ác Lang Tả Sứ có thể phá rồi!" },
      { ten: "Ác Lang Tả Sứ", dot: [[[1317, "Ác Lang Tả Sứ", 1, "boss"], [985, "Ác Lang bang chúng", 4, "de"]]] },
    ] },
};
const GOC = {
  luotNgay: 1, chuanBi: 10, nghi: 6, doiThem: 0.35,
  quai: { de: { mau: 1.2, st: 1 }, tinh: { mau: 4, st: 1.3 }, boss: { mau: 45, st: 1.8 } },
  thuong: { knTang: 2000000, knXong: 8000000, rx: 1, xu: 3, tien: 200000, mon: [["ace:ms:4832", 5], ["ace:ms:4551", 1]] },
  ve: { z: 1010, at: [55300, 106900] },
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(GOC, N.CFG.phoBanJx9 || {});
const hsDoi = (n) => Math.max(1, 1 + (+C().doiThem || 0) * (n - 1));

// h.ace.p5.pb = { ngay, <ma>: { luot, dang, xong } }
function tt(h, ma) {
  const P = P5.p5(h), S = (P.pb = P.pb && typeof P.pb === "object" ? P.pb : {}), ngay = N.ngayVN(Date.now());
  if (S.ngay !== ngay) { S.ngay = ngay; for (const k of Object.keys(PB)) if (S[k]) S[k].luot = 0; }
  const X = (S[ma] = S[ma] && typeof S[ma] === "object" ? S[ma] : {}); X.luot |= 0; X.xong |= 0;
  return X;
}
const dangCua = (h, ma) => { const S = h.ace && h.ace.p5 && h.ace.p5.pb; return (S && S[ma] && S[ma].dang) || null; };

// điểm dọc đường đi hang: tầng k / tong -> đoạn đường
function doan(D, k, tong) {
  const L = (HANG[D.map] || {}).duong || []; if (!L.length) return { tam: (HANG[D.map] || {}).vao || [0, 0], cho: [] };
  const a = Math.floor(((k - 1) / tong) * L.length * 0.9) + Math.floor(L.length * 0.08), b = Math.min(L.length, a + Math.max(4, Math.floor(L.length / tong)));
  const cho = L.slice(Math.min(a, L.length - 1), b); return { tam: cho[Math.floor(cho.length / 2)] || L[0], cho: cho.length ? cho : [L[0]] };
}
const vaoCua = (D) => (HANG[D.map] || {}).vao || [0, 0];

function taoK(ma) {
  const D = PB[ma];
  const dsTang = (P) => P.tangs; // tầng đã bốc lúc vào (Mê Cung: phòng ngẫu nhiên)
  const K = {
    ten: ma, tde: D.tde, kind: D.kind, get bai() { return D.bai; },
    dang: (h) => dangCua(h, ma),
    tomTat(h) { const S = tt(h, ma); return { luot: S.luot, toiDa: C().luotNgay }; },
    sinh(P) {
      const T = dsTang(P)[P.ai - 1], cf = C();
      const dot = T.dot[P.song], G = doan(D, P.ai, P.tangs.length); let i = 0;
      for (const [tpl0, ten0, n, loai] of dot) {
        let tpl = tpl0, ten = ten0;
        if (tpl0 === "ngau") { const x = ten0[Math.floor(Math.random() * ten0.length)]; [tpl, ten] = x; }
        const Q = cf.quai[loai] || cf.quai.de, s = M.chiSoLv(P.lv, (+Q.mau || 1) * P.hs, +Q.st || 1);
        for (let j = 0; j < n; j++, i++) {
          const c = loai === "boss" && j === 0 ? G.tam : G.cho[i % G.cho.length], l = () => (Math.random() - 0.5) * 70;
          M.themQ(P, i, { tpl, lv: P.lv, he: -1, ten, loai: loai === "boss" ? "boss" : "de", boss: loai === "boss", x: c[0] + (loai === "boss" ? 0 : l()), y: c[1] + (loai === "boss" ? 0 : l() / 2), ...s });
        }
      }
    },
    chet() {},
    het(P) {
      const cf = C(), t = Date.now(), T = dsTang(P)[P.ai - 1];
      if (!T.nghi && P.song + 1 < T.dot.length) { P.song++; P.sinh = t + cf.nghi * 1000; M.sinhPha(P); return; }
      const k = P.ai, tong = P.tangs.length, cuoi = k >= tong;
      const tin = [`Qua ${T.ten}${T.viec ? ` (${T.viec})` : ""} — ${k}/${tong}.`]; if (T.sau) tin.push(T.sau);
      const nxt = !cuoi && P.tangs[k];
      if (nxt && nxt.nghi) tin.push(nxt.nghi);
      for (const tk of P.trong) M.choThuong(tk, { kb: ma, kn: T.nghi ? 0 : cf.thuong.knTang * k, knCap: 1, knPct: T.nghi ? 0 : 0.01 * k, tin });
      if (!cuoi) { const nghi = !!(nxt && nxt.nghi); P.ai = k + (nghi ? 2 : 1); P.song = 0; P.sinh = t + (nghi ? 20 : cf.nghi) * 1000; M.sinhPha(P); return; }
      const giay = Math.floor((t - P.bd) / 1000), Tg = cf.thuong;
      P.ket = { xong: 1, giay }; P.doi = true;
      for (const tk of P.trong) M.choThuong(tk, { kb: ma, xong: 1, kn: Tg.knXong, knCap: 1, knPct: 0.05, rx: Tg.rx | 0, rxTen: `Thưởng ${D.tde}`, xu: Tg.xu | 0, xuCong: 1,
        xsk: [["pb", { ma, xong: 1, giay }]], tin: [`Hoàn thành ${D.tde} (${Math.floor(giay / 60)} phút ${giay % 60} giây)! Nhận ${Tg.xu} Xu.`] });
      try { TG().thongBao(`${P.tv.length > 1 ? "Tổ đội " : ""}${MT.ten(P.truong.ten)} đã vượt qua ${D.tde} (${Math.floor(giay / 60)} phút ${giay % 60} giây).`); } catch {}
    },
    tt(P) {
      const T = dsTang(P)[P.ai - 1] || {}, n = T.dot ? T.dot.length : 1;
      return { tde: D.tde, tong: P.tangs.length, nhan: `${T.ten}${T.viec ? ` — ${T.viec}` : ""}${n > 1 ? ` · đợt ${P.song + 1}/${n}` : ""}`, xongTin: `Đã vượt qua ${D.tde}!`, thuaTin: `Hết giờ — ${D.tde} thất bại` };
    },
    nhan(h, r, kq) {
      const S = tt(h, ma);
      if (!r.xong) return;
      S.xong++;
      const cf = C(), V = require("./p5-vat.js"), them = [];
      if (cf.thuong.tien > 0) { h.gold = (+h.gold || 0) + cf.thuong.tien; them.push(`${soVn(cf.thuong.tien)} lượng`); }
      for (const [k, n] of cf.thuong.mon || []) { try { V.them(h, k, n); them.push(`${n} ${V.ten(k)}`); } catch {} }
      if (kq && kq.tin && them.length) kq.tin.push(`Thưởng ${D.tde}: ${them.join(", ")}.`);
      try { require("./hoat-dong-ngay.js").ghi(h); } catch {}
      if (S.dang) S.dang.ket = { xong: 1 };
    },
    roi(h) { const S = tt(h, ma), X = M.dangChung(S.dang); if (X && X.P) M.roiPhong(X.P, X.tk); delete S.dang; },
    lam(h, b, tk) {
      switch (b.viec) {
        case "mo": return { ten: D.npc, ...mo(h) };
        case "luat": return { ten: D.npc, ...luat() };
        case "hoi": return { ten: D.npc, ...hoi(h, tk, false) };
        case "xemDoi": return { ten: D.npc, ...hoi(h, tk, true) };
        case "vao": return vao(h, tk);
        case "veBt": { const X = M.dangChung(tt(h, ma).dang); return X && X.P && !X.ket ? { di: { z: D.bai, at: vaoCua(D) } } : mo(h); }
        case "ra": return ra(h, false);
        case "chet": return ra(h, true);
        case "xem": return {};
        default: loi("Việc không rõ");
      }
    },
  };
  function mo(h) {
    const S = tt(h, ma), cf = C(), X = M.dangChung(S.dang), o = [];
    if (X && !X.ket) o.push([`Trở lại ${D.tde}`, "veBt"]); else o.push([`Vào ${D.tde}`, "hoi"]);
    o.push(["Xem tổ đội có đủ điều kiện", "xemDoi"], ["Luật phó bản", "luat"], ["Ta chỉ ghé qua", null]);
    const lenh = D.lenh ? ` Hết lượt thì mỗi lần vào thêm tốn 1 ${Y(M.tenMon(D.lenh))} (đang có ${M.demMon(h, D.lenh)}).` : "";
    return say(`${D.tde}: đi ${R("1 người")} hoặc ${R("cả đội " + D.doi[0] + "–" + D.doi[1] + " người")} (đội trưởng báo danh), cấp ${R(D.capVao)} trở lên, thời hạn ${Y(Math.round(D.han / 60) + " phút")}. Hôm nay đã vào ${Y(S.luot + "/" + cf.luotNgay)} lượt miễn phí.${lenh}`, o);
  }
  function luat() {
    const L = D.tang ? D.tang.map((T) => `${T.ten}: ${T.nghi ? "tầng nghỉ" : T.dot.flat().map((q) => q[0] === "ngau" ? "1 trong " + q[1].map((x) => x[1]).join(" / ") : `${q[2]} ${q[1]}`).join(", ")}`)
      : [`${D.phong} phòng, mỗi phòng 1 việc ngẫu nhiên (${D.viec.map((v) => v.ten.toLowerCase()).join("; ")}), phòng cuối gặp Lãnh Băng.`, `Chết quá ${R(D.chetToiDa + " lần")} thì bị đưa ra ngoài.`];
    return say(L.join("<enter>") + `<enter>Quái mạnh theo cấp cao nhất trong đội (ít nhất cấp ${D.lv}) và số người.`, [["Trở lại", "mo"], dong]);
  }
  function xetTv(hA, ten) {
    const S = tt(hA, ma), cf = C();
    if ((hA.lvl | 0) < D.capVao) return `${Y(ten)} chưa đạt cấp ${R(D.capVao)}.`;
    const bc = M.banCho(hA); if (bc) return `${Y(ten)} đang ở trong ${bc}.`;
    if (S.luot >= cf.luotNgay && !(D.lenh && M.demMon(hA, D.lenh) > 0)) return `${Y(ten)} hôm nay đã hết lượt${D.lenh ? ` và không có ${M.tenMon(D.lenh)}` : ""}.`;
    return null;
  }
  function hoi(h, tk, xem) {
    const { T, ds } = M.dsDoi(h, tk), n = ds.length;
    if (T && T.truong !== tk.ten && !xem) return say(`Cần ${R("đội trưởng")} báo danh.`, [dong]);
    if (n < D.doi[0] || n > D.doi[1]) return say(`Tổ đội cần ${R(D.doi[0])}–${R(D.doi[1])} người.`, [dong]);
    const L = [];
    for (const x of ds) { if (!x.hA || (x.a !== tk.ten && !x.p)) { L.push(`${Y(x.ten)} không ở trong game.`); continue; } const l = xetTv(x.hA, x.ten); if (l) L.push(l); }
    if (L.length) return say(L.join("<enter>"), [dong]);
    if (xem) return { talk: [`Đủ điều kiện vào ${D.tde}.`] };
    return say(`${n > 1 ? `Tổ đội ${Y(n + " người")}` : "Một mình"} vào ${D.tde}? Có ${R(C().chuanBi + " giây")} chuẩn bị sau khi vào.`, [["Vào", "vao"], ["Không cần", null]]);
  }
  function vao(h, tk) {
    const r = hoi(h, tk, false); if (!r.say || !r.say.opts.some((o) => o[1] === "vao")) return { ten: D.npc, ...r };
    const cf = C(); let { ds } = M.dsDoi(h, tk); ds = ds.filter((x) => x.hA);
    if (!HANG[D.map]) loi(`${D.tde} chưa có bản đồ`);
    const t = Date.now(), bd = t + cf.chuanBi * 1000, lvMax = Math.max(...ds.map((x) => x.hA.lvl | 0));
    let tang = D.tang;
    if (!tang) { const L = []; for (let i = 0; i < D.phong; i++) { const v = D.viec[Math.floor(Math.random() * D.viec.length)]; L.push({ ten: `Phòng ${i + 1}`, viec: v.ten, dot: v.dot }); } L.push(D.cuoi); tang = L; }
    const P = M.taoPhong(K, { bai: D.bai, ds, bd, sinh: bd, han: D.han, ai: 1, song: 0, pha: "de", hs: hsDoi(ds.length), lv: Math.min(200, Math.max(D.lv, lvMax)), tangs: tang, chet: {} });
    const di = { z: D.bai, at: vaoCua(D) }, tinLenh = [];
    for (const x of ds) {
      const S = tt(x.hA, ma);
      if (S.luot < cf.luotNgay) S.luot++; else if (D.lenh) { M.boMon(x.hA, D.lenh, 1); tinLenh.push(`${x.ten} dùng 1 ${M.tenMon(D.lenh)}`); }
      S.dang = { phong: P.id, tk: x.a, luc: t };
      if (x.a === tk.ten) continue;
      DO.chuan(x.hA); DL.ghiTk(x.tkA);
      M.DI.set(x.a, { tin: [`Đội trưởng ${h.name} đã báo danh ${D.tde} — cả đội tiến vào.`], di });
    }
    M.sinhPha(P);
    return { tin: [`Vào ${D.tde}: ${ds.map((x) => x.ten).join(", ")}.`, ...tinLenh, `Còn ${cf.chuanBi} giây nữa quái xuất hiện.`], di };
  }
  function ra(h, chet) {
    const S = tt(h, ma), cf = C(), X = M.dangChung(S.dang), ve = { z: cf.ve.z, at: cf.ve.at };
    if (chet && X && X.P && !X.ket) {
      if (D.chetToiDa) { const c = (X.P.chet[X.tk] = (X.P.chet[X.tk] | 0) + 1); if (c > D.chetToiDa) { K.roi(h); return { tin: [`Tử trận quá ${D.chetToiDa} lần — bị đưa ra khỏi ${D.tde}.`], di: { ...ve, hoiSinh: 1 } }; }
        return { tin: [`Tử trận (${c}/${D.chetToiDa}) — hồi sinh ở cửa vào.`], di: { z: D.bai, at: vaoCua(D), hoiSinh: 1 } }; }
      return { tin: ["Tử trận — hồi sinh ở cửa vào."], di: { z: D.bai, at: vaoCua(D), hoiSinh: 1 } };
    }
    if (!X) return { di: chet ? { ...ve, hoiSinh: 1 } : ve };
    K.roi(h);
    return { tin: [`Rời ${D.tde}.`], di: chet ? { ...ve, hoiSinh: 1 } : ve };
  }
  return K;
}

const KS = {};
for (const ma of Object.keys(PB)) { KS[ma] = taoK(ma); M.dangKy(KS[ma]); }

// Kiếm Hiệp Bảo Điển: mỗi phó bản xong 1 lần / ngày tính năng động
try {
  const L = require("./hoat-dong-ngay.js").HD, homNay = (h) => { const S = h.ace && h.ace.p5 && h.ace.p5.pb; return S && S.ngay === N.ngayVN(Date.now()) ? S : null; };
  for (const ma of Object.keys(PB)) if (!L.some((y) => y[0] === ma)) L.push([ma, PB[ma].tde, (h) => { const S = homNay(h); return S && S[ma] ? S[ma].luot | 0 : 0; }, [[1, 10, 2]], { kn: 3000000, tien: 100000, knHM: 6000000, xu: 2 }]);
} catch (e) { console.error("[pho-ban-jx9] không gắn được vào Kiếm Hiệp Bảo Điển:", e.message); }

module.exports = { PB, KS, tt, HANG, get CF() { return C(); } };
