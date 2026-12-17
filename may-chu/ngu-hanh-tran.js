// Ngũ Hành Trận (五行阵 — XOYO; anh Khoai 11/12/2026: "đồng ý làm 10 thứ bạn đề xuất" — mục 4). XOYO chỉ có script client, luật lấy từ
// Ui/uiactivityguide/activitydetail.ini [五行阵]:
//   - Cấp 150 trở lên, tổ đội (XOYO 3–5 người; bản mình doi.toiThieu chỉnh được như Viêm Đế), vào trong giờ mở: thứ Ba, thứ Năm, thứ Bảy
//     10:00–12:00, 17:00–19:00, 21:00–23:00 (cau-hinh.json nguHanhTran.moMoiLuc = true thì mở cả ngày để thử).
//   - Phó bản 5 trận, mỗi trận 1 hệ ngũ hành (Kim, Mộc, Thủy, Hỏa, Thổ): hạ hết quân trận rồi tới trận nhãn (boss) cùng hệ.
//   - Mỗi lần vào bốc 1 hệ làm "Thiên mệnh ngũ hành": người chơi hệ đó đánh mạnh hơn nhiều (thienMenh.st), quái trong trận bị hệ đó khắc
//     thì mạnh lên nhiều (thienMenh.mau).
//   - Qua mỗi trận mở rương thưởng (kinh nghiệm + Bảo rương đồ xanh). Qua 4 trận nhận Võ Mục Lệnh (XOYO: vé Linh Lung Tháp chủ nhật — bản mình
//     chưa có Linh Lung Tháp nên đổi thành Xu, cau-hinh.json nguHanhTran.thuong.vuMucXu). Qua cả 5 trận: thưởng lớn + báo cả máy chủ.
//   - XOYO có vật phẩm trong bản đồ làm yếu trận nhãn: bản mình làm gọn — hạ hết quân trận trong 3 phút thì trận nhãn mất 30 % sinh lực (phaTran).
// Bản đồ: dùng lại hang Bảo tàng Viêm Đế (c853 — map.json zone 8531 "ngũ hành trận"), 5 trận đặt ở ải 2, 4, 6, 8, 10 của 1 trong 3 đường.
// Chạy trên bộ máy phòng của viem-de.js (MAY).
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const DL = require("./du-lieu.js");
const TG = () => require("./the-gioi.js");
const MT = require("./mau-tin.js");
const VDE = require("./viem-de.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY, VD = VDE.VD;
const { say, dong, R, Y, soVn } = M;
const TDE = "Ngũ Hành Trận";
const HE = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];
const KHAC = { 0: 1, 1: 4, 4: 2, 2: 3, 3: 0 }; // Kim khắc Mộc, Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim (0 Kim 1 Mộc 2 Thủy 3 Hỏa 4 Thổ)

const GOC = {
  capVao: 150, luotNgay: 2, han: 1800, chuanBi: 15, nghi: 5, bai: 8531, moMoiLuc: false,
  lich: { thu: [3, 5, 7], gio: [[10, 12], [17, 19], [21, 23]] },
  doi: { toiThieu: 1, toiDa: 5, goc: 1, them: 0.35 },
  lv: 150, soQuan: 24, phaTran: { giay: 180, giam: 0.3 },
  thienMenh: { st: 1.5, mau: 1.5 },
  quai: { de: { mau: 1.2, st: 1.2 }, boss: { mau: 80, st: 2 } },
  thuong: { knTran: 2000000, rx: 1, vuMucXu: 3, knXong: 10000000, rxXong: 2 },
  ve: { z: 37, at: [15700, 10870] },
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(GOC, N.CFG.nguHanhTran || {});
const hsDoi = (n) => { const D = C().doi; return Math.max(0.5, (+D.goc || 1) + (+D.them || 0) * (n - 1)); };

// h.nguHanhTran = { ngay, luot, dang }
function tt(h) {
  const S = (h.nguHanhTran = h.nguHanhTran && typeof h.nguHanhTran === "object" ? h.nguHanhTran : {}), ngay = N.ngayVN(Date.now());
  if (S.ngay !== ngay) { S.ngay = ngay; S.luot = 0; }
  S.luot |= 0; return S;
}
// giờ Việt Nam
function dangMo(cf) {
  if (cf.moMoiLuc) return true;
  const d = new Date(Date.now() + 7 * 3600e3), thu = d.getUTCDay() + 1, gio = d.getUTCHours() + d.getUTCMinutes() / 60; // thu: 1 = CN, 2 = thứ Hai…
  return (cf.lich.thu || []).includes(thu) && (cf.lich.gio || []).some(([a, b]) => gio >= a && gio < b);
}
const lichChu = (cf) => `${(cf.lich.thu || []).map((t) => (t === 1 ? "Chủ nhật" : "thứ " + ["", "", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy"][t])).join(", ")} — ${(cf.lich.gio || []).map(([a, b]) => `${a}:00–${b}:00`).join(", ")}`;

// trận k (1..5) -> hệ, chỗ (ải 2k của đường)
const heTran = (P, k) => P.thu[k - 1];
const choTran = (P, k) => VD.duong[P.duong].ai[Math.min(9, 2 * k - 1)];
const monHe = (he) => { const L = VD.mon.filter((m) => m[4] === he); return L[Math.floor(Math.random() * L.length)] || VD.mon[0]; };

const boTag = (s) => String(s || "").replace(/<enter>/g, " ").replace(/<[^>]*>/g, "").trim();
function uiData(h, tk) {
  const S = tt(h), cf = C(), D = M.dangChung(S.dang);
  const { T, ds } = M.dsDoi(h, tk), n = ds.length;
  const tv = ds.map((x) => {
    const off = !x.hA || (tk && x.a !== tk.ten && !x.p);
    const l = off ? `${x.ten} không ở trong game` : xetTv(x.hA, x.ten);
    return {
      ten: x.ten,
      lvl: x.hA ? x.hA.lvl | 0 : 0,
      he: x.hA ? HE[x.hA.series | 0] || "" : "",
      online: !off,
      loi: l ? boTag(l) : null,
    };
  });
  const loiDs = [];
  if (!dangMo(cf)) loiDs.push(`Chưa tới giờ mở (${lichChu(cf)})`);
  if (T && tk && T.truong !== tk.ten) loiDs.push("Cần đội trưởng báo danh");
  if (n < cf.doi.toiThieu || n > cf.doi.toiDa) loiDs.push(`Tổ đội cần ${cf.doi.toiThieu}–${cf.doi.toiDa} người (hiện ${n})`);
  for (const x of tv) if (x.loi) loiDs.push(x.loi);
  return {
    luot: S.luot, luotNgay: cf.luotNgay, capVao: cf.capVao,
    dangMo: dangMo(cf), moMoiLuc: !!cf.moMoiLuc, lich: lichChu(cf),
    doiMin: cf.doi.toiThieu, doiMax: cf.doi.toiDa,
    hanPhut: Math.round(cf.han / 60), chuanBi: cf.chuanBi,
    phaPhut: Math.round(cf.phaTran.giay / 60), phaGiam: Math.round(cf.phaTran.giam * 100),
    tmSt: cf.thienMenh.st, tmMau: cf.thienMenh.mau,
    soQuan: cf.soQuan, vuMucXu: cf.thuong.vuMucXu,
    dang: D && !D.ket ? { ai: D.P ? D.P.ai : 1, tm: D.P ? HE[D.P.thienMenh] : "" } : null,
    doi: { laTruong: !T || !tk || T.truong === tk.ten, hs: Math.round(hsDoi(n) * 100) / 100, tv, loiDs },
  };
}

const K = {
  ten: "nht", tde: TDE, kind: "ngũ hành trận", get bai() { return C().bai; },
  dang: (h) => (h.nguHanhTran && h.nguHanhTran.dang) || null,
  tomTat(h) { const S = tt(h), cf = C(); return { luot: S.luot, toiDa: cf.luotNgay }; },
  sinh(P) {
    const cf = C(), k = P.ai, he = heTran(P, k), A = choTran(P, k), mon = monHe(he), manh = KHAC[P.thienMenh] === he ? +cf.thienMenh.mau || 1 : 1;
    if (P.pha === "de") {
      const s = M.chiSoLv(cf.lv, (+cf.quai.de.mau || 1) * P.hs * manh, (+cf.quai.de.st || 1) * manh), n = Math.max(1, cf.soQuan | 0), cho = A.cho;
      for (let i = 0; i < n; i++) { const c = cho[i % cho.length], l = () => (i >= cho.length ? (Math.random() - 0.5) * 60 : 0); M.themQ(P, i, { tpl: mon[0], lv: cf.lv, he, ten: `Quân trận ${HE[he]}`, loai: "de", x: c[0] + l(), y: c[1] + l(), ...s }); }
      P.batDau = Math.max(Date.now(), P.sinh);
    } else {
      const s = M.chiSoLv(cf.lv, (+cf.quai.boss.mau || 1) * P.hs * manh * (P.yeu ? 1 - (+cf.phaTran.giam || 0) : 1), (+cf.quai.boss.st || 1) * manh);
      M.themQ(P, 0, { tpl: mon[2], lv: cf.lv, he, ten: `${HE[he]} trận nhãn — ${mon[3]}`, loai: "boss", boss: 1, x: A.tam[0], y: A.tam[1], ...s });
    }
  },
  chet() {},
  het(P) {
    const cf = C(), t = Date.now(), k = P.ai, he = heTran(P, k);
    if (P.pha === "de") {
      P.yeu = t - (P.batDau || t) <= (+cf.phaTran.giay || 0) * 1000;
      if (P.yeu) { P.soYeu = (P.soYeu | 0) + 1; for (const tk of P.trong) M.choThuong(tk, { xsk: [["nht", { yeu: 1 }]] }); } // phần 5: thành tựu phá nhanh
      for (const tk of P.trong) M.choThuong(tk, { tin: [`Đã phá quân ${HE[he]} trận!${P.yeu ? ` Phá trận nhanh — trận nhãn mất ${Math.round(cf.phaTran.giam * 100)}% sinh lực.` : ""} Trận nhãn sắp xuất hiện.`] });
      P.pha = "boss"; P.sinh = t + cf.nghi * 1000; M.sinhPha(P); return;
    }
    const T = cf.thuong, cuoi = k >= 5;
    for (const tk of P.trong) M.choThuong(tk, { kb: "nht", kn: T.knTran * k, knCap: 1, knPct: 0.02 * k, stageHe: he, stageK: k, rx: T.rx | 0, rxTen: `Rương ${HE[he]} trận`, vuMuc: k === 4 ? T.vuMucXu | 0 : 0,
      tin: [`Đã phá ${HE[he]} trận (${k}/5)! Mở rương thưởng.${k === 4 ? ` Nhận Võ Mục Lệnh (đổi ${T.vuMucXu} Xu).` : ""}`] });
    if (!cuoi) { P.ai = k + 1; P.pha = "de"; P.yeu = false; P.sinh = t + cf.nghi * 1000; M.sinhPha(P); return; }
    const giay = Math.floor((t - P.bd) / 1000);
    P.ket = { xong: 1, giay }; P.doi = true;
    for (const tk of P.trong) M.choThuong(tk, { kb: "nht", kn: T.knXong, knCap: 1, knPct: 0.08, xuXong: 8, vd: 120, dv: 70, rx: T.rxXong | 0, rxTen: "Thưởng phá Ngũ Hành Trận", xong: 1, xsk: [["nht", { xong: 1, giay, soYeu: P.soYeu | 0, thienMenh: (P.tv.find((v) => v.tk === tk) || {}).he === P.thienMenh ? 1 : 0 }]], tin: [`Phá cả Ngũ Hành Trận!`] });
    TG().thongBao(`Tổ đội ${MT.ten(P.truong.ten)} đã phá Ngũ Hành Trận (${Math.floor(giay / 60)} phút ${giay % 60} giây) — Thiên mệnh ${HE[P.thienMenh]}.`);
  },
  heSo(P, tk) { const x = P.tv.find((v) => v.tk === tk); return x && x.he === P.thienMenh ? +C().thienMenh.st || 1 : 1; },
  tt(P) {
    const he = heTran(P, P.ai);
    return { tde: TDE, tong: 5, nhan: `${HE[he]} trận (${P.ai}/5) · ${P.pha === "boss" ? "trận nhãn" : "quân trận"} · Thiên mệnh ${HE[P.thienMenh]}`, xongTin: "Đã phá cả Ngũ Hành Trận!", thuaTin: "Hết giờ — Ngũ Hành Trận thất bại" };
  },
  nhan(h, r, kq) {
    const S = tt(h);
    if (r.vuMuc > 0) h.xu = (h.xu | 0) + r.vuMuc;
    if (r.stageK > 0) {
      try {
        const V = require("./p5-vat.js");
        const them = [], choMon = [];
        const choHoacCat = (k, n, nhan) => {
          try { V.them(h, k, n); them.push(nhan || `${n} ${V.ten(k)}`); }
          catch { choMon.push({ k, n }); }
        };
        choHoacCat("ace:ms:2312", 2, "2 Hỗn Nguyên Linh Lộ");
        choHoacCat("ace:ms:4832", 15, "15 Đại Tinh Ngọc");
        if (Math.random() < 0.2) {
          const daK = "ace:qk:" + (2046 + (r.stageHe | 0));
          if (N.BY.has(daK)) choHoacCat(daK, 1, `1 ${V.ten(daK)}`);
        }
        const heIdx = Math.max(0, Math.min(4, r.stageHe | 0)), nghich = Math.random() < 0.5 ? 50 : 0, vtLv = 1 + Math.floor(Math.random() * 3);
        const vtK = `ace:ms:${3812 + nghich + heIdx * 10 + (vtLv - 1)}`;
        if (N.BY.has(vtK)) choHoacCat(vtK, 1, `1 ${V.ten(vtK)}`);
        if (choMon.length) h.quaCho = [...(Array.isArray(h.quaCho) ? h.quaCho : []), { mon: choMon, luc: Date.now(), he: 1, loi: `Thưởng ải ${r.stageK}/5 Ngũ Hành Trận (túi đầy)` }];
        if (kq && kq.tin) {
          if (them.length) kq.tin.push(`Thưởng ải ${r.stageK}/5: ${them.join(", ")}.`);
          if (choMon.length) kq.tin.push(`Ải ${r.stageK}/5: túi đầy, phần thưởng vào quà chờ.`);
        }
      } catch {}
    }
    if (r.xong) {
      if (r.xuXong > 0) h.xu = (h.xu | 0) + r.xuXong;
      if (r.vd > 0 || r.dv > 0) {
        h.ace = h.ace || {};
        if (r.vd > 0) h.ace.vinhDu = (h.ace.vinhDu | 0) + (r.vd | 0);
        if (r.dv > 0) { h.danhVong = (h.danhVong | 0) + (r.dv | 0); h.ace.danhVong = h.danhVong; }
        if (kq && kq.tin) kq.tin.push(`Thưởng Ngũ Hành Trận:${r.vd ? ` +${r.vd} Vinh Dự` : ""}${r.dv ? `${r.vd ? "," : ""} +${r.dv} Danh Vọng` : ""}.`);
      }
      try { const km = require("./kinh-mach.js").congKinhMach(h, "nht"); if (km && km.msg && kq && kq.tin) kq.tin.push(km.msg); } catch {}
      try {
        const V = require("./p5-vat.js");
        const them = [], choMon = [];
        const choHoacCat = (k, n, nhan) => {
          try { V.them(h, k, n); them.push(nhan || `${n} ${V.ten(k)}`); }
          catch { choMon.push({ k, n }); }
        };
        choHoacCat("ace:ms:3155", 1, "1 Huyền Kim Khoáng Thạch (đại)");
        choHoacCat("ace:ms:1309", 1, "1 Mảnh Bổ Thiên Thạch (trung)");
        choHoacCat("ace:ms:4549", 5, "5 Bách Luyện Thành Cương");
        choHoacCat("ace:ms:3507", 2, "2 Huyền Hỏa Than");
        for (let i = 0; i < 2; i++) {
          const ho = 25 + Math.floor(Math.random() * 10), vtLv = 2 + Math.floor(Math.random() * 3);
          const vtK = `ace:ms:${3812 + (ho - 25) * 10 + (vtLv - 1)}`;
          if (N.BY.has(vtK)) choHoacCat(vtK, 1, `1 ${V.ten(vtK)}`);
        }
        if (choMon.length) h.quaCho = [...(Array.isArray(h.quaCho) ? h.quaCho : []), { mon: choMon, luc: Date.now(), he: 1, loi: "Hoàn thành Ngũ Hành Trận (túi đầy)" }];
        if (kq && kq.tin) kq.tin.push(`Hoàn thành Ngũ Hành Trận: +${r.xuXong || 0} Xu${them.length ? `, ${them.join(", ")}` : ""}${choMon.length ? " (phần còn lại vào quà chờ)" : ""}.`);
      } catch {}
      if (S.dang) S.dang.ket = { xong: 1 };
    }
  },
  roi(h) { const S = tt(h), D = M.dangChung(S.dang); if (D && D.P) M.roiPhong(D.P, D.tk); delete S.dang; },
  lam(h, b, tk) {
    if (b.ui) {
      const r = b.viec === "mo" ? {} : K._lam(h, b, tk);
      if (r && r.di) return { ...r, nht: uiData(h, tk) };
      if (r && r.say) return { ...(r.tin ? { tin: r.tin } : {}), msg: boTag(r.say.text), nht: uiData(h, tk) };
      return { ...(r && r.tin ? { tin: r.tin } : {}), ...(r && r.msg ? { msg: r.msg } : {}), nht: uiData(h, tk) };
    }
    if (b.viec === "mo") return { moUi: "nht", nht: uiData(h, tk) };
    return K._lam(h, b, tk);
  },
  _lam(h, b, tk) {
    switch (b.viec) {
      case "thoai": return mo(h);
      case "luat": return luat();
      case "hoi": return hoi(h, tk, false);
      case "xemDoi": return hoi(h, tk, true);
      case "vao": return vao(h, tk, null);
      case "veBt": { const D = M.dangChung(tt(h).dang); return D && D.P && !D.ket ? { di: { z: C().bai, at: VD.duong[D.P.duong].vao } } : mo(h); }
      case "ra": return ra(h, false);
      case "chet": return ra(h, true);
      case "xem": return {};
      default: loi("Việc không rõ");
    }
  },
};

function mo(h) {
  const S = tt(h), cf = C(), D = M.dangChung(S.dang), opts = [];
  if (D && !D.ket) opts.push(["Trở lại Ngũ Hành Trận", "veBt"]); else opts.push(["Báo danh vào trận", "hoi"]);
  opts.push(["Xem tổ đội có đủ điều kiện", "xemDoi"], ["Luật Ngũ Hành Trận", "luat"], ["Ta chỉ ghé qua", null]);
  return say(`Ngũ Hành Trận có ${R("5 trận")} Kim, Mộc, Thủy, Hỏa, Thổ. Tổ đội ${R(cf.doi.toiThieu + "–" + cf.doi.toiDa + " người")}, cấp ${R(cf.capVao)} trở lên. Giờ mở: ${cf.moMoiLuc ? Y("cả ngày (đang thử)") : Y(lichChu(cf))}. Hôm nay ngươi đã vào ${Y(S.luot + "/" + cf.luotNgay)} lần.`, opts);
}
const luat = () => { const cf = C(); return say(`Mỗi trận: hạ hết ${R(cf.soQuan + " quân trận")} rồi tới ${R("trận nhãn")} cùng hệ. Phá quân trận trong ${R(Math.round(cf.phaTran.giay / 60) + " phút")} thì trận nhãn mất ${R(Math.round(cf.phaTran.giam * 100) + "%")} sinh lực. Mỗi lần vào bốc 1 ${Y("Thiên mệnh ngũ hành")}: người hệ đó đánh mạnh ×${cf.thienMenh.st}, quái bị hệ đó khắc mạnh ×${cf.thienMenh.mau}. Qua mỗi trận mở rương thưởng, qua trận 4 có Võ Mục Lệnh, phá cả 5 trận thưởng lớn. Thời gian ${R(cf.han / 60 + " phút")}; tử trận thì hồi sinh ở cửa trận.`, [["Quay lại", "mo"], dong]); };
function xetTv(hA, ten) {
  const cf = C(), S = tt(hA);
  if ((hA.lvl | 0) < cf.capVao) return `${Y(ten)} chưa đạt cấp ${R(cf.capVao)}.`;
  const bc = M.banCho(hA); if (bc) return `${Y(ten)} đang ở trong ${bc}.`;
  if (S.luot >= cf.luotNgay) return `${Y(ten)} hôm nay đã vào đủ ${cf.luotNgay} lần.`;
  return null;
}
function hoi(h, tk, xem) {
  const cf = C(), { T, ds } = M.dsDoi(h, tk), n = ds.length;
  if (!dangMo(cf) && !xem) return say(`Ngũ Hành Trận chưa tới giờ mở. Giờ mở: ${Y(lichChu(cf))}.`, [dong]);
  if (T && T.truong !== tk.ten && !xem) return say(`Cần ${R("đội trưởng")} báo danh.`, [dong]);
  if (n < cf.doi.toiThieu || n > cf.doi.toiDa) return say(`Tổ đội cần ${R(cf.doi.toiThieu)}–${R(cf.doi.toiDa)} người.`, [dong]);
  const loiDs = [];
  for (const x of ds) { if (!x.hA || (x.a !== tk.ten && !x.p)) { loiDs.push(`${Y(x.ten)} không ở trong game.`); continue; } const l = xetTv(x.hA, x.ten); if (l) loiDs.push(l); }
  if (loiDs.length) return say(loiDs.join("<enter>"), [dong]);
  if (xem) return { talk: ["Tổ đội của các hạ đủ điều kiện vào Ngũ Hành Trận."] };
  return say(`Tổ đội ${Y(n + " người")} vào Ngũ Hành Trận (quái mạnh ×${String(Math.round(hsDoi(n) * 100) / 100).replace(".", ",")}). Còn ${R(cf.chuanBi + " giây")} chuẩn bị sau khi vào. Đồng ý?`, [["Vào trận", "vao"], ["Không cần", null]]);
}
function vao(h, tk, thu) {
  const cf = C();
  if (!VD) return { talk: ["Ngũ Hành Trận chưa mở."] };
  let ds;
  if (thu) ({ ds } = M.dsDoi(h, tk));
  else {
    const r = hoi(h, tk, false); if (!r.say || !r.say.opts.some((o) => o[1] === "vao")) return r;
    ({ ds } = M.dsDoi(h, tk));
  }
  ds = ds.filter((x) => x.hA);
  const t = Date.now(), bd = t + (thu ? 0 : cf.chuanBi * 1000), duong = Math.floor(Math.random() * VD.duong.length), thienMenh = Math.floor(Math.random() * 5);
  const P = M.taoPhong(K, { bai: cf.bai, ds, bd, sinh: bd, han: cf.han, duong, thu: M.trao([0, 1, 2, 3, 4]), ai: 1, pha: "de", hs: hsDoi(ds.length), thienMenh });
  const di = { z: cf.bai, at: VD.duong[duong].vao };
  for (const x of ds) {
    const S = tt(x.hA); if (!thu) S.luot++;
    S.dang = { phong: P.id, tk: x.a, luc: t };
    if (x.a === tk.ten) continue;
    DO.chuan(x.hA); DL.ghiTk(x.tkA);
    M.DI.set(x.a, { tin: [`Đội trưởng ${h.name} đã báo danh Ngũ Hành Trận — cả đội tiến vào. Thiên mệnh: ${HE[thienMenh]}.`], di });
  }
  M.sinhPha(P);
  return { tin: [`Đã báo danh Ngũ Hành Trận cho ${ds.length} người: ${ds.map((x) => x.ten).join(", ")}.`, `Thiên mệnh ngũ hành lần này: ${HE[thienMenh]}. Thứ tự trận: ${P.thu.map((e) => HE[e]).join(" → ")}.`], di };
}
function ra(h, chet) {
  const S = tt(h), cf = C(), D = M.dangChung(S.dang), ve = { z: cf.ve.z, at: cf.ve.at };
  if (chet && D && D.P && !D.ket) return { tin: ["Tử trận — hồi sinh ở cửa trận."], di: { z: cf.bai, at: VD.duong[D.P.duong].vao, hoiSinh: 1 } };
  if (!D) return { di: chet ? { ...ve, hoiSinh: 1 } : ve };
  K.roi(h);
  return { tin: [D.ket && D.ket.xong ? "Rời Ngũ Hành Trận." : "Đã rời Ngũ Hành Trận."], di: chet ? { ...ve, hoiSinh: 1 } : ve };
}
function dev(h, b, tk) {
  const S = tt(h), D = M.dangChung(S.dang), P = D && D.P; let r = {};
  switch (b.viec) {
    case "vao": if (D) K.roi(h); r = vao(h, tk, { ngay: 1 }); break;
    case "xong": if (P && !P.ket) { const d0 = P.dot; for (const m of [...P.q.values()]) if (m.mau > 0 && P.dot === d0) M.quaiChetP(P, m); r = { tin: ["Ngũ Hành Trận (thử): hạ hết đợt"] }; } break;
    case "datLai": S.luot = 0; r = { tin: ["Ngũ Hành Trận (thử): lượt hôm nay về 0"] }; break;
    case "ra": K.roi(h); r = { di: C().ve }; break;
    default: break;
  }
  return { ...r, dev: { nht: K.tomTat(h) } };
}

M.dangKy(K);
module.exports = { K, dev, tt, dangMo, get CF() { return C(); } };
