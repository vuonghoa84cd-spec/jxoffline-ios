// Anh Hùng Tháp (英雄塔 — XOYO; anh Khoai 11/12/2026: "đồng ý làm 10 thứ bạn đề xuất" — mục 2). XOYO chỉ có script client, luật lấy từ
// Ui/uiactivityguide/functioninfo.ini [英雄塔] + activitydetail.ini [英雄塔]:
//   - Cấp 120 trở lên, 1 người, gặp Anh Hùng Tháp Sứ Giả (XOYO: Thí Kiếm Cốc qua xa phu; bản mình: Biện Kinh cạnh Bình Bình cô nương).
//   - 50 tầng, tầng càng cao càng khó. Mỗi tầng tối đa 5 phút, hết giờ chưa xong là thất bại.
//   - Mỗi ngày thất bại rồi còn 2 lần khiêu chiến tiếp; hết thì mỗi lần thêm phải tốn 1 Sướng Hành Lệnh (bản mình chưa có vật phẩm này:
//     mua lượt thêm bằng lượng ở Sứ Giả — cau-hinh.json anhHungThap.giaThem).
//   - Qua tầng nào nhận thưởng tầng đó (XOYO: phải lĩnh thưởng tầng trước mới đi tầng sau — bản mình tự lĩnh ngay lúc qua tầng, nghỉ vài giây rồi lên tầng sau).
//   - 0 giờ thứ Hai đặt lại tiến độ. Hết Chủ nhật xếp hạng theo số tầng + tổng thời gian qua tầng; 10 người đầu nhận thưởng xếp hạng (lĩnh ở Sứ Giả trong tuần sau).
// Bản đồ: Diễn võ trường (c209 — map.json zone 2099 "anh hùng tháp"). Quái mỗi tầng lấy hình quái / thủ lĩnh của bãi luyện công theo thứ tự cấp, chỉ số
// theo do.js quaiCap(cấp tầng) × hệ số. Phòng chạy trên bộ máy phòng của viem-de.js (MAY — máy chủ giữ máu, kênh "vd").
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const DL = require("./du-lieu.js");
const TG = () => require("./the-gioi.js");
const MT = require("./mau-tin.js");
const VDE = require("./viem-de.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, dong, R, Y, soVn, van } = M;
const TEN = "Anh Hùng Tháp Sứ Giả", TDE = "Anh Hùng Tháp";

// ---------- cấu hình (cau-hinh.json anhHungThap — F10) ----------
const GOC = {
  capVao: 120, soTang: 50, han: 300, choVao: 10, nghi: 8, thuaNgay: 3, giaThem: 200000, muaToiDa: 5,
  bai: 2099, vao: [2310, 1110], tam: [2310, 1095], // tọa độ chuẩn nằm gọn trong sàn đấu lôi đài c209 (u,v in [-155..155])
  ve: { z: 37, at: [15400, 10870] },
  lvGoc: 100, lvTang: 2, lvToiDa: 200, tangHs: 0.03,
  quai: { de: { so: 8, soThem: 0.16, mau: 0.45, st: 0.85 }, tinh: { so: 3, mau: 2.2, st: 1.25 }, boss: { mau: 10, st: 1.6 } },
  thuong: { knGoc: 2000000, knTang: 400000, tienGoc: 50000, tienTang: 30000, rx5: 1, rx10: 2, xu5: 4, xu10: 10 },
  hang: [{ xu: 100, kn: 100000000 }, { xu: 70, kn: 80000000 }, { xu: 50, kn: 60000000 }, { xu: 20, kn: 30000000 }],
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(GOC, N.CFG.anhHungThap || {});

// ---------- trạng thái nhân vật h.anhHungThap = { tuan, tang, giay, ngay, thua, mua, dang } ----------
function tt(h) {
  const S = (h.anhHungThap = h.anhHungThap && typeof h.anhHungThap === "object" ? h.anhHungThap : {}), t = Date.now(), ngay = N.ngayVN(t), tuan = M.tuanVN(t);
  if (S.ngay !== ngay) { S.ngay = ngay; S.thua = 0; S.mua = 0; }
  if (S.tuan !== tuan) { S.tuan = tuan; S.tang = 0; S.giay = 0; }
  S.tang |= 0; S.giay |= 0; S.thua |= 0; S.mua |= 0;
  return S;
}
const conLuot = (S, cf) => Math.max(0, cf.thuaNgay + S.mua - S.thua);

// ---------- bảng xếp hạng tuần (du-lieu/anh-hung-thap.json: { [tuần]: { ds: { khóa: { tk, ten, tang, giay } }, nhan: [khóa] } }) ----------
const TEP = path.join(DL.ROOT, "anh-hung-thap.json");
let BANG = (() => { try { return JSON.parse(fs.readFileSync(TEP, "utf8")) || {}; } catch { return {}; } })();
function ghiBang() {
  const giu = new Set([M.tuanVN(Date.now()), M.tuanVN(Date.now() - 7 * 864e5)]);
  for (const k of Object.keys(BANG)) if (!giu.has(k)) delete BANG[k];
  try { fs.writeFileSync(TEP + ".tmp", JSON.stringify(BANG)); fs.renameSync(TEP + ".tmp", TEP); } catch (e) { console.error("Anh Hùng Tháp — ghi bảng:", e && e.message); }
}
const khoa = (tk, h) => `${tk}|${h.name}`;
function bangTuan(tuan) { const B = (BANG[tuan] = BANG[tuan] || { ds: {}, nhan: [] }); B.ds = B.ds || {}; B.nhan = B.nhan || []; return B; }
const xep = (B) => Object.entries(B.ds).sort((a, b) => b[1].tang - a[1].tang || a[1].giay - b[1].giay);

// ---------- quái từng tầng ----------
let BAI_ = null;
function baiLc() {
  if (BAI_) return BAI_;
  BAI_ = [...N.ZONES.values()].filter((z) => z.kind === "chính" && z.hi > z.lo && Array.isArray(z.m) && z.m.length && z.boss && !/Tu Luyện/.test(z.n)).sort((a, b) => a.lo - b.lo);
  return BAI_;
}
const lvTang = (n, cf) => Math.min(cf.lvToiDa, cf.lvGoc + cf.lvTang * n);
const baiTang = (n, cf) => { const L = baiLc(); return L[Math.min(L.length - 1, Math.floor(((n - 1) * L.length) / cf.soTang))]; };
// các đợt của 1 tầng: tầng chẵn chục -> quái + thủ lĩnh; tầng 5, 15, … -> quái + 3 tinh anh; còn lại quái
const dotTang = (n) => (n % 10 === 0 ? ["de", "boss"] : n % 5 === 0 ? ["de", "tinh"] : ["de"]);
const TEN_DOT = { de: "quái", tinh: "tinh anh", boss: "thủ lĩnh" };

const boTag = (s) => String(s || "").replace(/<enter>/g, " ").replace(/<[^>]*>/g, "").trim();
function bangUi(h, tk, truoc) {
  const cf = C(), tuan = M.tuanVN(Date.now() - (truoc ? 7 * 864e5 : 0)), B = bangTuan(tuan);
  const L = xep(B), me = tk ? khoa(tk.ten, h) : "";
  const hangMinh = me ? L.findIndex((x) => x[0] === me) : -1;
  return {
    tuan,
    ds: L.slice(0, 10).map(([k, x], i) => ({ hang: i + 1, ten: x.ten, tang: x.tang, giay: x.giay, minh: k === me })),
    hangMinh: hangMinh >= 0 ? hangMinh + 1 : 0,
    coThuong: truoc && hangMinh >= 0 && hangMinh < 10 && !B.nhan.includes(me),
    daNhan: truoc && hangMinh >= 0 && hangMinh < 10 && B.nhan.includes(me),
    hang: cf.hang,
  };
}
function uiData(h, tk) {
  const S = tt(h), cf = C(), D = M.dangChung(S.dang);
  const nextTang = Math.min(cf.soTang, S.tang + 1);
  const nextDots = dotTang(nextTang).map((p) => TEN_DOT[p] || p).join(" + ");
  return {
    tang: S.tang, soTang: cf.soTang, giay: S.giay, conLuot: conLuot(S, cf),
    mua: S.mua, muaToiDa: cf.muaToiDa, giaThem: cf.giaThem, capVao: cf.capVao,
    lvl: h.lvl | 0, gold: Math.floor(+h.gold || 0),
    hanPhut: Math.round(cf.han / 60), thuaNgay: cf.thuaNgay, nextDots,
    dang: D && !D.ket ? { ai: D.P ? D.P.ai : S.tang + 1 } : null,
    tuanNay: bangUi(h, tk, false),
    tuanTruoc: bangUi(h, tk, true),
  };
}

const K = {
  ten: "aht", tde: TDE, kind: "anh hùng tháp", get bai() { return C().bai; },
  dang: (h) => (h.anhHungThap && h.anhHungThap.dang) || null,
  tomTat(h) { const S = tt(h), cf = C(); return { tang: S.tang, soTang: cf.soTang, conLuot: conLuot(S, cf) }; },
  sinh(P) {
    const cf = C(), n = P.ai, Z = baiTang(n, cf), lvq = lvTang(n, cf), hs = (1 + cf.tangHs * n) * (P.hs || 1), pha = P.pha;
    const Q = cf.quai[pha] || cf.quai.de, s = M.chiSoLv(lvq, (+Q.mau || 1) * hs, (+Q.st || 1) * (1 + cf.tangHs * n * 0.5));
    const [cx, cy] = cf.tam;
    const san = (r0, r1) => {
      for (let t = 0; t < 24; t++) {
        const u = (Math.random() * 2 - 1) * r1, v = (Math.random() * 2 - 1) * r1;
        if (r0 <= 0 || Math.abs(u) >= r0 || Math.abs(v) >= r0) return [Math.round(cx + u + v), Math.round(cy + (u - v) * 0.5)];
      }
      return [cx + r0, cy];
    };
    if (pha === "boss") { const [x, y] = san(0, 35); M.themQ(P, 0, { tpl: Z.boss, lv: lvq, he: -1, loai: "boss", boss: 1, x, y, ...s }); return; }
    const so = pha === "tinh" ? Math.max(1, Q.so | 0) : Math.max(1, Math.round((+Q.so || 8) + (+Q.soThem || 0) * n));
    for (let i = 0; i < so; i++) { const [x, y] = san(45, 155); M.themQ(P, i, { tpl: Z.m[i % Z.m.length], lv: lvq, he: -1, loai: pha, boss: pha === "tinh" ? 1 : 0, x, y, ...s }); }
  },
  chet() {},
  het(P) {
    const cf = C(), t = Date.now(), n = P.ai, L = dotTang(n);
    P.buoc = (P.buoc | 0) + 1;
    if (P.buoc < L.length) { P.pha = L[P.buoc]; P.sinh = t + 2000; M.sinhPha(P); for (const tk of P.trong) M.choThuong(tk, { tin: [`Tầng ${n}: ${TEN_DOT[P.pha]} xuất hiện!`] }); return; }
    // qua tầng
    const giay = Math.max(1, Math.round((t - P.bd) / 1000)), T = cf.thuong;
    const kn = Math.round((+T.knGoc || 0) + (+T.knTang || 0) * n), tien = Math.round((+T.tienGoc || 0) + (+T.tienTang || 0) * n);
    const rx = n % 10 === 0 ? T.rx10 | 0 : n % 5 === 0 ? T.rx5 | 0 : 0, xu = n % 10 === 0 ? T.xu10 | 0 : n % 5 === 0 ? T.xu5 | 0 : 0;
    const knPct = n >= 40 ? 0.06 : n >= 20 ? 0.04 : 0.02;
    const vdTang = 15 + (n % 5 === 0 ? 50 : 0), dvTang = 10;
    for (const tk of P.trong) M.choThuong(tk, { kb: "aht", tang: n, giay, xsk: [["aht", { tang: n, giay }]], kn, knCap: 1, knPct, tien, xuT: xu, vd: vdTang, dv: dvTang, rx, rxTen: `Thưởng Anh Hùng Tháp tầng ${n}`, xong: n >= cf.soTang ? 1 : 0,
      tin: [`Vượt qua tầng ${n} Anh Hùng Tháp (${Math.floor(giay / 60)} phút ${giay % 60} giây)${tien ? ` — ${van(tien)}` : ""}${xu ? `, ${xu} Xu` : ""}.`] });
    if (n % 10 === 0) TG().thongBao(`${MT.ten(P.truong.ten)} đã vượt qua tầng ${n} Anh Hùng Tháp!`);
    if (n >= cf.soTang) { P.ket = { xong: 1, giay }; P.doi = true; return; }
    P.ai = n + 1; P.buoc = 0; P.pha = dotTang(P.ai)[0]; P.bd = t + cf.nghi * 1000; P.sinh = P.bd; P.han = cf.han; M.sinhPha(P);
  },
  hetGio(P) { for (const tk of P.trong) M.choThuong(tk, { kb: "aht", thua: 1, tin: [`Hết ${Math.round(C().han / 60)} phút — khiêu chiến tầng ${P.ai} Anh Hùng Tháp thất bại.`] }); },
  tt(P) {
    const cf = C();
    return { tde: TDE, tong: cf.soTang, nhan: `Tầng ${P.ai}/${cf.soTang} · ${TEN_DOT[P.pha] || ""}`, xongTin: "Đã chinh phục cả 50 tầng Anh Hùng Tháp!", thuaTin: `Khiêu chiến tầng ${P.ai} thất bại` };
  },
  // thưởng / kết quả tới qua nhịp (viem-de.js nhanPhong)
  nhan(h, r, kq) {
    const S = tt(h), tk = S.dang && S.dang.tk;
    if (r.thua) { if (S.dang && !S.dang.ket) { S.dang.ket = { thua: 1 }; S.thua++; } return; }
    if (r.tang > S.tang) {
      S.tang = r.tang; S.giay += r.giay | 0;
      if (r.tien > 0) h.gold = (h.gold || 0) + r.tien;
      if (r.xuT > 0) h.xu = (h.xu | 0) + r.xuT;
      if (r.vd > 0 || r.dv > 0) {
        h.ace = h.ace || {};
        if (r.vd > 0) h.ace.vinhDu = (h.ace.vinhDu | 0) + (r.vd | 0);
        if (r.dv > 0) { h.danhVong = (h.danhVong | 0) + (r.dv | 0); h.ace.danhVong = h.danhVong; }
        if (kq && kq.tin) kq.tin.push(`Thưởng tầng ${r.tang}:${r.vd ? ` +${r.vd} Vinh Dự` : ""}${r.dv ? `${r.vd ? "," : ""} +${r.dv} Danh Vọng` : ""}.`);
      }
      if (r.tang % 5 === 0) {
        try {
          const km = require("./kinh-mach.js").congKinhMach(h, "aht", r.tang % 10 === 0 ? 2 : 1);
          if (km && km.msg && kq && kq.tin) kq.tin.push(km.msg);
        } catch {}
        try {
          const V = require("./p5-vat.js");
          const them = [], choMon = [];
          const choHoacCat = (k, n, nhan) => {
            try { V.them(h, k, n); them.push(nhan || `${n} ${V.ten(k)}`); }
            catch { choMon.push({ k, n }); }
          };
          choHoacCat("p5:dh:5563", 5, "5 Linh Khí Đan");
          choHoacCat("p5:dh:6873", 5, "5 Bồi Nguyên Đan");
          choHoacCat("p5:dh:5564", 3, "3 Tẩy Tủy Phạt Mạch Đan");
          choHoacCat("p5:dh:6874", 3, "3 Tý Ngọ Địch Hồn Đan");
          choHoacCat("ace:ms:4551", 2, "2 Tinh Hỏa Than");
          if (r.tang % 10 === 0) {
            choHoacCat("p5:dh:5600", 1, "1 Phù Văn Bảo Hạp");
            choHoacCat("ace:ms:4549", 3, "3 Bách Luyện Thành Cương");
          }
          if (r.tang >= 30) {
            choHoacCat("ace:ms:4832", 30, "30 Đại Tinh Ngọc");
            choHoacCat("p5:km:4964", 1, "1 Đại Huyền Nguyên Đan");
            choHoacCat("p5:km:4963", 10, "10 Định Mạch Đan");
            for (let i = 0; i < 2; i++) {
              const ho = 25 + Math.floor(Math.random() * 10), vtLv = 2 + Math.floor(Math.random() * 3);
              const vtK = `ace:ms:${3812 + (ho - 25) * 10 + (vtLv - 1)}`;
              if (N.BY.has(vtK)) choHoacCat(vtK, 1, `1 ${V.ten(vtK)}`);
            }
          }
          if (choMon.length) h.quaCho = [...(Array.isArray(h.quaCho) ? h.quaCho : []), { mon: choMon, luc: Date.now(), he: 1, loi: `Thưởng Anh Hùng Tháp tầng ${r.tang} (túi đầy)` }];
          if (kq && kq.tin) {
            if (them.length) kq.tin.push(`Thưởng mốc tầng ${r.tang}: ${them.join(", ")}.`);
            if (choMon.length) kq.tin.push(`Mốc tầng ${r.tang}: túi đầy, ${choMon.length} phần thưởng vào quà chờ.`);
          }
        } catch {}
      }
      if (tk) { const B = bangTuan(S.tuan); B.ds[khoa(tk, h)] = { tk, ten: h.name, tang: S.tang, giay: S.giay }; ghiBang(); }
    }
    if (r.xong && S.dang) S.dang.ket = { xong: 1 };
  },
  roi(h) {
    const S = tt(h), D = M.dangChung(S.dang);
    if (D && D.P) { if (!D.P.ket && Date.now() >= D.P.bd) { D.P.ket = { thua: 1 }; S.thua++; } M.roiPhong(D.P, D.tk); }
    delete S.dang;
  },
  lam(h, b, tk) {
    if (b.ui) {
      const r = b.viec === "mo" ? {} : K._lam(h, b, tk);
      if (r && r.di) return { ...r, aht: uiData(h, tk) };
      if (r && r.say) return { ...(r.tin ? { tin: r.tin } : {}), msg: boTag(r.say.text), aht: uiData(h, tk) };
      return { ...(r && r.tin ? { tin: r.tin } : {}), ...(r && r.msg ? { msg: r.msg } : {}), aht: uiData(h, tk) };
    }
    if (b.viec === "mo") return { moUi: "aht", aht: uiData(h, tk) };
    return K._lam(h, b, tk);
  },
  _lam(h, b, tk) {
    switch (b.viec) {
      case "thoai": return mo(h, tk);
      case "luat": return luat();
      case "vao": return vao(h, tk, b.thu);
      case "mua": return mua(h);
      case "hang": return hang(h, tk, b.n | 0);
      case "nhanHang": return nhanHang(h, tk);
      case "veBt": { const D = M.dangChung(tt(h).dang); return D && D.P && !D.ket ? { di: { z: C().bai, at: C().vao } } : mo(h, tk); }
      case "ra": return ra(h, false);
      case "chet": return ra(h, true);
      case "xem": return {};
      default: loi("Việc không rõ");
    }
  },
};

function mo(h, tk) {
  const S = tt(h), cf = C(), D = M.dangChung(S.dang), opts = [];
  if (D && !D.ket) opts.push(["Trở lại Anh Hùng Tháp", "veBt"]);
  else if (S.tang < cf.soTang) opts.push([`Khiêu chiến tầng ${S.tang + 1}`, "vao"]);
  if (!conLuot(S, cf) && S.mua < cf.muaToiDa) opts.push([`Mua thêm 1 lần khiêu chiến — ${van(cf.giaThem)}`, "mua"]);
  opts.push(["Bảng xếp hạng tuần này", "hang"], ["Bảng xếp hạng tuần trước", "hang", 1], ["Lĩnh thưởng xếp hạng tuần trước", "nhanHang"], ["Luật Anh Hùng Tháp", "luat"], ["Ta chỉ ghé qua", null]);
  return say(`Anh Hùng Tháp có ${R(cf.soTang + " tầng")}, tầng sau khó hơn tầng trước. Mỗi tầng chỉ có ${R(Math.round(cf.han / 60) + " phút")}. Tuần này ngươi đã qua ${Y(S.tang + "/" + cf.soTang)} tầng (tổng ${Math.floor(S.giay / 60)} phút ${S.giay % 60} giây). Hôm nay còn ${Y(conLuot(S, cf))} lần thất bại được phép.`, opts);
}
const luat = () => { const cf = C(); return say(`Cấp ${R(cf.capVao)} trở lên, một mình vào tháp. Mỗi tầng tối đa ${R(Math.round(cf.han / 60) + " phút")}, hạ hết quái là qua tầng và nhận thưởng ngay; tầng 5, 15, 25… có tinh anh, tầng 10, 20… có thủ lĩnh. Thất bại (hết giờ, tử trận, rời tháp giữa chừng) thì mỗi ngày được thêm ${R(cf.thuaNgay - 1)} lần khiêu chiến tiếp, hết thì mua thêm ở ta. ${R("0 giờ thứ Hai")} đặt lại tiến độ; xếp hạng theo số tầng rồi tới tổng thời gian, ${R("10 người")} đầu tuần trước lĩnh thưởng ở ta.`, [["Quay lại", "mo"], dong]); };
function vao(h, tk, thu) {
  const S = tt(h), cf = C();
  if (!thu) {
    if ((h.lvl | 0) < cf.capVao) return say(`Cần cấp ${R(cf.capVao)} trở lên mới có thể vào Anh Hùng Tháp.`, [dong]);
    const bc = M.banCho(h); if (bc) return say(`Ngươi đang ở trong ${bc}.`, [dong]);
    if (S.tang >= cf.soTang) return say(`Tuần này ngươi đã chinh phục cả ${cf.soTang} tầng. Đợi 0 giờ thứ Hai tháp mở lại.`, [dong]);
    if (!conLuot(S, cf)) return say(`Hôm nay ngươi đã hết lượt khiêu chiến. ${S.mua < cf.muaToiDa ? `Có thể mua thêm 1 lần với giá ${R(van(cf.giaThem))}.` : "Ngày mai hãy quay lại."}`, S.mua < cf.muaToiDa ? [["Mua thêm", "mua"], dong] : [dong]);
  } else { const D = M.dangChung(S.dang); if (D) K.roi(h); }
  const t = Date.now(), n = Math.min(cf.soTang, (thu && thu.tang) | 0 || S.tang + 1), bd = t + (thu && thu.ngay ? 0 : cf.choVao * 1000);
  const P = M.taoPhong(K, { bai: cf.bai, ds: [{ a: tk.ten, ten: h.name, hA: h }], bd, sinh: bd, han: cf.han, ai: n, pha: dotTang(n)[0], buoc: 0 });
  S.dang = { phong: P.id, tk: tk.ten, luc: t };
  if (!thu) S.vaoNgay = N.ngayVN(t); // lần khiêu chiến đầu trong ngày: năng động (hoat-dong-ngay.js)
  M.sinhPha(P);
  return { tin: [`Tiến vào Anh Hùng Tháp — tầng ${n}. Còn ${Math.round((bd - t) / 1000)} giây chuẩn bị, mỗi tầng ${Math.round(cf.han / 60)} phút.`], di: { z: cf.bai, at: cf.vao } };
}
function mua(h) {
  const S = tt(h), cf = C();
  if (S.mua >= cf.muaToiDa) return say("Hôm nay ngươi đã mua đủ số lần.", [dong]);
  if ((h.gold || 0) < cf.giaThem) return say(`Cần ${R(van(cf.giaThem))}.`, [["Quay lại", "mo"], dong]);
  h.gold -= cf.giaThem; S.mua++;
  return { tin: [`Mua thêm 1 lần khiêu chiến Anh Hùng Tháp (${van(cf.giaThem)}).`], ...mo(h) };
}
function hang(h, tk, truoc) {
  const tuan = M.tuanVN(Date.now() - (truoc ? 7 * 864e5 : 0)), L = xep(bangTuan(tuan)).slice(0, 10);
  const dongs = L.map(([k, x], i) => `${i + 1}. ${x.ten} — tầng ${x.tang} (${Math.floor(x.giay / 60)}:${String(x.giay % 60).padStart(2, "0")})${k === khoa(tk.ten, h) ? " ← ngươi" : ""}`);
  return say(`${truoc ? "Tuần trước" : "Tuần này"} (từ ${tuan}):<enter>${dongs.length ? dongs.join("<enter>") : "Chưa có ai vượt tầng nào."}`, [["Quay lại", "mo"], dong]);
}
function nhanHang(h, tk) {
  const cf = C(), tuan = M.tuanVN(Date.now() - 7 * 864e5), B = bangTuan(tuan), L = xep(B), k = khoa(tk.ten, h), i = L.findIndex((x) => x[0] === k);
  if (i < 0 || i >= 10) return say("Tuần trước ngươi không nằm trong 10 người đứng đầu Anh Hùng Tháp.", [["Quay lại", "mo"], dong]);
  if (B.nhan.includes(k)) return say("Ngươi đã lĩnh thưởng xếp hạng tuần trước rồi.", [["Quay lại", "mo"], dong]);
  const T = cf.hang[Math.min(i, cf.hang.length - 1)] || {};
  B.nhan.push(k); ghiBang();
  try { require("./p5.js").phat(h, "aht", { hang: i + 1 }); } catch {} // phần 5: thành tựu xếp hạng tuần
  if (T.xu > 0) h.xu = (h.xu | 0) + T.xu;
  let len = 0; if (T.kn > 0) { h.exp = (h.exp || 0) + T.kn; len = N.lenCap(h); }
  return { tin: [`Thưởng hạng ${i + 1} Anh Hùng Tháp tuần trước: ${[T.xu ? `${T.xu} Xu` : "", T.kn ? `${soVn(T.kn)} kinh nghiệm` : ""].filter(Boolean).join(", ")}${len ? ` — lên ${len} cấp` : ""}.`], ...mo(h, tk) };
}
function ra(h, chet) {
  const S = tt(h), cf = C(), D = M.dangChung(S.dang), ve = { z: cf.ve.z, at: cf.ve.at };
  if (!D) return { di: chet ? { ...ve, hoiSinh: 1 } : ve };
  const tin = chet ? [`Tử trận — khiêu chiến tầng ${D.P ? D.P.ai : ""} Anh Hùng Tháp thất bại.`] : D.ket && D.ket.xong ? ["Rời Anh Hùng Tháp."] : ["Đã rời Anh Hùng Tháp."];
  K.roi(h);
  return { tin, di: chet ? { ...ve, hoiSinh: 1 } : ve };
}

// công cụ thử: { viec: "vao", tang } | "xong" | "datLai" | "ra"
function dev(h, b, tk) {
  const S = tt(h), D = M.dangChung(S.dang), P = D && D.P; let r = {};
  switch (b.viec) {
    case "vao": r = vao(h, tk, { tang: b.tang | 0 || 1, ngay: 1 }); break;
    case "xong": if (P && !P.ket) { const d0 = P.dot; for (const m of [...P.q.values()]) if (m.mau > 0 && P.dot === d0) M.quaiChetP(P, m); r = { tin: ["Anh Hùng Tháp (thử): hạ hết đợt"] }; } break;
    case "datLai": S.tang = 0; S.giay = 0; S.thua = 0; S.mua = 0; r = { tin: ["Anh Hùng Tháp (thử): tiến độ tuần + lượt hôm nay về 0"] }; break;
    case "ra": K.roi(h); r = { tin: ["Anh Hùng Tháp (thử): rời tháp"], di: { z: C().ve.z, at: C().ve.at } }; break;
    default: break;
  }
  return { ...r, dev: { aht: K.tomTat(h) } };
}

M.dangKy(K);
module.exports = { K, dev, tt, get CF() { return C(); }, _thu: { BANG: () => BANG, xep, bangTuan } };
