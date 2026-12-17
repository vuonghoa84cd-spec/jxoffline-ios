// Viêm Đế Bảo Tàng (anh Khoai 11/12/2026: "đồng ý làm 10 thứ bạn đề xuất" — mục 9, làm lại phần bản chia sẻ đã gỡ). Luật theo script máy chủ
// JX 9.0 (D:\4. GAMES\VLTKOFFLINE\JX9-WSL\jxser_v9.tar.gz — server1/script/missions/yandibaozang/: head.lua, npc.lua, npc_death.lua,
// player_death.lua, npc/yandibaozang_main.lua, item/yandimibao.lua). Bản đồ / chỗ đứng / mẫu quái: assets/data/viem-de.json (đã dựng sẵn).
//   - NPC Bình Bình cô nương (Biện Kinh): đội trưởng báo danh cả đội (1..toiDa người — client 4..6, máy chủ mình cho đi ít người hơn theo
//     doi.toiThieu). Mỗi người nộp 1 Anh Hùng Thiếp (tính lượt: ngày 4, tuần 10) HOẶC 1 Viêm Đế Lệnh (không tính lượt, kinh nghiệm boss ×2).
//   - Mỗi đội 1 bảo tàng riêng (bãi 853, lọc người cùng phòng như Vượt Ải), đi 1 trong 3 đường. 10 ải: mỗi ải soDe đệ tử 1 phái (thứ tự 10 phái
//     tráo mỗi lượt) -> hạ hết thì ra boss phái đó (ải 3 / 6 thêm boss Nộ) -> hạ hết boss là qua ải: kinh nghiệm, ải chẵn +1 Viêm Đế Bí Bảo,
//     boss rơi Hình nhân (50 %) + Ngũ Hoa Ngọc Lộ Hoàn. Qua ải 10 -> 4 boss Nộ ở trung tâm (mỗi con kinh nghiệm, chắc chắn Hình nhân) -> hạ hết,
//     10 giây sau ra Lương Mi Nhi -> hạ: 20 triệu kinh nghiệm, Bảo rương đồ xanh, Bí Bảo, cả đội quay Xu, báo cả máy chủ.
//   - 30 phút (YDBZ_LIMIT_FINISH). Tử trận: có Hình nhân -> mất 1 cái, hồi sinh ở đầu đường; không có -> về Biện Kinh, rời bảo tàng.
//     Rời bảo tàng (về, thoát game quá 45 giây…) là mất mọi Hình nhân trong hành trang.
//   - Viêm Đế Bí Bảo (do.js dungVat "biBaoVd" -> moBiBao): Chìa Khóa Như Ý / Chìa khóa vàng, bốc 1 dòng kinh nghiệm theo trọng số (yandimibao.lua).
// Phòng tổ đội làm như Vượt Ải tổ đội (vuot-ai.js — quái chung: máy chủ giữ máu, máy "chủ bãi" chọn mục tiêu, kênh tức thời "vd" / "vdh" /
// "vdt", nhịp b.vdd), trình duyệt: src/game/viemde.js (VdDoi = vadoi.js taoDoi). Giữ phòng qua khởi động lại máy chủ (giu-phong.js "vd").
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const DL = require("./du-lieu.js");
const WS = require("./ws.js");
const TG = () => require("./the-gioi.js");
const TDOI = () => require("./to-doi.js");
const MT = require("./mau-tin.js");

const N = DO.NOI, loi = N.loi;
const VD = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/viem-de.json"), "utf8")); } catch { return null; } })();

// ---------- cấu hình (cau-hinh.json viemDe — F10 sửa được; số mặc định theo script JX 9.0) ----------
const GOC = {
  capVao: 90, luotNgay: 4, luotTuan: 10, han: 1800, chuanBi: 15, nghi: 3, choCuoi: 10, soDe: 60, vangGiay: 45, stGiay: 10000000,
  ve: "ms:1604", lenh: "ms:1617", hinhNhan: "ms:1605", biBao: "ms:2805", chiaNhuY: "ms:2744", chiaVang: "ms:30191",
  // Bình Bình cô nương bán (tien = lượng, xu = Xu)
  ban: [{ k: "ms:1604", tien: 300000 }, { k: "ms:2744", tien: 500000 }, { k: "ms:1617", xu: 5 }, { k: "ms:30191", xu: 2 }],
  kn: { capGoc: 0, boss: 600000, noAi: 300000, no: 300000, cuoi: 20000000, lenh: 2 },
  biBaoAi: [2, 4, 6, 8, 10], biBaoCuoi: 1, ruongXanh: 3,
  ngaHoa: { k: "potion:15", boss: 15, no: 30 }, hinhNhanTl: { boss: 0.5, no: 1 },
  doi: { toiThieu: 1, toiDa: 6, goc: 2, them: 0.5, xuTl: 0.05, xu: 3 },
  // chỉ số quái theo quái bãi luyện công cùng cấp (do.js quaiCap) × hệ số từng loại
  quai: { de: { mau: 1, st: 1 }, boss: { mau: 60, st: 1.6 }, noAi: { mau: 80, st: 1.8 }, no: { mau: 100, st: 2 }, cuoi: { mau: 300, st: 2.5 } },
  moKhoa: {
    nhuY: [[1000000, 52], [2000000, 30], [3000000, 10], [4000000, 5], [5000000, 3]],
    vang: [[2000000, 30], [4000000, 15], [5000000, 10], [6000000, 5], [8000000, 4], [10000000, 2]],
  },
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
// đọc mỗi lần dùng (F10 sửa là ăn ngay)
const C = () => tron(GOC, N.CFG.viemDe || {});

const MOC_DOI = 3;
const hsDoi = (n) => { const D = C().doi; return Math.max(0.5, (+D.goc || 2) + (+D.them || 0) * (n - MOC_DOI)); };
const say = (text, opts) => ({ say: { text, opts } });
const dong = ["Đóng", null];
const R = (t) => `<color=red>${t}<color>`, Y = (t) => `<color=yellow>${t}<color>`;
const soVn = (n) => Math.round(n).toLocaleString("vi-VN");
const van = (n) => (n % 10000 ? `${soVn(n)} lượng` : `${n / 10000} vạn lượng`);
const tenMon = (k) => { const x = N.BY.get(k); return x ? String(x.n || k).trim() : k; };
const TEN = "Bình Bình cô nương";

// ---------- túi ----------
// cùng một món có 2 mã (Node "ms:2744" và ACE "ace:ms:2744"; Chìa khóa vàng ms:30191 = ace:ms:30106): đếm / trừ theo mọi mã trùng tên
// (anh Khoai 14/12: có Chìa Khóa mà không mở được Viêm Đế Bí Bảo — túi giữ mã ace:)
const _cung = new Map();
const tenChuan = (x) => String((x && x.n) || "").trim().toLowerCase().normalize("NFC");
function cungLoai(k) {
  let s = _cung.get(k); if (s) return s;
  s = new Set([k]); const goc = N.BY.get(k), t = tenChuan(goc);
  if (t && /^(ace:)?ms:/.test(k)) for (const [kk, x] of N.BY) if (/^(ace:)?ms:/.test(kk) && tenChuan(x) === t) s.add(kk);
  _cung.set(k, s); return s;
}
const demMon = (h, k) => { const s = cungLoai(k); return (h.bag || []).filter((o) => s.has(o.k)).reduce((t, o) => t + (o.n || 1), 0); };
function boMon(h, k, n) {
  const s = cungLoai(k);
  for (const o of (h.bag || []).filter((x) => s.has(x.k))) {
    if (n <= 0) break;
    const m = Math.min(n, o.n || 1); n -= m; o.n = (o.n || 1) - m;
    if (o.n <= 0) h.bag.splice(h.bag.indexOf(o), 1);
  }
  return n <= 0;
}
const boHet = (h, k) => boMon(h, k, demMon(h, k));
// vào túi; đầy thì hàng chờ quà (nhịp api.js tự nhận khi có chỗ)
function choVaoTui(h, k, n, loiCau) {
  const x = N.BY.get(k); if (!x || !(n > 0)) return false;
  try { N.themChong(h, x, n); return true; }
  catch { h.quaCho = [...(Array.isArray(h.quaCho) ? h.quaCho : []), { mon: [{ k, n }], luc: Date.now(), he: 1, loi: loiCau || "Viêm Đế Bảo Tàng (hành trang đầy lúc nhận)" }]; return false; }
}

// ---------- lượt ngày / tuần (giờ Việt Nam; tuần bắt đầu thứ Hai) ----------
const tuanVN = (t) => { const d = new Date(Date.parse(N.ngayVN(t) + "T00:00:00Z")); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
function tt(h) {
  const S = (h.viemDe = h.viemDe && typeof h.viemDe === "object" ? h.viemDe : {}), t = Date.now(), ngay = N.ngayVN(t), tuan = tuanVN(t);
  if (S.ngay !== ngay) { S.ngay = ngay; S.luot = 0; }
  if (S.tuan !== tuan) { S.tuan = tuan; S.luotTuan = 0; }
  S.luot |= 0; S.luotTuan |= 0;
  return S;
}

// ---------- phòng ----------
// P = { id, bai, duong, thu[10] (thứ tự 10 phái), bd (lúc ra quái), luc, han, ai (1..10), pha ("de" | "boss" | "no" | "cuoi"), dot (đợt quái — uid / 1000),
//   sinh (lúc ra đợt hiện tại), ket, truong, tv: [{ tk, ten, lenh }], trong: Set, chu, an, q: Map(uid -> con), vt, dan, ack, han_: Map, vang, specV, daSpec, hs }
const PHONG = new Map(), PHONG_TK = new Map(), CHO = new Map(), DI = new Map();
let soPhong = 0;
const doiCua = (ten) => { const d = ten ? TDOI().thanhVien(ten) : null; return d && d.tv.length > 1 ? d : null; };
const tvSo = (P, tk) => P.tv.findIndex((x) => x.tk === tk);
const tenTv = (P, tk) => { const x = P.tv.find((v) => v.tk === tk); return x ? x.ten : null; };
const choThuong = (tk, r) => { const L = CHO.get(tk) || []; L.push(r); if (L.length > 400) L.shift(); CHO.set(tk, L); };
const guiKhac = (P, tk, obj) => { for (const a of P.trong) if (a !== tk) WS.guiTk(a, obj); };
const trao = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const DUONG = (P) => VD.duong[P.duong];
const lv = () => VD.lv | 0 || 95;

// ---------- kịch bản phòng khác dùng chung bộ máy phòng này (anh Khoai 11/12/2026: Anh Hùng Tháp — anh-hung-thap.js, Ngũ Hành Trận — ngu-hanh-tran.js) ----------
// K = { ten ("aht" | "nht"), tde (tên hiện), bai (bãi), kind (map.json), dang(h) -> { phong, tk, luc, ket? } | null, sinh(P) (ra quái đợt P.dot), chet(P, m),
//   het(P) (hết quái đợt), tt(P) -> { tde, nhan, ai, tong, ... } (gửi kèm trạng thái phòng), nhan(h, r, kq) (thưởng chờ có r.kb), lam(h, b, tk), roi(h),
//   heSo?(P, tk) (hệ số sát thương người đó), hetGio?(P) }
const KB = new Map();
const KBP = (P) => (P && P.kb && P.kb !== "vd" ? KB.get(P.kb) || null : null);
const KINDS = new Set(["viêm đế"]);
function dangKy(K) { KB.set(K.ten, K); if (K.kind) KINDS.add(K.kind); }
// chỉ số quái cấp lvq × hệ số máu / sát thương (theo quái bãi luyện công cùng cấp — do.js quaiCap)
function chiSoLv(lvq, kMau, kSt) {
  const R0 = DO.quaiCap(lvq), t = R0 && R0.t;
  return { mau: Math.max(1, Math.round((t ? t.mau : 11000) * (+kMau || 1))), st: (t ? [t.stThap, t.satThuong] : [600, 900]).map((v) => Math.max(1, Math.round(v * (+kSt || 1)))),
    ar: Math.max(1, Math.round(t ? t.chinhXac : 1500)), def: Math.max(1, Math.round(t ? t.neTranh : 300)) };
}
// thêm 1 con vào đợt hiện tại: o = { tpl, lv, he, ten, loai, boss, x, y, mau, st, ar, def }
function themQ(P, i, o) {
  const uid = P.dot * 1000 + i;
  P.q.set(uid, { uid, tpl: o.tpl, lv: o.lv | 0 || 1, he: o.he >= 0 ? o.he : Math.floor(Math.random() * 5), ten: o.ten || "", mau: o.mau, mauMax: o.mau, boss: o.boss ? 1 : 0, loai: o.loai || "de",
    x: Math.round(o.x), y: Math.round(o.y), st: o.st, ar: o.ar, def: o.def });
  return uid;
}
// dựng phòng mới cho kịch bản K: o = { bai, ds: [{ a, ten, hA }], han, bd, hs, ...thêm }
function taoPhong(K, o) {
  const t = Date.now(), { ds, ...them } = o;
  const P = { id: ++soPhong, kb: K.ten, duong: 0, thu: [], luc: t, ai: 1, pha: "de", dot: 0, sinh: o.bd, ket: null, truong: { ten: ds[0] && ds[0].ten }, hs: 1,
    tv: [], trong: new Set(), chu: null, an: new Set(), q: new Map(), vt: new Map(), dan: new Map(), ack: new Map(), han_: new Map(), vang: new Map(), specV: 0, daSpec: new Map(),
    doi: true, gap: false, guiLuc: 0, ...them };
  for (const x of ds) { P.tv.push({ tk: x.a, ten: x.ten, lenh: 0, he: x.hA ? x.hA.series | 0 : -1 }); P.trong.add(x.a); PHONG_TK.set(x.a, P.id); if (x.hA) nhanCho(x.hA, x.a); }
  PHONG.set(P.id, P);
  return P;
}

// chỉ số 1 con theo loại (de | boss | noAi | no | cuoi): máu, sát thương, chính xác, né tránh
function chiSo(P, loai) {
  const Q = (C().quai || {})[loai] || { mau: 1, st: 1 }, R0 = DO.quaiCap(lv()), t = R0 && R0.t;
  const mau = (t ? t.mau : 11000) * (+Q.mau || 1) * (P.hs || 1);
  const st = t ? [t.stThap, t.satThuong] : [600, 900];
  return { mau: Math.max(1, Math.round(mau)), st: st.map((v) => Math.max(1, Math.round(v * (+Q.st || 1)))), ar: Math.max(1, Math.round(t ? t.chinhXac : 1500)), def: Math.max(1, Math.round(t ? t.neTranh : 300)) };
}
function themCon(P, i, tpl, ten, he, loai, x, y) {
  const s = chiSo(P, loai), uid = P.dot * 1000 + i;
  P.q.set(uid, { uid, tpl, lv: lv(), he: he >= 0 ? he : Math.floor(Math.random() * 5), ten, mau: s.mau, mauMax: s.mau, boss: loai === "de" ? 0 : 1, loai, x: Math.round(x), y: Math.round(y), st: s.st, ar: s.ar, def: s.def });
}
// ra đợt quái của P.pha / P.ai
function sinhPha(P) {
  P.dot = (P.dot | 0) + 1; P.q = new Map(); P.vt = new Map(); P.dan = new Map(); P.specV = (P.specV | 0) + 1; P.doi = true; P.gap = true;
  const K = KBP(P); if (K) return K.sinh(P);
  const D = DUONG(P), A = D && D.ai[P.ai - 1], mon = VD.mon[P.thu[P.ai - 1]], lech = () => (Math.random() - 0.5) * 60;
  if (P.pha === "de") {
    const cho = A.cho, n = Math.max(1, C().soDe | 0);
    for (let i = 0; i < n; i++) { const c = cho[i % cho.length]; themCon(P, i, mon[0], mon[1], -1, "de", c[0] + (i >= cho.length ? lech() : 0), c[1] + (i >= cho.length ? lech() : 0)); }
  } else if (P.pha === "boss") {
    themCon(P, 0, mon[2], mon[3], mon[4], "boss", A.tam[0], A.tam[1]);
    const na = (VD.noAi[String(P.duong + 1)] || {})[String(P.ai)];
    if (na) themCon(P, 1, na[0], na[1], na[2], "noAi", A.tam[0] + 90, A.tam[1] + 40);
  } else if (P.pha === "no") {
    const cho = trao(VD.trungTam).slice(0, VD.no.length);
    VD.no.forEach((b, i) => themCon(P, i, b[0], b[1], b[2], "no", cho[i][0], cho[i][1]));
  } else if (P.pha === "cuoi") {
    const c = VD.cuoi; themCon(P, 0, c[0], c[1], c[2], "cuoi", VD.cuoiAt[0], VD.cuoiAt[1]);
  }
}
function trangThaiP(P, tk, full, dan) {
  return { id: P.id, bai: P.bai, bd: P.bd, han: P.han, ai: P.ai, tong: 10, loai: P.pha, dot: P.dot, sinh: P.sinh, ket: P.ket || null, sv: P.specV, duong: P.duong,
    chu: tenTv(P, P.chu), tv: P.tv.map((x) => [x.ten, P.trong.has(x.tk) ? 1 : 0]), hp: [...P.q.values()].map((m) => [m.uid, Math.max(0, Math.ceil(m.mau))]),
    dan: dan || [], ack: P.ack.get(tk) || 0, gio: Date.now(), hs: 1, lenh: (P.tv.find((x) => x.tk === tk) || {}).lenh ? 1 : 0,
    ten: KBP(P) ? "" : VD.mon[P.thu[Math.min(9, P.ai - 1)]][1].replace(/^(Môn đệ|Đệ tử|Đệ t\?)\s*/i, ""), kb: P.kb || "vd", ...(KBP(P) ? KBP(P).tt(P) : {}),
    ...(full ? { q: [...P.q.values()].map((m) => [m.uid, m.tpl, m.lv, m.he, m.ten, m.mauMax, m.x, m.y, m.boss, m.st[0], m.st[1], m.ar, m.def, 0, m.hinh || "", m.dung ? 1 : 0]), vt: [...P.vt].map(([u, v]) => [u, ...v]) } : {}) };
}
function phatP(P) {
  P.guiLuc = Date.now(); P.doi = false; P.gap = false;
  const dan = [...P.dan]; P.dan.clear();
  for (const tk of P.trong) {
    const kn = WS.cua(tk); if (!kn) continue;
    const full = P.daSpec.get(tk) !== P.specV;
    if (full) P.daSpec.set(tk, P.specV);
    kn.gui({ t: "vd", p: trangThaiP(P, tk, full, dan) });
  }
}
function xoaPhong(P) { PHONG.delete(P.id); for (const x of P.tv) if (PHONG_TK.get(x.tk) === P.id) PHONG_TK.delete(x.tk); }
function roiPhong(P, tk) { if (!P.trong.delete(tk)) return; PHONG_TK.delete(tk); P.doi = true; if (!P.trong.size) xoaPhong(P); }
function chonChu(P) {
  const ok = P.tv.map((x) => x.tk).filter((a) => { const k = WS.cua(a); return P.trong.has(a) && k && k.zone === P.bai; });
  const moi = ok.find((a) => !P.an.has(a)) || ok[0] || null;
  if (moi !== P.chu) { P.chu = moi; P.doi = true; }
}
// kinh nghiệm theo cấp (kn.capGoc > 0: × cấp / capGoc, 0,5..2)
const knCap = (h, kn) => { const g = +C().kn.capGoc || 0; return g > 0 && h ? Math.round(kn * Math.max(0.5, Math.min(2, (h.lvl || 1) / g))) : kn; };
// con chết: đồ rơi, Hình nhân, kinh nghiệm boss; hết đợt -> đợt sau
function quaiChetP(P, m) {
  m.mau = 0; P.gap = true; P.doi = true;
  const K = KBP(P); if (K) { K.chet(P, m); if (!P.ket && ![...P.q.values()].some((c) => c.mau > 0)) K.het(P); return; }
  const v = P.vt.get(m.uid), x = v ? v[0] : m.x, y = v ? v[1] : m.y, cf = C();
  if (m.loai !== "de") {
    const ngoai = m.loai === "no" || m.loai === "cuoi" ? "no" : "boss";
    const nh = m.loai === "noAi" ? "boss" : ngoai;
    const knLoai = m.loai === "noAi" ? cf.kn.noAi : m.loai === "no" ? cf.kn.no : m.loai === "boss" ? cf.kn.boss : 0;
    // Hình nhân: 1 người trong đội may mắn nhận (YDBZ_DiceDice)
    if (m.loai !== "cuoi" && Math.random() < (+cf.hinhNhanTl[nh] || 0)) {
      const ds = [...P.trong]; const tk = ds[Math.floor(Math.random() * ds.length)];
      if (tk) choThuong(tk, { hn: 1, tinDoi: `${tenTv(P, tk)} nhận được ${tenMon(cf.hinhNhan)}.` });
    }
    const ng = m.loai === "cuoi" ? 0 : +(cf.ngaHoa[nh] || 0) | 0;
    for (const tk of P.trong) {
      const tv = P.tv.find((a) => a.tk === tk) || {}, lenh = tv.lenh ? +cf.kn.lenh || 1 : 1;
      const r = { z: P.bai, x, y };
      if (knLoai > 0) { r.kn = Math.round(knLoai * lenh); r.tin = [`${lenh > 1 ? "[Viêm Đế Lệnh có hiệu lực] " : ""}Tổ đội đã hạ ${m.ten}, nhận được ${soVn(r.kn)} kinh nghiệm.`]; r.knCap = 1; }
      if (ng > 0 && cf.ngaHoa.k && N.BY.has(cf.ngaHoa.k)) r.mon = [{ k: cf.ngaHoa.k, n: Math.max(1, Math.round(ng / Math.max(1, P.trong.size))) }];
      if (r.kn || r.mon) choThuong(tk, r);
      choThuong(tk, { xsk: [["vd", { boss: 1, ten: m.ten }]] }); // phần 5: thành tựu hạ từng boss Viêm Đế
    }
  }
  if ([...P.q.values()].some((c) => c.mau > 0)) return;
  // hết đợt
  if (P.pha === "de") { P.pha = "boss"; P.sinh = Date.now() + cf.nghi * 1000; sinhPha(P); return; }
  if (P.pha === "boss") {
    const biBao = (cf.biBaoAi || []).includes(P.ai) ? 1 : 0;
    for (const tk of P.trong) choThuong(tk, { xsk: [["vd", { ai: P.ai }]], tin: [`Tổ đội đã thành công vượt ải thứ ${P.ai}.${P.ai === 10 ? " Tiến vào nơi sâu nhất của sơn động." : ""}`], ...(biBao ? { bb: 1 } : {}) });
    if (P.ai < 10) { P.ai++; P.pha = "de"; P.sinh = Date.now() + cf.nghi * 1000; sinhPha(P); return; }
    P.pha = "no"; P.sinh = Date.now() + cf.nghi * 1000; sinhPha(P); return;
  }
  if (P.pha === "no") {
    for (const tk of P.trong) choThuong(tk, { tin: [`Đã hạ cả ${VD.no.length} boss Nộ! ${cf.choCuoi} giây nữa ${VD.cuoi[1]} sẽ xuất hiện.`] });
    P.pha = "cuoi"; P.sinh = Date.now() + cf.choCuoi * 1000; sinhPha(P); return;
  }
  if (P.pha === "cuoi") xongP(P);
}
function xongP(P) {
  const cf = C(), giay = Math.floor((Date.now() - P.bd) / 1000), n = P.tv.length;
  P.ket = { xong: 1, giay }; P.doi = true;
  const xuBonus = cf.doi.xu | 0, trungXu = xuBonus > 0 && n > 1 && Math.random() < Math.max(0, (+cf.doi.xuTl || 0) * (n - 1));
  const xuSolo = 8 + (trungXu ? xuBonus : 0);
  for (const tk of P.trong) {
    const tv = P.tv.find((a) => a.tk === tk) || {}, lenh = tv.lenh ? +cf.kn.lenh || 1 : 1;
    const knBase = Math.round(Math.max(60000000, cf.kn.cuoi | 0) * lenh);
    choThuong(tk, { xsk: [["vd", { xong: 1, giay }]], kn: knBase, knCap: 1, knPct: 0.15 * lenh, ket: P.ket, phong: P.id, rx: cf.ruongXanh | 0, bb: cf.biBaoCuoi | 0, xu: xuSolo, xuCong: 1, vd: 100, dv: 80,
      tin: [`Chúc mừng hoàn thành vượt ải Viêm Đế, thu được ${soVn(knBase)} kinh nghiệm và ${xuSolo} Xu.`] });
  }
  TG().thongBao(`Chúc mừng tổ đội ${MT.ten(P.truong.ten)} đã vượt ải Viêm Đế thành công (${Math.floor(giay / 60)} phút ${giay % 60} giây), thu được phần thưởng vô cùng quý giá.${trungXu ? ` Cả đội may mắn nhận thêm ${MT.thuong(xuBonus + " Xu")} mỗi người!` : ""}`);
}
const QT_ = (tk) => { try { return require("./bao-mat.js").qtMo(tk); } catch { return false; } };
function danhP(tk, tin) {
  const P = PHONG.get(PHONG_TK.get(tk)); if (!P || !tin || typeof tin !== "object") return;
  const s = Math.floor(+tin.s || 0); if (s > (P.ack.get(tk) || 0)) { P.ack.set(tk, s); P.doi = true; }
  const t = Date.now(), p = TG().dangChoi(tk), cf = C();
  if (P.ket || !P.trong.has(tk) || t < P.sinh || !p || p.zone !== P.bai) return;
  const H = P.han_.get(tk) || { han: cf.stGiay * 3, luc: t }, so = tvSo(P, tk);
  H.han = Math.min(cf.stGiay * 3, H.han + ((t - H.luc) / 1000) * cf.stGiay); H.luc = t; P.han_.set(tk, H);
  if (QT_(tk)) H.han = Infinity;
  const dot0 = P.dot, K = KBP(P), hs = K && K.heSo ? K.heSo(P, tk) : 1;
  for (const r of Array.isArray(tin.d) ? tin.d.slice(0, 120) : []) {
    if (P.dot !== dot0) break;
    const m = Array.isArray(r) && P.q.get(r[0] | 0), v = Math.floor((+r[1] || 0) * hs);
    if (!m || m.mau <= 0 || !(v > 0)) continue;
    const nhan = Math.min(v, H.han, m.mau); if (!(nhan > 0)) continue;
    H.han -= nhan; m.mau -= nhan; P.dan.set(m.uid, so); P.doi = true;
    if (m.mau <= 0) quaiChetP(P, m);
  }
  const st = (Array.isArray(tin.st) ? tin.st.slice(0, 60) : []).filter((r) => Array.isArray(r) && P.q.has(r[0] | 0))
    .map((r) => [r[0] | 0, Math.max(0, Math.min(30000, r[1] | 0)), Math.max(0, Math.min(30000, r[2] | 0))]);
  if (st.length) guiKhac(P, tk, { t: "vdt", st });
}

// ---------- hội thoại Bình Bình cô nương ----------
function dangChung(D) {
  if (!D) return null;
  const P = PHONG.get(D.phong), trong = !!P && P.trong.has(D.tk);
  return { ...D, P: trong ? P : null, ket: trong ? P.ket : D.ket || { thua: 1 } };
}
const dangCua = (h) => dangChung(h.viemDe && h.viemDe.dang);
// đang trong phòng của kịch bản khác -> [K, D] | null
function dangKhac(h) { for (const K of KB.values()) { const D = dangChung(K.dang(h)); if (D) return [K, D]; } return null; }
// đang ở phòng nào chưa xong (chặn vào 2 phòng cùng lúc) -> tên hoạt động | null
function banCho(h) {
  const D = dangCua(h); if (D && !D.ket) return "bảo tàng Viêm Đế";
  const k = dangKhac(h); return k && !k[1].ket ? k[0].tde : null;
}
function mo(h) {
  if (!VD) return { talk: ["Bảo tàng Viêm Đế chưa mở."] };
  const D = dangCua(h), S = tt(h), cf = C();
  const opts = [];
  if (D && !D.ket) opts.push(["Trở lại bảo tàng", "veBt"]);
  else opts.push(["Báo danh tham gia", "hoi"]);
  opts.push(["Xem tình hình tổ đội", "xemDoi"], ["Mua vật phẩm bảo tàng", "cuaHang"], ["Nguồn gốc bảo tàng Viêm Đế", "nguon"], [" Nhân tiện ghé qua thôi", null]);
  return say(`Cách chơi vượt ải mới, nội dung mới, boss mới, bản đồ mới, vô vàn kỳ trân dị bảo, chỉ có tại bảo tàng Viêm Đế! Tổ đội từ ${R(cf.doi.toiThieu + " người")} tới ${R(cf.doi.toiDa + " người")}, cấp ${R(cf.capVao)} trở lên, mỗi người mang ${Y(tenMon(cf.ve))} hoặc ${Y(tenMon(cf.lenh))}. Hôm nay ngươi đã đi ${Y(S.luot + "/" + cf.luotNgay)} lần, tuần này ${Y(S.luotTuan + "/" + cf.luotTuan)} lần (dùng ${tenMon(cf.lenh)} không tính lượt).`, opts);
}
const nguon = () => say(`Tương truyền trong núi sâu có kho báu của Viêm Đế, được đệ tử thập đại môn phái canh giữ. Vượt qua ${R("10 ải")} — mỗi ải hạ hết đệ tử rồi tới thủ lĩnh — sẽ gặp ${R("4 cao thủ Nộ khí")} trấn giữ trung tâm, cuối cùng là ${R(VD.cuoi[1])}. Thời gian ${R(C().han / 60 + " phút")}. Tử trận mà có ${Y(tenMon(C().hinhNhan))} thì được hồi sinh ở nơi xuất phát; rời bảo tàng thì Hình nhân mất hết. Qua ải chẵn được ${Y(tenMon(C().biBao))}, mở bằng Chìa Khóa Như Ý hoặc Chìa khóa vàng.`, [["Quay lại", "mo"], dong]);
function cuaHang() {
  const ds = C().ban.filter((b) => N.BY.has(b.k));
  return say("Đại hiệp muốn mua gì?", [...ds.map((b, i) => [`${tenMon(b.k)} — ${b.xu ? `${b.xu} Xu` : van(b.tien | 0)}`, "mua", i]), ["Quay lại", "mo"], dong]);
}
function mua(h, i) {
  const b = C().ban.filter((x) => N.BY.has(x.k))[i | 0]; if (!b) return cuaHang();
  if (b.xu) { if ((h.xu | 0) < b.xu) return say(`Cần ${R(b.xu + " Xu")} (đang có ${h.xu | 0}).`, [["Quay lại", "cuaHang"], dong]); }
  else if ((h.gold || 0) < (b.tien | 0)) return say(`Cần ${R(van(b.tien | 0))}.`, [["Quay lại", "cuaHang"], dong]);
  N.themChong(h, N.BY.get(b.k), 1);
  if (b.xu) h.xu = (h.xu | 0) - b.xu; else h.gold -= b.tien | 0;
  return { tin: [`Mua 1 ${tenMon(b.k)}.`], ...cuaHang() };
}
// xét 1 thành viên -> câu lỗi | null; trả loại vé dùng ("lenh" | "ve")
function xetTv(hA, ten) {
  const cf = C(), S = tt(hA), D = dangCua(hA);
  if ((hA.lvl | 0) < cf.capVao) return [`Trong đội ngũ người chơi ${Y(ten)} đẳng cấp không đạt ${R(cf.capVao)}, không thể tham gia hoạt động.`];
  const bc = banCho(hA); if (bc) return [`Thành viên ${Y(ten)} đang ở trong ${bc}.`];
  if (demMon(hA, cf.lenh) > 0) return [null, "lenh"];
  if (S.luotTuan >= cf.luotTuan) return [`Trong đội ngũ người chơi ${Y(ten)} đã đến mức giới hạn tham gia trong tuần.`];
  if (S.luot >= cf.luotNgay) return [`Trong đội ngũ người chơi ${Y(ten)} đã đến mức giới hạn tham gia trong ngày.`];
  if (demMon(hA, cf.ve) < 1) return [`${Y(ten)} không mang theo ${R(tenMon(cf.ve))}.`];
  return [null, "ve"];
}
function dsDoi(h, tk) {
  const T = doiCua(tk && tk.ten), ds = [];
  for (const a of T ? T.tv : [tk.ten]) {
    const p = TG().dangChoi(a), tkA = a === tk.ten ? tk : DL.docTk(a);
    const hA = a === tk.ten ? h : p && tkA ? tkA.nv.find((x) => x && x.name === p.name) || null : null;
    ds.push({ a, tkA, hA, ten: (p && p.name) || (hA && hA.name) || a, p });
  }
  return { T, ds };
}
function hoi(h, tk, xem) {
  const cf = C(), { T, ds } = dsDoi(h, tk), n = ds.length;
  if (T && T.truong !== tk.ten && !xem) return say(`Cần phải là ${R("đội trưởng")} mới có thể báo danh tham gia bảo tàng Viêm Đế.`, [dong]);
  if (n < cf.doi.toiThieu || n > cf.doi.toiDa) return say(`Tổ đội tham gia bảo tàng Viêm Đế cần ít nhất ${R(cf.doi.toiThieu)} người và không thể vượt quá ${R(cf.doi.toiDa)} người.`, [dong]);
  const loiDs = [];
  for (const x of ds) {
    if (!x.hA || (x.a !== tk.ten && !x.p)) { loiDs.push(`Thành viên ${Y(x.ten)} không ở trong game.`); continue; }
    const [l, loai] = xetTv(x.hA, x.ten); if (l) loiDs.push(l); else x.loai = loai;
  }
  if (loiDs.length) return say(loiDs.join("<enter>"), [dong]);
  if (xem) return { talk: ["Tổ đội của các hạ phù hợp với điều kiện tiến vào bảo tàng Viêm Đế."] };
  const lenh = ds.filter((x) => x.loai === "lenh").length;
  return say(`Tổ đội ${Y(n + " người")} sẽ vào bảo tàng Viêm Đế (quái mạnh ${R("×" + String(hsDoi(n)).replace(".", ","))}). Mỗi người nộp 1 ${tenMon(cf.ve)}${lenh ? `; ${lenh} người dùng ${Y(tenMon(cf.lenh))} (không tính lượt, kinh nghiệm ×${cf.kn.lenh})` : ""}. Còn ${R(cf.chuanBi + " giây")} chuẩn bị sau khi vào. Đồng ý?`,
    [["Vào bảo tàng", "vao"], ["Không cần", null]]);
}
function vao(h, tk, thu) {
  const cf = C();
  let ds;
  if (thu) ({ ds } = dsDoi(h, tk));
  else {
    const r = hoi(h, tk, false); if (!r.say || !r.say.opts.some((o) => o[1] === "vao")) return r;
    ({ ds } = dsDoi(h, tk));
    for (const x of ds) { const [l, loai] = xetTv(x.hA, x.ten); if (l) return say(l, [dong]); x.loai = loai; }
  }
  ds = ds.filter((x) => x.hA);
  const t = Date.now(), bd = t + (thu && thu.ngay ? 0 : cf.chuanBi * 1000), duong = Math.floor(Math.random() * VD.duong.length);
  const P = { id: ++soPhong, bai: VD.bai, duong, thu: trao([...VD.mon.keys()]), bd, luc: t, han: cf.han, ai: Math.max(1, Math.min(10, (thu && thu.ai) | 0 || 1)), pha: "de", dot: 0, sinh: bd, ket: null,
    truong: { ten: h.name }, hs: hsDoi(ds.length), tv: [], trong: new Set(), chu: null, an: new Set(), q: new Map(), vt: new Map(), dan: new Map(),
    ack: new Map(), han_: new Map(), vang: new Map(), specV: 0, daSpec: new Map(), doi: true, gap: false, guiLuc: 0 };
  for (const x of ds) {
    const S = tt(x.hA);
    if (!thu) {
      if (x.loai === "lenh") boMon(x.hA, cf.lenh, 1);
      else { boMon(x.hA, cf.ve, 1); S.luot++; S.luotTuan++; }
    }
    P.tv.push({ tk: x.a, ten: x.ten, lenh: x.loai === "lenh" ? 1 : 0 });
    P.trong.add(x.a); PHONG_TK.set(x.a, P.id);
    S.dang = { phong: P.id, tk: x.a, luc: t, lenh: x.loai === "lenh" ? 1 : 0 };
    // thưởng lượt trước còn chờ (nhịp chưa tới) -> vào thẳng tài khoản trước khi xóa
    nhanCho(x.hA, x.a);
    if (x.a === tk.ten) continue;
    DO.chuan(x.hA); DL.ghiTk(x.tkA);
    DI.set(x.a, { tin: [`Đội trưởng ${h.name} đã báo danh bảo tàng Viêm Đế — cả đội tiến vào.`, `Còn ${Math.round((bd - t) / 1000)} giây nữa quái sẽ xuất hiện, hãy chuẩn bị!`], di: { z: VD.bai, at: DUONG(P).vao } });
  }
  sinhPha(P);
  PHONG.set(P.id, P);
  return { tin: [`Đã báo danh bảo tàng Viêm Đế cho ${ds.length} người: ${ds.map((x) => x.ten).join(", ")}.`, `Còn ${Math.round((bd - t) / 1000)} giây nữa quái sẽ xuất hiện, hãy chuẩn bị!`], di: { z: VD.bai, at: DUONG(P).vao } };
}
// thưởng chờ của lượt trước (khi vào lượt mới mà nhịp chưa kịp nhận): cộng thẳng, đồ rơi bỏ
function nhanCho(h, tk) {
  const L = CHO.get(tk); if (!L) return; CHO.delete(tk);
  for (const r of L) {
    if (r.kn > 0) { h.exp = (h.exp || 0) + (r.knCap ? knCap(h, r.kn) : r.kn); N.lenCap(h); }
    if (r.bb > 0) choVaoTui(h, C().biBao, r.bb);
    if (r.rx > 0) DO.choRuongXanh(h, r.rx);
    if (r.xu > 0) h.xu = (h.xu | 0) + r.xu;
    if (r.xsk) require("./p5.js").phatDs(h, r.xsk);
    if (r.kb) { const K = KB.get(r.kb); if (K && K.nhan) K.nhan(h, r, { kn: 0, len: 0, nhan: [], tin: [] }); }
  }
}
// rời bảo tàng: mất Hình nhân, ra khỏi phòng
function roi(h) {
  const S = tt(h), D = S.dang;
  if (D) { const P = PHONG.get(D.phong); if (P) roiPhong(P, D.tk); }
  delete S.dang;
  boHet(h, C().hinhNhan);
}
function ra(h, chet) {
  const D = dangCua(h), ve = { z: VD.ve.z, at: VD.ve.at };
  if (!D) return { di: chet ? { ...ve, hoiSinh: 1 } : ve };
  const cf = C();
  if (chet && D.P && !D.ket && demMon(h, cf.hinhNhan) > 0) {
    boMon(h, cf.hinhNhan, 1);
    return { tin: [`Đã dùng 1 ${tenMon(cf.hinhNhan)} — hồi sinh ở nơi xuất phát (còn ${demMon(h, cf.hinhNhan)}).`], di: { z: VD.bai, at: DUONG(D.P).vao, hoiSinh: 1 } };
  }
  const tin = chet ? ["Không may tại trận tử vong! Rời bảo tàng Viêm Đế."] : D.ket && D.ket.xong ? ["Rời bảo tàng Viêm Đế."] : ["Đã rời bảo tàng Viêm Đế."];
  roi(h);
  return { tin, di: chet ? { ...ve, hoiSinh: 1 } : ve };
}

// ---------- nhịp (api.js) ----------
function nhanPhong(h, tk, key) {
  const L = CHO.get(tk); if (!h || !L || !L.length) return null;
  CHO.delete(tk);
  const cf = C(), kq = { kn: 0, len: 0, nhan: [], tin: [] };
  for (const r of L) {
    if (r.kn > 0 || r.knPct > 0) {
      const capE = r.knPct > 0 && isFinite(N.need(h.lvl || 1)) ? Math.round(N.need(h.lvl || 1) * r.knPct) : 0;
      const e = Math.max(capE, r.knCap ? knCap(h, r.kn) : (r.kn | 0));
      h.exp = (h.exp || 0) + e; kq.kn += e; kq.len += N.lenCap(h);
    }
    for (const it of r.mon || []) if (N.BY.has(it.k)) kq.nhan.push({ ...DO.roiMon(h, key, { z: r.z, x: Math.round(r.x), y: Math.round(r.y) }, { ...it }), x: Math.round(r.x), y: Math.round(r.y), z: r.z });
    if (r.tin) kq.tin.push(...r.tin);
    if (r.tinDoi) kq.tin.push(r.tinDoi);
    if (r.hn > 0) { choVaoTui(h, cf.hinhNhan, r.hn); kq.hn = 1; }
    if (r.bb > 0) { choVaoTui(h, cf.biBao, r.bb); kq.tin.push(`Nhận được ${r.bb} ${tenMon(cf.biBao)}.`); }
    if (r.rx > 0) kq.tin.push(`${r.rxTen || "Thưởng vượt ải Viêm Đế"}: ${DO.choRuongXanh(h, r.rx)}`);
    if (r.xu > 0) { h.xu = (h.xu | 0) + r.xu; if (!r.xuCong) { kq.tin.push(`Cả đội may mắn: bạn nhận được ${r.xu} Xu`); try { require("./nhat-ky.js").ghi("hiem", tk, h.name, `Viêm Đế: + ${r.xu} Xu (may mắn cả đội)`); } catch {} } }
    if (r.vd > 0 || r.dv > 0) {
      h.ace = h.ace || {};
      if (r.vd > 0) h.ace.vinhDu = (h.ace.vinhDu | 0) + (r.vd | 0);
      if (r.dv > 0) { h.danhVong = (h.danhVong | 0) + (r.dv | 0); h.ace.danhVong = h.danhVong; }
      kq.tin.push(`Thưởng Viêm Đế:${r.vd ? ` +${r.vd} Vinh Dự` : ""}${r.dv ? `${r.vd ? "," : ""} +${r.dv} Danh Vọng` : ""}.`);
    }
    if (r.xsk) require("./p5.js").phatDs(h, r.xsk); // phần 5: trùng sinh 6–7 / thành tựu… đếm hoạt động
    if (r.kb) { const K = KB.get(r.kb); if (K && K.nhan) K.nhan(h, r, kq); continue; }
    if (r.ket) { const D = h.viemDe && h.viemDe.dang; if (D && D.phong === r.phong) D.ket = r.ket; try { const km = require("./kinh-mach").congKinhMach(h, "viemde"); if (km && km.msg) kq.tin.push(km.msg); } catch {} try { require("./bang-hoi.js").cong(tk, null, h.name, "viemDe"); } catch {} }
  }
  const lk = DO.luyenKn(h, kq.kn); if (lk.length) kq.luyen = lk;
  return kq;
}
function layDi(tk) { const x = DI.get(tk); if (x) DI.delete(tk); return x || null; }
function phongNhip(tk, h) {
  const P = PHONG.get(PHONG_TK.get(tk)), D = h && ((h.viemDe && h.viemDe.dang) || (dangKhac(h) || [])[1]);
  if (!P || !P.trong.has(tk)) return D ? null : undefined;
  return WS.cua(tk) ? undefined : trangThaiP(P, tk, true, []);
}
// rời bãi bảo tàng bằng đường khác quá 45 giây -> rời bảo tàng (mất Hình nhân). true nếu đổi
function nhip(h, z) {
  const k = !(h.viemDe && h.viemDe.dang) && dangKhac(h);
  if (k) {
    const [K, D] = k; if (z == null || Date.now() - (D.luc || 0) < 45000) return false;
    if (D.P ? z === D.P.bai : z === K.bai) return false;
    if (D.P && D.P.hoi > Date.now()) return false;
    K.roi(h); return true;
  }
  const S = h.viemDe, D = S && S.dang; if (!D || z == null || Date.now() - (D.luc || 0) < 45000 || !VD) return false;
  if (z === VD.bai) return false;
  const P = PHONG.get(D.phong);
  if (P && P.hoi > Date.now()) return false;
  roi(h); return true;
}
function tomTat(h) {
  if (!VD) return null;
  const S = tt(h), D0 = dangCua(h), k = !D0 && dangKhac(h), D = D0 || (k && k[1]), cf = C(), P = D && D.P;
  return { luot: S.luot, toiDa: cf.luotNgay, luotTuan: S.luotTuan, toiDaTuan: cf.luotTuan, cap: cf.capVao, hn: k ? 0 : demMon(h, cf.hinhNhan),
    dang: D ? { phong: D.phong, ket: D.ket || null, lenh: D.lenh ? 1 : 0, kb: k ? k[0].ten : "vd", ...(k ? { tde: k[0].tde, ...(k[0].tomTat ? k[0].tomTat(h) : {}) } : {}),
      ...(P ? { ai: P.ai, loai: P.pha, bd: P.bd, han: P.han } : {}) } : null, gio: Date.now() };
}
function cungCho(a, b) { const pa = PHONG_TK.get(a); return pa != null && pa === PHONG_TK.get(b); }

// ---------- Viêm Đế Bí Bảo (do.js dungVat biBaoVd) ----------
function chonBang(bang) { const tong = bang.reduce((t, r) => t + (+r[1] || 0), 0); let p = Math.random() * tong; for (const r of bang) { p -= +r[1] || 0; if (p <= 0) return r; } return bang[bang.length - 1]; }
function moBiBao(h, it, b, bot) {
  const cf = C(), co = { nhuY: demMon(h, cf.chiaNhuY), vang: demMon(h, cf.chiaVang) };
  if (!co.nhuY && !co.vang) loi("Cần phải có Chìa Khóa Vàng hoặc Chìa Khóa Như ý mới có thể mở được Viêm Đế Bí Bảo");
  if (!b || !b.chon) return { vdBao: { nhuY: co.nhuY, vang: co.vang, tenNhuY: tenMon(cf.chiaNhuY), tenVang: tenMon(cf.chiaVang) } };
  const loai = b.chon === "vang" ? "vang" : "nhuY", k = loai === "vang" ? cf.chiaVang : cf.chiaNhuY;
  if (!co[loai]) loi(`Không có ${tenMon(k)}`);
  const pct = loai === "vang" ? 0.06 : 0.03, eMin = loai === "vang" ? 6000000 : 3000000;
  const e = Math.max(eMin, isFinite(N.need(h.lvl || 1)) ? Math.round(N.need(h.lvl || 1) * pct) : eMin);
  const tdl = "p5:dh:" + (6886 + Math.floor(Math.random() * 12));
  const poolNhuY = [
    [["ace:ms:3507", 1], 25], [["ace:ms:4551", 2], 25], [["p5:dh:5563", 5], 15],
    [["ace:ms:2312", 2], 15], [["ace:ms:1308", 1], 10], [["km", 200, 20], 10],
  ];
  const poolVang = [
    [["ace:ms:1309", 1], 20], [["ace:ms:4552", 1], 15], [["p5:dh:5600", 1], 15],
    [[tdl, 2], 15], [["xu", 5, 10], 20], [["km", 400, 40], 15],
  ];
  const pick = chonBang(loai === "vang" ? poolVang : poolNhuY)[0];
  let themTin = "";
  if (pick[0] === "km") {
    require("./kinh-mach.js").addKinhMach(h, pick[1], pick[2]);
    themTin = `${pick[1]} Chân Nguyên + ${pick[2]} Hộ Mạch Đơn`;
  } else if (pick[0] === "xu") {
    const x = pick[1] + Math.floor(Math.random() * (pick[2] - pick[1] + 1));
    h.xu = (h.xu | 0) + x;
    themTin = `${x} Xu`;
  } else {
    require("./p5-vat.js").them(h, pick[0], pick[1]);
    themTin = `${pick[1]} ${tenMon(pick[0])}`;
  }
  boMon(h, k, 1); bot();
  if (loai === "vang") require("./p5.js").phat(h, "ruong", { vang: 1, k: cf.biBao });
  h.exp = (h.exp || 0) + e; N.lenCap(h);
  return { msg: `Mở ${tenMon(cf.biBao)} bằng ${tenMon(k)}: nhận ${soVn(e)} kinh nghiệm + ${themTin}.` };
}

// b.viec: "mo" | "hoi" | "vao" | "xemDoi" | "nguon" | "cuaHang" | "mua" | "veBt" | "ra" | "chet" | "xem"
function lam(h, b, tk) {
  if (b.hd && b.hd !== "vd") { const K = KB.get(b.hd); if (!K) loi("Hoạt động không rõ"); return { hd: K.ten, ...K.lam(h, b, tk) }; }
  if (["ra", "chet", "veBt"].includes(b.viec) && !dangCua(h)) { const k = dangKhac(h); if (k) return { hd: k[0].ten, ...k[0].lam(h, b, tk) }; }
  switch (b.viec) {
    case "mo": return mo(h);
    case "hoi": return hoi(h, tk, false);
    case "xemDoi": return hoi(h, tk, true);
    case "vao": return vao(h, tk, null);
    case "nguon": return nguon();
    case "cuaHang": return cuaHang();
    case "mua": return mua(h, b.n);
    case "veBt": { const D = dangCua(h); return D && D.P && !D.ket ? { di: { z: VD.bai, at: DUONG(D.P).vao } } : mo(h); }
    case "ra": return ra(h, false);
    case "chet": return ra(h, true);
    case "xem": return {};
    default: loi("Việc không rõ");
  }
}

// ---------- kênh tức thời ----------
function guiDu(kn) {
  const P = PHONG.get(PHONG_TK.get(kn.ten)); if (!P || !P.trong.has(kn.ten)) return void kn.gui({ t: "vd", p: null });
  P.daSpec.set(kn.ten, P.specV); kn.gui({ t: "vd", p: trangThaiP(P, kn.ten, true, []) });
}
WS.nhan("vdVao", guiDu);
WS.nhan("vao", (kn) => { const P = PHONG.get(PHONG_TK.get(kn.ten)); if (P && P.trong.has(kn.ten) && kn.zone === P.bai) guiDu(kn); });
WS.nhan("vdd", (kn, tin) => danhP(kn.ten, tin));
WS.nhan("vdh", (kn, tin) => {
  const P = PHONG.get(PHONG_TK.get(kn.ten)); if (!P || P.chu !== kn.ten || !Array.isArray(tin.q)) return;
  const q = [];
  for (const r of tin.q.slice(0, 120)) {
    if (!Array.isArray(r) || !P.q.has(r[0] | 0)) continue;
    const v = [Math.round(+r[1] || 0), Math.round(+r[2] || 0), Math.max(-1, Math.min(P.tv.length - 1, r[3] | 0))];
    P.vt.set(r[0] | 0, v); q.push([r[0] | 0, ...v]);
  }
  if (q.length) guiKhac(P, kn.ten, { t: "vdh", q });
});
WS.nhan("vdAn", (kn, tin) => { const P = PHONG.get(PHONG_TK.get(kn.ten)); if (!P) return; if (tin.an) P.an.add(kn.ten); else P.an.delete(kn.ten); });

setInterval(() => {
  if (!PHONG.size) return;
  const t = Date.now(), cf = C();
  for (const P of [...PHONG.values()]) {
    if (!P.ket && t > P.bd + P.han * 1000) { P.ket = { thua: 1, giay: P.han }; P.doi = true; const K = KBP(P); if (K && K.hetGio) K.hetGio(P); }
    if (!P.ket) { const K2 = KBP(P); if (K2 && K2.tick) try { K2.tick(P, t); } catch (e) { console.error("[viem-de] tick", K2.ten, e && e.message); } } // kịch bản không quái (đua ngựa — vo-dai-dua-ngua.js, 17/12)
    for (const tk of [...P.trong]) {
      const p = TG().dangChoi(tk);
      if (p && p.zone === P.bai) { P.vang.delete(tk); continue; }
      if (!P.vang.has(tk)) P.vang.set(tk, t);
      if (t - P.vang.get(tk) > cf.vangGiay * 1000 && t - P.luc > cf.vangGiay * 1000 && !(P.hoi > t)) roiPhong(P, tk);
    }
    if (!PHONG.has(P.id)) continue;
    chonChu(P);
    if (P.doi && (P.gap || t - P.guiLuc >= 160)) phatP(P);
    if (t > P.bd + (P.han + 600) * 1000) xoaPhong(P);
  }
}, 100).unref();

// ---------- giữ phòng qua khởi động lại máy chủ ----------
const PHONG_VD = { get size() { return [...PHONG.values()].filter((P) => !KBP(P)).length; }, values: () => [...PHONG.values()].filter((P) => !KBP(P)).values() };
if (VD) for (const P of require("./giu-phong.js").giu("vd", PHONG_VD,
  (P) => ({ id: P.id, bai: P.bai, duong: P.duong, thu: P.thu, bd: P.bd, luc: P.luc, han: P.han, ai: P.ai, pha: P.pha, dot: P.dot, sinh: P.sinh, truong: P.truong, tv: P.tv, trong: [...P.trong], hs: P.hs || 1, specV: P.specV | 0 }),
  (o, G) => {
    if (!Array.isArray(o.tv) || !Array.isArray(o.trong) || !o.trong.length || !Array.isArray(o.thu) || !VD.duong[o.duong]) return null;
    const P = { ...o, bd: o.bd + G.lech + G.cho, luc: G.t, sinh: Math.max(o.sinh + G.lech, G.t) + G.cho, ket: null, trong: new Set(o.trong), chu: null, an: new Set(), q: new Map(),
      vt: new Map(), dan: new Map(), ack: new Map(), han_: new Map(), vang: new Map(), daSpec: new Map(), doi: true, gap: false, guiLuc: 0, hoi: G.hoi };
    P.dot = (P.dot | 0); sinhPha(P);
    return P;
  })) {
  PHONG.set(P.id, P); soPhong = Math.max(soPhong, P.id | 0);
  for (const tk of P.trong) { PHONG_TK.set(tk, P.id); choThuong(tk, { tin: [`Máy chủ vừa khởi động lại — tổ đội tiếp tục bảo tàng Viêm Đế từ ải ${P.ai}, thời gian máy chủ tắt không tính.`] }); }
}

// ---------- công cụ thử (thẻ Viêm Đế — src/game/devtool.js) ----------
function dev(h, b, tk) {
  if (!VD) loi("Chưa có assets/data/viem-de.json");
  const S = tt(h), D = dangCua(h), P = D && D.P, cf = C(); let r = {};
  switch (b.viec) {
    case "xem": break;
    case "vao": { if (D) roi(h); r = vao(h, tk, { ai: b.ai | 0 || 1, ngay: b.ngay ? 1 : 0 }); r.tin = ["Viêm Đế (thử): " + (r.tin || []).join(" ")]; break; }
    case "boCho": if (P) { const t = Date.now(); if (P.bd > t) P.bd = t; if (P.sinh > t) P.sinh = t; P.doi = true; } r = { tin: ["Viêm Đế (thử): bỏ chờ"] }; break;
    case "ai": if (P) { P.ai = Math.max(1, Math.min(10, b.ai | 0 || 1)); P.pha = "de"; P.ket = null; P.sinh = Date.now(); sinhPha(P); r = { tin: [`Viêm Đế (thử): nhảy tới ải ${P.ai}`] }; } break;
    case "dot": if (P) { P.pha = (b.dot | 0) === 22 ? "cuoi" : "no"; P.ai = 10; P.ket = null; P.sinh = Date.now(); sinhPha(P); r = { tin: [`Viêm Đế (thử): tới ${P.pha === "cuoi" ? VD.cuoi[1] : "4 boss Nộ"}`] }; } break;
    case "gio": if (P) { P.bd = Date.now() - (P.han - Math.max(1, b.s | 0 || 10)) * 1000; P.doi = true; r = { tin: [`Viêm Đế (thử): còn ${b.s | 0 || 10} giây`] }; } break;
    case "xong": if (P && !P.ket) { const d0 = P.dot; for (const m of [...P.q.values()]) if (m.mau > 0 && P.dot === d0) quaiChetP(P, m); r = { tin: ["Viêm Đế (thử): hạ hết đợt — thưởng vào nhịp sau"] }; } break;
    case "datLai": S.luot = 0; S.luotTuan = 0; r = { tin: ["Viêm Đế (thử): số lần hôm nay / tuần này về 0"] }; break;
    case "ve": {
      const ds = [[cf.ve, 5], [cf.lenh, 1], [cf.chiaNhuY, 1], [cf.chiaVang, 1], [cf.biBao, 5], [cf.hinhNhan, 3]];
      for (const [k, n] of ds) choVaoTui(h, k, n);
      r = { tin: ["Viêm Đế (thử): +5 Thiếp + Lệnh + 2 loại chìa + 5 Bí Bảo + 3 Hình nhân"] }; break;
    }
    case "ra": roi(h); r = { tin: ["Viêm Đế (thử): rời lượt"], di: { z: VD.ve.z, at: VD.ve.at } }; break;
    default: loi("Việc không rõ");
  }
  return { ...r, dev: { vd: tomTat(h) } };
}

// bộ máy phòng cho kịch bản khác (anh-hung-thap.js, ngu-hanh-tran.js)
const MAY = { dangKy, KINDS, PHONG, PHONG_TK, CHO, DI, choThuong, taoPhong, sinhPha, themQ, chiSoLv, roiPhong, xoaPhong, quaiChetP, dangChung, banCho, dsDoi, doiCua,
  demMon, boMon, boHet, choVaoTui, tuanVN, say, dong, R, Y, soVn, van, tenMon, trao, knCap, tenTv, laKb: (z) => { const Z = N.ZONES.get(z | 0); return !!Z && KINDS.has(Z.kind); } };
module.exports = { lam, dev, nhip, tomTat, nhanPhong, layDi, phongNhip, danhP, cungCho, moBiBao, get CF() { return C(); }, VD, MAY, // CF: số đang dùng (tra-cuu.js)
  _thu: { PHONG, PHONG_TK, CHO, quaiChetP, sinhPha, C } };
