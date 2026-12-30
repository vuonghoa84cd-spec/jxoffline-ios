// Bộ lệnh bài (phần 5 — anh Khoai 11/12/2026 23:03, hạng mục 7 / mục 10 bảng phần 5).
// Nguồn: XOYO functioninfo [风云再起新装备] [星辰凌空新装备]; JX9 script/global/零贩功能.lua (Linh Phán: cửa hàng Hành Hiệp Lệnh, bán lệnh bài Thanh Câu /
// Vân Lộc / Thương Lang / Huyền Viên — bảng giá nằm ở client, không có trong bản server -> giá của em, cau-hinh.json p5.lenhBai).
//   - 10 bộ Phong Vân Tái Khởi (Thanh Câu, Vân Lộc, Thương Lang, Huyền Viên, Tử Mãng, Kim Ô, Bạch Hổ, Xích Lân, Minh Phượng, Đằng Long) + 3 bộ Tinh Thần
//     Lăng Không (Tinh Sương, Nguyệt Khuyết, Nhật Diệu): bộ môn phái, mặc 7 món thì kích đủ thuộc tính (suite act 7 — itemdb.js soKich).
//   - 1 lệnh bài của bộ đổi 1 món BẤT KỲ vị trí của bộ đó, theo hệ phái mình chọn (mặc định phái đang ở; xem được phái khác).
//   - Lệnh bài: Hành Hiệp Lệnh đổi ở Linh Phán (4 bộ thấp), bộ cao bán bằng Xu (bản thử — XOYO "nhận từ các hoạt động"), rơi khi kết liễu Boss thế giới.
// Dữ liệu món: assets/data/lenh-bai-bo.json (tools/xoyo-pipeline/lenh_bai_build.py — 13 bộ × 230 món; ace-items.json đã bổ sung 830 món "ace:pv:*").
// Thao tác: /api/viem-de { hd: "lb", viec } — dòng "Bộ lệnh bài" ở bảng nhiệm vụ; dùng (chuột phải) lệnh bài cũng mở.
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const HQ = () => require("./hoi-quan.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, soVn } = M;
const dong = ["Đóng", null];
const BO = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/lenh-bai-bo.json"), "utf8")); } catch { return {}; } })();
const TIP = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/web/skill/tip.json"), "utf8")); } catch { return {}; } })();
const NG_HANH = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];
const EXTRA_MAG = { normal_reserve7: "Cường hóa ngũ hành tương khắc: #d1+ điểm" };
function fmtMagic(m) {
  const k = m[0], v = m[1] | 0, p3 = m[2] | 0;
  const tpl = (TIP.magic && TIP.magic[k]) || EXTRA_MAG[k];
  if (!tpl) return `${k} ${v}`;
  return String(tpl)
    .replace(/#l3-?/g, () => (p3 > 0 ? `[KN #${p3}]` : "vốn có"))
    .replace(/#([dsxm])1([+\-~]?)/g, (_, t, sg) => {
      if (t === "s") return NG_HANH[v] ?? String(v);
      if (t === "x") return v ? "Nữ" : "Nam";
      if (t === "m") return PHAI[v] ?? String(v);
      if (sg === "+") return v > 0 ? `+${v}` : `-${Math.abs(v)}`;
      if (sg === "~") return v > 0 ? `-${v}` : String(-v);
      return String(v);
    })
    .replace(/#[a-zA-Z]\d[+\-~]?/g, "")
    .replace(/<\/?color(?:=[^>]*)?>/gi, "")
    .trim();
}
// bộ -> lệnh bài (khóa đầu = khóa phát ra; các khóa sau là bản cũ / khóa cũng nhận)
const DS = [
  ["Thanh Câu", ["ace:ms:2369", "ace:ms:4867"]], ["Vân Lộc", ["ace:ms:2353", "ace:ms:4868"]], ["Thương Lang", ["ace:ms:2352", "ace:ms:4869"]],
  ["Huyền Viên", ["ace:ms:2351", "ace:ms:4870"]], ["Tử Mãng", ["ace:ms:2350", "ace:ms:4871"]], ["Kim Ô", ["ace:ms:2349", "ace:ms:4872"]],
  ["Bạch Hổ", ["ace:ms:2357", "ace:ms:4873", "ace:ms:30160"]], ["Xích Lân", ["ace:ms:2370", "ace:ms:4874", "ace:ms:3393"]],
  ["Minh Phượng", ["ace:ms:2371", "ace:ms:4875"]], ["Đằng Long", ["ace:ms:2372", "ace:ms:4876"]],
  ["Tinh Sương", ["ace:ms:4877"]], ["Nguyệt Khuyết", ["ace:ms:4878"]], ["Nhật Diệu", ["ace:pvl:nd"]],
];
const GOC = {
  // Linh Phán: [bộ, Hành Hiệp Lệnh | 0, Xu | 0]
  gia: { "Thanh Câu": [20, 0], "Vân Lộc": [40, 0], "Thương Lang": [60, 0], "Huyền Viên": [80, 0], "Tử Mãng": [0, 50], "Kim Ô": [0, 80], "Bạch Hổ": [0, 120],
    "Xích Lân": [0, 160], "Minh Phượng": [0, 200], "Đằng Long": [0, 300], "Tinh Sương": [0, 400], "Nguyệt Khuyết": [0, 500], "Nhật Diệu": [0, 600] },
  roiBtg: 5, // % kết liễu Boss thế giới rơi 1 lệnh bài Tử Mãng – Đằng Long
  roiDs: ["Tử Mãng", "Kim Ô", "Bạch Hổ", "Xích Lân", "Minh Phượng", "Đằng Long"],
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(tron(GOC, (N.CFG.p5 && N.CFG.p5.lenhBai) || {}), N.CFG.lenhBai || {}); // F10 → Cấu hình → lenhBai (đọc lúc dùng); p5.lenhBai cũ vẫn nhận
const PHAI = ["Thiếu Lâm", "Thiên Vương", "Đường Môn", "Ngũ Độc", "Nga My", "Thúy Yên", "Cái Bang", "Thiên Nhẫn", "Võ Đang", "Côn Lôn", "Hoa Sơn", "Vũ Hồn", "Tiêu Dao", "Dương Môn"];
const VT = { 0: "Vũ khí", 1: "Ám khí", 2: "Áo", 3: "Nhẫn", 4: "Dây chuyền", 5: "Giày", 6: "Đai lưng", 7: "Mũ", 8: "Hộ uyển", 9: "Ngọc bội" };

const bo = (i) => { const b = DS[i | 0]; if (!b) loi("Bộ không rõ"); return b; };
const dem = (h, ks) => ks.reduce((a, k) => a + HQ().demVat(h, k), 0);
const ten = (k) => String((N.BY.get(k) || {}).n || k).trim();
const phaiCua = (h) => (h && h.fac != null && h.fac !== "" && Number.isInteger(+h.fac) && +h.fac >= 0 && +h.fac <= 13 ? +h.fac : null);
// các món của bộ i theo phái f, nhóm theo hệ (suiteKey)
function heCua(i, f) {
  const m = new Map();
  for (const k of BO[bo(i)[0]] || []) { const x = N.BY.get(k); if (!x || x.f !== f) continue; const s = x.suiteKey || k; if (!m.has(s)) m.set(s, []); m.get(s).push(k); }
  return [...m.values()];
}
const tenHe = (ks) => { const a = ten(ks[0]).split(" "), b = ten(ks[ks.length - 1]).split(" "); let n = 0; while (n < a.length && a[n] === b[n]) n++; return a.slice(0, Math.max(n, 3)).join(" "); };

function mo(h) {
  const o = [];
  DS.forEach(([t, ks], i) => { const n = dem(h, ks); if (n) o.push([`${t} Lệnh (${n}) — đổi trang bị ${t}`, "bo", String(i)]); });
  o.push(["Linh Phán — cửa hàng lệnh bài", "shop"], ["Xem trang bị các bộ", "xemDs"], ["Giới thiệu", "gt"], dong);
  return say(`Thợ Rèn Thần Bí: mỗi lệnh bài đổi được 1 món bất kỳ của bộ đó.<enter>Hành Hiệp Lệnh: ${Y(soVn(hhl(h)))}`, o);
}
const GT = ["10 bộ Phong Vân Tái Khởi (Thanh Câu, Vân Lộc, Thương Lang, Huyền Viên, Tử Mãng, Kim Ô, Bạch Hổ, Xích Lân, Minh Phượng, Đằng Long) và 3 bộ Tinh Thần Lăng Không (Tinh Sương, Nguyệt Khuyết, Nhật Diệu) là bộ môn phái, mặc đủ 7 món thì kích hoạt toàn bộ thuộc tính.",
  "Có lệnh bài của bộ nào thì đổi được 1 món bất kỳ vị trí của bộ đó, theo hệ phái mình chọn.",
  "Lệnh bài Thanh Câu, Vân Lộc, Thương Lang, Huyền Viên đổi bằng Hành Hiệp Lệnh ở Linh Phán; các bộ cao hơn mua bằng Xu, hoặc may mắn nhận được khi kết liễu Boss thế giới."];
const hhl = (h) => ((h.hdNgay && h.hdNgay.hhl) | 0);

function xemDs(h) { return say("Xem trang bị bộ nào?", [...DS.map(([t], i) => [t, "bo", `${i}:x`]), ["Trở lại", "mo"]]); }
// n = "i" | "i:x" (chỉ xem) | "i:x:f" | "i::f"
function boDl(h, n) {
  const [i, xem, ff] = String(n || "").split(":"); const [t, ks] = bo(i);
  const f = ff !== undefined && ff !== "" ? +ff : phaiCua(h);
  if (f == null) return say("Chọn môn phái muốn xem:", [...PHAI.map((p, j) => [p, "bo", `${i}:${xem || ""}:${j}`]), ["Trở lại", "mo"]]);
  const he = heCua(i, f), o = he.map((g, j) => [tenHe(g), "he", `${i}:${xem || ""}:${f}:${j}`]);
  o.push(["Xem phái khác", "phaiKhac", `${i}:${xem || ""}`], ["Trở lại", xem ? "xemDs" : "mo"]);
  return say(`Bộ ${Y(t)} — ${PHAI[f]}${xem ? "" : ` (có ${dem(h, ks)} lệnh bài)`}. Chọn hệ:`, o);
}
function phaiKhac(h, n) { const [i, xem] = String(n || "").split(":"); return say("Chọn môn phái:", [...PHAI.map((p, j) => [p, "bo", `${i}:${xem || ""}:${j}`]), ["Trở lại", "mo"]]); }
function he(h, n) {
  const [i, xem, f, j] = String(n || "").split(":"); const g = heCua(i, +f)[j | 0]; if (!g) loi("Hệ không rõ");
  const o = g.map((k) => [`${VT[(N.BY.get(k) || {}).t] || "Món"}: ${ten(k)}`, xem ? "xemMon" : "doiHoi", `${i}:${xem || ""}:${f}:${j}:${k}`]);
  o.push(["Trở lại", "bo", `${i}:${xem || ""}:${f}`]);
  return say(`${tenHe(g)} — chọn món${xem ? " để xem" : " muốn đổi"}:`, o);
}
const monCua = (n) => { const a = String(n || "").split(":"); const k = a.slice(4).join(":"); const i = a[0] | 0; if (!(BO[bo(i)[0]] || []).includes(k)) loi("Món không thuộc bộ"); return { i, k, a }; };
function moTa(k) {
  const x = N.BY.get(k) || {}; const ds = [`${Y(ten(k))} (cấp ${x.lv || 1})`];
  for (const m of x.magic || []) ds.push(`· ${fmtMagic(m)}`);
  return ds.join("<enter>");
}
function xemMon(h, n) { const { k, a } = monCua(n); return say(moTa(k), [["Trở lại", "he", a.slice(0, 4).join(":")]]); }
function doiHoi(h, n) {
  const { i, k, a } = monCua(n); const [t, ks] = bo(i);
  return say(`Dùng 1 ${t} Lệnh đổi lấy ${Y(ten(k))}?<enter>Có ${dem(h, ks)} lệnh bài.`, [["Đổi", "doi", n], ["Trở lại", "he", a.slice(0, 4).join(":")]]);
}
function doi(h, n) {
  const { i, k, a } = monCua(n); const [t, ks] = bo(i);
  const kl = ks.find((x) => HQ().demVat(h, x) > 0); if (!kl) loi(`Không có ${t} Lệnh`);
  const r = HQ().phatItem(h, k, 1); if (!r.ok) loi(r.msg || "Hành trang không đủ chỗ trống!");
  HQ().truVat(h, kl, 1);
  return { ...he(h, a.slice(0, 4).join(":")), msg: `Đã đổi 1 ${t} Lệnh lấy ${ten(k)}` };
}

function shop(h) {
  const c = C(), o = [];
  DS.forEach(([t], i) => { const g = c.gia[t]; if (!g) return; const [hl, xu] = g; if (hl || xu) o.push([`${t} Lệnh — ${hl ? `${hl} Hành Hiệp Lệnh` : `${xu} Xu`}`, "muaHoi", String(i)]); });
  o.push(["Trở lại", "mo"]);
  return say(`Linh Phán: ở đây toàn kỳ trân dị bảo, khách quan cứ lựa chọn thoải mái!<enter>Hành Hiệp Lệnh: ${Y(soVn(hhl(h)))} · Xu: ${Y(soVn(h.xu | 0))}`, o);
}
function muaHoi(h, n) {
  const [t] = bo(n), [hl, xu] = C().gia[t] || [0, 0];
  if (!hl && !xu) loi("Linh Phán không bán lệnh bài này");
  return say(`Mua 1 ${t} Lệnh giá ${hl ? `${hl} Hành Hiệp Lệnh` : `${xu} Xu`}?`, [["Mua 1", "mua", `${n}:1`], ["Mua 5", "mua", `${n}:5`], ["Trở lại", "shop"]]);
}
function mua(h, n) {
  const [a, b] = String(n || "").split(":"); const [t, ks] = bo(a), q = Math.max(1, Math.min(50, b | 0)), [hl, xu] = C().gia[t] || [0, 0];
  if (!hl && !xu) loi("Linh Phán không bán lệnh bài này");
  if (hl && hhl(h) < hl * q) loi(`Không đủ Hành Hiệp Lệnh (cần ${hl * q})`);
  if (xu && (h.xu | 0) < xu * q) loi(`Không đủ Xu (cần ${xu * q})`);
  const r = HQ().phatItem(h, ks[0], q); if (!r.ok) loi(r.msg || "Hành trang không đủ chỗ trống!");
  if (hl) h.hdNgay.hhl = hhl(h) - hl * q; if (xu) h.xu = (h.xu | 0) - xu * q;
  return { ...shop(h), msg: `Mua ${q} ${t} Lệnh` };
}

// rơi lệnh bài khi kết liễu Boss thế giới
P5.dangKy("lenhBai", (h, loai, d) => {
  if (loai !== "btg" || !d || !d.ketLieu) return [];
  const c = C(); if (!(Math.random() * 100 < c.roiBtg)) return [];
  const t = c.roiDs[Math.floor(Math.random() * c.roiDs.length)], b = DS.find((x) => x[0] === t); if (!b) return [];
  const r = HQ().phatItem(h, b[1][0], 1);
  return r.ok ? [`Kết liễu Boss thế giới, nhận được 1 ${t} Lệnh!`] : [];
});

const stripHtml = (s) => String(s || "").replace(/<color=?\w*>/g, "").replace(/<enter>/g, " · ");
function uiData(h, boIn, facIn) {
  const c = C(), pf = phaiCua(h);
  let bi = boIn != null && boIn !== "" ? (boIn | 0) : DS.findIndex(([, ks]) => dem(h, ks) > 0);
  if (bi < 0 || bi >= DS.length) bi = 0;
  let fi = facIn != null && facIn !== "" ? (facIn | 0) : (pf != null ? pf : 0);
  if (fi < 0 || fi >= PHAI.length) fi = 0;
  const ds = DS.map(([t, ks], i) => {
    const [hl, xu] = c.gia[t] || [0, 0];
    return { i, ten: t, k: ks[0], co: dem(h, ks), hl: hl | 0, xu: xu | 0 };
  });
  const he = heCua(bi, fi).map((ks, j) => ({
    j, ten: tenHe(ks),
    mon: ks.map((k) => {
      const x = N.BY.get(k) || {};
      return { k, ten: ten(k), vt: VT[x.t] || "Món", lv: x.lv || 1, magic: (x.magic || []).slice(0, 6).map(fmtMagic) };
    }),
  }));
  return { bo: bi, fac: fi, hhl: hhl(h), xu: h.xu | 0, phai: PHAI, tenPhai: pf != null ? PHAI[pf] : "Chưa nhập phái", ds, he, gt: GT };
}
function _lam(h, b) {
  switch (b.viec) {
    case "mo": case "thoai": return mo(h);
    case "gt": return { talk: GT };
    case "xemDs": return xemDs(h);
    case "bo": return boDl(h, b.n);
    case "phaiKhac": return phaiKhac(h, b.n);
    case "he": return he(h, b.n);
    case "xemMon": return xemMon(h, b.n);
    case "doiHoi": return doiHoi(h, b.n);
    case "doi": return doi(h, b.n);
    case "shop": return shop(h);
    case "muaHoi": return muaHoi(h, b.n);
    case "mua": return mua(h, b.n);
    default: loi("Việc không rõ");
  }
}
const K = {
  ten: "lb", tde: "Bộ lệnh bài", dang: () => null,
  lam(h, b) {
    if (b.ui) {
      if (b.viec === "mo" || b.viec === "xemBo") return { lb: uiData(h, b.bo, b.fac) };
      const r = _lam(h, b);
      const msg = r.msg || (!r.tin && r.say ? stripHtml(r.say.text) : "");
      return { ...(msg ? { msg } : {}), ...(r.tin ? { tin: r.tin } : {}), lb: uiData(h, b.bo, b.fac) };
    }
    if (b.viec === "mo") return { moUi: "lb", lb: uiData(h, b.bo, b.fac) };
    return _lam(h, b);
  },
};
M.dangKy(K);
module.exports = { K, C, DS, BO, heCua, uiData };
