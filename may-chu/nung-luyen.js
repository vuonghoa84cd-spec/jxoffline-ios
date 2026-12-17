// Nung luyện — Dung luyện Văn Cương (phần 5, hạng mục 9 — anh Khoai: "làm chuẩn bản jx9 và xoyo").
// Nguồn JX9 (bản VN): script/global/global_tiejiang.lua (Thợ Rèn: "Trang bị dung luyện"), script/global/smelt_system.lua (DoSmeltEquip /
// DoUnSmeltEquip — mã lỗi), script/global/smeltsystem/smeltupgrade.lua + lang.lua (Văn Tinh nâng / phân giải, Văn Cương nâng),
// script/item/item_jingtiekuang.lua, item_jingjingkuang.lua (tỉ lệ mở quặng), settings/item/004/fusion.txt, smeltupgradetable.txt,
// goldequip.txt cột 58/59 + platinaequip.txt cột 66/67 (sức chứa); XOYO functioninfo [熔炼系统] (cùng quy tắc, bổ sung số liệu bộ XOYO).
//   - Dung luyện: 1 Văn Cương + 100 vạn lượng lên trang bị Hoàng Kim / Bạch Kim / Phong Vân / Tinh Thần có sức chứa > 0. Chặn khi: loại trang bị
//     không hợp Văn Cương (FUSION_POS_ERROR), đã đủ số Văn Cương (FUSION_LIMIT), phẩm chất Văn Cương cao hơn mức trang bị cho (QUALITY_LIMIT),
//     trên trang bị đã có Văn Cương cùng loại thuộc tính (MAGIC_EXIST).
//   - Thí luyện (gỡ): 1 Huyền Hỏa Than + 100 vạn lượng, trả lại TẤT CẢ Văn Cương, trang bị hết thuộc tính dung luyện (bản VN; XOYO dùng 2000 kim đĩnh).
//   - Văn Cương cấp n + 1 Văn Tinh cùng loại cùng cấp -> Văn Cương cấp n+1 (tối đa 10).
//   - Văn Tinh: 2 viên giống nhau + 20 vạn -> 1 viên cấp cao hơn (Văn Tinh cấp 10 không nâng); phân giải 1 viên + 20 vạn -> 2 viên cấp thấp hơn.
//   - Tinh Thiết Khoáng: mở ra 1 Văn Cương cấp 2–4 (25 loại); Tinh Tinh Khoáng: tốn 1 Huyền Hỏa Than, ra 1 Văn Tinh cấp 1–6.
//     Mảnh ×10 -> Khoáng không nguyên chất -> Khoáng (JX9 longmenbiaoju).
//   - Lần đầu "nộp trang bị đã dung luyện" cho Thợ Rèn: 2000 vạn kinh nghiệm (global_tiejiang.lua onFirstTime).
// Loại trang bị (fusion.txt "可熔炼装备类型"): 1 vũ khí (cận + tầm xa), 2 áo, 3 nhẫn, 4 dây chuyền, 5 giày, 6 thắt lưng, 7 nón, 8 bao tay, 9 ngọc bội,
// 13 Ngũ Hành ấn — theo cách đánh số trang bị JX (it.t của Node), riêng 1 em gộp cả 2 loại vũ khí.
// Thuộc tính tấn công (gây thụ thương, choáng, trúng độc, chậm…) chỉ có tác dụng khi võ công của nhân vật có hiệu ứng đó (như JX9 ghi chú).
// Văn Tinh là vật phẩm thật của Node (ace:ms:3560–3911). Văn Cương (JX9 genre 8, 350 loại) Node không có -> 12/12 tối thêm thành vật phẩm thật
// "p5:vc:<P>" (assets/data/p5-items.json, hình XOYO item/fusion theo fusion.txt cột 5). h.ace.p5.nl.vc { P: số } chỉ còn là kho tạm (số ảo bản
// trước / khi hành trang đầy), đếm chung với hành trang (p5-vat.js); "Túi Văn Cương" trong hộp thoại = mọi Văn Cương trong hành trang + kho tạm.
// Trạng thái trên món: it.p5.nl = { ds: [P Văn Cương…], txt }; chỉ số cộng khi mặc qua P5.nguonCs("nungLuyen").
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
const D = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/nung-luyen.json"), "utf8")); } catch { return { vc: {}, vt: {}, mon: {}, quangTT: [], quangTinh: [] }; } })();
const VT_HA = new Map(Object.entries(D.vt).filter(([, x]) => x.len).map(([p, x]) => [String(x.len), p])); // Văn Tinh cấp trên -> cấp dưới
const GOC = {
  tienDung: 1000000, tienGo: 1000000, tienVt: 200000, knNop: 20000000,
  than: "ace:ms:3507", tt: "ace:ms:3810", tinh: "ace:ms:3811",
  manh: { "ace:ms:4536": "ace:ms:4538", "ace:ms:4535": "ace:ms:4537" }, // 10 mảnh -> không nguyên chất
  khongNc: { "ace:ms:4538": "ace:ms:3810", "ace:ms:4537": "ace:ms:3811" },
  // nguồn (em đặt — JX9: Phong Lăng Độ, 10 Boss Hoàng Kim, Viêm Đế, Hải Khấu, Liên đấu)
  roi: { pld: [["ace:ms:3810", 0.5]], btg: [["ace:ms:3810", 1], ["ace:ms:3811", 1]], vd: [["ace:ms:3810", 1], ["ace:ms:3811", 1]], tk: [["ace:ms:3810", 0.5]] },
  gia: { tt: 30, tinh: 30, than: 10, vc1: 20 }, // cửa hàng Xu (bản thử; JX9: Mặc Thạch lão nhân bán Văn Cương cấp 1 bằng điểm Thần Cơ)
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(tron(GOC, (N.CFG.p5 && N.CFG.p5.nungLuyen) || {}), N.CFG.nungLuyen || {}); // F10 → Cấu hình → nungLuyen (đọc lúc dùng); p5.nungLuyen cũ vẫn nhận
const tenMon = (k) => String((N.BY.get(k) || {}).n || k).trim();
const dem = (h, k) => HQ().demVat(h, k);
const tru = (h, k, n) => { if (!HQ().truVat(h, k, n)) loi(`Thiếu ${tenMon(k)}`); };
const phat = (h, k, n) => { const r = HQ().phatItem(h, k, n); if (!r.ok) loi(r.msg || "Hành trang không đủ chỗ trống!"); };
const tienCo = (h) => Math.floor(+h.gold || 0);
const truTien = (h, n) => { if (tienCo(h) < n) loi(`Không đủ ngân lượng (cần ${soVn(n)} lượng)`); h.gold = tienCo(h) - n; };
const V = require("./p5-vat.js");
const KVC = (p) => `p5:vc:${+p}`;
function tui(h) { const S = P5.p5(h); const T = (S.nl = S.nl && typeof S.nl === "object" ? S.nl : {}); T.vc = T.vc && typeof T.vc === "object" ? T.vc : {}; Object.defineProperty(T, "_h", { value: h, enumerable: false, configurable: true }); return T; }
const soVc = (T, p) => V.co(T._h, KVC(p), T.vc, String(+p));
const botVc = (T, p, n) => V.bot(T._h, KVC(p), n, T.vc, String(+p)), themVc = (T, p, n) => V.them(T._h, KVC(p), n, T.vc, String(+p));
function vcDs(T) { // [[P, số]] — hành trang + kho tạm
  const m = new Map(); for (const [p, n] of Object.entries(T.vc)) if ((n | 0) > 0) m.set(String(+p), n | 0);
  for (const it of T._h.bag || []) if (it && typeof it.k === "string" && it.k.startsWith("p5:vc:")) { const p = it.k.slice(6); m.set(p, (m.get(p) | 0) + ((it.n | 0) || 1)); }
  return [...m].filter(([p]) => D.vc[p]);
}
const VC = (p) => D.vc[String(p)];
const ATTR = (() => { try { return Object.fromEntries((JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/attr.json"), "utf8")).attrs || []).map((a) => [a.key, a.vi])); } catch { return {}; } })();
const moTa = (k, v) => { const t = ATTR[k]; return t ? t.replace(/#d\d[+\-~]?/gi, String(v)).replace(/#[a-z]\d[+\-~]?/gi, "").replace(/<[^>]*>/g, "") : `${k} ${v}`; };
const tenVc = (p) => { const x = VC(p); return x ? x.n : `Văn Cương ${p}`; };

// ---------- trang bị ----------
function moiMon(h) { return [...(h.bag || []).map((it) => ["t", it]), ...Object.entries(h.equip || {}).filter(([, it]) => it).map(([s, it]) => ["m:" + s, it])]; }
function timMon(h, u) { const r = moiMon(h).find(([, it]) => String(it.u) === String(u)); if (!r) loi("Không tìm thấy trang bị"); return r[1]; }
const Q = (it) => (it.p5 = it.p5 && typeof it.p5 === "object" ? it.p5 : {});
const sucChua = (it) => D.mon[it.k] || null; // [số Văn Cương, phẩm chất tối đa]
const loaiTb = (it) => { const t = (N.BY.get(it.k) || {}).t; return t === 0 || t === 1 ? 1 : t; };
const dsVc = (it) => (it.p5 && it.p5.nl && Array.isArray(it.p5.nl.ds) ? it.p5.nl.ds : []);
function capTxt(it) {
  const ds = dsVc(it);
  if (!ds.length) { if (it.p5) delete it.p5.nl; return; }
  Q(it).nl.txt = ds.map((p) => { const x = VC(p); return x ? `Dung luyện: ${moTa(x.k, x.v)}` : ""; }).filter(Boolean);
}
P5.nguonCs("nungLuyen", (h) => { const r = []; for (const it of Object.values(h.equip || {})) for (const p of dsVc(it || {})) { const x = VC(p); if (x) r.push([x.k, x.v]); } return r; });
function loiDung(it, p) { // null nếu dung luyện được, ngược lại lý do
  const x = VC(p), sc = sucChua(it); if (!x) return "Văn Cương không rõ";
  if (!sc) return "Trang bị này không thể dung luyện";
  if (!x.loai.includes(loaiTb(it))) return "Văn Cương này không dung luyện được lên loại trang bị này";
  const ds = dsVc(it);
  if (ds.length >= sc[0]) return `Trang bị chỉ dung luyện được ${sc[0]} Văn Cương`;
  if (x.lv > sc[1]) return `Trang bị chỉ nhận Văn Cương phẩm chất tối đa ${sc[1]}`;
  if (ds.some((q) => (VC(q) || {}).k === x.k)) return "Trên trang bị đã có thuộc tính dung luyện cùng loại";
  return null;
}

// ---------- hộp thoại ----------
function mo(h) {
  const T = tui(h), n = vcDs(T).reduce((a, [, b]) => a + b, 0);
  return say(`Thợ Rèn — Trang bị dung luyện<enter>Sau khi dung luyện các loại trang bị, có thể làm cho trang bị mạnh hơn.<enter>Văn Cương: ${Y(n)} viên · Huyền Hỏa Than: ${dem(h, C().than)} · Ngân lượng: ${soVn(tienCo(h))}`, [
    ["Dung luyện Văn Cương", "dsTb"], ["Thí luyện Văn Cương (gỡ khỏi trang bị)", "dsGo"], ["Túi Văn Cương / nâng cấp Văn Cương", "tuiVc"],
    ["Nâng cấp Văn Tinh", "dsVt:len"], ["Phân giải Văn Tinh", "dsVt:ha"], ["Mở Tinh Thiết Khoáng / Tinh Tinh Khoáng", "moQuang"],
    ["Nộp trang bị đã dung luyện (lần đầu)", "nop"], ["Đổi Ngũ Hành Văn Tinh theo hệ", "dsVtNh"], ["Cửa hàng nguyên liệu", "shop"], ["Giới thiệu", "gt"], dong]);
}
const GT = ["Giới thiệu hệ thống dung luyện: thông qua hệ thống dung luyện, có thể gia tăng thuộc tính trang bị như tạo thành thụ thương, thời gian choáng, triệt tiêu sát thương… Thuộc tính công kích phải là kỹ năng có sẵn của nhân vật thì mới phát huy tác dụng; thuộc tính phòng ngự có hiệu quả ở mọi thời điểm.",
  "Văn Cương dung luyện: tiêu hao Văn Cương và 100 vạn lượng; trang bị khác nhau có số Văn Cương và phẩm chất khác nhau, mỗi loại thuộc tính chỉ một viên.",
  "Văn Cương thí luyện: tiêu hao 1 Huyền Hỏa Than và 100 vạn lượng; tất cả thuộc tính dung luyện mất tác dụng và thu lại tất cả Văn Cương.",
  "Nâng cấp Văn Cương: Văn Cương + Văn Tinh cùng thuộc tính và phẩm chất = Văn Cương cao hơn 1 cấp. Nâng cấp Văn Tinh: 2 Văn Tinh giống nhau → 1 Văn Tinh cao hơn 1 cấp (20 vạn lượng); phân giải: 1 Văn Tinh → 2 Văn Tinh thấp hơn (20 vạn lượng).",
  "Tinh Thiết Khoáng mở ra Văn Cương phẩm chất 2–4; Tinh Tinh Khoáng tiêu hao 1 Huyền Hỏa Than ra Văn Tinh phẩm chất 1–6. Có ở Phong Lăng Độ, Boss Thế Giới, Viêm Đế, Tống Kim."];

function dsTb(h, go) {
  const o = [];
  for (const [ch, it] of moiMon(h)) {
    const sc = sucChua(it); if (!sc) continue; const n = dsVc(it).length; if (go && !n) continue;
    o.push([`${ch === "t" ? "" : "[Đang mặc] "}${tenMon(it.k)} — ${n}/${sc[0]} Văn Cương, phẩm chất ≤ ${sc[1]}`, go ? "goHoi" : "tb", String(it.u)]);
  }
  if (!o.length) return say(go ? "Không có trang bị nào đã dung luyện." : "Không có trang bị nào dung luyện được (Hoàng Kim môn phái, Bạch Kim, Phong Vân, Tinh Thần, Ngũ Hành ấn).", [["Trở lại", "mo"]]);
  return say("Chọn trang bị:", [...o.slice(0, 30), ["Trở lại", "mo"]]);
}
function tb(h, u) {
  const it = timMon(h, u), sc = sucChua(it); if (!sc) loi("Trang bị này không thể dung luyện");
  const T = tui(h), ds = dsVc(it), o = [];
  for (const [p, n] of vcDs(T)) if (!loiDung(it, p)) o.push([`${tenVc(p)} (${n}) — ${moTa(VC(p).k, VC(p).v)}`, "dung", `${u}:${p}`]);
  o.sort((a, b) => (VC(b[2].split(":")[1]).lv - VC(a[2].split(":")[1]).lv));
  return say(`${Y(tenMon(it.k))}: ${ds.length}/${sc[0]} Văn Cương, phẩm chất tối đa ${sc[1]}<enter>${ds.map((p) => `· ${tenVc(p)}: ${moTa(VC(p).k, VC(p).v)}`).join("<enter>") || "Chưa dung luyện"}<enter>Dung luyện 1 viên tốn ${soVn(C().tienDung)} lượng.${o.length ? "" : "<enter>Không có Văn Cương hợp lệ trong túi."}`,
    [...o.slice(0, 25), ["Trở lại", "dsTb"]]);
}
function dung(h, n) {
  const [u, p] = String(n || "").split(":"); const it = timMon(h, u), T = tui(h);
  if (soVc(T, p) < 1) loi("Không có Văn Cương này trong túi");
  const e = loiDung(it, p); if (e) loi(e);
  truTien(h, C().tienDung); botVc(T, p, 1);
  const nl = (Q(it).nl = Q(it).nl || {}); nl.ds = [...dsVc(it), +p]; capTxt(it); P5.tinhCs(h);
  const tin = P5.phat(h, "nl", { cap: VC(p).lv });
  return { ...tb(h, u), msg: [`Dung luyện thành công: ${tenVc(p)} lên ${tenMon(it.k)}`, ...tin].join(" · ") };
}
function goHoi(h, u) {
  const it = timMon(h, u), ds = dsVc(it); if (!ds.length) loi("Trang bị chưa dung luyện");
  return say(`Thí luyện ${Y(tenMon(it.k))}: tiêu hao 1 Huyền Hỏa Than (có ${dem(h, C().than)}) + ${soVn(C().tienGo)} lượng, thu lại ${ds.length} Văn Cương:<enter>${ds.map(tenVc).join("<enter>")}`,
    [["Thí luyện", "go", String(u)], ["Trở lại", "dsGo"]]);
}
function go(h, u) {
  const it = timMon(h, u), ds = dsVc(it), c = C(); if (!ds.length) loi("Trang bị chưa dung luyện");
  if (dem(h, c.than) < 1) loi("Cần 1 Huyền Hỏa Than");
  truTien(h, c.tienGo); tru(h, c.than, 1);
  const T = tui(h); for (const p of ds) themVc(T, p, 1);
  delete Q(it).nl; P5.tinhCs(h);
  const tin = P5.phat(h, "vc", { go: 1 });
  return { ...mo(h), msg: [`Thí luyện thành công, thu lại ${ds.length} Văn Cương`, ...tin].join(" · ") };
}
function tuiVc(h) {
  const T = tui(h), o = [];
  const ds = vcDs(T).sort((a, b) => VC(a[0]).ho - VC(b[0]).ho || VC(a[0]).lv - VC(b[0]).lv);
  for (const [p, n] of ds) { const x = VC(p); o.push([`${x.n} ×${n}${x.lv < 10 && x.vt ? ` — nâng (Văn Tinh có ${dem(h, "ace:ms:" + x.vt)})` : ""}`, "nangVc", p]); }
  if (!o.length) return say("Không có Văn Cương. Mở Tinh Thiết Khoáng để nhận Văn Cương.", [["Trở lại", "mo"]]);
  return say("Túi Văn Cương — chọn viên để nâng cấp bằng Văn Tinh cùng loại cùng cấp:", [...o.slice(0, 30), ["Trở lại", "mo"]]);
}
function nangVc(h, p) {
  const x = VC(p), T = tui(h); if (!x) loi("Văn Cương không rõ"); if (soVc(T, p) < 1) loi("Không có Văn Cương này");
  if (x.lv >= 10 || !VC(+p + 1) || VC(+p + 1).ho !== x.ho) loi("Văn Cương đã đạt cấp cao nhất");
  const vt = "ace:ms:" + x.vt; if (dem(h, vt) < 1) loi(`Cần 1 ${tenMon(vt)}`);
  tru(h, vt, 1); botVc(T, p, 1); themVc(T, +p + 1, 1);
  const tin = P5.phat(h, "vc", { nang: 1 });
  return { ...tuiVc(h), msg: [`Nâng cấp Văn Cương thành công: ${tenVc(+p + 1)}`, ...tin].join(" · ") };
}
function dsVt(h, kieu) {
  const o = [], c = C();
  for (const [p, x] of Object.entries(D.vt)) {
    const n = dem(h, "ace:ms:" + p); if (!n) continue;
    if (kieu === "len" && x.len && n >= 2) o.push([`${x.n} ×${n} → ${Math.floor(n / 2)} ${D.vt[x.len] ? D.vt[x.len].n : ""}`, "vtLen", p]);
    if (kieu === "ha" && VT_HA.has(p)) o.push([`${x.n} ×${n} → 2 ${D.vt[VT_HA.get(p)].n} mỗi viên`, "vtHa", `${p}:1`]);
  }
  return say(kieu === "len" ? `Nâng cấp Văn Tinh: 2 Văn Tinh giống nhau → 1 Văn Tinh cao hơn 1 cấp, mỗi lần ${soVn(c.tienVt)} lượng.${o.length ? "" : "<enter>Không có cặp Văn Tinh nào nâng được."}` : `Phân giải Văn Tinh: 1 Văn Tinh → 2 Văn Tinh thấp hơn 1 cấp, mỗi viên ${soVn(c.tienVt)} lượng.${o.length ? "" : "<enter>Không có Văn Tinh nào phân giải được."}`,
    [...o.slice(0, 30), ["Trở lại", "mo"]]);
}
function vtLen(h, p) { // nâng hết các cặp
  const x = D.vt[p]; if (!x || !x.len) loi("Văn Tinh này không thể nâng cấp");
  const k = "ace:ms:" + p, q = Math.floor(dem(h, k) / 2); if (q < 1) loi("Cần 2 Văn Tinh giống nhau");
  truTien(h, q * C().tienVt); tru(h, k, q * 2); phat(h, "ace:ms:" + x.len, q);
  return { ...dsVt(h, "len"), msg: `Nâng cấp Văn Tinh thành công: ${q} ${D.vt[x.len].n}` };
}
function vtHa(h, n) {
  const [p, q0] = String(n || "").split(":"), q = Math.max(1, q0 | 0), ha = VT_HA.get(p); if (!ha) loi("Văn Tinh này không thể phân giải");
  const k = "ace:ms:" + p; if (dem(h, k) < q) loi("Không đủ Văn Tinh");
  truTien(h, q * C().tienVt); tru(h, k, q); phat(h, "ace:ms:" + ha, q * 2);
  return { ...dsVt(h, "ha"), msg: `Phân giải Văn Tinh thành công: ${q * 2} ${D.vt[ha].n}` };
}
function quay(ds) { const t = ds.reduce((a, x) => a + x[0], 0); let r = Math.random() * t; for (const x of ds) { r -= x[0]; if (r < 0) return x[1]; } return ds[ds.length - 1][1]; }
function moTT(h, tin) { const p = quay(D.quangTT), T = tui(h); themVc(T, p, 1); tin.push(`Tinh Thiết Khoáng: nhận ${tenVc(p)}`); }
function moTinh(h, tin) { const p = quay(D.quangTinh); phat(h, "ace:ms:" + p, 1); tin.push(`Tinh Tinh Khoáng: nhận ${D.vt[p] ? D.vt[p].n : p}`); }
function moQuang(h) {
  const c = C(), tin = [];
  for (const [m, k] of Object.entries(c.manh)) { const q = Math.floor(dem(h, m) / 10); if (q > 0 && N.BY.get(k)) { tru(h, m, q * 10); phat(h, k, q); tin.push(`Ghép ${q} ${tenMon(k)}`); } }
  for (const [m, k] of Object.entries(c.khongNc)) { const q = dem(h, m); if (q > 0) { tru(h, m, q); phat(h, k, q); tin.push(`${q} ${tenMon(m)} → ${tenMon(k)}`); } }
  const a = Math.min(dem(h, c.tt), 50); if (a) { tru(h, c.tt, a); for (let i = 0; i < a; i++) moTT(h, tin); }
  let b = Math.min(dem(h, c.tinh), dem(h, c.than), 50);
  if (dem(h, c.tinh) && !dem(h, c.than)) tin.push("Mở Tinh Tinh Khoáng cần Huyền Hỏa Than");
  if (b) { tru(h, c.tinh, b); tru(h, c.than, b); for (let i = 0; i < b; i++) moTinh(h, tin); }
  return { ...mo(h), msg: tin.length ? tin.join(" · ") : "Không có Tinh Thiết Khoáng / Tinh Tinh Khoáng trong hành trang" };
}
const HE_NH = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];
function dsVtNh(h) {
  const opts = [];
  for (let ch = 0; ch <= 1; ch++) for (let e = 0; e < 5; e++) {
    opts.push([`${ch ? "Nghịch Ngũ Hành" : "Ngũ Hành"} · ${HE_NH[e]}`, "doiVtNh", `${e}:${ch}`]);
  }
  return say("Đổi Ngũ Hành Văn Tinh theo hệ (cần 1 Tinh Tinh Khoáng + 1 Huyền Hỏa Than → Văn Tinh cấp 1–4 đúng hệ đã chọn):", [...opts, ["Trở lại", "mo"]]);
}
function doiVtNh(h, n) {
  const [e0, ch0] = String(n || "0:0").split(":"), e = Math.max(0, Math.min(4, e0 | 0)), ch = ch0 | 0 ? 1 : 0, c = C();
  if (dem(h, c.tinh) < 1) loi(`Thiếu ${tenMon(c.tinh)}`);
  if (dem(h, c.than) < 1) loi(`Thiếu ${tenMon(c.than)}`);
  const lv = 1 + Math.floor(Math.random() * 4), vtId = 3812 + ch * 50 + e * 10 + (lv - 1), k = "ace:ms:" + vtId;
  if (!N.BY.get(k)) loi("Không tìm thấy Văn Tinh hệ này");
  tru(h, c.tinh, 1); tru(h, c.than, 1); phat(h, k, 1);
  return { ...mo(h), msg: `Đổi thành công: ${tenMon(k)}` };
}
function nop(h) {
  const S = P5.p5(h); if (S.nlNop) loi("Ngươi đã nộp trang bị dung luyện rồi");
  if (!moiMon(h).some(([, it]) => dsVc(it).length)) loi("Trang bị đại hiệp giao cho ta hình như chưa qua dung luyện");
  S.nlNop = 1; h.exp = (h.exp || 0) + C().knNop; if (N.lenCap) N.lenCap(h);
  return { ...mo(h), msg: `Xem ra, trang bị này sau khi dung luyện thì mạnh hơn hẳn. Nhận ${soVn(C().knNop)} kinh nghiệm.` };
}
const HANG = () => { const g = C().gia, c = C(); return [["Tinh Thiết Khoáng", c.tt, g.tt], ["Tinh Tinh Khoáng", c.tinh, g.tinh], ["Huyền Hỏa Than", c.than, g.than]]; };
function shop(h, trang) {
  const o = HANG().map((x, i) => [`${x[0]} — ${x[2]} Xu`, "mua", `${i}:1`]);
  const vc1 = Object.entries(D.vc).filter(([, x]) => x.lv === 1);
  const tr = Math.max(0, trang | 0), mot = vc1.slice(tr * 12, tr * 12 + 12).map(([p, x]) => [`${x.n} — ${C().gia.vc1} Xu`, "muaVc", `${p}:1`]);
  return say(`Cửa hàng nguyên liệu (Xu: ${Y(soVn(h.xu | 0))}) — Văn Cương cấp 1 như cửa hàng Mặc Thạch lão nhân`, [...o, ...mot, ...((tr + 1) * 12 < vc1.length ? [["Trang kế", "shop", String(tr + 1)]] : []), ["Trở lại", "mo"]]);
}
function mua(h, n) { const [i, q0] = String(n || "").split(":"), x = HANG()[i | 0], q = Math.max(1, Math.min(99, q0 | 0)); if (!x) loi("Món không rõ"); if ((h.xu | 0) < x[2] * q) loi(`Không đủ Xu (cần ${x[2] * q})`); phat(h, x[1], q); h.xu = (h.xu | 0) - x[2] * q; return { ...shop(h), msg: `Mua ${q} ${x[0]}` }; }
function muaVc(h, n) { const [p, q0] = String(n || "").split(":"), x = VC(p), q = Math.max(1, Math.min(99, q0 | 0)), g = C().gia.vc1; if (!x || x.lv !== 1) loi("Chỉ bán Văn Cương cấp 1"); if ((h.xu | 0) < g * q) loi(`Không đủ Xu (cần ${g * q})`); h.xu = (h.xu | 0) - g * q; const T = tui(h); themVc(T, p, q); return { ...shop(h, String(Math.floor(Object.entries(D.vc).filter(([, y]) => y.lv === 1).findIndex(([k]) => k === String(p)) / 12))), msg: `Mua ${q} ${x.n}` }; }

P5.dangKy("nungLuyen", (h, loai, d) => {
  const r = C().roi, tin = [];
  const ds = (loai === "pld" && r.pld) || (loai === "btg" && d.ketLieu && r.btg) || (loai === "vd" && d.xong && r.vd) || (loai === "tk" && (d.diem | 0) >= 3000 && r.tk) || null;
  if (ds) for (const [k, tl] of ds) if (Math.random() < tl) { const x = HQ().phatItem(h, k, 1); tin.push(x.ok ? `Nhận ${tenMon(k)}` : `Hành trang đầy, mất ${tenMon(k)}`); }
  return tin;
});

function uiData(h) {
  const T = tui(h), c = C(), S = P5.p5(h);
  const tb = [];
  for (const [ch, it] of moiMon(h)) {
    const sc = sucChua(it);
    if (!sc) continue;
    tb.push({
      u: String(it.u), k: it.k, ten: tenMon(it.k), mac: ch !== "t",
      maxVc: sc[0], maxCap: sc[1], loai: loaiTb(it),
      ds: dsVc(it).map((p) => {
        const x = VC(p);
        return { p: +p, k: KVC(p), ten: tenVc(p), attr: x ? moTa(x.k, x.v) : "", lv: x ? x.lv : 0, attrK: x ? x.k : "" };
      }),
    });
  }
  const vc = vcDs(T).sort((a, b) => VC(a[0]).ho - VC(b[0]).ho || VC(a[0]).lv - VC(b[0]).lv).map(([p, n]) => {
    const x = VC(p), vtK = x.vt ? "ace:ms:" + x.vt : "";
    const canLen = x.lv < 10 && !!VC(+p + 1) && VC(+p + 1).ho === x.ho;
    return {
      p: +p, k: KVC(p), n, ten: x.n, lv: x.lv, ho: x.ho, attrK: x.k, attr: moTa(x.k, x.v), loai: x.loai,
      vtK, vtTen: vtK ? tenMon(vtK) : "", vtCo: vtK ? dem(h, vtK) : 0,
      canLen, nextTen: canLen ? tenVc(+p + 1) : "",
    };
  });
  const vt = [];
  for (const [p, x] of Object.entries(D.vt)) {
    const n = dem(h, "ace:ms:" + p);
    if (!n) continue;
    const haP = VT_HA.get(p) || "";
    vt.push({
      p, k: "ace:ms:" + p, ten: x.n, n, lv: x.lv,
      lenP: x.len ? String(x.len) : "", lenTen: x.len && D.vt[x.len] ? D.vt[x.len].n : "",
      haP, haTen: haP && D.vt[haP] ? D.vt[haP].n : "",
    });
  }
  vt.sort((a, b) => a.lv - b.lv || a.ten.localeCompare(b.ten));
  const quang = {
    tt: dem(h, c.tt), tinh: dem(h, c.tinh), than: dem(h, c.than),
    manhTt: dem(h, "ace:ms:4536"), manhTinh: dem(h, "ace:ms:4535"),
    kncTt: dem(h, "ace:ms:4538"), kncTinh: dem(h, "ace:ms:4537"),
  };
  const shopHang = HANG().map((x, i) => ({ i, ten: x[0], k: x[1], xu: x[2] }));
  const shopVc1 = Object.entries(D.vc).filter(([, x]) => x.lv === 1).map(([p, x]) => ({
    p: +p, k: KVC(p), ten: x.n, attr: moTa(x.k, x.v), xu: c.gia.vc1,
  }));
  return {
    tb, vc, vt, quang, gold: tienCo(h), xu: h.xu | 0, daNop: !!S.nlNop,
    tienDung: c.tienDung, tienGo: c.tienGo, tienVt: c.tienVt, knNop: c.knNop,
    shopHang, shopVc1,
  };
}
const moUi = (h) => ({ moUi: "nl", nl: uiData(h) });

const K = {
  ten: "nl", tde: "Trang bị dung luyện", dang: () => null,
  lam(h, b) {
    if (b.ui) {
      const r = b.viec === "mo" ? {} : K._lam(h, b);
      return { ...(r && r.msg ? { msg: r.msg } : {}), ...(r && r.tin ? { tin: r.tin } : {}), nl: uiData(h) };
    }
    if (b.viec === "mo") return moUi(h);
    return K._lam(h, b);
  },
  _lam(h, b) {
    const v = String(b.viec || "");
    if (v.startsWith("dsVt:")) return dsVt(h, v.slice(5));
    switch (v) {
      case "thoai": return mo(h);
      case "gt": return { talk: GT };
      case "dsTb": return dsTb(h, false);
      case "dsGo": return dsTb(h, true);
      case "tb": return tb(h, b.n);
      case "dung": return dung(h, b.n);
      case "goHoi": return goHoi(h, b.n);
      case "go": return go(h, b.n);
      case "tuiVc": return tuiVc(h);
      case "nangVc": return nangVc(h, b.n);
      case "vtLen": return vtLen(h, b.n);
      case "vtHa": return vtHa(h, b.n);
      case "moQuang": return moQuang(h);
      case "dsVtNh": return dsVtNh(h);
      case "doiVtNh": return doiVtNh(h, b.n);
      case "nop": return nop(h);
      case "shop": return shop(h, b.n);
      case "mua": return mua(h, b.n);
      case "muaVc": return muaVc(h, b.n);
      default: loi("Việc không rõ");
    }
  },
};
M.dangKy(K);
module.exports = { K, C, D, tui, loiDung, sucChua };
