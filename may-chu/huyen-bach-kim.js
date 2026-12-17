// Huyền Kim / Bạch Kim (phần 5 — anh Khoai 11/12/2026 23:03, hạng mục 8 / mục 9 bảng phần 5: "làm cả hai").
// Nguồn 1:1 JX9 (bản VN):
//   HUYỀN KIM — script/global/fantasygoldequip/fantasygoldequip_head.lua + _npc.lua, item/xuanjinkuangshi.lua, settings/item/004/itemvalue/fantasygold*.txt:
//   - Trang bị bộ Phong Vân (Thanh Câu … Đằng Long, khoảng dòng 905–3204) lên Huyền Kim cấp 0: 1 Huyền Kim Chi Tinh đúng cấp của bộ (1–4) + ngân lượng
//     = giá trị Chi Tinh × 1000 (giá trị cấp n = 3^(n-1)). XOYO thêm 3 bộ Tinh Thần (Tinh Sương / Nguyệt Khuyết / Nhật Diệu) — dùng Chi Tinh cấp 4 như Đằng Long.
//   - Nâng cấp L -> L+1 (tối đa 10): đúng L+1 Hỗn Nguyên Linh Lộ + tối đa 6 Huyền Kim (giá trị cấp n = 3^(n-1)) + ngân lượng = mốc × 1000;
//     tỉ lệ = tổng giá trị Huyền Kim × 100 / mốc[L+1] (tối đa 100 %). Thất bại: mất Huyền Kim, Linh Lộ, ngân lượng; cấp giữ nguyên.
//   - Tháo Huyền Kim: trả lại Huyền Kim trị giá 88 % tổng mốc đã lên (tối đa 30 viên, ưu tiên cấp cao), trang bị về cấp 0.
//   - 3 Huyền Kim cùng cấp -> 1 cấp cao hơn (tối đa 10); 3 Huyền Kim Chi Tinh -> 1 cấp cao hơn (tối đa 4) — XOYO [玄金升级]; phí ghép của em.
//   - Thuộc tính theo cấp: dòng n = trị 0 cấp + (trị 10 cấp − trị 0 cấp) × cấp / 10 (platinaequip cột 0 cấp / 10 cấp — assets/data/huyen-bach-kim.json).
//   BẠCH KIM — script/global/platina_upgrade.lua + platina_head.lua, settings/task/equipex/platina_def.txt, settings/item/platina_magic*.txt:
//   - Hoàng Kim môn phái (39 món có trong platina_def) -> Bạch Kim [Thiên Tứ] cấp 0: 1 Bổ Thiên Thạch (trung) + 1 Huyền Tinh Khoáng Thạch + 1 Thần bí
//     khoáng thạch + 1000 vạn lượng (luôn thành công).
//   - Cường hóa +1 … +10: Bổ Thiên Thạch (tiểu 2.000 vạn / trung 1 ức / đại 10 ức điểm), 1000 vạn lượng; tỉ lệ = tổng điểm / (TASKRATE × mốc[cấp]),
//     mốc = 2000, 4000, 6000, 8000, 10000, 15000, 30000, 50000, 80000, 120000 (× 10000). Cấp 6→7 … 9→10 cần thêm Bắc Đẩu Luyện Kim Thuật quyển 1–4.
//     Thất bại: mất nguyên liệu + tiền. JX9 VN khóa ở +7 (nOpenLevel) — XOYO mở +10 -> mở +10 (cau-hinh p5.huyenBachKim.bkMax).
//   - 2 thuộc tính ẩn (platina_magicrate): từ +5, mỗi lần lên cấp chọn lại theo tỉ lệ của cấp đó.
// Trạng thái trên món: it.p5.hk = { lv, d0 } (Huyền Kim), it.p5.bk = { lv, an: [[khóa, trị], …] } (Bạch Kim); dòng mô tả it.p5.hk.txt / it.p5.bk.txt (itemtip.js).
// Vật phẩm THẬT (12/12 tối): Huyền Kim cấp 1 = ace:ms:3151, cấp 2–10 = p5:hk:<cấp>; Chi Tinh cấp 1 = ace:ms:3152, cấp 2–4 = p5:ct:<cấp>
// (assets/data/p5-items.json — JX9 dùng chung mã 3151/3152 khác cấp, Node không có cấp trên món nên tách khóa). h.ace.p5.hbk = { hk, ct } giờ
// chỉ là kho tạm (số ảo bản trước / khi hành trang đầy), đếm chung với hành trang (p5-vat.js). Khoáng Thạch 3153–3156 mở ra Huyền Kim thật.
// Thao tác: /api/viem-de { hd: "hbk", viec } — dòng "Huyền Kim · Bạch Kim" ở bảng nhiệm vụ.
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const HQ = () => require("./hoi-quan.js");
const V = require("./p5-vat.js"); // vật phẩm thật (p5-items.json): Huyền Kim cấp 2–10 = p5:hk:<cấp>, Chi Tinh cấp 2–4 = p5:ct:<cấp>; cấp 1 = ace:ms:3151 / 3152
const kHk = (c) => (+c === 1 ? "ace:ms:3151" : "p5:hk:" + c), kCt = (c) => (+c === 1 ? "ace:ms:3152" : "p5:ct:" + c);

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, soVn } = M;
const dong = ["Đóng", null];
const D = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/huyen-bach-kim.json"), "utf8")); } catch { return { hk: {}, bk: {}, khoang: [] }; } })();
const BK_GOC = new Map(Object.entries(D.bk || {}).map(([kp, v]) => [v.goc, kp]));
const GOC = {
  bkMax: 10, bkTien: 10000000, bkMoc: [2000, 4000, 6000, 8000, 10000, 15000, 30000, 50000, 80000, 120000].map((x) => x * 10000),
  bkDiem: { "ace:ms:1308": 20000000, "ace:ms:1309": 100000000, "ace:ms:1310": 1000000000 },
  bkSach: { 6: "ace:ms:2127", 7: "ace:ms:2160", 8: "ace:ms:2161", 9: "ace:ms:2162" },
  bkLen: { "ace:ms:1309": 1, "ace:ms:147": 1, "ace:ms:398": 1 },
  tinhThanCt: 4, // cấp Chi Tinh cho 3 bộ Tinh Thần
  ghepTien: 10000, // lượng × cấp khi ghép 3 -> 1
  // cửa hàng (bản thử): Xu
  gia: { linhLo: 5, ct1: 20, khoangTieu: 10, khoangTrung: 40, khoangDai: 150, khoangCuc: 500, btTieu: 5, btTrung: 20, btDai: 150, sach: 50, thanBi: 20, huyenTinh: 5 },
  roi: { vd: "3153", btg: "3154", pld: "3153", tk: "3153" }, roiTl: { vd: 1, btg: 0.5, pld: 0.3, tk: 1 }, // sự kiện -> Huyền Kim Khoáng Thạch (Viêm Đế xong / kết liễu Boss TG / thủy tặc đầu lĩnh 30 % / Tống Kim ≥ 3000)
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(tron(GOC, (N.CFG.p5 && N.CFG.p5.huyenBachKim) || {}), N.CFG.huyenBachKim || {}); // F10 → Cấu hình → huyenBachKim (đọc lúc dùng); p5.huyenBachKim cũ vẫn nhận
const GT3 = (n) => 3 ** (n - 1); // giá trị Huyền Kim / Chi Tinh cấp n
const KHOANG = { // JX9 item/xuanjinkuangshi.lua: [loại, cấp, tỉ lệ]
  3153: [["hk", 1, 15], ["hk", 2, 20], ["hk", 3, 35], ["hk", 4, 30]],
  3154: [["hk", 2, 10], ["hk", 3, 20], ["hk", 4, 50], ["hk", 5, 15], ["hk", 6, 5]],
  3155: [["hk", 4, 34], ["hk", 5, 40], ["hk", 6, 22], ["hk", 7, 2], ["hk", 8, 1], ["ct", 1, 1]],
  3156: [["hk", 5, 50], ["hk", 6, 20.5], ["hk", 7, 20], ["hk", 8, 5], ["hk", 9, 1], ["hk", 10, 0.5], ["ct", 1, 3]],
};
const tenMon = (k) => String((N.BY.get(k) || {}).n || k).trim();
const dem = (h, k) => HQ().demVat(h, k);
const tru = (h, k, n) => { if (!HQ().truVat(h, k, n)) loi(`Thiếu ${tenMon(k)}`); };
function tui(h) {
  const S = P5.p5(h); const T = (S.hbk = S.hbk && typeof S.hbk === "object" ? S.hbk : {});
  T.hk = T.hk && typeof T.hk === "object" ? T.hk : {}; T.ct = T.ct && typeof T.ct === "object" ? T.ct : {};
  Object.defineProperty(T, "_h", { value: h, enumerable: false, configurable: true });
  return T;
}
// đếm = hành trang + kho tạm cũ (T.hk / T.ct — số ảo bản trước, hoặc khi hành trang đầy)
const soHk = (T, c) => V.co(T._h, kHk(c), T.hk, c), soCt = (T, c) => V.co(T._h, kCt(c), T.ct, c);
const tienCo = (h) => Math.floor(+h.gold || 0);
const truTien = (h, n) => { if (tienCo(h) < n) loi(`Không đủ ngân lượng (cần ${soVn(n)} lượng)`); h.gold = tienCo(h) - n; };

// ---------- tìm món ----------
function moiMon(h) { return [...(h.bag || []).map((it) => ["t", it]), ...Object.entries(h.equip || {}).filter(([, it]) => it).map(([s, it]) => ["m:" + s, it])]; }
function timMon(h, u) { const r = moiMon(h).find(([, it]) => String(it.u) === String(u)); if (!r) loi("Không tìm thấy trang bị"); return r[1]; }
const Q = (it) => (it.p5 = it.p5 && typeof it.p5 === "object" ? it.p5 : {});
const dongSo = (k) => { const m = /:(\d+)$/.exec(k); return m ? +m[1] : 0; };
function khoangHk(k) { // -> { ct, moc } | null
  const x = D.hk[k]; if (!x) return null;
  if (x.bo) { const kh = D.khoang[D.khoang.length - 1]; return { ct: C().tinhThanCt, moc: kh[3] }; }
  const r = dongSo(k), kh = D.khoang.find((a) => r >= a[0] && r <= a[1]);
  return kh ? { ct: kh[2], moc: kh[3] } : null;
}

// ---------- tính lại dòng ----------
function apHk(it) {
  const x = D.hk[it.k], H = Q(it).hk; if (!x || !H) return;
  if (!Array.isArray(H.d0)) H.d0 = (it.d || []).map((l) => +l[1] || 0);
  const lv = H.lv | 0;
  it.d = (it.d || []).map((l, i) => { const L = x.l[i]; if (!L || L[0] !== l[0]) return l; const v = Math.round((H.d0[i] || L[1]) + (L[2] - L[1]) * lv / 10); const o = l.slice(); o[1] = v; return o; });
  H.txt = [`Huyền Kim cấp ${lv}/10`];
}
function apBk(it) {
  const x = D.bk[it.k], B = Q(it).bk; if (!x || !B) return;
  const lv = B.lv | 0;
  const mg = (N.BY.get(it.k) || {}).magic || [];
  it.d = x.l.map((L, i) => { const v = Math.round(L[1] + (L[2] - L[1]) * lv / 10), m = mg[i]; return m && m[0] === L[0] && m[5] > 0 ? [L[0], v, m[5]] : [L[0], v]; });
  B.txt = [`Bạch Kim +${lv}`, ...(B.an || []).map(([k, v]) => `Thuộc tính ẩn: ${moTaDong(k, v)}`)];
}
const ATTR = (() => { try { return Object.fromEntries((JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/attr.json"), "utf8")).attrs || []).map((a) => [a.key, a.vi])); } catch { return {}; } })();
function moTaDong(k, v) { const t = ATTR[k]; return t ? t.replace(/#d\d[+\-~]?/gi, String(v)).replace(/#[a-z]\d[+\-~]?/gi, "").replace(/\s+:/g, ":").replace(/<[^>]*>/g, "") : `${k} ${v}`; }
// 2 thuộc tính ẩn Bạch Kim của món đang mặc -> chỉ số
P5.nguonCs("bachKim", (h) => { const r = []; for (const it of Object.values(h.equip || {})) { const B = it && it.p5 && it.p5.bk; if (B && Array.isArray(B.an)) for (const [k, v] of B.an) r.push([k, v]); } return r; });

// ---------- hộp thoại ----------
function mo(h) {
  const T = tui(h);
  const hk = Array.from({ length: 10 }, (_, i) => [i + 1, soHk(T, i + 1)]).filter(([, n]) => n > 0).map(([c, n]) => `${n} cấp ${c}`).join(", ") || "không có";
  const ct = Array.from({ length: 4 }, (_, i) => [i + 1, soCt(T, i + 1)]).filter(([, n]) => n > 0).map(([c, n]) => `${n} cấp ${c}`).join(", ") || "không có";
  return say(`Thợ Rèn Huyền Kim · Thần Bí Thợ Rèn<enter>Huyền Kim: ${hk}<enter>Huyền Kim Chi Tinh: ${ct}<enter>Hỗn Nguyên Linh Lộ: ${dem(h, "ace:ms:2312")} · Ngân lượng: ${soVn(tienCo(h))}`, [
    ["Huyền Kim: chọn trang bị", "dsHk"], ["Bạch Kim: chọn trang bị", "dsBk"], ["Ghép Huyền Kim / Chi Tinh (3 -> 1)", "ghepDs"],
    ["Mở Huyền Kim Khoáng Thạch trong hành trang", "cat"], ["Cửa hàng nguyên liệu", "shop"], ["Giới thiệu", "gt"], dong]);
}
const GT = ["Huyền Kim: trang bị bộ Phong Vân Tái Khởi (Thanh Câu → Đằng Long) và Tinh Thần (Tinh Sương, Nguyệt Khuyết, Nhật Diệu) dùng 1 Huyền Kim Chi Tinh đúng cấp của bộ + ngân lượng để lên Huyền Kim cấp 0, sau đó nâng tới cấp 10.",
  "Nâng cấp Huyền Kim cần đúng (cấp hiện tại + 1) Hỗn Nguyên Linh Lộ và tối đa 6 viên Huyền Kim; Huyền Kim càng cao cấp tỉ lệ càng lớn. Thất bại mất Huyền Kim, Linh Lộ và ngân lượng nhưng trang bị giữ cấp. Có thể tháo Huyền Kim lấy lại 88% giá trị.",
  "3 Huyền Kim cùng cấp ghép thành 1 viên cấp cao hơn (tối đa cấp 10); 3 Huyền Kim Chi Tinh ghép thành 1 cấp cao hơn (tối đa cấp 4). Huyền Kim Khoáng Thạch mở ra Huyền Kim.",
  "Bạch Kim: Hoàng Kim môn phái + 1 Bổ Thiên Thạch (trung) + 1 Huyền Tinh Khoáng Thạch + 1 Thần bí khoáng thạch + 1000 vạn lượng chế thành Bạch Kim. Cường hóa +1 → +10 bằng Bổ Thiên Thạch, cấp 6 trở lên cần thêm Bắc Đẩu Luyện Kim Thuật. Từ +5 có 2 thuộc tính ẩn."];

function dsHk(h) {
  const o = [];
  for (const [ch, it] of moiMon(h)) { if (!D.hk[it.k]) continue; const H = it.p5 && it.p5.hk; o.push([`${ch === "t" ? "" : "[Đang mặc] "}${tenMon(it.k)}${H ? ` — Huyền Kim ${H.lv | 0}` : " — chưa Huyền Kim"}`, "hk", String(it.u)]); }
  if (!o.length) return say("Không có trang bị bộ Phong Vân / Tinh Thần nào (hành trang + đang mặc).", [["Trở lại", "mo"]]);
  return say("Chọn trang bị:", [...o.slice(0, 30), ["Trở lại", "mo"]]);
}
function hk(h, u) {
  const it = timMon(h, u), H = it.p5 && it.p5.hk, kh = khoangHk(it.k); if (!kh) loi("Trang bị này không lên Huyền Kim được");
  if (!H) {
    const tien = GT3(kh.ct) * 1000;
    return say(`${Y(tenMon(it.k))}<enter>Lên Huyền Kim cấp 0 cần 1 Huyền Kim Chi Tinh cấp ${kh.ct} (có ${soCt(tui(h), kh.ct)}) + ${soVn(tien)} lượng.`, [["Lên Huyền Kim", "hkLen", String(u)], ["Trở lại", "dsHk"]]);
  }
  const lv = H.lv | 0, o = [];
  if (lv < 10) o.push(["Nâng cấp", "hkNangHoi", String(u)]);
  if (lv > 0) o.push(["Tháo Huyền Kim (lấy lại 88 %)", "hkThaoHoi", String(u)]);
  o.push(["Trở lại", "dsHk"]);
  return say(`${Y(tenMon(it.k))} — Huyền Kim cấp ${Y(lv)}/10<enter>${xemDong(it)}`, o);
}
const xemDong = (it) => (it.d || []).map((l) => moTaDong(l[0], l[1])).join("<enter>");
function hkLen(h, u) {
  const it = timMon(h, u), kh = khoangHk(it.k), T = tui(h); if (!kh) loi("Trang bị này không lên Huyền Kim được");
  if (it.p5 && it.p5.hk) loi("Đã là Huyền Kim");
  if (soCt(T, kh.ct) < 1) loi(`Cần 1 Huyền Kim Chi Tinh cấp ${kh.ct}`);
  truTien(h, GT3(kh.ct) * 1000); V.bot(h, kCt(kh.ct), 1, T.ct, kh.ct);
  Q(it).hk = { lv: 0 }; apHk(it); P5.tinhCs(h);
  return { ...hk(h, u), msg: `${tenMon(it.k)} đã lên Huyền Kim cấp 0` };
}
// chọn Huyền Kim bỏ vào: n = "u:c1,c2,…" (tối đa 6 viên — cấp từng viên)
function hkNangHoi(h, n) {
  const [u, ds] = String(n || "").split(":"); const it = timMon(h, u), H = it.p5 && it.p5.hk, kh = khoangHk(it.k); if (!H || !kh) loi("Chưa là Huyền Kim");
  const lv = H.lv | 0; if (lv >= 10) loi("Đã cấp 10");
  const T = tui(h), chon = (ds ? ds.split(",").map((x) => x | 0).filter((x) => x >= 1 && x <= 10) : []).slice(0, 6);
  const cn = {}; for (const c of chon) cn[c] = (cn[c] | 0) + 1;
  for (const [c, q] of Object.entries(cn)) if (soHk(T, c) < q) loi(`Không đủ Huyền Kim cấp ${c}`);
  const gt = chon.reduce((a, c) => a + GT3(c), 0), moc = kh.moc[lv], tl = Math.min(100, Math.floor(gt * 100 / moc));
  const o = [];
  if (chon.length < 6) for (let c = 10; c >= 1; c--) if (soHk(T, c) - (cn[c] | 0) > 0) o.push([`+ Huyền Kim cấp ${c} (còn ${soHk(T, c) - (cn[c] | 0)})`, "hkNangHoi", `${u}:${[...chon, c].join(",")}`]);
  if (chon.length) o.unshift([`Nâng cấp (tỉ lệ ${tl}%)`, "hkNang", `${u}:${chon.join(",")}`], ["Bỏ chọn", "hkNangHoi", String(u)]);
  o.push(["Trở lại", "hk", String(u)]);
  return say(`${Y(tenMon(it.k))}: Huyền Kim ${lv} → ${lv + 1}<enter>Cần ${lv + 1} Hỗn Nguyên Linh Lộ (có ${dem(h, "ace:ms:2312")}), ${soVn(moc * 1000)} lượng.<enter>Đã chọn: ${chon.length ? chon.map((c) => "cấp " + c).join(", ") : "chưa có"} — giá trị ${gt}/${moc}, tỉ lệ ${Y(tl + "%")}`, o);
}
function hkNang(h, n) {
  const [u, ds] = String(n || "").split(":"); const it = timMon(h, u), H = it.p5 && it.p5.hk, kh = khoangHk(it.k); if (!H || !kh) loi("Chưa là Huyền Kim");
  const lv = H.lv | 0; if (lv >= 10) loi("Đã cấp 10");
  const T = tui(h), chon = (ds || "").split(",").map((x) => x | 0).filter((x) => x >= 1 && x <= 10);
  if (!chon.length) loi("Chưa chọn Huyền Kim"); if (chon.length > 6) loi("Mỗi lần tối đa 6 Huyền Kim");
  const cn = {}; for (const c of chon) cn[c] = (cn[c] | 0) + 1;
  for (const [c, q] of Object.entries(cn)) if (soHk(T, c) < q) loi(`Không đủ Huyền Kim cấp ${c}`);
  if (dem(h, "ace:ms:2312") < lv + 1) loi(`Cần đúng ${lv + 1} Hỗn Nguyên Linh Lộ`);
  const moc = kh.moc[lv], tl = Math.min(100, Math.floor(chon.reduce((a, c) => a + GT3(c), 0) * 100 / moc));
  truTien(h, moc * 1000); tru(h, "ace:ms:2312", lv + 1); for (const [c, q] of Object.entries(cn)) V.bot(h, kHk(c), q, T.hk, c);
  const ok = Math.floor(Math.random() * 100) + 1 <= tl;
  if (ok) { H.lv = lv + 1; apHk(it); P5.tinhCs(h); P5.phat(h, "hk", { lv: H.lv }); }
  return { ...hk(h, u), msg: ok ? `Chúc mừng! ${tenMon(it.k)} lên Huyền Kim cấp ${H.lv}` : `Nâng cấp thất bại (tỉ lệ ${tl}%) — mất ${chon.length} Huyền Kim, ${lv + 1} Hỗn Nguyên Linh Lộ và ${soVn(moc * 1000)} lượng` };
}
function traLai(gt) { // JX9 FantasyGoldEquipValueToFantasyGoldCount: tối đa 30 viên, cấp cao trước
  const r = {}; let con = gt, tong = 0;
  for (let c = 10; c >= 1 && tong < 30; c--) { let q = Math.floor(con / GT3(c)); if (tong + q > 30) q = 30 - tong; if (q > 0) { r[c] = q; tong += q; con -= q * GT3(c); } }
  return r;
}
function hkThaoHoi(h, u) {
  const it = timMon(h, u), H = it.p5 && it.p5.hk, kh = khoangHk(it.k); if (!H || !(H.lv > 0)) loi("Huyền Kim cấp 0 không tháo được");
  const r = traLai(Math.floor(kh.moc.slice(0, H.lv).reduce((a, b) => a + b, 0) * 0.88));
  return say(`Tháo Huyền Kim ${Y(tenMon(it.k))} (cấp ${H.lv} → 0), nhận lại: ${Object.entries(r).map(([c, q]) => `${q} Huyền Kim cấp ${c}`).join(", ") || "không có"}?`, [["Tháo", "hkThao", String(u)], ["Trở lại", "hk", String(u)]]);
}
function hkThao(h, u) {
  const it = timMon(h, u), H = it.p5 && it.p5.hk, kh = khoangHk(it.k); if (!H || !(H.lv > 0)) loi("Huyền Kim cấp 0 không tháo được");
  const r = traLai(Math.floor(kh.moc.slice(0, H.lv).reduce((a, b) => a + b, 0) * 0.88)), T = tui(h);
  for (const [c, q] of Object.entries(r)) V.them(h, kHk(c), q, T.hk, c);
  H.lv = 0; apHk(it); P5.tinhCs(h);
  return { ...hk(h, u), msg: `Đã tháo Huyền Kim: ${Object.entries(r).map(([c, q]) => `${q} cấp ${c}`).join(", ")}` };
}

// ---------- Bạch Kim ----------
const tach = (n) => { const s = String(n || ""), i = s.indexOf(":"); return i < 0 ? [s, ""] : [s.slice(0, i), s.slice(i + 1)]; };
function dsBk(h) {
  const o = [];
  for (const [ch, it] of moiMon(h)) {
    const B = it.p5 && it.p5.bk, laGoc = BK_GOC.has(it.k);
    if (!laGoc && !(D.bk[it.k] && B)) continue;
    o.push([`${ch === "t" ? "" : "[Đang mặc] "}${tenMon(it.k)}${B ? ` — Bạch Kim +${B.lv | 0}` : " — Hoàng Kim"}`, "bk", String(it.u)]);
  }
  if (!o.length) return say("Không có trang bị Hoàng Kim môn phái nào chế được Bạch Kim (39 món như JX9), hay trang bị Bạch Kim nào.", [["Trở lại", "mo"]]);
  return say("Chọn trang bị:", [...o.slice(0, 30), ["Trở lại", "mo"]]);
}
function bk(h, u) {
  const it = timMon(h, u), B = it.p5 && it.p5.bk, c = C();
  if (!B) {
    const kp = BK_GOC.get(it.k); if (!kp) loi("Trang bị này không chế Bạch Kim được");
    const can = Object.entries(c.bkLen).map(([k, q]) => `${q} ${tenMon(k)} (có ${dem(h, k)})`).join(", ");
    return say(`${Y(tenMon(it.k))} → ${Y(tenMon(kp))}<enter>Cần ${can} + ${soVn(c.bkTien)} lượng.<enter>Thuộc tính Bạch Kim cấp 0:<enter>${D.bk[kp].l.map((L) => moTaDong(L[0], L[1])).join("<enter>")}`,
      [["Chế tạo Bạch Kim", "bkLen", String(u)], ["Trở lại", "dsBk"]]);
  }
  const o = []; if ((B.lv | 0) < c.bkMax) o.push(["Cường hóa", "bkNangHoi", String(u)]); o.push(["Trở lại", "dsBk"]);
  return say(`${Y(tenMon(it.k))} — Bạch Kim +${Y(B.lv | 0)}<enter>${xemDong(it)}${(B.an || []).length ? "<enter>Ẩn: " + B.an.map(([k, v]) => moTaDong(k, v)).join("; ") : ""}`, o);
}
function bkLen(h, u) {
  const it = timMon(h, u), c = C(), kp = BK_GOC.get(it.k); if (!kp) loi("Trang bị này không chế Bạch Kim được");
  for (const [k, q] of Object.entries(c.bkLen)) if (dem(h, k) < q) loi(`Thiếu ${tenMon(k)}`);
  truTien(h, c.bkTien); for (const [k, q] of Object.entries(c.bkLen)) tru(h, k, q);
  const cu = tenMon(it.k); it.k = kp; it.m = (N.BY.get(kp) || {}).lv || it.m; Q(it).bk = { lv: 0, an: [] }; delete Q(it).hk; apBk(it); P5.tinhCs(h);
  return { ...bk(h, u), msg: `Chế tạo thành công: ${cu} → ${tenMon(kp)}` };
}
// n = "u:k1,k2,…" (Bổ Thiên Thạch chọn bỏ vào)
function bkNangHoi(h, n) {
  const [u, ds] = tach(n); const it = timMon(h, u), B = it.p5 && it.p5.bk, c = C(); if (!B || !D.bk[it.k]) loi("Chưa là Bạch Kim");
  const lv = B.lv | 0; if (lv >= c.bkMax) loi(`Đã +${c.bkMax}`);
  const chon = (ds ? ds.split(",") : []).filter((k) => c.bkDiem[k]); const cn = {}; for (const k of chon) cn[k] = (cn[k] | 0) + 1;
  for (const [k, q] of Object.entries(cn)) if (dem(h, k) < q) loi(`Không đủ ${tenMon(k)}`);
  const diem = chon.reduce((a, k) => a + c.bkDiem[k], 0), can = D.bk[it.k].tl * c.bkMoc[lv], tl = Math.min(100, Math.floor(diem * 100 / can));
  const sach = c.bkSach[lv], o = [];
  for (const k of Object.keys(c.bkDiem)) if (dem(h, k) - (cn[k] | 0) > 0) o.push([`+ ${tenMon(k)} (còn ${dem(h, k) - (cn[k] | 0)})`, "bkNangHoi", `${u}:${[...chon, k].join(",")}`]);
  if (chon.length) o.unshift([`Cường hóa (tỉ lệ ${tl}%)`, "bkNang", `${u}:${chon.join(",")}`], ["Bỏ chọn", "bkNangHoi", String(u)]);
  o.push(["Trở lại", "bk", String(u)]);
  return say(`${Y(tenMon(it.k))}: +${lv} → +${lv + 1}<enter>Cần ${soVn(c.bkTien)} lượng${sach ? ` + 1 ${tenMon(sach)} (có ${dem(h, sach)})` : ""}. Thất bại mất nguyên liệu và tiền.<enter>Đã chọn ${chon.length} Bổ Thiên Thạch — ${soVn(diem)}/${soVn(can)} điểm, tỉ lệ ${Y(tl + "%")}`, o);
}
function chonAn(B, lv, an) { // 2 thuộc tính ẩn từ +5 (cấp 5–9 có bảng; +10 giữ như +9)
  const L = Math.min(9, lv); if (L < 5) return;
  B.an = ["1", "2"].map((sk) => { const ds = ((an || {})[sk] || {})[String(L)] || []; const tong = ds.reduce((a, x) => a + x[0], 0); if (!tong) return null; let r = Math.random() * tong; for (const x of ds) { r -= x[0]; if (r < 0) return [x[1], x[2]]; } return [ds[ds.length - 1][1], ds[ds.length - 1][2]]; }).filter(Boolean);
}
function bkNang(h, n) {
  const [u, ds] = tach(n); const it = timMon(h, u), B = it.p5 && it.p5.bk, c = C(), x = D.bk[it.k]; if (!B || !x) loi("Chưa là Bạch Kim");
  const lv = B.lv | 0; if (lv >= c.bkMax) loi(`Đã +${c.bkMax}`);
  const chon = (ds || "").split(",").filter((k) => c.bkDiem[k]); if (!chon.length) loi("Chưa chọn Bổ Thiên Thạch");
  const cn = {}; for (const k of chon) cn[k] = (cn[k] | 0) + 1;
  for (const [k, q] of Object.entries(cn)) if (dem(h, k) < q) loi(`Không đủ ${tenMon(k)}`);
  const sach = c.bkSach[lv]; if (sach && dem(h, sach) < 1) loi(`Cần 1 ${tenMon(sach)}`);
  const tl = Math.min(100, Math.floor(chon.reduce((a, k) => a + c.bkDiem[k], 0) * 100 / (x.tl * c.bkMoc[lv])));
  truTien(h, c.bkTien); for (const [k, q] of Object.entries(cn)) tru(h, k, q); if (sach) tru(h, sach, 1);
  const ok = Math.random() * 100 < tl;
  if (ok) { B.lv = lv + 1; chonAn(B, B.lv, x.an); apBk(it); P5.tinhCs(h); }
  return { ...bk(h, u), msg: ok ? `Cường hóa thành công: ${tenMon(it.k)} +${B.lv}` : `Cường hóa thất bại (tỉ lệ ${tl}%), mất nguyên liệu và ${soVn(c.bkTien)} lượng` };
}

// ---------- ghép, cất, cửa hàng ----------
function ghepDs(h) {
  const T = tui(h), o = [];
  for (let c = 1; c < 10; c++) if (soHk(T, c) >= 3) o.push([`3 Huyền Kim cấp ${c} → 1 cấp ${c + 1} (${soVn(C().ghepTien * c)} lượng)`, "ghep", `hk:${c}`]);
  for (let c = 1; c < 4; c++) if (soCt(T, c) >= 3) o.push([`3 Huyền Kim Chi Tinh cấp ${c} → 1 cấp ${c + 1} (${soVn(C().ghepTien * c)} lượng)`, "ghep", `ct:${c}`]);
  o.push(["Trở lại", "mo"]);
  return say(o.length > 1 ? "Chọn ghép:" : "Chưa đủ 3 viên cùng cấp nào.", o);
}
function ghep(h, n) {
  const [l, cs] = String(n || "").split(":"), c = cs | 0, T = tui(h), max = l === "ct" ? 4 : 10, B = l === "ct" ? T.ct : T.hk, kf = l === "ct" ? kCt : kHk;
  if (!(c >= 1 && c < max)) loi("Cấp không hợp lệ"); if ((l === "ct" ? soCt(T, c) : soHk(T, c)) < 3) loi("Cần 3 viên cùng cấp");
  truTien(h, C().ghepTien * c); V.bot(h, kf(c), 3, B, c); V.them(h, kf(c + 1), 1, B, c + 1);
  return { ...ghepDs(h), msg: `Ghép được 1 ${l === "ct" ? "Huyền Kim Chi Tinh" : "Huyền Kim"} cấp ${c + 1}` };
}
function moKhoang(h, p, n, tin) {
  const T = tui(h), ds = KHOANG[p]; if (!ds) return;
  for (let i = 0; i < n; i++) {
    const tong = ds.reduce((a, x) => a + x[2], 0); let r = Math.random() * tong, x = ds[ds.length - 1];
    for (const y of ds) { r -= y[2]; if (r < 0) { x = y; break; } }
    if (x[0] === "ct") V.them(h, kCt(x[1]), 1, T.ct, x[1]); else V.them(h, kHk(x[1]), 1, T.hk, x[1]);
    tin.push(`${tenMon("ace:ms:" + p)}: nhận ${x[0] === "ct" ? "Huyền Kim Chi Tinh" : "Huyền Kim"} cấp ${x[1]}`);
  }
}
function cat(h) {
  const T = tui(h), tin = [];
  void T;
  for (const p of [3153, 3154, 3155, 3156]) { const q = dem(h, "ace:ms:" + p); if (q) { tru(h, "ace:ms:" + p, q); moKhoang(h, p, q, tin); } }
  return { ...mo(h), msg: tin.length ? tin.join(" · ") : "Không có Huyền Kim Khoáng Thạch trong hành trang" };
}
const HANG = () => { const g = C().gia; return [
  ["Hỗn Nguyên Linh Lộ", "ace:ms:2312", g.linhLo], ["Huyền Kim Chi Tinh cấp 1", "ct1", g.ct1], ["Huyền Kim Khoáng Thạch (tiểu)", "ace:ms:3153", g.khoangTieu],
  ["Huyền Kim Khoáng Thạch (trung)", "ace:ms:3154", g.khoangTrung], ["Huyền Kim Khoáng Thạch (đại)", "ace:ms:3155", g.khoangDai], ["Huyền Kim Khoáng Thạch (cực lớn)", "ace:ms:3156", g.khoangCuc],
  ["Mảnh Bổ Thiên Thạch (tiểu)", "ace:ms:1308", g.btTieu], ["Mảnh Bổ Thiên Thạch (trung)", "ace:ms:1309", g.btTrung], ["Mảnh Bổ Thiên Thạch (đại)", "ace:ms:1310", g.btDai],
  ["Bắc Đẩu Luyện Kim Thuật (Quyển 1)", "ace:ms:2127", g.sach], ["Bắc Đẩu Luyện Kim Thuật (Quyển 2)", "ace:ms:2160", g.sach], ["Bắc Đẩu Luyện Kim Thuật (Quyển 3)", "ace:ms:2161", g.sach],
  ["Bắc Đẩu Luyện Kim Thuật (Quyển 4)", "ace:ms:2162", g.sach], ["Thần bí khoáng thạch", "ace:ms:398", g.thanBi], ["Huyền Tinh Khoáng Thạch", "ace:ms:147", g.huyenTinh]]; };
function shop(h) { return say(`Cửa hàng nguyên liệu (Xu: ${Y(soVn(h.xu | 0))})`, [...HANG().map((x, i) => [`${x[0]} — ${x[2]} Xu`, "mua", `${i}:1`]), ["Trở lại", "mo"]]); }
function mua(h, n) {
  const [i, q0] = String(n || "").split(":"), x = HANG()[i | 0], q = Math.max(1, Math.min(99, q0 | 0)); if (!x) loi("Món không rõ");
  if ((h.xu | 0) < x[2] * q) loi(`Không đủ Xu (cần ${x[2] * q})`);
  if (x[1] === "ct1") { const T = tui(h); V.them(h, kCt(1), q, T.ct, 1); }
  else if (/^ace:ms:315[3-6]$/.test(x[1])) { const tin = []; moKhoang(h, +x[1].split(":")[2], q, tin); h.xu = (h.xu | 0) - x[2] * q; return { ...shop(h), msg: tin.join(" · ") }; }
  else { const r = HQ().phatItem(h, x[1], q); if (!r.ok) loi(r.msg || "Hành trang không đủ chỗ trống!"); }
  h.xu = (h.xu | 0) - x[2] * q;
  return { ...shop(h), msg: `Mua ${q} ${x[0]}` };
}
// rơi Huyền Kim Khoáng Thạch -> mở thẳng vào túi Huyền Kim
P5.dangKy("huyenKim", (h, loai, d) => {
  const r = C().roi, tl = C().roiTl, tin = [], co = (x) => Math.random() < (+tl[x] || 0);
  if (loai === "vd" && d.xong && co("vd")) moKhoang(h, +r.vd, 1, tin);
  if (loai === "btg" && d.ketLieu && co("btg")) moKhoang(h, +r.btg, 1, tin);
  if (loai === "pld" && (d.dl | 0) > 0 && co("pld")) moKhoang(h, +r.pld, 1, tin);
  if (loai === "tk" && (d.diem | 0) >= 3000 && co("tk")) moKhoang(h, +r.tk, 1, tin);
  return tin;
});

function uiData(h) {
  const T = tui(h), c = C();
  const hkTb = [], bkTb = [];
  for (const [ch, it] of moiMon(h)) {
    const xHk = D.hk[it.k], kh = xHk ? khoangHk(it.k) : null;
    if (xHk && kh) {
      const H = it.p5 && it.p5.hk, lv = H ? H.lv | 0 : 0;
      const dongTruoc = (it.d || []).map((l) => moTaDong(l[0], l[1]));
      const d0 = H && Array.isArray(H.d0) ? H.d0 : (it.d || []).map((l) => +l[1] || 0);
      const nextLv = H ? Math.min(10, lv + 1) : 0;
      const dongSau = (it.d || []).map((l, i) => {
        const L = xHk.l[i];
        if (!L || L[0] !== l[0]) return moTaDong(l[0], l[1]);
        const v = Math.round((d0[i] || L[1]) + (L[2] - L[1]) * nextLv / 10);
        return moTaDong(l[0], v);
      });
      const thaoTra = H && lv > 0
        ? Object.entries(traLai(Math.floor(kh.moc.slice(0, lv).reduce((a, b) => a + b, 0) * 0.88))).map(([cc, q]) => ({ c: +cc, q }))
        : [];
      hkTb.push({
        u: String(it.u), k: it.k, ten: tenMon(it.k), mac: ch !== "t",
        isHk: !!H, lv, ctLv: kh.ct, ctCo: soCt(T, kh.ct), ctTien: GT3(kh.ct) * 1000,
        moc: H && lv < 10 ? kh.moc[lv] : 0, linhLoCan: H && lv < 10 ? lv + 1 : 0,
        dongTruoc, dongSau, thaoTra,
      });
    }
    const B = it.p5 && it.p5.bk, laGoc = BK_GOC.has(it.k);
    if (laGoc || (D.bk[it.k] && B)) {
      const lv = B ? B.lv | 0 : 0, kpK = laGoc ? BK_GOC.get(it.k) : it.k, xBk = D.bk[kpK];
      const dongTruoc = (it.d || []).map((l) => moTaDong(l[0], l[1]));
      const dongSau = xBk
        ? xBk.l.map((L) => moTaDong(L[0], B ? Math.round(L[1] + (L[2] - L[1]) * Math.min(c.bkMax, lv + 1) / 10) : L[1]))
        : [];
      const sachK = B && c.bkSach[lv] ? c.bkSach[lv] : "";
      bkTb.push({
        u: String(it.u), k: it.k, ten: tenMon(it.k), mac: ch !== "t",
        isBk: !!B, lv, bkMax: c.bkMax, kpK, kpTen: tenMon(kpK),
        canLen: Object.entries(c.bkLen).map(([k, q]) => ({ k, ten: tenMon(k), q, co: dem(h, k) })),
        dongTruoc, dongSau,
        an: B && Array.isArray(B.an) ? B.an.map(([k, v]) => moTaDong(k, v)) : [],
        bkTien: c.bkTien, bkCan: B && lv < c.bkMax && xBk ? xBk.tl * c.bkMoc[lv] : 0,
        sachK, sachTen: sachK ? tenMon(sachK) : "", sachCo: sachK ? dem(h, sachK) : 0,
      });
    }
  }
  const hkKho = Array.from({ length: 10 }, (_, i) => ({ c: i + 1, k: kHk(i + 1), co: soHk(T, i + 1), gt: GT3(i + 1) }));
  const ctKho = Array.from({ length: 4 }, (_, i) => ({ c: i + 1, k: kCt(i + 1), co: soCt(T, i + 1) }));
  const btKho = Object.entries(c.bkDiem).map(([k, diem]) => ({ k, ten: tenMon(k), diem, co: dem(h, k) }));
  const khoangTong = [3153, 3154, 3155, 3156].reduce((a, p) => a + dem(h, "ace:ms:" + p), 0);
  return {
    hkTb, bkTb, hkKho, ctKho, btKho,
    linhLo: dem(h, "ace:ms:2312"), khoangTong, gold: tienCo(h), xu: h.xu | 0,
    ghepTien: c.ghepTien, shop: HANG().map((x, i) => ({ i, ten: x[0], k: x[1], xu: x[2] })),
  };
}
const moUi = (h) => ({ moUi: "hbk", hbk: uiData(h) });

const K = {
  ten: "hbk", tde: "Huyền Kim · Bạch Kim", dang: () => null,
  lam(h, b) {
    if (b.ui) {
      const r = b.viec === "mo" ? {} : K._lam(h, b);
      return { ...(r && r.msg ? { msg: r.msg } : {}), ...(r && r.tin ? { tin: r.tin } : {}), hbk: uiData(h) };
    }
    if (b.viec === "mo") return moUi(h);
    return K._lam(h, b);
  },
  _lam(h, b) {
    switch (b.viec) {
      case "thoai": return mo(h);
      case "gt": return { talk: GT };
      case "dsHk": return dsHk(h);
      case "hk": return hk(h, b.n);
      case "hkLen": return hkLen(h, b.n);
      case "hkNangHoi": return hkNangHoi(h, b.n);
      case "hkNang": return hkNang(h, b.n);
      case "hkThaoHoi": return hkThaoHoi(h, b.n);
      case "hkThao": return hkThao(h, b.n);
      case "dsBk": return dsBk(h);
      case "bk": return bk(h, b.n);
      case "bkLen": return bkLen(h, b.n);
      case "bkNangHoi": return bkNangHoi(h, b.n);
      case "bkNang": return bkNang(h, b.n);
      case "ghepDs": return ghepDs(h);
      case "ghep": return ghep(h, b.n);
      case "cat": return cat(h);
      case "shop": return shop(h);
      case "mua": return mua(h, b.n);
      default: loi("Việc không rõ");
    }
  },
};
M.dangKy(K);
module.exports = { K, C, D, tui, apHk, apBk, khoangHk, traLai };
