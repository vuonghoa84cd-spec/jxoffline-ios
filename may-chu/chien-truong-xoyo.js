// Chiến trường XOYO (đề xuất 11 — bài phân tích 17/12, anh Khoai 19:05 "làm tất cả đi"). Luật từ XOYO Ui/uiactivityguide/functioninfo.ini:
//   [符离会战] Phù Ly hội chiến: 9:00–24:00, cấp 120+, báo danh ở chỗ Tống Kim. Hậu doanh là vùng an toàn. Mỗi bên có 1 Soái kỳ ở tiền doanh — bị
//     phe địch chặt thì phe mình −1, phe địch +1. Giữa chiến trường có Long kỳ, phe chặt được +2. Phe nào tới 20 điểm trước thắng; 30 phút chưa phân
//     thắng bại thì phe nhiều điểm hơn thắng (bằng nhau là hòa). Phe thắng nhận công huân.
//   [玲珑塔] Linh Lung Tháp: phó bản PvP 1 người, ẩn danh. Giết người hoặc giết quái đủ số thì lên tầng, bị giết thì rớt tầng; 7 tầng. Mỗi tầng có
//     Cầm Long Trụ — đứng gần trụ mỗi lúc được điểm, tầng càng cao điểm càng nhiều. Chủ nhật 20:30–23:30, mỗi trận 25 phút. Thưởng theo tầng cao nhất
//     + điểm. Vào bằng Võ Mục Lệnh (Ngũ Hành Trận — bản Node đổi Võ Mục Lệnh thành Xu nên ở đây tốn Xu).
// KHÁC GỐC: game chưa có PvP thời gian thực nhiều người, nên "người chơi phe địch" / "người bí ẩn" là quân máy (như bot Tống Kim) do máy chủ dựng
// trên bộ máy phòng của viem-de.js. Phù Ly: phe địch tự lấy điểm theo nhịp (quân địch đánh Soái kỳ phe mình) trừ khi mình hạ Tiên phong của đợt đó.
// Bản đồ: Phù Ly dùng chiến trường Tống Kim (c380), Linh Lung Tháp dùng sàn Diễn võ trường (c209). Số thưởng là của em đặt — cau-hinh.json
// phuLy / linhLungThap.
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const TG = () => require("./the-gioi.js");
const MT = require("./mau-tin.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, dong, R, Y, soVn } = M;
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const docJ = (f) => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", f), "utf8")); } catch { return null; } };
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const VE = { z: 1010, at: [55300, 106900] };
const gioVN = () => { const d = new Date(Date.now() + 7 * 3600e3); return { thu: d.getUTCDay() + 1, gio: d.getUTCHours() + d.getUTCMinutes() / 60 }; };
const hhmm = (g) => `${Math.floor(g)}:${String(Math.round((g % 1) * 60)).padStart(2, "0")}`;

function tt(h, ma) {
  const P = P5.p5(h), S = (P.ctx = P.ctx && typeof P.ctx === "object" ? P.ctx : {}), ngay = N.ngayVN(Date.now()), tuan = M.tuanVN(Date.now());
  if (S.ngay !== ngay) { S.ngay = ngay; for (const k of ["plh", "llt"]) if (S[k]) S[k].luot = 0; }
  const X = (S[ma] = S[ma] && typeof S[ma] === "object" ? S[ma] : {}); X.luot |= 0;
  if (X.tuan !== tuan) { X.tuan = tuan; X.tangTuan = 0; X.diemTuan = 0; X.thangTuan = 0; }
  return X;
}
const dangCua = (h, ma) => { const S = h.ace && h.ace.p5 && h.ace.p5.ctx; return (S && S[ma] && S[ma].dang) || null; };

function khung(ma, D) {
  const K = {
    ten: ma, tde: D.tde, kind: D.kind, get bai() { return D.bai; },
    dang: (h) => dangCua(h, ma),
    tomTat(h) { const S = tt(h, ma); return { luot: S.luot, toiDa: D.C().luotNgay }; },
    sinh: (P) => D.sinh(P), chet: (P, m) => D.chet(P, m), het: (P) => D.het(P), tt: (P) => D.tt(P), tick: (P, t) => D.tick(P, t), hetGio: (P) => D.hetGio(P),
    nhan(h, r, kq) { D.nhan(h, r, kq); if (r.ketThuc) { const S = tt(h, ma); if (S.dang) S.dang.ket = { xong: 1 }; } try { require("./hoat-dong-ngay.js").ghi(h); } catch {} },
    roi(h) { const S = tt(h, ma), X = M.dangChung(S.dang); if (X && X.P) M.roiPhong(X.P, X.tk); delete S.dang; },
    lam(h, b, tk) {
      switch (b.viec) {
        case "mo": return { ten: D.npc, ...D.mo(h, tk) };
        case "vao": return D.vao(h, tk);
        case "veBt": { const X = M.dangChung(tt(h, ma).dang); return X && X.P && !X.ket ? { di: { z: D.bai, at: D.vaoAt(X.P) } } : { ten: D.npc, ...D.mo(h, tk) }; }
        case "ra": return ra(h, false);
        case "chet": return ra(h, true);
        case "xem": return {};
        default: loi("Việc không rõ");
      }
    },
  };
  function ra(h, chet) {
    const S = tt(h, ma), X = M.dangChung(S.dang);
    if (!X) return { di: chet ? { ...VE, hoiSinh: 1 } : VE };
    if (chet && X.P && !X.ket) { const r = D.chetNguoi(X.P, X.tk); if (r) return r; }
    K.roi(h);
    return { tin: [`Rời ${D.tde}.`], di: chet ? { ...VE, hoiSinh: 1 } : VE };
  }
  M.dangKy(K);
  return K;
}

// ================= Phù Ly hội chiến =================
const TKJ = docJ("assets/data/tong-kim.json") || {};
const CPL = () => tron({ capVao: 120, luotNgay: 0, gio: [9, 24], moMoiLuc: false, han: 1800, chuanBi: 15, nghi: 8, diemThang: 20, dichGiay: 75, doi: [1, 6],
  quai: { linh: { mau: 1.3, st: 1.1 }, tp: { mau: 6, st: 1.4 }, ky: { mau: 30, st: 0.2 }, long: { mau: 45, st: 0.2 } },
  thuong: { thang: { kn: 12000000, xu: 5, diemTk: 600, rx: 1 }, hoa: { kn: 8000000, xu: 3, diemTk: 400 }, thua: { kn: 4000000, xu: 1, diemTk: 200 } } }, N.CFG.phuLy || {});
const PL = (() => {
  const T = (TKJ.phe || [])[0] || {}, Kp = (TKJ.phe || [])[1] || {};
  const tb = (L, d) => (L && L.length ? L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length], [0, 0]).map(Math.round) : d);
  const tongTien = tb(T.ra && T.ra.toi, [4200, 5400]), kimTien = tb(Kp.ra && Kp.ra.toi, [9900, 2600]);
  return { vao: (T.ra && T.ra.bay && T.ra.bay[0]) || [2412, 6642], tongTien, kimTien, giua: [Math.round((tongTien[0] + kimTien[0]) / 2), Math.round((tongTien[1] + kimTien[1]) / 2)], kimToi: (Kp.ra && Kp.ra.toi) || [kimTien] };
})();
const dangMoPL = (cf) => cf.moMoiLuc || (() => { const g = gioVN().gio; return g >= cf.gio[0] && g < cf.gio[1]; })();
const PHU_LY = khung("plh", {
  tde: "Phù Ly hội chiến", kind: "phù ly", bai: 3801, npc: "Phù Ly Tiếp Dẫn Nhân", C: CPL, vaoAt: () => PL.vao,
  sinh(P) {
    const cf = CPL(), Q = cf.quai, s = (k) => M.chiSoLv(P.lv, (+Q[k].mau || 1) * P.hs, +Q[k].st || 1); let i = 0;
    const l = () => (Math.random() - 0.5) * 120;
    M.themQ(P, i++, { tpl: 642, lv: P.lv, he: 4, ten: "Soái kỳ phe Kim", loai: "ky", boss: 1, x: PL.kimTien[0], y: PL.kimTien[1], ...s("ky") });
    if (!P.longCo) M.themQ(P, i++, { tpl: 1072, lv: P.lv, he: 2, ten: "Long kỳ", loai: "long", boss: 1, x: PL.giua[0], y: PL.giua[1], ...s("long") });
    M.themQ(P, i++, { tpl: 640, lv: P.lv, he: 3, ten: `Tiên phong phe Kim (đợt ${P.dot})`, loai: "tp", boss: 1, x: PL.giua[0] + 200, y: PL.giua[1] - 100, ...s("tp") });
    for (let j = 0; j < 10; j++) { const c = j < 5 ? PL.giua : rnd(PL.kimToi); M.themQ(P, i++, { tpl: j % 4 === 0 ? 638 : 637, lv: P.lv, he: -1, ten: j % 4 === 0 ? "Hiệu úy phe Kim" : "Kim binh", loai: "de", x: c[0] + l(), y: c[1] + l() / 2, ...s("linh") }); }
    P.chan = false;
  },
  chet(P, m) {
    if (P.ket) return;
    const t = Date.now();
    if (m.loai === "ky") { P.ta += 1; bao(P, "Đã chặt Soái kỳ phe Kim! Phe Tống +1, phe Kim −1."); P.dich = Math.max(0, P.dich - 1); }
    else if (m.loai === "long") { P.ta += 2; P.longCo = 1; bao(P, "Đã chặt Long kỳ — sĩ khí phe Tống dâng cao, +2 điểm!"); }
    else if (m.loai === "tp") { P.chan = true; bao(P, "Đã hạ Tiên phong phe Kim — đợt tấn công Soái kỳ phe ta bị chặn."); }
    P.doi = true; void t;
    xet(P);
  },
  het(P) { if (P.ket) return; P.sinh = Date.now() + CPL().nghi * 1000; M.sinhPha(P); },
  tick(P, t) {
    if (t < P.bd || t - (P.dichLuc || P.bd) < CPL().dichGiay * 1000) return;
    P.dichLuc = t;
    if (P.chan) { P.chan = false; return; }
    P.dich += 1; P.doi = true; bao(P, `Quân Kim chặt được Soái kỳ phe Tống! Phe Kim +1 (${P.ta}–${P.dich}). Hạ Tiên phong để chặn đợt sau.`);
    xet(P);
  },
  hetGio(P) { ketThuc(P, P.ta > P.dich ? "thang" : P.ta === P.dich ? "hoa" : "thua"); },
  tt(P) { return { tde: "Phù Ly", tong: CPL().diemThang, nhan: `Tống ${P.ta} – ${P.dich} Kim`, xongTin: P.kq === "thang" ? "Phe Tống thắng Phù Ly hội chiến!" : P.kq === "hoa" ? "Phù Ly hội chiến hòa" : "Phe Kim thắng — Phù Ly kết thúc", thuaTin: "Phù Ly hội chiến kết thúc" }; },
  nhan(h, r) { if (r.diemTk > 0) h.diemTk = (h.diemTk | 0) + r.diemTk; if (r.ketThuc && r.kq === "thang") { const S = tt(h, "plh"); S.thangTuan = (S.thangTuan | 0) + 1; S.thang = (S.thang | 0) + 1; } },
  chetNguoi() { return { tin: ["Tử trận — hồi sinh ở hậu doanh phe Tống."], di: { z: 3801, at: PL.vao, hoiSinh: 1 } }; },
  mo(h, tk) {
    const S = tt(h, "plh"), cf = CPL(), X = M.dangChung(S.dang), o = [];
    if (X && !X.ket) o.push(["Trở lại chiến trường", "veBt"]); else o.push(["Báo danh Phù Ly (phe Tống)", "vao"]);
    o.push(["Ta chỉ ghé qua", null]);
    return say(`Phù Ly hội chiến: mở ${Y(cf.moMoiLuc ? "cả ngày (đang thử)" : `${cf.gio[0]}:00–${cf.gio[1]}:00`)}, cấp ${R(cf.capVao)}+, đi 1 người hoặc cả đội. Chặt ${R("Soái kỳ")} phe Kim +1, chặt ${R("Long kỳ")} giữa chiến trường +2. Quân Kim cứ một lúc lại đánh Soái kỳ phe ta (Kim +1) — hạ ${R("Tiên phong")} của đợt đó để chặn. Phe nào tới ${R(cf.diemThang)} điểm trước thắng; ${Math.round(cf.han / 60)} phút chưa xong thì so điểm. Tuần này đã thắng ${Y(S.thangTuan | 0)} trận.`, o);
  },
  vao(h, tk) {
    const cf = CPL();
    if (!dangMoPL(cf)) loi(`Phù Ly chỉ mở ${cf.gio[0]}:00–${cf.gio[1]}:00`);
    const { T, ds: ds0 } = M.dsDoi(h, tk); if (T && T.truong !== tk.ten) loi("Cần đội trưởng báo danh");
    const ds = ds0.filter((x) => x.hA && (x.a === tk.ten || x.p));
    if (ds.length < cf.doi[0] || ds.length > cf.doi[1]) loi(`Cần ${cf.doi[0]}–${cf.doi[1]} người`);
    for (const x of ds) { if ((x.hA.lvl | 0) < cf.capVao) loi(`${x.ten} chưa đủ cấp ${cf.capVao}`); const bc = M.banCho(x.hA); if (bc) loi(`${x.ten} đang ở trong ${bc}`); }
    const t = Date.now(), bd = t + cf.chuanBi * 1000, lv = Math.min(200, Math.max(120, ...ds.map((x) => x.hA.lvl | 0)));
    const P = M.taoPhong(PHU_LY, { bai: 3801, ds, bd, sinh: bd, han: cf.han, ai: 1, pha: "de", hs: 1 + 0.35 * (ds.length - 1), lv, ta: 0, dich: 0, chan: false });
    for (const x of ds) { const S = tt(x.hA, "plh"); S.luot++; S.dang = { phong: P.id, tk: x.a, luc: t }; if (x.a !== tk.ten) { DO.chuan(x.hA); require("./du-lieu.js").ghiTk(x.tkA); M.DI.set(x.a, { tin: ["Đội trưởng đã báo danh Phù Ly hội chiến — vào chiến trường."], di: { z: 3801, at: PL.vao } }); } }
    M.sinhPha(P);
    return { tin: [`Vào Phù Ly hội chiến (phe Tống) — ${cf.chuanBi} giây nữa giao chiến.`, "Soái kỳ phe Kim ở tiền doanh phía Đông Bắc, Long kỳ ở giữa chiến trường."], di: { z: 3801, at: PL.vao } };
  },
});
function bao(P, s) { for (const tk of P.trong) M.choThuong(tk, { kb: "plh", tin: [s] }); }
function xet(P) { const cf = CPL(); if (P.ta >= cf.diemThang) ketThuc(P, "thang"); else if (P.dich >= cf.diemThang) ketThuc(P, "thua"); }
function ketThuc(P, kq) {
  const T = CPL().thuong[kq], giay = Math.floor((Date.now() - P.bd) / 1000);
  P.kq = kq; P.ket = { xong: 1, giay }; P.doi = true;
  for (const tk of P.trong) M.choThuong(tk, { kb: "plh", ketThuc: 1, kq, kn: T.kn, knCap: 1, xu: T.xu | 0, xuCong: 1, diemTk: T.diemTk | 0, rx: T.rx | 0, rxTen: "Thưởng thắng Phù Ly", xsk: [["plh", { kq }]],
    tin: [`Phù Ly kết thúc ${P.ta}–${P.dich}: phe Tống ${kq === "thang" ? "thắng" : kq === "hoa" ? "hòa" : "thua"}. Nhận ${T.xu} Xu, ${T.diemTk} điểm Tống Kim (công huân).`] });
  if (kq === "thang") try { TG().thongBao(`${MT.ten(P.truong.ten)} dẫn phe Tống thắng Phù Ly hội chiến ${P.ta}–${P.dich}.`); } catch {}
}

// ================= Linh Lung Tháp =================
const CLL = () => tron({ capVao: 120, luotNgay: 3, phiXu: 1, moMoiLuc: false, lich: { thu: [1], gio: [[20.5, 23.5]] }, han: 1500, chuanBi: 10, tang: 7,
  can: [3, 4, 5, 6, 7, 8], tru: { gan: 170, giay: 5, diem: 2 }, quai: { an: { mau: 3, st: 1.3 }, nho: { mau: 1, st: 1 } },
  thuong: { knTang: 2500000, xuTang7: 6, diemXu: 100 } }, N.CFG.linhLungThap || {});
const TAM = [2310, 1095], VAO_LL = [2310, 1150];
const dangMoLL = (cf) => cf.moMoiLuc || (() => { const { thu, gio } = gioVN(); return (cf.lich.thu || []).includes(thu) && (cf.lich.gio || []).some(([a, b]) => gio >= a && gio < b); })();
const lichLL = (cf) => `${(cf.lich.thu || []).map((t) => (t === 1 ? "Chủ nhật" : "thứ " + ["", "", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy"][t])).join(", ")} ${(cf.lich.gio || []).map(([a, b]) => `${hhmm(a)}–${hhmm(b)}`).join(", ")}`;
const HINH = [1070, 1071, 1119, 1120, 641, 635, 1073, 634, 640];
const LLT = khung("llt", {
  tde: "Linh Lung Tháp", kind: "linh lung tháp", bai: 2098, npc: "Nhạc Xung", C: CLL, vaoAt: () => VAO_LL,
  sinh(P) {
    const cf = CLL(), k = P.ai, sa = M.chiSoLv(P.lv, (+cf.quai.an.mau || 1) * (1 + 0.15 * (k - 1)), (+cf.quai.an.st || 1) * (1 + 0.05 * (k - 1))), sn = M.chiSoLv(P.lv, (+cf.quai.nho.mau || 1) * (1 + 0.15 * (k - 1)), +cf.quai.nho.st || 1);
    let i = 0; const l = () => (Math.random() - 0.5) * 260;
    for (let j = 0; j < 4; j++) M.themQ(P, i++, { tpl: rnd(HINH), lv: P.lv, he: -1, ten: "Người bí ẩn", loai: "an", boss: 1, x: TAM[0] + l(), y: TAM[1] + l() / 2, ...sa });
    for (let j = 0; j < 6; j++) M.themQ(P, i++, { tpl: 1296, lv: P.lv, he: -1, ten: `Tháp vệ tầng ${k}`, loai: "de", x: TAM[0] + l(), y: TAM[1] + l() / 2, ...sn });
  },
  chet(P, m) {
    if (P.ket) return;
    P.giet = (P.giet | 0) + (m.loai === "an" ? 2 : 1); P.doi = true; // hạ "người" tính 2, quái nhỏ tính 1
    const cf = CLL(), can = cf.can[P.ai - 1];
    if (P.ai < cf.tang && P.giet >= can) { P.ai++; P.giet = 0; P.cao = Math.max(P.cao | 0, P.ai); bao2(P, `Lên tầng ${P.ai}/${cf.tang}!`); P.sinh = Date.now() + 3000; M.sinhPha(P); }
  },
  het(P) { if (!P.ket) { P.sinh = Date.now() + 3000; M.sinhPha(P); } },
  tick(P, t) {
    const cf = CLL(); if (t < P.bd || t - (P.truLuc || 0) < cf.tru.giay * 1000) return; P.truLuc = t;
    for (const tk of P.trong) { const p = TG().dangChoi(tk); if (p && (p.zone | 0) === P.bai && Math.hypot(p.x - TAM[0], (p.y - TAM[1]) * 2) <= cf.tru.gan) { P.diem = (P.diem | 0) + cf.tru.diem * P.ai; P.doi = true; } }
  },
  hetGio(P) {
    const cf = CLL(), T = cf.thuong; P.ket = { xong: 1, giay: P.han }; P.doi = true;
    const cao = Math.max(P.cao | 0, P.ai), xu = (cao >= cf.tang ? T.xuTang7 : Math.floor(cao / 2)) + Math.floor((P.diem | 0) / T.diemXu);
    for (const tk of P.trong) M.choThuong(tk, { kb: "llt", ketThuc: 1, cao, diem: P.diem | 0, kn: T.knTang * cao, knCap: 1, xu, xuCong: 1, xsk: [["llt", { cao }]],
      tin: [`Linh Lung Tháp kết thúc: tầng cao nhất ${cao}/${cf.tang}, ${P.diem | 0} điểm Cầm Long Trụ. Nhận ${xu} Xu.`] });
    if (cao >= cf.tang) try { TG().thongBao(`${MT.ten(P.truong.ten)} trụ được tầng ${cf.tang} Linh Lung Tháp.`); } catch {}
  },
  tt(P) { const cf = CLL(); return { tde: "Linh Lung Tháp", tong: cf.tang, nhan: `Tầng ${P.ai}/${cf.tang}${P.ai < cf.tang ? ` · hạ ${P.giet | 0}/${cf.can[P.ai - 1]}` : ""} · ${P.diem | 0} điểm`, xongTin: "Linh Lung Tháp kết thúc", thuaTin: "Linh Lung Tháp kết thúc" }; },
  nhan(h, r) { if (r.ketThuc) { const S = tt(h, "llt"); S.tangTuan = Math.max(S.tangTuan | 0, r.cao | 0); S.diemTuan = (S.diemTuan | 0) + (r.diem | 0); } },
  chetNguoi(P, tk) {
    P.ai = Math.max(1, P.ai - 1); P.giet = 0; P.sinh = Date.now() + 3000; M.sinhPha(P);
    return { tin: [`Bị hạ — rớt xuống tầng ${P.ai}.`], di: { z: 2098, at: VAO_LL, hoiSinh: 1 } };
  },
  mo(h) {
    const S = tt(h, "llt"), cf = CLL(), X = M.dangChung(S.dang), o = [];
    if (X && !X.ket) o.push(["Trở lại Linh Lung Tháp", "veBt"]); else o.push([`Vào tháp (tốn ${cf.phiXu} Xu thay Võ Mục Lệnh)`, "vao"]);
    o.push(["Ta chỉ ghé qua", null]);
    return say(`Nhạc Xung: Linh Lung Tháp ${R(cf.tang + " tầng")}, mỗi trận ${Math.round(cf.han / 60)} phút, đánh 1 mình. Hạ "người bí ẩn" (tính 2) và tháp vệ (tính 1) đủ số thì lên tầng, bị hạ thì rớt 1 tầng. Đứng gần ${R("Cầm Long Trụ")} giữa sàn mỗi ${cf.tru.giay} giây được điểm, tầng càng cao điểm càng nhiều. Giờ mở: ${Y(cf.moMoiLuc ? "cả ngày (đang thử)" : lichLL(cf))}. Hôm nay ${Y(S.luot + "/" + cf.luotNgay)} lượt. Tuần này: tầng cao nhất ${Y(S.tangTuan | 0)}, ${Y(S.diemTuan | 0)} điểm.`, o);
  },
  vao(h, tk) {
    const S = tt(h, "llt"), cf = CLL();
    if (!dangMoLL(cf)) loi(`Linh Lung Tháp chỉ mở ${lichLL(cf)}`);
    if ((h.lvl | 0) < cf.capVao) loi(`Cần đạt cấp ${cf.capVao}`);
    const bc = M.banCho(h); if (bc) loi(`Đang ở trong ${bc}`);
    if (S.luot >= cf.luotNgay) loi(`Hôm nay đã hết ${cf.luotNgay} lượt`);
    if ((h.xu | 0) < cf.phiXu) loi(`Cần ${cf.phiXu} Xu`);
    h.xu -= cf.phiXu;
    const t = Date.now(), bd = t + cf.chuanBi * 1000;
    const P = M.taoPhong(LLT, { bai: 2098, ds: [{ a: tk.ten, ten: h.name, hA: h }], bd, sinh: bd, han: cf.han, ai: 1, pha: "de", hs: 1, lv: Math.min(200, Math.max(120, h.lvl | 0)), giet: 0, diem: 0, cao: 1 });
    S.luot++; S.dang = { phong: P.id, tk: tk.ten, luc: t };
    M.sinhPha(P);
    return { tin: [`Vào Linh Lung Tháp — ${cf.chuanBi} giây nữa bắt đầu.`], di: { z: 2098, at: VAO_LL } };
  },
});
function bao2(P, s) { for (const tk of P.trong) M.choThuong(tk, { kb: "llt", tin: [s] }); }

// Kiếm Hiệp Bảo Điển
try {
  const L = require("./hoat-dong-ngay.js").HD, homNay = (h) => { const S = h.ace && h.ace.p5 && h.ace.p5.ctx; return S && S.ngay === N.ngayVN(Date.now()) ? S : null; };
  for (const [ma, ten] of [["plh", "Phù Ly hội chiến"], ["llt", "Linh Lung Tháp"]]) if (!L.some((y) => y[0] === ma)) L.push([ma, ten, (h) => { const S = homNay(h); return S && S[ma] ? S[ma].luot | 0 : 0; }, [[1, 10, 2]], null]);
} catch (e) { console.error("[chien-truong-xoyo] không gắn được vào Kiếm Hiệp Bảo Điển:", e.message); }

module.exports = { PHU_LY, LLT, PL, tt };
