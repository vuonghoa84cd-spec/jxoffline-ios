// Danh Hiệp (XOYO 名侠系统 — phần 5, hạng mục 10; anh Khoai: "làm đủ danh hiệp, nếu thiếu tự dò và lấy tài nguyên trong xoyo").
// Nguồn: XOYO settings/servant/*.txt (servant, levelset, rankset, growset, growline, powerset, elemstone, activeset, summonpool, summonticket,
// qingyuan_config, qingyuan_upgrade), script/servant/servant.lua + def.lua (công thức), script/skill/npc/servant_skill.lua (thuộc tính tuyệt kỹ),
// script/ui/servantpage_qingyuan.lua, Ui/uiactivityguide/functioninfo.ini [名侠系统]. JX9 bản VN không có hệ này. XOYO có 20 Danh Hiệp — làm đủ 20.
//   - Kết giao: gom 20 Tín vật của Danh Hiệp rồi dùng để chiêu mộ. Tín vật / nguyên liệu lấy từ "Danh Hiệp Giản Lục" (rút thưởng, bảo đảm 100 lần).
//     Nhiệm vụ dẫn đường "Tìm Danh Hiệp": lần đầu mở nhận 20 Tín vật Thẩm Điềm Ân (như XOYO).
//   - Ra trận: tối đa 4 Danh Hiệp (XOYO: 2 khi mở Tử Mãng, 3 Kim Ô, 4 Bạch Hổ trở lên — Node đã mở mọi bộ nên = 4).
//   - Chiến lực = điểm cấp (levelset) + điểm giai (rankset) + tư chất hiệu lực × 1,2 + điểm Ngũ Hành Phù; tuyệt kỹ cấp theo powerset (1–60),
//     thuộc tính tuyệt kỹ nội suy tuyến tính từ cấp 1 tới cấp 60 (servant_skill.lua) và cộng cho nhân vật khi Danh Hiệp ra trận.
//   - Lên cấp (1–80): tốn Linh Khí Đan theo levelset; cấp 10/20/…/70 là đột phá: thêm Tẩy Tủy Phạt Mạch Đan, tăng giới hạn tư chất 1500.
//   - Tẩy tủy: 7 Tẩy Tủy Phạt Mạch Đan (hoặc đan riêng của Danh Hiệp) -> tư chất + ngẫu nhiên 2–13, không vượt giới hạn.
//   - Thăng giai 0 -> 5: tốn 20/20/40/40/60 Tín vật, mỗi giai + giới hạn tư chất 1500.
//   - Ngũ Hành Phù: 5 phẩm (Phàm, Lương, Trân, Cực, Tuyệt) × 5 hành; mỗi Danh Hiệp 5 ô theo hành, chỉ thay bằng phù phẩm cao hơn, không tháo;
//     phù thừa đổi ra Tẩy Tủy Phạt Mạch Đan (1/2/4/8, Tuyệt phẩm không đổi). Phù lấy từ Phù Bảo Hạp (95 % thường / 5 % cao cấp).
//   - Tình Duyên: 12 tổ hợp, cấp 0–70, 600 điểm/cấp, mỗi Tình Duyên Lệnh + 2–6 điểm; mỗi mốc 10 cấp cần tổng chiến lực các Danh Hiệp trong tổ hợp.
// Vật phẩm THẬT (12/12 tối, anh Khoai: "vật phẩm đi kèm ... lấy tài nguyên jx9 / xoyo bổ sung"): mọi món XOYO của hệ là món hành trang khóa
// "p5:dh:<id XOYO>" (assets/data/p5-items.json, hình XOYO script/mingxia) — Giản Lục 5562/6872, đan 5563/6873/5564/6874, Tẩy Tủy Đan riêng
// 6557–6562, Tín vật 5565–5574 / 6875–6884, Ngũ Hành Phù 5575–5599 (= 5574 + mã phù), Phù Bảo Hạp 5600–5603, vật Tình Duyên 6886–6897.
// h.ace.p5.dh.vat / .phu chỉ còn là kho tạm (số ảo bản trước / khi hành trang đầy), đếm chung với hành trang (p5-vat.js).
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const V = require("./p5-vat.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, soVn } = M;
const dong = ["Đóng", null];
const D = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/danh-hiep.json"), "utf8")); } catch { return { ds: [], lvSet: {}, rankSet: {}, growSet: {}, growLine: {}, powerSet: {}, da: [], qy: [], qyLen: [] }; } })();
const DH = new Map(D.ds.map((x) => [x.id, x]));
const DA = new Map(D.da.map((x) => [x.id, x]));
const PHAM = ["", "Phàm phẩm", "Lương phẩm", "Trân phẩm", "Cực phẩm", "Tuyệt phẩm"];
const HE = ["", "Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];
const QY_TEN = ["", "Chính Đạo Bất Cô", "Tranh Nghiên Đấu Diễm", "Kháng Kim Nghĩa Sĩ", "Đại Cừu Đắc Báo", "Cân Quắc Anh Hào", "Nhất Kiến Khuynh Tâm", "Cao Phong Lượng Tiết", "Danh Sư Cao Đồ", "Phu Xướng Phụ Tùy", "Trí Dũng Song Toàn", "Thiết Diện Vô Tư", "Võ Đang Cao Đồ"];
// vật phẩm thật: id XOYO -> khóa p5:dh:<id>; tên lấy từ p5-items.json
const KV = (p) => `p5:dh:${p === "hop" ? 5600 : p}`;
const VAT = new Proxy({}, { get: (_, p) => V.ten(KV(String(p) === "hop" ? "hop" : +p)) });
const KPHU = (id) => `p5:dh:${5574 + (+id)}`; // Ngũ Hành Phù (mã phù 1–25 -> 5575–5599)
// thuộc tính XOYO -> khóa Node
const KHOA = { enhancehit_effect: "enhancehiteffect_rate", anti_enhancehit_effect: "anti_enhancehiteffect_rate" };
// Tình Duyên — XOYO lấy trị từ máy chủ (GetServantQYAttrib, không có trong bản client) -> trị mỗi cấp là MẶC ĐỊNH CỦA EM
const QY_AT = { 13: ["lifemax_yan_v", 30], 14: ["skill_enhance", 0.1], d: ["allres_yan_p", 0.1] };
const GOC = {
  ra: 4, moDau: 20, // ra trận tối đa; Tín vật Thẩm Điềm Ân nhiệm vụ dẫn đường
  bao: 100, // bảo đảm rút
  // rút Danh Hiệp Giản Lục (XOYO: 98,2 % "phổ thông" / 1,8 % "danh hiệp" — nội dung từng gói nằm ở máy chủ XOYO, đây là mặc định của em)
  thuong: [[30, "tin", 1], [40, "lkd", 3], [30, "ttd", 1]], cao: 5, // gói danh hiệp = 5 Tín vật
  roi: { btg: 2, tk: 1, vd: 1 }, // Giản Lục khi kết liễu Boss TG / Tống Kim ≥ 1000 điểm / Viêm Đế xong (XOYO: thưởng năng động hằng ngày, cửa hàng kim đĩnh)
  gia: { gl: 10, lkd: 2, ttd: 3, hop: 20, qy: 5 }, // cửa hàng Xu (bản thử)
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(tron(GOC, (N.CFG.p5 && N.CFG.p5.danhHiep) || {}), N.CFG.danhHiep || {}); // F10 → Cấu hình → danhHiep (đọc lúc dùng); p5.danhHiep cũ vẫn nhận
function S(h) {
  const P = P5.p5(h); const T = (P.dh = P.dh && typeof P.dh === "object" ? P.dh : {});
  for (const k of ["ds", "vat", "phu", "td"]) T[k] = T[k] && typeof T[k] === "object" ? T[k] : {};
  T.bao = T.bao && typeof T.bao === "object" ? T.bao : {};
  if (T.vat.hop > 0) { T.vat[5600] = (T.vat[5600] | 0) + (T.vat.hop | 0); delete T.vat.hop; } // bản trước: "hop" = Phù Văn Bảo Hạp
  Object.defineProperty(T, "_h", { value: h, enumerable: false, configurable: true });
  return T;
}
const co = (T, p) => V.co(T._h, KV(p), T.vat, p);
const them = (T, p, n) => V.them(T._h, KV(p), n, T.vat, p);
const bot = (T, p, n) => V.bot(T._h, KV(p), n, T.vat, p);
const phuCo = (T, id) => V.co(T._h, KPHU(id), T.phu, id);
const phuThem = (T, id, n) => V.them(T._h, KPHU(id), n, T.phu, id);
const phuBot = (T, id, n) => V.bot(T._h, KPHU(id), n, T.phu, id);
const phuDs = (T) => D.da.map((d) => [d.id, phuCo(T, d.id)]).filter(([, n]) => n > 0);
const sdh = (T, id) => T.ds[id];

// ---------- công thức (servant.lua) ----------
const lvSet = (x) => D.lvSet[x.lv] || [];
const rankSet = (x) => D.rankSet[x.rank] || [];
function gioiHan(x, s) { // CalcQualityLimit
  let q = x.ql; const L = lvSet(x);
  for (let i = 1; i < s.lv; i++) { const r = L[i - 1]; if (r && r.pha) q += r.pha.ql; }
  for (let i = 0; i < s.r; i++) { const r = rankSet(x)[i]; if (r) q += r.ql; }
  return q;
}
function chienLuc(x, s) {
  const L = lvSet(x)[s.lv - 1], R = rankSet(x)[s.r];
  let p = (L ? L.p : 0) + (R ? R.p : 0) + x.qp * Math.min(s.q, gioiHan(x, s));
  for (const id of s.st || []) if (id) p += (DA.get(id) || {}).pw || 0;
  return Math.floor(p);
}
function capKy(x, s) { const pw = chienLuc(x, s), ps = D.powerSet[x.power] || []; let lv = ps.length ? ps[ps.length - 1][1] : 1; for (const [p, l] of ps) if (pw < p) { lv = l; break; } return Math.min(60, lv); }
const triKy = (a1, a60, lv) => Math.round(a1 + (a60 - a1) * (lv - 1) / 59);
function thuocTinh(x, s) { const lv = capKy(x, s); return x.ts.map(([k, a, b]) => [KHOA[k] || k, triKy(a, b, lv)]); }
const ATTR = (() => { try { return Object.fromEntries((JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/attr.json"), "utf8")).attrs || []).map((a) => [a.key, a.vi])); } catch { return {}; } })();
const TEN_TT = { unravel_effect: "Tá lực: #d1+", returnres_p: "Kháng phản đòn: #d1+%", antipoisonenhance_p: "Thời gian độc phát tăng: #d1+%", fatallystrikeres_p: "Kháng trí mạng: #d1+%",
  anti_sorbdamage_yan_p: "Gia tăng sát thương: #d1+ (Âm Dương)", anti_block_rate: "Phá hóa giải: #d1+%", enhancehiteffect_rate: "Hiệu quả trọng kích: #d1+%", anti_enhancehiteffect_rate: "Giảm hiệu quả trọng kích: #d1+%" };
const moTa = (k, v) => { const t = ATTR[k] || TEN_TT[k]; return t ? t.replace(/#d\d[+\-~]?/gi, String(v)).replace(/#[a-z]\d[+\-~]?/gi, "").replace(/<[^>]*>/g, "") : `${k} ${v}`; };
function qyCap(T, q) { return (T.td[q.id] && T.td[q.id].lv) | 0; }
function qyThuoc(q, lv) { return q.at.map((a) => { const [k, v] = QY_AT[a] || QY_AT.d; return [k, Math.floor(v * lv)]; }).filter((x) => x[1] > 0); }
P5.nguonCs("danhHiep", (h) => {
  const T = S(h), r = [];
  for (const [id, s] of Object.entries(T.ds)) if (s.on) { const x = DH.get(+id); if (x) r.push(...thuocTinh(x, s)); }
  for (const q of D.qy) { const lv = qyCap(T, q); if (lv > 0 && q.ds.every((i) => T.ds[i])) r.push(...qyThuoc(q, lv)); }
  return r;
});

// ---------- hộp thoại ----------
function dauTien(h) { const T = S(h); if (!T.moDau) { T.moDau = 1; const x = DH.get(9); if (x) them(T, x.tin, C().moDau); return `Nhiệm vụ Tìm Danh Hiệp: nhận ${C().moDau} Tín vật Thẩm Điềm Ân — dùng để chiêu mộ.`; } return ""; }
function mo(h) {
  const tin = dauTien(h), T = S(h), o = [];
  const soRa = Object.values(T.ds).filter((s) => s.on).length;
  for (const x of D.ds) {
    const s = sdh(T, x.id);
    o.push([s ? `${s.on ? "[Ra trận] " : ""}${x.ten} — cấp ${s.lv}, giai ${s.r}, chiến lực ${soVn(chienLuc(x, s))}` : `${x.ten} — Tín vật ${co(T, x.tin)}/${x.mo}`, "xem", String(x.id)]);
  }
  const r = say(`Danh Hiệp (ra trận ${soRa}/${C().ra})<enter>${VAT[5562]}: ${co(T, 5562)} · ${VAT[6872]}: ${co(T, 6872)} · ${VAT[5563]}: ${co(T, 5563)} · ${VAT[6873]}: ${co(T, 6873)} · ${VAT[5564]}: ${co(T, 5564)} · ${VAT[6874]}: ${co(T, 6874)}`,
    [["Chiêu mộ (Danh Hiệp Giản Lục)", "thuHoi"], ["Ngũ Hành Phù", "phu"], ["Tình Duyên", "td"], ["Cửa hàng", "shop"], ["Giới thiệu", "gt"], ...o, dong]);
  return tin ? { ...r, msg: tin } : r;
}
const GT = ["Kết giao Danh Hiệp: dùng Danh Hiệp Giản Lục để chiêu mộ, có cơ hội nhận Tín vật Danh Hiệp; gom đủ 20 Tín vật lần đầu sẽ chiêu mộ được Danh Hiệp đó.",
  "Danh Hiệp cùng chiến: chọn Ra trận, tối đa 4 Danh Hiệp. Tuyệt kỹ của Danh Hiệp ra trận cộng thuộc tính cho nhân vật, chiến lực càng cao cộng càng nhiều.",
  "Tăng chiến lực: lên cấp bằng Linh Khí Đan; đột phá ở cấp 10, 20 … cần thêm Tẩy Tủy Phạt Mạch Đan; Tẩy tủy tăng tư chất; Thăng giai bằng Tín vật; khảm Ngũ Hành Phù.",
  "Ngũ Hành Phù có 5 phẩm (Phàm, Lương, Trân, Cực, Tuyệt) và 5 hành; mỗi Danh Hiệp khảm tối đa 5 phù, mỗi hành 1 phù; phù đã khảm không tháo được, chỉ thay bằng phù phẩm cao hơn. Phù thừa đổi ra Tẩy Tủy Phạt Mạch Đan.",
  "Tình Duyên: khi đã chiêu mộ đủ các Danh Hiệp trong một tổ hợp, dùng Tình Duyên Lệnh để nâng cấp tổ hợp đó."];
function xem(h, id) {
  const x = DH.get(+id); if (!x) loi("Danh Hiệp không rõ"); const T = S(h), s = sdh(T, x.id);
  if (!s) return say(`${Y(x.ten)} (${x.zh}) — hệ ${HE[x.he]}<enter>Tuyệt kỹ ${x.kyTen}: ${x.ts.map(([k, a]) => moTa(KHOA[k] || k, a)).join("; ")} (cấp 1)<enter>Tín vật: ${co(T, x.tin)}/${x.mo}`,
    [...(co(T, x.tin) >= x.mo ? [["Chiêu mộ", "moi", String(x.id)]] : []), ...doiTinO(T, x), ["Trở lại", "mo"]]);
  const L = lvSet(x), cur = L[s.lv - 1], gh = gioiHan(x, s), lvK = capKy(x, s), o = [];
  if (L[s.lv]) o.push([cur && cur.pha ? `Đột phá cấp ${s.lv} → ${s.lv + 1} (${cur.n} ${VAT[D.lvMat[x.lv]]} + ${cur.pha.n} ${VAT[cur.pha.k]})` : `Lên cấp (${cur.n} ${VAT[D.lvMat[x.lv]]})`, "len", String(x.id)]);
  const g = D.growSet[x.grow]; if (s.q < gh) for (const k of g.k) o.push([`Tẩy tủy (${g.n} ${VAT[k]}, có ${co(T, k)})`, "tay", `${x.id}:${k}`]);
  const R = rankSet(x)[s.r]; if (rankSet(x)[s.r + 1]) o.push([`Thăng giai ${s.r} → ${s.r + 1} (${R.n} Tín vật, có ${co(T, x.tin)})`, "giai", String(x.id)]);
  o.push(...doiTinO(T, x));
  o.push(["Khảm Ngũ Hành Phù", "kham", String(x.id)], [s.on ? "Nghỉ" : "Ra trận", "ra", String(x.id)], ["Trở lại", "mo"]);
  return say(`${Y(x.ten)} — hệ ${HE[x.he]} · cấp ${s.lv}/80 · giai ${s.r}/5<enter>Tư chất ${s.q}/${gh} · Chiến lực ${Y(soVn(chienLuc(x, s)))}<enter>Tuyệt kỹ ${x.kyTen} cấp ${lvK}: ${thuocTinh(x, s).map(([k, v]) => moTa(k, v)).join("; ")}<enter>Phù: ${(s.st || []).map((id, i) => `${HE[i + 1]} ${id ? PHAM[DA.get(id).lv] : "—"}`).join(" · ")}`, o);
}
// Danh Sĩ Tín Vật (XOYO 6885): đổi 1:1 thành Tín vật của Danh Hiệp 11–20
const doiTinO = (T, x) => (x.id > 10 && co(T, 6885) > 0 ? [[`Đổi ${VAT[6885]} → ${VAT[x.tin]} (có ${co(T, 6885)})`, "doiTin", `${x.id}:1`], ...(co(T, 6885) >= 10 ? [[`Đổi 10 ${VAT[6885]}`, "doiTin", `${x.id}:10`]] : [])] : []);
function doiTin(h, n) {
  const [id, q0] = String(n || "").split(":"), x = DH.get(+id), T = S(h), q = q0 === "10" ? 10 : 1; if (!x || x.id <= 10) loi("Chỉ đổi được Tín vật Danh Hiệp 11–20");
  bot(T, 6885, q); them(T, x.tin, q);
  return { ...xem(h, id), msg: `Đổi ${q} ${VAT[6885]} → ${q} ${VAT[x.tin]}` };
}
function moi(h, id) {
  const x = DH.get(+id), T = S(h); if (!x) loi("Danh Hiệp không rõ"); if (sdh(T, x.id)) loi("Đã chiêu mộ Danh Hiệp này");
  bot(T, x.tin, x.mo); T.ds[x.id] = { lv: 1, q: x.q0, r: 0, on: 0, st: [0, 0, 0, 0, 0] };
  return { ...xem(h, id), msg: `Chiêu mộ thành công Danh Hiệp ${x.ten}!` };
}
function len(h, id) {
  const x = DH.get(+id), T = S(h), s = x && sdh(T, x.id); if (!s) loi("Chưa chiêu mộ");
  const L = lvSet(x), cur = L[s.lv - 1]; if (!L[s.lv]) loi("Đã đạt cấp tối đa");
  const mat = D.lvMat[x.lv]; if (co(T, mat) < cur.n) loi(`Thiếu ${VAT[mat]} (cần ${cur.n})`);
  if (cur.pha && co(T, cur.pha.k) < cur.pha.n) loi(`Đột phá cần ${cur.pha.n} ${VAT[cur.pha.k]}`);
  bot(T, mat, cur.n); if (cur.pha) bot(T, cur.pha.k, cur.pha.n);
  s.lv += 1; P5.tinhCs(h);
  return { ...xem(h, id), msg: `${x.ten} lên cấp ${s.lv}${cur.pha ? ` — đột phá, giới hạn tư chất +${cur.pha.ql}` : ""}` };
}
function tay(h, n) {
  const [id, k] = String(n || "").split(":"), x = DH.get(+id), T = S(h), s = x && sdh(T, x.id); if (!s) loi("Chưa chiêu mộ");
  const g = D.growSet[x.grow]; if (!g.k.includes(+k)) loi("Đan này không dùng được cho Danh Hiệp này");
  const gh = gioiHan(x, s); if (s.q >= gh) loi("Tư chất đã đạt giới hạn — hãy đột phá hoặc thăng giai");
  bot(T, +k, g.n);
  const line = D.growLine[g.line] || [[0, 2, 13]]; let r = line[0]; for (const l of line) if (l[0] <= s.q) r = l;
  let v = r[1] + Math.floor(Math.random() * (r[2] - r[1] + 1)); if (s.q + v > gh) v = gh - s.q;
  s.q += v; P5.tinhCs(h);
  return { ...xem(h, id), msg: `Tẩy tủy: tư chất +${v} (${s.q}/${gh})` };
}
function giai(h, id) {
  const x = DH.get(+id), T = S(h), s = x && sdh(T, x.id); if (!s) loi("Chưa chiêu mộ");
  const R = rankSet(x); if (!R[s.r + 1]) loi("Đã đạt giai tối đa");
  bot(T, x.tin, R[s.r].n); s.r += 1; P5.tinhCs(h);
  return { ...xem(h, id), msg: `${x.ten} thăng giai ${s.r}, giới hạn tư chất +${R[s.r - 1].ql}` };
}
function ra(h, id) {
  const x = DH.get(+id), T = S(h), s = x && sdh(T, x.id); if (!s) loi("Chưa chiêu mộ");
  if (!s.on && Object.values(T.ds).filter((y) => y.on).length >= C().ra) loi(`Hiện tại tối đa ${C().ra} Danh Hiệp cùng ra trận, hãy cho Danh Hiệp khác nghỉ trước.`);
  s.on = s.on ? 0 : 1; P5.tinhCs(h);
  return { ...xem(h, id), msg: s.on ? `${x.ten} ra trận` : `${x.ten} nghỉ` };
}
function kham(h, id) {
  const x = DH.get(+id), T = S(h), s = x && sdh(T, x.id); if (!s) loi("Chưa chiêu mộ");
  const o = [];
  for (const [p, n] of phuDs(T)) { const d = DA.get(+p); if (!d) continue; const cu = s.st[d.he - 1]; if (cu && DA.get(cu).lv >= d.lv) continue;
    o.push([`${HE[d.he]} ${PHAM[d.lv]} (${n}) — +${d.pw} chiến lực`, "khamVao", `${x.id}:${p}`]); }
  return say(`${Y(x.ten)} — chọn Ngũ Hành Phù (chỉ thay bằng phù phẩm cao hơn, không tháo được):`, [...o, ["Trở lại", "xem", String(x.id)]]);
}
function khamVao(h, n) {
  const [id, p] = String(n || "").split(":"), x = DH.get(+id), T = S(h), s = x && sdh(T, x.id), d = DA.get(+p); if (!s || !d) loi("Không rõ");
  if (phuCo(T, p) < 1) loi("Không có phù này"); const cu = s.st[d.he - 1]; if (cu && DA.get(cu).lv >= d.lv) loi("Ô này đã có phù phẩm bằng hoặc cao hơn");
  phuBot(T, p, 1); s.st[d.he - 1] = d.id; P5.tinhCs(h);
  return { ...xem(h, id), msg: `Khảm ${HE[d.he]} ${PHAM[d.lv]} cho ${x.ten}` };
}
function phu(h) {
  const T = S(h), o = [];
  for (const [p, n] of phuDs(T)) { const d = DA.get(+p); if (d && d.ra > 0) o.push([`Đổi ${HE[d.he]} ${PHAM[d.lv]} (${n}) → ${d.ra} Tẩy Tủy Phạt Mạch Đan mỗi viên`, "doiPhu", `${p}:1`]); }
  const ds = phuDs(T).map(([p, n]) => { const d = DA.get(+p); return `${HE[d.he]} ${PHAM[d.lv]} ×${n}`; }).join(", ") || "chưa có";
  const hop = HOP.filter((p) => co(T, p) > 0).map((p) => [`Mở ${VAT[p]} (${co(T, p)})`, "moHop", String(p)]);
  return say(`Ngũ Hành Phù: ${ds}<enter>Phù Bảo Hạp: ${HOP.map((p) => `${VAT[p]} ${co(T, p)}`).join(" · ")}`, [...hop, ...o.slice(0, 25), ["Trở lại", "mo"]]);
}
const HOP = [5600, 5601, 5602, 5603]; // Phù Văn Bảo Hạp (1 phù) · Thập Toàn (10 phù) · Cực phẩm · Tuyệt phẩm (XOYO magicscript 5600–5603)
function moHop(h, n) { // XOYO summonpool 符文池: 95 % phổ thông / 5 % cao cấp
  const T = S(h), p = HOP.includes(+n) ? +n : HOP.find((x) => co(T, x) > 0) || 5600; bot(T, p, 1);
  const lan = p === 5601 ? 10 : 1, nhan = [];
  for (let i = 0; i < lan; i++) {
    const cao = Math.random() < 0.05, he = 1 + Math.floor(Math.random() * 5), lv = p === 5602 ? 4 : p === 5603 ? 5 : cao ? 3 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 2);
    const d = D.da.find((y) => y.he === he && y.lv === lv); phuThem(T, d.id, 1); nhan.push(`${HE[he]} ${PHAM[lv]}`);
  }
  return { ...phu(h), msg: `${VAT[p]}: nhận ${nhan.join(", ")}` };
}
function doiPhu(h, n) { const [p, q0] = String(n || "").split(":"), T = S(h), d = DA.get(+p), q = Math.max(1, q0 | 0); if (!d || !(d.ra > 0)) loi("Phù này không đổi được"); if (phuCo(T, p) < q) loi("Không đủ phù"); phuBot(T, p, q); them(T, 5564, d.ra * q); return { ...phu(h), msg: `Đổi được ${d.ra * q} Tẩy Tủy Phạt Mạch Đan` }; }
function thuHoi(h) {
  const T = S(h);
  return say(`Chiêu mộ bằng Danh Hiệp Giản Lục — mỗi lần có cơ hội nhận Tín vật, Linh Khí Đan, Tẩy Tủy Phạt Mạch Đan; ${C().bao} lần chưa ra gói Danh Hiệp sẽ chắc chắn ra.<enter>${VAT[5562]}: ${co(T, 5562)} (Danh Hiệp 1–10) · ${VAT[6872]}: ${co(T, 6872)} (Danh Hiệp 11–20)`,
    [["Chiêu mộ 1 lần (Danh Hiệp 1–10)", "thu", "1:1"], ["Chiêu mộ 10 lần (Danh Hiệp 1–10)", "thu", "1:10"], ["Chiêu mộ 1 lần (Danh Hiệp 11–20)", "thu", "2:1"], ["Chiêu mộ 10 lần (Danh Hiệp 11–20)", "thu", "2:10"], ["Trở lại", "mo"]]);
}
function thu(h, n) {
  const [b, q0] = String(n || "").split(":"), ho = b === "2" ? 2 : 1, q = q0 === "10" ? 10 : 1, T = S(h), c = C(), ve = ho === 2 ? 6872 : 5562;
  bot(T, ve, q);
  const nhom = D.ds.filter((x) => (ho === 2 ? x.id > 10 : x.id <= 10)), dem = {}, demK = {}, cong = (k, v, p) => { dem[k] = (dem[k] | 0) + v; if (p) demK[p] = (demK[p] | 0) + v; };
  for (let i = 0; i < q; i++) {
    T.bao[ho] = (T.bao[ho] | 0) + 1;
    const x = nhom[Math.floor(Math.random() * nhom.length)];
    if (Math.random() < 0.018 || T.bao[ho] >= c.bao) { T.bao[ho] = 0; them(T, x.tin, c.cao); cong(VAT[x.tin], c.cao, x.tin); continue; }
    const t = c.thuong.reduce((a, y) => a + y[0], 0); let r = Math.random() * t, g = c.thuong[0]; for (const y of c.thuong) { r -= y[0]; if (r < 0) { g = y; break; } }
    const p = g[1] === "tin" ? x.tin : g[1] === "lkd" ? (ho === 2 ? 6873 : 5563) : (ho === 2 ? 6874 : 5564);
    them(T, p, g[2]); cong(VAT[p], g[2], p);
  }
  return { ...thuHoi(h), msg: "Nhận: " + Object.entries(dem).map(([k, v]) => `${v} ${k}`).join(", "), nhan: Object.entries(demK).map(([p, v]) => [KV(+p), v, VAT[+p]]) };
}
function td(h) {
  const T = S(h), o = [];
  for (const q of D.qy) {
    const du = q.ds.every((i) => T.ds[i]), lv = qyCap(T, q);
    o.push([`${QY_TEN[q.id]} — cấp ${lv}/70 ${du ? "" : "(chưa đủ Danh Hiệp)"} · ${q.ds.map((i) => DH.get(i).ten).join(", ")}`, "tdXem", String(q.id)]);
  }
  return say("Tình Duyên — tổ hợp Danh Hiệp:", [...o, ["Trở lại", "mo"]]);
}
function qyMoc(lv) { return D.qyLen.find((u) => lv < u.lv) || null; }
function tdXem(h, id) {
  const q = D.qy.find((y) => y.id === +id); if (!q) loi("Tình Duyên không rõ"); const T = S(h), lv = qyCap(T, q), u = qyMoc(lv), e = (T.td[q.id] && T.td[q.id].xp) | 0;
  const pw = q.ds.reduce((a, i) => a + (T.ds[i] ? chienLuc(DH.get(i), T.ds[i]) : 0), 0);
  return say(`${Y(QY_TEN[q.id])} — cấp ${lv}/70, kinh nghiệm ${e}/${u ? u.xp : 0}<enter>Danh Hiệp: ${q.ds.map((i) => `${DH.get(i).ten}${T.ds[i] ? "" : " (chưa có)"}`).join(", ")} — tổng chiến lực ${soVn(pw)}${u ? ` (mốc cần ${soVn(u.pw)})` : ""}<enter>Hiện tại: ${qyThuoc(q, lv).map(([k, v]) => moTa(k, v)).join("; ") || "chưa có"}<enter>Cấp sau: ${qyThuoc(q, lv + 1).map(([k, v]) => moTa(k, v)).join("; ")}<enter>${VAT[q.k]}: ${co(T, q.k)}`,
    [["Nâng 1 lần", "tdLen", `${q.id}:1`], ["Nâng 10 lần", "tdLen", `${q.id}:10`], ["Trở lại", "td"]]);
}
function tdLen(h, n) {
  const [id, q0] = String(n || "").split(":"), q = D.qy.find((y) => y.id === +id), T = S(h); if (!q) loi("Tình Duyên không rõ");
  if (!q.ds.every((i) => T.ds[i])) loi("Chưa chiêu mộ đủ Danh Hiệp của tổ hợp");
  const lan = q0 === "10" ? 10 : 1; let cong = 0;
  for (let i = 0; i < lan; i++) {
    const R = (T.td[q.id] = T.td[q.id] || { lv: 0, xp: 0 }), u = qyMoc(R.lv); if (!u) { if (!i) loi("Tình Duyên đã đạt cấp tối đa"); break; }
    const pw = q.ds.reduce((a, j) => a + chienLuc(DH.get(j), T.ds[j]), 0); if (pw < u.pw) { if (!i) loi(`Tổng chiến lực các Danh Hiệp cần ${soVn(u.pw)}`); break; }
    if (co(T, q.k) < u.n) { if (!i) loi(`Thiếu ${VAT[q.k]}`); break; }
    bot(T, q.k, u.n); const v = u.a + Math.floor(Math.random() * (u.b - u.a + 1)); R.xp += v; cong += v;
    while (R.xp >= u.xp && qyMoc(R.lv) === u) { R.xp -= u.xp; R.lv += 1; }
  }
  P5.tinhCs(h);
  return { ...tdXem(h, id), msg: `Tình Duyên + ${cong} kinh nghiệm` };
}
const HANG = () => { const g = C().gia; return [[VAT[5562], 5562, g.gl], [VAT[6872], 6872, g.gl], [VAT[5563], 5563, g.lkd], [VAT[6873], 6873, g.lkd], [VAT[5564], 5564, g.ttd], [VAT[6874], 6874, g.ttd], [VAT[5600], 5600, g.hop], [VAT[5601], 5601, g.hop * 10], [VAT[6885], 6885, g.gl * 2], ...D.qy.map((q) => [VAT[q.k], q.k, g.qy])]; };
function shop(h) { return say(`Cửa hàng Danh Hiệp (Xu: ${Y(soVn(h.xu | 0))})`, [...HANG().map((x, i) => [`${x[0]} — ${x[2]} Xu`, "mua", `${i}:1`]), ...HANG().slice(0, 6).map((x, i) => [`${x[0]} ×10 — ${x[2] * 10} Xu`, "mua", `${i}:10`]), ["Trở lại", "mo"]]); }
function mua(h, n) { const [i, q0] = String(n || "").split(":"), x = HANG()[i | 0], q = Math.max(1, Math.min(99, q0 | 0)); if (!x) loi("Món không rõ"); if ((h.xu | 0) < x[2] * q) loi(`Không đủ Xu (cần ${x[2] * q})`); h.xu = (h.xu | 0) - x[2] * q; them(S(h), x[1], q); return { ...shop(h), msg: `Mua ${q} ${x[0]}` }; }

P5.dangKy("danhHiep", (h, loai, d) => {
  const r = C().roi; let n = 0;
  if (loai === "btg" && d.ketLieu) n = r.btg | 0;
  if (loai === "tk" && (d.diem | 0) >= 1000) n = r.tk | 0;
  if (loai === "vd" && d.xong) n = r.vd | 0;
  if (!n) return [];
  const p = Math.random() < 0.5 ? 5562 : 6872, v = them(S(h), p, n);
  return [`Nhận ${n} ${VAT[p]}${v === n ? "" : " (hành trang đầy — gửi kho tạm Danh Hiệp)"}`];
});

// ---------- dữ liệu cho khung giao diện XOYO (src/game/danhhiep.js — anh Khoai 14/12: "làm khung giao diện như xoyo") ----------
function uiData(h) {
  const T = S(h), c = C(), vat = {};
  const KEYS = [5562, 6872, 5563, 6873, 5564, 6874, 6885, ...HOP, ...D.qy.map((q) => q.k)];
  for (const x of D.ds) KEYS.push(x.tin);
  for (const g of Object.values(D.growSet)) KEYS.push(...g.k);
  for (const r of Object.values(D.lvSet)) for (const l of r) if (l.pha) KEYS.push(l.pha.k);
  for (const k of new Set(KEYS)) vat[k] = [co(T, k), VAT[k], KV(k)];
  const ds = D.ds.map((x) => {
    const s = sdh(T, x.id), o = { id: x.id, ten: x.ten, zh: x.zh, he: x.he, ky: x.ky, kyTen: x.kyTen, tin: x.tin, mo: x.mo, res: x.res };
    o.tt1 = x.ts.map(([k, a]) => moTa(KHOA[k] || k, a));
    if (!s) return o;
    const L = lvSet(x), cur = L[s.lv - 1], gh = gioiHan(x, s), R = rankSet(x), lvK = capKy(x, s), ps = D.powerSet[x.power] || [];
    const nx = ps.find(([, l]) => l === lvK);
    const tNext = lvK < 60 ? x.ts.map(([k, a1, a60]) => moTa(KHOA[k] || k, triKy(a1, a60, lvK + 1))) : [];
    // chỉ số nếu lên cấp / thăng giai (để khung hiện "hiện tại → sau")
    const thu = (d) => { const s2 = { ...s, ...d }; return { pw: chienLuc(x, s2), gh: gioiHan(x, s2) }; };
    o.s = { lv: s.lv, lvMax: L.length, r: s.r, rMax: R.length - 1, q: s.q, gh, pw: chienLuc(x, s), on: s.on ? 1 : 0, st: s.st || [0, 0, 0, 0, 0],
      kyLv: lvK, tt: thuocTinh(x, s).map(([k, v]) => moTa(k, v)), ttSau: tNext, pwSau: nx ? nx[0] : 0,
      len: L[s.lv] ? { n: cur.n, k: D.lvMat[x.lv], pha: cur.pha ? { n: cur.pha.n, k: cur.pha.k, ql: cur.pha.ql } : null, sau: thu({ lv: s.lv + 1 }) } : null,
      tay: s.q < gh ? { n: D.growSet[x.grow].n, k: D.growSet[x.grow].k } : null,
      giai: R[s.r + 1] ? { n: R[s.r].n, ql: R[s.r].ql, sau: thu({ r: s.r + 1 }) } : null };
    return o;
  });
  const phu = phuDs(T).map(([p, n]) => { const d = DA.get(+p); return { id: d.id, he: d.he, lv: d.lv, pw: d.pw, ra: d.ra, n, k: KPHU(d.id), ten: `${HE[d.he]} ${PHAM[d.lv]}` }; });
  const qy = D.qy.map((q) => { const lv = qyCap(T, q), u = qyMoc(lv), e = (T.td[q.id] && T.td[q.id].xp) | 0;
    return { id: q.id, ten: QY_TEN[q.id], ds: q.ds, lv, xp: e, xpMax: u ? u.xp : 0, can: u ? u.pw : 0, n: u ? u.n : 0, k: q.k, du: q.ds.every((i) => T.ds[i]) ? 1 : 0,
      pw: q.ds.reduce((a, i) => a + (T.ds[i] ? chienLuc(DH.get(i), T.ds[i]) : 0), 0), nay: qyThuoc(q, lv).map(([k, v]) => moTa(k, v)), sau: u ? qyThuoc(q, lv + 1).map(([k, v]) => moTa(k, v)) : [] }; });
  return { ra: c.ra, bao: { 1: T.bao[1] | 0, 2: T.bao[2] | 0 }, baoMax: c.bao, vat, ds, phu, qy, he: HE, pham: PHAM, xu: h.xu | 0,
    shop: HANG().map((x, i) => ({ i, ten: x[0], k: KV(x[1]), gia: x[2] })), gt: GT };
}
function moUi(h) { const tin = dauTien(h); return { moUi: "dh", dh: uiData(h), ...(tin ? { msg: tin } : {}) }; }

const K = {
  ten: "dh", tde: "Danh Hiệp", dang: () => null,
  lam(h, b) {
    if (b.ui) { const r = b.viec === "mo" ? moUi(h) : K._lam(h, { ...b, viec: b.viec }); const { say: _s, ...o } = r || {}; return { ...o, dh: uiData(h) }; }
    if (b.viec === "mo") return moUi(h);
    return K._lam(h, b);
  },
  _lam(h, b) {
    switch (b.viec) {
      case "mo": case "thoai": return mo(h);
      case "gt": return { talk: GT };
      case "xem": return xem(h, b.n);
      case "moi": return moi(h, b.n);
      case "len": return len(h, b.n);
      case "tay": return tay(h, b.n);
      case "giai": return giai(h, b.n);
      case "ra": return ra(h, b.n);
      case "kham": return kham(h, b.n);
      case "khamVao": return khamVao(h, b.n);
      case "phu": return phu(h);
      case "moHop": return moHop(h, b.n);
      case "doiTin": return doiTin(h, b.n);
      case "doiPhu": return doiPhu(h, b.n);
      case "thuHoi": return thuHoi(h);
      case "thu": return thu(h, b.n);
      case "td": return td(h);
      case "tdXem": return tdXem(h, b.n);
      case "tdLen": return tdLen(h, b.n);
      case "shop": return shop(h);
      case "mua": return mua(h, b.n);
      default: loi("Việc không rõ");
    }
  },
};
M.dangKy(K);
module.exports = { K, C, D, S, chienLuc, capKy, thuocTinh, gioiHan };
